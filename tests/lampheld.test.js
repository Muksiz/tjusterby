// No lamp floats in the air: those on the big map's refinery hang from something, a home's light shines from the lamp on
// its wall, and the lamps of far houses sit on their walls (the refinery level's own: oil.test.js).
import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'
import { homeGeos, homeLamps } from '../src/assets/buildings/homes.js'
import { unitParts } from '../src/assets/buildings/refinerysite.js'
import { wallLamp } from '../src/assets/oil/land.js'
import { UNITS } from '../src/world/refineryplan.js'
import { rng } from '../src/world/geo.js'

const tri = new THREE.Triangle(), near = new THREE.Vector3()
// how far it is from a point to the nearest of these geometries' triangles
function gap(p, geos) {
  let least = Infinity
  for (const g of geos) {
    g.computeBoundingBox()
    if (g.boundingBox.distanceToPoint(p) > least) continue
    const P = g.attributes.position, n = g.index?.count ?? P.count, at = k => g.index?.getX(k) ?? k
    for (let k = 0; k < n; k += 3) { tri.a.fromBufferAttribute(P, at(k)); tri.b.fromBufferAttribute(P, at(k + 1)); tri.c.fromBufferAttribute(P, at(k + 2)); least = Math.min(least, tri.closestPointToPoint(p, near).distanceTo(p)) }
  }
  return least
}

test("every lamp of the refinery's process units is held by something", () => {
  let n = 0
  for (const u of UNITS) {
    const parts = unitParts(u)
    for (const l of parts.lamps) { l.computeBoundingBox(); expect(gap(l.boundingBox.getCenter(new THREE.Vector3()), parts)).toBeLessThan(.2); n++ }
  }
  expect(n).toBeGreaterThan(UNITS.length * 4)
})

test("a home's lamps are where its walls have them", () => {
  let n = 0
  for (const name of Object.keys(HOME_STYLES)) {
    const { lit } = homeGeos(name)
    for (const l of homeLamps(name)) { expect(gap(new THREE.Vector3(l.x, l.y, l.z), [lit])).toBeLessThan(.02); n++ }
  }
  expect(n).toBeGreaterThan(10)
})

test("a far house's lamp sits on its front or back wall, whichever way it is turned", () => {
  const r = rng(7)
  for (let i = 0; i < 200; i++) {
    const h = { x: r.range(-90, 90), y: 3, z: r.range(-90, 90), a: r.range(-3, 3), w: r.range(4, 14), d: r.range(4, 9), h: r.range(2, 7) }, l = wallLamp(h, r)
    const x = l.x - h.x, z = l.z - h.z, c = Math.cos(h.a), s = Math.sin(h.a)
    expect(Math.abs(x * s + z * c)).toBeCloseTo(h.d / 2 + .1); expect(Math.abs(x * c - z * s)).toBeLessThan(h.w / 2); expect(l.y - h.y).toBeLessThan(h.h)
  }
})
