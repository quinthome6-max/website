import { CORS, redeemCode, refresh, type Grant } from "@/lib/mcp/oauth";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store", Pragma: "no-cache" };

/** Swaps an authorization code, or a refresh token, for tokens. */
export async function POST(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  const raw = await request.text();
  let f: Record<string, string> = {};
  try {
    f = type.includes("application/json")
      ? (JSON.parse(raw) as Record<string, string>)
      : Object.fromEntries(new URLSearchParams(raw));
  } catch {
    f = {};
  }
  const str = (k: string) => (typeof f[k] === "string" ? f[k] : "");

  let grant: Grant;
  if (str("grant_type") === "authorization_code") {
    if (!str("code") || !str("client_id") || !str("redirect_uri") || !str("code_verifier"))
      grant = { ok: false, error: "invalid_request", description: "code, client_id, redirect_uri and code_verifier are required" };
    else
      grant = await redeemCode({
        code: str("code"),
        clientId: str("client_id"),
        redirectUri: str("redirect_uri"),
        verifier: str("code_verifier"),
      });
  } else if (str("grant_type") === "refresh_token") {
    grant = str("refresh_token")
      ? await refresh(str("refresh_token"), str("client_id") || null)
      : { ok: false, error: "invalid_request", description: "refresh_token is required" };
  } else {
    return Response.json(
      { error: "unsupported_grant_type", error_description: "Use authorization_code or refresh_token" },
      { status: 400, headers: { ...CORS, ...NO_STORE } }
    );
  }

  if (!grant.ok)
    return Response.json({ error: grant.error, error_description: grant.description }, { status: 400, headers: { ...CORS, ...NO_STORE } });
  return Response.json(grant.tokens, { headers: { ...CORS, ...NO_STORE } });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
