// The side encounters and the builder on the short story route (lastswimmer.js).
import { expect, test } from 'bun:test'
import { lastSwimmer, gates, rings } from '../src/story/lastswimmer.js'
import { poolAt } from '../src/world/bath/bathplan.js'
import { freshStory, restoreStory } from '../src/story/state.js'

test('visiting only one room twice cannot advance the day', () => {
  const s = lastSwimmer(() => {})
  for (const id of ['hall', 'gron', 'hall', 'gron', 'hall']) s.visit(id)
  expect(s.phase).toBe(0)
  expect(s.next(a => a[0])).toBe('kanal')
  s.visit('kanal'); s.visit('hall')
  expect(s.phase).toBe(1)
  expect(s.tod).toBeGreaterThan(0)
})

test('the six optional challenges can be finished in the actual pools, including after a reload', () => {
  const s = lastSwimmer(() => {})
  function tick(x, z, under = false, dt = .1, sliding = false) {
    s.tick(dt, { x, z, under, pool: poolAt(x, z), wade: 1.4 }, {}, sliding)
  }
  s.visit('kanal')
  tick(0, -87); tick(21, -84); tick(45, -87)
  expect(s.keep().won).toEqual([])
  tick(0, -87)
  s.visit('gron')
  for (const [x, z] of rings) tick(x, z)
  expect(s.mask).toBe(0)
  tick(...rings[0], true)
  const k = s.keep()
  s.back('gron', null)
  s.back('gron', k)
  for (const [x, z] of rings.slice(1)) tick(x, z, true)
  s.visit('strom')
  for (const [x, z] of gates) tick(x, z)
  s.visit('manet')
  tick(84, 6, false, .1, true); tick(65, 10)
  s.visit('vinter'); tick(-30, -78, true)
  s.visit('dom')
  tick(-69, -45, false, 4); tick(-69, -45, true); tick(-69, -45, false, 2)
  expect(s.keep().won).not.toContain('dom')
  tick(-69, -45, false, 3)
  expect(s.keep().won).toEqual(['kanal', 'gron', 'strom', 'manet', 'vinter', 'dom'])
})

test('the reflection moves opposite you and cannot be drowned from a distance', () => {
  const s = lastSwimmer(() => {})
  s.back('hall', { phase: 3, met: 3 })
  const me = { x: 16, z: -45, under: true, pool: poolAt(16, -45) }
  s.tick(4, me, { crouch: true })
  expect(s.actor.x).toBe(26)
  expect(s.spot(me)).toBeUndefined()
  expect(s.done).toBe(false)
  expect(s.keep().met).toBe(2)
})

test('leaving after the ending stays in the journal on the next visit', () => {
  const S = freshStory()
  Object.assign(S.missions.simmaren, { begun: true, done: true })
  expect(restoreStory(JSON.parse(JSON.stringify(S))).missions.simmaren.done).toBe(true)
})
