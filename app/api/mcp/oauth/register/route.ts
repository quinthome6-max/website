import { CORS, redirectAllowed, registerClient } from "@/lib/mcp/oauth";

export const dynamic = "force-dynamic";

/**
 * Dynamic client registration (RFC 7591), which Claude does by itself when the
 * connector is added. Nothing is stored: the client id is the signed list of
 * redirect addresses. Only Claude's callback and localhost are accepted.
 */
export async function POST(request: Request) {
  const fail = (error: string, description: string) =>
    Response.json({ error, error_description: description }, { status: 400, headers: { ...CORS, "Cache-Control": "no-store" } });

  const body = (await request.json().catch(() => null)) as { redirect_uris?: unknown; client_name?: unknown } | null;
  const uris = body?.redirect_uris;
  if (!Array.isArray(uris) || uris.length === 0 || uris.length > 10 || !uris.every((u) => typeof u === "string" && u.length < 500))
    return fail("invalid_redirect_uri", "redirect_uris must be a list of addresses");
  const bad = uris.find((u) => !redirectAllowed(u));
  if (bad) return fail("invalid_redirect_uri", "Only Claude's callback or a localhost address can be registered");

  const name = typeof body?.client_name === "string" && body.client_name.trim() ? body.client_name.trim() : "Claude";
  const clientId = registerClient(uris, name);
  return Response.json(
    {
      client_id: clientId,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: name,
      redirect_uris: uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: "read",
    },
    { status: 201, headers: { ...CORS, "Cache-Control": "no-store" } }
  );
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
