// Cars outside a first-person place's windows: they drive the streets, and some stand by the houses
import * as THREE from 'three/webgpu'
import { Fn, attribute, float, mix, normalize, positionGeometry, smoothstep, varying, vec3, vec4 } from 'three/tsl'
import { rng } from '../../world/geo.js'
import { many } from '../oil/geometry.js'
import { buildPoints } from '../oil/glows.js'
import { CARS } from '../vehicles/car.js'
import { Bag, PANE } from './houses.js'

// Cars on the streets, and some that stand by the houses: one mesh, moved a few numbers a car a frame
// air: createDaylight's; ways: [{ line: [[x, z]], w }]; still: [[x, y, z, a, sx, sz]] parked ones, sx and sz how
// steeply the ground rises under them along x and z (none: level); N: how many drive; yAt(x, z, was): the
// road's height, was: what it was a moment ago
export function buildTraffic(air, ways, still, N, yAt) {
  const r = rng(745), roads = ways.map(s => { let l = 0; const d = s.line.map((p, i) => i ? l += Math.hypot(p[0] - s.line[i - 1][0], p[1] - s.line[i - 1][1]) : 0); return { ...s, d, l } }).filter(s => s.l > 60)
  if (!roads.length) N = 0
  if (!N && !still.length) return null
  const total = roads.reduce((a, s) => a + s.l, 0), cars = []
  for (let i = 0; i < N; i++) { let q = (i + r()) / N * total, k = 0; while (k < roads.length - 1 && q > roads[k].l) q -= roads[k++].l; cars.push({ way: roads[k], s: Math.min(q, roads[k].l), k: 0, v: r.range(8, 12.5) * (i % 2 ? 1 : -1) }) }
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
      for (let i = 0; i < N; i++) {
        const q = cars[i], { line, d, l, w: wide } = q.way
        q.s += q.v * dt; if (q.s < 0) { q.s += l; q.k = d.length - 2 } else if (q.s >= l) { q.s -= l; q.k = 0 }
        while (q.k > 0 && d[q.k] > q.s) q.k--
        while (q.k < d.length - 2 && d[q.k + 1] < q.s) q.k++
        const a = line[q.k], b = line[q.k + 1], e = d[q.k + 1] - d[q.k] || 1, t = (q.s - d[q.k]) / e, way = Math.sign(q.v), dx = (b[0] - a[0]) / e * way, dz = (b[1] - a[1]) / e * way, x = a[0] + (b[0] - a[0]) * t - dz * wide * .23, z = a[1] + (b[1] - a[1]) * t + dx * wide * .23, o = i * 4
        // (the ground under it, asked for now and then: a bridge keeps the height of its banks)
        if (q.y === undefined || (i + (q.n = (q.n ?? 0) + 1)) % 4 === 0) { q.to = yAt(x, z, q.to); q.y ??= q.to }
        q.y += (q.to - q.y) * Math.min(1, dt * 6)
        const size = Math.min(1, q.s / 7, (l - q.s) / 7)
        at[o] = x; at[o + 1] = q.y + .06; at[o + 2] = z; at[o + 3] = Math.atan2(-dz, dx); look[o + 3] = 1.32 * Math.max(0, size)
        const k = lamps * size
        points.set(i * 2, x + dx * 2.9, q.y + .95, z + dz * 2.9, 1.1 * (k > .05), 1.3 * k, 1.15 * k, .85 * k); points.set(i * 2 + 1, x - dx * 2.9, q.y + 1, z - dz * 2.9, .8 * (k > .05), .9 * k, .05 * k, .03 * k)
      }
      inst.attributes.iAt.needsUpdate = inst.attributes.iLook.needsUpdate = true; points.send()
    },
  }
}
