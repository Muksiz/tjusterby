// Play the continuous course with the real collision grid using only yaw, forward and jump.
import { describe, expect, test } from 'bun:test'
import { createParkour } from '../src/story/parkour.js'
import { sections, track, PASSAGE, SCALE } from '../src/world/bath/courses.js'
import { createBather, ROOM_IDS, ROOMS } from '../src/world/bath/bathplan.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { freshStory, newGamePlus, payRun, restoreStory } from '../src/story/state.js'
import { DONATION, collect, fresh, prize, restore } from '../src/tycoon/game.js'
import { eur } from '../src/tycoon/euro.js'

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

// Begin at the last green gate, then approach an obstacle with normal movement.
function approach(index, reduce = false) {
  const g = setup({}, reduce)
  let checkpoint = index
  while (checkpoint && track[checkpoint].kind !== '+') checkpoint--
  if (checkpoint) g.race.back({ version: 1, elapsed: 10, checkpoint })
  run(g, 120, index)
  g.me.yaw = track[index].yaw
  return g
}
const first = move => track.findIndex(p => p.move === move)
function steps(g, ticks, input = forward) {
  let sound
  for (let i = 0; i < ticks; i++) sound = g.race.tick(1/120, input, env) || sound
  return sound
}

test('every obstacle stays on the single numbered course and every green gate is dry', () => {
  const seen = new Set()
  for (const [i, p] of track.entries()) {
    if (p.kind === '+') expect(p.y).toBeGreaterThan(.1)
    if (!p.move) continue
    seen.add(p.move)
    expect(track[i+1].section).toBe(p.section)
    expect(p.kind === '+' || p.kind === '.').toBe(true)
  }
  expect([...seen].sort()).toEqual(['current','ice','kick','rail','rope','skim','slide','surf','vault','wall'])
})

test('coasting off an edge gives a short second chance and a tapped jump survives a frame', () => {
  const g = setup(), walk = { ...forward, jump: false }
  while (g.me.x <= track[0].x + track[0].d/2 + .12) steps(g, 1, walk)
  steps(g, 5, walk)
  g.race.tap()
  steps(g, 1, walk)
  expect(g.me.legs.up).toBe(true)
  run(g, 120, 1)
  const late = setup()
  expect(steps(late, 50, walk)).toBe('splash')
})

test('a jump tapped just before touchdown launches again, an old tap expires', () => {
  for (const early of [false, true]) {
    const g = setup(), walk = { ...forward, jump: false }
    steps(g, 1)
    if (early) g.race.tap()
    steps(g, 68, walk)
    if (!early) g.race.tap()
    steps(g, 11, walk)
    expect(g.race.at).toBe(1)
    expect(g.me.legs.up).toBe(!early)
  }
})

test('flumes convert a drop into speed, with a higher and slower line up the bank', () => {
  const a = approach(first('surf')), b = approach(first('surf'))
  steps(a, 27)
  steps(b, 27, { ...forward, s: .6 })
  expect(a.race.ride).toBe('surf')
  expect(a.me.y).toBeLessThan(track[a.race.at].y)
  expect(b.me.y).toBeGreaterThan(a.me.y)
  expect(a.race.speed).toBeGreaterThan(b.race.speed)
  expect(b.race.roll).not.toBe(0)
})

test('a runner can lose a rail, swing on a rope and release early, or vault without jumping', () => {
  const rail = approach(first('rail'))
  expect(steps(rail, 39, { ...forward, s: 1 })).toBe('splash')
  const rope = approach(first('rope'))
  steps(rope, 2)
  expect(rope.race.ride).toBe('rope')
  expect(steps(rope, 1, { ...forward, jump: false })).toBe('splash')
  const vault = approach(first('vault'))
  steps(vault, 2, { ...forward, jump: false })
  expect(vault.me.legs.up).toBe(true)
})

test('sliding under a bar is faster and reduced motion removes roll, lens and bob', () => {
  for (const type of ['wall','slide','current','ice']) {
    const g = approach(first(type), true)
    steps(g, 20)
    expect(g.race.ride).toBe(type)
    expect([g.race.roll, g.race.lower, g.race.lens]).toEqual([0,0,0])
  }
  const a = approach(first('slide')), b = approach(first('slide'))
  steps(a, 24)
  steps(b, 24, { ...forward, slide: true })
  expect(b.race.lower).toBeGreaterThan(.5)
  expect(b.race.speed).toBeGreaterThan(a.race.speed)
})

test('loading a diving board changes the launch arc', () => {
  const i = track.findIndex(p => p.kind === '^')
  const a = approach(i), b = approach(i)
  steps(b, 21, { ...forward, slide: true })
  expect(b.me.y).toBeLessThan(track[i].y)
  steps(a, 44); steps(b, 44)
  expect(b.me.y).toBeGreaterThan(a.me.y + .2)
})

test('a personal best replays across visits, compares gates and survives a slower finish', () => {
  const s = freshStory(), g = setup(s.missions.simmaren)
  run(g, 60)
  const restored = restoreStory(JSON.parse(JSON.stringify(s))).missions.simmaren
  expect(restored.pace.splits.length).toBeGreaterThan(90)
  expect(restored.pace.path.length).toBeGreaterThan(8000)
  const best = restored.pace, copy = setup(restored)
  steps(copy, 60, brake)
  expect(copy.race.ghost).toBeTruthy()
  run(copy, 60, 9)
  expect(copy.race.split).toBeGreaterThan(0)
  const resumed = setup(restoreStory(JSON.parse(JSON.stringify({ ...s, missions: { simmaren: restored } }))).missions.simmaren)
  expect(resumed.race.keep()).toEqual(copy.race.keep())
  run(copy, 60)
  expect(restored.pace).toBe(best)
  copy.race.restart()
  expect(copy.race.ghost).toBeNull()
  restored.pace.path[0] = NaN
  expect(restoreStory({ ...s, missions: { simmaren: restored } }).missions.simmaren.pace).toBeUndefined()
})

test('a late clean tap carries more speed than holding jump, with the same landing order', () => {
  const auto = setup(), timed = setup()
  steps(auto, 85)
  steps(timed, 1)
  steps(timed, 70, { ...forward, jump: false })
  steps(timed, 14)
  expect(auto.race.at).toBe(1)
  expect(timed.race.at).toBe(1)
  expect(timed.race.speed).toBeGreaterThan(auto.race.speed)
  expect(timed.race.reward).toBe('Perfekt tajming!')
  run(timed, 120, 9)
  expect(timed.race.chain).toBe(9)
})

test('wall kicks push away from the tiles, a missed skip splashes and a slip catches the rim', () => {
  const kick = approach(first('kick'))
  const p = track[kick.race.at]
  kick.me.x = p.x; kick.me.z = p.z
  steps(kick, 14)
  const offset = (kick.me.x - p.x)*Math.cos(p.yaw) - (kick.me.z - p.z)*Math.sin(p.yaw)
  expect(offset*p.side).toBeLessThan(-.06)
  const skim = approach(first('skim')+1)
  expect(steps(skim, 17, idle)).toBe('splash')
  const near = setup()
  steps(near, 74)
  near.me.z = track[1].z + track[1].w/2 + .26
  steps(near, 5)
  expect(near.race.at).toBe(0)
  expect(near.race.hint).toBe('Grepp!')
  expect(near.race.chain).toBe(0)
  expect(near.me.y).toBeLessThan(track[1].y)
  steps(near, 32, idle)
  expect(near.race.at).toBe(1)
  expect(near.me.y).toBeCloseTo(track[1].y)
})

test('the turn from the steam room into the doorway tolerates late steering', () => {
  const g = approach(526)
  for (let i=0; i<360 && g.race.at<532; i++) {
    const t = g.race.pads[g.race.at+1]
    if (i%5 === 0) g.me.yaw = Math.atan2(g.me.x-t.cx, g.me.z-t.cz)
    expect(steps(g, 2)).not.toBe('splash')
  }
  expect(g.race.at).toBe(532)
})

test('the arch below the steam room never reaches a runner above the ceiling', () => {
  const feet = ROOMS.hAnga.y + 1
  expect(env.grid.push(-29.95, 2.1, .095, {}, feet, feet+.81)).toBe(0)
})

test('timing a slide jump helps once, without a permanent bonus for holding slide', () => {
  const g = setup(), regular = setup()
  run(g, 120, 3); run(regular, 120, 3)
  steps(g, 16, { ...forward, slide: true })
  steps(regular, 16)
  expect(g.race.speed).toBeGreaterThan(regular.race.speed)
  expect(g.race.reward).toBe('Glidhopp')
  steps(g, 110, { ...forward, slide: true })
  expect(g.race.reward).not.toBe('Glidhopp')
})

test('a timed run beats held jump through exactly the same gates and sets a new ghost', () => {
  const g = setup(), { me, race, record } = g
  run(g, 60)
  const prior = record.best, path = record.pace.path
  const gates = g.saves.slice()
  race.restart()
  g.saves.length = 0
  let y = me.y
  for (let i=0; i<40000 && !race.cleared; i++) {
    const p = race.pads[race.at], q = race.pads[race.at+1]
    const d = Math.hypot(me.x-q.cx, me.z-q.cz)
    if (d > .15) me.yaw = Math.atan2(me.x-q.cx, me.z-q.cz)
    const descending = me.y < y && me.y > q.y && me.y-q.y < .46
    const jump = !!p.move || !me.legs.up || descending
    y = me.y
    if (race.tick(1/60, { f: d > .18 ? 1 : 0, s: 0, jump }, env) === 'splash') throw Error('Missed gate after '+race.at)
  }
  expect(race.cleared).toBe(true)
  expect(g.saves).toEqual(gates)
  expect(record.best).toBeLessThan(prior)
  expect(record.pace.path).not.toBe(path)
  expect(race.comparison.startsWith('−')).toBe(true)
})

describe('the money a completed run pays in Tycoon', () => {
  const rich = () => Object.assign(fresh(), { gift: true, own: { ...fresh().own, lastbil: 50 } })
  const kept = S => restoreStory(JSON.parse(JSON.stringify(S)))

  test('the whole sum the first time, less for a record, nothing for a slower run', () => {
    const S = freshStory(), T = rich(), first = payRun(S, T, true)
    expect(first).toBe(prize(T)); expect(first).toBeGreaterThan(DONATION)
    expect(payRun(S, T, false)).toBe(0)
    const again = payRun(S, T, true)
    expect(again).toBeGreaterThan(0); expect(again).toBeLessThan(first)
    expect(S.prizes).toBe(first + again)
  })
  test('something with no income, or no save of Tycoon at all', () => {
    expect(payRun(freshStory(), null, true)).toBeGreaterThanOrEqual(DONATION)
  })
  test('a run completed before there was any money in it pays the first time all the same, record or not', () => {
    const S = kept({ ...freshStory(), missions: { simmaren: { begun: true, out: true, best: 400, done: true } } })
    expect(payRun(S, rich(), false)).toBe(prize(rich()))
  })
  test('Tycoon takes it once, over saves and reloads, and it opens no projects by itself', () => {
    const S = freshStory(), T = rich(), sum = payRun(S, T, true), total = kept(S).prizes
    const had = T.money; expect(collect(T, total)).toBe(sum); expect(T.money).toBe(had + sum); expect(T.earned).toBe(0)
    const again = restore(fresh(), JSON.parse(JSON.stringify(T)))
    expect(collect(again, total)).toBe(0); expect(again.money).toBe(had + sum)
    expect(collect(again, NaN)).toBe(0)
    const more = payRun(S, T, true); expect(collect(again, S.prizes)).toBe(more)
  })
  test('a new game starts without it, and can win it again', () => {
    const S = freshStory(); payRun(S, rich(), true)
    const next = newGamePlus(S); expect(next.prizes).toBe(0); expect(payRun(next, null, false)).toBeGreaterThan(0)
  })
  test('it is paid at the finish, is in the save made there, and is said', () => {
    const S = freshStory(), me = createBather(), at = track.findLastIndex(p => p.kind === '+'), paid = []
    let saved
    const race = createParkour(S.missions.simmaren, () => { saved = kept(S) }, false, record => { paid.push(record); return payRun(S, null, record) })
    race.attach(me); race.back({ version: 1, checkpoint: at, elapsed: 400 })
    run({ me, race }, 60)
    expect(paid).toEqual([true]); expect(saved.prizes).toBe(S.prizes); expect(saved.missions.simmaren.paid).toBe(true)
    expect(race.hint).toContain(eur(S.prizes))
    race.restart(); expect(race.hint).not.toContain('€')
  })
})
