// The four corners of the map, which open one by one (docs/story-mode.md), in the map's units. They share their borders and
// cover the whole board. The missions open them (state.js openOf); until then both maps, the simple one
// (mapview.js) and Tycoon's (world/unseen.js), are black there. No DOM (tests/story.test.js, tests/unseen.test.js).
import { MAPS } from '../world/scale.js'

const { x0, z0, x1, z1 } = MAPS.main
// the borders: from Hindhår's woods down west of Borgå and out between Sköldvik and Emsalö; and from there east between Borgå and Emsalö
const WEST = [[1175, z0], [1190, 150], [1215, 330], [1190, 520], [1150, 700], [1120, 900], [1130, 1120]], FJORD = [[1125, 1400], [1105, 1700], [1090, 2000], [1040, 2250], [1000, z1]]
// between Tjusterby and Sköldvik: south of Kullo and Åminsby, and out through the bay
const BAY = [[x0, 1290], [100, 1240], [300, 1265], [520, 1240], [740, 1235], [930, 1215]]
const SOUTH = [[1330, 1230], [1560, 1130], [2050, 1190], [2500, 1080], [x1, 1150]]
export const REGIONS = [
  { id: 'vast', name: 'Tjusterby', poly: [[x0, z0], ...WEST, ...[...BAY].reverse()] },
  { id: 'skoldvik', name: 'Sköldvik', poly: [...BAY, WEST.at(-1), ...FJORD, [x0, z1]] },
  { id: 'borga', name: 'Borgå', poly: [...WEST, ...SOUTH, [x1, z0]] },
  { id: 'emsalo', name: 'Emsalö', poly: [WEST.at(-1), ...SOUTH, [x1, z1], ...[...FJORD].reverse()] },
]
export const RECT = { x0, z0, x1, z1 }

const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
export const regionAt = (x, z) => REGIONS.find(r => within(r.poly, x, z)) ?? null
export const explored = (open, x, z) => open.includes(regionAt(x, z)?.id)

// ---------- the dark ----------
// What isn't open yet, as a picture of the board both maps lay over theirs: { w, h, data }, a byte for each square of STEP
// units, 255 where it is all black. A region not open is black right up to its border; the dark thins out over the SOFT units
// outside it, and its edge winds a little, so the borders don't look drawn with a ruler. null: everything is open
export const STEP = 12, SOFT = 190
export function darkness(open) {
  if (REGIONS.every(r => open.includes(r.id))) return null
  const w = Math.ceil((x1 - x0) / STEP), h = Math.ceil((z1 - z0) / STEP), n = w * h
  let a = new Float32Array(n), b = new Float32Array(n)
  const inside = (v, lo, hi) => Math.max(lo + 1, Math.min(hi - 1, v)), known = REGIONS.filter(r => open.includes(r.id))
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + (i + .5) * (x1 - x0) / w, z = z0 + (j + .5) * (z1 - z0) / h
    const u = inside(x + 13 * Math.sin(z / 47 + 1) + 7 * Math.sin(z / 19 + x / 61), x0, x1), v = inside(z + 13 * Math.sin(x / 53) + 7 * Math.sin(x / 21 - z / 67), z0, z1)
    a[j * w + i] = known.some(r => within(r.poly, u, v)) ? 0 : 1
  }
  // (blurred three times each way: as good as a bell curve)
  const r = Math.max(1, Math.round(SOFT / STEP / 3))
  const blur = (from, to, len, lines, along, across) => {
    for (let l = 0; l < lines; l++) for (let i = 0; i < len; i++) {
      let sum = 0
      for (let k = -r; k <= r; k++) sum += from[l * across + Math.max(0, Math.min(len - 1, i + k)) * along]
      to[l * across + i * along] = sum / (2 * r + 1)
    }
  }
  for (let k = 0; k < 3; k++) { blur(a, b, w, h, 1, w); blur(b, a, h, w, w, 1) }
  // (half dark is where the border goes: all black from there on)
  return { w, h, data: Uint8Array.from(a, v => { const t = Math.min(1, v * 2.1); return Math.round(255 * t * t * (3 - 2 * t)) }) }
}
// how dark it is at a place, 0..1 (past the board's edge as at the edge)
export function darkAt(dark, x, z) {
  if (!dark) return 0
  const i = Math.max(0, Math.min(dark.w - 1, Math.floor((x - x0) / (x1 - x0) * dark.w))), j = Math.max(0, Math.min(dark.h - 1, Math.floor((z - z0) / (z1 - z0) * dark.h)))
  return dark.data[j * dark.w + i] / 255
}
// (box: x0, z0, x1, z1) => whether all of it is wholly black. Told in no time, from sums over the picture
export function allDark(dark) {
  if (!dark) return () => false
  const { w, h, data } = dark, sum = new Uint32Array((w + 1) * (h + 1))
  for (let j = 0; j < h; j++) for (let i = 0, row = 0; i < w; i++) { row += data[j * w + i] < 255; sum[(j + 1) * (w + 1) + i + 1] = sum[j * (w + 1) + i + 1] + row }
  // (a square more on each side: the picture is drawn smoothed)
  const at = (v, lo, hi, n, more) => Math.max(0, Math.min(n - 1, Math.floor((v - lo) / (hi - lo) * n) + more))
  return (ax, az, bx, bz) => {
    const i0 = at(ax, x0, x1, w, -1), i1 = at(bx, x0, x1, w, 1) + 1, j0 = at(az, z0, z1, h, -1) * (w + 1), j1 = (at(bz, z0, z1, h, 1) + 1) * (w + 1)
    return sum[j1 + i1] - sum[j0 + i1] - sum[j1 + i0] + sum[j0 + i0] === 0
  }
}
