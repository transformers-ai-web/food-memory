// Draws the icons and store promo tile with Node built-ins only.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const root = path.resolve(__dirname, '..');
const green = [36, 91, 62], cream = [255, 248, 235], pale = [232, 240, 229];
function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]), length = Buffer.alloc(4), crc = Buffer.alloc(4);
  length.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}
// shade(x, y) returns [r, g, b] or null for transparent; 4x4 samples smooth edges.
function png(width, height, alpha, shade) {
  const channels = alpha ? 4 : 3, rows = Buffer.alloc((width * channels + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const sum = [0, 0, 0]; let hits = 0;
    for (let i = 0; i < 16; i++) {
      const color = shade(x + (i % 4 + 0.5) / 4, y + (Math.floor(i / 4) + 0.5) / 4);
      if (color) { hits++; color.forEach((value, c) => { sum[c] += value; }); }
    }
    const at = y * (width * channels + 1) + 1 + x * channels;
    for (let c = 0; c < 3; c++) rows[at + c] = hits ? Math.round(sum[c] / hits) : 0;
    if (alpha) rows[at + 3] = Math.round(hits / 16 * 255);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = alpha ? 6 : 2;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// Artwork in a 0..1 square: a cream bookmark holding a steaming bowl, on a rounded green tile.
function mark(u, v) {
  const rounded = (x0, y0, x1, y1, r) => u >= x0 && u <= x1 && v >= y0 && v <= y1
    && Math.hypot(Math.max(x0 + r - u, 0, u - x1 + r), Math.max(y0 + r - v, 0, v - y1 + r)) <= r;
  if (!rounded(0, 0, 1, 1, 0.22)) return null;
  const bookmark = u >= 0.22 && u <= 0.78 && v >= 0.1 && v <= 0.9 - 0.17 * (1 - Math.abs(u - 0.5) / 0.28);
  if (!bookmark) return green;
  const bowl = (v >= 0.45 && Math.hypot(u - 0.5, v - 0.45) <= 0.21) || rounded(0.26, 0.43, 0.74, 0.48, 0.025);
  const steam = v > 0.19 && v < 0.37 && [0.41, 0.5, 0.59].some(x => Math.abs(u - x - 0.018 * Math.sin((v - 0.19) * 34)) < 0.019);
  return bowl || steam ? green : cream;
}
function write(file, data) {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), data);
}
// The 128px store icon keeps 16px of transparent padding; small sizes use the full canvas.
for (const [size, pad] of [[16, 0], [32, 1], [48, 3], [128, 16]]) {
  write(`extension/icons/icon${size}.png`, png(size, size, true, (x, y) => mark((x - pad) / (size - 2 * pad), (y - pad) / (size - 2 * pad))));
}
write('store/promo-440x280.png', png(440, 280, false, (x, y) => mark((x - 130) / 180, (y - 50) / 180) || pale));
