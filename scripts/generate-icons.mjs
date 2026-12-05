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
 * Renders the Swiss flag app icon: bold Swiss crimson background (#E53226 -> #C41B12)
 * with a crisp centered white Swiss cross in authentic 20:6 proportions.
 */
function renderSwissFlagIcon(size, { fullBleed = false, contentScale = 1 } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const aaScale = scale * contentScale;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const rawU = (x + 0.5) / scale;
      const rawV = (y + 0.5) / scale;

      // Authentic vibrant Swiss red subtle diagonal gradient (#E53226 -> #C41B12)
      const t = Math.min(1, Math.max(0, (rawV * 0.72 + rawU * 0.28) / 512));
      const bgR = Math.round(229 * (1 - t) + 196 * t);
      const bgG = Math.round(50 * (1 - t) + 27 * t);
      const bgB = Math.round(38 * (1 - t) + 18 * t);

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

      // Scaled coordinates for cross inside safe zone
      const u = 256 + (rawU - 256) / contentScale;
      const v = 256 + (rawV - 256) / contentScale;

      // Subtle soft drop shadow beneath cross for iOS depth
      const shV = sdRoundedRect(u, v - 5, 256, 256, 48, 160, 12);
      const shH = sdRoundedRect(u, v - 5, 256, 256, 160, 48, 12);
      const shDist = Math.min(shV, shH);
      const shAlpha = Math.max(0, 1 - Math.max(0, shDist) / 18) * 0.16;
      blend(rgba, idx, 105, 10, 6, shAlpha);

      // Pure white Swiss cross (320x96 bars, 12px gentle rounding)
      const vBar = sdRoundedRect(u, v, 256, 256, 48, 160, 12);
      const hBar = sdRoundedRect(u, v, 256, 256, 160, 48, 12);
      const crossDist = Math.min(vBar, hBar);
      blend(rgba, idx, 255, 255, 255, cov(crossDist, aaScale));
    }
  }

  return encodePng(size, size, rgba);
}

fs.writeFileSync(path.join(outDir, 'icon-192.png'), renderSwissFlagIcon(192, { fullBleed: false }));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), renderSwissFlagIcon(512, { fullBleed: false }));
fs.writeFileSync(
  path.join(outDir, 'icon-512-maskable.png'),
  renderSwissFlagIcon(512, { fullBleed: true, contentScale: 0.82 })
);
fs.writeFileSync(
  path.join(outDir, 'apple-touch-icon-180.png'),
  renderSwissFlagIcon(180, { fullBleed: true, contentScale: 0.94 })
);

console.log('Generated Swiss flag icons in public/icons');
