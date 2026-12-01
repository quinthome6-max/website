/**
 * A ZIP archive with its files stored as they are, uncompressed. PDFs are
 * compressed already, so deflating them again would save next to nothing, and
 * a stored archive needs no library: a header before each file, then a
 * directory at the end. File names are UTF-8 (flag bit 11), so a buyer's name
 * in Devanagari survives.
 *
 * Pure, for the browser: the invoice folders build a month's ZIP there.
 * Limits: under 65,535 files and 4 GB, far beyond a month of invoices.
 */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** MS-DOS date and time, as ZIP records them (local time, two-second steps). */
function dos(d: Date): { time: number; date: number } {
  const year = Math.min(Math.max(d.getFullYear(), 1980), 2107);
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
    date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

export interface ZipFile {
  name: string;
  data: Uint8Array;
  date?: Date;
}

export function zip(files: ZipFile[]): Uint8Array<ArrayBuffer> {
  if (files.length > 0xfffe) throw new Error("Too many files for one ZIP");
  const enc = new TextEncoder();
  const items = files.map((f) => {
    const name = enc.encode(f.name);
    return { name, data: f.data, crc: crc32(f.data), ...dos(f.date ?? new Date()) };
  });

  const localSize = items.reduce((t, i) => t + 30 + i.name.length + i.data.length, 0);
  const centralSize = items.reduce((t, i) => t + 46 + i.name.length, 0);
  if (localSize + centralSize > 0xffffffff) throw new Error("Too large for one ZIP");

  const out = new Uint8Array(localSize + centralSize + 22);
  const v = new DataView(out.buffer);
  let p = 0;
  const u16 = (n: number) => { v.setUint16(p, n, true); p += 2; };
  const u32 = (n: number) => { v.setUint32(p, n >>> 0, true); p += 4; };
  const bytes = (b: Uint8Array) => { out.set(b, p); p += b.length; };

  const offsets: number[] = [];
  for (const i of items) {
    offsets.push(p);
    u32(0x04034b50); // local file header
    u16(20); // version needed: 2.0
    u16(0x0800); // UTF-8 names
    u16(0); // stored
    u16(i.time);
    u16(i.date);
    u32(i.crc);
    u32(i.data.length);
    u32(i.data.length);
    u16(i.name.length);
    u16(0); // no extra field
    bytes(i.name);
    bytes(i.data);
  }

  const centralStart = p;
  items.forEach((i, n) => {
    u32(0x02014b50); // central directory header
    u16(20); // made by: 2.0
    u16(20); // version needed
    u16(0x0800);
    u16(0);
    u16(i.time);
    u16(i.date);
    u32(i.crc);
    u32(i.data.length);
    u32(i.data.length);
    u16(i.name.length);
    u16(0); // extra
    u16(0); // comment
    u16(0); // disk
    u16(0); // internal attributes
    u32(0); // external attributes
    u32(offsets[n]);
    bytes(i.name);
  });

  const centralEnd = p;
  u32(0x06054b50); // end of central directory
  u16(0);
  u16(0);
  u16(items.length);
  u16(items.length);
  u32(centralEnd - centralStart);
  u32(centralStart);
  u16(0); // no comment
  return out;
}
