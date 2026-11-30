import { NextResponse } from "next/server";
import { currentStaffShop } from "@/lib/admin/session";
import { adPreview } from "@/lib/admin/sales/meta";

/** "See the ad" on the Sales page: the facebook.com address of a placement preview. */
export async function GET(request: Request): Promise<NextResponse> {
  if (!(await currentStaffShop())) {
    return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  }
  const url = new URL(request.url);
  const res = await adPreview(url.searchParams.get("ad") ?? "", url.searchParams.get("format") ?? "");
  return res.ok
    ? NextResponse.json(res.data, { headers: { "Cache-Control": "no-store" } })
    : NextResponse.json({ error: res.error }, { status: 502 });
}
