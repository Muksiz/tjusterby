// The emperor's statue (p_kejsare): the fairy-tale emperor in his new clothes, by Borgå cathedral. A made-up cartoon
// figure, not anyone real: a round little man, smooth as a doll, chin up and proud, a sceptre raised in his right hand,
// the left fist on his hip, a long white beard and curled moustache, and a tall gold crown with points. He stands on a
// stone plinth with a gold plaque at the front (+z).
import * as THREE from 'three'
import { part, merge, box, cyl, cone, ball, mesh } from '../../world/kit.js'

const SKIN = 0xf0c4a4, BEARD = 0xf2efe8, GOLD = 0xe2b43c, STONE = 0x8d8b84, RUBY = 0xb8323a, EYE = 0x2c2c2c

function kejsare() {
  const g = new THREE.Group()
  const P = 1.8 // the top of the plinth
  // the crown's five points, round its rim
  const points = [0, 1, 2, 3, 4].map(i => {
    const a = i / 5 * Math.PI * 2
    return part(cone(.22, .55, 6), GOLD, { x: Math.sin(a) * .62, y: P + 8.95, z: Math.cos(a) * .62 })
  })
  g.add(mesh(merge([
    // the plinth and its plaque
    part(box(6, 1.4, 6), STONE), part(box(4.8, .4, 4.8), 0xa9a69c, { y: 1.4 }),
    part(box(2.4, .7, .12), GOLD, { y: .45, z: 3.02 }),
    // short legs, a little apart, and the feet
    part(box(.85, 2.2, .85), SKIN, { x: -.75, y: P, rz: .06 }), part(box(.85, 2.2, .85), SKIN, { x: .75, y: P, rz: -.06 }),
    part(box(.95, .35, 1.3), SKIN, { x: -.8, y: P, z: .2 }), part(box(.95, .35, 1.3), SKIN, { x: .8, y: P, z: .2 }),
    // a round body, a ball of an emperor
    part(ball(1.9, 2), SKIN, { y: P + 4, sx: 1, sy: 1.05, sz: .9 }),
    // the left arm bent, its fist on the hip
    part(box(.65, 1.7, .65), SKIN, { x: -2.15, y: P + 4.1, rz: .7 }),
    part(box(.65, 1.5, .65), SKIN, { x: -2.6, y: P + 3.2, rz: -.75 }),
    part(ball(.42, 1), SKIN, { x: -1.75, y: P + 3.35 }),
    // the right arm raised high, the sceptre in its fist
    part(box(.65, 2.6, .65), SKIN, { x: 1.75, y: P + 5, rz: -.45 }),
    part(ball(.45, 1), SKIN, { x: 2.95, y: P + 7.35 }),
    part(cyl(.12, .12, 3.4, 8), GOLD, { x: 2.95, y: P + 6 }),
    part(ball(.42, 1), GOLD, { x: 2.95, y: P + 9.5 }), part(ball(.2, 1), RUBY, { x: 2.95, y: P + 9.95 }),
    // the head, tipped back a little: nose in the air
    part(ball(1.15, 2), SKIN, { y: P + 7.1 }),
    part(ball(.28, 1), SKIN, { y: P + 7.3, z: 1.12, sy: .9 }),
    part(box(.24, .1, .1), EYE, { x: -.42, y: P + 7.65, z: 1.02 }), part(box(.24, .1, .1), EYE, { x: .42, y: P + 7.65, z: 1.02 }),
    // the curled moustache and a long pointed beard down over the chest
    part(box(.9, .2, .25), BEARD, { x: -.5, y: P + 6.95, z: 1.15, rz: -.25 }), part(box(.9, .2, .25), BEARD, { x: .5, y: P + 6.95, z: 1.15, rz: .25 }),
    part(ball(.18, 1), BEARD, { x: -.98, y: P + 7.15, z: 1.12 }), part(ball(.18, 1), BEARD, { x: .98, y: P + 7.15, z: 1.12 }),
    part(cone(.75, 2.2, 8), BEARD, { y: P + 6.95, z: .95, rx: Math.PI, sz: .6 }),
    // a white fringe round the back of the head, and the tall crown with a ruby at the front
    part(box(2.2, .5, .9), BEARD, { y: P + 7.05, z: -.7 }),
    part(cyl(.78, .72, .75, 12), GOLD, { y: P + 8.2 }),
    part(ball(.16, 1), RUBY, { y: P + 8.55, z: .8 }),
    ...points,
  ])))
  return { group: g }
}

export { kejsare }
