// DRAFT models for Borgå's centre (src/world/citydraft.js): simple first versions, to judge places and sizes by
import * as THREE from 'three/webgpu'
import { box, cyl, cone, gable, signMesh } from '../../world/kit.js'
import { mesh, merge, part, MAT } from '../../world/kit.js'
import { buss } from '../vehicles/bus.js'
import { kit, hip, MODELS } from './sights.js'
import { CITY, KUNGS_SHOPS, LOTS } from '../../world/citydraft.js'

const WHITE = 0xf4f0e4, GRANITE = 0x8b8880, TIN = 0x5d666c, DARK = 0x2f3336, BRICK = 0x9c4a38, OCHRE = 0xe2c17c, SK = 2.5

function stadshuset() {
  const { add, b, win, done } = kit()
  b(GRANITE, 0, -SK, 0, 15, SK + .6, 7.4)
  b(OCHRE, 0, .6, 0, 14.4, 6.2, 6.8)
  b(OCHRE, 0, .6, 0, 4.6, 7.2, 7.5)
  for (const y of [3.5, 6.6]) b(WHITE, 0, y, 0, 14.7, .25, 7.1)
  add(hip(15.2, 7.6, 2.4), TIN, { y: 6.8 })
  add(gable(4.8, 7.7, 1.9), WHITE, { y: 7.7, ry: Math.PI / 2, sx: 7.7 / 4.8, sz: 4.8 / 7.7 })
  // the clock turret
  b(WHITE, 0, 8.4, 0, 1.7, 2.6, 1.7); add(cone(1.4, 2.2, 8), 0x7fae9c, { y: 11 })
  add(cyl(.55, .55, .1, 16), 0xffffff, { y: 9.9, z: .9, rx: Math.PI / 2 })
  for (const u of [-6.2, -4.7, -3.2, 3.2, 4.7, 6.2]) for (const y of [1.3, 4.2]) { win(u, y, 3.4, .9, 1.7); win(u, y, 3.4, .9, 1.7, Math.PI) }
  for (const u of [-1.4, 0, 1.4]) win(u, 4.2, 3.75, .9, 2.1)
  for (const u of [-1.4, 1.4]) win(u, 1.3, 3.75, .8, 1.7)
  b(0x5b3a26, 0, .6, 3.8, 1.3, 2.5, .15)
  for (const u of [-1.8, 0, 1.8]) for (const ry of [-Math.PI / 2, Math.PI / 2]) for (const y of [1.3, 4.2]) win(u, y, 7.2, .9, 1.7, ry)
  return done()
}
function lundi() {
  const { b, done, win } = kit()
  b(GRANITE, 0, -SK, 0, 19.4, SK + .3, 10.6)
  b(0xe9e6de, 0, .3, 0, 19, 6.4, 10.2)
  b(BRICK, -6.2, .3, 0, 6, 7.4, 10.5)
  b(DARK, 0, 6.7, 0, 19.3, .3, 10.5)
  b(0xb9bdbd, 3, 7, -1, 6, 1.2, 3)
  for (let i = 0; i < 6; i++) for (const ry of [0, Math.PI]) win((-1.8 + i * 1.95) * (ry ? -1 : 1), .7, 5.12, 1.7, 2.5, ry, { frame: DARK, bars: 1, cross: false })
  for (let i = 0; i < 4; i++) win(-1 + i * 2.6, 4.2, 5.12, 1.9, 1.5, 0, { frame: DARK, bars: 1, cross: false })
  for (let i = 0; i < 3; i++) win(-7.9 + i * 1.7, 1, 5.27, 1.1, 5, 0, { frame: DARK, bars: 0 })
  b(0xe08a2e, 3.2, 3.5, 5.7, 10, .25, 1.2)
  const g = done(), s = signMesh('LUNDI', 4.4, 1.1, { w: 256, h: 64, bg: '#e08a2e', fg: '#fff', font: '800 50px Rubik, sans-serif' })
  s.position.set(5.6, 6.1, 5.2); g.add(s)
  return g
}
function lukio() {
  const { add, b, win, done } = kit()
  b(GRANITE, 0, -SK, 0, 11.4, SK + .5, 8)
  b(0xd9a866, 0, .5, 0, 11, 7.6, 7.6)
  b(WHITE, 0, 7.9, 0, 11.4, .3, 8)
  add(hip(11.6, 8.2, 2), 0x8e3b2b, { y: 8.2 })
  for (const y of [1.1, 3.7, 6]) for (let i = 0; i < 6; i++) if (y > 1.2 || (i !== 2 && i !== 3)) { win(-4.5 + i * 1.8, y, 3.8, 1.2, 1.5); win(-4.5 + i * 1.8, y, 3.8, 1.2, 1.5, Math.PI) }
  for (const ry of [-Math.PI / 2, Math.PI / 2]) for (const y of [1.1, 3.7, 6]) for (const u of [-2.3, 0, 2.3]) win(u, y, 5.5, 1.2, 1.5, ry)
  b(WHITE, 0, .5, 3.95, 3, 3, .3); b(0x5b3a26, 0, .5, 4.1, 1.7, 2.4, .2)
  return done()
}
function oval(rx, rz, len, y, h) {
  const s = new THREE.Shape(), n = 20
  s.moveTo(rx, len / 2)
  for (let i = 1; i <= n; i++) { const a = Math.PI * i / n; s.lineTo(Math.cos(a) * rx, Math.sin(a) * rz + len / 2) }
  for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * i / n; s.lineTo(Math.cos(a) * rx, Math.sin(a) * rz - len / 2) }
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0).toNonIndexed()
}
function sportplan() {
  const { add, b, done } = kit()
  add(oval(7.2, 7.2, 9, -1.2, 1.5), 0x8d8f8a); add(oval(6.9, 6.9, 9, 0, .36), 0xb5523a)
  for (const r of [6.3, 5.7]) { add(oval(r, r, 9, 0, r > 6 ? .38 : .4), 0xe9d9cf); add(oval(r - .08, r - .08, 9, 0, r > 6 ? .39 : .41), 0xb5523a) }
  add(oval(5.1, 5.1, 9, 0, .44), 0x6fae55)
  for (const z of [-6, 0, 6]) b(0xf4f4f2, 0, .44, z, 8.6, .02, .12)
  for (const x of [-4.3, 4.3]) b(0xf4f4f2, x, .44, 0, .12, .02, 12)
  for (const s of [-1, 1]) { b(0xf4f4f2, -1.4, .4, s * 6, .15, 1.7, .15); b(0xf4f4f2, 1.4, .4, s * 6, .15, 1.7, .15); b(0xf4f4f2, 0, 2, s * 6, 3, .15, .15) }
  // the stand
  for (let i = 0; i < 4; i++) b(0x9a7a54, 7.6 + i * .55, .1, 0, .55, .5 + i * .45, 9)
  for (const [x, z] of [[-7.4, -8], [-7.4, 8], [8, -8], [8, 8]]) { add(cyl(.12, .16, 8, 6), 0x9aa0a4, { x, z }); b(0xf4f4f2, x, 7.8, z, 1.2, .5, .5) }
  return done()
}
function bollplan() {
  const { add, b, done } = kit()
  b(0x8d8f8a, 0, -SK, 0, 10, SK + .2, 14); b(0x5fa04c, 0, .2, 0, 9.6, .1, 13.6)
  for (const z of [-6.4, 0, 6.4]) b(0xf4f4f2, 0, .3, z, 8.8, .02, .12)
  for (const x of [-4.4, 4.4]) b(0xf4f4f2, x, .3, 0, .12, .02, 12.8)
  for (const k of [-1, 1]) { for (const x of [-1.3, 1.3]) b(0xf4f4f2, x, .3, k * 6.4, .14, 1.6, .14); b(0xf4f4f2, 0, 1.8, k * 6.4, 2.75, .14, .14) }
  for (const x of [-5, 5]) for (const z of [-6.5, 6.5]) { add(cyl(.1, .14, 7, 6), 0x9aa0a4, { x, z }); b(0xf4f4f2, x, 6.9, z, 1, .4, .4) }
  return done()
}
function hull(add, len, w, h, col, y = -.5) {
  const s = new THREE.Shape(); s.moveTo(-len / 2, -w / 2 + .3); s.lineTo(len / 2 - w * .9, -w / 2); s.quadraticCurveTo(len / 2 - .4, -w / 4, len / 2, 0); s.quadraticCurveTo(len / 2 - .4, w / 4, len / 2 - w * .9, w / 2); s.lineTo(-len / 2, w / 2 - .3); s.closePath()
  add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).toNonIndexed(), col, { y })
}
function gluckauf() {
  const { add, b, win, done } = kit()
  hull(add, 13, 3.4, 2.2, 0x24303a); hull(add, 12.9, 3.3, .2, 0xb48a58, 1.7)
  b(WHITE, -2, 1.8, 0, 4.4, 1.6, 2.1); b(0x9c3b2a, -2, 3.4, 0, 4.7, .2, 2.4)
  for (const u of [-3.4, -2, -.6]) win(u, 2.2, 1.05, .8, .8)
  add(cyl(.1, .16, 9, 6), 0xb48a58, { x: 2, y: 1.8 }); add(cyl(.08, .12, 7, 6), 0xb48a58, { x: -5, y: 1.8 })
  b(0xb48a58, 0, 4.4, 0, 3.8, .12, .12); add(cyl(.05, .09, 3.4, 6), 0xb48a58, { x: 6.3, y: 2, rz: -1.2 })
  b(0xe9e2cc, 2.8, 1.9, 0, 2.6, 1.9, 2.4)
  return done()
}
function msruneberg() {
  const { add, b, win, done } = kit()
  hull(add, 17, 4, 2.2, WHITE); b(0x2f6b4a, -1, .5, 0, 14, .18, 4.02)
  b(WHITE, -1.4, 1.7, 0, 11, 1.8, 3.3); b(0xb48a58, -1.4, 3.5, 0, 11.4, .15, 3.7)
  b(WHITE, .6, 3.6, 0, 4.2, 1.7, 2.6); b(0xb48a58, .6, 5.3, 0, 4.6, .15, 3)
  add(cyl(.5, .6, 2.4, 12), 0xe2b23a, { x: -2.6, y: 3.6 }); add(cyl(.52, .52, .5, 12), DARK, { x: -2.6, y: 5.8 })
  add(cyl(.07, .1, 5, 6), 0xb48a58, { x: 4.6, y: 2 })
  for (let i = 0; i < 7; i++) for (const ry of [0, Math.PI]) win((-6 + i * 1.5) * (ry ? -1 : 1), 2.1, 1.65, .9, .8, ry, { cross: false })
  for (let i = 0; i < 3; i++) for (const ry of [0, Math.PI]) win((-.7 + i * 1.3) * (ry ? -1 : 1), 4, 1.3, .9, .8, ry, { cross: false })
  return done()
}
function station() {
  const { add, b, win, done } = kit(), Y = 0xe6c678
  b(GRANITE, 0, -SK, 0, 15, SK + .4, 6)
  b(Y, 0, .4, 0, 14.6, 3.6, 5); b(Y, -4.6, .4, 0, 4, 4.8, 5.7); b(Y, 4.6, .4, 0, 4, 4.8, 5.7)
  add(gable(15.2, 5.6, 2.2), TIN, { y: 4 })
  for (const x of [-4.6, 4.6]) { add(gable(6.3, 4.4, 1.9), TIN, { x, y: 5.2, ry: Math.PI / 2 }) }
  b(WHITE, 0, 3.8, 0, 14.8, .22, 5.2)
  for (const ry of [0, Math.PI]) { for (const u of [-1.7, 0, 1.7]) win(u, 1.1, 2.5, .9, 1.8, ry); for (const x of [-5.3, -3.9, 3.9, 5.3]) win(x, 1.1, 2.85, .8, 2.2, ry) }
  // the platform's roof
  for (const x of [-1.8, 1.8]) b(WHITE, x, .4, -3.9, .15, 2.7, .15)
  b(TIN, 0, 3.1, -3.4, 5, .15, 1.8)
  const g = done(), s = signMesh('BORGÅ', 2.6, .6, { w: 256, h: 64, bg: '#fff', fg: '#222', font: '700 46px Rubik, sans-serif' })
  s.position.set(0, 3.4, 2.65); g.add(s)
  return g
}
function lattahattu() {
  const { b, win, done } = kit()
  b(0x8d8577, 0, -SK, 0, 40, SK + .15, 3.4)
  for (let x = -19.5; x < 20; x += .9) b(0x4b3a2c, x, .12, 0, .35, .12, 2.6)
  for (const z of [-.75, .75]) b(0x8a8f92, 0, .22, z, 40, .14, .12)
  for (const x of [-7.2, 5]) {
    b(0x2d3f6b, x, .8, 0, 11.4, 1.1, 2.4); b(0xd9d3c2, x, 1.9, 0, 11.4, 1, 2.4); b(0x9a9f9f, x, 2.9, 0, 11.2, .35, 2.1)
    for (const dx of [-4, 4]) b(DARK, x + dx, .35, 0, 2, .5, 1.8)
    for (let i = 0; i < 7; i++) for (const ry of [0, Math.PI]) win(((x - 4.5 + i * 1.5)) * (ry ? -1 : 1), 2, 1.2, 1, .7, ry, { cross: false, bars: 0, frame: DARK })
  }
  return done()
}
function kapell() {
  const { add, b, win, done } = kit()
  b(GRANITE, 0, -SK, 0, 5, SK + .3, 7.5); b(WHITE, 0, .3, 0, 4.4, 3.4, 6.9)
  add(gable(7.6, 5, 2.6), DARK, { y: 3.7, ry: Math.PI / 2 })
  b(WHITE, 0, 5.4, 2.4, 1, 2, 1); add(cone(.9, 1.6, 4), DARK, { y: 7.4, z: 2.4, ry: Math.PI / 4 })
  b(DARK, 0, 9, 2.4, .1, .9, .1); b(DARK, 0, 9.4, 2.4, .5, .1, .1)
  for (const ry of [-Math.PI / 2, Math.PI / 2]) for (const u of [-2, 0, 2]) win(u, 1.2, 2.2, .7, 1.7, ry)
  b(0x5b3a26, 0, .3, 3.5, 1.1, 2, .1)
  return done()
}
function ishall() {
  const { add, b, win, done } = kit()
  b(GRANITE, 0, -SK, 0, 22, SK + .3, 13); b(0xdfe4e6, 0, .3, 0, 21.6, 4.6, 12.6)
  const arc = new THREE.CylinderGeometry(9.2, 9.2, 21.8, 24, 1, false, Math.PI / 2 - .76, 1.52).rotateZ(Math.PI / 2)
  add(arc, 0x7c8c96, { y: -1.8 })
  b(0x2f63a6, 0, 3.4, 6.35, 21.6, .6, .1)
  for (let i = 0; i < 6; i++) win(-6 + i * 2.4, .6, 6.3, 2, 2, 0, { frame: DARK, cross: false })
  const g = done(), s = signMesh('KOKON ISHALL', 8, 1, { w: 512, h: 64, bg: '#2f63a6', fg: '#fff', font: '700 46px Rubik, sans-serif' })
  s.position.set(0, 4.3, 6.45); g.add(s)
  return g
}
function kraftverk() {
  const { add, b, win, done } = kit()
  b(GRANITE, 0, -SK, 0, 15, SK + .3, 11); b(0xb9c0c4, -1.5, .3, 0, 11, 6.5, 10); b(0x7c8c96, 5.6, .3, 1, 3.6, 4.2, 7.6)
  b(0x3c6e8f, -1.5, 6.2, 0, 11.1, .6, 10.1)
  add(cyl(.85, 1.15, 21, 16), 0xd8d4c8, { x: 4.6, z: -3.6 }); for (const y of [15.5, 19]) add(cyl(.98, 1, 1.2, 16), 0xb5382d, { x: 4.6, y, z: -3.6 })
  for (let i = 0; i < 4; i++) win(-5.2 + i * 2.5, 1.2, 5, 1.6, 3.4, 0, { frame: DARK, bars: 2 })
  add(cyl(1.6, 1.6, 5, 16), 0xe4ded0, { x: 6, y: 0, z: 4.2 })
  return done()
}
const ASPHALT = 0x6d6e70, LINE = 0xe8e6de, CAR = [0xe9e9e6, 0x22262b, 0x9aa3aa, 0xa8322a, 0x3f5c7a, 0x2f5d46]
const hexs = c => '#' + c.toString(16).padStart(6, '0')
// a parked car, simple: body, cabin, wheels
export function car(b, x, z, ry, col) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], put = (col, u, y, v, w, h, d) => { const [px, pz] = at(u, v); b(col, px, y, pz, w, h, d, { ry }) }
  put(col, 0, .42, 0, 1.45, .55, 3.2); put(0x2b3036, 0, .95, -.1, 1.3, .5, 1.7); put(col, 0, 1.42, -.1, 1.25, .06, 1.5)
  for (const v of [-1, 1]) put(0x17191b, 0, .12, v, 1.5, .5, .55)
}
const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647
// a store or a works on its own asphalt lot, w x d: the building along the back, the lot and its parked cars before it
function lot({ w, d, type = 'shop', sign, col = 0x2f63a6, big = false, seed = 5, depth, width, bays, lamps, pole, wall: wall0 }) {
  const { add, b, win, done } = kit(), r = seeded(seed * 7919 + 13), bd = depth ?? Math.max(5.5, d * .56), bw = width ?? w - (type === 'ind' ? 3.4 : 1.6), Z = -d / 2 + bd / 2 + .5, F = Z + bd / 2, bx = type === 'ind' ? -1 : 0
  const skolgard = type === 'skola'
  let h = big ? 5.4 : type === 'ind' ? 4.6 + r() * 1.4 : skolgard ? 5.4 : 3.9 + r() * .7
  if (type === 'ind') {
    // corrugated walls, a low gable, roller doors, a yard with containers
    const wall = wall0 ?? [0xb8c0c4, 0x8fa3ad, 0xc9c3b2, 0x9c5a48, 0x7f8f86][Math.floor(r() * 5)], roof = [0x5d666c, 0x7c858a, 0x49535a][Math.floor(r() * 3)]
    b(wall, bx, .1, Z, bw, h, bd); for (let x = -bw / 2 + .6; x < bw / 2; x += 1.2) b(0xffffff & (wall - 0x0a0a0a), bx + x, .1, F + .02, .12, h, .06)
    add(gable(bw + .4, bd + .4, 1.1), roof, { x: bx, y: h + .1, z: Z })
    const n = Math.max(1, Math.floor(bw / 4.4))
    for (let i = 0; i < n; i++) { const x = bx - bw / 2 + 2.3 + i * 4.2; b(0xe4e2da, x, .1, F + .06, 2.6, 2.9, .1); for (let k = 0; k < 4; k++) b(0xb9b7b0, x, .6 + k * .65, F + .12, 2.6, .06, .04) }
    win(bx + bw / 2 - 1.3, 2.9, F, 1.5, .8, 0, { frame: DARK, bars: 1, cross: false })
    b(col, bx, h - .75, F + .07, Math.min(bw - 1, 6), .8, .06)
    const c2 = [0xb5532d, 0x2f63a6, 0x4d7a4a, 0x8c8f92]
    for (let i = 0; i < 2; i++) b(c2[Math.floor(r() * 4)], w / 2 - 1.2, .12, -d / 2 + 2.6 + i * 3.8, 1.7, 1.8, 3.6)
    // a lorry on the yard
    if (w > 13) { const x = w * .18, z = F + (d / 2 - F) / 2; b(0xf1eee4, x, .6, z, 4.6, 2.1, 1.9); b(col, x - 3.1, .5, z, 1.3, 1.7, 1.8); for (const dx of [-3, -1, 1.6]) b(0x17191b, x + dx, .12, z, .7, .6, 1.95) }
  } else if (skolgard) {
    b(BRICK, 0, .1, Z, bw, h, bd); b(0xc79a67, -bw * .28, .1, Z + 1, bw * .3, h * .7, bd); b(DARK, 0, h + .1, Z, bw + .3, .3, bd + .3)
    for (const y of [1, 3.4]) for (let i = 0; i < Math.floor(bw / 2); i++) { const x = -bw / 2 + 1.2 + i * 2; if (Math.abs(x + bw * .28) > bw * .15 + .8) win(x, y, F, 1.4, 1.4) }
    b(0xd9b04a, w * .25, .12, F + 2.2, 2, .9, 2)
  } else {
    const wall = type === 'kontor' ? 0xd8d0be : [0xe4ded0, 0xd3d6d6, 0xf0ece0][Math.floor(r() * 3)]
    b(wall, bx, .1, Z, bw, h, bd); b(DARK, bx, h + .1, Z, bw + .2, .22, bd + .2)
    b(0x9a9f9f, bw * .2, h + .3, Z - bd * .15, 2.6, .9, 1.8)
    if (type === 'kontor') { for (const y of [.8, 2.6]) for (let i = 0; i < Math.floor(bw / 1.9); i++) win(-bw / 2 + 1.1 + i * 1.9, y, F, 1.4, 1.1, 0, { frame: DARK, cross: false }) } else {
      // the coloured band with the name over a glass front, and an entrance under a canopy
      const t = big ? 1.9 : 1.25
      b(col, 0, h - t + .1, F + .1, bw + .1, t, .25); for (const s of [-1, 1]) b(col, s * (bw / 2 + .04), h - t + .1, Z, .12, t, bd)
      const n = Math.floor((bw - 1) / 2)
      for (let i = 0; i < n; i++) win(-bw / 2 + 1.5 + i * 2, .4, F, 1.7, Math.min(2.1, h - t - .7), 0, { frame: DARK, bars: 1, cross: false })
      b(0x2f3336, 0, h - t - .2, F + .8, big ? 5 : 2.8, .16, 1.5)
      if (big) { b(col, 0, .1, F + .3, 4.6, h + 1.1, .7); win(0, .4, F + .66, 3.4, 2.4, 0, { frame: DARK, bars: 2, cross: false }) }
      if (big) for (let i = 0; i < 4; i++) b(0xb9bfc2, -bw / 2 + 2 + i * .5, .12, F + 1.2, .4, .8, .7)
    }
  }
  // the bays along the front edge, and between them and the store on the big lots
  // (a big lot's rows: [x, z, n, turn, side]: n bays from x, z on along the row, the cars across it; 2: two rows back to back)
  if (bays) for (const [x0, z0, n, turn, two] of bays) for (let i = 0; i <= n; i++) {
    const u = i * 2.2, at = (a, c) => turn ? [x0 + c, z0 + a] : [x0 + a, z0 + c], L = two ? 6.8 : 3.4, [lx, lz] = at(u, 0)
    b(LINE, lx, .33, lz, turn ? L : .1, .03, turn ? .1 : L)
    if (i === n) { if (two) { const [mx, mz] = at(u / 2, 0); b(LINE, mx, .33, mz, turn ? .1 : u, .03, turn ? u : .1) } continue }
    for (const c of two ? [-1.75, 1.75] : [0]) if (r() < .5) { const [cx, cz] = at(u + 1.1, c); car(b, cx, cz, (turn ? Math.PI / 2 : 0) + (r() < .5 ? Math.PI : 0), CAR[Math.floor(r() * 6)]) }
  }
  const rows = [[d / 2 - 1.95, 0]]
  if (type !== 'ind' && !skolgard && !big) for (const [z] of rows) for (let x = -w / 2 + 1.2; x <= w / 2 - 1; x += 2.1) {
    if (Math.abs(x + 1.05) < 2) continue
    b(LINE, x, .27, z, .1, .02, 3.4); if (x + 2.1 <= w / 2 - 1 && r() < .55) car(b, x + 1.05, z, r() < .5 ? 0 : Math.PI, CAR[Math.floor(r() * 6)])
  }
  for (const [x, z] of lamps ?? [[-w / 2 + .6, d / 2 - .6], [w / 2 - .6, d / 2 - .6]]) { add(cyl(.07, .1, 5, 6), 0x5b666c, { x, z }); b(0xf4f4f2, x, 5, z, .9, .14, .35) }
  const [px, pz] = pole ?? [-w / 2 + 3.4, d / 2 - .75]
  if (big) for (const dx of [-2.2, 2.2]) b(0x5b666c, px + dx, .1, pz, .25, 8, .2)
  const g = done()
  if (!big) g.add(slab(w, d))
  if (sign) { const sw = Math.min(bw * .8, big ? 11 : 1.1 * sign.length * .75 + 1.5), s = signMesh(sign, sw, big ? 1.5 : .95, { w: 512, h: 72, bg: hexs(col), fg: '#fff', font: `800 ${sign.length > 13 ? 44 : 56}px Rubik, sans-serif` }); s.position.set(bx, h - (big ? .75 : .52), F + (big ? .7 : .26)); if (big) s.position.y = h + .25; g.add(s) }
  if (big) {
    // the tall sign by the road
    const p = signMesh(sign, 5.4, 1.4, { w: 512, h: 132, bg: hexs(col), fg: '#fff', font: '800 74px Rubik, sans-serif' }), q = p.clone(); q.rotation.y = Math.PI
    p.position.set(px, 7.9, pz + .15); q.position.set(px, 7.9, pz - .15); g.add(p, q)
  }
  return g
}
// a lot's asphalt, the roads' own
const slab = (w, d) => mesh(merge([part(box(w, SK + .2, d), ASPHALT, { y: -SK })]), MAT.lot, { shadow: false })
// the bus depot up Harabackagatan: a long hall with a door for each bus, an office at its end, and a yard with buses parked
function depa() {
  const { add, b, win, done } = kit(), w = 33, d = 25, Z = -d / 2 + 5.8, F = Z + 5
  b(0xc9ced0, -2.5, .1, Z, 26, 6, 10); b(0x2f63a6, -2.5, 5.2, Z, 26.15, .9, 10.15); b(0x49535a, -2.5, 6.1, Z, 26.3, .3, 10.3)
  for (let x = -14.6; x < 10.4; x += 1.3) b(0xb9bec1, x, .1, F + .02, .1, 5.1, .06)
  for (let i = 0; i < 6; i++) { const x = -13.2 + i * 4.2; b(0x4b5258, x, .1, F + .05, 3.4, 4.4, .1); b(0xe4e6e4, x, .1, F + .1, 3, 4.2, .08); for (let k = 1; k < 5; k++) b(0xaeb4b6, x, .1 + k * .84, F + .15, 3, .06, .04); win(x, 2.7, F + .1, 2.4, .7, 0, { frame: 0xaeb4b6, bars: 2, cross: false }) }
  b(BRICK, 13, .1, Z + .6, 5.4, 4.2, 8.4); b(DARK, 13, 4.3, Z + .6, 5.6, .25, 8.6)
  for (const u of [11.7, 14.3]) win(u, 1.3, Z + 4.8, 1.5, 1.6, 0, { frame: DARK, cross: false })
  for (const x of [-15, -11.2, -7.4, -3.6]) b(LINE, x, .27, 5.4, .12, .03, 11)
  for (const [x, z] of [[-15.9, d / 2 - .7], [15.9, d / 2 - .7], [15.9, 0]]) { add(cyl(.08, .12, 6, 6), 0x5b666c, { x, z }); b(0xf4f4f2, x, 6, z, 1, .15, .4) }
  add(cyl(.75, .75, 2.6, 14), 0xe4e6e4, { x: 14.6, y: .9, z: 3.6, rz: 0 }); b(0x2f63a6, 12.4, .1, 3.6, .8, 1.7, .6)
  const g = done(); g.add(slab(w, d))
  for (const [x, z] of [[-13.1, 5.6], [-9.3, 5], [-5.5, 5.8]]) { const o = buss(); o.scale.setScalar(.7); o.position.set(x, .2, z); o.rotation.y = -Math.PI / 2; g.add(o) }
  const s = signMesh('BORGÅ BUSSDEPÅ', 9, .8, { w: 768, h: 72, bg: '#2f63a6', fg: '#fff', font: '700 52px Rubik, sans-serif' }); s.position.set(-2.5, 5.65, F + .2); g.add(s)
  return g
}
function bokhus() {
  const { b, win, done } = kit(), w = 9.4, d = 14.6
  b(GRANITE, 0, -SK, 0, w, SK + .4, d); b(BRICK, 0, .4, 0, w - .3, 8.4, d - .3); b(0x7f3a2d, 0, 8.6, 0, w, .4, d); b(BRICK, 2.6, 8.8, -4, 3, 3, 3); b(0x7f3a2d, 2.6, 11.8, -4, 3.2, .3, 3.2)
  for (const y of [1.1, 3.8, 6.4]) { for (let i = 0; i < 4; i++) for (const ry of [0, Math.PI]) win(-3.2 + i * 2.13, y, d / 2 - .15, 1.4, 1.8, ry, { frame: WHITE, bars: 2 }); for (let i = 0; i < 6; i++) for (const ry of [-Math.PI / 2, Math.PI / 2]) win(-5.6 + i * 2.25, y, w / 2 - .15, 1.5, 1.8, ry, { frame: WHITE, bars: 2 }) }
  return done()
}
const scaled = (f, k) => () => { const g = new THREE.Group(), m = f(); m.scale.setScalar(k); g.add(m); return g }
if (CITY === 'b') Object.assign(MODELS, {
  depa, holm: scaled(MODELS.holm, .68), sparre: scaled(MODELS.sparre, .82), bibliotek: scaled(MODELS.bibliotek, .68), bokhus: scaled(bokhus, .87),
  assa: () => lot({ w: 27, d: 32, width: 23, depth: 11, sign: 'ÄSSÄ-market', col: 0x1d7a3c, big: true, seed: 3, bays: [[-11.2, 2.9, 9, 0, 1], [-11.2, 12.2, 9, 0, 0]], lamps: [[-11.8, 2.9], [9.2, 2.9], [-11.8, 12.2], [9.2, 12.2]], pole: [-9.4, 15.4] }),
  kgupi: () => lot({ w: 29, d: 21, width: 27.4, depth: 11.3, sign: 'K-gupimarket', col: 0xe0761f, big: true, seed: 8, bays: [[-13.8, 8.6, 3, 0, 0], [-1.6, 8.6, 7, 0, 0], [16.7, -6.6, 6, 1, 0]], lamps: [[14.6, 9.4], [-14, 6.4], [16.6, 7.4]], pole: [-11, 11.4] }),
  gupikulma: () => lot({ w: 20, d: 16, sign: 'GUPIKULMA', col: 0x1f5fae, seed: 12 }),
  ...Object.fromEntries(KUNGS_SHOPS.map((o, i) => [o.id, () => lot({ ...o, seed: i + 40 })])),
  ...Object.fromEntries(LOTS.map(([id, o], i) => [id, () => lot({ ...o, seed: i + 2 })])),
})
function skola() {
  const { b, win, done } = kit()
  b(GRANITE, 0, -SK, 0, 13, SK + .3, 9); b(BRICK, 0, .3, 0, 12.6, 5.6, 6.4); b(0xc79a67, -3.6, .3, 1.4, 5, 4, 7); b(DARK, 0, 5.9, 0, 12.9, .3, 6.7); b(DARK, -3.6, 4.3, 1.4, 5.2, .2, 7.2)
  for (const y of [1, 3.7]) for (let i = 0; i < 6; i++) { if (i > 2) win(-5 + i * 2, y, 3.2, 1.5, 1.5); win(-5 + i * 2, y, 3.2, 1.5, 1.5, Math.PI) }
  for (const u of [-5, -3.6, -2.2]) win(u, 1, 4.9, 1, 2, 0)
  return done()
}
Object.assign(MODELS, { kraftverk, gbcentrum: () => lot({ w: 22, d: 17, sign: 'GAMMELBACKA CENTRUM', col: 0x2f7a5c, seed: 4 }), vbcentrum: () => lot({ w: 21, d: 16.5, sign: 'VÅRBERGA CENTRUM', col: 0xb5522d, seed: 6 }), vbskola: skola, bollplan1: bollplan, bollplan2: bollplan, bollplan3: bollplan, stadshuset, lundi, lukio, sportplan, bollplan, gluckauf, msruneberg, station, lattahattu, kapell, ishall })
// Haikko: the manor, white in two floors with its columned porch, its low wings; and the spa hotel beside it
function haikkogard() {
  const { add, b, win, done } = kit(), W2 = 0xf3efe2, ROOF = 0x4d5a5c
  b(GRANITE, 0, -SK, 0, 12.4, SK + .7, 8.4); b(W2, 0, .7, 0, 12, 5.8, 8); b(WHITE, 0, 3.5, 0, 12.2, .22, 8.2); b(WHITE, 0, 6.3, 0, 12.5, .3, 8.5)
  add(hip(12.9, 8.9, 2.6), ROOF, { y: 6.6 })
  for (const s of [-1, 1]) { b(GRANITE, s * 7.2, -SK, -.4, 2.6, SK + .5, 6.4); b(W2, s * 7.2, .5, -.4, 2.5, 3.2, 6); b(ROOF, s * 7.2, 3.7, -.4, 2.8, .25, 6.4); win(s * 7.2, 1.2, 2.6, 1.1, 1.7) }
  for (const u of [-3.6, 3.6]) b(0x9c5a44, u, 7.6, 0, .8, 2, .8)
  // (the porch: six columns, a balcony over them, a gable with a round window)
  b(GRANITE, 0, -.4, 4.9, 6.4, 1, 2.4); for (let i = 0; i < 6; i++) add(cyl(.17, .2, 3, 10), WHITE, { x: -2.75 + i * 1.1, y: .6, z: 5.7 })
  b(WHITE, 0, 3.6, 4.9, 6.4, .3, 2.2); for (let i = 0; i < 13; i++) b(WHITE, -3 + i * .5, 3.9, 5.9, .08, .7, .08); b(WHITE, 0, 4.6, 5.9, 6.3, .1, .14)
  b(W2, 0, 6.3, 3.5, 4.8, 1.5, 1.3); b(WHITE, 0, 7.8, 3.5, 5.1, .22, 1.6); b(0x33424a, 0, 6.7, 4.16, 1, .8, .06)
  for (const y of [1.2, 4.1]) for (const u of [-4.9, -3.3, -1.6, 0, 1.6, 3.3, 4.9]) { if (y > 2 || Math.abs(u) > .5) win(u, y, 4, .9, 1.7); win(u, y, 4, .9, 1.7, Math.PI) }
  b(0x5b3a26, 0, .7, 4.02, 1.2, 2.4, .12)
  for (const y of [4.1]) for (const u of [-2.6, 0, 2.6]) for (const ry of [-Math.PI / 2, Math.PI / 2]) win(u, y, 6, .9, 1.7, ry)
  for (const s of [-1, 1]) for (const v of [7.6, 9.4]) add(cone(.55, 1.7, 8), 0x3f6b3a, { x: s * 3.6, y: -.1, z: v })
  return done()
}
function haikkospa() {
  const { b, win, done } = kit(), W2 = 0xe9e6dc, GLASS = 0x7f97a3
  b(GRANITE, 0, -SK, 0, 20.6, SK + .3, 7.6); b(W2, 0, .3, 0, 20, 6.4, 7); b(DARK, 0, 6.7, 0, 20.4, .3, 7.4); b(0xb98a5a, -6.5, .3, 0, 5.2, 6.5, 7.2)
  for (const y of [1, 3.1, 5.1]) for (let i = 0; i < 8; i++) { const u = -8.7 + i * 2.5; win(u, y, 3.52, 1.6, 1.3, 0, { frame: DARK, cross: false }); win(u, y, 3.52, 1.6, 1.3, Math.PI, { frame: DARK, cross: false }) }
  for (const y of [2.75, 4.8]) for (let i = 0; i < 5; i++) b(0xf4f4f2, -.8 + i * 2.5, y, -4, 2.2, .7, .9)
  // (the pool hall, low, all glass, and its chimney of steam)
  b(GRANITE, 6.4, -SK, 4.6, 8, SK + .3, 3.4); b(GLASS, 6.4, .3, 4.6, 7.6, 2.7, 3); for (let i = 0; i < 6; i++) b(WHITE, 2.7 + i * 1.5, .3, 6.12, .12, 2.7, .1); b(DARK, 6.4, 3, 4.6, 8.2, .22, 3.5)
  return done()
}
// Tolkis: the mill by the water: the long saw hall and the boiler house with its chimney, sheds, timber in stacks
function tolkisbruk() {
  const { add, b, win, done } = kit(), R = 0x8c3a2c, PLATE = 0x9aa5a8
  b(0x9d998f, 0, -SK, 0, 27, SK + .12, 19)
  b(R, -4, .1, -5, 17, 5.4, 6.6); add(gable(17.6, 7.2, 1.9), DARK, { x: -4, y: 5.5, z: -5 }); b(PLATE, 8.4, .1, -4.4, 7, 8.2, 7.6); b(DARK, 8.4, 8.3, -4.4, 7.4, .35, 8)
  add(cyl(.75, 1.15, 23, 14), 0xa8543f, { x: 11, y: 0, z: 1.6 }); add(cyl(.86, .86, 1.2, 14), 0xf1efe8, { x: 11, y: 19.4, z: 1.6 })
  b(PLATE, 1.6, 5.8, -4.6, 9, 1.3, 1.3, { rz: .2 })
  for (let i = 0; i < 6; i++) win(-11 + i * 2.7, 1.8, -1.68, 1.5, 2, 0, { frame: WHITE })
  b(0x5c5f61, 8.4, .1, -.56, 3.2, 3.6, .1)
  // (logs, and sawn timber under its little roofs)
  for (const [x, z] of [[-10, 5.4], [-5.4, 5.4]]) for (let r = 0; r < 4; r++) for (let i = 0; i < 7 - r; i++) add(cyl(.32, .34, 4, 8), [0xa67c4e, 0x94693f, 0xb98f5e][(i + r) % 3], { x: x - 1.9 + i * .64 + r * .32, y: .42 + r * .55, z: z + 2, rx: Math.PI / 2 })
  for (let i = 0; i < 6; i++) { const x = 1 + (i % 3) * 2.7, z = 4.2 + (i > 2 ? 3 : 0); b([0xd9b679, 0xcfa968, 0xe2c188][i % 3], x, .15, z, 2.1, 1.5 + (i % 2) * .5, 1.6) }
  return done()
}
Object.assign(MODELS, { haikkogard, haikkospa, tolkisbruk })
// (what this file adds to the sights' models)
export const CITY_MODELS = Object.keys(MODELS)
