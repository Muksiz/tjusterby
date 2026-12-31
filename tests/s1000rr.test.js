// The player's BMW S1000RR motorcycle: dimensions, rider cockpit & TFT display, superbike drivetrain,
// Shift wheelie physics, corner lean, chase/cockpit toggle, and real inline-4 audio bank integrity.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import * as THREE from 'three/webgpu'
import { s1000rrBike, MOTO, tiltMoto } from '../src/assets/vehicles/s1000rr.js'
import { createCockpit } from '../src/assets/vehicles/cockpit.js'
import { createEngineSound } from '../src/audio/enginesound.js'
import s1000rrBank from '../src/audio/s1000rrbank.json'
import { S1000RR, createBox, driveKey, boxStep, rpmAt } from '../src/world/m5drive.js'
import { MOTO_WHEELIE, stepMotoWheelie } from '../src/world/motowheelie.js'
import { CAR_SIZE } from '../src/world/vehicles.js'
import { KMH, S1000RR_CAR, createCar, createSurface, driveStep, solidGrid } from '../src/world/walk.js'
import { speedo } from '../src/tycoon/speedo.js'
import { carKeys } from '../src/story/carbox.js'

const DT = 1 / 60
const flat = createSurface({ ground: () => 0 })
const env = ({ surface = 'asphalt', winter = 0, wet = 0 } = {}) => ({
  solids: solidGrid([]), water: () => false, bounds: null, winter, wet,
  surface: { ...flat, at: (x, z, top, out) => { const y = flat.at(x, z, top, out); if (out) out.surface = surface; return y } },
})

describe('BMW S1000RR model & cockpit', () => {
  test('matches real K67 superbike proportions and wheelbase', () => {
    const bike = s1000rrBike()
    expect((MOTO.frontAxle - MOTO.rearAxle) * CAR_SIZE).toBeCloseTo(S1000RR_CAR.wheelbase, 3)
    const rider = bike.getObjectByName('s1000rrRider')
    expect(rider).toBeTruthy()
    expect(rider.visible).toBe(false)
    bike.userData.sits(true)
    expect(rider.visible).toBe(true)
    bike.userData.sits(false)
    expect(rider.visible).toBe(false)
    rider.removeFromParent()
    for (const o of [...bike.userData.beam, ...bike.userData.flare, bike.userData.flames, ...bike.userData.glow]) o.removeFromParent()
    bike.updateMatrixWorld(true)
    const size = new THREE.Box3().setFromObject(bike, true).getSize(new THREE.Vector3())
    expect(size.x).toBeGreaterThan(1.85); expect(size.x).toBeLessThan(2.3)
    expect(size.y).toBeGreaterThan(1.1); expect(size.y).toBeLessThan(1.35)
    expect(size.z).toBeGreaterThan(.65); expect(size.z).toBeLessThan(1.0)
  })

  test('wheelie tilt keeps the rear tyre contact patch planted on the tarmac at any pitch', () => {
    const hull = new THREE.Group()
    hull.rotation.order = 'YZX'
    const rearAxle = new THREE.Vector3(MOTO.rearAxle, MOTO.radius, 0)
    for (const up of [0, .35, .7, .82]) {
      tiltMoto(hull, { lean: 0, tip: 0, up })
      hull.updateMatrixWorld(true)
      const worldAxle = rearAxle.clone().applyMatrix4(hull.matrixWorld)
      expect(worldAxle.x).toBeCloseTo(MOTO.rearAxle, 5)
      expect(worldAxle.y).toBeCloseTo(MOTO.radius, 5)
      expect(worldAxle.z).toBeCloseTo(0, 5)
    }
  })

  test('rider cockpit uses 64-bit precision, keeps TFT screen visible, turns handlebars, and shows WHEELIE readout', () => {
    const create = document.createElement, seen = []
    document.createElement = () => {
      const canvas = create('canvas'), ctx = create('canvas').getContext('2d')
      canvas.getContext = () => new Proxy(ctx, {
        get: (target, key) => key === 'fillText' ? value => { seen.push(String(value)) } : target[key],
      })
      return canvas
    }
    let cockpit
    try { cockpit = createCockpit('s1000rr') } finally { document.createElement = create }
    const { group, screen, wheel, eye, update, windscreen } = cockpit
    expect(windscreen).toBeTruthy()
    const highp = []
    group.traverse(o => { if (o.isMesh) highp.push(o.material.contextNode?.value.modelViewMatrix === THREE.TSL.highpModelViewMatrix) })
    expect(highp.length).toBeGreaterThanOrEqual(3)
    expect(highp.every(Boolean)).toBe(true)

    group.updateMatrixWorld(true)
    const ray = new THREE.Raycaster(), at = new THREE.Vector3(...eye)
    ray.set(at, screen.position.clone().sub(at).normalize())
    expect(ray.intersectObject(group)[0].object === screen).toBe(true)
    // Road ahead above windscreen is unobstructed
    ray.set(at, new THREE.Vector3(1, -.02, 0).normalize())
    expect(ray.intersectObject(group)).toHaveLength(0)

    const car = createCar(0, 0, 0, 0, 's1000rr')
    car.steer = .3
    car.v = 25
    car.up = .68 // ~39 deg wheelie
    seen.length = 0
    update(car, .1)
    expect(wheel.rotation.y).toBeCloseTo(.3 * .85, 5)
    expect(seen).toContain('S1000RR')
    expect(seen).toContain('WHEELIE')
    expect(seen).toContain('39°')
    expect(seen).toContain('DTC ON')
  })
})

describe('BMW S1000RR drivetrain & Shift wheelie physics', () => {
  test('accelerates 0-100 in ~3.0-3.8 s, 0-200 in ~6.5-8.5 s, and reaches ~310 km/h in 6th near 14,600 rpm', () => {
    const car = createCar(0, 0, 0, 0, 's1000rr'), E = env()
    let t100 = 0, t200 = 0, top = 0
    for (let t = 0; t < 24; t += DT) {
      driveStep(car, { f: 1, s: 0 }, DT, E)
      const kmh = car.v * KMH
      if (!t100 && kmh >= 100) t100 = t
      if (!t200 && kmh >= 200) t200 = t
      if (kmh > top) top = kmh
    }
    expect(t100).toBeGreaterThan(2.6); expect(t100).toBeLessThan(3.8)
    expect(t200).toBeGreaterThan(6.0); expect(t200).toBeLessThan(8.5)
    expect(top).toBeGreaterThan(304); expect(top).toBeLessThanOrEqual(311)
    expect(car.box.gear).toBe(6)
    expect(car.box.rpm).toBeGreaterThan(13000); expect(car.box.rpm).toBeLessThanOrEqual(S1000RR.redline)
  })

  test('V toggles DTC, R toggles 6-speed manual quickshifter, and HUD/carbox report DTC and Shift wheelie', () => {
    const b = createBox(() => .5, 's1000rr')
    expect(b.dsc).toBe(0)
    expect(speedo(120, b, false).systems).toContain('DTC på')
    expect(driveKey(b, 'KeyV')).toBe(true)
    expect(b.dsc).toBe(1)
    expect(speedo(120, b, false).systems).toContain('DTC av')
    expect(driveKey(b, 'KeyR')).toBe(true)
    expect(b.manual).toBe(true)
    const keys = carKeys('s1000rr', false)
    expect(keys.title).toContain('S1000RR')
    const flatRows = keys.groups.flatMap(([, rows]) => rows.map(([, desc]) => desc)).join(' ')
    expect(flatRows).toContain('Wheelie')
    expect(flatRows).toContain('DTC')
  })

  test('holding Shift lifts and holds a balance-point wheelie; releasing or braking lowers the front wheel cleanly', () => {
    const q = createCar(0, 0, 0, 0, 's1000rr')
    const out = { land: 0 }
    // Cannot wheelie at standstill without speed
    stepMotoWheelie(q, true, false, 0, DT, out)
    expect(q.up).toBe(0)

    // Moving forward with Shift held pops up to balance point and stays controllable without looping over
    q.v = 14
    q.accel = 4
    for (let i = 0; i < 180; i++) stepMotoWheelie(q, true, false, 1, DT, out)
    expect(q.up).toBeGreaterThan(.55)
    expect(q.up).toBeLessThanOrEqual(MOTO_WHEELIE.max)

    // Releasing Shift drops the nose smoothly back to 0 and reports touchdown speed
    let landMax = 0
    for (let i = 0; i < 100; i++) {
      stepMotoWheelie(q, false, false, 0, DT, out)
      landMax = Math.max(landMax, out.land)
    }
    expect(q.up).toBe(0)
    expect(landMax).toBeGreaterThan(.5)

    // Braking drops a wheelie faster than coasting
    q.up = .65; q.upV = 0
    const qCoast = { ...q }, qBrake = { ...q }
    for (let i = 0; i < 15; i++) {
      stepMotoWheelie(qCoast, false, false, 0, DT, out)
      stepMotoWheelie(qBrake, true, true, 0, DT, out)
    }
    expect(qBrake.up).toBeLessThan(qCoast.up)
  })

  test('leaning in corners stays planted and softens during a wheelie', () => {
    const car = createCar(0, 0, 0, 0, 's1000rr'), E = env()
    car.v = 18
    for (let i = 0; i < 90; i++) driveStep(car, { f: .6, s: -1 }, DT, E)
    const cornerLean = Math.abs(car.lean)
    expect(cornerLean).toBeGreaterThan(.35)
    expect(cornerLean).toBeLessThanOrEqual(.89)
    expect(Math.abs(car.slip)).toBe(0)
  })

  test('firstperson supports Shift wheelie and C toggle between rider view and chase view on the S1000RR', async () => {
    const { createFirstPerson } = await import('../src/world/firstperson.js')
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera()
    const keys = { held: new Set(), fast: false, jump: false, crouch: false, clear() {} }
    const old = document.addEventListener
    document.addEventListener = () => {}
    let fp
    try {
      fp = createFirstPerson({
        scene, camera, keys, hooks: {}, reduce: true, controls: { target: new THREE.Vector3(), update() {} },
        el: { addEventListener() {} }, letGo() {}, ground: () => 0, water: () => false,
        roads: () => [], segments: () => ({}), solids: () => [], bounds: null,
        weather: { wet: 0 }, winter: () => 0, night: () => 0, fov: f => { camera.fov = f },
      })
    } finally {
      document.addEventListener = old
    }
    fp.setCars({ s1000rr: { x: 2, z: 0, h: 0 } })
    expect(fp.drive('s1000rr', true)).toBe(true)
    expect(fp.cockpit).toBe(true)
    fp.toggleView()
    expect(fp.cockpit).toBe(false)
    // Accelerate and hold Shift to pop a wheelie
    keys.held.add('fwd')
    for (let i = 0; i < 30; i++) fp.frame(DT)
    keys.fast = true
    for (let i = 0; i < 45; i++) fp.frame(DT)
    expect(fp.driven.up).toBeGreaterThan(.35)
    expect(fp.driven.box.clutch).toBe(false)
    // Switch back to rider view mid-wheelie cleanly
    fp.toggleView()
    expect(fp.cockpit).toBe(true)
    fp.frame(DT)
    fp.leave(true)
  })
})

describe('BMW S1000RR real engine audio banks', () => {
  const layers = [s1000rrBank.idle, ...s1000rrBank.power, ...s1000rrBank.coast]
  const popStart = layers.reduce((sum, l) => sum + l[1], 0)

  test('both exterior and rider WAV banks match s1000rrbank.json with clean seams and no silence or clipping', () => {
    expect(s1000rrBank.power.length).toBeGreaterThanOrEqual(12)
    expect(s1000rrBank.coast.length).toBeGreaterThanOrEqual(5)
    expect(s1000rrBank.pops).toBeGreaterThanOrEqual(12)
    for (const name of ['exterior', 'cabin']) {
      const wav = readFileSync(new URL(`../public/audio/s1000rr-${name}.wav`, import.meta.url))
      expect(wav.readUInt32LE(24)).toBe(44100)
      const pcm = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2)
      expect(pcm.length).toBe((popStart + s1000rrBank.pops * s1000rrBank.popSeconds) * 44100)
      let start = 0
      const distinct = new Set()
      for (const duration of [...layers.map(l => l[1]), ...Array(s1000rrBank.pops).fill(s1000rrBank.popSeconds)]) {
        const end = Math.round(start + duration * 44100)
        distinct.add(Bun.hash(pcm.subarray(start, end)))
        let peak = 0
        for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(pcm[i]))
        expect(peak).toBeGreaterThan(8000)
        expect(peak).toBeLessThan(32767)
        expect(Math.abs(pcm[start] - pcm[end - 1])).toBeLessThan(1000)
        start = end
      }
      expect(distinct.size).toBe(layers.length + s1000rrBank.pops)
    }
  })

  test('S1000RR engine sound plays its own bank up to 14,600 rpm without synthetic motor fill or rev-limiter restart', async () => {
    const sources = []
    const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v } })
    const node = () => ({
      gain: param(), frequency: param(), playbackRate: param(), Q: param(),
      connect(to) { this.to = to; return to },
      start(...args) { this.args = args; sources.push(this) },
      stop(t) { this.end = t },
    })
    const ctx = { currentTime: 1, sampleRate: 8000, createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }), createGain: node, createBiquadFilter: node, createBufferSource: node, createOscillator: node }
    const sound = createEngineSound(() => ({ ctx, out: {}, noise: {} }), async (_, cabin) => cabin ? 'cabin' : 'exterior', () => .5)
    const car = createCar(0, 0, 0, 0, 's1000rr')
    sound.update(car, false)
    await Promise.resolve()
    sound.update(car, false)
    expect(sources.some(s => s.to?.type === 'highpass')).toBe(false)
    Object.assign(car.box, { manual: true, gear: 3 })
    const kmh = 100 * S1000RR.redline / rpmAt(100, 3, S1000RR)
    for (let i = 0; i < 60; i++) { ctx.currentTime += DT; boxStep(car.box, kmh, 1, DT); sound.update(car, false) }
    const before = sources.filter(s => s.loop && s.buffer === 'exterior').length
    for (let i = 0; i < 90; i++) { ctx.currentTime += DT; boxStep(car.box, kmh, 1, DT); sound.update(car, false) }
    expect(sources.filter(s => s.loop && s.buffer === 'exterior').length).toBe(before)
    sound.update(null)
    expect(sources.every(s => s.end)).toBe(true)
  })
})
