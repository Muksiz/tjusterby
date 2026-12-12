// The map's land (issue #136): the ground's kinds painted from the OpenStreetMap import's tiles,
// the water, and the height grid shaped from the elevation model. No IO.
import { AREA_STYLE, ALPHA, SEA_KINDS } from '../../src/map/style.js'
import { KIND, KIND_ALPHA, kindOfArea } from '../../src/world/paint.js'
import { scanRings, scanLine } from '../../src/map/raster.js'
import { K, hUnits } from '../../src/world/scale.js'

// The picture of kinds, one pixel to a unit over the board S (src/world/paint.js KINDS; the game colours it): the
// import's areas painted in order, later over earlier, each field its own crop; rivers as water at least 2
// units wide. Roads and buildings are not painted (the game draws its own). town: 1 where the ground is built up.
// finishGround() then marks the sea and the shore.
const TOWN = new Set(['res', 'yard', 'ind', 'com', 'parking'])
export function paintGround(S, tiles) {
  const w = Math.ceil(S.x1 - S.x0), h = Math.ceil(S.z1 - S.z0), idx = new Uint8Array(w * h).fill(KIND.meadow), town = new Uint8Array(w * h)
  // (the tiles are in metres: K to a pixel, from the board's corner in metres)
  const X0 = S.x0 * K, Z0 = S.z0 * K
  for (const [area] of AREA_STYLE) {
    const built = TOWN.has(area)
    for (const t of tiles) for (const rings of t.areas[area] || []) {
      const p = rings[0][0], kind = kindOfArea(area, Math.abs(Math.round(p[0] * 7 + p[1] * 13)))
      scanRings(rings, X0, Z0, K, w, h, (j, i0, i1) => { for (let i = i0; i <= i1; i++) { idx[j * w + i] = kind; if (built) town[j * w + i] = 1 } })
    }
  }
  for (const t of tiles) for (const l of t.lines.river || []) scanLine(l.pts, Math.max(l.width, 2 * K), X0, Z0, K, w, h, (i, j) => { idx[j * w + i] = KIND.water })
  return { w, h, idx, town }
}

// The sea and the shore, once the water is known (waterOf): the sea's own kind where it lies at sea level, and a sand
// strip SHORE units wide along it on land that is not built up or hard.
export const SHORE = 2.2
export function finishGround(pic, mask, dLand) {
  const { w, h, idx } = pic
  for (let k = 0; k < w * h; k++) {
    if (mask.sea[k]) idx[k] = KIND.sea
    else if (!mask.water[k] && dLand[k] < SHORE && KIND_ALPHA[idx[k]] !== ALPHA.hard) idx[k] = KIND.shore
  }
  return pic
}

// The water mask (1 where the picture is water) and the sea's own (water at sea level: the sea, river mouths and
// bays, the river up to where it climbs): the sea kinds' areas, and any water joined to them lying below `seaTop`
// metres in `dem(x, z)`.
export function waterOf(S, pic, tiles, dem, seaTop = 1.6) {
  const { w, h, idx } = pic, water = new Uint8Array(w * h), sea = new Uint8Array(w * h)
  for (let k = 0; k < w * h; k++) water[k] = KIND_ALPHA[idx[k]] === ALPHA.water ? 1 : 0
  const X0 = S.x0 * K, Z0 = S.z0 * K
  for (const kind of SEA_KINDS) for (const t of tiles) for (const rings of t.areas[kind] || []) scanRings(rings, X0, Z0, K, w, h, (j, a, b) => { for (let i = a; i <= b; i++) if (i >= 0 && i < w) sea[j * w + i] = 1 })
  // (spread through the water that lies low enough, from what is sea)
  const q = []
  for (let k = 0; k < w * h; k++) if (sea[k] && water[k]) q.push(k)
  while (q.length) {
    const k = q.pop(), i = k % w, j = (k - i) / w
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ii = i + di, jj = j + dj, kk = jj * w + ii
      if (ii < 0 || jj < 0 || ii >= w || jj >= h || sea[kk] || !water[kk]) continue
      if (dem(S.x0 + ii + .5, S.z0 + jj + .5) > seaTop) continue
      sea[kk] = 1; q.push(kk)
    }
  }
  return { w, h, water, sea }
}

// The land pieces (8-connected, off the picture's edge) that the sea alone surrounds: { cells, area } each. A piece
// touching any water that is not sea (a lake or river) is not one of these.
export function seaIslets(mask) {
  const { w, h, water, sea } = mask, seen = new Uint8Array(w * h), out = []
  for (let s = 0; s < w * h; s++) {
    if (water[s] || seen[s]) continue
    const cells = [s], stack = [s]
    let islet = true
    seen[s] = 1
    while (stack.length) {
      const k = stack.pop(), i = k % w, j = (k - i) / w
      if (i === 0 || j === 0 || i === w - 1 || j === h - 1) islet = false
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const ii = i + a, jj = j + b
        if ((!a && !b) || ii < 0 || jj < 0 || ii >= w || jj >= h) continue
        const kk = jj * w + ii
        if (water[kk]) { if (!sea[kk]) islet = false; continue }
        if (!seen[kk]) { seen[kk] = 1; cells.push(kk); stack.push(kk) }
      }
    }
    if (islet) out.push({ cells, area: cells.length })
  }
  return out
}

// Turn the sea's tiny islets (at most `maxArea` units square) into sea: the sea's own mask and picture kind. An islet
// with a building on it stays (`buildings`: their footprints as lists of [x, z] points in metres, as the import's tiles have them). Returns the
// islets removed.
export function dropIslets(S, pic, mask, maxArea, buildings = []) {
  const built = new Set()
  for (const pts of buildings) for (const [x, z] of pts) {
    const i = Math.floor(x / K - S.x0), j = Math.floor(z / K - S.z0)
    if (i >= 0 && j >= 0 && i < mask.w && j < mask.h) built.add(j * mask.w + i)
  }
  const gone = seaIslets(mask).filter(p => p.area <= maxArea && !p.cells.some(k => built.has(k)))
  for (const { cells } of gone) for (const k of cells) { mask.water[k] = 1; mask.sea[k] = 1; pic.idx[k] = KIND.sea; pic.town[k] = 0 }
  return gone
}

// Widen a named river by `scale` (e.g. 2 = double its width) radially from its centerline polylines (`lines`: lists of
// [x, z] points in metres, as the import's tiles have them). Each dry pixel within `maxReach` units of the centerline
// becomes water if the point pulled back by 1/scale toward the nearest centerline point lies in the original river
// without crossing land, inheriting sea vs. inland water status from that point. Returns the number of pixels added.
export function widenRiver(S, pic, mask, lines, scale = 2, maxReach = 30) {
  if (scale <= 1 || !lines.length) return 0
  const { w, h, water, sea } = mask
  const segs = []
  for (const pts of lines) {
    for (let i = 1; i < pts.length; i++) {
      const ax = pts[i - 1][0] / K - S.x0, az = pts[i - 1][1] / K - S.z0
      const bx = pts[i][0] / K - S.x0, bz = pts[i][1] / K - S.z0
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
      if (l2 > 0) segs.push([ax, az, bx, bz, dx, dz, l2])
    }
  }
  if (!segs.length) return 0
  const nearD2 = new Float32Array(w * h).fill(Infinity)
  const nearX = new Float32Array(w * h), nearZ = new Float32Array(w * h)
  const r2 = maxReach * maxReach
  for (const [ax, az, bx, bz, dx, dz, l2] of segs) {
    const i0 = Math.max(0, Math.floor(Math.min(ax, bx) - maxReach))
    const i1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + maxReach))
    const j0 = Math.max(0, Math.floor(Math.min(az, bz) - maxReach))
    const j1 = Math.min(h - 1, Math.ceil(Math.max(az, bz) + maxReach))
    for (let j = j0; j <= j1; j++) {
      const pz = j + .5
      for (let i = i0; i <= i1; i++) {
        const px = i + .5
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2))
        const qx = ax + dx * t, qz = az + dz * t
        const d2 = (px - qx) ** 2 + (pz - qz) ** 2
        const k = j * w + i
        if (d2 <= r2 && d2 < nearD2[k]) { nearD2[k] = d2; nearX[k] = qx; nearZ[k] = qz }
      }
    }
  }
  const origWater = new Uint8Array(water), origSea = new Uint8Array(sea)
  // Flood-fill the river's own water component from the centerline (within maxReach), so separate ponds on land
  // beside the river are not widened, while narrow piers in the river do not cast dry stripes onto the bank.
  const riverWater = new Uint8Array(w * h), q = []
  const seed = (i, j) => {
    if (i < 0 || j < 0 || i >= w || j >= h) return
    const k = j * w + i
    if (origWater[k] && !riverWater[k]) { riverWater[k] = 1; q.push(k) }
  }
  for (const [ax, az, , , dx, dz, l2] of segs) {
    const n = Math.max(1, Math.ceil(Math.sqrt(l2) * 2))
    for (let s = 0; s <= n; s++) seed(Math.floor(ax + dx * (s / n)), Math.floor(az + dz * (s / n)))
  }
  while (q.length) {
    const k = q.pop(), i = k % w, j = (k - i) / w
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ii = i + di, jj = j + dj
      if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue
      const kk = jj * w + ii
      if (origWater[kk] && !riverWater[kk] && Number.isFinite(nearD2[kk])) { riverWater[kk] = 1; q.push(kk) }
    }
  }
  let added = 0
  for (let k = 0; k < w * h; k++) {
    if (origWater[k] || !Number.isFinite(nearD2[k])) continue
    const i = k % w, j = (k - i) / w
    const qx = nearX[k], qz = nearZ[k]
    const si = Math.floor(qx + (i + .5 - qx) / scale), sj = Math.floor(qz + (j + .5 - qz) / scale)
    if (si < 0 || sj < 0 || si >= w || sj >= h) continue
    const sk = sj * w + si
    if (!riverWater[sk]) continue
    water[k] = 1
    if (origSea[sk]) { sea[k] = 1; pic.idx[k] = KIND.sea } else pic.idx[k] = KIND.water
    pic.town[k] = 0
    added++
  }
  return added
}

// Reclaim a rounded-corner meadow pad from water around a rotated rectangle centered at (cx, cz) with half-extents
// (hw, hd), rotation `angle` (radians, matching Three.js rotation.y), and shore buffer `pad` units. Returns the number
// of water pixels turned into dry meadow.
export function fillPad(S, pic, mask, cx, cz, hw, hd, angle, pad = 6) {
  const { w, h, water, sea } = mask
  const c = Math.cos(angle), s = Math.sin(angle)
  const reach = Math.hypot(hw, hd) + pad + 2
  const i0 = Math.max(0, Math.floor(cx - reach - S.x0)), i1 = Math.min(w - 1, Math.ceil(cx + reach - S.x0))
  const j0 = Math.max(0, Math.floor(cz - reach - S.z0)), j1 = Math.min(h - 1, Math.ceil(cz + reach - S.z0))
  let filled = 0
  for (let j = j0; j <= j1; j++) {
    const pz = S.z0 + j + .5
    for (let i = i0; i <= i1; i++) {
      const k = j * w + i
      if (!water[k]) continue
      const dx = S.x0 + i + .5 - cx, dz = pz - cz
      // Inverse of Three.js rotation.y: lx = dx*c - dz*s, lz = dx*s + dz*c
      const lx = Math.abs(dx * c - dz * s) - hw
      const lz = Math.abs(dx * s + dz * c) - hd
      const d = Math.hypot(Math.max(0, lx), Math.max(0, lz))
      if (d <= pad) {
        water[k] = 0; sea[k] = 0; pic.idx[k] = KIND.meadow; pic.town[k] = 0
        filled++
      }
    }
  }
  return filled
}

// distance (units, by a two-pass chamfer) from every cell where on[k] is 1 to the nearest cell where it is 0
export function distanceIn(on, w, h) {
  const D = new Float32Array(w * h), BIG = 1e9, A = 1, B = Math.SQRT2
  for (let k = 0; k < w * h; k++) D[k] = on[k] ? BIG : 0
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i
    if (!D[k]) continue
    if (i) D[k] = Math.min(D[k], D[k - 1] + A)
    if (j) { D[k] = Math.min(D[k], D[k - w] + A); if (i) D[k] = Math.min(D[k], D[k - w - 1] + B); if (i < w - 1) D[k] = Math.min(D[k], D[k - w + 1] + B) }
  }
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) {
    const k = j * w + i
    if (!D[k]) continue
    if (i < w - 1) D[k] = Math.min(D[k], D[k + 1] + A)
    if (j < h - 1) { D[k] = Math.min(D[k], D[k + w] + A); if (i < w - 1) D[k] = Math.min(D[k], D[k + w + 1] + B); if (i) D[k] = Math.min(D[k], D[k + w - 1] + B) }
  }
  return D
}

// The height grid in units: the elevation model (metres, `grid` from dem.js, over the board) drawn at the map's height
// scale (frame.js hUnits), the land at least LAND over the sea and BANK over the lake or river beside it; under the
// water a bed sloping down from its shore: under the sea SHELF units down at the shore, deepening by SLOPE a unit out,
// to DEEP; under a lake or river from its own level (water.js waterLevels), IN_SHELF down, by IN_SLOPE, to IN_DEEP.
// water: { sdf, near } (water.js waterSdf, levelNear, read with sampler): how far inside the water a point is, and the
// level of the water nearest it.
export const LAND = .12, SHELF = .45, SLOPE = .3, DEEP = 6, BANK = .1, IN_SHELF = .25, IN_SLOPE = .35, IN_DEEP = 1.2
export function shapeHeights(S, grid, mask, { sdf, near }) {
  const { w, d, step, data } = grid, out = new Float32Array(w * d)
  const cell = (x, z) => { const i = Math.min(mask.w - 1, Math.max(0, Math.floor(x - S.x0))), j = Math.min(mask.h - 1, Math.max(0, Math.floor(z - S.z0))); return j * mask.w + i }
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const x = grid.x0 + i * step, z = grid.z0 + j * step, k = cell(x, z), m = data[j * w + i], s = sdf(x, z), lv = near(x, z)
    const land = Math.max(LAND, hUnits(Number.isFinite(m) ? Math.max(0, m) : 0))
    if (s > 0) {
      const sea = mask.sea[k] || !Number.isFinite(lv) || lv <= 0
      out[j * w + i] = sea ? -Math.min(DEEP, SHELF + s * SLOPE) : lv - Math.min(IN_DEEP, IN_SHELF + s * IN_SLOPE)
    } else out[j * w + i] = Number.isFinite(lv) ? Math.max(land, lv + BANK) : land
  }
  return out
}
