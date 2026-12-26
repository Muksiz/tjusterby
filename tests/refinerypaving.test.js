// Headless tests for the refinery's ground (src/world/refinerygreen.js, refinerypaving.js): old asphalt only where the
// plant needs it, green hills with trees between, the overgrown abandoned corner, the markings and the crumbling edge.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { FENCE, ROADS, BUILDINGS, BUNDS, GATE, GUARD, PARKING, OLD, UNITS, TANKS, TERMINAL, footprints, inFence } from '../src/world/refineryplan.js'
import { pavingSurface, pavingFringe, siteMarkings, groundTint, LIFT, FRINGE, ZEBRAS } from '../src/world/refinerypaving.js'
import { paveAt, hillAt, growFree, greenSite, oldBushes, inOld, roadRect, WILD } from '../src/world/refinerygreen.js'
import { KIND } from '../src/world/paint.js'
import { plantChunk } from '../src/world/forest.js'
import { CHUNK } from '../src/world/lod.js'
import { pictureKinds, mainMap, mainRoutes } from '../scripts/lib/mainmap.js'
import { dSeg } from '../src/world/geo.js'

const Y = 5, S = pavingSurface(ROADS, Y), marks = siteMarkings(ROADS)
const tri = (G, i) => G.idx.slice(i, i + 3).map(k => G.pos.slice(k * 3, k * 3 + 3))
const up = ([a, b, c]) => ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2
const toFence = (x, z) => Math.min(...FENCE.map((a, i) => dSeg(x, z, a, FENCE[(i + 1) % FENCE.length])))
const inside = ([x0, z0, x1, z1], [x, z]) => x > x0 && x < x1 && z > z0 && z < z1
const along = ({ a, b }) => [0, .25, .5, .75, 1].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
const site = (step, each) => { for (let x = 765; x < 978; x += step) for (let z = 1372; z < 1742; z += step) if (inFence(x, z)) each(x, z) }
const M = mainMap(), P = pictureKinds(M.meta), G = P.G, before = P.idx.slice(), idx = P.idx.slice()
greenSite(idx, G)
const kind = (a, x, z) => a[Math.floor(z - G.z0) * G.w + Math.floor(x - G.x0)]

describe('the refinery\'s asphalt', () => {
  test('lies where the plant stands and drives, with much of the site left green', () => {
    let all = 0, paved = 0
    site(2, (x, z) => { all++; if (paveAt(x, z) < 0) paved++ })
    expect(paved / all).toBeGreaterThan(.4)
    expect(paved / all).toBeLessThan(.75)
    for (const f of footprints()) if (f.rect && f.kind !== 'guard' && !inOld((f.rect[0] + f.rect[2]) / 2, (f.rect[1] + f.rect[3]) / 2, 2)) for (const [x, z] of [[f.rect[0], f.rect[1]], [f.rect[2], f.rect[1]], [f.rect[2], f.rect[3]], [f.rect[0], f.rect[3]]]) if (!inOld(x, z) && paveAt(x, z) > 0) throw new Error(`${f.kind} ${f.name ?? ''} at ${x},${z} stands out on the grass`)
    for (const q of [TERMINAL.rect, ...PARKING]) expect(paveAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2)).toBeLessThan(0)
  })

  test('every triangle faces up, and the ground layer covers just what is paved', () => {
    let area = 0, down = 0, want = 0
    for (let i = 0; i < S.idx.length; i += 3) {
      const T = tri(S, i), k = up(T)
      if (k < -1e-6) down++
      if (T.every(p => Math.abs(p[1] - Y - LIFT.ground) < 1e-9)) area += k
    }
    site(1, (x, z) => { if (paveAt(x, z) < 0) want++ })
    expect(down).toBe(0)
    expect(Math.abs(area / want - 1)).toBeLessThan(.03)
    expect(S.pos.every(Number.isFinite) && S.col.every(Number.isFinite)).toBe(true)
    expect(S.idx.length / 3).toBeLessThan(45000)
  })

  test('is dark and uneven', () => {
    const v = []
    site(5, (x, z) => { if (paveAt(x, z) < -1) v.push(groundTint(x, z)[1] * .214) })
    // (linear: the old paving was .38)
    expect(Math.max(...v)).toBeLessThan(.2)
    expect(Math.max(...v) / Math.min(...v)).toBeGreaterThan(1.5)
  })

  test('crumbles from solid at its edge to nothing on the grass, lying on the ground', () => {
    const ground = (x, z) => .01 * x - .002 * z, K = pavingFringe(ground)
    expect(K.idx.length).toBeGreaterThan(3000)
    let solid = 0, gone = 0
    for (let i = 0; i < K.idx.length; i += 3) expect(up(tri(K, i))).toBeGreaterThan(-1e-6)
    for (let i = 0; i < K.pos.length / 3; i++) {
      const [x, y, z] = K.pos.slice(i * 3, i * 3 + 3), a = K.col[i * 4 + 3]
      expect(y).toBeCloseTo(ground(x, z) + LIFT.ground)
      expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThanOrEqual(1)
      if (a === 1) solid++
      if (a === 0) gone++
      if (!inFence(x, z)) expect(toFence(x, z)).toBeLessThan(FRINGE + 1.5)
    }
    expect(solid).toBeGreaterThan(300); expect(gone).toBeGreaterThan(300)
  })

  test('the markings lie on it, within the fence, clear of the buildings, bunds and the guard house', () => {
    const solid = [...BUILDINGS, GUARD].map(b => [b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2]).concat(BUNDS.map(b => b.rect))
    const bad = marks.filter(m => along(m).some(p => !inFence(...p) || solid.some(q => inside(q, p))) || paveAt((m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2) > .5)
    expect(bad.map(m => [m.a, m.b])).toEqual([])
  })

  test('no building stands on the truck parking bays', () => {
    for (const [x0, z0, x1, z1] of PARKING) for (const b of BUILDINGS)
      expect(b.x + b.w / 2 <= x0 || b.x - b.w / 2 >= x1 || b.z + b.d / 2 <= z0 || b.z - b.d / 2 >= z1).toBe(true)
  })

  test('a road\'s lines stop where another road crosses; each crossing is on a road', () => {
    for (const m of marks.filter(q => q.road != null)) ROADS.forEach((R, j) => { if (j !== m.road) expect(along(m).some(p => inside(roadRect(R.pts, R.w), p))).toBe(false) })
    for (const z of ZEBRAS) expect(ROADS.some(R => inside(roadRect(R.pts, R.w), z))).toBe(true)
    ROADS.forEach((_, i) => expect(marks.filter(m => m.road === i).length).toBeGreaterThan(10))
    expect(marks.some(m => m.road === 0 && m.a[0] < GATE.x + 10)).toBe(false)
  })
})

describe('the refinery\'s green', () => {
  test('hills rise in the gaps, level under the asphalt and along the fence, with no steep steps', () => {
    let top = 0, high = 0
    site(1, (x, z) => {
      const h = hillAt(x, z)
      top = Math.max(top, h); if (h > 1.5) high++
      if (paveAt(x, z) < -.5 && h > .03) throw new Error(`a hill ${h.toFixed(2)} high over the asphalt at ${x},${z}`)
      if (toFence(x, z) < 1) expect(h).toBeLessThan(.05)
      expect(Math.abs(hillAt(x + 1, z) - h)).toBeLessThan(1.4)
    })
    expect(top).toBeGreaterThan(3.5)
    expect(high).toBeGreaterThan(2500)
    expect(hillAt(500, 500)).toBe(0)
  })

  test('the ground picture: meadow and forest on the site, the industrial ground round it gone green, the sea left alone', () => {
    const n = {}
    site(1, (x, z) => { const k = kind(idx, x, z); n[k] = (n[k] ?? 0) + 1 })
    expect(n[KIND.forest]).toBeGreaterThan(3000)
    expect(n[KIND.meadow]).toBeGreaterThan(n[KIND.forest])
    expect(n[KIND.ind]).toBeUndefined()
    for (let i = Math.floor(700 - G.x0); i < 1040 - G.x0; i += 3) for (let j = Math.floor(1320 - G.z0); j < 1800 - G.z0; j += 3) {
      // (each pixel's middle)
      const x = G.x0 + i + .5, z = G.z0 + j + .5
      const a = kind(before, x, z), b = kind(idx, x, z)
      // (but a pool inside the fence is filled in)
      if (a === KIND.water && inFence(x, z)) expect([KIND.meadow, KIND.forest]).toContain(b)
      else if (a === KIND.sea || a === KIND.water || a === KIND.shore || (!inFence(x, z) && (a !== KIND.ind || toFence(x, z) > WILD))) expect(b).toBe(a)
    }
  })

  test('trees grow on the site, in the abandoned corner too, but on nothing in use, no road and no fence', () => {
    const trees = [], open = { free: (x, z, r) => growFree(x, z, r) }, kindAt = (x, z) => kind(idx, x, z) === KIND.forest ? 125 : 0
    for (let i = Math.floor(764 / CHUNK); i <= 978 / CHUNK; i++) for (let j = Math.floor(1370 / CHUNK); j <= 1742 / CHUNK; j++) trees.push(...plantChunk(i, j, { kindAt, roadD: M.L.roadD, water: () => false, houses: open, rect: M.S }))
    const here = trees.filter(t => inFence(t.x, t.z)), old = here.filter(t => inOld(t.x, t.z))
    expect(here.length).toBeGreaterThan(150)
    expect(old.length).toBeGreaterThan(8)
    const F = footprints()
    for (const t of here) {
      expect(toFence(t.x, t.z)).toBeGreaterThan(1.7)
      for (const [i, R] of ROADS.entries()) if (!R.old || !inOld(t.x, t.z)) expect(inside(roadRect(ROADS[i].pts, R.w), [t.x, t.z])).toBe(false)
      if (inOld(t.x, t.z)) { for (const q of TANKS) expect(Math.hypot(q.x - t.x, q.z - t.z)).toBeGreaterThan(q.r) }
      else for (const f of F) if (f.rect ? inside(f.rect, [t.x, t.z]) : Math.hypot(f.x - t.x, f.z - t.z) < f.r) throw new Error(`a tree on the ${f.kind}`)
    }
  })

  test('the abandoned corner is a small part, off the trucks\' way, with bushes in it', () => {
    const units = UNITS.filter(u => u.old), bunds = BUNDS.filter(b => b.old)
    expect(units.length).toBeGreaterThan(0); expect(units.length).toBeLessThan(UNITS.length / 3); expect(bunds.length).toBeGreaterThan(0)
    for (const q of [...units.map(u => [u.x - u.w / 2, u.z - u.d / 2, u.x + u.w / 2, u.z + u.d / 2]), ...bunds.map(b => b.rect)]) { expect(inOld(q[0], q[1])).toBe(true); expect(inOld(q[2], q[3])).toBe(true) }
    for (const b of BUNDS) if (!b.old) expect(inside(OLD, [(b.rect[0] + b.rect[2]) / 2, (b.rect[1] + b.rect[3]) / 2])).toBe(false)
    const bushes = oldBushes()
    expect(bushes.length).toBeGreaterThan(40)
    for (const b of bushes) expect(inOld(b.x, b.z, 1)).toBe(true)
  })

  test('Näste\'s trucks stay on the asphalt', () => {
    const R = mainRoutes(M)
    for (const Q of [...R.naste, ...R.nasteHem]) for (let i = 0; i < Q.n; i++) if (inFence(Q.x[i], Q.z[i]) && Q.x[i] > GATE.x + 3 && paveAt(Q.x[i], Q.z[i]) > -.3) throw new Error(`a truck on the grass at ${Q.x[i].toFixed(0)},${Q.z[i].toFixed(0)}`)
  })
})
