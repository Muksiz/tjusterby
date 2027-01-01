// DRAFT models for Borgå's centre (src/world/citydraft.js): simple first versions, to judge places and sizes by
import * as THREE from 'three/webgpu'
import { box, cyl, cone, gable, signMesh } from '../../world/kit.js'
import { mesh, merge, part, MAT } from '../../world/kit.js'
import { kit, hip, MODELS } from './sights.js'
import { schoolHouse, schoolYard } from './school.js'
import { fireStation, iceHall } from './bigsheds.js'
import { storeKit } from './storekit.js'
import { shopHouse, marketHouse, workHouse, officeHouse, container } from './lothouses.js'
import { stadshuset, lundi, lukio, kapell, kraftverk, bokhus, haikkospa, depa } from './civic.js'
import { gluckauf, msruneberg, rosteribaten } from './cityships.js'
import { ASSA, CITY, KGUPI, KUNGS_SHOPS, LOTS } from '../../world/citydraft.js'

const WHITE = 0xf4f0e4, GRANITE = 0x8b8880, TIN = 0x5d666c, DARK = 0x2f3336, SK = 2.5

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
  for (const r of [6.3, 5.7]) { add(oval(r, r, 9, 0, r > 6 ? .41 : .5), 0xe9d9cf); add(oval(r - .08, r - .08, 9, 0, r > 6 ? .455 : .545), 0xb5523a) }
  add(oval(5.1, 5.1, 9, 0, .6), 0x6fae55)
  for (const z of [-6, 0, 6]) b(0xf4f4f2, 0, .6, z, 8.6, .04, .12)
  for (const x of [-4.3, 4.3]) b(0xf4f4f2, x, .6, 0, .12, .04, 12)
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
const ASPHALT = 0x6d6e70, LINE = 0xe8e6de, CAR = [0xe9e9e6, 0x22262b, 0x9aa3aa, 0xa8322a, 0x3f5c7a, 0x2f5d46]
const hexs = c => '#' + c.toString(16).padStart(6, '0')
// Cars parked on a lot: model.userData.cars, [{ x, y, z, ry, color }] in the model's own frame, their noses along +x turned
// by ry; drawn all together, the road cars' own models (world/places.js parkOnLots). BAY: how deep a parking bay is
export const BAY = 4.4
// the lines of a big lot's rows of bays: [x, z, w, d] in its own frame
export const bayLines = bays => bays.flatMap(([x0, z0, n, turn, two]) => {
  const L = two ? BAY * 2 : BAY, out = Array.from({ length: n + 1 }, (_, i) => turn ? [x0, z0 + i * 2.2, L, .1] : [x0 + i * 2.2, z0, .1, L])
  if (two) out.push(turn ? [x0, z0 + n * 1.1, .1, n * 2.2] : [x0 + n * 1.1, z0, n * 2.2, .1])
  return out
})
const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647
// a store or a works on its own asphalt lot, w x d: the building along the back, the lot and its parked cars before it
function lot({ w, d, type = 'shop', sign, col = 0x2f63a6, big = false, seed = 5, depth, width, bays, lamps, pole, wall: wall0 }) {
  const K = kit(), { add, b, done } = K, cars = [], marks = [], line = (x, z, w, d) => marks.push(part(box(w, .02, d), LINE, { x, y: .2, z })), park = (x, z, ry, y = .2) => cars.push({ x, y, z, ry: ry + (r() < .5 ? Math.PI : 0), color: CAR[Math.floor(r() * 6)] }), r = seeded(seed * 7919 + 13), bd = depth ?? Math.max(5.5, d * .56), bw = width ?? w - (type === 'ind' ? 3.4 : 1.6), Z = -d / 2 + bd / 2 + .5, F = Z + bd / 2, bx = type === 'ind' ? -1 : 0
  const skolgard = type === 'skola'
  let h = big ? 5.4 : type === 'ind' ? 4.6 + r() * 1.4 : 4.3 + r() * .5
  const S = storeKit(K), o = { x: bx, z: Z, w: bw, d: bd, h, col, seed, sign, wall: wall0 }
  if (type === 'ind') { workHouse(S, o); const c = [0xb5532d, 0x2f63a6, 0x4d7a4a, 0x8c8f92]; for (let i = 0; i < 2; i++) container(S, w / 2 - 1.15, -d / 2 + 2.6 + i * 3.9, .1, c[Math.floor(r() * 4)]) } else if (skolgard) { schoolHouse(K, { w: bw, d: bd - 1, z: Z - .5, look: seed, col }); schoolYard(K, { w, d, F: F - 1, col }) } else if (type === 'kontor') officeHouse(S, o); else if (big) marketHouse(S, o); else shopHouse(S, o)
  // the bays along the front edge (on the big lots, whose asphalt is not level, world/cityscene.js paints them: bayLines)
  // (a big lot's rows: [x, z, n, turn, side]: n bays from x, z on along the row, the cars across it; 2: two rows back to back)
  if (bays) for (const [x0, z0, n, turn, two] of bays) for (let i = 0; i <= n; i++) {
    const u = i * 2.2, at = (a, c) => turn ? [x0 + c, z0 + a] : [x0 + a, z0 + c]
    if (i === n) continue
    for (const c of two ? [-BAY / 2, BAY / 2] : [0]) if (r() < .5) { const [cx, cz] = at(u + 1.1, c); park(cx, cz, turn ? 0 : Math.PI / 2) }
  }
  const rows = [[d / 2 - BAY / 2 - .2, 0]]
  if (type !== 'ind' && !skolgard && !big) for (const [z] of rows) for (let x = -w / 2 + 1.2; x <= w / 2 - 1; x += 2.1) {
    if (Math.abs(x + 1.05) < 2) continue
    line(x, z, .1, BAY); if (x + 2.1 <= w / 2 - 1 && r() < .55) park(x + 1.05, z, Math.PI / 2)
  }
  for (const [x, z] of lamps ?? [[-w / 2 + .6, d / 2 - .6], [w / 2 - .6, d / 2 - .6]]) { add(cyl(.07, .1, 5, 6), 0x5b666c, { x, z }); b(0xf4f4f2, x, 5, z, .9, .14, .35) }
  const [px, pz] = pole ?? [-w / 2 + 3.4, d / 2 - .75]
  if (big) for (const dx of [-2.2, 2.2]) b(0x5b666c, px + dx, .1, pz, .25, 8, .2)
  const g = done()
  if (cars.length) g.userData.cars = cars
  if (!big) g.add(slab(w, d, marks))
  if (sign) { const sw = big ? 7.4 : Math.min(bw * .8, 1.1 * sign.length * .75 + 1.5), sh = big ? 1.1 : .95, s = signMesh(sign, sw, sh, { w: Math.round(72 * sw / sh), h: 72, bg: hexs(col), fg: '#fff', font: `800 ${Math.min(56, Math.floor(72 * sw / sh * 1.35 / sign.length))}px Rubik, sans-serif` }); s.position.set(bx, big ? h + .1 : h - .52, F + (big ? .82 : .26)); g.add(s) }
  if (big) {
    // the tall sign by the road
    const p = signMesh(sign, 5.4, 1.4, { w: 512, h: 132, bg: hexs(col), fg: '#fff', font: `800 ${Math.min(74, Math.floor(690 / sign.length))}px Rubik, sans-serif` }), q = p.clone(); q.rotation.y = Math.PI
    p.position.set(px, 7.9, pz + .15); q.position.set(px, 7.9, pz - .15); g.add(p, q)
  }
  return g
}
// a lot's asphalt, the roads' own
const slab = (w, d, marks = []) => mesh(merge([part(box(w, SK + .2, d), ASPHALT, { y: -SK }), ...marks]), MAT.lot, { shadow: false })
// (up: how far it is lifted, where the street before it climbs)
const scaled = (f, k, up = 0) => () => { const g = new THREE.Group(), m = f(); m.scale.setScalar(k); m.position.y = up; g.add(m); return g }
if (CITY === 'b') Object.assign(MODELS, {
  depa, holm: scaled(MODELS.holm, .68), sparre: scaled(MODELS.sparre, .82), bibliotek: scaled(MODELS.bibliotek, .68), bokhus: scaled(bokhus, .87, .7),
  assa: () => lot({ w: 27, d: 32, width: 23, depth: 11, sign: 'ÄSSÄ-market', col: 0x1d7a3c, big: true, seed: 3, bays: ASSA.bays, lamps: [[-11.8, 3.4], [9.2, 3.4], [-11.8, 12.7], [9.2, 12.7]], pole: [-9.4, 15.4] }),
  kgupi: () => lot({ w: 29, d: 21, width: 27.4, depth: 11.3, sign: 'K-gupimarket', col: 0xe0761f, big: true, seed: 8, bays: KGUPI.bays, lamps: [[14.6, 9.4], [-14, 6.4], [16.6, 7.4]], pole: [-11, 11.4] }),
  gupikulma: () => lot({ w: 20, d: 16, sign: 'GUPIKULMA', col: 0x1f5fae, seed: 12 }),
  ...Object.fromEntries(KUNGS_SHOPS.map((o, i) => [o.id, () => o.type === 'brand' ? fireStation(o) : lot({ ...o, seed: i + 40 })])),
  ...Object.fromEntries(LOTS.map(([id, o], i) => [id, () => lot({ ...o, seed: i + 2 })])),
})
function skola() {
  const K = kit()
  schoolHouse(K, { w: 12.6, d: 6.4, look: 0, col: 0x2f63a6 })
  return K.done()
}
Object.assign(MODELS, { kraftverk, gbcentrum: () => lot({ w: 22, d: 17, sign: 'GAMMELBACKA CENTRUM', col: 0x2f7a5c, seed: 4 }), vbcentrum: () => lot({ w: 21, d: 16.5, sign: 'VÅRBERGA CENTRUM', col: 0xb5522d, seed: 6 }), vbskola: skola, kulloskola: skola, bollplan1: bollplan, bollplan2: bollplan, bollplan3: bollplan, stadshuset, lundi, lukio, sportplan, bollplan, gluckauf, msruneberg, rosteribaten, station, lattahattu, kapell, ishall: iceHall })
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
  // (clipped trees in stone tubs along the front, down into the ground however it slopes)
  for (const s of [-1, 1]) for (const u of [4.2, 5.9]) { b(GRANITE, s * u, -SK, 5.1, .9, SK + .5, .9); add(cone(.5, 1.7, 8), 0x3f6b3a, { x: s * u, y: .45, z: 5.1 }) }
  return done()
}
// Tolkis: the mill by the water: the long saw hall and the boiler house with its chimney, sheds, timber in stacks
function tolkisbruk() {
  const { add, b, win, done, glass } = kit(), R = 0x8c3a2c, R2 = 0x7a3125, PLATE = 0x9aa5a8, PLATE2 = 0x87939a, SEAM = 0x272b2e, TOP = 1.9, a = Math.atan2(TOP, 3.6), Z = -5
  b(0x9d998f, 0, -SK, 0, 27, SK + .12, 19)
  // the saw hall: standing boards, white corners, big sliding doors, windows both ways, a lantern along its roof
  b(0x8b8880, -4, .1, Z, 17.2, .5, 6.8); b(R, -4, .1, Z, 17, 5.4, 6.6)
  for (let x = -12.3; x < 4.4; x += .45) for (const s of [-1, 1]) b(R2, x, .6, Z + s * 3.3, .06, 4.9, .06)
  for (const x of [-12.5, 4.5]) for (const s of [-1, 1]) b(WHITE, x, .6, Z + s * 3.3, .36, 4.9, .36); b(WHITE, -4, 5.2, Z, 17.2, .26, 6.8)
  add(gable(17.6, 7.2, TOP), DARK, { x: -4, y: 5.5, z: Z }); for (const s of [-1, 1]) for (let x = -12.6; x < 4.8; x += .9) add(box(.09, .06, 4), SEAM, { x, y: 5.5 + TOP / 2, z: Z + s * 1.8, rx: s * a })
  b(R, -5, 6.7, Z, 9, 1.2, 1.9); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) glass.push(part(box(1.1, .6, .06), 0xffffff, { x: -8.7 + i * 1.48, y: 7.05, z: Z + s * .96 })); add(gable(9.4, 2.4, .6), DARK, { x: -5, y: 7.9, z: Z })
  for (const x of [-9.6, -1.4]) { b(WHITE, x, .3, -1.66, 3, 3.6, .1); b(0x6d4a30, x, .3, -1.62, 2.7, 3.35, .1); for (const d of [-.68, .68]) for (const k of [-1, 1]) b(WHITE, x + d, 1.95, -1.55, .1, 3.3, .05, { rz: k * .36, y: .32 }); b(SEAM, x - 1, 3.95, -1.56, 5, .1, .14) }
  for (const x of [-12, -6.7, -5, 1.4, 3]) win(x, 1.9, -1.7, 1, 1.7, 0, { frame: WHITE }); for (let i = 0; i < 7; i++) win(4 - 7.3 + i * 2.4, 1.9, 8.3, 1.1, 1.7, Math.PI, { frame: WHITE })
  // the boiler house in plate, its louvres, door and stairs, the chimney on its foot with iron rings and a ladder
  b(PLATE, 8.4, .1, -4.4, 7, 8.2, 7.6); for (let u = -3.2; u <= 3.3; u += .5) for (const s of [-1, 1]) b(PLATE2, 8.4 + u, .1, -4.4 + s * 3.8, .1, 8.1, .06); for (let u = -3.5; u <= 3.6; u += .5) for (const s of [-1, 1]) b(PLATE2, 8.4 + s * 3.5, .1, -4.4 + u, .06, 8.1, .1)
  b(DARK, 8.4, 8.3, -4.4, 7.4, .35, 8); for (const x of [6.8, 10]) { add(cyl(.5, .5, 1.1, 12), 0xaab0b2, { x, y: 8.6, z: -5.6 }); add(cone(.75, .45, 12), 0xaab0b2, { x, y: 9.75, z: -5.6 }) }
  b(0x5c5f61, 8.4, .1, -.56, 3.2, 3.6, .1); for (let y = .5; y < 3.6; y += .5) b(0x4d5052, 8.4, y, -.5, 3.2, .05, .06); for (const x of [6.3, 8.4, 10.5]) { b(DARK, x, 5.6, -.56, 1.5, 1.5, .1); for (let k = 0; k < 5; k++) b(0x5c666b, x, 5.72 + k * .28, -.5, 1.4, .08, .12, { rx: .6 }) }
  add(cyl(1.45, 1.6, 2.2, 14), 0x8f8c84, { x: 11, y: 0, z: 1.6 }); add(cyl(.75, 1.15, 21, 14), 0xa8543f, { x: 11, y: 2, z: 1.6 }); add(cyl(.86, .86, 1.2, 14), 0xf1efe8, { x: 11, y: 19.4, z: 1.6 }); add(cyl(.92, .8, .7, 14), 0x7d3b2c, { x: 11, y: 22.6, z: 1.6 }); for (const y of [6, 10, 14, 17.6]) add(cyl(1.12 - y * .019, 1.12 - y * .019, .14, 14), DARK, { x: 11, y, z: 1.6 })
  for (const d of [-.18, .18]) add(cyl(.025, .025, 20.6, 5), DARK, { x: 11 + d, y: 2.2, z: 2.62, rx: -.017 }); for (let y = 2.6; y < 22.4; y += .6) b(DARK, 11, y, 2.62 - (y - 2.2) * .017, .36, .03, .03)
  // the chips' conveyor from the hall up to the boiler house, on its trestles
  b(PLATE, 1.2, 6.9, -4.6, 9, 1, 1.2, { rz: .2 }); b(DARK, 1.12, 7.88, -4.6, 9.1, .1, 1.35, { rz: .2 }); for (const x of [-1.4, 1.6]) for (const s of [-1, 1]) add(cyl(.06, .06, 1.9, 6), DARK, { x, y: 5.7, z: -4.6 + s * .8 })
  // a crane beam before the hall's doors with its trolley
  for (const x of [-12.6, 4]) { b(0xe3a72c, x, .1, 1.6, .3, 5.2, .3); b(0xe3a72c, x, .1, 1.6, .8, .2, .8) } b(0xe3a72c, -4.3, 5.2, 1.6, 17.2, .45, .35); b(DARK, -7, 4.7, 1.6, .9, .5, .7); add(cyl(.02, .02, 2, 5), DARK, { x: -7, y: 2.7, z: 1.6 }); b(0xe3a72c, -7, 2.5, 1.6, .25, .3, .2)
  // (logs, and sawn timber under its little roofs)
  for (const [x, z] of [[-10, 5.4], [-5.4, 5.4]]) for (let r = 0; r < 4; r++) for (let i = 0; i < 7 - r; i++) add(cyl(.32, .34, 4, 8), [0xa67c4e, 0x94693f, 0xb98f5e][(i + r) % 3], { x: x - 1.9 + i * .64 + r * .32, y: .42 + r * .55, z: z + 2, rx: Math.PI / 2 })
  for (let i = 0; i < 6; i++) { const x = 1 + (i % 3) * 2.7, z = 4.2 + (i > 2 ? 3 : 0); b([0xd9b679, 0xcfa968, 0xe2c188][i % 3], x, .15, z, 2.1, 1.5 + (i % 2) * .5, 1.6) }
  return done()
}
Object.assign(MODELS, { haikkogard, haikkospa, tolkisbruk })
// (what this file adds to the sights' models)
export const CITY_MODELS = Object.keys(MODELS)
