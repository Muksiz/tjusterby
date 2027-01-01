// The villages' anger (src/tycoon/villages.js) and what the game does with it (game.js protestStep, nice): anger from what
// stands near, road blocks, talking, grill parties.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { VILLAGES, freshVillages, villageStep, villageAt, pressure, causes, talk, canTalk, grillGain, bump, blocking, roadFactor, angriest, PROTEST, CALM, BLOCKS, BLOCK_T, REST, TALK, BLOCKADE, FAR, GRILL_T } from '../src/tycoon/villages.js'
import { fresh, restore, nice, niceOn, niceCost, canNice, protestStep, nuisances, villageCauses, incomeFactor, flooded, FLOOD_DC } from '../src/tycoon/game.js'
import { move, things } from '../src/tycoon/placed.js'

const V = Object.fromEntries(VILLAGES.map(v => [v.id, v]))
const state = () => ({ villages: freshVillages(), blockade: false })
const pit = (v, ang = 60, d = 0) => ({ kind: 'grav', x: v.x + d, z: v.z, ang })
const run = (S, secs, things, gone) => { const out = []; for (let i = 0; i < secs; i++) { const r = villageStep(S, 1, things, gone); if (Object.keys(r).length) out.push(r) } return out }

test('the villages are where the map writes their names', () => {
  const { labels } = JSON.parse(readFileSync(new URL('../public/map/main/places.json', import.meta.url)))
  for (const v of VILLAGES) {
    const l = labels.find(l => l[0] === v.n)
    if (l) expect(Math.hypot(l[1] - v.x, l[2] - v.z), v.n).toBeLessThan(2)
  }
  expect(new Set(VILLAGES.map(v => v.id)).size).toBe(VILLAGES.length)
})

describe('anger', () => {
  test('comes from what stands near, and not from what stands far off', () => {
    const S = state()
    run(S, 30, [pit(V.kullo)])
    expect(S.villages.kullo.a).toBeGreaterThan(20)
    expect(S.villages.kreppelby.a).toBe(0)
    expect(pressure(V.kullo, [pit(V.kullo, 60, FAR + 1)])).toBe(0)
    expect(angriest(S).id).toBe('kullo')
  })
  test('a playground beside it calms, as does moving the thing away', () => {
    const near = [pit(V.kullo, 30)], nicer = [...near, { kind: 'lekplats', x: V.kullo.x, z: V.kullo.z, ang: -14 }]
    expect(pressure(V.kullo, nicer)).toBeLessThan(pressure(V.kullo, near))
    expect(pressure(V.kullo, [nicer[1]])).toBe(0)
    const S = state()
    run(S, 100, near)
    const was = S.villages.kullo.a
    run(S, 200, [pit(V.kullo, 30, FAR)])
    expect(was).toBeGreaterThan(40); expect(S.villages.kullo.a).toBe(0)
  })
  test('the causes are named, the worst first, without what calms', () => {
    expect(causes('kullo', [{ ...pit(V.kullo, 5), kind: 'a' }, { ...pit(V.kullo, 9), kind: 'b' }, { ...pit(V.kullo, 5), kind: 'a' }, { ...pit(V.kullo, -9), kind: 'c' }]).map(c => c[0])).toEqual(['a', 'b'])
  })
  test('what happened once is forgotten', () => {
    const S = state()
    bump(S, 20, 'hax'); expect(S.villages.hax.a).toBe(20); expect(S.villages.saxby.a).toBe(0)
    run(S, 400, []); expect(S.villages.hax.a).toBe(0)
  })
  test('nobody is angry in a village that is gone', () => {
    const S = state()
    run(S, 100, [pit(V.hammars)], 'hammars'); expect(S.villages.hammars.a).toBe(0)
  })
})

describe('road blocks', () => {
  test('an angry village walks out, goes home after a while, and rests before the next time', () => {
    const S = state(), things = [pit(V.kullo, 90)]
    let t = 0, out = 0, home = 0
    while (!out && t < 300) { t++; if (villageStep(S, 1, things).out) out = t }
    expect(S.villages.kullo.a).toBeGreaterThanOrEqual(PROTEST)
    expect(roadFactor(S)).toBeLessThan(1)
    while (!home && t < 900) { t++; if (villageStep(S, 1, things).home) home = t }
    expect(home - out).toBe(BLOCK_T); expect(roadFactor(S)).toBe(1)
    let again = 0
    while (!again && t < 1500) { t++; if (villageStep(S, 1, things).out) again = t }
    expect(again - home).toBeGreaterThanOrEqual(REST)
  })
  test('they go home at once when they are calm', () => {
    const S = state()
    run(S, 200, [pit(V.kullo, 90)]); S.villages.kullo.block = 500
    bump(S, CALM - 1 - S.villages.kullo.a, 'kullo')
    expect(villageStep(S, 1, []).home).toEqual(['kullo'])
  })
  test('never more than a few roads at once', () => {
    const S = state(), things = VILLAGES.map(v => pit(v, 200))
    for (let i = 0; i < 400; i++) { villageStep(S, 1, things); expect(blocking(S).length).toBeLessThanOrEqual(BLOCKS) }
    expect(blocking(S).length).toBe(BLOCKS)
  })
  test('the tractors on the E18 come when Tjusterby is furious, and do not flicker at the edge', () => {
    const S = state()
    S.villages.tjusterby.a = BLOCKADE; S.villages.tjusterby.x = BLOCKADE
    let changes = 0
    for (let i = 0; i < 60; i++) { S.villages.tjusterby.x = BLOCKADE + (i % 2 ? 2 : -2); if (villageStep(S, 1, []).blockade != null) changes++ }
    expect(changes).toBe(1); expect(S.blockade).toBe(true)
    S.villages.tjusterby.x = 0; expect(run(S, 60, []).some(r => r.blockade === false)).toBe(true)
  })
  test('talking to them helps once for each time they walk out', () => {
    const S = state()
    expect(talk(S, 'kullo')).toBe(false)
    run(S, 200, [pit(V.kullo, 90)]); S.villages.kullo.block = 50
    const was = S.villages.kullo.a
    expect(talk(S, 'kullo')).toBe(true); expect(S.villages.kullo.a).toBeCloseTo(was - TALK)
    expect(canTalk(S, 'kullo')).toBe(false); expect(talk(S, 'kullo')).toBe(false)
  })
})

describe('in the game', () => {
  const game = () => { const S = fresh(); S.money = 1e6; S.villages.kullo.a = 60; S.villages.kullo.x = 60; return S }
  test('what calms is sold only once somebody is cross', () => {
    const S = fresh(); S.money = 1e6
    expect(niceOn(S)).toBe(false); expect(nice(S, 'dunge', V.kullo)).toBe(false); expect(S.money).toBe(1e6)
    expect(niceOn(game())).toBe(true)
  })
  test('a grill party calms the village it is held in, less each time, and the grill is gone after a while', () => {
    const S = game(), first = grillGain(S, 'kullo'), cost = niceCost(S, 'grill')
    expect(nice(S, 'grill', { x: V.kullo.x + 20, z: V.kullo.z, a: 0 })).toBe('kullo')
    expect(S.money).toBe(1e6 - cost); expect(S.villages.kullo.a).toBe(60 - first)
    expect(grillGain(S, 'kullo')).toBeLessThan(first); expect(grillGain(S, 'hax')).toBe(first)
    expect(things(S).some(t => t.kind === 'grill')).toBe(true)
    for (let i = 0; i <= GRILL_T; i++) protestStep(S, 1)
    expect(things(S).some(t => t.kind === 'grill')).toBe(false)
  })
  test('no party where no village is near, and nothing without money', () => {
    const S = game()
    expect(villageAt(9999, 9999)).toBeNull(); expect(nice(S, 'grill', { x: 9999, z: 9999 })).toBe(false)
    S.money = 0; expect(canNice(S, 'dunge')).toBe(false)
  })
  test('a patch of trees stands, calms, and can be moved', () => {
    const S = game()
    expect(nice(S, 'dunge', { x: V.kullo.x, z: V.kullo.z, a: 0 })).toBe(true)
    const t = things(S).find(t => t.kind === 'dunge')
    expect(nuisances(S).find(n => n.kind === 'dunge').ang).toBeLessThan(0)
    expect(move(S, t.id, { x: V.hax.x, z: V.hax.z, a: 0 })).toBeTruthy()
    expect(nuisances(S).find(n => n.kind === 'dunge').x).toBe(V.hax.x)
  })
  test('a road block costs income until it is over, and the anger is kept in the save', () => {
    const S = game()
    while (!blocking(S).length) protestStep(S, 1)
    expect(incomeFactor(S)).toBeLessThan(1)
    const T = restore(fresh(), JSON.parse(JSON.stringify(S)))
    expect(T.villages.kullo).toEqual(S.villages.kullo); expect(villageCauses(T, 'kullo')).toEqual(villageCauses(S, 'kullo'))
  })
  test('an old save, with one anger for everybody, still opens', () => {
    const old = JSON.parse(JSON.stringify(fresh())); delete old.villages; old.ang = 70; old.fest = 2
    const S = restore(fresh(), old)
    expect(Object.keys(S.villages)).toHaveLength(VILLAGES.length)
    expect(() => protestStep(S, 2)).not.toThrow()
  })
  test('under water Hammars is angry no more', () => {
    const S = game(); S.route = 'googol'; S.own.dc = FLOOD_DC; S.villages.hammars.a = 80; S.villages.hammars.block = 50
    expect(flooded(S)).toBe(true); protestStep(S, 1)
    expect(S.villages.hammars.a).toBe(0); expect(blocking(S)).not.toContain('hammars')
  })
})
