// The wall over the door openings is solid in every place walked in first person: whoever jumps at a doorway, from any
// distance and with their knees bent or not, never has their eyes in the wall over it, and whoever walks comes through. The
// refinery (src/world/oil/), the data center (src/world/datacenter/), the simhall (src/world/bath/) and the player's house
// (src/world/home/); the Emsalö cabin's are in cabinjump.test.js, the house's own rooms in playerhome.test.js
import '../scripts/lib/canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import { buildPlan, ground } from '../src/world/oil/oilplan.js'
import { storyGround } from '../src/world/oil/oilground.js'
import { BODY, createClimber, createEnv, stepClimber } from '../src/world/oil/oilwalk.js'
import { createSite } from '../src/world/oil/oilkit.js'
import { part } from '../src/world/oil/oilrooms.js'
import { planNow } from '../src/world/datacenter/dcplan.js'
import { ROOMS, WAYS } from '../src/world/datacenter/dcrooms.js'
import { WALK, createGround, createWalker, stepWalk } from '../src/world/datacenter/dcwalk.js'
import { BATHER, PORTALS, ROTUNDA, floorAt } from '../src/world/bath/bathplan.js'
import { createBather, stepBather } from './bathwalker.js'
import { archTop } from '../src/world/bath/bathshapes.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { HOME_WALKER, createHomeEnv, stepHomeWalk } from '../src/world/home/homeplan.js'
import { HOME_LAYOUT } from '../src/world/home/homelayout.js'

const PI = Math.PI, DT = 1 / 60
// Jumps at an opening from both sides: { x, z, ux, uz (through it), half (its half width), thick, y (floor), top(across) }.
// place: { start(x, y, z, yaw), step(me, input), eye(me) }. Returns how far into the wall over it the eyes got at most (over 0:
// in it), and on how many of the walks one came through
function trial(o, place, { across = [0], from = [.5, .9, 1.4, 2, 2.6] } = {}) {
  let into = -Infinity, walked = 0
  for (const e of [-1, 1]) for (const a of across) {
    const at = d => [o.x - o.ux * e * d - o.uz * a, o.z - o.uz * e * d + o.ux * a], yaw = Math.atan2(-o.ux * e, -o.uz * e)
    const along = me => ((me.x - o.x) * o.ux + (me.z - o.z) * o.uz) * e, side = me => Math.abs(-(me.x - o.x) * o.uz + (me.z - o.z) * o.ux)
    const through = (d, input) => {
      const [x, z] = at(o.thick / 2 + d), me = place.start(x, o.y, z, yaw)
      for (let t = 0; t < 1.6; t += DT) { place.step(me, input(t, me)); if (Math.abs(along(me)) < o.thick / 2 && side(me) < o.half) into = Math.max(into, place.eye(me) - o.y - o.top(side(me))) }
      return along(me) > o.thick / 2
    }
    if (through(.5, () => ({ f: 1 }))) walked++
    for (const d of from) for (const tuck of [false, true]) through(d, t => ({ f: 1, run: d > 1, jump: true, crouch: tuck && t > .08 }))
  }
  return { into, walked }
}

describe('the refinery', () => {
  const oil = env => ({ start: (x, y, z, yaw) => createClimber({ x, y, z, yaw }), step: (me, i) => stepClimber(me, i, DT, env), eye: me => me.y + BODY.eye + me.lift })
  test('an inner wall is solid over its doorway, along x and along z', () => {
    const s = createSite(); s.chunk('t'); s.floor(-9, -9, 9, 9, 0, { draw: false }); part(s, -5, 0, 5, 0, 0, { doors: [5] }); part(s, 7, -5, 7, 5, 0, { doors: [5], glass: true })
    const env = createEnv(s, () => 0)
    for (const o of [{ x: 0, z: 0, ux: 0, uz: 1 }, { x: 7, z: 0, ux: 1, uz: 0 }]) {
      const r = trial({ ...o, half: .6, thick: .1, y: 0, top: () => 2.19 }, oil(env), { from: [.5, .9, 1.4] }); expect(r.into).toBeLessThan(0); expect(r.walked).toBe(2)
    }
  })
  storyGround(true); afterAll(() => storyGround(false))
  const { site } = buildPlan({ story: true }), env = createEnv(site, ground)
  // (the wall over a doorway: thin, as wide as a door, and hung over a floor)
  const over = site.solids.filter(s => { if (s.hw === undefined) return false; const g = s.y0 - env.floorAt(s.x, s.z, s.y0 - 1.9); return Math.min(s.hw, s.hd) <= .21 && Math.max(s.hw, s.hd) >= .5 && Math.max(s.hw, s.hd) <= 1.55 && g > 2 && g < 3 && s.y1 - s.y0 > .7 })
  test('its houses\' doors: nobody jumps through the wall over them, and nothing stands in their way', () => {
    expect(over.length).toBeGreaterThan(40)
    const bad = []
    for (const s of over) {
      const x = s.hw > s.hd, y = env.floorAt(s.x, s.z, s.y0 - 1.9), r = trial({ x: s.x, z: s.z, ux: x ? 0 : 1, uz: x ? 1 : 0, half: Math.max(s.hw, s.hd), thick: Math.min(s.hw, s.hd) * 2, y, top: () => s.y0 - y }, oil(env))
      if (r.into > 0 || r.walked < 2) bad.push([s.x.toFixed(1), y.toFixed(1), s.z.toFixed(1), r.into.toFixed(2), r.walked])
    }
    expect(bad).toEqual([])
  }, 30000)
})

test('the data center\'s ways between its rooms', () => {
  const plan = planNow(), G = createGround(plan), bad = []
  for (const q of WAYS) {
    const [x0, x1, z0, z1] = q.box, x = q.axis === 'x', y = q.y ?? ROOMS[q.a].y
    // (from the room on either side)
    const place = { start: (px, py, pz, yaw) => { const low = x ? px < x0 : pz < z0, room = [q.a, q.b].find(id => { const b = ROOMS[id].box; return px > b[0] && px < b[1] && pz > b[2] && pz < b[3] }); return createWalker({ x: px, y: py, z: pz, yaw, room: room ?? (low ? q.a : q.b) }) }, step: (me, i) => stepWalk(plan, G, me, i, DT), eye: me => me.y + WALK.eye + me.lift }
    const r = trial({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, ux: x ? 1 : 0, uz: x ? 0 : 1, half: (x ? z1 - z0 : x1 - x0) / 2, thick: x ? x1 - x0 : z1 - z0, y, top: () => q.h }, place)
    if (r.into > 0) bad.push([q.a, q.b, r.into.toFixed(2)])
  }
  expect(bad).toEqual([])
}, 30000)

test('the simhall\'s ways between its rooms, into the corners of the arched ones too', () => {
  const env = createBathEnv(), bad = [], place = { start: (x, y, z, yaw) => createBather({ x, y, z, yaw, pitch: 0 }), step: (me, i) => stepBather(me, i, DT, env), eye: me => me.y + BATHER.eye + me.lift }
  let n = 0
  const go = (name, o, arch) => {
    const u = { u0: -o.half, u1: o.half, y0: 0, y1: o.h, arch }, r = trial({ ...o, top: s => archTop(u, s) }, place, { across: [-.8, -.5, 0, .5, .8].map(k => k * o.half) })
    n++; if (r.into > .02) bad.push([name, r.into.toFixed(2)])
  }
  for (const p of PORTALS) if (!p.see && !p.wet && floorAt((p.box[0] + p.box[1]) / 2, (p.box[2] + p.box[3]) / 2, p.y) === p.y) go(`${p.a} ${p.b}`, { x: (p.box[0] + p.box[1]) / 2, z: (p.box[2] + p.box[3]) / 2, ux: p.at === 'x' ? 1 : 0, uz: p.at === 'x' ? 0 : 1, half: p.w / 2, thick: p.hi - p.lo, y: p.y, h: p.h }, p.arch)
  const R = ROTUNDA
  for (let i = 0; i < R.n; i++) { const a = i / R.n * 2 * PI, d = R.r + R.thick / 2; go(`arcade ${i}`, { x: R.x + Math.cos(a) * d, z: R.z + Math.sin(a) * d, ux: Math.cos(a), uz: Math.sin(a), half: R.w / 2, thick: R.thick * .8, y: 0, h: R.h }, true) }
  expect(n).toBeGreaterThan(30); expect(bad).toEqual([])
}, 30000)

test('the garage\'s gable is not jumped through from the roof of the car before it', () => {
  const env = createHomeEnv(), g = HOME_LAYOUT.garage, c = HOME_LAYOUT.supra
  let into = -Infinity, inside = false
  for (let z = c.z - 2.4; z < c.z + 2; z += .1) for (const run of [false, true]) {
    const me = { x: c.x, y: env.floorAt(c.x, z, 1.5), z, yaw: 0, pitch: 0 }
    for (let t = 0; t < 1.6; t += DT) { stepHomeWalk(me, { f: 1, run, jump: true }, DT, env); inside ||= me.z < g.z1 - .3; if (me.z > g.z1 - .16 && me.z < g.z1) into = Math.max(into, me.y + HOME_WALKER.eye + (me.lift ?? 0) - g.h) }
  }
  expect(inside).toBe(true); expect(into).toBeLessThan(0)
})
