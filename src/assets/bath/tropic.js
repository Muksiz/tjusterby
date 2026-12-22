// The simhall's green things (issue #427): palms in pots, the winter garden's beds, flowers that hang from its roof, ferns
// among the stones. Leaves are the home's (home/pieces.js leaf), the far and the many by the thousand (Foliage).
import * as THREE from 'three/webgpu'
import { ITEMS, ROOMS } from '../../world/bathplan.js'
import { rng } from '../../world/geo.js'
import { Foliage, drum, leaf, piece, pipe, soft, turned } from '../home/pieces.js'
import { cut, fern, fig, monstera, set, snake } from '../home/greenery.js'

const DEEP = 0x2f6438, MID = 0x457f42, BRIGHT = 0x6da04c, LIME = 0x8fb858, STEM = 0x55743a, TRUNK = 0x8a7256, SOIL = 0x3b2a20
const _d = new THREE.Vector3()

// a feather of a palm leaf: a bent rib with leaflets down both sides
function frond(parts, L, r, x, y, z, a, len, lift, color, wide = 1) {
  const n = 26, pt = t => { const q = lift - t * 1.55; return [x + Math.cos(a) * len * (t - .2 * t * t) * Math.cos(lift * .45), y + len * (Math.sin(lift) * t - .62 * t * t), z + Math.sin(a) * len * (t - .2 * t * t) * Math.cos(lift * .45), q] }
  parts.push(piece(pipe([0, .33, .66, 1].map(t => pt(t).slice(0, 3)), .011 * len / 1.6, 10, 5), STEM, {}, 'leaf'))
  for (let i = 2; i < n; i++) for (const s of [-1, 1]) {
    const t = i / n, p = pt(t), l = len * .34 * Math.sin(Math.PI * (.12 + t * .84)) * r.range(.88, 1.1), b = a + s * (1.12 - t * .55)
    _d.set(Math.cos(b), -.16 - t * .34 + r.range(-.07, .07), Math.sin(b)).normalize()
    L.add(p[0], p[1], p[2], _d.x, _d.y, _d.z, l, l * .13 * wide, color, r.range(.8, 1.15), _d.x * .3, .9, _d.z * .3)
  }
}
export function palm(parts, L, x, y, z, h, r, n = 13, len = 1.9) {
  const bend = r.range(.1, .3) * h * .3, turn = r.range(0, 6.28), at = t => [x + Math.cos(turn) * bend * t * t, y + h * t, z + Math.sin(turn) * bend * t * t]
  parts.push(piece(pipe([0, .3, .6, .85, 1].map(at), .075, 20, 12), TRUNK, {}, 'bark'))
  const [cx, cy, cz] = at(1)
  for (let i = 0; i < h * 9; i++) { const p = at(i / h / 9); parts.push(piece(turned([[.074, 0], [.092 - .012 * i / h / 9, .03], [.074, .06]], 12), i % 2 ? 0x94795a : 0x7d654a, { x: p[0], y: p[1], z: p[2] }, 'bark')) }
  for (let i = 0; i < n; i++) { const k = i / n; frond(parts, L, r, cx, cy, cz, i * 2.4 + r.range(-.2, .2), len * r.range(.85, 1.1) * (1 - k * .25), .25 + k * .95, [DEEP, MID, MID, BRIGHT][Math.floor(k * 4)]) }
}
// clumps of broad banana leaves on a soft stem
function banana(parts, leaves, x, y, z, s, r) {
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + r.range(-.2, .2), k = i / 9, top = [x + Math.cos(a) * .16 * s, y + (.9 + k * .95) * s, z + Math.sin(a) * .16 * s]; parts.push(piece(pipe([[x, y, z], [x + Math.cos(a) * .05, y + .5 * s, z + Math.sin(a) * .05], top], .032 * s, 8, 7), 0x7fa056, {}, 'leaf')); set(leaves, cut('banana', () => leaf('oval', 1.35, .42, { fold: .22, droop: 1.15, seg: 14, wave: .05 })), [MID, BRIGHT, LIME][i % 3], top, a, .35 + k * .75, s * r.range(.8, 1.1), r.range(-.25, .25)) }
}
// a heap of leaves with flowers on it
function bush(L, x, y, z, s, r, color, flower, n = 240) {
  for (let i = 0; i < n; i++) { const u = r.range(-1, 1), a = r.range(0, 6.283), q = Math.sqrt(1 - u * u), nx = Math.cos(a) * q, ny = Math.abs(u), nz = Math.sin(a) * q, d = s * (.62 + .38 * r()), bloom = flower && ny > .15 && r() < .2, l = bloom ? .1 : r.range(.11, .19); _d.set(nx + r.range(-.5, .5), ny * .6 + r.range(-.2, .5), nz + r.range(-.5, .5)).normalize()
    if (bloom) for (let k = 0; k < 5; k++) { const b = k * 1.257; L.add(x + nx * d, y + ny * d * .85, z + nz * d, Math.cos(b) * .8 + nx * .4, .35, Math.sin(b) * .8 + nz * .4, .062, .06, flower, r.range(.9, 1.1), nx, ny, nz) } else L.add(x + nx * d * .92, y + ny * d * .82, z + nz * d * .92, _d.x, _d.y, _d.z, l, l * .55, color, .55 + .6 * ny * r.range(.8, 1.15), nx, ny, nz) }
}
// what hangs: a stem down from (x, y, z), leaves and blooms along it
function hang(L, x, y, z, len, r, color, flower) {
  let px = x, pz = z
  for (let t = 0; t < len; t += .055) { px += r.range(-.014, .014); pz += r.range(-.014, .014); const a = r.range(0, 6.283), c = Math.cos(a), s = Math.sin(a); L.add(px, y - t, pz, c * .8, -.5, s * .8, .12, .075, color, r.range(.7, 1.1), c * .5, .7, s * .5); if (flower && r() < .55) for (let k = 0; k < 4; k++) { const b = a + k * 1.57; L.add(px + c * .05, y - t - .03, pz + s * .05, Math.cos(b) * .8, -.2, Math.sin(b) * .8, .055, .055, flower, r.range(.9, 1.1), c, .4, s) } }
}
const PINK = 0xe87fae, WHITE = 0xfbf4ee, CORAL = 0xf2836a, LILAC = 0xb79ae0, GOLD = 0xf5c45c

export function plantUp(m, id, low = false) {
  const parts = [], leaves = [], L = new Foliage(), r = rng(id.length * 71 + id.charCodeAt(0)), few = low ? .55 : 1
  for (const it of ITEMS) if (it.room === id && (it.kind === 'pot' || it.kind === 'bed' || it.kind === 'fallrock')) {
    const y = it.y ?? ROOMS[id].y, { x, z } = it, s = it.s ?? 1, seed = Math.round(Math.abs(x * 7 + z * 3))
    if (it.kind === 'pot') {
      const kind = it.palm ? 'palm' : ['fig', 'monstera', 'snake', 'banana', 'monstera'][seed % 5]
      if (kind === 'fig') fig(parts, leaves, x, y, z, 1.25 * s, seed); else if (kind === 'monstera') monstera(parts, leaves, x, y, z, 1.35 * s, seed); else if (kind === 'snake') snake(parts, leaves, x, y, z, 1.5 * s, seed)
      else {
        const R = .34 * s, H = .52 * s; parts.push(piece(turned([[0, 0], [R * .62, 0], [R * .72, .02], [R, H * .7], [R * 1.02, H], [R * .92, H], [R * .88, H * .84], [0, H * .84]], 40), [0xefe9dc, 0xd9cdb8, 0x9cc3bd][seed % 3], { x, y, z }, 'plaster', { rough: .55 }), piece(drum(R * .88, R * .88, .01, 24), SOIL, { x, y: y + H * .85, z }, 'soil'))
        if (kind === 'palm') { const high = Math.min(ROOMS[id].h - 2.1, 2.6 * s); palm(parts, L, x, y + H * .8, z, high, r, 14, 1.45 * s); bush(L, x, y + H * .8, z, R * .85, r, MID, null, 90 * few) } else banana(parts, leaves, x, y + H * .8, z, .95 * s, r)
      }
    } else if (it.kind === 'fallrock') { for (let i = 0; i < 7; i++) { const a = i * 2.4; fern(parts, leaves, x + Math.cos(a) * 1.7, y + .15 + (i % 3) * .35, z + Math.sin(a) * 1.1, 1.9, i + 3, true) } bush(L, x - 1.3, y + .6, z - .4, .7, r, MID, WHITE, 180); bush(L, x + 1.5, y + .4, z - .3, .6, r, BRIGHT, PINK, 160) } else bed(m, parts, leaves, L, r, it, few)
  }
  if (id === 'vinter') {
    // the blossom that hangs from the iron over the paths, and climbs its walls
    for (let x = -46; x < -10; x += 1.05) for (const z of [-71.2, -85.4]) { const y = 5.7 + r.range(-.3, .3), f = [PINK, WHITE, LILAC, PINK][Math.floor((x + 50) / 6) % 4]; for (let k = 0; k < 5 * few; k++) hang(L, x + r.range(-.5, .5), y + r.range(0, .5), z + r.range(-.5, .5), r.range(.5, 1.9), r, k % 2 ? MID : BRIGHT, f) }
    for (const z of [-71.2, -85.4]) parts.push(piece(pipe([[-49, 6.1, z], [-28, 6.05, z], [-9, 6.1, z]], .03, 20, 8), 0xf4f1e6, {}, 'plain', { rough: .4 }))
    for (let i = 0; i < 26 * few; i++) hang(L, -49.7 + r.range(0, .3), 5.6 - r.range(0, .6), r.range(-90, -66), r.range(1.2, 3.6), r, MID, i % 3 ? PINK : WHITE)
  }
  if (id === 'hall') { // green over the balcony's edge and the terraces', where it drips into the lagoon
    for (let x = -33; x < -7; x += .55) if (x < -32.4 || x > -23.6) for (let k = 0; k < 2; k++) hang(L, x + r.range(-.2, .2), UPPER - .02, -5.98 + r.range(-.05, .08), r.range(.35, 1.5), r, k ? MID : BRIGHT, x % 3 < 1 ? WHITE : null)
    for (let x = -49.4; x < -38.6; x += .5) hang(L, x, 9, -48.55, r.range(.4, 1.9), r, BRIGHT, null)
  }
  for (const g of parts) m.take(g)
  for (const g of leaves) m.leaf(g)
  if (L.pos.length) m.leaf(L.geometry())
}
const UPPER = 4.8

function bed(m, parts, leaves, L, r, { x, z, w, d, k }, few) {
  const rim = { c: 0x8fc39a, s: 12, r: .14, v: .35, k: 'scale' }, h = .46, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2
  m.block([x0, x1, z0, z1], 0, h, rim, 'nsew'); for (const [a, b, c, e] of [[x0 - .04, x1 + .04, z0 - .04, z0 + .16], [x0 - .04, x1 + .04, z1 - .16, z1 + .04], [x0 - .04, x0 + .16, z0, z1], [x1 - .16, x1 + .04, z0, z1]]) parts.push(piece(soft(b - a, .06, e - c, .02), 0xf1ead9, { x: (a + b) / 2, y: h, z: (c + e) / 2 }, 'stone', { rough: .5 }))
  m.flat([[x0 + .1, z0 + .1], [x1 - .1, z0 + .1], [x1 - .1, z1 - .1], [x0 + .1, z1 - .1]], h - .03, { c: SOIL, surf: 'soil', r: 1 }, { ground: false })
  const spot = p => [x0 + .4 + r() * (w - .8), h - .04, z0 + .35 + r() * (d - .7) * (p ?? 1)], big = w * d
  // palms and bananas at the back, broad leaves between, flowers and ferns along the front
  const back = (k === 4 || k === 5) ? z0 + .8 : k === 3 ? null : z
  const talls = Math.max(1, Math.round(big / 11))
  for (let i = 0; i < talls; i++) { const u = (i + .5) / talls, px = w > d ? x0 + w * u : x0 + (k === 3 ? .8 : w * .55), pz = w > d ? back ?? z : z0 + d * u; if (i % 3 !== 1 && k !== 7 && k !== 8) palm(parts, L, px, h - .05, pz, r.range(2.1, 3.9) * (k < 2 ? .8 : 1), r, 13, r.range(1.5, 2.1)); else banana(parts, leaves, px, h - .05, pz, r.range(.95, 1.35), r) }
  for (let i = 0; i < big / 3.4 * few; i++) { const [a, b, c] = spot(); for (let j = 0; j < 9; j++) { const g = j * 2.4 + i, up = r.range(.3, .95), out = r.range(.12, .42), t = [a + Math.cos(g) * out, b + up, c + Math.sin(g) * out]; parts.push(piece(pipe([[a, b, c], [a + Math.cos(g) * out * .4, b + up * .65, c + Math.sin(g) * out * .4], t], .008, 6, 4), STEM, {}, 'leaf')); set(leaves, cut('monstera', () => leaf('heart', .36, .34, { cuts: 7, fold: .16, droop: .75 })), [DEEP, MID, 0x386f3d][j % 3], t, g, r.range(-.45, .15), r.range(.8, 1.35), r.range(-.3, .3)) } }
  for (let i = 0; i < big / 2.6 * few; i++) { const [a, b, c] = spot(); fern(parts, leaves, a, b - .1, c, r.range(1.4, 2.1), i, true) }
  for (let i = 0; i < big / 1.5; i++) { const [a, b, c] = spot(), f = [PINK, WHITE, CORAL, LILAC, GOLD, null][Math.floor(r() * 6)]; bush(L, a, b, c, r.range(.24, .46), r, [MID, BRIGHT, DEEP, LIME][i % 4], f, 130 * few) }
  // over the rim
  for (let i = 0; i < (w + d) * 2.2 * few; i++) { const side = r() < w / (w + d), a = side ? x0 + r() * w : r() < .5 ? x0 - .05 : x1 + .05, c = side ? r() < .5 ? z0 - .05 : z1 + .05 : z0 + r() * d; hang(L, a, h + .07, c, r.range(.12, .36), r, r() < .5 ? BRIGHT : LIME, r() < .3 ? WHITE : null) }
}
