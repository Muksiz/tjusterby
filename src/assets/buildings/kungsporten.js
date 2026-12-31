// Kungsporten's stores along the back, their signs and the pylon by the E18.
import * as THREE from 'three/webgpu'
import { box, cyl, cone, ball, MAT, signMesh } from '../../world/kit.js'
import { kit } from './sights.js'
import { storeKit, IRON, DARK, PALE } from './storekit.js'

// Kungsporten's stores along the back, their fronts at z = KUNGS_FRONT; [x, width, depth, height, wall, fascia, sign, sign colour]
// (Motonet, the car-parts store, at the east end). ground: how high the car park's top stands (what stands out front stands on it)
export const KUNGS_FRONT = -2.6
export const KUNGS_STORES = [
  [-12.3, 14.6, 10.5, 7.5, 0xe9e6df, 0xd63f2e, 'KORVKUNGEN', '#fff'],
  [2.1, 13.6, 10.5, 6.9, 0xd9d2c4, 0x2f6fb3, 'BYGG-BOSSE', '#fff'],
  [13.3, 7.6, 9, 5.6, 0xe4e7ea, 0x1f3f8f, 'MOTONET', '#fff'],
]
const hex = c => '#' + c.toString(16).padStart(6, '0')

// Korvkungen: the sausage shop and its grill: tiled below, glazed along the front, a striped awning, and on the roof the king himself, a
// sausage in its bread with a crown on
function korvkungen(S, [x, w, d, h, wall, red], U) {
  const { add, b, on, clad, roof, unit, pipe, door, glassFront, doors, bin, meters, spout, roller } = S, F = KUNGS_FRONT, B = F - d, z = F - d / 2, L = x - w / 2, R = x + w / 2
  clad(wall, x, z, w, d, h, { step: 1.1, skip: 'f' }); roof(x, z, w, d, h, { trim: red })
  for (const s of 'fblr') on(s, red, s === 'f' || s === 'b' ? x : z, h - 2, { f: F, b: B, l: L, r: R }[s], s === 'f' || s === 'b' ? w + .3 : d + .3, 1.6, .16)
  for (const s of 'fblr') on(s, 0xf4c430, s === 'f' || s === 'b' ? x : z, h - 2.16, { f: F, b: B, l: L, r: R }[s], s === 'f' || s === 'b' ? w + .3 : d + .3, .16, .2)
  // the front: white tiles below, big panes between red posts, the doors in the middle
  on('f', 0xf4f1ea, x, 0, F, w, .8, .1); for (let i = 1; i < 16; i++) on('f', 0xd6d2c6, L + w * i / 16, 0, F, .05, .8, .13); on('f', 0xd6d2c6, x, .4, F, w, .05, .13)
  glassFront('f', L + .6, x - 1.6, .85, F, 2.5, { frame: red }); glassFront('f', x + 1.6, R - .6, .85, F, 2.5, { frame: red }); doors('f', x, F, { y: U, w: 2.4, h: 2.9, frame: red })
  // the awning, striped, on its arms
  const n = 18; for (let i = 0; i < n; i++) { const u = L + .3 + (w - .6) * (i + .5) / n, c = i % 2 ? 0xfaf6ec : red; b(c, u, 3.62, F + .85, (w - .6) / n, .08, 1.85, { rx: .3 }); b(c, u, 3.02, F + 1.7, (w - .6) / n, .38, .06) }
  for (const u of [L + .5, x - 1.4, x + 1.4, R - .5]) b(IRON, u, 3.35, F + .8, .06, .06, 1.6)
  // the king on the roof
  { const y = h + 1.5, k = F - 1.7; for (const s of [-1, 1]) b(IRON, x + s * 2.4, h, k, .16, 1, .16)
    for (const s of [-1, 1]) { add(cyl(.62, .62, 5.4, 12), 0xd9a25a, { x: x + 2.7, y: y - .12, z: k + s * .5, rz: Math.PI / 2 }); for (const e of [-1, 1]) add(ball(.62, 2), 0xd9a25a, { x: x + e * 2.7, y: y - .12, z: k + s * .5 }) }
    add(cyl(.5, .5, 6.4, 14), 0xb5452a, { x: x + 3.2, y: y + .42, z: k, rz: Math.PI / 2 }); for (const e of [-1, 1]) add(ball(.5, 2), 0xb5452a, { x: x + e * 3.2, y: y + .42, z: k })
    for (let i = 0; i < 12; i++) b(0xf2c41d, x - 2.75 + i * .5, y + .84, k + (i % 2 ? .1 : -.1), .62, .14, .16, { ry: i % 2 ? .55 : -.55 })
    add(cyl(.62, .5, .42, 10), 0xf4c430, { x: x + 3, y: y + .88, z: k, rz: -.18 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; add(cone(.15, .42, 4), 0xf4c430, { x: x + 3.08 + Math.cos(a) * .48, y: y + 1.26, z: k + Math.sin(a) * .48 }); add(ball(.09, 1), 0xd63f2e, { x: x + 3.09 + Math.cos(a) * .48, y: y + 1.72, z: k + Math.sin(a) * .48 }) } }
  // the kitchen's works on the roof and the yard behind
  unit(x - 4, h, z - 2, 2.6, 2); unit(x + .4, h, z - 2.6, 1.8, 1.5, .9); pipe(x + 3.4, h, z - 2.4, 2.2, .3); pipe(x + 4.4, h, z - 2.4, 1.7, .24)
  roller('b', x - 4, B, 2.8, 2.8); door('b', x, B); meters('b', x + 3, B); spout('b', R - .4, B, h - 1); for (const u of [5.2, 6.1]) bin(x + u, B - .6)
}

// Bygg-Bosse: plate walls, a glazed corner, the big door into the timber hall, and his goods out under the front's roof
function byggbosse(S, [x, w, d, h, wall, blue], U) {
  const { add, b, on, clad, roof, unit, pipe, door, glassFront, doors, meters, spout, roller } = S, F = KUNGS_FRONT, B = F - d, z = F - d / 2, L = x - w / 2, R = x + w / 2, Y = 0xf2b51d
  clad(wall, x, z, w, d, h, { step: .8 }); roof(x, z, w, d, h, { trim: blue, lights: 4 })
  for (const s of 'fb') { on(s, blue, x, h - 1.9, s === 'f' ? F : B, w + .1, 1.55, .18); on(s, Y, x, h - 2.04, s === 'f' ? F : B, w + .1, .14, .22) }
  glassFront('f', L + .5, L + 3.7, .7, F, 2.3, { frame: blue }); doors('f', L + 5.1, F, { y: U, frame: blue }); roller('f', x + 1.7, F, 3.4, 3.4, { y: U, color: 0xe6e8e8, frame: Y, panes: true })
  // the roof over the front on its posts, and under it: sawn timber, pallets of bags, pipes, a wheelbarrow and ladders
  b(blue, x, 4.05, F + .95, w - .4, .2, 1.95); b(PALE, x, 3.95, F + .95, w - .6, .1, 1.75); for (const u of [L + .5, x - 1, R - .5]) b(Y, u, U, F + 1.75, .16, 3.8, .16)
  const T = x + 5; for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) b([0xd9b077, 0xcfa267, 0xe0ba85][(r + i) % 3], T, U + .15 + r * .27, F + .35 + i * .3, 2.5, .22, .26)
  for (const s of [-1, 1]) b(0x8a6a44, T + s * .9, U, F + .8, .14, .14, 1.2); for (const s of [-1, 1]) b(IRON, T + s * 1.35, U, F + .8, .08, 1.6, 1.3)
  for (const [u, c] of [[L + 1.1, 0xe8e2d2], [L + 2.7, 0xd6584a]]) { b(0xa87a4a, u, U, F + 1, 1.2, .16, 1); for (let r = 0; r < 3; r++) for (const s of [-1, 1]) b(S.shade(c, 1 - r * .05), u + s * .29, U + .16 + r * .24, F + 1, .54, .21, .9, { ry: s * .04 }) }
  for (const s of [-1, 1]) add(box(.07, 3.1, .07), 0xc9ced0, { x: x + 3.95 + s * .2, y: U, z: F + .5, rx: -.12 }); for (let i = 0; i < 8; i++) b(0xc9ced0, x + 3.95, U + .35 + i * .34, F + .46 - i * .04, .4, .05, .05)
  // the yellow helmet over the sign
  { const y = h + .45, k = F + .1; add(new THREE.SphereGeometry(1.15, 14, 8, 0, 6.284, 0, 1.571), Y, { x: x + 4.6, y, z: k - .4 }); add(cyl(1.45, 1.45, .12, 16), Y, { x: x + 4.6, y: y - .06, z: k - .2 }); for (const s of [-.4, 0, .4]) b(S.shade(Y, .88), x + 4.6 + s, y + .62, k - .4, .16, .52 - Math.abs(s) * .3, 1.5) }
  unit(x - 4, h, z - 3, 2.2, 1.6); pipe(x + 5, h, z - 3); pipe(x + 5.8, h, z - 3, .8)
  roller('b', x - 3.4, B, 3.4, 3.4); roller('b', x + 1, B, 3.4, 3.4); on('b', 0x9a9d9e, x - 1.2, 0, B, 8.4, .5, .5); for (const u of [-5.2, -1.6, -.8, 2.8]) on('b', DARK, x + u, .5, B, .24, .6, .3); door('b', x + 4.4, B); meters('b', x + 5.8, B); spout('b', L + .4, B, h - 1)
}

// Motonet: white plate, a glass corner under the blue band, a workshop door, and tyres out front in their racks
function motonet(S, [x, w, d, h, wall, blue], U) {
  const { add, b, on, clad, roof, unit, pipe, door, glassFront, doors, meters, spout, roller } = S, F = KUNGS_FRONT, B = F - d, z = F - d / 2, L = x - w / 2, R = x + w / 2, Y = 0xffc81e
  clad(wall, x, z, w, d, h, { step: .8 }); roof(x, z, w, d, h, { trim: blue, lights: 2 })
  for (const s of 'fbr') { const a = s === 'r' ? z : x, l = s === 'r' ? d : w, at = { f: F, b: B, r: R }[s]; on(s, blue, a, h - 1.75, at, l + .2, 1.45, .18); on(s, Y, a, h - 1.9, at, l + .2, .15, .22) }
  doors('f', x - .6, F, { y: U, w: 2, frame: blue }); glassFront('f', x + 1, R - .3, .7, F, 2, { frame: blue, bay: 1.3 }); glassFront('r', F - 3.6, F - .3, .7, R, 2, { frame: blue, bay: 1.3 }); roller('r', z - 1.8, R, 2.8, 2.9, { panes: true })
  b(blue, x + .2, 3.05, F + .8, w - .8, .16, 1.6); for (const u of [L + .8, R - .6]) add(cyl(.06, .06, 2.9, 8), PALE, { x: u, y: U, z: F + 1.45 })
  // (the tyres: a rack against the wall, stacks by the door, and rims hung up)
  const tyre = (px, py, pz, o) => add(new THREE.TorusGeometry(.31, .13, 6, 12), 0x1d1f21, { x: px, y: py, z: pz, ...o })
  for (const y of [.25, 1.15]) { b(IRON, L + .95, U + y - .12, F + .45, 1.7, .06, .5); for (let i = 0; i < 5; i++) tyre(L + .35 + i * .3, U + y + .4, F + .45, { ry: Math.PI / 2 }) } for (const s of [-.85, .85]) b(IRON, L + .95 + s, U, F + .45, .06, 1.9, .5)
  for (const [px, n] of [[R - 1.3, 4], [R - .55, 5]]) for (let i = 0; i < n; i++) tyre(px + (i % 2) * .04, U + .13 + i * .26, F + .9, { rx: Math.PI / 2 })
  unit(x + 1.6, h, z - 2, 2, 1.5, .9); pipe(x - 2, h, z - 2)
  door('b', x - 1.6, B); meters('b', x + 1, B); spout('b', R - .4, B, h - 1); add(cyl(.42, .42, 1.3, 12), 0x2f63a6, { x: x + 2.8, y: 0, z: B - .6 }); add(cyl(.44, .44, .06, 12), DARK, { x: x + 2.8, y: 1.3, z: B - .6 })
}

export function kungsportenStores({ ground = 0 } = {}) {
  const g = new THREE.Group(), F = KUNGS_FRONT, K = kit(), S = storeKit(K), { b, add } = S
  KUNGS_STORES.forEach((s, i) => [korvkungen, byggbosse, motonet][i](S, s, ground))
  // the pylon sign by the motorway, in the car park's front corner, and the lamp posts down the aisle
  for (const x of [13.2, 16.8]) { b(0x5d6468, x, 0, 12.6, .5, 12.4, .5); b(0xa19d94, x, -.6, 12.6, 1.3, .95, 1.3) } b(0x16221d, 15, 7.4, 12.6, 5.9, 4.7, .5); b(0xf3d38a, 15, 12.1, 12.6, 6.1, .16, .66)
  const lamps = [[-14.6, 13.6], [-3.8, 13.6], [7, 13.6]] // (on the lines between the front row's bays, at their far end)
  for (const [x, z] of lamps) { add(cyl(.09, .14, 6, 8), 0x5d6468, { x, z }); b(0xa19d94, x, -.3, z, .5, .75, .5); b(0x5d6468, x, 6, z, 1.9, .1, .12) }
  g.add(K.done())
  for (const [x, z] of lamps) for (const s of [-.7, .7]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.7, .12, .4), MAT.lamp); l.position.set(x + s, 5.96, z); g.add(l) }
  for (const [x, w, , h, , fascia, text, fg] of KUNGS_STORES) {
    const s = signMesh(text, w * .62, 1.1, { w: 512, h: 80, bg: hex(fascia), fg, font: '800 58px Rubik, sans-serif' }); s.position.set(x - (text === 'BYGG-BOSSE' ? .8 : 0), h - (text === 'KORVKUNGEN' ? 1.2 : 1.1), F + .24); g.add(s)
  }
  const pylon = signMesh('KUNGSPORTEN\nKUNINKAANPORTTI', 5.6, 2.5, { w: 512, h: 228, bg: '#16221d', fg: '#f3d38a', font: '800 44px Rubik, sans-serif', border: '#f3d38a', double: true, shadow: true })
  pylon.position.set(15, 10.7, 12.9); g.add(pylon)
  // (and the stores' own names under it)
  KUNGS_STORES.forEach(([, , , , , fascia, text, fg], i) => { const s = signMesh(text, 5.6, .52, { w: 384, h: 36, bg: hex(fascia), fg, font: '800 26px Rubik, sans-serif' }); s.position.set(15, 9 - i * .6, 12.88); g.add(s) })
  return g
}
