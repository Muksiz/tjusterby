// The refinery's wind socks, limp in the game's light breeze (world/breeze.js), as the flags and the pennant are: from the
// ring at the pole's top each hangs down, and a breath lifts it a little. Their poles and lamps: world/oil/oildetail.js.
import * as THREE from 'three/webgpu'
import { Buf, paint } from '../../world/oil/oilkit.js'
import { breath, CLOTH_STEP } from '../../world/breeze.js'
import { bufGeometry } from './geometry.js'

const BANDS = [paint(0xe8622a, .1), paint(0xf0ece0, .1)], N = 5, PER = 4, AROUND = 14, LONG = 2.7, TAU = Math.PI * 2
// how far off one still sees them, and sees them stir
const SEEN = 700, STIRS = 150

// one sock's cloth, its ring's middle at x .5 beside the pole at 0, 0. wave(t) gives it its shape at t. It is drawn from
// inside too (the last half of its triangles), for one looks up into it
export function sockCloth() {
  const b = new Buf(), rings = N * (PER + 1), row = AROUND + 1
  for (const side of [1, -1]) for (let i = 0; i < rings; i++) for (let j = 0; j <= AROUND; j++) b.v(0, 0, 0, side, 0, 0, BANDS[(i / (PER + 1) | 0) % 2])
  for (const side of [0, 1]) for (let i = 0; i < rings; i++) if ((i + 1) % (PER + 1)) for (let j = 0; j < AROUND; j++) {
    const a = side * rings * row + i * row + j, e = a + 1, c = a + row, d = c + 1
    if (side) { b.t(a, e, d); b.t(a, d, c) } else { b.t(a, d, e); b.t(a, c, d) }
  }
  const geo = bufGeometry(b), P = geo.attributes.position, Q = geo.attributes.nrm, pos = P.array, nrm = Q.array, half = rings * row
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), LONG + 1)
  function wave(t) {
    const air = breath(t), end = 1.52 - .16 * air + .02 * Math.sin(t * .83), side = .05 * Math.sin(t * .47) + .02 * Math.sin(t * 1.1)
    let x = .5, y = 0, z = 0, was = 0
    for (let i = 0; i < rings; i++) {
      // (the two rings where two bands meet lie in the same place)
      const k = ((i / (PER + 1) | 0) + i % (PER + 1) / PER) / N, s = k * LONG, step = s - was, u = Math.min(1, s / .75), bent = u * u * (3 - 2 * u), a = end * bent
      was = s
      x += Math.cos(a) * step; y -= Math.sin(a) * step; z += side * k * step * 2
      // empty of wind it falls together, flat against its own back, with soft folds down it
      const r = .48 - .26 * k, flat = r * (1 - .62 * bent), wide = r * (1 + .12 * bent)
      for (let j = 0; j <= AROUND; j++) {
        const g = j / AROUND * TAU, fold = 1 + bent * .13 * Math.sin(g * 4 + k * 4 + .4 * Math.sin(t * .55)), up = Math.cos(g) * flat * fold, over = Math.sin(g) * wide * fold
        let nu = Math.cos(g) / flat, no = Math.sin(g) / wide; const l = Math.hypot(nu, no); nu /= l; no /= l
        const v = i * row + j, X = x + Math.sin(a) * up, Y = y + Math.cos(a) * up, Z = z + over
        for (const [q, e] of SIDES) { const m = (v + q * half) * 3, o = (v + q * half) * 4; pos[m] = X; pos[m + 1] = Y; pos[m + 2] = Z; nrm[o] = e * Math.sin(a) * nu * 127; nrm[o + 1] = e * Math.cos(a) * nu * 127; nrm[o + 2] = e * no * 127 }
      }
    }
    P.needsUpdate = Q.needsUpdate = true
  }
  wave(0)
  return { geo, wave }
}
const SIDES = [[0, 1], [1, -1]]

// at: [{ x, y, z }], the pole at the height of the ring's middle. One cloth serves them all: they hang in the same wind
export function buildSocks(at, mat) {
  const group = new THREE.Group(), { geo, wave } = sockCloth(); let waved = 0
  group.name = 'socks'
  for (const p of at) { const m = new THREE.Mesh(geo, mat); m.position.set(p.x, p.y, p.z); m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m) }
  return {
    group,
    // still: no stirring (reduced motion). hidden: the player is under the ground
    update(t, eye, still = false, hidden = false, fullDetail = false) {
      let near = false
      for (const m of group.children) { const d = fullDetail ? 0 : m.position.distanceTo(eye); m.visible = !hidden && d < SEEN; near ||= m.visible && d < STIRS }
      if (still || !near || Math.abs(t - waved) < CLOTH_STEP) return
      wave(t); waved = t
    },
  }
}
