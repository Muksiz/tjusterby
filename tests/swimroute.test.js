// The same bather walks on through shifted doors. Check both the joint and the actual movement in bathplan.js.
import { expect, test } from 'bun:test'
import { createSwimRoute } from '../src/story/swimroute.js'
import { PORTALS, ROOM_IDS, UP, TOP, createBather, stepBather, roomAt } from '../src/world/bath/bathplan.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { mulberry } from './swimrnd.js'

const env = createBathEnv(), dt = 1 / 60
const mid = p => (p.lo + p.hi) / 2
function atDoor(p, room, distance, u = 0) {
  const high = p.high === room, d = high ? p.hi + distance : p.lo - distance
  return { x: p.at === 'x' ? d : p.c + u, z: p.at === 'x' ? p.c + u : d, y: p.y, yaw: (p.at === 'x' ? -Math.PI / 2 : Math.PI) + (high ? Math.PI : 0), pitch: -.08 }
}
const exits = room => PORTALS.filter(p => !p.see && !p.wet && [p.low, p.high].includes(room))
function setup(seed, side = 'h') {
  const route = createSwimRoute(mulberry(seed)), walker = createBather({ x: side === 'h' ? -42.5 : -14, z: 1, y: UP, yaw: 0, pitch: 0 })
  const me = route.local(walker)
  const walk = route.walking({ ...env }, me)
  function step(input) {
    route.approach(me, dt)
    stepBather(me, input, dt, walk)
    route.walked(me)
  }
  for (let i = 0; i < 50; i++) step({ f: 1 })
  expect(route.room).toBe('hall')
  return { route, walker, me, step }
}
function approach(g, p) {
  const { me, route } = g
  Object.assign(me, createBather(atDoor(p, route.room, 1.4)))
  for (let i = 0; i < 40; i++) route.approach(me, dt)
  expect(route.link.p.i).toBe(p.i)
  expect(route.link.open).toBe(1)
  return route.link
}

test('every main hall exit reveals its new neighbour before crossing, including both locker routes', () => {
  for (const p of exits('hall')) {
    const g = setup(15 + p.i), link = approach(g, p)
    expect([p.high, p.low]).not.toContain(link.id)
    const { walker, me, route, step } = g, yaw = walker.yaw, y = walker.y, legs = me.legs
    for (let i = 0; i < 75 && route.room === 'hall'; i++) {
      const x = walker.x, z = walker.z
      step({ f: 1 })
      expect(Math.hypot(walker.x - x, walker.z - z), String(p.i)).toBeLessThan(.061)
      expect(walker.yaw).toBe(yaw)
      expect(walker.y).toBeCloseTo(y, 6)
    }
    expect(route.room).toBe(link.id)
    expect(me.legs).toBe(legs)
    expect(me.pitch).toBe(-.08)
    expect(route.link.id).toBe('hall')
    for (let i = 0; i < 10; i++) step({ f: -1 })
    expect(route.room).toBe('hall')
  }
})

test('the width, heading and floor agree on both sides, even stepping sideways or walking backwards', () => {
  for (let seed = 0; seed < 80; seed++) {
    const g = setup(seed), { route, me, walker } = g, p = exits('hall')[seed % exits('hall').length]
    const { id, q } = approach(g, p)
    Object.assign(me, atDoor(p, 'hall', -(p.hi - p.lo) / 2 - .04, .18))
    me.yaw += seed * .1
    const before = [walker.x, walker.y, walker.z, walker.yaw], light = route.daylight(me)
    route.walked(me)
    expect(route.room).toBe(id)
    expect([walker.x, walker.y, walker.z, walker.yaw]).toEqual(before)
    expect(route.daylight(me)).toBeCloseTo(light)
    expect(me.y).toBeCloseTo(q.y)
    expect(Math.abs((q.at === 'x' ? me.x : me.z) - mid(q))).toBeCloseTo(.04)
    expect(Math.abs((q.at === 'x' ? me.z : me.x) - q.c)).toBeCloseTo(.18)
  }
})

test('a settings reload keeps the door open onto the same room', () => {
  const g = setup(7)
  approach(g, exits('hall')[4])
  const copy = createSwimRoute(mulberry(8))
  copy.back(JSON.parse(JSON.stringify(g.route.keep())))
  expect(copy.keep()).toEqual(g.route.keep())
  expect(copy.goal).toBe(g.route.goal)
})

for (const side of ['d', 'h']) test(side + ': real footsteps through the thresholds cover the whole hall in several loops', () => {
  const g = setup(18, side), { route, me, step } = g, visited = new Set(['aula', 'gang', 'hall'])
  let last, returns = 0
  for (let i = 0; i < 70 && route.room; i++) {
    const from = route.room
    if (from === 'spiral') { route.walked({ x: 69, y: TOP, z: -30 }); visited.add('lykta') }
    if (from === 'neon') { route.walked({ x: 20, y: -1.1, z: 25 }); visited.add('rosa') }
    const p = from === 'hall' ? exits(from).find(p => visited.size === ROOM_IDS.length ? !p.y : p.high === side + 'Dusch') : exits(from)[0]
    const { id, q } = approach(g, p)
    for (let n = 0; n < 180 && route.room === from; n++) step({ f: 1, run: true })
    expect(route.room, from + ' to ' + id).toBe(id)
    if (id === 'hall') {
      expect(q.i).not.toBe(last); last = q.i; returns++
    } else if (id !== 'aula') expect(visited.has(id), id).toBe(false)
    visited.add(id)
    for (let n = 0; n < 100 && roomAt(me.x, me.z, me.y + .6)?.id !== id; n++) step({ f: 1 })
    expect(roomAt(me.x, me.z, me.y + .6)?.id, from + ' through ' + q.i).toBe(id)
    if (id === 'aula') for (let n = 0; n < 20; n++) step({ f: 1 })
  }
  expect(visited.size).toBe(ROOM_IDS.length)
  expect(returns).toBeGreaterThan(2)
  expect(route.room).toBeNull()
})

test('after clearing a one-door sauna, the same door opens onto a fresh room', () => {
  const g = setup(26), { route, me, step } = g
  route.back({ ...route.keep(), link: null, unseen: ['hBastu', 'dBastu'] })
  const { id, q } = approach(g, exits('hall')[0])
  for (let i = 0; i < 80 && route.room === 'hall'; i++) step({ f: 1 })
  expect(route.room).toBe(id)
  const open = route.link
  for (let i = 0; i < 30; i++) step({ f: 1 })
  expect(roomAt(me.x, me.z, me.y)?.id).toBe(id)
  for (let i = 0; i < 40; i++) step({})
  expect(route.link.p).toBe(q)
  expect(route.link.id).not.toBe(open.id)
  expect(route.link.id).not.toBe(id)
})

test('the spiral landing and inner pool require taking their real connections', () => {
  const { route } = setup(4)
  route.back({ ...route.keep(), here: 'spiral', link: null })
  route.walked({ x: 63, y: TOP - .4, z: -30 })
  expect(route.keep().unseen).toContain('lykta')
  route.walked({ x: 69, y: TOP, z: -30 })
  expect(route.keep().unseen).not.toContain('lykta')
  expect(route.room).toBe('spiral')
  route.back({ ...route.keep(), here: 'neon' })
  route.walked({ x: 20, y: -1.1, z: 23.8 })
  expect(route.keep().unseen).toContain('rosa')
  route.walked({ x: 20, y: -1.1, z: 25 })
  expect(route.keep().unseen).not.toContain('rosa')
  expect(route.room).toBe('neon')
})
