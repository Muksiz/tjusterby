// Odds and ends of the refinery: the coolers' turning fans and the gate's arms.
import * as THREE from 'three/webgpu'
import { Fn, attribute, normalize, positionGeometry, varying, vec3, vec4, float } from 'three/tsl'
import { PAINT as C, createSite } from '../../world/oil/oilkit.js'
import { bufGeometry, many } from './geometry.js'
import { turned } from './air.js'

export function buildFans(air, fans) {
  const P = [], I = []
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, o = P.length / 3; for (const [r, w, y] of [[.12, -.1, -.03], [.98, -.13, -.02], [.98, .13, .05], [.12, .1, .06]]) P.push(Math.cos(a) * r - Math.sin(a) * w, y, Math.sin(a) * r + Math.cos(a) * w); I.push(o, o + 1, o + 2, o, o + 2, o + 3) }
  const shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); shape.setIndex(I)
  const at = new Float32Array(fans.length * 4), v = new Float32Array(fans.length); fans.forEach((f, i) => { at.set([f.x, f.y, f.z, f.r], i * 4); v[i] = f.still ? 0 : 9 / Math.sqrt(f.r) })
  const m = air.material(THREE.DoubleSide), a = attribute('iAt', 'vec4'), w = turned(positionGeometry.mul(vec3(a.w, a.w, a.w)), air.u.time.mul(attribute('iV', 'float')).add(a.x)).add(a.xyz)
  m.positionNode = w
  const p = varying(w)
  m.colorNode = Fn(() => vec4(air.veil(air.shade({ p, n: normalize(vec3(0, 1, 0)), albedo: vec3(.16, .17, .18), gloss: float(.4) }), p), 1))()
  const mesh = new THREE.Mesh(many(shape, fans.length, { iAt: [at, 4], iV: [v, 1] }), m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false
  return mesh
}
// the arm of the gate's barriers, from its hinge
export function gateArm() {
  const s = createSite(); s.chunk('arm')
  for (let k = 0; k < 9; k++) s.box(0, 0, .55 + k * .9, .1, .14, .9, k % 2 ? C.red : C.white)
  s.box(0, -.1, -.35, .35, .35, .8, C.dark)
  return bufGeometry(s.chunks.get('arm').main)
}
