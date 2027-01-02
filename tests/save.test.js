// Loading a saved game (restore in src/tycoon/game.js) and the panel's pictures (src/tycoon/pictures.js): run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { fresh, restore, buildCost, BUILD, PROJECTS } from '../src/tycoon/game.js'
import { freshPaper } from '../src/tycoon/paper.js'
import { existsSync } from 'node:fs'
import { projPic, tilePic } from '../src/tycoon/pictures.js'

const newGame = () => Object.assign(fresh(), { paper: freshPaper() })
// a save written before the rubbish trucks existed: own has no sopbil, sop has no jobs
const oldSave = () => {
  const S = JSON.parse(JSON.stringify(newGame()))
  S.money = 1234; S.own.traktor = 3; S.done.p_sophamn = true; S.inf = [1, 2, 3, 4, 0]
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
    expect(S.inf).toEqual([1, 2, 3, 4, 0])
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

describe('pictures in the panel', () => {
  const there = html => { const src = [...html.matchAll(/src="\/(menu\/[^"]+)"/g)].map(m => m[1]); expect(src.length).toBeGreaterThan(0); for (const f of src) expect(existsSync(new URL(`../public/${f}`, import.meta.url)), f).toBe(true) }
  test('every building has its scenery and itself', () => { for (const b of BUILD) there(tilePic(b.id)) })
  test('every project in a row has one, and so have the steps that can stand locked there', () => {
    for (const p of PROJECTS) if (!p.fork) there(projPic(p.id))
    for (const id of ['naste', 'fork']) there(projPic(id))
  })
})
