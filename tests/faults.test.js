// What breaks the safety rules in the refinery (docs/story-mode.md, Tokigheterna): the rules and the poses (story/faults.js), whether each
// can be walked up to and photographed, and the people among them (story/faultsworld.js), played without drawing a thing
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { uniform } from 'three/tsl'
import { activitiesOf } from '../src/story/activities.js'
import { BOUNCE, FAULT_SAYS, FREE, HIGH, POSES, WAVES, allFound, found, glance, poseOf } from '../src/story/faults.js'
import { createFaultsWorld } from '../src/story/faultsworld.js'
import { journalOf } from '../src/story/journal.js'
import { freshSide, restoreSide, shows } from '../src/story/side.js'
import { freshStory } from '../src/story/state.js'
import { followed } from '../src/story/wayfind.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { CREW, FAULTS, faultOf, placed } from '../src/world/oil/oilfaults.js'
import { BOTTLE, CRATE, GRATE, buildGrill } from '../src/world/oil/oilgrill.js'
import { hill, lift } from '../src/world/oil/oilground.js'
import { createSite } from '../src/world/oil/oilkit.js'
import { buildPlan } from '../src/world/oil/oilplan.js'
import { reach } from '../src/world/oil/oilreach.js'
import { createEnv } from '../src/world/oil/oilwalk.js'

const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround), base = (x, z) => lift(x, z) + hill(x, z)

describe('the rules', () => {
  test('nothing to start: each counts once, and the last of them wins it', () => {
    const K = freshSide()
    FAULTS.forEach(({ id }, i) => { const got = found(K, id); expect([got.first, got.last]).toEqual([true, i === FAULTS.length - 1]); expect(got.text).toContain(`${i + 1} av ${FAULTS.length}`) })
    expect(found(K, FAULTS[0].id)).toMatchObject({ first: false, last: false }); expect(allFound(K)).toBe(true)
  })
  test('kept, and an old diploma counts for them all', () => {
    const K = freshSide(); found(K, 'stege'); expect(restoreSide(JSON.parse(JSON.stringify(K))).faults).toEqual(['stege'])
    expect(restoreSide({ vest: true, faults: ['grill', 'hopp'] }).faults).toEqual(['grill']); expect(allFound(restoreSide({ diploma: true, faults: ['grill'] }))).toBe(true)
  })
  test('Dagbok has it from the first one found, never says where the rest are, and the mission does without it', () => {
    const S = freshStory(), M = S.missions.naste, prize = () => activitiesOf('raffinaderi', S).find(a => a.kind === 'prize'); M.begun = true
    expect(prize()).toBeUndefined(); found(M.side, 'grill'); expect(prize()).toMatchObject({ at: null, done: false, progress: `1 av ${FAULTS.length}` })
    expect(followed({ ...S, follow: { raffinaderi: 'tokigheter' } }, 'raffinaderi').kind).toBe('main')
    expect(journalOf(S, 'raffinaderi')[0].groups.find(g => g.title === 'Prestationer').entries[0].at).toBe(null)
    for (const f of FAULTS) found(M.side, f.id); expect(prize().done).toBe(true); expect(M.done).toBe(false)
  })
  test('there are words for each, and a pose for each of the people', () => {
    expect(Object.keys(FAULT_SAYS).sort()).toEqual(FAULTS.map(f => f.id).sort())
    for (const w of CREW) { expect(!!faultOf(w.fault)).toBe(true); expect(w.does in POSES && w.does in FREE).toBe(true) }
  })
  test('the poses move smoothly, the jump and the wave too', () => {
    const flat = q => [...q.legs.flat(), ...q.arms.flat(), q.low ?? 0, q.lean ?? 0]
    for (const does in POSES) for (let t = 0; t < 12; t += 1 / 60) { const a = flat(poseOf(does, t, t % 4)), b = flat(poseOf(does, t + 1 / 60, t % 4 + 1 / 60)); a.forEach((v, i) => { if (!(Math.abs(v - b[i]) < .25)) throw new Error(`${does} ${t} ${i}: ${v} ${b[i]}`) }) }
    expect(POSES.hoppar(0).up).toBeCloseTo(0); expect(POSES.hoppar(BOUNCE / 2).up).toBeCloseTo(HIGH)
    expect(poseOf('grillar', 1, WAVES / 2).arms[0][0]).toBeGreaterThan(2); expect(poseOf('ligger', 1, WAVES / 2)).toEqual(poseOf('ligger', 1))
  })
  test('a head turns to who is near and in front, not round to its back', () => { expect(glance(.5, 3)).toBeCloseTo(.5); expect(glance(.5 + Math.PI * 4, 3)).toBeCloseTo(.5); expect(glance(PI, 3)).toBe(0); expect(glance(.5, 40)).toBe(0); expect(glance(1.8, 3)).toBeLessThan(1.2) })
})
const PI = Math.PI

describe('the places', () => {
  test('each can be walked up to and is in the picture from there', () => {
    const o = { x: 0, z: 0 }, open = (x, z) => { const y = cultGround(x, z); env.push(x, z, y, o); return Math.abs(env.floorAt(x, z, y + .3) - y) < .3 && Math.hypot(o.x - x, o.z - z) < .01 }
    const shut = FAULTS.filter(f => {
      const at = { x: f.x, y: base(f.x, f.z) + f.y, z: f.z }, ring = r => Array.from({ length: 12 }, (_, k) => [f.x + Math.cos(k / 12 * 2 * PI) * r, f.z + Math.sin(k / 12 * 2 * PI) * r])
      // (walked to over the open ground from 12 m away)
      const from = ring(12).filter(q => open(...q)).map(([x, z]) => reach(env, { from: [x, cultGround(x, z), z], area: [f.x - 14, f.z - 14, f.x + 14, f.z + 14] })).find(R => ring(4.5).some(([x, z]) => R.at(x, z, cultGround(x, z)) && shows({ x, y: cultGround(x, z) + 1.66, z, yaw: Math.atan2(x - f.x, z - f.z), pitch: 0, fov: 68 }, at, 1.7, .11) === 'bra'))
      return !from
    })
    expect(shut.map(f => f.id)).toEqual([])
  })
  test('one cannot walk through the people', () => {
    for (const w of CREW) { const f = faultOf(w.fault), p = placed(f, w.x - (w.flat ? .9 : 0), w.z), y = base(f.x, f.z) + w.y, o = { x: 0, z: 0 }; env.push(p.x + .02, p.z, y + (w.flat ? 0 : .5), o); expect([w.does, Math.hypot(o.x - p.x - .02, o.z - p.z) > .05]).toEqual([w.does, true]) }
  })
})

describe('played', () => {
  const said = [], heard = [], won = []; let saves = 0
  const K = freshSide(), w = createFaultsWorld(K, { line: l => said.push(l), save: () => saves++, prize: p => won.push(p) }), scene = new THREE.Scene()
  const air = { solid: new THREE.MeshBasicMaterial(), material: () => new THREE.MeshBasicNodeMaterial(), u: { px: uniform(.001), lamps: uniform(1), time: uniform(0) } }
  w.start({ scene, air, sound: n => heard.push(n), reduce: false })
  const eyeAt = (f, back) => ({ x: f.x, y: base(f.x, f.z) + f.y + .4, z: f.z + back, yaw: 0, pitch: Math.atan2(-.4, back), fov: 68 })
  test('a picture of each, from near only, and the achievement once', () => {
    expect(w.shoot(eyeAt(FAULTS[0], 60))).toBe(false); expect(K.faults).toEqual([])
    for (const f of FAULTS) expect(w.shoot(eyeAt(f, 6))).toBe(true)
    expect(allFound(K)).toBe(true); expect(won.length).toBe(1); expect(saves).toBe(FAULTS.length); expect(w.shoot(eyeAt(FAULTS[0], 6))).toBe(true); expect(won.length).toBe(1); expect(said.length).toBe(FAULTS.length + 1); expect(said.every(l => l[0] === '')).toBe(true)
  })
  test('the people: joints from near, one mesh from afar, nothing far off, and seen farther with the zoom', () => {
    const c = w.crew.find(q => q.does === 'grillar'), see = (d, fov) => { w.update(.05, 3, new THREE.Vector3(c.f.x, 2, c.f.z + d), { fov }); return !c.root.visible ? 'inget' : c.near.visible ? 'nara' : c.far.visible ? 'langt' : '?' }
    expect([see(5, 68), see(50, 68), see(120, 68), see(120, 20)]).toEqual(['nara', 'langt', 'inget', 'langt'])
    for (const q of w.crew) { let n = 0; q.far.geometry.attributes.position.array.forEach(v => { if (!Number.isFinite(v)) n++ }); expect(n).toBe(0) }
  })
  test('the one on the trampoline leaves it and comes back to it, and is heard as he lands', () => {
    const c = w.crew.find(q => q.does === 'hoppar'), at = new THREE.Vector3(c.f.x, 2, c.f.z + 6), ys = []; heard.length = 0
    for (let t = 0; t < BOUNCE * 3; t += 1 / 60) { w.update(1 / 60, t, at, { fov: 68 }); ys.push(c.root.position.y - c.y) }
    expect(Math.min(...ys)).toBeGreaterThan(-.01); expect(Math.max(...ys)).toBeGreaterThan(HIGH * .95); expect(heard.filter(n => n === 'bump').length).toBeGreaterThanOrEqual(2)
  })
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
    const f = faultOf('grill'), y = lift(f.x, f.z) + hill(f.x, f.z), moved = (dx, dz) => { const o = { x: f.x + dx, z: f.z + dz }; env.push(o.x, o.z, y, o); return Math.hypot(o.x - f.x - dx, o.z - f.z - dz) }
    for (const [x, z] of [[.1, 0], [BOTTLE.x + .02, BOTTLE.z], [CRATE.x, CRATE.z + .05], [-.88, 0]]) expect(moved(x, z)).toBeGreaterThan(.1)
    for (const [x, z] of [[0, 1.6], [0, -2], [-2, .5]]) expect(moved(x, z)).toBeLessThan(.01)
  })
})
