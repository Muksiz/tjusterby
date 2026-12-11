// The player's road tools on the map (issue #147): building, rebuilding and bulldozing on the main map's own
// network (as the game builds it: the airport's plot cleared, the car parks' roads laid), saved apart from the old
// board's roads and replayed when the map is built, and a map built with them: its ground carved for the new road and
// the traffic on it.
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { readFileSync } from 'node:fs'
import { MAPS } from '../src/world/scale.js'
import { useGamePlaces } from '../src/world/game.js'
import { clearPlot } from '../src/world/airport.js'
import { layAll, parksOn } from '../src/world/lots.js'
import { roadLand } from '../src/world/roadland.js'
import { SITES, DC_SPOTS, TJ, OLD_AT } from '../src/world/land.js'
import { AIR, KREPPELBY } from '../src/data.js'
import { setBoard, BOARD } from '../src/world/geo.js'
import { TYPES, applyAction, replay, streets, streetNet, cloneNet, nearestOn, parkingBays, setRoadActions, actionsOf, RoadError } from '../src/world/roadgraph.js'
import { traffic } from '../src/world/traffic.js'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const meta = JSON.parse(readFileSync(ROOT + 'public/map/main/meta.json', 'utf8'))
const places = JSON.parse(readFileSync(ROOT + 'public/map/main/places.json', 'utf8'))
const S = MAPS.main
const env = { ground: () => 0 }
const ids = N => Object.keys(N.segs)
// a point on a segment's middle (what upgrade and bulldoze are saved by)
const at = (N, sid) => { const P = N.segs[sid].pts; return P[Math.floor(P.length / 2)].slice(0, 2) }
const tryAct = (N, a) => { try { return applyAction(N, a, env) } catch (e) { if (e instanceof RoadError) return { error: e.message }; throw e } }

let base, laid
const keep = { sites: structuredClone(SITES), dc: structuredClone(DC_SPOTS), tj: [...TJ], air: [AIR.x, AIR.y], krep: [...KREPPELBY], f: OLD_AT.f, board: { ...BOARD } }
beforeAll(() => {
  setBoard(S)
  useGamePlaces(S, structuredClone(places.game))
  SITES.kungsA = places.sites.kungsporten[2]
  base = JSON.parse(readFileSync(ROOT + 'public/map/main/' + meta.roads, 'utf8'))
  clearPlot(base)
  laid = layAll(base, { rect: S })
})
afterAll(() => {
  Object.assign(SITES, keep.sites); keep.dc.forEach((d, i) => { DC_SPOTS[i] = d }); TJ[0] = keep.tj[0]; TJ[1] = keep.tj[1]
  AIR.x = keep.air[0]; AIR.y = keep.air[1]; KREPPELBY[0] = keep.krep[0]; KREPPELBY[1] = keep.krep[1]; OLD_AT.f = keep.f
  setBoard(keep.board)
  setRoadActions({})
})
const fresh = () => cloneNet(base)
// how far p is from every segment but those in skip
const clearOf = (N, p, skip = []) => Math.min(...Object.values(N.segs).filter(s => !skip.includes(s.id)).map(s => nearestOn(s.pts, p).d))
const along = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n])
// open ground: a road from a 40 units east, nothing within 40 of it
function openRoad(N) {
  for (let x = S.x0 + 100; x < S.x1 - 150; x += 37) for (let z = S.z0 + 100; z < S.z1 - 100; z += 37) {
    const a = [x, z], b = [x + 40, z]
    if (along(a, b, 4).every(p => clearOf(N, p) > 40)) return [a, b]
  }
  throw new Error('no open ground')
}
// a road across a segment of that kind (somewhere along it, the middle first), 25 units out each side, crossing nothing
// else
function across(N, kind) {
  for (const s of Object.values(N.segs)) for (const f of [.5, .2, .3, .4, .6, .7, .8]) {
    if (TYPES[s.type].kind !== kind || s.pts.length < 12) continue
    const P = s.pts, i = Math.floor(P.length * f), m = P[i], n = P[i + 1], l = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1
    const ux = -(n[1] - m[1]) / l, uz = (n[0] - m[0]) / l, a = [m[0] + ux * 25, m[1] + uz * 25], b = [m[0] - ux * 25, m[1] - uz * 25]
    const near = nearestOn(P, m)
    let acc = 0
    for (let k = 1; k < P.length; k++) acc += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])
    if (near.s < 25 || acc - near.s < 25) continue
    if (along(a, b).every(p => clearOf(N, p, [s.id]) > 15) && [a, b].every(p => p[0] > S.x0 + 5 && p[0] < S.x1 - 5 && p[1] > S.z0 + 5 && p[1] < S.z1 - 5)) return { seg: s, a, b }
  }
  throw new Error('no ' + kind + ' to cross')
}

describe('building on the new network', () => {
  test('a road on open ground: one segment, two dead-end nodes, a street of its own', () => {
    const N = fresh(), [a, b] = openRoad(N), n0 = Object.keys(N.nodes).length
    const c = applyAction(N, { op: 'build', type: 'vag', a, b }, env)
    expect(c.segs.length).toBe(1)
    expect(Object.keys(N.nodes).length).toBe(n0 + 2)
    const r = streetNet(N).graph.roads[c.street]
    expect(r.ends).toEqual(['dead', 'dead'])
    expect(r.len).toBeCloseTo(40, 0)
  })
  test('every type of road the tools offer can be built there', () => {
    for (const type of ['grus', 'sten', 'vag', 'gata']) {
      const N = fresh(), [a, b] = openRoad(N), c = applyAction(N, { op: 'build', type, a, b }, env)
      expect(N.segs[c.segs[0]].type).toBe(type)
      expect(streets(N).find(s => s.id === c.street).w).toBe(TYPES[type].w)
    }
  })
  test('a road across a street meets it in a junction, and the street stays one street', () => {
    const N = fresh(), { seg, a, b } = across(N, 'road'), name = seg.street
    const before = streets(N).filter(s => s.name === name).length
    const c = applyAction(N, { op: 'build', type: 'vag', a, b }, env)
    expect(c.removed).toContain(seg.id)
    expect(c.segs.length).toBe(2)
    expect(streets(N).filter(s => s.name === name).length).toBe(before)
    const net = streetNet(N), j = c.nodes.find(nid => Object.values(N.segs).filter(s => s.a === nid || s.b === nid).length === 4)
    expect(j).toBeDefined()
    expect(net.graph.nodes.some(n => n.nid === j)).toBe(true)
  })
  test('a road across the motorway goes over it on a bridge, with no junction', () => {
    const N = fresh(), { seg, a, b } = across(N, 'e18')
    const c = applyAction(N, { op: 'build', type: 'vag', a, b }, env)
    expect(c.segs.length).toBe(1)
    expect(c.removed).not.toContain(seg.id)
    expect(Math.max(...N.segs[c.segs[0]].pts.map(p => p[2]))).toBeGreaterThan(6)
  })
  test('what can\'t be built says why', () => {
    const N = fresh(), [a] = openRoad(N)
    expect(tryAct(N, { op: 'build', type: 'vag', a, b: [a[0] + 2, a[1]] }).error).toBeTruthy()
    expect(tryAct(N, { op: 'build', type: 'vag', a, b: [S.x1 + 200, a[1]] }).error).toBeTruthy()
  })
})

describe('rebuilding and bulldozing', () => {
  test('a street can be rebuilt as a town street, with its parking bays, but the motorway stays one', () => {
    const N = fresh(), s = Object.values(N.segs).find(q => q.type === 'vag' && q.pts.length > 40)
    expect(applyAction(N, { op: 'upgrade', at: at(N, s.id), type: 'gata' }, env).changed).toEqual([s.id])
    expect(N.segs[s.id].type).toBe('gata')
    expect(parkingBays(N.segs[s.id].pts, 'gata').length).toBeGreaterThan(0)
    const e = Object.values(N.segs).find(q => q.type === 'motorvag')
    expect(tryAct(N, { op: 'upgrade', at: at(N, e.id), type: 'vag' }).error).toBeTruthy()
  })
  test('a new road bulldozed leaves the network as it was', () => {
    const N = fresh(), segs0 = ids(N).length, nodes0 = Object.keys(N.nodes).length, [a, b] = openRoad(N)
    const c = applyAction(N, { op: 'build', type: 'grus', a, b }, env)
    applyAction(N, { op: 'bulldoze', at: at(N, c.segs[0]) }, env)
    expect(ids(N).length).toBe(segs0)
    expect(Object.keys(N.nodes).length).toBe(nodes0)
    expect(streetNet(N).graph.roads[c.street]).toBeUndefined()
  })
  test('one of the map\'s own streets can go, and the traffic graph has it no more', () => {
    const N = fresh(), s = Object.values(N.segs).find(q => q.type === 'vag' && q.pts.length > 20 && streets(N).filter(t => t.name === q.street).length === 1)
    applyAction(N, { op: 'bulldoze', at: at(N, s.id) }, env)
    expect(N.segs[s.id]).toBeUndefined()
    expect(streetNet(N).roads.some(r => r.segs.includes(s.id))).toBe(false)
  })
  test('the car parks\' roads are roads like the others: one can be rebuilt as cobblestones', () => {
    const N = fresh(), s = Object.values(N.segs).find(q => q.street === laid[0].name)
    expect(tryAct(N, { op: 'upgrade', at: at(N, s.id), type: 'sten' }).changed).toEqual([s.id])
  })
})

describe('saving and loading', () => {
  test('the main map\'s roads are saved under main, apart from Lovisa\'s', () => {
    setRoadActions({ main: [{ op: 'build', type: 'vag', a: [1, 2], b: [3, 4] }], lovisa: [{ op: 'bulldoze', at: [5, 6] }] })
    expect(actionsOf('main')).toEqual([{ op: 'build', type: 'vag', a: [1, 2], b: [3, 4] }])
    expect(actionsOf('lovisa')).toEqual([{ op: 'bulldoze', at: [5, 6] }])
    setRoadActions({})
  })
  test('the actions replayed on the map\'s network give the same network', () => {
    const N = fresh(), [a, b] = openRoad(N), X = across(N, 'road'), s = Object.values(N.segs).find(q => q.type === 'vag' && q.pts.length > 40 && q.id !== X.seg.id)
    const acts = [{ op: 'build', type: 'gata', a, b }, { op: 'build', type: 'vag', a: X.a, b: X.b }, { op: 'upgrade', at: at(N, s.id), type: 'sten' }]
    for (const act of acts) applyAction(N, act, env)
    const c = applyAction(N, { op: 'build', type: 'grus', a: [a[0], a[1] + 30], b: [b[0], b[1] + 30] }, env)
    acts.push({ op: 'build', type: 'grus', a: [a[0], a[1] + 30], b: [b[0], b[1] + 30] }, { op: 'bulldoze', at: at(N, c.segs[0]) })
    applyAction(N, acts[4], env)
    const M = fresh(), r = replay(M, acts, env)
    expect(r.skipped.length).toBe(0)
    expect(ids(M).sort()).toEqual(ids(N).sort())
    expect(streets(M).map(q => q.id).sort()).toEqual(streets(N).map(q => q.id).sort())
  })
  test('a map built with a new road: its ground carved for it, the traffic on it, and the car parks still reached', () => {
    const N = fresh(), X = across(N, 'road')
    replay(N, [{ op: 'build', type: 'vag', a: X.a, b: X.b }], env)
    const list = streets(N), L = roadLand(N, list, { natural: () => 3, water: () => false })
    const v = list.find(r => /^v\d+$/.test(r.id) && r.segs.some(id => N.segs[id].type === 'vag' && !N.segs[id].base))
    expect(v).toBeDefined()
    const mid = v.line[Math.floor(v.line.length / 2)]
    expect(L.roadD(mid[0], mid[1])).toBeLessThan(1)
    const { parks } = parksOn(list, laid)
    const TR = traffic(L.net, new Set(), parks)
    expect(TR.from(v.id, 2, 1, () => .5)).toBeTruthy()
    for (const lot of parks) expect(TR.toLot(lot, lot.free[0], 20, () => .3)?.park?.lot).toBe(lot)
  })
})
