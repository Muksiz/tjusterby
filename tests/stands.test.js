// What grows keeps off what stands: the outlines of the places, boulders and bales (world/stands.js), how far the grass
// keeps from roads, lanes and the railway (world/plantplan.js offWays), and the grass and fences round the houses
// (world/yards.js) with their porches and steps (assets/buildings/homes.js homeJuts).
import '../scripts/lib/canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import { shapeD, rectAt, standsGrid, siteShapes, rockShapes, baleShapes } from '../src/world/stands.js'
import { offWays, TUFT, BANK } from '../src/world/plantplan.js'
import { planYard, yardPlans, THINGS, SEG } from '../src/world/yards.js'
import { homeJuts } from '../src/assets/buildings/homes.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'
import { plantChunk } from '../src/world/forest.js'
import { SITES, DEPOT_LOT, SCHAKT_YARD, depotAt, schaktAt } from '../src/world/land.js'
import { mainMap, mainRoutes, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)

describe('the shapes', () => {
  test('a turned rectangle and a circle: 0 inside, the distance outside', () => {
    const r = rectAt(10, 20, Math.PI / 2, [0, 6, -1, 1])
    // (local x is (cos a, -sin a): turned a quarter it runs to -z)
    expect(shapeD(r, 10, 16)).toBeCloseTo(0)
    expect(shapeD(r, 10, 12)).toBeCloseTo(2)
    expect(shapeD(r, 13, 17)).toBeCloseTo(2)
    expect(shapeD({ x: 0, z: 0, r: 2 }, 5, 0)).toBeCloseTo(3)
    expect(shapeD({ x: 0, z: 0, r: 2 }, 1, 0)).toBe(0)
  })
  test('the lookup answers as the shapes do, over its cells\' edges too', () => {
    const shapes = [rectAt(15, 15, .4, [-20, 9, -3, 5]), { x: -40, z: 8, r: 2 }], g = standsGrid(shapes)
    let taken = 0
    for (let x = -60; x < 60; x += 1.3) for (let z = -40; z < 60; z += 1.3) for (const pad of [0, .85, 3]) {
      const d = Math.min(...shapes.map(s => shapeD(s, x, z))), free = d > 0 && d >= pad
      expect(g.free(x, z, pad)).toBe(free)
      if (!free) taken++
    }
    expect(taken).toBeGreaterThan(100)
    expect(standsGrid().free(0, 0, 3)).toBe(true)
  })
  test('boulders and bales by their size', () => {
    const g = standsGrid([...rockShapes([{ x: 0, z: 0, s: 2 }]), ...baleShapes([{ x: 20, z: 0, a: 0 }])])
    expect(g.free(2, 0, 0)).toBe(false)
    expect(g.free(2.2, 0, 0)).toBe(true)
    expect(g.free(21.4, 0, 0)).toBe(false)
    expect(g.free(20, 1.3, 0)).toBe(true)
  })
})

test('on the map no tree or grass has room on Kullo åkeri\'s lot, in Box Schakt\'s yard or on a station', () => {
  const M = mainMap()
  mainRoutes(M)
  const line = M.L.railLine, g = standsGrid(siteShapes(line))
  for (const [slab, at] of [[DEPOT_LOT.slab, depotAt], [SCHAKT_YARD.slab, schaktAt]]) {
    const [x0, x1, z0, z1] = slab
    for (let u = x0; u <= x1; u += 2.5) for (let v = z0; v <= z1; v += 2.5) expect(g.free(...at(u, v), .1)).toBe(false)
    expect(g.free(...at(x1 + 3.5, (z0 + z1) / 2), 3)).toBe(true)
  }
  for (const s of [SITES.station, SITES.borgaSt, SITES.krepSt]) {
    const p = line.reduce((a, b) => Math.hypot(b[0] - s[0], b[1] - s[1]) < Math.hypot(a[0] - s[0], a[1] - s[1]) ? b : a)
    expect(g.free(p[0], p[1], 0)).toBe(false)
    // (the station house, 13.5 out from the line on the side the place is on)
    const d = Math.hypot(s[0] - p[0], s[1] - p[1])
    if (d > 5) expect(g.free(p[0] + (s[0] - p[0]) / d * 13.5, p[1] + (s[1] - p[1]) / d * 13.5, 0)).toBe(false)
  }
  // a forest all over: none of it in the lot
  const [cx, cz] = depotAt(26, -2), C = 128, houses = { free: (x, z, r) => g.free(x, z, r) }
  const rect = { x0: cx - 500, z0: cz - 500, x1: cx + 500, z1: cz + 500 }
  const trees = plantChunk(Math.floor(cx / C), Math.floor(cz / C), { kindAt: () => 125, roadD: () => 99, water: () => false, houses, rect })
  const [lot] = siteShapes(line)
  expect(trees.length).toBeGreaterThan(100)
  for (const t of trees) expect(shapeD(lot, t.x, t.z)).toBeGreaterThanOrEqual(3)
})

describe('off the roads', () => {
  const ways = more => offWays({ roadD: () => 99, laneD: () => 99, railD: () => 99, fill: () => false, ...more })
  test('no blade reaches over a road, a lane or its wider mouth, or the railway\'s bank', () => {
    expect(ways()(0, 0)).toBe(true)
    const road = ways({ roadD: x => x }), lane = ways({ laneD: x => x }), rail = ways({ railD: x => x })
    expect(road(TUFT, 0)).toBe(false)
    expect(road(TUFT + 1, 0)).toBe(true)
    expect(lane(TUFT - .01, 0)).toBe(false)
    expect(lane(TUFT + .01, 0)).toBe(true)
    expect(ways({ laneD: x => x, roadD: () => 3 })(TUFT + .5, 0)).toBe(false)
    expect(rail(BANK - 1, 0)).toBe(false)
    expect(rail(BANK + 1, 0)).toBe(true)
    expect(rail(5, 0, .5, 3)).toBe(true)
  })
  test('nor over a junction\'s asphalt, which the distance to the roads does not cover', () => {
    const f = ways({ roadD: () => 5, fill: x => x < 0 })
    expect(f(-1, 0)).toBe(false)
    expect(f(TUFT - .1, 0)).toBe(false)
    expect(f(TUFT + .1, 0)).toBe(true)
  })
})

describe('round the houses', () => {
  const open = () => true
  const EDGES = new Set(['hedge', 'picket', 'plank', 'rail'].map(k => THINGS.indexOf(k)))
  const juts = h => homeJuts(h.style).map(({ rect, way }) => Object.assign(rectAt(h.x, h.z, h.a, rect), { way }))
  const home = (style, i = 0) => { const { w, d, h } = HOME_STYLES[style]; return { kind: 'house', style, x: i * 23, z: 0, w, d, h, a: i * .7 } }
  // (a row of each, near enough for the narrow yards)
  const STYLES = ['frontman', 'pulpet', 'funkis', 'kedja', 'jugend', 'allmoge', 'atrium']

  test('a porch and the way in to each door are found', () => {
    const all = homeJuts('frontman'), { d } = HOME_STYLES.frontman
    expect(all.filter(j => j.way).length).toBe(1)
    // (the door is left of the middle, its porch 1 deep)
    const porch = all.find(j => !j.way).rect
    expect(porch[0]).toBeLessThan(-1.45); expect(porch[1]).toBeGreaterThan(-1.45)
    expect(porch[3]).toBeGreaterThan(d / 2 + .9)
    expect(homeJuts('kedja').filter(j => j.way).length).toBe(3)
  })
  test('no hedge or fence crosses a porch, a deck or the way to a door', () => {
    let n = 0
    for (const style of STYLES) for (let i = 0; i < 12; i++) {
      const h = home(style, i), j = juts(h)
      for (const [t, x, z, a, size] of planYard(h, [h], open, juts)) if (EDGES.has(t)) {
        n++
        for (let k = -1; k <= 1; k += .25) for (const s of j) expect(shapeD(s, x + Math.cos(a) * k * size * SEG / 2, z - Math.sin(a) * k * size * SEG / 2)).toBeGreaterThan(.2)
      }
    }
    expect(n).toBeGreaterThan(200)
  })
  test('an apple tree\'s crown is clear of the walls and the eaves', () => {
    let n = 0
    for (const style of STYLES) for (let i = 0; i < 40; i++) {
      const h = home(style, i), c = Math.cos(h.a), s = Math.sin(h.a)
      for (const [t, x, z, , size] of planYard(h, [h], open, juts)) if (THINGS[t] === 'apple') {
        n++
        const u = Math.abs((x - h.x) * c - (z - h.z) * s) - h.w / 2, v = Math.abs((x - h.x) * s + (z - h.z) * c) - h.d / 2
        expect(Math.hypot(Math.max(0, u), Math.max(0, v))).toBeGreaterThan(1.15 * size + .5)
      }
    }
    expect(n).toBeGreaterThan(10)
  })
  test('the grass keeps off hedges, fences and sheds, and grows again where one is gone', () => {
    const houses = Array.from({ length: 10 }, (_, i) => home('frontman', i))
    let bare = false
    const Y = yardPlans(houses, { free: () => !bare, juts })
    const things = houses.flatMap(h => Y.plan(h))
    expect(things.length).toBeGreaterThan(30)
    for (const [t, x, z, a, size] of things) {
      expect(Y.free(x, z, TUFT)).toBe(false)
      // (just beside the piece, across it)
      if (EDGES.has(t)) expect(Y.free(x + Math.sin(a) * .8, z + Math.cos(a) * .8, TUFT)).toBe(false)
      expect(size).toBeGreaterThan(0)
    }
    expect(Y.free(houses[0].x, houses[0].z + 60, TUFT)).toBe(true)
    bare = true
    for (const h of houses) Y.forget(h)
    for (const [, x, z] of things) expect(Y.free(x, z, TUFT)).toBe(true)
  })
})
