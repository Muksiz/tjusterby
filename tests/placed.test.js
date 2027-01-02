// Where everything bought stands (src/tycoon/placed.js): the list in the save, by hand and by itself, moved and taken away
import { describe, expect, test } from 'bun:test'
import { BUILD, PROJECTS, fresh, restore, buy, project, unlocked, nextStep } from '../src/tycoon/game.js'
import { KINDS, SPOTS, things, put, move, take, thing } from '../src/tycoon/placed.js'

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
    const S = restore(fresh(), { own: { traktor: 3, dc: 4, grav: 2, sopbil: 2 }, done: { p_lastbil: true, p_hk: true, p_karn: true } })
    const all = things(S)
    expect(all.filter(t => t.kind === 'traktor')).toHaveLength(3)
    expect(new Set(of(S, 'dc').map(t => `${t.x} ${t.z}`)).size).toBe(4)
    expect(all.every(t => t.auto)).toBe(true); expect(new Set(all.map(t => t.id)).size).toBe(all.length)
    // (Lovisa's have no place on this map)
    expect(of(S, 'sopbil')).toHaveLength(0); expect(of(S, 'p_karn')).toHaveLength(0)
    expect(things(S)).toHaveLength(all.length)
  })

  test('more of a kind than there are spots: the rest stand nowhere, and one placed by hand still does', () => {
    const S = rich(); S.own.dc = SPOTS.dc.length + 3
    expect(of(S, 'dc')).toHaveLength(SPOTS.dc.length)
    put(S, 'dc', { x: 0, z: 0, a: 0 })
    expect(of(S, 'dc')).toHaveLength(SPOTS.dc.length + 1)
  })

  test('numbers are kept by a move, a save and a load, and never used again', () => {
    const S = rich()
    buy(S, 'traktor', { x: 1, z: 1 }); S.own.dc = 1
    const t = of(S, 'dc')[0]
    expect(move(S, t.id, { x: 50, z: 60, a: 2 })).toBe(true)
    const T = restore(fresh(), JSON.parse(JSON.stringify(S)))
    expect(thing(T, t.id)).toEqual({ id: t.id, kind: 'dc', x: 50, z: 60, a: 2 })
    T.own.dc = 0; expect(of(T, 'dc')).toHaveLength(0)
    T.own.dc = 1; expect(of(T, 'dc')[0].id).toBeGreaterThan(t.id)
  })

  test('what has one place only, or has driven off, is not moved', () => {
    const S = rich()
    project(S, 'p_lastbil'); buy(S, 'lastbil', { x: 1, z: 2 })
    S.own.grav = 2; S.done.p_hockey = S.done.p_hk = true
    for (const t of things(S)) expect(move(S, t.id, { x: 9, z: 9, a: 0 })).toBe(false)
  })

  test('a thing that is neither a building nor a project is left alone until it is taken', () => {
    const S = rich(), g = put(S, 'grill', { x: 3, z: 4, a: 0 }, { t: 60 })
    expect(things(S)).toEqual([{ id: g.id, kind: 'grill', x: 3, z: 4, a: 0, t: 60 }])
    expect(take(S, g.id)).toBe(true); expect(take(S, g.id)).toBe(false); expect(things(S)).toHaveLength(0)
  })

  test('everything sold on this map has a kind, and a spot for when the player has not placed it', () => {
    for (const { id } of [...BUILD.filter(b => b.id !== 'sopbil'), ...PROJECTS.filter(p => !p.lovisa)]) { expect([id, !!KINDS[id]]).toEqual([id, true]); expect([id, !!SPOTS[id]?.length]).toEqual([id, true]) }
  })
})

test('a save with excavators from before Box Schakt was for sale keeps them, and is not asked to buy it', () => {
  const S = restore(fresh(), { earned: 1e5, money: 1e5, own: { lastbil: 5, grav: 2 }, done: { p_lastbil: true } })
  expect(unlocked(S, 'grav')).toBe(true); expect(nextStep(S)?.id).not.toBe('p_schakt'); expect(project(S, 'p_schakt')).toBe(false)
})
