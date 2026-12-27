// The woods the map data has no word for: OpenStreetMap's wood stops short of the roads, the fields and the shores, and
// what lies between is in truth nearly all trees (seen on satellite pictures), but was painted as open meadow. Here that
// land turns to forest, and groves grow on the inland bogs, except round houses, beside roads and at the game's own places. No IO.
import { KIND } from '../../src/world/paint.js'
import { scanRings } from '../../src/map/raster.js'
import { K } from '../../src/world/scale.js'
import { distanceIn } from './land.js'

// how far the new woods keep from a house's walls, a big real building (over BIG from its middle to a corner: the many
// cottages the game leaves out stand among the trees), a road's edge by its type, and built or open ground that is
// somebody's (a yard, a park, a pitch)
const HOUSE = 4.5, BUILDING = 2, BIG = 3, VERGE = { motorvag: 8, ramp: 4.5, vag: 3, grus: 1.5, sten: 2 }, HALF = { motorvag: 9, ramp: 2.5, vag: 3.5, grus: 2.4, sten: 3 }, TENDED = 1
// a strip of wood narrower than twice THIN is no wood, nor a patch smaller than PATCH
const THIN = 1.6, PATCH = 50
// how far from the water a bog's trees begin
const REEDS = 14, WET = new Set([KIND.water, KIND.sea])
const KEPT = ['res', 'yard', 'com', 'parking', 'park', 'golf', 'pitch', 'cemetery', 'allot', 'sand', 'beach']

// pic { w, h, idx }: the picture of kinds (paintGround), changed in place. tiles: the import's; N: the road network;
// houses: [{ x, z, r }]; places: [[x, z, r]] kept as they are. Returns how many pixels turned to forest.
export function fillWoods(S, pic, tiles, { N, houses, places = [] }) {
  const { w, h, idx } = pic, n = w * h, open = new Uint8Array(n)
  const X0 = S.x0 * K, Z0 = S.z0 * K
  // (meadows that are mapped stay meadows)
  const paint = (rings, v = 1) => scanRings(rings, X0, Z0, K, w, h, (j, a, b) => { for (let i = Math.max(0, a); i <= Math.min(w - 1, b); i++) open[j * w + i] = v })
  for (const t of tiles) for (const rings of t.areas.meadow || []) paint(rings)
  const disc = (x, z, r) => {
    for (let j = Math.max(0, Math.floor(z - S.z0 - r)); j <= Math.min(h - 1, z - S.z0 + r); j++) for (let i = Math.max(0, Math.floor(x - S.x0 - r)); i <= Math.min(w - 1, x - S.x0 + r); i++)
      if (Math.hypot(S.x0 + i + .5 - x, S.z0 + j + .5 - z) < r) open[j * w + i] = 1
  }
  for (const q of houses) disc(q.x, q.z, q.r + HOUSE)
  for (const [x, z, r] of places) disc(x, z, r)
  for (const t of tiles) for (const b of t.buildings) {
    const xs = b.pts.map(p => p[0] / K), zs = b.pts.map(p => p[1] / K), x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2
    const r = Math.hypot(Math.max(...xs) - x, Math.max(...zs) - z)
    if (r > BIG) disc(x, z, r + BUILDING)
  }
  for (const s of Object.values(N.segs)) {
    const r = (HALF[s.type] ?? 3) + (VERGE[s.type] ?? 2)
    for (let i = 1; i < s.pts.length; i++) { const [ax, az] = s.pts[i - 1], [bx, bz] = s.pts[i], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / 2)); for (let k = 0; k <= m; k++) disc(ax + (bx - ax) * k / m, az + (bz - az) * k / m, r) }
  }
  const kept = new Set(KEPT.map(k => KIND[k])), tended = distanceIn(idx.map(k => kept.has(k) ? 0 : 1), w, h)
  // (the inland bogs: groves on them, and clearings between; the reeds by the water stay open)
  const dry = distanceIn(idx.map(k => WET.has(k) ? 0 : 1), w, h), bog = new Uint8Array(n)
  for (let k = 0; k < n; k++) if (idx[k] === KIND.wetland && !open[k] && dry[k] > REEDS) { const i = k % w, j = (k - i) / w; if (Math.sin(i * .11 + Math.sin(j * .07) * 2) + Math.sin(j * .13 + Math.sin(i * .05) * 2) > -.35) bog[k] = 1 }
  // (the old woods and the new as one, its thin strips worn away and what is left grown back)
  const wood = new Uint8Array(n)
  for (let k = 0; k < n; k++) wood[k] = idx[k] === KIND.forest || idx[k] === KIND.scrub || bog[k] || (idx[k] === KIND.meadow && !open[k] && tended[k] > TENDED) ? 1 : 0
  const inside = distanceIn(wood, w, h), core = inside.map(d => d > THIN ? 0 : 1), back = distanceIn(core, w, h)
  const fresh = new Uint8Array(n)
  for (let k = 0; k < n; k++) if (wood[k] && (bog[k] || idx[k] === KIND.meadow) && back[k] <= THIN + .5) fresh[k] = 1
  // (small patches on their own left out: joined to old wood they are part of it)
  const seen = new Uint8Array(n)
  let grown = 0
  for (let s = 0; s < n; s++) {
    if (!fresh[s] || seen[s]) continue
    const cells = [s]
    let joined = false
    seen[s] = 1
    for (let q = 0; q < cells.length; q++) {
      const k = cells[q], i = k % w
      for (const o of [i > 0 ? k - 1 : -1, i < w - 1 ? k + 1 : -1, k - w, k + w]) {
        if (o < 0 || o >= n) continue
        if (idx[o] === KIND.forest) joined = true
        if (fresh[o] && !seen[o]) { seen[o] = 1; cells.push(o) }
      }
    }
    if (joined || cells.length >= PATCH) { for (const k of cells) idx[k] = KIND.forest; grown += cells.length }
  }
  return grown
}
