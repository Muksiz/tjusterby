// Play the continuous course with the real collision grid using only yaw, forward and jump.
import { expect, test } from 'bun:test'
import { createParkour } from '../src/story/parkour.js'
import { sections, track, PASSAGE, SCALE } from '../src/world/bath/courses.js'
import { createBather, ROOM_IDS, ROOMS } from '../src/world/bath/bathplan.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { freshStory, restoreStory } from '../src/story/state.js'

const env = createBathEnv()
const forward = { jump: true, f: 1, s: 0 }, brake = { ...forward, f: 0 }, idle = { ...brake, jump: false }
function setup(record = {}, reduce = false) {
  const me = createBather(), saves = []
  const race = createParkour(record, () => saves.push(race.at), reduce)
  race.attach(me)
  return { me, race, saves, record }
}

function run({ me, race }, fps, until = track.length - 1) {
  for (let i = 0; i < fps * 2 * (until + 1) && race.at < until; i++) {
    const t = race.pads[race.at + 1], d = Math.hypot(me.x - t.cx, me.z - t.cz)
    if (d > .15) me.yaw = Math.atan2(me.x - t.cx, me.z - t.cz)
    const event = race.tick(1 / fps, d <= .18 ? brake : forward, env)
    if (event === 'splash') throw new Error(`${race.section.room} hop ${race.at + 1} at ${me.x}, ${me.y}, ${me.z}`)
  }
  expect(race.at).toBe(until)
}

test('one continuous line through every room with matching passage ends', () => {
  expect(sections.map(s => s.room).sort()).toEqual([...ROOM_IDS].sort())
  for (const [i,r] of sections.entries()) {
    if (!i) continue
    const a = sections[i-1]
    expect(a.dz + a.exit).toBeCloseTo(r.dz + r.entry)
    expect(ROOMS[a.room].box[1] + a.dx + PASSAGE).toBeCloseTo(ROOMS[r.room].box[0] + r.dx)
    expect(track[r.first].x - track[r.first-1].x).toBeCloseTo(PASSAGE * SCALE / 3)
  }
  expect(track.filter(p => p.kind === 'finish')).toEqual([track.at(-1)])
})

for (const [fps, reduce] of [[30, false], [60, true], [120, false]]) {
  test(`one chain from start to finish at ${fps} fps, reduced motion ${reduce}`, () => {
    const g = setup({}, reduce), { race, record } = g
    run(g, fps)
    expect(race.cleared).toBe(true)
    expect(race.chain).toBe(track.length - 1)
    expect(record.best).toBe(race.elapsed)
    expect(record.done).toBe(true)
    const copy = setup(record)
    copy.race.back(race.keep())
    expect(copy.race.cleared).toBe(true)
    expect(copy.race.at).toBe(track.length - 1)
  })
}

test('every checkpoint supports a fresh takeoff and a run to the next checkpoint', () => {
  const g = setup()
  const stops = track.flatMap((p,i) => p.kind === '+' || p.kind === 'finish' ? [i] : [])
  for (const elapsed of [60, 61.5]) for (const [i, checkpoint] of stops.entries()) {
    if (i === stops.length - 1) break
    g.race.back({ version: 1, checkpoint, elapsed })
    expect(g.race.at).toBe(checkpoint)
    run(g, 60, stops[i + 1])
  }
})

test('missing across a doorway returns to the last checkpoint without resetting the clock', () => {
  const g = setup(), { race, me } = g
  race.tick(.2, idle, env)
  expect(race.elapsed).toBe(0)
  run(g, 60, sections[1].first)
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

test('old room results never become full-run times and invalid checkpoints cannot skip ahead', () => {
  const S = freshStory(), m = S.missions.simmaren
  m.times = { gron: 3, kanal: 8 }
  m.done = true
  const restore = () => restoreStory(JSON.parse(JSON.stringify(S))).missions.simmaren
  const g = setup(restore())
  g.race.back({ index: 32, cleared: true })
  g.race.back({ version: 1, checkpoint: 2, cleared: true })
  expect(g.race.at).toBe(0)
  expect(g.record.done).toBe(false)
  expect(g.record.best).toBeNull()
  m.best = 987
  expect(restore().best).toBe(987)
  expect(restore().done).toBe(true)
})

test('holding jump and forward clears the opening straight and saves progress between visits', () => {
  const S = freshStory(), { race } = setup(S.missions.simmaren)
  for (let i = 0; i < 720 && race.index === 0; i++) race.tick(1 / 60, forward, env)
  expect(race.index).toBe(1)
  expect(race.keep().misses).toBe(0)
  const record = restoreStory(JSON.parse(JSON.stringify(S))).missions.simmaren
  const next = setup(record).race
  expect(next.at).toBe(race.keep().checkpoint)
  expect(next.elapsed).toBeGreaterThan(0)
  next.restart()
  expect(setup(record).race.at).toBe(0)
})
