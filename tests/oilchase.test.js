// The follow camera behind Näste's van at the refinery (src/world/oil/oilchase.js): behind the van and over the ground, in
// front of what is in its way, round it with the mouse, and C in and out of it (oilworld.js toggleView). And how the
// van leans in bends and on slopes, and the view from its seat with it.
import '../scripts/lib/canvas-stub.js'
import { beforeAll, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { daylight } from '../src/world/sky.js'
import { buildPlan, ground, inside } from '../src/world/oil/oilplan.js'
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
test('C goes out of the van and in again, only in a van; the next van is seen the same way, and a reload keeps the view', async () => {
  const w = await make(file, fn), fov = w.fov
  expect([w.toggleView(), w.speedo]).toEqual([false, null])
  w.ride('bike', 0); expect(w.toggleView()).toBe(false)
  const q = w.ride('van', 0); run(w)
  const driver = world => world.scene.getObjectByName('vanDriver')
  expect(driver(w)).toBeUndefined()
  expect([w.speedo, w.motor.outside]).toEqual([null, false])
  expect(w.toggleView()).toBe(true); run(w)
  expect([w.speedo, w.motor.outside, w.fov < fov]).toEqual([{ speed: '0', gear: 'N' }, true, true])
  const seated = driver(w)
  expect(seated).toBeDefined()
  expect(bodyOf(w, q).getObjectByName('vanDriver')).toBe(seated)
  q.v = -3; expect(w.speedo).toEqual({ speed: '11', gear: 'R' }); q.v = 0
  expect(w.toggleView()).toBe(true); expect([w.speedo, w.fov]).toEqual([null, fov])
  run(w); expect(driver(w)).toBeUndefined()
  // (as the last one was seen, but a bicycle is only ever seen from its saddle)
  w.toggleView(); const other = w.ride('van', 1); run(w); expect([w.speedo?.gear, w.motor.outside]).toEqual(['N', true])
  expect(bodyOf(w, other).getObjectByName('vanDriver')).toBe(seated)
  expect(bodyOf(w, q).getObjectByName('vanDriver')).toBeUndefined()
  w.ride('bike', 0); run(w); expect(w.fov).toBe(fov)
  expect(driver(w)).toBeUndefined()
  w.ride('van', 0); w.toggleView(); w.ride('van', 1); expect(w.speedo).toBeNull()
  // (a reload: another world, told only what the first one kept)
  w.toggleView(); run(w)
  const at = json(w.keep()), was = w.state(); w.dispose()
  const b = await make(file, fn); b.back(at); run(b); near(b.state(), was)
  expect([b.state().ride, b.motor.outside]).toEqual(['van', true])
  expect(driver(b)).toBeDefined()
  b.getInOut(); run(b); expect(b.state().ride).toBeNull()
  expect(driver(b)).toBeUndefined()
  b.dispose()
}, 180e3)
test('a truck is driven like the vans: from its cab, or from behind the whole of it with C, with its lights on E and its own horn on Q', async () => {
  const heard = [], held = new Set(), w = await make(file, fn, { onSound: n => heard.push(n), keys: { held, fast: false } }), q = w.ride('truck', 0), v = new THREE.Vector3(), cam = new THREE.PerspectiveCamera(66, 1.8, .06, 900); run(w)
  const cab = w.scene.getObjectByName('truckCab'), shell = cab.parent.children.find(o => o !== cab)
  // (its windows can't be looked through, so from the seat the cab is drawn and not the outside)
  expect([cab.visible, shell.visible, w.speedo]).toEqual([true, false, null])
  const lit = q.lights; w.interact(); expect(q.lights).toBe(!lit)
  held.add('turnL'); run(w); held.clear(); expect(heard).toContain('truckHorn'); expect(heard).not.toContain('vanHorn')
  expect(w.toggleView()).toBe(true); run(w); expect([cab.visible, shell.visible, w.speedo]).toEqual([false, true, { speed: '0', gear: 'N' }])
  // (behind its trailer's end and over it)
  w.update(0, 1 / 30, cam, {}); expect(cam.position.z).toBeLessThan(q.z - 16); expect(cam.position.y).toBeGreaterThan(5)
  // its wheels stand on the ground, one at each corner of it, and the trailer's under the trailer
  const at = []; w.scene.traverse(o => { if (o.isGroup && o.rotation.order === 'YZX' && Math.abs(o.position.y - .67) < 1e-6) at.push(o.getWorldPosition(new THREE.Vector3())) })
  expect(at).toHaveLength(5); for (const p of at) { expect(p.y).toBeCloseTo(.67, 1); expect(Math.abs(p.x - q.x)).toBeLessThan(1.5) }
  expect(Math.min(...at.map(p => p.z))).toBeLessThan(q.tz + .5)
  // left askew, and there again after a reload
  for (let i = 0; i < 150; i++) w.rides.drive({ f: 1, s: i > 90 ? -1 : 0 }, 1 / 30); run(w)
  const k = json(w.keep()), was = w.state(), { x, z, th } = q; w.dispose()
  const b = await make(file, fn); b.back(k); run(b); near(b.state(), was); const o = b.rides.on; expect([o.kind, b.speedo?.gear]).toEqual(['truck', 'N']); expect(Math.hypot(o.x - x, o.z - z) + Math.abs(o.th - th)).toBeLessThan(.01)
  b.getInOut(); run(b); expect(b.state().ride).toBeNull(); expect(b.scene.getObjectByName('truckCab')).toBeUndefined(); expect(v.set(b.state().x - x, 0, b.state().z - z).length()).toBeLessThan(6)
  b.dispose()
}, 180e3)
// how far the right side of a thing with that turn is up, in radians; its right is +z in the van's frame, +x in the camera's
const rightUp = (o, x, z) => Math.asin(new THREE.Vector3(x, 0, z).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())).y)
// a van's own group in the scene (rides.js), its hull the first in it
function bodyOf(w, q) { let g = null; w.scene.traverse(o => { if (!g && o.isGroup && o.rotation.order === 'YZX' && Math.hypot(o.position.x - q.x, o.position.z - q.z) < .01) g = o }); return g }
test('on a slope the van leans with the ground, in a bend out of it, and the view from the seat with the cab', async () => {
  const w = await make(file, fn), cam = new THREE.PerspectiveCamera(66, 1.8, .06, 900), day = daylight(.5)
  const cond = { tod: .5, night: day.night, twilight: day.twilight, sun: day.dir, winterK: 0, weather: { mode: 'clear', cloud: 0 }, snowFall: 0, autumn: 0, spring: 0 }
  let tried = 0
  for (let x = -180; x < 240 && tried < 8; x += 12) for (let z = -280; z < 440 && tried < 8; z += 12) for (const h of [0, Math.PI]) {
    // (its right: +z ahead along +x, -z the other way)
    const e = h ? -1 : 1, up = Math.atan2(ground(x, z + .84 * e) - ground(x, z - .84 * e), 1.68)
    if (!inside(x, z) || Math.abs(up) < .05 || Math.abs(up) > .2) continue
    const q = w.ride('van', 0, { x, z, h })
    if (Math.abs(q.pitch) > .1 || Math.max(...q.ys) - Math.min(...q.ys) > .5) continue
    tried++
    for (const sway of [0, .04, -.04]) {
      q.sway = sway; q.dive = 0; w.update(0, 1e-5, cam, cond)
      const g = bodyOf(w, q); g.updateWorldMatrix(true, true)
      // (out of a left bend: the roof to the right, that side down)
      expect(Math.abs(rightUp(g.children[0], 0, 1) - (q.roll - sway))).toBeLessThan(.01)
      expect(Math.abs(rightUp(cam, 1, 0) - rightUp(g.children[0], 0, 1))).toBeLessThan(.01)
    }
    expect(Math.sign(q.roll)).toBe(Math.sign(up)); expect(Math.abs(q.roll - up)).toBeLessThan(.08)
  }
  expect(tried).toBe(8); w.dispose()
}, 180e3)
