import { CORS, protectedResourceMetadata } from "@/lib/mcp/oauth";

// Protected resource metadata (RFC 9728): tells Claude that /api/mcp is
// signed into through this site's own OAuth server. The /api/mcp suffix is the
// address the 401 from /api/mcp points to.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(protectedResourceMetadata(), { headers: { ...CORS, "Cache-Control": "public, max-age=3600" } });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
