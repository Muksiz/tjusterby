// What the camera hears. No three.js: index.js passes the camera in plain numbers, and sound.js turns the
// answer into gains. At load the board is cut into cells holding how much sea, forest, farmland and E18
// each has; hear() averages them over a soft disc round the point the camera looks at (wider the further
// out it is) and scales them down as the camera pulls back, so every level glides as the view moves.
// The data centres are points: each is heard by its true distance from the camera; so are places with a sound of their own
// (heard: the refinery's units, the yards, the rapids). The houses are counted a cell as the trees are: a town's murmur.
import { BOARD, clamp, smooth } from './geo.js'
import { DC_SPOTS as MAIN_DCS } from './land.js'

const CELL = 12
// trees in a cell of CELL × CELL that make it a full forest
const FULL_FOREST = 2.5
// ... and houses in one that make it the middle of a town
const FULL_TOWN = 2.2
// a place's sound is silent below this share of it, or every one of them is a drone under the whole board
const FAINT = .06
// what places are heard as, each kind a bed of its own (audio/sound.js)
export const HEARD = ['plant', 'works', 'rapids']

// dcs: where data centres stand (Googol builds them on the main map only)
// houses: [{ x, z }]; heard: [{ kind (HEARD), x, z, r (its own reach: half as loud that far from its edge), size (how far out its edge is) }]
export function buildListener(L, trees, DC_SPOTS = MAIN_DCS, { houses = [], heard = [] } = {}) {
  const GX = Math.ceil((BOARD.x1 - BOARD.x0) / CELL) + 1, GZ = Math.ceil((BOARD.z1 - BOARD.z0) / CELL) + 1
  const sea = new Float32Array(GX * GZ), forest = new Float32Array(GX * GZ), field = new Float32Array(GX * GZ), road = new Float32Array(GX * GZ), town = new Float32Array(GX * GZ)
  const cx = i => BOARD.x0 + i * CELL, cz = j => BOARD.z0 + j * CELL

  // forest: trees per cell (each tree shared between the four cells round it, so the field has no steps)
  const count = (grid, t) => {
    const u = (t.x - BOARD.x0) / CELL, v = (t.z - BOARD.z0) / CELL, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j
    if (i < 0 || j < 0 || i >= GX - 1 || j >= GZ - 1) return
    grid[j * GX + i] += (1 - fu) * (1 - fv); grid[j * GX + i + 1] += fu * (1 - fv)
    grid[(j + 1) * GX + i] += (1 - fu) * fv; grid[(j + 1) * GX + i + 1] += fu * fv
  }
  for (const t of trees) count(forest, t)
  for (const h of houses) count(town, h)
  for (let k = 0; k < forest.length; k++) { forest[k] = Math.min(1, forest[k] / FULL_FOREST); town[k] = Math.min(1, town[k] / FULL_TOWN) }

  // sea and farmland: the share of nine points round each cell's centre
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
    let w = 0, f = 0
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const x = cx(i) + a * CELL / 3, z = cz(j) + b * CELL / 3
      if (L.sdf(x, z) < 0) w++
      else if (L.farm(x, z)) f++
    }
    sea[j * GX + i] = w / 9; field[j * GX + i] = f / 9
  }

  // the E18: nearness, stamped from its centre line
  const dist = new Float32Array(GX * GZ).fill(1e9), R = 60, r = Math.ceil(R / CELL)
  for (const [x, z] of L.e18Line) {
    const i0 = Math.round((x - BOARD.x0) / CELL), j0 = Math.round((z - BOARD.z0) / CELL)
    for (let j = Math.max(0, j0 - r); j <= Math.min(GZ - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(GX - 1, i0 + r); i++) {
      const d = Math.hypot(cx(i) - x, cz(j) - z)
      if (d < dist[j * GX + i]) dist[j * GX + i] = d
    }
  }
  for (let k = 0; k < road.length; k++) road[k] = 1 - smooth(6, R, dist[k])

  // bilinear lookup; off the board there is only the table
  const at = (g, x, z) => {
    const u = (x - BOARD.x0) / CELL, v = (z - BOARD.z0) / CELL, i = Math.floor(u), j = Math.floor(v)
    if (i < 0 || j < 0 || i >= GX - 1 || j >= GZ - 1) return 0
    const fu = u - i, fv = v - j, k = j * GX + i
    return (g[k] * (1 - fu) + g[k + 1] * fu) * (1 - fv) + (g[k + GX] * (1 - fu) + g[k + GX + 1] * fu) * fv
  }

  const KINDS = { sea, forest, field, road, town }
  const N = 7
  // tx, tz: where the camera looks; dist: how far it is from there; rx, rz: the screen's right in map
  // units (for the stereo pan); cam: the camera position; dc: how many data centres stand
  return function hear(tx, tz, dist, rx, rz, cam, dc) {
    // 1 close up, 0 from the whole-board view
    const near = 1 - smooth(120, 900, dist)
    const R = clamp(dist * .45, 30, 260)
    const sum = { sea: 0, forest: 0, field: 0, road: 0, town: 0 }, pan = { sea: 0, forest: 0, field: 0, road: 0, town: 0, dc: 0 }
    let ws = 0
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const u = a / (N - 1) * 2 - 1, v = b / (N - 1) * 2 - 1, q = u * u + v * v
      if (q > 1.05) continue
      const w = Math.exp(-2 * q), x = tx + u * R, z = tz + v * R, side = u * rx + v * rz
      ws += w
      for (const k in KINDS) { const val = at(KINDS[k], x, z) * w; sum[k] += val; pan[k] += val * side }
    }
    const out = { near, pan }
    // the E18 is a thin line through the disc, so its share is small even with the camera right over it
    for (const k in KINDS) { out[k] = Math.min(1, sum[k] / ws * (k === 'road' ? 3 : 1)) * near; pan[k] = sum[k] > 1e-4 ? clamp(pan[k] / sum[k], -1, 1) * .7 : 0 }
    // data centres: a little under 1 when the camera is right over one, and almost nothing from the whole-board view
    let d = 0, dp = 0
    // (dc: how many of them stand, or where they all do)
    const spots = Array.isArray(dc) ? dc : DC_SPOTS, n = spots === dc ? spots.length : Math.min(dc, spots.length)
    for (let i = 0; i < n; i++) {
      const [x, z] = spots[i], ex = x - cam[0], ez = z - cam[2], D = Math.hypot(ex, ez, cam[1] * .6)
      const c = Math.max(0, 1 / (1 + (D / 120) ** 2) - .03)
      d += c; dp += c * clamp((ex * rx + ez * rz) / Math.max(D, 1), -1, 1)
    }
    out.dc = Math.min(1, d); pan.dc = d > 1e-4 ? dp / d * .7 : 0
    // the places by the nearest of their kind, the camera's height counting for less
    for (const k of HEARD) out[k] = pan[k] = 0
    for (const o of heard) {
      const ex = o.x - cam[0], ez = o.z - cam[2], D = Math.hypot(ex, ez), c = 1 / (1 + (Math.hypot(Math.max(0, D - (o.size ?? 0)), cam[1] * .5) / o.r) ** 2)
      const v = Math.max(0, (c - FAINT) / (1 - FAINT))
      if (v > out[o.kind]) { out[o.kind] = v; pan[o.kind] = clamp((ex * rx + ez * rz) / Math.max(D, (o.size ?? 0) + 6), -1, 1) * .7 }
    }
    return out
  }
}
