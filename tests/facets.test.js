// The faceted bodies of the player's two cars (assets/vehicles/facets.js): flat-shaded, light, and alike on both sides.
import '../scripts/lib/canvas-stub.js'
import * as THREE from 'three/webgpu'
import { describe, expect, test } from 'bun:test'
import { hull, panels, wrap } from '../src/assets/vehicles/facets.js'
import { playerCar } from '../src/assets/vehicles/m5.js'
import { damageCar } from '../src/assets/vehicles/playercar.js'
import { supraCar } from '../src/assets/vehicles/supra.js'

const flat = geo => {
  const n = geo.attributes.normal, p = geo.attributes.position, [a, b, c, na, nb, nc] = Array.from({ length: 6 }, () => new THREE.Vector3())
  let worst = 1
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a)
    if (b.cross(c).length() < 1e-7) continue
    b.normalize(); na.fromBufferAttribute(n, i); nb.fromBufferAttribute(n, i + 1); nc.fromBufferAttribute(n, i + 2)
    worst = Math.min(worst, b.dot(na), b.dot(nb), b.dot(nc))
  }
  return worst
}

for (const [name, make] of [['M5', playerCar], ['Supra', supraCar]]) describe(name, () => {
  test('every panel is flat-shaded, dented or not, and the car is light to draw', () => {
    const car = make(), { damageMeshes } = car.userData
    let triangles = 0
    car.userData.exterior.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3 })
    expect(triangles).toBeLessThan(15000)
    for (const m of damageMeshes) expect(flat(m.geometry)).toBeGreaterThan(.999)
    damageCar(car, { lx: 1.8, lz: .1, severity: .8 })
    for (const m of damageMeshes) expect(flat(m.geometry)).toBeGreaterThan(.999)
  })

  test('what is seen from in front, behind and the side is the same on the left as on the right', () => {
    const { exterior, materials, damageMeshes } = make().userData, ray = new THREE.Raycaster()
    exterior.updateMatrixWorld(true)
    const hit = (from, dir) => { ray.set(new THREE.Vector3(...from), new THREE.Vector3(...dir)); return ray.intersectObjects(damageMeshes)[0] }
    let trim = 0
    const same = (a, b) => {
      expect(!!a).toBe(!!b)
      if (!a) return
      expect(a.distance).toBeCloseTo(b.distance, 3)
      expect(a.object === b.object).toBe(true)
      if (a.object.material === materials.trim) trim++
    }
    // (away from the badges and the stripes, which are only on one side, and the edges between two faces)
    for (const dir of [-1, 1]) for (const y of [.27, .347, .431, .533, .671]) for (const z of [.587, .683, .757, .803]) same(hit([-dir * 4, y, z], [dir, 0, 0]), hit([-dir * 4, y, -z], [dir, 0, 0]))
    for (const y of [.453, .637, .937, 1.043, 1.127]) for (let x = -2; x < 2; x += .213) same(hit([x, y, 3], [0, 0, -1]), hit([x, y, -3], [0, 0, 1]))
    expect(trim).toBeGreaterThan(30)
  })
})

test('an outline is laid on every face under it, just off it, and on none that looks another way', () => {
  const section = (x, back = 0) => ({ x, bottom: .2, low: .8, waist: [.6, .9 - back], shoulder: [.8, .8], top: [.9, .7], crown: 0 })
  const ends = { flat: .4, mid: .5, back: .3, lean: .1 }
  const body = hull({ sections: [{ ...section(-2), ends }, section(0), { ...section(2), ends }], arches: [], paint: 1, under: 2 })
  const square = wrap(3, body, 'front', .01, [[.2, .3], [.6, .3], [.6, .45], [.2, .45]])
  // the flat middle (at x 2) and the slanted corner, moved forward by .01, its whole area kept seen from in front
  let area = 0
  for (const { points } of square) for (let i = 2; i < points.length; i++) {
    const [a, b, c] = [points[0], points[i - 1], points[i]]
    area += Math.abs((b[2] - a[2]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[2] - a[2])) / 2
  }
  expect(area).toBeCloseTo(.4 * .15, 6)
  for (const { points } of square) for (const [x, , z] of points) expect(x).toBeCloseTo(2.01 - .3 * Math.max(0, z - .4) / .5, 1)
  expect(wrap(3, body, 'front', .01, [[2, .3], [3, .3], [3, .5]])).toHaveLength(0)
  expect(panels(square, -1)).toHaveLength(square.length)
})
