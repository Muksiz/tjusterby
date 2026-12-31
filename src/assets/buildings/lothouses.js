// The houses on the towns' lots (citymodels.js lot), in storekit.js's plate, brick and glass: shopHouse, marketHouse (the big stores), workHouse and officeHouse. o: { x,
// z the middle, w × d, h high, col the firm's colour, seed, T: how high the asphalt's top is }, the front towards +z
import * as THREE from 'three/webgpu'
import { box, cyl, gable } from '../../world/kit.js'
import { STEEL, IRON, DARK, PALE } from './storekit.js'

const WHITE = 0xf4f0e4, BRICK = 0x9c4a38, WOOD = 0xa87a4a
const pick = (list, n) => list[Math.abs(Math.floor(n)) % list.length]
// brick: smooth walls with a darker course every floor or so
function brick(S, color, { x, z, w, d, h }) {
  S.b(color, x, 0, z, w, h, d); S.b(0x8b8880, x, -2.5, z, w + .16, 2.95, d + .16)
  for (let y = 1.3; y < h - .3; y += .85) for (const [s, l, at, a] of [['f', w, z + d / 2, x], ['b', w, z - d / 2, x], ['r', d, x + w / 2, z], ['l', d, x - w / 2, z]]) S.on(s, S.shade(color, .86), a, y, at, l, .07, .03)
}
const around = (S, { x, z, w, d }, color, y, h, t, grow = .14) => { for (const [s, l, at, a] of [['f', w, z + d / 2, x], ['b', w, z - d / 2, x], ['r', d, x + w / 2, z], ['l', d, x - w / 2, z]]) S.on(s, color, a, y, at, l + grow * 2, h, t) }
const tyres = (S, x, z, T, n) => { for (let i = 0; i < n; i++) S.add(new THREE.TorusGeometry(.31, .13, 6, 12), 0x1d1f21, { x: x + (i % 2) * .04, y: T + .13 + i * .26, z, rx: Math.PI / 2 }) }
const pallet = (S, x, z, T, c, n = 3) => { S.b(WOOD, x, T, z, 1.15, .15, .95); for (let r = 0; r < n; r++) for (const s of [-1, 1]) S.b(S.shade(c, 1 - r * .05), x + s * .28, T + .15 + r * .24, z, .52, .21, .86) }
const planter = (S, x, z, T) => { S.b(0x8d8a82, x, T, z, .9, .5, .6); S.add(new THREE.IcosahedronGeometry(.46, 1), 0x4d8a3f, { x, y: T + .74, z, sy: .8 }) }
// a freight container, ribbed, its doors towards +z
export function container(S, x, z, T, color, l = 3.6) {
  const { b, shade } = S; b(color, x, T, z, 1.7, 1.8, l); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b(shade(color, .86), x + s * .86, T + .12, z - l / 2 + .25 + i * (l - .5) / 8, .06, 1.56, .14); b(shade(color, .8), x, T + 1.74, z, 1.76, .1, l + .06); b(shade(color, .8), x, T, z, 1.76, .1, l + .06)
  for (const s of [-1, 1]) { b(shade(color, 1.08), x + s * .41, T + .12, z + l / 2, .78, 1.6, .06); for (const u of [.2, .58]) b(PALE, x + s * u, T + .12, z + l / 2 + .05, .04, 1.6, .05) }
}

export function shopHouse(S, o) {
  const { x, z, w, d, h, col, seed, sign = '', T = .2 } = o, { b, clad, roof, unit, pipe, door, roller, meters, spout, bin, pane, glassFront, doors } = S, F = z + d / 2, B = z - d / 2, L = x - w / 2, R = x + w / 2, look = seed % 3, t = 1.25
  const wall = [0xe4ded0, 0xd3d6d6, 0xb0614a][look]
  if (look === 2) brick(S, wall, o); else clad(wall, x, z, w, d, h, { step: look ? .8 : 1.6 })
  roof(x, z, w, d, h, { trim: col, lights: w > 14 ? 3 : 1 }); around(S, o, col, h - t + .1, t, .16); around(S, o, WHITE, h - t - .02, .13, .2)
  // the glass front, the doors in the middle, and a roof over them all along
  const e = 1.3, y = .55, g = h - t - .95; doors('f', x, F, { y: T, w: 1.9, h: Math.min(2.3, g + .3) }); glassFront('f', L + .5, x - e, y, F, g - .1); glassFront('f', x + e, R - .5, y, F, g - .1)
  b(DARK, x, h - t - .26, F + .65, w - .6, .14, 1.3); b(col, x, h - t - .26, F + 1.3, w - .6, .16, .06); for (const s of [-1, 1]) S.add(cyl(.05, .05, h - t - .3, 6), PALE, { x: x + s * (w / 2 - .6), y: 0, z: F + 1.15 })
  for (const s of 'lr') for (const u of [-.22, .22]) if ((seed + (s === 'l' ? 0 : 1)) % 2) pane(s, z + u * d, 1.2, s === 'l' ? L : R, 1.3, 1.2, { frame: DARK, cross: false })
  // what they put out for you to fall over
  const u1 = L + 1.3, u2 = R - 1.3
  if (/DÄCK|BIL/.test(sign)) { tyres(S, u1, F + .7, T, 5); tyres(S, u1 + .75, F + .7, T, 4); tyres(S, u2, F + .7, T, 5) } else if (/BYGG|GOLV|KAKEL|RÖR|SKRUV|TRÄ|VERKTYG/.test(sign)) { pallet(S, u1, F + .75, T, 0xe8e2d2); pallet(S, u2, F + .75, T, 0xb8a58c, 2); if (w > 14) for (let i = 0; i < 6; i++) b([0xd9b077, 0xcfa267][i % 2], u1 + 2.2, T + (i >> 1) * .24, F + .5 + (i % 2) * .3, 1.9, .2, .26) } else { planter(S, u1, F + .7, T); planter(S, u2, F + .7, T); b(IRON, x + e + .7, T + .4, F + .7, .06, .5, .06); b(col, x + e + .7, T, F + .75, .6, .9, .08, { rx: -.16 }) }
  // the back and the roof
  unit(x + w * .22, h, z - d * .16, Math.min(2.4, w * .2), 1.5, .9); pipe(x - w * .28, h, z - d * .2); if (w > 12) pipe(x - w * .28 + .8, h, z - d * .2, .7)
  if (w > 8.5) roller('b', x + w * .2, B, 2.4, Math.min(2.6, h - t - .5), { y: T }); door('b', x - w * .22, B); meters('b', x - w * .22 - 1.9, B); spout('b', R - .4, B, h - .4); bin(L + .6, B - .15 - .4, pick([0x3f6b45, 0x2f63a6], seed), T)
}

export function marketHouse(S, o) {
  const { x, z, w, d, h, col, T = .2 } = o, { b, on, clad, roof, unit, pipe, door, roller, meters, spout, bin, pane, glassFront, doors, add } = S, F = z + d / 2, B = z - d / 2, L = x - w / 2, R = x + w / 2, t = 1.9
  clad(0xe4e2d8, x, z, w, d, h, { step: 1 }); roof(x, z, w, d, h, { trim: col, lights: 6 }); around(S, o, col, h - t + .1, t, .2); around(S, o, WHITE, h - t - .06, .16, .24)
  // the entrance: a tower of glass in the store's colour, sliding doors, a canopy
  b(col, x, 0, F + .35, 8, h + 1.3, .9); b(WHITE, x, h + 1.3, F + .35, 8.3, .18, 1.2); doors('f', x, F + .8, { y: T, w: 2.6, h: 2.5, frame: DARK }); for (const s of [-1, 1]) glassFront('f', x + s * 1.95 - .5, x + s * 1.95 + .5, T + .2, F + .8, 2.4, { bay: 1 }); b(DARK, x, 3.05, F + 1.5, 6.2, .18, 1.9); for (const s of [-1, 1]) add(cyl(.07, .07, 3, 8), PALE, { x: x + s * 2.9, y: .1, z: F + 2.25 })
  glassFront('f', L + .8, x - 4.4, .8, F, 2, { bay: 2 }); for (let i = 0; i < Math.floor((w / 2 - 5) / 2.1); i++) { const u = x + 5.2 + i * 2.1; on('f', PALE, u, .8, F, 1.7, 2, .08); on('f', pick([0xd9482f, 0x3f8f4a, 0xe0a01f, 0x2f63a6], i), u, 1.35, F, 1.5, 1.3, .11); on('f', WHITE, u, .95, F, 1.5, .3, .11) }
  // the trolleys, nose to tail under their roof, and the bottles' and papers' bins
  const q = L + 2.2; for (const u of [-1.4, 1.4]) b(PALE, q + u, T, F + 1.3, .08, 1.9, .08); b(col, q, T + 1.9, F + 1, 3.2, .12, 1.5); for (let i = 0; i < 6; i++) { const u = q - 1.1 + i * .4; b(STEEL, u, T + .4, F + 1, .34, .05, .7); for (const v of [-.35, .35]) b(STEEL, u, T + .4, F + 1 + v, .34, .4, .04); b(col, u, T + .9, F + 1.42, .38, .05, .05); b(DARK, u, T, F + 1, .08, .36, .44) }
  for (const [i, c] of [0x3f6b45, 0x2f63a6, 0xc9a52f].entries()) bin(R + .02 - 3.4 + i * .95, F + .75, c, T)
  // deliveries round the back: a dock with two doors, the cold store's works
  on('b', 0x9a9d9e, x + w * .18, 0, B, 7.4, 1, .5); for (const u of [-1.9, 1.9]) { roller('b', x + w * .18 + u, B, 2.6, 2.7, { y: .95 }); for (const v of [-1.55, 1.55]) on('b', DARK, x + w * .18 + u + v, .3, B, .22, .6, .62) } door('b', x - w * .12, B); meters('b', x - w * .12 - 2, B); spout('b', L + .4, B, h - .5); spout('b', R - .4, B, h - .5); for (const s of 'lr') { door(s, z - d * .2, s === 'l' ? L : R); pane(s, z + d * .15, 2, s === 'l' ? L : R, 1.8, .9, { frame: DARK, bars: 2, cross: false }) }
  unit(x - w * .3, h, z - d * .2, 3, 2, 1.3); unit(x + w * .2, h, z - d * .25, 2.6, 1.9); unit(x + w * .34, h, z + d * .1, 1.8, 1.5, .8); pipe(x - w * .08, h, z - d * .3, 1.4, .26); pipe(x - w * .08 + 1, h, z - d * .3)
}

// a hall for whoever rents it: plate under a low gable, plate behind a parapet with a glazed office corner, old brick with a saw-tooth roof
export function workHouse(S, o) {
  const { x, z, w, d, h, col, seed, T = .2, sign } = o, { b, on, clad, roof, unit, pipe, door, roller, meters, spout, pane, doors, glassFront, add, shade } = S, F = z + d / 2, B = z - d / 2, L = x - w / 2, R = x + w / 2, look = Math.floor(seed * 1.7) % 3
  const wall = o.wall ?? [pick([0xb8c0c4, 0x8fa3ad, 0xc9c3b2, 0x7f8f86], seed), pick([0xd3d6d6, 0xc9c3b2, 0x9fb0b8], seed), pick([BRICK, 0x8a4433, 0xb08a5a], seed)][look], tin = pick([0x5d666c, 0x7c858a, 0x49535a], seed + 1)
  if (look === 2) brick(S, wall, o); else clad(wall, x, z, w, d, h, { step: look ? .7 : 1 })
  if (look === 0) {
    const g = 1.15, a = Math.atan2(g, d / 2), l = Math.hypot(g, d / 2) + .25; add(gable(w + .1, d + .1, g), shade(wall, .97), { x, y: h, z })
    for (const s of [-1, 1]) { add(box(w + .5, .12, l), tin, { x, y: h + g / 2 - .02, z: z + s * (d / 4 + .06), rx: s * a }); const n = Math.round(w / 1.3); for (let i = 0; i <= n; i++) add(box(.07, .2, l), shade(tin, .85), { x: L + w * i / n, y: h + g / 2 - .02, z: z + s * (d / 4 + .06), rx: s * a }); for (let i = 0; i < Math.max(1, Math.floor(w / 4.5)); i++) S.glass.push(S.piece(box(1.1, .18, 1.6), 0xffffff, { x: L + w * (i + .5) / Math.max(1, Math.floor(w / 4.5)) + .3, y: h + g / 2, z: z + s * (d / 4 + .06), rx: s * a })); b(PALE, x, h - .14, z + s * (d / 2 + .2), w + .5, .14, .16) }
    b(shade(tin, .85), x, h + g - .02, z, w + .5, .12, .34); pipe(x - w * .3, h + g * .6, z - d * .18, 1); pipe(x + w * .25, h + g * .6, z - d * .18, .8, .26)
  } else if (look === 1) { roof(x, z, w, d, h, { trim: col, lights: w > 9 ? 3 : 2 }); unit(x + w * .2, h, z - d * .2, 1.8, 1.3, .8); pipe(x - w * .25, h, z - d * .2); around(S, o, col, h - .5, .34, .08, .06) } else {
    const n = Math.max(2, Math.round(w / 3.6)), s = w / n; b(DARK, x, h, z, w + .3, .16, d + .3)
    for (let i = 0; i < n; i++) { const u = L + s * i, g = new THREE.BufferGeometry(), y0 = h + .16, y1 = h + 1.5, za = z - d / 2, zb = z + d / 2; g.setAttribute('position', new THREE.Float32BufferAttribute([u, y0, zb, u + s, y0, zb, u, y1, zb, u, y0, za, u, y1, za, u + s, y0, za, u, y1, zb, u + s, y0, zb, u + s, y0, za, u, y1, zb, u + s, y0, za, u, y1, za, u, y0, za, u, y0, zb, u, y1, zb, u, y0, za, u, y1, zb, u, y1, za], 3)); g.computeVertexNormals(); add(g, i % 2 ? tin : shade(tin, 1.06)); S.glass.push(S.piece(box(.08, .85, d - .8), 0xffffff, { x: u - .03, y: y0 + .28, z })) }
    add(cyl(.42, .55, 5, 10), shade(wall, .92), { x: R - 1.1, y: h - .4, z: B + 1.1 }); add(cyl(.5, .5, .3, 10), DARK, { x: R - 1.1, y: h + 4.5, z: B + 1.1 })
  }
  // the doors: roller doors along the front, an office door and window at the end, a lamp over each
  const dw = 2.7, office = 2.6, n = Math.max(1, Math.floor((w - office - .6) / 3.7)), room = w - office, frame = look === 2 ? shade(wall, .75) : DARK
  for (let i = 0; i < n; i++) { const u = L + .3 + room * (i + .5) / n; roller('f', u, F, dw, 2.9, { y: T, color: pick([0xe4e2da, 0xd5d9da, col], seed + i * (seed % 2)), frame, panes: seed % 2 === 0 }); on('f', 0xf4f1d8, u, 3.35, F, .45, .16, .4); for (const s of [-1, 1]) add(cyl(.09, .09, .8, 8), 0xf2b51d, { x: u + s * (dw / 2 + .32), y: 0, z: F + .45 }) }
  const ox = R - office / 2 - .05; if (look === 1) { glassFront('f', ox - 1.1, ox - .15, T + .5, F, 1.8, { bay: 1 }); doors('f', ox + .55, F, { y: T, w: 1, h: 2.2 }) } else { door('f', ox + .5, F, { y: T, color: col, step: false }); pane('f', ox - .75, 1.1, F, .95, 1.1, { frame: look === 2 ? WHITE : DARK }) }
  if (!sign) on('f', col, x, h - .8, F, w * .5, .42, .08)
  // the sides and the back
  for (const s of 'lr') for (let i = 0; i < Math.max(1, Math.floor(d / 3)); i++) pane(s, z - d / 2 + d * (i + .5) / Math.max(1, Math.floor(d / 3)), look === 2 ? 1.2 : 2.4, s === 'l' ? L : R, look === 2 ? 1.2 : 1.5, look === 2 ? 1.7 : .7, { frame: look === 2 ? WHITE : DARK, bars: look === 2 ? 2 : 1, cross: look === 2 })
  door('b', x - w * .25, B); meters('b', x - w * .25 + 1.8, B); if (w > 8) roller('b', x + w * .24, B, 2.6, 2.7, { y: T }); spout('b', L + .3, B, h - .1); spout('f', L + .12, F, h - .1)
}

// offices: two floors in bands of glass and light panels, a stairwell all in glass over the way in
export function officeHouse(S, o) {
  const { x, z, w, d, col, seed, T = .2 } = o, { b, roof, unit, pipe, door, meters, spout, pane, doors, glassFront } = S, F = z + d / 2, B = z - d / 2, L = x - w / 2, R = x + w / 2, wall = pick([0xd8d0be, 0xc6ccd0, 0xb98a5a], seed), n = w > 14 ? 3 : 2, fl = 2.9, H = n * fl + .5
  b(0x8b8880, x, -2.5, z, w + .16, 2.95, d + .16); b(wall, x, .4, z, w, H - .4, d); roof(x, z, w, d, H, { trim: DARK }); unit(x + w * .2, H, z - d * .12, 2.6, 1.7, 1.1); pipe(x - w * .3, H, z - d * .2); pipe(x - w * .3 + .8, H, z - d * .2, .7)
  const e = w > 14 ? w * .2 : 0, ex = x - e, bay = 1.7
  for (let k = 0; k < n; k++) {
    const y = .5 + k * fl + .75; around(S, o, DARK, y - .12, 1.62, .05, -.25)
    const side = (s, a0, a1, at, skip) => { const m = Math.max(1, Math.round((a1 - a0) / bay)), q = (a1 - a0) / m; for (let i = 0; i < m; i++) { const u = a0 + q * (i + .5); if (skip && Math.abs(u - ex) < 1.6 + q / 2 - .2) continue; pane(s, u, y, at, q - .22, 1.38, { frame: DARK, bars: 0, cross: false }) } }
    side('f', L + .4, R - .4, F + .03, true); side('b', L + .4, R - .4, B - .03); side('r', B + .4, F - .4, R + .03); side('l', B + .4, F - .4, L - .03); if (k) around(S, o, S.shade(wall, .85), .5 + k * fl - .14, .16, .1, .08)
  }
  // the stairwell
  b(col, ex, 0, F + .35, 3.3, H + 1.1, .8); b(DARK, ex, H + 1.1, F + .3, 3.6, .16, 1.1); for (let k = 0; k < n; k++) if (k) glassFront('f', ex - 1.25, ex + 1.25, .5 + k * fl + .25, F + .75, fl - .6, { frame: DARK, bay: 1.25 }); doors('f', ex, F + .75, { y: T, w: 1.9, h: 2.3 }); b(PALE, ex, 2.75, F + 1.4, 3.6, .14, 1.5)
  planter(S, ex - 2.4, F + .8, T); planter(S, ex + 2.4, F + .8, T); door('b', x + w * .2, B); meters('b', x + w * .2 + 1.9, B); spout('b', L + .3, B, H - .4); spout('b', R - .3, B, H - .4)
  return H
}
