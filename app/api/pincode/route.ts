// City and state for a PIN code, so checkout can fill them in as soon as the
// customer types the PIN. Asked of India Post's public directory
// (api.postalpincode.in): only the 6-digit PIN leaves our server, nothing
// about the customer. Each answer is cached for 30 days. Anything short of a
// clean answer returns nothing and the customer simply types the two fields.
import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";

interface PostOffice {
  District?: string;
  State?: string;
  DeliveryStatus?: string;
}

/** India Post names Delhi's districts ("South West Delhi"); a courier wants "Delhi". */
function cityFrom(district: string, state: string): string {
  if (/^delhi$/i.test(state)) return "Delhi";
  return district.replace(/\s+/g, " ").trim();
}

export async function GET(request: NextRequest) {
  const pin = (request.nextUrl.searchParams.get("pin") ?? "").trim();
  if (!/^[1-9]\d{5}$/.test(pin)) {
    return NextResponse.json({ status: "invalid" }, { status: 400 });
  }
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      next: { revalidate: 30 * 24 * 60 * 60 },
      signal: AbortSignal.timeout(4_000),
    });
    if (!res.ok) return NextResponse.json({ status: "unavailable" });
    const body = (await res.json()) as { Status?: string; PostOffice?: PostOffice[] | null }[];
    const offices = (body?.[0]?.Status === "Success" && body[0].PostOffice) || [];
    const office = offices.find((o) => o.DeliveryStatus === "Delivery") ?? offices[0];
    if (!office?.District || !office.State) return NextResponse.json({ status: "unknown" });
    return NextResponse.json(
      { status: "ok", city: cityFrom(office.District, office.State), state: office.State.trim() },
      { headers: { "Cache-Control": "public, max-age=86400, s-maxage=2592000" } }
    );
  } catch {
    return NextResponse.json({ status: "unavailable" });
  }
}
