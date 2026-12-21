// Draws the placeholder toolbar icons (a window with a side panel) as PNGs.
// No dependencies: writes the PNG bytes by hand. Run: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const outDir = fileURLToPath(new URL('../extension/icons/', import.meta.url));
const ACCENT = [109, 93, 252];
const WHITE = [255, 255, 255];

function crc32(buf) {
  let c = ~0;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function pixel(x, y, size) {
  const r = size * 0.22; // corner radius
  const inside = (cx, cy) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  const lo = r;
  const hi = size - 1 - r;
  const inCorner =
    (x < lo && y < lo && !inside(lo, lo)) ||
    (x > hi && y < lo && !inside(hi, lo)) ||
    (x < lo && y > hi && !inside(lo, hi)) ||
    (x > hi && y > hi && !inside(hi, hi));
  if (inCorner) return [0, 0, 0, 0];

  // White panel on the right third, inset from the edges.
  const pad = Math.max(2, Math.round(size * 0.2));
  const panelLeft = Math.round(size * 0.58);
  const inPanel = x >= panelLeft && x < size - pad && y >= pad && y < size - pad;
  return [...(inPanel ? WHITE : ACCENT), 255];
}

function png(size) {
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = [0];
    for (let x = 0; x < size; x++) row.push(...pixel(x, y, size));
    rows.push(Buffer.from(row));
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [16, 32, 48, 128]) {
  writeFileSync(`${outDir}icon-${size}.png`, png(size));
}
console.log('Icons written to', outDir);
