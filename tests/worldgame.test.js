// The game's places on the map (issue #139): the old board's projection, fitting a place to free ground,
// placing every place, and laying the placed points over the old board's tables.
import { test, expect, describe } from 'bun:test'
import { readFileSync, existsSync } from 'node:fs'
import { OLD, oldToLatLon, latLonToOld, fromOld, MAPS, project } from '../src/world/scale.js'
import { roadIndex } from '../scripts/worldmap/houses.js'
import { fitSite, placeGame, gamePlaces, REACH } from '../scripts/worldmap/gamesites.js'
import { useGamePlaces, fieldsOf, fieldRows, gameFootprints, PART_R } from '../src/world/game.js'
import { SITES, DC_SPOTS, TJ, oldAt, OLD_AT } from '../src/world/land.js'
import { AIR, KREPPELBY } from '../src/data.js'

describe('the old board on the new map', () => {
  test('old points turn into latitude and longitude and back exactly', () => {
    for (const [x, z] of [[0, 0], [270, 319], [-20, -70], [960, 700], [491, -10]]) {
      const [lat, lon] = oldToLatLon(x, z)
      const [x2, z2] = latLonToOld(lat, lon)
      expect(x2).toBeCloseTo(x, 8); expect(z2).toBeCloseTo(z, 8)
    }
    // (the old board's origin, shifted by OX, OZ, is at LAT0, LON0)
    const [lat, lon] = oldToLatLon(-OLD.OX, -OLD.OZ)
    expect(lat).toBeCloseTo(OLD.LAT0, 10); expect(lon).toBeCloseTo(OLD.LON0, 10)
  })
  test('old distances come out about 2.8 times longer', () => {
    const S = MAPS.main, a = fromOld(S, 200, 200), b = fromOld(S, 300, 200)
    const k = Math.hypot(b[0] - a[0], b[1] - a[1]) / 100
    expect(k).toBeGreaterThan(2.6); expect(k).toBeLessThan(3.1)
    expect(fromOld(S, 200, 200)).toEqual(project(S, ...oldToLatLon(200, 200)))
  })
})

describe('fitting a place', () => {
  test('a free spot stays where it is', () => {
    expect(fitSite(10, 10, 5, { ok: () => true })).toEqual([10, 10])
  })
  test('a place moves to the nearest free ground', () => {
    // (no room west of x = 40)
    const p = fitSite(0, 0, 5, { ok: x => x > 40, step: 1 })
    expect(p[0]).toBeGreaterThan(40); expect(p[0]).toBeLessThan(43); expect(Math.abs(p[1])).toBeLessThan(2)
  })
  test('a place within reach of a road, or right by it', () => {
    const road = x => Math.abs(x - 100)
    const reach = fitSite(0, 0, 10, { ok: () => true, road, step: 1 })
    expect(road(...reach)).toBeLessThanOrEqual(10 + REACH)
    const by = fitSite(0, 0, 3, { ok: () => true, road, mode: 'by', step: 1 })
    expect(road(...by)).toBeLessThanOrEqual(3 + 2.5)
  })
  test('no room within reach: null', () => {
    expect(fitSite(0, 0, 5, { ok: () => false, far: 20 })).toBeNull()
  })
})

describe('placing the game', () => {
  // a synthetic map: the old board doubled in size, land everywhere, a road every 60 units, water south of z = -60
  const toNew = (lat, lon) => latLonToOld(lat, lon).map(v => v * 2)
  const road = x => Math.min(((x % 60) + 60) % 60, 60 - ((x % 60) + 60) % 60)
  const placed = placeGame({ toNew, land: (x, z) => z > -60, onWater: (x, z) => z < -60, shoreAt: () => true, road, named: () => null, fixed: {} })
  test('every place is placed, none lost', () => {
    expect(placed.lost).toEqual([])
    for (const p of gamePlaces()) expect(placed.places[p.key]).toBeDefined()
  })
  test('places with room do not overlap', () => {
    const ps = gamePlaces().filter(p => p.r > 0 && !p.list && !p.water)
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const a = placed.places[ps[i].key], b = placed.places[ps[j].key]
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThanOrEqual(ps[i].r + ps[j].r - .01)
    }
  })
  test('a place on the water is on the water', () => {
    for (const p of gamePlaces().filter(p => p.water)) expect(placed.places[p.key][1]).toBeLessThan(-60)
  })
  test("the parts of one thing keep their places from it at the models' size, not the map's", () => {
    // (the map here is twice the old board: the bar's screen and Tolkis's pitches stay as far off as they were)
    const off = (a, b) => [b[0] - a[0], b[1] - a[1]].map(v => +v.toFixed(2))
    expect(off(placed.places.bar, placed.places.barScreen)).toEqual(off(SITES.bar, SITES.barScreen))
    expect(off(placed.places.bar, placed.places.barFace)).toEqual(off(SITES.bar, SITES.barFace))
    expect(off(placed.places.tele, placed.places.gupiHut)).toEqual(off(SITES.tele, SITES.gupiHut))
    expect(off(...placed.places.football)).toEqual(off(...SITES.football))
    expect(off(placed.places.footballMid, placed.places.football[0])).toEqual(off(SITES.footballMid, SITES.football[0]))
  })
  test('a real place is put where the map names it, and a fixed one where it was built', () => {
    const r = placeGame({ toNew, land: () => true, road, named: n => n === 'Borgå simhall' ? [5, 5] : null, fixed: { cathedral: [77, 88] } })
    expect(r.places.swim).toEqual([5, 5]); expect(r.places.cathedral).toEqual([77, 88])
    // (Biltema beside Kungsporten's stores, wherever the old board had it)
    const k = placeGame({ toNew, land: () => true, road, named: () => null, fixed: { kungsporten: [1000, 1000, 0] } })
    expect(Math.hypot(k.places.biltema[0] - (1000 - 66), k.places.biltema[1] - (1000 + 26))).toBeLessThan(40)
  })
})

describe('the places on the old tables', () => {
  test('useGamePlaces lays the places over SITES, the data centres, TJ, the airport and Kreppelby', () => {
    const keep = { sites: structuredClone(SITES), dc: structuredClone(DC_SPOTS), tj: [...TJ], air: [AIR.x, AIR.y], krep: [...KREPPELBY], f: OLD_AT.f }
    try {
      useGamePlaces(MAPS.main, { depot: [1, 2], dc0: [3, 4], tj: [5, 6], air: [7, 8], kreppelby: [9, 10], football: [[1, 1], [2, 2]] })
      expect(SITES.depot).toEqual([1, 2]); expect(SITES.football).toEqual([[1, 1], [2, 2]])
      expect(DC_SPOTS[0]).toEqual([3, 4, keep.dc[0][2]])
      expect(TJ).toEqual([5, 6]); expect([AIR.x, AIR.y]).toEqual([7, 8]); expect(KREPPELBY).toEqual([9, 10])
      // (the spots given as numbers go onto the new map)
      expect(oldAt(270, 319)).toEqual(fromOld(MAPS.main, 270, 319))
    } finally {
      Object.assign(SITES, keep.sites); keep.dc.forEach((d, i) => { DC_SPOTS[i] = d }); TJ[0] = keep.tj[0]; TJ[1] = keep.tj[1]
      AIR.x = keep.air[0]; AIR.y = keep.air[1]; KREPPELBY[0] = keep.krep[0]; KREPPELBY[1] = keep.krep[1]; OLD_AT.f = keep.f
    }
    expect(oldAt(270, 319)).toEqual([270, 319])
  })
  test('fields lie on the farmland and keep apart', () => {
    const farm = x => x > 0 && x < 400
    const f = fieldsOf({ x0: -200, z0: 0, x1: 600, z1: 400 }, { farm, ok: () => true, max: 40 })
    expect(f.length).toBeGreaterThan(10)
    for (const a of f) { expect(farm(a.x)).toBe(true); expect(['hay', 'wheat', 'barley', 'rape', 'stubble', 'oats']).toContain(a.crop) }
    // (seeded: the same fields every time)
    expect(fieldsOf({ x0: -200, z0: 0, x1: 600, z1: 400 }, { farm, ok: () => true, max: 40 })).toEqual(f)
  })
  test('a field with a brook across it between its corners is no field (the grid check)', () => {
    // (a brook 2.5 wide along x = 101: the 9 corner and middle points of a field straddling it can all miss it)
    const brook = x => Math.abs(x - 101) > 1.25
    const f = fieldsOf({ x0: 0, z0: 0, x1: 200, z1: 200 }, { farm: () => true, ok: brook, max: 60 })
    expect(f.length).toBeGreaterThan(5)
    for (const a of f) {
      const c = Math.cos(a.a), s = Math.sin(a.a)
      // (no field reaches across it)
      const xs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => a.x + p * a.w / 2 * c - q * a.d / 2 * s)
      expect(Math.min(...xs) > 101 || Math.max(...xs) < 101).toBe(true)
    }
  })
  test('a tractor\'s round: rows up and down the field and back along the headland, a closed loop that stays on it', () => {
    const f = { x: 50, z: -20, w: 44, d: 28, a: .4 }, P = fieldRows(f)
    expect(P.length).toBeGreaterThan(50)
    const c = Math.cos(f.a), s = Math.sin(f.a), loc = ([x, z]) => [(x - f.x) * c + (z - f.z) * s, -(x - f.x) * s + (z - f.z) * c]
    // on the field, every point
    for (const p of P) { const [u, v] = loc(p); expect(Math.abs(u)).toBeLessThanOrEqual(f.w / 2 + 1e-6); expect(Math.abs(v)).toBeLessThanOrEqual(f.d / 2 + 1e-6) }
    // smooth (no jumps), closed (the last point next to the first)
    for (let i = 1; i <= P.length; i++) { const a = P[i - 1], b = P[i % P.length]; expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeLessThan(1.6) }
    // rows: long straight runs along the field, at four or more distinct offsets across it
    const rows = new Set(P.map(loc).filter(([u]) => Math.abs(u) < 5).map(([, v]) => Math.round(v)))
    expect(rows.size).toBeGreaterThanOrEqual(4)
    // too small a field: no round
    expect(fieldRows({ x: 0, z: 0, w: 10, d: 6, a: 0 })).toEqual([])
  })
})

const PLACES = 'public/map/main/places.json'
describe.if(existsSync(PLACES))('the main board\'s places', () => {
  const P = JSON.parse(readFileSync(PLACES, 'utf8')), S = MAPS.main
  test('data centre generators and substations clear the road edge', () => {
    const roads = roadIndex(JSON.parse(readFileSync('public/map/main/roads.json', 'utf8')))
    DC_SPOTS.forEach((_, i) => {
      expect(roads.nearest(...P.game['dc' + i], 60).e).toBeGreaterThan(Math.hypot(23.5, 11.5))
    })
  })
  test('every game place is written, on the board', () => {
    for (const p of gamePlaces()) {
      const v = P.game[p.key]
      expect(v).toBeDefined()
      for (const [x, z] of p.list ? v : [v]) { expect(x).toBeGreaterThan(S.x0); expect(x).toBeLessThan(S.x1); expect(z).toBeGreaterThan(S.z0); expect(z).toBeLessThan(S.z1) }
    }
  })
})

describe('the ground the game places take', () => {
  test('a room round each fitted place, its own round each part and each spot of a list, none for the landmarks', () => {
    const game = { depot: [10, 20], bar: [0, 0], barScreen: [5, 5], football: [[100, 0], [120, 0]], footballMid: [110, 0], tj: [1, 1], cathedral: [50, 50] }
    const rooms = { depot: 34, bar: 12, football: 22, tj: 0, cathedral: 16 }
    const f = gameFootprints(game, rooms)
    expect(f).toContainEqual({ x: 10, z: 20, r: 34 })
    expect(f).toContainEqual({ x: 5, z: 5, r: PART_R.barScreen })
    expect(f.filter(q => q.r === PART_R.football).map(q => q.x)).toEqual([100, 120])
    // (no room: Tjusterby's middle, the pitches' middle; a landmark already on the map)
    expect(f.some(q => q.x === 1 || q.x === 110 || q.x === 50)).toBe(false)
    expect(gameFootprints(game, rooms, []).some(q => q.x === 50)).toBe(true)
  })
})
