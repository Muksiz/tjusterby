// The tips', snow piles' and gravel pits' patches (fleet.js placeDirt, pitLayout, dirtLevel; issue #316): their heaps,
// screen and loader clear of the roads; the patches level where the trucks stand; one patch at Tjusterby
import './canvas-stub.js'
import { describe, test, expect, beforeAll } from 'bun:test'
import { mainMap, mainRoutes } from './mainmap.js'
import { TIPS, SNOW_PILES, GRAVEL_PITS, tipEnd, TIP_R } from '../src/world/land.js'
import { pitLayout, pitPatch, dirtLevel, DIRT_R, DIRT_GAP } from '../src/world/fleet.js'

describe('the dirt patches', () => {
  let M, L
  // (from the roads' and the houses' lanes' and driveways' edges: lanes.js)
  let D
  beforeAll(() => { M = mainMap(); mainRoutes(M); L = M.L; D = (x, z) => Math.min(L.roadD(x, z), L.laneD(x, z)) })
  test("each pit's and pile's heaps, screen and loader on dry ground clear of the roads and the houses' lanes (Ölstens' and Borgå's on them before)", () => {
    const all = [...Object.entries(GRAVEL_PITS).map(([k, sp]) => ['pit:' + k, sp, true]), ...Object.entries(SNOW_PILES).map(([k, sp]) => ['pile:' + k, sp, false])]
    expect(all.length).toBeGreaterThanOrEqual(3)
    for (const [id, sp, pit] of all) {
      const lay = pitLayout(sp, tipEnd(sp), D, L.isWater ?? (() => false), pit)
      expect(lay.clear, id).toBe(true)
      for (const q of lay.parts) expect(D(q.x, q.z), `${id} ${q.kind}`).toBeGreaterThan(q.r + 1.5)
      if (pit) expect(lay.parts.map(q => q.kind).sort()).toEqual(['heap', 'heap', 'loader', 'screen'])
    }
  })
  test("each patch of earth kept back from the roads: a tip's DIRT_GAP clear, a pile's or pit's 6 (Borgå's pit out of the town, where there is room)", () => {
    // (the round as infra.js dirtWorks draws it, up to 12 % out)
    const edge = (x, z, R) => { let m = Infinity; for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; m = Math.min(m, L.roadD(x + Math.cos(a) * R * 1.12, z + Math.sin(a) * R * 1.12)) } return m }
    expect(Object.keys(TIPS).length).toBe(4)
    for (const [k, sp] of Object.entries(TIPS)) expect(edge(sp[1][0], sp[1][1], TIP_R), 'tip ' + k).toBeGreaterThan(DIRT_GAP)
    for (const [k, sp, pit] of [...Object.entries(SNOW_PILES).map(([k, sp]) => [k, sp, false]), ...Object.entries(GRAVEL_PITS).map(([k, sp]) => [k, sp, true])]) {
      const q = pitPatch(sp, D, L.isWater ?? (() => false), pit)
      expect(edge(q.x, q.z, Math.max(q.R, pit ? DIRT_R.pit : DIRT_R.pile)), (pit ? 'pit ' : 'pile ') + k).toBeGreaterThan(6)
    }
  })
  test('the patches level where the trucks stand; the ground away from them as it was', () => {
    const H = dirtLevel(L.height, D, L.isWater)
    const spots = [...Object.values(TIPS).map(sp => [tipEnd(sp), 5]),
      ...[...Object.values(SNOW_PILES).map(sp => [sp, false]), ...Object.values(GRAVEL_PITS).map(sp => [sp, true])].map(([sp, pit]) => { const q = pitPatch(sp, D, L.isWater ?? (() => false), pit); return [[q.x, q.z], Math.max(q.R, DIRT_R.pit) - 4] })]
    for (const [[x, z], r] of spots) {
      let lo = Infinity, hi = -Infinity, before = 0
      for (let dz = -r; dz <= r; dz += 1) for (let dx = -r; dx <= r; dx += 1) {
        if (dx * dx + dz * dz > r * r || D(x + dx, z + dz) < 5) continue
        const y = H(x + dx, z + dz); lo = Math.min(lo, y); hi = Math.max(hi, y)
        before = Math.max(before, Math.abs(L.height(x + dx, z + dz) - L.height(x, z)))
      }
      expect(hi - lo, `${x.toFixed(0)},${z.toFixed(0)}`).toBeLessThan(.15)
    }
    // (far from every patch: untouched)
    for (const [x, z] of [[100, 100], [900, 300], [1500, 900]]) expect(H(x, z)).toBe(L.height(x, z))
  })
  test("Tjusterby: one patch, its väglag tip by the bus stop (its snow pile's left out)", () => {
    expect(TIPS.tjusterby).toBeTruthy()
    expect(SNOW_PILES.tjusterby).toBeUndefined()
  })
})
