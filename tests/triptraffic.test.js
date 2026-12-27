// The traffic on the E18 to Lovisa (src/world/triptraffic.js): round the player, both ways, with nobody in anybody.
import { test, expect, describe } from 'bun:test'
import { createTripTraffic, REACH, SLOW, FAST, COUNT, NIGHT } from '../src/world/triptraffic.js'
import { LEN, along } from '../src/world/e18trip.js'
import { rng } from '../src/world/geo.js'

const DT = 1 / 30, BUSY = 26 // (more than the road has, to crowd the rules)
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
  test('a car run into is pushed away from who ran into it, on either side', () => {
    const box = []
    for (const side of [-1, 1]) {
      const T = createTripTraffic({ rnd: rng(8), count: 4 }); T.update(DT, 3000, null)
      const c = T.cars.find(c => c.on), p = along(c.s), nx = -p.dz * side, nz = p.dx * side
      T.hit(c, nx, nz, 60); T.update(DT, 3000, null)
      // (off is to the right of the road's way, which is (-dz, dx))
      box.push(Math.sign(c.off) * side)
    }
    expect(box).toEqual([-1, -1])
  })
  test('keeps round the player, both ways, and nobody drives through anybody', () => {
    const T = createTripTraffic({ rnd: rng(5), count: BUSY })
    let least = Infinity, met = 0, seen = new Set(), over = 0
    drive(T, { secs: 200, each: s => {
      least = Math.min(least, closest(T))
      const on = T.cars.filter(c => c.on)
      for (const c of on) { expect(Math.abs(c.s - s)).toBeLessThan(REACH + 40); if (Math.abs(c.s - s) < 12 && c.dir < 0) seen.add(c.i); if (c.want === FAST) over++ }
      met = Math.max(met, on.length)
    } })
    expect(least).toBeGreaterThan(4.3)
    expect(met).toBeGreaterThan(BUSY * .75)
    expect(seen.size).toBeGreaterThan(5)
    expect(over).toBeGreaterThan(100)
  })
  test('meets the player at 380 km/h with cars still ahead', () => {
    const T = createTripTraffic({ rnd: rng(6), count: BUSY }), passed = new Set()
    drive(T, { s: 1500, v: 78.2, u: FAST, secs: 90, each: s => { for (const c of T.cars) if (c.on && c.dir > 0 && Math.abs(c.s - s) < 4) passed.add(c.i) } })
    expect(passed.size).toBeGreaterThan(3)
  })
  test('brakes behind a player standing in its lane, or goes round, and never through', () => {
    const T = createTripTraffic({ rnd: rng(7), count: BUSY })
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
    const T = createTripTraffic({ rnd: rng(8), count: BUSY })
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
      const T = createTripTraffic({ rnd: rng(9), count: BUSY })
      drive(T, { s: s0, v: 0, u: 20, secs: 90, each: () => { for (const c of T.cars) if (c.on) { expect(c.s).toBeGreaterThanOrEqual(-3); expect(c.s).toBeLessThanOrEqual(LEN + 3) } } })
      expect(T.cars.filter(c => c.on).length).toBeGreaterThan(6)
    }
  })
  test('gives the car its boxes in the board\'s coordinates, and keeps to winter\'s limit', () => {
    const T = createTripTraffic({ rnd: rng(10), count: BUSY })
    T.limit(15)
    const s = drive(T, { secs: 20, v: 10 })
    const c = T.cars.find(c => c.on && c.size === 1), out = T.near(c.x - 500, c.z + 70, c.y, 3, [], -500, 70)
    expect(out.map(b => b.ref)).toContain(c); expect(T.near(c.x + 60, c.z, c.y, 3, []).includes(c)).toBe(false)
    expect(T.cars.every(c => !c.on || c.v <= 15.01)).toBe(true); expect(s).toBeGreaterThan(0)
  })
  test('is sparse by day and almost empty at night, both ways', () => {
    // cars met or passed in ten minutes at 120 km/h, and how many are about at most and on average
    const count = night => {
      const T = createTripTraffic({ rnd: rng(11) }), was = new Map(), ways = new Set()
      let met = 0, most = 0, sum = 0, n = 0
      T.night(night)
      drive(T, { s: 500, v: 24.7, secs: 600, each: s => {
        const on = T.cars.filter(c => c.on)
        most = Math.max(most, on.length); sum += on.length; n++
        for (const c of T.cars) { const d = c.on ? Math.sign(c.s - s) : 0; if (d && was.get(c.i) === -d) met++; was.set(c.i, d); if (c.on) ways.add(c.dir) }
      } })
      return { met, most, mean: sum / n, ways: ways.size }
    }
    const day = count(0), night = count(1)
    expect(day.most).toBeLessThanOrEqual(COUNT); expect(day.ways).toBe(2); expect(day.met).toBeGreaterThan(15)
    expect(night.most).toBeLessThanOrEqual(NIGHT); expect(night.mean).toBeLessThan(1.5); expect(night.ways).toBe(2)
    expect(night.met).toBeLessThan(day.met / 3)
  })
  test('thins out as night falls without anyone vanishing near the player, and fills again by day', () => {
    const T = createTripTraffic({ rnd: rng(12) })
    let s = drive(T, { s: 1000, secs: 20 })
    T.night(1)
    const was = new Map(T.cars.map(c => [c.i, c.on]))
    s = drive(T, { s, secs: 200, each: s => { for (const c of T.cars) { if (was.get(c.i) && !c.on) expect(Math.abs(c.s - s)).toBeGreaterThan(REACH - 5); was.set(c.i, c.on) } } })
    expect(T.cars.filter(c => c.on).length).toBeLessThan(COUNT - 2)
    T.night(0)
    drive(T, { s, secs: 100 })
    expect(T.cars.filter(c => c.on).length).toBeGreaterThan(COUNT / 2)
  })
})
