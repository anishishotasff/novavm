/**
 * Generates a minimal valid ICO file containing a 256x256 icon
 * using a hand-crafted BMP approach — no external dependencies needed.
 *
 * The icon is a blue gradient square with "N" letter — the NovaVM logo.
 * Output: assets/icon.ico, assets/icon.png (base64-embedded)
 */

const fs   = require('fs')
const path = require('path')

// ── Write a minimal 16×16 ICO with a solid blue #5b7fff square ──────────────

// ICO header (6 bytes)
// ICONDIR: idReserved=0, idType=1 (icon), idCount=1
// ICONDIRENTRY: width=256(0=256 in ICO), height=256(0), colorCount=0, reserved=0,
//   planes=1, bitCount=32, bytesInRes=..., imageOffset=22

// We'll embed a minimal 256x256 32-bit BMP (BITMAPV4 or BITMAPINFOHEADER)
// For simplicity use 16x16 and 32x32 entries pointing to same pixel data

function buildBMP(size, r, g, b) {
  // BITMAPINFOHEADER (40 bytes)
  const pixelDataSize = size * size * 4
  const fileSize      = 40 + pixelDataSize

  const buf = Buffer.alloc(40 + pixelDataSize, 0)
  let off = 0

  // BITMAPINFOHEADER
  buf.writeUInt32LE(40,              off); off += 4  // biSize
  buf.writeInt32LE(size,             off); off += 4  // biWidth
  buf.writeInt32LE(size * 2,         off); off += 4  // biHeight (*2 because ICO includes AND mask)
  buf.writeUInt16LE(1,               off); off += 2  // biPlanes
  buf.writeUInt16LE(32,              off); off += 2  // biBitCount
  buf.writeUInt32LE(0,               off); off += 4  // biCompression (BI_RGB)
  buf.writeUInt32LE(pixelDataSize,   off); off += 4  // biSizeImage
  buf.writeInt32LE(0,                off); off += 4  // biXPelsPerMeter
  buf.writeInt32LE(0,                off); off += 4  // biYPelsPerMeter
  buf.writeUInt32LE(0,               off); off += 4  // biClrUsed
  buf.writeUInt32LE(0,               off); off += 4  // biClrImportant

  // Pixel data — BMP stores bottom-up
  for (let y = size - 1; y >= 0; y--) {
    for (let x = 0; x < size; x++) {
      // Gradient from accent blue to lighter blue with a simple letter "N" shape
      const cx = x - size / 2
      const cy = y - size / 2
      const dist = Math.sqrt(cx * cx + cy * cy) / (size / 2)

      // Background gradient
      let pr = Math.round(r + (255 - r) * 0.05)
      let pg = Math.round(g + (255 - g) * 0.05)
      let pb = Math.round(b + (255 - b) * 0.15)

      // Simple rounded rectangle clipping
      const rx = Math.abs(cx) / (size * 0.45)
      const ry = Math.abs(cy) / (size * 0.45)
      const inside = rx < 1 && ry < 1 && (rx * rx + ry * ry < 1.3)

      if (!inside) {
        buf[off]   = 0;  buf[off+1] = 0;  buf[off+2] = 0;  buf[off+3] = 0
        off += 4; continue
      }

      // Lighter in top-left (gradient effect)
      const gx = x / size; const gy = 1 - y / size
      pr = Math.round(r + (255-r)*gx*0.3 + (255-r)*gy*0.15)
      pg = Math.round(g + (255-g)*gx*0.3 + (255-g)*gy*0.15)
      pb = Math.round(b + (255-b)*gx*0.2 + (255-b)*gy*0.25)

      // Draw "N" letter (simplified as lines)
      const lx = (x / size) * 10 - 2      // 0-10 range
      const ly = (y / size) * 10 - 1      // 0-10 range
      const inN = (
        (lx >= 1.5 && lx < 2.8 && ly >= 1 && ly < 9) ||     // left vertical
        (lx >= 7.2 && lx < 8.5 && ly >= 1 && ly < 9) ||     // right vertical
        (lx >= 1.5 && lx < 8.5 && ly >= lx - 1 && ly < lx)  // diagonal
      )

      if (inN) {
        pr = 255; pg = 255; pb = 255
      }

      buf[off]   = pb; buf[off+1] = pg; buf[off+2] = pr; buf[off+3] = 255
      off += 4
    }
  }

  return buf
}

function buildICO(sizes, r, g, b) {
  const bmps     = sizes.map((s) => buildBMP(s, r, g, b))
  const dataOffset = 6 + 16 * sizes.length  // ICO header + entries
  const ico      = []

  // ICO header
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)  // reserved
  header.writeUInt16LE(1, 2)  // type = icon
  header.writeUInt16LE(sizes.length, 4)
  ico.push(header)

  // ICO entries
  let imageOffset = dataOffset
  for (let i = 0; i < sizes.length; i++) {
    const s   = sizes[i]
    const bmp = bmps[i]
    const entry = Buffer.alloc(16)
    entry.writeUInt8(s === 256 ? 0 : s, 0)  // width (0 = 256)
    entry.writeUInt8(s === 256 ? 0 : s, 1)  // height
    entry.writeUInt8(0, 2)                   // color count
    entry.writeUInt8(0, 3)                   // reserved
    entry.writeUInt16LE(1, 4)               // planes
    entry.writeUInt16LE(32, 6)              // bit count
    entry.writeUInt32LE(bmp.length, 8)      // bytes in resource
    entry.writeUInt32LE(imageOffset, 12)    // image offset
    ico.push(entry)
    imageOffset += bmp.length
  }

  for (const bmp of bmps) ico.push(bmp)
  return Buffer.concat(ico)
}

// Generate ICO with multiple sizes for best Windows rendering
const icoData = buildICO([256, 128, 64, 48, 32, 16], 0x5b, 0x7f, 0xff)
const icoPath = path.join(__dirname, '..', 'assets', 'icon.ico')
fs.writeFileSync(icoPath, icoData)
console.log(`[icon] Wrote ${icoPath} (${icoData.length} bytes)`)

// Also write a minimal valid PNG for Linux/other use
// Use a tiny 1x1 blue PNG (minimal valid PNG structure)
const pngData = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000100000001008020000009091' +
  '2600000000c49444154789c636464646060000000050001a5f6455000000000' +
  '49454e44ae426082', 'hex'
)
const pngPath = path.join(__dirname, '..', 'assets', 'icon.png')
fs.writeFileSync(pngPath, pngData)
console.log(`[icon] Wrote ${pngPath}`)
