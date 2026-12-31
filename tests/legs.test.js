// Jumping and crouching on foot (src/world/legs.js), on the map, in the house and in the simhall, and the keys for them
import { expect, test } from 'bun:test'
import { createLegs, legsStep, legsPace, legsFloor, LEGS, HOP } from '../src/world/legs.js'
import { createKeys } from '../src/world/keys.js'
import { createWalker, walkStep, WALKER, solidGrid } from '../src/world/walk.js'
import { createHomeEnv, HOME_SPAWN, stepHomeWalk } from '../src/world/home/homeplan.js'
import { BATHER, floorAt, POOLS } from '../src/world/bath/bathplan.js'
import { createBather, stepBather } from './bathwalker.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'

const peak = fps => { const b = createLegs(); let top = 0; for (let i = 0; i < fps * 2; i++) top = Math.max(top, legsStep(b, { jump: i === 0 }, 1 / fps)); return { top, b } }

test('a jump is as high at any frame rate and lands once jump is released', () => {
  const high = LEGS.jump ** 2 / 2 / LEGS.gravity
  for (const fps of [30, 60, 144]) { const { top, b } = peak(fps); expect(Math.abs(top - high)).toBeLessThan(.03); expect(b.up).toBe(false); expect(b.h).toBe(0) }
  const { b } = peak(60)
  expect(legsStep(b, { jump: true }, 1 / 60)).toBeGreaterThan(0)
})

test('holding jump in place lands and automatically jumps again without gaining speed', () => {
  const high = LEGS.jump ** 2 / 2 / LEGS.gravity
  for (const fps of [30, 60, 144]) {
    const b = createLegs()
    let top = 0, lands = 0, hops = 0, wasUp = false
    for (let i = 0; i < fps * 2; i++) {
      top = Math.max(top, legsStep(b, { jump: true }, 1 / fps))
      if (b.up && !wasUp) hops++
      if (b.landed) lands++
      wasUp = b.up
      expect(legsPace(b)).toBe(1)
    }
    expect(Math.abs(top - high)).toBeLessThan(.03)
    expect(lands).toBeGreaterThanOrEqual(2)
    expect(hops).toBeGreaterThanOrEqual(3)
    // Releasing jump mid-hop finishes that jump and stays grounded
    for (let i = 0; i < fps * 2; i++) legsStep(b, { jump: false }, 1 / fps)
    expect(b.up).toBe(false); expect(b.h).toBe(0)
  }
})

test('bunnyhopping: chained jumps while moving gain a slight, capped speedup at any frame rate, which fades on the ground', () => {
  for (const fps of [30, 60, 144]) {
    const b = createLegs(), dt = 1 / fps
    let hops = 0, wasUp = false, top = 1
    for (let i = 0; i < fps * 8; i++) {
      legsStep(b, { jump: true, f: 1 }, dt)
      if (b.up && !wasUp) hops++
      wasUp = b.up
      top = Math.max(top, legsPace(b))
    }
    expect(hops).toBeGreaterThan(HOP.max / HOP.step + 1)
    expect(top).toBeCloseTo(1 + HOP.max, 5)
    // the bonus holds in the air, then fades once grounded past the chain window
    while (b.up) legsStep(b, { f: 1 }, dt)
    expect(legsPace(b)).toBeCloseTo(1 + HOP.max, 5)
    for (let i = 0; i < fps * 2; i++) legsStep(b, { f: 1 }, dt)
    expect(legsPace(b)).toBe(1)
  }
  // the first jump from a standstill gains nothing; a late hop (after the window) does not chain
  const b = createLegs()
  legsStep(b, { jump: true, f: 1 }, 1 / 60)
  expect(b.hop).toBe(0)
  while (b.up) legsStep(b, { f: 1 }, 1 / 60)
  for (let i = 0; i < 20; i++) legsStep(b, { f: 1 }, 1 / 60)
  legsStep(b, { jump: true, f: 1 }, 1 / 60)
  expect(b.hop).toBe(0)
  // a timed tap shortly after landing chains as well as holding, also when a slope ends the jump (legsFloor)
  legsFloor(b, 10)
  expect(b.landed).toBe(true)
  for (let i = 0; i < 5; i++) legsStep(b, { f: 1 }, 1 / 60)
  legsStep(b, { jump: true, s: -1 }, 1 / 60)
  expect(b.hop).toBeCloseTo(HOP.step, 6)
})

test('bunnyhopping on the map is faster than running, but only slightly', () => {
  const env = { ...flat(0), bounds: { x0: -999, x1: 999, z0: -999, z1: 999 } }
  const go = jump => { const me = createWalker(0, 0, 0); for (let i = 0; i < 60 * 10; i++) walkStep(me, { f: 1, s: 0, run: true, jump }, 1 / 60, env); return -me.z }
  const run = go(false), hop = go(true)
  expect(run).toBeCloseTo(WALKER.run * 10, 0)
  expect(hop).toBeGreaterThan(run * 1.1)
  expect(hop).toBeLessThan(run * (1 + HOP.max) + .01)
})

test('Source-style crouch jump: tucks feet up by low at any frame rate, keeps air speed, and cannot be spammed', () => {
  const standPeak = LEGS.jump ** 2 / 2 / LEGS.gravity
  // Simultaneous jump + crouch (or crouch mid-air) lifts feet to ~standPeak + low and keeps takeoff pace in the air
  for (const fps of [30, 60, 144]) {
    const b = createLegs()
    let maxFeet = 0, minAirPace = 1
    for (let i = 0; i < fps * 2; i++) {
      legsStep(b, { jump: i === 0, crouch: true }, 1 / fps)
      if (b.up) { maxFeet = Math.max(maxFeet, b.h); minAirPace = Math.min(minAirPace, legsPace(b)) }
    }
    expect(Math.abs(maxFeet - (standPeak + LEGS.low))).toBeLessThan(.04)
    expect(minAirPace).toBe(1)
    expect(b.up).toBe(false)
    expect(legsPace(b)).toBeCloseTo(LEGS.slow, 2)
  }
  // Mid-air crouch (Space, then C after 0.1 s) tucks feet up cleanly; releasing C extends legs back down
  const b = createLegs()
  let maxFeet = 0
  for (let i = 0; i < 120; i++) {
    const t = i / 60
    legsStep(b, { jump: i === 0, crouch: t >= .08 && t < .5 }, 1 / 60)
    maxFeet = Math.max(maxFeet, b.h)
  }
  expect(maxFeet).toBeGreaterThan(standPeak + LEGS.low * .9)
  expect(b.up).toBe(false); expect(b.duck).toBeLessThan(.05)
  // Spamming C rapidly in mid-air never gains extra altitude beyond standPeak + low
  const spam = createLegs(); let spamMax = 0
  for (let i = 0; i < 120; i++) {
    legsStep(spam, { jump: i === 0, crouch: i % 2 === 0 }, 1 / 60)
    spamMax = Math.max(spamMax, spam.h)
  }
  expect(spamMax).toBeLessThanOrEqual(standPeak + LEGS.low + .02)
  expect(spam.up).toBe(false)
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
test('on the map: up and down again, slower and lower crouched, steady over a kerb, and crouch-jumping clears a higher ledge', () => {
  const run = (input, env = flat(0), n = 60) => { const me = createWalker(0, 0, 0), ys = []; for (let i = 0; i < n; i++) { walkStep(me, { f: 1, s: 0, ...(typeof input === 'function' ? input(i) : input) }, 1 / 60, env); ys.push(me.eyeY) } return { me, ys } }
  const jump = run(i => ({ jump: i === 0 }), flat(0), 90)
  expect(Math.max(...jump.ys) - WALKER.eye).toBeGreaterThan(.4)
  expect(jump.me.eyeY).toBeCloseTo(WALKER.eye, 3)
  const hop = run({ jump: true }, flat(0), 150), walk = run({}, flat(0), 150)
  let hopLands = 0
  { const m = createWalker(0, 0, 0); for (let i = 0; i < 150; i++) { walkStep(m, { f: 1, s: 0, jump: true }, 1 / 60, flat(0)); if (m.legs.landed) hopLands++ } }
  expect(hopLands).toBeGreaterThanOrEqual(2)
  expect(hop.me.z).toBeLessThan(walk.me.z)
  expect(hop.me.z).toBeGreaterThan(walk.me.z * (1 + HOP.max))
  const low = run({ crouch: true }), up = run({})
  expect(low.me.eyeY).toBeLessThan(WALKER.eye - .45)
  expect(Math.abs(low.me.z)).toBeLessThan(Math.abs(up.me.z) * .65)
  const kerb = run({ jump: true }, flat((x, z) => z < -.6 ? .3 : 0), 60)
  for (let i = 1; i < 30; i++) expect(Math.abs(kerb.ys[i] - kerb.ys[i - 1])).toBeLessThan(.08)
  // A 1.0-unit ledge blocks walking and a normal standing jump, but a crouch-jump clears it and lands cleanly on top
  const ledge = flat((x, z) => z < -.7 ? 1.0 : 0)
  expect(run({}, ledge, 60).me.y).toBe(0)
  expect(run(i => ({ jump: i === 5 }), ledge, 90).me.y).toBe(0)
  const cj = run(i => ({ jump: i === 5, crouch: i >= 5 && i < 55 }), ledge, 110)
  expect(cj.me.y).toBe(1.0)
  expect(cj.me.eyeY).toBeCloseTo(1.0 + WALKER.eye, 1)
  // A sheer 2.5-unit cliff still blocks even a crouch-jump
  const cliff = flat((x, z) => z < -.7 ? 2.5 : 0)
  expect(run(i => ({ jump: i === 5, crouch: i >= 5 }), cliff, 90).me.y).toBe(0)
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
  // on dry floor: a jump, and crouch-jumping tucks feet higher than a standing jump
  const dry = createBather(); let top = 0
  for (let i = 0; i < 90; i++) { stepBather(dry, { jump: i < 5 }, 1 / 60, env); top = Math.max(top, dry.lift) }
  expect(top).toBeGreaterThan(.4); expect(dry.lift).toBe(0)
  const cj = createBather(); let feetTop = 0
  for (let i = 0; i < 90; i++) { stepBather(cj, { jump: i === 0, crouch: i < 45 }, 1 / 60, env); feetTop = Math.max(feetTop, cj.legs.h) }
  expect(feetTop).toBeGreaterThan(top + LEGS.low * .85)
})
