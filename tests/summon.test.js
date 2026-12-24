// Debug mode's summon tools (vehicles.js debugSummon over fleet.js junctionRoutes): vehicles called up at a junction
// get ways through it from each arm to each other, move through it, and go again on debugUnsummon. Built over the main
// map (scripts/lib/mainmap.js), stepped a few seconds at 10 a second.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

describe('debug summon at a junction', () => {
  let B, J
  beforeAll(() => {
    B = mainBoard()
    // a plain three-way junction on the streets (not a roundabout's), with a nid
    J = B.L.net.graph.nodes.find(n => n.nid && !n.ring && n.m?.length === 3 && n.m.every(m => B.L.net.graph.roads[m.id]?.kind !== 'e18'))
  })
  afterAll(() => restoreMap())

  test('ways from every arm to every other one, each through the junction', () => {
    const paths = B.infra.junctionRoutes(J)
    expect(paths.length).toBe(6)
    // (each passes within a few units of the junction's middle)
    const [jx, jz] = J.p
    for (const P of paths) {
      let near = Infinity
      for (let i = 0; i < P.n; i++) near = Math.min(near, Math.hypot(P.x[i] - jx, P.z[i] - jz))
      expect(near).toBeLessThan(6)
    }
  })

  test('n trucks summoned, they move, and unsummon takes them all away', () => {
    const V = B.vehicles
    const before = new Set(V.debugList(true).map(i => i.id))
    expect(V.debugSummon('lastbil', J, 10)).toBe(10)
    expect(V.summonedCount).toBe(10)
    V.update(0, .1, false, 0)
    const at = new Map(V.debugList(true).filter(i => i.kind === 'lastbil' && !before.has(i.id)).map(i => [i.id, [i.x, i.z]]))
    // (the first lot out at once, one on each of the 6 ways; the rest follow 4 s behind)
    expect(at.size).toBe(6)
    // (30 s: the junction is in town, where they do 40 and wait for each other. Each one's furthest from where it was:
    // they go out and come back the same way)
    const far = new Map()
    for (let i = 1; i < 300; i++) {
      V.update(i * .1, .1, false, 0)
      for (const v of V.debugList(true)) if (at.has(v.id)) far.set(v.id, Math.max(far.get(v.id) ?? 0, Math.hypot(v.x - at.get(v.id)[0], v.z - at.get(v.id)[1])))
    }
    // (every one of the first lot has come 15 units or more)
    expect([...far.values()].filter(d => d > 15).length).toBe(6)
    V.debugUnsummon()
    expect(V.summonedCount).toBe(0)
  })

  test('cars summoned queue up its arms', () => {
    expect(B.vehicles.debugSummon('bil', J, 12)).toBe(12)
  })

  test('nothing for no junction or a roundabout', () => {
    expect(B.vehicles.debugSummon('lastbil', null, 5)).toBe(0)
    expect(B.vehicles.debugSummon('bil', null, 5)).toBe(0)
  })
})
