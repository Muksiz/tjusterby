// The story (index.html, docs/story-mode.md): its mail and saves, the map's regions and view, the desk at home and the
// first mission: the drive to the refinery, the hole in its fence, the warehouse, and what a picture of Eagle S shows
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { uniform } from 'three/tsl'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gridAt, pack, unpack } from '../src/story/pack.js'
import { REGIONS, RECT, explored, regionAt } from '../src/story/regions.js'
import { createMapCam, MAX } from '../src/story/mapcam.js'
import { journalOf } from '../src/story/journal.js'
import { SAVE, eraseAll, MAILS, MISSIONS, allOpen, freshStory, byDay, inbox, lootOf, mailOf, missionsOf, mustSleep, newGamePlus, newTycoon, nightAt, openOf, payCabin, readMail, restoreStory, skipNaste, startsAt, stepHour, tickStory, unread, wake } from '../src/story/state.js'
import { outingQuery } from '../src/story/outing.js'
import { LINES, lineOf, STEPS, createNaste, freshNaste, nasteGoal } from '../src/story/naste.js'
import { FADE, HOLE as MAP_HOLE, OIL_PARKED, SMOKERS, START, START_T, HOLE_PARKED, createOuting, inHole, waitsByHole } from '../src/story/drive.js'
import { landView } from '../src/story/view.js'
import { GATE_AT, ground, storyGround } from '../src/world/oil/oilground.js'
import { buildPlan, noVansAt } from '../src/world/oil/oilplan.js'
import { HALL, KNEEL, PASSAGE, PIT, PLACES, cultGround, kept as clampUnder } from '../src/world/oil/oilcult.js'
import { ALONE, BACK, FLASHES, GAP, KNEELING, OFFER, RELIT, createCult } from '../src/story/cult.js'
import { CONTROL } from '../src/world/oil/oilground.js'
import { BRIDGE, DRUMS, FLARE_TOWER, HOLE, HOLE_SPAWN, STORE, STORY_RACK, inStore, isAcross, onShip, shipShot } from '../src/world/oil/oilstory.js'
import { FENCE, GATE, fenceRuns } from '../src/world/refineryplan.js'
import { planRefinery } from '../src/world/refinery.js'
import { createCar, createSurface, createWalker, driveStep, solidGrid, walkStep } from '../src/world/walk.js'
import { MORNING_T, NIGHT_T } from '../src/world/daytime.js'
import { climateOf, freshClock, stepClock } from '../src/climate.js'
import { DONATION } from '../src/tycoon/game.js'
import { BODY, createClimber, createEnv, stepClimber, withVehicles } from '../src/world/oil/oilwalk.js'
import { createRides, outOf } from '../src/world/oil/oildrive.js'
import { reach } from '../src/world/oil/oilreach.js'
import { HOME_LAYOUT, HOME_SPAWN, createHomeEnv, deskSeat, nearestHomeInteractable, stepHomeWalk } from '../src/world/home/homeplan.js'
import { createNasteWorld } from '../src/story/nasteworld.js'

const file = f => new Uint8Array(readFileSync(join(import.meta.dir, '../public/story', f)))
const stage = { scene: new THREE.Scene(), air: { u: { px: uniform(.001), time: uniform(0) }, solid: new THREE.MeshBasicMaterial(), glow: new THREE.MeshBasicMaterial(), material: () => new THREE.MeshBasicNodeMaterial() }, reduce: false }
const inflate = async f => new Uint8Array(await new Response(new Blob([file(f)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())

describe('the mail', () => {
  test('the tip is the first mail, as the player gets up out of the hammock with the mission given, once', () => {
    const S = freshStory()
    expect(tickStory(S, .1)).toEqual([])
    expect(inbox(S)).toEqual([]); expect(missionsOf(S)).toEqual([])
    expect(tickStory(S, 90)).toEqual([]); S.missions.naste.offered = true
    expect(tickStory(S, 90, true)).toEqual([])
    expect(tickStory(S, .1).map(m => m.id)).toEqual(['naste'])
    expect(tickStory(S, .1)).toEqual([])
    expect(unread(S)).toBe(1)
    expect(readMail(S, 'naste')).toBe(true); expect(readMail(S, 'naste')).toBe(false); expect(readMail(S, 'finns-inte')).toBe(false)
    expect(unread(S)).toBe(0)
    expect(missionsOf(S)[0]).toMatchObject({ id: 'naste', state: 'new' })
  })
  test('the tip is the editor\'s, on 1975, Eagle S and the hole in the fence', () => {
    const m = MAILS.find(q => q.id === 'naste'), body = m.body.join(' ')
    expect(m.from).toBe('Redaktören'); expect(m.subject).toBe('Hot tip'); expect(m.address).toBe('redaktoren@borgabladet.fi')
    for (const word of ['1975', 'Eagle S', 'visselblåsar', 'hål i staketet', 'gamla del', 'bilder', '690 tunnor', 'https://fi.wikipedia.org/wiki/Vuoden_1975_arsenikkiskandaali']) expect(body).toContain(word)
  })
  test('the player writes for Borgåbladet: no mail speaks of it as somebody else\'s, nor of another paper', () => {
    for (const m of MAILS) { if (m.id === 'naste') expect(m.address).toBe('redaktoren@borgabladet.fi'); expect(m.body.join(' ')).not.toMatch(/Borgåbladet|Gupibladet/) }
  })
  test('a kept story comes back whole, a broken one starts over', () => {
    const S = freshStory(); S.missions.naste.offered = true; tickStory(S, .1); readMail(S, 'naste'); Object.assign(S.missions.naste, { begun: true, seen: true, step: 'tak', photos: { fat: 'data:x' }, bensa: 'hemma', keys: 'oppen', cult: 'mote' })
    expect(restoreStory(JSON.parse(JSON.stringify(S)))).toEqual(S)
    // (the game starts at home, where it is the game's own hour whatever a level had made of it)
    expect(restoreStory({ ...S, tod: NIGHT_T }).tod).toBeNull()
    for (const bad of [null, 7, 'x', {}, { v: 0 }]) expect(restoreStory(bad)).toEqual(freshStory())
    expect(restoreStory({ v: 1, mails: { gone: {} }, missions: { naste: 3 }, tod: 'x' })).toEqual(freshStory())
  })
  test('a story from before the mission was made anew keeps its mail, not its steps', () => {
    const S = restoreStory({ v: 1, t: 90, mails: { jobbet: { t: 0, read: true }, naste: { t: 40, read: true }, torsdag: { t: 80, read: false } }, missions: { naste: { begun: true, step: 'clues', clues: ['bricka'], photos: { bricka: 'data:x' }, done: false } } })
    expect(S.missions.naste).toEqual(freshNaste()); expect(inbox(S).map(m => m.id)).toEqual(['naste']); expect(S.tod).toBeNull()
  })
  test('the cult\'s mail comes the morning after the first mission, with the player out of bed, and says what the donation is enough for', () => {
    const S = freshStory(), { naste } = S.missions; tickStory(S, 20)
    expect(tickStory(S, 1)).toEqual([]); naste.done = true; expect(tickStory(S, 60)).toEqual([]); wake(S)
    expect(tickStory(S, 1, true)).toEqual([]); expect(tickStory(S, .1).map(m => m.id)).toEqual(['gava']); expect(tickStory(S, .1)).toEqual([])
    const [m] = inbox(S); expect(m.id).toBe('gava'); expect(m.body.join(' ')).toContain(`${DONATION} euro`)
    // (as many tractors as the leader counted, also over a save; one from before he did has as many as the mission asks for)
    expect(m.body[1]).toContain(' fyra traktorer.'); naste.tractors = 1; expect(inbox(restoreStory(JSON.parse(JSON.stringify(S))))[0].body[1]).toContain(' en traktor.')
  })
  test('every mission a mail gives exists', () => { for (const m of MAILS) if (m.mission) expect(MISSIONS[m.mission]).toBeDefined() })
})

describe('the hour', () => {
  test('the clock runs from the start, and is at night in the refinery, which it stays until the player sleeps, however long that takes', () => {
    const S = freshStory(), { naste } = S.missions; expect(S.clock).toEqual({ tod: MORNING_T, year: 0 })
    S.clock.tod = .3; nightAt(S); expect(S.clock.tod).toBe(NIGHT_T); stepHour(S, 5); expect(S.clock.tod).not.toBe(NIGHT_T); nightAt(S); naste.done = true; expect(byDay(S)).toBe(false)
    const other = restoreStory(JSON.parse(JSON.stringify(S))); wake(S); expect(byDay(S)).toBe(true); expect(S.clock.tod).toBe(MORNING_T)
    for (let t = 0; t < 3600; t++) stepHour(other, 1)
    expect(byDay(other)).toBe(false); expect(other.clock.tod).toBe(NIGHT_T)
    // (one kept from when the night passed on the clock too has had its morning)
    other.clock.tod = .2; expect(byDay(restoreStory(JSON.parse(JSON.stringify(other))))).toBe(true)
    // (it is kept; a story from before it ran from the start gets one, in the night if that is where it was, and a broken one is started anew)
    stepClock(S.clock, 60); expect(restoreStory(JSON.parse(JSON.stringify(S))).clock).toEqual(S.clock)
    for (const clock of [undefined, null, 7, { tod: 3, year: 0 }, { tod: .1 }]) expect(restoreStory({ ...S, clock }).clock).toEqual({ tod: MORNING_T, year: 0 })
    naste.slept = false; expect(restoreStory({ ...S, clock: null }).clock.tod).toBe(NIGHT_T)
  })
  test('the night after the first mission: the game starts where the player had come, never over the map, and the money comes with the morning', () => {
    const S = freshStory(), { naste } = S.missions, again = () => startsAt(restoreStory(JSON.parse(JSON.stringify(S)))), told = () => { const q = outingQuery({ S, at: 'hal', dev: false }); return [q.get('night'), q.get('gift')] }
    expect([mustSleep(S), again(), ...told()]).toEqual([false, 'ute', '0', '0'])
    nightAt(S); naste.done = true; expect([mustSleep(S), again(), ...told()]).toEqual([true, 'hal', '1', '0'])
    naste.home = true; expect(again()).toBe('home')
    wake(S); expect([mustSleep(S), again(), ...told()]).toEqual([false, 'ute', '0', '1'])
  })
  test('a nap before the first mission is no morning after it', () => { const S = freshStory(); wake(S); expect(S.missions.naste.slept).toBe(false) })
  test('a story kept from when the level had other endings: one that was done stays so, slept; one that was not has the staircase open', () => {
    const from = o => { const k = { ...freshNaste(), photos: { skepp: 'x' }, ...o }; delete k.slept; return restoreStory({ ...freshStory(), missions: { naste: k } }).missions.naste }
    expect(from({ cult: 'mote', end: 'mork', done: true })).toMatchObject({ cult: 'mote', end: null, done: true, slept: true })
    expect(from({ cult: 'borta' })).toMatchObject({ cult: 'mote', end: null, done: false, slept: false })
  })
})

describe('the map', () => {
  const open = openOf(freshStory())
  test('Tjusterby and Sköldvik, the left side, are open from the start, the rest is black', () => {
    for (const [x, z] of [[936.7, 505.7], [469.9, 969], [874.8, 1010.9], [0, 0], [1000, 100], [646.9, 1465.6], [858, 1740], [784, 1556], [-126, 1471], [100, 2400]]) expect(explored(open, x, z)).toBe(true)
    for (const [x, z] of [[1560, 480], [1367, 100], [1400, 1700], [2800, 1500], [3000, 100]]) expect(explored(open, x, z)).toBe(false)
  })
  test('the regions share the board between them', () => {
    const area = P => Math.abs(P.reduce((s, [x, z], i) => { const [u, v] = P[(i + 1) % P.length]; return s + x * v - u * z }, 0)) / 2
    const board = (RECT.x1 - RECT.x0) * (RECT.z1 - RECT.z0)
    expect(REGIONS.reduce((s, r) => s + area(r.poly), 0) / board).toBeCloseTo(1, 6)
    for (let x = RECT.x0 + 7; x < RECT.x1; x += 61) for (let z = RECT.z0 + 7; z < RECT.z1; z += 61) expect(regionAt(x, z)).not.toBeNull()
  })
  test('all of it opens as the first mission is done, and nothing else opens any', () => {
    const S = freshStory(), { naste, simmaren } = S.missions, left = ['vast', 'skoldvik']
    naste.offered = naste.begun = true; simmaren.begun = true; simmaren.done = true; expect(openOf(S)).toEqual(left)
    naste.done = true; expect(REGIONS.every(r => openOf(S).includes(r.id))).toBe(true)
    // (a story kept from when regions were found by going there)
    expect(openOf(restoreStory({ ...freshStory(), open: ['vast', 'borga', 'emsalo'] }))).toEqual(left)
  })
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
  test('it is in the way, and can be reached', () => {
    // (walked at from the bed's side, with the real steps)
    const walk = env => { const me = { ...HOME_SPAWN, x: .3, z: desk.z, yaw: Math.PI / 2 }; for (let i = 0; i < 240; i++) stepHomeWalk(me, { f: 1, s: 0 }, 1 / 60, env); return me.x }
    expect(walk(createHomeEnv())).toBeGreaterThan(desk.x + desk.d / 2)
    expect(nearestHomeInteractable(.1, desk.z, { yaw: Math.PI / 2, y: 0 })?.id).toBe('computer')
    expect(nearestHomeInteractable(.1, desk.z, { yaw: Math.PI / 2, y: 0, not: it => it.id === 'computer' })?.id).not.toBe('computer')
  })
  test('sitting down goes from where one stood to right before the screen, the short way round', () => {
    const from = { x: .2, y: 1.8, z: -3, yaw: -3, pitch: -.3 }
    expect(deskSeat(from, 0)).toEqual(from)
    const p = deskSeat(from, 1)
    expect(p.y).toBeCloseTo(desk.screen.y, 6); expect(p.z).toBeCloseTo(desk.z, 6); expect(Math.cos(p.yaw - Math.PI / 2)).toBeCloseTo(1, 6); expect(Math.abs(p.yaw - from.yaw)).toBeLessThanOrEqual(Math.PI)
  })
  test('the art catalogue on the nightstand is reached beside the bed', () => {
    const env = createHomeEnv(), me = { ...HOME_SPAWN, x: 3.77, z: -4.6, yaw: 0 }
    stepHomeWalk(me, { f: 0, s: 0 }, 1 / 60, env)
    expect(nearestHomeInteractable(me.x, me.z, { yaw: me.yaw, y: me.y })?.id).toBe('catalog')
  })
})

describe('the drive to the refinery', () => {
  const by = { x: MAP_HOLE.x, z: MAP_HOLE.z + 8 }, far = { x: START.hem.x, z: START.hem.z }
  const run = (o, s, me, mode) => { const out = []; for (let t = 0; t < s; t += .05) out.push(...o.step(.05, me, mode)); return out }
  const meet = { x: MAP_HOLE.x, z: MAP_HOLE.z + 3 }
  test('by day the men stand there; as the player walks up to them night falls, once the view is black for the film, and they are gone', () => {
    const o = createOuting()
    expect(run(o, 1, far, 'walk')).toEqual([]); expect(o.target).toBe(MAP_HOLE)
    expect(run(o, 1, by, 'drive')).toEqual(['seen']); expect(o.target).toBe(MAP_HOLE)
    // (not from the car, nor from a way off)
    expect([...run(o, 5, meet, 'drive'), ...run(o, 60, by, 'walk')]).toEqual([]); expect(o.nightfall).toBe(false); expect(o.placeAt(MAP_HOLE.x, MAP_HOLE.z)).toBeNull(); expect(o.tod).toBe(START_T)
    expect(run(o, .05, meet, 'walk')).toEqual(['film']); expect(o.nightfall).toBe(true)
    run(o, FADE - .1, meet, 'walk'); expect(o.tod).toBe(START_T)
    expect(run(o, 1, meet, 'walk')).toEqual(['night']); expect(o.tod).toBe(NIGHT_T); expect(run(o, 5, meet, 'walk')).toEqual([])
  })
  test('straight up to them, at whatever hour: seen and the film at once', () => { for (const tod of [START_T, NIGHT_T]) expect(run(createOuting({ tod }), .05, meet, 'walk')).toEqual(['seen', 'film']) })
  test('the film comes once in a game: from then on nothing out there turns day into night, and the hole is open by day', () => {
    for (const done of [false, true]) {
      const o = createOuting({ seen: true, nightfall: true, done })
      expect([...run(o, 60, by, 'walk'), ...run(o, 5, by, 'drive'), ...run(o, 5, meet, 'walk'), ...run(o, 5, far, 'drive')]).toEqual([])
      expect(o.tod).toBe(START_T); expect(o.open).toBe(true); expect(o.placeAt(MAP_HOLE.x, MAP_HOLE.z).id).toBe('raffinaderi')
    }
    // (kept in the save; one from before has it still to come)
    const S = freshStory(); S.missions.naste.seen = S.missions.naste.nightfall = true
    expect(restoreStory(JSON.parse(JSON.stringify(S))).missions.naste.nightfall).toBe(true)
    delete S.missions.naste.nightfall; expect(restoreStory(S).missions.naste).toMatchObject({ seen: true, nightfall: false })
  })
  test('the car waits by the hole after the film: where it was left there, else on the gravel road by it, clear of the way out', () => {
    const near = { x: MAP_HOLE.x + 6, z: MAP_HOLE.z + 9, h: 1, board: 'main' }
    expect(waitsByHole(near)).toBe(near)
    for (const c of [{ ...far, h: 0, board: 'main' }, { ...near, sunk: true }, { ...near, board: 'lovisa' }, null]) expect(waitsByHole(c)).toBe(HOLE_PARKED)
    expect(waitsByHole(HOLE_PARKED)).toBe(HOLE_PARKED); expect(Math.hypot(HOLE_PARKED.x - START.hal.x, HOLE_PARKED.z - START.hal.z)).toBeGreaterThan(3)
  })
  test('the clock stands still for everyone else: at the start, on the way, and away from the hole', () => {
    const o = createOuting(); run(o, 900, far, 'drive'); expect(o.tod).toBe(START_T)
    expect(run(o, 1, by, 'drive')).toEqual(['seen']); const t = o.tod
    run(o, 900, far, 'drive'); expect(o.tod).toBe(t); o.step(1, null, null); expect(o.tod).toBe(t)
    const s = createOuting({ tod: MORNING_T, job: false, swim: true, seen: true }); expect([...run(s, 5, far, 'walk'), ...run(s, 60, by, 'drive')]).toEqual([]); expect(s.tod).toBe(MORNING_T)
  })
  test('with the mission done the clock stands still, by night and by day, and there is no film or anywhere to go', () => {
    for (const tod of [START_T, NIGHT_T]) {
      const o = createOuting({ done: true, tod }); expect([...run(o, 60, meet, 'walk'), ...run(o, 1, by, 'drive'), ...run(o, 5, far, 'drive')]).toEqual([]); expect(o.target).toBeNull(); expect(o.tod).toBe(tod)
    }
  })
  test('before the mail has come there is nothing by the hole', () => {
    const o = createOuting({ tod: NIGHT_T, job: false }); expect(run(o, 1, meet, 'walk')).toEqual([]); expect(o.target).toBeNull(); expect(o.placeAt(MAP_HOLE.x, MAP_HOLE.z)).toBeNull()
    expect(createOuting({ job: false }).placeAt(START.hem.x, START.hem.z)).not.toBeUndefined()
  })
  test('the men fill the hole, and coming out of it one is not on the way in again', () => {
    const xs = SMOKERS.map(p => p.x).sort((a, b) => a - b), gaps = [MAP_HOLE.x - MAP_HOLE.w / 2, ...xs.flatMap(x => [x - .5, x + .5]), MAP_HOLE.x + MAP_HOLE.w / 2]
    for (let i = 0; i < gaps.length; i += 2) expect(gaps[i + 1] - gaps[i]).toBeLessThan(.7)
    expect(inHole(START.hal.x, START.hal.z)).toBe(false)
    // (and nothing is said on the way up to it: one walks in)
    const o = createOuting({ nightfall: true }); for (let z = START.hal.z; z > MAP_HOLE.z + .4; z -= .1) expect(o.placeAt(MAP_HOLE.x, z)).toBeNull()
    expect(o.placeAt(MAP_HOLE.x, MAP_HOLE.z + .3)).toEqual({ id: 'raffinaderi', by: 'hal', near: false, enter: true })
  })
  test('a hole in the fence is a gap in it there and nowhere else', () => {
    const len = R => R.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0), hole = MAP_HOLE
    expect(FENCE.length).toBeGreaterThan(3); expect(len(fenceRuns()) - len(fenceRuns([hole]))).toBeCloseTo(hole.w, 1); expect(fenceRuns([hole]).length).toBe(fenceRuns().length + 1)
  })

  test('on foot into the hole in the map\'s own fence: whenever the men are gone, by day too, and never past them', () => {
    const plan = planRefinery({ holes: [MAP_HOLE] })
    const gets = o => {
      const env = { solids: solidGrid([...plan.solids(), ...o.solids]), surface: createSurface({ ground: () => 0 }), bounds: { x0: 0, z0: 0, x1: 2000, z1: 2000, shut: plan.shut } }
      const me = createWalker(MAP_HOLE.x, MAP_HOLE.z + 4, 0, 0)
      for (let k = 0; k < 90; k++) { walkStep(me, { f: 1, s: 0 }, 1 / 30, env); if (o.placeAt(me.x, me.z)?.enter) return true }
      return false
    }
    expect(gets(createOuting())).toBe(false)
    expect(gets(createOuting({ seen: true }))).toBe(false)
    expect(gets(createOuting({ nightfall: true }))).toBe(true)
    // (after the film, home and out again: it is day, and the clock stands still)
    for (const done of [false, true]) expect(gets(createOuting({ seen: true, nightfall: true, done }))).toBe(true)
    expect(gets(createOuting({ nightfall: true, job: false }))).toBe(false)
    // (one of theirs: past the men, who stand there again but aside, wherever the car was left)
    for (const cars of [[], [{ x: MAP_HOLE.x + 3, z: MAP_HOLE.z + 3 }], [{ x: MAP_HOLE.x - 3, z: MAP_HOLE.z + 2 }]]) {
      const o = createOuting({ done: true, cars }); expect(o.men).toHaveLength(SMOKERS.length); expect(gets(o)).toBe(true)
      for (const m of o.men) { expect(Math.abs(m.x - MAP_HOLE.x) - m.r).toBeGreaterThan(MAP_HOLE.w / 2 + .3); for (const c of cars) expect(Math.hypot(c.x - m.x, c.z - m.z)).toBeGreaterThan(3) }
    }
    expect(createOuting().men).toBe(SMOKERS); expect(createOuting({ nightfall: true }).men).toEqual([])
  })
  test('the main gate: in on foot and at the wheel once the mission is done, never before, and out of it one stands clear', () => {
    const plan = planRefinery({ holes: [MAP_HOLE] }), { port } = START
    const env = { solids: solidGrid(plan.solids()), surface: createSurface({ ground: () => 0 }), bounds: { x0: 0, z0: 0, x1: 2000, z1: 2000, shut: plan.shut } }
    const walks = o => { const me = createWalker(port.x, port.z, 0, -Math.PI / 2); for (let k = 0; k < 90; k++) { walkStep(me, { f: 1, s: 0 }, 1 / 30, env); const p = o.placeAt(me.x, me.z); if (p?.enter) return p.by } return null }
    const drives = o => { const car = createCar(GATE.x - 30, port.z, 0); for (let k = 0; k < 300; k++) { driveStep(car, { f: 1, s: 0 }, 1 / 30, env); const p = o.driveAt(car.x, car.z, car.h); if (p?.enter) return p.by } return null }
    const done = createOuting({ done: true }), swim = createOuting({ done: true, job: false, swim: true }), not = createOuting({ nightfall: true })
    for (const o of [done, swim]) { expect(walks(o)).toBe('port'); expect(drives(o)).toBe('port'); expect(o.placeAt(port.x, port.z)).toBeNull() }
    expect(walks(not)).toBeNull(); expect(drives(not)).toBeNull()
    // (the car waits in a bay of its own, and is not driven in again from there)
    expect(plan.solids().some(s => Math.hypot(s.x - OIL_PARKED.x, s.z - OIL_PARKED.z) < 2)).toBe(false); expect(done.driveAt(OIL_PARKED.x, OIL_PARKED.z, OIL_PARKED.h)).toBeNull()
  })
})

// (the mission with the whistleblower met and the warehouse opened by the guard: tests/tipster.test.js has that part)
const ready = o => ({ ...freshNaste(), tip: 'klader', open: true, ...o })

describe('Välkommen till familjen', () => {
  const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround)
  // (the ground knows of the mission only while it is played)
  const look = (x, y, z) => { const [mx, my, mz] = onShip(0, 0, 8); return shipShot({ x, y, z, yaw: Math.atan2(-(mx - x), -(mz - z)), pitch: Math.atan2(my - y, Math.hypot(mx - x, mz - z)) }) }

  test('played through: shut in, up on the roof for the picture, down over the bridge, to the meeting, and out', () => {
    const kept = ready(), steps = [], M = createNaste(kept, { onStep: s => steps.push(s) }), mid = (STORE.z0 + STORE.z1) / 2
    M.begin()
    expect(M.at(STORE.x0 + 1, STORE.door.z, 0)).toBe(false); expect(M.shut).toBe(false); expect(M.barred).toBe(true)
    expect(M.at(STORE.x0 + 8, STORE.door.z, 0)).toBe(true); expect(M.shut).toBe(true); expect(M.barred).toBe(false)
    expect(M.shoot('fat')).toBe(true); expect(M.shoot('hidden')).toBe(false)
    expect(M.at(270, mid, STORE.h)).toBe(true); expect(M.barred).toBe(false); expect(M.done).toBe(false)
    expect(M.shoot('hidden')).toBe(false); expect(nasteGoal(M.kept)).toContain('kant')
    expect(M.shoot('skepp')).toBe(true); expect(nasteGoal(M.kept)).toContain('gångbron')
    expect(M.at(BRIDGE.x, BRIDGE.to - 3, STORE.h)).toBe(true); expect(M.at(270, mid, STORE.h)).toBe(false)
    expect(M.at(FLARE_TOWER.x + 2, FLARE_TOWER.z, 10)).toBe(false); expect(M.at(FLARE_TOWER.x + 2, FLARE_TOWER.z, 29)).toBe(true)
    // (the cat is home again: bensa.js)
    kept.bensa = 'hemma'; expect(nasteGoal(kept)).toContain('nycklarna')
    // (the picture is not all of it: nobody leaves before having joined the cult)
    for (const cult of [null, 'boken', 'tomt', 'mote']) { kept.cult = cult; expect(M.leave()).toBe(false); expect(nasteGoal(kept)).not.toContain('hålet') }
    kept.end = 'kna'; expect(M.free).toBe(true); expect(M.done).toBe(false); expect(nasteGoal(M.kept)).toContain('huvudporten')
    expect(M.leave()).toBe(true); expect(M.done).toBe(true); expect(M.leave()).toBe(false); expect(steps).toEqual([...STEPS.slice(1), 'done'])
  })
  test('in again: the doors stand open, the pictures are kept, and so is what has been seen under the control building', () => {
    const kept = ready({ begun: true, step: 'torn', bensa: null }), M = createNaste(kept); expect(nasteGoal(M.kept)).toContain('Eagle S')
    // (the gate up to the roof is open for whoever goes on after both pictures, but only then)
    M.shoot('skepp'); M.begin(); expect(M.barred).toBe(true); M.shoot('fat'); expect(M.barred).toBe(false); kept.cult = 'mote'; expect(kept.step).toBe('in'); expect(kept.photos.skepp).toBeTruthy(); expect(M.shut).toBe(false); expect(kept.cult).toBe('mote')
    // (joined, the game left on the way out: it is not to be done again, then or on any visit later)
    Object.assign(kept, { cult: 'mote', end: 'kna' }); M.begin(); expect(kept.cult).toBe('mote'); expect(M.free).toBe(true); M.leave(); M.begin(); expect(kept).toMatchObject({ cult: 'mote', end: 'kna', done: true }); expect(M.free).toBe(true)
  })
  test('refused a view from the roof, the goal says where to stand', () => { const M = createNaste(ready({ step: 'tak' })); expect(nasteGoal(M.kept)).not.toContain('kant'); M.shoot('far'); expect(nasteGoal(M.kept)).toContain('kant') })

  test('on foot from the hole: to the bikes and in to the arsenic; from the ground no good picture of the ship', () => {
    const step = .5, seen = new Map(), q = [[HOLE_SPAWN.x, HOLE_SPAWN.z, ground(HOLE_SPAWN.x, HOLE_SPAWN.z)]], p = { x: 0, z: 0 }, key = (x, z) => Math.round(x / step) * 4096 + Math.round(z / step)
    while (q.length) {
      const [x, z, y] = q.pop()
      for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const nx = x + a, nz = z + b, k = key(nx, nz)
        if (seen.has(k)) continue
        env.push(nx, nz, y, p)
        if (Math.hypot(p.x - nx, p.z - nz) > .2) continue
        const h = env.floorAt(nx, nz, y)
        if (h === -Infinity || y - h > .8 || Math.abs(h - ground(nx, nz)) > 1.4) continue
        seen.set(k, [nx, nz, h]); q.push([nx, nz, h])
      }
    }
    const at = (x, z) => { for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (seen.has(key(x + i * step, z + j * step))) return true; return false }
    expect(at(STORY_RACK.x - 2.2, STORY_RACK.z)).toBe(true); expect(at(STORE.x0 + 8, STORE.door.z)).toBe(true)
    let n = 0
    for (const [x, z, h] of seen.values()) { if (++n % 7) continue; expect([x, z, look(x, h + 1.66, z)]).not.toEqual([x, z, 'good']) }
  }, 60000)
  test('from inside: up the ladder, over the roof and the bridge, and down on the rack\'s walkway', () => {
    const { at } = reach(env, { from: [STORE.x0 + 6, .03, STORE.door.z], area: [190, -125, 292, 40] })
    expect(at(270, 2, STORE.h)).toBe(true); expect(at(BRIDGE.x, -20, STORE.h)).toBe(true); expect(at(240, -24, 12.6)).toBe(true); expect(isAcross(BRIDGE.x, BRIDGE.to - 3, STORE.h)).toBe(true)
  }, 60000)
  test('and on: over the avenue to the flare\'s tower and to its top, which has no way up from the ground', () => {
    const { x, z } = FLARE_TOWER, area = [186, -60, 292, 62], { at } = reach(env, { from: [BRIDGE.x, STORE.h, -15], area })
    for (const y of [19.6, 38.6, 57.6]) expect(at(x, z - 1.8, y)).toBe(true)
    expect(site.ladders.some(l => Math.hypot(l.x - x, l.z - z) < 6 && l.y0 < 5)).toBe(false)
    expect(look(x + 2, 57.6 + 1.66, z)).toBe('good'); expect(look(x + 2, 38.6 + 1.66, z)).toBe('half')
  }, 60000)
  test('a good picture from the roof\'s edge towards the quay, all along it, of her bow or stern too; from its middle or turned away none', () => {
    const eye = { x: STORE.x1 - 1, y: STORE.h + 1.66, z: 10 }, at = along => { const [x, y, z] = onShip(along, 0, 8); return shipShot({ ...eye, yaw: Math.atan2(-(x - eye.x), -(z - eye.z)), pitch: Math.atan2(y - eye.y, Math.hypot(x - eye.x, z - eye.z)) }) }
    for (let z = STORE.z0 + 1; z < STORE.z1; z += 4) expect([z, look(eye.x, eye.y, z)]).toEqual([z, 'good'])
    for (const along of [-.9, 0, .9]) expect([along, at(along)]).toEqual([along, 'good'])
    expect(look(245, STORE.h + 1.66, 10)).toBe('hidden')
    expect(shipShot({ x: STORE.x1 - 1, y: STORE.h + 1.66, z: 10, yaw: Math.PI / 2 })).toBe('none'); expect(DRUMS).toBeGreaterThan(5000)
  })
  test('the doors: open until one is inside, then shut to both sides, and the camera sees the drums', () => {
    const M = createNaste(ready()), w = createNasteWorld(M, { line() {}, photo() {}, out() {} }), out = { x: 0, z: 0 }
    M.begin(); expect(w.push(STORE.x0, STORE.door.z, 0, .3, out)).toBe(false)
    M.at(STORE.x0 + 8, STORE.door.z, 0)
    expect(w.push(STORE.x0 + .3, STORE.door.z, 0, .3, out)).toBeTruthy(); expect(inStore(out.x, out.z, 0)).toBe(true)
    expect(w.push(STORE.x0 - .2, STORE.door.z, 0, .3, out)).toBeTruthy(); expect(out.x).toBeLessThan(STORE.x0)
  })
  test('once the mission is done the doors stay open behind whoever comes in again', () => {
    const M = createNaste({ ...freshNaste(), photos: { skepp: 'tagen' }, end: 'kna', done: true }), w = createNasteWorld(M, { line() {}, photo() {}, out() {} }), out = { x: 0, z: 0 }
    M.begin(); M.at(STORE.x0 + 8, STORE.door.z, 0); expect(M.shut).toBe(false)
    for (const x of [STORE.x0 + .3, STORE.x0 - .2]) expect(w.push(x, STORE.door.z, 0, .3, out)).toBe(false)
  })
  // the refinery with its vans, bicycles and doors, as oilworld.js puts them together, and the first of a kind standing at a pose
  const yard = () => {
    const M = createNaste(ready()), w = createNasteWorld(M, { line() {}, photo() {}, out() {}, save() {} }), mine = createEnv(site, cultGround), doors = (x, z, y, r, o) => { const p = w.push(x, z, y, r, o); o.x = p ? p.x : x; o.z = p ? p.z : z; return !!p }
    const rides = createRides({ env: mine, indoors: noVansAt, racks: [STORY_RACK], movers: [{ push: doors }] })
    withVehicles(mine, [{ push: doors }, { push: (x, z, y, r, o, foot) => rides.push(x, z, y, r, o, rides.on, foot), under: rides.under }])
    M.begin()
    const put = (kind, x, z, h, n = 0) => { const q = rides.list.filter(q => q.kind === kind)[n], { home } = q; q.home = { x, z, h }; rides.park(q); q.home = home; q.moved = true; return q }
    const go = (q, f, secs) => { for (; secs > 0; secs -= 1 / 30) { rides.drive({ f, s: 0 }, 1 / 30); M.at(q.x, q.z, q.y) } }
    return { M, w, env: mine, rides, put, go }
  }
  const ends = q => q.K.body.flatMap(([a, r]) => { const { x } = outOf(q, a, 0); return [x - r, x + r] })
  test('a van and a bicycle are driven in too: the doors shut behind them, out again they don\'t come, and on foot it goes on up to the roof', () => {
    for (const kind of ['van', 'bike']) {
      const { M, env, rides, put, go } = yard(), q = put(kind, STORE.x0 - 22, STORE.door.z, 0)
      rides.enter(q); for (let i = 0; i < 80 && !M.shut; i++) go(q, 1, .1); expect([kind, M.step, M.shut]).toEqual([kind, 'lager', true]); expect(q.x).toBeGreaterThan(STORE.x0 + 5)
      go(q, -1, 9); expect([kind, Math.min(...ends(q)) > STORE.x0]).toEqual([kind, true])
      const p = rides.exit(); expect([kind, inStore(p.x, p.z, p.y)]).toEqual([kind, true])
      const { at } = reach(env, { from: [p.x, p.y, p.z], area: [STORE.x0 - 8, STORE.z0 - 1, STORE.x1 + 1, STORE.z1 + 1] })
      expect([kind, at(270, 2, STORE.h), at(STORE.x0 - 5, STORE.door.z, 0)]).toEqual([kind, true, false])
    }
  }, 60000)
  test('nobody gets out through the walls or the shut doors by stepping out of a van', () => {
    const { M, rides, put } = yard(), bad = []; M.at(STORE.x0 + 8, STORE.door.z, 0)
    for (const kind of ['van', 'bike']) for (let h = 0; h < 6.28; h += .3) for (const z of [-7, -4.5, -1.5, 1.5, 12]) {
      const q = put(kind, STORE.x0 + 6, z, h)
      rides.enter(q)
      // (as near the wall as it comes)
      for (let k = 0; k < 40; k++) { const [lx, r] = q.K.body.reduce((a, b) => outOf(q, a[0], 0).x - a[1] < outOf(q, b[0], 0).x - b[1] ? a : b); if (outOf(q, lx, 0).x - r < STORE.x0 + .22) break; q.x -= .15 }
      const p = rides.exit(); rides.on = null
      if (p && !inStore(p.x, p.z, p.y)) bad.push([kind, h, z, p.x])
    }
    expect(bad).toEqual([])
  })
  test('one left in the doorway is swept out of it by the doors, to where there is room', () => {
    const sweep = (kind, x, more) => {
      const { M, w, rides, put } = yard(), q = put(kind, STORE.x0 + x, STORE.door.z, .2); more?.(put)
      w.start({ ...stage, site, rides, sound() {} }); M.at(STORE.x0 + 8, STORE.door.z, 0)
      const me = { x: STORE.x0 + 8, y: .05, z: STORE.door.z, yaw: 0, pitch: 0 }, eyes = { x: me.x, y: 1.7, z: me.z }, cam = new THREE.PerspectiveCamera()
      for (let t = 0; t < .5; t += .05) { w.update(.05, t, eyes, cam, me, null, { back: false }); rides.update(.05, me) }
      const e = ends(q); return Math.min(...e) > STORE.x0 + .15 ? 'in' : Math.max(...e) < STORE.x0 - .25 ? 'out' : e
    }
    for (const kind of ['van', 'bike']) { expect([kind, sweep(kind, .5)]).toEqual([kind, 'in']); expect([kind, sweep(kind, -.5)]).toEqual([kind, 'out']) }
    // (most of it is inside, but there stands another)
    expect(sweep('van', .5, put => put('van', STORE.x0 + 6.4, STORE.door.z, Math.PI / 2, 1))).toBe('out')
  }, 60000)
  test('a text for each picture worth keeping, and none for one that is not, and Dagbok has what comes next', () => {
    const S = freshStory(), kept = S.missions.naste, said = [], photos = [], w = createNasteWorld(createNaste(kept), { line: l => said.push(l), photo: id => photos.push(id), out() {}, save() {} })
    Object.assign(kept, ready({ begun: true })); const dagbok = () => journalOf(S, 'raffinaderi')[0].items.map(i => [i.text, i.done])
    const shoot = (x, y, z, yaw) => { w.see({ x, y, z }, { x, y: y - 1.66, z, yaw, pitch: -.1 }); w.shoot() }, [sx, , sz] = onShip(0, 0, 8), eye = [STORE.x1 - 1, STORE.h + 1.66, 10], yaw = Math.atan2(-(sx - eye[0]), -(sz - eye[2]))
    shoot(...eye, yaw + Math.PI); expect([said, photos]).toEqual([[], [null]])
    shoot(...eye, yaw); expect(said).toEqual([LINES.skepp]); expect(photos.at(-1)).toBe('skepp')
    expect(dagbok()).toContainEqual(['Ta en bild av Eagle S', true]); expect(dagbok().at(-1)).toEqual([nasteGoal(kept), false]); expect(nasteGoal(kept)).toContain('lager 5')
    shoot(STORE.x0 + 8, 1.7, 0, 0); expect(said).toEqual([LINES.skepp, LINES.klart]); expect(nasteGoal(kept)).toContain('gångbron')
    kept.photos = {}; kept.step = 'lager'; expect(nasteGoal(kept)).toContain('arseniken'); shoot(STORE.x0 + 8, 1.7, 0, 0); expect(said.at(-1)).toBe(LINES.fat); expect(nasteGoal(kept)).toContain('väg ut'); kept.step = 'tak'; shoot(...eye, yaw); expect(said.at(-1)).toBe(LINES.klart)
  })
  test('the hole: shut from inside, with a word, until the picture is taken and the cult joined, and then one walks out through it', () => {
    const said = [], left = [], out = { x: 0, z: 0 }, hooks = { line: l => said.push(l), out: how => left.push(how) }, M = createNaste(freshNaste()), w = createNasteWorld(M, hooks)
    // (as oilworld.js has it: the mission's own walls with the rest)
    const E = { ...env, push(x, z, y, o, r = BODY.r, ...a) { env.push(x, z, y, o, r, ...a); if (w.push(o.x, o.z, y, r, out)) env.push(out.x, out.z, y, o, r, ...a) } }
    const me = createClimber({ ...HOLE_SPAWN, yaw: 0, y: ground(HOLE_SPAWN.x, HOLE_SPAWN.z) }), go = (f, s, jump = false) => { for (; s > 0 && !left.length; s -= .03) { stepClimber(me, { f, s: 0, run: false, jump, crouch: false }, .03, E); w.through(.03, me) } }
    M.begin(); go(-1, 4); expect(me.z).toBeLessThan(HOLE.z - .3); expect(me.z).toBeGreaterThan(HOLE.z - .8); expect(said).toEqual([LINES.uppgift])
    // (come back to it, it is said again; nor does one get out by a jump)
    go(1, 1.5); go(-1, 4, true); expect(said.length).toBeGreaterThan(1); expect(left).toEqual([])
    M.shoot('fat'); expect(M.free).toBe(false); M.shoot('skepp'); expect(M.free).toBe(false); M.kept.end = 'kna'; expect(M.free).toBe(true)
    go(1, 1); expect(left).toEqual([]); go(-1, 4); expect(left).toEqual(['hal']); expect(site.spots.some(s => s.id === 'hal')).toBe(false)
    // (done and in again: out as one likes)
    expect(createNaste({ ...freshNaste(), done: true }).free).toBe(true)
  })
  test('the same on a bicycle from the rack, and in a van', () => {
    for (const kind of ['bike', 'van']) {
      const said = [], left = [], M = createNaste(freshNaste()), w = createNasteWorld(M, { line: l => said.push(l), out: how => left.push(how) })
      const rides = createRides({ env, racks: [STORY_RACK], movers: [{ push: (x, z, y, r, o) => { const p = w.push(x, z, y, r, o); o.x = p ? p.x : x; o.z = p ? p.z : z; return !!p } }] }), q = rides.list.find(q => q.kind === kind)
      const start = () => { Object.assign(q, { x: HOLE.x, z: HOLE.z - 8, h: -Math.PI / 2, v: 0, steer: 0 }); q.y = ground(q.x, q.z); q.ys = [0, 0, 0, 0].map(() => q.y); rides.enter(q) }
      const go = () => { for (let s = 8; s > 0 && !left.length; s -= .03) { rides.drive({ f: 1, s: 0, run: false, jump: false }, .03); w.through(.03, q, q) } }
      M.begin(); start(); go(); expect([kind, left, said[0]]).toEqual([kind, [], LINES.uppgift])
      M.shoot('skepp'); M.kept.end = 'kna'; start(); go(); expect([kind, left]).toEqual([kind, ['hal']])
    }
  })
  test('the gate says what the hole says, once a try, and lets one out when one may leave', () => {
    const said = [], left = [], M = createNaste(freshNaste()), w = createNasteWorld(M, { line: l => said.push(l), out: how => left.push(how) }), me = { x: -200, y: 0, z: 0 }
    const press = s => { for (; s > 0; s -= .1) { w.gate(); w.through(.1, me) } }, away = () => { for (let i = 0; i < 15; i++) w.through(.1, me) }
    M.begin(); press(5); expect(said).toEqual([LINES.uppgift]); away(); press(1); expect(said).toEqual([LINES.uppgift, LINES.uppgift])
    M.shoot('skepp'); M.kept.end = 'kna'; away(); expect(left).toEqual([]); press(.1); expect(said).toHaveLength(2); expect(left).toEqual(['port'])
    // (in by it again: just inside, clear of the way out)
    const { x, z } = createNasteWorld(M, { from: 'port' }).spawn; expect(x).toBeGreaterThan(GATE_AT.x + 5); expect(z).toBeLessThan(GATE_AT.z1)
  })
  test('the staircase: there only when the floor is open, and all the way down to where one may kneel', () => {
    const area = [CONTROL.x - 26, CONTROL.z - 16, CONTROL.x + 18, CONTROL.z + 40], from = [CONTROL.x + 5, .15, CONTROL.z], { lid } = site.under
    const shut = reach(env, { from, area }); expect(shut.at(CONTROL.x + 5, CONTROL.z, 9.35)).toBe(true); expect(shut.at(HALL.x, HALL.z - 3, HALL.y)).toBe(false); expect(shut.at((PIT[0] + PIT[2]) / 2, PIT[1] + 2, .15)).toBe(true)
    lid.y = -99; const open = reach(env, { from, area }); lid.y = .15
    expect(open.at(PASSAGE.x, PASSAGE.z0 + 6, PASSAGE.y)).toBe(true); expect(open.at(KNEEL.x, KNEEL.z, KNEEL.y)).toBe(true); expect(open.at(CONTROL.x + 5, CONTROL.z, 9.35)).toBe(true)
  }, 60000)
  test('once the mission is over the arsenic is gone from the warehouse and the ship, and only that', () => {
    const night = buildPlan({ story: true }), day = buildPlan({ story: true, empty: true }), empty = createEnv(day.site, cultGround)
    const arsenic = p => [...[...p.site.chunks.keys(), ...p.ship.chunks.keys()].filter(k => /^(drums\d|returned|shipload)/.test(k)), ...p.site.signs.map(q => q.text).filter(t => /ARSENIK|ENSKERI|PÅ FATEN/.test(t))]
    expect(arsenic(night).length).toBeGreaterThan(20); expect(arsenic(day)).toEqual([])
    const others = p => [...p.site.chunks.keys(), ...p.ship.chunks.keys()].filter(k => !/^(drums\d|returned|shipload)/.test(k)); expect(others(day)).toEqual(others(night))
    // (one walks where the rows stood, and still up the ladder to the roof)
    const { at } = reach(empty, { from: [STORE.x0 + 6, .03, STORE.door.z], area: [STORE.x0 - 2, STORE.z0 - 2, STORE.x1 + 2, STORE.z1 + 2] })
    for (const z of [-5.2, 9.6, 21.6, 33.6]) expect(at(265, z, .05)).toBe(true)
    expect(at(270, 2, STORE.h)).toBe(true)
  }, 60000)
  test('by day no picture is one to keep, so those from the night stay as they are', () => {
    const kept = { ...freshNaste(), photos: { skepp: 'natt' }, end: 'kna', done: true, slept: true }, said = [], photos = [], w = createNasteWorld(createNaste(kept), { day: true, line: l => said.push(l), photo: id => photos.push(id), out() {}, save() {} })
    const [sx, , sz] = onShip(0, 0, 8), [x, y, z] = [STORE.x1 - 1, STORE.h + 1.66, 10]
    for (const e of [{ x, y, z, yaw: Math.atan2(-(sx - x), -(sz - z)) }, { x: STORE.x0 + 8, y: 1.7, z: 0, yaw: 0 }]) { w.see(e, { ...e, y: e.y - 1.66, pitch: -.1 }); w.shoot() }
    expect([said, photos, kept.photos]).toEqual([[], [null, null], { skepp: 'natt' }])
  })
  test('without the mission the refinery has none of it', () => {
    const s = buildPlan().site
    expect(s.spots.some(q => q.clue)).toBe(false); expect([...s.chunks.keys()].some(k => /store|drums|screens|^hole/.test(k))).toBe(false)
    storyGround(false); expect(Number.isFinite(ground(HOLE.x, HOLE.z))).toBe(true)
  })
})

describe('under the control building', () => {
  const up = { x: CONTROL.x, z: CONTROL.z, y: 9.35, yaw: 0 }, stairs = { x: CONTROL.x - 11, z: CONTROL.z - 1, y: .15, yaw: 0 }, floor = { x: HALL.x, z: HALL.z - 6, y: HALL.y, yaw: Math.PI }, out = { x: CONTROL.x + 30, z: CONTROL.z, y: 0, yaw: 0 }
  const begin = kept => { const said = [], C = createCult(kept, e => said.push(e)); return { C, said, run(s, me) { for (let t = 0; t < s; t += .05) C.update(.05, me) } } }
  const down = () => { const kept = { ...freshNaste(), keys: 'oppen' }, q = begin(kept); q.C.read(); q.run(.1, up); q.run(.1, stairs); q.run(.1, floor); return { ...q, kept } }

  test('the staircase is open once the logbook is read, also for whoever goes up again without having knelt', () => {
    const { C, said, kept, run } = (() => { const kept = { ...freshNaste(), keys: 'oppen' }; return { kept, ...begin(kept) } })()
    run(1, up); expect(said).toEqual([]); expect(C.open).toBe(false); C.read()
    run(.1, up); expect(C.open).toBe(true); run(.1, stairs); run(.1, floor); expect(said).toEqual(['boken', 'tomt', 'trappan', 'mote', 'traktorer'])
    run(.1, stairs); run(5, out); expect(C.open).toBe(true); expect(kept).toMatchObject({ cult: 'mote', end: null }); run(OFFER.over + .2, floor); expect(C.may).toBe(true)
    C.read(); expect(kept.cult).toBe('mote')
  })
  test('eight of them, apart from each other and within the hall', () => {
    expect(PLACES).toHaveLength(8)
    for (const [i, a] of PLACES.entries()) { expect(Math.hypot(a.x - HALL.x, a.z - HALL.z)).toBeLessThan(HALL.r - .5); for (const b of PLACES.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.2) }
    const o = clampUnder(HALL.x + 40, HALL.z); expect(o.x - HALL.x).toBeLessThan(HALL.r); expect(clampUnder(HALL.x + 5, PASSAGE.z0 + 3).x).toBeLessThan(PASSAGE.x + PASSAGE.half)
  })
  test('the leader speaks from when one comes in, and is heard out before one kneels; whoever goes before that hears it from the start', () => {
    const d = down(), talk = ['traktorer', 'bilder', 'artikel'], from = d.said.indexOf('traktorer'); expect(d.C.hush).toBeLessThan(.05)
    d.run(5, floor); expect(d.said.slice(from)).toEqual(talk.slice(0, 2)); expect(d.C.may).toBe(false); expect(d.C.kneel()).toBe(false); expect(d.C.power).toBeLessThan(.8)
    d.run(3, out); expect(d.C.speaking).toBe(false); expect(d.C.power).toBeGreaterThan(.95); d.run(OFFER.over + .2, floor)
    expect(d.said.slice(from)).toEqual([...talk.slice(0, 2), ...talk]); expect(d.C.may).toBe(true)
    // (heard out, it is not said again)
    d.run(3, out); d.run(OFFER.over, floor); expect(d.said.slice(from)).toHaveLength(5); expect(d.C.may).toBe(true)
  })
  test('the leader counts the tractors the player has', () => {
    expect([0, 1, 4, 12, 13].map(n => lineOf('traktorer', n)[1].split('.')[0])).toEqual(['Inga traktorer', 'En traktor', 'Fyra traktorer', 'Tolv traktorer', '13 traktorer'])
    expect(lineOf('sagt')).toBe(LINES.sagt); expect(lineOf('upp')).toBeUndefined()
  })
  test('kneeling: only at the meeting; one is made welcome, and then one is up again, one of them, with the staircase there for good', () => {
    const kept = freshNaste(), q = begin(kept); expect(q.C.may).toBe(false); expect(q.C.kneel()).toBe(false)
    const d = down(), me = { ...KNEEL, yaw: Math.PI }; d.run(OFFER.over, me); expect(d.C.may).toBe(true); expect(d.C.kneel()).toBe(true); expect(d.C.kneel()).toBe(false); expect(d.C.flash(me)).toBe(false)
    d.run(KNEELING.film - .3, me); expect(d.C.kneeling).toBe(true); expect(d.kept.end).toBeNull()
    d.run(.7, me); expect(d.said.slice(-7)).toEqual(['traktorer', 'bilder', 'artikel', 'kna', 'sagt', 'film', 'upp']); expect(d.kept.end).toBe('kna'); expect(d.C.kneeling).toBe(false); expect(d.C.black).toBe(0)
    // (nothing more comes of it, nor of a picture; and the way up is open now and on every visit after)
    const n = d.said.length; d.run(5, me); expect(d.C.flash(me)).toBe(false); d.run(5, out); expect(d.said).toHaveLength(n); expect(d.C.open).toBe(true); expect(d.C.may).toBe(false)
    expect(begin(restoreStory({ ...freshStory(), missions: { naste: d.kept } }).missions.naste).C.open).toBe(true)
  })
  test('the dark ends for one who has backed as far out into the passage as it goes', () => {
    const { C, run } = down(), o = { x: PASSAGE.x, z: PASSAGE.stairs - 1 }
    expect(C.flash(floor)).toBe(true); C.push(o, PASSAGE.y, .35)
    run(FLASHES.length * (ALONE + 1) + 10, { x: o.x, y: PASSAGE.y, z: o.z, yaw: 0 }); expect(C.dark).toBe(false)
  })
  test('a picture: the lights go, they come nearer at each flash, and then the candles burn as if nothing had happened', () => {
    const { C, said, kept, run } = down(), near = () => Math.min(...C.figures.map(f => Math.hypot(f.x - floor.x, f.z - floor.z)))
    expect(C.flash({ ...floor, y: 0 })).toBe(false); expect(C.flash(floor)).toBe(true); expect(C.dark).toBe(true); expect(C.may).toBe(false); let was = near()
    expect(C.flash(floor)).toBe(false) // (the flash has to load)
    const o = { x: PASSAGE.x, z: PASSAGE.stairs - 1 }; expect(C.push(o, PASSAGE.y, .3)).toBe(true); expect(o.z).toBeGreaterThan(PASSAGE.stairs)
    for (let n = 1; n < FLASHES.length; n++) { run(GAP + .1, floor); expect(C.power).toBeLessThan(.01); expect(C.flash(floor)).toBe(true); if (n > 1) expect(near()).toBeLessThan(was); was = near() }
    expect(was).toBeLessThan(1); run(.6, BACK); expect(said.at(-1)).toBe('ljus'); expect(C.black).toBeGreaterThan(.8); expect(C.dark).toBe(false)
    C.figures.forEach((f, i) => expect(f).toMatchObject({ x: PLACES[i].x, z: PLACES[i].z, y: PLACES[i].y })); for (const p of PLACES) expect(Math.hypot(p.x - BACK.x, p.z - BACK.z)).toBeGreaterThan(1.2)
    // (and one may kneel, or take another)
    run(RELIT + .6, BACK); expect(C.black).toBe(0); expect(C.power).toBeGreaterThan(.85); expect(said.filter(e => e === 'traktorer')).toHaveLength(2); run(OFFER.over, BACK); expect(kept.end).toBeNull(); expect(C.may).toBe(true); expect(C.flash(BACK)).toBe(true)
  })
  test('whoever stands still in the dark is flashed at all the same', () => { const { C, said, run } = down(); C.flash(floor); run((ALONE + .2) * FLASHES.length, floor); expect(said.filter(e => e === 'flash')).toHaveLength(FLASHES.length - 1); expect(said).toContain('ljus') })
})

test('the car at home stands on the drive, clear of the garage and the fence, and stops the walker only when there', () => {
  const { supra: c, garage: g, fence } = HOME_LAYOUT
  expect(c.z - c.d / 2).toBeGreaterThan(g.z1 + .5); expect(c.x - c.w / 2).toBeGreaterThan(fence.driveX0)
  for (const home of [true, false]) {
    const env = createHomeEnv({ cars: { supra: home } }), me = { ...HOME_SPAWN, x: c.x + 1.6, z: c.z, y: 0, yaw: Math.PI / 2 }
    for (let i = 0; i < 20; i++) stepHomeWalk(me, { f: 1, s: 0 }, 1 / 60, env)
    if (home) expect(me.x).toBeGreaterThan(c.x + c.w / 2); else expect(me.x).toBeLessThan(c.x + c.w / 2)
  }
})

test('the wardrobe stands in the garage, is walked up to and opened there, and leaves the chest of drawers by the bed free', () => {
  const { wardrobe: w, garage: g } = HOME_LAYOUT, env = createHomeEnv()
  expect(w.x + w.d / 2).toBeLessThan(g.x1 - .24); expect(w.y + w.h).toBeLessThan(g.h)
  // (in from the drive, past the car, and on towards it)
  const me = { ...HOME_SPAWN, x: 10.5, z: 6.5, y: 0, yaw: 0 }, go = (yaw, done) => { me.yaw = yaw; for (let i = 0; i < 240 && !done(); i++) stepHomeWalk(me, { f: 1, s: 0 }, 1 / 60, env) }
  go(0, () => me.z < w.z); go(-Math.PI / 2, () => false)
  expect(me.x).toBeLessThan(w.x - w.d / 2); expect(me.x).toBeGreaterThan(w.x - w.d / 2 - .4)
  expect(nearestHomeInteractable(me.x, me.z, { yaw: me.yaw, y: me.y })?.id).toBe('wardrobe')
  expect(env.solids.hit(3.4, -2.2, .26)).toBe(false); expect(nearestHomeInteractable(2.9, -2.2, { yaw: -Math.PI / 2, y: .22 })?.id).not.toBe('wardrobe')
})

test('reset erases everything the game has kept, developer mode, the settings and older saves too', () => {
  const storage = keys => { const kept = new Map(keys.map(k => [k, '1'])); return { get length() { return kept.size }, key: i => [...kept.keys()][i] ?? null, removeItem: k => kept.delete(k), left: () => [...kept.keys()] } }
  const local = storage([
    ...['', '-dev'].flatMap(dev => ['tjusterby-story' + dev, 'tjusterby-story-idle' + dev, 'tjusterby-story-idle' + dev + '-endings', 'tjusterby-idle' + dev, 'tjusterby-idle' + dev + '-endings']),
    'tjusterby-3d-prefs', 'someone-elses', 'tjusterby-mapedits', 'tjusterby-kartgenomgang',
  ]), session = storage(['tjusterby-no-intro', 'tjusterby-asset-editor'])
  eraseAll(local, session)
  // (what another page on the same address keeps is not the game's)
  expect(local.left()).toEqual(['someone-elses']); expect(session.left()).toEqual([])
})

test('all is open with the first mission done; a new game begins the story again with all of it open, until everything is erased', () => {
  const kept = new Map(), storage = { get length() { return kept.size }, key: i => [...kept.keys()][i] ?? null, removeItem: k => kept.delete(k) }
  const S = freshStory(); expect(allOpen(S)).toBe(false)
  S.missions.naste.done = true; expect(allOpen(S)).toBe(true)
  kept.set(SAVE, JSON.stringify(S)); kept.set('tjusterby-story-idle', '{"won":true}'); kept.set('tjusterby-story-idle-endings', '["flyg"]')
  S.garage.owned.push('van'); S.missions.naste.end = 'kna'; S.carTold = true
  const plus = restoreStory(JSON.parse(JSON.stringify(newGamePlus(S))))
  expect(allOpen(plus)).toBe(true); expect(openOf(plus)).toEqual(openOf(S)); expect(plus.clock).toBeTruthy(); const first = freshStory().missions; first.naste.offered = true; expect(plus.missions).toEqual(first)
  expect([plus.garage.owned.includes('van'), lootOf(plus), plus.carTold, plus.started]).toEqual([true, { book: true, robe: true }, true, true])
  // (its first mail says it otherwise, and the mission is there from the start; the night comes on the clock, which goes on after)
  tickStory(plus, .1); expect(inbox(plus)[0].id).toBe('naste'); expect(inbox(plus)[0].subject).not.toBe(mailOf('naste').subject); expect(missionsOf(plus).map(m => m.id)).toContain('naste')
  nightAt(plus); expect(plus.clock.tod).toBe(climateOf('raffinaderi').tod); plus.missions.naste.done = true
  plus.clock.year = 900; wake(plus); expect(plus.clock.year).toBe(900); expect(plus.clock.tod).toBe(freshClock().tod)
  newTycoon(storage, 'tjusterby-story-idle')
  expect([...kept.keys()]).toEqual([SAVE, 'tjusterby-story-idle-endings']); expect(allOpen(restoreStory(JSON.parse(kept.get(SAVE))))).toBe(true)
  eraseAll(storage); expect(allOpen(restoreStory(kept.get(SAVE) ?? null))).toBe(false)
})

test("developer mode's way past the first mission leaves the story as it is the morning after it", () => {
  const S = freshStory(); skipNaste(S)
  expect(allOpen(S)).toBe(true); expect(S.clock).toBeTruthy(); expect(byDay(S)).toBe(true)
  // (nothing of it is lost in a save, and the cult writes as soon as one is up)
  expect(restoreStory(JSON.parse(JSON.stringify(S))).missions).toEqual(S.missions); tickStory(S, 1); expect(S.mails.gava).toEqual({ read: false })
})

test('the cabin is lent by mail once Tycoon has been gone out to, pays once one is out, and its boat is kept where it lies', () => {
  const S = freshStory(); S.missions.naste.slept = true; tickStory(S, 60); expect(S.mails.stugan).toBeUndefined()
  S.started = true; expect(tickStory(S, .1, true).map(m => m.id)).not.toContain('stugan'); expect(tickStory(S, .1).map(m => m.id)).toContain('stugan'); expect(missionsOf(S).map(m => m.id)).toContain('emsalo')
  expect(payCabin(S, null)).toBeGreaterThan(0); expect(S.prizes).toBeGreaterThan(0)
  const back = () => restoreStory(JSON.parse(JSON.stringify(S))).boat
  expect(back()).toBeNull(); S.boat = { x: 1000, z: 1700, h: 2 }; expect(back()).toEqual(S.boat); S.boat = { x: 'x' }; expect(back()).toBeNull()
})
