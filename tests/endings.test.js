// The endings reached over all games, and what unlocks the secret film (src/tycoon/endings.js)
import { describe, expect, test } from 'bun:test'
import { fresh, project, visibleProjects, albertStep, ALBERT_T, PROJECTS } from '../src/tycoon/game.js'
import { JAIL, needsVote, vote } from '../src/tycoon/votes.js'
import { freshPaper, publish, SECRET, SECRET_NO } from '../src/tycoon/paper.js'
import { ENDINGS, endingOf, readEndings, addEnding, allEndings } from '../src/tycoon/endings.js'

// a game brought to each ending by the rules themselves
const won = () => {
  const S = fresh()
  S.route = 'ostbanan'; S.money = 1e9; S.own.tag = 30; S.own.grav = 30; S.own.dumper = 15
  const yes = p => { if (needsVote(S, p.id)) expect(vote(S, p.id, () => 0).passed).toBe(true) }
  for (let p; (p = visibleProjects(S)[0]) && !p.win;) { yes(p); expect(project(S, p.id)).toBe(true) }
  yes(PROJECTS.find(p => p.win))
  expect(project(S, PROJECTS.find(p => p.win).id)).toBe(true)
  return S
}
// (votes that fail, each time with Borgåbladet finding out)
const jailed = (times = JAIL) => {
  const S = Object.assign(fresh(), { naste: true, earned: 2e6, money: 1e9 })
  for (let i = 0; i < times; i++) { S.heat = 1; expect(vote(S, 'p_benkku', () => .999).leaked).toBe(true) }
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
    expect(addEnding([], jailed(1))).toEqual([])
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
