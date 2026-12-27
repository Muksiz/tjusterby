// The refinery's side missions (docs/story-mode.md, Side missions): their rules (story/side.js), whether everything they
// ask for can be come to, and a whole evening of them played without drawing a thing (story/sideworld.js)
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { uniform } from 'three/tsl'
import { BIRDS, CAT_BED, DRUMS_AT, FAULTS, FILMS_AT, GORAN, LANE, LIFT, RACE, SAUNA, SAUNA_THINGS, VALVES } from '../src/world/oil/oilside.js'
import { BIRD_SAYS, BOWLERS, ENOUGH, FAULT_SAYS, FILMS, FILM_WAITS, NOTES, RIDERS, ROUNDS, TUNE, PATIENCE, STAY, bowlTable, clock, createArchive, createBowling, createCup, createDrums, createPaws, createRace, freshSide, hasBook, nextFilm, paceAt, raceTable, restoreSide, shows, sideOf, turnValve } from '../src/story/side.js'
import { BEAT, createCat } from '../src/assets/oil/cat.js'
import { bufGeometry } from '../src/assets/oil/geometry.js'
import { createSideWorld } from '../src/story/sideworld.js'
import { freshStory, restoreStory, tickStory } from '../src/story/state.js'
import { BRIDGE, STORE, STORY_RACK } from '../src/world/oil/oilstory.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { hill, lift } from '../src/world/oil/oilground.js'
import { BOTTLE, CRATE, GRATE, buildGrill } from '../src/world/oil/oilgrill.js'
import { createSite } from '../src/world/oil/oilkit.js'
import { buildPlan, indoorsAt } from '../src/world/oil/oilplan.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { KINDS, createRides } from '../src/world/oil/oildrive.js'
import { reach } from '../src/world/oil/oilreach.js'

const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround)
const IDS = ['hiss', 'goran', 'lapp', 'ventil', 'rutsch', 'bowla', 'cistern', 'hogtalare', 'katt', 'korg', 'affisch', 'loyly', 'bastu', 'vast', 'rapport'], ofSide = site.spots.filter(s => IDS.includes(s.id))

describe('what is kept', () => {
  test('a new one holds nothing, and what is stored comes back', () => {
    expect(sideOf(freshSide()).filter(b => b.met)).toEqual([])
    const K = { ...freshSide(), films: [FILMS[0].n, FILMS[1].n], coffee: 'klar', card: true, race: 91.4, cat: 'famnen', sauna: ['skopa'], birds: ['berguv'] }
    const R = restoreSide(JSON.parse(JSON.stringify(K))); expect(R).toEqual(K)
  })
  test('nonsense is mended', () => {
    for (const bad of [null, 5, 'x', []]) expect(restoreSide(bad)).toEqual(freshSide())
    const R = restoreSide({ films: [FILMS[1].n, FILMS[0].n, FILMS[0].n, 'hopp', 99], race: -4, ride: 'NaN', cat: 'hund', coffee: 7, turned: 2, birds: 'berguv' })
    expect(R).toEqual({ ...freshSide(), films: [FILMS[0].n, FILMS[1].n] })
  })
  test('what is met is only what one has come across, and ticks it off', () => {
    const K = freshSide(); K.vest = true; expect(sideOf(K).filter(b => b.met).map(b => b.done)).toEqual([false])
    Object.assign(K, { films: FILMS.map(f => f.n), coffee: 'klar', note: true, dark: true, quenched: true, race: 80, ride: 30, clean: true, bowl: 90, tune: true, cat: 'hemma', sauna: SAUNA_THINGS.map(t => t.id), bathed: 3, faults: FAULTS.map(f => f.id), diploma: true, birds: BIRDS.map(b => b.id) })
    const all = sideOf(K).filter(b => b.met); expect(all.length).toBe(11); expect(all.every(b => b.done && b.text)).toBe(true)
  })
  test('done once is done: a game played to its end without beating anyone, the flare lit again', () => {
    const K = freshSide(), done = () => sideOf(K).filter(b => b.done).map(b => b.id)
    K.race = 300; K.ride = 60; K.bowl = 1; expect(done()).toEqual(['loppet', 'genvagen', 'bowling'])
    for (const v of VALVES) { expect(done()).not.toContain('facklan'); turnValve(K, v.id) }
    expect(done()).toContain('facklan'); turnValve(K, VALVES[0].id); expect(K.dark).toBe(false); expect(done()).toContain('facklan')
    expect(sideOf(restoreSide(JSON.parse(JSON.stringify(K)))).find(b => b.id === 'facklan').done).toBe(true)
    // (a save from before this was kept)
    expect(sideOf(restoreSide({ dark: true })).find(b => b.id === 'facklan').done).toBe(true)
  })
  test('all the birds photographed bring a mail from the editor, once', () => {
    const S = freshStory(); tickStory(S, 1e4); const n = S.missions.naste.side; expect(tickStory(S, 1)).toEqual([])
    n.birds = BIRDS.map(b => b.id); expect(tickStory(S, .1).map(m => m.id)).toEqual(['faglar']); expect(tickStory(S, .1)).toEqual([])
    expect(restoreStory(JSON.parse(JSON.stringify(S))).missions.naste.side.birds.length).toBe(BIRDS.length)
  })
  test('there are words for everything', () => {
    expect(FILMS.length).toBe(FILMS_AT.length); for (const f of FILMS) for (const k of ['title', 'year', 'place', 'go']) expect([f.file, k, !!f[k]]).toEqual([f.file, k, true])
    for (const f of FAULTS) expect(FAULT_SAYS[f.id].length).toBe(2)
    for (const b of BIRDS) expect(BIRD_SAYS[b.id].length).toBe(2)
    expect(clock(88)).toBe('1:28,0'); expect(clock(59.96)).toBe('1:00,0')
  })
})

describe('the rules', () => {
  test('the coffee: carried calmly it is all there, run with it is not', () => {
    const c = createCup(); c.step(1, { run: true }); expect(c.warm).toBe(false)
    c.fill(); for (let t = 0; t < 200; t += .1) c.step(.1, { speed: 5 }); expect(c.full).toBe(1)
    // (300 m by bicycle is no worse than a sip)
    for (let t = 0; t < 300 / KINDS.bike.top; t += .1) c.step(.1, { speed: KINDS.bike.top }); expect(c.full).toBeGreaterThan(.8)
    for (let t = 0; t < 40; t += .1) c.step(.1, { run: true }); expect(c.full).toBeLessThan(ENOUGH); expect(c.full).toBeGreaterThan(0)
    c.fill(); expect(c.step(.016, { hit: 6 })).toBe(true)
  })
  test('the valves: only in their order, and one more turn lights it again', () => {
    const K = freshSide(), [a, b, c] = VALVES.map(v => v.id)
    expect(turnValve(K, b)).toBe('fel'); expect(turnValve(K, a)).toBe('ratt'); expect(turnValve(K, c)).toBe('fel')
    expect([a, b, c].map(v => turnValve(K, v))).toEqual(['ratt', 'ratt', 'slut']); expect(K.dark).toBe(true); expect(turnValve(K, b)).toBe('tand'); expect(K.dark).toBe(false)
  })
  test('the tune: a wrong tank takes one back to the start of the line', () => {
    const got = [], d = createDrums((w, k) => got.push(w + (k ?? ''))); expect(Math.max(...TUNE)).toBeLessThan(DRUMS_AT.length); expect(NOTES.length).toBe(DRUMS_AT.length)
    for (const n of TUNE.slice(0, 9)) d.hit(n); d.hit(0); expect(d.at).toBe(7); for (const n of TUNE.slice(7)) d.hit(n); expect(got.at(-1)).toBe('spelad'); expect(got.filter(g => g.startsWith('fel')).length).toBe(1)
    d.hit(0); d.hit(3); expect(d.at).toBe(0)
  })
  test('the bowling: ten fall for a good one, none for the ditch, and it ends after its rounds', () => {
    let last = null, slag = 0; const B = createBowling((w, a) => { if (w === 'klar') last = a; if (w === 'slag') slag++ })
    B.start(); expect(B.pins.length).toBe(10); B.steer(1.36, 0, .16); B.roll(); for (let k = 0; k < 900 && B.phase === 'rullar'; k++) B.step(1 / 60); expect(B.up).toBe(10)
    const best = Math.max(...[0, .02, -.02, .04].flatMap(aim => [.7, .9, 1.1, 1.3].map(w => { const q = createBowling(() => {}); q.start(); for (let t = 0; t < w; t += 1 / 60) q.steer(1 / 60, 0, aim); q.roll(); for (let k = 0; k < 900 && q.phase === 'rullar'; k++) q.step(1 / 60); return 10 - q.up }))); expect(best).toBe(10)
    for (let k = 0; k < 60000 && B.playing; k++) { if (B.phase === 'sikta') { B.steer(1 / 60, 0, .01); if (B.power > .8) B.roll() } B.step(1 / 60) }
    expect(B.playing).toBe(false); expect(last).toBe(B.points); expect(B.rows.length).toBe(ROUNDS); expect(slag).toBeLessThanOrEqual(ROUNDS * 2)
    expect(bowlTable(BOWLERS[0].points + 1)[0].you).toBe(true); expect(raceTable(RIDERS[0].time - 1)[0].you).toBe(true)
  })
  test('a picture: of what is in the middle and near enough, or zoomed at', () => {
    const e = { x: 0, y: 1.7, z: 0, yaw: 0, pitch: 0, fov: 68 }, at = z => ({ x: 0, y: 1.7, z })
    expect(shows(e, at(-6), .7, .06)).toBe('bra'); expect(shows(e, at(-40), .7, .06)).toBe('liten'); expect(shows({ ...e, fov: 14 }, at(-40), .7, .06)).toBe('bra'); expect(shows(e, at(6), .7)).toBe(null)
  })
})

describe('the places', () => {
  test('everything can be come to', () => {
    // (the lift's top by the lift or the tower's ladders; the sauna's own room once its door is open)
    const o = { x: 0, z: 0 }, open = (x, z) => { const y = cultGround(x, z), f = env.floorAt(x, z, y + .3); env.push(x, z, y, o); return y > -5 && Math.abs(f - y) < .3 && Math.hypot(o.x - x, o.z - z) < .01 }
    // (walked to from the open ground round it)
    const met = s => { const r = 22, area = [s.x - r, s.z - r, s.x + r, s.z + r], R = Math.min(s.r - .2, 1.6), rings = s.id === 'cistern' ? [s.r - .5] : [.5, R]
      const by = at => { for (let k = 0; k < 24; k++) for (const q of rings) if (at(s.x + Math.cos(k / 24 * 6.2832) * q, s.z + Math.sin(k / 24 * 6.2832) * q, s.y)) return true; return false }
      if (by(reach(env, { area }).at)) return true
      for (let k = 0; k < 8; k++) { const x = s.x + Math.cos(k * .785 + .3) * 14, z = s.z + Math.sin(k * .785 + .3) * 14; if (open(x, z) && by(reach(env, { from: [x, cultGround(x, z), z], area }).at)) return true }
      return false }
    // (the tower's top: from the warehouse's roof, over the bridge)
    const top = reach(env, { from: [BRIDGE.x, STORE.h, -15], area: [186, -60, 292, 62] }), high = s => s.y > 40 && [0, .6, -.6].some(a => [0, .6, -.6].some(b => top.at(s.x + a, s.z + b, s.y)))
    const shut = ofSide.filter(s => !high(s)).filter(s => s.id !== 'cistern' ? !met(s) : !Array.from({ length: 24 }, (_, k) => open(s.x + Math.cos(k * .2618) * (s.r - .5), s.z + Math.sin(k * .2618) * (s.r - .5))).some(Boolean))
    expect(shut.map(s => `${s.id} ${s.n ?? ''}`)).toEqual([])
  }, 120000)
  test('the race can be ridden: a plain rider gets round in the time of the board', () => {
    const rides = createRides({ env, indoors: indoorsAt, racks: [STORY_RACK] }), q = rides.list.find(r => r.kind === 'bike'); q.home = { x: RACE[0].x - 12, z: RACE[0].z, h: 0 }; rides.park(q); rides.enter(q)
    const got = [], race = createRace((w, t) => got.push([w, t])), DT = 1 / 60
    for (let t = 0; t < 200 && got.at(-1)?.[0] !== 'mal'; t += DT) { const g = RACE[race.next ?? 0], want = Math.atan2(q.z - g.z, g.x - q.x), e = Math.atan2(Math.sin(want - q.h), Math.cos(want - q.h)); rides.drive({ f: 1, s: e > .06 ? -1 : e < -.06 ? 1 : 0 }, DT); race.step(DT, q, true, q.v) }
    expect(got.at(-1)[0]).toBe('mal'); expect(got.length).toBe(RACE.length + 1); expect(got.at(-1)[1]).toBeLessThan(RIDERS[2].time)
    const o = {}; paceAt(0, 88, o); expect(Math.hypot(o.x - RACE[0].x, o.z - RACE[0].z)).toBeLessThan(.01)
  })
  test('off the bicycle for long, and the race is over', () => { const got = [], r = createRace(w => got.push(w)); r.step(.1, RACE[0], true, 3); for (let t = 0; t < 6; t += .1) r.step(.1, RACE[0], false, 0); expect(got).toEqual(['start', 'av']) })
})

describe('Bensa', () => {
  const made = createCat(parts => { const g = new THREE.Group(); for (const b of parts) if (b.m) g.add(new THREE.Mesh(bufGeometry(b))); return g }), box = new THREE.Box3()
  // (what is seen of her: Box3 counts the hidden too)
  const drawn = () => { made.root.updateMatrixWorld(true); box.makeEmpty(); let tris = 0; made.root.traverseVisible(o => { if (o.isMesh) { box.union(new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld)); tris += o.geometry.index.count / 3 } }); return { tris, low: box.min.y, high: box.max.y, reach: new THREE.Box3().setFromObject(made.legs[0]).max.x - new THREE.Box3().setFromObject(made.legs[2]).min.x } }
  test('lying she rests on what is under her, near or far, awake or asleep', () => { for (const asleep of [false, true]) for (const t of [0, 1, 2.6]) { made.pose({ t, asleep }); const d = drawn(); expect(Math.abs(d.low)).toBeLessThan(.02); expect(d.high).toBeLessThan(.4) } })
  test('far off the hairs are left out', () => { made.pose({ t: 1 }); const all = drawn().tris; made.pose({ t: 1, near: false }); expect(drawn().tris).toBeLessThan(all / 2) })
  test('running she is up on her legs, stretched out in the air and gathered as she lands', () => {
    made.pose({ t: 1, run: Math.PI / BEAT }); const down = drawn(); made.pose({ t: 1, run: Math.PI / BEAT / 2 }); const air = drawn()
    expect(down.low).toBeGreaterThan(-.03); expect(down.high).toBeGreaterThan(.4); expect(air.reach).toBeGreaterThan(down.reach + .2)
  })
})

describe('the films of Arkivet 1975', () => {
  const soon = () => new Promise(r => setTimeout(r, 0)), LAST = FILMS.length - 1, first = n => FILMS.slice(0, n).map(f => f.n)
  // what is where on the server: 'finns', 'saknas' or 'hamtas' for each film; how a film ends is up to the test
  function rig(there = () => 'saknas', kept = freshSide()) {
    const log = [], seen = []; let end = null
    const films = { state(n) { if (log.at(-1) !== `hamta ${n}`) log.push(`hamta ${n}`); return there(n) }, play(n) { log.push(`visa ${n}`); return new Promise((yes, no) => { end = { yes, no } }) }, drop() { log.push('slapp') } }
    const A = createArchive(kept, films, n => seen.push(n)), at = (n, dy = 0, dx = 0) => ({ x: FILMS_AT[n].x + dx, z: FILMS_AT[n].z, y: FILMS_AT[n].y + dy })
    return { K: kept, A, log, seen, at, stay(me, secs, how) { for (let t = 0; t < secs - 1e-6; t += .05) A.step(.05, me, how) }, async over(how) { const e = end; e[how](how === 'no' ? new Error('mitt i') : 'end'); await soon() } }
  }
  const JOINED = { knelt: true }
  test('an old save keeps what it has seen, without the films that are no more', () => { expect(restoreSide({ films: [1, 2, ...first(2)] }).films).toEqual(first(2)); expect(restoreSide({ films: first(3).slice(1) }).films).toEqual([]) })
  test('only the next one, after a moment without a break', () => {
    const r = rig()
    for (let n = 1; n <= LAST; n++) r.stay(r.at(n), 5, JOINED)
    expect(r.K.films).toEqual([])
    r.stay(r.at(0), STAY - .1); expect(r.K.films).toEqual([]); r.stay(r.at(0, 0, 9), .1); r.stay(r.at(0), STAY - .1); expect(r.K.films).toEqual([])
    r.stay(r.at(0), .3); expect(r.K.films).toEqual([FILMS[0].n]); r.stay(r.at(0), 9); expect(r.K.films).toEqual([FILMS[0].n])
  })
  test('at the right height: neither from the ground under it nor from the floor below', () => {
    for (let n = 0; n <= LAST; n++) { const r = rig(undefined, { ...freshSide(), films: FILMS.slice(0, n).map(f => f.n) }); r.stay(r.at(n, 0, 60), .1, JOINED); r.stay({ ...r.at(n), y: hill(FILMS_AT[n].x, FILMS_AT[n].z) + lift(FILMS_AT[n].x, FILMS_AT[n].z) }, 5, JOINED); r.stay(r.at(n, -6), 5, JOINED); expect([n, r.K.films.length]).toEqual([n, n]) }
  })
  test("the tank's roof floats far down inside its rim, and is as good a place", () => {
    const r = rig(undefined, { ...freshSide(), films: first(LAST - 1) }), f = FILMS_AT[LAST - 1]
    // (half way up the stairs round it is not up there)
    r.stay({ x: f.x + 14.8, z: f.z, y: 15.6 }, 5); expect(r.K.films.length).toBe(LAST - 1)
    const h = env.floorAt(f.x, f.z, f.y); expect(h).toBeLessThan(f.y - 2); r.stay({ x: f.x, z: f.z, y: h }, STAY + .1); expect(r.K.films.length).toBe(LAST)
  })
  test('not at the wheel or while somebody speaks, and the moment begins after it; not in the middle of a jump', () => {
    const r = rig(() => 'finns'); r.stay(r.at(0), 9, { free: false }); expect(r.log.filter(l => l.startsWith('visa'))).toEqual([])
    r.stay(r.at(0), STAY - .1); r.stay(r.at(0), 1, { air: true }); expect(r.A.playing).toBe(false); r.stay(r.at(0), .1); expect(r.A.playing).toBe(true)
  })
  test('all of them without one film there, each at once, and the book is won', () => {
    const r = rig()
    for (let n = 0; n <= LAST; n++) { expect(nextFilm(r.K)).toBe(n); if (n === LAST) r.stay(r.at(LAST, 0, 8), .1, JOINED); r.stay(r.at(n), STAY + .1, JOINED) }
    expect(r.seen).toEqual(FILMS.map((f, i) => i)); expect(r.log.some(l => l.startsWith('visa'))).toBe(false); expect(hasBook(r.K)).toBe(true); r.stay(r.at(LAST), 5, JOINED); expect(r.seen.length).toBe(LAST + 1)
  })
  test('a film that is there is seen when it is over, however it ends: Esc and one that fails half way too', async () => {
    const r = rig(() => 'finns')
    for (const [n, how] of [[0, 'yes'], [1, 'no']]) {
      r.stay(r.at(n), STAY + 3); expect(r.A.playing).toBe(true); expect(r.K.films.length).toBe(n)
      await soon(); expect(r.log.filter(l => l === `visa ${n}`).length).toBe(1); await r.over(how); expect(r.A.playing).toBe(false); expect(r.K.films.length).toBe(n + 1)
    }
  })
  test('one that never comes is not waited for', () => { const r = rig(() => 'hamtas'); r.stay(r.at(0), STAY + PATIENCE - .3); expect(r.K.films).toEqual([]); r.stay(r.at(0), .6); expect(r.K.films).toEqual([FILMS[0].n]) })
  test('fetched on the way up to it and no sooner, one at a time, and let go of far off', () => {
    const r = rig(() => 'finns'), f = FILMS_AT[0], foot = hill(f.x, f.z) + lift(f.x, f.z)
    r.stay({ x: 0, z: 0, y: 0 }, 1); r.stay({ x: f.x, z: f.z + 5, y: foot }, 9); expect(r.log).toEqual([])
    r.stay({ x: f.x, z: f.z + 5, y: foot + 9 }, 1); expect(r.log).toEqual(['hamta 0'])
    r.stay({ x: 0, z: 0, y: 0 }, 1); expect(r.log).toEqual(['hamta 0', 'slapp'])
  })
  test('the last waits for the others and the kneeling, and never begins on it', () => {
    const r = rig(undefined, { ...freshSide(), films: first(LAST - 1) })
    r.stay(r.at(LAST, 0, 9), 1, JOINED); r.stay(r.at(LAST), 9, JOINED); expect(r.K.films.length).toBe(LAST - 1)
    r.K.films.push(FILMS[LAST - 1].n); const arkivet = knelt => sideOf(r.K, knelt).find(b => b.id === 'arkivet')
    expect(arkivet(false).text).toBe(FILM_WAITS); expect(arkivet(true).text).toBe(FILMS[LAST].go)
    r.stay(r.at(LAST, 0, 9), 1); r.stay(r.at(LAST), 20); r.stay(r.at(LAST), 20, JOINED); expect(r.K.films.length).toBe(LAST)
    r.stay(r.at(LAST, 0, 4), .1, JOINED); r.stay(r.at(LAST), STAY + .1, JOINED); expect(r.K.films.length).toBe(LAST + 1); expect(arkivet(true).done).toBe(true)
  })
  test('a save with the old boxes loads, and starts the films from the beginning', () => {
    const S = freshStory(), old = JSON.parse(JSON.stringify(S)); delete old.missions.naste.side.films
    old.missions.naste.side.docs = ['vagn', 'pump', 'kyl', 'aula', 'labb', 'direktor', 'norr', 'smedja']; old.missions.naste.side.coffee = 'klar'
    const K = restoreStory(old).missions.naste.side; expect(K).toEqual({ ...freshSide(), coffee: 'klar' })
  })
})

describe('Bensa at the wheel', () => {
  const lcg = s => () => (s = s * 16807 % 2147483647) / 2147483647
  // how she pulls through secs of driving: her pulls, each [which way, how long]
  function drive(v, steer, secs = 120) { const P = createPaws(lcg(5)), got = []; let most = 0; for (let t = 0; t < secs; t += 1 / 60) { const p = P.step(1 / 60, v, steer(P.pull)); most = Math.max(most, Math.abs(p)); if (P.grabbed) got.push([0, 0]); else if (got.length && Math.abs(p) > .3) { got.at(-1)[0] = Math.sign(p); got.at(-1)[1] += 1 / 60 } } return { got, most } }
  test('now and then she pulls, to either side, never as hard as the player can', () => {
    const { got, most } = drive(12, () => 0)
    expect(got.length).toBeGreaterThan(15); expect(got.length).toBeLessThan(50); expect(new Set(got.map(g => g[0]))).toEqual(new Set([-1, 1])); expect(most).toBeGreaterThan(.4); expect(most).toBeLessThan(.8)
  })
  test('she tires sooner when steered against, and leaves a van that stands alone', () => {
    const long = r => r.got.reduce((s, g) => s + g[1], 0) / r.got.length
    expect(long(drive(12, p => -Math.sign(p)))).toBeLessThan(long(drive(12, () => 0)) * .85); expect(drive(1, () => 0)).toEqual({ got: [], most: 0 })
    const P = createPaws(lcg(5)); while (!P.grabbed) P.step(.1, 12); P.step(.5, 12); expect(P.pull).not.toBe(0); P.rest(); expect(P.pull).toBe(0)
  })
})

describe('played', () => {
  const said = [], everSaid = [], heard = [], papers = []; let topped = false, talking = false, knelt = false, stage, K, w, me, t = 0
  const ride = { kind: 'bike', v: 0, x: 0, y: 0, z: 0, h: 0, brake: 0 }, cam = new THREE.PerspectiveCamera(68, 1.6, .05, 900), eyes = new THREE.Vector3(), view = { pitch: 0, yaw: 0, roll: 0 }
  function begin(kept = freshSide()) {
    K = kept; me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, legs: {}, on: null, stride: 0 }; const mat = new THREE.MeshBasicMaterial()
    w = createSideWorld(K, { line: l => { said.push(l.join(': ')); everSaid.push(l) }, paper: p => papers.push(p), meter() {}, save() {}, dust() {}, after: f => f(), topped: () => topped, taken: () => talking, knelt: () => knelt })
    w.start({ scene: stage = new THREE.Scene(), air: { u: { px: uniform(.001) }, solid: mat, glow: mat, material: () => new THREE.MeshBasicNodeMaterial() }, site, reduce: false, sound: (...a) => heard.push(a[0]) })
  }
  const spot = (id, n) => site.spots.find(s => s.id === id && (n === undefined || s.n === n)), stand = s => { me.x = s.x; me.z = s.z; me.y = s.y; eyes.set(me.x, me.y + 1.7, me.z) }
  function go(secs, { on = null, keys = null, input = { s: 0 }, until = () => false } = {}) { for (let k = 0; k < secs * 60 && !until(); k++) { t += 1 / 60; w.control(1 / 60, input, eyes, view); cam.position.copy(eyes); w.breath(1 / 60); w.update(1 / 60, t, eyes, cam, me, on, keys) } }
  const use = (id, n) => { const s = spot(id, n); stand(s); expect([id, w.off(s)]).toEqual([id, false]); const r = w.use(s); go(.05); return r }
  begin()

test('the archive: film after film as one stands there, with nothing in the way of the hands, and nothing rendered', () => {
    const at = n => { const f = FILMS_AT[n]; stand(f) }, last = FILMS.length - 1
    at(0); go(.1); expect(K.films).toEqual([]); me.x += 60; go(.1); at(0); go(3, { on: { ...ride } }); expect(K.films).toEqual([])
    me.on = {}; go(3); me.on = null; expect(K.films).toEqual([])
    talking = true; go(3); talking = false; expect(K.films).toEqual([])
    go(2.1); expect(K.films).toEqual([FILMS[0].n]); expect(said.at(-1)).toBe(`: Arkivet 1975 — 1 av ${FILMS.length}`); expect(w.off(spot('goran'))).toBe(false)
    for (let n = 1; n < last; n++) { at(n); go(2.1) } expect(K.films.length).toBe(last)
    at(last); go(5); expect(K.films.length).toBe(last)
    // (knelt: not on the spot, but as one comes back to it)
    knelt = true; go(5); expect(K.films.length).toBe(last); me.z -= 6; go(.1); at(last); go(2.1); expect(K.films.length).toBe(last + 1); expect(papers).toEqual([])
  })
  test('the coffee: asked for, spilt, fetched again, and paid with a card for the lift', () => {
    expect(use('coffee')).toBe(false); use('hiss'); expect(site.cage.y).toBe(site.cage.y0)
    use('goran'); expect(use('coffee')).toBe(true); expect(w.off(spot('coffee'))).toBe(true)
    for (let k = 0; k < 900; k++) { me.x += .13; go(.017) } const spilt = use('goran'); expect(spilt).toBe(true); expect(K.card).toBe(false)
    use('coffee'); go(1); use('goran'); expect(K.card).toBe(true); expect(K.coffee).toBe('klar')
    use('hiss'); go(1); expect(site.cage.y).toBe(site.cage.y0) // (not before one has been up the other way)
    topped = true; const s = spot('hiss'); stand(s); me.x = LIFT.x; me.z = LIFT.z; w.use(s); go(20); expect(site.cage.y).toBe(site.cage.y1)
    const top = site.spots.find(q => q.id === 'hiss' && q.up); stand(top); expect(w.off(top)).toBe(false); me.x = LIFT.x; me.z = LIFT.z; w.use(top); go(20); expect(site.cage.y).toBe(site.cage.y0)
  })
  test('the flare: goes out, and lights again', () => {
    use('lapp'); go(1); expect(w.breath(.01)).toBeGreaterThan(.95); use('ventil', VALVES[2].id); expect(w.breath(.01)).toBeGreaterThan(1.3); go(8)
    for (const v of VALVES) use('ventil', v.id); go(8); expect(w.breath(.01)).toBeLessThan(.02); use('ventil', VALVES[0].id); go(6); expect(w.breath(.01)).toBeGreaterThan(.9)
  })
  test('the shortcut: down in the drum, the look one\'s own, into the heap, and the drum back up by itself', () => {
    use('rutsch'); expect(w.busy).toEqual({ prompt: null }); go(3); expect(Math.hypot(me.x - LIFT.x, me.z - LIFT.z)).toBeGreaterThan(3)
    // (turned round by the player, the look stays turned: it follows the bends, no more)
    const yaw = () => Math.atan2(Math.sin(me.yaw), Math.cos(me.yaw)), ahead = me.yaw; me.yaw += 2; go(.1); expect(Math.abs(Math.sin((yaw() - ahead - 2) / 2))).toBeLessThan(.2)
    go(120, { until: () => !w.busy }); expect(w.busy).toBe(null); expect(K.ride).toBeGreaterThan(10); expect(K.clean).toBe(false)
    expect(Math.abs(me.y - env.floorAt(me.x, me.z, me.y + .4))).toBeLessThan(.4); expect(view.roll).toBe(0)
    expect(w.off(spot('rutsch'))).toBe(true); go(40); expect(w.off(spot('rutsch'))).toBe(false)
  })
  test('the bowling: rolled with E, left with S or Escape', () => {
    use('bowla'); expect(w.busy.prompt).toBeTruthy(); for (let k = 0; k < ROUNDS * 2 && w.busy; k++) { go(1.05); w.press(); go(14, { until: () => !w.busy || w.busy.prompt }) } expect(w.busy).toBe(null); expect(K.bowl).toBeGreaterThan(5); expect(Math.abs(env.floorAt(me.x, me.z, me.y + .3) - me.y)).toBeLessThan(.15)
    use('bowla'); go(.2, { keys: { back: true } }); expect(w.busy).toBe(null); expect(w.quit()).toBe(false)
  })
  test('the tanks: the loudspeaker first, then the tune', () => { use('hogtalare'); go(9); for (const n of TUNE) use('cistern', n); go(12); expect(K.tune).toBe(true) })
  test('Bensa: found, run after, fed and taken home', () => {
    const her = () => stage.getObjectByName('bensa'), v = new THREE.Vector3(), off = (x, y, z) => { stage.updateMatrixWorld(true); return her().getWorldPosition(v).distanceTo(new THREE.Vector3(x, y, z)) }
    expect(w.off(spot('korg'))).toBe(true); use('affisch'); use('katt', 0); expect(w.off(spot('katt', 1))).toBe(true); go(5); use('katt', 1); go(5); use('katt', 2); expect(K.cat).toBe('hungrig')
    expect(use('coldroom')).toBe(true); use('katt', 2); expect(K.cat).toBe('famnen'); expect(off(...eyes.toArray())).toBeLessThan(.8)
    // (in the basket she goes where the bicycle goes, however it leans)
    Object.assign(ride, { x: 40, z: 200, h: 1, roll: 0, pitch: 0, lean: .3, tip: 0, up: 0 }); go(.1, { on: ride }); expect(off(40, 1, 200)).toBeLessThan(1.1); expect(her().visible).toBe(true)
    ride.v = 6; go(1, { on: ride }); ride.v = 1; go(.1, { on: ride }); expect(said.at(-1)).toContain('MJAU'); ride.v = 0; use('korg'); expect(K.cat).toBe('hemma'); expect(Math.hypot(her().position.x - CAT_BED.x, her().position.z - CAT_BED.z)).toBeLessThan(.01); expect(her().parent).toBe(stage); expect(use('coldroom')).toBe(false)
  })
  test('the sauna: shut until one has everything, and then three throws', () => {
    const o = { x: 0, z: 0 }, door = () => { o.x = SAUNA.x; o.z = SAUNA.z + SAUNA.r + .1; return w.push(o, lift(SAUNA.x, SAUNA.z), .3) }
    use('bastu'); go(1.2); expect(said.at(-1)).toContain('handduk'); expect(door()).toBeTruthy(); expect(w.off(spot('loyly'))).toBe(true)
    for (const s of SAUNA_THINGS) use('bastusak', s.id); use('bastu'); go(2); expect(door()).toBeFalsy(); for (let k = 0; k < 3; k++) { use('loyly'); go(6) } expect(K.bathed).toBe(3)
  })
  const aimAt = (x, y, z, back) => { me.x = x; me.z = z + back; eyes.set(me.x, y + .4, me.z); me.yaw = 0; me.pitch = Math.atan2(-.4, back) }
  test('the inspector: nothing without the vest, ten with it, then the diploma', () => {
    const f = FAULTS[0], snap = q => { aimAt(q.x, lift(q.x, q.z) + hill(q.x, q.z) + q.y, q.z, 5); return w.shoot({ fov: 68 }) }
    snap(f); expect(K.faults.length).toBe(0); use('vast'); use('rapport'); expect(K.diploma).toBe(false); for (const q of FAULTS) { expect(snap(q)).toBe(true) } snap(f); expect(K.faults.length).toBe(FAULTS.length); use('rapport'); expect(K.diploma).toBe(true); expect(papers.at(-1).kind).toBe('diplom')
  })
  test('the birds: too small from afar, taken with the zoom, away when one runs at them', () => {
    const b = BIRDS[0], [x, z, h] = b.at[0], y = lift(x, z) + hill(x, z) + h; go(5); aimAt(x, y, z, 30); go(1); expect(w.shoot({ fov: 68 })).toBe(true); expect(K.birds.length).toBe(0); expect(w.shoot({ fov: 12 })).toBe(true); expect(K.birds).toEqual([b.id])
    for (const q of BIRDS.slice(1)) { const [bx, bz, bh] = q.at[0]; aimAt(bx, lift(bx, bz) + hill(bx, bz) + bh, bz, 14); go(.3); w.shoot({ fov: 14 }) } expect(BIRDS.filter(q => !K.birds.includes(q.id)).map(q => q.id)).toEqual([])
  })
  test('begun again from what was kept, half way through', () => { begin({ ...freshSide(), coffee: 'kopp', cat: 'famnen', dark: true, sauna: ['skopa'], vest: true }); expect(K.coffee).toBe('fraga'); go(6); expect(w.breath(.01)).toBeLessThan(.05); expect(w.off(site.spots.findLast(s => s.id === 'bastusak' && s.n === 'skopa'))).toBe(true); expect(w.off(spot('korg'))).toBe(false); w.dispose() })
  test('Bensa in a van: at its wheel wherever it goes, seen from inside or out, and pulling at it', () => {
    begin({ ...freshSide(), cat: 'famnen' }); const v = new THREE.Vector3(), van = { kind: 'van', v: 12, x: 40, y: 0, z: 200, h: 1, roll: .05, pitch: 0, sway: .1, dive: 0, steer: .1, brake: false }, her = stage.getObjectByName('bensa')
    me.x = 0; go(.1); const arms = her.parent; expect(w.paws(.1, van, 0)).toBe(0)
    // (the camera far behind the van, as in the view from outside)
    eyes.set(30, 4, 206); const wheel = new THREE.Vector3()
    for (const outside of [false, true]) for (const steer of [-.6, 0, .6]) {
      van.steer = steer; go(.1, { on: van, keys: { outside } }); stage.updateMatrixWorld(true)
      expect(her.visible && her.parent !== arms).toBe(true); expect(her.getWorldPosition(v).distanceTo(new THREE.Vector3(40, 1, 200))).toBeLessThan(1.2)
      // (her forepaws on the rim of the wheel, however it is turned)
      her.parent.localToWorld(wheel.set(1.06, 1.17, -.43)); for (const l of her.children[1].children.slice(2, 4)) expect(Math.abs(l.localToWorld(v.set(0, -.23, 0)).distanceTo(wheel) - .2)).toBeLessThan(.05)
      expect(arms.parent.visible).toBe(!outside)
    }
    let most = 0; const n = said.length; for (let k = 0; k < 600; k++) most = Math.max(most, Math.abs(w.paws(1 / 60, van, 0))); expect(most).toBeGreaterThan(.3); expect(said.slice(n).length).toBe(1)
    go(.1); expect(her.parent).toBe(arms); expect(arms.parent.visible).toBe(true); use('korg'); expect(w.paws(.1, van, 0)).toBe(0); w.dispose()
  })
  test('only those who can speak get a name over their words: no lift, board or tank', () => {
    begin(); said.length = 0; const s = spot('hiss'); stand(s); w.use(s); expect(said.at(-1)).toBe(': Kortläsaren blinkar rött.')
    use('hogtalare'); use('bastu'); go(1.2); use('goran'); expect(said.at(-1)).toStartWith('Göran: ')
    expect(everSaid.length).toBeGreaterThan(20); expect([...new Set(everSaid.map(l => l[0]))].sort()).toEqual(['', 'Bensa', 'Göran', 'Kalle'])
  })
  test('in all of it the player never thinks aloud', () => { expect(everSaid.length).toBeGreaterThan(5); expect(everSaid.filter(l => l[0] === 'Du')).toEqual([]) })
  test('Göran and the lane are where they can be', () => { expect(Number.isFinite(env.floorAt(GORAN.x + 1, GORAN.z, 1))).toBe(true); expect(LANE.pins).toBeLessThan(LANE.l) })
})

describe('the grill among the violations', () => {
  const s = createSite(); s.chunk('safety'); buildGrill(s)
  test('its embers give light without a lamp hanging in the air over it', () => {
    expect(s.lamps.map(l => l.kind)).toEqual(['ember'])
    // (over the grate there is only the lid, the grips and the sign's side: nothing right over the fire)
    for (const c of s.chunks.values()) for (const b of [c.main, c.fine]) for (let i = 0; i < b.n; i++) if (Math.hypot(b.pos[i * 3], b.pos[i * 3 + 2]) < .25) expect(b.pos[i * 3 + 1]).toBeLessThan(GRATE + .05)
  })
  test('nothing is out of shape or under the ground, and it stays cheap: the small things only from near', () => {
    let n = 0
    for (const c of s.chunks.values()) for (const b of [c.main, c.fine]) { n += b.m / 3; for (let i = 0; i < b.n * 3; i++) if (!(Math.abs(b.pos[i]) < 3) || i % 3 === 1 && b.pos[i] < -.001) throw new Error(`${c.name}: ${b.pos.slice(i - i % 3, i - i % 3 + 3)}`) }
    expect(n).toBeLessThan(20000); expect(s.chunks.get('grill').near).toBeLessThan(60); expect(s.chunks.get('safety').main.m / 3).toBeLessThan(6000)
  })
  test('one bumps into it, the bottle and the crate, and can still stand by it for the picture', () => {
    const f = FAULTS.find(q => q.id === 'grill'), y = lift(f.x, f.z) + hill(f.x, f.z), moved = (dx, dz) => { const o = { x: f.x + dx, z: f.z + dz }; env.push(o.x, o.z, y, o); return Math.hypot(o.x - f.x - dx, o.z - f.z - dz) }
    for (const [x, z] of [[.1, 0], [BOTTLE.x + .02, BOTTLE.z], [CRATE.x, CRATE.z + .05], [-.88, 0]]) expect(moved(x, z)).toBeGreaterThan(.1)
    for (const [x, z] of [[0, 1.6], [0, -2], [-2, .5]]) expect(moved(x, z)).toBeLessThan(.01)
  })
})
