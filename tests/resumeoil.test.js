// The refinery put back as the player left it when a setting loads the page again (story/resume.js; the other places:
// resume.test.js).
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { make, near, over, run } from './resumeworlds.js'

let a
const heard = [], held = new Set()
beforeAll(async () => { a = await make('../src/world/oil/oilworld.js', 'buildOilWorld', { keys: { held, fast: false }, onSound: n => heard.push(n) }) }, 180e3)
afterAll(() => a.dispose())
test('on foot, on a ladder and in a seat, with the bicycle where it was left', () => {
  const s = a.rides.list.find(q => q.kind === 'bike')
  a.ride('bike', 0, { x: s.x + 1, z: s.z, h: s.h + .2 }); a.look(s.x + 6, s.z, 1, 0); run(a)
  const kept = a.keep(), was = a.state(), again = k => { a.look(s.x + 9, s.z, 0, 0); a.back(JSON.parse(JSON.stringify(k))); run(a) }
  expect(kept.rides).toHaveLength(1)
  Object.assign(s, { x: s.home.x, z: s.home.z }); again(kept); near(a.state(), was)
  expect([Math.hypot(s.x - kept.rides[0].x, s.z - kept.rides[0].z) < .01, a.rides.on]).toEqual([true, null])
  const l = a.site.ladders.find(l => l.y1 - l.y0 > 6), mid = (l.y0 + l.y1) / 2
  again({ ...kept, x: l.x, y: mid, z: l.z, ladder: [l.x, l.y0, l.z] })
  expect([a.state().climbing, Math.abs(a.state().y - mid) < .1]).toEqual([true, true]); expect(a.keep().ladder).toEqual([l.x, l.y0, l.z])
  const seat = a.site.spots.find(s => s.sit)
  again({ ...kept, x: seat.x, y: seat.y, z: seat.z, sitting: seat.id }); expect(a.sitting).toBe(seat.id)
  // (what is under the control building is shut: one stays where one comes in)
  a.look(s.x + 6, s.z, 1, 0); run(a); const here = a.state(); a.back({ ...kept, y: -9 }); run(a); near(a.state(), here)
})
test('at the wheel where the van was driven', () => {
  const { was, at } = over(a, w => { const { x, z, h } = w.rides.list.find(q => q.kind === 'van'); w.ride('van', 0, { x: x + 1, z, h }); w.gaze(.4, .1) })
  expect([was.ride, a.state().ride, a.rides.on.id]).toEqual(['van', 'van', at.ride.id])
})
test('the hands are heard on the rungs up a ladder, and not while one hangs still', () => {
  const l = a.site.ladders.find(l => l.y1 - l.y0 > 6), high = l.y1 - l.y0
  a.back({ ...a.keep(), ride: null, sitting: null, x: l.x, y: l.y0 + .1, z: l.z, yaw: Math.atan2(-l.fx, -l.fz), pitch: 1, ladder: [l.x, l.y0, l.z] }); run(a)
  const rungs = () => heard.filter(n => n === 'rung').length
  heard.length = 0; run(a, 30); expect([a.state().climbing, rungs()]).toEqual([true, 0])
  held.add('fwd'); for (let i = 0; i < 400 && a.state().climbing; i++) run(a, 1); held.clear()
  expect(a.state().climbing).toBe(false); expect(Math.abs(rungs() - high / .6)).toBeLessThan(3)
})
