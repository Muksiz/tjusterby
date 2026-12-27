// The whistleblower, the workwear and the night guard (src/story/tipster.js, src/world/oil/oilsafety.js): from the top of the
// south-west tower to the open doors of warehouse 5, with the film, without it, and gone on with after a reload
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { uniform } from 'three/tsl'
import { createNaste, freshNaste, nasteGoal } from '../src/story/naste.js'
import { createNasteWorld } from '../src/story/nasteworld.js'
import { freshStory, restoreStory } from '../src/story/state.js'
import { DOES, HELLO, NEAR, SETTLE, STANDS, TIP_SPOTS, WAIT, createGuard, createGuide, createTipster, met } from '../src/story/tipster.js'
import { PATIENCE } from '../src/story/side.js'
import { waySteps } from '../src/world/footway.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { lift } from '../src/world/oil/oilground.js'
import { buildPlan } from '../src/world/oil/oilplan.js'
import { CLOTHES, DOOR, GUARD, ROOM, SEAT, WAITS } from '../src/world/oil/oilsafety.js'
import { STORE } from '../src/world/oil/oilstory.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { oilWalk } from '../src/world/oil/oilway.js'

const { hypot } = Math, soon = () => new Promise(r => setTimeout(r, 0))
const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround), walk = oilWalk(env)
const floor = lift(ROOM.x, ROOM.z) + ROOM.floor, by = (at, dx = 0, dz = 0) => ({ x: at.x + dx, z: at.z + dz, y: floor })
const all = it => { let s; do s = it.next(); while (!s.done); return s.value }
const way = all(waySteps(walk, WAITS, [{ x: STANDS.x, z: STANDS.z, y: floor, r: .3 }]))

describe('the way down', () => {
  test('there is one from the tower into the changing room, and they come all the way with a player who follows', () => {
    expect(way.there).toBe(true)
    const G = createGuide(way.points); let me = { ...WAITS }, secs = 0, worst = 0
    for (; !G.there && secs < 240; secs += .05) { G.step(.05, me); const d = hypot(G.x - me.x, G.y - me.y, G.z - me.z); worst = Math.max(worst, d); if (d > 3) me = { x: me.x + (G.x - me.x) * .1, y: me.y + (G.y - me.y) * .1, z: me.z + (G.z - me.z) * .1 } }
    expect(G.there).toBe(true); expect(secs).toBeLessThan(90); expect(worst).toBeLessThan(WAIT); expect(hypot(G.x - STANDS.x, G.z - STANDS.z)).toBeLessThan(.7); expect(G.at).toBeCloseTo(1, 3)
  })
  test('they wait for one who stays behind, never on a ladder, and go on when one comes', () => {
    const G = createGuide([{ x: 0, y: 20, z: 0 }, { x: 0, y: 0, z: 0, jump: true }, { x: 60, y: 0, z: 0 }]), me = { x: 0, y: 20, z: 0 }
    for (let t = 0; t < 60; t += .05) { G.step(.05, me); if (G.waits) expect(G.y).toBe(0) }
    expect(G.waits).toBe(true); const x = G.x; expect(x).toBeLessThan(10)
    Object.assign(me, { x: x - WAIT + 1, y: 0 }); G.step(.05, me); expect(G.x).toBe(x) // (not near enough yet)
    me.x = x - NEAR + .5; G.step(.05, me); expect(G.x).toBeGreaterThan(x)
  })
  test('they run after one who is ahead', () => {
    const G = createGuide([{ x: 0, y: 0, z: 0 }, { x: 100, y: 0, z: 0 }]), H = createGuide([{ x: 0, y: 0, z: 0 }, { x: 100, y: 0, z: 0 }])
    G.step(2, { x: 40, y: 0, z: 0 }); H.step(2, { x: -1, y: 0, z: 0 }); expect(G.x).toBeGreaterThan(H.x * 1.5)
  })
  test('the page loaded again on the way: they are by the player', () => {
    const p = way.points[Math.floor(way.points.length * .6)], G = createGuide(way.points, p); expect(hypot(G.x - p.x, G.z - p.z)).toBeLessThan(.01)
  })
})

// films: what films.js says of the film; play: how it ends
function rig(M = freshNaste(), state = () => 'finns') {
  const told = [], log = []; let end
  const T = createTipster(M, { state, drop: () => log.push('slapp'), play: n => { log.push(n); return new Promise((yes, no) => { end = { yes, no } }) } }, (what, shown) => told.push(shown === undefined ? what : `${what} ${shown}`))
  const go = (me, secs, more) => { for (let t = 0; t < secs; t += .05) T.step(.05, me, { up: me.y - floor + ROOM.floor, ...more }) }
  return { M, T, told, log, go, over: async how => { end[how](); await soon() } }
}
// to the sofa
const seated = (...a) => { const r = rig(...a); r.T.way = way.points; r.go(WAITS, 3); for (let k = 0; k < 3000 && r.M.tip === 'vag'; k++) r.T.step(.05, r.T.guide, { up: 9 }); r.go(by(CLOTHES, 0, .8), .1); r.T.dress(); r.T.sit(); return r }

describe('the whistleblower', () => {
  test('from the tower to the film and out again, one thing at a time', async () => {
    const { M, T, told, log, go, over } = rig(); T.way = way.points
    go({ ...WAITS, x: WAITS.x + HELLO + 1 }, 5); expect(M.tip).toBe('torn'); go(WAITS, .1, { free: false }); expect(M.tip).toBe('torn')
    go(WAITS, .1); expect(M.tip).toBe('vag'); expect(T.shut).toBe(true)
    for (let k = 0; k < 3000 && M.tip === 'vag'; k++) T.step(.05, T.guide, { up: 9 })
    expect(M.tip).toBe('inne'); expect(T.shut).toBe(false); expect(T.dress()).toBe(false); expect(T.sit()).toBe(false)
    go(by(DOOR, 0, 2), 5); expect(M.tip).toBe('inne')
    go(by(CLOTHES, 0, .8), .1); expect(M.tip).toBe('rum'); expect(T.shut).toBe(true); expect(T.sit()).toBe(false)
    expect(T.dress()).toBe(true); expect(T.dress()).toBe(false); go(by(CLOTHES, 0, .8), 60); expect(log).toEqual([])
    expect(T.sit()).toBe(true); go(by(SEAT), SETTLE - .5); expect(log).toEqual([]); go(by(SEAT), 1); await soon(); expect(log).toEqual(['sakerhet']); expect(T.shut).toBe(true)
    await over('yes'); expect(met(M)).toBe(true); expect(T.shut).toBe(false); expect(T.sat).toBe(false)
    expect(told).toEqual(['hej', 'vag', 'framme', 'last', 'rum', 'klader', 'loggbok', 'slut true'])
  })
  test('a film that is missing, breaks or never comes locks nobody in', async () => {
    const gone = seated(undefined, () => 'saknas'); gone.go(by(SEAT), SETTLE + 1); expect([met(gone.M), gone.T.shut, gone.told.at(-1)]).toEqual([true, false, 'slut false'])
    const slow = seated(undefined, () => 'hamtas'); slow.go(by(SEAT), SETTLE + PATIENCE - 1); expect(met(slow.M)).toBe(false); slow.go(by(SEAT), 2); expect(met(slow.M)).toBe(true)
    const bad = seated(); bad.go(by(SEAT), SETTLE + 1); await soon(); await bad.over('no'); expect(met(bad.M)).toBe(true)
  })
  test('loaded again anywhere in it, the player is never on the wrong side of a shut door', () => {
    for (const tip of ['rum', 'klader']) { const r = rig({ ...freshNaste(), tip }); r.go(by(DOOR, 0, 3), .1); expect([tip, r.M.tip, r.T.shut]).toEqual([tip, 'inne', false]) }
    const r = rig({ ...freshNaste(), tip: 'klader' }); r.go(by(SEAT, -1), 1); expect([r.M.tip, r.T.sit()]).toEqual(['klader', true])
  })
})

describe('the night guard', () => {
  const near = (G, secs, d = 2) => { const did = []; for (let t = 0; t < secs; t += .05) { G.step(.05, d); if (G.does && did.at(-1) !== G.does) did.push(G.does) } return did }
  test('without the workwear he shakes his head, each time one comes, and the doors stay shut', () => {
    const M = freshNaste(), G = createGuard(M); expect(near(G, 9)).toEqual(['nej']); expect(near(G, 3)).toEqual([])
    near(G, 1, 40); expect(near(G, 9)).toEqual(['nej']); expect(M.open).toBe(false); expect(createNaste(M).shut).toBe(true)
  })
  test('with it he looks, yawns and opens, once, whether or not one stays', () => {
    const M = { ...freshNaste(), tip: 'sedd' }, told = [], G = createGuard(M, w => told.push(w)); near(G, .2); expect(near(G, DOES.ser + DOES.gaspar + DOES.trycker + .3, 40)).toEqual(['ser', 'gaspar', 'trycker'])
    expect([M.open, told, createNaste(M).shut]).toEqual([true, ['oppnar'], false]); expect(near(G, 9)).toEqual([])
  })
  test('one who gets the clothes after having been turned away is let in the next time', () => {
    const M = freshNaste(), G = createGuard(M); near(G, 4); M.tip = 'sedd'; near(G, 1, 60); near(G, 6); expect(M.open).toBe(true)
  })
})

describe('the saves and what to do', () => {
  const from = o => { const S = JSON.parse(JSON.stringify(freshStory())); const k = Object.assign(S.missions.naste, o); if (!('tip' in o)) { delete k.tip; delete k.open } return restoreStory(S).missions.naste }
  test('a save from before the whistleblower goes on where it was', () => {
    for (const o of [{ step: 'lager' }, { step: 'tak' }, { photos: { skepp: 'x' } }, { done: true }]) { const k = from({ begun: true, ...o }); expect([o, k.tip, k.open]).toEqual([o, 'sedd', true]) }
    expect(from({ begun: true })).toMatchObject({ tip: 'torn', open: false }); expect(from({ tip: 'hopp' }).tip).toBe('torn'); expect(from({ tip: 'klader' }).tip).toBe('klader')
  })
  test('there is a new goal for each thing done', () => {
    const goals = ['torn', 'vag', 'inne', 'rum', 'klader', 'sedd'].map(tip => nasteGoal({ ...freshNaste(), tip })); goals.push(nasteGoal({ ...freshNaste(), tip: 'sedd', open: true }))
    expect(goals.every(Boolean)).toBe(true); expect(new Set(goals).size).toBe(7)
  })
})

describe('in the refinery', () => {
  const stage = () => ({ scene: new THREE.Scene(), air: { solid: new THREE.MeshBasicMaterial(), material: () => new THREE.MeshBasicMaterial(), u: { px: uniform(.001), time: uniform(0) } } })
  test('nobody gets through the shut door, by foot or by the way shown, and everyone through the open one', () => {
    const M = createNaste(freshNaste()), w = createNasteWorld(M, { line() {}, photo() {}, out() {}, save() {} }), y = floor, o = { x: DOOR.x, z: DOOR.z }, out = {}
    M.begin(); expect(w.shut(o, y, .3)).toBeTruthy(); expect(w.push(o.x, o.z, y, .3, out)).toBeTruthy(); expect(Math.abs(out.z - DOOR.z)).toBeGreaterThan(.3)
    M.kept.tip = 'inne'; expect(w.shut(o, y, .3)).toBeFalsy(); M.kept.tip = 'rum'; expect(w.shut(o, y, .3)).toBeTruthy(); M.kept.tip = 'sedd'; expect(w.shut(o, y, .3)).toBeFalsy()
  })
  test('played: the clothes are taken off their hook, the film is watched from the sofa, and the guard opens the doors', async () => {
    const said = [], blacks = [], kept = freshNaste(), M = createNaste(kept), played = []
    const w = createNasteWorld(M, { line: l => said.push(l), photo() {}, out() {}, save() {}, black: k => blacks.push(k), films: { state: () => 'finns', drop() {}, play: async n => { played.push(n) } } }), s = stage()
    M.begin(); w.start({ ...s, site, rides: { list: [], clear() {}, on: null }, way: { walk }, reduce: false, sound() {} })
    let t = 0; const me = { ...WAITS, yaw: 0, pitch: 0 }, cam = new THREE.PerspectiveCamera(), him = s.scene.getObjectByName('visselblasaren')
    const go = secs => { for (let k = 0; k < secs; k += .05) { t += .05; w.update(.05, t, { x: me.x, y: me.y + 1.66, z: me.z }, cam, me, null, { back: false }) } }
    go(1); expect(kept.tip).toBe('vag'); expect(him.visible).toBe(true); expect(said[0][0]).toBe('Visselblåsaren')
    for (let k = 0; k < 2000 && kept.tip === 'vag'; k++) { me.x = him.position.x + 1; me.y = him.position.y; me.z = him.position.z; go(.05) }
    expect(kept.tip).toBe('inne'); Object.assign(me, by(CLOTHES, 0, .8)); go(.3); expect(kept.tip).toBe('rum')
    const spot = id => site.spots.find(q => q.id === id), [coat, sofa] = TIP_SPOTS.map(q => spot(q.id))
    expect([w.off(coat), w.off(sofa)]).toEqual([false, true]); w.use(coat); go(1); expect(Math.max(...blacks)).toBe(1); expect(blacks.at(-1)).toBe(0); expect([w.off(coat), w.off(sofa)]).toEqual([true, false])
    const down = w.use(sofa); expect(down.sit).toHaveLength(3); expect(w.seated).toBe(true); expect(env.standAt(down.stand.x, down.stand.z, floor)).toBeCloseTo(floor, 1)
    go(SETTLE + 1); await soon(); go(.1); expect(played).toEqual(['sakerhet']); expect([kept.tip, w.seated, him.visible]).toEqual(['sedd', false, false])
    Object.assign(me, { x: GUARD.x - 2, y: 0, z: GUARD.z }); go(6); expect(kept.open).toBe(true); expect(M.shut).toBe(false)
    expect(w.push(STORE.x0, STORE.door.z, 0, .3, {})).toBe(false)
  })
})
