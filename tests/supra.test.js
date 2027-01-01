import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import * as THREE from 'three/webgpu'
import { MAT } from '../src/world/kit.js'
import { headlights } from '../src/assets/vehicles/lights.js'
import { poseCar, damageCar, resetCarDamage } from '../src/assets/vehicles/playercar.js'
import { supraCar } from '../src/assets/vehicles/supra.js'
import { createCockpit } from '../src/assets/vehicles/cockpit.js'
import { SUPRA, SUPRA_RATIOS, createBox, driveKey, rpmAt } from '../src/world/m5drive.js'
import { SUPRA_CAR, KMH, createCar, createSurface, driveStep, solidGrid } from '../src/world/walk.js'
import { CAR_SIZE } from '../src/world/vehicles.js'
import { createEngineSound } from '../src/audio/enginesound.js'
import supraLayout from '../src/audio/suprabank.json'

const env = { solids: solidGrid([]), surface: createSurface({ ground: () => 0 }), water: () => false, bounds: null }
const DT = 1 / 60

describe('Toyota GR Supra (A90) 3D model', () => {
  test('matches real Mk5 GR Supra proportions, wheelbase, baby blue finish and noSnow', () => {
    const car = supraCar()
    const { wheels, materials } = car.userData
    expect(wheels).toHaveLength(4)
    expect((wheels[0].position.x - wheels[1].position.x) * CAR_SIZE).toBeCloseTo(SUPRA_CAR.wheelbase, 2)
    expect(materials.paint.roughness).toBeCloseTo(.34, 3)
    expect(materials.paint.metalness).toBeCloseTo(.3, 2)
    expect(materials.paint.userData.mirrorsSky).toBeCloseTo(.6, 2)
    car.traverse(o => {
      if (o.isMesh && o.material.isWorldStandardMaterial && o.material !== MAT.ledLamp) {
        expect(o.material.userData.noSnow).toBe(true)
      }
    })
    for (const o of [...car.userData.beam, ...car.userData.flare, car.userData.flames, ...car.userData.glow]) o.removeFromParent()
    const size = new THREE.Box3().setFromObject(car, true).getSize(new THREE.Vector3())
    expect(size.x).toBeCloseTo(4.38, 1)
    expect(size.y).toBeGreaterThan(1.26)
    expect(size.y).toBeLessThan(1.38)
    expect(size.z).toBeGreaterThan(1.82)
    expect(size.z).toBeLessThan(2.05)
  })

  test('rolls, steers front wheels only, lights lamps, fires dual backfire and crumples/resets cleanly', () => {
    const car = supraCar()
    const { wheels, rear, flames, glow } = car.userData
    const running = rear.emissiveIntensity
    poseCar(car, 1, .2, true, { bangs: 2, bangAge: .04, intensity: 1 }, 1)
    expect(rear.emissiveIntensity).toBeGreaterThan(running)
    for (const w of wheels) {
      expect(w.rotation.y).toBe(w.position.x > 0 ? .2 : 0)
      expect(w.userData.spin.rotation.z * car.userData.wheelRadius).toBeCloseTo(-1, 4)
    }
    const { look } = flames.geometry.attributes
    let lit = 0
    for (let i = 0; i < look.count; i++) if (look.getX(i) > 0 && look.getW(i) > 0) lit++
    expect(lit).toBeGreaterThan(15)
    for (const g of glow) expect(g.material.opacity).toBeGreaterThan(0)
    headlights(car, 1)
    expect(car.userData.beam[0].visible).toBe(true)
    headlights(car, 0)
    expect(car.userData.beam[0].visible).toBe(false)
    damageCar(car, { lx: 1.8, lz: .1, severity: .8 }, { front: .85, rear: 0, left: 0, right: 0, total: .85 })
    expect(car.userData.damaged).toBe(true)
    expect(car.userData.brokenFront).toBe(true)
    resetCarDamage(car)
    expect(car.userData.damaged).toBe(false)
    expect(car.userData.brokenFront).toBe(false)
  })

  // (just beside the middle of each line, where two faces of the body meet)
  test('coupe door shut lines remain visible over both flanks', () => {
    const { exterior, materials } = supraCar().userData
    const body = exterior.children.filter(m => m.material === materials.paint || m.material === materials.trim)
    for (const sign of [-1, 1]) for (const x of [-.498, .722]) for (const y of [.36, .5, .64, .74]) {
      const ray = new THREE.Raycaster(new THREE.Vector3(x, y, sign * 2), new THREE.Vector3(0, 0, -sign))
      const [seam, paint] = ray.intersectObjects(body)
      expect(seam.object.material === materials.trim).toBe(true)
      expect(paint.object.material === materials.paint).toBe(true)
      expect(paint.distance - seam.distance).toBeLessThan(.015)
    }
  })
})

describe('Toyota GR Supra 3.0 drivetrain & RWD dynamics', () => {
  function flatOut(seconds, launch = true) {
    const car = createCar(0, 0, 0, 0, 'supra')
    if (launch) for (let i = 0; i < 60; i++) driveStep(car, { f: 1, s: 0, handbrake: true }, DT, env)
    const at = {}, gears = [1]
    let most = 0
    for (let t = DT; t < seconds; t += DT) {
      driveStep(car, { f: 1, s: 0 }, DT, env)
      const kmh = car.v * KMH
      most = Math.max(most, kmh)
      for (const k of [100, 200, 339.9]) if (at[k] === undefined && kmh >= k) at[k] = t
      if (car.box.gear !== gears.at(-1)) gears.push(car.box.gear)
    }
    return { car, at, gears, most }
  }

  test('matches GR Supra 3.0 acceleration (0–100 ~3.6 s launch and ~4.4 s without, 0–200 ~13.3 s, 340 km/h top speed)', () => {
    const { at, gears, most, car } = flatOut(110, true)
    expect(at[100]).toBeGreaterThan(3.5)
    expect(at[100]).toBeLessThan(3.75)
    expect(at[200]).toBeGreaterThan(13.1)
    expect(at[200]).toBeLessThan(13.6)
    expect(at[339.9]).toBeLessThan(100)
    expect(most).toBeLessThanOrEqual(340 + 1e-9)
    expect(SUPRA_CAR.top * KMH).toBeCloseTo(340, 9)
    expect(gears).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(car.box.rpm).toBeLessThan(SUPRA.redline)
    expect(Math.abs(flatOut(6, false).at[100] - 4.4)).toBeLessThan(.03)
  })

  test('brakes shorter than the heavy M5 on dry asphalt and scales on wet and snow', () => {
    function stop(kind, kmh, wet = 0, winter = 0) {
      const car = createCar(0, 0, 0, 0, kind)
      car.v = kmh / KMH
      for (let i = 0; i < 60 * 12 && car.v > 0; i++) driveStep(car, { f: -1, s: 0 }, DT, { ...env, wet, winter })
      expect(car.v).toBe(0)
      return car.x * KMH / 3.6
    }
    const supraDry = stop('supra', 100), m5Dry = stop('m5', 100)
    expect(supraDry).toBeLessThan(m5Dry)
    expect(supraDry).toBeGreaterThan(22)
    expect(supraDry).toBeLessThan(26.5)
    const supraWet = stop('supra', 100, 1, 0), supraSnow = stop('supra', 100, 0, 1)
    expect(supraWet).toBeGreaterThan(supraDry)
    expect(supraSnow).toBeGreaterThan(supraWet)
  })

  // (steer hard right for two seconds, and how far it has turned, in degrees)
  function bend(kind, kmh, { f = .36, wet = 0, winter = 0, dsc = 0 } = {}) {
    const car = createCar(0, 0, 0, 0, kind)
    car.box.dsc = dsc
    car.v = kmh / KMH
    let slip = 0
    for (let i = 0; i < 120; i++) {
      driveStep(car, { f, s: 1 }, DT, { ...env, wet, winter })
      slip = Math.max(slip, Math.abs(car.slip))
    }
    return { turned: Math.abs(car.h) * 180 / Math.PI, slip }
  }

  test('turns clearly tighter than the heavy M5 in bends at high speed, on any road', () => {
    for (const kmh of [150, 200, 260]) for (const [wet, winter] of [[0, 0], [1, 0], [0, 1]]) {
      expect(bend('supra', kmh, { wet, winter }).turned).toBeGreaterThan(bend('m5', kmh, { wet, winter }).turned * 1.3)
    }
  })

  test('answers the wheel much quicker than the M5, in town and on the motorway', () => {
    // (how far it has turned 0.4 s after the key goes down)
    function turnIn(kind, kmh) {
      const car = createCar(0, 0, 0, 0, kind)
      car.v = kmh / KMH
      for (let i = 0; i < 24; i++) driveStep(car, { f: .36, s: 1 }, DT, env)
      return Math.abs(car.h)
    }
    for (const kmh of [50, 70, 100, 160, 220]) expect(turnIn('supra', kmh) / turnIn('m5', kmh)).toBeGreaterThan(1.4)
  })

  test('its tail stays in line in those bends: on the gas, off it and on the brakes, with VSC off on dry asphalt too', () => {
    for (const kmh of [120, 160, 200, 260]) for (const f of [1, 0, -1]) {
      expect(bend('supra', kmh, { f }).slip).toBeLessThan(f < 0 ? .16 : .12)
      expect(bend('supra', kmh, { f, wet: 1 }).slip).toBeLessThan(.17)
      if (f >= 0) expect(bend('supra', kmh, { f, dsc: 1 }).slip).toBeLessThan(.12)
    }
  })

  test('pure turbocharged ICE: builds boost with no hybrid battery or regen', () => {
    const car = createCar(0, 0, 0, 0, 'supra')
    expect(car.box.charge).toBe(0)
    for (let i = 0; i < 40; i++) driveStep(car, { f: .36, s: 0 }, DT, env)
    expect(car.box.motor).toBe(0)
    for (let i = 0; i < 90; i++) driveStep(car, { f: 1, s: 0 }, DT, env)
    expect(car.box.boost).toBeGreaterThan(.85)
    driveStep(car, { f: 0, s: 0 }, DT, env)
    expect(car.box.regen).toBe(0)
    expect(car.box.charge).toBe(0)
  })

  test('V toggles VSC ON/OFF, and RWD breaks loose more eagerly with VSC OFF', () => {
    const b = createBox(() => .5, 'supra')
    expect(b.dsc).toBe(0) // VSC ON default
    expect(driveKey(b, 'KeyV')).toBe(true)
    expect(b.dsc).toBe(1) // VSC OFF
    expect(driveKey(b, 'KeyV', true)).toBe(true)
    expect(b.dsc).toBe(1)
    expect(driveKey(b, 'KeyV')).toBe(true)
    expect(b.dsc).toBe(0) // VSC ON
    expect(rpmAt(100, 1, SUPRA)).toBeGreaterThan(rpmAt(100, 2, SUPRA))
    expect(SUPRA_RATIOS).toHaveLength(8)

    function cornerSlip(kind) {
      const c = createCar(0, 0, 0, 0, kind)
      c.box.dsc = 1
      c.v = 14
      let maxSlip = 0
      for (let i = 0; i < 45; i++) {
        driveStep(c, { f: 1, s: 1 }, DT, env)
        maxSlip = Math.max(maxSlip, Math.abs(c.slip))
      }
      return maxSlip
    }
    expect(cornerSlip('supra')).toBeGreaterThan(cornerSlip('m5'))
  })
})

describe('Supra cockpit & first-person car selector', () => {
  test('Supra cockpit has unobstructed sightlines and English GR Supra telemetry', () => {
    const create = document.createElement, labels = new Set()
    document.createElement = () => {
      const canvas = create('canvas'), ctx = create('canvas').getContext('2d')
      canvas.getContext = () => new Proxy(ctx, {
        get: (target, key) => key === 'fillText' ? value => { if (typeof value === 'string') labels.add(value) } : target[key],
      })
      return canvas
    }
    let cockpit
    try { cockpit = createCockpit('supra') } finally { document.createElement = create }
    const { group, screen, eye, update } = cockpit
    group.updateMatrixWorld()
    const origin = new THREE.Vector3(...eye), ray = new THREE.Raycaster()
    for (const z of [-.45, -.34, -.22, .1]) {
      ray.set(origin, new THREE.Vector3(.368, .862, z).sub(origin).normalize())
      expect(ray.intersectObject(group)[0].object === screen).toBe(true)
    }
    ray.set(origin, new THREE.Vector3(1, 0, 0))
    expect(ray.intersectObject(group)).toHaveLength(0)

    const car = createCar(0, 0, 0, 0, 'supra')
    car.abs = true
    car.box.cut = .3
    for (const [surface, wet, winter] of [['asphalt', 0, 0], ['gravel', 1, 0], ['ground', 0, 1]]) {
      Object.assign(car, { surface, wet, winter })
      update(car, .1)
    }
    expect(labels.has('SUPRA')).toBe(true)
    expect(labels.has('SPORT')).toBe(false)
    expect(labels.has('NORMAL')).toBe(false)
    expect(labels.has('VSC ON')).toBe(true)
    expect(labels.has('BOOST')).toBe(true)
    expect(labels.has('I6 TURBO  0.0 BAR')).toBe(true)
    expect(labels.has('ABS')).toBe(true)
    expect(labels.has('VSC')).toBe(true)
    expect(labels.has('Dry')).toBe(true)
    expect(labels.has('Wet')).toBe(true)
    expect(labels.has('Snow')).toBe(true)
  })

  test('both cars stand there to be driven, one at a time', async () => {
    const { createFirstPerson } = await import('../src/world/firstperson.js')
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera()
    const keys = { held: new Set(), clear() {} }, roads = []
    const old = document.addEventListener
    document.addEventListener = () => {}
    let fp
    try {
      fp = createFirstPerson({
        scene, camera, keys, hooks: {}, reduce: true, controls: { target: new THREE.Vector3(), update() {} },
        el: { addEventListener() {} }, letGo() {}, ground: () => 0, water: () => false,
        roads: () => roads, segments: () => ({}), solids: () => [], bounds: null,
        weather: { wet: 0 }, winter: () => 0, night: () => 0, fov: f => { camera.fov = f },
      })
    } finally {
      document.addEventListener = old
    }
    fp.setCars({ m5: { x: 2.5, z: 0, h: Math.PI / 2 }, supra: { x: -2.5, z: 0, h: Math.PI / 2 } })
    expect(fp.drive('supra', true)).toBe(true)
    fp.frame(.016)
    expect(fp.driven.kind).toBe('supra'); expect(fp.carKind).toBe('supra')
    // One gets in to the driver's view, which builds the Supra's interior
    expect(fp.cockpit).toBe(true)
    // Out on foot it idles there; from the other's side one gets into the M5, and the Supra still stands
    fp.toggleCar()
    expect(fp.mode).toBe('walk'); expect(fp.near).toBe('supra')
    expect(fp.audibleCar.kind).toBe('supra')
    fp.leave(true)
    expect(fp.drive('m5', true)).toBe(true)
    fp.frame(.016)
    expect(fp.driven.kind).toBe('m5'); expect(fp.cars().supra.x).toBe(-2.5)
    fp.leave(true)
  })
})

describe('Supra audio banks & engine sound profile', () => {
  const layers = [supraLayout.idle, ...supraLayout.power, ...supraLayout.coast]
  const popStart = layers.reduce((sum, layer) => sum + layer[1], 0)

  test('both local Supra WAV banks fit the loop and pop boundaries cleanly', () => {
    expect(supraLayout.power.length).toBeGreaterThanOrEqual(12)
    expect(supraLayout.coast.length).toBeGreaterThanOrEqual(5)
    expect(supraLayout.pops).toBeGreaterThanOrEqual(12)
    for (const name of ['exterior', 'cabin']) {
      const wav = readFileSync(new URL('../public/audio/supra-' + name + '.wav', import.meta.url))
      expect(wav.readUInt32LE(24)).toBe(44100)
      const pcm = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2)
      expect(pcm.length).toBe((popStart + supraLayout.pops * supraLayout.popSeconds) * 44100)
      let start = 0
      const distinct = new Set()
      for (const duration of [...layers.map(l => l[1]), ...Array(supraLayout.pops).fill(supraLayout.popSeconds)]) {
        const end = start / 44100 + duration
        distinct.add(Bun.hash(pcm.subarray(start, end * 44100)))
        let peak = 0
        for (let i = start; i < end * 44100; i++) peak = Math.max(peak, Math.abs(pcm[i]))
        expect(peak).toBeGreaterThan(8000)
        expect(peak).toBeLessThan(32767)
        expect(Math.abs(pcm[start] - pcm[end * 44100 - 1])).toBeLessThan(1000)
        start = end * 44100
      }
      expect(distinct.size).toBe(layers.length + supraLayout.pops)
      // Low-rev layers (idle + 1200-2640 rpm power) carry audible inline-6 harmonics above sub-bass for small speakers
      let pos = 0
      const a = 1 - Math.exp(-2 * Math.PI * 120 / 44100)
      for (const [rpm, duration] of layers.slice(0, 5)) {
        const len = duration * 44100
        let low = 0, all = 0, high = 0
        for (let i = pos; i < pos + len; i++) {
          const v = pcm[i] / 32768
          low += (v - low) * a
          all += v * v
          high += (v - low) * (v - low)
        }
        expect(high / all, `${name} ${rpm}rpm`).toBeGreaterThan(.18)
        pos += len
      }
    }
  })

  test('engine sound switches cleanly between M5 and Supra banks with smooth turbo rush and no squeal or EV whine', async () => {
    const sources = [], requests = []
    const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v } })
    function node() {
      return {
        gain: param(), frequency: param(), playbackRate: param(), Q: param(),
        connect(to) { this.to = to; return to },
        start(...args) { this.args = args; sources.push(this) },
        stop(t) { this.end = t },
      }
    }
    const ctx = { currentTime: 1, sampleRate: 8000, createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }), createGain: node, createBiquadFilter: node, createBufferSource: node, createOscillator: node }
    const sound = createEngineSound(() => ({ ctx, out: {}, noise: {} }), async (_, cabin, kind) => {
      requests.push(`${kind}:${cabin ? 'cabin' : 'exterior'}`)
      return `${kind}:${cabin ? 'cabin' : 'exterior'}`
    }, () => .5)
    const m5 = createCar(0, 0, 0, 0, 'm5'), supra = createCar(0, 0, 0, 0, 'supra')
    sound.update(m5)
    await Promise.resolve()
    sound.update(m5)
    const m5Voices = sources.slice()
    sound.update(supra)
    await Promise.resolve()
    sound.update(supra)
    expect(m5Voices.every(s => s.end)).toBe(true)
    expect(requests).toEqual(['m5:exterior', 'supra:exterior'])
    // Supra uses a soft low-Q turbo bandpass (Q = 1.8) with no high-Q BOV squeal voice
    const supraSources = sources.slice(m5Voices.length)
    const turboNode = supraSources.find(s => s.to?.Q?.value === 1.8)
    expect(turboNode).toBeTruthy()
    expect(supraSources.some(s => s.to?.Q?.value === 5.5)).toBe(false)
    supra.box.boost = .9
    supra.box.rpm = 5500
    sound.update(supra)
    expect(turboNode.to.to.gain.value).toBeGreaterThan(0)
    expect(turboNode.to.to.gain.value).toBeLessThan(.07)
    // Cabin bank loads independently on view switch
    sound.update(supra, true)
    await Promise.resolve()
    sound.update(supra, true)
    expect(requests).toEqual(['m5:exterior', 'supra:exterior', 'supra:cabin'])
    sound.update(null)
    expect(sources.every(s => s.end)).toBe(true)
  })
})
