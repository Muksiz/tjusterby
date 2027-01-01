// Loading a saved game (restore in src/tycoon/game.js) and the panel's building icons (src/tycoon/icons.js): run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { fresh, restore, buildCost, BUILD } from '../src/tycoon/game.js'
import { freshPaper } from '../src/tycoon/paper.js'
import { ICONS } from '../src/tycoon/icons.js'

const newGame = () => Object.assign(fresh(), { paper: freshPaper() })
// a save written before the rubbish trucks existed: own has no sopbil, sop has no jobs
const oldSave = () => {
  const S = JSON.parse(JSON.stringify(newGame()))
  S.money = 1234; S.own.traktor = 3; S.done.p_sophamn = true; S.cm = [10, 20, 30, 40, 50]
  delete S.own.sopbil; delete S.sop.jobs
  return S
}

describe('restoring a save', () => {
  test('a save from before the rubbish trucks gets none, not undefined', () => {
    const S = restore(newGame(), oldSave())
    expect(S.own.sopbil).toBe(0)
    expect(Number.isFinite(buildCost(S, 'sopbil'))).toBe(true)
    expect(S.sop.jobs).toBe(0)
  })
  test('what the save holds is kept', () => {
    const S = restore(newGame(), oldSave())
    expect(S.money).toBe(1234)
    expect(S.own.traktor).toBe(3)
    expect(S.done.p_sophamn).toBe(true)
    expect(S.sop.next).toBe(40)
  })
  test('arrays are taken as saved, not merged', () => {
    const save = oldSave(); save.jokIdx = [2]
    const S = restore(newGame(), save)
    expect(S.cm).toEqual([10, 20, 30, 40, 50])
    expect(S.jokIdx).toEqual([2])
  })
  test('a saved null replaces an object, and an object replaces a null', () => {
    const save = oldSave(); save.sop.offer = { n: 3, pay: 9000 }; save.contract = null
    const S = restore(newGame(), save)
    expect(S.sop.offer).toEqual({ n: 3, pay: 9000 })
    expect(S.contract).toBe(null)
  })
  test('no save, or a broken one, is a new game', () => {
    for (const bad of [null, undefined, 'x', 7, []]) {
      const S = restore(newGame(), bad)
      expect(S.money).toBe(fresh().money)
      expect(S.own.sopbil).toBe(0)
    }
  })
  test('every field of a new game survives a save and a restore', () => {
    const S = newGame()
    expect(restore(newGame(), JSON.parse(JSON.stringify(S)))).toEqual(JSON.parse(JSON.stringify(S)))
  })
})

describe('building icons', () => {
  test('every building has an icon', () => {
    for (const b of BUILD) expect(ICONS[b.id], b.id).toStartWith('<svg')
  })
})
