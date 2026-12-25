// The follow camera behind Näste's van at the refinery (src/world/oil/oilchase.js): behind the van and over the ground, in
// front of what is in its way, round it with the mouse, and C in and out of it (oilworld.js toggleView).
import '../scripts/lib/canvas-stub.js'
import { beforeAll, expect, test } from 'bun:test'
import { buildPlan, ground } from '../src/world/oil/oilplan.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { createRides } from '../src/world/oil/oildrive.js'
import { createVanChase } from '../src/world/oil/oilchase.js'
import { json, make, near, run } from './resumeworlds.js'

const file = '../src/world/oil/oilworld.js', fn = 'buildOilWorld', DT = 1 / 30
let env
beforeAll(() => { env = createEnv(buildPlan().site, ground) })
// how far behind the van's middle the camera is, and how far to its side
const seat = (q, c) => { const x = c.x - q.x, z = c.z - q.z, ch = Math.cos(q.h), sh = Math.sin(q.h); return { back: -(x * ch - z * sh), side: x * sh + z * ch, up: c.y - q.y } }
const parked = (free = null) => { const rides = createRides({ env: free ?? env }), chase = createVanChase({ env: free ?? env, rides }); return { rides, chase, vans: rides.list.filter(o => o.kind === 'van') } }
const open = () => ({ ...env, pushWide: (x, z, _0, _1, o) => { o.x = x; o.z = z; return false }, ceilingAt: () => 1e9, floorAt: () => -1e9, ground: () => 0 })

test('behind and above the van, looking at it, and never in anything or under the ground', () => {
  const { rides, chase, vans } = parked(), p = { x: 0, z: 0 }
  let far = 0
  for (const q of vans) for (let a = 0; a < 6; a++) {
    rides.enter(q); chase.reset(); chase.turn(a * Math.PI / 3, 0)
    let c
    for (let i = 0; i < 60; i++) c = chase.step(q, DT)
    const at = seat(q, c), d = Math.hypot(at.back, at.side)
    if (d > 7) far++
    expect([q.home.at, a, c.y > ground(c.x, c.z) + .2, d < 14, at.up > 0]).toEqual([q.home.at, a, true, true, true])
    env.pushWide(c.x, c.z, c.y - .1, c.y + .1, p, .1)
    expect([q.home.at, a, Math.hypot(p.x - c.x, p.z - c.z) < .01]).toEqual([q.home.at, a, true])
    expect(Math.hypot(c.tx - q.x, c.tz - q.z)).toBeLessThan(5)
    rides.on = null
  }
  // (mostly nothing is in its way)
  expect(far).toBeGreaterThan(vans.length * 3)
})
test('it comes in front of a wall behind the van', () => {
  const wall = { ...open() }, { rides, chase, vans: [q] } = parked(wall)
  Object.assign(q, { x: 0, y: 0, z: 0, h: 0, v: 0 }); rides.enter(q); chase.reset()
  expect(seat(q, chase.step(q, DT)).back).toBeGreaterThan(7)
  // (a wall across, 5 m behind)
  wall.pushWide = (x, z, _0, _1, o, r) => { o.x = x < -5 + r ? -5 + r : x; o.z = z; return o.x !== x }
  for (let i = 0; i < 60; i++) chase.step(q, DT)
  expect(seat(q, chase.step(q, DT)).back).toBeLessThan(5)
})
test('the mouse turns it round the van, and it swings back once that drives', () => {
  const { rides, chase, vans: [q] } = parked(open())
  Object.assign(q, { x: 0, y: 0, z: 0, h: 0, v: 0 }); rides.enter(q); chase.reset(); chase.turn(Math.PI / 2, 9)
  let c
  for (let i = 0; i < 120; i++) c = chase.step(q, DT)
  expect(Math.abs(seat(q, c).side)).toBeGreaterThan(3); expect(chase.cam.tilt).toBeLessThan(1)
  q.v = 8
  for (let i = 0; i < 240; i++) { q.x += q.v * DT; c = chase.step(q, DT) }
  expect(Math.abs(seat(q, c).side)).toBeLessThan(.3); expect(seat(q, c).back).toBeGreaterThan(5)
  // (standing still in time it stands still too)
  const { x, y, z } = c; c = chase.step(q, 0); expect([c.x, c.y, c.z]).toEqual([x, y, z])
})
test('C goes out of the van and in again, only in a van; one always gets in at the wheel, and a reload keeps the view', async () => {
  const w = await make(file, fn), fov = w.fov
  expect([w.toggleView(), w.speedo]).toEqual([false, null])
  w.ride('bike', 0); expect(w.toggleView()).toBe(false)
  const q = w.ride('van', 0); run(w)
  expect([w.speedo, w.motor.outside]).toEqual([null, false])
  expect(w.toggleView()).toBe(true); run(w)
  expect([w.speedo, w.motor.outside, w.fov < fov]).toEqual([{ speed: '0', gear: 'N' }, true, true])
  q.v = -3; expect(w.speedo).toEqual({ speed: '11', gear: 'R' }); q.v = 0
  expect(w.toggleView()).toBe(true); expect([w.speedo, w.fov]).toEqual([null, fov])
  w.toggleView(); w.ride('van', 1); expect(w.speedo).toBeNull()
  // (a reload: another world, told only what the first one kept)
  w.toggleView(); run(w)
  const at = json(w.keep()), was = w.state(); w.dispose()
  const b = await make(file, fn); b.back(at); run(b); near(b.state(), was)
  expect([b.state().ride, b.motor.outside]).toEqual(['van', true]); b.dispose()
}, 180e3)
