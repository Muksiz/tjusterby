// Machine models, each at the origin: the tower crane, the excavator and the wheel loader. Where they work is
// world/sites.js.
import * as THREE from 'three'
import { clamp } from '../world/geo.js'
import { part, merge, box, cone, mesh } from '../world/kit.js'

function crane() {
  const g = new THREE.Group()
  g.add(mesh(merge([part(box(1.4, 34, 1.4), 0xf2c230), part(box(4, 1, 4), 0x777777)])))
  const jib = mesh(merge([part(box(34, 1, 1.2), 0xf2c230, { x: 8, y: 34 }), part(box(5, 2.2, 2.2), 0x666666, { x: -8, y: 33 }), part(box(2.4, 2.4, 2), 0xf2c230, { x: 0, y: 35 }), part(box(.15, 12, .15), 0x333333, { x: 18, y: 22 }), part(box(1.6, 1, 1.6), 0xd63f2e, { x: 18, y: 21.5 })]))
  g.add(jib)
  g.userData.jib = jib
  return g
}
function excavator() {
  return mesh(merge([
    part(box(5, 1.2, 3.4), 0x2b2b2b), part(box(4.2, 2.2, 3), 0xf2b630, { y: 1.2 }), part(box(1.8, 1.8, 1.6), 0x9fd3ea, { x: 1.1, y: 3.4, z: .6 }),
    part(box(5, .6, .6), 0xf2b630, { x: 4, y: 4.2, rz: .5 }), part(box(4, .5, .5), 0xf2b630, { x: 7.4, y: 3.2, rz: -1 }), part(box(1.4, 1.2, 1.6), 0x444444, { x: 8.4, y: .6 }),
  ]))
}

// the loader: tracks, and an upper part that slews (upper), with a boom, a stick and a bucket on hinges; reach(yaw, d, h,
// curl) puts the bucket's lip d out and h up from the boom's foot, towards yaw (rotation.y), tipped by curl
function loader() {
  const g = new THREE.Group(), Y = 0xf2b630, L1 = 5.4, L2 = 4.4
  g.add(mesh(merge([part(box(5, 1.1, 3.8), 0x2b2b2b), ...[-1.5, 1.5].map(z => part(box(5.4, .5, .9), 0x3a3a3a, { y: .1, z }))])))
  const upper = new THREE.Group(); upper.position.y = 1.1; g.add(upper)
  upper.add(mesh(merge([
    part(box(4.6, 2, 3.2), Y, { x: -.5 }), part(box(1.4, 1.6, 3.2), 0x5d6468, { x: -2.8, y: .2 }),
    part(box(1.8, 1.9, 1.5), 0x9fd3ea, { x: .9, y: 2, z: .7 }), part(box(1.9, .2, 1.6), Y, { x: .9, y: 3.9, z: .7 }),
  ])))
  const boom = new THREE.Group(); boom.position.set(1.6, 1.4, -.6); upper.add(boom)
  boom.add(mesh(merge([part(box(L1, .7, .7), Y, { x: L1 / 2, y: -.35 })])))
  const stick = new THREE.Group(); stick.position.x = L1; boom.add(stick)
  stick.add(mesh(merge([part(box(L2, .55, .55), Y, { x: L2 / 2, y: -.28 })])))
  const bucket = new THREE.Group(); bucket.position.x = L2; stick.add(bucket)
  bucket.add(mesh(merge([part(box(1.5, 1.2, 1.8), 0x444444, { x: .4, y: -1.2 }), part(box(.25, .3, 1.8), 0x777777, { x: 1.2, y: -1.3 })])))
  const lump = mesh(merge([part(cone(.95, .8, 7), 0x9a8a6a, { x: .4, y: -.1 })])); bucket.add(lump)
  const pivot = new THREE.Vector3(1.6, 2.5, -.6)
  return {
    g, lump, pivot,
    reach(yaw, d, h, curl) {
      upper.rotation.y = yaw
      const r = clamp(Math.hypot(d, h), L1 - L2 + .3, L1 + L2 - .1), phi = Math.atan2(h, d)
      const a1 = phi + Math.acos(clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1))
      const a2 = -(Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1)))
      boom.rotation.z = a1; stick.rotation.z = a2; bucket.rotation.z = -(a1 + a2) + curl
    },
    lip(v) { return bucket.localToWorld(v.set(.6, -1, 0)) },
  }
}

export { crane, excavator, loader }
