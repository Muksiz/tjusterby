// The whole board painted as one picture (public/map/<board>/overview.png): what the game shows of the land far
// from the camera, where no tile is loaded. No canvas here (the import runs under Bun): a small scanline painter
// and a PNG writer. The alpha channel is the kind of ground (ALPHA) for the game's shaders: water, forest, open
// land, hard ground.
import { deflateSync } from 'node:zlib'

import { ALPHA, GROUND, AREA_STYLE, ROAD_STYLE, BUILDING, RAIL, RIVER } from '../../src/map/style.js'
import { scanRings, scanLine } from '../../src/map/raster.js'

// a picture of w * h pixels, `m` metres to a pixel, its north-west corner at (x0, z0)
export function makeCanvas(w, h, m, x0, z0) {
  const px = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) px.set(GROUND, i * 4)
  const set = (i, j, c) => { if (i >= 0 && j >= 0 && i < w && j < h) { const k = (j * w + i) * 4; px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2]; if (c.length > 3) px[k + 3] = c[3] } }
  const fill = (rings, c) => scanRings(rings, x0, z0, m, w, h, (j, i0, i1) => { for (let i = i0; i <= i1; i++) set(i, j, c) })
  const stroke = (pts, width, c) => scanLine(pts, width, x0, z0, m, w, h, (i, j) => set(i, j, c))
  return { w, h, m, px, fill, stroke }
}

// paint decoded tiles (src/map/tilefmt.js) onto a canvas
export function paintTiles(cv, tiles) {
  for (const [kind, c] of AREA_STYLE) for (const t of tiles) for (const rings of t.areas[kind] || []) cv.fill(rings, c)
  for (const t of tiles) for (const l of t.lines.river || []) cv.stroke(l.pts, l.width, [...RIVER, ALPHA.water])
  const order = Object.keys(ROAD_STYLE).reverse()
  for (const cls of order) for (const t of tiles) for (const r of t.roads) if (r.cls === cls) cv.stroke(r.pts, Math.max(ROAD_STYLE[cls][0], cv.m), [...ROAD_STYLE[cls][1], ALPHA.hard])
  for (const t of tiles) for (const l of t.lines.rail || []) cv.stroke(l.pts, cv.m, [...RAIL, ALPHA.hard])
  for (const t of tiles) for (const b of t.buildings) cv.fill([b.pts], BUILDING)
}

// ---------- PNG ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })()
function crc(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length)
  out.writeUInt32BE(data.length, 0); out.write(type, 4, 'latin1'); Buffer.from(data).copy(out, 8)
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length)
  return out
}
// RGBA pixels -> a PNG file's bytes
export function encodePNG(px, w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let j = 0; j < h; j++) Buffer.from(px.buffer, px.byteOffset + j * w * 4, w * 4).copy(raw, j * (w * 4 + 1) + 1)
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}
