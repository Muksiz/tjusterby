// The passenger train (src/assets/vehicles/train.js): Tinkercad's TR Sm3, a driving car at each end and cars between,
// each on two bogies, coupled at their blue blocks
import './canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { tagCar, trainKinds, trainLength, freightKind, carOffsets, LENGTHS, PANTOGRAPHS, PITCH, HALF, FLANGE, halfOf } from '../src/assets/vehicles/train.js'
import { PINS } from '../src/assets/vehicles/train-joints.js'
import { RAIL_TOP, WIRE } from '../src/world/rail.js'
import { MAT } from '../src/world/kit.js'

const bbox = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o) }

describe('the passenger train', () => {
  test('the Lok, cars with a pantograph and plain ones by turns, the Bak; always one with a pantograph', () => {
    expect(trainKinds(3)).toEqual(['lok', 'vagnp', 'bak'])
    expect(trainKinds(6)).toEqual(['lok', 'vagnp', 'vagn', 'vagnp', 'vagn', 'bak'])
    expect(trainKinds(2)).toEqual(['lok', 'vagnp', 'bak'])
  })
  test('two cars with a pantograph at most, however long the train', () => {
    expect(PANTOGRAPHS).toBe(2)
    expect(trainKinds(7)).toEqual(['lok', 'vagnp', 'vagn', 'vagnp', 'vagn', 'vagn', 'bak'])
    for (let n = 3; n <= 12; n++) expect(trainKinds(n).filter(k => k === 'vagnp').length).toBe(Math.min(2, Math.ceil((n - 2) / 2)))
  })
  test('every train 4 cars long at least, 7 at most; fewer the longer, 7 not rare; the same train the same length', () => {
    const c = { 4: 0, 5: 0, 6: 0, 7: 0 }, N = 10000
    for (let i = 0; i < N; i++) { const n = trainLength(i); expect(n).toBeGreaterThanOrEqual(4); expect(n).toBeLessThanOrEqual(7); c[n]++ }
    expect(c[4]).toBeGreaterThan(c[5]); expect(c[5]).toBeGreaterThan(c[6]); expect(c[6]).toBeGreaterThan(c[7])
    expect(c[7] / N).toBeGreaterThan(.12)
    for (const [n, p] of LENGTHS) expect(Math.abs(c[n] / N - p)).toBeLessThan(.02)
    expect(trainLength(3)).toBe(trainLength(3))
    // (not in a pattern from one to the next: the first few not all alike, nor stepping round)
    const first = Array.from({ length: 8 }, (_, i) => trainLength(i))
    expect(new Set(first).size).toBeGreaterThan(1); expect(first.slice(0, 4)).not.toEqual(first.slice(4))
  })
  test('each car on two bogies, 90 mm apart as drawn, under its blue blocks; coupled at its ends', () => {
    expect(2 * HALF).toBeCloseTo(90 * .09940694393520395, 2)
    // (the cars' middles apart, coupled: their couplings meeting, as drawn)
    const c = k => PINS[k].filter(p => p[1] > 1.1).map(p => p[0])
    expect(PITCH).toBeCloseTo(Math.max(...c('vagnp')) - Math.max(...c('vagn')), 2)
    for (const k of ['lok', 'vagnp', 'vagn', 'bak']) {
      const g = tagCar(k), B = g.userData.bogies
      expect(B[0].position.x).toBeCloseTo(HALF, 2); expect(B[1].position.x).toBeCloseTo(-HALF, 2)
      // (their wheels on the rails' tops: the flanges, a millimetre bigger round, a millimetre below them)
      expect(bbox(B[0]).min.y).toBeCloseTo(RAIL_TOP - FLANGE, 3)
      expect(FLANGE).toBeCloseTo(.0994, 4)
    }
  })
  test("Lovisa's goods train: the DV12 on the same bogies, closer together, under its blue cubes; its wagons coupled at its small cylinder", () => {
    const g = tagCar('dv12', true), B = g.userData.bogies, bog = PINS.dv12.filter(p => Math.abs(p[1] - PINS.bogie[0][1]) < .03).map(p => p[0])
    expect(bog.length).toBe(2)
    expect(2 * g.userData.half).toBeCloseTo(Math.abs(bog[1] - bog[0]), 3)
    expect(2 * halfOf('dv12')).toBeLessThan(2 * HALF)
    expect(B[0].position.x).toBeCloseTo(g.userData.half, 3)
    expect(bbox(B[0]).min.y).toBeCloseTo(RAIL_TOP - FLANGE, 3)
    // (its headlights forward, its beams lit, and its coupling behind it: the wagon's front block meets it)
    expect(g.userData.lamps.length).toBe(1); expect(g.userData.beam?.length).toBeGreaterThan(0)
    // (its beams and glares on its lower pair of lamps, a glare on the middle of each: the upper pair are its high beams)
    const lamps = (g.userData.lamps[0].geometry.computeBoundingBox(), g.userData.lamps[0].geometry.boundingBox), F = g.userData.flare
    expect(F[0].position.y).toBeLessThan((lamps.min.y + lamps.max.y) / 2)
    expect(F[0].position.y - lamps.min.y).toBeCloseTo(3 / 2 * .0994, 2)
    expect(lamps.max.z - F[0].position.z).toBeCloseTo(3 / 2 * .0994, 2)
    expect(F[1].position.z).toBeCloseTo(-F[0].position.z, 5)
    // (the glares on the lamps' faces, about 10.8 mm back from the front of the coupler, not out in front with the beams)
    expect(F[0].position.x).toBeCloseTo(lamps.max.x, 1)
    expect(g.userData.beam[0].position.x - F[0].position.x).toBeGreaterThan(10 * .0994)
    const [a, b] = carOffsets(['dv12', 'godsvagn'])
    const mid = k => { const q = PINS[k].filter(p => Math.abs(p[1] - PINS.bogie[0][1]) < .03).map(p => p[0]); return (Math.min(...q) + Math.max(...q)) / 2 }
    const back = Math.min(...PINS.dv12.filter(p => p[1] > 1).map(p => p[0])) - mid('dv12'), front = Math.max(...PINS.godsvagn.filter(p => p[1] > 1).map(p => p[0])) - mid('godsvagn')
    expect(back).toBeLessThan(0)
    expect(b - a).toBeCloseTo(front - back, 3)
    // (nothing of it up at the contact wire: a diesel)
    expect(bbox(g).max.y).toBeLessThan(WIRE - .3)
  })
  test("the Lok's glares sit on its headlamps' faces, set back about 10.6 mm in its nose", () => {
    const g = tagCar('lok', true), l = (g.userData.lamps[0].geometry.computeBoundingBox(), g.userData.lamps[0].geometry.boundingBox)
    for (const f of g.userData.flare) expect(f.position.x).toBeCloseTo(l.max.x, 1)
  })
  test("the pantograph reaches the contact wire (51 mm over the rails' tops), and nothing else does", () => {
    expect(bbox(tagCar('vagnp')).max.y).toBeCloseTo(WIRE, 1)
    for (const k of ['lok', 'vagn', 'bak']) expect(bbox(tagCar(k)).max.y).toBeLessThan(WIRE - 1)
  })
  test("the Lok's white headlights lit at the front, the Bak's red tail lights at the back; the lead's beams", () => {
    const L = tagCar('lok', true), B = tagCar('bak')
    expect(L.userData.lamps.map(m => m.material)).toEqual([MAT.ledLamp])
    expect(bbox(L.userData.lamps[0]).min.x).toBeGreaterThan(7)
    expect(L.userData.beam).toBeTruthy(); expect(tagCar('lok').userData.beam).toBeFalsy()
    // (its beams from the front of its nose, which reaches past the lamps: not through the bodywork)
    expect(L.userData.nose).toBeGreaterThan(bbox(L.userData.body).max.x)
    expect(B.userData.lamps.map(m => m.material)).toEqual([MAT.red])
    expect(bbox(B.userData.lamps[0]).max.x).toBeLessThan(-7)
    expect(tagCar('vagn').userData.lamps).toEqual([])
  })
  test("on Neste's contracts: its Lok pulls a freight car with a pantograph and freight wagons (2 to 5), on the same bogies; back again after", () => {
    expect([0, 1, 2, 3, 6].map(freightKind)).toEqual([null, 'godsp', 'godsvagn', 'godsvagn', 'godsvagn'])
    for (let n = 4; n <= 7; n++) expect(trainKinds(n).slice(2).length).toBeGreaterThanOrEqual(2)
    const g = tagCar('bak'), body = g.userData.body.geometry
    g.userData.setLook('godsvagn')
    expect(g.userData.look).toBe('godsvagn'); expect(g.userData.body.geometry).not.toBe(body)
    expect(g.userData.bogies.every(b => b.visible)).toBe(true); expect(g.userData.lamps.every(m => !m.visible)).toBe(true)
    g.userData.setLook('bak')
    expect(g.userData.body.geometry).toBe(body); expect(g.userData.lamps.every(m => m.visible)).toBe(true)
    // (its freight car with a pantograph reaches the wire too)
    const p = tagCar('vagnp'); p.userData.setLook('godsp')
    expect(bbox(p.userData.body).max.y).toBeCloseTo(WIRE, 1)
  })
  test('the cars coupled at their blocks: the Sm3 PITCH apart, the freight cars at their own', () => {
    const at = carOffsets(['lok', 'vagnp', 'vagn', 'bak'])
    expect(at.map(a => +(a / PITCH).toFixed(3))).toEqual([.5, 1.5, 2.5, 3.5])
    const fr = carOffsets(['lok', 'godsp', 'godsvagn', 'godsvagn'])
    expect(fr[1] - fr[0]).toBeCloseTo(PITCH, 2)
    // (the freight wagons shorter between their couplers than the Sm3's cars: 136 mm, not 145)
    expect(fr[3] - fr[2]).toBeCloseTo(136.21 * .09940694393520395, 1)
    expect(fr[3] - fr[2]).toBeLessThan(PITCH)
  })
  test("the Lok's and the Bak's destination displays: lit with a destination, dark without; the cars between have none", () => {
    for (const k of ['lok', 'bak']) {
      const g = tagCar(k), d = g.children.find(o => o.userData.display)
      expect(d.visible).toBe(false)
      g.userData.route('HELSINGFORS'); expect(d.visible).toBe(true); expect(d.material.map).toBeTruthy()
      g.userData.route(''); expect(d.visible).toBe(false)
      // (on the outer face of its nose: the Lok's ahead, the Bak's behind)
      expect(Math.sign(d.position.x)).toBe(k === 'lok' ? 1 : -1)
    }
    const v = tagCar('vagn'); v.userData.route('X')
    expect(v.children.some(o => o.userData.display)).toBe(false)
  })
  test('the old calls still give a train: the Lok leading, the Bak at the back, a car with a pantograph', () => {
    expect(tagCar(true, true).userData.carKind).toBe('lok')
    expect(tagCar(true, false).userData.carKind).toBe('bak')
    expect(tagCar(false).userData.carKind).toBe('vagnp')
  })
})
