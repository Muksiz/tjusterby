// The refinery's working houses, the many-storeyed ones and the guards' house (oilsheds.js, oilrooms.js): nowhere on their walls
// and ceilings do two differently painted faces lie in one plane, which flickers on the screen. Looked for as the eye would: by rays.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { PAINT as C, createSite } from '../src/world/oil/oilkit.js'
import { SHEDS, guards, sheds } from '../src/world/oil/oilsheds.js'
import { rng } from '../src/world/geo.js'
import { shell } from '../src/world/oil/oilrooms.js'

const rnd = rng(7)
// the triangles of a mesh: their corners, paint and box
function triangles(b) {
  const out = []
  for (let i = 0; i < b.m; i += 3) {
    const v = [0, 1, 2].map(k => b.idx[i + k] * 3), P = v.map(o => [b.pos[o], b.pos[o + 1], b.pos[o + 2]]), k = b.idx[i] * 4
    out.push({ P, paint: [...b.col.subarray(k, k + 3), b.aux[k + 2]].join(), n: [...b.nrm.subarray(k, k + 3)], lo: [0, 1, 2].map(a => Math.min(...P.map(p => p[a]))), hi: [0, 1, 2].map(a => Math.max(...P.map(p => p[a]))) })
  }
  return out
}
// the paints met first by a ray along the axis a, one way (s), through (u, v) on the two other axes, from `from`
function met(T, a, s, from, u, v) {
  const b = (a + 1) % 3, c = (a + 2) % 3; let best = 1e9, hits = []
  for (const t of T) {
    if (t.lo[b] > u || t.hi[b] < u || t.lo[c] > v || t.hi[c] < v || t.n[a] * s >= 0) continue
    const [p, q, r] = t.P, d = (q[b] - p[b]) * (r[c] - p[c]) - (r[b] - p[b]) * (q[c] - p[c]); if (Math.abs(d) < 1e-9) continue
    const e = ((u - p[b]) * (r[c] - p[c]) - (r[b] - p[b]) * (v - p[c])) / d, f = ((q[b] - p[b]) * (v - p[c]) - (u - p[b]) * (q[c] - p[c])) / d
    if (e < 0 || f < 0 || e + f > 1) continue
    const l = (p[a] + (q[a] - p[a]) * e + (r[a] - p[a]) * f - from) * s; if (l < 0) continue
    hits.push([l, t.paint]); best = Math.min(best, l)
  }
  return [...new Set(hits.filter(h => h[0] < best + .003).map(h => h[1]))]
}
// where in a house w by d, h high round the origin, seen from outside, from above and from its middle, two paints share a plane
function shared(main, w, d, h) {
  const T = triangles(main), half = [w / 2, 0, d / 2], bad = []
  const look = (a, s, from, us, vs, what) => { for (const u of us) for (const v of vs) if (met(T, a, s, from, u, v).length > 1) bad.push(`${what} ${u.toFixed(2)} ${v.toFixed(2)}`) }
  // (close to the edges, where the parts meet, and here and there between them)
  const along = (L, edge = L) => [...[.02, .07, .13, .17, .19, .215, .225, .24, .258, .275, .29, .31, .33, .5].flatMap(o => [o - edge, edge - o]), -L * .63, -L * .4, -L * .21, .013, L * .37, L * .71], ys = [.21, .6, 1.1, 1.9, 2.6, h - .7, h - .2, h - .05, h + .03, h + .08, h + .17, h + .21, h + .3]
  for (const s of [-1, 1]) {
    look(0, s, -s * (half[0] + .5), ys, along(half[2]), `wall x${-s}`); look(2, s, -s * (half[2] + .5), along(half[0]), ys, `wall z${-s}`)
    look(0, s, 0, ys, along(half[2]).filter(z => Math.abs(z) < half[2] - .3), `inside x${s}`); look(2, s, 0, along(half[0]).filter(x => Math.abs(x) < half[0] - .3), ys, `inside z${s}`)
  }
  look(1, 1, 2, along(half[2]), along(half[0]), 'ceiling'); look(1, -1, h + 9, along(half[2]), along(half[0]), 'roof')
  return bad
}

describe('no two faces in one plane', () => {
  const s = createSite(); sheds(s, rnd)
  for (const q of SHEDS) test(q.name, () => {
    // (the house by itself, moved to the origin)
    const b = s.chunks.get(`house${q.i}`).main; for (let i = 0; i < b.n; i++) { b.pos[i * 3] -= q.x; b.pos[i * 3 + 2] -= q.z }
    expect(shared(b, q.w, q.d, q.h + .15)).toEqual([])
  })
  test('a house of many storeys', () => {
    const o = createSite(); o.chunk('x'); shell(o, { w: 24, d: 18, floors: 1, wall: C.cream, lamps: [], warm: false })
    expect(shared(o.chunks.get('x').main, 24, 18, .15 + 4.6)).toEqual([])
  })
  test('the guards\' house', () => {
    const o = createSite(); o.chunk('x'); guards(o, 0, 0, 0, rnd)
    expect(shared(o.chunks.get('x').main, 9, 4.4, 3.1)).toEqual([])
  })
})
test('a lamp on a wall knows which way is out, however its house is turned', () => {
  const s = createSite(); sheds(s, rnd)
  for (const q of SHEDS) { const own = s.lamps.filter(l => l.way && Math.abs(l.x - q.x) < q.w / 2 + .5 && Math.abs(l.z - q.z) < .01); expect(own).toHaveLength(2); for (const l of own) expect(l.way[0] * (l.x - q.x)).toBeGreaterThan(0) }
})
