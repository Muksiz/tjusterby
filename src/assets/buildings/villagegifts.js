// What the player can put by a village to calm it (src/tycoon/game.js NICE): a playground (lekplats) and a patch of trees
// with a bench (dunge), each a group at its middle, in metres at the people's size (person.js HUMAN_SCALE). The third, the
// sausage party, is festival.js.
import * as THREE from 'three/webgpu'
import { box, cyl, merge, mesh, part } from '../../world/kit.js'
import { HUMAN_SCALE, person } from '../people/person.js'
import { packTreeChunk } from '../../world/treechunks.js'
import { chunkTreeMat } from '../nature/tree.js'

const WOOD = 0xa87a4a, DARK = 0x6f5136, RED = 0xc8412f, BLUE = 0x2f6fb0, YELLOW = 0xe7b43a, STEEL = 0xa4abb0, SAND = 0xe2cf9c

// a bench 1.6 m long, looking along +z
const bench = (x, z, a = 0) => [part(box(1.6, .05, .36), WOOD, { y: .42 }), part(box(1.6, .3, .05), WOOD, { y: .62, z: -.2, rx: -.15 }), ...[-.65, .65].map(u => part(box(.07, .42, .34), DARK, { x: u }))].map(g => g.rotateY(a).translate(x, 0, z))

// a small one at play: a person two thirds the size
function child(i, x, z, a) {
  const p = person(i, false)
  p.scale.setScalar(.66); p.position.set(x, 0, z); p.rotation.y = a
  return p
}

export function playground() {
  const g = new THREE.Group(), world = new THREE.Group()
  world.scale.setScalar(HUMAN_SCALE); g.add(world)
  const P = [
    // the sand, with its edge of logs
    part(box(13.4, .08, 9.4), SAND, { y: .02 }), ...[-1, 1].flatMap(k => [part(box(13.6, .22, .2), DARK, { z: k * 4.7 }), part(box(.2, .22, 9.4), DARK, { x: k * 6.7 })]),
    // the swings: two frames, a beam, and two seats on their chains
    ...[-1, 1].flatMap(k => [-1, 1].map(s => part(cyl(.06, .06, 2.75, 6), RED, { x: -3.6 + k * 2, z: -2.4 + s * .75, rx: -s * .27 }))),
    part(cyl(.06, .06, 4.2, 6).rotateZ(Math.PI / 2), RED, { x: -1.5, y: 2.6, z: -2.4 }),
    ...[-.95, .95].flatMap(u => [part(box(.5, .05, .22), 0x25282b, { x: -3.6 + u, y: .5, z: -2.4 }), ...[-.22, .22].map(v => part(box(.02, 2.1, .02), STEEL, { x: -3.6 + u + v, y: .52, z: -2.4 }))]),
    // the tower, its roof and the slide down from it
    ...[-.7, .7].flatMap(u => [-.7, .7].map(v => part(box(.12, 2.9, .12), WOOD, { x: 2.6 + u, z: -2 + v }))),
    part(box(1.5, .08, 1.5), DARK, { x: 2.6, y: 1.4, z: -2 }), part(new THREE.ConeGeometry(1.35, .9, 4).rotateY(Math.PI / 4).translate(0, .45, 0), BLUE, { x: 2.6, y: 2.85, z: -2 }),
    ...[-1, 1].map(k => part(box(1.4, .5, .05), YELLOW, { x: 2.6, y: 1.6, z: -2 + k * .72 })), ...[.3, .7, 1.1].map(y => part(box(.05, .06, 1.2), WOOD, { x: 1.86, y, z: -2 })),
    part(box(2.75, .05, .6).rotateZ(-.55), YELLOW, { x: 4.45, y: .75, z: -2 }), ...[-1, 1].map(k => part(box(2.75, .2, .04).rotateZ(-.55), YELLOW, { x: 4.45, y: .78, z: -2 + k * .3 })),
    // the seesaw, the sandpit's bucket and a spring horse
    part(box(.25, .5, .3), DARK, { x: -3.2, z: 2 }), part(box(3, .08, .28).rotateZ(.16), BLUE, { x: -3.2, y: .5, z: 2 }), ...[-1, 1].map(k => part(box(.05, .3, .3), RED, { x: -3.2 + k * 1.15, y: .55 + k * .19, z: 2 })),
    part(cyl(.14, .1, .24, 10), RED, { x: .9, z: 2.3 }), part(new THREE.ConeGeometry(.5, .45, 10).translate(0, .2, 0), 0xd8c38c, { x: 1.6, z: 2.5 }),
    part(cyl(.08, .08, .4, 8), 0x33373a, { x: 4.2, z: 1.8 }), part(box(.9, .35, .28), YELLOW, { x: 4.2, y: .4, z: 1.8 }), part(box(.25, .5, .24), YELLOW, { x: 4.6, y: .65, z: 1.8 }),
    ...bench(-1.2, 4.1, Math.PI), ...bench(3.4, 4.1, Math.PI),
  ]
  world.add(mesh(merge(P)))
  const s = HUMAN_SCALE
  g.add(child(1, 1.1 * s, 3 * s, 2.6), child(4, -4.9 * s, 1.1 * s, .6), child(3, 5.9 * s, -1.2 * s, -2))
  return g
}

// (kind: 0 spruce, 1 pine, 2 birch, as the map's trees)
const TREES = [[-4.6, -3.8, 2, 1], [-1.2, -5, 0, 1.05], [2.6, -4.2, 2, .9], [5, -2, 1, 1], [-5.3, .2, 1, .95], [5.2, 2.2, 2, 1.05], [-4, 4, 0, .9], [-.4, 5, 2, 1], [3.2, 5, 0, .8], [-1.8, -1.6, 2, .8]]
let treeMat = null
export function grove() {
  const g = new THREE.Group()
  const t = new THREE.Mesh(packTreeChunk(TREES.map(([x, z, kind, s]) => ({ x, z, kind, s, a: x * 3 })), () => 0, 0), treeMat ??= chunkTreeMat({ sway: false }))
  t.castShadow = true; t.receiveShadow = true
  const seat = mesh(merge(bench(0, 0, .5))); seat.scale.setScalar(HUMAN_SCALE); seat.position.set(1.4, 0, .8)
  g.add(t, seat)
  return g
}
