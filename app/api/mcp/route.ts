import { CORS, RESOURCE_METADATA_URL, verifyBearer } from "@/lib/mcp/oauth";
import { callTool, toolList } from "@/lib/mcp/tools";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Quint Home's connector for Claude: a Model Context Protocol server over
 * Streamable HTTP, without sessions or a server-to-client stream (both
 * optional in the spec). Add it in Claude under Settings → Connectors → Add
 * custom connector, with the address https://www.quinthome.in/api/mcp.
 *
 * Every request needs a token from the sign-in in lib/mcp/oauth.ts; without
 * one the 401 points Claude to that sign-in. The tools are in lib/mcp/tools.ts.
 */

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const INSTRUCTIONS =
  "Live data from Quint Home, a home fragrance brand selling waterless diffusers, fragrance oils and candles in India. " +
  "Amounts are INR and dates are India time (YYYY-MM-DD). Shopify gives only its last 60 days of orders. " +
  "Most orders come from organic traffic, so compare Meta's own purchase count with Shopify's orders before judging ads. " +
  "Abandoned checkouts carry customers' personal details: use them for follow-up only.";

type Json = Record<string, unknown>;
const HEADERS = { ...CORS, "Cache-Control": "no-store" };

const result = (id: unknown, value: unknown) => ({ jsonrpc: "2.0", id, result: value });
const failure = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function handle(msg: unknown): Promise<Json | null> {
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return failure(null, -32600, "Invalid request");
  const m = msg as { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: Json; result?: unknown; error?: unknown };
  const notification = !("id" in m);
  // Replies to requests we never send, and notifications: nothing to say back.
  if (typeof m.method !== "string") return notification || "result" in m || "error" in m ? null : failure(m.id, -32600, "Invalid request");

  switch (m.method) {
    case "initialize": {
      const asked = typeof m.params?.protocolVersion === "string" ? m.params.protocolVersion : "";
      return result(m.id, {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "quint-home", title: "Quint Home", version: "1.0.0" },
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return notification ? null : result(m.id, {});
    case "tools/list":
      return result(m.id, { tools: toolList() });
    case "tools/call": {
      const out = await callTool(m.params?.name, m.params?.arguments);
      return out ? result(m.id, out) : failure(m.id, -32602, `Unknown tool: ${String(m.params?.name)}`);
    }
    default:
      return notification ? null : failure(m.id, -32601, `Method not found: ${m.method}`);
  }
}

export async function POST(request: Request) {
  const auth = request.headers.get("authorization");
  if (!(await verifyBearer(auth))) {
    const challenge = `Bearer resource_metadata="${RESOURCE_METADATA_URL}"${auth ? ', error="invalid_token"' : ""}`;
    return Response.json(
      { error: auth ? "invalid_token" : "unauthorized", error_description: "Sign in through the Quint Home connector" },
      { status: 401, headers: { ...HEADERS, "WWW-Authenticate": challenge } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(failure(null, -32700, "Parse error"), { status: 400, headers: HEADERS });
  }

  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map(handle))).filter(Boolean);
    return out.length ? Response.json(out, { headers: HEADERS }) : new Response(null, { status: 202, headers: HEADERS });
  }
  const out = await handle(body);
  return out ? Response.json(out, { headers: HEADERS }) : new Response(null, { status: 202, headers: HEADERS });
}

/** No server-to-client stream and no sessions: both are optional. */
export function GET() {
  return new Response(null, { status: 405, headers: { ...HEADERS, Allow: "POST, OPTIONS" } });
}
export function DELETE() {
  return new Response(null, { status: 405, headers: { ...HEADERS, Allow: "POST, OPTIONS" } });
}
export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
