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
    raw[y * stride] = 0;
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

function cov(dist, pxScale) {
  return Math.min(1, Math.max(0, 0.5 - dist * pxScale));
}

/**
 * Renders the minimalist ChatGPT-inspired icon with a dark obsidian base,
 * crisp white study card, subtle green progress accent, and a true Swiss flag
 * badge (white cross on red).
 */
function renderIcon(size, { fullBleed = false, contentScale = 1 } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const aaScale = scale * contentScale;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const rawU = (x + 0.5) / scale;
      const rawV = (y + 0.5) / scale;

      // Subtle obsidian vertical gradient (#1E1E22 -> #0D0D0F)
      const t = Math.min(1, Math.max(0, (rawV * 0.85 + rawU * 0.15) / 512));
      const bgR = Math.round(30 * (1 - t) + 13 * t);
      const bgG = Math.round(30 * (1 - t) + 13 * t);
      const bgB = Math.round(34 * (1 - t) + 15 * t);

      if (fullBleed) {
        rgba[idx] = bgR;
        rgba[idx + 1] = bgG;
        rgba[idx + 2] = bgB;
        rgba[idx + 3] = 255;
      } else {
        const bgDist = sdRoundedRect(rawU, rawV, 256, 256, 256, 256, 112);
        const bgAlpha = cov(bgDist, scale);
        rgba[idx] = bgR;
        rgba[idx + 1] = bgG;
        rgba[idx + 2] = bgB;
        rgba[idx + 3] = Math.round(bgAlpha * 255);
        if (bgAlpha <= 0) continue;
      }

      // Scaled coordinates for content inside maskable safe zone
      const u = 256 + (rawU - 256) / contentScale;
      const v = 256 + (rawV - 256) / contentScale;

      // Back layered flashcard (centered deck perspective)
      const backDist = sdRoundedRect(u, v, 246, 236, 104, 88, 28);
      blend(rgba, idx, 255, 255, 255, cov(backDist, aaScale) * 0.16);

      // Main crisp white study card
      const cardDist = sdRoundedRect(u, v, 246, 270, 122, 98, 30);
      blend(rgba, idx, 255, 255, 255, cov(cardDist, aaScale));

      // Minimalist text & progress bars inside white card
      const bar1 = sdRoundedRect(u, v, 217, 237, 55, 9, 9);
      blend(rgba, idx, 13, 13, 13, cov(bar1, aaScale));

      const bar2 = sdRoundedRect(u, v, 239, 275, 77, 7, 7);
      blend(rgba, idx, 161, 161, 170, cov(bar2, aaScale));

      const bar3 = sdRoundedRect(u, v, 200, 313, 38, 7, 7);
      blend(rgba, idx, 22, 163, 74, cov(bar3, aaScale));

      // Dark cutout ring behind Swiss flag badge
      const ringDist = sdRoundedRect(u, v, 348, 180, 56, 56, 26);
      blend(rgba, idx, 21, 21, 24, cov(ringDist, aaScale));

      // Swiss red flag square
      const flagDist = sdRoundedRect(u, v, 348, 180, 46, 46, 18);
      blend(rgba, idx, 213, 43, 30, cov(flagDist, aaScale));

      // Crisp WHITE Swiss cross
      const vBar = sdRoundedRect(u, v, 348, 180, 9, 26, 3);
      const hBar = sdRoundedRect(u, v, 348, 180, 26, 9, 3);
      const crossDist = Math.min(vBar, hBar);
      blend(rgba, idx, 255, 255, 255, cov(crossDist, aaScale));
    }
  }

  return encodePng(size, size, rgba);
}

fs.writeFileSync(path.join(outDir, 'icon-192.png'), renderIcon(192, { fullBleed: false }));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), renderIcon(512, { fullBleed: false }));
fs.writeFileSync(
  path.join(outDir, 'icon-512-maskable.png'),
  renderIcon(512, { fullBleed: true, contentScale: 0.9 })
);
fs.writeFileSync(
  path.join(outDir, 'apple-touch-icon-180.png'),
  renderIcon(180, { fullBleed: true, contentScale: 0.96 })
);

console.log('Generated minimalist icons in public/icons');
