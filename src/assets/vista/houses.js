// Houses seen from a first-person place's windows (assets/bath/town.js, assets/home/surroundings.js): the map's own models
// poured into a few big meshes (Bag), and the one material they are all drawn with (houseSkin).
import * as THREE from 'three/webgpu'
import { Fn, attribute, cameraPosition, float, floor, fract, max, mix, normalize, positionWorld, pow, sin, smoothstep, step, texture, varying, vec2, vec3, vec4 } from 'three/tsl'
import { MAT, NIGHT_MATS } from '../../world/kit.js'

const srgb = v => 255 * Math.sqrt(Math.max(0, Math.min(1, v)))
export const PLAIN = 0, PANE = 1, WINDOW = 2, LAMP = 3

// ---------- a mesh that takes in models ----------
// col: colour (its root) and how high over the foot, for the dark by the ground; aux: what it is (above), whose it is
export class Bag {
  constructor() { this.n = 0; this.size = 1 << 14; this.pos = new Float32Array(this.size * 3); this.nrm = new Int8Array(this.size * 4); this.col = new Uint8Array(this.size * 4); this.aux = new Uint8Array(this.size * 4) }
  room(k) { if (this.n + k <= this.size) return; while (this.n + k > this.size) this.size *= 2; for (const [q, T, s] of [['pos', Float32Array, 3], ['nrm', Int8Array, 4], ['col', Uint8Array, 4], ['aux', Uint8Array, 4]]) { const a = new T(this.size * s); a.set(this[q]); this[q] = a } }
  // g: a geometry; M: from its own space to the hall's; tint: a colour over its own; what: PLAIN..LAMP; seed: whose; foot: y of its ground
  take(g, M, { tint = null, what = PLAIN, seed = 0, foot = 0 } = {}) {
    const P = g.attributes.position, Q = g.attributes.normal, K = g.attributes.color, I = g.index, k = I ? I.count : P.count, e = M.elements, { pos, nrm, col, aux } = (this.room(k), this)
    // (normals by the matrix alone: what is stretched here is stretched little)
    for (let i = 0; i < k; i++) {
      const v = I ? I.getX(i) : i, o = this.n++, x = P.getX(v), y = P.getY(v), z = P.getZ(v), X = Q ? Q.getX(v) : 0, Y = Q ? Q.getY(v) : 1, Z = Q ? Q.getZ(v) : 0
      const Wy = e[1] * x + e[5] * y + e[9] * z + e[13]
      pos[o * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[o * 3 + 1] = Wy; pos[o * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
      const a = e[0] * X + e[4] * Y + e[8] * Z, b = e[1] * X + e[5] * Y + e[9] * Z, c = e[2] * X + e[6] * Y + e[10] * Z, l = 127 / (Math.hypot(a, b, c) || 1)
      nrm[o * 4] = a * l; nrm[o * 4 + 1] = b * l; nrm[o * 4 + 2] = c * l
      col[o * 4] = srgb((K ? K.getX(v) : 1) * (tint ? tint.r : 1)); col[o * 4 + 1] = srgb((K ? K.getY(v) : 1) * (tint ? tint.g : 1)); col[o * 4 + 2] = srgb((K ? K.getZ(v) : 1) * (tint ? tint.b : 1)); col[o * 4 + 3] = Math.max(0, Math.min(255, (Wy - foot) * 64))
      aux[o * 4] = what * 80; aux[o * 4 + 1] = seed
    }
  }
  // a whole model: every mesh in it that is shown, once an instance
  model(root, M, more = {}) {
    root.updateMatrixWorld(true)
    const inv = root.matrixWorld.clone().invert(), W = new THREE.Matrix4(), one = new THREE.Matrix4(), paint = new THREE.Color()
    const walk = o => {
      if (!o.visible) return
      const m = Array.isArray(o.material) ? o.material[0] : o.material
      if (o.isMesh && m && m.visible !== false && !m.map && !(m.transparent && m.opacity < .5) && o.geometry.attributes.position) {
        const night = NIGHT_MATS.some(q => q[0] === m), what = m === MAT.lamp || m === MAT.ledLamp ? LAMP : night ? WINDOW : m.metalness >= .3 && m.roughness < .3 ? PANE : PLAIN
        for (let i = 0, n = o.isInstancedMesh ? o.count : 1; i < n; i++) {
          W.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(i, one); W.multiply(one) }
          W.premultiply(M); paint.copy(m.color ?? WHITE); if (o.instanceColor) paint.multiply(one1.fromArray(o.instanceColor.array, i * 3))
          this.take(o.geometry, W, { ...more, tint: paint, what })
        }
      }
      for (const c of o.children) walk(c)
    }
    walk(root)
  }
  geometry() {
    const g = new THREE.BufferGeometry(), { n } = this
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3)); g.setAttribute('nrm', new THREE.BufferAttribute(this.nrm.slice(0, n * 4), 4, true)); g.setAttribute('col', new THREE.BufferAttribute(this.col.slice(0, n * 4), 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(this.aux.slice(0, n * 4), 4, true))
    g.computeBoundingSphere()
    return g
  }
}
export const WHITE = new THREE.Color(1, 1, 1), one1 = new THREE.Color()

// air: createDaylight's (assets/cabin/vista.js); shadows: shadows.js's, laid on what is low and flat
export function houseSkin(air, shadows) {
  const { u, noise } = air, m = air.material()
  m.colorNode = Fn(() => {
    const p = positionWorld, col = varying(attribute('col', 'vec4')), aux = varying(attribute('aux', 'vec4')), n = normalize(varying(attribute('nrm', 'vec4')).xyz), what = aux.x.mul(255 / 80)
    const pane = step(.5, what).mul(step(what, 2.5)), window1 = step(1.5, what).mul(step(what, 2.5)), lamp = step(2.5, what)
    // (paint, tile and brick are never quite even)
    const grain = texture(noise, vec2(p.x.add(p.z).mul(.31), p.y.mul(.42))).x.mul(.22).add(texture(noise, p.xz.mul(.043)).y.mul(.2)).add(.79)
    const dark = smoothstep(0, .55, col.a).mul(.42).add(.58), snow = u.winter.mul(smoothstep(.35, .7, n.y)).mul(pane.oneMinus())
    const albedo = mix(col.rgb.mul(col.rgb).mul(grain).mul(.92), vec3(.78, .82, .88), snow), own1 = albedo.mul(mix(dark, 1, snow)).mul(pane.mul(.65).oneMinus()), sun1 = air.shade({ p, n, albedo: own1, gloss: float(.12), wrap: .04 })
    // (paving, steps and what stands on them lie in the shade of the rest: the picture is of the ground, so nothing higher)
    const low1 = smoothstep(.95, .6, col.a).mul(smoothstep(.6, .9, n.y)), lit = mix(sun1, air.shade({ p, n, albedo: own1, wrap: -.999 }), shadows.at(p.xz).mul(low1))
    // the panes mirror the sky, and at dusk some of them light up
    const V = normalize(cameraPosition.sub(p)), F = pow(float(1).sub(max(n.dot(V), 0)), 4).mul(.75).add(.14), R = V.negate().reflect(n), sky = mix(air.air(R), u.zenith, smoothstep(.05, .6, R.y))
    const cell = floor(vec3(p.x.div(2.6), p.y.div(4.4), p.z.div(2.6))), home = fract(sin(cell.x.mul(12.9).add(cell.y.mul(78.2)).add(cell.z.mul(37.7)).add(aux.y.mul(631))).mul(43758.5))
    const glow = mix(vec3(1.5, .82, .34), vec3(1.15, 1.05, .82), step(.86, home)).mul(step(.42, home)).mul(window1).mul(u.lamps).mul(.62).add(vec3(1.6, 1.25, .8).mul(lamp).mul(u.lamps.mul(.8)))
    return vec4(air.veil(lit.add(sky.mul(F).mul(pane)).add(glow), p), 1)
  })()
  return m
}
