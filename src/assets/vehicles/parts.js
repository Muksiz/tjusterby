// Shared vehicle parts: the colours of tyres, glass and chrome, a pair of wheels, a pair of lamps, and a
// vehicle group from a body and its lamps (forward = +x, ground at y = 0).
import * as THREE from 'three/webgpu'
import { part, merge, box, wheel, MAT, mesh } from '../../world/kit.js'

const BLACK = 0x1d1f21, GLASS = 0x2d4656, CHROME = 0xc9cdd0

function wheels(xs, z, r, w, y = r) { return xs.flatMap(x => [part(wheel(r, w), BLACK, { x, y, z }), part(wheel(r, w), BLACK, { x, y, z: -z })]) }
function lamps(front, rear, z, y) {
  return {
    front: merge([part(box(.2, .45, .6), 0xffffff, { x: front, y, z }), part(box(.2, .45, .6), 0xffffff, { x: front, y, z: -z })]),
    rear: merge([part(box(.2, .4, .5), 0xffffff, { x: rear, y, z }), part(box(.2, .4, .5), 0xffffff, { x: rear, y, z: -z })]),
  }
}
// (old: the warm lamps of an old vehicle, else modern white ones; see TONE)
function vehicle(body, l, old = false) {
  const g = new THREE.Group()
  g.add(mesh(body, MAT.vcShiny))
  if (l) {
    const f = new THREE.Mesh(l.front, old ? MAT.lamp : MAT.ledLamp), r = new THREE.Mesh(l.rear, MAT.red)
    g.add(f, r)
  }
  g.rotation.order = 'YZX'
  return g
}

export { BLACK, GLASS, CHROME, wheels, lamps, vehicle }
