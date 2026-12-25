// Box Schakt's dump trucks in winter (speeds.js dumperGear/dumperLoad/dumperCap, vehicles.js roam): plough and salt
// spreader fitted at the yard, snow from the building sites and sanding gravel from the yard, ploughing at 50 at most.
// The fleet runs on the main map (scripts/lib/mainmap.js); sendHome puts a truck just short of the yard so a refit takes
// seconds of sim time, not a whole trip.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { dumperGear, dumperLoad, dumperCap, PLOUGH_KMH, WINTER_CAP, SNOW_CAP } from '../src/world/speeds.js'
import { roadSnowField, laneCells, LEFT } from '../src/world/roadsnow.js'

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
  const step = (n, dt = .1) => { for (let i = 0; i < n; i++) B.vehicles.update(0, dt, false, 0) }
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
    // home with winter on: the load it takes at the yard is sand, for its tip (and on round: snowtip.test.js)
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
  let B, D, C
  beforeAll(async () => {
    B = mainBoard(); D = B.vehicles.dumpers
    // (the roads drawn, so their lanes have their cells: roadmesh.js)
    const THREE = await import('three/webgpu'), { createRoadLayer } = await import('../src/world/roadmesh.js')
    C = laneCells()
    createRoadLayer(B.L, new THREE.Group(), C)
  // (drawing every road takes a few seconds)
  }, 30000)
  afterAll(() => { B.vehicles.weather(0, 0); B.vehicles.setRoadSnow(null); D.set(0); restoreMap() })
  test('a plough on the road flashes its beacon and clears its lane all along where it drove, not the other', () => {
    D.set(0)
    B.vehicles.weather(1, 0)
    const F = roadSnowField(C); F.reset()
    B.vehicles.setRoadSnow(F)
    // (always from the same place, with plenty of two-way road ahead: on the E18 the path is the lane itself, so there is
    // no other lane to look at)
    const random = Math.random
    Math.random = () => .95
    try { D.set(1) } finally { Math.random = random }
    const v = D.list[0], ud = v.obj.userData, h = ud.hazard
    // (the beacon alone, not the hazards: counted as it is asked for)
    let beacon = 0
    ud.hazard = (on, t, b) => { if (b) beacon++; return h(on, t, b) }
    // where its lane's middle was, and the other lane's beside it, at each step it was on the road
    const own = [], other = []
    for (let i = 0; i < 1200; i++) {
      B.vehicles.update(i * .1, .1, false, 0)
      if (!v.P || v.parked || !v.plS || v.P.ids?.[v.P.index(v.s)] === 'field') continue
      const ln = v.P.laneAt ? v.P.laneAt(v.s) : 1.3, a = [0, 0, 0], b = [0, 0, 0]
      v.P.side(v.s, ln * v.dir, a); v.P.side(v.s, -ln * v.dir, b)
      own.push([a[0], a[2], a[1], v.P.ids?.[v.P.index(v.s)]?.startsWith('ramp')]); other.push([b[0], b[2], b[1]])
    }
    expect(beacon).toBeGreaterThan(100)
    expect(own.length).toBeGreaterThan(500)
    // every bit of its lane it drove clear (on a road: C.at finds it), the other lane mostly still under snow
    // (the other lane judged only where the plough never came back along it in its own lane: turned back on the same road,
    // it ploughs that side too, rightly)
    const passed = ([x, z]) => own.some(([a, b]) => Math.hypot(a - x, b - z) < 1.6)
    let onRoad = 0, snowy = 0, otherSnowy = 0, otherClear = 0
    // (but where it stood when it set out: its blade ahead of it, never over that)
    // (at its own height: where it went under a bridge, the deck over it is another road, left as it was)
    // (nor on a slip road: it is one lane wide, driven down its middle, right on the line between its two rows of cells)
    own.forEach(([x, z, y, slip], k) => {
      if (k < 5 || slip || !C.at(x, z)) return
      onRoad++
      if (F.depthAt(x, z, y) > LEFT + .01) snowy++
      if (!C.at(other[k][0], other[k][1]) || C.at(other[k][0], other[k][1]).node || passed(other[k])) return
      if (F.depthAt(...other[k]) > .5) otherSnowy++; else otherClear++
    })
    expect(onRoad).toBeGreaterThan(own.length * .8)
    expect(snowy).toBe(0)
    expect(otherSnowy).toBeGreaterThan(onRoad * .2)
    expect(otherClear).toBeLessThan(otherSnowy * .05)
  }, 60000)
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

describe('the map loaded in winter', () => {
  let B, D
  beforeAll(() => { B = mainBoard(); D = B.vehicles.dumpers })
  afterAll(() => { B.vehicles.weather(0, 0); D.set(0); restoreMap() })
  test('the dump trucks, made before the first weather, are fitted out at once, their loads the season\'s', () => {
    // (made in summer's kit, as the map builds them before its first frame tells them it is winter)
    expect(D.list.length).toBeGreaterThan(0)
    expect(D.list.every(v => !v.gear)).toBe(true)
    B.vehicles.weather(1, 0)
    for (const v of D.list) {
      expect(v.gear).toBe(true); expect(v.obj.userData.geared).toBe(true)
      if (v.obj.userData.load.visible) expect(['sand', 'snow']).toContain(v.obj.userData.carries)
    }
  })
})
