// Odds and ends of the refinery: the coolers' turning fans, a plain tanker for the ones far off, and the gate's arms.
import * as THREE from 'three/webgpu'
import { Fn, attribute, normalize, positionGeometry, varying, vec3, vec4, float } from 'three/tsl'
import { PAINT as C, createSite, paint } from '../../world/oil/oilkit.js'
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
// (Näste's tankers are white and green)
const TANKER = paint(0x1f7a46, .5)
// in the map's truck's own size (SCALE makes metres of it); the trailer's origin is the kingpin
export function lowTruck() {
  const s = createSite(), of = (n, fn) => { s.chunk(n); fn(); return bufGeometry(s.chunks.get(n).main) }
  const wheels = xs => { for (const x of xs) for (const z of [-1.1, 1.1]) s.lathe(x, .5, z, [[0, -.16], [.5, -.16], [.5, .16], [0, .16]], C.black, { axis: 'z', seg: 10 }) }
  const cab = of('cab', () => { s.box(5.75, .55, 0, 2.2, 2.9, 2.45, C.white); s.box(6.72, 1.9, 0, .3, 1, 2.2, C.black); s.box(5.6, 3.4, 0, 1.6, .5, 2.2, TANKER); s.box(3.6, .6, 0, 4.4, .35, 1, C.dark); for (const z of [-.9, .9]) s.box(6.87, .85, z, .06, .22, .4, C.cool); wheels([5.9, 2.8, 1.9]) })
  const tank = of('tank', () => { s.lathe(-4.3, 2.15, 0, [[0, -5.3], [1.2, -5.1], [1.24, -4.9], [1.24, 5], [1.1, 5.2], [0, 5.3]], C.white, { axis: 'x', seg: 18 }); s.box(-4.3, 1.95, 0, 8.4, .5, 2.52, TANKER); s.box(-4.4, .75, 0, 9.4, .3, 1.1, C.dark); for (const z of [-1, 1]) s.box(-9.6, .8, z, .06, .2, .36, C.beacon); wheels([-6.9, -8.1, -9]) })
  const arm = of('arm', () => { for (let k = 0; k < 9; k++) s.box(0, 0, .55 + k * .9, .1, .14, .9, k % 2 ? C.red : C.white); s.box(0, -.1, -.35, .35, .35, .8, C.dark) })
  return { cab, tank, arm }
}
