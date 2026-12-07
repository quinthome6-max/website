import { NextResponse, type NextRequest } from "next/server";
import { RETURN_COOKIE, currentViewer } from "@/lib/admin/session";
import { AUTHORIZE_PATH, ISSUER, issueCode, readClient, revokeAllConnections } from "@/lib/mcp/oauth";

export const dynamic = "force-dynamic";

/**
 * Where Claude sends the person to approve the connector. Staff who are signed
 * in see what Claude will be able to read and press Allow; anyone else is sent
 * to /admin/login first and brought back here afterwards (RETURN_COOKIE).
 *
 * The Allow form posts back to this same address. The session cookie is
 * SameSite=Lax, so another site can't post it on someone's behalf.
 */

interface Ask {
  clientId: string;
  redirectUri: string;
  state: string;
  challenge: string;
  method: string;
  responseType: string;
}

const pick = (get: (k: string) => string | null): Ask => ({
  clientId: get("client_id") ?? "",
  redirectUri: get("redirect_uri") ?? "",
  state: get("state") ?? "",
  challenge: get("code_challenge") ?? "",
  method: get("code_challenge_method") ?? "",
  responseType: get("response_type") ?? "",
});

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};

function page(title: string, body: string, status = 200): Response {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>` +
      `<style>body{margin:0;font:15px/1.6 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2b2723;background:#f6f2ec}` +
      `main{max-width:30rem;margin:12vh auto;padding:2rem;background:#fff;border:1px solid #e6ded3}` +
      `h1{font:500 1.5rem/1.2 Georgia,serif;margin:0 0 1rem}ul{padding-left:1.2rem}small{color:#7a7268}` +
      `button{font:inherit;padding:.7rem 1.4rem;border:1px solid #2b2723;cursor:pointer;margin:.3rem .4rem 0 0}` +
      `.go{background:#2b2723;color:#fff}.no{background:#fff;color:#2b2723}.link{border:0;background:none;padding:0;color:#8a4a12;text-decoration:underline}</style>` +
      `</head><body><main><h1>${esc(title)}</h1>${body}</main></body></html>`,
    { status, headers: HEADERS }
  );
}

/** Checks the request. Problems with the client or its address are shown
 *  here; everything else is reported back to Claude, as OAuth requires. */
function check(a: Ask): { client: { n: string }; redirectUri: string } | Response {
  const client = readClient(a.clientId);
  if (!client) return page("Can't connect", "<p>This connector isn't registered with Quint Home. Remove it in Claude and add it again.</p>", 400);
  const redirectUri = a.redirectUri || (client.r.length === 1 ? client.r[0] : "");
  if (!client.r.includes(redirectUri)) return page("Can't connect", "<p>The return address doesn't match the one registered.</p>", 400);

  const back = (error: string, description: string) => {
    const u = new URL(redirectUri);
    u.searchParams.set("error", error);
    u.searchParams.set("error_description", description);
    if (a.state) u.searchParams.set("state", a.state);
    u.searchParams.set("iss", ISSUER);
    return NextResponse.redirect(u.toString(), 303);
  };
  if (a.responseType !== "code") return back("unsupported_response_type", "Only response_type=code");
  if (!/^[A-Za-z0-9_-]{43}$/.test(a.challenge) || a.method !== "S256")
    return back("invalid_request", "PKCE with S256 is required");
  return { client, redirectUri };
}

export async function GET(request: NextRequest) {
  const a = pick((k) => request.nextUrl.searchParams.get(k));
  const ok = check(a);
  if (ok instanceof Response) return ok;

  const viewer = await currentViewer();
  if (!viewer) {
    const res = NextResponse.redirect(new URL("/admin/login", request.url), 303);
    res.cookies.set(RETURN_COOKIE, `${AUTHORIZE_PATH}?${request.nextUrl.searchParams.toString()}`, {
      httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 15 * 60,
    });
    return res;
  }
  if (viewer.role !== "staff")
    return page(
      "Admin sign-in needed",
      "<p>You're signed in with the marketing passphrase, which can only see abandoned checkouts. Sign out of /admin, sign in with Shopify or the admin passphrase, then add the connector in Claude again.</p>",
      403
    );

  const hidden = Object.entries({
    client_id: a.clientId,
    redirect_uri: ok.redirectUri,
    state: a.state,
    code_challenge: a.challenge,
    code_challenge_method: a.method,
    response_type: a.responseType,
  })
    .map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`)
    .join("");
  const host = new URL(ok.redirectUri).host;

  return page(
    "Connect Claude to Quint Home",
    `<p><strong>${esc(ok.client.n)}</strong> (returning to ${esc(host)}) wants to read this store's data:</p>` +
      `<ul><li>Shopify sales, orders, customers and stock</li><li>Meta ads, campaigns and creatives</li><li>Abandoned checkouts, with names, phones and emails</li></ul>` +
      `<p>It can only read. It can't change orders, products, ads or anything else.</p>` +
      `<form method="post">${hidden}<button class="go" name="decision" value="allow">Allow</button><button class="no" name="decision" value="deny">Cancel</button></form>` +
      `<p><small>The connection lasts until it's removed in Claude or disconnected here.</small></p>` +
      `<form method="post"><button class="link" name="decision" value="revoke">Disconnect every Claude already connected</button></form>`
  );
}

export async function POST(request: NextRequest) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return page("Can't connect", "<p>That request didn't come from this page.</p>", 403);

  const viewer = await currentViewer();
  if (!viewer || viewer.role !== "staff") return page("Signed out", "<p>Sign in to /admin, then add the connector in Claude again.</p>", 401);

  const form = await request.formData();
  const field = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : null;
  };

  if (field("decision") === "revoke") {
    await revokeAllConnections();
    return page("Disconnected", "<p>Every Claude connection to Quint Home has stopped working. To connect again, add the connector in Claude.</p>");
  }

  const a = pick(field);
  const ok = check(a);
  if (ok instanceof Response) return ok;

  const u = new URL(ok.redirectUri);
  if (field("decision") === "allow") {
    u.searchParams.set("code", issueCode(a.clientId, ok.redirectUri, a.challenge, viewer.principal));
  } else {
    u.searchParams.set("error", "access_denied");
  }
  if (a.state) u.searchParams.set("state", a.state);
  u.searchParams.set("iss", ISSUER);
  return NextResponse.redirect(u.toString(), 303);
}
