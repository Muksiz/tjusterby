// Kreppelby's office towers (four kinds) and the hay company's headquarters, with glass that lights at night, and their slabs.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, cone, MAT, mesh, signMesh, NIGHT_MATS } from '../../world/kit.js'

// ---------- Kreppelby's skyscrapers (the side quest) ----------
// glass that lights up at night (registered with the day cycle through NIGHT_MATS)
const towerGlass = standardMat({ color: 0x7fa6c2, metalness: .45, roughness: .18, emissive: 0xffd58a, emissiveIntensity: 0 })
NIGHT_MATS.push([towerGlass, 0, .55])
const FLOOR = 3.2, STONE = 0xf2f2ee, GREY = 0x9aa3a8, DARK = 0x3a444b, PALE = 0xcfd3d6, GOLD = 0xe4b45c, CREAM = 0xe9dcc4, LEAF = 0x4d8a3f, GRANITE = 0x8b8880
// a block of glass with white floor bands every 3.2 units, standing on y = 0 at (x, z)
function slab(w, d, h, { x = 0, y = 0, z = 0, band = STONE } = {}) {
  const parts = [part(box(w + .3, .6, d + .3), band, { x, y, z })]
  for (let f = FLOOR; f < h - .5; f += FLOOR) parts.push(part(box(w + .2, .35, d + .2), band, { x, y: y + f, z }))
  parts.push(part(box(w + .5, .8, d + .5), band, { x, y: y + h, z }))
  return parts
}
const glass = (w, d, h, x = 0, z = 0, y = 0) => { const m = new THREE.Mesh(box(w, h, d), towerGlass); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m }
// fins up the façades, n to a side, from y up h, reaching out by t
function fins(w, d, h, n, color, { x = 0, y = 0, z = 0, t = .22, wide = .16 } = {}) {
  const out = []
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) out.push(part(box(wide, h, t), color, { x: x - w / 2 + w * i / n, y, z: z + s * (d / 2 + t / 2) }), part(box(t, h, wide), color, { x: x + s * (w / 2 + t / 2), y, z: z - d / 2 + d * i / n }))
  return out
}
// a floor of machinery: dark louvres all round
const plant = (w, d, y, { x = 0, z = 0, h = 2.9 } = {}) => [part(box(w + .12, h, d + .12), DARK, { x, y, z }), ...[0, 1, 2, 3].map(i => part(box(w + .3, .16, d + .3), GREY, { x, y: y + .3 + i * h / 4.4, z }))]
// the street floor: a granite foot, a tall lobby under a roof out over its doors on the +z side
function lobby(w, d, color, { x = 0, z = 0 } = {}) {
  const F = z + d / 2, out = [part(box(w + 2.4, 1.3, d + 2.4), GRANITE, { x, y: -1, z }), part(box(w * .62, .3, 2.8), color, { x, y: 4.6, z: F + 1.2 }), part(box(w * .62 - .3, .1, 2.5), 0xf4f1d8, { x, y: 4.52, z: F + 1.2 })]
  for (const s of [-1, 1]) out.push(part(cyl(.14, .14, 4.3, 8), PALE, { x: x + s * w * .26, y: .3, z: F + 2.2 }), part(box(1.2, .7, .8), GRANITE, { x: x + s * (w / 2 - .4), y: .3, z: F + .8 }), part(new THREE.IcosahedronGeometry(.6, 1), LEAF, { x: x + s * (w / 2 - .4), y: 1.25, z: F + .8 }))
  for (let i = 0; i < 3; i++) out.push(part(box(.95, 3, .16), DARK, { x: x - 1.1 + i * 1.1, y: .3, z: F + .18 }), part(box(.08, .8, .1), PALE, { x: x - .75 + i * 1.1, y: 1.3, z: F + .3 }))
  return out
}
// what stands on a flat roof: a parapet, the lifts' house, coolers with their fans
const roofTop = (w, d, y, color, { x = 0, z = 0 } = {}) => [...[-1, 1].flatMap(s => [part(box(w + .5, 1, .3), color, { x, y: y + .8, z: z + s * (d / 2 + .1) }), part(box(.3, 1, d + .5), color, { x: x + s * (w / 2 + .1), y: y + .8, z })]), part(box(w * .4, 2.6, d * .4), GREY, { x: x - w * .14, y: y + .8, z: z - d * .12 }),
  ...[-1, 1].flatMap(s => [part(box(1.5, 1.1, 1.3), PALE, { x: x + w * .27, y: y + .8, z: z + s * d * .2 }), part(cyl(.48, .48, .16, 10), DARK, { x: x + w * .27, y: y + 1.9, z: z + s * d * .2 })])]

function towerModel(k) {
  const g = new THREE.Group(), lamp = (h, x = 0) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.8, .8, .8), MAT.red); l.position.set(x, h, 0); g.add(l) }
  if (k === 0) {
    // Kreppelby Tower: a glass box in white fins, 22 floors, a floor of machinery half way, and a pad for the helicopter nobody has
    g.add(glass(9, 9, 70), mesh(merge([...slab(9, 9, 70), ...fins(9, 9, 69, 8, STONE, { y: .6 }), ...[-1, 1].flatMap(s => [-1, 1].map(q => part(box(.9, 71, .9), STONE, { x: s * 4.4, z: q * 4.4 }))), ...plant(9.2, 9.2, 35.4), ...lobby(9, 9, STONE), ...roofTop(9, 9, 70, STONE),
      part(cyl(.3, .3, 2.6, 8), GREY, { x: 1, y: 70.8, z: 2.2 }), part(cyl(2.6, 2.6, .25, 20), 0x5d6468, { x: 1, y: 73.3, z: 1.6 }), part(cyl(2.2, 2.2, .06, 20), GOLD, { x: 1, y: 73.54, z: 1.6 }), part(cyl(2, 2, .08, 20), 0x5d6468, { x: 1, y: 73.54, z: 1.6 }), ...[-.6, .6].map(u => part(box(.3, .06, 2), STONE, { x: 1 + u, y: 73.62, z: 1.6 })), part(box(1.2, .06, .3), STONE, { x: 1, y: 73.62, z: 1.6 }), part(box(.2, 1.4, .2), GREY, { y: 73.2, x: 0, z: -1 })])))
    lamp(74.5)
  } else if (k === 1) {
    // Jackarby Trade Center: two towers, a hall between their feet and a bridge half way up
    const P = []
    for (const x of [-6.5, 6.5]) { g.add(glass(8, 8, 84, x)); P.push(...slab(8, 8, 84, { x }), ...fins(8, 8, 83, 5, PALE, { x, y: .6, t: .34, wide: .3 }), ...plant(8.2, 8.2, 28.9, { x }), ...plant(8.2, 8.2, 57.7, { x }), ...roofTop(8, 8, 84, PALE, { x }), ...lobby(8, 8, GREY, { x })) }
    g.add(glass(5.4, 4.6, 5.8, 0, 0, 41.6), glass(5.2, 6, 6.2, 0, 0, .4)); P.push(...slab(5.2, 4.6, 5.8, { y: 41.4 }), part(box(5.6, .5, 6.6), PALE, { y: 6.4 }), ...[-1, 1].flatMap(s => [-1, 1].map(q => part(box(.3, 7.4, .3), GREY, { x: s * 1.5, y: 35, z: q * 2, rz: s * .55 }))))
    P.push(part(cyl(.1, .32, 9, 8), 0x777777, { x: -6.5, y: 84.8 }), ...[2, 4, 6].map(y => part(box(1.3 - y * .12, .1, .1), 0x777777, { x: -6.5, y: 84.8 + y })))
    g.add(mesh(merge(P)))
    lamp(94.2, -6.5) // on top of the antenna, which stands on the west tower
  } else if (k === 2) {
    // Kreppelby Heights: stepped, in pale stone, trees on its terrace, with a golden crown
    const P = [...slab(12, 10, 52, { band: CREAM }), ...slab(9, 8, 26, { y: 52, band: CREAM }), ...fins(12, 10, 52.4, 6, CREAM, { t: .4, wide: .7 }), ...fins(9, 8, 26, 5, CREAM, { y: 52, t: .36, wide: .55 }), ...lobby(12, 10, GOLD)]
    for (const y of [12.6, 51.9]) P.push(part(box(12.8, .3, 10.8), GOLD, { y: y + .7 })); for (const [x, z] of [[-5.4, 4.4], [-5.4, 0], [-5.4, -4.4], [5.4, 4.4], [5.4, 0], [5.4, -4.4], [-1.8, 4.6], [1.8, 4.6]]) P.push(part(new THREE.IcosahedronGeometry(.75, 1), LEAF, { x, y: 53.9, z }), part(box(1, .5, .8), GRANITE, { x, y: 52.8, z }))
    P.push(part(box(8.2, 1.6, 7.4), CREAM, { y: 78.8 }), part(cone(5.2, 7.6, 4), GOLD, { y: 80.2, ry: Math.PI / 4 }), ...[0, 1, 2, 3].map(i => part(cyl(.07, .16, 8.4, 6), 0xc9922a, { x: Math.cos(i * Math.PI / 2 + Math.PI / 4) * 2.55, y: 80, z: Math.sin(i * Math.PI / 2 + Math.PI / 4) * 2.55, rz: Math.cos(i * Math.PI / 2 + Math.PI / 4) * .58, rx: -Math.sin(i * Math.PI / 2 + Math.PI / 4) * .58 })), ...[-1, 1].flatMap(s => [-1, 1].map(q => part(cone(.6, 2.4, 6), GOLD, { x: s * 4, y: 80.2, z: q * 3.6 }))))
    g.add(glass(12, 10, 52), glass(9, 8, 26, 0, 0, 52), mesh(merge(P)))
    lamp(88.5)
  } else {
    // Burj Kreppelby: tapering tiers, each a square turned over a square, and a spire, the tallest thing on the board
    const tiers = [[13, 40], [10, 34], [7.5, 28], [5, 20], [3, 14]]
    let y = 0
    const parts = [...lobby(13, 13, PALE)]
    for (const [i, [w, h]] of tiers.entries()) {
      const v = w * .82, turned = glass(v, v, h - 2.4, 0, 0, y); turned.rotation.y = Math.PI / 4; g.add(glass(w * .9, w * .9, h, 0, 0, y), turned)
      parts.push(...slab(w * .9, w * .9, h, { y }), ...fins(w * .9, w * .9, h, 4 - (i > 2), PALE, { y, t: .26, wide: .22 })); for (let f = 0; f < h - 3; f += FLOOR * 2) parts.push(part(box(v + .2, .3, v + .2), STONE, { y: y + f, ry: Math.PI / 4 })); parts.push(part(box(v + .4, .6, v + .4), STONE, { y: y + h - 2.6, ry: Math.PI / 4 })); if (i < 3) parts.push(...plant(w * .9 + .1, w * .9 + .1, y + h - 3.4, { h: 2.2 })); y += h
    }
    parts.push(part(cyl(.55, 1.1, 8, 8), 0xdfe4e6, { y }), part(cyl(.3, .5, 9, 8), 0xdfe4e6, { y: y + 8 }), part(cyl(.12, .28, 9, 8), 0xdfe4e6, { y: y + 17 }), ...[8, 17].map(u => part(cyl(.75 - u * .02, .75 - u * .02, .3, 8), GREY, { y: y + u })))
    g.add(mesh(merge(parts)))
    lamp(y + 26.5)
  }
  return g
}

// Tjusterby Hö's headquarters, which starts it all: three floors of glass behind larch slats, meadow on the roof with the name over it, and the first
// bale on its plinth by the doors
function hayHq() {
  const g = new THREE.Group(), WOOD = 0xb98a5a, W2 = 0xa0744a, GREEN = 0x2f6b3a, F = 4, H = 9.6, P = [...slab(12, 8, H), part(box(13, 3.4, 9), GRANITE, { y: -3.2 }), part(box(12.7, .5, 8.7), 0x7fae55, { y: 10.2 })]
  for (let i = 0; i < 26; i++) { const x = -5.9 + i * .47; if (Math.abs(x + .2) > 1.8) P.push(part(box(.14, H - .4, .3), i % 2 ? WOOD : W2, { x, y: .5, z: F + .3 })); P.push(part(box(.14, H - .4, .3), i % 2 ? WOOD : W2, { x, y: .5, z: -F - .3 })) } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) P.push(part(box(.3, H - .4, .14), i % 2 ? WOOD : W2, { x: s * 6.3, y: .5, z: -3.6 + i * .9 }))
  // the doors, set in a green frame two floors high, steps and a roof over them
  P.push(...[-1, 1].map(s => part(box(.4, 6.2, .9), GREEN, { x: -.2 + s * 1.9, y: .2, z: F + .3 })), part(box(4.2, .5, .9), GREEN, { x: -.2, y: 6.2, z: F + .3 }), part(box(4.6, .2, 1.9), GREEN, { x: -.2, y: 3.1, z: F + .9 }), ...[-1, 1].flatMap(s => [part(box(1, 2.5, .12), DARK, { x: -.2 + s * .55, y: .3, z: F + .2 }), part(box(.06, .7, .1), PALE, { x: -.2 + s * .12, y: 1.2, z: F + .32 })]), part(box(5, .3, 2.4), 0xa19d94, { x: -.2, y: -.05, z: F + 1.2 }))
  for (const s of [-1, 1]) P.push(part(box(12.9, .5, .24), WOOD, { y: 10.3, z: s * 4.4 }), part(box(.24, .5, 8.9), WOOD, { x: s * 6.4, y: 10.3 })); for (const x of [-4.2, -1.4, 1.4, 4.2]) P.push(part(box(.14, 1.7, .14), DARK, { x, y: 10.4, z: .4 }), part(box(.1, 1.5, .1), DARK, { x, y: 10.6, z: -.1, rx: .5 }))
  P.push(part(box(2.4, 1.3, 1.8), GREY, { x: 4, y: 10.6, z: -2.4 }), part(cyl(.5, .5, .16, 10), DARK, { x: 4, y: 11.9, z: -2.4 }))
  // the bale, planters, three flagpoles
  P.push(part(box(3.4, .5, 2.6), GRANITE, { x: -4.3, y: 0, z: 6.6 }), part(new THREE.CylinderGeometry(1.3, 1.3, 2, 18).rotateX(Math.PI / 2), 0xd8bf6a, { x: -4.3, y: 1.8, z: 6.6 }), ...[-.6, 0, .6].map(z => part(new THREE.CylinderGeometry(1.33, 1.33, .07, 18).rotateX(Math.PI / 2), 0xb99c48, { x: -4.3, y: 1.8, z: 6.6 + z })), ...[.4, .8].map(r => part(new THREE.TorusGeometry(r, .05, 4, 16), 0xb99c48, { x: -4.3, y: 1.8, z: 7.62 })))
  for (const x of [3, 5]) P.push(part(box(1.3, .6, .8), GRANITE, { x, z: 5.6 }), part(new THREE.IcosahedronGeometry(.62, 1), LEAF, { x, y: .95, z: 5.6, sy: .8 })); for (const [i, c] of [0x2f6b3a, STONE, 0xd8bf6a].entries()) P.push(part(cyl(.05, .08, 8, 8), STONE, { x: 3 + i * 1.3, z: 7.2 }), part(box(.9, 1.5, .04), c, { x: 3.5 + i * 1.3, y: 6.3, z: 7.2 }))
  g.add(glass(12, 8, H), mesh(merge(P)))
  for (const s of [-1, 1]) { const m = signMesh('TJUSTERBY HÖ', 10, 1.6, { w: 512, h: 80, bg: '#2f6b3a', fg: '#f4f1ea', font: '800 46px Rubik, sans-serif' }); m.position.set(0, 12, .5 * s); m.rotation.y = s < 0 ? Math.PI : 0; g.add(m) }
  return g
}

export { slab, glass, towerModel, hayHq }
