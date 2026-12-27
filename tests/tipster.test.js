// The whistleblower, the workwear and the night guard (src/story/tipster.js, src/world/oil/oilsafety.js): from the top of the
// south-west tower, by way of the changing room, to the open doors of warehouse 5; or the clothes first
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { uniform } from 'three/tsl'
import { createNaste, freshNaste, nasteGoal } from '../src/story/naste.js'
import { createNasteWorld } from '../src/story/nasteworld.js'
import { freshStory, restoreStory } from '../src/story/state.js'
import { AWAY, DOES, HELLO, SAYS, TIP, TIP_LINES, createGuard, createTipster, met } from '../src/story/tipster.js'
import { waySteps } from '../src/world/footway.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { buildPlan } from '../src/world/oil/oilplan.js'
import { GUARD, WAITS } from '../src/world/oil/oilsafety.js'
import { STORE } from '../src/world/oil/oilstory.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { oilWalk } from '../src/world/oil/oilway.js'
import { goalsOf } from '../src/story/wayfind.js'
import { activitiesOf } from '../src/story/activities.js'

const { hypot } = Math
const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround), walk = oilWalk(env)
const all = it => { let s; do s = it.next(); while (!s.done); return s.value }

describe('the whistleblower', () => {
  const rig = (M = freshNaste()) => { const told = [], T = createTipster(M, w => told.push(w)); return { M, T, told, go(me, secs, more) { for (let t = 0; t < secs; t += .05) T.step(.05, me, more) } } }
  const off = { ...WAITS, x: WAITS.x + AWAY + 1 }
  test('sends the player for workwear, one thing at a time, and once a visit', () => {
    const { M, told, go } = rig(); go({ ...WAITS, x: WAITS.x + HELLO + 1 }, 5); expect(M.tip).toBe('torn'); go(WAITS, 1, { free: false }); expect(M.tip).toBe('torn'); go({ ...WAITS, y: WAITS.y - 8 }, 1); expect(M.tip).toBe('torn')
    go(WAITS, SAYS - .5); expect([M.tip, told]).toEqual(['sagt', ['hej']]); go(WAITS, SAYS * 4); expect(told).toEqual(['hej', 'hamta', 'loggbok'])
    go(off, 1); go(WAITS, SAYS * 4); expect(told.slice(3)).toEqual(['hamta', 'loggbok'])
  })
  test('to whoever has the clothes already, or has been past the warehouse, it is not said again', () => {
    const a = rig(); expect(a.T.dress()).toBe(true); expect(a.T.dress()).toBe(false); expect(met(a.M)).toBe(true); a.go(WAITS, SAYS * 4); expect([a.M.tip, a.told]).toEqual(['klader', ['lager', 'loggbok']])
    const b = rig({ ...freshNaste(), tip: 'klader', open: true }); b.go(WAITS, SAYS * 4); expect(b.told).toEqual(['loggbok'])
  })
  test('whoever leaves in the middle is not talked to down on the ground', () => { const { told, go } = rig(); go(WAITS, 1); go(off, SAYS * 4); expect(told).toEqual(['hej']) })
})

describe('the night guard', () => {
  const near = (G, secs, d = 2) => { const did = []; for (let t = 0; t < secs; t += .05) { G.step(.05, d); if (G.does && did.at(-1) !== G.does) did.push(G.does) } return did }
  test('without the workwear he shakes his head, each time one comes, and the doors stay shut', () => {
    const M = freshNaste(), G = createGuard(M); expect(near(G, 9)).toEqual(['nej']); expect(near(G, 3)).toEqual([])
    near(G, 1, 40); expect(near(G, 9)).toEqual(['nej']); expect(M.open).toBe(false); expect(createNaste(M).shut).toBe(true)
  })
  test('with it he looks, yawns and opens, once, whether or not one stays', () => {
    const M = { ...freshNaste(), tip: 'klader' }, told = [], G = createGuard(M, w => told.push(w)); near(G, .2); expect(near(G, DOES.ser + DOES.gaspar + DOES.trycker + .3, 40)).toEqual(['ser', 'gaspar', 'trycker'])
    expect([M.open, told, createNaste(M).shut]).toEqual([true, ['oppnar'], false]); expect(near(G, 9)).toEqual([])
  })
  test('one who gets the clothes after having been turned away is let in the next time', () => {
    const M = freshNaste(), G = createGuard(M); near(G, 4); M.tip = 'klader'; near(G, 1, 60); near(G, 6); expect(M.open).toBe(true)
  })
})

describe('the saves and what to do', () => {
  const from = o => { const S = JSON.parse(JSON.stringify(freshStory())); const k = Object.assign(S.missions.naste, o); if (!('tip' in o)) { delete k.tip; delete k.open } return restoreStory(S).missions.naste }
  test('a save from before the whistleblower goes on where it was', () => {
    for (const o of [{ step: 'lager' }, { step: 'tak' }, { photos: { skepp: 'x' } }, { done: true }]) { const k = from({ begun: true, ...o }); expect([o, k.tip, k.open]).toEqual([o, 'klader', true]) }
    expect(from({ begun: true })).toMatchObject({ tip: 'torn', open: false }); expect(from({ tip: 'hopp' }).tip).toBe('torn'); for (const [tip, now] of [['klader', 'klader'], ['sedd', 'klader'], ['vag', 'sagt'], ['rum', 'sagt'], ['inne', 'sagt']]) expect([tip, from({ tip }).tip]).toEqual([tip, now])
  })
  test('there is a new goal for each thing done', () => {
    const goals = TIP.map(tip => nasteGoal({ ...freshNaste(), tip })); goals.push(nasteGoal({ ...freshNaste(), tip: 'klader', open: true }))
    expect(goals.every(Boolean)).toBe(true); expect(new Set(goals).size).toBe(4)
  })
})

describe('in the refinery', () => {
  const stage = () => ({ scene: new THREE.Scene(), air: { solid: new THREE.MeshBasicMaterial(), material: () => new THREE.MeshBasicMaterial(), u: { px: uniform(.001), time: uniform(0) } } })
  test('played: up to them, to the clothes on their hook, and the guard opens; nobody leaves their place', () => {
    const said = [], blacks = [], S = freshStory(), kept = S.missions.naste, M = createNaste(kept)
    const w = createNasteWorld(M, { line: l => said.push(l), photo() {}, out() {}, save() {}, black: k => blacks.push(k) }), s = stage()
    M.begin(); w.start({ ...s, site, rides: { list: [], clear() {}, on: null }, way: { walk }, reduce: false, sound() {} })
    let t = 0; const me = { ...WAITS, yaw: 0, pitch: 0 }, cam = new THREE.PerspectiveCamera(), him = s.scene.getObjectByName('visselblasaren'), post = s.scene.getObjectByName('vakten'), stood = [him.position.clone(), post.position.clone()]
    const go = secs => { for (let k = 0; k < secs; k += .05) { t += .05; w.update(.05, t, { x: me.x, y: me.y + 1.66, z: me.z }, cam, me, null, { back: false }) } }
    const next = () => goalsOf('raffinaderi', S, activitiesOf('raffinaderi', S)[0], site), on = () => { const e = all(waySteps(walk, me, next())); expect(e.there).toBe(true); Object.assign(me, e.points.at(-1)) }
    go(1); expect(kept.tip).toBe('sagt'); expect(said).toEqual([TIP_LINES.hej])
    on(); const coat = site.spots.find(q => q.id === 'arbetsklader'); expect(hypot(me.x - coat.x, me.z - coat.z)).toBeLessThan(coat.r); expect(w.off(coat)).toBe(false); w.use(coat); go(1); expect(Math.max(...blacks)).toBe(1); expect(blacks.at(-1)).toBe(0); expect(w.off(coat)).toBe(true); expect(w.seated).toBe(false)
    on(); go(6); expect(kept.open).toBe(true); expect(M.shut).toBe(false); expect(hypot(me.x - GUARD.x, me.z - GUARD.z)).toBeLessThan(4)
    expect(w.push(STORE.x0, STORE.door.z, 0, .3, {})).toBe(false); expect([him.position.distanceTo(stood[0]), post.position.distanceTo(stood[1])]).toEqual([0, 0])
  }, 60000)
})
