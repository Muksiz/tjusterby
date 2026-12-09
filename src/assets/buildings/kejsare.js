// The emperor's statue (p_kejsare): a parody of Donald Trump in the emperor's new clothes, by Borgå cathedral.
// A blocky caricature, smooth as a doll: a pear of a body, short legs, a thumb up, a swoop of yellow hair and a small
// crown, on a stone plinth with a gold plaque at the front (+z).
import * as THREE from 'three'
import { part, merge, box, cyl, ball, mesh } from '../../world/kit.js'

const SKIN = 0xe9a467, HAIR = 0xf3d36a, GOLD = 0xe2b43c, STONE = 0x8d8b84

function kejsare() {
  const g = new THREE.Group()
  const P = 1.8 // the top of the plinth
  g.add(mesh(merge([
    // the plinth and its plaque
    part(box(6, 1.4, 6), STONE), part(box(4.8, .4, 4.8), 0xa9a69c, { y: 1.4 }),
    part(box(2.4, .7, .12), GOLD, { y: .45, z: 3.02 }),
    // short legs and the feet
    part(box(.9, 2.4, .9), SKIN, { x: -.62, y: P }), part(box(.9, 2.4, .9), SKIN, { x: .62, y: P }),
    part(box(1, .35, 1.4), SKIN, { x: -.62, y: P, z: .2 }), part(box(1, .35, 1.4), SKIN, { x: .62, y: P, z: .2 }),
    // a pear of a body: the belly low and forward, the chest above it
    part(ball(1.75, 2), SKIN, { y: P + 3.75, z: .3, sx: 1.05, sy: 1.1, sz: 1 }),
    part(box(3, 1.6, 2.2), SKIN, { y: P + 5.1 }),
    // the left arm down at the side, the right one out in front, the thumb up
    part(box(.7, 2.8, .7), SKIN, { x: -1.85, y: P + 3.2, rz: -.12 }),
    part(box(.7, 2.6, .7), SKIN, { x: 1.7, y: P + 5.9, z: .2, rx: Math.PI / 2 + .4, rz: .2 }),
    part(box(.75, .7, .75), SKIN, { x: 1.95, y: P + 5.1, z: 2.55 }), part(box(.25, .55, .25), SKIN, { x: 1.95, y: P + 5.8, z: 2.55 }),
    // the head, its chin, and the pursed mouth
    part(ball(1.2, 2), SKIN, { y: P + 7.5, sx: .95 }),
    part(box(1.2, .5, .7), SKIN, { y: P + 6.5, z: .4 }),
    part(box(.4, .22, .2), 0xc0654d, { y: P + 6.95, z: 1.08 }),
    part(box(.22, .14, .1), 0x2c2c2c, { x: -.38, y: P + 7.55, z: 1.1 }), part(box(.22, .14, .1), 0x2c2c2c, { x: .38, y: P + 7.55, z: 1.1 }),
    // the swoop of hair, combed forward over the brow, and the small crown on top
    part(box(2.5, .75, 2.4), HAIR, { y: P + 7.95, z: -.1, rz: .08 }),
    part(box(2.3, .6, 1.1), HAIR, { x: .15, y: P + 8.05, z: 1, rx: -.25, ry: -.15, rz: .1 }),
    part(box(2.4, 1.1, .7), HAIR, { y: P + 7.3, z: -.95 }),
    part(cyl(.7, .65, .5, 10), GOLD, { x: -.25, y: P + 8.65, z: -.3, rz: .12 }),
  ])))
  return { group: g }
}

export { kejsare }
