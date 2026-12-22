// Jumping and crouching on foot (src/world/legs.js), on the map, in the house and in the simhall, and the keys for them
import { expect, test } from 'bun:test'
import { createLegs, legsStep, LEGS } from '../src/world/legs.js'
import { createKeys } from '../src/world/keys.js'
import { createWalker, walkStep, WALKER, solidGrid } from '../src/world/walk.js'
import { createHomeEnv, HOME_SPAWN, stepHomeWalk } from '../src/world/homeplan.js'
import { BATHER, createBathEnv, createBather, floorAt, POOLS, stepBather } from '../src/world/bathplan.js'

const peak = fps => { const b = createLegs(); let top = 0; for (let t = 0; t < 2; t += 1 / fps) top = Math.max(top, legsStep(b, { jump: true }, 1 / fps)); return { top, b } }

test('a jump is as high at any frame rate, one a press, and lands', () => {
  const high = LEGS.jump ** 2 / 2 / LEGS.gravity
  for (const fps of [30, 60, 144]) { const { top, b } = peak(fps); expect(Math.abs(top - high)).toBeLessThan(.03); expect(b.up).toBe(false); expect(b.h).toBe(0) }
  const { b } = peak(60)
  legsStep(b, {}, 1 / 60); expect(legsStep(b, { jump: true }, 1 / 60)).toBeGreaterThan(0)
})

test('Space and C are for the legs only, and are let go of', () => {
  const keys = createKeys(), e = (code, o = {}) => ({ code, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...o })
  expect(keys.legs(e('KeyW'))).toBe(false)
  expect(keys.legs(e('KeyC', { ctrlKey: true }))).toBe(false)
  expect(keys.legs(e('Space'), true)).toBe(false)
  expect(keys.legs(e('Space'))).toBe(true); expect(keys.legs(e('KeyC'))).toBe(true)
  expect([keys.jump, keys.crouch, keys.active]).toEqual([true, true, false])
  keys.up(e('Space')); expect([keys.jump, keys.crouch]).toEqual([false, true])
  keys.clear(); expect(keys.crouch).toBe(false)
})

const flat = y => ({ solids: solidGrid([]), bounds: { x0: -99, x1: 99, z0: -99, z1: 99 }, surface: { at: typeof y === 'function' ? y : () => y }, water: () => false, level: -99 })
test('on the map: up and down again, slower and lower crouched, and steady over a kerb in the air', () => {
  const run = (input, env = flat(0), n = 60) => { const me = createWalker(0, 0, 0), ys = []; for (let i = 0; i < n; i++) { walkStep(me, { f: 1, s: 0, ...input }, 1 / 60, env); ys.push(me.eyeY) } return { me, ys } }
  const jump = run({ jump: true }, flat(0), 90)
  expect(Math.max(...jump.ys) - WALKER.eye).toBeGreaterThan(.4)
  expect(jump.me.eyeY).toBeCloseTo(WALKER.eye, 3)
  const low = run({ crouch: true }), up = run({})
  expect(low.me.eyeY).toBeLessThan(WALKER.eye - .45)
  expect(Math.abs(low.me.z)).toBeLessThan(Math.abs(up.me.z) * .65)
  const kerb = run({ jump: true }, flat((x, z) => z < -.6 ? .3 : 0), 60)
  for (let i = 1; i < 30; i++) expect(Math.abs(kerb.ys[i] - kerb.ys[i - 1])).toBeLessThan(.08)
})

test('in the house', () => {
  const env = createHomeEnv(), me = { ...HOME_SPAWN }; let top = 0
  for (let i = 0; i < 90; i++) { stepHomeWalk(me, { jump: i < 9 }, 1 / 60, env); top = Math.max(top, me.lift) }
  expect(top).toBeGreaterThan(.4); expect(me.lift).toBe(0)
  for (let i = 0; i < 60; i++) stepHomeWalk(me, { crouch: true }, 1 / 60, env)
  expect(me.lift).toBeLessThan(-.6)
})

test('in the simhall: C dives, the depth is kept, Space floats up', () => {
  const env = createBathEnv(), p = POOLS.find(p => p.id === 'tavling'), x = (p.bounds.x0 + p.bounds.x1) / 2, z = (p.bounds.z0 + p.bounds.z1) / 2
  const me = createBather({ x, z, y: floorAt(x, z, 0), yaw: 0, pitch: 0 }), go = (input, n = 60) => { for (let i = 0; i < n; i++) stepBather(me, input, 1 / 60, env); return me.y + BATHER.eye }
  const surface = go({}, 120)
  expect(me.swim).toBe(true); expect(me.under).toBe(false)
  const deep = go({ crouch: true }, 90)
  expect(me.under).toBe(true); expect(surface - deep).toBeGreaterThan(1)
  expect(Math.abs(go({}, 120) - go({}, 60))).toBeLessThan(.01); expect(me.under).toBe(true)
  expect(go({ jump: true }, 120)).toBeCloseTo(surface, 2); expect(me.under).toBe(false)
  // on dry floor: a jump
  const dry = createBather(); let top = 0
  for (let i = 0; i < 90; i++) { stepBather(dry, { jump: i < 5 }, 1 / 60, env); top = Math.max(top, dry.lift) }
  expect(top).toBeGreaterThan(.4); expect(dry.lift).toBe(0)
})
