"use server";

import { currentStaffShop } from "@/lib/admin/session";
import { createGuestPassphrase, turnOffGuestAccess } from "@/lib/admin/guest";
import { redisConfigured } from "@/lib/redis";

export type GuestAccessResult =
  | { ok: true; passphrase?: string; createdAt?: string }
  | { ok: false; message: string };

const NOT_STAFF: GuestAccessResult = { ok: false, message: "Only staff can change guest access." };
const NO_DB: GuestAccessResult = { ok: false, message: "The database isn't connected, so guest access can't be stored." };
const FAILED: GuestAccessResult = { ok: false, message: "That didn't go through. Try again in a minute." };

/** A new guest passphrase, shown to this staff member once. */
export async function makeGuestPassphrase(): Promise<GuestAccessResult> {
  if (!(await currentStaffShop())) return NOT_STAFF;
  if (!redisConfigured) return NO_DB;
  try {
    const now = new Date();
    const passphrase = await createGuestPassphrase(now);
    return { ok: true, passphrase, createdAt: now.toISOString() };
  } catch (e) {
    console.error("[guest] make failed", { error: e instanceof Error ? e.message : String(e) });
    return FAILED;
  }
}

/** No guest passphrase, and anyone signed in with one is signed out. */
export async function stopGuestAccess(): Promise<GuestAccessResult> {
  if (!(await currentStaffShop())) return NOT_STAFF;
  if (!redisConfigured) return NO_DB;
  try {
    await turnOffGuestAccess();
    return { ok: true };
  } catch (e) {
    console.error("[guest] turn off failed", { error: e instanceof Error ? e.message : String(e) });
    return FAILED;
  }
}
