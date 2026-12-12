// A moose (a bull) in a red scarf: the model is in metres, its hooves at y = 0 under its middle, facing +x, about 2 m
// at the shoulder. moose(mat) gives a group, its head turned a little towards its left.
import * as THREE from 'three/webgpu'
import { part, merge, mesh, MAT } from '../../world/kit.js'

const COAT = 0x4b3424, DARK = 0x36251a, MUZZLE = 0x6a4f3c, LEG = 0xa89784, HOOF = 0x1d1917, ANTLER = 0xd2b98c, WOOL = 0xc4202b, WOOL2 = 0xf3ece0

// a rounded body: rings round the x axis at [x, y, half height, half width], closed at both ends
export function loft(rings, seg = 10) {
  const v = [], P = rings.map(([x, y, h, w]) => Array.from({ length: seg }, (_, i) => {
    const a = i / seg * Math.PI * 2
    return [x, y + Math.sin(a) * h, Math.cos(a) * w]
  }))
  for (let k = 1; k < P.length; k++) for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg, [a, b, c, d] = [P[k - 1][i], P[k - 1][j], P[k][j], P[k][i]]
    v.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  for (const [ring, [x, y], out] of [[P[0], rings[0], -1], [P.at(-1), rings.at(-1), 1]]) for (let i = 0; i < seg; i++) {
    const a = ring[i], b = ring[(i + 1) % seg]
    v.push(x, y, 0, ...(out > 0 ? a : b), ...(out > 0 ? b : a))
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0)
// a tapering limb from a (radius ra) to b (radius rb)
export function limb(a, b, ra, rb, color, seg = 7) {
  _a.set(...a); _b.set(...b)
  const l = _a.distanceTo(_b), m = _a.clone().add(_b).multiplyScalar(.5)
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, _b.sub(_a).normalize()))
  return part(new THREE.CylinderGeometry(rb, ra, l, seg), color, { x: m.x, y: m.y, z: m.z, rx: e.x, ry: e.y, rz: e.z })
}

// one antler, the moose's broad palm with its tines, growing out along +x from the skull, lying in the xz plane
function antlerGeo() {
  const s = new THREE.Shape(), n = 7
  s.moveTo(0, -.045)
  s.lineTo(.26, -.07)
  for (let i = 0; i < n; i++) {
    const a = -1.15 + i / (n - 1) * 2.35, k = 1 - Math.abs(i - 3.4) * .045
    const at = (ang, r) => s.lineTo(.34 + Math.cos(ang) * r, Math.sin(ang) * r)
    at(a - .13, .35); at(a, .66 * k); at(a + .1, .37)
  }
  s.lineTo(.22, .1)
  s.lineTo(0, .045)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 1 }).translate(0, 0, -.025).rotateX(-Math.PI / 2)
}

function leg(x, z, hind, step) {
  const top = 1.42, knee = hind ? [x - .1 + step, .82, z] : [x + step * .6, .78, z], foot = hind ? [x + .02 + step, .12, z] : [x + step, .12, z]
  return [
    limb([x, top, z * .85], knee, hind ? .24 : .18, .085, COAT, 8),
    part(new THREE.IcosahedronGeometry(.092, 0), DARK, { x: knee[0], y: knee[1], z }),
    limb(knee, foot, .075, .055, LEG),
    part(new THREE.CylinderGeometry(.065, .09, .13, 7), HOOF, { x: foot[0] + .02, y: .065, z }),
  ]
}

export function moose(mat = MAT.vcFlat) {
  const g = new THREE.Group()
  g.add(mesh(merge([
    // the body: sloping quarters, a deep chest, the hump over the shoulders, up into the neck
    part(loft([
      [-1.3, 1.5, .12, .1], [-1.2, 1.47, .34, .25], [-.85, 1.5, .44, .34], [-.3, 1.49, .45, .38], [.2, 1.54, .48, .37],
      [.55, 1.62, .54, .33], [.8, 1.7, .52, .28], [1.05, 1.82, .4, .22], [1.3, 1.98, .29, .17], [1.5, 2.1, .2, .14],
    ], 12), COAT),
    // the darker mane along the hump
    part(new THREE.IcosahedronGeometry(.3, 1), DARK, { x: .62, y: 1.97, sx: 1.7, sy: .72, sz: .62 }),
    // a short tail
    part(new THREE.ConeGeometry(.06, .22, 5), DARK, { x: -1.32, y: 1.44, rz: Math.PI - .35 }),
    ...leg(.66, .19, false, .06), ...leg(.66, -.19, false, -.12), ...leg(-.86, .2, true, -.12), ...leg(-.86, -.2, true, .12),
    // it has stood there a while: snow along its back
    part(new THREE.IcosahedronGeometry(.36, 1), 0xf2f6fa, { x: -.45, y: 1.9, sx: 1.9, sy: .26, sz: .68 }),
    // the scarf: two wraps round the neck, a tail with white stripes and a fringe hanging on each side
    ...[[1.16, 1.89, .335], [1.27, 1.95, .31]].map(([x, y, r]) => part(new THREE.TorusGeometry(r, .078, 6, 14), WOOL, { x, y, ry: Math.PI / 2, rx: 0, sx: .68, sy: 1.02 })),
    ...[[.23, .12], [.26, -.02]].flatMap(([z, lean], i) => {
      const x = 1.14 + i * .17, y = 1.72
      return [
        part(new THREE.BoxGeometry(.15, .68 - i * .14, .05), WOOL, { x: x + lean * .3, y: y - .3, z, rz: lean }),
        ...[.12, .34].map(d => part(new THREE.BoxGeometry(.155, .055, .058), WOOL2, { x: x + lean * d, y: y - .16 - d * .8, z, rz: lean })),
      ]
    }),
  ]), mat))
  // the head: a long face with the overhanging muzzle, ears, eyes, the bell under its chin and the antlers
  const head = new THREE.Group()
  head.position.set(1.48, 2.12, 0)
  head.add(mesh(merge([
    part(loft([[-.14, .02, .12, .1], [0, .03, .2, .155], [.18, .01, .19, .15], [.42, -.07, .14, .11]], 9), COAT),
    part(loft([[.4, -.065, .142, .112], [.58, -.13, .155, .125], [.74, -.2, .165, .13], [.83, -.25, .11, .1], [.86, -.27, .04, .05]], 9), MUZZLE),
    part(new THREE.ConeGeometry(.085, .4, 6), DARK, { x: .14, y: -.34, rx: Math.PI, sz: .6 }),
    ...[-1, 1].flatMap(s => [
      part(new THREE.ConeGeometry(.075, .3, 5), COAT, { x: -.06, y: .17, z: s * .2, rx: s * 1.05, rz: .25, sx: .6 }),
      part(new THREE.IcosahedronGeometry(.034, 1), 0x0d0b0a, { x: .21, y: .075, z: s * .14 }),
      part(new THREE.IcosahedronGeometry(.011, 0), 0xffffff, { x: .228, y: .09, z: s * .168 }),
      part(new THREE.IcosahedronGeometry(.03, 0), 0x17110e, { x: .81, y: -.19, z: s * .075 }),
      // (its palm turned out to the side, tipped up and a little forward)
      part(antlerGeo().rotateZ(.5).rotateY(-s * Math.PI / 2 + s * .12), ANTLER, { x: .04, y: .2, z: s * .07 }),
    ]),
  ]), mat))
  head.rotation.set(0, -.3, .03)
  g.add(head)
  return g
}
