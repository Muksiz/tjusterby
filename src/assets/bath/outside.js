// What one sees through the simhall's windows (issue #427): a lawn that climbs from the pools' level to the street, trees,
// a wood far off, and the outsides of the rooms themselves. Lit by the open sky alone, no baked light.
import * as THREE from 'three/webgpu'
import { ROOMS, ROOM_IDS, PORTALS, ROTUNDA, UP, faceOf, portalsOf, sideOf } from '../../world/bathplan.js'
import { rect } from '../../world/bathshapes.js'
import { rng } from '../../world/geo.js'
import { drum, pipe, soft } from '../home/pieces.js'
import { Mesher, tuck, wall } from './kit.js'
import { Cards, grass, tree } from './greens.js'
import { windowsOf } from './shell.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const LOW = -.3
// the ground's height: up to the street south of the aula, level at the pools' side, rising into woods far off
export function groundAt(x, z) {
  const street = (UP - .08 - LOW) * ease(28, 30.5, z) * ease(52, 45, x) * ease(-58, -50.5, x), d = Math.max(0, Math.hypot(x / 1.15, (z + 32) / .95) - 92)
  return LOW + street + Math.min(26, d * .07 + d * d * .0009) * (1 + .3 * Math.sin(x * .021 + 1) * Math.cos(z * .027)) + (d > 0 ? Math.sin(x * .07) * Math.cos(z * .06) * .3 : 0)
}
// how far out the outer skin of a room's side stands: a hand and a half, but never through the wall of the room next door
export function skinOut(id, side) {
  const R = ROOMS[id], [a, b, c, d] = R.box
  let free = .72
  for (const o of ROOM_IDS) if (o !== id && ROOMS[o].y < R.y + R.h && ROOMS[o].y + ROOMS[o].h > R.y) {
    const [p, q, r, s] = ROOMS[o].box, x = p < b && q > a, z = r < d && s > c, gap = side === 'n' ? x && c - s : side === 's' ? x && r - d : side === 'w' ? z && a - q : z && p - b
    if (gap !== false && gap >= 0) free = Math.min(free, gap)
  }
  return free / 2
}
export function buildOutside(S, { winter = false, low = false } = {}) {
  const group = new THREE.Group(), r = rng(1865), m = new Mesher('hall'), boxes = ROOM_IDS.map(id => ROOMS[id].box)
  // the ground in squares whose lines run along the rooms' walls, none under a room
  const lines = (k, a, b) => { const s = new Set(boxes.flatMap(q => [q[k], q[k + 1]])); for (let v = a; v <= b;) { s.add(v); v += Math.abs(v) < 130 ? 6 : 22 } return [...s].sort((p, q) => p - q).filter((v, i, o) => !i || v - o[i - 1] > .02) }
  const X = lines(0, -350, 350), Z = lines(2, -380, 340), g0 = new THREE.Color(0x7a9a4c), g1 = new THREE.Color(0x5f8240), wood = new THREE.Color(0x3f5a38), c = new THREE.Color(), pts = [], cols = []
  const tint = (x, z) => { const d = Math.hypot(x, z + 32), n = .5 + .5 * Math.sin(x * .21 + Math.sin(z * .13) * 2) * Math.cos(z * .17); return c.copy(g0).lerp(g1, n * .7).lerp(wood, ease(130, 200, d)).getHex() }
  for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Z.length; j++) {
    const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2
    if (boxes.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3])) continue
    const q = [[X[i], Z[j + 1]], [X[i + 1], Z[j + 1]], [X[i + 1], Z[j]], [X[i], Z[j]]]; for (const k of [0, 1, 2, 0, 2, 3]) { const [a, b] = q[k]; pts.push([a, groundAt(a, b), b]); cols.push(tint(a, b)) }
  }
  m.tris(pts, { c: 0x7a9a4c, surf: 'soil', r: 1 }, { color: cols })
  // the paving before the doors, a path along the front, and a bank of it by the glass of the great hall
  const PAVE = { c: 0xb9b4a8, surf: 'stone', r: .9 }, slabs = (x0, x1, z0, z1, y) => m.block([x0, x1, z0, z1], y - .3, y, PAVE, 'nsewu')
  slabs(8, 26, 28.3, 52, UP - .04); slabs(-48, 44, 30.8, 33.4, UP - .05); slabs(-4, 49, -66.5, -62.3, -.12)
  for (const x of [-30, -14, 2, 32]) { m.add(drum(.05, .08, 4.4, 14), 0x3b4144, { x, y: UP - .1, z: 34.2 }); m.add(drum(.24, .05, .34, 18), 0xf3efe2, { x, y: UP + 4.3, z: 34.2 }) }
  for (let i = 0; i < 6; i++) m.add(pipe([[28 + i * .8, UP - .1, 30.2], [28 + i * .8, UP + .7, 30.2], [28 + i * .8, UP + .85, 30.45], [28 + i * .8, UP + .7, 30.7], [28 + i * .8, UP - .1, 30.7]], .025, 18, 8), 0x8e979a, {}, 'brushed')
  // the rooms from outside: rendered walls round their windows, flat roofs with an edge, the dome
  for (const id of ROOM_IDS) {
    const R = ROOMS[id], b = R.box, y = R.y, H = y + (R.custom === 'dome' ? 5 : R.h) + .55, skin = { c: { aula: 0xc49763, aero: 0xeef8fa, manet: 0x5d9cc0, gron: 0xa9c79b, lykta: 0xc49763 }[id] ?? 0xe9e4d8, surf: id === 'aula' || id === 'lykta' ? 'wood' : 'plaster', r: .85 }
    if (id === 'rosa') continue
    const off = { n: skinOut(id, 'n'), s: skinOut(id, 's'), w: skinOut(id, 'w'), e: skinOut(id, 'e') }
    for (const side of 'nsew') {
      const f = faceOf(R, side), out = { ...f, c: f.c + f.out * off[side], a: f.a - off[f.at === 'x' ? 'n' : 'w'], b: f.b + off[f.at === 'x' ? 's' : 'e'] }, doors = portalsOf(id).filter(p => sideOf(p, id) === side).map(p => ({ u0: p.c - p.w / 2, u1: p.c + p.w / 2, y0: Math.min(p.y, p.floor), y1: p.y + p.h, arch: p.arch }))
      const mid = (b[2] + b[3]) / 2, gable = R.crown && f.at === 'x' && R.custom !== 'dome'
      wall(m, out, y - (y ? .5 : 3), gable ? u => y + R.h + .4 + (R.crown - R.h) * clamp(1 - Math.abs(u - mid) / (mid - b[2]), 0, 1) : R.custom === 'glasshouse' ? y + R.h : H, [{ to: 99, skin }], [...doors, ...windowsOf(R, side)], { flip: true, cuts: gable ? [mid] : [] })
    }
    if (R.crown && R.custom !== 'dome' ) continue
    const roof = [[b[0] - off.w, b[2] - off.n], [b[1] + off.e, b[2] - off.n], [b[1] + off.e, b[3] + off.s], [b[0] - off.w, b[3] + off.s]], holes = R.sky.map(([x0, x1, z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]])
    const D = ROTUNDA; if (id === 'dom') holes.push(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [D.x + Math.cos(a) * (D.r + .9), D.z + Math.sin(a) * (D.r + .9)] }))
    // (no roof where another room stands on it: it would lie over that room's stairwell, and over the water in its pool)
    if (id === 'spiral') holes.push(tuck(rect(...ROOMS.lykta.box), [b[0] - off.w, b[1] + off.e, b[2] - off.n, b[3] + off.s], .01))
    if (id === 'lutande') continue
    m.flat(roof, H - .16, { c: 0x8f948f, surf: 'stone', r: .95 }, { holes })
    if (id === 'dom') { const pr = []; for (let i = 0; i <= 14; i++) { const t = Math.acos(D.eye / (D.r + .9)) * i / 14; pr.push([(D.r + .9) * Math.cos(t), D.top + .7 + (D.crown - D.top) * Math.sin(t)]) } m.lathe(D.x, D.z, pr, { c: 0x8fc0a8, surf: 'plain', r: .5 }, { seg: 56 }) }
  }
  // (the long ways between rooms that stand apart)
  for (const p of PORTALS) if (p.hi - p.lo > 2 && !p.see) { const b = p.box, x = p.at === 'x'; m.block(x ? [b[0], b[1], b[2] - .3, b[3] + .3] : [b[0] - .3, b[1] + .3, b[2], b[3]], -.4, p.y + p.h + .4, { c: 0xe9e4d8, surf: 'plaster', r: .85 }, x ? 'nsu' : 'ewu') }
  // trees: birches and pines near, a wood of them behind
  const C = new Cards(), parts = [], clear = (x, z) => !boxes.some(b => x > b[0] - 5 && x < b[1] + 5 && z > b[2] - 5 && z < b[3] + 5) && !(x > 5 && x < 29 && z > 28 && z < 58) && !(z > 28 && z < 35 && x > -50 && x < 46), n = low ? 46 : 84
  for (let i = 0, k = 0; i < n * 8 && k < n; i++) {
    const a = r.range(0, 6.283), d = r.range(.5, 1.12), x = -5 + Math.cos(a) * 134 * d, z = -32 + Math.sin(a) * 82 * d
    if (!clear(x, z)) continue
    k++
    const white = r() < .6; tree(parts, C, x, groundAt(x, z), z, r.range(7, 11.5), r, { bark: white ? 0xe6e3da : 0x7d6048, n: low ? 90 : 170, crown: white ? .28 : .36, tint: white ? 0xf4ffd8 : 0xdfeccb })
    for (let q = 0; q < 7; q++) { const b = r.range(0, 6.28), e = r.range(.3, 2.4); grass(C, x + Math.cos(b) * e, groundAt(x, z) - .05, z + Math.sin(b) * e, r.range(.5, 1.1), r, { kind: q % 3 ? 'grass' : 'heather', n: 2 }) }
  }
  // the wood on the hills: whole trees, two cards each, thicker the farther up
  for (let i = 0; i < (low ? 420 : 900); i++) { const a = r.range(0, 6.283), d = 1.16 + Math.sqrt(r()) * .95, x = -5 + Math.cos(a) * 134 * d, z = -32 + Math.sin(a) * 88 * d; if (!clear(x, z)) continue; const y = groundAt(x, z) - .3, pine = r() < .55 && !(x < -70 && z < -60), h = pine ? r.range(11, 19) : r.range(8, 13), b = r.range(0, 3.14), s = r.range(.62, .95); for (const q of [b, b + 1.57]) C.add(pine ? 'spruce' : 'birch', x, y, z, Math.cos(q) * 1e-3, 1, Math.sin(q) * 1e-3, h, h, { sway: .3, nor: [Math.cos(a) * -.3, .9, Math.sin(a) * -.3], shade: s, glow: .2 }) }
  // meadow along the glass, where one stands close to it
  for (let i = 0; i < (low ? 700 : 2200); i++) { const b = boxes[Math.floor(r() * boxes.length)], side = r() < .5, x = side ? r.range(b[0] - 6, b[1] + 6) : r() < .5 ? b[0] - r.range(1, 6) : b[1] + r.range(1, 6), z = side ? r() < .5 ? b[2] - r.range(1, 6) : b[3] + r.range(1, 6) : r.range(b[2] - 6, b[3] + 6); if (boxes.some(q => x > q[0] - .7 && x < q[1] + .7 && z > q[2] - .7 && z < q[3] + .7) || z > 27 || x > -4 && x < 49 && z > -67 && z < -62) continue; grass(C, x, groundAt(x, z), z, r.range(.3, .75), r, { kind: r() < .22 ? 'heather' : 'grass', n: 2 }) }
  for (const p of parts) m.take(p)
  m.cards(C)
  // (a clipped hedge along the great window)
  for (let x = -2; x < 48; x += 5.1) m.add(soft(4.6, .7, .8, .2, 3), 0x46662f, { x: x + 2.3, y: -.35, z: -68 }, 'soil', { relief: 1.2 })
  const solid = S.outdoor(), leafy = S.foliage({ outside: true }), geos = m.finish()
  for (const [k, g] of Object.entries(geos)) { g.deleteAttribute('probe'); const o = new THREE.Mesh(g, k === 'card' ? leafy : solid); o.name = 'outside-' + k; o.matrixAutoUpdate = false; o.receiveShadow = true; group.add(o) }
  S.uniforms.snow.value = winter ? 1 : 0
  return { group, update(clock, c) { S.uniforms.snow.value = c.winter } }
}
