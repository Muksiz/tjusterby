// Tjusterby round the player's house as its windows and garden show it (src/world/home/homevista.js, src/assets/home/surroundings.js),
// on the story's baked land, which is the real map
import { beforeAll, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { homeView, townView } from '../src/story/view.js'
import { unpack } from '../src/story/pack.js'
import { FINE, NEAR, REACH, canopy, createHomeVista, farTrees, grain, groundAt, homeGreenery, homeGrid, homeHouses, homeRoads, outOf, parkBy, parkOn, poles, roadway, skylineOf, toHere, toMap } from '../src/world/home/homevista.js'
import { PLAYER_HOME } from '../src/world/playerhome.js'

const packed = name => unpack(new Uint8Array(inflateSync(readFileSync(new URL(`../public/story/${name}`, import.meta.url)))))
const run = g => { let s = g.next(); while (!s.done) s = g.next(); return s.value }
let map, vista, clears, roadD, houses
beforeAll(() => {
  map = { ...homeView(packed('home.bin'), () => null), far: townView(packed('land.bin')) }
  vista = createHomeVista(map); clears = skylineOf(vista); roadD = roadway(vista); houses = homeHouses(vista, clears)
}, 60000)

describe("the story's baked land", () => {
  test('every house has its sort, and the old town, the cathedral and the small roads are there', () => {
    const { far } = map
    expect(far.houses.filter(h => h.kind).length).toBe(far.houses.length)
    expect(far.houses.filter(h => h.style).length).toBeGreaterThan(1500)
    expect(far.oldTown.length).toBeGreaterThan(50); expect(far.church).toHaveLength(3)
    expect(far.lanes.length).toBeGreaterThan(1000); for (const l of far.lanes) if (!(l.kind >= 0) || l.pts.length < 1) throw new Error(JSON.stringify(l))
  })
})

describe('the land', () => {
  test('a place on the map and here are the same place, the house in the middle', () => {
    const [x, z] = toHere(PLAYER_HOME.house.x, PLAYER_HOME.house.z); expect(x).toBeCloseTo(0, 6); expect(z).toBeCloseTo(0, 6)
    for (const p of [[30, -200], [-900, 1400]]) { const q = toHere(...toMap(...p)); expect(q[0]).toBeCloseTo(p[0], 6); expect(q[1]).toBeCloseTo(p[1], 6) }
  })
  test('it goes on without a step where the fine map ends, and to the horizon past the end of the board', () => {
    for (let a = 0; a < 6.28; a += .21) for (let d = 40, was = null; d < REACH; d += 2) {
      const y = vista.y(Math.cos(a) * d, Math.sin(a) * d)
      if (!Number.isFinite(y)) throw new Error(`${a} ${d}`)
      if (was !== null && Math.abs(d - FINE) < 8 && Math.abs(y - was) > 2.5) throw new Error(`a step of ${y - was} at ${d}, ${a}`)
      was = y
    }
  })
  test('the ground lies on it and is finite, coarser on Låg', () => {
    const high = run(homeGrid(vista)), low = run(homeGrid(vista, true))
    for (const g of [high, low]) expect(g.ys.every(Number.isFinite)).toBe(true)
    expect(low.nx * low.nz).toBeLessThan(high.nx * high.nz)
  })
  test('without far, the map round the house is all there is', () => {
    const v = createHomeVista({ ...map, far: undefined }); expect(Number.isFinite(v.y(1000, 1000))).toBe(true); expect(v.kindAt(5000, 5000)).toBe(null)
  })
  test('the woods are only raised to their tops far off', () => { for (let d = 0; d < 240; d += 7) expect(canopy(vista, d, d * .3)).toBe(0) })
})

test('a parked car stands on the ground as it is drawn: no wheel in the air, none deep in it', () => {
  // (a slope: up along x and down along z)
  const xs = [-9, -4, 1, 6, 12], zs = xs, ys = zs.flatMap(z => xs.map(x => 3 + x * .2 - z * .1)), slope = { xs, zs, ys, nx: 5, nz: 5 }
  expect(groundAt(slope, 2.3, -3)).toBeCloseTo(3.76, 6)
  for (const a of [0, .7, 2.5, -1.9]) { const [, y, , , sx, sz] = parkOn(slope, 2, 1, a); expect(y).toBeCloseTo(3.3, 6); expect(sx).toBeCloseTo(.2, 6); expect(sz).toBeCloseTo(-.1, 6) }
  for (const low of [false, true]) {
    const land = run(homeGrid(vista, low))
    for (const h of houses.near) for (const a of [0, 1, 2]) {
      const [x, y, z, , sx, sz] = parkOn(land, ...h.at, a), c = Math.cos(a), s = Math.sin(a)
      for (const l of [-1.76, 1.76]) for (const w of [-1.02, 1.02]) {
        const dx = c * l + s * w, dz = c * w - s * l, over = y + dx * sx + dz * sz - groundAt(land, x + dx, z + dz)
        if (over > .001 || over < -.35) throw new Error(`a wheel ${over} over the ground at ${h.at}`)
      }
    }
  }
})

test('the neighbours park where their yards are level, off the road and clear of the house', () => {
  let cars = 0
  for (const low of [false, true]) {
    const land = run(homeGrid(vista, low)), some = homeHouses(vista, clears, { low }), green = homeGreenery(vista, some, roadD, { low })
    for (const h of some.near) for (const turn of [-.3, 0, .3]) {
      const q = parkBy(land, some, h, turn, roadD, green); if (!q) continue
      cars++
      const [x, , z, , sx, sz] = q, a = h.a - PLAYER_HOME.house.a, dx = x - h.at[0], dz = z - h.at[1], l = Math.cos(a) * dx - Math.sin(a) * dz, m = Math.sin(a) * dx + Math.cos(a) * dz
      expect(Math.hypot(sx, sz)).toBeLessThan(.16); expect(roadD(x, z)).toBeGreaterThan(1.4)
      expect(Math.max(Math.abs(l) - h.w * 1.35 / 2, Math.abs(m) - h.d * 1.35 / 2)).toBeGreaterThan(2.1)
    }
  }
  expect(cars).toBeGreaterThan(15)
})

describe('what stands on it', () => {
  test('nothing grows in the garden, on a road or in the sea; Låg has less', () => {
    const green = homeGreenery(vista, houses, roadD), trees = farTrees(vista, clears, roadD, houses), few = farTrees(vista, clears, roadD, homeHouses(vista, clears, { low: true }), { low: true })
    expect(green.length).toBeGreaterThan(300); expect(trees.length).toBeGreaterThan(1500); expect(few.length).toBeLessThan(trees.length)
    for (const q of [...green, ...trees]) if (outOf(q.x, q.z) < 0) throw new Error(`in the garden: ${JSON.stringify(q)}`)
    for (const q of trees) if (vista.y(q.x, q.z) < vista.sea || roadD(q.x, q.z) < 0) throw new Error(`in the way: ${JSON.stringify(q)}`)
  })
  test('the grain stands on the fields, close by in thin rows', () => {
    const rows = grain(vista, houses, roadD); expect(rows.length).toBeGreaterThan(1000)
    for (const q of rows) if (outOf(q.x, q.z) < 0 || roadD(q.x, q.z) < 0 || !Number.isFinite(q.y)) throw new Error(JSON.stringify(q))
    expect(rows.some(q => q.fine) && rows.some(q => !q.fine)).toBe(true)
  })
  test('a hill hides what is behind it: fewer houses are drawn than there are, and never the player\'s own', () => {
    expect(houses.near.length).toBeGreaterThan(5); expect(houses.far.length).toBeGreaterThan(5)
    expect(houses.near.length + houses.far.length).toBeLessThan(map.far.houses.length / 3)
    for (const h of [...houses.near, ...houses.far]) if (Math.hypot(...h.at) < 14) throw new Error('in the garden')
    expect(NEAR.low).toBeLessThan(NEAR.high)
  })
  test('there are roads to drive on and wires along them', () => { expect(homeRoads(vista).length).toBeGreaterThan(0); expect(poles(vista).flat().length).toBeGreaterThan(5) })
})

test('it is all built, finite and light enough, on Hög and Låg', async () => {
  const [{ surroundingsSteps }, { vec3 }] = await Promise.all([import('../src/assets/home/surroundings.js'), import('three/tsl')])
  const ctx = new Proxy({}, { get: (_, k) => k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(a.at(-2) * a.at(-1) * 4) }) : () => ctx, set: () => true })
  const had = globalThis.document; globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  try { let was = Infinity; for (const low of [false, true]) {
    const { group, update, dispose } = run(surroundingsSteps(map, { above: vec3(.4, .5, .7), below: vec3(.2), haze: vec3(.6), clear: () => vec3(1), low })), bad = []; let tris = 0, meshes = 0
    group.traverse(o => {
      if (!o.geometry) return
      meshes++; const n = (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; tris += n * (Number.isFinite(o.geometry.instanceCount) ? o.geometry.instanceCount : 1)
      for (const [k, a] of Object.entries(o.geometry.attributes)) if (!a.array.every(Number.isFinite)) bad.push(`${o.name} ${k}`)
    })
    expect(bad).toEqual([]); expect(typeof update).toBe('function'); expect(meshes).toBeLessThan(600); expect(tris).toBeLessThan(low ? 6e5 : 1.8e6); expect(tris).toBeLessThan(was); was = tris
    dispose()
  } } finally { if (had) globalThis.document = had; else delete globalThis.document }
}, 120000)
