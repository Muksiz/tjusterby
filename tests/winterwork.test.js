// Box Schakt's dump trucks in winter (speeds.js dumperGear/dumperLoad/dumperCap, vehicles.js roam): plough and salt
// spreader fitted at the yard, snow from the building sites and sanding gravel from the yard, ploughing at 50 at most.
// The fleet runs on the main map (tests/mainmap.js); sendHome puts a truck just short of the yard so a refit takes
// seconds of sim time, not a whole trip.
import './canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from './mainmap.js'
import { dumperGear, dumperLoad, dumperCap, PLOUGH_KMH, WINTER_CAP, SNOW_CAP } from '../src/world/speeds.js'
import { roadSnowField, LEFT, START } from '../src/world/roadsnow.js'
import { BOARD } from '../src/world/geo.js'

describe('winter rules', () => {
  test('gear and loads only in winter', () => {
    expect(dumperGear(0)).toBe(false); expect(dumperGear(.49)).toBe(false); expect(dumperGear(.5)).toBe(true)
    expect(dumperLoad(0, true)).toBe(null); expect(dumperLoad(0, false)).toBe(null)
    expect(dumperLoad(1, true)).toBe('snow'); expect(dumperLoad(1, false)).toBe('sand')
  })
  test('ploughing caps the speed below winter\'s own caps', () => {
    expect(dumperCap(0)).toBe(Infinity)
    expect(dumperCap(1, 0)).toBe(PLOUGH_KMH); expect(dumperCap(1, 1)).toBe(PLOUGH_KMH)
    expect(PLOUGH_KMH).toBeLessThan(Math.min(WINTER_CAP, SNOW_CAP))
    // (without the gear on yet: winter's cap alone)
    expect(dumperCap(1, 0, false)).toBe(WINTER_CAP); expect(dumperCap(1, 1, false)).toBe(SNOW_CAP)
  })
})

describe('dump trucks through the seasons', () => {
  let B, D
  const step = (n, dt = .1) => { for (let i = 0; i < n; i++) B.vehicles.update(0, dt, false, null, 0) }
  beforeAll(() => { B = mainBoard(); D = B.vehicles.dumpers })
  afterAll(() => { B.vehicles.weather(0, 0); D.set(0); restoreMap() })

  test('bought in winter: fitted out at once; summer: taken off at the yard, with gravel loads again', () => {
    expect(D.list).toBeDefined()
    // (mainBoard bought three in summer: those keep their summer kit until they are next home)
    expect(D.list.every(v => !v.gear)).toBe(true)
    D.set(0)
    B.vehicles.weather(1, 0)
    D.set(2)
    for (const v of D.list) { expect(v.gear).toBe(true); expect(v.obj.userData.geared).toBe(true) }
    // home with winter on: the load it takes at the yard is sand
    const v = D.list[0]
    expect(D.sendHome(v.obj)).toBe(true)
    let loaded = null
    for (let i = 0; i < 600 && !loaded; i++) { step(1); if (v.obj.userData.load.visible) loaded = v.obj.userData.carries }
    expect(loaded).toBe('sand')
    // summer: the gear stays on until it is next home, then comes off, and the load is the gravel as drawn
    B.vehicles.weather(0, 0)
    step(1)
    expect(v.gear).toBe(true)
    expect(D.sendHome(v.obj)).toBe(true)
    for (let i = 0; i < 600 && v.gear; i++) step(1)
    expect(v.gear).toBe(false); expect(v.obj.userData.geared).toBe(false)
    for (let i = 0; i < 100 && !v.obj.userData.load.visible; i++) step(1)
    expect(v.obj.userData.load.visible).toBe(true)
    expect(v.obj.userData.carries).toBe(null)
  })
})

describe('ploughing', () => {
  let B, D
  beforeAll(() => { B = mainBoard(); D = B.vehicles.dumpers })
  afterAll(() => { B.vehicles.weather(0, 0); B.vehicles.setRoadSnow(null); D.set(0); restoreMap() })
  test('a plough on the road flashes its beacon and clears the snow where it has been', () => {
    D.set(0)
    B.vehicles.weather(1, 0)
    const F = roadSnowField(BOARD); F.reset()
    B.vehicles.setRoadSnow(F)
    D.set(2)
    // (the beacon alone, not the hazards: recorded as it is lit)
    const beacon = new Map(), hazard = new Map(), cleared = new Map()
    for (const v of D.list) {
      const ud = v.obj.userData, h = ud.hazard
      ud.hazard = (on, t, b) => { if (b) beacon.set(v, (beacon.get(v) ?? 0) + 1); if (on) hazard.set(v, 1); return h(on, t, b) }
    }
    for (let i = 0; i < 900; i++) {
      B.vehicles.update(i * .1, .1, false, null, 0)
      // (where each one is now, a step later: behind its blade)
      if (i % 50 === 49) for (const v of D.list) if (!v.parked && v.P?.ids?.[v.P.index(v.s)] !== 'field') cleared.set(v, [v.obj.position.x, v.obj.position.z])
    }
    expect(beacon.size).toBeGreaterThan(0)
    const seen = [...cleared.values()]
    expect(seen.length).toBeGreaterThan(0)
    for (const [x, z] of seen) expect(F.depthAt(x, z)).toBeLessThan(LEFT + .05)
    // and the snow still lies where no plough has been (the far corner of the board)
    expect(F.depthAt(BOARD.x0 + 5, BOARD.z0 + 5)).toBeCloseTo(START, 5)
  }, 30000)
})

describe('the snow showers run all winter', () => {
  test('winter.fall changes over time, with falling snow drawn or not (reduce)', async () => {
    const THREE = await import('three/webgpu')
    const { buildWinter } = await import('../src/world/winter.js')
    const { standardMat } = await import('../src/world/material.js')
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), standardMat())
    const W = buildWinter(new THREE.Scene(), { water, boats: [], quality: 'low', reduce: true })
    W.set(true, true)
    const cam = new THREE.PerspectiveCamera()
    const seen = new Set()
    for (let i = 0; i < 120; i++) { W.update(10, cam, 100, 1, 0); seen.add(W.fall.toFixed(2)) }
    expect(seen.size).toBeGreaterThan(5)
  })
})
