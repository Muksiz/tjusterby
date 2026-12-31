// The heaps of earth, gravel and snow, the dirt patches under them and the log piles (fleet.js placeDirt and pitLayout,
// land.js SCHAKT_HEAPS, nature.js logPiles): none on a road, a small road, the railway, a house, water or each other's
// site, and in Box Schakt's yard none through the fence, the crusher or a machine.
import { PLOT } from '../src/world/airport.js'
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainMap, mainRoutes, mainTown, restoreMap } from '../scripts/lib/mainmap.js'
import { DC_SPOTS, TIPS, TIP_R, SNOW_PILES, GRAVEL_PITS, HAULS, tipEnd, haulEnd, SCHAKT_YARD, SCHAKT_HEAPS, SCHAKT_CRUSHER, SCHAKT_MACHINES, fromRunway } from '../src/world/land.js'
import { pitLayout, pitPatch, RAIL_DIGS, RAIL_CLEAR } from '../src/world/fleet.js'
import { dirtClear } from '../src/world/townplan.js'
import { logPiles, logDir, LOG } from '../src/world/nature.js'
import { rng } from '../src/world/geo.js'
import { AIR } from '../src/world/data.js'

describe('on the map', () => {
  let M, L, houses, patches
  beforeAll(() => {
    M = mainMap(); L = M.L; mainRoutes(M)
    houses = mainTown(M).allHouses
    const dirtD = (x, z) => Math.min(L.roadD(x, z), L.laneD(x, z))
    patches = [
      ...Object.entries(TIPS).map(([k, sp]) => { const [x, z] = tipEnd(sp); return { name: 'tip ' + k, x, z, R: TIP_R * 1.12, parts: [{ x: sp[1][0], z: sp[1][1], r: 4.4 }] } }),
      ...[[SNOW_PILES, false], [GRAVEL_PITS, true]].flatMap(([T, pit]) => Object.entries(T).map(([k, sp]) => {
        const q = pitPatch(sp, dirtD, M.water, pit)
        return { name: (pit ? 'pit ' : 'pile ') + k, x: q.x, z: q.z, R: q.R * 1.12, parts: pitLayout(sp, tipEnd(sp), dirtD, M.water, pit).parts }
      })),
      ...[...Object.keys(RAIL_DIGS), 'p_kylning'].map(id => { const [x, z] = haulEnd(HAULS[id]); return { name: 'dig ' + id, x, z, R: TIP_R * 1.12, parts: [] } }),
    ]
  })
  afterAll(() => restoreMap())
  test('no patch or heap on a road, a small road, the railway, water or a house', () => {
    expect(patches.length).toBe(11)
    for (const p of patches) {
      for (const [x, z, r] of [[p.x, p.z, p.R], ...p.parts.map(q => [q.x, q.z, q.r])]) for (const f of [0, .5, 1]) for (let k = 0; k < 24; k++) {
        const a = k / 24 * Math.PI * 2, px = x + Math.cos(a) * r * f, pz = z + Math.sin(a) * r * f
        expect(L.roadD(px, pz), p.name).toBeGreaterThan(0)
        expect(L.laneD(px, pz), p.name).toBeGreaterThan(0)
        expect(L.railD(px, pz), p.name).toBeGreaterThan(RAIL_CLEAR - 1)
        expect(M.water(px, pz), p.name).toBe(false)
      }
      for (const h of houses) expect(Math.hypot(h.x - p.x, h.z - p.z) - Math.hypot(h.w, h.d) / 2, p.name).toBeGreaterThan(p.R)
    }
  })
  test("the cooling water's dig in front of Googol's data centre, not under it", () => {
    const p = patches.find(q => q.name === 'dig p_kylning'), [x, z] = DC_SPOTS[0]
    // (the building's corners are up to 25 from its middle: dataCentre.js)
    expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(p.R + 25)
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(80)
  })
  test('no patch on another', () => {
    for (const p of patches) for (const q of patches) if (p !== q) expect(Math.hypot(p.x - q.x, p.z - q.z), `${p.name}, ${q.name}`).toBeGreaterThan(p.R + q.R - 3)
  })
  test("the airport forest's log piles off the roads and each other", () => {
    const plot = { u0: -AIR.len / 2 - 10, u1: AIR.len / 2 + 10, v0: PLOT.v0 + 4, v1: PLOT.v1 - 4, at: fromRunway }
    for (const seed of [1, 2, 3]) {
      const P = logPiles({ roadD: L.roadD, laneD: L.laneD, isWater: M.water }, plot, rng(seed))
      expect(P.length).toBe(14)
      for (const [x, z, a] of P) {
        const [dx, dz] = logDir(a)
        for (let t = -LOG.len / 2; t <= LOG.len / 2; t += .5) expect(Math.min(L.roadD(x + dx * t, z + dz * t), L.laneD(x + dx * t, z + dz * t))).toBeGreaterThan(LOG.half)
        for (const q of P) if (q[0] !== x || q[1] !== z) expect(Math.hypot(q[0] - x, q[1] - z)).toBeGreaterThan(LOG.len)
      }
    }
    // (none at all rather than one on a road)
    expect(logPiles({ roadD: () => 0, isWater: () => false }, plot, rng(1))).toEqual([])
  })
})

test('the ground for the dirt: small roads are closed to it, but a haul track may cross one', () => {
  const clear = dirtClear({ water: () => false, roadD: () => 50, laneD: x => Math.abs(x), hg: { free: () => true } })
  expect(clear(2, 0)).toBe(false); expect(clear(4, 0)).toBe(true)
  expect(clear.track(0, 0)).toBe(true); expect(clear.dirtD(7, 0)).toBe(7)
})

test("Box Schakt's heaps inside the fence, off the crusher and the machines' tracks", () => {
  const [x0, x1, z0, z1] = SCHAKT_YARD.slab, [cx0, cx1, cz0, cz1] = SCHAKT_CRUSHER, TRACKS = 1.95
  for (const h of SCHAKT_HEAPS) {
    expect(Math.min(h.x - h.r - x0, x1 - h.x - h.r, h.z - h.r - z0, z1 - h.z - h.r)).toBeGreaterThan(.3)
    expect(Math.hypot(Math.max(cx0 - h.x, h.x - cx1, 0), Math.max(cz0 - h.z, h.z - cz1, 0))).toBeGreaterThan(h.r)
    for (const [x, z] of [SCHAKT_YARD.loader, ...SCHAKT_MACHINES]) expect(Math.hypot(x - h.x, z - h.z)).toBeGreaterThan(h.r + TRACKS)
  }
  for (const [x, z] of SCHAKT_MACHINES) expect(Math.hypot(Math.max(cx0 - x, x - cx1, 0), Math.max(cz0 - z, z - cz1, 0))).toBeGreaterThan(TRACKS)
})
