// The vehicle models (src/assets/vehicles/): every kind builds on its own, at its own size, facing +x on the ground,
// with the lamps and parts the world drives; the world's MODELS are the same models sized for the board.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { RAIL_K } from '../src/world/rail.js'
import { MODELS as ASSETS } from '../src/assets/vehicles/models.js'
import { sopbil } from '../src/assets/vehicles/rubbishTruck.js'
// (with the rubbish truck, which only Lovisa loads)
const MODELS = { ...ASSETS, sopbil }
import { carGeo } from '../src/assets/vehicles/car.js'
import { airliner, STROBE, BEACON } from '../src/assets/vehicles/airliner.js'
import { headlights } from '../src/assets/vehicles/lights.js'
import { KINGPIN } from '../src/assets/vehicles/tanker.js'
import { MODELS as BOARD, CAR_SIZE, BIG_SIZE } from '../src/world/vehicles.js'

const KINDS = [['traktor'], ['lastbil', 0], ['lastbil', 3], ['dumper'], ['dragbil'], ['lavett'], ['digger'], ['sopbil'], ['buss'], ['tagCar', 'lok', true], ['tagCar', 'vagnp'], ['tagCar', 'dv12', true], ['tagCar', 'godsvagn'], ['ville']]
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
    expect(BOARD.tagCar('vagn').scale.x).toBeCloseTo(RAIL_K); expect(MODELS.tagCar('vagn').scale.x).toBe(1)
  })
  test('the road car (the Oktania): its paint and the rest apart, so the tint stays off the wheels; lamps at its ends, the right indicators only (mirrored for the left)', async () => {
    const { carRestGeo, carParkedGeo, carLamps, carBlinkGeo, CAR_HEAD, carParts } = await import('../src/assets/vehicles/car.js')
    const box = g => new THREE.Box3().setFromBufferAttribute(g.attributes.position)
    const all = box(carGeo).union(box(carRestGeo))
    expect(all.max.x - all.min.x).toBeCloseTo(4.3, 1); expect(all.min.y).toBeCloseTo(0, 2)
    // (the wheels and the glass are the rest's, in their own colours: none of the paint's is dark)
    const col = carGeo.attributes.color
    for (let i = 0; i < col.count; i++) expect(col.getX(i)).toBeGreaterThan(.9)
    expect(box(carLamps.front).min.x).toBeGreaterThan(all.max.x - .4); expect(box(carLamps.rear).max.x).toBeLessThan(all.min.x + .4)
    expect(box(carBlinkGeo).min.z).toBeGreaterThan(0)
    expect(CAR_HEAD.x).toBeCloseTo(box(carLamps.front).max.x, 5); expect(CAR_HEAD.z).toBeGreaterThan(.3)
    // (parked: the two, each car in both, the paint with its colour)
    const g = carParts([{ x: 0, y: 0, z: 0, color: 0xc8312a }, { x: 5, y: 0, z: 0, color: 0x2f6fb3 }])
    // (the paint, coloured, and the rest, not, of each model there is a car of; the two cars between them)
    expect(g.children.length % 2).toBe(0); expect(g.children.length).toBeLessThanOrEqual(4); expect(g.children.filter((m, k) => k % 2 === 0).reduce((t, m) => t + m.count, 0)).toBe(2)
    expect(g.children.some((m, k) => k % 2 === 0 && m.instanceColor)).toBe(true); expect(g.children.some((m, k) => k % 2 === 1 && m.instanceColor)).toBe(false)
    // (a parked car has its lamps' glass, unlit, where the traffic's lamps go: no holes in its nose and tail)
    const parked = box(carParkedGeo)
    expect(parked.max.x).toBeGreaterThanOrEqual(box(carLamps.front).max.x - 1e-6); expect(parked.min.x).toBeLessThanOrEqual(box(carLamps.rear).min.x + 1e-6)
    expect(carParkedGeo.attributes.position.count).toBeGreaterThan(carRestGeo.attributes.position.count)
  })
  test("the road cars: the old ones the Oktania (halogen), the modern ones the Bassat (LED); parked, about a third the Oktania, the same car always the same", async () => {
    const { CARS, carModel, carParts } = await import('../src/assets/vehicles/car.js')
    expect(carModel(true)).toBe(CARS.oktania); expect(carModel(false)).toBe(CARS.bassat)
    const box = g => new THREE.Box3().setFromBufferAttribute(g.attributes.position)
    const B = CARS.bassat, all = box(B.paint).union(box(B.rest))
    expect(all.max.x - all.min.x).toBeCloseTo(4.8, 1); expect(all.min.y).toBeCloseTo(0, 1)
    // (its lamps: LED headlights at the front, its tail lamp a bar across the back)
    expect(box(B.lamps.front).min.x).toBeGreaterThan(all.max.x - .4); expect(B.head.z).toBeGreaterThan(.5)
    const tail = box(B.lamps.rear); expect(tail.max.x).toBeLessThan(all.min.x + .3); expect(tail.max.z - tail.min.z).toBeGreaterThan(1.2)
    expect(box(B.blink).min.z).toBeGreaterThan(0)
    // (parked: a deterministic mix)
    const items = Array.from({ length: 400 }, (_, i) => ({ x: i * 5.3, y: 0, z: (i % 17) * 3.1, color: 0xc8312a }))
    const g = carParts(items), n = M => g.children.filter(m => m.geometry === M.paint).reduce((t, m) => t + m.count, 0)
    const count = Object.fromEntries(Object.keys(CARS).map(k => [k, n(CARS[k])]))
    expect(Object.values(count).reduce((a, b) => a + b, 0)).toBe(400)
    // (each model about its share: the Oktania .3 × .53, the Bassat and the Busaru .7 × .4, the Baris .3 × .47 + .7 × .2)
    const share = { oktania: .3 * .25, bassat: .7 * .43, busaru: .7 * .43, baris: .3 * .33 + .7 * .14, betta: .3 * .42 }
    for (const k of Object.keys(share)) expect(Math.abs(count[k] / 400 - share[k])).toBeLessThan(.08)
    expect(carParts(items).children.map(m => m.count)).toEqual(g.children.map(m => m.count))
  })
  test('a parked car may be given its model; parked tankers are two meshes however many they are', async () => {
    const { ROAD_MODELS, carParts } = await import('../src/assets/vehicles/car.js'), { parkedTankers } = await import('../src/assets/vehicles/tanker.js')
    for (const [model, m] of ROAD_MODELS.entries()) expect(carParts([{ x: 3, y: 0, z: 8, model, color: 0xffffff }]).children[0].geometry).toBe(m.M.paint)
    const g = parkedTankers([0, 5, 10].map(x => ({ x, y: 0, z: 0 })))
    expect(g.children.map(m => m.count)).toEqual([3, 3])
  })
  test("the Busaru: a modern car with LED lamps only, taller than the others", async () => {
    const { CARS, ROAD_MODELS, roadModel } = await import('../src/assets/vehicles/car.js')
    const box = g => new THREE.Box3().setFromBufferAttribute(g.attributes.position)
    const B = CARS.busaru, all = box(B.paint).union(box(B.rest)), size = all.getSize(new THREE.Vector3())
    expect(size.x).toBeGreaterThan(4); expect(size.x).toBeLessThan(4.9); expect(all.min.y).toBeCloseTo(0, 1)
    const okt = box(CARS.oktania.paint).union(box(CARS.oktania.rest))
    expect(size.y).toBeGreaterThan(okt.getSize(new THREE.Vector3()).y)
    expect(box(B.lamps.front).min.x).toBeGreaterThan(all.max.x - .5); expect(box(B.lamps.rear).max.x).toBeLessThan(all.min.x + .5)
    expect(ROAD_MODELS[2].M).toBe(B); expect(ROAD_MODELS[2].old).toBe(0); expect(ROAD_MODELS[2].led).toBeGreaterThan(0)
    expect(roadModel(true, .2)).toBe(0); expect(roadModel(false, .2)).toBe(1); expect(roadModel(false, .5)).toBe(2)
  })
  test("the Baris: a small hatchback, half with halogens and half with LEDs; the old cars the Oktania or the Baris, the modern ones the Bassat, the Busaru or the Baris", async () => {
    const { CARS, ROAD_MODELS, roadModel, LAMP_SETS, lampSet } = await import('../src/assets/vehicles/car.js')
    const box = g => new THREE.Box3().setFromBufferAttribute(g.attributes.position)
    const B = CARS.baris, all = box(B.paint).union(box(B.rest)), size = all.getSize(new THREE.Vector3())
    expect(size.x).toBeGreaterThan(3); expect(size.x).toBeLessThan(4.3); expect(all.min.y).toBeCloseTo(0, 1)
    expect(box(B.lamps.front).min.x).toBeGreaterThan(all.max.x - .5); expect(box(B.lamps.rear).max.x).toBeLessThan(all.min.x + .5)
    expect(ROAD_MODELS[3].M).toBe(B)
    // (as the traffic picks them: 30 % old cars; the Baris's halogen and LED ones about as many)
    let halo = 0, led = 0
    const seen = new Set()
    for (let i = 0; i < 20000; i++) {
      const old = (i * .6180339887) % 1 < .3, mi = roadModel(old, (i * .7548776662) % 1)
      seen.add(ROAD_MODELS[mi].name + (old ? '-old' : '-led'))
      if (ROAD_MODELS[mi].name === 'baris') { if (old) halo++; else led++ }
      expect(lampSet(mi, old)).toBeGreaterThanOrEqual(0)
    }
    expect(Math.abs(halo - led) / (halo + led)).toBeLessThan(.08)
    expect([...seen].sort()).toEqual(['baris-led', 'baris-old', 'bassat-led', 'betta-old', 'busaru-led', 'oktania-old'])
    // (a lamp mesh for each model and lamp it comes with, no more)
    expect(LAMP_SETS.length).toBe(6)
  })
  test("the Betta: an old saloon with halogens, the commonest of the old cars, then the Baris, then the Oktania", async () => {
    const { CARS, ROAD_MODELS, roadModel } = await import('../src/assets/vehicles/car.js')
    const box = g => new THREE.Box3().setFromBufferAttribute(g.attributes.position)
    const B = CARS.betta, all = box(B.paint).union(box(B.rest)), size = all.getSize(new THREE.Vector3())
    expect(size.x).toBeGreaterThan(3.5); expect(size.x).toBeLessThan(4.5); expect(all.min.y).toBeCloseTo(0, 1)
    expect(box(B.lamps.front).min.x).toBeGreaterThan(all.max.x - .5); expect(box(B.lamps.rear).max.x).toBeLessThan(all.min.x + .5)
    const i = ROAD_MODELS.findIndex(m => m.name === 'betta')
    expect(ROAD_MODELS[i].M).toBe(B); expect(ROAD_MODELS[i].led).toBe(0)
    // (the old cars, as the traffic picks them: the Betta most often, the Oktania least, but not rarely)
    const n = { oktania: 0, baris: 0, betta: 0 }
    for (let k = 0; k < 1000; k++) n[ROAD_MODELS[roadModel(true, (k + .5) / 1000)].name]++
    expect(n.betta).toBeGreaterThan(n.baris); expect(n.baris).toBeGreaterThan(n.oktania); expect(n.oktania).toBeGreaterThan(200)
    expect(n.oktania + n.baris + n.betta).toBe(1000)
  })

  test("the airliner (Tinkercad): on its wheels, nose to +x; red on the left wingtip, green on the right; its gear folds up; strobes and beacons flash", () => {
    // (its meshes' bounds: the glows round the lamps are sprites, not counted)
    const meshBox = o => { o.updateMatrixWorld(true); const b = new THREE.Box3(); o.traverse(m => m.isMesh && m.visible && o.visible && b.expandByObject(m)); return b }
    const g = airliner(), box = meshBox(g)
    expect(box.min.y).toBeCloseTo(0, 1); expect(box.max.x - box.min.x).toBeCloseTo(23, 0)
    // (red: the left, port, wingtip, -z with the nose at +x; green the right)
    const lampAt = c => g.children.filter(m => m.isMesh && m.material.emissive?.getHex() === c).map(m => (m.geometry.computeBoundingBox(), m.geometry.boundingBox.getCenter(new THREE.Vector3())))
    expect(lampAt(0xff2a1a)[0].z).toBeLessThan(-5); expect(lampAt(0x2aff5a)[0].z).toBeGreaterThan(5)
    // (gear: stowed, it is gone and the plane's lowest point rises)
    g.userData.gearDown(0)
    const up = new THREE.Box3(); g.updateMatrixWorld(true); g.traverseVisible(m => m.isMesh && up.expandByObject(m))
    expect(up.min.y).toBeGreaterThan(.15)
    g.userData.gearDown(1)
    const lit = (size, t, st) => { g.userData.lights(t, st); return g.children.filter(m => m.isSprite && m.visible && m.scale.x === size).length }
    // (the strobes: lit at the start of a cycle and again a moment later, dark between; engines off, never)
    expect(lit(4, 0, { running: true })).toBe(2); expect(lit(4, .1, { running: true })).toBe(0)
    expect(lit(4, .18, { running: true })).toBe(2); expect(lit(4, STROBE * .6, { running: true })).toBe(0)
    expect(lit(4, 0, { running: false })).toBe(0)
    // (the beacons: top and bottom flash half a beat apart, one at a time)
    expect(lit(3, 0, { running: true })).toBe(1); expect(lit(3, BEACON / 2, { running: true })).toBe(1); expect(lit(3, BEACON / 4, { running: true })).toBe(0)
    // (the landing lights only when low)
    expect(lit(3.5, .5, { running: true, landing: true })).toBe(1); expect(lit(3.5, .5, { running: true })).toBe(0)
    // (parked: no glows ever)
    const p = airliner({ parked: true }); p.userData.lights(0, { running: true, landing: true })
    expect(p.children.some(m => m.isSprite && m.visible)).toBe(false)
  })
})
