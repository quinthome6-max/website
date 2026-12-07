// Sign-in for the Claude connector (app/api/mcp). Claude's custom connectors
// speak OAuth 2.1: they register themselves, send the person to our authorize
// page, and swap the code for tokens. Approving is done by someone signed in to
// /admin as staff (Shopify or the admin passphrase); the marketing passphrase
// can't approve.
//
// No token table. Like the admin session cookie, every value handed out (client
// id, code, access and refresh token) is a payload signed with a key derived
// from ADMIN_SESSION_SECRET (or the Shopify app secret). Two things use Redis:
// a code can be swapped only once, and a "generation" number that every token
// carries — bumping it (revokeAllConnections) disconnects every Claude at once.

import crypto from "node:crypto";
import { apiSecret } from "@/lib/shopify/oauth";
import { redisConfigured, redisPipeline } from "@/lib/redis";
import { SITE } from "@/lib/seo";

export const MCP_RESOURCE = `${SITE}/api/mcp`;
export const ISSUER = SITE;
export const AUTHORIZE_PATH = "/api/mcp/oauth/authorize";
export const RESOURCE_METADATA_URL = `${SITE}/.well-known/oauth-protected-resource/api/mcp`;

const ACCESS_TTL_S = 60 * 60;
const REFRESH_TTL_S = 90 * 24 * 60 * 60;
const CODE_TTL_S = 5 * 60;

function key(): Buffer | null {
  const secret = process.env.ADMIN_SESSION_SECRET || apiSecret();
  return secret ? crypto.createHmac("sha256", secret).update("quint-home-mcp-oauth-v1").digest() : null;
}
export const oauthReady = () => key() !== null;

type Kind = "client" | "code" | "access" | "refresh";
const now = () => Math.floor(Date.now() / 1000);

function seal(kind: Kind, body: Record<string, unknown>, ttlS?: number): string {
  const k = key();
  if (!k) throw new Error("No signing secret (ADMIN_SESSION_SECRET or SHOPIFY_API_SECRET)");
  const payload = Buffer.from(JSON.stringify({ k: kind, ...body, ...(ttlS ? { exp: now() + ttlS } : {}) })).toString("base64url");
  return `${payload}.${crypto.createHmac("sha256", k).update(payload).digest("base64url")}`;
}

function unseal<T>(kind: Kind, value: string | null | undefined): T | null {
  const k = key();
  if (!k || !value) return null;
  const dot = value.lastIndexOf(".");
  if (dot < 1) return null;
  const payload = value.slice(0, dot);
  const given = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(crypto.createHmac("sha256", k).update(payload).digest("base64url"));
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { k?: string; exp?: number };
    if (data.k !== kind) return null;
    if (typeof data.exp === "number" && data.exp < now()) return null;
    return data as T;
  } catch {
    return null;
  }
}

/** Short fingerprint of a client id, carried in codes and tokens. */
const fingerprint = (clientId: string) => crypto.createHash("sha256").update(clientId).digest("base64url").slice(0, 16);

/* -------------------------------------------------------------------------- */
/* Clients                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Where a code may be sent. Claude's own callback, and this computer for
 * Claude Code or the MCP Inspector. Anything else is refused at registration,
 * so a look-alike app can't get a staff member to approve a code it receives.
 */
export function redirectAllowed(uri: string): boolean {
  try {
    const u = new URL(uri);
    if (u.username || u.password || u.hash) return false;
    if (u.protocol === "https:" && (u.hostname === "claude.ai" || u.hostname === "claude.com")) return true;
    if (u.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)) return true;
    return false;
  } catch {
    return false;
  }
}

export interface Client {
  r: string[];
  n: string;
}

export function registerClient(redirectUris: string[], name: string): string {
  return seal("client", { r: redirectUris, n: name.slice(0, 80) });
}

export function readClient(clientId: string | null | undefined): Client | null {
  const c = unseal<Client>("client", clientId);
  return c && Array.isArray(c.r) && c.r.every(redirectAllowed) ? c : null;
}

/* -------------------------------------------------------------------------- */
/* Codes                                                                      */
/* -------------------------------------------------------------------------- */

interface Code {
  c: string;
  r: string;
  ch: string;
  p: string;
  j: string;
}

export function issueCode(clientId: string, redirectUri: string, challenge: string, principal: string): string {
  return seal("code", { c: fingerprint(clientId), r: redirectUri, ch: challenge, p: principal, j: crypto.randomUUID() }, CODE_TTL_S);
}

export type Grant =
  | { ok: true; tokens: TokenResponse }
  | { ok: false; error: "invalid_grant" | "invalid_request" | "invalid_client"; description: string };

export interface TokenResponse {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  refresh_token: string;
  scope: string;
}

const pkce = (verifier: string) => crypto.createHash("sha256").update(verifier).digest("base64url");

export async function redeemCode(p: {
  code: string;
  clientId: string;
  redirectUri: string;
  verifier: string;
}): Promise<Grant> {
  const code = unseal<Code>("code", p.code);
  if (!code) return { ok: false, error: "invalid_grant", description: "Code is unknown or expired" };
  if (!readClient(p.clientId) || code.c !== fingerprint(p.clientId))
    return { ok: false, error: "invalid_grant", description: "Code was issued to another client" };
  if (code.r !== p.redirectUri) return { ok: false, error: "invalid_grant", description: "redirect_uri does not match" };
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(p.verifier) || pkce(p.verifier) !== code.ch)
    return { ok: false, error: "invalid_grant", description: "PKCE check failed" };
  if (redisConfigured) {
    const [first] = await redisPipeline([["SET", `qh:mcp:code:${code.j}`, "1", "NX", "EX", CODE_TTL_S * 2]]);
    if (first !== "OK") return { ok: false, error: "invalid_grant", description: "Code already used" };
  }
  return { ok: true, tokens: await issueTokens(code.p, code.c) };
}

/* -------------------------------------------------------------------------- */
/* Tokens                                                                     */
/* -------------------------------------------------------------------------- */

interface Token {
  p: string;
  c: string;
  g: string;
}

async function generation(): Promise<string> {
  if (!redisConfigured) return "0";
  const [g] = await redisPipeline([["GET", "qh:mcp:gen"]]);
  return typeof g === "string" ? g : "0";
}

/** Disconnects every Claude: all tokens issued so far stop working. */
export async function revokeAllConnections(): Promise<void> {
  await redisPipeline([["INCR", "qh:mcp:gen"]]);
}

async function issueTokens(principal: string, clientPrint: string): Promise<TokenResponse> {
  const g = await generation();
  return {
    access_token: seal("access", { p: principal, c: clientPrint, g }, ACCESS_TTL_S),
    token_type: "Bearer",
    expires_in: ACCESS_TTL_S,
    refresh_token: seal("refresh", { p: principal, c: clientPrint, g, j: crypto.randomUUID() }, REFRESH_TTL_S),
    scope: "read",
  };
}

export async function refresh(refreshToken: string, clientId: string | null): Promise<Grant> {
  const t = unseal<Token>("refresh", refreshToken);
  if (!t) return { ok: false, error: "invalid_grant", description: "Refresh token is unknown or expired" };
  if (clientId && fingerprint(clientId) !== t.c)
    return { ok: false, error: "invalid_grant", description: "Refresh token was issued to another client" };
  if (t.g !== (await generation())) return { ok: false, error: "invalid_grant", description: "Connection was revoked" };
  return { ok: true, tokens: await issueTokens(t.p, t.c) };
}

/** The staff principal behind an "Authorization: Bearer …" header, or null. */
export async function verifyBearer(header: string | null): Promise<string | null> {
  const m = /^Bearer\s+(\S+)$/i.exec(header ?? "");
  const t = unseal<Token>("access", m?.[1]);
  if (!t) return null;
  return t.g === (await generation()) ? t.p : null;
}

/* -------------------------------------------------------------------------- */
/* Responses                                                                  */
/* -------------------------------------------------------------------------- */

/** For the metadata and token endpoints, which Claude may call from a browser. */
export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, MCP-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};

export const authorizationServerMetadata = () => ({
  issuer: ISSUER,
  authorization_endpoint: `${SITE}${AUTHORIZE_PATH}`,
  token_endpoint: `${SITE}/api/mcp/oauth/token`,
  registration_endpoint: `${SITE}/api/mcp/oauth/register`,
  response_types_supported: ["code"],
  response_modes_supported: ["query"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"],
  token_endpoint_auth_methods_supported: ["none"],
  scopes_supported: ["read"],
  authorization_response_iss_parameter_supported: true,
});

export const protectedResourceMetadata = () => ({
  resource: MCP_RESOURCE,
  authorization_servers: [ISSUER],
  scopes_supported: ["read"],
  bearer_methods_supported: ["header"],
  resource_name: "Quint Home",
});
