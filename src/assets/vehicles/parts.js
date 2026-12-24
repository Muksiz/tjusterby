// Shared vehicle parts: the colours of tyres, glass and chrome, a pair of wheels, a pair of lamps, and a
// vehicle group from a body and its lamps (forward = +x, ground at y = 0).
import * as THREE from 'three/webgpu'
import { part, merge, box, wheel, MAT, mesh } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'

const BLACK = 0x1d1f21, GLASS = 0x2d4656, CHROME = 0xc9cdd0

function wheels(xs, z, r, w, y = r) { return xs.flatMap(x => [part(wheel(r, w), BLACK, { x, y, z }), part(wheel(r, w), BLACK, { x, y, z: -z })]) }
function lamps(front, rear, z, y) {
  return {
    front: merge([part(box(.2, .45, .6), 0xffffff, { x: front, y, z }), part(box(.2, .45, .6), 0xffffff, { x: front, y, z: -z })]),
    rear: merge([part(box(.2, .4, .5), 0xffffff, { x: rear, y, z }), part(box(.2, .4, .5), 0xffffff, { x: rear, y, z: -z })]),
  }
}
// a paint of colour c for a vehicle's painted parts, one material a colour, shared
const PAINT_MAT = new Map()
export const paintMat = c => { if (!PAINT_MAT.has(c)) { const m = MAT.vcShiny.clone(); m.color.set(c); PAINT_MAT.set(c, m) } return PAINT_MAT.get(c) }
// Reversing lights: drawn in #FEFEFE in a body (scripts/model-import.js REVERSE). Taken out of it (splitReverse, once a
// geometry) into a mesh of their own (userData.revLamp), unlit like the body until the vehicle backs up: reversing(o, on)
const REV_C = new THREE.Color(0xfefefe), SPLIT = new WeakMap(), NONE = new THREE.BufferGeometry()
const REV_ON = standardMat({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 2.4, roughness: .3 })
// a body's geometry split: { body: without its reversing lights, rev: them (an empty geometry if it has none) }
function splitReverse(geo) {
  if (SPLIT.has(geo)) return SPLIT.get(geo)
  const col = geo.attributes.color, pos = geo.attributes.position
  let out = { body: geo, rev: NONE }
  if (col && !geo.index) {
    const n = pos.count / 3, is = t => { for (let k = 0; k < 3; k++) { const i = t * 3 + k; if (Math.abs(col.getX(i) - REV_C.r) > 1e-4 || Math.abs(col.getY(i) - REV_C.g) > 1e-4 || Math.abs(col.getZ(i) - REV_C.b) > 1e-4) return false } return true }
    const rev = []; for (let t = 0; t < n; t++) if (is(t)) rev.push(t)
    if (rev.length) {
      const R = new Set(rev), pick = keep => {
        const g = new THREE.BufferGeometry()
        for (const [name, a] of Object.entries(geo.attributes)) {
          const w = a.itemSize, src = a.array, dst = new src.constructor((keep ? n - R.size : R.size) * 3 * w)
          let o = 0
          for (let t = 0; t < n; t++) if (R.has(t) !== keep) { dst.set(src.subarray(t * 3 * w, (t + 1) * 3 * w), o); o += 3 * w }
          g.setAttribute(name, new THREE.BufferAttribute(dst, w))
        }
        g.userData = { ...geo.userData }
        return g
      }
      out = { body: pick(true), rev: pick(false) }
    }
  }
  SPLIT.set(geo, out)
  return out
}
// the reversing lights' mesh for a body (geo), unlit; its geometry .geometry = splitReverse(other).rev to change it
function reverseLamp(geo) {
  const m = new THREE.Mesh(splitReverse(geo).rev, MAT.vcShiny)
  m.userData.revLamp = true; m.castShadow = false; m.raycast = () => {}
  return m
}
// lit while o backs up (its trailer's too), dark again after; only on a change does it look through o (force: whatever
// it was, as after a trailer is hitched or left)
function reversing(o, on, force = false) {
  const ud = o.userData
  if (!force && !!ud.revOn === !!on) return
  ud.revOn = !!on
  o.traverse(q => { if (q.userData.revLamp) q.material = on ? REV_ON : MAT.vcShiny })
}
// (old: the warm lamps of an old vehicle, else modern white ones; see TONE)
// (body: its reversing lights drawn apart, after its lamps (children 0, 1, 2 stay the body, the front and rear lamps))
function vehicle(body, l, old = false) {
  const g = new THREE.Group()
  g.add(mesh(splitReverse(body).body, MAT.vcShiny))
  if (l) {
    const f = new THREE.Mesh(l.front, old ? MAT.lamp : MAT.ledLamp), r = new THREE.Mesh(l.rear, MAT.red)
    g.add(f, r)
  }
  const rv = reverseLamp(body); g.add(rv); g.userData.revMesh = rv
  g.rotation.order = 'YZX'
  return g
}

export { BLACK, GLASS, CHROME, wheels, lamps, vehicle, splitReverse, reverseLamp, reversing, REV_ON }
