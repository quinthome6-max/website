// "Notify me when it's back" requests from sold-out product pages, kept in the
// site's own Redis (the database reviews, subscribers and abandoned checkouts
// use) and listed for staff at /admin/subscribers. Nothing is sent
// automatically: staff message the people waiting once the item is restocked,
// then clear the list for it.
//
//   qh:rs:list            hash, request id → JSON RestockRequest
//   qh:rs:rl:<addr hash>  counter, requests from one address this hour
//
// Locally there is no Redis, so outside production the same records go to
// .data/restock.json, to let the flow be tried end to end. Production never
// falls back.
import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { redisConfigured, redisPipeline } from "@/lib/redis";

export interface RestockRequest {
  id: string;
  /** Product page it came from, e.g. "monolith". */
  slug: string;
  product: string;
  /** The finish or size that was sold out, when the product has more than one. */
  variant: string;
  /** An email address or a phone number, as typed (trimmed). */
  contact: string;
  kind: "email" | "phone";
  createdAt: string;
}

const LIST = "qh:rs:list";
const rlKey = (address: string) => `qh:rs:rl:${address}`;
/** Requests allowed from one address per hour. */
const HOURLY_LIMIT = 6;

const useFile = !redisConfigured && process.env.NODE_ENV !== "production";
export const restockAvailable = redisConfigured || useFile;

export class RateLimited extends Error {}

/** A non-reversible key for the visitor's address, for rate limiting only. */
export function addressKey(ip: string): string {
  return crypto.createHash("sha256").update(`qh-restock:${ip}`).digest("hex").slice(0, 24);
}

/** The same person asking twice for the same item is one request. */
function requestId(slug: string, variant: string, contact: string): string {
  return crypto
    .createHash("sha256")
    .update(`${slug}|${variant}|${contact.toLowerCase().replace(/[\s-]/g, "")}`)
    .digest("hex")
    .slice(0, 20);
}

interface FileDb {
  list: Record<string, string>;
  rl: Record<string, { n: number; until: number }>;
}
const FILE = path.join(process.cwd(), ".data", "restock.json");

async function readFileDb(): Promise<FileDb> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as FileDb;
  } catch {
    return { list: {}, rl: {} };
  }
}

async function writeFileDb(db: FileDb): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(db, null, 2));
}

function parse(raw: unknown): RestockRequest | null {
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as RestockRequest;
  } catch {
    return null;
  }
}

/** Records a request; true if it is new, false if it was already on the list. */
export async function addRestockRequest(
  input: Omit<RestockRequest, "id" | "createdAt">,
  address: string
): Promise<boolean> {
  const id = requestId(input.slug, input.variant, input.contact);
  const record: RestockRequest = { ...input, id, createdAt: new Date().toISOString() };

  if (useFile) {
    const db = await readFileDb();
    const now = Date.now();
    const rl = db.rl[address];
    const n = rl && rl.until > now ? rl.n + 1 : 1;
    db.rl[address] = { n, until: rl && rl.until > now ? rl.until : now + 3_600_000 };
    if (n > HOURLY_LIMIT) {
      await writeFileDb(db);
      throw new RateLimited();
    }
    const isNew = !db.list[id];
    if (isNew) db.list[id] = JSON.stringify(record);
    await writeFileDb(db);
    return isNew;
  }

  const [count, , added] = await redisPipeline([
    ["INCR", rlKey(address)],
    ["EXPIRE", rlKey(address), 3600, "NX"],
    ["HSETNX", LIST, id, JSON.stringify(record)],
  ]);
  if (Number(count) > HOURLY_LIMIT) {
    // Undo the write: a flood from one address should not fill the list.
    if (Number(added) === 1) await redisPipeline([["HDEL", LIST, id]]);
    throw new RateLimited();
  }
  return Number(added) === 1;
}

/** Everyone waiting, newest first. */
export async function listRestockRequests(): Promise<RestockRequest[]> {
  let raw: unknown[];
  if (useFile) {
    raw = Object.values((await readFileDb()).list);
  } else {
    const [all] = await redisPipeline([["HVALS", LIST]]);
    raw = Array.isArray(all) ? all : [];
  }
  return raw
    .map(parse)
    .filter((r): r is RestockRequest => r !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Removes the given requests (e.g. everyone waiting for an item now back). */
export async function removeRestockRequests(ids: string[]): Promise<void> {
  const clean = ids.filter((id) => /^[a-f0-9]{20}$/.test(id));
  if (!clean.length) return;
  if (useFile) {
    const db = await readFileDb();
    for (const id of clean) delete db.list[id];
    await writeFileDb(db);
    return;
  }
  await redisPipeline([["HDEL", LIST, ...clean]]);
}
