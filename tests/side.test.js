// The refinery's minigames (docs/story-mode.md, Minigames): their rules (story/side.js), whether everything they
// ask for can be come to, and a whole evening of them played without drawing a thing (story/sideworld.js)
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { uniform } from 'three/tsl'
import { DRUMS_AT, LANE, LIFT, RACE } from '../src/world/oil/oilside.js'
import { NOTES, RIDERS, TUNE, clock, createDrums, createRace, freshSide, paceAt, restoreSide, sideOf } from '../src/story/side.js'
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
  function begin(kept = freshSide(), reduce = false) {
    K = kept; me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, legs: {}, on: null, stride: 0 }; const mat = new THREE.MeshBasicMaterial()
    w = createSideWorld(K, { line: l => { said.push(l.join(': ')); everSaid.push(l) }, paper: p => papers.push(p), meter() {}, save() {}, dust() {}, after: f => f(), topped: () => topped, taken: () => talking })
    w.start({ scene: new THREE.Scene(), air: { u: { px: uniform(.001) }, solid: mat, glow: mat, material: () => new THREE.MeshBasicNodeMaterial() }, site, reduce, sound: (...a) => heard.push(a[0]) })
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
  const throwOne = () => { w.press(); go(1); w.letGo() }, aims = () => w.busy?.keys === 'E'
  test('bowling: the eyes run after the barrel, and are back at the ramp for the next throw', () => {
    use('bowla'); go(1.5)
    const ramp = eyes.clone()
    throwOne(); let far = 0
    go(14, { until: () => { far = Math.max(far, eyes.x - ramp.x); return aims() } })
    expect(far).toBeGreaterThan(12); expect(eyes.x).toBeLessThan(LANE.x + LANE.pins)
    go(2.5); expect(eyes.distanceTo(ramp)).toBeLessThan(.2)
    expect(w.quit()).toBe(true); expect(w.busy).toBe(null); expect(w.lens).toBeFalsy()
  })
  test('bowling for whoever wants less motion: the eyes stay on the ramp', () => {
    begin(freshSide(), true); go(.1); use('bowla'); go(.5); const ramp = eyes.clone()
    w.press(); w.drop(); throwOne(); let far = 0
    go(3, { until: () => { far = Math.max(far, eyes.distanceTo(ramp)); return aims() } })
    expect(far).toBeLessThan(1); expect([view.roll, view.pitch, view.yaw].every(v => Math.abs(v) < 1e-9)).toBe(true)
    begin(K); go(.1)
  })
  test('the bowling: played to its end with E held and let go of, and left with X, on the ramp both times', () => {
    const stands = () => Math.abs(env.floorAt(me.x, me.z, me.y + .3) - me.y) < .15
    use('bowla'); for (let k = 0; k < 12 && w.busy; k++) { throwOne(); go(14, { until: () => !w.busy || aims() }) }
    expect(w.busy).toBe(null); expect(K.bowl).toBeGreaterThan(5); expect(stands()).toBe(true)
    // (X first lets go of a throw begun)
    use('bowla'); w.press(); go(.5); w.quit(); expect(w.busy).not.toBe(null); w.quit(); expect(w.busy).toBe(null); expect(stands()).toBe(true); expect(w.quit()).toBe(false)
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
