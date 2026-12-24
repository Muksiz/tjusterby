// The swimming bag by the front door (only in the story, story/main.js): a sports bag, open, with a towel rolled up in it.
import * as THREE from 'three/webgpu'
import { HOME_LAYOUT } from '../../world/home/homeplan.js'
import { drum, join, pipe, piece, soft } from './pieces.js'

const NAVY = 0x21406b, STRAP = 0xe9e4d6, TOWEL = 0x3f86c4, HALF = Math.PI / 2
export function buildBag(S) {
  const { bag: { x, z }, house: { floorY: F } } = HOME_LAYOUT, parts = [], add = (g, c, at, surf = 'weave', o) => parts.push(piece(g, c, at, surf, o))
  add(soft(.56, .27, .28, .09), NAVY, { x, y: F, z }); for (const e of [-1, 1]) { add(soft(.05, .2, .22, .02), STRAP, { x: x + e * .16, y: F + .035, z }); add(pipe([[x + e * .12, F + .2, z + .13], [x + e * .1, F + .42, z + .05], [x + e * .1, F + .42, z - .05], [x + e * .12, F + .2, z - .13]], .009, 20, 7), STRAP, {}) }
  add(drum(.075, .075, .4, 20), TOWEL, { x: x - .2, y: F + .28, z, rz: -HALF })
  const mesh = new THREE.Mesh(join(parts), S.mat())
  mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'bag'
  return mesh
}
