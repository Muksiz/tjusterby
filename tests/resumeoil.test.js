// The refinery put back as the player left it when a setting loads the page again (story/resume.js; the other places:
// resume.test.js).
import { expect, test } from 'bun:test'
import { make, near, over, run } from './resumeworlds.js'

const file = '../src/world/oil/oilworld.js', fn = 'buildOilWorld'
test('at the wheel where the van was driven', async () => {
  const r = await over(file, fn, w => { const { x, z, h } = w.rides.list.find(q => q.kind === 'van'); w.ride('van', 0, { x: x + 1, z, h }); w.gaze(.4, .1) })
  expect([r.was.ride, r.b.state().ride, r.b.rides.on.id]).toEqual(['van', 'van', r.at.ride.id])
  r.b.dispose()
}, 180e3)
test('on foot, on a ladder and in a seat, with the bicycle where it was left', async () => {
  const a = await make(file, fn), s = a.rides.list.find(q => q.kind === 'bike')
  a.ride('bike', 0, { x: s.x + 1, z: s.z, h: s.h + .2 }); a.look(s.x + 6, s.z, 1, 0); run(a)
  // (put back in the same world: every one of these is told anew by back())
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
  a.dispose()
}, 180e3)
