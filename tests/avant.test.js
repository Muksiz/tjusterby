// The player's Avant quattro: its size, its dials, its pace, and that all four wheels let go together on loose ground only
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { avantCar } from '../src/assets/vehicles/avant.js'
import { createCockpit } from '../src/assets/vehicles/cockpit.js'
import { supraCar } from '../src/assets/vehicles/supra.js'
import { createBox, driveKey } from '../src/world/m5drive.js'
import { CAR_SIZE } from '../src/world/vehicles.js'
import { AVANT_CAR, KMH, createCar, createSurface, driveStep, solidGrid } from '../src/world/walk.js'

const DT = 1 / 60, DEG = 180 / Math.PI
const flat = createSurface({ ground: () => 0 }), loose = { gravel: { surface: 'gravel' }, grass: { surface: 'ground' }, snow: { winter: 1 } }
const env = ({ surface = 'asphalt', winter = 0, wet = 0 } = {}) => ({ solids: solidGrid([]), water: () => false, bounds: null, winter, wet, surface: { ...flat, at: (x, z, top, out) => { const y = flat.at(x, z, top, out); if (out) out.surface = surface; return y } } })
// driven for so many seconds from kmh by keys(t, car); each(car, t) after every frame
function drive(kmh, seconds, keys, on, each) {
  const car = createCar(0, 0, 0, 0, 'avant'), E = env(on)
  car.v = kmh / KMH; if (kmh) car.box.gear = 2
  for (let t = 0; t < seconds; t += DT) { driveStep(car, { f: 0, s: 0, ...keys(t, car) }, DT, E); each?.(car, t) }
  return car
}
const most = (kmh, on) => { let m = 0, spin = 0; drive(kmh, 4, () => ({ f: 1, s: -1 }), on, c => { m = Math.max(m, Math.abs(c.slip) * DEG); spin = Math.max(spin, c.spin) }); return { slip: m, spin } }
const triangles = car => { let n = 0; car.traverse(o => { if (o.isMesh) n += (o.geometry.index ?? o.geometry.attributes.position).count / 3 }); return n }

describe('the Avant', () => {
  test('is as long, wide and tall as the real one, its axles where the driving has them, no heavier to draw than the Supra by much', () => {
    const car = avantCar(), { wheels } = car.userData
    expect((wheels[0].position.x - wheels[1].position.x) * CAR_SIZE).toBeCloseTo(AVANT_CAR.wheelbase, 2)
    expect(triangles(car)).toBeLessThan(triangles(supraCar()) * 1.25)
    for (const o of [...car.userData.beam, ...car.userData.flare, car.userData.flames, ...car.userData.glow]) o.removeFromParent()
    const size = new THREE.Box3().setFromObject(car, true).getSize(new THREE.Vector3())
    expect(size.x).toBeCloseTo(4.5, 0); expect(size.y).toBeGreaterThan(1.42); expect(size.y).toBeLessThan(1.65); expect(size.z).toBeLessThan(2.05)
  })
  test('the driver sees its dials over the wheel and the road over them', () => {
    const { group, screen, eye } = createCockpit('avant'), at = new THREE.Vector3(...eye), ray = new THREE.Raycaster()
    group.updateMatrixWorld()
    const { x, y, z } = screen.position
    for (const dz of [-.12, 0, .12]) for (const dy of [-.03, .04]) { ray.set(at, new THREE.Vector3(x, y + dy, z + dz).sub(at).normalize()); expect(ray.intersectObject(group)[0].object === screen).toBe(true) }
    ray.set(at, new THREE.Vector3(1, -.1, 0).normalize()); expect(ray.intersectObject(group)).toHaveLength(0)
  })
  test('has no stability control, and no key for it', () => {
    const b = createBox(() => .5, 'avant')
    expect(b.dsc).toBe(1); expect(driveKey(b, 'KeyV')).toBeFalsy(); expect(b.dsc).toBe(1)
  })
  test('is brisk, not fast: 100 km/h in seven to eight and a half seconds', () => {
    let at = 0; drive(0, 12, () => ({ f: 1 }), {}, (c, t) => { if (!at && c.v * KMH >= 100) at = t })
    expect(at).toBeGreaterThan(7); expect(at).toBeLessThan(8.5)
  })
})

describe('quattro', () => {
  test('on snow it gets away going straight on, and changes up out of first instead of spinning at the limiter', () => {
    let at = 0, top = 0, first = 0
    drive(0, 14, () => ({ f: 1 }), loose.snow, (c, t) => { if (!at && c.v * KMH >= 100) at = t; if (c.box.gear === 1) { first = t; top = Math.max(top, c.box.rpm) } })
    expect(at).toBeGreaterThan(8.5); expect(at).toBeLessThan(12.5); expect(first).toBeLessThan(5); expect(top).toBeLessThan(6500)
  })
  test('on asphalt, wet too, all the gas in a bend neither spins a wheel nor brings the tail out', () => {
    for (const on of [{}, { wet: 1 }]) for (const kmh of [50, 80]) { const m = most(kmh, on); expect(m.spin).toBeLessThan(.05); expect(m.slip).toBeLessThan(9) }
  })
  for (const [name, on] of Object.entries(loose)) {
    test(`on ${name} all four wheels slide on the gas in a bend, without spinning round`, () => {
      const m = most(50, on)
      expect(m.spin).toBeGreaterThan(.9); expect(m.slip).toBeGreaterThan(25); expect(m.slip).toBeLessThan(55)
      // (front and rear both past their best at the same time)
      let both = 0; drive(50, 4, () => ({ f: 1, s: -1 }), on, c => { if (c.workF > .85 && c.workR > 1.5) both += DT })
      expect(both).toBeGreaterThan(1)
    })
    test(`on ${name} a slide held on the gas keeps the engine where it pulls`, () => {
      // (thrown in with the handbrake, then steered against to about 30 degrees)
      for (const kmh of [50, 70]) {
        let low = 0, n = 0, wide = 0
        drive(kmh, 8, (t, c) => ({ f: 1, s: t < .5 ? -1 : Math.max(-1, Math.min(1, (Math.abs(c.slip) * DEG - 30) / 14)), handbrake: t > .3 && t < .7 }), on, (c, t) => { if (t > 1) { n++; if (c.box.rpm < 3000) low++; if (Math.abs(c.slip) * DEG > 14) wide++ } })
        expect(low / n).toBeLessThan(.08); expect(wide / n).toBeGreaterThan(.3)
      }
    })
    test(`on ${name} it pulls itself straight when the steering is let go on the gas`, () => {
      const car = drive(50, 4, t => ({ f: 1, s: t < 1.8 ? -1 : 0 }), on)
      expect(Math.abs(car.slip) * DEG).toBeLessThan(4); expect(car.v * KMH).toBeGreaterThan(45)
    })
  }
})
