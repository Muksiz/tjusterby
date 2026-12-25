// The player's wardrobe at home, in the garage: its
// two doors opened on the clothes there. robe: what hangs there after a night at Näste's (docs/story-mode.md).
import * as THREE from 'three/webgpu'
import { HOME_LAYOUT } from '../../world/home/homeplan.js'
import { bevel, drum, join, orb, piece, rod, slab, soft, turned } from './pieces.js'
import { shoe } from './shoes.js'

const OAK = 0xb98a56, OAK2 = 0xcfa26a, IN = 0x8a6238, BRASS = 0xb08d4f, HALF = Math.PI / 2

export function buildWardrobe(S, { robe = false } = {}) {
  const { x, z, w, d, h, y: F } = HOME_LAYOUT.wardrobe, parts = [], add = (g, color, at, surf, o) => parts.push(piece(g, color, at, surf, o)), f = x - d / 2
  // the carcass, open towards the room (-x)
  for (const e of [-1, 1]) { add(bevel(d, h, .024, .004), OAK, { x, y: F + .06, z: z + e * (w / 2 - .012) }, 'wood', { grain: 'y' }); for (const a of [-1, 1]) add(rod([x + a * (d / 2 - .05), F, z + e * (w / 2 - .06)], [x + a * (d / 2 - .05), F + .07, z + e * (w / 2 - .06)], .018, 10), IN, {}, 'wood') }
  add(bevel(.016, h, w - .03, .003), IN, { x: x + d / 2 - .01, y: F + .06, z }, 'wood', { grain: 'y' }); add(bevel(d + .03, .03, w + .04, .008), OAK2, { x, y: F + .06 + h, z }, 'wood', { grain: 'z' }); add(bevel(d, .024, w - .04, .004), OAK, { x, y: F + .06, z }, 'wood', { grain: 'z' })
  add(bevel(d - .04, .02, w - .05, .004), OAK, { x: x + .01, y: F + h - .26, z }, 'wood', { grain: 'z' }); add(rod([x, F + h - .34, z - w / 2 + .03], [x, F + h - .34, z + w / 2 - .03], .012, 12), BRASS, {}, 'brushed')
  // on the shelf: folded jumpers and a hat; under the clothes: shoes
  for (let k = 0; k < 4; k++) add(soft(.3, .05, .26, .02), [0x7d3b30, 0xd9cfb8, 0x37546b, 0x4c5d3f][k], { x: x + .02, y: F + h - .238 + k * .046, z: z - w / 2 + .22, ry: (k % 3 - 1) * .05 }, 'weave')
  add(turned([[.16, 0], [.165, .012], [.1, .02], [.095, .11], [.07, .125], [0, .125]], 26), 0x2b2d30, { x: x + .02, y: F + h - .238, z: z + .24 }, 'weave')
  for (const s of [-1, 1]) {
    parts.push(...shoe({ x, y: F + .084, z: z - .24 + s * .06 }, s, { upper: 0x26282b, sole: 0x5b4634, lining: 0x9a7650, lace: 0x4a4d52, thick: .016, surf: 'plain', finish: { rough: .35 } }))
    parts.push(...shoe({ x, y: F + .084, z: z + .11 + s * .06 }, s, { upper: 0xe6e2d8, sole: 0xb9b2a2, lining: 0x7d8790, lace: 0xf6f3ea, thick: .026, tab: 0x4c5d3f }))
  }
  // the clothes, each on its hanger: shoulders, and cloth hanging in a few folds from them
  const hang = (at, long, wide, color, { folds = 3, surf = 'weave', deep = .05, front = false } = {}) => {
    const y = F + h - .43, g = new THREE.CylinderGeometry(1, 1, 1, 36, 14, true), P = g.attributes.position
    for (let i = 0; i < P.count; i++) {
      const t = .5 - P.getY(i), a = Math.atan2(P.getX(i), P.getZ(i)), sh = Math.min(1, t * 9), q = (.35 + .65 * Math.sqrt(sh)) * (.86 + t * .2), k = 1 + Math.sin(a * folds * 2 + t * 1.7) * .13 * Math.min(1, t * 2)
      P.setXYZ(i, Math.sin(a) * wide * q * k, -t * long, Math.cos(a) * deep * (.55 + t * .7) * k)
    }
    if (front) g.rotateY(-HALF)
    g.computeVertexNormals(); add(g, color, { x, y, z: z + at }, surf); add(rod([x, y + .02, z + at], [x, y + .1, z + at], .003, 6), BRASS, {}, 'brushed')
    for (const e of [-1, 1]) if (!front) add(rod([x, y + .03, z + at], [x + e * wide * .5, y - .025, z + at], .006, 6), IN, {}, 'wood')
  }
  for (const [at, long, wide, color] of robe ? [[-.42, .66, .2, 0xd8d2c2], [-.34, .7, .21, 0x46627c], [.36, .72, .2, 0x8a4334], [.43, .62, .2, 0x4b5a3c]] : [[-.42, .66, .2, 0xd8d2c2], [-.3, .7, .21, 0x46627c], [-.17, .68, .2, 0x7c7f83], [-.04, .95, .22, 0x2f3a33], [.1, .7, .2, 0x8a4334], [.24, .66, .2, 0xe3dccb], [.38, .62, .2, 0x4b5a3c]]) hang(at, long, wide, color)
  if (robe) {
    // turned to whoever opens, to the floor nearly, green down its front and round its empty hood, and a tag
    const long = h - .5, y = F + h - .43, CLOTH = 0x3a463f, GREEN = 0x2f9a5c
    hang(0, long, .25, CLOTH, { folds: 6, deep: .15, front: true })
    for (const e of [-1, 1]) add(rod([x - .1, y - .1, z + e * .012], [x - .205, y - long, z + e * .02], .011, 8), GREEN, {}, 'weave')
    for (const e of [-1, 1]) { const a = [x - .02, y - .06, z + e * .17], b = [x - .1, y - .62, z + e * .235]; add(rod(a, b, .06, 16), CLOTH, {}, 'weave'); add(rod([b[0], b[1] + .015, b[2]], [b[0] - .004, b[1] - .03, b[2] + e * .003], .066, 16), GREEN, {}, 'weave') }
    add(turned([[.015, .12], [.07, .1], [.115, .02], [.12, -.08], [.09, -.17], [.06, -.19]], 28), CLOTH, { x: x - .03, y: y + .03, z }, 'weave'); add(orb(.085, 3).scale(.55, 1.1, .8), 0x020203, { x: x - .1, y: y - .005, z }, 'plain', { rough: 1 }); add(new THREE.TorusGeometry(.078, .011, 8, 32).rotateY(HALF).scale(1, 1.2, .95), GREEN, { x: x - .125, y: y - .005, z }, 'weave')
    add(drum(.028, .028, .006, 24).rotateZ(HALF), 0xc79b45, { x: x - .15, y: y - .27, z }, 'brushed'); add(slab(.003, .09, .055), 0xf4efe0, { x: x - .215, y: y - .42, z: z + .05, rx: .2 }); add(slab(.001, .03, .04), GREEN, { x: x - .218, y: y - .405, z: z + .05, rx: .2 })
  }
  const group = new THREE.Group(); group.name = 'home-wardrobe'
  const mat = S.mat({ outside: true }), body = new THREE.Mesh(join(parts), mat); body.castShadow = body.receiveShadow = true; group.add(body)
  const leaves = [-1, 1].map(e => {
    const l = w / 2 - .006, g = new THREE.Group(), q = [piece(bevel(.022, h - .02, l, .004), OAK2, { x: 0, y: 0, z: -e * l / 2 }, 'wood', { grain: 'y' }), piece(bevel(.008, h - .3, l - .16, .003), OAK, { x: -.012, y: .14, z: -e * l / 2 }, 'wood', { grain: 'y' }), piece(orb(.016, 2), BRASS, { x: -.03, y: h * .52, z: -e * (l - .05) }, 'brushed')]
    const m = new THREE.Mesh(join(q), mat); m.castShadow = m.receiveShadow = true; g.add(m); g.position.set(f - .012, F + .07, z + e * w / 2); group.add(g); return { g, e }
  })
  let open = false, at = 0
  return {
    group, robe,
    get open() { return open }, set open(v) { open = v },
    // true while they swing
    step(dt) { const to = open ? 1 : 0; if (at === to) return false; at = to > at ? Math.min(1, at + dt / .7) : Math.max(0, at - dt / .5); const k = at * at * (3 - 2 * at); for (const { g, e } of leaves) g.rotation.y = e * k * 1.85; return true },
  }
}
