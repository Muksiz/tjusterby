// What the footsteps lead to (src/story/wayfind.js), and how they come and go (src/story/trail.js)
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { activitiesOf } from '../src/story/activities.js'
import { freshStory, restoreStory } from '../src/story/state.js'
import { SHOWN, createTrail } from '../src/story/trail.js'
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
  test('another step is another key', () => {
    const S = freshStory(), K = S.missions.naste.side, key = () => wayTo(L, S, { x: 0, z: 0 }, site).key
    follow(S, L, 'facklan'); const first = key(); expect(key()).toBe(first); K.note = true; expect(key()).not.toBe(first)
  })
})

describe('the footsteps', () => {
  const walk = { rise: .5, step(a, x, z, o) { o.x = x; o.y = 0; o.z = z; o.wet = false; return true } }
  const make = () => { const at = { key: 'a', goals: [{ x: 0, z: 40, y: null, r: .6 }] }, box = { to: at }, me = { x: 0, y: 0, z: 0, gaze: 0, speed: 0 }; const t = createTrail({ walk, goal: () => box.to, now: () => 0 }); return { t, me, box, run: (s, vz = 0) => { for (let q = 0; q < s; q += 1 / 30) { me.z += vz / 30; t.step(1 / 30, me) } } } }
  const lit = t => t.prints.filter((p, i) => t.glow[i] > .5)
  test('come before one, follow along, go out behind, and are gone when one is there', () => {
    const { t, me, run } = make(); expect(t.press(me)).toBe(true); run(2)
    expect(lit(t)[0].z).toBeLessThan(2); expect(lit(t).at(-1).z).toBeGreaterThan(SHOWN.ahead - 2); expect(lit(t).at(-1).z).toBeLessThan(SHOWN.ahead + 3)
    run(10, 2); expect(t.on).toBe(true); expect(lit(t)[0].z).toBeGreaterThan(me.z - 5); expect(lit(t).at(-1).z).toBeGreaterThan(me.z + 10)
    run(10, 2); expect(t.on).toBe(false); run(2); expect(lit(t)).toHaveLength(0)
  })
  test('T again puts them out, and with nowhere to go there are none', () => {
    const { t, me, run, box } = make(); t.press(me); run(1); t.press(me); expect(t.on).toBe(false); run(1); expect(lit(t)).toHaveLength(0)
    box.to = null; expect(t.press(me)).toBe(false); expect(t.on).toBe(false)
  })
  test('off the way, or with another step to go to, they are laid anew; not in the air or on a ladder', () => {
    const { t, me, run, box } = make(); t.press(me); run(1)
    me.x = 12; me.busy = true; run(3); expect(t.prints[0].x).toBeLessThan(1)
    me.busy = false; run(2); expect(t.prints[0].x).toBeGreaterThan(9)
    box.to = { key: 'b', goals: [{ x: 12, z: -30, y: null, r: .6 }] }; run(2); expect(t.on).toBe(true); expect(t.prints.at(-1).z).toBeLessThan(-25)
  })
  test('those that turn one round stay until one sets off', () => {
    const { t, me, run } = make(); me.gaze = Math.PI; t.press(me); run(2)
    expect(t.lead).toBeGreaterThan(5); expect(t.glow[0]).toBeGreaterThan(.5); expect(t.prints[0].z).toBeLessThan(-2.5)
    run(1.5, 2); expect(t.glow[0]).toBe(0); expect(t.on).toBe(true)
  })
})
