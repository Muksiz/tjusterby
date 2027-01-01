// Den försvunna kärnan set out on the coffee table at home, once GEM-1 has sent it (story/state.js): the board, a few tiles, the three pieces and
// the die. Played on in world/boardgame/.
import * as THREE from 'three/webgpu'
import { HOME_LAYOUT } from '../../world/home/homeplan.js'
import { BOARD, NODES, PLACES } from '../../world/boardgame/board.js'
import { paintBoard } from '../boardgame/art.js'
import { drum, join, piece, soft } from './pieces.js'

const CARD = 0xd8cba8, TILE = 0x274a5c, H = .006
export async function buildBoardGame(S) {
  const { board: { x, y, z, w, turn }, house: { floorY: F } } = HOME_LAYOUT, l = w * BOARD.h / BOARD.w, k = w / BOARD.w, g = new THREE.Group(), parts = [], add = (geo, c, at, surf = 'plain', o) => parts.push(piece(geo, c, at, surf, o))
  const on = id => ({ x: (NODES[id].x - BOARD.w / 2) * k, y: H, z: (NODES[id].y - BOARD.h / 2) * k })
  add(soft(w, H, l, .001), CARD, { y: -.0004 }, 'rough', { relief: .3 })
  for (const id of PLACES) add(drum(.0082, .0082, .0022, 20), TILE, on(id), 'plain', { rough: .5 })
  add(soft(.011, .011, .0095, .002), 0xe2dabf, { ...on('vit'), z: on('vit').z + .009 })
  for (const [id, c] of [['entre', 0xff9b3d], ['grus', 0xe85a7a]]) { add(drum(.0035, .0055, .014, 14), c, on(id)); add(drum(.0038, .0038, .006, 12), 0xfff3d8, { ...on(id), y: H + .014 }) }
  add(soft(.011, .011, .011, .002), 0xf4efe0, { x: w / 2 - .035, z: l / 2 + .018, ry: .5 })
  const things = new THREE.Mesh(join(parts), S.mat()), canvas = document.createElement('canvas')
  await paintBoard(canvas, 1536)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const print = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(0, H + .0004, 0), S.light(S.plain({ map, roughness: .7 })))
  things.castShadow = things.receiveShadow = print.receiveShadow = true
  g.add(things, print); g.position.set(x, F + y, z); g.rotation.y = turn; g.name = 'boardgame'
  return { group: g, dispose() { map.dispose() } }
}
