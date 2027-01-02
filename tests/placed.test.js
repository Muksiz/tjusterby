// Where everything bought stands (src/tycoon/placed.js): the list in the save, by hand and by itself, and taken away
import { describe, expect, test } from 'bun:test'
import { BUILD, PROJECTS, fresh, restore, buy, project, unlocked, nextStep, incomeFactor, tick } from '../src/tycoon/game.js'
import { KINDS, SPOTS, things, put, noChoice } from '../src/tycoon/placed.js'

const rich = () => Object.assign(fresh(), { naste: true, money: 1e12, earned: 1e12, infl: 1e6 })
const of = (S, kind) => things(S).filter(t => t.kind === kind)

describe('the list of things', () => {
  test('a thing stands where it was put, turned as it was, and nothing is put that was not paid for', () => {
    const S = rich()
    expect(buy(S, 'traktor', { x: 10, z: 20, a: 1 })).toBe(true)
    expect(things(S)).toEqual([{ id: 1, kind: 'traktor', x: 10, z: 20, a: 1 }])
    expect(buy(S, 'dc', { x: 1, z: 1, a: 0 })).toBe(false)
    project(S, 'p_lastbil', { x: 5, z: 6, a: 0 })
    expect(of(S, 'p_lastbil')).toHaveLength(1); expect(things(S)).toHaveLength(2)
  })

  test('a save from before things were placed gets a spot for each, one apart from another', () => {
    const S = restore(fresh(), { own: { traktor: 3, dc: 4, grav: 2, sopbil: 2 }, done: { p_lastbil: true, p_hk: true, p_karn: true }, things: [{ id: 1, kind: 'p_hk', x: 1, z: 1, a: 0 }], thingN: 1 })
    const all = things(S)
    expect(all.filter(t => t.kind === 'traktor')).toHaveLength(3)
    expect(new Set(of(S, 'dc').map(t => `${t.x} ${t.z}`)).size).toBe(4)
    expect(all.every(t => t.auto)).toBe(true); expect(new Set(all.map(t => t.id)).size).toBe(all.length)
    // (the headquarters is no more)
    expect(of(S, 'p_hk')).toHaveLength(0)
    // (Lovisa's have no place on this map)
    expect(of(S, 'sopbil')).toHaveLength(0); expect(of(S, 'p_karn')).toHaveLength(0)
    expect(things(S)).toHaveLength(all.length)
  })

  test('a save from when the villages were angry loads: what calmed them goes, and nothing else does', () => {
    const calm = [{ id: 2, kind: 'grill', x: 5, z: 5, a: 0, t: 9 }, { id: 3, kind: 'dunge', x: 9, z: 9, a: 0 }, { id: 4, kind: 'lekplats', x: 40, z: 9, a: 0 }]
    const S = restore(fresh(), { fest: 3, villageT: .5, blockade: true, villages: { kullo: { a: 80, block: 60, rest: 0, grills: 1 } }, own: { traktor: 1 }, things: [{ id: 1, kind: 'traktor', x: 10, z: 20, a: 1 }, ...calm], thingN: 4 })
    expect(things(S)).toEqual([{ id: 1, kind: 'traktor', x: 10, z: 20, a: 1 }])
    expect(incomeFactor(S)).toBe(1); tick(S, 1); expect(S.money).toBeGreaterThan(fresh().money)
  })

  test('more of a kind than there are spots: the rest stand nowhere, and one placed by hand still does', () => {
    const S = rich(); S.own.dc = SPOTS.dc.length + 3
    expect(of(S, 'dc')).toHaveLength(SPOTS.dc.length)
    put(S, 'dc', { x: 0, z: 0, a: 0 })
    expect(of(S, 'dc')).toHaveLength(SPOTS.dc.length + 1)
  })

  test('numbers are kept by a save and a load, and never used again', () => {
    const S = rich()
    buy(S, 'traktor', { x: 1, z: 1 }); S.own.dc = 1
    const t = of(S, 'dc')[0]
    const T = restore(fresh(), JSON.parse(JSON.stringify(S)))
    expect(of(T, 'dc')).toEqual([t])
    T.own.dc = 0; expect(of(T, 'dc')).toHaveLength(0)
    T.own.dc = 1; expect(of(T, 'dc')[0].id).toBeGreaterThan(t.id)
  })

  test('what has one place only is put there, with nothing to choose; the rest is the player\'s to place', () => {
    const S = rich()
    project(S, 'p_lastbil')
    expect(things(S)[0]).toMatchObject({ x: SPOTS.p_lastbil[0][0], z: SPOTS.p_lastbil[0][1] })
    // (its own place, or where it drives from: the depot, Box Schakt and the tipping sites, a station)
    expect(['p_lastbil', 'p_ostbanan', 'p_hockey', 'p_benkku', 'p_krep1', 'lastbil', 'dumper', 'grav', 'buss', 'tag'].every(noChoice)).toBe(true)
    expect(['traktor', 'dc', 'p_press', 'sopbil'].some(noChoice)).toBe(false)
  })

  test('everything sold on this map has a kind, and a spot for when the player has not placed it', () => {
    for (const { id } of [...BUILD.filter(b => b.id !== 'sopbil'), ...PROJECTS.filter(p => !p.lovisa)]) { expect([id, !!KINDS[id]]).toEqual([id, true]); expect([id, !!SPOTS[id]?.length]).toEqual([id, true]) }
  })
})

test('a save with excavators from before Box Schakt was for sale keeps them, and is not asked to buy it', () => {
  const S = restore(fresh(), { earned: 1e5, money: 1e5, own: { lastbil: 5, grav: 2 }, done: { p_lastbil: true } })
  expect(unlocked(S, 'grav')).toBe(true); expect(nextStep(S)?.id).not.toBe('p_schakt'); expect(project(S, 'p_schakt')).toBe(false)
})
