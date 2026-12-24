// Lovisa on the map (issue #148): its places moved from the old board and fitted by the import
// (scripts/worldmap/lovisasites.js), and on the board as the import wrote it (public/map/lovisa/): the places on
// land, Östbanan and the old freight line through it, the rubbish trucks' turning loop at Valkom beside the heaps, and
// their way there from Borgå and back.
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { MAPS, K, OLD_LOVISA, oldToLatLon, project, fromOld } from '../src/world/scale.js'
import { OLD } from '../src/map/frame.js'
import { placeLovisa, LOVISA_SPEC, NEAR } from '../scripts/worldmap/lovisasites.js'
import { lovisaSites, railOf, freightOf, westEdge, valkomLoop, sopRoutes, OUT, LOVISA_ROADS } from '../src/world/lovisaland.js'
import { SITES as OLD_SITES } from '../src/world/data-lovisa.js'
import { makeGrid, unpackHeights } from '../src/world/ground.js'
import { roadLand } from '../src/world/roadland.js'
import { motorwayOf } from '../src/world/motorway.js'
import { planner } from '../src/world/ways.js'
import { setBoard, BOARD, sampleCurve, clipToBoard } from '../src/world/geo.js'
import { streets, setRoadActions, actionsOf } from '../src/world/roadgraph.js'
import { routeKit } from '../src/world/infra.js'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const S = MAPS.lovisa

describe('Lovisa\'s places moved from the old board', () => {
  test('an old Lovisa point lands where the same place is on the new map', () => {
    // (the old board and the import's frame share their origin: an old unit is 1000/44 m, and K m a unit here)
    for (const [x, z] of [[0, 0], [600, 142], [880, 658]]) {
      const [nx, nz] = fromOld(S, x, z)
      expect(nx).toBeCloseTo(x * OLD / K, 1)
      expect(nz).toBeCloseTo(z * OLD / K, 1)
    }
    // (Lovisa's old board is its own projection, round its own corner, not the main board's)
    const [la, lo] = oldToLatLon(600, 142, OLD_LOVISA), [ma, mo] = oldToLatLon(600, 142)
    expect(Math.abs(lo - mo)).toBeGreaterThan(.5)
    expect(la).toBeCloseTo(60.52 - (142 + 80) / (OLD_LOVISA.KLAT * OLD_LOVISA.K), 6)
    expect(ma).not.toBeCloseTo(la, 3)
  })
  test('every old place has a spot, the import\'s where it has one', () => {
    const sites = lovisaSites(S, { church: [1, 2] })
    expect(Object.keys(sites).sort()).toEqual(Object.keys(OLD_SITES).sort())
    expect(sites.church).toEqual([1, 2])
    expect(sites.plant).toEqual(fromOld(S, ...OLD_SITES.plant))
  })
  // a flat board, all land, a road along z = 0
  const toNew = (lat, lon) => project(S, lat, lon)
  const flat = { toNew, land: () => true, road: (x, z) => Math.abs(z) - 2.5 }
  test('a landmark OpenStreetMap knows goes to its real spot, if that is near the old one', () => {
    const at = toNew(...oldToLatLon(...OLD_SITES.church, OLD_LOVISA))
    const near = [at[0] + 20, at[1] - 10], far = [at[0] + NEAR + 40, at[1]]
    expect(placeLovisa({ ...flat, named: n => n === 'Lovisa kyrka' ? near : null }).places.church).toEqual(near.map(v => +v.toFixed(2)))
    // (a bus stop called after it, far off, is not it)
    const p = placeLovisa({ ...flat, named: n => n === 'Lovisa kyrka' ? far : null }).places.church
    expect(Math.hypot(p[0] - at[0], p[1] - at[1])).toBeLessThan(NEAR)
  })
  test('the rest find room clear of the roads and each other, the heaps well clear of any road, the harbour by the water', () => {
    // (roads along z every 60 units, the shore along x = 1900: the sea east of it)
    const road = (x, z) => { const m = ((z % 60) + 60) % 60; return Math.min(m, 60 - m) - 2.5 }, shore = 1900
    const { places, lost } = placeLovisa({ toNew, land: () => true, shoreAt: (x, z, r) => Math.abs(shore - x) <= r + 3, road })
    expect(lost).toEqual([])
    for (const [k, sp] of Object.entries(LOVISA_SPEC)) {
      if (sp.keep || sp.island || !sp.r || sp.real) continue
      expect(road(...places[k])).toBeGreaterThan(sp.r * (sp.clear ?? .6) - .01)
    }
    expect(road(...places.dump)).toBeGreaterThan(LOVISA_SPEC.dump.r - .01)
    expect(Math.abs(places.harbour[0] - shore)).toBeLessThan(LOVISA_SPEC.harbour.r + 3 + .01)
    for (const [a, b] of [['harbour', 'dump'], ['plant', 'dc'], ['church', 'townhall']]) {
      expect(Math.hypot(places[a][0] - places[b][0], places[a][1] - places[b][1])).toBeGreaterThan(LOVISA_SPEC[a].r + LOVISA_SPEC[b].r - .01)
    }
    // (the station on Östbanan's line and the square kept where the old board has them)
    expect(places.station).toEqual(fromOld(S, ...OLD_SITES.station).map(v => +v.toFixed(2)))
  })
  test('the player\'s roads in Lovisa are saved under lovisa, apart from the main map\'s', () => {
    expect(LOVISA_ROADS).toBe('lovisa')
    setRoadActions({ main: [{ op: 'bulldoze', at: [1, 2] }], [LOVISA_ROADS]: [{ op: 'bulldoze', at: [3, 4] }] })
    expect(actionsOf(LOVISA_ROADS)).toEqual([{ op: 'bulldoze', at: [3, 4] }])
    expect(actionsOf('main')).toEqual([{ op: 'bulldoze', at: [1, 2] }])
    setRoadActions({})
  })
})

describe('the Lovisa board as the import wrote it', () => {
  let L, P, sites, natural, places, from, loop
  const keep = { ...BOARD }
  beforeAll(() => {
    setBoard(S)
    const dir = ROOT + 'public/map/lovisa/', meta = JSON.parse(readFileSync(dir + 'meta.json', 'utf8'))
    places = JSON.parse(readFileSync(dir + 'places.json', 'utf8'))
    const H = meta.height, hb = inflateSync(readFileSync(dir + meta.height.file))
    natural = makeGrid(H, unpackHeights(new Int16Array(hb.buffer, hb.byteOffset, hb.byteLength / 2), H.w, H.d, false), .01).at
    const N = JSON.parse(readFileSync(dir + meta.roads, 'utf8'))
    L = roadLand(N, streets(N), { natural, water: (x, z) => natural(x, z) <= 0 })
    P = planner(L.net.graph)
    sites = lovisaSites(S, places.game)
    from = westEdge(P)
    loop = valkomLoop(L, P, sites.dump, from, { room: 30, ok: (x, z) => natural(x, z) > .2 && L.roadD(x, z) > 3 })
  })
  afterAll(() => setBoard(keep))
  test('every place the import fitted is on land, inside the board', () => {
    for (const k of Object.keys(LOVISA_SPEC)) {
      const [x, z] = places.game[k]
      expect(x > S.x0 && x < S.x1 && z > S.z0 && z < S.z1).toBe(true)
      expect(natural(x, z)).toBeGreaterThan(0)
    }
    // (Hästholmen's power station on its island, south-east of the town, and Pernå's church far to the west)
    expect(sites.plant[0]).toBeGreaterThan(sites.church[0] + 500)
    expect(sites.pernaChurch[0]).toBeLessThan(sites.church[0] - 900)
  })
  test('the rubbish trucks take the motorway, in and home again', () => {
    const N = L.net.roads, M = planner(L.net.graph, { motorway: motorwayOf(N) })
    L.roadY ??= (x, z) => L.height(x, z)
    const kit = routeKit(L, Object.fromEntries(N.map(r => [r.id, clipToBoard(r.line, .2)])))
    const { sopbil, sopbilHem } = sopRoutes(L, kit, M, loop, from)
    for (const Q of [sopbil, sopbilHem]) {
      let d = 0
      for (let i = 1; i < Q.n; i++) { const step = Q.s[i] - Q.s[i - 1]; if (/^(e18|ramp)/.test(Q.ids[i])) expect(step).toBeLessThan(6); if (Q.ids[i] === 'e18') d += step }
      expect(d).toBeGreaterThan(100)
    }
  })
  test('the rubbish trucks come in from Borgå at the board\'s west edge', () => {
    expect(from).not.toBe(null)
    expect(from[0]).toBeLessThan(S.x0 + 1)
  })
  test('their turning loop is beside the heaps, room for both, off the road and on land', () => {
    expect(loop).not.toBe(null)
    const d = Math.hypot(loop.C[0] - sites.dump[0], loop.C[1] - sites.dump[1])
    expect(d).toBeGreaterThan(30 - .01)
    expect(d).toBeLessThan(90)
    expect(Math.hypot(loop.C[0] - loop.Q[0], loop.C[1] - loop.Q[1])).toBeCloseTo(OUT, 0)
    for (const P of loop.drive) for (const p of P) expect(natural(p[0], p[1])).toBeGreaterThan(0)
  })
  test('their way in reaches the loop along the streets, and the way home leaves the board where they came in', () => {
    L.roadY = (x, z) => L.height(x, z) + .12
    const out = Object.fromEntries(L.roads.map(r => [r.id, clipToBoard(r.line, .2)]))
    const R = sopRoutes(L, routeKit(L, out), P, loop, from)
    expect(R.sopbil).toBeDefined()
    expect(R.sopbilHem).toBeDefined()
    const ends = Q => [[Q.x[0], Q.z[0]], [Q.x[Q.n - 1], Q.z[Q.n - 1]]]
    const [a0, a1] = ends(R.sopbil), [b0, b1] = ends(R.sopbilHem)
    expect(Math.hypot(a0[0] - from[0], a0[1] - from[1])).toBeLessThan(4)
    expect(Math.hypot(b1[0] - from[0], b1[1] - from[1])).toBeLessThan(4)
    // (round the loop to its stop, and out from there)
    expect(Math.hypot(a1[0] - b0[0], a1[1] - b0[1])).toBeLessThan(1.5)
    expect(Math.hypot(a1[0] - loop.C[0], a1[1] - loop.C[1])).toBeLessThan(loop.R + 2)
    expect(R.sopbil.edgeIn).toBe(true)
    expect(R.sopbilHem.edgeOut).toBe(true)
    // (on the streets all the way but in the loop: no point off a road but its own; a roundabout's ring is drawn with
    // its junction, not as a street)
    for (let i = 0; i < R.sopbil.n; i++) {
      if (R.sopbil.ids[i] === 'loopin' || R.sopbil.ids[i] === 'ring') continue
      expect(L.roadD(R.sopbil.x[i], R.sopbil.z[i])).toBeLessThan(3)
    }
    // (slow in the loop, and their indicators on into it)
    expect(R.sopbil.cost.len).toBeGreaterThan(R.sopbil.len)
    expect(R.sopbil.blink.length).toBe(1)
  })
  test('Östbanan runs across the board through Lovisa station, the old line down to the harbour', () => {
    const line = clipToBoard(sampleCurve(railOf(S), 1.5), 0), near = (P, p) => Math.min(...P.map(q => Math.hypot(q[0] - p[0], q[1] - p[1])))
    expect(Math.min(...line.map(p => p[0]))).toBeLessThan(S.x0 + 2)
    expect(Math.max(...line.map(p => p[0]))).toBeGreaterThan(S.x1 - 2)
    // (the station building beside the line, as far off it as on the old board)
    expect(near(line, sites.station)).toBeLessThan(14 * OLD / K)
    const fr = freightOf(S)
    expect(near(fr, sites.harbour)).toBeLessThan(60)
    expect(Math.min(...fr.map(p => p[1]))).toBeLessThan(S.z0 + 2)
  })
})
