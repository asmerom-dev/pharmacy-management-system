/**
 * fix-png.js
 * Pure Node.js PNG editor — no npm deps needed.
 * Reads pills-accent.png, makes the top 30 rows fully transparent
 * (erasing ghost text), and writes the result.
 */

const fs = require('fs');
const zlib = require('zlib');

const inputPath = 'frontend/public/pills-accent.png';
const outputPath = 'frontend/public/pills-accent.png';

const data = fs.readFileSync(inputPath);

// ---- PNG parser ----
function parsePNG(buf) {
  // Check magic
  const magic = buf.slice(0, 8).toString('hex');
  if (magic !== '89504e470d0a1a0a') throw new Error('Not a PNG: ' + magic);

  const chunks = [];
  let offset = 8;
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.slice(offset + 4, offset + 8).toString('ascii');
    const chunkData = buf.slice(offset + 8, offset + 8 + length);
    chunks.push({ type, data: chunkData });
    offset += 12 + length;
  }
  return chunks;
}

function getIHDR(chunks) {
  const ihdr = chunks.find(c => c.type === 'IHDR');
  return {
    width: ihdr.data.readUInt32BE(0),
    height: ihdr.data.readUInt32BE(4),
    bitDepth: ihdr.data[8],
    colorType: ihdr.data[9],
  };
}

function decompressIDAT(chunks) {
  const idatChunks = chunks.filter(c => c.type === 'IDAT');
  const compressed = Buffer.concat(idatChunks.map(c => c.data));
  return zlib.inflateSync(compressed);
}

function reconstructPixels(raw, width, height, colorType) {
  // colorType 6 = RGBA (4 bytes per pixel)
  if (colorType !== 6) throw new Error('Only RGBA (colorType=6) supported, got ' + colorType);
  const bytesPerPixel = 4;
  const bytesPerRow = width * bytesPerPixel;
  const pixels = Buffer.alloc(height * bytesPerRow);

  let rawOffset = 0;
  for (let y = 0; y < height; y++) {
    const filterType = raw[rawOffset++];
    const rowStart = y * bytesPerRow;

    for (let x = 0; x < bytesPerRow; x++) {
      const rawByte = raw[rawOffset + x];
      let val = rawByte;

      if (filterType === 0) {
        // None
        val = rawByte;
      } else if (filterType === 1) {
        // Sub
        const a = x >= bytesPerPixel ? pixels[rowStart + x - bytesPerPixel] : 0;
        val = (rawByte + a) & 0xFF;
      } else if (filterType === 2) {
        // Up
        const b = y > 0 ? pixels[rowStart - bytesPerRow + x] : 0;
        val = (rawByte + b) & 0xFF;
      } else if (filterType === 3) {
        // Average
        const a = x >= bytesPerPixel ? pixels[rowStart + x - bytesPerPixel] : 0;
        const b = y > 0 ? pixels[rowStart - bytesPerRow + x] : 0;
        val = (rawByte + Math.floor((a + b) / 2)) & 0xFF;
      } else if (filterType === 4) {
        // Paeth
        const a = x >= bytesPerPixel ? pixels[rowStart + x - bytesPerPixel] : 0;
        const b = y > 0 ? pixels[rowStart - bytesPerRow + x] : 0;
        const c = (y > 0 && x >= bytesPerPixel) ? pixels[rowStart - bytesPerRow + x - bytesPerPixel] : 0;
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        const pr = pa <= pb && pa <= pc ? a : (pb <= pc ? b : c);
        val = (rawByte + pr) & 0xFF;
      }

      pixels[rowStart + x] = val;
    }
    rawOffset += bytesPerRow;
  }
  return pixels;
}

function refilterAndCompress(pixels, width, height) {
  const bytesPerPixel = 4;
  const bytesPerRow = width * bytesPerPixel;
  // Use filter type 0 (None) for simplicity
  const rawRows = Buffer.alloc(height * (bytesPerRow + 1));
  for (let y = 0; y < height; y++) {
    rawRows[y * (bytesPerRow + 1)] = 0; // filter = None
    pixels.copy(rawRows, y * (bytesPerRow + 1) + 1, y * bytesPerRow, (y + 1) * bytesPerRow);
  }
  return zlib.deflateSync(rawRows, { level: 9 });
}

function crc32(buf) {
  const table = makeCRCTable();
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

let _crcTable = null;
function makeCRCTable() {
  if (_crcTable) return _crcTable;
  _crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    _crcTable[n] = c;
  }
  return _crcTable;
}

function writeChunk(type, chunkData) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(chunkData.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, chunkData])), 0);
  return Buffer.concat([len, typeBuf, chunkData, crcBuf]);
}

function writePNG(ihdrChunk, pixels, width, height) {
  const magic = Buffer.from('89504e470d0a1a0a', 'hex');
  const compressed = refilterAndCompress(pixels, width, height);
  return Buffer.concat([
    magic,
    writeChunk('IHDR', ihdrChunk.data),
    writeChunk('IDAT', compressed),
    writeChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- Main ----
console.log('Reading PNG...');
const chunks = parsePNG(data);
const { width, height, colorType } = getIHDR(chunks);
console.log(`Dimensions: ${width}x${height}, colorType: ${colorType}`);

const rawDecompressed = decompressIDAT(chunks);
const pixels = reconstructPixels(rawDecompressed, width, height, colorType);

// --- Diagnostic: check top rows for content ---
const bytesPerPixel = 4;
for (let y = 0; y < Math.min(50, height); y++) {
  let nonTransparent = 0;
  for (let x = 0; x < width; x++) {
    const alpha = pixels[(y * width + x) * bytesPerPixel + 3];
    if (alpha > 20) nonTransparent++;
  }
  if (nonTransparent > 0) console.log(`Row ${y}: ${nonTransparent} visible pixels`);
}

// --- EDIT: Make top 32 rows fully transparent ---
// This erases the baked ghost text "Owner & Pharmacist Access Portal"
const CLIP_ROWS = 32;
console.log(`\nClearing top ${CLIP_ROWS} rows (ghost text area)...`);
for (let y = 0; y < Math.min(CLIP_ROWS, height); y++) {
  for (let x = 0; x < width; x++) {
    const idx = (y * width + x) * bytesPerPixel;
    pixels[idx + 3] = 0; // set alpha to 0
  }
}

// --- EDIT: Also fade rows 32-45 for smooth transition ---
for (let y = CLIP_ROWS; y < Math.min(CLIP_ROWS + 14, height); y++) {
  const fadeAlpha = Math.round(((y - CLIP_ROWS) / 14) * 255);
  for (let x = 0; x < width; x++) {
    const idx = (y * width + x) * bytesPerPixel;
    const currentAlpha = pixels[idx + 3];
    pixels[idx + 3] = Math.min(currentAlpha, fadeAlpha);
  }
}

console.log('Re-encoding PNG...');
const ihdrChunk = chunks.find(c => c.type === 'IHDR');
const output = writePNG(ihdrChunk, pixels, width, height);
fs.writeFileSync(outputPath, output);
console.log(`Done! Wrote ${output.length} bytes to ${outputPath}`);
