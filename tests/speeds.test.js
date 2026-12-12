// Headless tests for the speed limits (src/world/speeds.js): each street's limit by its class, the vehicles' top
// speeds, winter's caps and the snow showers, and the background cars' tours keeping to the limits on the main map.
// Run with `bun test`.
import { describe, expect, test, afterAll } from 'bun:test'
import { KMH, kmh, CLS_LIMIT, VEHICLE_MAX, TYPE_LIMIT, COUNTRY, TOWN, TOWN_HOUSES, speedLimits, mapLimits, townAt, villeSpeed, winterCap, snowFall, speedFor, WINTER_CAP, SNOW_CAP } from '../src/world/speeds.js'
import { traffic } from '../src/world/traffic.js'
import { rng } from '../src/world/geo.js'
import { mainMap, mainRoutes, restoreMap } from './mainmap.js'

afterAll(restoreMap)

describe('limits', () => {
  test('km/h to units a second at the vehicles scale (1.35 m a unit)', () => {
    expect(kmh(120)).toBeCloseTo(120 / 3.6 / 1.35, 6)
    expect(KMH * 3.6 * 1.35).toBeCloseTo(1, 9)
  })
  test('the motorway 120, the country roads 80, residential streets 40', () => {
    expect(CLS_LIMIT.motorway).toBe(120)
    for (const c of ['trunk', 'primary', 'secondary', 'tertiary', 'unclassified']) expect(CLS_LIMIT[c]).toBe(80)
    expect(CLS_LIMIT.residential).toBe(40)
  })
  test('what the road is built as: a gravel road is slower than its class, a built road goes by its type', () => {
    const N = { segs: { a: { cls: 'unclassified', type: 'grus' }, b: { type: 'vag' }, c: { type: 'gata' }, d: { cls: 'residential', type: 'grus' } } }
    const lim = speedLimits(['a', 'b', 'c', 'd'].map(id => ({ id, segs: [id] })), N)
    expect([lim('a'), lim('b'), lim('c'), lim('d')]).toEqual([TYPE_LIMIT.grus, COUNTRY, TOWN, TOWN])
  })
  test('town is where there are houses enough near', () => {
    const at = n => townAt(Array.from({ length: n }, (_, i) => ({ x: 100 + i * 4, z: 100 })))
    expect(at(TOWN_HOUSES)(105, 105)).toBe(true)
    expect(at(TOWN_HOUSES - 1)(105, 105)).toBe(false)
    expect(at(TOWN_HOUSES)(400, 105)).toBe(false)
  })
  test('a road through town: 40 there, 80 out of it; the motorway and its ramps as they are; a slower street no faster', () => {
    const N = { segs: { a: { cls: 'secondary' }, b: { cls: 'motorway' }, c: { type: 'ramp' }, d: { cls: 'living_street' } } }
    const lim = speedLimits([{ id: 'r', kind: 'road', segs: ['a'] }, { id: 'm', kind: 'e18', segs: ['b'] }, { id: 'v', kind: 'ramp', segs: ['c'] }, { id: 'g', kind: 'road', segs: ['d'] }], N, x => x < 100)
    expect([lim('r', 0, 0), lim('r', 200, 0), lim('r')]).toEqual([40, 80, 80])
    expect([lim('m', 0, 0), lim('e18', 0, 0), lim('v', 0, 0), lim('ramp3', 0, 0), lim('g', 0, 0)]).toEqual([120, 120, 80, 80, 20])
  })
  test('a road built or upgraded while playing gets its limit on refresh', () => {
    const roads = [{ id: 'r', segs: ['a'] }], N = { segs: { a: { type: 'grus' } } }, lim = mapLimits(roads, N, [])
    N.segs.a.type = 'vag'; N.segs.b = { type: 'motorvag' }; roads.push({ id: 'ny', kind: 'e18', segs: ['b'] })
    lim.refresh()
    expect([lim('r'), lim('ny')]).toEqual([80, 120])
  })
  test('a street takes its fastest class; no class: by its kind; unknown: the default', () => {
    const N = { segs: { a: { cls: 'residential' }, b: { cls: 'primary' }, c: {} } }
    const lim = speedLimits([{ id: 'r1', segs: ['a', 'b'] }, { id: 'r2', segs: ['a'] }, { id: 'e18', kind: 'e18', segs: ['c'] }, { id: 'r3', kind: 'road' }], N)
    expect(lim('r1')).toBe(80)
    expect(lim('r2')).toBe(40)
    expect(lim('e18')).toBe(120)
    expect(lim('r3')).toBe(50)
    expect(lim('ramp7')).toBe(80)
    expect(lim('nowhere')).toBe(50)
  })
  test('mapLimits: the map\'s streets first, then the whole network\'s', () => {
    const N = { segs: { a: { cls: 'residential' }, b: { cls: 'primary' } } }
    const lim = mapLimits([{ id: 'r1', segs: ['a'] }], N, [{ id: 'r1', segs: ['b'] }, { id: 'w2', segs: ['b'] }])
    expect(lim('r1')).toBe(40)
    expect(lim('w2')).toBe(80)
  })
  test('heavy vehicles 92, buses 100, cars as the road lets them', () => {
    expect(speedFor('lastbil', 120)).toBe(92)
    expect(speedFor('dumper', 120)).toBe(92)
    expect(speedFor('sopbil', 120)).toBe(92)
    expect(speedFor('buss', 120)).toBe(100)
    expect(speedFor('bil', 120)).toBe(120)
    expect(speedFor('buss', 40)).toBe(40)
    expect(VEHICLE_MAX.lastbil).toBe(92)
  })
  test('Ville: well over the limit, never over 140', () => {
    expect(villeSpeed(40)).toBeGreaterThan(40); expect(villeSpeed(40)).toBeLessThan(80)
    expect(villeSpeed(120)).toBe(140); expect(villeSpeed(80)).toBe(140)
  })
})

describe('winter', () => {
  test('no cap in summer, 100 in winter, 80 while it snows', () => {
    expect(winterCap(0, 1)).toBe(Infinity)
    expect(winterCap(1, 0)).toBe(WINTER_CAP)
    expect(winterCap(1, 1)).toBe(SNOW_CAP)
    expect(WINTER_CAP).toBe(100)
    expect(SNOW_CAP).toBe(80)
    expect(speedFor('bil', 120, winterCap(1, 0))).toBe(100)
    expect(speedFor('bil', 120, winterCap(1, 1))).toBe(80)
    expect(speedFor('buss', 120, winterCap(1, 1))).toBe(80)
  })
  test('snow comes in showers: 0..1, snowing for a fair share of the time, both on and off for minutes', () => {
    let on = 0, n = 0, runs = 0, prev = false
    for (let t = 0; t < 3600; t += 1) {
      const f = snowFall(t)
      expect(f).toBeGreaterThanOrEqual(0); expect(f).toBeLessThanOrEqual(1)
      const s = f > .5
      if (s) on++
      if (s !== prev) runs++
      prev = s; n++
    }
    expect(on / n).toBeGreaterThan(.3)
    expect(on / n).toBeLessThan(.7)
    // (a change every minute or two at most, not flickering)
    expect(runs).toBeGreaterThan(6)
    expect(runs).toBeLessThan(60)
  })
})

describe('on the main map', () => {
  const M = mainMap(), L = M.L
  mainRoutes(M)
  const lim = L.speedLimit
  // (the share of a street's points where the limit is 40)
  const slowShare = id => { const P = L.roads.find(r => r.id === id).line; return P.filter(p => lim(id, p[0], p[1]) === 40).length / P.length }
  test('the streets of Borgå are 40, Oljevägen past the refinery mostly 80, Helsingforsvägen both', () => {
    for (const id of ['Alexandersgatan', 'Mannerheimgatan', 'Biskopsgatan', 'Vårbergavägen']) expect(slowShare(id)).toBeGreaterThan(.9)
    expect(slowShare('Oljevägen')).toBeLessThan(.3)
    expect(slowShare('Helsingforsvägen')).toBeGreaterThan(.2); expect(slowShare('Helsingforsvägen')).toBeLessThan(.8)
  })
  test('the E18 is 120 and the map has slower streets too', () => {
    const vals = new Set(L.roads.map(r => lim(r.id)))
    expect(L.roads.filter(r => r.kind === 'e18').every(r => lim(r.id) === 120)).toBe(true)
    expect(Math.min(...vals)).toBeLessThanOrEqual(50)
    expect(vals.size).toBeGreaterThan(2)
  })
  test('the cars\' tours keep to each street\'s limit, and go faster on the E18 than in town', () => {
    const T = traffic(L.net, new Set(), L.map.parks, () => new Map(), [], { limit: lim }), r = rng(5)
    let e18 = 0, slow = 0
    for (let i = 0; i < 150; i++) {
      const P = T.anywhere(i % 3 ? 'road' : 'e18', r)
      if (!P) continue
      for (let k = 0; k < P.n; k++) {
        expect(P.vcap[k]).toBeLessThanOrEqual(kmh(lim(P.rid[k], P.x[k], P.z[k])) + 1e-3)
        if (P.onE18[k]) e18 = Math.max(e18, P.vcap[k]); else if (lim(P.rid[k], P.x[k], P.z[k]) <= 40) slow = Math.max(slow, P.vcap[k])
      }
    }
    expect(e18).toBeGreaterThan(kmh(110))
    expect(slow).toBeGreaterThan(0)
    expect(slow).toBeLessThanOrEqual(kmh(40) + 1e-3)
  })
  test('the fleets get the limits (L.speedLimit), and a bus line takes longer by its clock on slower streets', () => {
    const routes = mainRoutes(M)
    expect(typeof L.speedLimit).toBe('function')
    const bus = [].concat(routes.buss ?? [])[0]
    if (!bus) return
    // (its clock is at least as long as the way at the slower of its top speed and each street's limit)
    let floor = 0
    for (let i = 1; i < bus.n; i++) {
      const id = bus.ids[i], own = ['ring', 'lot', 'loopin', 'loopout', 'field'].includes(id)
      floor += (bus.s[i] - bus.s[i - 1]) * (own ? 1 : Math.max(1, VEHICLE_MAX.buss / L.speedLimit(id, bus.x[i], bus.z[i])))
    }
    expect(bus.cost.len).toBeGreaterThanOrEqual(floor - 1e-3)
    expect(floor).toBeGreaterThan(bus.len)
  })
})
