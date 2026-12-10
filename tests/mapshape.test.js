// The realistic-scale map's road and building shapes (issue #89), on small made-up tiles.
import { describe, test, expect } from 'bun:test'
import { FLAG } from '../src/map/tilefmt.js'
import { specOf, tileNet, tileRoads } from '../src/map/roadshape.js'
import { lookOf, boxOf, triangulate, tileBuildings, hash, landAt } from '../src/map/buildshape.js'

const road = (a, b, pts, cls = 'residential', flags = 0, lanes = 0) => ({ a, b, cls, flags, lanes, layer: 0, name: '', ref: '', pts })
const tile = (ix, iz, roads = [], buildings = [], areas = {}) => ({ ix, iz, roads, buildings, areas, lines: {} })
const triArea = (P, i, j, k) => { const a = [P[i * 3], P[i * 3 + 2]], b = [P[j * 3], P[j * 3 + 2]], c = [P[k * 3], P[k * 3 + 2]]; return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2 }
const areaOf = s => { let A = 0; for (let i = 0; i < s.idx.length; i += 3) A += triArea(s.pos, s.idx[i], s.idx[i + 1], s.idx[i + 2]); return A }

describe('roads', () => {
  test('width and surface come from the class, the lanes and the flags', () => {
    expect(specOf(road(1, 2, [], 'motorway', FLAG.oneway, 2))).toMatchObject({ w: 9.8, surf: 'dark', edge: true, mid: false, lanes: 2 })
    expect(specOf(road(1, 2, [], 'motorway', FLAG.oneway)).w).toBe(11)
    expect(specOf(road(1, 2, [], 'motorway', FLAG.oneway, 3)).w).toBeCloseTo(13.2, 6)
    expect(specOf(road(1, 2, [], 'secondary'))).toMatchObject({ w: 7.5, mid: true, edge: true })
    expect(specOf(road(1, 2, [], 'service', FLAG.driveway)).w).toBe(2.8)
    expect(specOf(road(1, 2, [], 'residential', FLAG.unpaved))).toMatchObject({ surf: 'gravel', mid: false })
    expect(specOf(road(1, 2, [], 'pedestrian', FLAG.cobble)).surf).toBe('cobble')
    expect(specOf(road(1, 2, [], 'motorway', FLAG.link | FLAG.oneway)).w).toBeLessThanOrEqual(6.5)
  })
  test('a straight road is a strip of its own width and length', () => {
    const R = tileRoads(tile(0, 0, [road(1, 2, [[100, 100, 5], [300, 100, 5]])]), [])
    expect(areaOf(R.surface)).toBeCloseTo(200 * 5.5, 0)
    for (let i = 1; i < R.surface.pos.length; i += 3) expect(R.surface.pos[i]).toBeCloseTo(5, 6)
    expect(R.marks.idx.length).toBe(0)
  })
  test('a tile takes in the neighbour\'s roads that meet its own, and leaves out tunnels', () => {
    const a = tile(0, 0, [road(1, 2, [[900, 500, 0], [1000, 500, 0]]), road(8, 9, [[100, 100, 0], [200, 100, 0]], 'primary', FLAG.tunnel)])
    const b = tile(1, 0, [road(2, 3, [[1000, 500, 0], [1100, 500, 0]]), road(2, 4, [[1000, 500, 0], [1000.01, 600, 0]]), road(5, 6, [[1500, 500, 0], [1600, 500, 0]])])
    const N = tileNet(a, [b, null])
    expect(Object.keys(N.segs).length).toBe(3); expect(N.own.length).toBe(1)
    expect(N.at.get('n2').length).toBe(3)
    // the junction at the border is trimmed for, and belongs to the tile it lies in
    const Ra = tileRoads(a, [b]), Rb = tileRoads(b, [a])
    expect(areaOf(Ra.surface)).toBeLessThan(100 * 5.5)
    expect(areaOf(Ra.surface) + areaOf(Rb.surface)).toBeGreaterThan(300 * 5.5 - 60)
    for (const v of [...Ra.surface.pos, ...Rb.surface.pos]) expect(Number.isFinite(v)).toBe(true)
  })
  test('a main road has edge lines and a dashed middle line; a road over the ground gets banks, a bridge its sides', () => {
    const t = tile(0, 0, [road(1, 2, [[100, 100, 8], [400, 100, 8]], 'primary'), road(3, 4, [[100, 300, 6], [200, 300, 6]], 'residential', FLAG.bridge)])
    const R = tileRoads(t, [], () => 2)
    expect(R.marks.idx.length).toBeGreaterThan(0)
    expect(areaOf(R.marks)).toBeGreaterThan(2 * 300 * .14)
    expect(R.banks.idx.length).toBeGreaterThan(0)
    const flat = tileRoads(tile(0, 0, [road(1, 2, [[100, 100, 2.2], [400, 100, 2.2]])]), [], () => 2)
    expect(flat.banks.idx.length).toBe(0)
  })
})

describe('buildings', () => {
  const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]]
  const b = (pts, kind = 'yes', levels = 0, height = 0) => ({ kind, levels, height, name: '', pts })
  test('what a building is comes from its kind, size and land', () => {
    expect(lookOf(b(rect(0, 0, 4, 5))).look).toBe('shed')
    expect(lookOf(b(rect(0, 0, 10, 8))).look).toBe('house')
    expect(lookOf(b(rect(0, 0, 40, 30)), 'ind').look).toBe('hall')
    expect(lookOf(b(rect(0, 0, 40, 14)), 'res')).toMatchObject({ look: 'block', roof: 'flat' })
    expect(lookOf(b(rect(0, 0, 20, 20), 'storage_tank')).look).toBe('tank')
    expect(lookOf(b(rect(0, 0, 40, 14), 'apartments', 6)).h).toBeCloseTo(6 * 3.1 + .6, 6)
    expect(lookOf(b(rect(0, 0, 10, 8), 'yes', 0, 7.5)).h).toBe(7.5)
    // the same building is the same every time
    expect(lookOf(b(rect(50, 60, 10, 8)))).toEqual(lookOf(b(rect(50, 60, 10, 8))))
    expect(hash(1, 2)).toBe(hash(1, 2)); expect(hash(1, 2)).not.toBe(hash(2, 1))
  })
  test('the box round a footprint, and a ring cut into triangles', () => {
    const box = boxOf([[0, 0], [10, 10], [7, 13], [-3, 3]])
    expect(box.a).toBeCloseTo(Math.hypot(10, 10) / 2, 6); expect(box.b).toBeCloseTo(Math.hypot(3, 3) / 2, 6); expect(box.fill).toBeCloseTo(1, 6)
    const L = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]], T = triangulate(L)
    expect(T.length).toBe(4)
    let A = 0
    for (const [i, j, k] of T) A += Math.abs((L[j][0] - L[i][0]) * (L[k][1] - L[i][1]) - (L[j][1] - L[i][1]) * (L[k][0] - L[i][0])) / 2
    expect(A).toBeCloseTo(64, 6)
    expect(triangulate([...L].reverse()).length).toBe(4)
  })
  test('a tile\'s buildings stand on the ground and reach their height', () => {
    const t = tile(0, 0, [], [b(rect(100, 100, 10, 8)), b(rect(300, 300, 60, 40), 'industrial')], { ind: [[rect(250, 250, 200, 200)]] })
    expect(landAt(t, 320, 320)).toBe('ind'); expect(landAt(t, 10, 10)).toBe('')
    const B = tileBuildings(t, x => x / 100)
    expect(B.list.length).toBe(2)
    const [house, hall] = B.list
    expect(house.roof).toBe('gable'); expect(hall.roof).toBe('flat')
    expect(house.base).toBeLessThan(1); expect(house.top).toBeGreaterThan(1.1 + house.h)
    expect(hall.top).toBeCloseTo(3.6 + hall.h, 6)
    expect(B.idx.length % 3).toBe(0); expect(B.pos.length).toBe(B.col.length)
    for (const v of B.pos) expect(Number.isFinite(v)).toBe(true)
  })
})

describe('trees', () => {
  const { tileTrees, treeShare } = require('../src/map/treeplace.js')
  const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]]
  test('trees stand in the forest, off the roads, the houses and the water, the same every time', () => {
    const t = tile(2, 3, [road(1, 2, [[2000, 3500, 0], [3000, 3500, 0]], 'primary')], [{ kind: 'yes', levels: 0, height: 0, name: '', pts: rect(2300, 3200, 20, 12) }],
      { forest: [[rect(2000, 3000, 1000, 700)]], lake: [[rect(2600, 3050, 200, 150)]] })
    const T = tileTrees(t)
    expect(T.n).toBeGreaterThan(4500); expect(T.n).toBeLessThan(7000)
    for (let i = 0; i < T.n; i++) {
      const [x, z, h, k] = T.data.subarray(i * 4, i * 4 + 4)
      expect(x >= 2000 && x <= 3000 && z >= 3000 && z <= 3704).toBe(true)
      expect(Math.abs(z - 3500) > 5).toBe(true)
      expect(x > 2604 && x < 2796 && z > 3054 && z < 3196).toBe(false)
      expect(x > 2300 && x < 2320 && z > 3200 && z < 3212).toBe(false)
      expect(h > 4 && h < 20).toBe(true); expect([0, 1, 2]).toContain(k)
    }
    expect(tileTrees(t).data).toEqual(T.data)
    // the first half is spread over the whole forest, not one corner of it
    let west = 0
    for (let i = 0; i < T.n / 2; i++) if (T.data[i * 4] < 2500) west++
    expect(west / (T.n / 2)).toBeGreaterThan(.4); expect(west / (T.n / 2)).toBeLessThan(.6)
    expect(tileTrees(tile(0, 0)).n).toBe(0)
  })
  test('far tiles draw fewer of their trees', () => {
    expect(treeShare(100)).toBe(1); expect(treeShare(2000)).toBeLessThan(treeShare(1000)); expect(treeShare(100, true)).toBe(.5)
  })
})
