// The plane.
import * as THREE from 'three/webgpu'
import { part, merge, box } from '../../world/kit.js'

// lift a centred x-axis piece more towards -x: 0 at x = +half, `lift` at x = -half
function shearUp(g, half, lift) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (half - p.getX(i)) / (2 * half) * lift)
  g.computeVertexNormals(); return g
}
export function planeGeo() {
  const C = (rt, rb, h, seg = 16) => new THREE.CylinderGeometry(rt, rb, h, seg).rotateZ(Math.PI / 2) // centred, along x (rt at -x)
  return merge([
    part(C(1.5, 1.5, 17), 0xf6f7f8, { x: 0 }),                                   // fuselage x -8.5 .. 8.5
    part(new THREE.SphereGeometry(1.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2).scale(1.8, 1, 1), 0xf6f7f8, { x: 8.5 }),
    part(shearUp(C(.45, 1.5, 6), 3, .95), 0xf6f7f8, { x: -11.5, y: 0 }),            // tail tapers up and back, flush with the fuselage
    part(box(15.5, .45, .1), 0x2f6fb3, { x: 0, y: .05, z: 1.47 }), part(box(15.5, .45, .1), 0x2f6fb3, { x: 0, y: .05, z: -1.47 }),
    part(box(1.1, .32, 1.7), 0x23313a, { x: 9.7, y: .85 }),                      // cockpit windows sit in the nose
    part(box(4.2, .3, 22), 0xe9ecee, { x: .5, y: -.6 }),
    part(box(2.4, .25, 7), 0xe9ecee, { x: -13, y: .6 }),                      // tailplane on the tail cone
    part(new THREE.BoxGeometry(3.2, 4.6, .3).translate(0, 2.3, 0), 0x2f6fb3, { x: -11.9, y: .75, rz: .38 }), // fin swept back, rooted in the tail
    part(C(.65, .75, 3.2, 12), 0xb8bec2, { x: 2.4, y: -1.25, z: 4.6 }), part(C(.65, .75, 3.2, 12), 0xb8bec2, { x: 2.4, y: -1.25, z: -4.6 }),
    part(box(.5, .7, .3), 0xb8bec2, { x: 2.4, y: -.9, z: 4.6 }), part(box(.5, .7, .3), 0xb8bec2, { x: 2.4, y: -.9, z: -4.6 }),
    part(box(.6, 1.2, .5), 0x333333, { x: 6, y: -2.2 }), part(box(.8, 1.2, .5), 0x333333, { x: -.5, y: -2.2, z: 1.4 }), part(box(.8, 1.2, .5), 0x333333, { x: -.5, y: -2.2, z: -1.4 }),
  ])
}
