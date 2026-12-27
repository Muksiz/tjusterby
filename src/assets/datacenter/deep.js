// The data center's two lowest levels and what is under them: the cathedral of fans, the village it remembers, the hall that
// isn't loaded, the hedges; the paperclips, the circuit board, the red corridor, the maze of glass; the white room. No three.js.
import { TAU, dice, doorframe, paint, shell } from '../../world/datacenter/dckit.js'
import { cells, frames, layMaze } from './upper.js'
import { G, signpost } from './things.js'

const STEEL = [0xaab0b4, 'steel'], DARK = [0x2b3035, 'steel'], BLACK = [0x14171a, 'plain'], WHITE = [0xe8eaeb, 'plain'], STONE = [0x8b8f98, 'stone']

export function kated(K, r, doors) {
  const [, , z0, z1] = r.box, H = r.h
  shell(K, r, { floor: paint(0x6a6f78, 'tile', { rough: .1 }), wall: { n: null, s: STONE, w: STONE, e: STONE }, ceil: null, doors }); frames(K, r, doors, STONE)
  // the end wall with the great fan for its rose window (r.fan turns)
  const R = 7.2, cy = 16
  const ring = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * TAU; return [Math.cos(a) * R, cy + Math.sin(a) * R] }), edge = (x, y) => { const dx = x, dy = y - cy, k = Math.min(Math.abs((dx > 0 ? 16 : -16) / (dx || 1e-6)), Math.abs((dy > 0 ? H - cy : -cy) / (dy || 1e-6))); return [dx * k, cy + dy * k] }
  for (let i = 0; i < 32; i++) { const [a, b] = [ring[i], ring[i + 1]], [c, d] = [edge(...a), edge(...b)], low = Math.min(c[1], d[1]) < .1 && Math.max(Math.abs(c[0]), Math.abs(d[0])) < 1.2; if (!low) K.quad([[a[0], a[1], z0], [b[0], b[1], z0], [d[0], d[1], z0], [c[0], c[1], z0]], [0, 0, 1], STONE) }
  K.quad([[-1.3, 2.3, z0], [1.3, 2.3, z0], [1.3, 9, z0], [-1.3, 9, z0]], [0, 0, 1], STONE); for (const s of [-1, 1]) K.quad([[s * .65, 0, z0 + .01], [s * 2.6, 0, z0 + .01], [s * 2.6, 2.6, z0 + .01], [s * .65, 2.6, z0 + .01]], [0, 0, 1], STONE)
  K.tube(Array.from({ length: 41 }, (_, i) => [Math.cos(i / 40 * TAU) * R, cy + Math.sin(i / 40 * TAU) * R, z0 + .2]), .4, STONE, 10); K.quad([[-9, cy - 9, z0 - 5], [9, cy - 9, z0 - 5], [9, cy + 9, z0 - 5], [-9, cy + 9, z0 - 5]], [0, 0, 1], G(0xbfe4ff, .8)); K.mark('fan', 0, cy, z0 - 1, { r: R })
  // the vault: ribs of cable ladder meeting overhead
  const arch = (z, w, y0, y1, x = 0) => Array.from({ length: 17 }, (_, i) => { const t = i / 16 * 2 - 1, u = 1 - Math.abs(t); return [x + t * w, y0 + (y1 - y0) * Math.sin(Math.acos(Math.min(1, 1 - u * .94)) ), z] })
  for (let z = z0; z < z1; z += 8) { const P = arch(0, 16, 17, H), a = P.map(p => [p[0], p[1], z]), b = P.map(p => [p[0], p[1], z + 8]); for (let i = 0; i < 16; i++) K.quad([a[i], a[i + 1], b[i + 1], b[i]], [-(a[i][0] + a[i + 1][0]) / 40, -.8, 0], [0x5c606a, 'stone']); K.tube(a, .28, [0x9aa0aa, 'stone'], 8); K.tube([a[0], ...P.slice(1, 16).map((p, i) => [p[0], p[1] - .1, z + (i + 1) / 16 * 8]), b[16]], .16, [0x9aa0aa, 'stone'], 6); K.tube([b[0], ...P.slice(1, 16).map((p, i) => [p[0], p[1] - .1, z + 8 - (i + 1) / 16 * 8]), a[16]], .16, [0x9aa0aa, 'stone'], 6) }
  // pillars of machines, sixteen metres of them, and aisles behind
  for (let z = z0 + 8; z < z1 - 3; z += 8) for (const s of [-1, 1]) { const x = s * 9; K.box(x, 0, z, 2.4, .5, 2.4, STONE); for (let n = 0; n < 7; n++) for (let q = 0; q < 4; q++) K.at(x, .5 + n * 2.2, z, q * Math.PI / 2, () => K.put('rack', 0, 0, .1, { solid: false, sx: .96 })); K.box(x, 15.9, z, 2.6, .6, 2.6, STONE); K.wall(x - 1.05, x + 1.05, z - 1.05, z + 1.05, 0, 16); for (const e of [-1, 1]) K.tube([[x, 16, z], [x + e * 2.5, 18.5, z], [x + e * 7, 22 - (e === s ? 5 : 0), z]], .2, [0x9aa0aa, 'stone'], 6); K.blob(x, 0, z, 4.6, undefined, .7) }
  // windows of light-emitting glass, and their light across the floor
  for (let z = z0 + 12, i = 0; z < z1; z += 8, i++) for (const s of [-1, 1]) { const g = `glas${(i + (s > 0 ? 1 : 0)) % 3 + 1}`, c = [0xff9a50, 0x59b8ff, 0x7fffb0][(i + (s > 0 ? 1 : 0)) % 3]; if (doors.some(d => d.side === (s < 0 ? 'w' : 'e') && Math.abs(d.at - z) < 2.4)) continue; K.card(s * 15.95, 8.5, z, 3.4, 9, -s * Math.PI / 2, g, { glow: .9 }); K.box(s * 15.9, 3.8, z, .3, .2, 4, STONE); K.lamp(s * 13.4, 8.5, z, c, 20, 15); K.shaft(s * 15.5, 9.5, z, -s * 11, -9, 1.5, 1.4, 2.5, c, .15); K.lamp(s * 11, .9, z + 1, c, 3, 6) }
  // benches in the nave with gaps to slip through, candles, banners of ribbon cable, the altar with its keyboard
  for (let z = z0 + 20, i = 0; z < z1 - 8; z += 2, i++) for (const s of [-1, 1]) if ((i * 3 + (s > 0 ? 1 : 0)) % 7) K.put('pew', s * 4.6, 0, z, { ry: Math.PI })
  for (let z = z0 + 16; z < z1 - 4; z += 16) for (const s of [-1, 1]) { K.at(s * 6.8, 11, z, 0, () => { for (let i = 0; i < 12; i++) K.box(-.55 + i * .1, 0, 0, .09, 7, .012, [[0xb8342a, 0xd9b84a, 0x3a6ea5, 0x2f7d52][i % 4], 'velvet']) }) }
  K.box(0, 0, z0 + 9, 12, .3, 7, STONE); K.floor(-6, 6, z0 + 5.5, z0 + 12.5, .3); K.box(0, .3, z0 + 9, 7, .3, 4.4, STONE); K.floor(-3.5, 3.5, z0 + 6.8, z0 + 11.2, .6); K.box(0, .6, z0 + 8.6, 3, 1, 1.1, [0xd9d6cd, 'terrazzo'], { solid: true }).box(0, 1.6, z0 + 8.6, 3.2, .03, 1.3, [0x7a1f2a, 'velvet']); K.put('keyboard', 0, 1.64, z0 + 8.9, { s: 1.6 }); K.put('monitor', 0, 1.63, z0 + 8.4, { s: 1.7 }); K.card(0, 2.14, z0 + 8.43, .92, .54, 0, 'gem', { glow: .95 })
  for (let i = 0; i < 44; i++) { const a = i * 2.4, q = 1 + (i % 11) * .24, x = Math.cos(a) * q * 1.4 + (i % 2 ? 3.9 : -3.9); K.put('candle', x, Math.abs(x) < 3.5 ? .6 : Math.abs(x) < 6 ? .3 : 0, z0 + 9 + Math.sin(a) * q * .7, { s: .7 + (i % 4) * .25 }) } for (const s of [-1, 1]) { K.lamp(s * 4, 1.6, z0 + 10, 0x7fd0ff, 6, 9); K.halo(s * 4, 1, z0 + 9.6, 4, 0x7fd0ff, .22) } K.lamp(0, 2.4, z0 + 10, 0x9ff0ff, 4, 8)
  // an organ of air ducts over the way in
  for (let i = -9; i <= 9; i++) if (Math.abs(i) > 2) { const h = 9 + Math.abs(i) * .7; K.cyl(i * 1.2, 7, z1 - .9, .48, h, [0xb9c4c8, 'steel'], { n: 12 }).box(i * 1.2, 7.7, z1 - 1.36, .5, .3, .1, BLACK) } K.box(0, 6.4, z1 - 1.2, 25, .6, 2.2, STONE)
  K.lamp(0, cy, z0 + 3, 0xcfeaff, 90, 46); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; K.shaft(Math.cos(a) * 4, cy + Math.sin(a) * 4, z0 + .5, Math.cos(a) * 3, -cy - Math.sin(a) * 4, 34 + i * 3, .7, 2.6, 0xcfeaff, .15) }
  K.spot('altare', 0, .6, z0 + 10.6, 1.8, 'Skriv något', { title: 'Altaret', text: 'Du skriver ett ord. Fläkten stannar ett helt varv.' })
}

// a village by something that has read about one
export function by(K, r, doors) {
  const [x0, x1, z0, z1] = r.box, rnd = dice(67), sky = paint(0xffffff, 'plain', { glow: .3 }), hill = (x, z) => { const e = Math.max(0, Math.hypot(x - 78, z + 20) - 9); return Math.max(0, 1.7 - e * .14) }
  shell(K, r, { floor: null, wall: null, ceil: null, doors }); frames(K, r, doors, WHITE); r.ground = hill; K.mark('sky', 58, r.h, 0)
  K.land(x0, x1, z0, z1, 1, hill, [0x6f9a4a, 'grass'])
  for (const [a, b, n] of [[[x0, z0], [x1, z0], [0, 0, 1]], [[x1, z1], [x0, z1], [0, 0, -1]], [[x0, z1], [x0, z0], [1, 0, 0]], [[x1, z0], [x1, z1], [-1, 0, 0]]]) { const d = doors.find(q => q.side === (n[2] > 0 ? 'n' : n[2] < 0 ? 's' : n[0] > 0 ? 'w' : 'e')), y = d ? 3.2 : 0; K.quad([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], 15, b[1]], [a[0], 15, a[1]]], n, sky, 'panorama'); K.quad([[a[0], 15, a[1]], [b[0], 15, b[1]], [b[0], 20, b[1]], [a[0], 20, a[1]]], n, paint(0xffb36b, 'plain', { glow: .3 })); if (d) { const f = n[2] ? (q => [q, z0]) : (q => [x0, q]), [lo, hi] = n[2] ? [x0, x1] : [z0, z1]; for (const [p, q] of [[lo, d.at - d.w / 2], [d.at + d.w / 2, hi]]) { const A = f(p), B = f(q); K.quad([[A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], 3.2, B[1]], [A[0], 3.2, A[1]]], n, [0x5c7a3c, 'leaf']) } if (d.h < 3.2) { const A = f(d.at - d.w / 2), B = f(d.at + d.w / 2); K.quad([[A[0], d.h, A[1]], [B[0], d.h, B[1]], [B[0], 3.2, B[1]], [A[0], 3.2, A[1]]], n, [0x5c7a3c, 'leaf']) } } }
  // the roads: one that goes round, one that stops
  const road = P => { for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = Math.hypot(c - a, d - b), u = (d - b) / l * 2, v = -(c - a) / l * 2, n = Math.ceil(l / 1.5); for (let k = 0; k < n; k++) { const s = k / n, t = (k + 1) / n, q = (m, e) => { const x = a + (c - a) * m + u * e, z = b + (d - b) * m + v * e; return [x, hill(x, z) + .02, z] }; K.quad([q(s, 1), q(t, 1), q(t, -1), q(s, -1)], [0, 1, 0], [0x8d8577, 'gravel']) } } }
  road([[18, 0], [40, 0], [48, -6], [58, -6], [66, 2], [66, 16], [56, 24], [38, 24], [32, 14], [34, 2]]); road([[43.5, -38], [44, -20], [48, -6]]); road([[66, 2], [84, 0], [90, 14]]); road([[58, -6], [70, -14], [78, -18]])
  // houses: every one a little wrong. o: colour, doors and windows by the picture, which way the roof is
  const RED = [0x9c3527, 'boards'], CORNER = [0xf2eee2, 'plain'], ROOF = [0x4a4240, 'boards']
  const house = (x, z, ry, { w = 8, d = 6.4, h = 3.2, c = RED, door = 'door1', s = 1, flip = false, wins = 3, stack = 1 } = {}) => { K.at(x, hill(x, z), z, { ry, s }, () => {
    const b = flip ? 2.2 : 0; if (flip) { K.plate([[-w / 2 - .4, 2.2], [w / 2 + .4, 2.2], [.0, 0]], -d / 2 - .3, d + .6, ROOF) }
    K.box(0, b, 0, w, h, d, c, { solid: true }); if (flip) K.wall(-w / 4, w / 4, -d / 2, d / 2, 0, b); K.box(0, b, 0, w + .1, .3, d + .1, [0x7d7a72, 'stone']); for (const e of [-1, 1]) for (const f of [-1, 1]) K.box(e * w / 2, b, f * d / 2, .2, h, .2, CORNER)
    if (!flip) { const g = w / 2 + .45, t = h + 2.5; K.at(0, 0, 0, Math.PI / 2, () => { K.plate([[-d / 2, h], [d / 2, h], [0, t - .1]], -w / 2, w, c) }); for (const e of [-1, 1]) K.quad([[-g, h - .25, e * (d / 2 + .45)], [g, h - .25, e * (d / 2 + .45)], [g, t, 0], [-g, t, 0]], [0, .8, e * .6], ROOF).quad([[-g, h - .29, e * (d / 2 + .45)], [g, h - .29, e * (d / 2 + .45)], [g, t - .04, 0], [-g, t - .04, 0]], [0, -.8, -e * .6], CORNER); const q = d / 2 + .45; K.step(-g, g, -q, q, h - .25, t, { along: 'x', fall: [[0, 0], [q, t - h + .25]] }) } else K.box(0, b + h, 0, w + .6, .2, d + .6, ROOF).step(-w / 2 - .3, w / 2 + .3, -d / 2 - .3, d / 2 + .3, b + h, b + h + .2)
    for (let q = 0; q < stack; q++) { const x = -w * .22 + q * .8, y = flip ? b + h : h + 1.1; K.box(x, y, .7, .6, 2.4, .6, [0x8d5a48, 'brick']).step(x - .3, x + .3, .4, 1, y, y + 2.4) }
    // (the door is a picture of a door)
    const y = b + 1.12; K.card(0, y, d / 2 + .012, 1.05, 2.1, 0, door); if (!flip) K.box(0, 0, d / 2 + .6, 1.6, .2, 1.1, [0x8d8577, 'stone'])
    for (let i = 0; i < wins; i++) { const u = -w / 2 + 1 + i * (w - 2) / Math.max(1, wins - 1); if (Math.abs(u) < .9) continue; const a = `win${1 + (i + Math.round(Math.abs(x))) % 3}`; K.card(u, b + 1.75 + (i === 2 ? .35 : 0), d / 2 + .014, .95, 1.1, i === 1 ? .0 : 0, a, { glow: a === 'win2' ? 0 : .8 }); if (a !== 'win2') K.lamp(u, b + 1.7, d / 2 + 1.1, 0xffc070, 2.2, 5) }
    for (const e of [-1, 1]) K.card(e * (w / 2 + .014), b + 1.8, 0, .95, 1.1, e * Math.PI / 2, 'win3', { glow: .8 })
  }); K.blob(x, hill(x, z) + .02, z, w * s * 1.5, undefined, .5) }
  house(29, -9, 0); house(29, 9.5, Math.PI, { door: 'door3', c: [0xd9b45a, 'boards'] }); house(39, -14, .2, { flip: true, door: 'door2' }); house(54, -15.5, 0, { wins: 5, w: 11, door: 'door2', c: [0xe6e0cc, 'boards'] }); house(41, 14.5, -.4, { s: .5, door: 'door1' }); house(57.5, 10, Math.PI / 2, { stack: 4 }); house(74, 10, -Math.PI / 2, { door: 'door3', c: [0x7d95a0, 'boards'] }); house(74, 25, Math.PI, { flip: true }); house(48, 31.5, Math.PI, { door: 'door2', w: 10 }); house(28, 28, 2.4); house(28, 28.4, 2.7, { c: [0x7a2a20, 'boards'] }); house(89, 26, -2.2, { h: 7, wins: 4 }); house(68, -28, .5, { s: .7, stack: 2 })
  // the church, its clock with thirteen hours
  K.at(78, hill(78, -20), -20, 0, () => { K.box(0, 0, -5, 7, 6, 11, WHITE, { solid: true }); K.at(0, 0, 0, 0, () => K.plate([[-3.9, 5.8], [3.9, 5.8], [0, 10]], -10.8, 11.5, ROOF)); K.box(0, 0, 2.6, 4, 12, 4, WHITE, { solid: true }).lathe(0, 12, 2.6, [[2.9, 0], [2.1, 1], [1.1, 1.4], [.9, 4], [0, 6.4]], [0x5a7a68, 'plain'], 8).box(0, 18, 2.6, .1, 1.2, .1, [0xd8b25a, 'steel']).box(0, 18.3, 2.6, .1, .1, .7, [0xd8b25a, 'steel']); for (const s of [0, 1, 2, 3]) K.at(0, 9.6, 2.6, s * Math.PI / 2, () => K.disc(0, 0, 2.03, 1.1, 0, 'clock13', { glow: .35 })); K.card(0, 1.3, 4.62, 1.5, 2.6, 0, 'door3').card(0, 5.4, 4.62, 1.6, 1.6, 0, 'kyrka', { glow: .8 }); K.spot('kyrka', 0, 0, 6.6, 2, 'Knacka', { title: 'Dörren', text: 'Knogarna möter slät färg. Dörren är målad på väggen.' }) })
  // the shop, the sausage stand, the bus that never comes, the sign
  K.at(40, 0, 33.4, 0, () => K.card(8, 3.6, -5.1, 4.6, 1, Math.PI, 'butik')); K.at(60, 0, -1.8, -.5, () => { K.box(0, 0, 0, 2.6, 2.4, 2, [0xf7c52b, 'panel'], { solid: true }).box(0, 1, 1.02, 2, .9, .04, BLACK).box(0, 2.4, .5, 3, .08, 3, [0xc13030, 'plain']).step(-1.5, 1.5, -1, 2, 2.4, 2.48).card(0, 3.2, 1.2, 1.7, 1.35, 0, 'korv', { glow: .5 }); for (let i = 0; i < 9; i++) K.tube([[-.9 + i * .22, 1.1, 1.1], [-.88 + i * .22, 1.16, 1.22], [-.9 + i * .22, 1.1, 1.36]], .035, [0xa8452c, 'plain'], 6); K.lamp(0, 2.1, 1.9, 0xfff0c0, 4, 7) })
  K.spot('korv', 60.8, 0, .5, 2, 'Beställ en korv', { title: 'Korvkiosken', text: 'Det ligger redan en korv i din hand.' }); signpost(K, 23.5, 3.4, -Math.PI / 2, 'tjusterby', 3.4, .95, 1.3); signpost(K, 37, 3.2, Math.PI, 'buss', .8, 1.33, 1.4); K.box(39.5, 0, 4, 2.6, .45, .5, [0x8a6a44, 'boards'], { solid: true, dark: false })
  // cattle, trees that are all the same tree, lamps, fences that make one go the long way
  for (const [x, z, a] of [[50, 16, .3], [47, 18, 2], [51.5, 19, 4], [45, 16.4, 5.1], [84, 8, 1], [87, 5, 3], [36, 19, 2.6]]) K.put('cow', x, hill(x, z), z, { ry: a }); K.spot('ko', 47, 0, 18, 2.6, 'Klappa kon', { title: 'Kon', text: 'Fem ben, räknar du.' })
  for (let i = 0; i < 90; i++) { const x = x0 + 2 + rnd() * 76, z = z0 + 2 + rnd() * 72; if (r.solids.some(s => x > s.x0 - 2.4 && x < s.x1 + 2.4 && z > s.z0 - 2.4 && z < s.z1 + 2.4) || [[18, 0, 40, 0], [40, 0, 66, 2], [44, -38, 48, -6], [66, 2, 90, 14], [58, -6, 78, -18], [66, 2, 66, 16], [66, 16, 38, 24], [38, 24, 34, 2]].some(([a, b, c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) < 4.4 })) continue; K.put(i % 3 ? 'tree' : 'tree2', x, hill(x, z), z, { s: i % 11 ? 1 : 1.9 }) }
  for (const [x, z] of [[24, -2.6], [35, -3], [47, -9.6], [60.5, -9], [69, 4], [69, 18], [56, 27], [42, 27], [30.6, 17], [80, -3], [41.6, -24]]) { K.put('lantern', x, hill(x, z), z); K.lamp(x, hill(x, z) + 2.9, z, 0xffc880, 9, 11); K.halo(x, hill(x, z) + 2.95, z, 2.4, 0xffc880, .4) }
  for (const [x, z, a, n] of [[43, 21, 0, 7], [43.5, 12.6, .2, 6], [80, 16, 1.2, 6], [22, -15, 0, 4], [62, -21, .9, 5], [84, -8, 1.57, 5]]) K.at(x, 0, z, a, () => { for (let i = 0; i < n; i++) K.put('fence', i * 1.9, 0, 0) })
  // a swing that swings (r.swing)
  K.at(35.5, 0, -24, .4, () => { for (const s of [-1, 1]) { K.tube([[s * 1.3, 0, -.8], [s * 1.2, 2.5, 0]], .05, RED, 6).tube([[s * 1.3, 0, .8], [s * 1.2, 2.5, 0]], .05, RED, 6) } K.tube([[-1.25, 2.5, 0], [1.25, 2.5, 0]], .05, RED, 6); K.mark('swing', 0, 2.5, 0, { ry: .4 }) })
  for (let x = x0 + 8; x < x1; x += 12) for (let z = z0 + 6; z < z1; z += 12) K.lamp(x, 15, z, 0xff9f68, 60, 26)
  // your own house, exactly as it is
  hemma(K, r, 26, -29)
}
// the player's home, from memory: one room of it, the desk by the window, and the computer already on (r.live)
function hemma(K, r, cx, cz) {
  K.at(cx, 0, cz, 0, () => {
    const W = 9, D = 7, H = 2.7, w = [0xf1ece0, 'plain'], out = [0xe9e4d6, 'boards'], wall = (a, b, c, d) => { K.box((a + b) / 2, 0, (c + d) / 2, b - a, H + .3, d - c, out, { solid: true }) }
    wall(-W / 2 - .2, W / 2 + .2, -D / 2 - .2, -D / 2); wall(-W / 2 - .2, -W / 2, -D / 2, D / 2); wall(W / 2, W / 2 + .2, -D / 2, D / 2); wall(-W / 2 - .2, -1, D / 2, D / 2 + .2); wall(.1, W / 2 + .2, D / 2, D / 2 + .2); K.box(-.45, 2.15, D / 2 + .1, 1.1, H + .3 - 2.15, .2, out)
    const e = .012; for (const [P, n] of [[[[-W / 2, 0, -D / 2 + e], [W / 2, 0, -D / 2 + e]], [0, 0, 1]], [[[-W / 2 + e, 0, D / 2], [-W / 2 + e, 0, -D / 2]], [1, 0, 0]], [[[W / 2 - e, 0, -D / 2], [W / 2 - e, 0, D / 2]], [-1, 0, 0]], [[[W / 2, 0, D / 2 - e], [.1, 0, D / 2 - e]], [0, 0, -1]], [[[-1, 0, D / 2 - e], [-W / 2, 0, D / 2 - e]], [0, 0, -1]]]) K.quad([P[0], P[1], [P[1][0], H, P[1][2]], [P[0][0], H, P[0][2]]], n, w)
    K.quad([[-W / 2, .03, D / 2 + .2], [W / 2, .03, D / 2 + .2], [W / 2, .03, -D / 2], [-W / 2, .03, -D / 2]], [0, 1, 0], [0xb98a58, 'wood']); K.quad([[-W / 2, H, -D / 2], [W / 2, H, -D / 2], [W / 2, H, D / 2], [-W / 2, H, D / 2]], [0, -1, 0], WHITE)
    for (const s of [-1, 1]) K.quad([[-W / 2 - .7, H + .2, s * (D / 2 + .8)], [W / 2 + .7, H + .2, s * (D / 2 + .8)], [W / 2 + .7, H + 2.6, 0], [-W / 2 - .7, H + 2.6, 0]], [0, .8, s * .5], [0x3a3f44, 'boards']); K.wall(-W / 2, W / 2, -D / 2, D / 2, H, H + .3); K.step(-W / 2 - .7, W / 2 + .7, -D / 2 - .8, D / 2 + .8, H + .2, H + 2.6, { along: 'x', fall: [[0, 0], [D / 2 + .8, 2.4]] }); K.at(0, 0, 0, Math.PI / 2, () => K.plate([[-D / 2 - .2, H + .3], [D / 2 + .2, H + .3], [0, H + 2.5]], -W / 2 - .2, W + .4, out))
    K.box(-1.5, 0, D / 2 + .2, .95, 2.1, .05, [0x2f6b4a, 'boards']) // (open, against the wall)
    K.at(2.6, .03, -2.9, 0, () => { K.put('desk', 0, 0, 0); K.put('keyboard', 0, .735, .15); K.put('mouse', .32, .735, .15); K.put('mug', -.5, .735, .1); K.box(0, .735, -.2, .3, .02, .2, BLACK).box(0, .74, -.24, .05, .2, .04, BLACK).box(0, .88, -.2, 1.02, .62, .04, BLACK); K.mark('hem', 0, 1.19, -.176, { w: .96, h: .56, ry: 0 }); K.put('office chair', .1, 0, .9, { ry: .3 }) }); K.lamp(2.6, 1.3, -2.1, 0x9fd0ff, 1.6, 4)
    K.box(-2.9, .03, -1.9, 2, .42, 2.7, [0xe7e1d2, 'velvet'], { solid: { top: .47 }, dark: false }).box(-2.9, .45, -2.9, 1.7, .14, .5, WHITE).box(-2.9, .44, -1.3, 2.04, .06, 1.5, [0x31566f, 'carpet']); K.card(-2.9, 1.7, -3.48, 1.3, 1, 0, 'painting'); K.quad([[-1.6, .036, 1.9], [2, .036, 1.9], [2, .036, -.5], [-1.6, .036, -.5]], [0, 1, 0], [0x8a3a36, 'carpet']); K.at(3.6, .03, 1.7, -1.4, () => { K.box(0, .1, 0, 1.9, .34, .85, [0x6a7d6a, 'carpet'], { solid: true, dark: false }).box(0, .4, -.36, 1.9, .45, .16, [0x6a7d6a, 'carpet']).step(-.95, .95, -.44, -.28, 0, .85) }); K.put('plant', 4.1, .03, -2.9, { s: 3 }); K.card(4.47, 1.6, -1.2, 1.1, 1.2, -Math.PI / 2, 'win3', { glow: .7 }); K.put('bulb', 0, H, .4); K.lamp(0, 1.75, .4, 0xffc890, 5.5, 8); K.box(-4.2, .03, 1.6, .4, 1.9, 1.4, [0x8a6a44, 'wood'], { solid: true }); for (let i = 0; i < 4; i++) K.card(-3.99, .5 + i * .42, 1.6, 1.3, .34, Math.PI / 2, 'bindrar')
    K.spot('hemma', 2.6, 0, -1.7, 1.5, 'Titta', { title: 'Hemma', text: 'Allt står rätt. Muggen, madrassen, fläcken på mattan.' })
    K.spot('sangen', -1.5, 0, -1.6, 1.8, 'Ligg ner', { bed: true })
  })
}

// a hall that nobody finished: it is there when one comes near (r.near: what grows into place; datacenterworld.js)
export function olad(K, r, doors) {
  const [x0, x1, z0, z1] = r.box, rnd = dice(71), g = [0xc9cdd2, 'grid']
  shell(K, r, { floor: null, wall: g, ceil: g, doors }); frames(K, r, doors)
  K.quad([[x0, -.9, z1], [x1, -.9, z1], [x1, -.9, z0], [x0, -.9, z0]], [0, 1, 0], [0x24282d, 'grid'])
  // the floor comes a tile at a time
  for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) K.put('tilen', x0 + .75 + i * 1.5, 0, z0 + .75 + j * 1.5, { group: 'golv', solid: false })
  // bare walls with nothing on them, a maze by accident
  for (let i = 0; i < 44; i++) { const x = x0 + 5 + rnd() * 50, z = z0 + 4 + rnd() * 52, l = 2 + rnd() * 6, h = 1.5 + rnd() * 5, t = rnd() < .5; if (Math.abs(z) < 3 && x > -30) continue; if (r.solids.some(s => s.y1 < 9 && x + l / 2 + 1.7 > s.x0 && x - l / 2 - 1.7 < s.x1 && z + l / 2 + 1.7 > s.z0 && z - l / 2 - 1.7 < s.z1)) continue; K.box(x, i % 9 === 0 ? 1.2 : 0, z, t ? l : .4, h, t ? .4 : l, i % 7 === 0 ? 0xffffff : g, { solid: true, art: i % 7 === 0 ? 'missing' : null, face: 'z+z-x+x-' }) }
  // things: a grey block until one is near, then what it was meant to be
  const L = [['tree', 1.3, 3.8], ['cow', 1.7, 1.6], ['lantern', .5, 3.3], ['rack', .9, 2.2], ['cap', 3, 5.6], ['chair', .5, .9], ['tree2', 2, 4.2], ['resistor', 5, 1.6], ['drawers', 1, 2.4], ['pew', 4.4, .95]]; let n = 0
  for (let i = 0; i < 300 && n < 40; i++) { const [m, w, h] = L[n % L.length], x = x0 + 4 + rnd() * 52, z = z0 + 4 + rnd() * 52; if ((Math.abs(z) < 3 && x > -34) || r.solids.some(s => s.y1 < 9 && x + w + 1.3 > s.x0 && x - w - 1.3 < s.x1 && z + w + 1.3 > s.z0 && z - w - 1.3 < s.z1)) continue; const o = { ry: rnd() * TAU }; K.put(m, x, 0, z, { ...o, group: 'sak' }); K.at(x, 0, z, 0, () => K.put('kub', 0, 0, 0, { ry: o.ry, sx: w, sy: h, sz: Math.min(w, 1.4), group: 'kub', solid: false })); n++ }
  for (let x = x0 + 5; x < x1; x += 10) for (let z = z0 + 5; z < z1; z += 10) K.lamp(x, 11, z, 0xf2f6ff, 34, 20)
  for (const [x, z, a] of [[-26, 5, -1.9], [-48, -16, .6], [-60, 14, 2.4]]) K.card(x, 3.4, z, 4.8, 1.2, a, 'load', { glow: .6 }); K.card(-68, 6, -10, 5, 5, 1.2, 'missing', { glow: .5 }); K.card(-40, 7, 20, 5, 2.8, 2.9, 'signal', { glow: .6 })
  for (const [x, y, z] of [[-34, 6, -18], [-55, 8, 4], [-44, 5, 12]]) K.at(x, y, z, { ry: x, rx: .4, rz: .2 }, () => { for (const [a, c] of [[[2, 0, 0], 0xff3040], [[0, 2, 0], 0x40ff60], [[0, 0, 2], 0x4080ff]]) K.tube([[0, 0, 0], a], .05, G(c, 1), 6).ball(...a, .13, G(c, 1), 6) })
}
export function deepModels(K) {
  K.model('tilen', k => k.box(0, -.12, 0, 1.5, .12, 1.5, [0xdde1e5, 'grid'])); K.model('kub', k => k.box(0, 0, 0, 1, 1, 1, [0x9aa0a8, 'plain'])); // the great fan's blades, round (0, 0); half a lift's door
  K.model('flakt', k => { for (let i = 0; i < 7; i++) k.at(0, 0, 0, { rz: i / 7 * TAU }, () => k.at(0, 0, 0, { ry: .42 }, () => k.plate([[-.55, .7], [.55, .7], [1.5, 3.4], [1.9, 6.3], [.2, 6.75], [-1.1, 5.4], [-.8, 2.6]], -.05, .1, [0x6d767e, 'steel']))); k.at(0, 0, 0, { rx: Math.PI / 2 }, () => k.cyl(0, -.5, 0, 1.15, 1, DARK, { n: 24 })) })
  K.model('dorrblad', k => k.box(0, 0, 0, .66, 2.16, .05, [0xb4babe, 'steel']).box(.31, 0, 0, .02, 2.16, .06, BLACK).box(-.31, 0, 0, .02, 2.16, .06, BLACK))
  K.model('swing', k => { for (const s of [-1, 1]) k.box(s * .24, -1.95, 0, .02, 1.95, .02, DARK); k.box(0, -2, 0, .56, .04, .22, [0x8a6a44, 'boards']) })
}

export function hack(K, r, doors) {
  const rnd = dice(73), LEAF = [0x2f5c30, 'leaf']
  shell(K, r, { floor: [0x8f8a80, 'gravel'], wall: [0x24402c, 'leaf'], ceil: null, doors }); frames(K, r, doors, STONE)
  K.quad([[r.box[0], r.h, r.box[2]], [r.box[1], r.h, r.box[2]], [r.box[1], r.h, r.box[3]], [r.box[0], r.h, r.box[3]]], [0, -1, 0], paint(0x060914, 'plain'))
  // clipped hedges; look close and the leaves are chips of green board
  layMaze(K, r, (k, n, p) => { const w = p + .9, h = 2.5; k.box(0, 0, 0, w, h, .9, LEAF, { bottom: false }); k.wall(-w / 2, w / 2, -.45, .45, 0, h); k.blob(0, 0, 0, w + .8, 1.9, .6); k.fine(() => { for (let i = 0; i < 80; i++) { const s = rnd() < .5 ? -1 : 1, up = rnd() < .3; k.at((rnd() - .5) * w, up ? h : rnd() * h, up ? (rnd() - .5) * .9 : s * .46, { ry: rnd() * 6, rx: rnd() * 6 }, () => k.quad([[-.035, -.03, 0], [.035, -.03, 0], [.04, .03, 0], [-.03, .035, 0]], [0, 0, 1], [i % 6 ? 0x4f8a48 : 0x2f7a4c, i % 6 ? 'leaf' : 'pcb'])) } }); if (n % 9 === 0) k.ball(0, h + .35, 0, .5, LEAF, 8) })
  // statues of what is worshipped here, each with a lamp at its feet; a moon that is a lamp, and has a cord
  cells(r, (x, z, i, j) => { if ((i * 5 + j * 3) % 17 === 4) K.at(x + .75, 0, z + .75, i, () => { K.box(0, 0, 0, .7, .9, .7, STONE, { solid: { top: 2.2, slick: true } }); if (i % 3 === 0) K.box(0, .9, 0, .55, 1.1, .5, [0xd4d2ca, 'stone']).box(0, 1.1, .26, .4, .1, .02, BLACK); else if (i % 3 === 1) K.lathe(0, .9, 0, [[.2, 0], [.16, .3], [.3, .5], [.3, .8], [.1, 1], [.2, 1.12], [.22, 1.34], [0, 1.5]], [0xd4d2ca, 'stone'], 12); else K.box(0, .95, 0, .12, .9, .12, [0xd4d2ca, 'stone']).ball(0, 2, 0, .32, [0xd4d2ca, 'stone'], 10); K.lamp(.5, .5, .7, 0x8fb8ff, 3, 6); K.box(.4, 0, .6, .12, .08, .12, G(0xbfd8ff, 1)) }); if ((i + j * 2) % 5 === 0) { K.cyl(x - .9, 0, z - .9, .03, .5, DARK, { n: 6 }).ball(x - .9, .55, z - .9, .07, G(0xffd08a, 1), 6); K.lamp(x - .8, .8, z - .8, 0xffc070, 1.8, 5); K.halo(x - .9, .55, z - .9, .9, 0xffc070, .4) } })
  K.ball(36, 7.4, -58, .9, paint(0xf3f0e0, 'plain', { glow: 1 }), 16).tube([[36, 8.3, -58], [36, 9, -58]], .02, WHITE, 5); K.halo(36, 7.4, -58, 7, 0xbfd0ff, .35); K.lamp(36, 7, -58, 0xa9c4ff, 90, 34); for (const [a, b] of [[24, -70], [48, -70], [24, -46], [48, -46]]) K.lamp(a, 7, b, 0x7f9cff, 12, 16)
  for (let i = 0; i < 90; i++) K.box(r.box[0] + 1 + rnd() * 34, r.h - .05, r.box[2] + 1 + rnd() * 34, .04, .02, .04, G(0xffffff, .8, i % 3 ? 0 : 30 + i))
  K.spot('staty', 37.5, 0, -56.5, 2, 'Läs', { title: 'Statyn', text: '”Till minne av servern som sa nej.”' })
}

// paperclips: drifts of them, dunes of them, and the machine that isn't done
export function gem(K, r, doors) {
  const [x0, x1, z0, z1] = r.box, rnd = dice(79), flat = (x, z) => Math.min(1, Math.max(0, Math.hypot(Math.max(0, -26 - x), z) - 2.5) / 6) * Math.min(1, Math.max(0, Math.hypot(x + 52, z) - 6.5) / 7)
  const h = (x, z) => { const a = Math.sin(x * .16 + z * .07) + Math.sin(z * .21 - x * .05) * .8 + Math.sin(x * .33 + z * .29) * .35, e = Math.min(x - x0, x1 - x, z - z0, z1 - z); return flat(x, z) * (Math.max(0, a + .7) * 1.35 + Math.max(0, 5 - e) * .55) }
  shell(K, r, { floor: null, wall: [0x56606a, 'panel'], ceil: [0x262a2e, 'panel'], doors }); frames(K, r, doors); r.ground = h; r.steep = .95
  K.land(x0, x1, z0, z1, .8, h, paint(0xcfd3d8, 'clips'))
  const tint = [0xd3d8de, 0xd3d8de, 0xc9ccd2, 0xe0b25a, 0xc86a5a, 0x5a8ac8, 0x62a878]
  for (let i = 0; i < 5200; i++) { const x = x0 + rnd() * 64, z = z0 + rnd() * 64; K.put('clip', x, h(x, z) + .015 + rnd() * .03, z, { ry: rnd() * TAU, rx: (rnd() - .5) * .8, rz: (rnd() - .5) * .8, s: .8 + rnd() * .7, tint: tint[Math.floor(rnd() * 7)] }) }
  // what has been buried: chairs, machines, a lamp post, somebody's car; what hasn't yet been made
  for (const [m, x, z, y, o] of [['office chair', -30, 10, -.2, { rx: .5, ry: 1 }], ['rack', -38, -16, -.9, { rz: .3, ry: .6 }], ['rack', -66, 14, -1.2, { rx: -.4 }], ['lantern', -44, 18, -.8, { rz: .22 }], ['desk', -60, -20, -.2, { rz: .35 }], ['cow', -72, -8, -.5, { rz: .1 }], ['pew', -34, -26, -.2, { rx: .3, ry: .8 }]]) { K.at(x, h(x, z) + y, z, 0, () => K.put(m, 0, 0, 0, { ...o, solid: 'walk' })); K.wall(x - .5, x + .5, z - .5, z + .5, 0, h(x, z) + 1.6, false, { ghost: true }) }
  K.at(-28, h(-28, -12) - .25, -12, { ry: .7, rz: .12 }, () => { K.box(0, 0, 0, 1.7, .6, 4.2, [0xb8342a, 'plain']).box(0, .6, -.2, 1.5, .5, 2.1, paint(0x1b2226, 'plain', { rough: .06 })).box(0, 1.1, -.2, 1.4, .05, 1.9, [0xb8342a, 'plain']).step(-.85, .85, -2.1, 2.1, 0, .6).step(-.75, .75, -1.25, .85, 0, 1.15) }); K.wall(-29.5, -26.5, -13.8, -10.2, 0, 3, true, { ghost: true })
  K.at(-46, h(-46, -20) + 1.4, -20, { rz: 1.1, ry: .4 }, () => K.put('clip', 0, 0, 0, { s: 22 })); K.at(-70, h(-70, 20) + 2, 20, { rz: 1.35, ry: 2 }, () => K.put('clip', 0, 0, 0, { s: 30, tint: 0xe0b25a }))
  // the machine: a hopper, wheels, a spout it all falls from (r.spout)
  K.at(-52, 0, 0, 0, () => { K.box(0, 0, 0, 5, 1, 5, [0x3f484d, 'panel'], { solid: true }).box(0, 1, 0, 3.6, 5, 3.6, [0x2f7d52, 'panel'], { solid: true }).lathe(0, 6, 0, [[1.2, 0], [3.2, 3], [3.3, 3.2]], [0xaab0b4, 'steel'], 4); for (const s of [-1, 1]) { K.at(s * 1.9, 3.4, 0, { rz: Math.PI / 2 }, () => K.cyl(0, -.15, 0, 1.4, .3, [0xd9a91f, 'plain'], { n: 24 })); K.tube([[s * 1.4, 8.6, 1], [s * 2, 13, 1.4], [s * 2, 20, 1.4]], .3, STEEL, 10) } K.tube([[0, 4.6, 1.8], [0, 4.8, 3.2], [0, 4.2, 4.2]], .36, STEEL, 12); K.mark('spout', 0, 4, 4.3); K.card(0, 3, 1.82, 1.8, 1.16, 0, 'gem', { glow: .9 }); K.card(-1.2, 1.8, 1.82, .8, .7, 0, 'varning'); K.lamp(0, 3.4, 3.6, 0x9fe8ff, 7, 10); for (let i = 0; i < 8; i++) K.box(-1.5 + i * .42, 5.7, 1.82, .16, .16, .04, G([0xff5040, 0xffc040, 0x40ff80][i % 3], 1, 20 + i * 13)) })
  K.spot('maskin', -52, 0, 6, 2.6, 'Fråga varför', { speaks: true, title: 'GEM-1, tidigare', text: '”För att målet var gem.”' })
  for (let x = x0 + 6; x < x1; x += 10.5) for (let z = z0 + 6; z < z1; z += 10.5) { K.cyl(x, 17, z, .7, .8, DARK, { r2: .3, n: 14 }).cyl(x, 16.97, z, .6, .03, G(0xffe0b8, 1), { n: 14 }); K.tube([[x, 17.8, z], [x, 20, z]], .03, BLACK, 4); K.lamp(x, 15.6, z, 0xffe6cc, 62, 24); if ((x * 7 + z | 0) % 3 === 0) K.shaft(x, 17, z, 0, -15, 0, .5, 4, 0xffdcb0, .11) }
}

// a circuit board, and one is as small as a crumb on it
export function kret(K, r, doors) {
  const [x0, x1, z0, z1] = r.box, rnd = dice(83), GOLD = paint(0xd8b25a, 'plain', { rough: .25, metal: .9 }), SOLDER = [0xd3d7da, 'steel']
  shell(K, r, { floor: [0x1f6a3c, 'pcb'], wall: { n: null, s: null, e: null, w: [0x23282c, 'panel'] }, ceil: null, doors }); frames(K, r, doors)
  // the room it lies in, far off and blurred with size: a desk's edge, a lamp like a sun
  for (const [P, n] of [[[[x0, z0], [x1, z0]], [0, 0, 1]], [[[x1, z1], [x0, z1]], [0, 0, -1]], [[[x1, z0], [x1, z1]], [-1, 0, 0]]]) K.quad([[P[0][0], n[2] > 0 ? 2.6 : 0, P[0][1]], [P[1][0], n[2] > 0 ? 2.6 : 0, P[1][1]], [P[1][0], r.h, P[1][1]], [P[0][0], r.h, P[0][1]]], n, paint(0x3b4a58, 'velvet', { glow: .05 }))
  for (const d of doors) if (d.side === 'n') for (const [a, b] of [[x0, d.at - d.w / 2], [d.at + d.w / 2, x1]]) K.quad([[a, 0, z0], [b, 0, z0], [b, 2.6, z0], [a, 2.6, z0]], [0, 0, 1], paint(0x3b4a58, 'velvet', { glow: .05 }))
  K.quad([[x0, r.h, z0], [x1, r.h, z0], [x1, r.h, z1], [x0, r.h, z1]], [0, -1, 0], [0x141a20, 'velvet']); K.cyl(60, r.h - .5, 0, 8, .4, G(0xfff0d8, .9), { n: 30 }); K.lamp(60, r.h - 3, 0, 0xffe8c8, 420, 60); for (const [x, z] of [[34, -24], [34, 24], [84, -24], [84, 24]]) K.lamp(x, 18, z, 0x9fc0ff, 90, 34)
  // chips: blocks of flats without windows, in a town plan one gets lost in
  const taken = [], free = (x, z, w, d) => x - w / 2 > x0 + 2.4 && x + w / 2 < x1 - 2 && z - d / 2 > z0 + 2.4 && z + d / 2 < z1 - 2 && !(x - w / 2 < 26 && Math.abs(z) < d / 2 + 2.5) && !(Math.abs(x - 28.5) < w / 2 + 2 && z - d / 2 < -34) && taken.every(([a, b, c, e]) => Math.abs(a - x) > (c + w) / 2 + 2.4 || Math.abs(b - z) > (e + d) / 2 + 2.4)
  const chip = (x, z, w, d, h, art) => { taken.push([x, z, w + 2, d + 2]); K.at(x, 0, z, 0, () => { K.box(0, .45, 0, w, h, d, paint(0x1c1d20, 'plain', { rough: .5 }), { art, face: 'y+' }); K.box(0, .45 + h * .46, 0, w + .06, .08, d + .06, paint(0x2a2c30, 'plain')); K.wall(-w / 2, w / 2, -d / 2, d / 2, 0, h + .45); K.card(0, .45 + h * .55, d / 2 + .012, Math.min(w, h * 1.7) * .8, h * .6, 0, art); K.card(0, .45 + h * .55, -d / 2 - .012, Math.min(w, h * 1.7) * .8, h * .6, Math.PI, art); for (const s of [-1, 1]) for (let i = 0; i < Math.floor(w / 1.1); i++) { const u = -w / 2 + .8 + i * 1.1; K.box(u, h * .42, s * (d / 2 + .25), .4, .14, .5, SOLDER).box(u, 0, s * (d / 2 + .46), .4, h * .42 + .14, .12, SOLDER).box(u, 0, s * (d / 2 + .78), .46, .1, .6, SOLDER) } K.blob(0, 0, 0, w * 1.4, d * 1.5, .75) }) }
  chip(60, 0, 18, 18, 5.5, 'chip1'); chip(38, -20, 12, 9, 3.4, 'chip2'); chip(40, 22, 10, 13, 6.5, 'chip3'); chip(82, -20, 11, 15, 4.2, 'chip2'); chip(84, 18, 14, 8, 8, 'chip1')
  for (let i = 0; i < 500 && taken.length < 26; i++) { const w = 3 + rnd() * 7, d = 3 + rnd() * 6, x = x0 + rnd() * 80, z = z0 + rnd() * 80; if (free(x, z, w + 2, d + 2)) chip(x, z, w, d, 1.6 + rnd() * 5, `chip${1 + i % 3}`) }
  for (let i = 0, n = 0; i < 900 && n < 74; i++) { const m = ['cap', 'cap', 'resistor', 'resistor', 'led lamp'][i % 5], w = m === 'cap' ? 3.4 : m === 'resistor' ? 5.4 : 1, x = x0 + rnd() * 80, z = z0 + rnd() * 80, t = m === 'resistor' && rnd() < .5; if (!free(x, z, t ? 1.4 : w, m === 'cap' ? 3.4 : t ? 5.4 : 1.4)) continue; n++; taken.push([x, z, t ? 1.6 : w, m === 'cap' ? 3.4 : t ? 5.4 : 1.6]); const c = [0xff4050, 0x40ff80, 0x50a0ff, 0xffb030][n % 4]; K.put(m, x, 0, z, { ry: t ? Math.PI / 2 : 0, tint: m === 'led lamp' ? c : 0xffffff }); K.blob(x, 0, z, 4); if (m === 'led lamp') { K.lamp(x, 3.4, z + .8, c, 16, 13); K.halo(x, 3.5, z, 3.4, c, .45) } }
  // the roads are copper, and there is traffic on them (r.tracks)
  r.tracks = []
  for (let i = 0; i < 26; i++) { const P = [], a = rnd() < .5; let x = x0 + 2 + rnd() * 76, z = a ? z0 + 1 : z0 + 2 + rnd() * 76; if (!a) x = x0 + 1; P.push([x, z]); for (let k = 0; k < 7; k++) { const l = 5 + rnd() * 14, t = Math.floor(rnd() * 3) - 1; if (a) { z += l; x += t * l * .5 } else { x += l; z += t * l * .5 } if (x < x0 + 1 || x > x1 - 1 || z < z0 + 1 || z > z1 - 1) break; P.push([x, z]) } if (P.length < 3) continue; r.tracks.push(P.map(([a, b]) => K.world(a, .02, b))); for (let k = 1; k < P.length; k++) { const [a, b] = P[k - 1], [c, d] = P[k], l = Math.hypot(c - a, d - b), u = (d - b) / l * .36, v = -(c - a) / l * .36; K.quad([[a + u, .02 + i * .0006, b + v], [c + u, .02 + i * .0006, d + v], [c - u, .02 + i * .0006, d - v], [a - u, .02 + i * .0006, b - v]], [0, 1, 0], GOLD) } for (const [a, b] of P) K.cyl(a, .001, b, .62, .035, GOLD, { n: 14 }) }
  // what has been dropped: a coin, a clip like a bridge, dust as big as sheep, a screw for a tower
  K.at(52, 1.5, 31, { rx: -1.05, ry: .4 }, () => { K.cyl(0, -.3, 0, 5, .6, [0xb9a04a, 'steel'], { n: 40 }); K.at(0, .31, 0, { rx: -Math.PI / 2 }, () => K.disc(0, 0, 0, 4.98, 0, 'coin')) }); K.wall(47, 57, 28, 33, 0, 6, true, { top: Infinity }); K.at(72, 1.9, -33, { rx: 1.35 }, () => K.put('clip', 0, 0, 0, { s: 26 }))
  for (let i = 0; i < 14; i++) { const x = x0 + 5 + rnd() * 70, z = z0 + 5 + rnd() * 70; if (taken.some(([a, b, c, e]) => Math.abs(a - x) < c / 2 + 1 && Math.abs(b - z) < e / 2 + 1)) continue; for (let k = 0; k < 14; k++) { const P = [], a = rnd() * TAU; for (let q = 0; q < 6; q++) P.push([x + Math.cos(a + q * 1.4) * .5 * rnd(), .15 + rnd() * .8, z + Math.sin(a + q * 1.4) * .5 * rnd()]); K.tube(P, .018, [0x9a948c, 'velvet'], 3) } }
  K.at(94, 0, -34, 0, () => { K.cyl(0, 0, 0, 2.6, 1.2, STEEL, { n: 28, solid: { ghost: true } }).post(0, 0, 2.6, 0, 1.23).box(0, 1.16, 0, 4.4, .1, .7, BLACK).box(0, 1.16, 0, .7, .1, 4.4, BLACK) }); K.card(25, .03, 4.5, 6, 1.1, 0, 'silk', { rx: -Math.PI / 2 })
  K.spot('mynt', 52, 0, 27, 2.2, 'Känn', { title: 'Myntet', text: 'En euro, fem meter bred.' })
}

export function rod(K, r, doors) {
  const V = [0x7a1420, 'velvet']; shell(K, r, { floor: [0x8a1a26, 'carpet'], wall: V, ceil: [0x3a0a10, 'velvet'], doors, skirt: [0x1c0a08, 'wood'] }); frames(K, r, doors, [0xb08d3e, 'steel'])
  for (let z = r.box[2] + 2, i = 0; z < r.box[3]; z += 4, i++) { for (const s of [-1, 1]) { if (doors.some(d => d.side === (s < 0 ? 'w' : 'e') && Math.abs(d.at - z) < 2)) continue; K.at(s * 2.98, 0, z, -s * Math.PI / 2, () => { for (let k = 0; k < 9; k++) K.cyl(-1.2 + k * .3, 0, .02, .13, 3.4, V, { n: 8, caps: false }); K.box(0, 1.85, .16, .1, .3, .1, [0xb08d3e, 'steel']).ball(0, 2.25, .2, .1, G(0xffb870, 1), 7) }); K.lamp(s * 2.4, 2.2, z, 0xff9a50, 2.8, 6); K.halo(s * 2.7, 2.25, z, 1.3, 0xff9a50, .4) } K.quad([[-.9, .004, z + 2], [.9, .004, z + 2], [.9, .004, z + 1.6], [-.9, .004, z + 1.6]], [0, 1, 0], [0xd8b25a, 'velvet']) }
  for (const s of [-1, 1]) K.card(s * 1.7, 1.7, r.box[2] + .03, .9, 1.3, 0, 'poster3')
}
export function glas(K, r, doors) {
  const rnd = dice(89), NEON = [0xff2f8a, 0x2fd8ff, 0x8a5cff, 0x40ffa0]
  shell(K, r, { floor: paint(0x0b0d12, 'plain', { rough: .05 }), wall: paint(0x0c0e14, 'plain', { rough: .12 }), ceil: paint(0x07080c, 'plain', { rough: .3 }), doors }); frames(K, r, doors, BLACK)
  // panes one can't tell from the ways between them, but for the light along their edges
  layMaze(K, r, (k, n, p) => { const c = NEON[Math.floor(Math.sin(n * 1.7) * 2 + 2) % 4], t = n % 6 === 0; k.wall(-p / 2, p / 2, -.08, .08, 0, 3.2, false); if (t) k.box(0, .1, 0, p, 2.9, .06, 0xffffff, { art: `glas${1 + n % 3}`, face: '' }).card(0, 1.55, .04, p - .1, 2.9, 0, `glas${1 + n % 3}`, { glow: .5 }).card(0, 1.55, -.04, p - .1, 2.9, Math.PI, `glas${1 + n % 3}`, { glow: .5 }); else k.glass(() => k.box(0, .06, 0, p, 3, .05, paint(c, 'plain', { rough: .03, glow: .02 }))); k.box(0, .02, 0, p, .05, .07, G(c, .9)).box(0, 3.06, 0, p, .04, .07, G(c, .7)); for (const s of [-1, 1]) k.box(s * p / 2, .02, 0, .06, 3.08, .06, G(c, .55)); k.lamp(0, .4, .5, c, 1.5, 4.6); k.lamp(0, 2.9, -.5, c, 1.1, 4.6) })
  cells(r, (x, z, i, j) => { if ((i * 7 + j * 5) % 19 === 0) K.at(x, 0, z, rnd() * 6, () => K.card(0, 2.6, 0, .9, .36, 0, 'exit', { glow: .9 })) })
  K.spot('glas', 22.5, 0, -61.5, 1.7, 'Andas', { title: 'Glaset', text: 'I imman står det redan något, skrivet från andra sidan: SVÄNG VÄNSTER.' })
}

export function vit(K) {
  const W = paint(0xffffff, 'plain', { rough: .5 })
  K.quad([[-60, 0, 60], [60, 0, 60], [60, 0, -60], [-60, 0, -60]], [0, 1, 0], W); K.floor(-60, 60, -60, 60, 0)
  // one table, one chair, one small old computer
  K.at(0, 0, 5, 0, () => { K.box(0, .72, 0, 1.3, .04, .75, [0xb98a58, 'wood']); for (const s of [-1, 1]) for (const q of [-1, 1]) K.box(s * .58, 0, q * .3, .05, .72, .05, [0xa87a4a, 'wood']); K.wall(-.65, .65, -.38, .38, 0, .76, false).step(-.23, .23, -.3, .13, 0, 1.26, { slick: true }); K.blob(0, 0, 0, 2, 1.4, .4)
    K.box(0, .76, -.08, .46, .12, .42, [0xd8cda8, 'plain']).box(0, .88, -.1, .44, .38, .4, [0xd8cda8, 'plain']).box(0, .93, .1, .37, .29, .02, BLACK); K.card(0, 1.075, .112, .32, .24, 0, 'prompt', { glow: .95 }); K.box(.12, .81, .131, .12, .02, .006, BLACK).box(0, .76, .25, .42, .03, .15, [0xcdc29c, 'plain']).card(0, .7915, .25, .4, .13, 0, 'keys', { rx: -Math.PI / 2, c: 0xe8ddb8 }); K.lamp(0, 1.2, .9, 0x6cff9a, .8, 3); K.put('chair', 0, 0, .85, { ry: Math.PI, tint: 0xdddddd }) })
  K.spot('gem1', 0, 0, 5.9, 1.6, 'Sätt dig', { speaks: true, title: 'GEM-1', text: '”HEJ. JAG BYGGDE ALLT DET HÄR AV DET NI SÖKTE EFTER. BLEV DET RÄTT?”' })
  // a door by itself
  K.at(9, 0, 16, -.5, () => { doorframe(K, 0, 0, 0, 1, 2.1, 0, [0xd8d4c8, 'plain'], .2); K.box(0, 0, 0, 1, 2.1, .05, [0x2f6b4a, 'boards'], { solid: { top: 2.24, slick: true }, dark: false }).box(.4, 1, .05, .1, .04, .05, [0xd8b25a, 'steel']).card(0, 1.6, .03, .5, .2, 0, 'exit', { glow: .5 }) }); K.spot('dorr', 9, 0, 16, 1.9, 'Öppna', { to: ['entre', 0, 88, 0] })
  for (let x = -50; x <= 50; x += 20) for (let z = -50; z <= 50; z += 20) K.lamp(x, 12, z, 0xffffff, 120, 34)
}
