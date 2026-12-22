// The player's desk at home and the computer on it (only in the story, story.html: homeworld.js computer): against the bath's
// wall, across from the bed. Its screen is a canvas drawn on by whoever owns the computer (story/main.js).
import * as THREE from 'three/webgpu'
import { HOME_LAYOUT } from '../../world/homeplan.js'
import { bevel, drum, join, orb, pipe, piece, rod, slab, soft, turned } from './pieces.js'

const OAK = 0xb98a56, TOP = 0xcfa26a, OAK_DARK = 0x7a5232, ALU = 0xc9cdd0, DARK = 0x17191b, BRASS = 0xb08d4f, HALF = Math.PI / 2

// S: createSurfaces(); draw(ctx, w, h): the picture on the screen
export function buildDesk(S, draw) {
  const { desk, house: { floorY: F } } = HOME_LAYOUT, { x, z, w, d, top, screen } = desk, parts = [], lit = [], y = F + top
  const add = (g, color, at, surf, o) => parts.push(piece(g, color, at, surf, o))
  // the desk: a thick top on tapered legs, drawers on the right
  add(soft(d, .035, w, .012), TOP, { x, y: y - .035, z }, 'wood', { grain: 'z' })
  add(bevel(d - .1, .09, w - .12), OAK, { x, y: y - .125, z }, 'wood', { grain: 'z' })
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(rod([x + a * (d / 2 - .05), F, z + b * (w / 2 - .06)], [x + a * (d / 2 - .07), y - .1, z + b * (w / 2 - .09)], .014, 10, .024), OAK_DARK, {}, 'wood')
  for (const e of [-.42, .42]) { add(bevel(.014, .07, .38, .004), 0xcb9c64, { x: x + d / 2 - .045, y: y - .115, z: z + e }, 'wood', { grain: 'z' }); add(orb(.01, 2), BRASS, { x: x + d / 2 - .034, y: y - .08, z: z + e }, 'brushed') }
  // the computer: one piece of aluminium on a foot
  const { x: sx, y: sy, w: sw, h: sh } = screen
  add(soft(.2, .012, .24, .005), ALU, { x: sx - .02, y, z }, 'brushed'); add(bevel(.02, .2, .09, .004), ALU, { x: sx - .06, y: y + .01, z }, 'brushed')
  add(soft(.03, sh + .035, sw + .035, .008), DARK, { x: sx - .017, y: sy - sh / 2 - .0175, z }, 'plain', { rough: .25 }); add(soft(.018, sh + .02, sw + .02, .006), ALU, { x: sx - .038, y: sy - sh / 2 - .01, z }, 'brushed')
  add(soft(.14, .012, .43, .005), ALU, { x: x + .13, y, z }, 'brushed')
  for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) add(slab(.02, .005, .024), 0xf2f3f3, { x: x + .078 + r * .026, y: y + .012, z: z - .188 + k * .0289 }, 'plain', { rough: .5 })
  add(soft(.105, .022, .06, .01), 0xf2f3f3, { x: x + .13, y, z: z - .33 }, 'plain', { rough: .3 })
  // a lamp, a mug, a notebook with a pencil and the last few issues of the paper
  const lz = z + w / 2 - .17, lx = x - .14
  add(drum(.07, .075, .018, 24), DARK, { x: lx, y, z: lz }, 'plain', { rough: .4 }); add(pipe([[lx, y + .01, lz], [lx - .03, y + .22, lz], [lx + .02, y + .4, lz - .02], [lx + .15, y + .44, lz - .05]], .007, 20, 8), BRASS, {}, 'brushed')
  add(turned([[.02, .07], [.045, .06], [.085, 0], [.08, 0], [.042, .052]], 26), 0x3f5b42, { x: lx + .17, y: y + .385, z: lz - .055 }, 'plain', { rough: .35 }); lit.push(piece(orb(.03, 2), 0xffefd0, { x: lx + .17, y: y + .405, z: lz - .055 }))
  add(turned([[0, 0], [.036, 0], [.04, .09], [.036, .09], [.033, .012], [0, .012]], 24), 0xa9472f, { x: x + .02, y, z: z - w / 2 + .3 }, 'plain', { rough: .3 }); add(new THREE.TorusGeometry(.024, .006, 8, 18), 0xa9472f, { x: x + .06, y: y + .047, z: z - w / 2 + .3 }, 'plain', { rough: .3 })
  add(soft(.21, .014, .15, .003), 0x2f4a5c, { x: x + .12, y, z: z + .42, ry: .2 }, 'weave'); add(slab(.195, .003, .135), 0xf3efe4, { x: x + .12, y: y + .014, z: z + .42, ry: .2 }); add(drum(.004, .004, .15, 6), 0xe0a72c, { x: x + .05, y: y + .022, z: z + .4, rx: HALF, rz: .3 })
  for (let k = 0; k < 4; k++) add(slab(.29, .006, .2), k % 2 ? 0xe9e4d6 : 0xf3efe4, { x: x - .1, y: y + k * .006, z: z - w / 2 + .16, ry: (k * 37 % 5 - 2) * .05 }, 'plain', { rough: .9 })
  // the chair, pushed out a little
  const cx = x + d / 2 + .3, seat = F + .46
  add(soft(.44, .06, .44, .025), 0x3f5b42, { x: cx, y: seat - .06, z }, 'weave'); add(soft(.045, .32, .4, .02), 0x3f5b42, { x: cx + .24, y: seat + .16, z, rz: -.12 }, 'weave')
  for (const b of [-1, 1]) add(rod([cx + .19, seat - .05, z + b * .15], [cx + .25, seat + .3, z + b * .15], .011, 8), OAK_DARK, {}, 'wood')
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(rod([cx + a * .22, F, z + b * .21], [cx + a * .16, seat - .05, z + b * .16], .012, 10, .018), OAK_DARK, {}, 'wood')

  const group = new THREE.Group(); group.name = 'home-desk'
  const body = new THREE.Mesh(join(parts), S.mat()), glowMat = S.glow(0xffc66e), glow = new THREE.Mesh(join(lit), glowMat)
  body.castShadow = body.receiveShadow = true
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * sh / sw)
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh).rotateY(HALF), new THREE.MeshBasicMaterial({ map: tex, color: 0x9a9a9a })); glass.position.set(sx, sy, z); glass.name = 'computer'
  group.add(body, glow, glass)
  const refresh = () => { draw(cv.getContext('2d'), cv.width, cv.height); tex.needsUpdate = true }
  refresh()
  return { group, refresh, update(lamps) { glowMat.emissiveIntensity = .6 + lamps * 1.6 }, dispose() { tex.dispose() } }
}
