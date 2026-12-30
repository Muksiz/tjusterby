// Näste's vans and bicycles at the refinery (oilstands.js, oildrive.js): that they all stand free, on level ground and out of
// the tankers' way, can be come to and driven off, keep to where there is room, and are got out of again.
import { SHEDS } from '../src/world/oil/oilsheds.js'
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { GATE_AT, ROAD_RECTS, buildPlan, ground, inWild, indoorsAt, inside, onRoad, pave } from '../src/world/oil/oilplan.js'
import { BODY, createEnv } from '../src/world/oil/oilwalk.js'
import { BIKES, RACKS, VANS } from '../src/world/oil/oilstands.js'
import { KINDS, createRides, outOf } from '../src/world/oil/oildrive.js'
import { reach } from '../src/world/oil/oilreach.js'
import { PAWS } from '../src/story/bensa.js'
import { createTrucks } from '../src/world/oil/oiltrucks.js'

let plan, env
beforeAll(() => { plan = buildPlan(); env = createEnv(plan.site, ground) })
afterAll(() => { plan = env = null })
const lcg = s => () => (s = s * 16807 % 2147483647) / 2147483647
const go = (R, input, secs, dt = 1 / 30) => { let hit = 0, gate = false; for (let t = 0; t < secs; t += dt) { const e = R.drive(input, dt); hit = Math.max(hit, e.hit); gate ||= e.gate } return { hit, gate } }
const van = (R, x, z, h) => { const q = R.list.find(o => o.kind === 'van'); q.home = { x, z, h }; R.park(q); R.enter(q); return q }
const bike = (R, x, z, h) => { const q = R.list.find(o => o.kind === 'bike'); q.home = { x, z, h }; R.park(q); R.enter(q); return q }

describe('where they stand', () => {
  test('all over the site, inside its fence', () => {
    expect(VANS.length).toBeGreaterThan(9); expect(BIKES.length).toBeGreaterThan(24)
    for (const s of [...VANS, ...BIKES]) { expect([s.at, inside(s.x, s.z), inWild(s.x, s.z)]).toEqual([s.at, true, false]) }
    const xs = VANS.map(v => v.x), zs = VANS.map(v => v.z)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(400); expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(450)
  })
  test('nothing stands in them, and the ground under them is level', () => {
    const R = createRides({ env }), p = { x: 0, z: 0 }, bad = []
    for (const q of R.list) {
      for (const [lx, r] of q.K.body) { outOf(q, lx, 0, p); const { x, z } = p; env.pushWide(x, z, q.y + .32, q.y + q.K.tall, p, r - .04); if (Math.hypot(p.x - x, p.z - z) > .02) bad.push([q.kind, q.home.at, 'in something', x | 0, z | 0]) }
      if (Math.abs(q.pitch) > .09 || Math.abs(q.roll) > .07) bad.push([q.kind, q.home.at, 'slopes', q.pitch, q.roll])
      if (Math.max(...q.ys.slice(0, q.K.track ? 4 : 2)) - ground(q.x, q.z) > .3) bad.push([q.kind, q.home.at, 'on something'])
    }
    expect(bad).toEqual([])
  })
  test('not in a tanker\'s way, nor in a road', () => {
    const bad = []
    const { bays, lots } = createTrucks({ rnd: lcg(1) }).routes
    for (const s of [...VANS, ...RACKS]) for (const r of [...bays, ...lots]) if (r.p.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < 3.6)) { bad.push([s.at, s.x, s.z]); break }
    for (const s of [...VANS, ...RACKS]) if (onRoad(s.x, s.z, 1)) bad.push(['road', s.at, s.x, s.z])
    expect(bad).toEqual([]); expect(ROAD_RECTS.length).toBeGreaterThan(4)
  })
  test('one can stand beside every one, within reach, and walk off from there to the asphalt', () => {
    const R = createRides({ env }), bad = []
    for (const q of R.list) {
      let ok = false
      for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const o = outOf(q, a * (q.K.half + .5), b * (q.K.wide + .5)), y = ground(o.x, o.z)
        if (ok || !R.near(o.x, o.z, y) || env.push(o.x, o.z, y, { x: 0, z: 0 }).x !== o.x) continue
        const area = [q.x - 13, q.z - 13, q.x + 13, q.z + 13], { at } = reach(env, { from: [o.x, y, o.z], area })
        for (let i = 0; i < 24; i++) { const x = q.x + Math.cos(i / 24 * 6.283) * 11, z = q.z + Math.sin(i / 24 * 6.283) * 11; if (pave(x, z) < 0 && at(x, z, ground(x, z))) ok = true }
      }
      if (!ok) bad.push([q.kind, q.home.at])
    }
    expect(bad).toEqual([])
  }, 60000)
  test('every van can be driven off, some way or other, out on to the asphalt', () => {
    const bad = []
    for (const v of VANS) {
      let best = 0
      for (const f of [1, -1]) for (const s of [0, -.6, .6, 1, -1]) { const R = createRides({ env }), q = R.list.find(o => o.home === v); R.enter(q); go(R, { f, s }, 2.2); go(R, { f, s: s * .3 }, 1.2); if (pave(q.x, q.z) < .6) best = Math.max(best, Math.hypot(q.x - v.x, q.z - v.z)) }
      if (best < 7) bad.push([v.at, best])
    }
    expect(bad).toEqual([])
  }, 30000)
})

describe('at the wheel', () => {
  // (the avenue in from the gate: straight, level and wide)
  const Z0 = GATE_AT.z
  test('a van gathers speed, holds it, and stops when braked', () => {
    const R = createRides({ env }), q = van(R, -140, Z0, 0)
    go(R, { f: 1 }, 7)
    expect(q.x).toBeGreaterThan(-80); expect(q.v).toBeGreaterThan(14); expect(q.v).toBeLessThan(KINDS.van.top + .5)
    expect(Math.abs(q.z - Z0)).toBeLessThan(.1); expect(q.gear).toBeGreaterThan(2)
    go(R, { f: -1 }, 2.6)
    expect(q.v).toBeLessThan(.3)
    go(R, { f: -1 }, 1.5)
    expect(q.v).toBeLessThan(-1)
  })
  test('Space is a van\'s handbrake, also against the throttle; Shift does nothing in it', () => {
    const R = createRides({ env }), q = van(R, -140, Z0, 0)
    go(R, { f: 1 }, 2); const v = q.v
    go(R, { f: 0, run: true }, .1); expect(q.v).toBeGreaterThan(v - .5); expect(q.brake).toBe(false)
    go(R, { f: 1, jump: true }, 2); expect(q.v).toBeLessThan(.2); expect(q.brake).toBe(true)
    const b = bike(R, -140, Z0, 0)
    go(R, { f: 1 }, 3); go(R, { jump: true }, 2); expect(b.v).toBeLessThan(.2)
  })
  // (as the game goes on after the player looked at another window: the first frame can have no time in it)
  test('a frame with no time in it changes nothing, standing still or moving', () => {
    const R = createRides({ env })
    for (const kind of ['van', 'bike']) for (const v of [0, 5]) {
      const q = R.list.find(o => o.kind === kind); R.park(q); R.enter(q); q.v = v
      const before = structuredClone({ ...q, K: null })
      for (const dt of [0, -.01]) expect(R.drive({}, dt)).toEqual({ hit: 0, gate: false, land: 0, fell: false })
      expect({ ...q, K: null }).toEqual(before)
      go(R, { f: 1, s: .3 }, .5)
      for (const [k, n] of Object.entries(q)) if (typeof n === 'number') expect([kind, k, Number.isFinite(n)]).toEqual([kind, k, true])
      R.on = null
    }
  })
  test('it turns the way it is steered, both ahead and astern', () => {
    const R = createRides({ env }), q = van(R, -140, Z0, 0)
    go(R, { f: 1, s: 1 }, 1.6)
    expect(q.h).toBeLessThan(-.15); expect(q.z).toBeGreaterThan(Z0)
    const p = van(R, -140, Z0, 0)
    go(R, { f: 1, s: -1 }, 1.6)
    expect(p.h).toBeGreaterThan(.15); expect(p.z).toBeLessThan(Z0)
  })
  test('however wildly it is driven it stays inside, whole and on the ground', () => {
    const r = lcg(11)
    for (let i = 0; i < 10; i++) {
      const R = createRides({ env }), q = R.enter(R.list.filter(o => o.kind === (i % 3 ? 'van' : 'bike'))[i])
      let s = 0, f = 1
      for (let k = 0; k < 1500; k++) {
        if (k % 25 === 0) { s = r() * 2 - 1; f = r() < .75 ? 1 : -1 }
        const y = q.y; R.drive({ f, s, run: q.kind === 'bike' }, 1 / 25)
        expect(Math.abs(q.y - y)).toBeLessThan(.6)
        expect(inside(q.x, q.z) || q.x > 260).toBe(true)
        expect(Number.isFinite(q.x + q.z + q.h + q.y + q.dive + q.sway + q.lean)).toBe(true)
      }
      expect(q.x).toBeGreaterThan(GATE_AT.x)
      expect(Math.abs(q.dive) + Math.abs(q.sway)).toBeLessThan(.4)
    }
  }, 60000)
  test('a van rocks: heavily out of its bends and back past the upright, a little on a straight road, and it comes to rest', () => {
    const R = createRides({ env }), q = van(R, -140, Z0, 0), D = Math.PI / 180, seen = (input, secs) => { let lo = 9, hi = -9; for (let t = 0; t < secs; t += 1 / 60) { R.drive(input, 1 / 60); lo = Math.min(lo, q.sway); hi = Math.max(hi, q.sway) } return [lo, hi] }
    const even = seen({ f: 1 }, 4); expect(even[0]).toBeLessThan(-.8 * D); expect(even[1]).toBeGreaterThan(.8 * D); expect(Math.max(-even[0], even[1])).toBeLessThan(4 * D)
    // (to the right: the roof goes left, sway under 0; then let go of)
    expect(seen({ f: 1, s: 1 }, .8)[0]).toBeLessThan(-5 * D); expect(seen({ f: 0 }, 1.2)[1]).toBeGreaterThan(1.5 * D)
    const p = R.exit(); for (let t = 0; t < 8; t += .05) R.update(.05, p)
    expect(Math.abs(q.sway) + Math.abs(q.dive)).toBeLessThan(.2 * D)
  })
  test('the rocking is the same whatever the frame rate', () => {
    const at = dt => { const R = createRides({ env }), q = van(R, -140, Z0, 0); for (let i = 0; i < Math.round(3 / dt); i++) R.drive({ f: 1, s: i * dt > 2 ? 1 : 0 }, dt); return q.sway }
    expect(at(1 / 60)).toBeLessThan(-.05); expect(Math.abs(at(1 / 25) - at(1 / 100))).toBeLessThan(.03)
  })
  test('whoever else pulls at the wheel turns the van, and the player can hold against it', () => {
    const end = input => { const R = createRides({ env }), q = van(R, -140, Z0, 0); go(R, { f: 1 }, 2); go(R, { f: 1, ...input }, 1.5); return q.z - Z0 }
    const most = PAWS.pull[1]
    expect(end({ pull: most })).toBeGreaterThan(1); expect(end({ pull: -most })).toBeLessThan(-1)
    expect(end({ pull: most, s: -1 })).toBeLessThan(-.4); expect(end({ pull: most, s: 1 })).toBeCloseTo(end({ s: 1 }), 5); expect(Math.abs(end({}))).toBeLessThan(.1)
  })
  test('a wall stops it, and no part of it goes in', () => {
    // (the east side of the workshop: thin, and hollow behind it)
    const shed = SHEDS[0], wall = plan.site.solids.find(s => s.hd > 6 && s.hw < .5 && Math.abs(s.x - shed.x - shed.w / 2) < .5 && Math.abs(s.z - shed.z) < 1), R = createRides({ env }), q = van(R, wall.x + wall.hw + 9, wall.z, Math.PI)
    const e = go(R, { f: 1 }, 5)
    expect(e.hit).toBeGreaterThan(1)
    expect(q.x - Math.cos(0) * KINDS.van.half).toBeGreaterThan(wall.x + wall.hw - .1)
  })
  test('the gate is the end of the road for Näste\'s own', () => {
    const R = createRides({ env }), q = van(R, GATE_AT.x + 26, Z0 + GATE_AT.lane, Math.PI), e = go(R, { f: 1 }, 6)
    expect(e.gate).toBe(true); expect(q.x).toBeGreaterThan(GATE_AT.x + 3)
  })
  test('a van keeps out of the office, a bicycle does not', () => {
    const door = [-189.6 + 16.8, 110.4], V = createRides({ env, indoors: indoorsAt }), a = van(V, door[0] + 8, door[1], Math.PI)
    go(V, { f: 1 }, 5)
    expect(a.x).toBeGreaterThan(door[0] + 1)
    const B = createRides({ env }), b = bike(B, door[0] + 4, door[1], Math.PI)
    go(B, { f: 1 }, 3)
    expect(b.x).toBeLessThan(door[0] - .5)
  })
  test('a bicycle leans into its bends, is faster than running but slower than a van, in the grass too, and no faster with Shift', () => {
    const R = createRides({ env }), q = bike(R, -140, Z0, 0)
    go(R, { f: 1 }, 8); expect(q.v).toBeGreaterThan(BODY.run * 1.2); expect(q.v).toBeLessThan(KINDS.van.top * .6)
    const v = q.v; go(R, { f: 1, run: true }, 1); expect(Math.abs(q.v - v)).toBeLessThan(.3); go(R, { f: 1 }, 1.5)
    expect(KINDS.bike.top * KINDS.bike.rough).toBeGreaterThan(BODY.run)
    go(R, { f: 1, s: 1 }, .6); expect(q.h).toBeLessThan(0); expect(q.lean).toBeLessThan(-.05)
  })
})

describe('in and out', () => {
  test('one steps out beside it, on free ground, and it stays where it was left', () => {
    const R = createRides({ env }), q = R.enter(R.near(...(o => [o.x, o.z, ground(o.x, o.z)])(outOf(R.list[0], 0, -1.6))))
    expect(q).toBe(R.list[0]); go(R, { f: 1 }, 1.5)
    const { x, z } = q, p = R.exit()
    expect(R.on).toBe(null); expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(1.2); expect(Math.abs(p.y - q.y)).toBeLessThan(.7)
    R.update(5, p); expect([q.x, q.z]).toEqual([x, z])
    // (nor can one walk through it)
    const o = { x: 0, z: 0 }; expect(R.push(q.x, q.z, q.y, BODY.r, o)).toBe(true); expect(R.push(o.x, o.z, q.y, BODY.r, o)).toBe(false)
  })
  test('jumping out at full speed stops it at once, and it can be got into again', () => {
    for (const get of [van, bike]) {
      const R = createRides({ env }), q = get(R, -140, GATE_AT.z, 0); go(R, { f: 1 }, 5); expect(q.v).toBeGreaterThan(6)
      const { x, z } = q, p = R.exit()
      expect([R.on, q.v]).toEqual([null, 0])
      R.update(1, p); expect([q.x, q.z]).toEqual([x, z]); expect(R.near(p.x, p.z, p.y)).toBe(q)
    }
  })
  test('two rides don\'t drive through one another', () => {
    const R = createRides({ env }), other = R.list.filter(o => o.kind === 'van')[1]; other.home = { x: -100, z: GATE_AT.z, h: Math.PI / 2 }; R.park(other)
    const q = van(R, -130, GATE_AT.z, 0); go(R, { f: 1 }, 6)
    expect(other.x - q.x).toBeGreaterThan(KINDS.van.half)
  })
  test('tankers stop for one that is left in the road, and it is driven home when nobody is near', () => {
    const T = createTrucks({ rnd: lcg(8) }), t = T.list[2], R = createRides({ env, movers: [T] }), [x, z] = t.route.p[Math.round((t.s + 34) * 2)], q = van(R, x, z, 0), home = q.home
    q.home = VANS[0]; R.on = null
    expect(home.x).toBe(x)
    for (let i = 0; i < 480; i++) { T.update(1 / 20, { x: 0, z: 0, y: 50 }, [{ x: q.x, z: q.z, y: q.y, r: 1.3 }]); R.update(1 / 20, { x: q.x + 5, z: q.z }, o => T.waits(o.x, o.z)) }
    expect(t.v).toBeLessThan(.6); expect(q.x).toBe(x)
    for (let i = 0; i < 30; i++) R.update(1 / 20, { x: q.x + 90, z: q.z }, o => T.waits(o.x, o.z))
    expect(q.x).toBe(VANS[0].x)
  })
})

test('one that is stuck is put back a bit of the way it came, or with no way behind it where it belongs', () => {
  const R = createRides({ env }), q = van(R, 0, GATE_AT.z, 0)
  go(R, { f: 1 }, 4); const x = q.x
  R.recover()
  expect(R.on).toBe(q); expect(q.v).toBe(0); expect(q.x).toBeLessThan(x - 4); expect(q.x).toBeGreaterThan(x - 12); expect(Math.abs(q.z - GATE_AT.z)).toBeLessThan(.5)
  for (let i = 0; i < 12; i++) R.recover()
  expect([q.x, q.z, q.moved]).toEqual([q.home.x, q.home.z, true])
  expect(go(R, { f: 1 }, 2).hit).toBe(0); expect(q.x).toBeGreaterThan(3)
})
