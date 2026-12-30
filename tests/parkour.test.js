// Play through every simhall time trial with the real collision grid, steering with just yaw, forward and jump.
import { expect, test } from 'bun:test'
import { createParkour } from '../src/story/parkour.js'
import { courses } from '../src/world/bath/courses.js'
import { createBather, ROOM_IDS, roomAt } from '../src/world/bath/bathplan.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { freshStory, restoreStory } from '../src/story/state.js'

const env = createBathEnv()
const forward = { jump: true, f: 1, s: 0 }, idle = { jump: false, f: 0, s: 0 }
function setup(record = {}, reduce = false) {
  const me = createBather(), saves = []
  const race = createParkour(record, () => saves.push(race.course.room), reduce)
  race.attach(me)
  return { me, race, saves, record }
}

function run({ me, race }, fps, steer = true) {
  for (let i = 0; i < fps * 24 && !race.cleared; i++) {
    let input = forward
    if (steer) {
      const t = race.pads[race.at + 1], d = Math.hypot(me.x - t.cx, me.z - t.cz)
      if (d > .15) me.yaw = Math.atan2(me.x - t.cx, me.z - t.cz)
      if (d <= .18) input = { ...forward, f: 0 }
    }
    const event = race.tick(1 / fps, input, env)
    if (event === 'splash' || me.y + 1.65 > env.ceilingAt(me.x, me.z, me.y) || roomAt(me.x, me.z, me.y + .5)?.id !== race.course.room) {
      throw new Error(`${race.course.room} hop ${race.at + 1} at ${me.x}, ${me.y}, ${me.z}`)
    }
  }
  expect(race.cleared, race.course.room).toBe(true)
}

for (const [fps, reduce] of [[30, false], [60, true], [120, false]]) {
  test(`every room and every checkpoint can be cleared at ${fps} fps, reduced motion ${reduce}`, () => {
    const g = setup({}, reduce), { race, saves, record } = g
    for (let i = 0; i < courses.length; i++) {
      expect(race.index).toBe(i)
      run(g, fps, i >= 2)
      expect(race.chain).toBe(race.pads.length - 1)
      expect(record.times[race.course.room]).toBe(race.elapsed)
      expect(race.advance()).toBe(i === courses.length - 1)
    }
    expect(saves.sort()).toEqual([...ROOM_IDS].sort())
    expect(record.done).toBe(true)
    for (const [index, course] of courses.entries()) {
      for (const [checkpoint, pad] of course.pads.entries()) {
        if (pad.kind !== '+') continue
        race.back({ index, checkpoint, elapsed: 60 })
        expect(race.at).toBe(checkpoint)
        run(g, fps)
        expect(record.times[course.room]).toBeLessThan(60)
      }
    }
  })
}

test('missing a hop breaks the chain and resets at the last green pad with the clock still running', () => {
  const g = setup(), { race, me } = g
  race.tick(.2, idle, env)
  expect(race.elapsed).toBe(0)
  race.choose(1)
  expect(race.index).toBe(0)
  run(g, 60, false)
  race.advance()
  for (let i = 0; i < 240 && !race.keep().checkpoint; i++) race.tick(1 / 60, forward, env)
  const before = race.keep()
  expect(before.checkpoint).toBeGreaterThan(0)
  me.yaw += Math.PI / 2
  for (let i = 0; i < 90; i++) race.tick(1 / 60, i < 36 ? forward : idle, env)
  expect(race.keep().misses).toBe(1)
  expect(race.chain).toBe(0)
  expect(race.at).toBe(before.checkpoint)
  expect(race.elapsed).toBeGreaterThan(before.elapsed)
  const copy = setup(g.record)
  copy.race.back(JSON.parse(JSON.stringify(race.keep())))
  expect(copy.race.keep()).toEqual(race.keep())
  race.restart()
  expect(race.at).toBe(0)
  expect(race.elapsed).toBe(0)
})

test('only completed runs unlock the next course and bad saves cannot skip ahead', () => {
  const S = freshStory(), g = setup(S.missions.simmaren)
  g.race.back({ index: 32, cleared: true })
  expect(g.race.index).toBe(0)
  run(g, 60)
  Object.assign(g.record.times, { kanal: -2, bogus: 5, dom: '0' })
  const copy = restoreStory(JSON.parse(JSON.stringify(S))).missions.simmaren
  expect(Object.keys(copy.times)).toEqual([g.race.course.room])
  expect(setup(copy).race.index).toBe(1)
})
