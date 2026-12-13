// Sand beaches on the southern shores (the main map): where they go, and their sand painted on the ground. No IO.
import { KIND, KIND_ALPHA } from '../../src/world/paint.js'
import { ALPHA } from '../../src/map/style.js'
import { distanceIn } from './land.js'
import { rng } from '../../src/world/geo.js'

export const BEACHES = 12
// APART: between two beaches; SOUTH: only this far down the map (0 north, 1 south); how far inland the sand reaches
// at a beach's middle, and half its length along the shore
const APART = 190, SOUTH = .55, DEPTH = [8, 12], HALF = [18, 30]

// avoid: [{ x, z, r }], where there are none (the town, the refinery); clear(x, z, r): no house or road within r of
// (x, z); height(x, z): the ground's, in units. Returns [{ x, z, a, half, depth }] (a: the way to the sea, the angle of
// (cos a, sin a) in x, z) and paints them into pic.
export function paintBeaches(S, pic, mask, { avoid = [], clear = () => true, height, count = BEACHES, seed = 17 } = {}) {
  const { w, h, idx } = pic, { sea, water } = mask, r = rng(seed)
  const at = (i, j) => j * w + i
  const coast = []
  for (let j = Math.floor(h * SOUTH); j < h - 40; j += 2) for (let i = 40; i < w - 40; i += 2) {
    const k = at(i, j)
    if (!water[k] && (sea[k - 1] || sea[k + 1] || sea[k - w] || sea[k + w])) coast.push([i, j])
  }
  // (in a shuffled order, the same every time)
  for (let i = coast.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [coast[i], coast[j]] = [coast[j], coast[i]] }
  const beaches = []
  for (const [i, j] of coast) {
    if (beaches.length >= count) break
    const x = S.x0 + i + .5, z = S.z0 + j + .5
    if (avoid.some(p => Math.hypot(p.x - x, p.z - z) < p.r) || beaches.some(b => Math.hypot(b.x - x, b.z - z) < APART)) continue
    // open sea in front, and land behind: the sea's share round about, and which way it lies
    let wet = 0, all = 0, dx = 0, dz = 0
    for (let v = -30; v <= 30; v += 3) for (let u = -30; u <= 30; u += 3) {
      if (u * u + v * v > 900) continue
      all++
      if (sea[at(i + u, j + v)]) { wet++; dx += u; dz += v }
    }
    if (wet / all < .34 || wet / all > .62 || !wet) continue
    const a = Math.atan2(dz, dx), c = Math.cos(a), s = Math.sin(a)
    // dry, low ground behind the whole of it, with nothing built there
    const half = r.range(...HALF), depth = r.range(...DEPTH)
    let ok = true
    for (let u = -half * .7; ok && u <= half * .7; u += half * .35) for (let v = 3; ok && v <= depth; v += 4) {
      const px = x - c * v - s * u, pz = z - s * v + c * u
      const pi = Math.floor(px - S.x0), pj = Math.floor(pz - S.z0)
      ok = !water[at(pi, pj)] && KIND_ALPHA[idx[at(pi, pj)]] !== ALPHA.hard && height(px, pz) < 3 && clear(px, pz, 7)
    }
    if (ok) beaches.push({ x: +x.toFixed(1), z: +z.toFixed(1), a: +a.toFixed(3), half: +half.toFixed(1), depth: +depth.toFixed(1) })
  }
  // the sand: from the water inland, deepest in the middle and running out at the ends
  const dLand = distanceIn(sea.map(v => 1 - v), w, h)
  for (const b of beaches) {
    const c = Math.cos(b.a), s = Math.sin(b.a), reach = Math.ceil(b.half + b.depth)
    const ci = Math.floor(b.x - S.x0), cj = Math.floor(b.z - S.z0)
    for (let j = Math.max(0, cj - reach); j <= Math.min(h - 1, cj + reach); j++) for (let i = Math.max(0, ci - reach); i <= Math.min(w - 1, ci + reach); i++) {
      const k = at(i, j)
      if (water[k] || KIND_ALPHA[idx[k]] === ALPHA.hard) continue
      const u = -(S.x0 + i + .5 - b.x) * s + (S.z0 + j + .5 - b.z) * c, t = Math.abs(u) / b.half
      // (a ragged edge, not a ruled one)
      const edge = b.depth * (1 - t ** 4) + Math.sin(u * .37) * 1.1 + Math.sin(u * .13 + 2) * .9
      if (t < 1 && dLand[k] < edge) { idx[k] = KIND.beach; pic.town[k] = 0 }
    }
  }
  return beaches
}
