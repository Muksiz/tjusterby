// Headless tests for human and car scale consistency (issue #161).
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { person, HUMAN_H, HUMAN_SCALE } from '../src/assets/people/person.js'
import { worker, WORKER_H, WORKER_SCALE } from '../src/assets/people/worker.js'
import { watcher } from '../src/assets/people/watcher.js'
import { WATCHER_SCALE } from '../src/world/watcher.js'
import { buildFishing, FISH_PERSON_SCALE } from '../src/world/fishing.js'
import { pitch } from '../src/assets/buildings/pitch.js'
import { rink } from '../src/assets/buildings/rink.js'
import { CAR_SIZE, MODELS as BOARD } from '../src/world/vehicles.js'
import { carGeo } from '../src/assets/vehicles/car.js'
import * as ville206 from '../src/assets/vehicles/ville206.js'
import * as golf from '../src/assets/vehicles/golf.js'
import * as lada from '../src/assets/vehicles/lada.js'
import * as corolla from '../src/assets/vehicles/corolla.js'
import * as volvo from '../src/assets/vehicles/volvo.js'
import * as yank from '../src/assets/vehicles/yank.js'

const boxOf = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o) }
const geoBox = mod => {
  const b = new THREE.Box3()
  for (const v of Object.values(mod)) if (v?.isBufferGeometry) { v.computeBoundingBox(); b.union(v.boundingBox) }
  return b
}

describe('human scale', () => {
  // (people keep the cars' old board scale, .8, while the cars are drawn at CAR_SIZE .9: the cars' models are being
  // redrawn to one scale, and people are sized on their own)
  test('HUMAN_SCALE is .8 (1.8 m human = 1.44 board units)', () => {
    expect(HUMAN_SCALE).toBe(.8)
    expect(HUMAN_H).toBeCloseTo(1.44, 6)
    expect(WORKER_SCALE).toBe(HUMAN_SCALE)
    expect(WORKER_H).toBe(HUMAN_H)
  })

  test('all standing human models are the same height (HUMAN_H)', () => {
    const p = boxOf(person(0, false))
    expect(p.min.y).toBeCloseTo(0, 2)
    expect(p.max.y).toBeCloseTo(HUMAN_H, 2)

    const w = boxOf(worker(0, 'stand'))
    expect(w.min.y).toBeGreaterThan(-.05)
    expect(w.max.y).toBeGreaterThan(HUMAN_H * .95)
    expect(w.max.y).toBeLessThan(HUMAN_H * 1.05)

    const fp = pitch().userData.game.players[0].p
    const fb = boxOf(fp)
    expect(fb.max.y - fb.min.y).toBeCloseTo(HUMAN_H, 2)

    const hp = rink().userData.players[0].p
    const hb = boxOf(hp)
    // rink player starts at local y = 0.2 (skates) up to 2.28, scaled by HUMAN_H / 2.28
    expect(hb.max.y - .3).toBeCloseTo(HUMAN_H, 2)

    // ice driller (3.95 unscaled) scaled by FISH_PERSON_SCALE
    expect(FISH_PERSON_SCALE * 3.95).toBeCloseTo(HUMAN_H, 2)
  })

  test('seated humans (watcher on stool) match standing HUMAN_H proportions (~75–85% tall)', () => {
    const g = watcher()
    g.scale.setScalar(WATCHER_SCALE)
    const b = boxOf(g)
    const h = b.max.y - b.min.y
    expect(h).toBeGreaterThan(HUMAN_H * .72)
    expect(h).toBeLessThan(HUMAN_H * .88)
  })
})

describe('car scale', () => {
  test('all detailed cars are built at 1 unit = 1 metre and scaled by CAR_SIZE, with distinct lengths per type', () => {
    const cars = [
      ['ville206', ville206],
      ['golf', golf],
      ['lada', lada],
      ['corolla', corolla],
      ['volvo', volvo],
      ['yank', yank],
    ]
    const lengths = []
    for (const [name, mod] of cars) {
      const sz = geoBox(mod).getSize(new THREE.Vector3())
      // real-world car dimensions in metres: 3.5–5.6 m long, 1.25–1.55 m tall, 1.65–2.3 m wide across the door mirrors
      expect(sz.x).toBeGreaterThan(3.5)
      expect(sz.x).toBeLessThan(5.6)
      expect(sz.y).toBeGreaterThan(1.25)
      expect(sz.y).toBeLessThan(1.55)
      expect(sz.z).toBeGreaterThan(1.65)
      expect(sz.z).toBeLessThan(2.3)
      // on the board (scaled by CAR_SIZE), a human (HUMAN_H) is taller than a car roof but shorter than half its length,
      // so a seated human (~0.55 * HUMAN_H torso+head) fits inside every car cabin
      expect(HUMAN_H).toBeGreaterThan(sz.y * CAR_SIZE)
      expect(HUMAN_H * .55).toBeLessThan(sz.y * CAR_SIZE)
      lengths.push([name, sz.x])
    }
    // different car types have different lengths (compact Peugeot 206 < Golf < Lada < Corolla < Volvo < American landyacht)
    for (let i = 1; i < lengths.length; i++) {
      expect(lengths[i][1]).toBeGreaterThan(lengths[i - 1][1])
    }
    expect(BOARD.ville().scale.x).toBeCloseTo(CAR_SIZE, 6)
  })

  test('instanced road car (carGeo) is also at CAR_SIZE scale and fits a seated human', () => {
    carGeo.computeBoundingBox()
    const sz = carGeo.boundingBox.getSize(new THREE.Vector3())
    expect(sz.x).toBeGreaterThan(3.5)
    expect(sz.x).toBeLessThan(5.0)
    expect(HUMAN_H * .55).toBeLessThan(sz.y * CAR_SIZE)
  })
})

test('winter fishing gear fits the anglers and the lines stay over the bores during a jig', () => {
  const scene = new THREE.Scene()
  const { plan, update } = buildFishing({ sdf: () => -10 }, scene)
  update(0, 1, false, true)
  const winter = scene.children.find(o => o.visible)
  const at = p => winter.children.find(o => o.position.x === p.x && o.position.z === p.z)
  const sled = at(plan.sled).geometry
  sled.computeBoundingBox()
  const size = sled.boundingBox.getSize(new THREE.Vector3()).divideScalar(HUMAN_SCALE)
  expect(size.x).toBeCloseTo(1.87, 1)
  expect(size.y).toBeCloseTo(.97, 1)
  for (const h of plan.holes) {
    const bore = new THREE.Box3().setFromObject(at(h), true)
    expect(bore.max.x - bore.min.x).toBeLessThan(.6)
    const line = at(h.fisher).userData.rod.userData.line
    for (const t of [0, .35, .7, 1.05, 1.4, 1.75, 2.1]) {
      update(t, 1, false, false)
      scene.updateMatrixWorld()
      const bounds = boxOf(line)
      expect(bounds.min.y).toBeLessThan(bore.max.y)
      for (const p of [bounds.min, bounds.max]) expect(Math.hypot(p.x - h.x, p.z - h.z)).toBeLessThan(.095)
    }
  }
})
