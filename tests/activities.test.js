// What there is to do in the four levels (src/story/activities.js), and its marks on their maps (src/story/mapsheet.js)
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { KINDS, activitiesOf } from '../src/story/activities.js'
import { marksOn, reachOf, spread } from '../src/story/mapsheet.js'
import { STEPS } from '../src/story/naste.js'
import { sideOf } from '../src/story/side.js'
import { freshStory } from '../src/story/state.js'
import * as dc from '../src/world/datacenter/dcmap.js'
import { ROOMS as DC } from '../src/world/datacenter/dcrooms.js'
import { HALL } from '../src/world/oil/oilcult.js'
import { CONTROL } from '../src/world/oil/oilground.js'
import { OWNER } from '../src/world/oil/oilbensa.js'
import { KEYS_AT, UNLOCKS } from '../src/world/oil/oilkeys.js'
import { DRUMS_AT, SPEAKER } from '../src/world/oil/oilside.js'
import { HOLE, STORE, THEFT } from '../src/world/oil/oilstory.js'
import * as oil from '../src/world/oil/oilmap.js'

const get = (level, S, id) => activitiesOf(level, S).find(a => a.id === id), ids = (level, S) => activitiesOf(level, S).map(a => a.id)
const whole = list => { expect(new Set(list.map(a => a.id)).size).toBe(list.length); for (const a of list) { expect(Object.keys(KINDS)).toContain(a.kind); expect(typeof a.text).toBe('string'); for (const k of ['title', 'place']) expect([a.id, k, !!a[k]]).toEqual([a.id, k, true]); if (a.at) expect([a.id, Number.isFinite(a.at.x + a.at.z)]).toEqual([a.id, true]) } }

describe('the refinery', () => {
  test('all of it from the start, but the blinking control building', () => {
    const S = freshStory(), list = activitiesOf('raffinaderi', S), K = S.missions.naste.side
    whole(list); expect(list[0]).toMatchObject({ id: 'naste', kind: 'main', done: false })
    expect(list).toHaveLength(sideOf(K).length + 1); expect(JSON.stringify(list)).not.toMatch(/blinkar/)
  })
  test('the main mission is where its step is', () => {
    const S = freshStory(), M = S.missions.naste, at = () => get('raffinaderi', S, 'naste').at
    for (const step of STEPS) { M.step = step; whole(activitiesOf('raffinaderi', S)) }
    M.step = 'lager'; expect(at().x > STORE.x0 && at().x < STORE.x1 && at().z > STORE.z0 && at().z < STORE.z1).toBe(true)
    M.step = 'tak'; M.photos.skepp = 'x'; const n = at(); expect(n.x > STORE.x0 && n.z > STORE.z0).toBe(true); M.photos.fat = 'x'; expect(Math.hypot(at().x - THEFT.x, at().z - THEFT.z)).toBeLessThan(3); M.bensa = 'famnen'; expect(Math.hypot(at().x - OWNER.x, at().z - OWNER.z)).toBeLessThan(2); M.bensa = 'hemma'; expect(Math.hypot(at().x - KEYS_AT.x, at().z - KEYS_AT.z)).toBeLessThan(2); M.keys = 'har'; expect(Math.hypot(at().x - UNLOCKS.x, at().z - UNLOCKS.z)).toBeLessThan(2); M.keys = 'oppen'; expect(at()).toEqual({ x: CONTROL.x, z: CONTROL.z }); M.cult = 'mote'; expect(at()).toEqual({ x: HALL.x, z: HALL.z })
    M.end = 'kna'; expect(at()).toEqual({ x: HOLE.x, z: HOLE.z })
    M.done = true; expect(get('raffinaderi', S, 'naste')).toMatchObject({ done: true, text: 'Redaktören får sina bilder' })
  })
  test('a game is where one goes next', () => {
    const S = freshStory(), K = S.missions.naste.side, xz = ({ x, z }) => ({ x, z })
    const tune = () => get('raffinaderi', S, 'cisternerna').at; expect(tune()).toEqual(xz(SPEAKER)); K.heard = true; expect(tune()).toEqual(xz(DRUMS_AT[0]))
  })
})

test('the data center tells only of the mazes one has been in', () => {
  const S = freshStory(); expect(activitiesOf('datacenter', S)).toEqual([]); expect(activitiesOf('home', S)).toEqual([])
  S.maps.seen.datacenter = ['skog', 'papper', 'hall']; expect(ids('datacenter', S)).toEqual(['hall', 'papper']); whole(activitiesOf('datacenter', S))
})

describe('the marks', () => {
  test("the refinery marks are on the sheet before the areas are visited", () => {
    const marks = activitiesOf("raffinaderi", freshStory())
    const o = oil.sheet({ seen: [], st: { x: 0, z: 0, y: 0, room: "" }, marks })
    expect(o.marks.length).toBe(marks.length)
    expect(o.areas).toEqual([])
  })
  test('in the data center lie as its map does: in the room that is called so', () => {
    const S = freshStory(); S.maps.seen.datacenter = dc.IDS; const marks = activitiesOf('datacenter', S); let moved = 0
    for (let look = 0; look < 30; look++) for (let floor = 0; floor < 5; floor++) {
      const s = dc.sheet({ seen: dc.IDS, st: { id: 'entre', x: 0, z: 84, y: 0 }, look, floor, marks })
      expect(s.marks.map(m => m.id).sort()).toEqual(marks.filter(m => m.at.floor === floor).map(m => m.id).sort())
      for (const m of s.marks) { const a = s.areas.find(q => { const [x0, x1, y0, y1] = reachOf({ areas: [q] }); return m.at[0] > x0 && m.at[0] < x1 && m.at[1] > y0 && m.at[1] < y1 }); expect(a.name).toBe(DC[m.id].name); if (a.id !== m.id) { moved++; expect(look).toBeGreaterThan(0) } }
    }
    expect(moved).toBeGreaterThan(0)
  })
  test('without a place are not on it', () => { expect(marksOn([{ id: 'a', at: null }, { id: 'b', at: { x: 1, z: 2 } }], p => p.x > 5 ? null : [p.x, p.z])).toEqual([{ id: 'b', at: [1, 2] }]) })
  test('that lie on each other or on the player move apart, the player stays', () => {
    const still = [50, 50], out = spread([[0, 0], [0, 0], [5, 0], [50, 50], [200, 0]], 20, still), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
    for (const [i, a] of out.entries()) { expect(far(a, still)).toBeGreaterThan(19); for (const b of out.slice(i + 1)) expect(far(a, b)).toBeGreaterThan(19) }
    expect(out[4]).toEqual([200, 0]); expect(still).toEqual([50, 50])
  })
})

test('the cabin tells of its mission, and of the clues only as they are come across, where they were', () => {
  const S = freshStory(), M = S.missions.emsalo, all = () => { const list = activitiesOf('emsalo', S); whole(list); return list }
  expect(all().map(a => a.kind)).toEqual(['main'])
  M.bok = M.burkar = true; expect(all().filter(a => a.kind === 'clue').map(a => a.id)).toEqual(['bok', 'burkar'])
  for (const a of all().slice(1)) expect([a.at.x, a.at.z].every(Number.isFinite)).toBe(true)
  M.panel = true; expect(all().find(a => a.id === 'bok').done).toBe(true)
})
