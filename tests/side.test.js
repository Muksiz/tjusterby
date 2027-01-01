// The refinery's minigames (docs/story-mode.md, Minigames): their rules (story/side.js), whether everything they
// ask for can be come to, and a whole evening of them played without drawing a thing (story/sideworld.js)
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { uniform } from 'three/tsl'
import { DRUMS_AT, LANE, LIFT, RACE } from '../src/world/oil/oilside.js'
import { BARREL, BOWLERS, NOTES, RIDERS, ROUNDS, TUNE, bowlTable, clock, createBowling, createDrums, createRace, freshSide, paceAt, raceTable, restoreSide, sideOf } from '../src/story/side.js'
import { createSideWorld } from '../src/story/sideworld.js'
import { freshStory, restoreStory, tickStory } from '../src/story/state.js'
import { followed } from '../src/story/wayfind.js'
import { BRIDGE, STORE, STORY_RACK } from '../src/world/oil/oilstory.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { buildPlan, indoorsAt } from '../src/world/oil/oilplan.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { createRides } from '../src/world/oil/oildrive.js'
import { reach } from '../src/world/oil/oilreach.js'

const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround)
const IDS = ['hiss', 'rutsch', 'bowla', 'cistern', 'hogtalare'], ofSide = site.spots.filter(s => IDS.includes(s.id))

describe('what is kept', () => {
  test('a new one holds nothing, and what is stored comes back', () => {
    expect(sideOf(freshSide()).filter(b => b.met)).toEqual([])
    const K = { ...freshSide(), race: 91.4, heard: true }
    const R = restoreSide(JSON.parse(JSON.stringify(K))); expect(R).toEqual(K)
  })
  test('nonsense is mended', () => {
    for (const bad of [null, 5, 'x', []]) expect(restoreSide(bad)).toEqual(freshSide())
    const R = restoreSide({ race: -4, ride: 'NaN' })
    expect(R).toEqual(freshSide())
  })
  test('what is met is only what one has come across, and ticks it off', () => {
    const K = freshSide(); K.heard = true; expect(sideOf(K).filter(b => b.met).map(b => b.done)).toEqual([false])
    Object.assign(K, { race: 80, ride: 30, clean: true, bowl: 90, tune: true })
    const all = sideOf(K).filter(b => b.met); expect(all.length).toBe(4); expect(all.every(b => b.done && b.title)).toBe(true)
  })
  test('done once is done: a game played to its end without beating anyone', () => {
    const K = freshSide(); K.race = 300; K.ride = 60; K.bowl = 1; expect(sideOf(K).filter(b => b.done).map(b => b.id)).toEqual(['loppet', 'genvagen', 'bowling'])
  })
  test('a save from when the films, or the boxes of papers before them, were a side mission loads without them', () => {
    const old = JSON.parse(JSON.stringify(freshStory())); Object.assign(old.missions.naste.side, { films: [3, 5], docs: ['vagn', 'pump'], race: 91.4 })
    expect(restoreStory(old).missions.naste.side).toEqual({ ...freshSide(), race: 91.4 })
  })
  test('a save from when there was coffee to fetch, a flare to put out and birds to photograph loads without them', () => {
    const S = freshStory(); S.missions.naste.offered = true; tickStory(S, 1e4); const old = JSON.parse(JSON.stringify(S))
    Object.assign(old.missions.naste.side, { coffee: 'kopp', card: true, note: true, turned: 2, dark: true, quenched: true, birds: ['berguv', 'slaguggla', 'lappuggla', 'hornuggla', 'parluggla', 'havsorn'], race: 91.4 })
    old.mails.faglar = { read: false }; old.follow.raffinaderi = 'facklan'
    const N = restoreStory(old); expect(N.missions.naste.side).toEqual({ ...freshSide(), race: 91.4 }); expect(Object.keys(N.mails)).toEqual(['naste']); expect(tickStory(N, 1)).toEqual([])
    expect(followed(N, 'raffinaderi').id).toBe('naste')
  })
  test('a save from when there was a sauna in a tank and safety violations to photograph loads without them', () => {
    const old = JSON.parse(JSON.stringify(freshStory())); Object.assign(old.missions.naste.side, { knocked: true, sauna: ['skopa'], bathed: 2, faults: ['grill'], diploma: true, race: 91.4 }); old.follow.raffinaderi = 'bastun'
    const N = restoreStory(old); expect(N.missions.naste.side).toEqual({ ...freshSide(), race: 91.4 }); expect(followed(N, 'raffinaderi').id).toBe('naste')
  })
  test('there are words for everything', () => {
    expect(clock(88)).toBe('1:28,0'); expect(clock(59.96)).toBe('1:00,0')
  })
})

describe('the rules', () => {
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
  test('the sight line holds at different powers and the barrel stops at the back wall', () => {
    const scores = []
    for (const wait of [0, 1.3]) {
      const B = createBowling(() => {})
      B.start(); B.steer(wait, 0, .02)
      expect(B.guideEnd).toBe(LANE.pins)
      B.roll()
      expect(B.barrel.u).toBe(BARREL.start)
      for (let k = 0; k < 300 && B.barrel.u < 18; k++) B.step(1 / 60)
      expect(B.barrel.v).toBeCloseTo((B.barrel.u - BARREL.start) * Math.tan(.02), 5)
      for (let k = 0; k < 300 && B.phase === 'rullar'; k++) B.step(1 / 60)
      expect(B.phase).toBe('visar')
      expect(B.barrel.u + BARREL.r).toBeCloseTo(LANE.l)
      scores.push(B.points)
    }
    expect(scores[1]).toBeGreaterThan(scores[0])
    expect(scores[1]).toBe(20)
  })
  test('a spare and a strike score the same on slow and fast displays', () => {
    for (const fps of [30, 60, 144]) {
      const B = createBowling(() => {})
      B.start()
      for (const aim of [.01, -.01, .02]) {
        B.steer(1.2, 0, aim); B.roll()
        for (let k = 0; k < fps * 6 && B.phase === 'rullar'; k++) B.step(1 / fps)
        B.step(1.2)
        if (B.throw === 2) expect(B.pins.filter(p => p.cleared).length).toBe(10 - B.up)
      }
      expect(B.rows[0][1]).toBe('/')
      expect(B.rows[1]).toEqual(['X'])
      expect(B.points).toBe(35)
    }
  })
  test('the guide ends at the gutter and a new game centres the barrel after quitting', () => {
    let edge
    const B = createBowling(event => { if (event === 'ranna') edge = B.barrel.u })
    B.start(); B.steer(.5, -1, -.12)
    const end = B.guideEnd
    expect(end).toBeLessThan(LANE.pins)
    B.roll()
    for (let k = 0; k < 120 && !B.barrel.gone; k++) B.step(1 / 60)
    expect(Math.abs(edge - end)).toBeLessThan(.07)
    B.stop(); B.start()
    expect([B.side, B.aim, B.power, B.barrel.v, B.barrel.gone]).toEqual([0, 0, 0, 0, false])
  })
  test('the bowling left as the barrel hits the wall, and begun again: the wall stops the next one too', () => {
    const walls = [], B = createBowling(w => { if (w === 'vagg') walls.push(w) })
    const throwOne = () => { B.start(); B.steer(1.36, 0, 0); B.roll(); for (let k = 0; k < 900 && B.phase === 'rullar' && !B.barrel.stopped; k++) B.step(1 / 60) }
    throwOne(); expect(walls.length).toBe(1); expect(B.phase).toBe('rullar'); B.stop(); throwOne(); expect(walls.length).toBe(2)
  })
})

describe('the places', () => {
  test('everything can be come to', () => {
    // (the lift's top by the lift or the tower's ladders)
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
  test('quitting inside the start gate allows a new race only after leaving it', () => {
    const r = createRace(() => {})
    r.step(.1, RACE[0], true, 3)
    expect(r.on).toBe(true)
    r.stop('quit')
    r.step(.1, RACE[0], true, 3)
    expect(r.on).toBe(false)
    r.step(.1, RACE[1], true, 3)
    r.step(.1, RACE[0], true, 3)
    expect(r.on).toBe(true)
  })
  test('off the bicycle for long, and the race is over', () => { const got = [], r = createRace(w => got.push(w)); r.step(.1, RACE[0], true, 3); for (let t = 0; t < 6; t += .1) r.step(.1, RACE[0], false, 0); expect(got).toEqual(['start', 'av']) })
})

describe('played', () => {
  const said = [], everSaid = [], heard = [], papers = []; let topped = false, talking = false, K, w, me, t = 0
  const cam = new THREE.PerspectiveCamera(68, 1.6, .05, 900), eyes = new THREE.Vector3(), view = { pitch: 0, yaw: 0, roll: 0 }
  function begin(kept = freshSide()) {
    K = kept; me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, legs: {}, on: null, stride: 0 }; const mat = new THREE.MeshBasicMaterial()
    w = createSideWorld(K, { line: l => { said.push(l.join(': ')); everSaid.push(l) }, paper: p => papers.push(p), meter() {}, save() {}, dust() {}, after: f => f(), topped: () => topped, taken: () => talking })
    w.start({ scene: new THREE.Scene(), air: { u: { px: uniform(.001) }, solid: mat, glow: mat, material: () => new THREE.MeshBasicNodeMaterial() }, site, reduce: false, sound: (...a) => heard.push(a[0]) })
  }
  const spot = (id, n) => site.spots.find(s => s.id === id && (n === undefined || s.n === n)), stand = s => { me.x = s.x; me.z = s.z; me.y = s.y; eyes.set(me.x, me.y + 1.7, me.z) }
  function go(secs, { on = null, keys = null, input = { s: 0 }, until = () => false } = {}) { for (let k = 0; k < secs * 60 && !until(); k++) { t += 1 / 60; w.control(1 / 60, input, eyes, view); cam.position.copy(eyes); w.update(1 / 60, t, eyes, cam, me, on, keys) } }
  const use = (id, n) => { const s = spot(id, n); stand(s); expect([id, w.off(s)]).toEqual([id, false]); const r = w.use(s); go(.05); return r }
  begin(); go(.1)

  test("the staff's lift: once one has been up the other way", () => {
    use('hiss'); go(1); expect(site.cage.y).toBe(site.cage.y0); expect(said.at(-1)).toContain('låst')
    topped = true; const s = spot('hiss'); stand(s); me.x = LIFT.x; me.z = LIFT.z; w.use(s); go(20); expect(site.cage.y).toBe(site.cage.y1)
    const top = site.spots.find(q => q.id === 'hiss' && q.up); stand(top); expect(w.off(top)).toBe(false); me.x = LIFT.x; me.z = LIFT.z; w.use(top); go(20); expect(site.cage.y).toBe(site.cage.y0)
  })
  test('quitting a drum ride returns to the platform without scoring', () => {
    use('rutsch'); go(4)
    expect(w.tub.active).toBe(true)
    expect(w.quit()).toBe(true)
    expect(w.busy).toBe(null)
    expect(me).toMatchObject({ x: spot('rutsch').x, y: spot('rutsch').y, z: spot('rutsch').z })
    expect(K.ride).toBe(0)
    go(40)
  })
  test('the shortcut: down in the drum, the look one\'s own, into the heap, and the drum back up by itself', () => {
    use('rutsch'); expect(w.busy).toEqual({ prompt: null }); go(3); expect(Math.hypot(me.x - LIFT.x, me.z - LIFT.z)).toBeGreaterThan(3)
    // (turned round by the player, the look stays turned: it follows the bends, no more)
    const yaw = () => Math.atan2(Math.sin(me.yaw), Math.cos(me.yaw)), ahead = me.yaw; me.yaw += 2; go(.1); expect(Math.abs(Math.sin((yaw() - ahead - 2) / 2))).toBeLessThan(.2)
    go(120, { until: () => !w.busy }); expect(w.busy).toBe(null); expect(K.ride).toBeGreaterThan(10); expect(K.clean).toBe(false)
    expect(Math.abs(me.y - env.floorAt(me.x, me.z, me.y + .4))).toBeLessThan(.4); expect(view.roll).toBe(0)
    expect(w.off(spot('rutsch'))).toBe(true); go(40); expect(w.off(spot('rutsch'))).toBe(false)
  })
  test('bowling keeps the view at the ramp through release, impact and the next throw', () => {
    use('bowla'); go(.85)
    const position = eyes.clone(), yaw = me.yaw, pitch = me.pitch
    w.press()
    for (let k = 0; k < 5; k++) {
      me.yaw += .1; me.pitch -= .1
      go(.6, { input: { s: 1 } })
      expect(eyes.distanceTo(position)).toBeLessThan(.001)
      expect([me.yaw + view.yaw, me.pitch + view.pitch]).toEqual([yaw, pitch])
    }
    go(4, { until: () => !!w.busy.prompt })
    expect(w.busy.prompt).toBeTruthy()
    expect(eyes.distanceTo(position)).toBeLessThan(.001)
    expect(w.quit()).toBe(true)
  })
  test('the bowling: rolled with E, left with S or X', () => {
    use('bowla'); expect(w.busy.prompt).toBeTruthy(); for (let k = 0; k < ROUNDS * 2 && w.busy; k++) { go(1.05); w.press(); go(14, { until: () => !w.busy || w.busy.prompt }) } expect(w.busy).toBe(null); expect(K.bowl).toBeGreaterThan(5); expect(Math.abs(env.floorAt(me.x, me.z, me.y + .3) - me.y)).toBeLessThan(.15)
    use('bowla'); go(.2, { keys: { back: true } }); expect(w.busy).toBe(null); expect(w.quit()).toBe(false)
  })
  test('cancelling a partial sequence lets the player begin again', () => {
    use('cistern', TUNE[0])
    expect(w.quit()).toBe(true)
    expect(w.quit()).toBe(false)
    expect(K.tune).toBe(false)
  })
  test('the tanks: the loudspeaker first, then the tune', () => { use('hogtalare'); go(9); for (const n of TUNE) use('cistern', n); go(12); expect(K.tune).toBe(true) })
  test('only those who can speak get a name over their words: no lift, board or tank', () => {
    begin(); said.length = 0; topped = false; const s = spot('hiss'); stand(s); go(.1); w.use(s); expect(said.at(-1)).toStartWith(': Hissen är låst')
    use('hogtalare'); go(1.2)
    expect(everSaid.length).toBeGreaterThan(10); expect([...new Set(everSaid.map(l => l[0]))].sort()).toEqual([''])
  })
  test('in all of it the player never thinks aloud', () => { expect(everSaid.length).toBeGreaterThan(5); expect(everSaid.filter(l => l[0] === 'Du')).toEqual([]) })
  test('the lane is longer than its cones stand', () => { expect(LANE.pins).toBeLessThan(LANE.l) })
})
