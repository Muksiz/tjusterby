// The keys to the control building in the first mission (src/story/keys.js, keysworld.js, src/world/oil/oilkeys.js): told of at the
// main gate, found in the old office at any time, and used at the door, which is the only way in; the logbook, and the
// staircase that opens as one turns from it; and the last film, which is passed when it is missing
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { uniform } from 'three/tsl'
import { KNEELING, OFFER, createCult } from '../src/story/cult.js'
import { journalOf } from '../src/story/journal.js'
import { KEYS_LINES, SAYS, THANKS, createKeys, isOpen, keysAt, keysGoal } from '../src/story/keys.js'
import { logbook } from '../src/story/keysworld.js'
import { createNaste, freshNaste, nasteGoal } from '../src/story/naste.js'
import { createNasteWorld } from '../src/story/nasteworld.js'
import { createReel } from '../src/story/reel.js'
import { PATIENCE, REELS } from '../src/story/side.js'
import { freshStory, restoreStory } from '../src/story/state.js'
import { goalsOf } from '../src/story/wayfind.js'
import { activitiesOf } from '../src/story/activities.js'
import { waySteps } from '../src/world/footway.js'
import { BY_OWNER, OWNER } from '../src/world/oil/oilbensa.js'
import { KNEEL, cultGround } from '../src/world/oil/oilcult.js'
import { CONTROL } from '../src/world/oil/oilground.js'
import { BOOK_AT, CONTROL_DOOR, OFFICE, OFFICE_DOOR, UNLOCKS } from '../src/world/oil/oilkeys.js'
import { buildPlan, indoorsAt, whereAt } from '../src/world/oil/oilplan.js'
import { reach } from '../src/world/oil/oilreach.js'
import { HOLE_SPAWN, STORE, barred } from '../src/world/oil/oilstory.js'
import { BODY, createEnv } from '../src/world/oil/oilwalk.js'
import { oilWalk } from '../src/world/oil/oilway.js'

const { hypot, PI } = Math
const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround)
const home = o => ({ ...freshNaste(), begun: true, photos: { skepp: 'x' }, bensa: 'hemma', ...o })
const find = (walk, from, goals) => { const it = waySteps(walk, from, goals); let s; do s = it.next(); while (!s.done); return s.value }
const gate = { ...BY_OWNER, y: OWNER.y }

describe('the rules', () => {
  const make = M => { const said = [], K = createKeys(M, w => said.push(w)); return { K, said, run(s) { for (let t = 0; t < s - 1e-6; t += .05) K.step(.05) } } }
  test('with the cat back he tells where they are after his thanks, and as often as he is asked', () => {
    const M = home(), { K, said, run } = make(M); K.thank(); expect(K.may).toBe(false); run(THANKS - .2); expect(said).toEqual([]); run(SAYS + .5); expect(said).toEqual(['glomde', 'sjalv']); expect(K.ask()).toBe(false)
    run(SAYS); expect(K.ask()).toBe(true); run(SAYS * 2 + .5); expect(said).toEqual(['glomde', 'sjalv', 'glomde', 'sjalv'])
    K.take(); expect(K.ask()).toBe(true); run(.1); expect(said.slice(-2)).toEqual(['tog', 'har']); run(SAYS); K.unlock(); expect(K.may).toBe(false)
  })
  test('to whoever has them already he says where to go, and to whoever has been in there nothing', () => {
    const a = make(home({ keys: 'har' })); a.K.thank(); a.run(THANKS + SAYS + 1); expect(a.said).toEqual(['har']); const b = make(home({ keys: 'oppen' })); b.K.thank(); b.run(THANKS + SAYS); expect(b.said).toEqual([])
    expect(make(freshNaste()).K.may).toBe(false); expect(make(home({ bensa: 'famnen' })).K.may).toBe(false)
  })
  test('taken before anything else they open the door, and nothing is said and no goal changes', () => {
    const M = { ...freshNaste(), begun: true }, { K, said, run } = make(M), goal = nasteGoal(M); expect(K.unlock()).toBe(false); expect(K.take()).toBe(true); expect(K.take()).toBe(false); run(30)
    expect(nasteGoal(M)).toBe(goal); expect(K.unlock()).toBe(true); expect(K.unlock()).toBe(false); run(30); expect(isOpen(M)).toBe(true); expect(nasteGoal(M)).toBe(goal); expect(said).toEqual(['tog', 'last']); expect(said.some(s => KEYS_LINES[s])).toBe(false)
  })
  test('and from there it goes on to the end, pictures or not', () => {
    const S = freshStory(), M = createNaste(S.missions.naste), k = M.kept, { K } = make(k), C = createCult(k); M.begin(); K.take(); K.unlock(); C.read(); C.update(.1, { ...BOOK_AT, x: BOOK_AT.x + 9, yaw: 0 }); expect(k.cult).toBe('tomt')
    const goals = [nasteGoal(k)]; for (let t = 0; t < OFFER.over + .3; t += .1) C.update(.1, { ...KNEEL, yaw: PI }); goals.push(nasteGoal(k)); expect(M.free).toBe(false); C.kneel(); for (let t = 0; t < KNEELING.film + 1; t += .1) C.update(.1, { ...KNEEL, yaw: PI })
    goals.push(nasteGoal(k)); expect(new Set(goals).size).toBe(3); expect(goals[2]).toContain('huvudporten'); expect(M.leave()).toBe(true); expect(S.missions.naste.done).toBe(true)
    expect(activitiesOf('raffinaderi', S)[0]).toMatchObject({ done: true, text: 'Redaktören får inga bilder' })
  })
  test('there are words and a goal for each step', () => {
    for (const [who, text] of Object.values(KEYS_LINES)) expect([who.length > 0, text.length > 0]).toEqual([true, true])
    const goals = [null, 'har', 'oppen'].map(keys => nasteGoal(home({ keys }))); expect(new Set(goals).size).toBe(3); expect(goals[0]).toBe(keysGoal({ keys: null }))
    const S = freshStory(); Object.assign(S.missions.naste, home({ keys: 'oppen' })); const items = () => journalOf(S, 'raffinaderi')[0].items
    expect(items().at(-1)).toMatchObject({ done: false, text: expect.stringContaining('loggboken') }); S.missions.naste.cult = 'tomt'; expect(items().filter(i => i.text.includes('loggboken'))).toEqual([expect.objectContaining({ done: true })])
  })
  test('an older save goes on where it was, and is not locked out of what it has seen', () => {
    const from = o => { const S = JSON.parse(JSON.stringify(freshStory())), k = Object.assign(S.missions.naste, home(o)); if (!('keys' in o)) delete k.keys; return restoreStory(S).missions.naste }
    expect(from({ cult: 'blink' })).toMatchObject({ cult: null, keys: 'oppen' }); expect(from({ cult: 'mote' })).toMatchObject({ cult: 'mote', keys: 'oppen' })
    expect(from({ end: 'kna', done: true }).keys).toBe('oppen'); expect(from({}).keys).toBe(null); expect(from({ keys: 'har' }).keys).toBe('har'); expect(from({ keys: 'hopp' }).keys).toBe(null)
    expect(from({ keys: 'leta' }).keys).toBe(null); expect(from({ keys: 'folj' }).keys).toBe('har')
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
  test('the last one comes when one is welcome, and as it ends the player is up', () => {
    let on = false; const said = [], M = home({ keys: 'oppen', cult: 'mote' }), C = createCult(M, w => { said.push(w); if (w === 'film') on = true }, () => on), run = s => { for (let t = 0; t < s; t += .05) C.update(.05, { ...KNEEL, yaw: PI }) }
    run(OFFER.over + .2); expect(C.kneel()).toBe(true); run(KNEELING.film + 9); expect(said.slice(-2)).toEqual(['sagt', 'film']); expect(M.end).toBe(null)
    on = false; run(.05); expect(said.slice(-2)).toEqual(['film', 'upp']); expect(said.filter(s => s === 'film')).toHaveLength(1); expect(M.end).toBe('kna')
  })
  test('each has its place in the book', () => { for (const n of ['tidsresan', 'under']) expect([REELS[n].file.endsWith('.mp4'), REELS[n].leaf.text.length > 0]).toEqual([true, true]) })
})

describe('in the refinery', () => {
  const from = { x: HOLE_SPAWN.x, z: HOLE_SPAWN.z, y: cultGround(HOLE_SPAWN.x, HOLE_SPAWN.z) }
  test('the old office is walked into, and one is indoors there', () => {
    const q = keysAt({ keys: null }).goal, w = find(oilWalk(env), from, [q]), e = w.points.at(-1); expect(w.there).toBe(true)
    expect(whereAt(e.x, e.z, e.y)).toBe('Gamla kontoret'); expect(indoorsAt(e.x, e.z, e.y)).toBe(true); expect(whereAt(OFFICE.x, OFFICE.z - 9, e.y)).not.toBe('Gamla kontoret')
    const s = site.spots.find(p => p.id === 'nycklar'); expect(hypot(e.x - s.x, e.z - s.z)).toBeLessThan(s.r)
  }, 60000)
  test('told of, found, unlocked and in: played through the world, without a film', async () => {
    const S = freshStory(), kept = Object.assign(S.missions.naste, home({ tip: 'klader', open: true })), said = [], papers = [], M = createNaste(kept); let reading = false
    const w = createNasteWorld(M, { line: l => said.push(l), photo() {}, out() {}, save() {}, black() {}, kneel() {}, tractors: () => 4, paper: p => { papers.push(p); reading = true }, taken: () => reading, films: { state: () => 'saknas', drop() {}, play: async () => { throw new Error('not there') } } })
    const scene = new THREE.Scene(), air = { solid: new THREE.MeshBasicMaterial(), glow: new THREE.MeshBasicMaterial(), material: () => new THREE.MeshBasicMaterial(), u: { px: uniform(.001), time: uniform(0) } }
    const walk = oilWalk(env, { shut: (...a) => w.shut(...a) }), spots = site.spots.length
    M.begin(); w.start({ scene, air, site, rides: { list: [], clear() {}, on: null }, way: { walk, site }, reduce: false, sound() {} })
    let t = 0; const me = { ...gate, yaw: 0, pitch: 0 }, cam = new THREE.PerspectiveCamera(), spot = id => site.spots.find(s => s.id === id), rolf = () => scene.getObjectByName('husse')
    // (the cult's mark hangs before the glass: nothing of what is outside it may be drawn over it)
    const outside = []; scene.getObjectByName('abyss').traverse(o => { if (o.isMesh) outside.push(o.renderOrder) }); expect(outside.length).toBeGreaterThan(5); expect(scene.getObjectByName('sigil').renderOrder).toBeGreaterThan(Math.max(...outside))
    // (and by Rolf there is only what the mission has him for: nothing else answers E in its place)
    expect(site.spots.filter(s => hypot(s.x - OWNER.x, s.z - OWNER.z) < s.r + 2).map(s => s.id).sort()).toEqual(['fraga', 'husse'])
    const go = secs => { for (let k = 0; k < secs; k += .05) { t += .05; cam.position.set(me.x, me.y + 1.66, me.z); w.update(.05, t, cam.position, cam, me, null, { back: false }) } }, use = id => { expect([id, w.off(spot(id))]).toEqual([id, false]); return w.use(spot(id)) }
    const next = () => goalsOf('raffinaderi', S, activitiesOf('raffinaderi', S).find(a => a.id === 'naste'), site)
    const out = {}, blocked = (dx, r = .26) => !!w.push(CONTROL_DOOR.x + dx, CONTROL_DOOR.z, .15, r, out)
    // (shut: nobody comes in, and whoever is in there comes out)
    expect(blocked(.2)).toBe(true); expect(out.x).toBeGreaterThan(CONTROL_DOOR.x); expect(blocked(3)).toBe(false); expect(blocked(-3)).toBe(false)
    const book = { x: BOOK_AT.x + .8, z: BOOK_AT.z, y: BOOK_AT.y, r: .7, up: 1 }; expect(find(walk, gate, [book]).there).toBe(false)
    // (the way from the night guard into warehouse 5 goes round its open doors, not through them)
    const yard = { x: 234.5, z: 5.3, y: cultGround(234.5, 5.3) }, into = find(walk, yard, [{ x: STORE.x0 + 6.5, z: STORE.door.z, y: null, r: .8 }]); expect(into.there).toBe(true)
    into.points.slice(1).forEach((b, i) => { const p = into.points[i]; for (let k = 0; k <= 1; k += .02) expect(!!w.push(p.x + (b.x - p.x) * k, p.z + (b.z - p.z) * k, .1, BODY.r - .02, out)).toBe(false) })
    go(.5); expect(w.off(spot('las'))).toBe(true); use('fraga'); go(SAYS * 2 + .2); expect(said).toEqual([KEYS_LINES.glomde, KEYS_LINES.sjalv]); const start = rolf().position.clone()
    Object.assign(me, find(walk, gate, next()).points.at(-1)); go(.2); use('nycklar'); go(5); expect(kept.keys).toBe('har'); expect(said).toHaveLength(2); expect(w.off(spot('nycklar'))).toBe(true)
    const e = find(walk, me, next()); expect(e.there).toBe(true); Object.assign(me, e.points.at(-1)); const l = spot('las'); expect(hypot(me.x - l.x, me.z - l.z)).toBeLessThan(l.r); go(.2); use('las'); go(3)
    expect(kept.keys).toBe('oppen'); expect(blocked(.2)).toBe(false); expect(rolf().position.distanceTo(start)).toBe(0); expect(said).toHaveLength(2)
    // up to the book, and down again; the floor is there till one turns from it
    const up = find(walk, { x: UNLOCKS.x, y: .15, z: UNLOCKS.z }, next()); expect(up.there).toBe(true); Object.assign(me, up.points.at(-1), { yaw: PI / 2 }); go(.1); use('loggbok'); go(1); expect([papers.length, kept.cult]).toEqual([1, 'boken'])
    me.yaw = -PI / 2; go(1); expect(kept.cult).toBe('boken'); reading = false; go(.1); expect(kept.cult).toBe('tomt')
    const down = find(walk, me, next()); expect(down.there).toBe(true); Object.assign(me, down.points.at(-1)); go(.2); expect(w.off(spot('kna'))).toBe(true); expect(said.at(-1)).toEqual(['Ledaren', 'Fyra traktorer. På en journalistlön.']); go(OFFER.over); expect(w.off(spot('kna'))).toBe(false); expect(w.use(spot('kna'))).toMatchObject({ kneel: true, pitch: KNEEL.pitch })
    // (one may look about on one's knees, but the film begins looking up at the leader)
    Object.assign(me, { yaw: 1, pitch: -.4 }); go(KNEELING.film - 2.6); expect([me.yaw, me.pitch]).toEqual([1, -.4]); go(2.5); expect(Math.cos(me.yaw - PI)).toBeGreaterThan(.999); expect(me.pitch).toBeCloseTo(KNEEL.pitch, 1)
    go(.4); expect(kept.end).toBe('kna'); expect(w.risen).toBe(false)
    expect(find(walk, me, next()).there).toBe(true); w.dispose(); site.spots.length = spots
  }, 120000)
  test('the door is the only way in: shut, nothing outside leads to a floor in there, not even the roof', () => {
    const area = [CONTROL.x - 30, CONTROL.z - 30, CONTROL.x + 30, CONTROL.z + 30], from = [UNLOCKS.x, .15, UNLOCKS.z], floors = r => [.15, 4.75, 9.35].map(y => r.at(CONTROL.x + 9, CONTROL.z + 6, y))
    const shut = { ...env, push(x, z, y, p, ...more) { env.push(x, z, y, p, ...more); if (y < CONTROL_DOOR.h) barred(p, CONTROL_DOOR, CONTROL_DOOR.from, CONTROL_DOOR.to, CONTROL_DOOR.w / 2, BODY.r); return p } }
    expect(floors(reach(env, { from, area }))).toEqual([true, true, true]); expect(floors(reach(shut, { from, area }))).toEqual([false, false, false])
  }, 60000)
})

describe("the old office's openings", () => {
  // the upright and level faces of its mesh, each as its plane (axis, side and where along it), its extent and its colour
  const faces = [], { pos, nrm, col, idx, m } = site.chunks.get('gamlakontoret').main
  for (let i = 0; i < m; i += 3) {
    const v = [0, 1, 2].map(k => idx[i + k]), axis = [0, 1, 2].find(a => Math.abs(nrm[v[0] * 4 + a]) > 126); if (axis === undefined) continue
    const ends = [0, 1, 2].map(a => { const q = v.map(k => pos[k * 3 + a]); return [Math.min(...q), Math.max(...q)] }); if (ends[axis][1] - ends[axis][0] > 1e-3) continue
    faces.push({ axis, side: Math.sign(nrm[v[0] * 4 + axis]), at: ends[axis][0], ends, hue: col.slice(v[0] * 4, v[0] * 4 + 3).join() })
  }
  // those round an opening with its middle at (x, z) that lie in one plane with a face of another colour: they flicker through one another
  const fights = (x, z, rx, rz) => {
    const near = faces.filter(f => f.ends[0][1] > x - rx && f.ends[0][0] < x + rx && f.ends[2][1] > z - rz && f.ends[2][0] < z + rz), out = []
    for (const [i, a] of near.entries()) for (const b of near.slice(i + 1)) if (a.axis === b.axis && a.side === b.side && a.hue !== b.hue && Math.abs(a.at - b.at) < .002 && [0, 1, 2].every(k => k === a.axis || Math.min(a.ends[k][1], b.ends[k][1]) - Math.max(a.ends[k][0], b.ends[k][0]) > .004)) out.push([a, b])
    expect(near.length).toBeGreaterThan(50); return out
  }
  test('no wall shows through the frame of its door or its windows', () => {
    expect(fights(OFFICE_DOOR.x, OFFICE_DOOR.z, .7, .12)).toEqual([])
    const { x, z, w, d } = OFFICE; for (const [u, v, ru, rv] of [[x - 2.4, z - d / 2 + .09, .8, .12], [x + w / 2 - .09, z, .12, .8], [x - w / 2 + .09, z + .6, .12, .8]]) expect(fights(u, v, ru, rv)).toEqual([])
  })
})
