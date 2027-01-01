// The simhall's parkour (src/story/parkour.js, airmove.js, world/bath/courses.js), played with the real solids by parkourbot.js.
import { describe, expect, test } from 'bun:test'
import { createParkour } from '../src/story/parkour.js'
import { freshStory, newGamePlus, payRun, restoreStory } from '../src/story/state.js'
import { MOVE, along, inAir, onGround } from '../src/story/airmove.js'
import { createBather } from '../src/world/bath/bathplan.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { RAMP, face, ramps, sections, track } from '../src/world/bath/courses.js'
import { DONATION, collect, fresh, prize, restore } from '../src/tycoon/game.js'
import { eur } from '../src/tycoon/euro.js'
import { play } from '../scripts/lib/parkourbot.js'

const env = createBathEnv(), DT = 1 / 120
const setup = (record = {}, reduce = false) => { const me = createBather(), run = createParkour(record, () => {}, reduce); run.attach(me); return { me, run, record } }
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

// (from a green tile to the next one)
const from = (gate, input = {}) => { const g = setup(); if (gate) g.run.back({ version: 2, checkpoint: gate, elapsed: 1 }); g.goal = gates.find(i => i > gate); return Object.assign(g, input) }
const gates = track.flatMap((p, i) => '+ start finish'.split(' ').includes(p.kind) ? [i] : [])

test('every green tile can be reached from the one before, whoever strafes, from a standing start', () => {
  const stuck = []
  for (const gate of gates.slice(0, -1)) {
    const { run, me, goal } = from(gate)
    play(run, me, env, { rate: 2.2, time: 30, until: r => r.at >= goal })
    if (run.at < goal) stuck.push(track[goal].section.room)
  }
  expect(stuck).toEqual([])
}, 60000)

test('the first room can be passed without strafing, the ramps and the later rooms ask for it', () => {
  const passes = gate => { const { run, me, goal } = from(gate); play(run, me, env, { strafe: false, time: 15, until: r => r.at >= goal }); return run.at >= goal }
  expect(passes(0)).toBe(true)
  const springs = track.flatMap((p, i) => p.kind === '^' ? [i] : [])
  for (const i of springs) expect([track[i].section.room, passes(gates.findLast(g => g < i))]).toEqual([track[i].section.room, false])
}, 60000)

test('whoever strafes gets through the whole hall, fast, over the ramps, and the run is kept', () => {
  const { run, me, record } = setup(), rooms = new Set()
  let top = 0
  play(run, me, env, { rate: 2.2, time: 400, onStep: () => { top = Math.max(top, run.speed); rooms.add(run.section.room) } })
  expect(run.cleared).toBe(true)
  expect(rooms.size).toBe(sections.length)
  expect(top).toBeGreaterThan(16)
  expect(record.best).toBe(run.elapsed)
  expect(record.done).toBe(true)
  const S = freshStory(); Object.assign(S.missions.simmaren, record)
  expect(restoreStory(JSON.parse(JSON.stringify(S))).missions.simmaren.best).toBe(record.best)
  expect(restoreStory(JSON.parse(JSON.stringify(S))).missions.simmaren.pace).toEqual(record.pace)
}, 60000)

test('the side of a passage takes no speed from whoever strafes into it', () => {
  const g = setup(), { run, me } = g, p = track.find(p => p.long)
  steps(g, 1, held)
  Object.assign(me, { x: p.x - 3, y: 2.5, z: p.z - 1.5, yaw: -Math.PI / 4 }); Object.assign(run.velocity, { x: 6, y: 1, z: -5 })
  steps(g, 30, { f: 0, s: -1, jump: false })
  expect(run.velocity.x).toBeGreaterThan(7)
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
  const r = ramps.find(r => r.section.room === 'hall'), o = {}, p = r.pts[20], from = (side, s, n = 90) => {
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

test('a run is taken up again from its green tile after a reload, its best splits with it, and nonsense starts it anew', () => {
  const g = setup(), { run } = g, gate = track.findIndex(p => p.kind === '+')
  run.back({ version: 2, checkpoint: gate, elapsed: 12, misses: 2 })
  expect(run.keep()).toMatchObject({ version: 2, checkpoint: gate, elapsed: 12, misses: 2, cleared: false })
  for (const k of [null, { version: 1, checkpoint: gate, elapsed: 3 }, { version: 2, checkpoint: 3, elapsed: 3 }, { version: 2 }, { version: 2, checkpoint: track.length - 1, elapsed: 3 }]) { run.restart(); run.back(k); expect(run.keep().checkpoint).toBe(0) }
  // a hall left on the way, and one left at the finish
  const again = setup({ run: { version: 2, checkpoint: gate, elapsed: 12, misses: 2 } })
  expect(again.run.at).toBe(gate)
  const over = setup({ best: 300 }).run
  over.back({ version: 2, checkpoint: track.length - 1, elapsed: 310, misses: 1, cleared: true })
  expect(over.cleared).toBe(true)
})

test('times and runs from the old course are dropped, that it was completed is not', () => {
  const S = JSON.parse(JSON.stringify(freshStory()))
  S.missions.simmaren = { begun: true, out: true, best: 400, done: true, paid: true, pace: { path: [], splits: [3] }, run: { version: 1, checkpoint: 18, elapsed: 20, misses: 0 } }
  const M = restoreStory(S).missions.simmaren
  expect(M).toMatchObject({ begun: true, out: true, best: null, run: null, done: true, paid: true })
  expect(M.pace).toBeUndefined()
  // (and once more: still completed)
  S.missions.simmaren = JSON.parse(JSON.stringify(M)); expect(restoreStory(S).missions.simmaren.done).toBe(true)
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
    race.attach(me); race.back({ version: 2, checkpoint: at, elapsed: 400 })
    play(race, me, env, { rate: 2, time: 40 })
    expect(paid).toEqual([true]); expect(saved.prizes).toBe(S.prizes); expect(saved.missions.simmaren.paid).toBe(true)
    expect(race.hint).toContain(eur(S.prizes))
    race.restart(); expect(race.hint).not.toContain('€')
  })
})
