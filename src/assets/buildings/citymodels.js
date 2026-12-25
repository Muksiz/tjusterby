// DRAFT models for Borgå's centre (src/world/citydraft.js): simple first versions, to judge places and sizes by
import * as THREE from 'three/webgpu'
import { box, cyl, cone, ball, gable, signMesh } from '../../world/kit.js'
import { kit, hip, MODELS } from './sights.js'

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
  const { add, b, win, done } = kit()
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
const centrum = (text, w, col) => () => {
  const { b, win, done } = kit()
  b(GRANITE, 0, -SK, 0, w, SK + .3, 11); b(0xe4ded0, 0, .3, -.4, w - .4, 4.6, 9.6); b(col, 0, 3.6, 4.6, w - .2, 1.3, .5); b(col, 0, 3.2, 5.1, w - 1, .2, 1.4)
  b(0x9a9f9f, w * .2, 4.9, -2, 5, 1.1, 3)
  for (let i = 0; i < Math.floor(w / 2.4); i++) win(-w / 2 + 1.8 + i * 2.4, .6, 4.4, 1.9, 2.3, 0, { frame: DARK, bars: 1, cross: false })
  const g = done(), s = signMesh(text, Math.min(w * .6, 9), 1.1, { w: 512, h: 64, bg: '#' + col.toString(16).padStart(6, '0'), fg: '#fff', font: '700 48px Rubik, sans-serif' })
  s.position.set(0, 4.25, 4.9); g.add(s)
  return g
}
function skola() {
  const { b, win, done } = kit()
  b(GRANITE, 0, -SK, 0, 13, SK + .3, 9); b(BRICK, 0, .3, 0, 12.6, 5.6, 6.4); b(0xc79a67, -3.6, .3, 1.4, 5, 4, 7); b(DARK, 0, 5.9, 0, 12.9, .3, 6.7); b(DARK, -3.6, 4.3, 1.4, 5.2, .2, 7.2)
  for (const y of [1, 3.7]) for (let i = 0; i < 6; i++) { if (i > 2) win(-5 + i * 2, y, 3.2, 1.5, 1.5); win(-5 + i * 2, y, 3.2, 1.5, 1.5, Math.PI) }
  for (const u of [-5, -3.6, -2.2]) win(u, 1, 4.9, 1, 2, 0)
  return done()
}
Object.assign(MODELS, { kraftverk, gbcentrum: centrum('GAMMELBACKA', 20, 0x2f7a5c), vbcentrum: centrum('VÅRBERGA', 18, 0xb5522d), vbskola: skola, bollplan1: bollplan, bollplan2: bollplan, bollplan3: bollplan, stadshuset, lundi, lukio, sportplan, bollplan, gluckauf, msruneberg, station, lattahattu, kapell, ishall })
