// The vehicle models (src/assets/vehicles/): every kind builds on its own, at its own size, facing +x on the ground,
// with the lamps and parts the world drives; the world's MODELS are the same models sized for the board.
import './canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { MODELS as ASSETS } from '../src/assets/vehicles/models.js'
import { sopbil } from '../src/assets/vehicles/rubbishTruck.js'
// (with the rubbish truck, which only Lovisa loads)
const MODELS = { ...ASSETS, sopbil }
import { carGeo } from '../src/assets/vehicles/car.js'
import { planeGeo } from '../src/assets/vehicles/plane.js'
import { headlights } from '../src/assets/vehicles/lights.js'
import { KINGPIN } from '../src/assets/vehicles/tanker.js'
import { MODELS as BOARD, CAR_SIZE, BIG_SIZE } from '../src/world/vehicles.js'

const KINDS = [['traktor'], ['lastbil', 0], ['lastbil', 3], ['dumper'], ['dragbil'], ['lavett'], ['digger'], ['sopbil'], ['buss'], ['tagCar', true, true], ['tagCar', false, false], ['tagCar', 'dv12', true], ['tagCar', 'godsvagn'], ['ville']]
const boxOf = o => new THREE.Box3().setFromObject(o)

describe('vehicle assets', () => {
  test('every kind builds at its own size, longer along x than across, on the ground', () => {
    for (const [k, ...a] of KINDS) {
      const o = MODELS[k](...a), b = boxOf(o)
      expect(o.scale.x).toBe(1)
      expect(b.max.x - b.min.x).toBeGreaterThan(b.max.z - b.min.z)
      expect(b.min.y).toBeGreaterThan(-.5)
    }
  })
  test('the tanker carries its trailer at the kingpin and a hidden hose', () => {
    const o = MODELS.lastbil(0)
    expect(o.userData.trailer.position.x).toBe(KINGPIN)
    expect(o.userData.hose.visible).toBe(false)
  })
  test('headlights light the strips at night and leave them off by day', () => {
    const o = MODELS.traktor()
    headlights(o, 0)
    expect(o.userData.beam.every(b => !b.visible)).toBe(true)
    headlights(o, 1)
    expect(o.userData.beam.every(b => b.visible)).toBe(true)
  })
  test('the board sizes the models without changing the assets', () => {
    expect(BOARD.traktor().scale.x).toBeCloseTo(BIG_SIZE)
    expect(BOARD.ville().scale.x).toBeCloseTo(CAR_SIZE)
    expect(MODELS.traktor().scale.x).toBe(1)
    expect(BOARD.tagCar).toBe(MODELS.tagCar)
  })
  test('the road car and the plane are geometries facing +x', () => {
    carGeo.computeBoundingBox()
    expect(carGeo.boundingBox.max.x - carGeo.boundingBox.min.x).toBeGreaterThan(4)
    const p = planeGeo(); p.computeBoundingBox()
    expect(p.boundingBox.max.x).toBeGreaterThan(9)
  })
})
