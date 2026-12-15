// The passenger train (src/assets/vehicles/train.js): Tinkercad's TR Sm3, a driving car at each end and cars between,
// each on two bogies, coupled at their blue blocks
import './canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { tagCar, trainKinds, PITCH, HALF, FLANGE } from '../src/assets/vehicles/train.js'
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
  test('each car on two bogies, 90 mm apart as drawn, under its blue blocks; coupled at its ends', () => {
    expect(2 * HALF).toBeCloseTo(90 * .09940694393520395, 2)
    // (the cars' middles apart, coupled: their couplings meeting, as drawn)
    const c = k => PINS[k].filter(p => p[1] > 1.1).map(p => p[0])
    expect(PITCH).toBeCloseTo(Math.max(...c('vagnp')) - Math.max(...c('vagn')), 2)
    for (const k of ['lok', 'vagnp', 'vagn', 'bak']) {
      const g = tagCar(k), B = g.userData.bogies
      expect(B.map(b => b.position.x)).toEqual([HALF, -HALF])
      // (their wheels on the rails' tops: the flanges, a millimetre bigger round, a millimetre below them)
      expect(bbox(B[0]).min.y).toBeCloseTo(RAIL_TOP - FLANGE, 3)
      expect(FLANGE).toBeCloseTo(.0994, 4)
    }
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
    expect(B.userData.lamps.map(m => m.material)).toEqual([MAT.red])
    expect(bbox(B.userData.lamps[0]).max.x).toBeLessThan(-7)
    expect(tagCar('vagn').userData.lamps).toEqual([])
  })
  test("on Neste's contracts: the old diesel and tank wagons, their own wheels and lamps; back again after", () => {
    const g = tagCar('lok', true), body = g.userData.body.geometry
    g.userData.setFreight(true)
    expect(g.userData.body.geometry).not.toBe(body)
    expect(g.userData.bogies.every(b => !b.visible)).toBe(true); expect(g.userData.lamps.every(m => !m.visible)).toBe(true)
    g.userData.setFreight(false)
    expect(g.userData.body.geometry).toBe(body)
    expect(g.userData.bogies.every(b => b.visible)).toBe(true)
  })
  test('the old calls still give a train: the Lok leading, the Bak at the back, a car with a pantograph', () => {
    expect(tagCar(true, true).userData.carKind).toBe('lok')
    expect(tagCar(true, false).userData.carKind).toBe('bak')
    expect(tagCar(false).userData.carKind).toBe('vagnp')
  })
})
