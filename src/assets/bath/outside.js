// What stands right outside the simhall's windows (issue #427): the outsides of the rooms themselves, the paving, a hedge and
// tall grass by the glass. Lit by the open sky alone, no baked light. The ground and the town beyond are town.js's.
import * as THREE from 'three/webgpu'
import { ROOMS, ROOM_IDS, PORTALS, ROTUNDA, UP, faceOf, portalsOf, sideOf } from '../../world/bathplan.js'
import { rect } from '../../world/bathshapes.js'
import { lotY } from '../../world/bathtown.js'
import { rng } from '../../world/geo.js'
import { drum, pipe, soft } from '../home/pieces.js'
import { Mesher, tuck, wall } from './kit.js'
import { Cards, grass } from './greens.js'
import { windowsOf } from './shell.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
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
  const C = new Cards()
  // meadow along the glass, where one stands close to it
  for (let i = 0; i < (low ? 700 : 2200); i++) { const b = boxes[Math.floor(r() * boxes.length)], side = r() < .5, x = side ? r.range(b[0] - 6, b[1] + 6) : r() < .5 ? b[0] - r.range(1, 6) : b[1] + r.range(1, 6), z = side ? r() < .5 ? b[2] - r.range(1, 6) : b[3] + r.range(1, 6) : r.range(b[2] - 6, b[3] + 6); if (boxes.some(q => x > q[0] - .7 && x < q[1] + .7 && z > q[2] - .7 && z < q[3] + .7) || z > 27 || x > -4 && x < 49 && z > -67 && z < -62) continue; grass(C, x, lotY(x, z), z, r.range(.3, .75), r, { kind: r() < .22 ? 'heather' : 'grass', n: 2 }) }
  m.cards(C)
  // (a clipped hedge along the great window)
  for (let x = -2; x < 48; x += 5.1) m.add(soft(4.6, .7, .8, .2, 3), 0x46662f, { x: x + 2.3, y: -.35, z: -68 }, 'soil', { relief: 1.2 })
  const solid = S.outdoor(), leafy = S.foliage({ outside: true }), geos = m.finish()
  for (const [k, g] of Object.entries(geos)) { g.deleteAttribute('probe'); const o = new THREE.Mesh(g, k === 'card' ? leafy : solid); o.name = 'outside-' + k; o.matrixAutoUpdate = false; o.receiveShadow = true; group.add(o) }
  S.uniforms.snow.value = winter ? 1 : 0
  return { group, update(clock, c) { S.uniforms.snow.value = c.winter } }
}
