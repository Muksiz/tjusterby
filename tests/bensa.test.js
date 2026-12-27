// Bensa and the player's camera (src/story/bensa.js, src/world/oil/oilbensa.js): from warehouse 5's roof to her owner at the main
// gate, played as the player does, her way through the refinery as it is built, and the ride home
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { uniform } from 'three/tsl'
import { ASKS, BENSA, EATS, GIVES, GLAD, HOP, NEAR, PAWS, SHY, bensaAt, bensaGoal, comes, createBensa, createPaws, createRun, guards, hasCamera, wants } from '../src/story/bensa.js'
import { createNaste, freshNaste, nasteGoal } from '../src/story/naste.js'
import { createNasteWorld } from '../src/story/nasteworld.js'
import { PATIENCE } from '../src/story/side.js'
import { freshStory, restoreStory } from '../src/story/state.js'
import { waySteps } from '../src/world/footway.js'
import { BEAT, createCat } from '../src/assets/oil/cat.js'
import { bufGeometry } from '../src/assets/oil/geometry.js'
import { BARRELS, CRATES, OWNER, SANDWICH, floorAt, homeward, legs } from '../src/world/oil/oilbensa.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { ground } from '../src/world/oil/oilground.js'
import { THEFT } from '../src/world/oil/oilstory.js'
import { buildPlan } from '../src/world/oil/oilplan.js'
import { VANS } from '../src/world/oil/oilstands.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { oilWalk } from '../src/world/oil/oilway.js'

const { hypot, abs } = Math, soon = () => new Promise(r => setTimeout(r, 0))
const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround), walk = oilWalk(env)
const all = it => { let s; do s = it.next(); while (!s.done); return s.value }
const on = ({ x, z }, dx = 0, dz = 0) => ({ x: x + dx, z: z + dz, y: floorAt(x + dx, z + dz) })
const shot = () => ({ ...freshNaste(), step: 'bron', photos: { skepp: 'x', fat: 'x' } })
// (the player: goes after her, or stands still)
function rig(M = shot(), state = () => 'finns') {
  const told = [], log = []; let end = null
  const B = createBensa(M, { state: n => { log.push(`? ${n}`); return state() }, play: n => { log.push(n); return new Promise((yes, no) => { end = { yes, no } }) }, drop() { log.push('drop') } }, (w, k) => told.push(k === undefined ? w : `${w} ${k}`), () => 0)
  const me = { x: THEFT.x, y: THEFT.y, z: THEFT.z + 14 }
  const still = secs => { for (let t = 0; t < secs; t += .05) B.step(.05, me) }
  const follow = (until, secs = 400) => { for (let t = 0; t < secs && !until(); t += .05) { const d = hypot(B.cat.x - me.x, B.cat.z - me.z), go = Math.min(7 * .05, Math.max(0, d - 2)); me.x += (B.cat.x - me.x) / (d || 1) * go; me.z += (B.cat.z - me.z) / (d || 1) * go; me.y = B.running ? B.cat.y : floorAt(me.x, me.z); B.step(.05, me) } return until() }
  return { M, B, me, told, log, still, follow, over: async how => { await soon(); end[how](); await soon() } }
}

describe('the chase', () => {
  test('whoever goes straight to where the way in Dagbok ends does not wait there in vain', () => {
    const r = rig({ ...shot(), bensa: 'flykt' }), { goal } = bensaAt(r.M); Object.assign(r.me, on(goal)); r.still(60)
    expect(r.M.bensa).toBe('fat')
  })
  test('she takes the camera, waits, runs on, hides, sits on the crates and is won with the sandwich', async () => {
    const r = rig(), { M, B, me, told } = r
    r.still(3); expect(M.bensa).toBe(null); me.z = THEFT.z + 2; r.still(.1); expect([M.bensa, told[0], hasCamera(M)]).toEqual(['flykt', 'stold', false])
    // (she waits for whoever doesn't follow, on the stairs)
    r.still(90); const at = { ...B.cat }; r.still(5); expect(B.cat.x).toBe(at.x); expect(at.how).toBe('sitter'); expect(at.y).toBeGreaterThan(18)
    expect(r.follow(() => B.cat.how === 'gomd')).toBe(true); expect(M.bensa).toBe('fat')
    expect(B.tail).toBe(true); expect(B.look(3)).toBe(true); expect([told.at(-1), B.tail, M.bensa]).toEqual(['fel 3', false, 'fat']); expect(B.look(3)).toBe(false); r.still(SHY + .1); expect(B.tail).toBe(true)
    expect([B.take(), B.feed()]).toEqual([false, false]); expect(B.look(0)).toBe(true); expect(M.bensa).toBe('macka')
    expect(B.take()).toBe(false); expect(r.follow(() => told.at(-1) === 'hungrig')).toBe(true); expect(B.food).toBe('bord'); expect(B.feed()).toBe(false)
    Object.assign(me, { x: SANDWICH.x, z: SANDWICH.z + 1, y: SANDWICH.floor }); expect(B.take()).toBe(true); expect([B.take(), B.food, M.bensa, hasCamera(M)]).toEqual([false, 'hand', 'mat', false])
    // (she eats up; whoever has gone off meanwhile is waited for)
    Object.assign(me, on(CRATES, -2)); expect(B.feed()).toBe(true); expect([B.feed(), B.food]).toEqual([false, 'katt']); me.x -= 20; r.still(EATS + 10); expect([M.bensa, B.food]).toEqual(['mat', 'slut'])
    me.x = CRATES.x - GIVES + .5; r.still(HOP + .2); expect([M.bensa, hasCamera(M), told.at(-1)]).toEqual(['famnen', true, 'kamera']); r.still(ASKS + .2); expect(told.at(-1)).toBe('famnen')
    expect(B.give()).toBe(true); expect(B.give()).toBe(false); expect(M.bensa).toBe('hemma'); expect(B.busy).toBe(true)
    r.still(GLAD + .2); await soon(); expect(r.log.at(-1)).toBe('bensa'); expect(B.playing).toBe(true); await r.over('yes'); expect([B.busy, told.at(-1)]).toEqual([false, 'slut true'])
  })
  test('a film that is missing, breaks or never comes is passed without a word', async () => {
    const home = state => { const r = rig({ ...shot(), bensa: 'famnen' }, state); r.B.give(); return r }
    const gone = home(() => 'saknas'); gone.still(GLAD + .2); expect([gone.B.busy, gone.told.at(-1), gone.log.at(-1)]).toEqual([false, 'slut false', 'drop'])
    const slow = home(() => 'hamtas'); slow.still(GLAD + PATIENCE - .3); expect(slow.B.busy).toBe(true); slow.still(.6); expect(slow.B.busy).toBe(false)
    const bad = home(() => 'finns'); bad.still(GLAD + .2); await bad.over('no'); expect(bad.B.busy).toBe(false)
  })
  test('not before both pictures are taken, nor for whoever is past it', () => {
    expect(comes(freshNaste())).toBe(false); for (const id of ['skepp', 'fat']) expect(comes({ ...shot(), photos: { [id]: 'x' } })).toBe(false)
    expect(comes(shot())).toBe(true); for (const o of [{ cult: 'tomt' }, { end: 'kna' }, { done: true }, { bensa: 'hemma' }]) expect([o, comes({ ...shot(), ...o })]).toEqual([o, false])
  })
  test('she lets nobody off the roof before that, walking or jumping, but from the other side one gets by', () => {
    const past = (M, from, y = THEFT.y) => { const o = { x: THEFT.x + .5, z: THEFT.z }; const hit = guards(M, o, y, .26, { z: from }); return [hit, o.z > THEFT.z + .5] }
    const one = { ...shot(), photos: { skepp: 'x' } }
    expect(past(one, THEFT.z + 2)).toEqual([true, true]); expect(past(one, THEFT.z + 2, THEFT.y + 1.5)).toEqual([true, true]); expect(past(one, THEFT.z - 6)).toEqual([false, false])
    expect(past(one, THEFT.z + 2, 0)[0]).toBe(false); expect(past(shot(), THEFT.z + 2)[0]).toBe(false); expect(past({ ...one, done: true }, THEFT.z + 2)[0]).toBe(false)
  })
  test('gone on with after a reload, wherever it was', () => {
    for (const bensa of ['fat', 'macka', 'mat']) { const r = rig({ ...shot(), bensa }), p = legs()[bensa === 'fat' ? 'flykt' : 'macka'].at(-1); expect([bensa, hypot(r.B.cat.x - p.x, r.B.cat.z - p.z) < 6]).toEqual([bensa, true]) }
    const r = rig({ ...shot(), bensa: 'flykt' }); expect(r.B.cat.y).toBeLessThan(1); Object.assign(r.me, on(r.B.cat)); expect(r.follow(() => r.M.bensa === 'fat')).toBe(true)
    expect(rig({ ...shot(), bensa: 'macka' }).B.take()).toBe(true); expect(rig({ ...shot(), bensa: 'mat' }).B.feed()).toBe(true)
  })
  test('she waits at every stop and comes to the end of each stretch, however long a frame is', () => {
    for (const k in legs()) for (const dt of [.004, .4]) { const pts = legs()[k], R = createRun(pts); let stops = 0; for (let t = 0; t < 200 && !R.there; t += dt) { R.step(dt, R.stopped ? (stops++, NEAR - 1) : 10) } expect([k, dt, R.there, stops]).toEqual([k, dt, true, pts.slice(0, -1).filter(p => p.stop).length]); expect(hypot(R.x - pts.at(-1).x, R.z - pts.at(-1).z)).toBeLessThan(.01) }
  })
})

describe('her way through the refinery', () => {
  test('on the ground she runs through nothing, and never under it', () => {
    const o = {}, bad = []
    for (const k in legs()) legs()[k].forEach((b, i, pts) => {
      const a = pts[i - 1]; if (!a || b.leap || b.up) return
      const n = Math.ceil(hypot(b.x - a.x, b.z - a.z) / .4); for (let j = 1; j < n; j++) { const x = a.x + (b.x - a.x) * j / n, z = a.z + (b.z - a.z) * j / n, y = ground(x, z); env.push(x, z, y, o, .12); if (hypot(o.x - x, o.z - z) > .01) bad.push([k, x.toFixed(1), z.toFixed(1)]); if (abs(env.floorAt(x, z, y) - (a.y + (b.y - a.y) * j / n)) > .4) bad.push([k, 'floor', x.toFixed(1), z.toFixed(1)]) }
    })
    expect(bad).toEqual([])
  })
  test('off the roof she keeps to the bridge and the stairs, all of it within a step of where one walks', () => {
    const pts = legs().flykt, bad = []; expect(pts[0].y).toBe(THEFT.y); expect(pts.find(p => p.foot).y).toBeLessThan(.2)
    pts.forEach((b, i) => { const a = pts[i - 1]; if (!a || !b.up) return; const n = Math.ceil(hypot(b.x - a.x, b.z - a.z) / .3); for (let j = 1; j <= n; j++) { const u = j / n, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, y = a.y + (b.y - a.y) * u; if (abs(env.floorAt(x, z, y) - y) > .35) bad.push([x.toFixed(1), y.toFixed(1), z.toFixed(1), env.floorAt(x, z, y)]) } })
    expect(bad).toEqual([])
  })
  test('the player can walk after her everywhere, to the kitchen and back, and home', () => {
    // (from stop to stop, no longer than she runs but for a little)
    for (const k in legs()) { const pts = legs()[k].filter((p, i, a) => !i || p.stop || i === a.length - 2); for (let i = 1; i < pts.length; i++) { const w = all(waySteps(walk, pts[i - 1], [{ ...pts[i], r: .8 }])); expect([k, i, w.there]).toEqual([k, i, true]) } }
    let from = legs().macka.at(-3)
    for (const bensa of ['macka', 'mat', 'famnen']) { const { goal } = bensaAt({ bensa }), way = all(waySteps(walk, from, [goal])); expect([bensa, way.there]).toEqual([bensa, true]); from = way.points.at(-1) }
    expect(hypot(from.x - OWNER.x, from.z - OWNER.z)).toBeLessThan(2.8)
  })
  test('the sandwich lies on the counter within reach, and she sits far from the gate with a van beside her', () => {
    const at = bensaAt({ bensa: 'macka' }).goal, s = site.spots.find(q => q.id === 'macka'); expect(hypot(at.x - s.x, at.z - s.z) + at.r).toBeLessThan(s.r); expect([SANDWICH.floor, SANDWICH.floor]).toEqual([s.y, env.floorAt(at.x, at.z, s.y)])
    expect(hypot(CRATES.x - OWNER.x, CRATES.z - OWNER.z)).toBeGreaterThan(350); expect(Math.min(...VANS.map(v => hypot(v.x - CRATES.x, v.z - CRATES.z)))).toBeLessThan(25)
  })
})

describe('how she lies and runs', () => {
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

describe('the ride home', () => {
  test('she pulls homewards, and an unsteered van gets there by her will alone', () => {
    let x = VANS.find(v => hypot(v.x - CRATES.x, v.z - CRATES.z) < 25).x, z = -210, h = Math.PI, least = 1e9
    for (let k = 0; k < 6000 && least > 14; k++) { h -= wants(x, z, h) * .03; x += Math.cos(h) * .5; z -= Math.sin(h) * .5; least = Math.min(least, hypot(x - OWNER.x, z - OWNER.z)) }
    expect(least).toBeLessThan(14); expect(homeward(100, -6)).toBe(OWNER)
    // (right is over 0: heading +x, what lies south is to the right)
    expect([wants(35, -100, 0), wants(35, -100, Math.PI), wants(100, -6, Math.PI)]).toEqual([1, -1, 0])
  })
  test('she takes the wheel now and then, never as hard as the player, and lets go sooner when steered against', () => {
    const drive = (s, way) => { const P = createPaws(() => .5); let most = 0, sum = 0, takes = 0; for (let t = 0; t < 60; t += 1 / 60) { const v = P.step(1 / 60, 12, s, way); most = Math.max(most, abs(v)); sum += v; if (P.grabbed) takes++ } return { most, sum, takes } }
    const free = drive(0, -1), held = drive(1, -1); expect(free.most).toBeLessThanOrEqual(PAWS.pull[1]); expect(free.sum).toBeLessThan(0); expect(drive(0, 1).sum).toBeGreaterThan(0); expect(free.takes).toBeGreaterThan(5); expect(held.takes).toBeGreaterThan(free.takes)
    const P = createPaws(() => .5); for (let t = 0; t < 20; t += .1) expect(P.step(.1, 1, 0, 1)).toBe(0)
  })
})

describe('the mission', () => {
  test('a goal of its own for each step, and the keys come after she is home', () => {
    const goals = [null, ...BENSA.slice(0, -1)].map(bensa => nasteGoal({ ...shot(), bensa })); expect(new Set(goals).size).toBe(6); expect(goals[1]).toBe(bensaGoal({ bensa: 'flykt' }))
    const M = shot(), N = createNaste(M); N.begin(); expect(M.cult).toBe(null); M.bensa = 'hemma'; N.begin(); expect(M.cult).toBe(null); expect(nasteGoal(M)).toContain('Rolf')
  })
  test('a save from before her goes on where it was', () => {
    const from = o => { const S = JSON.parse(JSON.stringify(freshStory())), k = Object.assign(S.missions.naste, o); if (!('bensa' in o)) delete k.bensa; return restoreStory(S).missions.naste.bensa }
    const old = { begun: true, step: 'bron', photos: { skepp: 'x' } }
    expect([from(old), from({ ...old, cult: 'blink' }), from({ ...old, done: true }), from({ ...old, bensa: 'ror' }), from({ ...old, bensa: 'tank' }), from({ ...old, bensa: 'hopp' })]).toEqual([null, 'hemma', 'hemma', 'flykt', 'macka', null])
  })
})

describe('in the refinery', () => {
  test('played: carried in the arms, in a basket and at a wheel, given back, and only then has her owner more to ask', async () => {
    const said = [], played = [], cams = [], kept = { ...shot(), photos: { skepp: 'x' } }, M = createNaste(kept), spot = (id, n) => site.spots.find(s => s.id === id && (n === undefined || s.n === n))
    const w = createNasteWorld(M, { line: l => said.push(l), photo() {}, out() {}, save() {}, black() {}, paper() {}, camera: on => cams.push(on), films: { state: () => 'finns', drop() {}, play: async n => { played.push(n) } } })
    const scene = new THREE.Scene(), air = { solid: new THREE.MeshBasicMaterial(), material: () => new THREE.MeshBasicMaterial(), u: { px: uniform(.001), time: uniform(0) } }
    M.begin(); w.start({ scene, air, site, rides: { list: [], clear() {}, on: null }, way: { walk }, reduce: false, sound() {} })
    let t = 0; const me = { x: THEFT.x, y: THEFT.y, z: THEFT.z + 2, yaw: 0, pitch: 0 }, cam = new THREE.PerspectiveCamera(), her = scene.getObjectByName('bensa'), v = new THREE.Vector3()
    const go = (secs, ride = null, keys = {}) => { for (let k = 0; k < secs; k += .05) { t += .05; cam.position.set(me.x, me.y + 1.66, me.z); w.update(.05, t, cam.position, cam, me, ride, { back: false, ...keys }) } }
    const place = p => Object.assign(me, p)
    // (she says no to whoever wants past, once, and stays till the other picture is taken)
    const gone = {}; go(.2); expect([kept.bensa, her.visible, cams]).toEqual([null, true, []]); for (let k = 0; k < 5; k++) expect(w.push(THEFT.x, THEFT.z, THEFT.y, .26, gone)).toBeTruthy(); expect(said).toHaveLength(1)
    kept.photos.fat = 'x'; go(.2); expect([kept.bensa, her.visible, cams, w.shoot()]).toEqual(['flykt', true, [false], null])
    for (let k = 0; k < 4000 && w.bensa.bensa.cat.how !== 'gomd'; k++) { place({ x: w.bensa.bensa.cat.x + 1, y: w.bensa.bensa.cat.y, z: w.bensa.bensa.cat.z }); go(.1) } expect(kept.bensa).toBe('fat'); expect(her.visible).toBe(false)
    const i = w.bensa.bensa.barrel, wrong = (i + 1) % BARRELS.length, out = {}
    place(on(BARRELS[wrong], 0, -1)); const y = me.y, hits = () => !!w.push(BARRELS[wrong].x + .1, BARRELS[wrong].z, y, .26, out); expect(hits()).toBe(true); expect(w.use(spot('fat', wrong))).toBe(true); go(1); expect(w.off(spot('fat', wrong))).toBe(true); expect(hits()).toBe(false)
    w.use(spot('fat', i)); for (let k = 0; k < 4000 && w.off(spot('macka')); k++) { place(on(w.bensa.bensa.cat, 1)); go(.1) }
    expect(w.off(spot('gemacka'))).toBe(true); w.use(spot('macka')); go(.1); expect([w.off(spot('gemacka')), w.off(spot('macka')), w.bensa.full]).toEqual([false, true, true])
    place(on(CRATES, -2)); go(1); w.use(spot('gemacka')); go(EATS + HOP + .3); expect([kept.bensa, cams]).toEqual(['famnen', [false, true]])
    const off = (x, h, z) => { scene.updateMatrixWorld(true); return her.getWorldPosition(v).distanceTo(new THREE.Vector3(x, h, z)) }
    expect(off(...cam.position.toArray())).toBeLessThan(.8)
    const ride = { kind: 'bike', v: 3, x: 40, y: 0, z: 200, h: 1, roll: 0, pitch: 0, lean: .3, tip: 0, up: 0 }; go(.1, ride); expect(off(40, 1, 200)).toBeLessThan(1.1)
    ride.v = 9; go(.1, ride); ride.v = 1; go(.05, ride); expect(said.at(-1)[1]).toBe('MJAU!')
    const van = { kind: 'van', v: 12, x: 40, y: 0, z: 200, h: 1, roll: .05, pitch: 0, sway: .1, dive: 0, steer: .1, brake: false }, wheel = new THREE.Vector3(), arms = () => her.parent
    for (const outside of [false, true]) for (const steer of [-.6, 0, .6]) {
      van.steer = steer; go(.05, van, { outside }); scene.updateMatrixWorld(true); expect(her.visible).toBe(true); expect(her.getWorldPosition(v).distanceTo(new THREE.Vector3(40, 1, 200))).toBeLessThan(1.2)
      // (her forepaws on the rim of the wheel, however it is turned)
      arms().localToWorld(wheel.set(1.06, 1.17, -.43)); for (const l of her.children[1].children.slice(2, 4)) expect(abs(l.localToWorld(v.set(0, -.23, 0)).distanceTo(wheel) - .2)).toBeLessThan(.05)
    }
    expect(w.off(spot('husse'))).toBe(false); go(5); expect(w.off(spot('fraga'))).toBe(true)
    place({ x: OWNER.x + 1.5, y: .2, z: OWNER.z }); go(.1); w.use(spot('husse')); go(GLAD + 1); await soon(); expect(played.at(-1)).toBe('bensa'); go(.1); expect(her.parent).toBe(scene); go(4); expect(w.off(spot('fraga'))).toBe(false); expect(w.paws(.1, van, 0)).toBe(0); w.dispose()
  })
})
