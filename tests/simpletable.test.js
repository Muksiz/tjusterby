// The tabletop, the Hindhår watcher and the board's table on the simplified map (issue #153): the board's plaque and
// scale, the compass floating on any water the map names (a lake above the sea too) and resting on land, the watcher's
// forest moved over and his spots in gaps of this map's own trees, and the old board's forest kept as it was.
import './canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import * as THREE from 'three'
import { SIMPLE, K, fromOld } from '../src/simple/frame.js'
import { OLD } from '../src/map/frame.js'
import { SCALE, PLAQUE, TOP, TABLE_Y } from '../src/simple/table.js'
import { hindharForest, treesIn } from '../src/simple/watch.js'
import { plantChunk, houseGrid } from '../src/simple/forest.js'
import { CHUNK } from '../src/simple/lod.js'
import { makeGrid, unpackHeights } from '../src/simple/ground.js'
import { buildTabletop } from '../src/world/tabletop.js'
import { watcherSpots, OFF, NEAR, GAP } from '../src/world/sighting.js'
import { HINDHAR_FOREST } from '../src/data.js'
import { roadLand } from '../src/simple/land.js'
import { streets } from '../src/world/roadgraph.js'
import { setBoard, BOARD, rng, inPoly } from '../src/world/geo.js'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const S = SIMPLE.main

describe('the board on its table', () => {
  test('its plaque gives this map\'s scale: the old board\'s 1:35 000, drawn OLD / K times bigger', () => {
    expect(SCALE).toBe(12000)
    expect(Math.abs(35000 * K / OLD - SCALE)).toBeLessThan(500)
    expect(PLAQUE.main[0]).toBe('TJUSTERBY TYCOON')
    expect(PLAQUE.lovisa[0]).toBe('LOVISA · LOVIISA')
    expect(PLAQUE.main[1]).toMatch(/^Skala 1:12\s000$/)
    // (the plinth and table as on the old board)
    expect([TOP, TABLE_Y]).toEqual([-24, -39])
  })
})

describe('the compass on the simplified map\'s water', () => {
  const keep = { ...BOARD }
  afterAll(() => setBoard(keep))
  // a board of land at 5, a lake (its surface at 3) round (300, 300) and the sea (ground −6) east of x = 600
  const lake = (x, z) => Math.hypot(x - 300, z - 300) < 60
  const L = { height: (x, z) => x > 600 ? -6 : lake(x, z) ? 1 : 5 }
  const level = (x, z) => x > 600 ? 0 : lake(x, z) ? 3 : null
  let tt, clock = 100
  // (s seconds of frames, on one clock that only goes forward)
  const run = (s = 8) => { for (const end = clock + s; clock < end; clock += 1 / 60) tt.update(clock) }
  beforeAll(() => {
    setBoard({ x0: 0, x1: 1000, z0: 0, z1: 800 })
    tt = buildTabletop(L, new THREE.Scene(), { top: TOP, table: TABLE_Y, level, spot: [0, 0, 0], reduce: true })
  })
  test('it starts on the table beside the board', () => {
    expect(tt.object.position.y).toBeCloseTo(TABLE_Y, 0)
    expect(tt.object.position.z).toBeGreaterThan(BOARD.z1)
  })
  test('dropped on land it rests on the ground', () => {
    tt.drop(200, 500); run()
    const p = tt.object.position
    expect(p.y).toBeGreaterThan(5 - .5)
    expect(p.y).toBeLessThan(5 + 2)
  })
  test('dropped in a lake it floats at the lake\'s surface, not on its bed', () => {
    tt.drop(300, 300); run()
    const p = tt.object.position
    expect(p.y).toBeGreaterThan(3 - 2.5)
    expect(p.y).toBeLessThan(3)
  })
  test('dropped in the sea it floats at 0 and drifts', () => {
    tt.drop(800, 400); run(4)
    const a = tt.object.position.clone()
    run(4)
    expect(a.y).toBeGreaterThan(-2.5)
    expect(a.y).toBeLessThan(0)
    expect(tt.object.position.distanceTo(a)).toBeGreaterThan(.01)
  })
  test('in winter the sea is ice: it lies on it', () => {
    tt.setIce(1)
    tt.drop(800, 400); run()
    expect(tt.object.position.y).toBeGreaterThan(-.5)
    tt.setIce(0)
  })
})

describe('the watcher in the forest round Hindhår', () => {
  test('the forest\'s outline is moved over point by point', () => {
    const P = hindharForest(S)
    expect(P.length).toBe(HINDHAR_FOREST.length)
    P.forEach((poly, i) => {
      expect(poly.length).toBe(HINDHAR_FOREST[i].length)
      expect(poly[0]).toEqual(fromOld(S, ...HINDHAR_FOREST[i][0]))
    })
  })
  test('treesIn keeps every tree a chunk plants inside the outline, and only those', () => {
    const polys = [[[10, 10], [200, 10], [200, 150], [10, 150]]]
    let asked = 0
    const plant = (ci, cj) => { asked++; const out = []; for (let k = 0; k < 20; k++) out.push({ x: ci * CHUNK + k * 9, z: cj * CHUNK + k * 7, kind: 0, s: 1, a: 0 }); return out }
    const T = treesIn(polys, plant)
    expect(asked).toBe((Math.floor(200 / CHUNK) + 1) * (Math.floor(150 / CHUNK) + 1))
    expect(T.length).toBeGreaterThan(0)
    expect(T.every(t => inPoly(t.x, t.z, polys[0]) && t.order === 9)).toBe(true)
  })
  test('on the old board the spots are as before (its own outline)', () => {
    const L = { isWater: () => false, roadD: (x, z) => 20, railD: () => 99, inField: () => false, builtUp: () => false, nearSite: () => false, keepOut: () => false, height: () => 2 }
    const a = watcherSpots(L, [], rng(1), 3), b = watcherSpots(L, [], rng(1), 3, HINDHAR_FOREST)
    expect(a).toEqual(b)
  })
  describe('on the main map as the import wrote it', () => {
    let spots, polys, trees, roadD
    const keep = { ...BOARD }
    beforeAll(() => {
      setBoard(S)
      const dir = ROOT + 'public/map/simple-main/', meta = JSON.parse(readFileSync(dir + 'meta.json', 'utf8'))
      const H = meta.height, hb = inflateSync(readFileSync(dir + meta.height.file))
      const natural = makeGrid(H, unpackHeights(new Int16Array(hb.buffer, hb.byteOffset, hb.byteLength / 2), H.w, H.d, false), .01).at
      // (the map's own roads; the forest everywhere off the water and the roads)
      const N = JSON.parse(readFileSync(dir + meta.roads, 'utf8')), water = (x, z) => natural(x, z) <= 0
      const R = roadLand(N, streets(N), { natural, water })
      polys = hindharForest(S)
      roadD = (x, z) => R.roadD(x, z)
      const plant = (ci, cj) => plantChunk(ci, cj, { kindAt: () => 125, roadD, water, houses: houseGrid([]), rect: S })
      trees = treesIn(polys, plant)
      const L = { isWater: (x, z) => natural(x, z) <= 0, roadD, railD: () => 99, inField: () => false, builtUp: () => false, nearSite: () => false, keepOut: () => false, height: natural }
      spots = watcherSpots(L, trees, rng(73), 12, polys)
    })
    afterAll(() => setBoard(keep))
    test('he finds his twelve spots, in the forest, in a gap between this map\'s trees, near the road and facing it', () => {
      expect(trees.length).toBeGreaterThan(1000)
      expect(spots.length).toBe(12)
      for (const p of spots) {
        expect(polys.some(P => inPoly(p.x, p.z, P))).toBe(true)
        expect(trees.every(t => Math.hypot(t.x - p.x, t.z - p.z) >= GAP)).toBe(true)
        expect(roadD(p.x, p.z)).toBeGreaterThanOrEqual(OFF)
        expect(roadD(p.x, p.z)).toBeLessThanOrEqual(NEAR)
        // (facing the road: a step the way he faces brings it nearer)
        expect(roadD(p.x + Math.sin(p.a) * 2, p.z + Math.cos(p.a) * 2)).toBeLessThan(roadD(p.x, p.z))
      }
    })
  })
})
