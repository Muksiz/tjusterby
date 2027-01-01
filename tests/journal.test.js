// Dagbok (src/story/journal.js): what it says at home, and in each level.
import { describe, expect, test } from 'bun:test'
import { activitiesOf } from '../src/story/activities.js'
import { journalOf, nextOf } from '../src/story/journal.js'
import { TIP_AT, freshStory, readMail, restoreStory, tickStory } from '../src/story/state.js'

const told = () => { const S = freshStory(); tickStory(S, TIP_AT); readMail(S, 'naste'); return S }
const entries = s => s.groups.flatMap(g => g.entries)

describe('at home', () => {
  test('the first mission comes with its mail, and its mail read is struck off', () => {
    const S = freshStory(), section = done => [{ id: 'naste', title: 'Välkommen till familjen', items: [{ text: 'Läs e-posten', done }, ...done ? [{ text: 'Ta dig in genom hålet i staketet', done: false }] : []], at: null, groups: [] }]
    expect(journalOf(S)).toEqual([])
    tickStory(S, .1); expect(journalOf(S)).toEqual([])
    tickStory(S, TIP_AT); expect(journalOf(S)).toEqual(section(false))
    readMail(S, 'naste'); expect(journalOf(S)).toEqual(section(true))
    expect(journalOf(restoreStory(JSON.parse(JSON.stringify(S))))).toEqual(section(true))
  })
  test('the hole in the fence comes with the mail that tells of it, and never the drive', () => {
    const S = told(), M = S.missions.naste, steps = () => journalOf(S)[0].items.slice(1).map(i => [i.text, i.done])
    expect(steps()).toEqual([['Ta dig in genom hålet i staketet', false]])
    M.seen = M.nightfall = true; expect(steps()).toEqual([['Ta dig in genom hålet i staketet', false]])
    // (in and out again without the picture: there is still something to go back for)
    M.begun = true; expect(steps().at(-1)).toEqual(['Ta dig in genom hålet i staketet', false])
    M.done = true; expect(steps()).toEqual([['Ta dig in genom hålet i staketet', true], ['Åk hem och sov', false]])
    M.slept = true; expect(steps().every(([, done]) => done)).toBe(true)
  })
  test('there before the mail is read: the hole is told of, the mail is still to be read', () => {
    const S = freshStory(); tickStory(S, TIP_AT); S.missions.naste.seen = true
    expect(journalOf(S)[0].items.map(i => i.done)).toEqual([false, false])
  })
  test('the second mission comes only once the bag has been taken, and says nothing of the drive', () => {
    const S = told(), M = S.missions.simmaren, steps = () => journalOf(S)[1]?.items.map(i => [i.text, i.done])
    expect(steps()).toBeUndefined()
    S.missions.naste.done = S.missions.naste.slept = true; expect(steps()).toBeUndefined(); M.out = true; expect(journalOf(S)[1].title).toBe('Simhallsparkour'); expect(steps()).toEqual([['Ta badväskan vid dörren', true], ['Gå in i Borgå simhall', false]])
    M.begun = true; expect(steps().at(-1)).toEqual(['Klara parkourbanan', false])
    M.done = true; expect(steps().every(([, done]) => done)).toBe(true)
    // (home again, the bag by the door for the next time)
    M.out = false; expect(steps()).toHaveLength(3)
  })
  test('a level with no mission yet says what is said at home', () => { const S = told(); S.maps.seen.datacenter = ['hall', 'papper']; expect(journalOf(S, 'datacenter')).toEqual(journalOf(S)) })
  test('the cabin is told of from its mail on: to be gone to once that is read, and left once one is in', () => {
    const S = told(), steps = () => journalOf(S).find(s => s.id === 'emsalo')?.items.map(i => [i.text, i.done]); expect(steps()).toBeUndefined()
    S.mails.stugan = { read: false }; expect(steps()).toEqual([['Läs e-posten', false]])
    S.mails.stugan.read = true; expect(steps().at(-1)).toEqual(['Gå in till stugan på Emsalö', false])
    S.missions.emsalo.begun = true; expect(steps().at(-1)).toEqual(['Ta dig ut från stugan', false])
    S.missions.emsalo.done = true; expect(steps().every(([, done]) => done)).toBe(true)
  })
  test('in the cabin: what to do now, and the clues in a group that is never next', () => {
    const S = told(), M = S.missions.emsalo; M.bok = M.grind = true
    const [s] = journalOf(S, 'emsalo'); expect(s.items.at(-1).done).toBe(false); expect(s.groups).toHaveLength(1); expect(s.groups[0]).toMatchObject({ title: 'Ledtrådar', count: '' })
    S.follow.emsalo = 'bok'; expect(nextOf(S, 'emsalo')).toBe(s.items.at(-1).text)
  })
})

describe('in a level', () => {
  test('the main, side missions and games of the shared list are there, once each, and points at the map only where there is a place', () => {
    const S = told()
    for (const level of ['raffinaderi']) {
      const list = activitiesOf(level, S).filter(a => a.kind !== 'other'), [section, ...more] = journalOf(S, level), main = list.find(a => a.kind === 'main')
      expect(more).toEqual([])
      expect(entries(section).map(e => e.title).sort()).toEqual(list.filter(a => a !== main).map(a => a.title).sort())
      for (const e of entries(section)) expect(e.at).toBe(list.find(a => a.title === e.title).at ? list.find(a => a.title === e.title).id : null)
      expect(section.items.at(-1)).toEqual({ text: main.text, done: false, progress: main.progress })
      expect(section.at).toBe(main.at ? main.id : null)
    }
  })
  test("the refinery: the mission's steps are struck off as they are done, and all is at once in sight", () => {
    const S = told(), M = S.missions.naste, done = () => journalOf(S, 'raffinaderi')[0].items.filter(i => i.done).map(i => i.text)
    M.begun = true; expect(done()).toEqual(['Läs e-posten', 'Ta dig in genom hålet i staketet'])
    M.photos.skepp = 'x'; expect(done()).toContain('Ta en bild av Eagle S')
    // (the drums are needed too, and then the way down over the bridge is next)
    Object.assign(M, { step: 'tak', tip: 'sedd' }); const next = () => journalOf(S, 'raffinaderi')[0].items.at(-1)
    expect(done()).not.toContain('Ta en bild av arseniken i lager 5'); expect(next()).toMatchObject({ done: false, text: expect.stringContaining('arseniken') })
    M.photos.fat = 'x'; expect(done()).toContain('Ta en bild av arseniken i lager 5'); expect(next()).toMatchObject({ done: false, text: expect.stringContaining('gångbron') })
    M.bensa = 'mat'; expect(done().join()).not.toContain('kameran'); M.bensa = 'famnen'; expect(done()).toContain('Ta tillbaka kameran från katten')
    M.end = 'kna'; expect(done().at(-1)).toContain('Knäböj')
    M.done = true
    const [section] = journalOf(S, 'raffinaderi')
    expect(section.items.every(i => i.done)).toBe(true); expect(section.at).toBeNull()
    expect(section.groups.every(g => g.open)).toBe(true)
  })
})

describe('what is next, over the view', () => {
  test('from the first mail to the bed, there is something to do all the way', () => {
    const S = freshStory(), M = S.missions.naste
    expect(nextOf(S)).toBeNull()
    tickStory(S, TIP_AT); expect(nextOf(S)).toBe('Läs e-posten')
    readMail(S, 'naste'); expect(nextOf(S)).toContain('hålet i staketet')
    const main = activitiesOf('raffinaderi', S).find(a => a.kind === 'main'); expect(nextOf(S, 'raffinaderi')).toBe(main.text)
    // (done, but still in there: the way home is next)
    M.done = true; for (const level of [null, 'raffinaderi']) expect(nextOf(S, level)).toBe('Åk hem och sov')
  })
  test('in a level what the player follows goes before the mission, until it is done', () => {
    const S = told(), main = nextOf(S, 'raffinaderi')
    S.follow.raffinaderi = 'cisternerna'
    expect(nextOf(S, 'raffinaderi')).not.toBe(main)
    S.missions.naste.side.tune = true
    expect(nextOf(S, 'raffinaderi')).toBe(main)
  })
})
