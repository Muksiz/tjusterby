// Solid vehicle collisions, speed-scaled impact response, damage, and GTA-style slow-motion crash camera (issue #347).
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe } from 'bun:test'
import { readFileSync } from 'node:fs'
import * as THREE from 'three/webgpu'
import {
  WALKER, CRASH, KMH, solidGrid, createSurface, createWalker, walkStep, freeSpot, exitSpot,
  createCar, driveStep, createCrashCam, crashCamStep,
} from '../src/world/walk.js'
import { damageCar, resetCarDamage } from '../src/assets/vehicles/playercar.js'
import { createDebris } from '../src/world/debris.js'
import { createCrashSound, parseCrashBank } from '../src/audio/crashsound.js'
import crashLayout from '../src/audio/crashbank.json'

const flat = () => 0
const DT = 1 / 60
const run = (n, f) => { for (let i = 0; i < n; i++) f(i) }

const envOf = ({ solids = [], vehicles = null, parkedCar = null, onVehicleHit = null, ground = flat, bounds = { x0: -500, z0: -500, x1: 500, z1: 500 } } = {}) => ({
  solids: solidGrid(solids),
  surface: createSurface({ ground, roads: [] }),
  water: () => false,
  bounds,
  vehicles,
  parkedCar,
  onVehicleHit,
})

const makeVeh = (x, z, { y = 0, h = 0, half = 2.07, hw = .855, v = 0, mass = 1, kind = 'car', ref = null } = {}) => ({
  x, y, z, hx: Math.cos(h), hz: -Math.sin(h), half, hw, vx: Math.cos(h) * v, vz: -Math.sin(h) * v, mass, kind, ref,
})

describe('1. solid vehicle collisions', () => {
  test('walker cannot walk through a traffic car or their own parked car', () => {
    const parked = makeVeh(0, -6, { half: 2.3, hw: .95 })
    const env = envOf({ vehicles: [makeVeh(0, -14)], parkedCar: parked })
    const me = createWalker(0, 0, 0, 0) // faces -z
    run(240, () => walkStep(me, { f: 1, s: 0 }, DT, env))
    expect(me.z).toBeGreaterThanOrEqual(-6 + .95 + WALKER.r - .05)
    expect(me.blocked).toBe(true)
  })

  test('standing walker is nudged aside when a vehicle moves into them', () => {
    const moving = makeVeh(-4, 0, { v: 6 })
    const env = envOf({ vehicles: [moving] })
    const me = createWalker(0, 0, 0, 0)
    run(60, () => {
      moving.x += 6 * DT
      walkStep(me, { f: 0, s: 0 }, DT, env)
    })
    const dx = me.x - moving.x, dz = me.z - moving.z
    expect(Math.abs(dx) > moving.half || Math.abs(dz) > moving.hw).toBe(true)
  })

  test('vehicles on an overpass do not block a walker or car underneath', () => {
    const overpassCar = makeVeh(10, 0, { y: 10 })
    const env = envOf({ vehicles: [overpassCar] })
    const car = createCar(0, 0, 0, 0)
    car.v = 10
    run(120, () => driveStep(car, { f: 1, s: 0 }, DT, env))
    expect(car.x).toBeGreaterThan(20)
    expect(car.damage.total).toBe(0)
  })

  test('driveable car cannot drive through a stationary traffic car', () => {
    const traffic = makeVeh(10, 0)
    const env = envOf({ vehicles: [traffic] })
    const car = createCar(0, 0, 0, 0)
    car.v = 6 // ~29 km/h
    let hit = false
    run(120, () => { hit = driveStep(car, { f: 0, s: 0 }, DT, env) || hit })
    expect(hit).toBe(true)
    expect(car.x).toBeLessThan(10 - traffic.half)
  })

  test('freeSpot and exitSpot avoid overlapping vehicles', () => {
    const blocking = makeVeh(0, -1.8, { half: 2.2, hw: .95 })
    const env = envOf({ vehicles: [blocking] })
    const p = freeSpot(env, 0, -1.8, WALKER.r)
    expect(Math.hypot(p.x - blocking.x, p.z - blocking.z)).toBeGreaterThan(.9)
    const car = createCar(0, 0, 0, 0)
    const ex = exitSpot(car, env)
    // Left side (-1.8) is occupied by blocking car, so exit picks the right side (+1.8)
    expect(ex.z).toBeGreaterThan(0)
  })
})

describe('2. speed-scaled impact response', () => {
  test('faster impact produces stronger impulse, suspension jolt, and impact severity', () => {
    const hitAt = kmh => {
      const env = envOf({ vehicles: [makeVeh(8, 0)] })
      const car = createCar(0, 0, 0, 0)
      car.v = kmh / KMH
      let peak = null, maxVp = 0, maxVy = 0
      run(120, () => {
        driveStep(car, { f: 0, s: 0 }, DT, env)
        if (car.impact && (!peak || car.impact.speed > peak.speed)) peak = { ...car.impact }
        maxVp = Math.max(maxVp, Math.abs(car.vp))
        maxVy = Math.max(maxVy, Math.abs(car.vy))
      })
      return { peak, maxVp, maxVy, vAfter: car.v }
    }
    const slow = hitAt(20), fast = hitAt(60)
    expect(slow.peak).not.toBeNull()
    expect(fast.peak).not.toBeNull()
    expect(fast.peak.speed).toBeGreaterThan(slow.peak.speed * 2)
    expect(fast.peak.severity).toBeGreaterThan(slow.peak.severity)
    expect(fast.maxVp).toBeGreaterThan(slow.maxVp)
    expect(fast.maxVy).toBeGreaterThan(slow.maxVy)
  })

  test('head-on collision with oncoming car sums relative speeds and notifies onVehicleHit', () => {
    const hits = []
    const oncoming = makeVeh(18, 0, { h: Math.PI, v: 45 / KMH, ref: { id: 'oncoming' } })
    const env = envOf({
      vehicles: [oncoming],
      onVehicleHit: (obs, nx, nz, kmh) => hits.push({ ref: obs.ref, nx, nz, kmh }),
    })
    const car = createCar(0, 0, 0, 0)
    car.v = 45 / KMH
    let peak = null
    run(90, () => {
      oncoming.x += oncoming.vx * DT
      driveStep(car, { f: 0, s: 0 }, DT, env)
      if (car.impact && (!peak || car.impact.speed > peak.speed)) peak = { ...car.impact }
    })
    expect(peak).not.toBeNull()
    expect(peak.speed).toBeGreaterThan(75)
    expect(car.crashed).toBe(true)
    expect(hits.length).toBeGreaterThan(0)
    expect(hits[0].ref.id).toBe('oncoming')
  })

  test('off-center glancing hit induces spin and lateral knockback', () => {
    const env = envOf({ vehicles: [makeVeh(14, 1.4)] })
    const car = createCar(0, 0, 0, 0)
    car.v = 50 / KMH
    let maxYaw = 0, maxImp = 0
    run(90, () => {
      driveStep(car, { f: 0, s: 0 }, DT, env)
      maxYaw = Math.max(maxYaw, Math.abs(car.yawRate))
      maxImp = Math.max(maxImp, Math.hypot(car.impVx, car.impVz))
    })
    expect(maxYaw).toBeGreaterThan(.15)
    expect(maxImp).toBeGreaterThan(.5)
  })

  test('heavy truck imparts a stronger bounce than a regular car', () => {
    const runHit = mass => {
      const env = envOf({ vehicles: [makeVeh(14, 0, { mass, kind: mass > 3 ? 'mover' : 'car' })] })
      const car = createCar(0, 0, 0, 0)
      car.v = 40 / KMH
      let vAfter = 0
      for (let i = 0; i < 120; i++) {
        driveStep(car, { f: 0, s: 0 }, DT, env)
        if (car.impact) { vAfter = car.v; break }
      }
      return vAfter
    }
    const afterCar = runHit(1), afterTruck = runHit(4.5)
    // Hitting the heavy truck slows/rebounds the player car more than hitting a light car
    expect(afterTruck).toBeLessThan(afterCar)
  })
})

describe('3. damage accumulation and fatal crashes', () => {
  test('very low-speed bump causes no structural damage', () => {
    const env = envOf({ solids: [{ x: 10, z: 0, w: 2, d: 20, a: 0 }] })
    const car = createCar(0, 0, 0, 0)
    car.v = (CRASH.minKmh - 4) / KMH
    run(120, () => driveStep(car, { f: 0, s: 0 }, DT, env))
    expect(car.damage.total).toBe(0)
    expect(car.crashed).toBe(false)
  })

  test('moderate collision damages the impacted zone without totaling the car', () => {
    const env = envOf({ vehicles: [makeVeh(12, 0)] })
    const car = createCar(0, 0, 0, 0)
    car.v = 35 / KMH
    run(90, () => driveStep(car, { f: 0, s: 0 }, DT, env))
    expect(car.damage.front).toBeGreaterThan(0)
    expect(car.damage.total).toBeGreaterThan(0)
    expect(car.damage.total).toBeLessThan(1)
    expect(car.crashed).toBe(false)
  })

  test('high-speed impact totals the car and disables player throttle', () => {
    const env = envOf({ solids: [{ x: 15, z: 0, w: 4, d: 20, a: 0 }] })
    const car = createCar(0, 0, 0, 0)
    car.v = 90 / KMH
    let fatalSeen = false, maxAir = 0, bounced = false
    run(120, () => {
      driveStep(car, { f: 1, s: 0 }, DT, env)
      if (car.impact?.fatal) fatalSeen = true
      maxAir = Math.max(maxAir, car.airY)
      if (car.bounced) bounced = true
    })
    expect(fatalSeen).toBe(true)
    expect(car.crashed).toBe(true)
    expect(car.damage.total).toBe(1)
    expect(maxAir).toBeGreaterThan(.15)
    expect(bounced).toBe(true)
    // Holding gas after crash must not accelerate the car forward again
    run(180, () => driveStep(car, { f: 1, s: 0 }, DT, env))
    expect(Math.abs(car.v)).toBeLessThan(.5)
  })

  test('M5 3D mesh deforms on damageCar and restores cleanly on resetCarDamage', () => {
    const geo = new THREE.BoxGeometry(5, 1.1, 1.9, 10, 4, 6)
    geo.translate(0, .7, 0)
    const count = geo.attributes.position.count
    const cols = new Float32Array(count * 3).fill(.8)
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    const paint = new THREE.Mesh(geo)
    const wheels = [[1.6, .36, .835], [1.6, .36, -.835], [-1.4, .36, .835], [-1.4, .36, -.835]].map(([x, y, z]) => {
      const g = new THREE.Group(); g.position.set(x, y, z); return g
    })
    const m5 = new THREE.Group()
    m5.userData = { damageMeshes: [paint], wheels, halfLen: 2.55, roofY: 1.24, damaged: false, brokenFront: false, brokenRear: false }

    const beforePos = new Float32Array(paint.geometry.attributes.position.array)
    damageCar(m5, { lx: 2.1, lz: .2, severity: .85 }, { front: .9, rear: 0, left: 0, right: 0, total: .9 })
    expect(m5.userData.damaged).toBe(true)
    expect(m5.userData.brokenFront).toBe(true)
    let movedVerts = 0
    const afterPos = paint.geometry.attributes.position.array
    for (let i = 0; i < beforePos.length; i++) if (Math.abs(afterPos[i] - beforePos[i]) > 1e-4) movedVerts++
    expect(movedVerts).toBeGreaterThan(20)
    const skewed = m5.userData.wheels.some(w => Math.abs(w.rotation.x) > .01)
    expect(skewed).toBe(true)

    resetCarDamage(m5)
    expect(m5.userData.damaged).toBe(false)
    expect(m5.userData.brokenFront).toBe(false)
    for (let i = 0; i < beforePos.length; i++) expect(paint.geometry.attributes.position.array[i]).toBeCloseTo(beforePos[i], 6)
    for (const w of m5.userData.wheels) { expect(w.rotation.x).toBe(0); expect(w.rotation.z).toBe(0) }
  })
})

describe('4. GTA-style slow-motion crash camera', () => {
  test('dilates time, orbits around the damaged exterior, stays clear of walls, and finishes cleanly', () => {
    const env = envOf({ solids: [{ x: 10, z: 0, w: 4, d: 20, a: 0 }] })
    const car = createCar(5, 0, 0, 0)
    car.crashed = true
    const cam = createCrashCam(car, { lx: 1.4, lz: .2, zone: 'front', severity: .9 }, false)
    // Starts in brief Burnout-style hitstop before transitioning to slow motion
    expect(cam.timeScale).toBeLessThan(CRASH.slowMo)
    expect(cam.done).toBe(false)
    const startAngle = cam.angle, startFov = cam.fov
    crashCamStep(cam, car, DT, env, false)
    const startDist = Math.hypot(cam.x - car.x, cam.z - car.z)
    expect(env.solids.hit(cam.x, cam.z, .25)).toBe(false)
    expect(cam.y).toBeGreaterThan(.4)

    // Step past hitstop into slow motion
    run(6, () => crashCamStep(cam, car, DT, env, false))
    expect(cam.timeScale).toBeGreaterThanOrEqual(CRASH.slowMo)
    expect(cam.timeScale).toBeLessThan(.4)

    // Step halfway through
    run(Math.round(CRASH.duration * .5 / DT), () => crashCamStep(cam, car, DT, env, false))
    expect(cam.done).toBe(false)
    expect(Math.abs(cam.angle - startAngle)).toBeGreaterThan(.3)
    expect(cam.fov).toBeGreaterThan(startFov)
    expect(Math.abs(cam.roll)).toBeGreaterThan(0)
    expect(cam.shake).toBe(0) // initial shake has settled

    // Finish the sequence
    run(Math.round(CRASH.duration * .6 / DT), () => crashCamStep(cam, car, DT, env, false))
    expect(cam.done).toBe(true)
    const endDist = Math.hypot(cam.x - car.x, cam.z - car.z)
    expect(endDist).toBeGreaterThan(startDist * .9)
  })

  test('reduced motion disables shake and roll and completes faster', () => {
    const env = envOf()
    const car = createCar(0, 0, 0, 0)
    const cam = createCrashCam(car, { lx: 1.4, lz: 0, zone: 'front', severity: .9 }, true)
    expect(cam.dur).toBeLessThan(CRASH.duration)
    crashCamStep(cam, car, .5, env, true)
    expect(cam.shake).toBe(0)
    expect(cam.roll).toBe(0)
  })
})

test('later axle queries cannot replace the struck vehicle in a pooled result', () => {
  const cars = [makeVeh(4.5, -1.5, { ref: 'front' }), makeVeh(-3, 1, { ref: 'rear', v: 3, mass: 4 })]
  const pool = [{}, {}]
  function pooled(x, z, y, r, out) {
    for (const c of cars) {
      const reach = r + c.half + 1.5
      if (Math.abs(c.x - x) <= reach && Math.abs(c.z - z) <= reach) out.push(Object.assign(pool[out.length], c))
    }
  }
  function simulate(vehicles) {
    const car = createCar(0, 0, 0), hits = []
    const env = envOf({ vehicles, onVehicleHit: obs => hits.push(obs.ref) })
    car.v = 8
    run(2, () => driveStep(car, { f: 0, s: 0 }, DT, env))
    return { hits, impact: car.impact, damage: car.damage.total }
  }
  const expected = simulate(cars)
  expect(expected.impact.ref).toBe('front')
  expect(expected.damage).toBeGreaterThan(0)
  expect(simulate(pooled)).toEqual(expected)
})

test('the crash camera stays on the clear side of a wall closer than 35% of its orbit', () => {
  const env = envOf({ solids: [{ x: 10, z: 0, w: 4, d: 20, a: 0 }] })
  const car = createCar(5.7, 0, 0)
  for (const reduce of [false, true]) {
    const cam = createCrashCam(car, { zone: 'front', lx: 1.4, lz: 0 }, reduce)
    while (!cam.done) {
      crashCamStep(cam, car, DT, env, reduce)
      expect(cam.x).toBeLessThan(8)
      expect(env.solids.hit(cam.x, cam.z, .25)).toBe(false)
    }
  }
})

describe('5. brutal rollover physics, all-vehicle deformation, and real crash audio bank', () => {
  test('high-speed fatal wreck tumbles past 45 degrees and records ground-slam bounce severity', () => {
    const env = envOf({ solids: [{ x: 16, z: 0, w: 4, d: 20, a: 0 }] })
    const car = createCar(0, 0, 0, 0, 'supra')
    car.v = 140 / KMH
    let maxRoll = 0, maxBounceSev = 0
    run(240, () => {
      driveStep(car, { f: 1, s: 0 }, DT, env)
      maxRoll = Math.max(maxRoll, Math.abs(car.rollOff))
      maxBounceSev = Math.max(maxBounceSev, car.bounceSev)
    })
    expect(car.crashed).toBe(true)
    expect(maxRoll).toBeGreaterThan(.85)
    expect(maxBounceSev).toBeGreaterThan(.2)
  })

  test('Näste van and truck cab deform on impact, restore cleanly, and spawn debris palettes', async () => {
    const { RIDES } = await import('../src/assets/vehicles/nasterides.js')
    const scene = new THREE.Scene(), debris = createDebris(scene)
    for (const kind of ['van', 'truck']) {
      const m = RIDES[kind]()
      const mesh0 = m.userData.damageMeshes[0]
      expect(mesh0).toBeTruthy()
      const before = new Float32Array(mesh0.geometry.attributes.position.array)
      damageCar(m, { lx: 2.2, lz: .2, severity: .95, fatal: true }, { front: 1, rear: 0, left: 0, right: 0, total: 1 })
      let moved = 0
      const after = mesh0.geometry.attributes.position.array
      for (let i = 0; i < before.length; i++) if (Math.abs(after[i] - before[i]) > 1e-4) moved++
      expect(moved, kind).toBeGreaterThan(20)
      resetCarDamage(m)
      expect(m.userData.damaged, kind).toBe(false)
      for (let i = 0; i < before.length; i++) expect(mesh0.geometry.attributes.position.array[i]).toBeCloseTo(before[i], 5)
      debris.burst(0, 0, 0, 1, 0, 12, 12, kind)
    }
    debris.update(DT, flat)
    expect(scene.children[0].visible).toBe(true)
  })

  test('local crashes.wav fits crashbank.json with distinct, non-clipped clips starting on impact', () => {
    const bank = parseCrashBank(crashLayout)
    expect(bank.fatal.length).toBeGreaterThanOrEqual(4)
    expect(bank.bump.length).toBeGreaterThanOrEqual(4)
    const wav = readFileSync(new URL('../public/audio/crashes.wav', import.meta.url))
    expect(wav.readUInt32LE(24)).toBe(44100)
    const pcm = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2)
    expect(pcm.length).toBe(Math.round(bank.total * 44100))
    const distinct = new Set()
    for (const clip of [...bank.fatal, ...bank.bump]) {
      const s0 = Math.round(clip.start * 44100), len = Math.round(clip.duration * 44100)
      distinct.add(Bun.hash(pcm.subarray(s0, s0 + len)))
      let peak = 0, onsetPeak = 0
      for (let i = s0; i < s0 + len; i++) peak = Math.max(peak, Math.abs(pcm[i]))
      for (let i = s0; i < s0 + Math.round(.25 * 44100); i++) onsetPeak = Math.max(onsetPeak, Math.abs(pcm[i]))
      expect(peak).toBeGreaterThan(15000)
      expect(peak).toBeLessThan(32767)
      expect(onsetPeak).toBeGreaterThan(4000) // immediate impact, no dead lead-in
    }
    expect(distinct.size).toBe(bank.fatal.length + bank.bump.length)
  })

  test('crashsound preloads lazily, avoids consecutive repeats, and falls back before decode', async () => {
    const played = [], oscs = []
    let loads = 0
    const param = () => ({ value: 0, setValueAtTime(v) { this.value = v }, exponentialRampToValueAtTime() {} })
    const node = kind => ({
      kind, gain: param(), frequency: param(), playbackRate: param(),
      connect(to) { this.to = to; return to },
      start(...args) { (kind === 'osc' ? oscs : played).push({ node: this, args }) },
      stop() {},
    })
    const ctx = { currentTime: 1, createGain: () => node('gain'), createBiquadFilter: () => node('filter'), createBufferSource: () => node('src'), createOscillator: () => node('osc') }
    const cs = createCrashSound(() => ({ ctx, out: {} }), async () => { loads++; return 'crashes-buf' }, () => .5)
    expect(cs.play('fatal', 1)).toBe(false)
    expect(loads).toBe(1)
    await Promise.resolve()
    expect(cs.play('fatal', 1)).toBe(true)
    expect(cs.play('fatal', 1)).toBe(true)
    expect(played[0].args[1]).not.toBe(played[1].args[1])
    expect(oscs.length).toBe(2)
    expect(cs.play('bump', .3)).toBe(true)
    expect(cs.play('bump', .9)).toBe(true)
    expect(played[2].args[1]).not.toBe(played[3].args[1])
    expect(played[3].node.to.frequency.value).toBeGreaterThan(played[2].node.to.frequency.value)
  })
})
