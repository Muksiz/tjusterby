// The red book on the desk at home (only once the story has put it there: story/main.js): a site book in red cloth, shut, its pages'
// edges showing, with a worn spine, a pale label and a ribbon. Read in story/redbook.js.
import * as THREE from 'three/webgpu'
import { HOME_LAYOUT } from '../../world/home/homeplan.js'
import { bevel, join, piece, pipe, soft } from './pieces.js'

const CLOTH = 0x8f1d1c, SPINE = 0x741415, PAGES = 0xefe6cf, LABEL = 0xe9dcb8, INK = 0x2a2620, RIBBON = 0xc79b45
export function buildRedBook(S) {
  const { book: { x, z, w, l, turn }, desk: { top }, house: { floorY: F } } = HOME_LAYOUT, parts = [], add = (g, c, at, surf = 'weave', o) => parts.push(piece(g, c, at, surf, o))
  // (read from the chair: its foot towards +x, its spine on the left, +z)
  for (const y of [0, .027]) add(bevel(l, .004, w, .0015), CLOTH, { y }, 'weave')
  add(bevel(l - .012, .023, w - .012, .001), PAGES, { y: .004, z: .002 }, 'rough', { relief: .3 })
  add(soft(l, .031, .012, .005), SPINE, { z: w / 2 }, 'weave')
  add(bevel(.062, .0008, .098, .0003), LABEL, { x: -.045, y: .031 }, 'rough', { relief: .2 })
  for (const [dx, long] of [[-.058, .07], [-.044, .05], [-.031, .06]]) add(bevel(.0032, .0004, long, .0001), INK, { x: dx, y: .0318 }, 'plain', { rough: .9 })
  add(pipe([[l / 2 - .01, .02, -.02], [l / 2 + .006, .012, -.021], [l / 2 + .028, .002, -.026], [l / 2 + .05, .0016, -.018]], .0016, 14, 5), RIBBON, {}, 'weave')
  const mesh = new THREE.Mesh(join(parts), S.mat())
  mesh.position.set(x, F + top, z); mesh.rotation.y = turn
  mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'red-book'
  return mesh
}
