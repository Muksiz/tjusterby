// Cars outside a first-person place's windows: they drive the streets, and some stand by the houses
import * as THREE from 'three/webgpu'
import { Fn, attribute, float, mix, normalize, positionGeometry, smoothstep, varying, vec3, vec4 } from 'three/tsl'
import { rng } from '../../world/geo.js'
import { createDriving } from '../../world/drivepast.js'
import { many } from '../oil/geometry.js'
import { buildPoints } from '../oil/glows.js'
import { CARS } from '../vehicles/car.js'
import { Bag, PANE } from './houses.js'

// Cars on the streets, and some that stand by the houses: one mesh, moved a few numbers a car a frame
// air: createDaylight's; ways: [{ line: [[x, z]], w }]; still: [[x, y, z, a, sx, sz]] parked ones, sx and sz how
// steeply the ground rises under them along x and z (none: level); N: how many drive (null: as many as the ways' own `cars`
// say); yAt(x, z, was): the road's height, was: what it was a moment ago. How they drive: world/drivepast.js
export function buildTraffic(air, ways, still, N, yAt) {
  const r = rng(745), { cars, step } = createDriving(ways, { N, r, yAt })
  N = cars.length
  if (!N && !still.length) return null
  const M = N + still.length, at = new Float32Array(M * 4), look = new Float32Array(M * 4), lie = new Float32Array(M * 2), PAINTS = [0xd8d9d6, 0x2b2d31, 0x8d9297, 0x9c2a22, 0x2d4a72, 0x3c5844, 0xc9b27a, 0xeceae2], c = new THREE.Color(), points = buildPoints(air, N * 2)
  for (let i = 0; i < M; i++) { c.setHex(r.pick(PAINTS)); look.set([c.r, c.g, c.b, 1.32], i * 4) }
  still.forEach((q, i) => { at.set(q.slice(0, 4), (N + i) * 4); lie.set(q.slice(4, 6), (N + i) * 2) })
  const bag = new Bag(), I = new THREE.Matrix4(); bag.take(CARS.oktania.paint, I, { what: PANE }); bag.take(CARS.oktania.parked, I)
  const g = bag.geometry(), inst = many(g, M, { iAt: [at, 4], iLook: [look, 4], iLie: [lie, 2] }), m = air.material(), A = attribute('iAt', 'vec4'), L = attribute('iLook', 'vec4'), cs = A.w.cos(), sn = A.w.sin(), turn = v => vec3(v.x.mul(cs).add(v.z.mul(sn)), v.y, v.z.mul(cs).sub(v.x.mul(sn)))
  const flat = turn(positionGeometry.mul(L.w)), w = flat.add(vec3(0, flat.xz.dot(attribute('iLie', 'vec2')), 0)).add(A.xyz); m.positionNode = w
  m.colorNode = Fn(() => { const p = varying(w), n = normalize(varying(turn(attribute('nrm', 'vec4').xyz))), q = varying(attribute('col', 'vec4')).rgb, body = varying(attribute('aux', 'vec4')).x.greaterThan(.2).select(1, 0); return vec4(air.veil(air.shade({ p, n, albedo: mix(q.mul(q), varying(L).rgb, body).mul(.85), gloss: float(.8) }).add(air.u.zenith.mul(smoothstep(.2, 1, n.y)).mul(.08)), p), 1) })()
  const mesh = new THREE.Mesh(inst, m); mesh.name = 'cars'; mesh.frustumCulled = false; points.mesh.name = 'car lamps'
  return {
    meshes: [mesh, points.mesh],
    update(dt, lamps) {
      step(dt)
      for (let i = 0; i < N; i++) {
        const { x, y, z, a, size } = cars[i], o = i * 4, k = lamps * size
        look[o + 3] = 1.32 * size
        if (size) { at[o] = x; at[o + 1] = y + .06; at[o + 2] = z; at[o + 3] = a }
        const dx = size && Math.cos(a) * 2.9, dz = size && -Math.sin(a) * 2.9, h = size && y
        points.set(i * 2, x + dx, h + .95, z + dz, 1.1 * (k > .05), 1.3 * k, 1.15 * k, .85 * k); points.set(i * 2 + 1, x - dx, h + 1, z - dz, .8 * (k > .05), .9 * k, .05 * k, .03 * k)
      }
      inst.attributes.iAt.needsUpdate = inst.attributes.iLook.needsUpdate = true; points.send()
    },
  }
}
