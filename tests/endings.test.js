// The endings reached over all games, and what unlocks the secret film (src/tycoon/endings.js)
import { describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fresh, project, exposeDue, albertStep, EXPOSE_JAIL, EXPOSE_GAP, tick, ALBERT_T, PROJECTS } from '../src/tycoon/game.js'
import { freshPaper, publish, SECRET, SECRET_NO } from '../src/tycoon/paper.js'
import { ENDINGS, SECRET_FILM, endingOf, readEndings, addEnding, allEndings } from '../src/tycoon/endings.js'

// a game brought to each ending by the rules themselves
const won = () => {
  const S = fresh()
  S.route = 'ostbanan'; S.done.p_air4 = true; S.money = S.infl = 1e9
  expect(project(S, PROJECTS.find(p => p.win).id)).toBe(true)
  return S
}
const jailed = () => {
  const S = fresh()
  for (let i = 0; i < EXPOSE_JAIL; i++) { S.susp = 100; expect(exposeDue(S)).toBe(true); tick(S, EXPOSE_GAP) }
  return S
}
const sabotaged = () => {
  const S = fresh()
  S.riotT = ALBERT_T
  expect(albertStep(S)).toBe(true)
  return S
}

describe('endings', () => {
  test('each ending is told apart, and a game going on has none', () => {
    expect(endingOf(fresh())).toBe(null)
    expect(endingOf(won())).toBe('flyg')
    expect(endingOf(jailed())).toBe('fangelse')
    expect(endingOf(sabotaged())).toBe('albert')
  })
  test('one exposé is no ending', () => {
    const S = fresh()
    S.susp = 100; exposeDue(S)
    expect(addEnding([], S)).toEqual([])
  })
  test('all three, in any order and over several games, unlock the film; two or repeats do not', () => {
    let list = []
    for (const S of [sabotaged(), sabotaged(), won()]) { list = addEnding(list, S); expect(allEndings(list)).toBe(false) }
    expect(list).toEqual(['flyg', 'albert'])
    list = addEnding(list, jailed())
    expect(allEndings(list)).toBe(true)
    expect(addEnding(list, fresh())).toEqual(list)
  })
  test('nothing stored, or something broken, counts as none', () => {
    for (const bad of [null, undefined, {}, 'flyg', 3, ['googol', null]]) expect(readEndings(bad)).toEqual([])
    expect(ENDINGS.length).toBe(3)
  })
  test('the secret film, once there is one, is in public/', () => {
    if (SECRET_FILM) expect(existsSync(join(import.meta.dir, '../public', SECRET_FILM))).toBe(true)
  })
})

describe('the hint in Borgåbladet', () => {
  const has = ed => ed.items.some(x => x.h === SECRET.h)
  test('comes once a game, in a regular edition, and again in the next game', () => {
    for (let game = 0; game < 2; game++) {
      const S = fresh(), P = freshPaper(), at = []
      for (let i = 1; i <= 12; i++) if (has(publish(S, P))) at.push(i)
      expect(at).toEqual([SECRET_NO])
    }
  })
  test('an extra edition leaves it to the next regular one', () => {
    const S = fresh(), P = freshPaper()
    for (let i = 0; i < SECRET_NO + 2; i++) expect(has(publish(S, P, true))).toBe(false)
    expect(has(publish(S, P))).toBe(true)
  })
})
