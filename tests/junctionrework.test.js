// The junctions laid out anew by hand in the map editor's file (src/world/mapedits.json) on the main map: every edit
// finds what it changes, the roads left are whole, the K108 ramp clears the road it goes over and the K154 one meets
// its road level.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { readFileSync } from 'node:fs'
import { buildMain, restoreMap } from '../scripts/lib/mainmap.js'
import { cloneNet, nearestOn, segsAt, TYPES } from '../src/world/roadgraph.js'
import { tuneNet } from '../src/world/junctiontune.js'
import { editNet, editHouses, editLanes, nodeNear } from '../src/world/mapedit.js'
import { segShape } from '../src/world/roadgeom.js'
import { asphaltOn, asphaltSet, addFills, addRoad } from '../src/world/onasphalt.js'
import { laneList } from '../src/world/lanes.js'

const file = f => JSON.parse(readFileSync(new URL('../public/map/main/' + f, import.meta.url), 'utf8'))

test('every edit in the file finds what it changes, and no road is left without its nodes', () => {
  const N = cloneNet(file('roads.json'))
  tuneNet(N, 'main')
  expect(editNet(N, 'main')).toEqual([])
  expect(editHouses(file('houses.json'), 'main')).toEqual([])
  expect(editLanes(laneList(file('lanes.json')), 'main')).toEqual([])
  for (const s of Object.values(N.segs)) for (const [nid, p] of [[s.a, s.pts[0]], [s.b, s.pts.at(-1)]]) {
    const n = N.nodes[nid]
    expect(n).toBeTruthy()
    if (n.kind === 'plain') expect(Math.hypot(n.x - p[0], n.z - p[1])).toBeLessThan(.05)
  }
  for (const n of Object.values(N.nodes)) expect(segsAt(N, n.id).length).toBeGreaterThan(0)
})

describe('on the map as built', () => {
  let N, L
  beforeAll(() => { ({ N, L } = buildMain()) })
  afterAll(() => restoreMap())
  const arms = p => segsAt(N, nodeNear(N, p, 4)?.id).length

  test('Tjusterby: four ramps from the motorway to its bridge, none steeper than it must be, the bridge clear of a truck', () => {
    const ramps = Object.values(N.segs).filter(s => s.type === 'ramp' && s.pts.some(p => Math.hypot(p[0] - 1122, p[1] - 620) < 30))
    expect(ramps).toHaveLength(4)
    for (const r of ramps) {
      const P = r.pts, s = [0]
      for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
      for (let i = 0; i < P.length; i++) { const j = s.findIndex(v => v > s[i] + 6); if (j > 0) expect(Math.abs(P[j][2] - P[i][2]) / (s[j] - s[i])).toBeLessThan(.15) }
      expect([N.nodes[r.a].kind, N.nodes[r.b].kind].sort()).toEqual(['merge', 'plain'])
    }
    const road = N.nodes[ramps[0].b].kind === 'merge' ? ramps[0].a : ramps[0].b, bridge = Object.values(N.segs).filter(s => s.type === 'vag' && (s.a === road || s.b === road)).flatMap(s => s.pts)
    const E = Object.values(N.segs).filter(s => s.type === 'motorvag').flatMap(s => s.pts)
    let over = 0
    for (const p of bridge) for (const m of E) if (Math.hypot(p[0] - m[0], p[1] - m[1]) < 4) { over++; expect(p[2] - m[2]).toBeGreaterThan(4.6) }
    expect(over).toBeGreaterThan(0)
  })
  test('K154: the ramps meet Lovisavägen level, with no step where their asphalts meet', () => {
    const roads = Object.values(N.segs).filter(s => s.street === 'Lovisavägen'), touch = (TYPES.ramp.w + TYPES.vag.w) / 2
    const ramps = Object.values(N.segs).filter(s => s.type === 'ramp' && [s.a, s.b].some(id => N.nodes[id].kind !== 'merge' && roads.some(r => r.a === id || r.b === id)) && Math.hypot(s.pts[0][0] - 2040, s.pts[0][1] + 30) < 120)
    expect(ramps.length).toBeGreaterThan(1)
    for (const { pts: P, a, b } of ramps) {
      const end = [a, b].map(id => N.nodes[id]).find(n => n.kind !== 'merge')
      let met = 0
      // (at its end there; the loop's lane starts on the E18's bridge over the same road)
      for (const p of (Math.hypot(P[0][0] - end.x, P[0][1] - end.z) < 1 ? P.slice(0, 8) : P.slice(-8))) {
        const [o, s] = roads.map(s => [nearestOn(s.pts, p), s]).sort((a, b) => a[0].d - b[0].d)[0]
        if (o.d > touch) continue
        met++
        expect(Math.abs(p[2] - s.pts[o.i][2])).toBeLessThan(.6)
      }
      expect(met).toBeGreaterThan(2)
      // (down to it no steeper than a ramp should be)
      for (let i = 4; i < P.length; i++) expect(Math.abs(P[i][2] - P[i - 4][2]) / Math.hypot(P[i][0] - P[i - 4][0], P[i][1] - P[i - 4][1])).toBeLessThan(.16)
    }
  })
  test('K36 a crossing of four, Grönkullavägen at a junction of its own; K157 and K23 four roads in one', () => {
    expect(arms([-131.45, 1471.33])).toBe(4)
    expect(arms([-139.5, 1448])).toBe(3)
    expect(arms([1984.5, 1677.5])).toBe(4)
    expect(arms([2700.5, 527.8])).toBe(4)
    expect(arms([557.5, 317])).toBe(3)
  })
  test('the tight bends relaid: asphalt under the whole road through them, and no side line back across itself', () => {
    const cross = (a, b, c, d) => { const r = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]); return r(a, b, c) * r(a, b, d) < 0 && r(c, d, a) * r(c, d, b) < 0 }
    // (Kulloviksvägen, Humlavägen, Björkbrovägen, Pekemavägen, Gamla Helsingforsvägen: pinched, or cut straight across)
    for (const [x, z] of [[678.5, 1383.8], [1997.6, 494.3], [2607.7, 988.1], [537.5, 1589.5], [1645.8, 309.9]]) {
      const set = asphaltSet(), near = Object.values(N.segs).filter(s => s.pts.some(p => Math.hypot(p[0] - x, p[1] - z) < 3))
      expect(near.length).toBeGreaterThan(0)
      for (const id of new Set(near.flatMap(s => [s.a, s.b]))) addFills(set, L.net.shapes[id])
      for (const s of near) {
        const S = segShape(N, s.id, L.net.shapes).S.filter(p => Math.hypot(p.x - x, p.z - z) < 22)
        addRoad(set, segShape(N, s.id, L.net.shapes).S)
        for (const e of [0, 1]) for (let i = 1; i < S.length; i++) for (let j = i + 2; j < Math.min(S.length, i + 16); j++)
          expect(cross(...[S[i - 1], S[i], S[j - 1], S[j]].map(p => [p.row[e][0], p.row[e][2]]))).toBe(false)
      }
      for (const s of near) for (const p of s.pts) if (Math.hypot(p[0] - x, p[1] - z) < 22) expect(set.any(p[0], p[1])).toBe(true)
    }
  })
  test('small roads stop at the asphalt: it is found on a road and in a junction, not beside one nor under a bridge', () => {
    const on = asphaltOn(L, [])
    // (a lane's end by K55, two units off the road's middle)
    expect(on(2941.46, 962.63)).toBe(true)
    expect(on(2946.89, 972.01)).toBe(false)
    // (Haxvägen's dead end, K97: asphalt up to it, none past it, where a lane carries on)
    expect(on(1012.6, 132.8)).toBe(true)
    expect(on(1009.9, 128.6)).toBe(false)
    // every road on the ground is asphalt down its middle; under a deck well over the ground, not by the deck
    let ground = 0, decks = 0
    for (const s of Object.values(N.segs)) for (const [x, z, y] of s.pts) {
      if (L.beds.distAt(x, z) <= 0 && y - L.height(x, z) < 1.9) { ground++; if (!on(x, z)) throw new Error(`no asphalt at ${x}, ${z}`) }
      else if (y - L.height(x, z) > 4 && !on(x, z)) decks++
    }
    expect(ground).toBeGreaterThan(1000)
    expect(decks).toBeGreaterThan(20)
  })
  test('no hairline of ground between a mouth and the road it opens on where that road bends (K7)', () => {
    const set = asphaltSet()
    for (const p of [[1855.2, 331.27], [1862.55, 328.07], [1865.43, 353.38]]) {
      const n = nodeNear(N, p, 2)
      addFills(set, L.net.shapes[n.id])
      for (const s of segsAt(N, n.id)) addRoad(set, segShape(N, s.id, L.net.shapes).S)
    }
    const holes = []
    for (let x = 1846; x < 1870; x += .06) for (let z = 318; z < 345; z += .06)
      if (!set.at(x, z) && set.at(x - .5, z) && set.at(x + .5, z) && set.at(x, z - .5) && set.at(x, z + .5)) holes.push([x, z])
    expect(holes).toEqual([])
  })
})
