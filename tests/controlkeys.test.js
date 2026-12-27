// The keys to the control building in the first mission (src/story/keys.js, keysworld.js, src/world/oil/oilkeys.js): asked for at the
// main gate, found in the old office, handed over and followed to the door; that the door is the only way in; the logbook, and the
// staircase that opens as one turns from it; and the films on the way, which are passed when they are missing
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { uniform } from 'three/tsl'
import { KNEELING, createCult } from '../src/story/cult.js'
import { journalOf } from '../src/story/journal.js'
import { ASKS, AWAY, FILM, KEYS, KEYS_LINES, SOON, STAYS, TOLD, UNLOCKING, createKeys, isOpen, keysAt, keysGoal } from '../src/story/keys.js'
import { logbook } from '../src/story/keysworld.js'
import { createNaste, freshNaste, nasteGoal } from '../src/story/naste.js'
import { createNasteWorld } from '../src/story/nasteworld.js'
import { createReel } from '../src/story/reel.js'
import { PATIENCE, REELS } from '../src/story/side.js'
import { freshStory, restoreStory } from '../src/story/state.js'
import { goalsOf } from '../src/story/wayfind.js'
import { activitiesOf } from '../src/story/activities.js'
import { waySteps } from '../src/world/footway.js'
import { OWNER } from '../src/world/oil/oilbensa.js'
import { KNEEL, cultGround } from '../src/world/oil/oilcult.js'
import { CONTROL } from '../src/world/oil/oilground.js'
import { BOOK_AT, CONTROL_DOOR, KEYS_AT, OFFICE, UNLOCKS } from '../src/world/oil/oilkeys.js'
import { buildPlan, indoorsAt, whereAt } from '../src/world/oil/oilplan.js'
import { reach } from '../src/world/oil/oilreach.js'
import { HOLE_SPAWN, STORE, barred } from '../src/world/oil/oilstory.js'
import { BODY, createEnv } from '../src/world/oil/oilwalk.js'
import { oilWalk } from '../src/world/oil/oilway.js'

const { hypot, PI } = Math
const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround)
const home = o => ({ ...freshNaste(), begun: true, photos: { skepp: 'x' }, bensa: 'hemma', ...o })
const find = (walk, from, goals) => { const it = waySteps(walk, from, goals); let s; do s = it.next(); while (!s.done); return s.value }
const gate = { x: OWNER.x + 1.5, y: OWNER.y, z: OWNER.z }, way = [{ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }]

describe('the rules', () => {
  const make = (M, reel = null) => { const said = [], K = createKeys(M, reel, w => said.push(w)); return { K, said, run(s, me = gate) { for (let t = 0; t < s - 1e-6; t += .05) K.step(.05, me) } } }
  test('he can be asked once Bensa is home and what comes with it is over, and only once', () => {
    const M = home(), { K, said, run } = make(M); expect([K.may(false), K.may(true), make(home({ bensa: 'famnen' })).K.may(true), make(home({ cult: 'mote' })).K.may(true)]).toEqual([false, true, false, false])
    expect(K.take()).toBe(false); expect(K.give()).toBe(false)
    expect(K.ask()).toBe(true); expect(K.ask()).toBe(false); expect(K.may(true)).toBe(false); expect(said).toEqual(['nycklar'])
    run(ASKS.at(-1)[0] + .1); expect(said).toEqual(ASKS.map(a => a[1])); expect(M.keys).toBe('leta')
  })
  test('he asks after them when the player has been away and comes back without', () => {
    const { K, said, run } = make(home()); K.ask(); run(ASKS.at(-1)[0] + TOLD + 5); expect(said).not.toContain('inga')
    run(.1, { x: OWNER.x + AWAY + 1, y: 0, z: OWNER.z }); run(9); expect(said.filter(s => s === 'inga')).toHaveLength(1)
  })
  test('the film is fetched near the hook and shown a moment after the keys are taken', () => {
    const near = []; let began = 0; const { K, run } = make(home(), { near: (d, soon) => near.push(d < soon), start: () => began++ })
    K.ask(); run(.1); expect(near).not.toContain(true); run(.1, { x: KEYS_AT.x + SOON - 1, y: 0, z: KEYS_AT.z }); expect(near).toContain(true)
    expect(K.take()).toBe(true); run(FILM - .1); expect(began).toBe(0); run(.2); expect(began).toBe(1); run(9); expect(began).toBe(1)
  })
  test('he walks with them, unlocks, and goes back to his chair', () => {
    const M = home({ keys: 'har' }), { K, said, run } = make(M); expect(K.give()).toBe(false); K.way = way; expect(K.give()).toBe(true); expect(M.keys).toBe('folj')
    // (he waits for whoever doesn't come along)
    run(20, { x: -40, y: 0, z: 0 }); expect(M.keys).toBe('folj'); run(6, { x: 8, y: 0, z: 0 }); expect(M.keys).toBe('oppen'); expect(isOpen(M)).toBe(true)
    run(STAYS + 9, { x: 8, y: 0, z: 0 }); expect(K.guide).toBe(null); expect(said).toEqual(['hittade', 'gar', 'laser', 'oppen', 'hemma'])
  })
  test('gone on with half way, he is where the player is', () => {
    const M = home({ keys: 'folj' }), { K, run } = make(M), me = { x: 9, y: 0, z: 0 }; run(1, me); expect(K.guide).toBe(null); K.way = way; run(.1, me); expect(K.guide.x).toBeGreaterThan(8); run(UNLOCKING + 1, me); expect(M.keys).toBe('oppen')
  })
  test('there are words and a goal for each step', () => {
    for (const [who, text] of Object.values(KEYS_LINES)) expect([who.length > 0, text.length > 0]).toEqual([true, true])
    const goals = [null, ...KEYS.slice(0, -1)].map(keys => nasteGoal(home({ keys }))); expect(new Set(goals).size).toBe(4); expect(goals[0]).toBe(keysGoal({ keys: null }))
    const S = freshStory(); Object.assign(S.missions.naste, home({ keys: 'oppen' })); const items = () => journalOf(S, 'raffinaderi')[0].items
    expect(items().at(-1)).toMatchObject({ done: false, text: expect.stringContaining('loggboken') }); S.missions.naste.cult = 'tomt'; expect(items().filter(i => i.text.includes('loggboken'))).toEqual([expect.objectContaining({ done: true })])
  })
  test('an older save goes on where it was, and is not locked out of what it has seen', () => {
    const from = o => { const S = JSON.parse(JSON.stringify(freshStory())), k = Object.assign(S.missions.naste, home(o)); if (!('keys' in o)) delete k.keys; return restoreStory(S).missions.naste }
    expect(from({ cult: 'blink' })).toMatchObject({ cult: null, keys: 'oppen' }); expect(from({ cult: 'mote' })).toMatchObject({ cult: 'mote', keys: 'oppen' })
    expect(from({ end: 'kna', done: true }).keys).toBe('oppen'); expect(from({}).keys).toBe(null); expect(from({ keys: 'har' }).keys).toBe('har'); expect(from({ keys: 'hopp' }).keys).toBe(null)
  })
})

describe('the logbook', () => {
  const at = yaw => ({ x: BOOK_AT.x + .9, y: BOOK_AT.y, z: BOOK_AT.z, yaw }), TO = PI / 2, FROM = -PI / 2
  const make = M => { const said = [], C = createCult(M, w => said.push(w)); return { C, said, run(s, me, reading) { for (let t = 0; t < s; t += .05) C.update(.05, me, reading) } } }
  test('the staircase opens as one turns from it, not while one reads, and never without it', () => {
    const M = home({ keys: 'oppen' }), { C, said, run } = make(M); run(5, at(TO)); run(5, at(FROM)); expect(C.open).toBe(false)
    C.read(); expect(M.cult).toBe('boken'); run(5, at(TO)); run(5, at(FROM), true); expect(C.open).toBe(false); run(.1, at(FROM)); expect(C.open).toBe(true); expect(said).toEqual(['boken', 'tomt'])
    C.read(); expect(M.cult).toBe('tomt')
    const N = home(); make(N).C.read(); expect(N.cult).toBe(null)
  })
  test('or as one walks off backwards', () => { const M = home({ keys: 'oppen' }), { C, run } = make(M); C.read(); run(.1, { ...at(TO), x: BOOK_AT.x + 4 }); expect(C.open).toBe(true) })
  test('the last line is tonight\'s: the ship, the arsenic, and nobody\'s name', () => {
    const { rows, body } = logbook(new Date(2026, 0, 2)); expect(rows.at(-1).slice(0, 3)).toEqual(['2.1', 'Eagle S', 'arsenik']); expect(rows.at(-2)[0]).toBe('1.1'); expect(rows[0][0]).toBe('27.12'); expect(body.at(-1)).not.toContain('Näste')
  })
})

describe('the films', () => {
  const rig = state => { const log = []; let end; const R = createReel({ state: () => state, play: n => { log.push(n); return new Promise((yes, no) => { end = { yes, no } }) }, drop: () => log.push('slapp') }, 'under', s => log.push(s)); return { R, log, end: how => end[how](new Error('x')), run(s) { for (let t = 0; t < s; t += .05) R.step(.05) } } }, soon = () => new Promise(r => setTimeout(r, 0))
  test('one that is there is shown once, however it ends', async () => { for (const how of ['yes', 'no']) { const r = rig('finns'); r.run(1); expect(r.log).toEqual([]); r.R.start(); r.run(1); await soon(); expect(r.R.busy).toBe(true); r.end(how); await soon(); expect([r.R.busy, r.log]).toEqual([false, ['under', how === 'yes']]); r.run(1); expect(r.log).toHaveLength(2) } })
  test('one that is missing, or never comes, is passed', () => { const a = rig('saknas'); a.R.start(); a.run(.05); expect([a.R.busy, a.log]).toEqual([false, ['slapp', false]]); const b = rig('hamtas'); b.R.start(); b.run(PATIENCE - .5); expect(b.R.busy).toBe(true); b.run(1); expect(b.R.busy).toBe(false); const c = createReel(null, 'under'); c.near(0, 1); c.start(); c.step(.1); expect(c.busy).toBe(false) })
  test('the last one comes when one is welcome, and the leader waits for it to be over', () => {
    let on = false; const said = [], M = home({ keys: 'oppen', cult: 'mote' }), C = createCult(M, w => { said.push(w); if (w === 'film') on = true }, () => on), run = s => { for (let t = 0; t < s; t += .05) C.update(.05, { ...KNEEL, yaw: PI }) }
    expect(C.kneel()).toBe(true); run(KNEELING.up + 9); expect(said.slice(-2)).toEqual(['sagt', 'film']); expect(M.end).toBe(null)
    on = false; run(KNEELING.up - KNEELING.film + .2); expect(said.slice(-3)).toEqual(['film', 'kapa', 'upp']); expect(said.filter(s => s === 'film')).toHaveLength(1); expect(M.end).toBe('kna')
  })
  test('each has its place in the book', () => { for (const n of ['tidsresan', 'under']) expect([REELS[n].file.endsWith('.mp4'), REELS[n].leaf.text.length > 0]).toEqual([true, true]) })
})

describe('in the refinery', () => {
  const from = { x: HOLE_SPAWN.x, z: HOLE_SPAWN.z, y: cultGround(HOLE_SPAWN.x, HOLE_SPAWN.z) }
  test('the old office is walked into, and one is indoors there', () => {
    const q = keysAt({ keys: 'leta' }).goal, w = find(oilWalk(env), from, [q]), e = w.points.at(-1); expect(w.there).toBe(true)
    expect(whereAt(e.x, e.z, e.y)).toBe('Gamla kontoret'); expect(indoorsAt(e.x, e.z, e.y)).toBe(true); expect(whereAt(OFFICE.x, OFFICE.z - 9, e.y)).not.toBe('Gamla kontoret')
    const s = site.spots.find(p => p.id === 'nycklar'); expect(hypot(e.x - s.x, e.z - s.z)).toBeLessThan(s.r)
  }, 60000)
  test('asked, found, given, followed and in: played through the world, without a film', async () => {
    const S = freshStory(), kept = Object.assign(S.missions.naste, home({ tip: 'sedd', open: true })), said = [], papers = [], M = createNaste(kept); let reading = false
    const w = createNasteWorld(M, { line: l => said.push(l), photo() {}, out() {}, save() {}, black() {}, kneel() {}, paper: p => { papers.push(p); reading = true }, taken: () => reading, films: { state: () => 'saknas', drop() {}, play: async () => { throw new Error('not there') } } })
    const scene = new THREE.Scene(), air = { solid: new THREE.MeshBasicMaterial(), glow: new THREE.MeshBasicMaterial(), material: () => new THREE.MeshBasicMaterial(), u: { px: uniform(.001), time: uniform(0) } }
    const walk = oilWalk(env, { shut: (...a) => w.shut(...a) }), spots = site.spots.length
    M.begin(); w.start({ scene, air, site, rides: { list: [], clear() {}, on: null }, way: { walk, site }, reduce: false, sound() {} })
    let t = 0; const me = { ...gate, yaw: 0, pitch: 0 }, cam = new THREE.PerspectiveCamera(), spot = id => site.spots.find(s => s.id === id), rolf = () => scene.getObjectByName('husse')
    const go = secs => { for (let k = 0; k < secs; k += .05) { t += .05; cam.position.set(me.x, me.y + 1.66, me.z); w.update(.05, t, cam.position, cam, me, null, { back: false }) } }, use = id => { expect([id, w.off(spot(id))]).toEqual([id, false]); return w.use(spot(id)) }
    const next = () => goalsOf('raffinaderi', S, activitiesOf('raffinaderi', S).find(a => a.id === 'naste'), site)
    const out = {}, blocked = (dx, r = .26) => !!w.push(CONTROL_DOOR.x + dx, CONTROL_DOOR.z, .15, r, out)
    // (shut: nobody comes in, and whoever is in there comes out)
    expect(blocked(.2)).toBe(true); expect(out.x).toBeGreaterThan(CONTROL_DOOR.x); expect(blocked(3)).toBe(false); expect(blocked(-3)).toBe(false)
    const book = { x: BOOK_AT.x + .8, z: BOOK_AT.z, y: BOOK_AT.y, r: .7, up: 1 }; expect(find(walk, gate, [book]).there).toBe(false)
    // (the way from the night guard into warehouse 5 goes round its open doors, not through them)
    const yard = { x: 234.5, z: 5.3, y: cultGround(234.5, 5.3) }, into = find(walk, yard, [{ x: STORE.x0 + 6.5, z: STORE.door.z, y: null, r: .8 }]); expect(into.there).toBe(true)
    into.points.slice(1).forEach((b, i) => { const p = into.points[i]; for (let k = 0; k <= 1; k += .02) expect(!!w.push(p.x + (b.x - p.x) * k, p.z + (b.z - p.z) * k, .1, BODY.r - .02, out)).toBe(false) })
    go(.5); expect(w.off(spot('nycklar'))).toBe(true); expect(w.off(spot('genycklar'))).toBe(true); use('fraga'); go(ASKS.at(-1)[0] + 1); expect(w.off(spot('fraga'))).toBe(true)
    Object.assign(me, find(walk, gate, next()).points.at(-1)); go(.2); use('nycklar'); go(FILM + 5); expect(kept.keys).toBe('har'); expect(w.keys.busy).toBe(false)
    for (let k = 0; k < 400 && w.off(spot('genycklar')); k++) go(.5)
    Object.assign(me, gate); go(.2); use('genycklar'); const start = rolf().position.clone()
    for (let k = 0; k < 900 && kept.keys !== 'oppen'; k++) { go(.1); const g = w.keys.keys.guide; Object.assign(me, { x: g.x, y: g.y, z: g.z + 1.5 }) }
    expect(kept.keys).toBe('oppen'); expect(start.distanceTo(rolf().position)).toBeGreaterThan(40); expect(hypot(rolf().position.x - UNLOCKS.x, rolf().position.z - UNLOCKS.z)).toBeLessThan(.6); expect(blocked(.2)).toBe(false)
    go(STAYS + 40); expect(rolf().position.distanceTo(new THREE.Vector3(OWNER.x, OWNER.y, OWNER.z))).toBeLessThan(.1)
    // up to the book, and down again; the floor is there till one turns from it
    const up = find(walk, { x: UNLOCKS.x, y: .15, z: UNLOCKS.z }, next()); expect(up.there).toBe(true); Object.assign(me, up.points.at(-1), { yaw: PI / 2 }); go(.1); use('loggbok'); go(1); expect([papers.length, kept.cult]).toEqual([1, 'boken'])
    me.yaw = -PI / 2; go(1); expect(kept.cult).toBe('boken'); reading = false; go(.1); expect(kept.cult).toBe('tomt')
    const down = find(walk, me, next()); expect(down.there).toBe(true); Object.assign(me, down.points.at(-1)); go(.2); use('kna'); go(KNEELING.up + 1); expect(kept.end).toBe('kna')
    expect(find(walk, me, next()).there).toBe(true); w.dispose(); site.spots.length = spots
  }, 120000)
  test('the door is the only way in: shut, nothing outside leads to a floor in there, not even the roof', () => {
    const area = [CONTROL.x - 30, CONTROL.z - 30, CONTROL.x + 30, CONTROL.z + 30], from = [UNLOCKS.x, .15, UNLOCKS.z], floors = r => [.15, 4.75, 9.35].map(y => r.at(CONTROL.x + 9, CONTROL.z + 6, y))
    const shut = { ...env, push(x, z, y, p, ...more) { env.push(x, z, y, p, ...more); if (y < CONTROL_DOOR.h) barred(p, CONTROL_DOOR, CONTROL_DOOR.from, CONTROL_DOOR.to, CONTROL_DOOR.w / 2, BODY.r); return p } }
    expect(floors(reach(env, { from, area }))).toEqual([true, true, true]); expect(floors(reach(shut, { from, area }))).toEqual([false, false, false])
  }, 60000)
})
