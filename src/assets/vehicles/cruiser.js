// The raggare's yank: body, roof and the rest, its paint jobs, lamps and flashers (drawn instanced on the cruise).
import * as THREE from 'three/webgpu'
import { part, merge, box } from '../../world/kit.js'
import { paint, paint2, rest, front, rear, blink } from './yank.js'

// Kreppelby's night cruise: long, low American cars, drawn in Tinkercad (yank.js, imported by
// scripts/model-import.js). Drawn instanced (vehicles.cruise), so the paint is in its own geometries: body and roof
// (white, tinted per car; this one has no roof of its own colour: cruiserRoof null) and the rest
const W = 0xffffff
const cruiserBody = paint, cruiserRoof = paint2, cruiserRest = rest
const CRUISER_PAINT = [[0xc8312a, 0xf4f4f2], [0x6cc0cc, 0xf4f4f2], [0xe8a8c4, 0xf4f4f2], [0x1d1f21, 0xc8312a], [0xf2d14a, 0x1d1f21],
  [0x3a7a5a, 0xf4f4f2], [0xf4f4f2, 0x2f6fb3], [0x7a2f5a, 0xf4f4f2], [0x2f4f8a, 0x9fd3ea], [0xe07a2a, 0xf4f4f2]]
const cruiserLamps = { front, rear }
// The flashers. In front, amber: the model's own (orange in Tinkercad: blink), else two lamps of our own at the
// front corners. Behind, the outer lamp on each side flashes amber with them (cruiserTail.flash), the inner one stays
// lit red (cruiserTail.steady); and the headlights flash on the same beat. The glow sprites go to the middle of each
// side's lamps (AMBER_AT in front, TAIL_AT behind, HEAD_AT the headlights). All are worked out from the parts, so they
// follow them when they are moved in the asset editor.
const AMBER = blink ? [blink] : [
  part(box(.1, .12, .2), W, { x: 2.6, y: .7, z: .8 }),
  part(box(.1, .12, .2), W, { x: 2.6, y: .7, z: -.8 }),
]
const cruiserAmber = AMBER.length > 1 ? merge(AMBER) : AMBER[0]
// the middle of a lamp group's left and right halves (by z)
const sides = g => {
  const p = g.attributes.position, b = [new THREE.Box3(), new THREE.Box3()], v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) b[p.getZ(i) >= 0 ? 0 : 1].expandByPoint(v.fromBufferAttribute(p, i))
  return b.filter(x => !x.isEmpty()).map(x => x.getCenter(new THREE.Vector3()).toArray())
}
// the tail lights split by their triangles: those further out than half way between the innermost and outermost lamp
// flash, the rest stay lit (a non-indexed geometry: shape() and merge() make them so)
const splitOut = g => {
  const p = g.attributes.position, tri = p.count / 3, zOf = t => Math.abs(p.getZ(t * 3) + p.getZ(t * 3 + 1) + p.getZ(t * 3 + 2)) / 3
  let lo = Infinity, hi = 0
  for (let t = 0; t < tri; t++) { const z = zOf(t); lo = Math.min(lo, z); hi = Math.max(hi, z) }
  const pick = out => {
    const ts = [...Array(tri).keys()].filter(t => (zOf(t) > (lo + hi) / 2) === out), r = new THREE.BufferGeometry()
    for (const [k, a] of Object.entries(g.attributes)) {
      const arr = new a.array.constructor(ts.length * 3 * a.itemSize)
      ts.forEach((t, i) => arr.set(a.array.subarray(t * 3 * a.itemSize, (t + 1) * 3 * a.itemSize), i * 3 * a.itemSize))
      r.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize, a.normalized))
    }
    return r
  }
  return { steady: pick(false), flash: pick(true) }
}
const cruiserTail = splitOut(rear)
const AMBER_AT = sides(cruiserAmber), TAIL_AT = sides(cruiserTail.flash), HEAD_AT = sides(front)
// where the headlights' beam starts and how far out the lamps are (the instanced cars' beam pair)
const CRUISER_BEAM = (() => { front.computeBoundingBox(); const b = front.boundingBox; return { front: b.max.x, z: Math.max(Math.abs(b.min.z), Math.abs(b.max.z)) * .75 } })()

export { W, cruiserBody, cruiserRoof, cruiserRest, CRUISER_PAINT, cruiserLamps, AMBER_AT, TAIL_AT, HEAD_AT, cruiserAmber, cruiserTail, CRUISER_BEAM }
