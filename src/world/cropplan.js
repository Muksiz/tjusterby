// The tractors' own fields: which they are, what grows on each and where its plants stand, each plant knowing when the
// tractor's header reaches it on its round. No DOM, no three.js (world/crops.js draws them).
import { fieldRows, rowPlan } from './game.js'
import { rng, smooth } from './geo.js'

// what grows on the fields, in the order the tractors get them (fields next to each other differ)
export const CROPS = ['wheat', 'rape', 'potato', 'barley', 'hay']
// how far ahead of the tractor's middle its header cuts (vehicles.js, assets/vehicles/header.js), in units
export const CUT_AHEAD = 2.1
// the header is drawn this wide for rows ROW_GAP apart, and scaled to each field's own rows
export const ROW_GAP = 5
// the plants' spacing [along the rows, across them]
export const SPACING = { wheat: [.85, .8], barley: [.85, .8], rape: [1, .9], potato: [1.1, 1.3], hay: [.9, .8] }
// how far outside the plants the field's bare edge reaches
const SOIL = .8

export const inside = (f, x, z, m = 0) => {
  const c = Math.cos(f.a), s = Math.sin(f.a), dx = x - f.x, dz = z - f.z
  return Math.abs(dx * c + dz * s) < f.w / 2 + m && Math.abs(-dx * s + dz * c) < f.d / 2 + m
}
// whether fields p and q overlap, m apart or less (rectangles, by their separating axes)
export function overlap(p, q, m = 1) {
  const dx = q.x - p.x, dz = q.z - p.z
  const reach = (f, x, z) => { const c = Math.cos(f.a), s = Math.sin(f.a); return Math.abs(x * c + z * s) * f.w / 2 + Math.abs(-x * s + z * c) * f.d / 2 }
  return [p.a, p.a + Math.PI / 2, q.a, q.a + Math.PI / 2].every(t => {
    const x = Math.cos(t), z = Math.sin(t)
    return Math.abs(dx * x + dz * z) < reach(p, x, z) + reach(q, x, z) + m
  })
}

// The fields the tractors work, nearest home first: those of `fields` (game.js fieldsOf) big enough for a round, none
// over another. Returns [{ f, P (fieldRows' loop), crop }], at most max
export function tendedFields(fields, [hx, hz], max = Infinity) {
  const out = [], far = f => Math.hypot(f.x - hx, f.z - hz)
  for (const f of fields.filter(f => f.w > 28 && f.d > 20).sort((a, b) => far(a) - far(b))) {
    if (out.length >= max) break
    if (out.some(q => overlap(q.f, f))) continue
    const P = fieldRows(f)
    if (P.length > 8) out.push({ f, P, crop: CROPS[out.length % CROPS.length] })
  }
  return out
}
// How many tractors a field (a rectangle, f) has room for. They drive the same round, evenly far apart on it: three keep clear of
// each other where there are four rows, two where there are more (tests/crops.test.js)
export const roomOn = f => rowPlan(f)?.n > 4 ? 2 : 3
// whether (x, z) is on one of the tended fields, or within m of it
export const onTended = (tended, x, z, m = 0) => tended.some(q => inside(q.f, x, z, m))

// The plants of a tended field: a flat list of [x, z, scale, angle, s] a plant, s where on the round (units along it)
// the tractor stands as its header cuts the plant. The headlands at both ends, where it turns, stay bare. Shuffled, so
// the first n of them are a thinner stand of the whole field. free(x, z): nothing else stands there
export function plantField({ f, crop }, { free = () => true, seed = 5 } = {}) {
  const R = rowPlan(f), r = rng(seed + Math.round(Math.abs(f.x * 31 + f.z * 17)))
  if (!R) return []
  const [du, dv] = SPACING[crop], U = R.a - R.r + .6, V = Math.min(f.d / 2 - SOIL, R.b + R.g / 2)
  const nu = Math.floor(2 * U / du), nv = Math.floor(2 * V / dv), c = Math.cos(f.a), s = Math.sin(f.a), cells = []
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = -U + (i + .5 + r.range(-.35, .35)) * 2 * U / nu, v = -V + (j + .5 + r.range(-.08, .08)) * 2 * V / nv
    const size = r.range(.85, 1.15), turn = r() * 6.28, x = f.x + u * c - v * s, z = f.z + u * s + v * c
    if (!free(x, z)) continue
    const k = Math.min(R.n - 1, Math.max(0, Math.round((v + R.b) / R.g)))
    // (along its row, the way that row is driven)
    cells.push([x, z, size, turn, k * (R.run + R.turn) + (k % 2 ? R.run / 2 - u : R.run / 2 + u) - CUT_AHEAD])
  }
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = cells[i]; cells[i] = cells[j]; cells[j] = t }
  return cells.flat()
}

// How a plant stands `age` (0 to 1, a share of the tractor's round) after it was cut: { height (0 to 1), young (1 a
// green sprout to 0 ripe) }. crops.js works out the same on the GPU
export const GROW = { stubble: .13, cut: .15, from: .04, tall: .7, green: .5, ripe: .85 }
export function growth(age) {
  if (age < GROW.stubble) return { height: GROW.cut, young: 0 }
  return { height: GROW.from + (1 - GROW.from) * smooth(GROW.stubble, GROW.tall, age), young: 1 - smooth(GROW.green, GROW.ripe, age) }
}

// The ground under a tended field: tilled soil, the headlands with some grass in it. px: RGBA pixels (w by h, a unit
// each, the corner at (x0, z0)), as they are painted already (paint.js)
const EARTH = [138, 109, 74], RIDGE = [158, 129, 90]
export function paintField(px, w, h, x0, z0, f) {
  const c = Math.cos(f.a), s = Math.sin(f.a), R = rowPlan(f), U = R ? R.a - R.r + .6 : 0
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = x0 + i + .5 - f.x, dz = z0 + j + .5 - f.z, u = dx * c + dz * s, v = -dx * s + dz * c
    const k = Math.min(1, Math.max(0, Math.min(f.w / 2 - Math.abs(u), f.d / 2 - Math.abs(v)) + .5)) * (Math.abs(u) > U + SOIL ? .7 : .95)
    if (k <= 0) continue
    const t = .5 + .5 * Math.sin(v * 2.1), o = (j * w + i) * 4
    for (let q = 0; q < 3; q++) px[o + q] += (EARTH[q] + (RIDGE[q] - EARTH[q]) * t - px[o + q]) * k
  }
}
