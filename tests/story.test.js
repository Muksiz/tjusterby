// The story (story.html, docs/story-mode.md): its mail and saves, the map's regions and view, the desk at home and the
// first mission: the drive to the refinery, the hole in its fence, the warehouse, and what a picture of Eagle S shows
import './canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gridAt, pack, unpack } from '../src/story/pack.js'
import { REGIONS, RECT, explored, regionAt } from '../src/story/regions.js'
import { createMapCam, MAX } from '../src/story/mapcam.js'
import { MAILS, MISSIONS, TIP_AT, freshStory, inbox, missionsOf, readMail, restoreStory, tickStory, unread } from '../src/story/state.js'
import { LINES, STEPS, createNaste, freshNaste } from '../src/story/naste.js'
import { FILM, FOX, HOLE as MAP_HOLE, SHOTS, SMOKERS, START, START_T, createOuting, filmAt, filmTod, foxAt, holeAt, turnTo } from '../src/story/drive.js'
import { landView } from '../src/story/view.js'
import { ground, storyGround } from '../src/world/oilground.js'
import { buildPlan } from '../src/world/oilplan.js'
import { BRIDGE, DRUMS, HOLE, HOLE_SPAWN, STORE, STORY_RACK, inStore, isAcross, onShip, shipShot } from '../src/world/oilstory.js'
import { FENCE, fenceRuns } from '../src/world/refineryplan.js'
import { NIGHT_T } from '../src/world/daytime.js'
import { createEnv } from '../src/world/oilwalk.js'
import { reach } from '../src/world/oilreach.js'
import { HOME_LAYOUT, HOME_SPAWN, createHomeEnv, deskSeat, nearestHomeInteractable, stepHomeWalk } from '../src/world/homeplan.js'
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
    expect(readMail(S, 'naste')).toBe(true); expect(readMail(S, 'naste')).toBe(false); expect(readMail(S, 'finns-inte')).toBe(false)
    expect(unread(S)).toBe(1)
    expect(missionsOf(S)[0]).toMatchObject({ id: 'naste', state: 'new' })
  })
  test('the tip is the editor\'s, on 1975, Eagle S and the hole in the fence', () => {
    const m = MAILS.find(q => q.id === 'naste'), body = m.body.join(' ')
    expect(m.from).toBe('Redaktören'); expect(m.subject).toBe('Vuoden 1975 arsenikkiskandaali')
    for (const word of ['1975', 'Eagle S', 'visselblåsar', 'hål i staketet', 'gamla del', 'bilder']) expect(body).toContain(word)
  })
  test('a kept story comes back whole, a broken one starts over', () => {
    const S = freshStory(); tickStory(S, TIP_AT); readMail(S, 'jobbet'); S.tod = .6; Object.assign(S.missions.naste, { begun: true, seen: true, step: 'tak', photos: { fat: 'data:x' } })
    expect(restoreStory(JSON.parse(JSON.stringify(S)))).toEqual(S)
    for (const bad of [null, 7, 'x', {}, { v: 0 }]) expect(restoreStory(bad)).toEqual(freshStory())
    expect(restoreStory({ v: 1, mails: { gone: {} }, missions: { naste: 3 }, tod: 'x' })).toEqual(freshStory())
  })
  test('a story from before the mission was made anew keeps its mail, not its steps', () => {
    const S = restoreStory({ v: 1, t: 90, mails: { jobbet: { t: 0, read: true }, naste: { t: 40, read: true }, torsdag: { t: 80, read: false } }, missions: { naste: { begun: true, step: 'clues', clues: ['bricka'], photos: { bricka: 'data:x' }, done: false } } })
    expect(S.missions.naste).toEqual(freshNaste()); expect(inbox(S).map(m => m.id)).toEqual(['naste', 'jobbet']); expect(S.tod).toBe(START_T)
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
  test('missions lie where the player may go by the time they are there', () => { for (const m of Object.values(MISSIONS)) { const S = freshStory(); S.missions.naste.done = !!m.when; tickStory(S, .1); expect(explored(S.open, ...m.at)).toBe(true) } })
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

describe('the drive to the refinery', () => {
  const by = { x: MAP_HOLE.x, z: MAP_HOLE.z + 8 }, far = { x: START.hem.x, z: START.hem.z }, flat = () => 5
  const run = (o, s, me, mode) => { const out = []; for (let t = 0; t < s; t += .05) out.push(...o.step(.05, me, mode)); return out }
  test('by day the men stand there; back in the car night falls, and they are gone', () => {
    const o = createOuting()
    expect(run(o, 1, far, 'walk')).toEqual([]); expect(run(o, 1, far, 'drive')).toEqual([]) // (nothing to see yet: no film)
    expect(run(o, 1, by, 'drive')).toEqual(['seen']); expect(o.film).toBeNull()
    expect(run(o, 1, by, 'walk')).toEqual([]); expect(o.placeAt(MAP_HOLE.x, MAP_HOLE.z)).toBeNull()
    expect(run(o, .05, by, 'drive')).toEqual(['film'])
    const rest = run(o, FILM + 1, by, 'drive')
    expect(rest).toEqual(['dark', 'over']); expect(o.dark).toBe(true); expect(o.tod).toBe(NIGHT_T)
    expect(o.placeAt(MAP_HOLE.x, MAP_HOLE.z)).toMatchObject({ id: 'raffinaderi', enter: true })
    run(o, 5, by, 'walk'); expect(run(o, 5, by, 'drive')).toEqual([]); expect(o.tod).toBe(NIGHT_T)
  })
  test('whoever comes by night, or waits for it, gets in without the film', () => {
    const n = createOuting({ tod: NIGHT_T }); expect([...run(n, 1, by, 'walk'), ...run(n, 1, by, 'drive')]).toEqual([]); expect(n.placeAt(MAP_HOLE.x, MAP_HOLE.z).id).toBe('raffinaderi')
    const w = createOuting({ seen: true }), out = []; for (let i = 0; i < 4000 && !w.dark; i++) out.push(...w.step(.5, by, 'walk'))
    expect(out).toEqual(['dark'])
  })
  test('it can be skipped, not by the key press that began it', () => {
    const o = createOuting({ seen: true }); run(o, .1, by, 'walk'); run(o, .05, by, 'drive'); o.skip(); expect(o.step(.05, by, 'drive')).toEqual([])
    run(o, 2, by, 'drive'); o.skip(); expect(o.step(.05, by, 'drive')).toContain('over'); expect(o.dark).toBe(true)
  })
  test('before the mail has come there is nothing by the hole', () => {
    const o = createOuting({ tod: NIGHT_T, job: false }); expect(run(o, 1, by, 'walk')).toEqual([]); expect(o.goal).toBe(''); expect(o.placeAt(MAP_HOLE.x, MAP_HOLE.z)).toBeNull()
    expect(createOuting({ job: false }).placeAt(START.hem.x, START.hem.z)).not.toBeUndefined()
  })
  test('the men fill the hole, and coming out of it one is not on the way in again', () => {
    const xs = SMOKERS.map(p => p.x).sort((a, b) => a - b), gaps = [MAP_HOLE.x - MAP_HOLE.w / 2, ...xs.flatMap(x => [x - .5, x + .5]), MAP_HOLE.x + MAP_HOLE.w / 2]
    for (let i = 0; i < gaps.length; i += 2) expect(gaps[i + 1] - gaps[i]).toBeLessThan(.7)
    expect(holeAt(START.hal.x, START.hal.z).enter).toBe(false)
  })
  test('the film: the clock only goes on, to midnight, and the camera stays over the ground', () => {
    const car = { x: by.x, y: 5, z: by.z, h: 1 }; let was = START_T
    for (let t = 0; t <= FILM; t += .1) {
      const T = filmTod(START_T, t), q = filmAt(t, car, flat)
      expect(T).toBeGreaterThanOrEqual(was); was = T
      expect([...q.eye, ...q.target].every(Number.isFinite)).toBe(true); expect(q.eye[1]).toBeGreaterThan(5.5)
    }
    expect(was).toBeCloseTo(NIGHT_T, 6)
    expect(filmTod(.7, 0)).toBeGreaterThanOrEqual(.7) // (begun late in the evening, it does not go back)
  })
  test('its shots: up from the car without a jump, the fox asleep before they leave it, still pictures for who wants them', () => {
    const car = { x: by.x, y: 5, z: by.z, h: 1 }
    for (let t = .05; t < SHOTS.fox - .1; t += .05) { const a = filmAt(t, car, flat).eye, b = filmAt(t + .05, car, flat).eye; expect(Math.hypot(...a.map((v, i) => v - b[i]))).toBeLessThan(6) }
    expect(foxAt(SHOTS.fox)).toEqual({ down: 0, eyes: 1 }); expect(foxAt(SHOTS.village - .1)).toEqual({ down: 1, eyes: 0 })
    expect(filmAt(SHOTS.fox + 1, car, flat).target[0]).toBeCloseTo(FOX.x, 6)
    expect(filmAt(SHOTS.village + 1, car, flat, true)).toEqual(filmAt(SHOTS.back - 1, car, flat, true))
  })
  test('the arrow: straight on is 0, to the right over 0', () => {
    expect(turnTo(0, 0, 0, 0, -10)).toBeCloseTo(0, 6); expect(turnTo(0, 0, 0, 10, 0)).toBeCloseTo(Math.PI / 2, 6); expect(turnTo(0, 0, Math.PI / 2, 0, -10)).toBeCloseTo(Math.PI / 2, 6)
  })
  test('a hole in the fence is a gap in it there and nowhere else', () => {
    const len = R => R.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0), hole = MAP_HOLE
    expect(FENCE.length).toBeGreaterThan(3); expect(len(fenceRuns()) - len(fenceRuns([hole]))).toBeCloseTo(hole.w, 1); expect(fenceRuns([hole]).length).toBe(fenceRuns().length + 1)
  })
})

describe('Välkommen till familjen', () => {
  const { site } = buildPlan({ story: true }), env = createEnv(site, ground)
  // (the ground knows of the mission only while it is played)
  const look = (x, y, z) => { const [mx, my, mz] = onShip(0, 0, 8); return shipShot({ x, y, z, yaw: Math.atan2(-(mx - x), -(mz - z)), pitch: Math.atan2(my - y, Math.hypot(mx - x, mz - z)) }) }

  test('played through: shut in, up on the roof, over the bridge, with a picture of the ship', () => {
    const kept = freshNaste(), steps = [], M = createNaste(kept, { onStep: s => steps.push(s) }), mid = (STORE.z0 + STORE.z1) / 2
    M.begin()
    expect(M.at(STORE.x0 + 1, STORE.door.z, 0)).toBe(false); expect(M.shut).toBe(false); expect(M.barred).toBe(true)
    expect(M.at(STORE.x0 + 8, STORE.door.z, 0)).toBe(true); expect(M.shut).toBe(true); expect(M.barred).toBe(true)
    expect(M.shoot('fat')).toBe(true); expect(M.shoot('hidden')).toBe(false)
    expect(M.at(270, mid, STORE.h)).toBe(true); expect(M.barred).toBe(false); expect(M.done).toBe(false)
    expect(M.shoot('skepp')).toBe(true); expect(M.done).toBe(false)
    expect(M.at(BRIDGE.x, BRIDGE.to - 3, STORE.h)).toBe(true); expect(M.done).toBe(true)
    expect(steps).toEqual([...STEPS.slice(1), 'done']); expect(M.at(270, mid, STORE.h)).toBe(false)
    for (const s of STEPS) expect(LINES[s]).toHaveLength(2)
  })
  test('the ship can be taken after the bridge too, and the pictures are kept to the next time', () => {
    const kept = { ...freshNaste(), begun: true, step: 'bron' }, M = createNaste(kept); expect(M.goal).toContain('Eagle S')
    M.shoot('skepp'); expect(kept.done).toBe(true)
    M.begin(); expect(kept.step).toBe('in'); expect(kept.photos.skepp).toBeTruthy(); expect(M.shut).toBe(false)
  })
  test('refused a view, the goal says to climb', () => { const M = createNaste(freshNaste()); expect(M.goal).not.toContain('högre'); M.shoot('far'); expect(M.goal).toContain('högre') })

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
  test('from the roof\'s edge towards the quay she is seen, from its middle or turned away not', () => {
    expect(look(STORE.x1 - 1, STORE.h + 1.66, 10)).toBe('good'); expect(look(245, STORE.h + 1.66, 10)).toBe('hidden')
    expect(shipShot({ x: STORE.x1 - 1, y: STORE.h + 1.66, z: 10, yaw: Math.PI / 2 })).toBe('none'); expect(DRUMS).toBeGreaterThan(5000)
  })
  test('the doors: open until one is inside, then shut to both sides, and the camera sees the drums', () => {
    const M = createNaste(freshNaste()), w = createNasteWorld(M, { goal() {}, line() {}, photo() {}, out() {} }), out = { x: 0, z: 0 }
    M.begin(); expect(w.push(STORE.x0, STORE.door.z, 0, .3, out)).toBe(false)
    M.at(STORE.x0 + 8, STORE.door.z, 0)
    expect(w.push(STORE.x0 + .3, STORE.door.z, 0, .3, out)).toBeTruthy(); expect(inStore(out.x, out.z, 0)).toBe(true)
    expect(w.push(STORE.x0 - .2, STORE.door.z, 0, .3, out)).toBeTruthy(); expect(out.x).toBeLessThan(STORE.x0)
  })
  test('without the mission the refinery has none of it', () => {
    const s = buildPlan().site
    expect(s.spots.some(q => q.clue)).toBe(false); expect([...s.chunks.keys()].some(k => /store|drums|screens|^hole/.test(k))).toBe(false)
    storyGround(false); expect(Number.isFinite(ground(HOLE.x, HOLE.z))).toBe(true)
  })
})
