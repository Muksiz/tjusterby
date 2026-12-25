// The four levels' own maps in the pause menu (src/story/mapsheet.js and each level's map beside its plan)
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { boardOf, freshMaps, linesOf, placeNames, reachOf, restoreMaps, visit } from '../src/story/mapsheet.js'
import { PLACES } from '../src/story/places.js'
import { eraseAll, freshStory, restoreStory } from '../src/story/state.js'
import { WRONG } from '../src/story/swimgames.js'
import * as bath from '../src/world/bath/bathmap.js'
import { ROOMS as HALLS, ROOM_IDS } from '../src/world/bath/bathplan.js'
import * as cabin from '../src/world/cabin/cabinmap.js'
import { ROOMS as CABIN } from '../src/world/cabin/cabinplan.js'
import * as dc from '../src/world/datacenter/dcmap.js'
import { LEVELS, LIFTS, ROOMS as DC, carId } from '../src/world/datacenter/dcrooms.js'
import { planNow } from '../src/world/datacenter/dcplan.js'
import * as oil from '../src/world/oil/oilmap.js'
import { storyGround } from '../src/world/oil/oilground.js'
import { HALL } from '../src/world/oil/oilcult.js'
import { SAUNA } from '../src/world/oil/oilside.js'
import { BRIDGE, HOLE_SPAWN, STORE } from '../src/world/oil/oilstory.js'
import { whereAt, lift, CONTROL } from '../src/world/oil/oilplan.js'

const ids = s => s.areas.map(a => a.id), hereOf = s => s.areas.filter(a => a.here).map(a => a.id)
const inBox = ([x0, x1, y0, y1], [x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1

test('the four levels have a map of their own, the house and the map outside none', () => {
  expect(Object.keys(PLACES).filter(id => PLACES[id].map).sort()).toEqual(['datacenter', 'emsalo', 'raffinaderi', 'simmaren'])
})

describe('what has been visited', () => {
  test('is told once, kept in the save and gone with the reset', () => {
    const S = freshStory()
    expect(visit(S.maps, 'simmaren', 'hall')).toBe(true); expect(visit(S.maps, 'simmaren', 'hall')).toBe(false); expect(visit(S.maps, 'simmaren', undefined)).toBe(false)
    visit(S.maps, 'emsalo', 'kok'); S.maps.looks = 3
    expect(restoreStory(JSON.parse(JSON.stringify(S))).maps).toEqual({ seen: { simmaren: ['hall'], emsalo: ['kok'] }, looks: 3 })
    const kept = new Map([['tjusterby-story', '1'], ['tjusterby-story-dev', '2'], ['other', '3']])
    eraseAll({ get length() { return kept.size }, key: i => [...kept.keys()][i], removeItem: k => kept.delete(k) })
    expect([...kept.keys()]).toEqual(['other'])
  })
  test('a broken or missing one is a new one', () => {
    for (const k of [undefined, null, 4, { looks: -1 }, { seen: { simmaren: 'hall' }, looks: 'x' }]) expect(restoreMaps(k)).toEqual(freshMaps())
    expect(restoreMaps({ seen: { simmaren: ['hall', 'hall', 7] } }).seen.simmaren).toEqual(['hall'])
  })
})

describe('the simhall', () => {
  const st = id => { const { box: [a, b, c, d], y } = HALLS[id]; return { room: id, x: (a + b) / 2, z: (c + d) / 2, y } }
  test('only visited rooms are on it, and the dot is in the one the player is in', () => {
    expect(ids(bath.sheet({ seen: [], st: st('aula') }))).toEqual([])
    for (const id of ROOM_IDS) {
      const s = bath.sheet({ seen: ['hall', id], st: st(id), cleared: ['karta'] })
      expect(ids(s).sort()).toEqual([...new Set(['hall', id])].sort()); expect(hereOf(s)).toEqual([id])
      expect(inBox(reachOf({ areas: s.areas.filter(a => a.here) }), s.dot)).toBe(true)
    }
  })
  test('no room lies over another, though the entrance floor is over the pools', () => {
    const boxes = bath.sheet({ seen: ROOM_IDS, st: st('hall') }).areas.map(a => reachOf({ areas: [a] }))
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(a[0] < b[1] - .01 && a[1] > b[0] + .01 && a[2] < b[3] - .01 && a[3] > b[2] + .01).toBe(false)
  })
  test('it does not give the game about the wrong maps away before it is won', () => {
    const at = { room: 'labyrint', x: WRONG.x, z: WRONG.z, y: 0 }, s = bath.sheet({ seen: ['labyrint'], st: at }), won = bath.sheet({ seen: ['labyrint'], st: at, cleared: ['karta'] })
    expect(s.dot).toBe(null); expect(hereOf(s)).toEqual(['labyrint']); expect(s.areas[0].shapes).toHaveLength(1)
    expect(won.dot).toEqual([WRONG.x, WRONG.z]); expect(won.areas[0].shapes.length).toBeGreaterThan(20)
  })
  test('room 34 is on no map', () => {
    const lost = { ...st('labyrint'), lost: true }
    expect(bath.where(lost)).toBe(null); expect(bath.sheet({ seen: ['labyrint'], st: lost, cleared: ['karta'] }).dot).toBe(null)
  })
})

test('the cabin: each room on its floor, the yard beside', () => {
  for (const [id, r] of Object.entries(CABIN)) {
    if (id === 'kok' || id === 'loft') continue // (their middles are in the pantry's corner and on the stairs' hole)
    const at = { x: (r.box[0] + r.box[1]) / 2, z: (r.box[2] + r.box[3]) / 2, y: r.y }
    expect(cabin.where(at)).toEqual({ id })
    const s = cabin.sheet({ seen: [id], st: at }); expect(ids(s)).toEqual([id]); expect(inBox(reachOf({ areas: s.areas }), s.dot)).toBe(true)
  }
  expect(cabin.where({ x: 1, z: 11, y: -.5 })).toEqual({ id: 'ute' })
  // up the stairs one goes from the hall to the loft
  expect([.2, 2.4].map(y => cabin.where({ x: 2, z: 2, y }).id)).toEqual(['hall', 'loft'])
})

describe('the refinery', () => {
  const at = (x, z, y = lift(x, z)) => ({ x, z, y, room: whereAt(x, z, y) })
  test('every part is found where it stands, and only then shown', () => {
    storyGround(true)
    const spots = { control: at(CONTROL.x, CONTROL.z), store: at(STORE.x0 + 10, 10, 0), sauna: at(SAUNA.x, SAUNA.z), under: at(HALL.x, HALL.z, HALL.y), old: at(HOLE_SPAWN.x, HOLE_SPAWN.z), bridge: at(BRIDGE.x, BRIDGE.to - 1, STORE.h) }
    for (const [id, st] of Object.entries(spots)) { expect([id, oil.where(st)?.id]).toEqual([id, id]); expect(ids(oil.sheet({ seen: [id], st }))).toEqual([id]) }
    // the roof of the warehouse is the warehouse
    expect(oil.where(at(STORE.x0 + 10, 10, STORE.h)).id).toBe('store')
    // units and tank yards that share a name are told apart
    for (const a of oil.AREAS.filter(a => /^(unit|bund|flare|shed)/.test(a.id))) { const r = reachOf({ areas: [a] }), x = (r[0] + r[1]) / 2, z = (r[2] + r[3]) / 2; expect(oil.where(at(x, z))?.id).toBe(a.id) }
    // (the old part has one name, down in its wood and up on what stands there)
    for (const up of [0, 8]) expect(at(HOLE_SPAWN.x, HOLE_SPAWN.z, lift(HOLE_SPAWN.x, HOLE_SPAWN.z) + up).room).toBe('Gamla delen')
    expect(oil.sheet({ seen: ['old'], st: at(HOLE_SPAWN.x, HOLE_SPAWN.z) }).say).toBe(''); expect(oil.sheet({ seen: [], st: at(CONTROL.x, CONTROL.z) }).say).toBe('Kontrollbyggnaden')
    storyGround(false)
  })
  test('nothing tells of the secrets before they are found', () => {
    const seen = oil.AREAS.map(a => a.id).filter(id => id !== 'under' && id !== 'sauna'), s = oil.sheet({ seen, st: { x: 0, z: 0, y: 0, room: 'Sköldviks raffinaderi' } })
    expect(ids(s)).not.toContain('under'); expect(JSON.stringify(s)).not.toContain('hidden'); expect(JSON.stringify(s)).not.toContain('Cistern 35')
  })
})

describe('the data center', () => {
  const st = id => { const { box: [a, b, c, d], y } = DC[id]; return { id, x: (a + b) / 2, z: (c + d) / 2, y } }
  const names = s => Object.fromEntries(s.areas.map(a => [a.id, a.name]))
  test('the first look is true: every room in its place and the dot where one is', () => {
    for (const id of Object.keys(DC)) if (id !== 'schakt' && id !== 'vit') {
      const s = dc.sheet({ seen: dc.IDS, st: st(id), look: 0 })
      expect(s.floor).toBe(DC[id].plan); expect(hereOf(s)).toEqual([id]); expect(s.dot).toEqual([st(id).x, st(id).z]); expect(names(s)[id]).toBe(DC[id].name)
      expect(ids(s)).not.toContain('finns inte')
    }
  })
  test('after that it lies: rooms change places, one is not there, the dot is off now and then, but not always', () => {
    let swapped = 0, fake = 0, off = 0
    for (let look = 1; look <= 60; look++) {
      const s = dc.sheet({ seen: dc.IDS, st: st('skog'), look }), n = names(s), called = id => DC[id.replace(/^schakt\d$/, 'schakt')].name, real = ids(s).filter(id => id !== 'finns inte')
      expect(dc.sheet({ seen: dc.IDS, st: st('skog'), look })).toEqual(s) // (it holds still while one reads it)
      expect(real.map(id => n[id]).sort()).toEqual(real.map(called).sort())
      if (real.some(id => n[id] !== called(id))) swapped++
      if (n['finns inte']) fake++
      if (s.dot[0] !== st('skog').x) off++
    }
    expect(swapped).toBe(60); expect(fake).toBeGreaterThan(10); expect(fake).toBeLessThan(50); expect(off).toBeGreaterThan(8); expect(off).toBeLessThan(40)
  })
  test('rooms that are not there stand where there is nothing', () => {
    for (const [plan, { box: a }] of [...Object.entries(dc.FAKES), [3, dc.HOME]]) for (const r of Object.values(DC)) if (r.plan === +plan || r.plan === null) expect(a[0] < r.box[1] && a[1] > r.box[0] && a[2] < r.box[3] && a[3] > r.box[2]).toBe(false)
  })
  test('one\'s own house is on floor −3 and nowhere else', () => {
    for (let f = 0; f < 5; f++) expect(ids(dc.sheet({ seen: dc.IDS, st: st('entre'), look: 2, floor: f })).includes('hemma')).toBe(f === 3)
  })
  test('the floors: only those one has been on, the one one is on first, and the last a white page', () => {
    const s = dc.sheet({ seen: ['entre', 'hall', 'skog'], st: st('skog') })
    expect(s.floors).toEqual([{ at: 0, label: '0', here: false }, { at: 2, label: '−2', here: true }]); expect(s.floor).toBe(2)
    const up = dc.sheet({ seen: ['entre', 'hall', 'skog'], st: st('skog'), floor: 0 })
    expect(ids(up).sort()).toEqual(['entre', 'hall']); expect(up.dot).toBe(null)
    expect(dc.sheet({ seen: ['entre'], st: st('entre'), floor: 5 }).floor).toBe(0)
    expect(dc.sheet({ seen: ['vit'], st: st('vit') })).toMatchObject({ blank: true, areas: [], dot: [0, 0], floor: 5 })
  })
  test('the shaft counts floor by floor, and a lift as the room it stands by', () => {
    LEVELS.forEach((y, i) => expect(dc.where({ id: 'schakt', x: 0, z: 0, y: y + .4 })).toEqual({ id: `schakt${i}` }))
    const { rooms } = planNow()
    for (const l of LIFTS) l.stops.forEach((s, n) => { expect(rooms[carId(l, n)]).toBeDefined(); expect(dc.where({ id: carId(l, n), x: s.x, z: s.z, y: s.y })?.id.replace(/\d$/, '')).toBe(s.room.replace(/\d$/, '')) })
  })
})

describe('the sheet in the window', () => {
  test('all of it is in sight, inside the margins', () => {
    for (const size of [{ w: 810, h: 740 }, { w: 360, h: 500 }]) {
      const r = [-122, 112, -94, 83], b = boardOf(r, size, [74, 30, 46])
      expect((b.x1 - b.x0) * b.s).toBeCloseTo(size.w); expect((b.z1 - b.z0) * b.s).toBeCloseTo(size.h)
      expect((r[0] - b.x0) * b.s).toBeGreaterThan(29.9); expect((r[2] - b.z0) * b.s).toBeGreaterThan(73.9); expect((b.z1 - r[3]) * b.s).toBeGreaterThan(45.9)
    }
  })
  test('names are broken at their words, and never lie over each other', () => {
    expect(linesOf('Damernas omklädningsrum')).toEqual([['Damernas omklädningsrum'], ['Damernas', 'omklädningsrum']])
    const wide = (t, px) => t.length * px * .55, size = { w: 300, h: 200 }, list = [{ id: 'a', name: 'Storstugan', box: [10, 110, 10, 60] }, { id: 'b', name: 'Köket', here: true, box: [10, 110, 20, 70] }, { id: 'c', name: 'Gång', box: [200, 215, 20, 150] }]
    const out = placeNames(list, { wide, size })
    expect(out[0].id).toBe('b'); expect(out.find(n => n.id === 'c').turned).toBe(true)
    expect(placeNames([{ id: 'a', name: 'Forskningslaboratoriet', box: [140, 160, 90, 110] }], { wide, size })).toEqual([])
    expect(placeNames([{ id: 'a', name: 'Forskningslaboratoriet', box: [140, 160, 90, 110] }], { wide, size, beside: true })).toHaveLength(1)
  })
})
