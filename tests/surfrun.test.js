// The trial of a parkour with real momentum (src/story/surfrun.js, airmove.js, world/bath/surfcourse.js), played with the real solids.
import { expect, test } from 'bun:test'
import { createSurfRun, surfRecord } from '../src/story/surfrun.js'
import { MOVE, along, inAir, onGround } from '../src/story/airmove.js'
import { createBather } from '../src/world/bath/bathplan.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { RAMP, face, ramps, track } from '../src/world/bath/surfcourse.js'
import { play } from './surfbot.js'

const env = createBathEnv(), DT = 1 / 120
const setup = (record = {}, reduce = false) => { const me = createBather(), run = createSurfRun(record, () => {}, reduce); run.attach(me); return { me, run, record } }
const held = { f: 1, s: 0, jump: true }, idle = { f: 0, s: 0, jump: false }
const steps = ({ run }, n, input) => { const seen = []; for (let i = 0; i < n; i++) { const e = run.tick(DT, input, env); if (e) seen.push(e) } return seen }

test('turning with the strafe gains speed, forward alone only steers, and standing still on a tile loses it', () => {
  const speed = v => Math.hypot(v.x, v.z), go = (rate, f, s) => { const v = { x: 0, z: -6.4 }; let yaw = 0; for (let i = 0; i < 90; i++) { yaw -= s * rate * DT; inAir(v, f ? 1 : yaw, f, s, DT) } return v }
  expect(speed(go(2, 0, 1))).toBeGreaterThan(7.2)
  expect(speed(go(2, 0, -1))).toBeCloseTo(speed(go(2, 0, 1)))
  expect(speed(go(0, 0, 1))).toBeLessThan(speed(go(2, 0, 1)) - .5)
  const w = go(0, 1, 0)
  expect(speed(w)).toBeCloseTo(6.4)
  expect(Math.atan2(-w.x, -w.z)).toBeCloseTo(1, 1)
  const fast = { x: 0, z: -12 }; for (let i = 0; i < 60; i++) onGround(fast, 0, 1, 0, DT)
  expect(speed(fast)).toBeCloseTo(MOVE.run, 1)
  const into = { x: 3, y: -4, z: 0 }; along(into, 0, 1, 0)
  expect(into).toEqual({ x: 3, y: 0, z: 0 })
})

test('holding jump and forward, always facing the next tile, no longer finishes it', () => {
  const { run, me } = setup()
  for (let i = 0; i < 120 * 60; i++) { const t = run.pads[run.next]; me.yaw = Math.atan2(me.x - t.x, me.z - t.z); run.tick(DT, held, env) }
  expect(run.cleared).toBe(false)
  expect(run.misses).toBeGreaterThan(5)
})

test('the first room can be passed without strafing, the rooms after it ask for it', () => {
  const { run, me } = setup()
  play(run, me, env, { strafe: false, time: 30 })
  expect(run.pads[run.at].section.room).toBe('kanal')
  expect(run.cleared).toBe(false)
})

test('whoever strafes gets all the way, fast, over the ramps, and the run is kept', () => {
  const { run, me, record } = setup()
  let top = 0
  play(run, me, env, { rate: 1.8, time: 60, onStep: () => { top = Math.max(top, run.speed) } })
  expect(run.cleared).toBe(true)
  expect(top).toBeGreaterThan(16)
  expect(record.best).toBe(run.elapsed)
  expect(surfRecord(JSON.parse(JSON.stringify(record)))).toEqual(record)
  expect(surfRecord({ best: 'x', pace: 3 })).toEqual({ best: null, pace: null })
})

test('a tile gives way under whoever stays, a green one does not, and it is back for the next try', () => {
  const g = setup(), { run, me } = g
  steps(g, 1, { ...held, jump: false }); steps(g, 120 * 3, idle)
  expect(run.on).toBe(0)
  const p = run.pads[1]
  Object.assign(me, { x: p.x, y: p.y + 1, z: p.z }); run.velocity.y = 0
  // (off the start: let go over the tile)
  steps(g, 1, { ...idle, jump: true }); Object.assign(run.velocity, { x: 0, y: 0, z: 0 }); Object.assign(me, { x: p.x, y: p.y + .5, z: p.z })
  steps(g, 60, idle)
  expect(run.on).toBe(1)
  const seen = steps(g, 150, idle)
  expect(seen).toContain('splash')
  steps(g, 60, idle)
  expect([run.on, run.at, run.misses, run.pads[1].used]).toEqual([0, 0, 1, 0])
})

test('tiles can be skipped for a shortcut, a green one cannot', () => {
  const g = setup(), { run, me } = g, drop = i => { const p = run.pads[i]; steps(g, 1, { ...idle, jump: true }); Object.assign(run.velocity, { x: 0, y: -1, z: 0 }); Object.assign(me, { x: p.x, y: p.y + .1, z: p.z }); steps(g, 8, idle) }
  drop(3)
  expect([run.at, run.skipped, run.reward]).toEqual([3, 2, 'Genväg!'])
  const gate = track.findIndex(p => p.kind === '+')
  // (the search is among the tiles just ahead)
  drop(9)
  drop(gate + 1)
  expect(run.at).toBe(9)
  expect(run.hint).toBe('Du missade en grön platta')
})

test('a ramp holds whoever presses into it, and lets go of whoever does not', () => {
  const r = ramps[0], o = {}, p = r.pts[20], from = (side, s, n = 90) => {
    const g = setup(), { run, me } = g
    steps(g, 1, held)
    Object.assign(me, { x: p.x - p.tz * side * 1.5, z: p.z + p.tx * side * 1.5 }); expect(face(r, me.x, me.z, o)).toBe(true); expect(o.side).toBe(side)
    me.y = o.y; me.yaw = Math.atan2(-p.tx, -p.tz); Object.assign(run.velocity, { x: p.tx * 14, y: 0, z: p.tz * 14 })
    for (let i = 0; i < n; i++) run.tick(DT, { f: 0, s, jump: false }, env)
    return run
  }
  for (const side of [1, -1]) { const run = from(side, -side); expect(run.ride).toBe('surf'); expect(run.speed).toBeGreaterThan(13) }
  expect(from(1, 0, 115).ride).toBe(null)
  // too steep to stand on, and its two faces lean away from each other
  expect(1 / Math.hypot(1, RAMP.slope)).toBeLessThan(.7)
})

test('a run is taken up again from its green tile after a reload, and nonsense starts it anew', () => {
  const { run } = setup(), gate = track.findIndex(p => p.kind === '+')
  run.back({ version: 2, checkpoint: gate, elapsed: 12, misses: 2 })
  expect(run.keep()).toEqual({ version: 2, checkpoint: gate, elapsed: 12, misses: 2 })
  for (const k of [null, { version: 1, checkpoint: gate, elapsed: 3 }, { version: 2, checkpoint: 3, elapsed: 3 }, { version: 2 }]) { run.restart(); run.back(k); expect(run.keep().checkpoint).toBe(0) }
})
