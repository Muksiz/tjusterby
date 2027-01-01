// The stations along Östbanan (sites.js station: the platforms and the footbridge are its): the house of boards on its stone
// foot, 16 by 8, its front to the platform (-z) and its way in from the street (+z), a gabled bay with a clock tower in the
// middle. wall: its colour. Its floor is the platform's height (1.1) over y = 0. A mesh and its glass.
import * as THREE from 'three/webgpu'
import { box, cone, cyl, gable, part } from '../../world/kit.js'
import { rod } from '../nature/hull.js'
import { kit } from './sights.js'

const WHITE = 0xfbf8ef, STONE = 0x99958c, ROOF = 0x7a2f2a, SEAM = 0x662723, DOOR = 0x4d6a58, IRON = 0x2f3336, BRICK = 0xa9563f
// drop: how far below y = 0 the street's ground is before its door, for the steps down to it
export function stationHouse(wall, drop = 0) {
  const { add, put, b, win, done, glass } = kit(), W = 16, D = 8, T = 6.2, H = 3.2, F = D / 2, dark = (wall >> 1 & 0x7f7f7f) + (wall >> 2 & 0x3f3f3f) + (wall >> 3 & 0x1f1f1f), half = Math.PI
  b(STONE, 0, 0, 0, W + .5, 1.1, D + .5); b(wall, 0, 1.1, 0, W, T - 1.1, D); b(WHITE, 0, 1.1, 0, W + .16, .22, D + .16); b(WHITE, 0, T - .3, 0, W + .3, .3, D + .3)
  // boards standing on the walls, white corners
  for (const s of [-1, 1]) { for (let x = -W / 2 + .5; x < W / 2; x += .5) b(dark, x, 1.3, s * F, .06, T - 1.6, .06); for (let z = -F + .5; z < F; z += .5) b(dark, s * W / 2, 1.3, z, .06, T - 1.6, .06) }
  for (const x of [-1, 1]) for (const z of [-1, 1]) b(WHITE, x * W / 2, 1.1, z * F, .42, T - 1.1, .42)
  // the roof with its seams, and two chimneys
  add(gable(W, D, H, .7), ROOF, { y: T }); const E = F + .7, a = Math.atan2(H, E), L = Math.hypot(H, E)
  for (const s of [-1, 1]) for (let x = -W / 2 - .5; x < W / 2 + .6; x += .9) add(box(.09, .06, L - .1), SEAM, { x, y: T + H / 2, z: s * E / 2, rx: s * a })
  for (const x of [-5.4, 5.4]) { b(BRICK, x, T + 1.6, 0, .9, 2.5, .9); b(IRON, x, T + 4.1, 0, 1.1, .16, 1.1) }
  const B = F + .85
  // the bay in the middle, both ways, under a gable of its own; the tower on it with a clock on every side
  for (const s of [-1, 1]) {
    b(STONE, 0, -drop - .6, s * (B - .7), 4.9, drop + 1.7, 1.95); b(wall, 0, 1.1, s * (B - .5), 4.4, T + .1, 1); for (const x of [-2.2, 2.2]) b(WHITE, x, 1.1, s * (B + .02), .3, T + .1, .5)
    add(gable(2.6, 5.2, 1.9), ROOF, { y: T + 1.2, z: s * (B - 1.2), ry: half / 2 }); add(gable(.12, 4.4, 1.55), wall, { y: T + 1.2, z: s * (B + .08), ry: half / 2 })
    const r = s > 0 ? 0 : half; for (const u of [-1.1, 1.1]) win(u, 4.6, B, .9, 1.5, r)
    // (the doors, their fanlight, and the little roof over them)
    b(WHITE, 0, 1.1, s * (B + .02), 2.1, 2.75, .12); b(DOOR, 0, 1.1, s * (B + .08), 1.7, 2.2, .1); b(WHITE, 0, 1.1, s * (B + .13), .07, 2.2, .06); for (const x of [-.42, .42]) glass.push(part(box(.5, 1, .1), 0xffffff, { x, y: 2.05, z: s * (B + .11) })); glass.push(part(box(1.6, .35, .1), 0xffffff, { x: 0, y: 3.38, z: s * (B + .08) }))
    for (const u of [-6.5, -4.9, -3.3, 3.3, 4.9, 6.5]) win(u, 2.2, F, 1, 2.1, r)
  }
  for (const r of [half / 2, -half / 2]) for (const u of [-2.4, 0, 2.4]) win(u, 2.2, W / 2, 1, 2.1, r)
  // the platform's side: a roof on iron posts all along the house. The street's: steps down
  b(ROOF, 0, 4.15, -F - 1.1, W - 1, .14, 2.1, { rx: -.1 }); for (const x of [-7, -3.4, 3.4, 7]) put(rod([x, 1.1, -F - 1.7], [x, 4, -F - 1.7], .07, IRON), rod([x, 3.4, -F - 1.7], [x, 4.1, -F - 1], .045, IRON))
  for (const x of [-5.2, 5.2]) { b(0x8a5f38, x, 1.55, -F - .55, 1.8, .08, .5); b(0x8a5f38, x, 1.75, -F - .3, 1.8, .5, .07); for (const d of [-.7, .7]) b(IRON, x + d, 1.1, -F - .55, .07, .45, .45) }
  const n = Math.max(4, Math.ceil((1.05 + drop) / .26)); for (let i = 0; i < n; i++) b(STONE, 0, -drop - .6, B + .45 + i * .34, 3, drop + 1.65 - i * .26, .36);
  if (n > 5) for (const x of [-1.42, 1.42]) { const e = B + .45 + (n - 1) * .34, foot = 1.05 - (n - 1) * .26; for (const h of [.5, .95]) put(rod([x, 1.05 + h, B + .5], [x, foot + h, e], .035, IRON)); for (let k = 0; k <= 4; k++) { const t = k / 4, y = 1.05 + (foot - 1.05) * t, z = B + .5 + (e - B - .5) * t; put(rod([x, y - .2, z], [x, y + .95, z], .035, IRON)) } }
  b(ROOF, 0, 3.95, B + .6, 3, .12, 1.4, { rx: .12 }); for (const x of [-1.35, 1.35]) put(rod([x, -drop - .6, B + 1.1], [x, 3.95, B + 1.1], .06, WHITE))
  const Y = T + H - .5
  b(wall, 0, Y, 0, 2.6, 3.1, 2.6); for (const x of [-1, 1]) for (const z of [-1, 1]) b(WHITE, x * 1.3, Y, z * 1.3, .26, 3.1, .26); b(WHITE, 0, Y + 3, 0, 3.1, .22, 3.1)
  add(cone(2.35, 2.9, 4).rotateY(half / 4), ROOF, { y: Y + 3.2 }); add(cyl(.05, .05, 1.1, 6), IRON, { y: Y + 6 }); b(0xe0b548, .2, Y + 6.8, 0, .7, .3, .04)
  for (let i = 0; i < 4; i++) {
    const r = i * half / 2, s = Math.sin(r), c = Math.cos(r), y = Y + 1.75, o = 1.33, at = (geo, col, u, v, d, rz = 0) => add(geo.rotateZ(rz), col, { x: u * c + (o + d) * s, y: y + v, z: -u * s + (o + d) * c, ry: r })
    at(new THREE.CylinderGeometry(.98, .98, .08, 24).rotateX(half / 2), IRON, 0, 0, 0); at(new THREE.CylinderGeometry(.88, .88, .1, 24).rotateX(half / 2), 0xfffdf4, 0, 0, .01)
    for (let k = 0; k < 12; k++) at(new THREE.BoxGeometry(.05, k % 3 ? .1 : .2, .03), IRON, Math.sin(k / 6 * half) * .72, Math.cos(k / 6 * half) * .72, .07, -k / 6 * half)
    at(new THREE.BoxGeometry(.08, .48, .03).translate(0, .2, 0), IRON, 0, 0, .08, -2.2); at(new THREE.BoxGeometry(.055, .7, .03).translate(0, .3, 0), IRON, 0, 0, .1, .35)
  }
  return done()
}
