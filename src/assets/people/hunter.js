// A Finnish moose hunter, in the orange vest and cap the law asks for: in metres, 1.8 m tall, facing +z with the feet at
// y = 0. pose: 'glass' looks through binoculars, 'point' points ahead with a steaming mug in the other hand. Both carry
// their rifles slung on the back.
import * as THREE from 'three/webgpu'
import { part, merge, mesh, cyl, MAT } from '../../world/kit.js'
import { limb } from '../nature/moose.js'
import { skin } from './person.js'

const ORANGE = 0xff5412, ORANGE2 = 0xd63f08, STRIP = 0xe6ebe4, COAT = [0x3f4d33, 0x4d4636], PANTS = [0x333d2c, 0x3b372c]
const BOOT = 0x241f1b, GLOVE = 0x2b2622, WOOD = 0x6f4424, STEEL = 0x23272a, PACK = 0x5d5334, BEARD = [0x8d8a86, 0x6f4526]
const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d)

// the rifle, its butt at the origin and its muzzle 1.1 up
const rifle = () => [
  part(new THREE.BoxGeometry(.045, .3, .12), WOOD, { y: .12, z: .015 }),
  part(new THREE.BoxGeometry(.045, .42, .065), WOOD, { y: .46 }),
  part(new THREE.BoxGeometry(.035, .2, .05), STEEL, { y: .42, z: -.045 }),
  part(cyl(.013, .016, .62, 6), STEEL, { y: .5, z: -.035 }),
  part(cyl(.024, .024, .26, 7), STEEL, { y: .34, z: -.095 }),
]

export function hunter(i = 0, pose = 'glass', mat = MAT.vcFlat) {
  const g = new THREE.Group(), coat = COAT[i % 2], pants = PANTS[i % 2], face = skin[i % skin.length], beard = BEARD[i % 2]
  g.add(mesh(merge([-1, 1].flatMap(s => [
    limb([s * .1, .86, 0], [s * .13, .46, .03], .115, .095, pants),
    limb([s * .13, .48, .03], [s * .14, .2, 0], .1, .085, pants),
    part(cyl(.098, .105, .26, 8), BOOT, { x: s * .14, y: .04 }),
    part(new THREE.BoxGeometry(.16, .11, .32), BOOT, { x: s * .145, y: .055, z: .05 }),
  ])), mat))
  const upper = new THREE.Group()
  upper.position.y = .84
  // the coat under the vest, the vest open at the neck with its grey strips, a belt with a puukko
  const p = [
    part(cyl(.235, .25, .16, 10), coat, { y: -.06, sz: .8 }),
    part(cyl(.2, .232, .56, 10), ORANGE, { y: .06, sz: .8 }),
    part(cyl(.228, .232, .055, 10), STRIP, { y: .2, sz: .805 }),
    part(cyl(.236, .238, .045, 10), WOOD, { y: .055, sz: .81 }),
    ...[-1, 1].map(s => part(new THREE.BoxGeometry(.04, .42, .012), STRIP, { x: s * .105, y: .42, z: .148, rx: -.07 })),
    part(new THREE.BoxGeometry(.035, .17, .03), BEARD[1], { x: .235, y: -.03, z: .05, rz: .12 }),
    part(cyl(.085, .16, .09, 9), coat, { y: .6, sz: .9 }),
    // the head, its nose and beard
    part(ball(.125, 2), face, { y: .79, sy: 1.1 }),
    part(new THREE.ConeGeometry(.028, .07, 5), face, { y: .78, z: .135, rx: 1.35 }),
    part(ball(.105), beard, { y: .715, z: .045, sy: .85, sz: .95 }),
    ...[-1, 1].map(s => part(ball(.016, 0), 0x1a1614, { x: s * .047, y: .815, z: .113 })),
    // the cap: a knitted one with a turned-up edge and a bobble, or one with a peak and ear flaps
    part(new THREE.SphereGeometry(.142, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), ORANGE, { y: .83, sy: i % 2 ? .95 : 1.15 }),
    ...i % 2
      ? [part(new THREE.BoxGeometry(.2, .022, .12), ORANGE2, { y: .845, z: .17, rx: .16 }), ...[-1, 1].map(s => part(new THREE.BoxGeometry(.035, .17, .12), ORANGE2, { x: s * .13, y: .77, z: -.01 }))]
      : [part(cyl(.15, .148, .06, 12), ORANGE2, { y: .815 }), part(ball(.052), STRIP, { y: 1.02 })],
    // the rucksack with a rolled mat on top
    part(new THREE.BoxGeometry(.3, .38, .16), PACK, { y: .34, z: -.25 }),
    part(new THREE.BoxGeometry(.22, .15, .07), PACK, { y: .25, z: -.36 }),
    part(new THREE.CylinderGeometry(.06, .06, .36, 8), coat, { y: .58, z: -.25, rz: Math.PI / 2 }),
    // the rifle slung over the right shoulder, slanting across the back, and its strap over the chest
    ...rifle().map(m => m.rotateZ(.32).translate(.12, .1, -.37)),
    part(new THREE.BoxGeometry(.035, .56, .012), WOOD, { x: -.02, y: .37, z: .192, rz: .72, rx: -.07 }),
  ]
  const arm = (s, elbow, hand) => [
    limb([s * .225, .55, 0], elbow, .078, .066, coat), limb(elbow, hand, .066, .052, coat),
    part(ball(.085), coat, { x: s * .215, y: .55 }), part(ball(.06), GLOVE, { x: hand[0], y: hand[1], z: hand[2] }),
  ]
  if (pose === 'glass') {
    p.push(...arm(-1, [-.35, .48, .2], [-.085, .79, .235]), ...arm(1, [.35, .48, .2], [.085, .79, .235]))
    for (const s of [-1, 1]) p.push(part(new THREE.CylinderGeometry(.044, .034, .17, 8), STEEL, { x: s * .05, y: .815, z: .24, rx: Math.PI / 2 }), part(new THREE.CylinderGeometry(.036, .036, .01, 8), 0x9fd0e6, { x: s * .05, y: .815, z: .328, rx: Math.PI / 2 }))
  } else {
    // pointing firmly the wrong way, coffee in the other hand
    p.push(...arm(1, [.3, .53, .28], [.27, .62, .58]), limb([.27, .62, .6], [.265, .635, .72], .022, .018, GLOVE, 5))
    p.push(...arm(-1, [-.34, .3, .08], [-.2, .36, .32]), part(cyl(.05, .045, .11, 9), 0xb9242c, { x: -.2, y: .35, z: .38 }), part(cyl(.042, .042, .006, 9), 0x2b1a10, { x: -.2, y: .456, z: .38 }))
  }
  upper.add(mesh(merge(p), mat))
  g.add(upper)
  return g
}
