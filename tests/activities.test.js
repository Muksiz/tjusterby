// What there is to do in the four levels (src/story/activities.js), and its marks on their maps (src/story/mapsheet.js)
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { KINDS, activitiesOf } from '../src/story/activities.js'
import { marksOn, reachOf, spread } from '../src/story/mapsheet.js'
import { STEPS } from '../src/story/naste.js'
import { FILMS, FILM_WAITS, sideOf } from '../src/story/side.js'
import { freshStory } from '../src/story/state.js'
import { STEPS as SWIM } from '../src/story/swim.js'
import { GAMES, WRONG } from '../src/story/swimgames.js'
import * as bath from '../src/world/bath/bathmap.js'
import { ROOMS as HALLS } from '../src/world/bath/bathplan.js'
import * as dc from '../src/world/datacenter/dcmap.js'
import { ROOMS as DC } from '../src/world/datacenter/dcrooms.js'
import { HALL } from '../src/world/oil/oilcult.js'
import { CONTROL } from '../src/world/oil/oilground.js'
import { OWNER, THEFT } from '../src/world/oil/oilbensa.js'
import { FILMS_AT, VALVES } from '../src/world/oil/oilside.js'
import { HOLE, STORE } from '../src/world/oil/oilstory.js'
import * as oil from '../src/world/oil/oilmap.js'

const get = (level, S, id) => activitiesOf(level, S).find(a => a.id === id), ids = (level, S) => activitiesOf(level, S).map(a => a.id)
const whole = list => { expect(new Set(list.map(a => a.id)).size).toBe(list.length); for (const a of list) { expect(Object.keys(KINDS)).toContain(a.kind); for (const k of ['title', 'text', 'place']) expect([a.id, k, !!a[k]]).toEqual([a.id, k, true]); if (a.at) expect([a.id, Number.isFinite(a.at.x + a.at.z)]).toEqual([a.id, true]) } }

describe('the refinery', () => {
  test('all of it from the start, but the secrets', () => {
    const S = freshStory(), list = activitiesOf('raffinaderi', S), K = S.missions.naste.side
    whole(list); expect(list[0]).toMatchObject({ id: 'naste', kind: 'main', done: false })
    expect(list).toHaveLength(sideOf(K).length); expect(JSON.stringify(list)).not.toMatch(/Cistern 35|blinkar/)
    K.knocked = true; expect(ids('raffinaderi', S)).toContain('bastun'); whole(activitiesOf('raffinaderi', S))
  })
  test('the main mission is where its step is', () => {
    const S = freshStory(), M = S.missions.naste, at = () => get('raffinaderi', S, 'naste').at
    for (const step of STEPS) { M.step = step; whole(activitiesOf('raffinaderi', S)) }
    M.step = 'lager'; expect(at().x > STORE.x0 && at().x < STORE.x1 && at().z > STORE.z0 && at().z < STORE.z1).toBe(true)
    M.step = 'tak'; M.photos.skepp = 'x'; expect(at()).toEqual({ x: THEFT.x, z: THEFT.z }); M.bensa = 'famnen'; expect(Math.hypot(at().x - OWNER.x, at().z - OWNER.z)).toBeLessThan(2); M.bensa = 'hemma'; expect(at()).toEqual({ x: CONTROL.x, z: CONTROL.z }); M.cult = 'mote'; expect(at()).toEqual({ x: HALL.x, z: HALL.z })
    M.end = 'kna'; expect(at()).toEqual({ x: HOLE.x, z: HOLE.z })
    M.done = true; expect(get('raffinaderi', S, 'naste')).toMatchObject({ done: true, text: 'Redaktören får sina bilder' })
  })
  test('a side mission is where one goes next', () => {
    const S = freshStory(), K = S.missions.naste.side, xz = ({ x, z }) => ({ x, z })
    const archive = () => get('raffinaderi', S, 'arkivet')
    const all = FILMS.length, last = all - 1
    for (let n = 0; n < last; n++) { K.films = FILMS.slice(0, n).map(f => f.n); expect(archive()).toMatchObject({ progress: n ? `${n} av ${all}` : '', at: xz(FILMS_AT[n]), text: FILMS[n].go, place: FILMS[n].place }) }
    // (the last: nothing is told of the hall before one has knelt in it)
    K.films.push(FILMS[last - 1].n); expect(archive()).toMatchObject({ progress: `${last} av ${all}`, at: { x: CONTROL.x, z: CONTROL.z }, text: FILM_WAITS, done: false })
    S.missions.naste.end = 'kna'; expect(archive()).toMatchObject({ at: xz(FILMS_AT[last]), text: FILMS[last].go }); K.films.push(FILMS[last].n); expect(archive()).toMatchObject({ done: true, progress: `${all} av ${all}` })
    K.note = true; K.turned = 1; expect(get('raffinaderi', S, 'facklan').at).toEqual(xz(VALVES[1]))
  })
})

describe('the simhall', () => {
  test('only the main mission until the rooms open, then every game', () => {
    const S = freshStory(), M = S.missions.simmaren
    for (const step of SWIM) { M.step = step; whole(activitiesOf('simmaren', S)); if (step !== 'fritt') expect(ids('simmaren', S)).toEqual(['simmaren']) }
    expect(activitiesOf('simmaren', S).filter(a => a.kind === 'game').map(a => a.id)).toEqual(GAMES.map(g => g.id))
    M.cleared = GAMES.map(g => g.id); expect(activitiesOf('simmaren', S).filter(a => a.kind !== 'other').every(a => a.done)).toBe(true)
  })
  test('each stands in its room, the light one dives to too', () => {
    const S = freshStory(), M = S.missions.simmaren, inside = a => { const [x0, x1, z0, z1] = HALLS[a.at.room].box; return a.at.x >= x0 && a.at.x <= x1 && a.at.z >= z0 && a.at.z <= z1 }
    M.step = 'fritt'; for (const a of activitiesOf('simmaren', S)) if (a.at) expect([a.id, inside(a)]).toEqual([a.id, true])
    M.step = 'dyk'; for (M.dives = 0; M.dives < 5; M.dives++) expect(inside(get('simmaren', S, 'simmaren'))).toBe(true)
  })
  test('Fel karta is not given away before it is won', () => {
    const S = freshStory(), M = S.missions.simmaren, right = { x: WRONG.x, z: WRONG.z }; M.step = 'fritt'
    expect(get('simmaren', S, 'karta').at).not.toMatchObject(right); M.cleared = ['karta']; expect(get('simmaren', S, 'karta').at).toMatchObject(right)
  })
})

test('the data center tells only of the mazes one has been in, the cabin of nothing', () => {
  const S = freshStory(); expect(activitiesOf('datacenter', S)).toEqual([]); expect(activitiesOf('emsalo', S)).toEqual([]); expect(activitiesOf('home', S)).toEqual([])
  S.maps.seen.datacenter = ['skog', 'papper', 'hall']; expect(ids('datacenter', S)).toEqual(['hall', 'papper']); whole(activitiesOf('datacenter', S))
})

describe('the marks', () => {
  test('are on the sheet with all in sight, faint where one has not been', () => {
    const S = freshStory(); S.missions.simmaren.step = 'fritt'
    const marks = activitiesOf('simmaren', S), s = bath.sheet({ seen: ['hall'], st: { room: 'hall', x: 0, z: -20, y: 0 }, marks }), [x0, x1, y0, y1] = reachOf(s)
    expect(s.marks).toHaveLength(marks.filter(m => m.at).length); expect(s.marks.find(m => m.id === 'kapp').faint).toBe(false); expect(s.marks.find(m => m.id === 'kafe').faint).toBe(true)
    for (const { at: [x, y] } of s.marks) expect(x >= x0 && x <= x1 && y >= y0 && y <= y1).toBe(true)
    // (the rooms still come only when visited)
    expect(s.areas.map(a => a.id)).toEqual(['hall'])
    const o = oil.sheet({ seen: [], st: { x: 0, z: 0, y: 0, room: '' }, marks: activitiesOf('raffinaderi', S) }); expect(o.marks.length).toBe(activitiesOf('raffinaderi', S).length); expect(o.areas).toEqual([])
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
