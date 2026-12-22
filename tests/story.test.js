// The story (story.html, docs/story-mode.md): its mail and saves, the map's regions and view, the desk at home and the
// first mission, played from the gate to the hall
import './canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gridAt, pack, unpack } from '../src/story/pack.js'
import { REGIONS, RECT, explored, regionAt } from '../src/story/regions.js'
import { createMapCam, MAX } from '../src/story/mapcam.js'
import { MAILS, MISSIONS, TIP_AT, freshStory, inbox, missionsOf, readMail, restoreStory, tickStory, unread } from '../src/story/state.js'
import { CLUES, CROWD, HALL_DOOR, MY_SEAT, SCENE_END, STEPS, cluesFor, createNaste, freshNaste, hallSeats, heightOf, sceneAt } from '../src/story/naste.js'
import { landView } from '../src/story/view.js'
import { GATE_AT, ground, lift } from '../src/world/oilground.js'
import { SPAWN, buildPlan } from '../src/world/oilplan.js'
import { createEnv } from '../src/world/oilwalk.js'
import { reach } from '../src/world/oilreach.js'
import { HOME_LAYOUT, HOME_SPAWN, createHomeEnv, deskSeat, nearestHomeInteractable, stepHomeWalk } from '../src/world/homeplan.js'
import { createSite } from '../src/world/oilkit.js'
import { createNasteWorld } from '../src/story/nasteworld.js'

const file = f => new Uint8Array(readFileSync(join(import.meta.dir, '../public/story', f)))
const inflate = async f => new Uint8Array(await new Response(new Blob([file(f)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())

describe('the mail', () => {
  test('the welcome is there at once, the tip a little later, once each', () => {
    const S = freshStory()
    expect(tickStory(S, .1).map(m => m.id)).toEqual(['jobbet'])
    expect(tickStory(S, .1)).toEqual([])
    expect(missionsOf(S)).toEqual([])
    expect(tickStory(S, TIP_AT).map(m => m.id)).toEqual(['naste'])
    expect(unread(S)).toBe(2)
    expect(inbox(S)[0].id).toBe('naste')
    expect(readMail(S, 'naste')).toBe(true); expect(readMail(S, 'naste')).toBe(false); expect(readMail(S, 'torsdag')).toBe(false)
    expect(unread(S)).toBe(1)
    expect(missionsOf(S)[0]).toMatchObject({ id: 'naste', state: 'new' })
  })
  test('the editor is back when the mission is over', () => {
    const S = freshStory(); tickStory(S, TIP_AT); S.missions.naste.done = true
    expect(tickStory(S, .1).map(m => m.id)).toEqual(['torsdag'])
    expect(missionsOf(S)[0].state).toBe('done')
  })
  test('a kept story comes back whole, a broken one starts over', () => {
    const S = freshStory(); tickStory(S, TIP_AT); readMail(S, 'jobbet'); Object.assign(S.missions.naste, { begun: true, step: 'clues', clues: ['bricka'], photos: { bricka: 'data:x' } })
    expect(restoreStory(JSON.parse(JSON.stringify(S)))).toEqual(S)
    for (const bad of [null, 7, 'x', {}, { v: 0 }]) expect(restoreStory(bad)).toEqual(freshStory())
    expect(restoreStory({ v: 1, mails: { gone: {} }, missions: { naste: { clues: 3 } } })).toEqual(freshStory())
  })
  test('every mission a mail gives exists', () => { for (const m of MAILS) if (m.mission) expect(MISSIONS[m.mission]).toBeDefined() })
})

describe('the map', () => {
  const { open } = freshStory()
  test('Tjusterby and the west are open from the start, the rest is dim', () => {
    for (const [x, z] of [[936.7, 505.7], [784, 1556], [855, 1500], [0, 0], [100, 2400], [1000, 100]]) expect(explored(open, x, z)).toBe(true)
    for (const [x, z] of [[1560, 480], [1367, 100], [1400, 1700], [2800, 1500], [3000, 100]]) expect(explored(open, x, z)).toBe(false)
  })
  test('the regions share the board between them', () => {
    const area = P => Math.abs(P.reduce((s, [x, z], i) => { const [u, v] = P[(i + 1) % P.length]; return s + x * v - u * z }, 0)) / 2
    const board = (RECT.x1 - RECT.x0) * (RECT.z1 - RECT.z0)
    expect(REGIONS.reduce((s, r) => s + area(r.poly), 0) / board).toBeCloseTo(1, 6)
    for (let x = RECT.x0 + 7; x < RECT.x1; x += 61) for (let z = RECT.z0 + 7; z < RECT.z1; z += 61) expect(regionAt(x, z)).not.toBeNull()
  })
  test('missions lie where the player may go', () => { for (const m of Object.values(MISSIONS)) expect(explored(open, ...m.at)).toBe(true) })
  test('a zoom keeps what is under the pointer there, all the way', () => {
    const c = createMapCam(RECT, { w: 1200, h: 800 }); c.look(900, 900, 1, true)
    const p = c.toMap(300, 200); c.zoom(3, 300, 200)
    for (let i = 0; i < 90; i++) { c.step(1 / 60); const q = c.toMap(300, 200); expect(Math.hypot(q[0] - p[0], q[1] - p[1])).toBeLessThan(.01) }
    expect(c.at.s).toBeCloseTo(3, 3); expect(c.step(1 / 60)).toBe(false)
  })
  test('it never shows past the board, and never comes too near', () => {
    const c = createMapCam(RECT, { w: 1200, h: 800 }); c.zoom(1e-4); c.look(-1e5, 1e5, 0, true)
    expect(c.toMap(0, 0)[0]).toBeGreaterThanOrEqual(RECT.x0 - 1e-6); expect(c.toMap(1200, 800)[1]).toBeLessThanOrEqual(RECT.z1 + 1e-6)
    c.zoom(1e6); expect(c.to.s).toBe(MAX)
  })
  test('let go of in motion it slides on and stops', () => {
    const c = createMapCam(RECT, { w: 1200, h: 800 }); c.look(900, 900, 2, true); c.fling(-600, 0); let n = 0
    while (c.step(1 / 60)) expect(++n).toBeLessThan(400)
    expect(c.at.x).toBeGreaterThan(930)
  })
})

describe('the baked files', () => {
  test('pack and unpack', () => {
    const a = { h: new Int16Array([5, 900, -32000, 32000]), k: new Uint8Array([1, 2, 3]), f: new Float32Array([1.5, -2]) }, { meta, arrays } = unpack(pack({ hej: 'å' }, a))
    expect(meta.hej).toBe('å'); for (const k in a) expect([...arrays[k]]).toEqual([...a[k]])
    expect(gridAt({ x0: 0, z0: 0, step: 2, w: 2, h: 2 }, [0, 10, 20, 30], 1)(1, 1)).toBe(15)
  })
  test('the land round the refinery and the picture of the map are there', async () => {
    const view = landView(unpack(await inflate('land.bin')))
    expect(view.idx.length).toBe(view.G.w * view.G.h); expect(view.houses.length).toBeGreaterThan(1000)
    expect(Number.isFinite(view.height(855, 1556))).toBe(true); expect(view.roads.some(r => r.kind === 'e18')).toBe(true)
    for (const f of ['home.bin', 'map.webp']) expect(existsSync(join(import.meta.dir, '../public/story', f))).toBe(true)
  })
})

describe('the desk at home', () => {
  const { desk } = HOME_LAYOUT
  test('it is in the way only in the story, and can be reached there', () => {
    // (walked at from the bed's side, with the real steps)
    const walk = env => { const me = { ...HOME_SPAWN, x: .3, z: desk.z, yaw: Math.PI / 2 }; for (let i = 0; i < 240; i++) stepHomeWalk(me, { f: 1, s: 0 }, 1 / 60, env); return me.x }
    expect(walk(createHomeEnv({ desk: true }))).toBeGreaterThan(desk.x + desk.d / 2); expect(walk(createHomeEnv())).toBeLessThan(desk.x + desk.d / 2)
    expect(nearestHomeInteractable(.1, desk.z, { yaw: Math.PI / 2, y: 0 })?.id).toBe('computer')
    expect(nearestHomeInteractable(.1, desk.z, { yaw: Math.PI / 2, y: 0, not: it => it.id === 'computer' })?.id).not.toBe('computer')
  })
  test('sitting down goes from where one stood to right before the screen, the short way round', () => {
    const from = { x: .2, y: 1.8, z: -3, yaw: -3, pitch: -.3 }
    expect(deskSeat(from, 0)).toEqual(from)
    const p = deskSeat(from, 1)
    expect(p.y).toBeCloseTo(desk.screen.y, 6); expect(p.z).toBeCloseTo(desk.z, 6); expect(Math.cos(p.yaw - Math.PI / 2)).toBeCloseTo(1, 6); expect(Math.abs(p.yaw - from.yaw)).toBeLessThanOrEqual(Math.PI)
  })
})

describe('Välkommen till familjen', () => {
  const { site } = buildPlan(), world = createNasteWorld(createNaste(freshNaste()), {})
  world.dress(site)
  const env = createEnv(site, ground)

  test('played through: the clues in any order, and no way out but the hall', () => {
    const kept = freshNaste(), steps = [], M = createNaste(kept, { onStep: s => steps.push(s) })
    M.begin()
    expect(M.find('bordet')).toBe(false); expect(M.shut).toBe(false)
    expect(M.find('bricka')).toBe(true); expect(M.find('bricka')).toBe(false)
    for (const id of ['loggen', 'bordet', 'parmen']) { expect(M.step).toBe('clues'); expect(M.find(id)).toBe(true) }
    expect(M.step).toBe('pump'); expect(M.sit()).toBe(false); expect(M.at(HALL_DOOR.x, HALL_DOOR.z)).toBe(false)
    M.find('ringen'); expect(M.shut).toBe(true); expect(M.at(-60, 300)).toBe(false)
    expect(M.at(GATE_AT.x + 9, GATE_AT.z + 17)).toBe(true); expect(M.step).toBe('hall')
    expect(M.finish()).toBe(false); expect(M.sit()).toBe(true); expect(M.finish()).toBe(true)
    expect(kept.done).toBe(true); expect(steps).toEqual(STEPS.slice(1))
    M.begin(); expect(kept).toEqual({ ...freshNaste(), begun: true })
  })
  test('taken up again where it was left', () => {
    const M = createNaste({ ...freshNaste(), begun: true, step: 'clues', clues: ['bricka', 'loggen'] }); M.begin()
    expect(M.open().map(c => c.id)).toEqual(['bordet', 'parmen']); expect(M.goal).toContain('1 av 3')
  })
  test('everything to find and the seat can be walked to from the gate', () => {
    const { at } = reach(env, { from: [SPAWN.x, ground(SPAWN.x, SPAWN.z), SPAWN.z], area: [-216, -10, -40, 440] })
    for (const s of site.spots.filter(q => q.clue)) {
      // (somewhere within reach of it, not on it: there is a desk or a ring there)
      let near = false; for (let a = 0; a < 16; a++) for (const d of [0, .4, .75]) near ||= at(s.x + Math.cos(a / 8 * Math.PI) * s.r * d, s.z + Math.sin(a / 8 * Math.PI) * s.r * d, s.y)
      expect([s.id, near]).toEqual([s.id, true])
    }
  }, 60000)
  test('the last scene: turned round, they have stood up, then the dark', () => {
    expect(sceneAt(0)).toMatchObject({ turn: 0, up: false, dark: 0, said: 0, over: false })
    expect(sceneAt(9.5)).toMatchObject({ turn: 1, up: true, said: 3, over: false }); expect(sceneAt(SCENE_END)).toMatchObject({ dark: 1, over: true })
  })
  test('one seat in the hall is free, the player\'s', () => {
    const seats = hallSeats(); expect(seats.length).toBe(279)
    for (const s of seats) expect(Math.hypot(s.x - MY_SEAT.x, s.z - MY_SEAT.z)).toBeGreaterThan(.5)
  })
  test('the night shift stands on its feet, never in the way of a clue', () => {
    for (const step of Object.keys(CROWD)) for (const p of CROWD[step]) {
      const y = heightOf(p), floor = env.floorAt(p.x, p.z, y + .3)
      expect([step, p.x, p.z, Math.abs(floor - y) < .35]).toEqual([step, p.x, p.z, true])
      for (const c of cluesFor(step)) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(1.2)
    }
    expect(CLUES.every(c => Number.isFinite(c.y + lift(c.x, c.z)))).toBe(true)
  })
  test('without a mission the refinery has none of it', () => { expect(buildPlan().site.spots.some(s => s.clue)).toBe(false); expect(createSite().spots.length).toBe(0) })
})
