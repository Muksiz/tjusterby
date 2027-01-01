// The player's first car, the Passat: its size, its instruments, its pace, and that it stays in line
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { createCockpit } from '../src/assets/vehicles/cockpit.js'
import { passatCar } from '../src/assets/vehicles/passat.js'
import { supraCar } from '../src/assets/vehicles/supra.js'
import { createBox, driveKey } from '../src/world/m5drive.js'
import { CAR_SIZE } from '../src/world/vehicles.js'
import { KMH, PASSAT_CAR, createCar, createSurface, driveStep, solidGrid } from '../src/world/walk.js'

const DT = 1 / 60, flat = createSurface({ ground: () => 0 })
function drive(kind, kmh, seconds, keys, { wet = 0, winter = 0 } = {}, each) {
  const car = createCar(0, 0, 0, 0, kind), E = { solids: solidGrid([]), water: () => false, bounds: null, winter, wet, surface: flat }
  car.v = kmh / KMH; if (kmh) car.box.gear = 2
  for (let t = 0; t < seconds; t += DT) { driveStep(car, { f: 0, s: 0, ...keys }, DT, E); each?.(car, t) }
  return car
}
const to100 = kind => { let at = Infinity; drive(kind, 0, 14, { f: 1 }, {}, (c, t) => { if (at === Infinity && c.v * KMH >= 100) at = t }); return at }
const triangles = car => { let n = 0; car.traverse(o => { if (o.isMesh) n += (o.geometry.index ?? o.geometry.attributes.position).count / 3 }); return n }

describe('the Passat', () => {
  test('is as long, wide and tall as the real one, its axles where the driving has them, no heavier to draw than the Supra by much', () => {
    const car = passatCar(), { wheels } = car.userData
    expect((wheels[0].position.x - wheels[1].position.x) * CAR_SIZE).toBeCloseTo(PASSAT_CAR.wheelbase, 2)
    expect(triangles(car)).toBeLessThan(triangles(supraCar()) * 1.5)
    for (const o of [...car.userData.beam, ...car.userData.flare, car.userData.flames, ...car.userData.glow]) o.removeFromParent()
    const size = new THREE.Box3().setFromObject(car, true).getSize(new THREE.Vector3())
    expect(size.x).toBeGreaterThan(4.7); expect(size.x).toBeLessThan(4.95); expect(size.y).toBeGreaterThan(1.45); expect(size.y).toBeLessThan(1.6); expect(size.z).toBeLessThan(2.15)
  })
  test('the driver sees its dials over the wheel and the road over them', () => {
    const { group, screen, eye } = createCockpit('passat'), at = new THREE.Vector3(...eye), ray = new THREE.Raycaster()
    group.updateMatrixWorld()
    const { x, y, z } = screen.position
    for (const dz of [-.12, 0, .12]) for (const dy of [-.03, .04]) { ray.set(at, new THREE.Vector3(x, y + dy, z + dz).sub(at).normalize()); expect(ray.intersectObject(group)[0].object === screen).toBe(true) }
    ray.set(at, new THREE.Vector3(1, -.1, 0).normalize()); expect(ray.intersectObject(group)).toHaveLength(0)
  })
  test('is the slowest of the player\'s own: 100 km/h in eight and a half to ten seconds, and no more than 215', () => {
    const t = to100('passat')
    expect(t).toBeGreaterThan(8.5); expect(t).toBeLessThan(10)
    for (const kind of ['avant', 'supra', 'm5', 's1000rr']) expect(to100(kind), kind).toBeLessThan(t)
    const v = drive('passat', 180, 60, { f: 1 }).v * KMH; expect(v).toBeGreaterThan(195); expect(v).toBeLessThan(217)
  })
  test('with its stability control on the tail stays in, on all the gas in a bend, in rain and snow too; V turns it off', () => {
    for (const on of [{}, { wet: 1 }, { winter: 1 }]) { let most = 0; drive('passat', 60, 4, { f: 1, s: -1 }, on, c => { most = Math.max(most, Math.abs(c.slip)) }); expect(most).toBeLessThan(.25) }
    const b = createBox(() => .5, 'passat'); expect(b.dsc).toBe(0); expect(driveKey(b, 'KeyV')).toBe(true); expect(b.dsc).toBe(1)
  })
})
