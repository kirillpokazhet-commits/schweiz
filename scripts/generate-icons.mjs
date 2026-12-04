import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function sdRoundedRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function blend(dst, idx, r, g, b, alpha) {
  if (alpha <= 0) return;
  const a = Math.min(1, Math.max(0, alpha));
  const inv = 1 - a;
  dst[idx] = Math.round(dst[idx] * inv + r * a);
  dst[idx + 1] = Math.round(dst[idx + 1] * inv + g * a);
  dst[idx + 2] = Math.round(dst[idx + 2] * inv + b * a);
  dst[idx + 3] = 255;
}

function renderIcon(size, maskablePadding = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 512;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = (x + 0.5) / scale;
      const v = (y + 0.5) / scale;

      // Diagonal Swiss red gradient background
      const t = (u + v) / 1024;
      const bgR = Math.round(227 * (1 - t) + 184 * t);
      const bgG = Math.round(56 * (1 - t) + 29 * t);
      const bgB = Math.round(43 * (1 - t) + 19 * t);

      if (maskablePadding) {
        rgba[idx] = bgR;
        rgba[idx + 1] = bgG;
        rgba[idx + 2] = bgB;
        rgba[idx + 3] = 255;
      } else {
        const bgDist = sdRoundedRect(u, v, 256, 256, 256, 256, 112);
        const bgAlpha = Math.min(1, Math.max(0, 0.5 - bgDist * scale));
        rgba[idx] = bgR;
        rgba[idx + 1] = bgG;
        rgba[idx + 2] = bgB;
        rgba[idx + 3] = Math.round(bgAlpha * 255);
      }

      // Outer translucent card
      const outerDist = sdRoundedRect(u, v, 256, 256, 164, 150, 44);
      const outerAlpha = Math.min(1, Math.max(0, 0.5 - outerDist * scale));
      blend(rgba, idx, 255, 255, 255, outerAlpha * 0.16);

      // Inner crisp white card
      const cardDist = sdRoundedRect(u, v, 256, 256, 140, 126, 32);
      const cardAlpha = Math.min(1, Math.max(0, 0.5 - cardDist * scale));
      blend(rgba, idx, 255, 255, 255, cardAlpha);

      // Swiss cross vertical & horizontal bars
      const vBar = sdRoundedRect(u, v, 256, 256, 26, 74, 10);
      const hBar = sdRoundedRect(u, v, 256, 256, 74, 26, 10);
      const crossDist = Math.min(vBar, hBar);
      const crossAlpha = Math.min(1, Math.max(0, 0.5 - crossDist * scale));
      blend(rgba, idx, 213, 43, 30, crossAlpha);

      // Subtle slate progress bar accent
      const lineDist = sdRoundedRect(u, v, 256, 354, 80, 6, 6);
      const lineAlpha = Math.min(1, Math.max(0, 0.5 - lineDist * scale));
      blend(rgba, idx, 226, 232, 240, lineAlpha);
    }
  }

  return encodePng(size, size, rgba);
}

fs.writeFileSync(path.join(outDir, 'icon-192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon-180.png'), renderIcon(180, true));
console.log('Generated PNG icons in public/icons');
