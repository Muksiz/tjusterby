// Strömsbergs kraftverk by Borgå å in Saxby: a red-brick power station from the 1910s, always there; the fish ladder (p_strom)
// is a channel stepping down the bank to the river (local -x), pool by pool, each a little lower than the last.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cone, cyl, gable, mesh, signMesh } from '../../world/kit.js'
import { rod } from '../nature/hull.js'
import { kit } from './sights.js'

const BRICK = 0x9b4a35, DEEP = 0x7f3b2a, STONE = 0x9a9a92, SAND = 0xd8cbb0, DARK = 0x33393d, ROOF = 0x3f4446, STEEL = 0x8d979b
// the machine hall: tall arched windows between brick pillars, a cornice in steps, the control room at its end and a chimney
function hall() {
  const { add, put, b, win, done, glass } = kit(), W = 12, D = 8, H = 7, X = 2, F = D / 2
  b(STONE, X, -2, 0, W + .5, 2.7, D + .5); b(BRICK, X, .7, 0, W, H - .7, D)
  const arch = (u, y, w, h, s) => {
    const x = X + u, z = s * F
    b(SAND, x, y - .18, z + s * .1, w + .4, .18, .3); b(DEEP, x, y, z + s * .02, w + .36, h, .1); add(cyl((w + .36) / 2, (w + .36) / 2, .1, 20).rotateX(Math.PI / 2), DEEP, { x, y: y + h, z: z + s * .02 - .05 })
    glass.push(part(box(w, h, .1), 0xffffff, { x, y, z: z + s * .05 }), part(cyl(w / 2, w / 2, .1, 20).rotateX(Math.PI / 2), 0xffffff, { x, y: y + h, z: z + s * .05 - .05 }))
    for (let i = 1; i < 4; i++) b(DARK, x - w / 2 + w * i / 4, y, z + s * .08, .06, h + (i === 2 ? w / 2 : w * .42), .1); for (let k = 0; k <= 3; k++) b(DARK, x, y + h * k / 3 - .03, z + s * .08, w, .06, .1)
  }
  for (const s of [-1, 1]) {
    for (const u of [-6, -2, 2, 6]) b(DEEP, X + u * .985, .7, s * (F + .06), .55, H - .7, .3)
    for (const u of [-4, 0, 4]) if (s < 0 || u) arch(u, 1.5, 1.9, 2.4, s)
    for (let k = 0; k < 3; k++) b(DEEP, X, H - .75 + k * .25, s * (F + .05 + k * .08), W + .1, .25, .2 + k * .12)
    for (let x = -5.6; x <= 5.7; x += .7) b(DEEP, X + x, H - 1.05, s * (F + .06), .3, .3, .16)
  }
  // (the big doors where the turbines went in, under the sign)
  b(SAND, X, .4, F + .06, 2.7, 3.3, .14); b(0x3d5a4c, X, .4, F + .12, 2.2, 3, .12); for (const u of [-.55, .55]) { b(0x31483d, X + u, .65, F + .19, .8, 1, .04); glass.push(part(box(.8, .8, .06), 0xffffff, { x: X + u, y: 2.2, z: F + .18 })) } b(DARK, X, .4, F + .19, .05, 3, .05); b(STONE, X, -.4, F + 1, 3.4, .8, 1.8)
  add(gable(W, D, 2.6, .5), ROOF, { x: X, y: H }); const E = F + .5, a = Math.atan2(2.6, E), L = Math.hypot(2.6, E)
  for (const s of [-1, 1]) for (let x = -W / 2 - .3; x < W / 2 + .5; x += .95) add(box(.09, .06, L - .1), 0x33373a, { x: X + x, y: H + 1.3, z: s * E / 2, rx: s * a })
  // the lantern along the ridge, a chimney with its rings, the lightning rod
  b(DARK, X - 1, H + 2.2, 0, 6, .7, 1.5); for (const s of [-1, 1]) glass.push(part(box(5.6, .42, .06), 0xffffff, { x: X - 1, y: H + 2.35, z: s * .76 })); add(gable(6, 1.6, .5, .15), ROOF, { x: X - 1, y: H + 2.9 })
  b(DEEP, 6.5, 0, -2.5, 1.3, 11.4, 1.3); for (const y of [9.8, 11]) b(SAND, 6.5, y, -2.5, 1.5, .22, 1.5); put(rod([6.5, 11.4, -2.5], [6.5, 13, -2.5], .03, DARK))
  for (const s of [-1, 1]) for (const u of [-2, 0, 2]) win(u, 2, W / 2 + s * X, 1, 1.9, s * Math.PI / 2, { frame: DARK })
  // the transformer behind its fence at the end, and the poles the wires leave by
  b(STONE, 11, -.6, 0, 4, .8, 5); b(0x6f7b80, 10.8, .2, .4, 1.7, 1.7, 2.2); for (let i = 0; i < 6; i++) b(0x5f6b70, 9.86, .4, -.5 + i * .36, .2, 1.3, .14); for (const z of [-.3, .4, 1.1]) { for (let k = 0; k < 3; k++) add(cyl(.13 - k * .02, .13 - k * .02, .1, 8), 0x8c4b34, { x: 10.8, y: 1.95 + k * .16, z }); put(rod([10.8, 1.9, z], [10.8, 2.6, z], .03, STEEL), rod([10.8, 2.6, z], [12.4, 6.2, z * 1.2 - .5], .014, DARK)) }
  for (const z of [-1.3, 1.2]) put(rod([12.4, -.5, z], [12.4, 6.6, z], .11, 0x6b4f35)); b(0x6b4f35, 12.4, 6.15, -.05, .16, .16, 3.4)
  const N = [[9.1, 2.4], [12.9, 2.4], [12.9, -2.4], [9.1, -2.4]]; N.forEach((p, i) => { const q = N[(i + 1) % 4], n = 3; if (i === 3) return; for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; put(rod([x, 0, z], [x, 1.9, z], .035, STEEL)) } for (const y of [.7, 1.3, 1.85]) put(rod([p[0], y, p[1]], [q[0], y, q[1]], .02, STEEL)) })
  // the tailrace: two arches in the stone foot towards the river, a rack before them
  for (const z of [-2, .6]) { b(0x2a3034, X - W / 2 - .26, -1.5, z - .2, .1, 1.7, 1.5); add(cyl(.75, .75, .1, 16).rotateZ(Math.PI / 2), 0x2a3034, { x: X - W / 2 - .22, y: .2, z: z - .2 }) }
  put(part(cone(.3, .22, 10), DARK, { x: X, y: 4.55, z: F + .55 }), rod([X, 4.4, F], [X, 4.75, F + .5], .035, DARK))
  return done()
}
function strom() {
  const g = new THREE.Group()
  g.add(hall())
  const sign = signMesh('STRÖMSBERG', 6, 1, { w: 512, h: 85, bg: '#fbf8ef', fg: '#7a2f2a', font: '800 56px Rubik, sans-serif' })
  sign.position.set(2, 5.35, 4.22)
  g.add(sign)
  const water = standardMat({ color: 0x5aa9d6, roughness: .2 })
  water.userData.noSnow = true
  // the ladder: its walls step down with the pools, a notch in the wall between two where the water falls through, a gangway along it
  const ladder = new THREE.Group(), P = [], pools = [], n = 6, y = i => 1.6 - i * .28, x = i => -5 - i * 2.2
  for (let i = 0; i < n; i++) {
    P.push(part(box(2.3, .5, 3.2), STONE, { x: x(i), y: y(i) - .5, z: 2 }))
    for (const s of [-1, 1]) P.push(part(box(2.3, .95, .22), 0xaaaaa2, { x: x(i), y: y(i) - .5, z: 2 + s * 1.5 }))
    for (const s of [-1, 1]) P.push(part(box(.2, .8, 1.05), 0xaaaaa2, { x: x(i) - 1.05, y: y(i) - .5, z: 2 + s * .95 }))
    pools.push(part(box(2, .12, 2.8), 0xffffff, { x: x(i), y: y(i) - .02, z: 2 }), part(box(.12, .42, .8), 0xffffff, { x: x(i) - 1.2, y: y(i) - .34, z: 2, rz: -.25 }))
    P.push(rod([x(i), y(i) + .4, 3.62], [x(i), y(i) + 1.3, 3.62], .035, STEEL))
    if (i) P.push(rod([x(i - 1), y(i - 1) + 1.3, 3.62], [x(i), y(i) + 1.3, 3.62], .03, STEEL), rod([x(i - 1), y(i - 1) + .85, 3.62], [x(i), y(i) + .85, 3.62], .02, STEEL))
  }
  ladder.add(mesh(merge(P)), new THREE.Mesh(merge(pools), water))
  ladder.visible = false
  g.add(ladder)
  return { group: g, set(on) { ladder.visible = !!on } }
}

export { strom }
