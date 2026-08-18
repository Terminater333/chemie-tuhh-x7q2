/* Erzeugt icon-192.png und icon-512.png ohne Fremdbibliotheken.
   Dunkler Hintergrund, hellblaues "C" mit tiefgestellter 2 - passend zur App. */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let c, table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function chunk(typ, daten) {
  const len = Buffer.alloc(4); len.writeUInt32BE(daten.length);
  const t = Buffer.from(typ, 'ascii');
  const crcBuf = Buffer.alloc(4); crcBuf.writeUInt32BE(crc32(Buffer.concat([t, daten])));
  return Buffer.concat([len, t, daten, crcBuf]);
}

function png(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const roh = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    roh[y * (width * 4 + 1)] = 0;
    rgba.copy(roh, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(roh, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

// --- winzige Bitmap-Schrift fuer "C" und "2" (5x7, hochskaliert)
const GLYPH = {
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111']
};

function male(size) {
  const buf = Buffer.alloc(size * size * 4);
  const bg = [0x14, 0x1a, 0x22], fg = [0x6a, 0xb0, 0xff], fg2 = [0x3e, 0xcf, 0x8e];
  const r = size * 0.22;   // Eckenradius
  function setz(x, y, c, a) {
    const i = (y * size + x) * 4;
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = a;
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // abgerundetes Quadrat
      const dx = Math.max(r - x, x - (size - 1 - r), 0);
      const dy = Math.max(r - y, y - (size - 1 - r), 0);
      const d = Math.sqrt(dx * dx + dy * dy);
      const a = d <= r ? 255 : (d <= r + 1 ? Math.round(255 * (r + 1 - d)) : 0);
      setz(x, y, bg, a);
    }
  }
  function glyph(zeichen, ox, oy, skala, farbe) {
    const g = GLYPH[zeichen];
    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        if (g[gy][gx] !== '1') continue;
        for (let y = 0; y < skala; y++) {
          for (let x = 0; x < skala; x++) {
            const px = ox + gx * skala + x, py = oy + gy * skala + y;
            if (px >= 0 && py >= 0 && px < size && py < size) setz(px, py, farbe, 255);
          }
        }
      }
    }
  }
  const s = Math.round(size / 11);          // Skala fuer das grosse C
  glyph('C', Math.round(size * 0.22), Math.round(size * 0.26), s, fg);
  const s2 = Math.max(1, Math.round(s * 0.55));
  glyph('2', Math.round(size * 0.60), Math.round(size * 0.52), s2, fg2);
  return buf;
}

const out = path.resolve(__dirname, '..');
for (const size of [192, 512]) {
  fs.writeFileSync(path.join(out, 'icon-' + size + '.png'), png(size, size, male(size)));
  console.log('geschrieben: icon-' + size + '.png');
}
