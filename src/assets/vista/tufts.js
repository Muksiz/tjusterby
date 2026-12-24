// Grass and grain outside a first-person place's windows: clumps of standing blades (world/plants.js clumpGeometry), instanced
// in squares of the ground, lit as the ground they stand on
import * as THREE from 'three/webgpu'
import { Fn, attribute, mix, positionGeometry, positionWorld, sin, smoothstep, varying, vec3, vec4 } from 'three/tsl'
import { clumpGeometry } from '../../world/plants.js'
import { turned } from '../oil/air.js'
import { many } from '../oil/geometry.js'

// list: [{ x, y, z, a, s, c: [r, g, b] linear }]; shape: clumpGeometry's; shadows: shadows.js's; tint(colour): what the season
// makes of it. Returns the group they are in; its sight(eye) says which squares are drawn
export function buildTufts(air, list, shape, { shadows = null, tint = c => c, name = 'tufts', reach = Infinity, square = 26 } = {}) {
  const group = new THREE.Group(), { u } = air, A = attribute('iAt', 'vec4'), H = attribute('iHow', 'vec4'), P = positionGeometry, m = air.material(THREE.DoubleSide), tall = shape.height, far = []
  const lean = P.y.mul(P.y).div(tall).mul(.11), blow = sin(u.time.mul(1.1).add(A.x.mul(.17)).add(A.z.mul(.11))).mul(.6).add(sin(u.time.mul(2.7).add(A.x)).mul(.2)).mul(lean), w = turned(P.mul(A.w), H.w).add(A.xyz).add(vec3(blow, 0, blow.mul(-.6)))
  m.positionNode = w
  // (lit at the corners; dark down among the stems)
  const up = vec3(0, 1, 0), lit = varying(air.shade({ p: w, n: up, albedo: vec3(1), wrap: .02 })), dim = varying(air.shade({ p: w, n: up, albedo: vec3(.9), wrap: -.999 })), tone = varying(attribute('color', 'vec3')), high = varying(P.y.div(tall)), own = tint(varying(H.xyz))
  m.colorNode = Fn(() => vec4(air.veil(own.mul(tone).mul(smoothstep(-.1, .95, high).mul(.85).add(.22)).mul(shadows ? mix(lit, dim, shadows.at(positionWorld.xz)) : lit), positionWorld), 1))()
  const g = clumpGeometry(shape), cells = new Map()
  for (const q of list) { const k = `${Math.floor(q.x / square)},${Math.floor(q.z / square)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q) }
  for (const c of cells.values()) {
    const at = new Float32Array(c.length * 4), how = new Float32Array(c.length * 4), box = new THREE.Box3(), v = new THREE.Vector3()
    c.forEach((q, i) => { at.set([q.x, q.y, q.z, q.s], i * 4); how.set([...q.c, q.a], i * 4); box.expandByPoint(v.set(q.x, q.y, q.z)) })
    const ball = box.getBoundingSphere(new THREE.Sphere()); ball.radius += tall * 1.6
    const mesh = new THREE.Mesh(many(g, c.length, { iAt: [at, 4], iHow: [how, 4] }, ball), m); mesh.name = name; mesh.matrixAutoUpdate = false; group.add(mesh); far.push(mesh)
  }
  return { group, sight(eye) { if (reach < Infinity) for (const q of far) { const { center, radius } = q.geometry.boundingSphere; q.visible = center.distanceTo(eye) - radius < reach } } }
}
