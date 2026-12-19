// The traffic on the E18 to Lovisa (src/world/triptraffic.js): round the player, both ways, with nobody in anybody.
import { test, expect, describe } from 'bun:test'
import { createTripTraffic, REACH, SLOW, FAST, COUNT } from '../src/world/triptraffic.js'
import { LEN } from '../src/world/e18trip.js'
import { rng } from '../src/world/geo.js'

const DT = 1 / 30
// a drive at v from s: each(step) after every step
function drive(T, { s = 3000, v = 25, u = SLOW, secs = 120, each = () => {}, car = true }) {
  for (let t = 0; t < secs; t += DT) { s += v * DT; T.update(DT, s, car ? { s, u, v } : null); each(s, t) }
  return s
}
// the least room between two cars in one lane, nose to tail
function closest(T) {
  let d = Infinity
  const on = T.cars.filter(c => c.on)
  for (const a of on) for (const b of on) if (a.i < b.i && a.dir === b.dir && Math.abs(a.side - b.side) < 1.7) d = Math.min(d, Math.abs(a.s - b.s))
  return d
}

describe('the traffic on the way to Lovisa', () => {
  test('keeps round the player, both ways, and nobody drives through anybody', () => {
    const T = createTripTraffic({ rnd: rng(5) })
    let least = Infinity, met = 0, seen = new Set(), over = 0
    drive(T, { secs: 200, each: s => {
      least = Math.min(least, closest(T))
      const on = T.cars.filter(c => c.on)
      for (const c of on) { expect(Math.abs(c.s - s)).toBeLessThan(REACH + 40); if (Math.abs(c.s - s) < 12 && c.dir < 0) seen.add(c.i); if (c.want === FAST) over++ }
      met = Math.max(met, on.length)
    } })
    expect(least).toBeGreaterThan(4.3)
    expect(met).toBeGreaterThan(COUNT * .75)
    expect(seen.size).toBeGreaterThan(5)
    expect(over).toBeGreaterThan(100)
  })
  test('meets the player at 325 km/h with cars still ahead', () => {
    const T = createTripTraffic({ rnd: rng(6) }), passed = new Set()
    drive(T, { s: 1500, v: 67, u: FAST, secs: 90, each: s => { for (const c of T.cars) if (c.on && c.dir > 0 && Math.abs(c.s - s) < 4) passed.add(c.i) } })
    expect(passed.size).toBeGreaterThan(3)
  })
  test('brakes behind a player standing in its lane, or goes round, and never through', () => {
    const T = createTripTraffic({ rnd: rng(7) })
    let through = 0, past = 0
    const was = new Map()
    drive(T, { s: 5000, v: 0, secs: 150, each: s => {
      for (const c of T.cars) {
        if (!c.on || c.dir < 0) { was.delete(c.i); continue }
        if (Math.abs(c.s - s) < 4 && Math.abs(c.side - SLOW) < 1.6) through++
        if (was.get(c.i) < s && c.s >= s) past++
        was.set(c.i, c.s)
      }
    } })
    expect(through).toBe(0); expect(past).toBeGreaterThan(5)
  })
  test('a car that is hit is knocked aside, and drives on', () => {
    const T = createTripTraffic({ rnd: rng(8) })
    let s = drive(T, { secs: 5 })
    const c = T.cars.find(c => c.on && c.dir > 0)
    T.hit(c, 0, 1, 80)
    for (let t = 0; t < 1; t += DT) T.update(DT, s, null)
    expect(Math.abs(c.off)).toBeGreaterThan(.4); expect(Math.abs(c.off)).toBeLessThan(9); expect(Math.abs(c.spin)).toBeGreaterThan(.1)
    for (let t = 0; t < 12; t += DT) T.update(DT, s, null)
    if (c.on) { expect(Math.abs(c.off)).toBeLessThan(.1); expect(c.v).toBeGreaterThan(10) }
  })
  test('comes in over the boards\' edges at the ends of the road', () => {
    for (const s0 of [20, LEN - 20]) {
      const T = createTripTraffic({ rnd: rng(9) })
      drive(T, { s: s0, v: 0, u: 20, secs: 90, each: () => { for (const c of T.cars) if (c.on) { expect(c.s).toBeGreaterThanOrEqual(-3); expect(c.s).toBeLessThanOrEqual(LEN + 3) } } })
      expect(T.cars.filter(c => c.on).length).toBeGreaterThan(6)
    }
  })
  test('gives the car its boxes in the board\'s coordinates, and keeps to winter\'s limit', () => {
    const T = createTripTraffic({ rnd: rng(10) })
    T.limit(15)
    const s = drive(T, { secs: 20, v: 10 })
    const c = T.cars.find(c => c.on && c.size === 1), out = T.near(c.x - 500, c.z + 70, c.y, 3, [], -500, 70)
    expect(out.map(b => b.ref)).toContain(c); expect(T.near(c.x + 60, c.z, c.y, 3, []).includes(c)).toBe(false)
    expect(T.cars.every(c => !c.on || c.v <= 15.01)).toBe(true); expect(s).toBeGreaterThan(0)
  })
})
