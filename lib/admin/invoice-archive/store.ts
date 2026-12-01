/**
 * Where the invoice folders are kept.
 *
 * The PDFs: Vercel Blob, in a private store (nothing opens without the store's
 * token, which only the server holds), at invoice-archive/<YYYY-MM>/<id>.pdf.
 * The list of what is filed: the shop's Upstash Redis, beside the manual
 * invoices.
 *
 *   qh:invarch:m:<YYYY-MM>   hash, invoice id → its entry (JSON)
 *   qh:invarch:where         hash, invoice id → { m: month, v: version, s: status }
 *   qh:invarch:lock          held while invoices are being filed
 *
 * The two always live together: both in the cloud, or (off Vercel, without
 * both connected, as in a local build) both under .data/invoice-archive, so a
 * laptop holding the live Redis keys but no Blob token can never list a PDF
 * in the live folders that only exists on that laptop.
 */
import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { del, get, put } from "@vercel/blob";
import { redisConfigured, redisPipeline } from "@/lib/redis";
import { isMonth, type ArchiveEntry } from "./types";

/**
 * Connecting a Blob store to the project adds BLOB_STORE_ID, and the SDK signs
 * in with the deployment's own OIDC token; stores connected before that
 * change added BLOB_READ_WRITE_TOKEN instead. The SDK finds either one itself
 * (OIDC first), so no token is passed to it here.
 */
const blobConnected = Boolean(process.env.BLOB_STORE_ID?.trim() || process.env.BLOB_READ_WRITE_TOKEN?.trim());
const inCloud = redisConfigured && blobConnected;
const onDisk = !inCloud && !process.env.VERCEL;

export const archiveAvailable = inCloud || onDisk;
/** For saying what is missing when it isn't available. */
export const archiveFilesAvailable = blobConnected || onDisk;
export const archiveIndexAvailable = redisConfigured || onDisk;
/** A local build, keeping both under .data. */
export const archiveOnDisk = onDisk;

const MONTH_KEY = (m: string) => `qh:invarch:m:${m}`;
const WHERE = "qh:invarch:where";
const LOCK = "qh:invarch:lock";
const DIR = path.join(process.cwd(), ".data", "invoice-archive");

export const isArchiveId = (id: string): boolean => /^(web-\d{1,12}|mi-[a-z0-9]{6,32})$/.test(id);

function assertPlace(month: string, id: string): void {
  // Both end up in a path, on disk or in the store.
  if (!isMonth(month) || !isArchiveId(id)) throw new Error(`Bad archive place ${month}/${id}`);
}

/* The PDFs ---------------------------------------------------------------- */

const blobPath = (month: string, id: string) => `invoice-archive/${month}/${id}.pdf`;

export async function savePdf(month: string, id: string, pdf: Buffer): Promise<void> {
  assertPlace(month, id);
  if (onDisk) {
    await fs.mkdir(path.join(DIR, month), { recursive: true });
    await fs.writeFile(path.join(DIR, month, `${id}.pdf`), pdf);
    return;
  }
  await put(blobPath(month, id), pdf, {
    access: "private",
    contentType: "application/pdf",
    addRandomSuffix: false,
    // A corrected manual invoice is filed again over its old copy.
    allowOverwrite: true,
  });
}

/** The PDF's bytes, as a stream, or null when it isn't there. */
export async function readPdf(month: string, id: string): Promise<ReadableStream<Uint8Array> | Uint8Array | null> {
  assertPlace(month, id);
  if (onDisk) {
    try {
      return new Uint8Array(await fs.readFile(path.join(DIR, month, `${id}.pdf`)));
    } catch {
      return null;
    }
  }
  // Not from the CDN's cache: a re-filed invoice must come back as filed.
  const r = await get(blobPath(month, id), { access: "private", useCache: false });
  return r?.statusCode === 200 ? r.stream : null;
}

async function removePdf(month: string, id: string): Promise<void> {
  assertPlace(month, id);
  if (onDisk) {
    await fs.rm(path.join(DIR, month, `${id}.pdf`), { force: true });
    return;
  }
  await del(blobPath(month, id));
}

/* The list ---------------------------------------------------------------- */

export interface Filed {
  m: string;
  v: string;
  s: string;
}

const INDEX_FILE = path.join(DIR, "index.json");

async function readDisk(): Promise<Record<string, ArchiveEntry>> {
  try {
    return (JSON.parse(await fs.readFile(INDEX_FILE, "utf8")) as { entries: Record<string, ArchiveEntry> }).entries;
  } catch {
    return {};
  }
}
async function writeDisk(entries: Record<string, ArchiveEntry>): Promise<void> {
  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(INDEX_FILE, JSON.stringify({ entries }, null, 2));
}

/** Upstash answers HGETALL with a flat [field, value, field, value…] list. */
function pairs(raw: unknown): [string, string][] {
  const list = Array.isArray(raw) ? (raw as string[]) : [];
  const out: [string, string][] = [];
  for (let i = 0; i + 1 < list.length; i += 2) out.push([list[i], list[i + 1]]);
  return out;
}

function parse<T>(s: string): T | null {
  try {
    return JSON.parse(s) as T;
  } catch {
    return null;
  }
}

/** Every filed invoice: where it is, and what it was made from. */
export async function filedIndex(): Promise<Map<string, Filed>> {
  if (onDisk) {
    const entries = await readDisk();
    return new Map(Object.values(entries).map((e) => [e.id, { m: e.month, v: e.version, s: e.status }]));
  }
  const [raw] = await redisPipeline([["HGETALL", WHERE]]);
  const out = new Map<string, Filed>();
  for (const [id, v] of pairs(raw)) {
    const f = parse<Filed>(v);
    if (f && isMonth(f.m)) out.set(id, f);
  }
  return out;
}

/** The invoices filed under one month. */
export async function listMonth(month: string): Promise<ArchiveEntry[]> {
  if (!isMonth(month)) return [];
  if (onDisk) return Object.values(await readDisk()).filter((e) => e.month === month);
  const [raw] = await redisPipeline([["HGETALL", MONTH_KEY(month)]]);
  return pairs(raw)
    .map(([, v]) => parse<ArchiveEntry>(v))
    .filter((e): e is ArchiveEntry => e !== null);
}

/** Every month with something filed, newest first, with its invoices. */
export async function listAllMonths(): Promise<{ month: string; entries: ArchiveEntry[] }[]> {
  const months = [...new Set([...(await filedIndex()).values()].map((f) => f.m))].sort().reverse();
  if (!months.length) return [];
  if (onDisk) {
    const all = Object.values(await readDisk());
    return months.map((month) => ({ month, entries: all.filter((e) => e.month === month) }));
  }
  const raws = await redisPipeline(months.map((m) => ["HGETALL", MONTH_KEY(m)]));
  return months.map((month, i) => ({
    month,
    entries: pairs(raws[i])
      .map(([, v]) => parse<ArchiveEntry>(v))
      .filter((e): e is ArchiveEntry => e !== null),
  }));
}

export async function getEntry(id: string): Promise<ArchiveEntry | null> {
  if (!isArchiveId(id)) return null;
  if (onDisk) return (await readDisk())[id] ?? null;
  const [where] = await redisPipeline([["HGET", WHERE, id]]);
  const f = typeof where === "string" ? parse<Filed>(where) : null;
  if (!f || !isMonth(f.m)) return null;
  const [raw] = await redisPipeline([["HGET", MONTH_KEY(f.m), id]]);
  return typeof raw === "string" ? parse<ArchiveEntry>(raw) : null;
}

/**
 * Files the PDF and its entry. When the invoice was filed under another month
 * before (a manual invoice whose date was corrected), the old copy goes.
 */
export async function fileInvoice(entry: ArchiveEntry, pdf: Buffer, before?: Filed): Promise<void> {
  await savePdf(entry.month, entry.id, pdf);
  await saveEntry(entry, before);
  if (before && before.m !== entry.month) await removePdf(before.m, entry.id).catch(() => undefined);
}

/** Writes an entry (a status change needs no new PDF). */
export async function saveEntry(entry: ArchiveEntry, before?: Filed): Promise<void> {
  assertPlace(entry.month, entry.id);
  const moved = before && before.m !== entry.month ? before.m : null;
  if (onDisk) {
    const entries = await readDisk();
    entries[entry.id] = entry;
    await writeDisk(entries);
    return;
  }
  await redisPipeline([
    ["HSET", MONTH_KEY(entry.month), entry.id, JSON.stringify(entry)],
    ["HSET", WHERE, entry.id, JSON.stringify({ m: entry.month, v: entry.version, s: entry.status } satisfies Filed)],
    ...(moved ? [["HDEL", MONTH_KEY(moved), entry.id]] : []),
  ]);
}

/* One filing run at a time ------------------------------------------------ */

/**
 * Two runs at once (two tabs, or a tab and the daily job) would make the same
 * PDFs twice. The lock outlives the longest run (60 s) and is released early
 * by its holder.
 */
export async function takeLock(): Promise<string | null> {
  if (onDisk) return "local";
  const token = crypto.randomBytes(8).toString("hex");
  const [got] = await redisPipeline([["SET", LOCK, token, "NX", "EX", 90]]);
  return got === "OK" ? token : null;
}

export async function releaseLock(token: string): Promise<void> {
  if (onDisk) return;
  const [held] = await redisPipeline([["GET", LOCK]]);
  if (held === token) await redisPipeline([["DEL", LOCK]]);
}
