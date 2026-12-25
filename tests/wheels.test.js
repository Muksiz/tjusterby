// The player's car on the road as it is drawn: a gravel road's humps, a small road's ribbon and the terrain's flat
// triangles lie over the lines the road network keeps, and the car's wheels sank into them. Its wheels stand on the
// drawn surface (walk.js wheel, roadfloor.js top, terrain.js drawnAt), each on its own spring.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test, afterAll } from 'bun:test'
import * as THREE from 'three'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
import { createRoadLayer } from '../src/world/roadmesh.js'
import { createRoadFloor } from '../src/world/roadfloor.js'
import { drawnHeight, buildRegionBuffers, sampleRegionHeights } from '../src/world/terrain.js'
import { CAR, CAR_SPECS, createCar, createSurface, driveStep, solidGrid, standCar } from '../src/world/walk.js'

afterAll(restoreMap)

// how far each wheel's foot is over the drawn surface (below 0: sunk in), as firstperson.js draws the car and its wheels
function feet(car, surface) {
  const [f, b, w] = CAR_SPECS[car.kind].wheels, m = new THREE.Object3D(), v = new THREE.Vector3()
  m.rotation.order = 'YZX'
  m.position.set(car.x, car.y, car.z); m.rotation.set(-car.roll, car.h, car.pitch); m.updateMatrixWorld()
  return [[f, -w], [f, w], [b, -w], [b, w]].map(([x, z], k) => { v.set(x, car.ride[k], z).applyMatrix4(m.matrixWorld); return v.y - surface.wheel(v.x, v.z, car.y + 1.4) })
}
const env = surface => ({ solids: solidGrid([]), surface, water: () => false, bounds: { x0: -5000, z0: -5000, x1: 5000, z1: 5000 } })
const lone = (ground, tops = []) => createSurface({ ground, drawn: { ground, tops } })

describe('the drawn surface', () => {
  test('a road\'s height at a point, the highest under what is asked for, and gone with the road', () => {
    const f = createRoadFloor(), quad = (y0, y1) => new Float32Array([0, y0, 0, 0, y0, 40, 40, y1, 0, 40, y1, 0, 0, y0, 40, 40, y1, 40])
    f.set('road', [{ pos: quad(0, 4), idx: null, e: null }])
    expect(f.top(10, 20)).toBeCloseTo(1, 5)
    expect(f.top(35, 38)).toBeCloseTo(3.5, 5)
    expect(f.top(-1, 20)).toBe(-Infinity)
    f.set('bridge', [{ pos: quad(9, 9), idx: null, e: null }])
    expect(f.top(10, 20)).toBeCloseTo(9, 5)
    expect(f.top(10, 20, 3)).toBeCloseTo(1, 5)
    f.remove('bridge')
    expect(f.top(10, 20)).toBeCloseTo(1, 5)
    f.set('road', [{ pos: quad(2, 2), idx: null, e: null }])
    expect(f.top(10, 20)).toBeCloseTo(2, 5)
  })

  test('the ground is the terrain\'s own triangles', () => {
    const y = (x, z) => Math.sin(x * 1.3) + Math.cos(z * .9 + x), rect = { x0: -99, z0: -99, x1: 99, z1: 99 }
    for (const q of [.5, 2]) {
      const { pos, idx } = buildRegionBuffers(0, 0, 8, 8, q, sampleRegionHeights(0, 0, 8, 8, q, y, rect), rect, { x0: 0, z0: 0, w: 1, h: 1 })
      for (let t = 0; t < (8 / q) ** 2 * 6; t += 3) {
        const c = d => (pos[idx[t] * 3 + d] * .5 + pos[idx[t + 1] * 3 + d] * .3 + pos[idx[t + 2] * 3 + d] * .2)
        expect(drawnHeight(c(0), c(2), q, y)).toBeCloseTo(c(1), 4)
      }
    }
  })
})

describe('the car on it', () => {
  test('left standing on a slope, across a bank and on uneven ground, all four wheels touch', () => {
    for (const kind of ['m5', 'supra']) for (const ground of [x => x * .25, (x, z) => z * .2 - x * .1, (x, z) => .1 * Math.sin(x) * Math.cos(z)]) for (let h = 0; h < 6; h += .7) {
      const surface = lone(ground), car = createCar(3, 5, 0, h, kind)
      standCar(car, env(surface))
      for (const d of feet(car, surface)) expect(Math.abs(d)).toBeLessThan(.035)
    }
  })

  test('over a crest its belly stays clear of the ground', () => {
    const surface = lone(x => -.35 * Math.abs(x)), car = createCar(0, 0, 0, 0)
    standCar(car, env(surface))
    expect(car.y + CAR.belly).toBeGreaterThan(-.001)
  })

  test('a wheel out over a deck\'s edge doesn\'t tip the car over', () => {
    const surface = lone((x, z) => z > .5 ? -9 : 0), car = createCar(0, 0, 0, 0)
    standCar(car, env(surface))
    expect(Math.abs(car.roll)).toBeLessThan(.6)
  })

  test('stiff springs: at speed the wheels take part of the small bumps, at a crawl the body follows them', () => {
    const bumps = x => .05 * Math.sin(x * 1.1), surface = createSurface({ ground: () => 0, drawn: { ground: bumps, tops: [] } }), e = env(surface)
    const swing = v => {
      const car = createCar(0, 0, 0, 0)
      let lo = Infinity, hi = -Infinity, ride = 0
      for (let i = 0; i < 600; i++) {
        car.v = v
        driveStep(car, { f: 0, s: 0 }, 1 / 60, e)
        if (i < 120) continue
        lo = Math.min(lo, car.y); hi = Math.max(hi, car.y); ride = Math.max(ride, ...car.ride.map(Math.abs))
        expect(Math.min(...feet(car, surface))).toBeGreaterThan(-.03)
      }
      return { body: hi - lo, ride }
    }
    const slow = swing(1.5), fast = swing(20)
    expect(fast.body).toBeLessThan(slow.body * .6)
    expect(fast.body).toBeGreaterThan(slow.body * .1)
    expect(fast.ride).toBeLessThan(.12)
  })

  test('on the main map\'s gravel roads no wheel sinks in, standing or driving', () => {
    const { L } = mainMap(), { floor } = createRoadLayer(L, new THREE.Group())
    const ground = (x, z) => L.height(x, z), yAt = (x, z, q) => Math.min(ground(x, z), floor.at(x, z, q))
    const surface = createSurface({ ground, roads: L.roads, segments: L.net.N.segs, shapes: L.net.shapes, drawn: { ground: (x, z) => drawnHeight(x, z, .5, yAt), tops: [floor.top] } })
    const e = env(surface)
    let stood = 0, sunk = 0, worst = 0, line = 0, drove = 0, deep = 0
    for (const s of Object.values(L.net.N.segs)) {
      if (s.type !== 'grus') continue
      for (let i = 1; i < s.pts.length; i++) {
        const [x0, z0] = s.pts[i - 1], [x, z] = s.pts[i], h = Math.atan2(z0 - z, x - x0)
        const car = createCar((x + x0) / 2, (z + z0) / 2, 0, h)
        standCar(car, e)
        stood++
        const low = Math.min(...feet(car, surface))
        worst = Math.min(worst, low)
        if (low < -.04) sunk++
        // (as it was: at the height of the road's line)
        if (surface.wheel(car.x, car.z) - surface.at(car.x, car.z) > .12) line++
        if (i % 12 === 1) {
          car.v = 12
          for (let k = 0; k < 40; k++) { driveStep(car, { f: .4, s: 0, handbrake: false }, 1 / 60, e); drove++; if (Math.min(...feet(car, surface)) < -.05) deep++ }
        }
      }
    }
    expect(stood).toBeGreaterThan(300)
    expect(line).toBeGreaterThan(stood * .3)
    expect(sunk / stood).toBeLessThan(.01)
    expect(deep / drove).toBeLessThan(.01)
  })
})
