// The bigger halls out of town, in storekit.js's plate and glass: Biltema's shed (its car park: world/sites.js), the fire station, Kokon's ice hall, and Hax
// Bil & Plåt's workshop
import * as THREE from 'three/webgpu'
import { box, cyl, MAT, mesh, merge, part, signMesh } from '../../world/kit.js'
import { kit, hip } from './sights.js'
import { storeKit, STEEL, IRON, DARK, PALE } from './storekit.js'

const GRANITE = 0x8b8880, SK = 2.5, WHITE = 0xf4f0e4
const sign = (g, text, x, y, z, w, h, o, ry = 0) => { const s = signMesh(text, w, h, o); s.position.set(x, y, z); s.rotation.y = ry; g.add(s) }

// Biltema's: 24 × 11, its front at z -.5, on the ground at y 0: blue plate with the yellow band, the entrance in a yellow frame, the trolleys'
// shelter, a dock on the east side, plant on the roof
export function biltemaShed() {
  const g = new THREE.Group(), K = kit(), S = storeKit(K), { add, b, on, clad, roof, unit, pipe, roller, door, spout, meters, glassFront, doors, bin, pane } = S
  const BL = 0x1f5fae, BL2 = 0x174a8a, YL = 0xffd21f, F = -.5, B = -11.5, X = 12, Z = -6, H = 7
  clad(BL, 0, Z, 24, 11, H, { step: .9 }); roof(0, Z, 24, 11, H, { trim: BL2, lights: 6 })
  for (const [s, l, at, a] of [['f', 24, F, 0], ['b', 24, B, 0], ['r', 11, X, Z], ['l', 11, -X, Z]]) { on(s, YL, a, 3.85, at, l + .16, .3, .1); on(s, BL2, a, H - .3, at, l + .2, .3, .1) }
  // the entrance: a deep yellow frame round the glass, the doors in it, a canopy
  b(YL, -7.5, 0, F + .5, .5, 5, 1.2); b(YL, -.5, 0, F + .5, .5, 5, 1.2); b(YL, -4, 4.6, F + .5, 7.5, .5, 1.2); on('f', BL2, -4, 0, F, 6.6, 4.6, .06)
  doors('f', -4, F + .05, { y: .1, w: 2.4, h: 2.6, frame: PALE }); glassFront('f', -7.1, -5.4, .3, F + .05, 2.4, { frame: PALE }); glassFront('f', -2.6, -.9, .3, F + .05, 2.4, { frame: PALE }); glassFront('f', -7.1, -.9, 3.15, F + .05, 1.3, { frame: PALE, rail: .5 })
  b(PALE, -4, 2.95, F + 1.2, 6.4, .14, 1.6); for (const x of [-6.9, -1.1]) add(cyl(.07, .07, 2.95, 8), STEEL, { x, z: F + 1.85 })
  // tall windows along the front, posters between
  for (const x of [-10.4, -8.8]) pane('f', x, 1, F, 1.1, 2.2, { frame: PALE, bars: 0, cross: false }); for (const [x, c] of [[1.4, 0xe1451f], [3.2, 0x2f8f4f], [10.6, 0xe0a01f]]) { on('f', PALE, x, 1.1, F, 1.5, 2.1, .08); on('f', c, x, 1.75, F, 1.3, 1.25, .11); on('f', YL, x, 1.3, F, 1.3, .32, .11) }
  // the trolleys in their shelter: glass sides, a yellow roof
  const T = 7, tz = F + 1.1; for (const u of [-1.7, 1.7]) for (const v of [-.8, .8]) b(PALE, T + u, 0, tz + v, .1, 2, .1); b(YL, T, 2, tz, 3.8, .14, 2); for (const u of [-1.7, 1.7]) K.glass.push(part(box(.06, 1.3, 1.5), 0xffffff, { x: T + u, y: .5, z: tz }))
  for (let i = 0; i < 6; i++) { const x = T - 1.2 + i * .44; b(STEEL, x, .42, tz, .36, .05, .8); for (const v of [-.4, .4]) b(STEEL, x, .45, tz + v, .36, .42, .04); for (const u of [-.17, .17]) b(STEEL, x + u, .45, tz, .04, .42, .8); b(0xd63f2e, x, .98, tz + .5, .42, .06, .06); b(DARK, x, .08, tz, .1, .3, .5) }
  // the dock on the east side with its shutters and buffers, a lit door, bins; the back's doors
  b(0x9a9d9e, X + .55, -.6, Z - 1, 1.1, 1.75, 7); b(YL, X + 1.12, .95, Z - 1, .06, .2, 7); for (const z of [-8.6, -5.4]) { roller('r', z, X, 2.4, 2.7, { y: 1.15, color: 0xd5d9da }); for (const v of [-1.5, 1.5]) b(DARK, X + 1.18, .4, z + v, .2, .55, .3) } on('r', BL2, -7, 4.35, X, 7.4, .14, 1.7)
  door('r', -2, X); for (const x of [-8, 3, 8.6]) door('b', x, B); meters('b', 0, B); for (const x of [-11.4, 11.4]) spout('b', x, B, H - .5); bin(-5.6, B - .6, 0x2f63a6, 0); bin(-4.6, B - .6, 0x2f63a6, 0)
  for (let i = 0; i < 4; i++) pane('l', Z - 3 + i * 2, 1.4, -X, 1.3, 1.5, { frame: PALE, bars: 0, cross: false })
  unit(-7, H, -8.6, 3.2, 2.2, 1.3); unit(4, H, -9, 2.6, 1.9); pipe(9, H, -7.4); pipe(10, H, -7.4, .8); pipe(-2, H, -9)
  for (const x of [-10.8, 0.6, 5, 11.3]) on('f', 0xf4f1d8, x, 5.6, F, .5, .2, .35)
  g.add(K.done())
  sign(g, 'BILTEMA', 2.6, 5.5, F + .2, 11, 1.7, { w: 512, h: 80, bg: '#1f5fae', fg: '#ffd21f', font: '800 66px Rubik, sans-serif' })
  sign(g, 'Allt för bilen, hemmet och fritiden', 6, 4.05, F + .16, 7.4, .5, { w: 512, h: 36, bg: '#1f5fae', fg: '#ffffff', font: '700 26px Rubik, sans-serif' })
  sign(g, 'BILTEMA', X + .16, 5.5, -3.4, 4.6, .8, { w: 320, h: 56, bg: '#1f5fae', fg: '#ffd21f', font: '800 46px Rubik, sans-serif' }, Math.PI / 2)
  return g
}

// The fire station on its lot, w × d: a brick hall with two tall red doors, the watch room and the crew's rooms beside it, the hose tower at the back
export function fireStation({ w, d }) {
  const K = kit(), S = storeKit(K), { add, b, on, roof, unit, pane, roller, door, spout, meters, doors, bin } = S, BR = 0x9c4a38, BR2 = 0x7d3a2c, RED = 0xc62a20, Z = -d / 2 + 3.6, F = Z + 3.1, B = Z - 3.1, H = 5.3, x0 = -w / 2 + .8
  b(GRANITE, x0 + 6.2, -SK, Z, 12.5, SK + .3, 6.3)
  // the hall
  const hx = x0 + 3.9; b(BR, hx, .3, Z, 7.6, H, 6.1); for (const y of [1.6, 2.9, 4.2]) for (const [s, l, at, a] of [['b', 7.6, B + .05, hx], ['l', 6.1, hx - 3.8, Z]]) on(s, BR2, a, y, at, l, .1, .04)
  roof(hx, Z, 7.6, 6.1, H + .3, { trim: WHITE, lights: 2 }); for (const u of [-1.8, 1.8]) { roller('f', hx + u, F - .05, 2.9, 3.7, { color: RED, frame: WHITE, panes: true }); on('f', 0xf4f1d8, hx + u, 4.15, F - .05, .5, .16, .4) }
  for (const u of [-3.6, 0, 3.6]) { on('f', BR2, hx + u, .3, F - .05, .36, H, .16); on('f', 0xf2c41d, hx + u, .3, F - .05, .4, .9, .2) }
  // the wing, two floors: the watch room below, all glass, the crew's above
  const wx = x0 + 9.9; b(0xe5d9ba, wx, .3, Z + .3, 4.4, 4.6, 5.4); b(BR, wx, .3, Z + .3, 4.5, .7, 5.5); roof(wx, Z + .3, 4.4, 5.4, 4.9, { trim: WHITE }); const wf = Z + 3
  doors('f', wx + 1.2, wf, { y: .3, w: 1.3, h: 2.1, frame: RED }); pane('f', wx - .9, 1.1, wf, 2, 1.3, { frame: DARK, cross: false, bars: 1 }); on('f', RED, wx + 1.2, 2.62, wf, 1.9, .12, .9)
  for (const u of [-1.3, 0, 1.3]) { pane('f', wx + u, 3.15, wf, .9, 1.2, { frame: WHITE }); pane('b', wx + u, 3.15, Z - 2.4, .9, 1.2, { frame: WHITE }); pane('r', Z + .3 + u, 3.15, wx + 2.2, .9, 1.2, { frame: WHITE }) } pane('r', Z + 1.2, 1.1, wx + 2.2, 1.6, 1.2, { frame: WHITE })
  // the tower the hoses dry in, its louvres and the siren on top
  const tx = x0 + 6.7, tz = Z - 1.9; b(BR, tx, H, tz, 2.1, 5.4, 2.1); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { b(DARK, tx, H + 3 + i * .36, tz + s * 1.05, 1.3, .2, .06); b(DARK, tx + s * 1.05, H + 3 + i * .36, tz, .06, .2, 1.3) } b(WHITE, tx, H + 5.4, tz, 2.4, .2, 2.4); add(hip(2.6, 2.6, .9), DARK, { x: tx, y: H + 5.6, z: tz })
  add(cyl(.05, .05, 1.6, 6), IRON, { x: tx, y: H + 6.3, z: tz }); add(cyl(.3, .16, .3, 10), RED, { x: tx, y: H + 7.2, z: tz })
  unit(hx - 2, H + .3, Z - 1.4, 1.8, 1.3, .8); roller('b', hx - 1.6, B + .05, 2.6, 2.8, { color: 0xd5d9da }); door('b', hx + 1.8, B + .05); meters('b', wx + .3, Z - 2.4); spout('b', hx - 3.6, B + .05, H)
  // the yard: a hydrant, the ladder on the wall, a flagpole, bins, lamps
  { const x = w / 2 - .9, z = d / 2 - 2.4; add(cyl(.16, .19, .75, 8), RED, { x, y: .1, z }); add(cyl(.22, .22, .08, 8), RED, { x, y: .72, z }); add(new THREE.SphereGeometry(.16, 8, 6), RED, { x, y: .86, z }); b(RED, x, .45, z, .56, .16, .16) }
  for (const y of [.9, 1.5]) b(0xe3a72c, hx - 3.98, y, Z, .06, .08, 4.6); for (let i = 0; i < 10; i++) b(0xe3a72c, hx - 3.98, .9, Z - 2.1 + i * .46, .05, .64, .05)
  add(cyl(.05, .08, 7, 8), 0xf0f0ee, { x: w / 2 - .9, z: d / 2 - 1 }); b(0xffffff, w / 2 - .9 - .62, 5.9, d / 2 - 1, 1.2, .8, .04); b(0x1d4f9c, w / 2 - 1.52, 6.2, d / 2 - 1, 1.22, .2, .06); b(0x1d4f9c, w / 2 - 1.2, 5.9, d / 2 - 1, .2, .82, .06)
  bin(w / 2 - .7, B + 1); { const x = -w / 2 + .6, z = d / 2 - .6; add(cyl(.07, .1, 5, 6), IRON, { x, z }); b(WHITE, x, 5, z, .9, .14, .35) }
  const g = K.done(); g.add(mesh(merge([part(box(w, SK + .2, d), 0x6d6e70, { y: -SK }), ...[-3.6, 0, 3.6].map(u => part(box(.12, .02, 3.6), 0xf2c41d, { x: hx + u, y: .2, z: F + 2.2 }))]), MAT.lot, { shadow: false }))
  sign(g, 'BRANDSTATIONEN', hx, H - .28, F + .16, 6.2, .72, { w: 512, h: 60, bg: '#9c4a38', fg: '#f4f0e4', font: '800 46px Rubik, sans-serif' })
  return g
}

// Kokon ishall, 22 × 13: a vaulted hall on its arches, the ice machine's door and its heap of snow at one end, a low glazed entrance along the front
export function iceHall() {
  const K = kit(), S = storeKit(K), { add, b, on, pane, unit, roller, door, meters, glassFront, doors, bin, spout } = S, BL = 0x2f63a6, W = 0xe6eaec, L = 20.6, D = 5.1, Zc = -1.2, H = 3.6, R = 7.4, cy = H - Math.sqrt(R * R - (D + .1) ** 2), A = Math.asin((D + .1) / R), n = 14
  b(GRANITE, 0, -SK, Zc, L + .3, SK + .5, D * 2 + .3); b(W, 0, .5, Zc, L, H - .5, D * 2)
  // the vault: panels along it, the arches standing out of it, a strip of light either side of the ridge
  for (let i = 0; i < n; i++) { const a = -A + 2 * A * (i + .5) / n, len = 2 * R * Math.sin(A / n) + .06; add(box(L + .3, .22, len), i % 2 ? 0x8b9aa3 : 0x7f8e98, { y: cy + Math.cos(a) * R - .11, z: Zc + Math.sin(a) * R, rx: a }); if (i === 4 || i === 9) K.glass.push(part(box(L - 4, .1, len * .6), 0xffffff, { y: cy + Math.cos(a) * R + .1, z: Zc + Math.sin(a) * R, rx: a })) }
  for (let k = 0; k <= 6; k++) { const x = -L / 2 + .3 + (L - .6) * k / 6; for (let i = 0; i < n; i++) { const a = -A + 2 * A * (i + .5) / n, len = 2 * (R + .15) * Math.sin(A / n) + .08; add(box(.26, .26, len), BL, { x, y: cy + Math.cos(a) * (R + .15), z: Zc + Math.sin(a) * (R + .15), rx: a }) } for (const s of [-1, 1]) b(BL, x, -.4, Zc + s * (D + .18), .26, H + .5, .4) }
  // the ends, filled up under the vault in boards
  for (const s of [-1, 1]) for (let i = 0; i < 20; i++) { const z = -D + (i + .5) * D / 10, h = cy + Math.sqrt(R * R - z * z) - H; b(i % 2 ? 0xd3d9dc : W, s * (L / 2 - .1), H - .02, Zc + z, .2, h, D / 10) }
  for (const s of [-1, 1]) { on(s > 0 ? 'r' : 'l', BL, Zc, 3.3, s * L / 2, D * 2, .4, .1); for (const u of [-2, 0, 2]) pane(s > 0 ? 'r' : 'l', Zc + u, 4.4, s * L / 2, 1.4, .9, { frame: BL, bars: 1, cross: false }) }
  // the ice machine's door, and the snow it has scraped off tipped out beside it
  roller('r', Zc - 1.4, L / 2, 3, 2.9, { y: .3 }); for (const [x, z, r] of [[L / 2 + 1, Zc + 2.6, .9], [L / 2 + 1.1, Zc + 3.5, .7], [L / 2 + .8, Zc + 1.8, .55]]) add(new THREE.IcosahedronGeometry(r, 1), 0xf3f8fb, { x, y: .1, z, sy: .6 })
  door('l', Zc - 3.4, -L / 2); meters('l', Zc + 2.6, -L / 2)
  // the entrance: a low flat building along the front, the doors under a blue canopy
  const F = 6.2, x0 = -8, x1 = 8, zf = D + Zc; b(GRANITE, 0, -SK, (F + zf) / 2, 16.2, SK + .35, F - zf + .2); b(W, 0, .3, (F + zf) / 2, 16, 3, F - zf); b(DARK, 0, 3.3, (F + zf) / 2 + .1, 16.5, .3, F - zf + .5); on('f', BL, 0, 2.75, F, 16.04, .5, .08)
  glassFront('f', x0 + .4, -1.6, .7, F, 1.8, { frame: BL }); glassFront('f', 1.6, x1 - .4, .7, F, 1.8, { frame: BL }); doors('f', 0, F, { y: .3, w: 2.2, h: 2.1, frame: BL }); b(BL, 0, 2.7, F + .6, 4.4, .2, 1.3); b(0xa19d94, 0, -.4, F + .4, 4, .6, .9)
  // round the back: the cooling, humming to itself behind its rails
  b(0xa19d94, -4, -1, Zc - D - 1, 6.4, 1.2, 1.7); for (const x of [-6, -3.6]) unit(x, .1, Zc - D - 1, 2, 1.3, 1.2); add(cyl(.55, .55, 2.6, 12), STEEL, { x: -1.6, y: .2, z: Zc - D - 1 }); roller('b', 5, Zc - D, 2.6, 2.6, { y: .3 }); door('b', 1.6, Zc - D); bin(8.6, Zc - D - .6); spout('b', -L / 2 + 1.4, Zc - D, H)
  const g = K.done()
  sign(g, 'KOKON ISHALL', 0, 3.95, F + .12, 7.6, .95, { w: 512, h: 64, bg: '#2f63a6', fg: '#fff', font: '700 46px Rubik, sans-serif' })
  return g
}

// Hax Bil & Plåt's workshop, 22 × 6 along the back of its yard (its front at z -3; the doors at DOORS): hollow, so the bays with their lifts,
// benches and lamps show through the open doors; an office in the end, scrap plate, drums and gas outside
export function haxShop(DOORS) {
  const K = kit(), S = storeKit(K), { add, b, on, pane, pipe, door, spout, bin, doors, shade } = S, WALL = 0xd9cfbd, TRIM = 0x2f5f8f, X0 = -12.5, X1 = 9.5, F = -3, B = -9, Z = -6, H = 4.6, dw = 3.4, dh = 3.3
  const rib = (side, a, y, at, h) => on(side, shade(WALL, .9), a, y, at, .16, h, .05)
  b(GRANITE, -1.5, -SK, Z, 22.2, SK + .06, 6.2); b(0x8e8d89, -1.5, .06, Z, 21.6, .05, 5.8)
  // the walls: the back, the ends, and the front round its doors
  b(WALL, -1.5, 0, B + .1, 22, H, .2); for (const x of [X0 + .1, X1 - .1]) b(WALL, x, 0, Z, .2, H, 6)
  const cuts = [X0, ...DOORS.flatMap(x => [x - dw / 2, x + dw / 2]), X1]; for (let i = 0; i < cuts.length; i += 2) if (cuts[i + 1] > cuts[i]) b(WALL, (cuts[i] + cuts[i + 1]) / 2, 0, F - .1, cuts[i + 1] - cuts[i], H, .2); b(WALL, -1.5, dh, F - .1, 22, H - dh, .2)
  b(WALL, 5.9, 0, Z, .16, H, 5.7)
  for (let x = X0 + .55; x < X1; x += 1.05) { rib('b', x, .3, B, H - .3); rib('f', x, dh + .3, F, H - dh - .3); if (!DOORS.some(d => Math.abs(x - d) < dw / 2 + .2) && x < 6) rib('f', x, .3, F, dh) } for (let z = B + .6; z < F; z += 1) { rib('l', z, .3, X0, H - .3); rib('r', z, .3, X1, H - .3) }
  // the roof: a low pitch in tin with its seams, light panels, a stove pipe and the fans
  { const a = Math.atan2(1.2, 3.4), l = Math.hypot(1.2, 3.4) + .1; for (const s of [-1, 1]) { add(box(22.8, .14, l), 0x6b6f72, { x: -1.5, y: H + .56, z: Z + s * 1.7, rx: s * a }); for (let x = X0; x <= X1; x += 1.1) add(box(.07, .22, l), 0x5a5e61, { x, y: H + .56, z: Z + s * 1.7, rx: s * a }); for (const x of [-9, -4, 1]) K.glass.push(part(box(1.5, .2, 1.7), 0xffffff, { x: x + .55, y: H + .57, z: Z + s * 1.7, rx: s * a })) }
    b(0x5a5e61, -1.5, H + 1.17, Z, 22.8, .12, .4); for (const x of [X0 + .05, X1 - .05]) for (let i = 0; i < 6; i++) b(WALL, x, H - .02, Z - 2.75 + i * 1.1, .1, 1.1 * (1 - Math.abs(-2.5 + i) / 3), 1.1); pipe(-11, H + .5, Z - 1.4, 1.9, .2); pipe(4.6, H + .6, Z - 1, .9, .3) }
  // the doors, rolled up under their lintels in blue frames, a number over each
  for (const x of DOORS) { for (const s of [-1, 1]) b(TRIM, x + s * (dw / 2 + .1), 0, F + .02, .22, dh + .2, .2); b(TRIM, x, dh, F + .02, dw + .42, .24, .2); b(0xc9ced0, x, dh - .42, F - .2, dw, .42, .34); on('f', 0xf4f1d8, x, dh + .52, F, .46, .16, .4)
    // (inside: the lift's two yellow posts with their arms, a strip lamp, a bench and a red tool cabinet at the back)
    for (const s of [-1, 1]) { b(0xf2b51d, x + s * 1.45, .1, Z + .3, .26, 3.1, .34); b(0xc9922a, x + s * 1.05, .5, Z + .1, .8, .12, .16) } b(0xf2b51d, x, 3.2, Z + .3, 3.1, .14, .2)
    b(0x7a5a3a, x - .5, .9, B + .6, 1.9, .1, .7); for (const s of [-1.3, .3]) b(IRON, x + s, .1, B + .6, .08, .8, .6); b(0xc8322a, x + 1.05, .1, B + .55, .8, 1.15, .55); for (let i = 0; i < 4; i++) b(PALE, x + 1.05, .26 + i * .26, B + .84, .66, .04, .03)
    b(0x4a4f52, x - .4, 1.4, B + .24, 2, .95, .05); for (let i = 0; i < 6; i++) b(i % 2 ? PALE : 0xd98b2a, x - 1.2 + i * .32, 1.55, B + .29, .07, .3 + (i % 3) * .16, .04) }
  // the office in the east end: its door, a window with the blinds down, a bench outside
  doors('f', 8.4, F, { y: .06, w: 1.1, h: 2.1, frame: TRIM }); pane('f', 6.9, 1.1, F, 1.3, 1.2, { frame: TRIM, bars: 1, cross: false }); on('f', TRIM, 7.6, 2.55, F, 3.3, .12, .8); pane('r', Z + 1, 1.1, X1, 1.6, 1.2, { frame: TRIM }); door('r', Z - 1.6, X1, { y: .1, step: false })
  for (const x of [-10, -4, 2]) pane('b', x, 2.3, B, 1.8, .9, { frame: TRIM, bars: 2, cross: false }); spout('b', X0 + .4, B, H); spout('f', X0 + .3, F, H)
  // outside: tyres by the end wall, oil drums, the welder's bottles in their cage, plate leaning on the wall, a skip of scrap
  for (const [x, z, n] of [[10.4, -7.7, 5], [11.2, -7.5, 4], [10.8, -6.8, 3]]) for (let i = 0; i < n; i++) add(new THREE.TorusGeometry(.33, .14, 6, 12), 0x1d1f21, { x: x + (i % 2) * .05, y: .19 + i * .27, z, rx: Math.PI / 2 }); add(new THREE.TorusGeometry(.33, .14, 6, 12), 0x1d1f21, { x: 10.9, y: .5, z: -6.2, rx: -.3 })
  for (const [x, z, c] of [[X0 + .6, F + .5, 0x2f63a6], [X0 + 1.3, F + .45, 0xb5382d], [X0 + .95, F + 1.05, 0x2f63a6]]) { add(cyl(.29, .29, .9, 12), c, { x, y: .06, z }); for (const y of [.36, .64]) add(cyl(.31, .31, .04, 12), shade(c, .8), { x, y, z }) }
  for (const [x, c] of [[5.75, 0x2f7d4a], [6.05, 0xb5382d]]) { add(cyl(.12, .12, 1.25, 8), c, { x, y: .06, z: F + .3 }); add(cyl(.05, .05, .18, 6), PALE, { x, y: 1.3, z: F + .3 }) }
  const sx = 11.4, sz = -3.4; b(0x3f6b45, sx, .1, sz, 1.9, .12, 1.5); for (const s of [-1, 1]) { b(0x3f6b45, sx, .1, sz + s * .75, 2.3, 1, .08); add(box(.08, 1.05, 1.5), 0x3f6b45, { x: sx + s * 1.05, y: .1, z: sz, rz: -s * .18 }) } for (const [u, v, c, r] of [[-.4, .1, 0x8a8f92, .5], [.3, -.2, 0xa8322a, -.4], [0, .3, 0x9a6b4a, .9], [.6, .2, 0x3f5c7a, .3]]) b(c, sx + u, .7, sz + v, .9, .08, .6, { rx: r, rz: r * .7 })
  for (let i = 0; i < 3; i++) add(box(1.7, 1.2, .04), [0x9aa5a8, 0x87939a, 0xb06a42][i], { x: X0 - .12 - i * .06, y: .06, z: -5.4 + i * .3, ry: Math.PI / 2, rz: 0, rx: 0 })
  bin(X0 - .5, -8, 0x3f6b45, 0)
  const g = K.done(), lamps = mesh(merge(DOORS.map(x => part(box(2.4, .1, .18), 0xfff4cf, { x, y: H - .4, z: Z - 1 }))), MAT.lamp, { shadow: false }); g.add(lamps)
  // the sign on its frame along the roof
  { const P = [-5, -1.5, 2].map(x => part(box(.1, 1.2, .1), IRON, { x, y: H + .1, z: F - .15 })); g.add(mesh(merge([...P, part(box(9.4, 1.5, .12), 0x24486b, { x: -1.5, y: H + .55, z: F - .06 })]))) }
  sign(g, 'HAX BIL & PLÅT', -1.5, H + 1.3, F + .02, 9, 1.2, { w: 512, h: 72, bg: '#2f5f8f', fg: '#f4f1ea', font: '800 50px Rubik, sans-serif' })
  return g
}

// What Snigel's station (world/sites.js snigel, in whose frame this is: U how high its asphalt lies) has round its pumps and shop: the pumps on their islands (X, zs),
// the canopy's lamps and feet, the plant on the shop's roof (sx, sz), and where the map has room for them (more: the grill's place,
// land.js SNIGEL_GRILL) the grill built on to its front end and the car wash
export function snigelStation({ U, X, zs, posts, sx, sz, sw, more }) {
  const g = new THREE.Group(), K = kit(), S = storeKit(K), { add, b, on, pane, clad, roof, unit, pipe, roller, door, spout, glassFront, doors, bin } = S, Y = 0xffd21f, R = 0xe1251b, PLATE = 0x4a4f54, lamps = []
  // the pumps: a dark cabinet in a red frame with its yellow head, a screen, three nozzles in their holsters and the hoses, on each side
  for (const z of zs) {
    b(Y, X, .02, z, 6.5, .2, 1.4); for (const s of [-1, 1]) { b(0xf1efe8, X + s * 3, .3, z, .22, 1.1, .22); add(cyl(.09, .09, 1, 8), Y, { x: X + s * 3.5, y: 0, z }) } b(0x4d5a62, X, .3, z, .5, .95, .5); b(0x3f8f4a, X, 1.25, z, .56, .08, .56); b(PALE, X + .5, .3, z, .3, .6, .3)
    for (const u of [-1.7, 1.7]) { const x = X + u; b(R, x, .3, z, .95, 1.75, .7); b(0x23282c, x, .42, z, .78, 1.5, .78); b(Y, x, 2.05, z, 1.08, .34, .84); for (const s of [-1, 1]) { b(0x9fd3ea, x, 1.42, z + s * .4, .5, .3, .04); for (let i = 0; i < 3; i++) { b([0x3f8f4a, 0x1d1f21, Y][i], x - .24 + i * .24, .95, z + s * .43, .12, .3, .1); add(cyl(.025, .025, .8, 5), 0x15181a, { x: x - .24 + i * .24, y: .5, z: z + s * .47 }) } } }
  }
  // the canopy: the posts' feet and collars, a frame and lamps under it, gutters round its top
  for (const [x, z] of posts) { b(0xb9b6ad, x + X, .02, z, .9, .7, .9); b(Y, x + X, .72, z, .56, .3, .56); b(R, x + X, 4.4, z, .62, .5, .62) } b(0xd8d8d2, X, 4.94, 3, 16, .08, 10); for (const x of [-6, -2, 2, 6]) for (const z of [0, 3, 6]) lamps.push(part(box(1.3, .07, .7), 0xfff4cf, { x: X + x, y: 4.89, z })); b(0x7c8286, X, 5.7, 3, 16.6, .06, 10.6); for (const x of [-5, 5]) { b(STEEL, X + x, 5.72, 3, 1.2, .5, 1.2); pipe(X + x, 6, 5.6, .5, .14) }
  // the shop: plant on its roof, a back door, the gas bottles' cage, ice, and firewood by the window
  const top = 5 + U, fx = sx + sw / 2; unit(sx - .8, top, sz - 2.6, 1.8, 1.4, .8); unit(sx - .8, top, sz + 1.4, 1.5, 1.3, .7); pipe(sx + 1.2, top, sz - 3.8, .8); pipe(sx + 1.2, top, sz + 3.6, 1.1)
  { const x = fx + .5, z = sz - 3.6; b(IRON, x, U, z, .7, .08, 1.7); for (const s of [-1, 1]) for (const v of [-.8, 0, .8]) b(IRON, x + s * .33, U, z + v, .05, 1.5, .05); b(IRON, x, U + 1.5, z, .74, .06, 1.7); for (let i = 0; i < 4; i++) add(cyl(.15, .15, .55, 8), i % 2 ? 0x3f8f4a : 0xe8e8e2, { x, y: U + .1, z: z - .6 + i * .4 }); for (let i = 0; i < 4; i++) add(cyl(.15, .15, .55, 8), i % 2 ? 0xe8e8e2 : 0x3f8f4a, { x, y: U + .8, z: z - .6 + i * .4 }) } b(0xdff0f7, fx + .45, U, sz - 1.9, .7, 1.3, 1.1); b(0x2f7fc8, fx + .45, U + 1.3, sz - 1.9, .74, .12, 1.14)
  if (more) {
    // the grill, its long side to the street: dark plate under the red band, panes all along it, tables and parasols by its
    // east end (x, z its middle, E, F and B its east, front and back faces)
    {
      const { c: [gx, gz], size: [gw, gd], TABLES } = more, x = sx + gx, z = sz + gz, E = x + gw / 2, L = x - gw / 2, F = z + gd / 2, B = z - gd / 2, h = 3.9
      b(GRANITE, x, U - 1.2, z, gw + .1, 1.35, gd + .1); clad(PLATE, x, z, gw, gd, h, { y0: U, step: .7, plinth: false }); roof(x, z, gw, gd, h + U, { trim: R })
      for (const [s, l, at, a] of [['f', gw, F, x], ['r', gd, E, z], ['l', gd, L, z]]) { on(s, R, a, h + U - .85, at, l + .2, .75, .12); on(s, Y, a, h + U - .98, at, l + .2, .13, .16) }
      glassFront('f', x - 4, x - .9, U + .5, F, 2.1); glassFront('f', x + .9, x + 4, U + .5, F, 2.1); doors('f', x, F, { y: U, w: 1.5, h: 2.4, frame: R }); glassFront('r', z - 1.6, z + 1.6, U + .5, E, 2.1)
      // (its back door and bin in the corner behind the shop)
      door('b', L + 1, B, { y: U, step: false }); bin(L + 2.6, B - .6, 0x3f6b45, U); spout('l', B + .3, L, h); unit(x + 2.4, h + U, z + .2, 1.7, 1.3, .8); pipe(x - 2.4, h + U, z - .6, 1.6, .24)
      for (const [i, [u, v]] of TABLES.entries()) { const tx = x + u, tz = z + v; add(cyl(.5, .5, .06, 12), 0xd9b077, { x: tx, y: U + .74, z: tz }); add(cyl(.05, .05, 2.2, 6), IRON, { x: tx, y: U, z: tz }); add(new THREE.ConeGeometry(1.1, .5, 8), i ? Y : R, { x: tx, y: U + 2.35, z: tz }); for (const s of [-1, 1]) { b(0xa87a4a, tx, U + .4, tz + s * .95, 1, .07, .32); for (const e of [-.4, .4]) b(IRON, tx + e, U, tz + s * .95, .06, .4, .28) } }
      sign(g, 'GRILL', x, U + h - .46, F + .15, 2.6, .62, { w: 256, h: 60, bg: '#e1251b', fg: '#ffd21f', font: '900 48px Rubik, sans-serif' })
    }
    // the car wash: a hall one drives through from east to west, its glass doors at either end, brushes behind the panes
    const wx = -5.4, wz = -8, H = 4, F = wz + 2.7, B = wz - 2.7, BLUE = 0x2f7fc8; b(GRANITE, wx, U - 1.2, wz, 13.1, 1.3, 5.5); for (const z of [B + .1, F - .1]) b(0xf1efe8, wx, U, z, 13, z > wz ? .9 : H, .2); b(0xf1efe8, wx, U + 2.9, F - .1, 13, H - 2.9, .2); b(0x9aa0a3, wx, U + .02, wz, 12.8, .05, 5.2); b(0xf1efe8, wx, U + H - .15, wz, 12.9, .15, 5.3); roof(wx, wz, 13, 5.4, H + U, { trim: Y })
    for (const [s, l, at, a] of [['f', 13, F, wx], ['b', 13, B, wx], ['r', 5.4, wx + 6.5, wz], ['l', 5.4, wx - 6.5, wz]]) on(s, R, a, U + H - .5, at, l + .2, .16, .1)
    for (let i = 0; i < 7; i++) { const u = wx - 6.5 + (i + .5) * 13 / 7; pane('f', u, U + .95, F - .02, 13 / 7 - .24, 1.9, { frame: PALE, bars: 0, cross: false }) } for (const s of [-1, 1]) { b(0xf1efe8, wx + s * 6.4, U + 3.1, wz, .2, H - 3.1, 5.4); for (const z of [-1, 1]) b(0xf1efe8, wx + s * 6.4, U, wz + z * 2.3, .2, 3.1, .8); on(s > 0 ? 'r' : 'l', BLUE, wz, U + 3.05, wx + s * 6.5, 4.4, .3, .14); for (const z of [-1, 1]) add(cyl(.1, .1, .9, 8), Y, { x: wx + s * 7, y: 0, z: wz + z * 2.1 }) }
    roller('l', wz, wx - 6.45, 3.6, 2.95, { y: U, color: 0xd5d9da, panes: true }); for (const [u, c] of [[-3, BLUE], [.4, R], [3.4, BLUE]]) { for (const z of [-1.5, 1.5]) { add(cyl(.42, .42, 2.3, 10), c, { x: wx + u, y: U + .1, z: wz + z }); for (let i = 0; i < 4; i++) add(cyl(.5, .5, .12, 10), S.shade(c, .8), { x: wx + u, y: U + .3 + i * .55, z: wz + z }) } add(cyl(.36, .36, 3.4, 10), c, { x: wx + u, y: U + 2.7, z: wz + 1.7, rx: -Math.PI / 2 }); b(STEEL, wx + u, U + 3.05, wz, .2, .2, 4.6) }
    door('b', wx - 4, B, { y: U, step: false }); door('b', wx + 2, B, { y: U, step: false }); unit(wx + 3.4, H + U, wz - .8, 1.8, 1.4, .8); pipe(wx - 3, H + U, wz - 1); for (const u of [1.4, 2.6]) { b(BLUE, wx + 6.5 + u * .6, U, F + .7, .6, 1.5, .5); b(Y, wx + 6.5 + u * .6, U + 1.5, F + .7, .66, .14, .56) }
    sign(g, 'BILTVÄTT', wx, U + H + .12, F + .2, 5, .8, { w: 384, h: 60, bg: '#2f7fc8', fg: '#ffffff', font: '800 46px Rubik, sans-serif' })
  }
  g.add(K.done(), mesh(merge(lamps), MAT.lamp, { shadow: false }))
  return g
}
