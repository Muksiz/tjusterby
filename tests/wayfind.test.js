// What the footsteps lead to (src/story/wayfind.js), and how they come and go (src/story/trail.js)
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { activitiesOf } from '../src/story/activities.js'
import { FILMS_AT } from '../src/world/oil/oilside.js'
import { freshStory, restoreStory } from '../src/story/state.js'
import { MOST, SHOWN, createTrail } from '../src/story/trail.js'
import { follow, followed, wayTo } from '../src/story/wayfind.js'

const L = 'raffinaderi', site = { spots: [{ id: 'lapp', x: 1, y: 0, z: 2, r: 1 }, { id: 'ventil', x: 40, y: 0, z: 2, r: 1 }, { id: 'ventil', x: -40, y: 0, z: 2, r: 1 }] }

describe('what is followed', () => {
  test('the mission, until something is chosen; that until it is done; kept in the save', () => {
    const S = freshStory(); expect(followed(S, L).id).toBe('naste')
    follow(S, L, 'facklan'); expect(followed(S, L).id).toBe('facklan'); expect(followed(S, 'simmaren').id).toBe('simmaren')
    expect(followed(restoreStory(JSON.parse(JSON.stringify(S))), L).id).toBe('facklan')
    S.missions.naste.side.dark = true; if (activitiesOf(L, S).find(a => a.id === 'facklan').done) expect(followed(S, L).id).toBe('naste')
    follow(S, L, 'finns inte'); expect(followed(S, L).id).toBe('naste')
    for (const bad of [null, 3, { [L]: 7 }]) expect(followed(restoreStory({ ...JSON.parse(JSON.stringify(S)), follow: bad }), L).id).toBe('naste')
  })
  test('the nearest that is left once the mission is done, and nothing where there is nothing', () => {
    const S = freshStory(); S.missions.naste.done = true
    const all = activitiesOf(L, S).filter(a => !a.done && a.kind !== 'other'), last = all.at(-1)
    expect(followed(S, L, last.at).id).toBe(last.id)
    expect(followed(S, 'emsalo')).toBe(null); expect(wayTo('datacenter', S, null)).toBe(null)
  })
  test('another step is somewhere else', () => {
    const S = freshStory(), K = S.missions.naste.side, at = () => wayTo(L, S, { x: 0, z: 0 }, site).goals[0]
    follow(S, L, 'arkivet'); expect(at()).toMatchObject({ x: FILMS_AT[0].x, z: FILMS_AT[0].z, y: FILMS_AT[0].y }); K.films = FILMS_AT.slice(0, 1).map(f => f.n); expect(at().y).toBe(FILMS_AT[1].y)
    // (the last one: on with the main mission until one has knelt)
    K.films = FILMS_AT.slice(0, -1).map(f => f.n); const last = at(); follow(S, L, 'naste'); expect(last).toEqual(at()); S.missions.naste.end = 'kna'; follow(S, L, 'arkivet'); expect(at().y).toBe(FILMS_AT.at(-1).y)
    follow(S, L, 'facklan'); expect(at().x).toBe(1); K.note = true; expect(Math.abs(at().x)).toBe(40)
  })
})

describe('the footsteps', () => {
  const walk = { rise: .5, step(a, x, z, o) { o.x = x; o.y = 0; o.z = z; o.wet = false; return true } }
  const make = (z = 400) => { const box = { to: { goals: [{ x: 0, z, y: null, r: .6 }] } }, me = { x: 0, y: 0, z: 0, gaze: 0 }, t = createTrail({ walk, goal: () => box.to, now: () => 0 }); return { t, me, box, run: (s, vz = 0) => { for (let q = 0; q < s; q += 1 / 30) { me.z += vz / 30; t.step(1 / 30, me) } } } }
  const lit = t => t.prints.filter((p, i) => t.glow[i] > .5)
  test('a long stretch, that stays while one runs along it, and then fades by itself', () => {
    const { t, me, run } = make(); expect(t.press(me)).toBe(true); run(7)
    expect(lit(t)[0].z).toBeLessThan(2); expect(lit(t).at(-1).z).toBeGreaterThan(SHOWN.long - 3); expect(lit(t).at(-1).z).toBeLessThan(SHOWN.long + 2)
    // (it neither grows nor goes as one runs)
    expect(Math.max(...t.glow)).toBe(1)
    const n = lit(t).length; run(10, 7.6); expect(lit(t).length).toBe(n); expect(t.prints.at(-1).z).toBeGreaterThan(me.z + 30)
    run(SHOWN.stay - 18); expect(lit(t).length).toBe(n)
    run(1 + SHOWN.fade * .75); expect(t.on).toBe(true); expect(lit(t)).toHaveLength(0)
    run(SHOWN.fade); expect(t.on).toBe(false)
  })
  test('T again lays a new one from where one is, for as long again', () => {
    const { t, me, run } = make(); t.press(me); run(30, 3); t.press(me); expect(t.on).toBe(true); run(7)
    expect(t.prints[0].z).toBeGreaterThan(89); run(SHOWN.stay - 10); expect(lit(t).length).toBeGreaterThan(100)
  })
  test('with nowhere to go there are none; on a ladder they wait until one is off it', () => {
    const { t, me, run, box } = make(), to = box.to
    box.to = null; expect(t.press(me)).toBe(false); run(1); expect(t.on).toBe(false)
    box.to = to; me.busy = true; t.press(me); run(2); expect(t.on).toBe(false); me.busy = false; run(1); expect(t.on).toBe(true)
  })
  test('they go sooner once one is there', () => {
    const { t, me, run } = make(20); t.press(me); run(1); expect(t.on).toBe(true); run(10, 2); run(SHOWN.fade); expect(t.on).toBe(false)
  })
  test('looking the other way, they begin there', () => {
    const { t, me, run } = make(); me.gaze = Math.PI; t.press(me); run(2)
    expect(t.lead).toBeGreaterThan(5); expect(t.prints[0].z).toBeLessThan(-2.5); expect(t.prints.length).toBeLessThanOrEqual(MOST)
  })
})
