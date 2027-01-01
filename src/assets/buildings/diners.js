// Kullo's two restaurants (src/world/sights.js), drawn after the real roadside ones there in the game's proportions,
// under names of our own: Restaurang Ebin, a black box with an old garage beside it, and Kullo Gupi-tupa, a long red
// timber house by the way off the motorway. Each stands on y = 0 with its front to +z, its own forecourt before it and
// all of it round the origin, w × d as in sights.js.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, ball, gable, mesh, lotMesh, signTexture, MAT } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { carParts } from '../vehicles/car.js'

const SKIRT = 2.5, LOT = 0x7a7a7a, LINE = 0xe8e6de, IRON = 0x2f3336, TIN = 0x8d9498, WHITE = 0xf1eee4, WOOD = 0xa8713f
const PAINT = [0xe9e9e6, 0x22262b, 0x9aa3aa, 0xa8322a, 0x3f5c7a]

function kit() {
  const solid = [], glass = [], g = new THREE.Group()
  const b = (color, x, y, z, w, h, d, at) => solid.push(part(box(w, h, d), color, { x, y, z, ...at }))
  const add = (geo, color, at) => solid.push(part(geo, color, at))
  // a pane w × h, its foot at y, on the front or (ry) another wall
  const pane = (x, y, z, w, h, ry = 0) => glass.push(part(box(w, h, .06), 0xffffff, { x, y, z, ry }))
  // (the signs of one building are one picture on one mesh, not a texture and a draw call each)
  const signs = [], sign = (text, x, y, z, w, h, opts, ry = 0) => signs.push({ text, x, y, z, w, h, opts, ry })
  // the forecourt: asphalt over w × d round (x, z), its top just over the ground, and parking bays' lines on it
  const court = (x, z, w, d, lines) => {
    const p = [part(box(w, SKIRT, d), LOT, { x, y: .1 - SKIRT, z })]
    for (const [lx, lz, lw, ld] of lines) p.push(part(box(lw, .02, ld), LINE, { x: lx, y: .1, z: lz }))
    g.add(lotMesh(merge(p), MAT.lot, { shadow: false }))
  }
  // a way in over the edge of the road beside it
  const way = (x, z, w, d) => g.add(lotMesh(part(box(w, SKIRT, d), LOT, { x, y: .2 - SKIRT, z }), MAT.lot, { shadow: false }))
  const done = cars => {
    g.add(mesh(merge(solid)), mesh(merge(glass), MAT.glass, { shadow: false }))
    g.add(board(signs))
    g.add(carParts(cars.map(([x, z, ry], i) => ({ x, y: .1, z, ry, s: .8, color: PAINT[i % PAINT.length] }))))
    return g
  }
  return { add, b, pane, sign, court, way, done }
}

// signs ([{ text, x, y, z, w, h, opts (signTexture's), ry }]) as one mesh: each different one painted under the other in one
// picture
function board(signs) {
  const rows = new Map()
  let W = 0, H = 0
  for (const s of signs) {
    const k = JSON.stringify([s.text, s.opts])
    if (!rows.has(k)) { rows.set(k, { y: H, w: s.opts.w, h: s.opts.h, img: signTexture(s.text, s.opts) }); W = Math.max(W, s.opts.w); H += s.opts.h + 4 }
    s.row = rows.get(k)
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const c = cv.getContext('2d')
  for (const r of rows.values()) { c.drawImage(r.img.image, 0, r.y); r.img.dispose() }
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
  const geo = merge(signs.map(s => {
    const q = new THREE.PlaneGeometry(s.w, s.h), uv = q.attributes.uv
    // (half a pixel in from its edges)
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (s.row.w - 1) + .5) / W, 1 - (s.row.y + .5 + (1 - uv.getY(i)) * (s.row.h - 1)) / H)
    return q.rotateY(s.ry).translate(s.x, s.y, s.z)
  }))
  return mesh(geo, standardMat({ map, roughness: .6 }), { shadow: false })
}

function ebin() {
  const { add, b, pane, sign, court, way, done } = kit(), BLACK = 0x343a43, W = 8.4, H = 4.3, X = 4, Z = -2.35, D = 5.8, F = Z + D / 2
  court(0, 0, 18, 12.5, [-3.2, -1.3].map(x => [x, 4.6, .1, 2.6]).concat([3.4, 5.1, 6.8, 8.4].map(x => [x, 4.6, .1, 2.6])))
  // (and out to the end of its road, over the line along that)
  way(-10.05, 3.7, 2.4, 4.6)
  // the restaurant: a black box, its panels' joints, a coping, the vents
  b(BLACK, X, -SKIRT, Z, W, SKIRT + H, D)
  b(0x23282f, X, H, Z, W + .16, .16, D + .16)
  for (const x of [1.9, 4, 6.1]) b(0x282d35, x, 2.35, F + .01, .04, H - 2.35, .03)
  b(0x282d35, X, 3.3, F + .01, W, .04, .03)
  b(TIN, .75, 2.75, F + .05, .9, .85, .12); b(TIN, 1.85, 2.4, F + .05, .75, .7, .12)
  for (let i = 0; i < 4; i++) { b(IRON, .75, 2.85 + i * .2, F + .12, .8, .06, .02); if (i < 3) b(IRON, 1.85, 2.5 + i * .2, F + .12, .65, .06, .02) }
  add(cyl(.2, .2, .8, 10), TIN, { x: 1.4, y: H, z: Z - .5 }); add(cyl(.28, .28, .14, 10), TIN, { x: 1.4, y: H + .8, z: Z - .5 })
  b(TIN, 3.2, H, Z - .8, .7, .5, .6)
  // the awnings, and the glass under them
  for (const [x, w] of [[1.2, 2.7], [4, 2.7], [6.85, 2.75]]) { b(0x6f7478, x, 1.86, F + .42, w, .06, 1, { rx: .55 }); b(0x5a5f63, x, 1.52, F + .84, w, .16, .04) }
  for (const x of [.9, 2.2, 3.4]) pane(x, 1.05, F + .01, 1.1, .5)
  for (const x of [5.7, 6.7, 7.6]) { pane(x, .35, F + .01, .85, 1.35); b(IRON, x + .47, .3, F + .03, .06, 1.45, .08) }
  b(IRON, 4.65, .1, F + .03, 1.1, 1.75, .08); pane(4.4, .25, F + .06, .42, 1.45); pane(4.9, .25, F + .06, .42, 1.45)
  for (const z of [-4.4, -1.6]) pane(X + W / 2 + .01, .5, z, 1.5, 1.2, Math.PI / 2)
  sign('RESTAURANG EBIN', 5.3, 3.02, F + .05, 5.6, .72, { w: 1024, h: 132, bg: '#343a43', fg: '#ffffff', font: '800 92px Rubik, sans-serif' })
  sign('RESTAURANG EBIN', X, 3.2, Z - D / 2 - .03, 5.6, .72, { w: 1024, h: 132, bg: '#343a43', fg: '#ffffff', font: '800 92px Rubik, sans-serif' }, Math.PI)
  // a table outside
  for (const x of [6.1, 7.4]) { add(cyl(.32, .32, .05, 10), IRON, { x, y: .62, z: F + 1.25 }); b(IRON, x, .1, F + 1.25, .06, .52, .06); for (const s of [-1, 1]) b(0x4a4f53, x + s * .5, .1, F + 1.25, .28, .4, .28) }
  // the garage: white sheet metal, three bays under their boards, one door up
  const w = 7.8, x0 = -4.1, h = 2.75, d = 5, z = F - .25 - d / 2, f = z + d / 2
  b(0xdedfda, x0, -SKIRT, z, w, SKIRT + h - .5, d)
  b(0x54595c, x0, h - .5, z, w + .1, .5, d + .1)
  for (let x = x0 - w / 2 + .3; x < x0 + w / 2; x += .4) b(0xc6c8c2, x, .1, f + .005, .05, 2.1, .02)
  for (let k = 0; k <= 3; k++) b(0x6b4430, x0 - w / 2 + k * w / 3, 0, f + .03, .16, h, .12)
  for (const [k, bg, fg] of [[0, '#f0a41c', '#1c1a17'], [1, '#c9342b', '#1c1a17'], [2, '#f0a41c', '#1c1a17']]) {
    const x = x0 - w / 2 + (k + .5) * w / 3
    b(IRON, x, h - .48, f + .04, w / 3 - .16, .46, .05)
    sign('SERVICE', x, h - .24, f + .1, w / 3 - .18, .42, { w: 512, h: 90, bg, fg, font: 'italic 800 74px Rubik, sans-serif' })
    pane(x, 1.92, f + .02, w / 3 - .4, .26)
  }
  b(0x9ea2a0, x0 - 2.6, .1, f + .03, 1.8, 1.75, .05); for (let y = .3; y < 1.8; y += .25) b(0x858a88, x0 - 2.6, y, f + .06, 1.8, .04, .02)
  b(0x17191b, x0, .1, f + .02, 1.8, 1.75, .06); b(0x9ea2a0, x0, 1.7, f + .08, 1.8, .18, .1)
  b(0xf4f2ea, x0 + 2.5, .1, f + .03, .8, 1.6, .06); pane(x0 + 2.5, .9, f + .05, .5, .6)
  b(WHITE, x0 + .2, h + .1, f - .2, 2.7, .52, .08)
  sign('OLJEBYTE MEDAN DU VÄNTAR', x0 + .2, h + .36, f - .15, 2.6, .44, { w: 512, h: 86, bg: '#ffffff', fg: '#2a6b3c', font: '700 32px Rubik, sans-serif' })
  add(cyl(.18, .18, .5, 10), 0x3f7d4a, { x: -7.2, y: .1, z: f + .35 }); add(cyl(.18, .18, .5, 10), 0x2c4f7c, { x: -6.8, y: .1, z: f + .35 })
  // (a car in for service, and the customers')
  return done([[x0, f - .2, Math.PI / 2], [-2.25, 4.5, -Math.PI / 2], [4.25, 4.5, Math.PI / 2], [7.6, 4.5, Math.PI / 2]])
}

function gupitupa() {
  const { add, b, pane, sign, court, done } = kit(), RED = 0x9d3027, DARK = 0x7f241d, ROOF = 0x43494e, D = 4.6, Z = -4, F = Z + D / 2
  court(0, 0, 14, 13.8, [-4.4, -2.6, -.8, 1, 2.8, 4.6].map(x => [x, 5.3, .1, 2.8]))
  // a long low house: walls of red boards, a tin roof with its ribs
  const house = (x0, x1, h, rise, front) => {
    const x = (x0 + x1) / 2, w = x1 - x0, d = front - (Z - D / 2), z = front - d / 2, t = Math.atan2(rise, d / 2), l = Math.hypot(d / 2, rise)
    b(0x77736a, x, -SKIRT, z, w + .06, SKIRT + .2, d + .06)
    b(RED, x, .2, z, w, h - .2, d)
    add(gable(w, d, rise), RED, { x, y: h, z })
    for (const s of [-1, 1]) {
      const m = (d / 4 + .16) * s, y = h + rise / 2 - .16 * rise / (d / 2)
      b(ROOF, x, y, z + m, w + .5, .12, l + .42, { rx: s * t })
      for (let u = -w / 2; u <= w / 2 + .01; u += .45) b(0x353b40, x + u, y + .09, z + m, .06, .05, l + .4, { rx: s * t })
    }
    b(0x353b40, x, h + rise + .06, z, w + .5, .1, .3)
    for (let u = x0 + .15; u < x1; u += .3) for (const zz of [front + .005, front - d - .005]) b(DARK, u, .2, zz, .04, h - .2, .02)
    for (const e of [x0, x1]) for (let v = -d / 2 + .15; v < d / 2; v += .3) b(DARK, e, .2, z + v, .02, h - .2, .04)
  }
  house(-6, .9, 2.15, 1.25, F)
  house(.9, 4.1, 2, 1.05, F - .3)
  // windows: two small ones on the left, the three of the bar with its name, and the kitchen's
  const window_ = (x, y, z, w, h) => { b(WHITE, x, y - .07, z, w + .16, h + .14, .06); pane(x, y, z + .02, w, h) }
  window_(-5.3, .75, F + .01, .8, .75); window_(-3.6, .7, F + .01, .85, .85)
  b(WHITE, -.95, .35, F + .01, 3.5, 1.45, .06)
  for (const x of [-2.1, -.95, .2]) {
    pane(x, .75, F + .03, 1.05, .95)
    sign('Kullo Gupi-tupa', x, .57, F + .075, 1.05, .34, { w: 256, h: 84, bg: '#c8322b', fg: '#ffffff', font: 'italic 600 32px Rubik, sans-serif' })
    for (let u = -.45; u <= .46; u += .15) b(Math.round(u / .15) % 2 ? 0xb03a36 : 0xe9e2d6, x + u, 1.66, F + .12, .15, .12, .14)
  }
  // the air pump on the wall, and the ivy
  b(WHITE, .62, 1.3, F + .16, .5, .42, .28); add(cyl(.15, .15, .03, 12), IRON, { x: .55, y: 1.51, z: F + .31, rx: Math.PI / 2 })
  for (const [x, y, r] of [[-5.9, .4, .45], [-5.4, .3, .4], [-4.6, .5, .5], [-4.5, 1.15, .42], [-4.3, 1.7, .32], [-3.9, .35, .4], [-3.1, .4, .42], [-2.85, 1, .3], [-2.4, .2, .3], [-1.6, .2, .28]]) add(ball(r, 1), x > -4 ? 0x5f8f3a : 0x4c7d33, { x, y, z: F + .05, sz: .45 })
  // the way in: its board, door, steps and window
  const f = F - .3
  sign('GUPI-TUPA\nLUNCH', 1.65, 1.35, f + .05, 1.25, .62, { w: 256, h: 128, bg: '#5c6060', fg: '#f1eee4', font: '700 42px Rubik, sans-serif', border: '#9da1a0' })
  b(WHITE, 2.62, .2, f + .02, .72, 1.6, .06); pane(2.62, .35, f + .04, .5, 1.3)
  window_(3.5, .95, f + .02, .85, .5)
  b(0x9a978d, 2.62, .1, f + .4, 1.1, .1, .7)
  add(cyl(.24, .24, .04, 10), IRON, { x: 3.5, y: .6, z: f + .55 }); b(IRON, 3.5, .1, f + .55, .05, .5, .05)
  for (const x of [3.1, 3.9]) { b(0xc8322b, x, .32, f + .55, .28, .06, .28); b(0xc8322b, x + (x < 3.5 ? -.12 : .12), .32, f + .55, .04, .42, .28); b(0xc8322b, x, .1, f + .55, .2, .22, .2) }
  // the glazed terrace under its lean-to, and the deck with its rail
  b(0x77736a, 5.1, -SKIRT, Z, 2, SKIRT + .2, 3.6)
  b(RED, 5.1, .2, Z - 1.75, 2, 1.7, .1); b(RED, 5.1, .2, Z, 2, .45, 3.5); b(RED, 5.1, 1.6, Z, 2, .3, 3.5)
  b(DARK, 5.12, 1.98, Z, 2.3, .1, 3.9, { rz: -.12 })
  for (const x of [4.55, 5.1, 5.65]) pane(x, .65, Z + 1.75, .45, .95)
  for (const v of [-1.1, 0, 1.1]) pane(6.1, .65, Z + v, .9, .95, Math.PI / 2)
  for (const x of [4.27, 4.83, 5.38, 5.95]) b(WHITE, x, .65, Z + 1.77, .08, .95, .06)
  b(WOOD, 5.05, .1, F + .1, 2.2, .1, 1.5)
  for (let x = 4; x <= 6.16; x += .18) b(WOOD, x, .2, F + .83, .07, .62, .05)
  for (let z = F - .6; z <= F + .83; z += .18) b(WOOD, 6.14, .2, z, .05, .62, .07)
  b(0x93602f, 5.07, .8, F + .83, 2.3, .07, .12); b(0x93602f, 6.14, .8, F + .12, .12, .07, 1.5)
  // the sign on its pole on the roof, a chimney, the taxi stand's
  b(IRON, 3.5, 2.5, Z + .3, .62, 2.6, .16)
  for (const s of [1, -1]) { sign('Ö\nP\nP\nE\nT', 3.5, 4.1, Z + .3 + s * .09, .54, 1.86, { w: 128, h: 440, bg: '#23272b', fg: '#ff7a5c', font: '700 84px Rubik, sans-serif', border: '#c9ccca' }, s < 0 ? Math.PI : 0) }
  b(TIN, -1.5, 3.2, Z - .5, .5, .65, .4)
  b(0xe8b21f, -6.12, 1.75, F + .1, .06, .3, .7)
  sign('TAXI', -6.16, 1.9, F + .1, .68, .28, { w: 128, h: 52, bg: '#f2c22c', fg: '#1c1a17', font: '800 38px Rubik, sans-serif' }, -Math.PI / 2)
  return done([[-3.5, 5.3, Math.PI / 2], [.1, 5.3, -Math.PI / 2], [3.7, 5.2, Math.PI / 2]])
}

export const DINERS = { ebin, gupitupa }
