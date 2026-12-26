// Headless tests for the roundabouts' islands (src/world/roundabouts.js, src/assets/buildings/roundabouts.js): each has a
// design of its own, no car gets on to one from any side or at any speed, one left standing on one is moved off, and the
// walker steps up on it but not through what stands there. Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { mainMap, mainRoutes, restoreMap, ROOT } from '../scripts/lib/mainmap.js'
import { ringsOf } from '../src/world/roadland.js'
import { DESIGNS, KERB, designOf, islandsOf, islandAt, islandSolids, keepOff, offIsland } from '../src/world/roundabouts.js'
import { islandGeometry } from '../src/assets/buildings/roundabouts.js'
import { CAR, CAR_SPECS, WALKER, createCar, createSurface, createWalker, driveStep, freeSpot, solidGrid, walkStep } from '../src/world/walk.js'
import { articulate, poseOnPath } from '../src/world/vehicles.js'
import { lastbil } from '../src/assets/vehicles/tanker.js'
import { traffic } from '../src/world/traffic.js'
import { withTrunks } from '../src/world/trunks.js'

afterAll(restoreMap)

const L = mainMap().L, N = L.net.N, islands = islandsOf(N, ringsOf(N))
// what first person moves in round them, as firstperson.js makes it
const walls = solidGrid(islandSolids(islands))
const env = {
  surface: createSurface({ ground: L.height, roads: L.roads, segments: N.segs, shapes: L.net.shapes, islands }),
  solids: walls, walls, carSolids: withTrunks(walls, solidGrid(islands)), islands, bounds: null,
}

describe('the designs', () => {
  test('every roundabout on the main map and in Lovisa has one of its own', () => {
    const lovisa = JSON.parse(readFileSync(ROOT + 'public/map/lovisa/roads.json', 'utf8'))
    const all = [...islands.map(o => o.design), ...Object.values(lovisa.nodes).filter(n => n.ring).map(n => designOf(lovisa, n))]
    expect(all.length).toBe(5)
    expect(new Set(all).size).toBe(all.length)
    expect(all).not.toContain('buskar')
  })

  test('each model stays on its island and is light to draw, and its solid parts lie inside the kerb', () => {
    for (const [id, d] of Object.entries(DESIGNS)) {
      const g = islandGeometry(id, 4.4, [0, 2, 4]), p = g.attributes.position
      expect(p.count / 3).toBeLessThan(9000)
      for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i), p.getZ(i))).toBeLessThan(4.41)
      for (const s of d.solids) expect(Math.hypot(s.x, s.z) + s.r).toBeLessThan(4.4 - KERB.w)
      // (every face of the kerb and the bed looks up or out: nothing drawn inside out)
      g.computeBoundingBox()
      expect(g.boundingBox.max.y).toBeGreaterThan(1.3)
    }
  })
})

describe('the car', () => {
  const gap = (car, o, C) => Math.min(...[-1, 1].map(k => Math.hypot(car.x + k * Math.cos(car.h) * C.axle - o.x, car.z - k * Math.sin(car.h) * C.axle - o.z))) - o.r - C.r

  test('never gets on to an island: from any side, slow or fast, forward or backing', () => {
    for (const o of islands) for (const [kind, v] of [['m5', 4], ['m5', 45], ['supra', 20], ['supra', -6]]) for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2 + .3, C = CAR_SPECS[kind], d = 9.5
      const car = createCar(o.x + Math.cos(a) * d, o.z + Math.sin(a) * d, o.y, Math.PI - a + (v < 0 ? Math.PI : 0), kind)
      car.v = v
      let least = Infinity, hit = false
      for (let i = 0; i < 90; i++) {
        hit = driveStep(car, { f: v < 0 ? -1 : 1, s: 0 }, 1 / 60, env) || hit
        least = Math.min(least, gap(car, o, C))
      }
      expect(hit).toBe(true)
      expect(least).toBeGreaterThan(-C.r * .11)
    }
  })

  test('drives round the ring untouched', () => {
    for (const o of islands) for (let k = 0; k < 40; k++) {
      const a = k / 40 * Math.PI * 2, d = (o.r + o.ro) / 2
      for (const s of [-1, 1]) expect(env.carSolids.hit(o.x + Math.cos(a) * d + s * Math.sin(a) * CAR.axle, o.z + Math.sin(a) * d - s * Math.cos(a) * CAR.axle, CAR.r)).toBe(false)
    }
  })

  test('one left standing on an island is moved out on the ring, facing the way round; others are left', () => {
    const o = islands[0]
    for (const [dx, dz] of [[0, 0], [1, 2], [-4, 0], [0, 4.6]]) {
      const car = createCar(o.x + dx, o.z + dz, o.y, 1)
      expect(offIsland(car, islands, CAR)).toBe(true)
      expect(gap(car, o, CAR)).toBeGreaterThan(0)
      expect(gap(car, o, CAR)).toBeLessThan(o.ro - o.r)
      // (against the clock seen from above: with z to the south, x · dz - z · dx below 0)
      expect((car.x - o.x) * -Math.sin(car.h) - (car.z - o.z) * Math.cos(car.h)).toBeLessThan(0)
    }
    const beside = createCar(o.x + 8.5, o.z, o.y, Math.PI / 2)
    expect(offIsland(beside, islands, CAR)).toBe(false)
    expect(beside.x).toBe(o.x + 8.5)
  })
})

describe('the walker', () => {
  test('steps up on every island and is stopped by what stands on it', () => {
    for (const o of islands) for (let k = 0; k < 4; k++) {
      const a = k / 4 * Math.PI * 2 + .2, d = 6
      const x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d
      // (yaw faces (-sin yaw, -cos yaw): towards the middle)
      const me = createWalker(x, z, env.surface.at(x, z), Math.atan2(Math.cos(a), Math.sin(a)))
      let up = 0, inside = false
      for (let i = 0; i < 200; i++) {
        walkStep(me, { f: 1, s: 0 }, 1 / 60, env)
        const top = islandAt(o, me.x, me.z)
        if (top > -Infinity) { expect(me.y).toBeCloseTo(top, 5); up = Math.max(up, me.y - o.y) }
        inside ||= env.solids.hit(me.x, me.z, WALKER.r * .9)
      }
      expect(up).toBeGreaterThanOrEqual(KERB.h)
      expect(inside).toBe(false)
    }
  })

  test('finds a free spot on an island as well as beside it, a car only beside it', () => {
    const o = islands[0], on = freeSpot(env, o.x, o.z, WALKER.r), off = freeSpot({ ...env, solids: env.carSolids }, o.x, o.z, 1.1)
    expect(Math.hypot(on.x - o.x, on.z - o.z)).toBeLessThan(o.r)
    expect(Math.hypot(off.x - o.x, off.z - o.z)).toBeGreaterThan(o.r + 1)
  })
})

test('no truck cuts over an island: the wheels of a semi-trailer stay off it on every way the fleets take', () => {
  const o = lastbil(0), HALF = .875, seen = new Set()
  o.base = .7; o.scale.setScalar(.7)
  let least = Infinity
  const paths = [], add = v => { if (v?.ids && v.side) paths.push(v); else if (v && typeof v === 'object' && !seen.has(v)) { seen.add(v); Object.values(v).forEach(add) } }
  add(mainRoutes())
  let rounds = 0
  for (const P of new Set(paths)) for (const dir of [1, -1]) for (const isl of islands) {
    // (every way that comes over it, by a 'ring' piece or not: a street in one side and out the other once ran straight on)
    const on = [...P.ids.keys()].filter(i => Math.hypot(P.x[i] - isl.x, P.z[i] - isl.z) < isl.ro)
    // (backwards round a ring is not how a fleet goes: vehicles.js takes them the right way round)
    if (!on.length || dir < 0) continue
    rounds++
    o.userData.rig = null
    for (let s = Math.max(0, P.s[on[0]] - 25); s < Math.min(P.len, P.s[on.at(-1)] + 15); s += .3) {
      poseOnPath(o, P, s, 0, 4.9, dir); articulate(o, { P, s, dir, m: 1 })
      least = Math.min(least, Math.hypot(o.userData.rig.T[0] - isl.x, o.userData.rig.T[1] - isl.z) - isl.r - HALF)
    }
  }
  expect(rounds).toBeGreaterThan(0)
  expect(least).toBeGreaterThan(0)
}, 120000)

test('the traffic goes round every island, on a street that runs on out the other side too', () => {
  const T = traffic(L.net); let r = 7
  const rnd = () => (r = r * 16807 % 2147483647) / 2147483647
  let through = 0
  for (const nd of L.net.graph.nodes.filter(n => n.ring)) for (const m of nd.m) for (const dir of [1, -1]) {
    const R = L.net.graph.roads[m.id], s = m.s - dir * 60, isl = islands.find(o => Math.hypot(o.x - nd.ring.at[0], o.z - nd.ring.at[1]) < 1)
    if (s < 0 || s > R.len) continue
    if (m.s > 20 && m.s < R.len - 20) through++
    for (let k = 0; k < 4; k++) {
      const P = T.from(m.id, s, dir, rnd)
      for (let u = 0; P && u < Math.min(P.len, 140); u++) { const p = P.at(u); expect(Math.hypot(p[0] - isl.x, p[2] - isl.z)).toBeGreaterThan(isl.r + 1) }
    }
  }
  expect(through).toBeGreaterThan(0)
})

test('a car of the traffic thrown at an island by the player stops at its kerb', () => {
  const c = { hitOx: -5, hitOz: .5, hitVx: -9, hitVz: 2 }
  keepOff(c, 8.5, 0, [0, 0], 6)
  expect(Math.hypot(8.5 + c.hitOx, c.hitOz)).toBeCloseTo(6)
  expect(c.hitVx * (8.5 + c.hitOx) + c.hitVz * c.hitOz).toBeGreaterThan(-1e-6)
  const free = { hitOx: 1, hitOz: 0, hitVx: -3, hitVz: 0 }
  keepOff(free, 8.5, 0, [0, 0], 6)
  expect(free).toEqual({ hitOx: 1, hitOz: 0, hitVx: -3, hitVz: 0 })
})
