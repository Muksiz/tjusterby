// The four additional refinery minigames: Backprovet, Rörhoppet, Lunchbiljard and Truckkörkortet.
// Tests pure rules (story/sidegames.js), refinery geometry & reachability (world/oil/oilside2.js),
// and full headless playthroughs through createSideWorld (story/sideworld.js + sideworld2.js).
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { uniform } from 'three/tsl'
import { activitiesOf } from '../src/story/activities.js'
import { freshSide, restoreSide, sideOf } from '../src/story/side.js'
import { BACKERS, CONE_PENALTY, FORK_TIMES, PARKOUR_TIMES, POOL_BALLS, POOL_SCORES, backTable, createBackprov, createForklift, createParkour, createPool, forkTable, parkourTable, poolTable } from '../src/story/sidegames.js'
import { createSideWorld } from '../src/story/sideworld.js'
import { freshStory } from '../src/story/state.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { KINDS, createRides } from '../src/world/oil/oildrive.js'
import { ground } from '../src/world/oil/oilground.js'
import { straight } from '../src/world/oil/oilhaul.js'
import { buildPlan, indoorsAt } from '../src/world/oil/oilplan.js'
import { BACK_BAY, BACK_CONES, BACK_LOT, BACK_START, FORK_BAYS, FORK_HOME, FORK_PALLETS, HURDLES, PARKOUR, POOL_TABLE, parkourY } from '../src/world/oil/oilside2.js'
import { STORY_RACK } from '../src/world/oil/oilstory.js'
import { createTrucks } from '../src/world/oil/oiltrucks.js'
import { createClimber, createEnv, stepClimber } from '../src/world/oil/oilwalk.js'

const { site } = buildPlan({ story: true })
const env = createEnv(site, cultGround)

describe('state and activities', () => {
  test('all eight refinery minigames persist, sanitize and register in activities', () => {
    const K = { ...freshSide(), back: 41.2, parkour: 52.8, pool: 6, fork: 48.5 }
    expect(restoreSide(JSON.parse(JSON.stringify(K)))).toEqual(K)
    expect(restoreSide({ back: -1, parkour: 'bad', pool: NaN, fork: Infinity })).toEqual(freshSide())

    const all = sideOf({ ...K, race: 90, ride: 29, clean: true, bowl: 60, tune: true })
    expect(all).toHaveLength(8)
    expect(all.every(g => g.met && g.done && g.title)).toBe(true)

    const S = freshStory(), acts = activitiesOf('raffinaderi', S)
    for (const id of ['backprov', 'rorhopp', 'biljard', 'truckprov']) {
      const a = acts.find(q => q.id === id)
      expect(a).toBeDefined()
      expect(a.kind).toBe('game')
      expect(a.done).toBe(false)
      expect(Number.isFinite(a.at.x + a.at.z)).toBe(true)
    }
  })

  test('leaderboards rank player scores in the right direction', () => {
    expect(backTable(BACKERS[0].time - 1)[0].you).toBe(true)
    expect(parkourTable(PARKOUR_TIMES[0].time - 1)[0].you).toBe(true)
    expect(poolTable(POOL_SCORES[0].shots - 1)[0].you).toBe(true)
    expect(forkTable(FORK_TIMES[0].time - 1)[0].you).toBe(true)
  })
})

describe('Backprovet', () => {
  function makeTruck(x, z, h, v = 0) {
    const q = { kind: 'truck', K: KINDS.truck, x, z, h, v, th: h, tx: x, tz: z }
    straight(q, KINDS.truck.H)
    return q
  }

  test('starts at the start circle, penalizes clipped cones, and finishes when backed straight into the bay', () => {
    const events = []
    const B = createBackprov((w, a, b) => events.push([w, a, b]))
    const truck = makeTruck(BACK_START.x, BACK_START.z, Math.PI, 2)
    B.step(.1, truck, truck)
    expect(B.on).toBe(true)
    expect(events[0][0]).toBe('start')

    // Clip the first cone on the left bay edge
    const c0 = BACK_CONES[0]
    Object.assign(truck, makeTruck(c0.x, c0.z, Math.PI / 2, -.8))
    B.step(.1, truck, truck)
    expect(B.hits).toBeGreaterThanOrEqual(1)
    expect(events.some(e => e[0] === 'kona')).toBe(true)
    const hitsBefore = B.hits

    // Align cab and trailer cleanly inside BACK_BAY facing north (+PI/2) and stop for 0.6s
    Object.assign(truck, makeTruck(BACK_BAY.x, BACK_BAY.z0 + 4.5, BACK_BAY.targetH, 0))
    for (let k = 0; k < 40 && B.on; k++) B.step(1 / 60, truck, truck)
    expect(B.on).toBe(false)
    const done = events.at(-1)
    expect(done[0]).toBe('klar')
    expect(done[2]).toBe(hitsBefore)
    expect(done[1]).toBeGreaterThan(hitsBefore * CONE_PENALTY)

    // Starting again resets all knocked cones back upright
    Object.assign(truck, makeTruck(BACK_START.x, BACK_START.z, Math.PI, 2))
    B.step(.1, truck, truck)
    expect(B.on).toBe(true)
    expect(B.hits).toBe(0)
    expect(B.cones.every(c => !c.down && c.tip === 0)).toBe(true)
  })

  test('cancels cleanly when leaving the truck or driving far from the bay', () => {
    const events = []
    const B = createBackprov(w => events.push(w))
    const truck = makeTruck(BACK_START.x, BACK_START.z, Math.PI, 2)
    B.step(.1, truck, truck)
    for (let k = 0; k < 90 && B.on; k++) B.step(.1, null, { x: BACK_BAY.x, z: BACK_BAY.z0 })
    expect(B.on).toBe(false)
    expect(events.at(-1)).toBe('av')

    B.start()
    B.step(.1, truck, { x: BACK_BAY.x + 120, z: BACK_BAY.z0 })
    expect(B.on).toBe(false)
    expect(events.at(-1)).toBe('borta')
  })

  test('reserving BACK_LOT keeps AI tankers out of the reversing bay', () => {
    const tr = createTrucks({ reserve: [BACK_LOT], count: 6 })
    const lot21Route = tr.routes.lots[BACK_LOT]
    for (const q of tr.list) expect(q.route).not.toBe(lot21Route)
    // Verify a real drivable truck exists in the truck park right next to Backprovet
    const rides = createRides({ env, indoors: indoorsAt, racks: [STORY_RACK] })
    expect(rides.list.some(r => r.kind === 'truck' && Math.hypot(r.x - BACK_START.x, r.z - BACK_START.z) < 40)).toBe(true)
  })
})

describe('Rörhoppet', () => {
  test('starts at Gate 0, finishes after all gates, and cancels if the player drops to the ground', () => {
    const events = []
    const P = createParkour((w, t) => events.push([w, t]))
    const startPos = { x: PARKOUR[0].x, y: parkourY(PARKOUR[0]), z: PARKOUR[0].z }
    P.step(.1, startPos, false)
    expect(P.on).toBe(true)
    expect(P.next).toBe(1)

    // Drop to ground -> cancels immediately
    P.step(.1, { x: PARKOUR[1].x, y: ground(PARKOUR[1].x, PARKOUR[1].z) + .2, z: PARKOUR[1].z }, false)
    expect(P.on).toBe(false)
    expect(events.at(-1)[0]).toBe('fall')

    // Run through every gate cleanly in sequence
    P.step(.1, startPos, false)
    for (let i = 1; i < PARKOUR.length; i++) {
      P.step(2.5, { x: PARKOUR[i].x, y: parkourY(PARKOUR[i]), z: PARKOUR[i].z }, false)
    }
    expect(P.on).toBe(false)
    expect(events.at(-1)[0]).toBe('mal')
    expect(events.at(-1)[1]).toBeCloseTo((PARKOUR.length - 1) * 2.5, 4)
  })

  test('every hurdle on the pipe rack can be cleared by jumping or crouch-jumping', () => {
    for (const h of HURDLES) {
      const y = parkourY(h)
      const alongZ = h.axis === 'x'
      // Start 2.4 m before the hurdle, run + jump (and crouch in mid-air for tall hurdles)
      const sx = alongZ ? h.x : h.x - 2.4, sz = alongZ ? h.z + 2.4 : h.z
      const yaw = alongZ ? 0 : -Math.PI / 2 // 0 = north (-z), -PI/2 = east (+x)
      const me = createClimber({ x: sx, y, z: sz, yaw })
      for (let k = 0; k < 140; k++) {
        const dist = alongZ ? me.z - h.z : h.x - me.x
        const jump = dist < 1.35 && dist > -.4
        const crouch = h.h > .85 && me.legs.up
        stepClimber(me, { f: 1, s: 0, run: true, jump, crouch }, 1 / 60, env)
      }
      const past = alongZ ? h.z - me.z : me.x - h.x
      expect([h.x, h.z, h.h, past > .8]).toEqual([h.x, h.z, h.h, true])
      expect(me.y).toBeGreaterThan(ground(me.x, me.z) + 5)
    }
  })
})

describe('Lunchbiljard', () => {
  test('racks 7 balls, breaks cleanly, and gives deterministic results across 30, 60 and 144 fps', () => {
    const snapshots = []
    for (const fps of [30, 60, 144]) {
      const events = []
      const G = createPool(w => events.push(w))
      G.start()
      expect(G.balls).toHaveLength(POOL_BALLS)
      expect(G.left).toBe(6)
      G.steer(1.3, .04)
      G.shoot()
      for (let k = 0; k < fps * 14 && G.phase === 'rullar'; k++) G.step(1 / fps)
      expect(G.phase).toBe('sikta')
      expect(events).toContain('kula')
      snapshots.push(G.balls.map(b => [Math.round(b.x * 1e3), Math.round(b.z * 1e3), b.down]))
    }
    expect(snapshots[0]).toEqual(snapshots[1])
    expect(snapshots[1]).toEqual(snapshots[2])
  })

  test('scratching adds a penalty stroke and respawns the cue ball cleanly', () => {
    const events = []
    const G = createPool(w => events.push(w))
    G.start()
    // Aim straight into the top-right corner pocket
    const [px, pz] = POOL_TABLE.pockets[1]
    const cue = G.balls[0]
    cue.x = px - .18; cue.z = pz + .18
    G.aim = Math.atan2(pz - cue.z, px - cue.x)
    G.power = .6
    G.shoot()
    for (let k = 0; k < 600 && G.phase === 'rullar'; k++) G.step(1 / 60)
    expect(events).toContain('vit')
    expect(G.shots).toBe(2) // 1 stroke + 1 scratch penalty
    expect(G.balls[0].down).toBe(false)
    expect(G.phase).toBe('sikta')
  })

  test('clearing all 6 object balls finishes and emits klar with total shots', () => {
    let finished = 0
    const G = createPool((w, s) => { if (w === 'klar') finished = s })
    G.start()
    // Sink balls 1..5 first, then line up ball 6 straight into a corner pocket
    for (let i = 1; i < 6; i++) G.balls[i].down = true
    const [px, pz] = POOL_TABLE.pockets[0]
    G.balls[6].x = px + .14; G.balls[6].z = pz + .14
    G.balls[0].x = px + .34; G.balls[0].z = pz + .34
    G.aim = Math.atan2(pz - G.balls[0].z, px - G.balls[0].x)
    G.power = .55
    G.shoot()
    for (let k = 0; k < 900 && G.playing; k++) G.step(1 / 60)
    expect(G.playing).toBe(false)
    expect(G.left).toBe(0)
    expect(finished).toBe(1)
  })
})

describe('Truckkörkortet', () => {
  test('forklift starts clear of walls, lifts forks, delivers all 3 pallets to matching bays, and handles wrong drops', () => {
    // Verify home position and all pallets & bays are clear of static walls in Utrustningsförrådet
    const o = { x: 0, z: 0 }
    for (const p of [FORK_HOME, ...FORK_PALLETS, ...FORK_BAYS]) {
      env.pushWide(p.x, p.z, FORK_HOME.floor + .2, FORK_HOME.floor + 2.2, o, .75)
      expect(Math.hypot(o.x - p.x, o.z - p.z)).toBeLessThan(.05)
    }

    const events = []
    const F = createForklift((w, a, b) => events.push([w, a, b]))
    F.start()
    expect(F.on).toBe(true)

    // Manual fork elevation (stepped at 0.1 s since forklift clamps dt to 0.1 s)
    for (let k = 0; k < 5; k++) F.step(.1, { f: 0, s: 0, jump: true, crouch: false })
    expect(F.forkY).toBeGreaterThan(.35)
    for (let k = 0; k < 5; k++) F.step(.1, { f: 0, s: 0, jump: false, crouch: true })
    expect(F.forkY).toBeLessThan(.2)

    // Deliver each pallet cleanly (testing one misplaced drop first so we prove no stuck state)
    const pushEnv = (x, z, r, out) => env.pushWide(x, z, FORK_HOME.floor + .2, FORK_HOME.floor + 2.2, out, r)
    for (let i = 0; i < FORK_PALLETS.length; i++) {
      const p = F.pallets[i], bay = FORK_BAYS[i]
      // Position forklift directly in front of pallet i
      F.x = p.x + 1.5; F.z = p.z; F.h = Math.PI
      expect(F.toggle()).toBe(true)
      expect(F.carried).toBe(i)
      // Step once so pallet follows forks
      F.step(.1, { f: 1, s: 0 }, pushEnv)
      expect(F.pallets[i].y).toBeGreaterThan(.05)
      if (i === 0) {
        // Drop pallet 0 away from its bay -> stays loose, can be picked up again
        expect(F.toggle()).toBe(true)
        expect(F.carried).toBe(-1)
        expect(F.pallets[0].done).toBe(false)
        F.x = F.pallets[0].x + 1.5; F.z = F.pallets[0].z; F.h = Math.PI
        expect(F.toggle()).toBe(true)
        expect(F.carried).toBe(0)
      }
      // Position forklift so forks hold pallet directly over matching bay
      F.x = bay.x + 1.65; F.z = bay.z; F.h = Math.PI
      F.step(.05, { f: 0, s: 0 }, pushEnv)
      expect(F.toggle()).toBe(true)
      expect(F.pallets[i].done).toBe(true)
    }
    expect(F.on).toBe(false)
    expect(F.delivered).toBe(3)
    expect(events.at(-1)[0]).toBe('klar')
  })
})

describe('played in sideworld', () => {
  test('all four new spots work end-to-end through createSideWorld with clean quit and zero speaker names', () => {
    const said = [], heard = [], meters = []
    const K = freshSide()
    const me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, legs: {}, on: null, stride: 0 }
    const cam = new THREE.PerspectiveCamera(68, 1.6, .05, 900), eyes = new THREE.Vector3(), view = { pitch: 0, yaw: 0, roll: 0 }
    const mat = new THREE.MeshBasicMaterial()
    const w = createSideWorld(K, {
      line: l => said.push(l), paper() {}, meter: m => meters.push(m), save() {}, dust() {},
      topped: () => true, full: () => false, taken: () => false,
    })
    w.start({ scene: new THREE.Scene(), air: { u: { px: uniform(.001) }, solid: mat, glow: mat, material: () => new THREE.MeshBasicNodeMaterial() }, site, env, reduce: false, sound: (...a) => heard.push(a[0]) })
    let t = 0
    const go = (secs, input = { f: 0, s: 0 }) => {
      for (let k = 0; k < secs * 60; k++) {
        t += 1 / 60
        w.control(1 / 60, input, eyes, view)
        cam.position.copy(eyes)
        w.update(1 / 60, t, eyes, cam, me, null, null)
      }
    }
    const spot = id => site.spots.find(s => s.id === id)
    const stand = s => { me.x = s.x; me.z = s.z; me.y = s.y; eyes.set(me.x, me.y + 1.66, me.z) }
    go(.05)

    // Backprovet sign spot
    stand(spot('backprov'))
    expect(w.use(spot('backprov'))).toBe(true)

    // Rörhoppet start spot -> fall to ground cancels
    stand(spot('rorhopp'))
    expect(w.use(spot('rorhopp'))).toBe(true)
    go(.1)
    expect(meters.at(-1)?.text).toContain('portar kvar')
    me.y = ground(me.x, me.z)
    go(.1)
    expect(meters.at(-1)).toBe(null)

    // Lunchbiljard start -> aim -> shoot -> quit
    stand(spot('biljard'))
    expect(w.use(spot('biljard'))).toBe(true)
    expect(w.busy?.prompt).toContain('Stöt')
    go(.4, { f: 0, s: .5 })
    w.press()
    go(.4)
    expect(heard).toContain('poolHit')
    expect(w.quit()).toBe(true)
    expect(w.busy).toBe(null)

    // Truckkörkortet start -> drive -> horn/lift -> quit
    stand(spot('truckprov'))
    expect(w.use(spot('truckprov'))).toBe(true)
    expect(w.busy?.prompt).toContain('WASD')
    go(.5, { f: 1, s: 0, jump: true })
    expect(heard).toContain('forklift')
    expect(w.quit()).toBe(true)
    expect(w.busy).toBe(null)
    expect(Math.abs(me.y - FORK_HOME.floor)).toBeLessThan(.05)

    // Nobody without a voice gets a speaker name
    expect(said.length).toBeGreaterThan(0)
    expect(said.every(l => l[0] === '')).toBe(true)
    w.dispose()
  })
})
