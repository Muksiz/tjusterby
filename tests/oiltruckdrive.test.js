// Näste's parked trucks at the refinery, driven (src/world/oil/oildrive.js, oilhaul.js): that all of them can be got into and
// driven out of their places, go, stop and turn as heavy as they are, drag the trailer round after them and fold up when they
// back crookedly, stop at what the trailer runs into, and are kept as they were left.
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { GATE_AT, LOTS, PARK, buildPlan, ground, indoorsAt, inside } from '../src/world/oil/oilplan.js'
import { BODY, createEnv } from '../src/world/oil/oilwalk.js'
import { KINDS, createRides, motorOf, outOf, revsOf } from '../src/world/oil/oildrive.js'
import { angleOf, behind } from '../src/world/oil/oilhaul.js'
import { PARKED, createTrucks } from '../src/world/oil/oiltrucks.js'

let env
beforeAll(() => { env = createEnv(buildPlan().site, ground) })
afterAll(() => { env = null })
const K = KINDS.truck, H = K.H, DT = 1 / 30, Z0 = GATE_AT.z
const go = (R, input, secs, each) => { let hit = 0, folds = false; for (let t = 0; t < secs; t += DT) { const e = R.drive(input, DT); hit = Math.max(hit, e.hit); folds ||= !!e.folds; each?.() } return { hit, folds } }
const make = (o = {}) => createRides({ env, indoors: indoorsAt, ...o })
const trucks = R => R.list.filter(q => q.kind === 'truck')
const at = (R, x, z, h, kind = 'truck') => { const q = R.list.find(o => o.kind === kind); q.home = { x, z, h }; R.park(q); R.enter(q); return q }
// the first of its trailer that is in something, or null
const caught = (R, q) => { const p = { x: 0, z: 0 }, o = { x: 0, z: 0 }; for (const [d, r] of H.body) { behind(q, H, d, 0, p); env.pushWide(p.x, p.z, q.ty + .32, q.ty + H.tall, o, r - .06); if (Math.hypot(o.x - p.x, o.z - p.z) > .01 || R.push(p.x, p.z, q.ty, r - .06, o, q)) return [d, p.x | 0, p.z | 0] } return null }

describe('where they stand', () => {
  test('one in every taken place, the bicycles and vans numbered as before', () => {
    const R = make(), T = trucks(R)
    expect(T.length).toBe(PARKED.length); expect(R.list.findIndex(q => q.kind === 'truck')).toBe(R.list.length - T.length)
    T.forEach((q, i) => { const l = LOTS[PARKED[i]]; expect(q.x).toBe(l.x); for (const z of [outOf(q, K.half, 0).z, behind(q, H, H.tail, 0, { x: 0, z: 0 }).z]) { expect(z).toBeGreaterThan(l.z0); expect(z).toBeLessThan(l.z1) } expect(caught(R, q)).toBeNull() })
  })
  test('every one can be got into from the ground by its door, and driven out of the park without touching the others', () => {
    const bad = []
    PARKED.forEach((_, i) => {
      const R = make(), q = trucks(R)[i], door = outOf(q, K.exits, -K.wide - .5)
      if (R.near(door.x, door.z, 0) !== q) bad.push([i, 'not reached'])
      R.enter(q)
      // (straight out, then round to the right, as the tankers themselves drive: oiltrucks.js)
      let hit = 0
      for (let t = 0; t < 10 && q.z < LOTS[PARKED[i]].z1 + 5; t += DT) hit = Math.max(hit, R.drive({ f: q.v < 4 ? 1 : 0 }, DT).hit)
      for (let t = 0; t < 30 && q.x > PARK[0] - 6; t += DT) { const s = Math.max(-1, Math.min(1, -4 * Math.atan2(Math.sin(Math.PI - q.h), Math.cos(Math.PI - q.h)))); hit = Math.max(hit, R.drive({ f: q.v < 4 ? 1 : 0, s }, DT).hit) }
      if (hit || q.x > PARK[0] - 6) bad.push([i, 'hit', hit, q.x | 0, q.z | 0])
    })
    expect(bad).toEqual([])
  })
})

describe('at the wheel', () => {
  test('it is slower off the mark, slower to stop and wider in its bends than a van', () => {
    const run = kind => {
      const R = make(), q = at(R, -140, Z0, 0, kind)
      go(R, { f: 1 }, 5); const v = q.v, x = q.x
      let t = 0; while (q.v > .2 && t < 20) { R.drive({ f: -1 }, DT); t += DT }
      const stop = q.x - x, p = at(R, -100, Z0, 0, kind); R.on = p; p.v = 3; let a = 0
      while (p.h > -.7 && a < 20) { R.drive({ f: p.v < 3 ? 1 : 0, s: 1 }, DT); a += DT }
      return { v, stop: stop / (v * v), turn: a }
    }
    const van = run('van'), truck = run('truck')
    expect(truck.v).toBeLessThan(van.v * .6); expect(truck.v).toBeGreaterThan(4); expect(truck.stop).toBeGreaterThan(van.stop * 1.4); expect(truck.turn).toBeGreaterThan(van.turn * 1.3)
  })
  test('it gets up to speed through its gears, revving like a truck, and Space is its handbrake', () => {
    // (the avenue, over and over, with nothing on it)
    const R = make({ env: { ...env, pushWide: (x, z, a, b, o) => { o.x = x; o.z = z; return o }, floorAt: () => 0, ground: () => 0 }, indoors: () => false }), q = at(R, -140, Z0, 0), gears = new Set()
    let top = 0, low = 1e9
    go(R, { f: 1 }, 40, () => { if (q.x > -80) { q.x -= 60; q.tx -= 60 } gears.add(q.gear); top = Math.max(top, revsOf(q)); low = Math.min(low, revsOf(q)) })
    expect(q.v * 3.6).toBeGreaterThan(65); expect(q.v).toBeLessThanOrEqual(K.top + .1); expect(gears.size).toBeGreaterThan(6)
    expect(low).toBeGreaterThan(500); expect(top).toBeLessThan(2000)
    // (heard as the recording at twice its revs, played at half its pace)
    const m = motorOf(q, true); expect(m.rpm * m.pitch).toBeCloseTo(revsOf(q), 6); expect(m.outside).toBe(true)
    go(R, { f: 1, jump: true }, 7); expect(q.v).toBeLessThan(.2); expect(q.brake).toBe(true)
  })
  test('the trailer comes after it and cuts the corner, and straightens out behind it', () => {
    const R = make(), q = at(R, -150, Z0, 0), p = { x: 0, z: 0 }
    go(R, { f: 1, s: .5 }, 3)
    // (to the right: the nose right of the trailer's, whose wheels run inside of the tractor's)
    expect(angleOf(q)).toBeLessThan(-.08)
    const bent = Math.abs(angleOf(q)); go(R, { f: .1, s: -.12 }, 2); expect(Math.abs(angleOf(q))).toBeLessThan(bent)
    // (and it always hangs where the kingpin is)
    behind(q, H, H.axle, 0, p); expect(Math.hypot(p.x - q.tx, p.z - q.tz)).toBeLessThan(1e-6)
  })
  test('backed crookedly it folds up, and goes no further that way; ahead it straightens again', () => {
    const R = make(), q = at(R, 0, Z0, 0)
    const { folds, hit } = go(R, { f: -1, s: 1 }, 14)
    expect([folds, hit]).toEqual([true, 0]); expect(Math.abs(angleOf(q))).toBeGreaterThan(H.most * .8); expect(Math.abs(q.v)).toBeLessThan(.5)
    const stuck = Math.abs(angleOf(q)); go(R, { f: 1 }, 6); expect(Math.abs(angleOf(q))).toBeLessThan(stuck * .6)
  })
  test('backed straight it stays straight a good while', () => {
    const R = make(), q = at(R, 0, Z0, 0); go(R, { f: -1 }, 8)
    expect(q.x).toBeLessThan(-12); expect(Math.abs(angleOf(q))).toBeLessThan(.02)
  })
  test('folded up, it is put back along the way it came, straight enough and free, and drives on', () => {
    const R = make(), q = at(R, 0, Z0, 0); go(R, { f: 1 }, 5); go(R, { f: -1, s: 1 }, 16); const x = q.x, z = q.z
    expect(Math.abs(angleOf(q))).toBeGreaterThan(H.most * .8)
    R.recover()
    expect(R.on).toBe(q); expect(q.v).toBe(0); expect(Math.hypot(q.x - x, q.z - z)).toBeGreaterThan(4); expect(Math.abs(angleOf(q))).toBeLessThan(.8); expect(caught(R, q)).toBeNull()
    const u = q.x, w = q.z; go(R, { f: 1 }, 4); expect(Math.hypot(q.x - u, q.z - w)).toBeGreaterThan(5)
  })
  test('the trailer is stopped by what stands behind it', () => {
    const R = make(), van = R.list[0]; van.home = { x: -40, z: Z0, h: 0 }; R.park(van)
    const q = at(R, 0, Z0, 0); const { hit } = go(R, { f: -1 }, 12), end = behind(q, H, H.tail, 0, { x: 0, z: 0 })
    expect(hit).toBeGreaterThan(.5); expect(end.x).toBeGreaterThan(van.x + KINDS.van.half - .2); expect(caught(R, q)).toBeNull()
  })
  test('however wildly it is driven it stays inside, in one piece, out of the houses and out of everything else', () => {
    let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647
    for (let i = 0; i < 6; i++) {
      const R = make(), q = R.enter(trucks(R)[i * 2]); let a = 0, f = 1
      for (let k = 0; k < 1500; k++) {
        if (k % 40 === 0) { a = r() * 2 - 1; f = r() < .7 ? 1 : -1 }
        R.drive({ f, s: a }, 1 / 25)
        if (k % 5) continue
        const tail = behind(q, H, H.tail, 0, { x: 0, z: 0 })
        expect(Number.isFinite(q.x + q.z + q.h + q.y + q.th + q.ty + q.tp + q.tr + q.sway + q.dive)).toBe(true)
        expect([caught(R, q), indoorsAt(q.x, q.z, q.y), indoorsAt(tail.x, tail.z, q.y), Math.abs(angleOf(q)) < H.most + 1e-6]).toEqual([null, false, false, true])
        expect(inside(q.x, q.z) || q.x > 260).toBe(true)
      }
      expect(q.x).toBeGreaterThan(GATE_AT.x)
    }
  }, 60000)
})

describe('on foot by it', () => {
  test('nobody walks through its trailer, wherever that points, but one can stand on it', () => {
    const R = make(), q = at(R, -40, Z0, 0), p = { x: 0, z: 0 }, o = {}; q.th = .8; R.on = null
    for (const d of [6, 9, 12]) { behind(q, H, d, 0, p); const { x, z } = p; expect(R.push(x, z, 0, BODY.r, p)).toBe(true); R.push(p.x, p.z, 0, BODY.r - 1e-6, o); expect(Math.hypot(o.x - p.x, o.z - p.z)).toBe(0); expect(R.under(x, z, 5, o)).toBe(true); expect(o.y).toBeCloseTo(H.top, 1); expect(R.push(x, z, H.top, BODY.r, p, null, .3)).toBe(false) }
  })
  test('one gets out on free ground, on the other side where the trailer is folded up against the door', () => {
    for (const th of [0, H.most, -H.most]) {
      const R = make(), q = at(R, -40, Z0, 0), o = { x: 0, z: 0 }; q.th = q.h + th; behind(q, H, H.axle, 0, o); q.tx = o.x; q.tz = o.z
      const p = R.exit(); expect(p).not.toBeNull(); expect(R.push(p.x, p.z, p.y, BODY.r, o)).toBe(false); expect(R.near(p.x, p.z, p.y)).toBe(q)
    }
  })
})

test('it is kept with its trailer as it was left, and driven home straight', () => {
  const R = make(), q = at(R, -120, Z0, 0), id = q.id
  go(R, { f: 1, s: 1 }, 5); R.exit(); const kept = JSON.parse(JSON.stringify(R.keep())), B = make(); B.back(kept)
  const b = B.list[id]; for (const k of ['x', 'z', 'h', 'th', 'tx', 'tz']) expect(Math.abs(b[k] - q[k])).toBeLessThan(1e-6)
  B.park(b); expect(angleOf(b)).toBe(0); expect(b.x).toBe(LOTS[PARKED[0]].x)
})
test('the tankers on their rounds stop for it, and drive by where it is parked', () => {
  const T = createTrucks({ rnd: () => .5, still: [] }), p = { x: 0, z: 0 }, l = LOTS[PARKED[0]], m = (l.z0 + l.z1) / 2
  // (who has the parked ones to be driven has them in the way, not these)
  expect(T.push(l.x, m, 0, BODY.r, p)).toBe(false); expect(make().push(l.x, m, 0, BODY.r, p)).toBe(true)
})
