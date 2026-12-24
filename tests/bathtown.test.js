// Borgå as the simhall's windows show it (src/world/bath/bathtown.js, src/assets/bath/town.js), on the real main map
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mainMap, mainTown, pictureKinds, restoreMap } from '../scripts/lib/mainmap.js'
import { MARKET } from '../src/world/props.js'
import { SITES } from '../src/world/land.js'
import { ROOMS } from '../src/world/bath/bathplan.js'
import { LOOKS_OUT, MID, RIVER, ROOM_BOXES, SWIM, TORG, createTown, greenery, hOf, lotD, lotY, lawnGrass, occupied, streetLamps, streets, toHere, toMap, townGrid, townHouses, treetops, yOf } from '../src/world/bath/bathtown.js'

const inRoom = (x, z) => ROOM_BOXES.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3])
let map, town, houses, ways, taken
beforeAll(() => {
  const M = mainMap(), T = mainTown(M), { idx, G } = pictureKinds(M.meta)
  // (a few trees a chunk, as index.js's plant gives them)
  const plant = (i, j) => [[20, 30, 0], [70, 90, 2], [110, 50, 1]].map(([u, v, kind]) => ({ x: i * 128 + u, z: j * 128 + v, kind, s: 1, a: 0 }))
  map = { height: M.L.height, houses: T.houses, garages: T.garages, oldTown: T.oldPorvooHouses, church: M.places.sites.cathedral, season: 'summer', roads: M.L.roads, lanes: [], cv: null, G, idx, plant }
  town = createTown(map); houses = townHouses(town); ways = streets(town); taken = occupied(town, houses, ways)
}, 120000)
afterAll(restoreMap)

describe('where the hall stands', () => {
  test("the hall stands where the map's own building is, also in the story, which has no map loaded", () => { expect(SWIM).toEqual(SITES.swim) })
  test('a place on the map and in the hall are the same place, heights too', () => {
    for (const [x, z] of [[0, 0], [-120, -90], [300, 40], [17, 54]]) { const [a, b] = toHere(...toMap(x, z)); expect(a).toBeCloseTo(x, 6); expect(b).toBeCloseTo(z, 6) }
    expect(hOf(yOf(3.3))).toBeCloseTo(3.3, 9)
  })
  test("the square is the map's own, right outside the canal's windows and clear of the hall", () => {
    expect(TORG).toEqual(MARKET)
    const [x, z] = toHere(TORG.site[0], TORG.site[1]), c = Math.cos(TORG.site[2]), s = Math.sin(TORG.site[2])
    expect(Math.abs(x - 20)).toBeLessThan(40); expect(ROOMS.kanal.box[2] - z).toBeGreaterThan(20); expect(ROOMS.kanal.box[2] - z).toBeLessThan(90)
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [u * TORG.w / 2, v * TORG.d / 2], q = toHere(TORG.site[0] + p[0] * c + p[1] * s, TORG.site[1] - p[0] * s + p[1] * c); expect(inRoom(...q)).toBe(false) }
  })
  test('the ground is level at the walls and goes over into the town without a step', () => {
    for (const [a, b, c, d] of ROOM_BOXES) for (const [x, z] of [[a - 1, c - 1], [b + 1, d + 1]]) if (!inRoom(x, z)) expect(town.y(x, z)).toBeCloseTo(lotY(x, z), 6)
    let steep = 0
    for (let x = -200; x < 200; x += 5) for (let z = -170; z < 130; z += 5) if (lotD(x, z) > 2.9 && lotD(x, z) < 40) steep = Math.max(steep, Math.abs(town.y(x + .2, z) - town.y(x, z)) / .2)
    // (the bank up to the street before the aula is the steepest: five metres in two and a half, eased)
    expect(steep).toBeLessThan(3.1)
  })
  test('without a map there is still the lawn', () => {
    const bare = createTown(), h = townHouses(bare)
    expect([bare.y(0, 200), bare.kindAt(0, 0), streets(bare).length, h.near.length]).toEqual([-.3, '', 0, 0])
    expect(greenery(bare, h, [], occupied(bare, h, [])).near.length).toBeGreaterThan(10)
  })
  test('the rooms without a window never have the town drawn', () => {
    for (const id of ['hall', 'aula', 'kanal', 'aero', 'vinter', 'djungel']) expect(LOOKS_OUT.has(id)).toBe(true)
    for (const id of ['grotta', 'dBastu', 'labyrint', 'neon']) expect(LOOKS_OUT.has(id)).toBe(false)
  })
})

describe('the town', () => {
  test('it is Borgå: the old town, its landmarks and hundreds of houses, on dry land', () => {
    expect(houses.near.length).toBeGreaterThan(250); expect(houses.old.length).toBeGreaterThan(80); expect(houses.far.length).toBeGreaterThan(200)
    expect(houses.sights.map(s => s.id)).toEqual(expect.arrayContaining(['sparre', 'holm', 'bibliotek', 'konst']))
    // (the cathedral stands behind the square, in the middle of the hall's long windows)
    const [x, z] = toHere(houses.church[0], houses.church[1]); expect(Math.abs(x)).toBeLessThan(80); expect(z).toBeLessThan(-200)
    for (const h of houses.near) expect(town.y(...h.at)).toBeGreaterThan(RIVER - 1)
  })
  test('nothing of it stands or runs on the lot', () => {
    for (const h of [...houses.near, ...houses.far, ...houses.old, ...houses.garages, ...houses.sights]) expect(lotD(...h.at)).toBeGreaterThan(5)
    for (const s of ways) for (const p of s.line) expect(lotD(...p)).toBeGreaterThan(11)
    for (const l of streetLamps(town, ways)) expect(lotD(l.x, l.z)).toBeGreaterThan(4)
  })
  test('trees keep off the streets, the houses, the square, the river and the rooms', () => {
    for (const low of [false, true]) {
      const { near, far } = greenery(town, houses, ways, taken, { low }), n = near.length
      expect(n).toBeGreaterThan(low ? 50 : 200); expect(far.length).toBeLessThan(low ? 4501 : 16000)
      for (const t of near) { expect(inRoom(t.x, t.z)).toBe(false); if (lotD(t.x, t.z) > 6.5) expect(taken(t.x, t.z)).toBe(false); expect(t.y).toBeGreaterThan(RIVER) }
    }
  })
  test("the ground's lines run along the rooms' walls", () => {
    const g = townGrid(town, { low: true }), has = (a, v) => a.some(q => Math.abs(q - v) < .03)
    for (const [a, b, c, d] of ROOM_BOXES) expect([has(g.xs, a), has(g.xs, b), has(g.zs, c), has(g.zs, d)]).toEqual([true, true, true, true])
    expect(g.xs.length * g.zs.length).toBeLessThan(40000); expect(g.ys.every(Number.isFinite)).toBe(true)
    expect(Math.abs(g.xs[0] - MID[0])).toBeGreaterThan(1500)
  })
  test("the lawn's grass stands on the ground by the walls, never in a room or on the paving, and Låg has less", () => {
    const g = lawnGrass(town, taken), few = lawnGrass(town, taken, { low: true })
    expect(g.length).toBeGreaterThan(3000); expect(g.length).toBeLessThan(32000); expect(few.length).toBeLessThan(g.length / 3)
    for (const q of g) if (inRoom(q.x, q.z) || Math.abs(q.y - town.y(q.x, q.z)) > .02 || q.x > 8 && q.x < 26 && q.z > 28.3 && q.z < 52) throw new Error(`${q.x},${q.z}`)
  })
  test('the hills rise with the distance without a step, and the woods go on past the end of the map', () => {
    for (let a = 0; a < 6.28; a += .37) for (let d = 60, was = null; d < 2600; d += 4) {
      const x = MID[0] + Math.cos(a) * d, z = MID[1] + Math.sin(a) * d, y = town.y(x, z), top = treetops(town, x, z)
      if (!Number.isFinite(y) || top < 0 || top > 13 || d < 560 && top) throw new Error(`${x},${z}: ${y} ${top}`)
      if (was !== null && d > 520 && Math.abs(y - was) > 14) throw new Error(`a step of ${y - was} at ${d}, ${a}`)
      was = y
    }
    const edge = toHere(map.G.x0 - 300, map.G.z0 + map.G.h / 2); let n = 0
    for (let k = -20; k < 20; k++) if (town.wooded(edge[0], edge[1] + k * 23)) n++
    expect(n).toBeGreaterThan(15)
  })
  test('it is built whole and light enough, and nothing of it lies in a room', async () => {
    const { createBathSurfaces } = await import('../src/assets/bath/surfaces.js'), { townSteps } = await import('../src/assets/bath/town.js')
    // (a canvas that takes everything and paints nothing)
    const ctx = new Proxy({}, { get: (_, k) => k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(a.at(-2) * a.at(-1) * 4) }) : () => ctx, set: () => true })
    const had = globalThis.document; globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
    try { for (const low of [false, true]) {
      const S = createBathSurfaces({ size: 32 }), steps = townSteps(S, map, { low })
      let made = steps.next(); while (!made.done) made = steps.next()
      const { group, update, dispose } = made.value, bad = [], tris = {}
      update(.1, { x: 0, y: 2, z: -30, distanceTo: () => 30 }, { lamps: 1 })
      group.traverse(o => {
        if (!o.geometry) return
        for (const [k, a] of Object.entries(o.geometry.attributes)) if (!a.array.every(Number.isFinite)) bad.push(`${o.name} ${k}`)
        const n = (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; tris[o.name] = (tris[o.name] ?? 0) + n * (Number.isFinite(o.geometry.instanceCount) ? o.geometry.instanceCount : 1)
        if (!/^town-(houses|joinery|square|ground)$/.test(o.name)) return
        const P = o.geometry.attributes.position.array, I = o.geometry.index?.array
        for (let t = 0, m = I ? I.length : P.length / 3; t < m; t += 3) { let x = 0, z = 0; for (let q = 0; q < 3; q++) { const v = (I ? I[t + q] : t + q) * 3; x += P[v] / 3; z += P[v + 2] / 3 } if (inRoom(x, z)) { bad.push(`${o.name} in a room at ${x | 0},${z | 0}`); break } }
      })
      expect(bad).toEqual([])
      for (const n of ['town-houses', 'town-joinery', 'town-square', 'town-woods', 'town-ground', 'cars', 'water', 'lawn']) expect({ n, some: tris[n] > 0 }).toEqual({ n, some: true })
      expect(tris['town-houses'] + tris['town-joinery'] + tris['town-square']).toBeLessThan(low ? 420000 : 620000)
      expect(tris.lawn).toBeLessThan(low ? 80000 : 660000)
      dispose()
    } } finally { if (had) globalThis.document = had; else delete globalThis.document }
  }, 120000)
})
