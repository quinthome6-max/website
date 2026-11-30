"use server";

import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin/session";
import { marginEditable, parseMargin, saveMarginPct } from "@/lib/admin/sales/settings";

// Server actions answer any POST, so this checks the session itself.
export async function saveMarginAction(form: FormData): Promise<void> {
  await requireStaff();
  const back = String(form.get("back") ?? "");
  const to = back.startsWith("/admin/sales") ? back : "/admin/sales";
  if (!marginEditable) redirect(to);
  const raw = String(form.get("margin") ?? "").trim();
  await saveMarginPct(raw === "" ? null : parseMargin(raw));
  redirect(to);
}
