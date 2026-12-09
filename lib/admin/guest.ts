// Guest access to the back office, made from the admin rather than in Vercel.
//
// A staff member presses "Make a guest passphrase" on the abandoned-checkouts
// page and sends what it shows to a teammate, who signs in with it at the
// Guest login and sees abandoned checkouts only (the "marketing" role). Only
// a salted scrypt hash is kept, in Redis; the passphrase is shown once.
//
// Every new passphrase, and turning access off, moves the generation on.
// A guest session names the generation it was made under, so the old
// passphrase stops working and everyone signed in with it is signed out.
//
// MARKETING_PASSWORD in Vercel still works beside this, as before.

import crypto from "node:crypto";
import { redisConfigured, redisPipeline } from "@/lib/redis";

const KEY = "qh:admin:guest";
const GEN = "qh:admin:guest-gen";

interface Stored {
  gen: number;
  salt: string;
  hash: string;
  createdAt: string;
}

export interface GuestAccess {
  on: boolean;
  /** When the current passphrase was made (ISO), or null when off. */
  createdAt: string | null;
}

/** Lower case, no look-alikes (no i, l, o, 0, 1): easy to read out and type. */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** Three groups of four, e.g. "k7pm-x9qd-4hwr": about 2^59 possibilities. */
function newPassphrase(): string {
  const group = () =>
    Array.from({ length: 4 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join("");
  return [group(), group(), group()].join("-");
}

/** Phones capitalise the first letter and add spaces; neither matters here. */
function digest(candidate: string, salt: string): Buffer {
  return crypto.scryptSync(candidate.trim().toLowerCase(), salt, 32);
}

async function readStored(): Promise<Stored | null> {
  if (!redisConfigured) return null;
  const [raw] = await redisPipeline([["GET", KEY]]);
  if (typeof raw !== "string") return null;
  try {
    const s = JSON.parse(raw) as Stored;
    return Number.isInteger(s.gen) && s.salt && s.hash ? s : null;
  } catch {
    return null;
  }
}

export async function guestAccess(): Promise<GuestAccess> {
  const s = await readStored();
  return { on: Boolean(s), createdAt: s?.createdAt ?? null };
}

/**
 * A new guest passphrase, replacing any earlier one. Returned once and never
 * stored: only its hash is kept.
 */
export async function createGuestPassphrase(now = new Date()): Promise<string> {
  const passphrase = newPassphrase();
  const salt = crypto.randomBytes(16).toString("hex");
  const [gen] = await redisPipeline([["INCR", GEN]]);
  const stored: Stored = {
    gen: Number(gen),
    salt,
    hash: digest(passphrase, salt).toString("hex"),
    createdAt: now.toISOString(),
  };
  await redisPipeline([["SET", KEY, JSON.stringify(stored)]]);
  return passphrase;
}

/** No guest passphrase, and every guest signed in with one is signed out. */
export async function turnOffGuestAccess(): Promise<void> {
  await redisPipeline([
    ["DEL", KEY],
    ["INCR", GEN],
  ]);
}

/** The generation the passphrase belongs to if it is the current one, else null. */
export async function matchGuestPassphrase(candidate: string): Promise<number | null> {
  const s = await readStored();
  if (!s || !candidate.trim()) return null;
  const a = digest(candidate, s.salt);
  const b = Buffer.from(s.hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? s.gen : null;
}

/** Whether a guest session made under this generation is still good. */
export async function guestGenerationCurrent(gen: number): Promise<boolean> {
  const s = await readStored();
  return Boolean(s) && s!.gen === gen;
}
