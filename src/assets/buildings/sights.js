// Borgå's sights (src/world/sights.js), a model each, drawn after the real ones in the game's proportions. Each stands
// on y = 0 at the origin with its front to +z, its foundation reaching under the ground for the slopes, and is two
// meshes at most: the coloured parts and the glass that lights up at night.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, cone, ball, gable, mesh, MAT } from '../../world/kit.js'
import { DINERS } from './diners.js'

const WHITE = 0xf4f0e4, GRANITE = 0x8b8880, BRICK = 0x9c4a38, BRICK_DARK = 0x7f3a2d, SLATE = 0x565d63, TIN = 0x7c858a,
  COPPER = 0x7fae9c, COPPER_SEAM = 0x6c9a89, CONCRETE = 0xcac5b8, LARCH = 0xa98257, LARCH_DARK = 0x86623e, IRON = 0x33393d
const SKIRT = 2.5

// what a model is built with: boxes and faces, windows on any side, and the finished mesh
export function kit() {
  const solid = [], glass = []
  const add = (geo, color, at) => { solid.push(part(geo, color, at)) }
  // (parts made elsewhere, coloured already)
  const put = (...parts) => { solid.push(...parts) }
  const b = (color, x, y, z, w, h, d, at) => add(box(w, h, d), color, { x, y, z, ...at })
  // a window w × h with its sill at y on the wall facing ry (0: +z), u along the wall, `out` from the middle
  const win = (u, y, out, w, h, ry = 0, { frame = WHITE, bars = 1, cross = true } = {}) => {
    const c = Math.cos(ry), s = Math.sin(ry)
    const at = (geo, color, du, dy, lift, list = solid) => list.push(part(geo, color, { x: (u + du) * c + (out + lift) * s, y: y + dy, z: -(u + du) * s + (out + lift) * c, ry }))
    at(box(w + .28, h + .28, .1), frame, 0, -.14, .02)
    at(box(w, h, .1), 0xffffff, 0, 0, .05, glass)
    for (let i = 1; i <= bars; i++) at(box(.08, h, .1), frame, -w / 2 + w * i / (bars + 1), 0, .08)
    if (cross) at(box(w, .08, .1), frame, 0, h * .62, .08)
  }
  const done = () => {
    const m = mesh(merge(solid))
    if (glass.length) m.add(mesh(merge(glass), MAT.glass, { shadow: false }))
    return m
  }
  return { add, put, b, win, done, glass, piece: part }
}

// a hipped roof over w × d, h high, its ridge `ridge` long along x, base at y = 0
export function hip(w, d, h, ridge = Math.max(0, w - d)) {
  const W = w / 2, D = d / 2, R = ridge / 2
  const q = (a, b, c, e) => [...a, ...b, ...c, ...a, ...c, ...e], A = [-W, 0, D], B = [W, 0, D], C = [W, 0, -D], E = [-W, 0, -D], P = [-R, h, 0], Q = [R, h, 0]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([...q(A, B, Q, P), ...q(C, E, P, Q), ...B, ...C, ...Q, ...E, ...A, ...P, ...q(E, C, B, A)], 3))
  g.computeVertexNormals()
  return g
}

// Kvarnbacken: a concrete mushroom, its bowl opening from a slim stem
function kvarnbacken() {
  const { add, b, win, done } = kit()
  add(cyl(3.1, 3.4, SKIRT + .5, 16), GRANITE, { y: -SKIRT })
  add(cyl(1.9, 2.4, 15, 16), CONCRETE)
  for (let i = 0; i < 8; i++) b(0xb7b2a5, 0, 0, 0, .32, 15.4, 5, { ry: i / 8 * Math.PI })
  add(cyl(6, 2.1, 6, 32), CONCRETE, { y: 14.6 })
  for (let i = 0; i < 24; i++) add(box(.16, 7.1, .22), 0xb7b2a5, { x: Math.sin(i / 24 * 6.283) * 2.2, y: 14.6, z: Math.cos(i / 24 * 6.283) * 2.2, rx: 0, ry: i / 24 * 6.283 })
  add(cyl(6.1, 6.05, 1.8, 32), 0xd8d4c8, { y: 20.6 })
  add(cyl(6.3, 6.3, .3, 32), TIN, { y: 22.4 })
  add(cone(6.2, 1.1, 32), SLATE, { y: 22.7 })
  add(cyl(1, 1, 1.2, 12), CONCRETE, { y: 23.4 })
  add(cyl(.07, .1, 5, 6), IRON, { y: 24.6 })
  for (const y of [26, 27.4]) b(IRON, 0, y, 0, 1.3, .08, .08)
  b(IRON, 0, 0, 2.3, 1.3, 2.4, .3)
  for (const y of [5, 9, 13]) win(0, y, 2.2, .5, 1.1, 0, { bars: 0, cross: false })
  return done()
}

// Hammars: a drum held up by a ring of pillars round its stem
function hammars() {
  const { add, b, done } = kit()
  add(cyl(5, 5.3, SKIRT + .3, 24), GRANITE, { y: -SKIRT })
  add(cyl(1.5, 1.5, 15, 16), 0xb9b4a7)
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, x = Math.sin(a) * 4.3, z = Math.cos(a) * 4.3
    b(CONCRETE, x, 0, z, .75, 15, .95, { ry: a })
  }
  // the beams under the tank, the two cast in 2014 lighter than the rest
  for (let i = 0; i < 4; i++) b(i % 2 ? 0xdedacf : 0xb9b4a7, 0, 14, 0, 9.6, 1, .8, { ry: i / 4 * Math.PI })
  add(cyl(5.9, 5.3, .9, 32), 0xb9b4a7, { y: 15 })
  add(cyl(5.9, 5.9, 5.4, 32), CONCRETE, { y: 15.9 })
  for (let i = 0; i < 32; i++) add(box(.14, 5.4, .1), 0xb7b2a5, { x: Math.sin(i / 32 * 6.283) * 5.9, y: 15.9, z: Math.cos(i / 32 * 6.283) * 5.9, ry: i / 32 * 6.283 })
  add(cyl(6.05, 6.05, .5, 32), 0xe4e1d8, { y: 21.3 })
  add(cyl(5.6, 5.6, .12, 32), 0x4a4f53, { y: 21.75 })
  add(cyl(.9, .9, 1, 10), TIN, { x: 1.5, y: 21.8 })
  add(cyl(.06, .09, 4.4, 6), IRON, { x: -2, y: 21.8 })
  b(IRON, 0, 0, 1.45, 1.1, 2.2, .2)
  return done()
}

// Holmska huset: a plastered merchant's house of two storeys under a broken hip roof
function holm() {
  const { add, b, win, done } = kit(), wall = 0xe3b98c, W = 10.2, D = 5.8
  b(GRANITE, 0, -SKIRT, 0, W + .3, SKIRT + .5, D + .3)
  b(wall, 0, .5, 0, W, 5.4, D)
  for (const x of [-1, 1]) for (const z of [-1, 1]) b(WHITE, x * W / 2, .5, z * D / 2, .5, 5.4, .5)
  b(WHITE, 0, 3.1, 0, W + .14, .16, D + .14)
  b(WHITE, 0, 5.75, 0, W + .5, .3, D + .5)
  add(cyl(.78, 1, 1.5, 4).rotateY(Math.PI / 4).scale(W * .9, 1, D * .95).scale(.79, 1, .79), SLATE, { y: 6.05 })
  add(hip(W * .87, D * .91, 1.5), SLATE, { y: 7.5 })
  for (const x of [-2.6, 2.6]) { b(0xa9563f, x, 8, 0, .8, 1.9, .8); b(SLATE, x, 9.9, 0, 1, .14, 1) }
  for (const ry of [0, Math.PI]) for (const x of [-3.9, -2, 0, 2, 3.9]) {
    if (x || ry) win(x, 1.15, D / 2, .85, 1.35, ry)
    win(x, 3.65, D / 2, .85, 1.45, ry)
  }
  for (const ry of [Math.PI / 2, -Math.PI / 2]) for (const u of [-1.5, 1.5]) for (const y of [1.15, 3.65]) win(u, y, W / 2, .85, 1.35, ry)
  b(WHITE, 0, .4, D / 2 + .08, 1.7, 2.6, .2)
  b(0x3d5a4c, 0, .4, D / 2 + .16, 1.2, 2.1, .2)
  b(GRANITE, 0, -.6, D / 2 + .6, 2.2, .9, 1.1)
  return done()
}

// The library: two storeys of larch and glass behind louvres, under a flat roof
function bibliotek() {
  const { b, win, done, glass } = kit()
  b(GRANITE, 0, -SKIRT, 0, 19.6, SKIRT + .4, 11.4)
  b(LARCH, -4, .4, 0, 11.4, 6.6, 11)
  b(0xe9e6dd, 5.6, .4, -.6, 8, 5.4, 9.8)
  for (let y = .8; y < 6.8; y += .55) b(LARCH_DARK, -4, y, 0, 11.46, .07, 11.06)
  b(SLATE, -4, 7, 0, 12.2, .4, 11.8)
  b(SLATE, 5.7, 5.8, -.6, 8.6, .35, 10.4)
  // the reading room's glass, and the larch louvres that shade it
  glass.push(part(box(10, 5, .2), 0xffffff, { x: -4, y: 1.2, z: 5.5 }))
  for (let x = -9; x <= 1.01; x += .5) b(LARCH, x, 1, 5.95, .12, 5.6, .5)
  for (const y of [1, 3.7, 6.4]) b(LARCH_DARK, -4, y, 5.95, 10.4, .14, .56)
  glass.push(part(box(6.6, 3.6, .2), 0xffffff, { x: 5.6, y: .9, z: 4.3 }))
  for (let x = 2.5; x <= 8.8; x += 1.05) b(IRON, x, .9, 4.4, .1, 3.6, .12)
  b(SLATE, 5.6, 4.5, 5, 7.4, .22, 1.8)
  for (const x of [2.4, 8.8]) b(TIN, x, 0, 5.7, .16, 4.5, .16)
  // skylights in rows on the roof
  for (const x of [-8, -5.4, -2.8, -.2]) for (const z of [-3, .4]) { b(WHITE, x, 7.4, z, 1.7, .5, 2.4); glass.push(part(box(1.4, .1, 2.1), 0xffffff, { x, y: 7.88, z })) }
  b(TIN, 6, 6.1, -2.6, 2.6, 1.1, 2)
  for (const u of [-3.6, -1.2, 1.2, 3.6]) { win(u, 1.4, 9.7, 1.3, 3.4, -Math.PI / 2, { frame: LARCH_DARK, cross: false }); win(u + .6, 1.4, 9.6, 1.3, 2.8, Math.PI / 2, { frame: IRON, cross: false }) }
  for (const x of [-8, -5, -2]) win(-x, 1.6, 5.5, 1.6, 3.2, Math.PI, { frame: LARCH_DARK })
  return done()
}

// Hotell Sparre: red brick, two wings in an angle under green copper
function sparre() {
  const { add, b, win, done } = kit(), H = 7.4
  const wings = [{ x: 0, z: 2.6, w: 14, d: 5.6 }, { x: 4.2, z: -2.7, w: 5.6, d: 5.6 }]
  for (const { x, z, w, d } of wings) {
    b(GRANITE, x, -SKIRT, z, w + .2, SKIRT + .5, d + .2)
    b(BRICK, x, .5, z, w, H - .5, d)
    for (const y of [2.85, 5.15]) b(BRICK_DARK, x, y, z, w + .08, .14, d + .08)
    b(WHITE, x, H - .3, z, w + .36, .3, d + .36)
  }
  add(hip(14.8, 6.4, 2.6), COPPER, { y: H, z: 2.6 })
  add(hip(8.4, 6.4, 2.4, 5), COPPER, { x: 4.2, y: H, z: -2.2, ry: Math.PI / 2 })
  for (let x = -4; x <= 4; x += 1) for (const s of [-1, 1]) b(COPPER_SEAM, x, H + 1.28, 2.6 + s * 1.62, .07, .08, 4, { rx: s * Math.atan(2.6 / 3.2) })
  for (const x of [-4.4, 0, 4.4]) { b(COPPER, x, H + .3, 4.6, 1.5, 1.35, 1.6); win(x, H + .5, 5.38, .8, .85, 0, { bars: 1, cross: false }) }
  for (const y of [1, 3.3, 5.5]) {
    for (const x of [-5.8, -3.5, -1.2, 1.2, 3.5, 5.8]) if (y > 1 || Math.abs(x) > 1.5) win(x, y, 5.4, .95, 1.35)
    for (const x of [5.6, 3.6, 1.4]) win(x, y, .2, .95, 1.35, Math.PI)
    for (const z of [1.4, 3.8]) { win(-z, y, 7, .95, 1.35, Math.PI / 2); win(z, y, 7, .95, 1.35, -Math.PI / 2) }
    win(2.8, y, 7, .95, 1.35, Math.PI / 2)
    win(-2.8, y, -1.4, .95, 1.35, -Math.PI / 2)
    win(-4.2, y, 5.5, .95, 1.35, Math.PI)
  }
  // the entrance under its canopy
  b(IRON, 0, .3, 5.45, 2.2, 2.3, .16)
  b(COPPER, 0, 2.75, 6, 3.6, .22, 1.5)
  for (const x of [-1.6, 1.6]) b(IRON, x, 0, 6.6, .12, 2.75, .12)
  b(GRANITE, 0, -.6, 6, 3.4, .8, 1.3)
  return done()
}

// Runebergs hem: a long yellow empire house of one storey with a hipped tin roof
function runeberg() {
  const { add, b, win, done } = kit(), wall = 0xe9c766, W = 13.4, D = 6.2
  b(GRANITE, 0, -SKIRT, 0, W + .3, SKIRT + .7, D + .3)
  b(wall, 0, .7, 0, W, 3.5, D)
  for (let x = -W / 2 + .5; x < W / 2; x += .55) for (const s of [-1, 1]) b(0xddb955, x, .7, s * D / 2, .07, 3.5, .07)
  for (const x of [-1, 1]) for (const z of [-1, 1]) b(WHITE, x * W / 2, .7, z * D / 2, .45, 3.5, .45)
  b(WHITE, 0, .7, 0, W + .16, .22, D + .16)
  b(WHITE, 0, 4.1, 0, W + .5, .32, D + .5)
  add(hip(W + 1, D + 1, 2.5), TIN, { y: 4.42 })
  for (const x of [-3, 3]) { b(0xa9563f, x, 5.8, 0, .85, 1.9, .85); b(IRON, x, 7.7, 0, 1.05, .14, 1.05) }
  for (const x of [-5.3, -3.4, -1.7, 1.7, 3.4, 5.3]) win(x, 1.55, D / 2, .9, 1.75)
  for (const x of [-5, -2.5, 0, 2.5, 5]) win(x, 1.55, D / 2, .9, 1.75, Math.PI)
  for (const ry of [Math.PI / 2, -Math.PI / 2]) for (const u of [-1.6, 1.6]) win(u, 1.55, W / 2, .9, 1.75, ry)
  b(WHITE, 0, .6, D / 2 + .08, 1.7, 2.9, .2)
  b(0x5c4030, 0, .6, D / 2 + .16, 1.15, 2.3, .2)
  add(gable(2.1, 1, .6), WHITE, { y: 3.5, z: D / 2 + .3 })
  for (let i = 0; i < 3; i++) b(GRANITE, 0, -.8, D / 2 + 1.1 - i * .35, 2.2, .9 + i * .25, .7)
  return done()
}

// J. L. Runeberg in green bronze, a hand to his chest, on his plinth of red granite among the flowers
function staty() {
  const { add, b, done } = kit(), stone = 0xc08a78, dark = 0xa87465, bronze = 0x5f8d80, coat = 0x6a988a
  b(0x9d978c, 0, -SKIRT, 0, 4.8, SKIRT + .08, 4.8)
  b(0x4f7c3a, 0, .02, 0, 4.4, .3, 4.4)
  for (let i = 0; i < 44; i++) {
    const s = i % 4, t = ((i >> 2) + .5) / 11 * 4 - 2, c = i % 3 ? 0x6a4fb0 : 0xe9e6f2, h = .35 + i * 7 % 5 * .06
    if (s === 0 && Math.abs(t) < .6) continue
    b(c, s < 2 ? t : (s === 2 ? -1.95 : 1.95), .3, s < 2 ? (s ? -1.95 : 1.95) : t, .2, h, .2)
  }
  b(dark, 0, 0, 0, 3, .5, 3)
  b(stone, 0, .5, 0, 2.2, .7, 2.2)
  add(cyl(.86 * 1.1, 1.1 * 1.1, 2.6, 4).rotateY(Math.PI / 4), stone, { y: 1.2 })
  b(dark, 0, 3.75, 0, 1.75, .3, 1.75)
  b(IRON, 0, 2.6, .74, .95, .16, .06, { rx: -.065 })
  // (feet, legs, the long coat, arms, head)
  b(bronze, 0, 4.05, 0, 1.2, .1, 1.1)
  for (const x of [-.18, .18]) { b(bronze, x, 4.15, .1, .24, .14, .5); add(cyl(.13, .12, .9, 8), bronze, { x, y: 4.2 }) }
  add(cyl(.36, .5, 1.3, 10), coat, { y: 4.85, sz: .8 })
  add(cyl(.42, .36, .85, 10), coat, { y: 6.1, sz: .75 })
  add(cyl(.13, .1, 1.35, 8), coat, { x: .5, y: 5.45, rz: .08 })
  add(cyl(.13, .13, .75, 8), coat, { x: -.48, y: 6.1, rz: -.1 })
  add(cyl(.1, .13, .6, 8), coat, { x: -.44, y: 6.15, z: .1, rx: .9, rz: -.85 })
  add(ball(.13, 1), bronze, { x: -.02, y: 6.5, z: .4 })
  add(cyl(.12, .14, .2, 8), bronze, { y: 6.9 })
  add(ball(.27, 2), bronze, { y: 7.25, sy: 1.2 })
  return done()
}

// The orthodox church: brick, long and low, under pale metal roofs with a dome
function ortodox() {
  const { add, b, win, done } = kit(), roof = 0xa9c3d1, gold = 0xe0b548
  const cross = (y, z, s = 1) => { b(gold, 0, y, z, .12 * s, 1.5 * s, .12 * s); b(gold, 0, y + .95 * s, z, .8 * s, .12 * s, .12 * s); b(gold, 0, y + 1.22 * s, z, .42 * s, .1 * s, .12 * s); b(gold, 0, y + .45 * s, z, .55 * s, .1 * s, .12 * s, { rz: .4 }) }
  b(GRANITE, 0, -SKIRT, 0, 6.8, SKIRT + .4, 14.6)
  b(BRICK, 0, .4, -.6, 6.4, 4.4, 12.6)
  b(BRICK, 0, .4, 6, 4, 3.3, 2)
  add(gable(13.2, 7.2, 2.4), roof, { y: 4.8, z: -.6, ry: Math.PI / 2 })
  add(gable(2.6, 4.6, 1.5), roof, { y: 3.7, z: 6.2, ry: Math.PI / 2 })
  // (the apse behind)
  add(cyl(2.1, 2.1, 3.6, 16), BRICK, { y: .4, z: -6.9 })
  add(cone(2.35, 1.3, 16), roof, { y: 4, z: -6.9 })
  // the drum and its dome over the nave, a smaller one over the porch
  add(cyl(1.5, 1.5, 2.6, 16), BRICK_DARK, { y: 6, z: -1.6 })
  add(cyl(1.75, 1.75, .25, 16), WHITE, { y: 8.5, z: -1.6 })
  add(ball(1.65, 3), roof, { y: 9.4, z: -1.6, sy: 1.08 })
  add(cone(.55, 1.5, 12), roof, { y: 10.85, z: -1.6 })
  cross(12.2, -1.6, 1.1)
  add(cyl(.5, .5, 1, 10), BRICK_DARK, { y: 5, z: 6.2 })
  add(ball(.62, 2), roof, { y: 6.35, z: 6.2, sy: 1.1 })
  cross(6.95, 6.2, .75)
  for (const ry of [Math.PI / 2, -Math.PI / 2]) for (const u of [-4.6, -2.3, 0, 2.3, 4.6]) win(u + (ry > 0 ? .6 : -.6), 1.6, 3.2, .6, 2.1, ry, { bars: 0 })
  for (const x of [-2.55, 2.55]) win(x, 1.6, 5.7, .5, 1.8, 0, { bars: 0 })
  b(WHITE, 0, .3, 7, 1.9, 2.8, .14)
  b(0x6b4a30, 0, .3, 7.08, 1.5, 2.4, .14)
  b(GRANITE, 0, -.7, 7.5, 2.6, .95, 1)
  return done()
}

// Konstfabriken: the old works' two brick halls side by side, and the new black hall across their end
function konst() {
  const { add, b, win, done, glass } = kit()
  b(GRANITE, 0, -SKIRT, 0, 21.4, SKIRT + .3, 13.4)
  for (const z of [3.4, -3.1]) {
    b(BRICK, -3, .3, z, 15, 5, 6.3)
    add(gable(15, 6.3, 2), BRICK, { x: -3, y: 5.3, z })
    for (const s of [-1, 1]) b(SLATE, -3, 6.3, z + s * 1.68, 15.5, .2, 3.95, { rx: s * Math.atan(2 / 3.15) })
    b(TIN, -3, 7.2, z, 11, .5, 1.5)
    glass.push(part(box(10.6, .34, 1.56), 0xffffff, { x: -3, y: 7.3, z }))
    // (the gable's tall windows and its round one)
    for (const u of [-1.6, 0, 1.6]) win(z + u, 1.2, 10.5, 1, 2.9, -Math.PI / 2, { frame: IRON, bars: 2 })
  }
  for (let i = 0; i < 6; i++) {
    const x = -9.2 + i * 2.5
    b(BRICK_DARK, x - 1.25, .3, 6.6, .4, 5, .22); b(BRICK_DARK, x - 1.25, .3, -6.3, .4, 5, .22)
    if (i !== 3) win(x, 1.1, 6.55, 1.5, 3, 0, { frame: IRON, bars: 2 })
    win(-x, 1.1, 6.25, 1.5, 3, Math.PI, { frame: IRON, bars: 2 })
  }
  b(BRICK_DARK, -3, 5.1, 6.6, 15, .24, .24)
  b(0x2f3336, 7.6, .3, 0, 6.2, 8, 12.8)
  for (let z = -6; z <= 6; z += .8) b(0x3d4246, 10.7, .3, z, .1, 8, .12)
  glass.push(part(box(5, 3, .2), 0xffffff, { x: 7.6, y: .7, z: 6.42 }))
  for (const x of [5.9, 7.6, 9.3]) b(IRON, x, .7, 6.5, .12, 3, .16)
  b(0xd9482f, 7.6, 4.1, 6.9, 5.4, .3, 1.3)
  b(0x3a2a22, -1.7, .3, 6.65, 1.9, 3, .16)
  return done()
}

export const MODELS = { kvarnbacken, hammars, holm, bibliotek, sparre, runeberg, staty, ortodox, konst, ...DINERS }
export const sight = id => MODELS[id]()
