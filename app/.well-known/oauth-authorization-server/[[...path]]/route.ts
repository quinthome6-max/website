import { CORS, authorizationServerMetadata } from "@/lib/mcp/oauth";

// OAuth server metadata (RFC 8414) for the Claude connector. The optional
// catch-all also answers /.well-known/oauth-authorization-server/api/mcp,
// which some clients ask for. See lib/mcp/oauth.ts.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(authorizationServerMetadata(), { headers: { ...CORS, "Cache-Control": "public, max-age=3600" } });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
