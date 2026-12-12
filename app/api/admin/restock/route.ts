import { NextResponse } from "next/server";
import { currentStaffShop } from "@/lib/admin/session";
import { removeRestockRequests } from "@/lib/restock/store";

export const dynamic = "force-dynamic";

/**
 * Clears back-in-stock requests from /admin/subscribers, once staff have
 * messaged the people waiting. Guarded here as well as by the /admin layout,
 * since a route handler does not inherit it.
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (!(await currentStaffShop())) {
    return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  }
  const form = await request.formData();
  const ids = String(form.get("ids") ?? "").split(",").map((s) => s.trim());
  const back = (done: string) =>
    NextResponse.redirect(new URL(`/admin/subscribers?done=${done}`, request.url), 303);
  try {
    await removeRestockRequests(ids);
  } catch (e) {
    console.error("[restock] clear failed", { error: e instanceof Error ? e.message : String(e) });
    return back("failed");
  }
  return back("restock-cleared");
}
