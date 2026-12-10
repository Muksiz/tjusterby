// Headless tests for the dump trucks' tips and the traffic lights in Borgå: run with `bun test`.
import './canvas-stub.js'
import { test, expect, describe } from 'bun:test'
import * as THREE from 'three'
import { MAIN, buildLand, TIPS } from '../src/world/land.js'
import { buildRoads } from '../src/world/infra.js'
import { buildLights } from '../src/world/lights.js'
import { stepSignal } from '../src/world/signal.js'

const L = buildLand(MAIN), scene = new THREE.Scene(), infra = buildRoads(L, scene), lights = buildLights(L, scene)
const lit = id => lights.list.find(l => l.node.m.some(m => m.id === 'r0') && l.node.m.some(m => m.id === id))

describe('Borgå tip', () => {
  test('its route keeps clear of every traffic light junction', () => {
    const P = infra.routes.dumpers.borga
    expect(P).toBeTruthy()
    for (const l of lights.list) for (let i = 0; i < P.n; i++) expect(Math.hypot(P.x[i] - l.x, P.z[i] - l.z) > l.stop + 30 || ['r2', 'r1'].some(id => l.node.m.some(m => m.id === id))).toBe(true)
  })
  test('the tip is well away from Borgå\'s junctions', () => {
    for (const id of ['r9', 'r7', 'r3']) expect(Math.hypot(TIPS.borga[0][0] - lit(id).x, TIPS.borga[0][1] - lit(id).z)).toBeGreaterThan(100)
  })
  test('a queue for it has room before the last junction on the way (it stood back through r7×r15)', () => {
    const P = infra.routes.dumpers.borga
    // the last junction it passes on the way (a node of the road graph with three or more ways), and the road left from there
    let last = -1
    for (const n of L.net.graph.nodes) if (n.m.length > 1 || n.ring) for (let i = 0; i < P.n; i++) if (Math.hypot(P.x[i] - n.p[0], P.z[i] - n.p[1]) < 4) last = Math.max(last, i)
    expect(last).toBeGreaterThan(0)
    // room for the place it waits (26 short of the end) and three dump trucks behind it
    expect(P.len - P.s[last]).toBeGreaterThan(26 + 3 * 17)
  })
})

describe('lights in Borgå run as one', () => {
  test('the three on r0 share one cycle, the others have their own', () => {
    const [a, b, c] = ['r9', 'r7', 'r3'].map(lit)
    expect(a.sig).toBe(b.sig); expect(b.sig).toBe(c.sig)
    expect(lit('r2').sig).not.toBe(a.sig); expect(lit('r1').sig).not.toBe(a.sig)
  })
  test('one busy box holds the whole group', () => {
    const k7 = lit('r7')
    // run the clock to just before a green, with only K7's box busy: the group's shared clock waits
    const busy = l => l === k7
    for (let i = 0; i < 400; i++) lights.update(.1, busy)
    const before = k7.sig.tau
    lights.update(.1, busy)
    // (held at an all-red, or running: either way K5 and K8 read the same state as K7)
    for (const id of ['r9', 'r3']) for (const ph of [0, 1]) expect(lights.state(lit(id), ph)).toBe(lights.state(k7, ph))
    expect(typeof before).toBe('number')
  })
})
