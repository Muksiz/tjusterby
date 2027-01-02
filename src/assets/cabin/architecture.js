// The cabin itself: log walls inside and out, boards, wallpaper and tiles, windows and doors, floors, ceilings, the roof and
// its beams, the masonry with its fireplace and kitchen range, the stairs, the porch, the terrace and the glass veranda.
// Everything is read from the plan (world/cabin/cabinplan.js).
import * as THREE from 'three/webgpu'
import { CHIMNEY, DECK, HEARTH, HOUSE, OPENINGS, PORCH, ROOMS, STAIR, STEPS, lamp, leavesOf, roofAt } from '../../world/cabin/cabinplan.js'
import { bevel, drum, orb, pipe, ring, rod, slab, soft, turned } from '../home/pieces.js'
import { clip } from './kit.js'

export const PINE = 0xc79a64, HONEY = 0xb98650, OAK = 0xa87a4c, DARK = 0x6a4a31, WHITE = 0xece7da, CREAM = 0xe6dcc4, SAGE = 0x8a9b80, IRON = 0x26272a, BRASS = 0xc89c4e, STEEL = 0xb9bdbe, FALU = 0x7c4231, BRICK = 0x9a5a44
const HALF = Math.PI / 2, L = HOUSE.loft, RIDGE = HOUSE.eave + HOUSE.in * HOUSE.slope
// under the roof's lining, on both slopes
export const UNDER = [[0, 1, HOUSE.slope, RIDGE], [0, 1, -HOUSE.slope, RIDGE]]
// over it, in the hollow under the roof's boards, on the southern slope (s 1) or the northern (-1): where the chimneys' outer brick begins
const over = s => [[0, -1, -s * HOUSE.slope, -RIDGE - .12]]

// ---------- sheets ----------
// quads as a geometry: each { p: four corners, n: a normal or four, uv: four }
export function sheet(quads) {
  const pos = [], nor = [], uv = []
  for (const { p, n, uv: t } of quads) {
    // (its corners in the order that faces the way its normal does)
    const [a, b, c, d] = p, o = Array.isArray(n[0]) ? n[0] : n, e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]
    const out = (e[1] * f[2] - e[2] * f[1]) * o[0] + (e[2] * f[0] - e[0] * f[2]) * o[1] + (e[0] * f[1] - e[1] * f[0]) * o[2]
    for (const i of out < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); nor.push(...(Array.isArray(n[0]) ? n[i] : n)); uv.push(...(t ? t[i] : [0, 0])) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return g
}
// a printed pattern laid over [u0, u1] × [v0, v1] in tiles T wide: P(u, v) → the corner, n: the normal
export function tiled(u0, u1, v0, v1, T, P, n, flip = false) {
  const q = [], cut = (a, b) => { const o = [a]; for (let k = Math.floor(a / T) + 1; k * T < b - 1e-6; k++) o.push(k * T); o.push(b); return o }, us = cut(u0, u1), vs = cut(v0, v1)
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) {
    const a = us[i], b = us[i + 1], c = vs[j], d = vs[j + 1], U = Math.floor(a / T + 1e-6) * T, V = Math.floor(c / T + 1e-6) * T, t = (u, v) => [(u - U) / T, (v - V) / T]
    const p = [P(a, c), P(b, c), P(b, d), P(a, d)], uv = [t(a, c), t(b, c), t(b, d), t(a, d)]
    q.push(flip ? { p: p.reverse(), uv: uv.reverse(), n } : { p, uv, n })
  }
  return sheet(q)
}
// the openings in the wall whose face lies at c
const holesIn = (at, c, a, b) => OPENINGS.filter(o => o.at === at && Math.abs(o.c - c) < .16 && o.b > a + .02 && o.a < b - .02)
// [a, b] without the holes that cover height y
function runs(a, b, holes, y) {
  let list = [[a, b]]
  for (const h of holes) if (y > h.y0 && y < h.y1) list = list.flatMap(([p, q]) => h.b <= p || h.a >= q ? [[p, q]] : [[p, h.a], [h.b, q]].filter(([m, n]) => n - m > 1e-4))
  return list
}

// A wall's face: at, c: its plane; out: which way it looks (±1 along the other axis); from a to b, y0 to y1 ('roof': up to
// the roof). style: { log | bead | paper | tile | wash, color }, or bands of them from the floor up: [{ to, ... }]
export function face(B, { at, c, out, a, b, y0, y1, styles }) {
  const holes = holesIn(at, c, a, b), roof = y1 === 'roof', top = roof ? RIDGE : y1
  const P = at === 'z' ? (u, y, d = 0) => [u, y, c + out * d] : (u, y, d = 0) => [c + out * d, y, u], N = (d, s = 0) => at === 'z' ? [0, s, out * d] : [out * d, s, 0]
  // (which way round a corner list faces out)
  const flip = (at === 'z') !== (out > 0)
  const lay = (g, color, surf, opts) => { const h = roof ? clip(g, UNDER) : g; if (h) B.add(h, color, {}, surf, opts) }
  let from = y0
  for (const s of styles) {
    const to = Math.min(top, s.to ?? top), ys = [...new Set([from, to, ...holes.flatMap(h => [h.y0, h.y1])])].filter(y => y >= from - 1e-6 && y <= to + 1e-6).sort((p, q) => p - q)
    if (s.log) {
      const H = .2, R = s.bulge ?? .032, first = Math.floor((from - y0) / H)
      for (let k = first; y0 + k * H < to; k++) {
        const b0 = y0 + k * H, cuts = [...new Set([0, .1, .3, .7, .9, 1].map(t => b0 + t * H).concat(ys.filter(y => y > b0 && y < b0 + H)))].filter(y => y >= from - 1e-6 && y <= to + 1e-6).sort((p, q) => p - q), quads = []
        const depth = y => { const t = Math.min(1, Math.max(-1, (y - b0) / H * 2 - 1)); return R * Math.pow(Math.max(0, 1 - t * t), .55) }, slope = y => (depth(Math.min(b0 + H, y + .004)) - depth(Math.max(b0, y - .004))) / .008
        for (let i = 0; i + 1 < cuts.length; i++) {
          const p = cuts[i], q = cuts[i + 1]
          if (q - p < 1e-5) continue
          const n = y => { const d = Math.max(-2.2, Math.min(2.2, slope(y))), l = Math.hypot(1, d); return N(1 / l, -d / l) }, seed = k * 1.37 + a, uv = (u, y) => [(u + seed * 3.1) / 2.4, ((y - b0) * 1.25 + (k * .618 % 1)) / .5]
          for (const [m, r] of runs(a, b, holes, (p + q) / 2)) { const pts = [P(m, p, depth(p)), P(r, p, depth(p)), P(r, q, depth(q)), P(m, q, depth(q))], ns = [n(p), n(p), n(q), n(q)], t = [uv(m, p), uv(r, p), uv(r, q), uv(m, q)]; if (flip) { pts.reverse(); ns.reverse(); t.reverse() } quads.push({ p: pts, n: ns, uv: t }) }
        }
        if (quads.length) lay(sheet(quads), s.color, 'log', { own: true })
      }
    } else for (let i = 0; i + 1 < ys.length; i++) for (const [m, r] of runs(a, b, holes, (ys[i] + ys[i + 1]) / 2)) {
      const p = ys[i], q = ys[i + 1]
      if (q - p < 1e-5) continue
      if (s.paper) lay(tiled(m, r, p, q, s.T ?? .8, (u, y) => P(u, y), N(1), flip), 0xffffff, 'plaster', { art: s.paper, relief: .5 })
      else { const pts = [P(m, p), P(r, p), P(r, q), P(m, q)]; if (flip) pts.reverse(); lay(sheet([{ p: pts, n: N(1) }]), s.color, s.surf, s.opts) }
    }
    if (s.rail && to < top) for (const [m, r] of runs(a, b, holes, to)) { const [x, y, z] = P((m + r) / 2, to - .03, .012); B.add(bevel(at === 'z' ? r - m : .03, .06, at === 'z' ? .03 : r - m, .008), s.rail, { x, y, z }, 'plain', { rough: .5 }) }
    from = to
  }
  // the skirting board, and a bead in the ceiling's corner
  if (!styles.bare) for (const [m, r] of runs(a, b, holes, y0 + .05)) { const [x, y, z] = P((m + r) / 2, y0, .016); B.add(bevel(at === 'z' ? r - m : .022, .1, at === 'z' ? .022 : r - m, .006), styles.skirt ?? styles[0].rail ?? 0xd9d0bb, { x, y, z }, 'plain', { rough: .5 }) }
}

const bead = (color, more) => ({ surf: 'bead', color, ...more })
const LOGS = [{ log: true, color: 0xc49862 }]; LOGS.skirt = 0xa9794a
// what each room's walls are clad in (n, s: the long walls' sides; w, e)
const WALLS = {
  stuga: LOGS,
  kok: Object.assign([bead(0xe8e0cb)], { skirt: 0x8a9b80 }),
  skafferi: Object.assign([bead(0xe3dac2)], { skirt: 0x9a8a6c }),
  hall: Object.assign([bead(0x9db0a8, { to: 1.12, rail: 0x7f958c }), { log: true, color: 0xdccfb4, bulge: .022 }], { skirt: 0x7f958c }),
  gang: Object.assign([bead(0x9db0a8, { to: 1.12, rail: 0x7f958c }), { log: true, color: 0xdccfb4, bulge: .022 }], { skirt: 0x7f958c }),
  arbetsrum: Object.assign([bead(0x6d543c, { to: .95, rail: 0x5a4430 }), { paper: 'paperGreen' }], { skirt: 0x5a4430 }),
  sovrum: Object.assign([bead(0xe9e4d6, { to: .9, rail: 0xefeadc }), { paper: 'paperRose' }], { skirt: 0xefeadc }),
  bad: Object.assign([{ surf: 'tile', color: 0xe9eee9, to: 1.35, rail: 0xb9cdc6 }, bead(0xa9c2b8)], { skirt: 0xd9e2dc }),
  barn: Object.assign([bead(0xeee8d6, { to: .85, rail: 0xd9a24c }), { paper: 'paperBlue', T: .7 }], { skirt: 0xeee8d6 }),
  loft: Object.assign([bead(0xd2aa74)], { skirt: 0xb08350 }),
  vind: Object.assign([{ surf: 'rough', color: 0x94795a }], { bare: true }),
}

// Walls no room's box gives: the kitchen goes round the pantry, and the corridor is open only towards the hall.
// { room: [the sides its box doesn't get, [{ at, c, out, a, b }]] }
const P = ROOMS.skafferi.box
const ODD = {
  kok: ['ne', [{ at: 'z', c: 1.16, out: 1, a: -7, b: P[0] - .12 }, { at: 'x', c: P[0] - .12, out: -1, a: 1.16, b: P[3] + .06 }, { at: 'z', c: P[3] + .06, out: 1, a: P[0] - .12, b: -.06 }, { at: 'x', c: -.06, out: -1, a: P[3] + .06, b: 4.8 }]],
  gang: ['', [{ at: 'z', c: 1.16, out: -1, a: 2.4, b: 4.4 }]],
}

function rooms(B) {
  for (const [id, styles] of Object.entries(WALLS)) {
    const r = ROOMS[id], [x0, x1, z0, z1] = r.box, open = r.open ?? '', tall = r.top === undefined, y1 = tall ? 'roof' : r.top, [not, more] = ODD[id] ?? ['', []]
    B.in(id, () => {
      // (the big room's long inner wall goes up to where the slope takes over)
      if (!(open + not).includes('n')) face(B, { at: 'z', c: z0, out: 1, a: x0, b: x1, y0: r.y, y1: tall ? roofAt(z0) : y1, styles })
      if (!open.includes('s')) face(B, { at: 'z', c: z1, out: -1, a: x0, b: x1, y0: r.y, y1: tall ? roofAt(z1) : y1, styles })
      face(B, { at: 'x', c: x0, out: 1, a: z0, b: z1, y0: r.y, y1, styles }); if (!not.includes('e')) face(B, { at: 'x', c: x1, out: -1, a: z0, b: z1, y0: r.y, y1, styles })
      for (const w of more) face(B, { ...w, y0: r.y, y1, styles })
    })
  }
  const flat = (id, [x0, x1, z0, z1], y, color, surf, opts) => B.in(id, () => B.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-HALF), color, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2 }, surf, opts))
  const laid = (id, [x0, x1, z0, z1], y, art, T, surf, opts) => B.in(id, () => B.add(tiled(x0, x1, z0, z1, T, (u, v) => [u, y, v], [0, 1, 0], true), 0xffffff, {}, surf, { art, ...opts }))
  const FLOOR = 0xb98a58
  flat('stuga', [-7.06, 0, -4.9, 1.1], 0, FLOOR, 'plank'); flat('kok', [-7.06, 0, 1.1, 4.9], 0, 0xa9b0a4, 'plank', { rough: .38 }); flat('skafferi', [-1.7, 0, 1.12, 3.08], .002, 0x9c8a6e, 'plank')
  flat('hall', [0, 2.46, 1.1, 4.9], 0, 0xa87a4c, 'plank'); flat('gang', [0, 4.46, -.36, 1.1], 0, 0xa87a4c, 'plank'); flat('arbetsrum', [0, 3.26, -4.9, -.36], 0, 0x8a6240, 'plank'); flat('sovrum', [3.26, 7.06, -4.9, -.36], 0, 0xd8d0bf, 'plank', { rough: .4 })
  flat('bad', [2.46, 4.46, 1.19, 4.9], 0, 0xdfe2da, 'hex'); flat('barn', [4.46, 7.06, -.36, 4.9], 0, 0xb08a5e, 'plank'); laid('veranda', [-6.3, -1.2, -8, -5], 0, 'floorCheck', 1.28, 'wood', { rough: .36, relief: .6 })
  // the loft's floor, with the stairs' hole in it
  for (const b of [[0, 7.06, -4.9, STAIR.head - .02], [0, STAIR.x0, STAIR.head - .02, 4.9], [STAIR.x1, 7.06, STAIR.head - .02, 4.9], [STAIR.x0, STAIR.x1, STAIR.foot, 4.9]]) flat('loft', b, L, 0xc39a66, 'plank')
  flat('vind', [-7.06, 0, 1.1, 4.9], L, 0x8f7452, 'rough')
  // ceilings of boards on beams
  const ceil = (id, [x0, x1, z0, z1], color, beam, n = 3, y = HOUSE.ceil) => B.in(id, () => {
    B.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(HALF), color, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2 }, 'bead')
    for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * (k + .5) / n; B.add(bevel(.13, .15, z1 - z0, .012), beam, { x, y: y - .14, z: (z0 + z1) / 2 }, 'log', { grain: 'z' }) }
  })
  ceil('kok', [-7, P[0] - .06, 1.16, 4.8], 0xe9e3d2, 0x9a6f45, 4); ceil('kok', [P[0] - .06, -.06, P[3] + .06, 4.8], 0xe9e3d2, 0x9a6f45, 1); ceil('hall', [.06, STAIR.x0, 1.16, 4.8], 0xe6dfcd, 0x9a6f45, 2); ceil('gang', [.06, 4.4, -.3, 1.16], 0xe6dfcd, 0x9a6f45, 4); ceil('arbetsrum', [.06, 3.2, -4.8, -.42], 0xc9b28a, 0x6a4a31, 3); ceil('sovrum', [3.32, 7, -4.8, -.42], 0xf0ebde, 0xe4dccb, 3)
  ceil('bad', [2.52, 4.4, 1.22, 4.8], 0xeef0ea, 0xe4dccb, 0); ceil('barn', [4.52, 7, -.3, 4.8], 0xf0ebde, 0xe4dccb, 3); ceil('skafferi', [-1.66, -.06, 1.16, 3.05], 0xe3dac2, 0x9a6f45, 0)
  // the hall over the stairs' foot and by their head, and the edges of the hole
  ceil('hall', [STAIR.x0, 2.46, STAIR.foot, 4.8], 0xe6dfcd, 0x9a6f45, 0); ceil('hall', [STAIR.x0, 2.46, 1.16, STAIR.head - .02], 0xe6dfcd, 0x9a6f45, 0)
  B.in('hall', () => { for (const [w, d, x, z] of [[.03, STAIR.foot - STAIR.head, STAIR.x0 - .012, (STAIR.foot + STAIR.head) / 2], [STAIR.x1 - STAIR.x0 + .1, .03, (STAIR.x0 + STAIR.x1) / 2, STAIR.foot + .012], [STAIR.x1 - STAIR.x0 + .1, .03, (STAIR.x0 + STAIR.x1) / 2, STAIR.head - .03]]) B.add(bevel(w, L - HOUSE.ceil + .02, d, .004), WHITE, { x, y: HOUSE.ceil - .005, z }, 'plain'); face(B, { at: 'x', c: 2.4, out: -1, a: STAIR.head, b: 4.8, y0: 2.5, y1: L, styles: Object.assign([bead(0xe6dfcd)], { bare: true }) }) })
  // a beam across the big room, and the floor's edge at the balcony
  B.in('stuga', () => {
    B.add(drum(.115, .125, 7.1, 14).rotateZ(-HALF), 0xa87846, { x: -7.05, y: 3.42, z: -3.1 }, 'log')
    B.add(bevel(.14, .26, 3.5, .014), 0x9a6f45, { x: -.035, y: L - .28, z: -.78 }, 'log', { grain: 'z' })
  })
}

// ---------- the roof ----------
function roof(B) {
  const { slope, in: zi } = HOUSE, a = Math.atan(slope), half = 5.85, l = half / Math.cos(a), x0 = -7.95, x1 = 7.95
  for (const s of [-1, 1]) {
    // its lining, by room; the rafters below it
    const lining = (id, xa, xb, za, zb, color, surf) => B.in(id, () => { const p = (x, z) => [x, roofAt(z), z], n = [0, -Math.cos(a), -s * Math.sin(a)], q = [p(xa, za), p(xb, za), p(xb, zb), p(xa, zb)]; B.add(sheet([{ p: s > 0 === zb > za ? q : q.reverse(), n, uv: null }]), color, {}, surf) })
    if (s < 0) lining('stuga', -7, -.06, 0, -zi, 0xd9b27c, 'bead'); else { lining('stuga', -7, -.06, 0, 1.1, 0xd9b27c, 'bead'); lining('vind', -7, -.06, 1.1, zi, 0x94795a, 'rough') }
    lining('loft', .06, 7, 0, s * zi, 0xe2c594, 'bead')
    const rafter = (id, x, z0, z1, color, w = .1) => B.in(id, () => { const m = (z0 + z1) / 2, d = Math.abs(z1 - z0) / Math.cos(a); B.at(x, roofAt(m) - .075, s * Math.abs(m), 0, () => B.add(bevel(w, .15, d, .012).translate(0, -.075, 0), color, {}, 'log', { grain: 'z' }), { rx: s * a }) })
    for (const x of [-5.9, -2.35, -1.2]) if (s < 0) rafter('stuga', x, 0, zi, 0xa87846); else { rafter('stuga', x, 0, 1.04, 0xa87846); rafter('vind', x, 1.16, zi, 0x7f6548) }
    for (const x of [1.3, 2.9, 4.6, 6.0]) rafter('loft', x, 0, zi, 0xb98a56)
    // over it: boards, felt shingles, the eaves' white boards, a gutter
    B.at(0, RIDGE + .24, 0, 0, () => {
      B.at(0, 0, 0, 0, () => {
        B.add(slab(x1 - x0 - .02, .05, l + .02).translate(0, 0, s * l / 2), 0x7c4a38, {}, 'shingle', { scale: 1.1 })
        B.add(slab(x1 - x0 - .06, .03, l - .04).translate(0, -.035, s * l / 2), 0xd9d2c0, {}, 'bead')
        for (const x of [x0 + .02, x1 - .02]) { B.add(bevel(.04 + s * .002, .24, l + .04).translate(0, -.2, s * l / 2), WHITE, { x }, 'wood', { rough: .6 }); B.add(bevel(.09, .035, l + .06).translate(0, .045, s * l / 2), 0x3a3632, { x }, 'plain') }
        // a little moss
        for (let k = 0; k < 26; k++) { const u = (Math.sin(k * 12.9) * .5 + .5) * (x1 - x0 - 1) + x0 + .5, v = (Math.sin(k * 7.3 + 2) * .5 + .5) * l * .94; B.add(new THREE.SphereGeometry(.05 + (k % 4) * .03, 7, 4, 0, 7, 0, 1.5), k % 3 ? 0x6d7a3c : 0x86904a, { x: u, y: .045, z: s * v, sy: .35, sx: 1.6 }, 'fur') }
      }, { rx: s * a })
    })
    const zg = s * (half + .07), yg = RIDGE + .24 - half * slope - .06, seg = 14
    B.add(new THREE.CylinderGeometry(.065, .065, x1 - x0, seg, 1, true, 0, Math.PI).rotateZ(HALF), 0xd9d4c8, { y: yg, z: zg, rx: Math.PI }, 'plain', { rough: .4 })
    B.add(new THREE.CylinderGeometry(.06, .06, x1 - x0, seg, 1, true, 0, Math.PI).rotateZ(HALF), 0xb9b4a6, { y: yg, z: zg, rx: Math.PI, sy: -1 }, 'plain')
    for (const x of [x0 + .25, x1 - .25]) B.add(pipe([[x, yg - .05, zg], [x, yg - .25, zg], [x, yg - .5, zg - s * .72], [x, yg - .8, zg - s * .8], [x, HOUSE.ground + .55, zg - s * .8], [x, HOUSE.ground + .42, zg - s * .6]].map(([p, q, r]) => [Math.sign(p) * 7.36, q, r]), .042, 30, 9), 0xd9d4c8, {}, 'plain', { rough: .4 })
  }
  for (const s of [-1, 1]) B.add(bevel(x1 - x0 + .04, .03, .2, .006), 0x3a3632, { y: RIDGE + .285, z: s * .085, rx: s * a }, 'plain')
}

// ---------- the outside of the logs ----------
function shell(B) {
  const y0 = HOUSE.ground + .32, red = Object.assign([{ log: true, color: FALU, bulge: .045 }], { bare: true })
  face(B, { at: 'z', c: -5, out: -1, a: -7.2, b: 7.2, y0, y1: HOUSE.eave - .02, styles: red }); face(B, { at: 'z', c: 5, out: 1, a: -7.2, b: 7.2, y0, y1: HOUSE.eave - .02, styles: red })
  face(B, { at: 'x', c: -7.2, out: -1, a: -5, b: 5, y0, y1: 'roof', styles: red }); face(B, { at: 'x', c: 7.2, out: 1, a: -5, b: 5, y0, y1: 'roof', styles: red })
  // the corners, where the logs cross: their ends stand out by turns; white boards over the lower two
  for (const x of [-7.1, 7.1]) for (const z of [-4.9, 4.9]) for (let k = 0; k < 19; k++) { const y = y0 + .1 + k * .2, sx = Math.sign(x), sz = Math.sign(z); if (k % 2) B.add(drum(.1, .1, .36, 12).rotateZ(-HALF), 0x7c2d22, { x: x + (sx > 0 ? .05 : -.41), y, z }, 'log'); else B.add(drum(.1, .1, .36, 12).rotateX(HALF), 0x7c2d22, { x, y, z: z + (sz > 0 ? .05 : -.41) }, 'log') }
  // granite under it, stone by stone
  let n = 0
  const stones = (at, c, a, b) => { let u = a; while (u < b - .05) { const w = Math.min(b - u, .5 + Math.abs(Math.sin(++n * 2.3)) * .55), x = u + w / 2, y = -1.15; const g = soft(at === 'z' ? w - .02 : .5, y0 - y, at === 'z' ? .5 : w - .02, .05); B.add(g, [0x9a9690, 0x8a8782, 0xa39b90, 0x7f7f7c][n % 4], at === 'z' ? { x, y, z: c } : { x: c, y, z: x }, 'granite'); u += w } }
  stones('z', -4.85, -7.2, 7.2); stones('z', 4.85, -7.2, 7.2); stones('x', -6.98, -5, 5); stones('x', 6.98, -5, 5)
  B.add(bevel(14.6, .05, 10.2, .01), 0x5a2a20, { y: y0 - .04 }, 'wood')
  // the ventilation holes a cat would like
  for (const x of [-4.4, 5]) B.add(bevel(.34, .2, .03, .004), 0x1c1a18, { x, y: HOUSE.ground + .02, z: 5.115 }, 'plain')
}

// ---------- windows and doors ----------
const along = (o, B, fn) => { const m = (o.a + o.b) / 2; if (o.at === 'z') B.at(m, 0, o.c, 0, fn); else B.at(o.c, 0, m, -HALF, fn) }
// Seen in the opening's own frame: x along the wall, z through it. ins: which way the room is
function windowIn(B, o, room) {
  const w = o.b - o.a, h = o.y1 - o.y0, t = o.t, ins = o.at === 'z' ? -Math.sign(o.c) : Math.sign(o.c), mid = o.y0 + h / 2, paint = room === 'arbetsrum' ? 0xd9ccb0 : WHITE, O = { rough: .42 }
  const inT = ins * (t / 2 + .035), outT = -ins * (t / 2 + .055)
  along(o, B, () => {
    B.in(room, () => {
      // the lining, a deep sill with a nosing, the casing
      for (const s of [-1, 1]) B.add(bevel(.03, h - .03, t + .06, .004), paint, { x: s * (w / 2 - .015), y: o.y0 }, 'wood', O)
      B.add(bevel(w, .03, t + .06, .004), paint, { y: o.y1 - .03 }, 'wood', O); B.add(bevel(w + .24, .035, t + .17, .01), paint, { y: o.y0 - .02, z: ins * .09 }, 'wood', O)
      for (const s of [-1, 1]) B.add(bevel(.095, h + .1, .024, .006), paint, { x: s * (w / 2 + .04), y: o.y0 - .02, z: inT }, 'wood', O)
      B.add(bevel(w + .26, .12, .03, .008), paint, { y: o.y1 - .005, z: inT }, 'wood', O); B.add(bevel(w + .3, .025, .05, .006), paint, { y: o.y1 + .11, z: inT }, 'wood', O)
      // two leaves, their bars and panes, hooks and hinges
      const leaves = w > .8 ? 2 : 1, lw = (w - .06) / leaves, z = -ins * .035
      for (let k = 0; k < leaves; k++) {
        const x = (k - (leaves - 1) / 2) * lw, cols = Math.max(1, Math.round(o.cols / leaves)), rows = o.rows
        for (const s of [-1, 1]) B.add(bevel(.045, h - .06, .042, .006), paint, { x: x + s * (lw / 2 - .0225), y: o.y0 + .03, z }, 'wood', O)
        for (const y of [o.y0 + .03, o.y1 - .075]) B.add(bevel(lw - .09, .045, .042, .006), paint, { x, y, z }, 'wood', O)
        for (let i = 1; i < cols; i++) B.add(bevel(.02, h - .15, .026, .005), paint, { x: x - lw / 2 + .045 + (lw - .09) * i / cols, y: o.y0 + .075, z }, 'wood', O)
        for (let i = 1; i < rows; i++) B.add(bevel(lw - .09, .02, .026, .005), paint, { x, y: o.y0 + .065 + (h - .15) * i / rows, z }, 'wood', O)
        B.glass(new THREE.PlaneGeometry(lw - .09, h - .15), 0xeaf2f0, { x, y: mid, z })
        if (leaves > 1) B.add(rod([x - Math.sign(x) * (lw / 2 - .02), o.y0 + .2, z + ins * .024], [x - Math.sign(x) * (lw / 2 - .02), o.y0 + .27, z + ins * .04], .004, 6), BRASS, {}, 'brushed')
        for (const y of [o.y0 + .16, o.y1 - .2]) B.add(drum(.007, .007, .06, 8), BRASS, { x: x + (leaves > 1 ? Math.sign(x) : 1) * (lw / 2 - .004), y, z: z + ins * .02 }, 'brushed')
      }
    })
    // white boards outside, a drip over them
    B.in('ute', () => {
      for (const s of [-1, 1]) B.add(bevel(.13, h + .12, .03, .006), WHITE, { x: s * (w / 2 + .055), y: o.y0 - .06, z: outT }, 'wood', { rough: .55 })
      B.add(bevel(w + .25, .13, .032, .006), WHITE, { y: o.y0 - .13, z: outT }, 'wood', { rough: .55 }); B.add(bevel(w + .3, .17, .034, .006), WHITE, { y: o.y1 - .01, z: outT }, 'wood', { rough: .55 }); B.add(bevel(w + .4, .022, .12, .005), 0x3a3632, { y: o.y1 + .16, z: outT - ins * .03, rx: -ins * .22 }, 'plain'); B.add(bevel(w + .06, .02, .14, .005), WHITE, { y: o.y0 - .012, z: -ins * (t / 2 + .03), rx: -ins * .16 }, 'plain')
      if (o.y0 > 3) B.add(new THREE.CylinderGeometry(.001, .4, .26, 4, 1).rotateY(Math.PI / 4), WHITE, { y: o.y1 + .32, z: outT, sx: (w + .3) / .566, sz: .06 }, 'wood', { rough: .55 })
    })
  })
}
// a panelled leaf: hung at the origin, reaching along +x
export function leaf(B, w, h, color, { lit = false, latch = 0x2b2b2d } = {}) {
  const t = .036, O = { rough: .45 }, st = .1
  for (const x of [st / 2, w - st / 2]) B.add(bevel(st, h, t, .005), color, { x, y: .01 }, 'wood', O)
  for (const [y, k] of [[.01, .2], [h * .42, .13], [h - .1, .11]]) B.add(bevel(w - st * 2, k, t, .005), color, { x: w / 2, y, z: 0 }, 'wood', O)
  B.add(bevel(.08, h * .42 - .2, t, .005), color, { x: w / 2, y: .21 }, 'wood', O)
  for (const s of [-1, 1]) B.add(bevel(w / 2 - st - .04, h * .42 - .2, .014, .006), color, { x: w / 2 + s * (w / 4 - st / 2 + .02), y: .21 }, 'wood', O)
  if (lit) { B.glass(new THREE.PlaneGeometry(w - st * 2, h * .5), 0xe6efec, { x: w / 2, y: h * .7 }); B.add(bevel(.022, h * .5, .026, .004), color, { x: w / 2, y: h * .45 }, 'wood', O); for (const k of [1, 2]) B.add(bevel(w - st * 2, .022, .026, .004), color, { x: w / 2, y: h * (.45 + k * .165) }, 'wood', O) } else { B.add(bevel(.08, h * .58 - .23, t, .005), color, { x: w / 2, y: h * .42 + .13 }, 'wood', O); for (const s of [-1, 1]) B.add(bevel(w / 2 - st - .04, h * .56 - .09, .014, .006), color, { x: w / 2 + s * (w / 4 - st / 2 + .02), y: h * .44 }, 'wood', O) }
  for (const s of [-1, 1]) { B.add(bevel(.035, .19, .006, .002), latch, { x: w - .05, y: h * .44, z: s * .021 }, 'brushed'); B.add(pipe([[w - .05, h * .49, s * .024], [w - .05, h * .49, s * .06], [w - .065, h * .49, s * .066], [w - .15, h * .487, s * .062]], .0085, 12, 8), BRASS, {}, 'brushed') }
  for (const y of [h * .14, h * .84]) B.add(drum(.011, .011, .1, 10), latch, { x: -.004, y }, 'brushed')
}
// the open leaves of one of the plan's doors
export const hang = (B, room, id, color, opts) => B.in(room, () => { for (const { x, y, z, ry, w, h } of leavesOf(id)) B.at(x, y, z, ry, () => leaf(B, w, h, color, opts)) })
const ROOM_OF = { n1: 'stuga', n2: 'stuga', v1: 'stuga', v3: 'stuga', n3: 'arbetsrum', n4: 'sovrum', o1: 'sovrum', v2: 'kok', s1: 'kok', v4: 'vind', o2: 'barn', s3: 'barn', o3: 'loft', s2: 'bad', verandadorr: 'stuga', ytterdorr: 'hall', valv: 'stuga', gangvalv: 'gang', koksdorr: 'hall', skafferidorr: 'kok', arbetsdorr: 'gang', sovdorr: 'gang', baddorr: 'gang', barndorr: 'gang', balkong: 'loft', vindsdorr: 'loft' }
function openings(B) {
  for (const o of OPENINGS) {
    const room = ROOM_OF[o.id]
    if (o.kind === 'window') { windowIn(B, o, room); continue }
    const w = o.b - o.a, h = o.y1 - o.y0, t = o.t + .07, frame = o.kind === 'arch' ? 0xa87846 : o.id === 'ytterdorr' ? WHITE : 0xe4ddcb
    along(o, B, () => B.in(room, () => {
      for (const s of [-1, 1]) B.add(bevel(.035, h - .035, t, .005), frame, { x: s * (w / 2 - .0175), y: o.y0 }, 'wood', { rough: .5 })
      B.add(bevel(w, .035, t, .005), frame, { y: o.y1 - .035 }, 'wood', { rough: .5 })
      for (const e of [-1, 1]) { const z = e * (t / 2 + .004); if (o.id === 'balkong') continue; for (const s of [-1, 1]) B.add(bevel(.1, h + .02, .022, .006), frame, { x: s * (w / 2 + .035), y: o.y0, z }, 'wood', { rough: .5 }); B.add(bevel(w + .2, .12, .026, .008), frame, { y: o.y1 - .005, z }, 'wood', { rough: .5 }) }
      if (o.y0 === 0 && o.kind !== 'arch') B.add(bevel(w - .04, .022, t + .03, .008), 0x8a623c, { y: 0 }, 'wood')
      if (o.kind === 'arch' && o.id !== 'balkong') for (const s of [-1, 1]) B.add(rod([s * (w / 2 - .02), o.y1 - .28, 0], [s * (w / 2 - .3), o.y1 - .03, 0], .035, 8), frame, {}, 'wood')
    }))
    hang(B, room, o.id, o.kind === 'glassdoor' ? WHITE : o.id === 'ytterdorr' ? 0x3f6a6a : o.id === 'vindsdorr' ? 0x9a7c58 : room === 'kok' ? SAGE : 0xe4ddcb, { lit: o.kind === 'glassdoor' || !!o.lit })
  }
}

// ---------- the masonry ----------
// a block's front with an arched mouth: [x0, x1] × [y0, y1], the mouths { x0, x1, y0, y1, arch }, z deep
function mouthed(x0, x1, y0, y1, mouths, depth) {
  const s = new THREE.Shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => new THREE.Vector2(...p)))
  for (const m of mouths) { const p = new THREE.Path(), r = (m.x1 - m.x0) / 2, k = m.arch ?? 0; p.moveTo(m.x0, m.y0); p.lineTo(m.x1, m.y0); p.lineTo(m.x1, m.y1 - k); if (k) p.absellipse((m.x0 + m.x1) / 2, m.y1 - k, r, k, 0, Math.PI, false); p.lineTo(m.x0, m.y0); s.holes.push(p) }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 14 })
}
function masonry(B) {
  const { x0, x1, z0, z1, stack: S, top } = HEARTH, mx = (x0 + x1) / 2, W = 0xefe9db
  B.in('stuga', () => {
    const m = { x0: mx - .46, x1: mx + .46, y0: .4, y1: 1.16, arch: .26 }
    B.add(mouthed(x0, x1, 0, 1.62, [m, { x0: mx - .4, x1: mx + .4, y0: .06, y1: .28 }], .55), W, { z: z0 }, 'whitewash')
    // the firebox: soot-black brick, the grate, the mouth's ring of bricks
    B.add(bevel(1.3, 1.4, .06, .004), 0x3a2620, { x: mx, y: .2, z: z0 + .56 }, 'brick'); B.add(slab(.98, .03, .6), 0x57392e, { x: mx, y: .38, z: z0 + .3 }, 'brick')
    B.add(slab(.9, .012, .53), 0x1c1614, { x: mx, y: .402, z: z0 + .28 }, 'brick'); for (const s of [-1, 1]) B.add(slab(.012, .52, .5), 0x241a17, { x: mx + s * .452, y: .4, z: z0 + .29 }, 'brick')
    for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; B.add(bevel(.098, .13, .13, .008).translate(0, -.0, 0), i % 2 ? 0x9a5a44 : 0x834835, { x: mx + Math.cos(a) * .5, y: m.y1 - m.arch + Math.sin(a) * .3, z: z0 - .015, rz: a - HALF }, 'brick') }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B.add(bevel(.12, .07, .13, .008), i % 2 ? 0x9a5a44 : 0x834835, { x: mx + s * .52, y: .4 + i * .079, z: z0 - .015 }, 'brick')
    for (const x of [x0 + .03, x1 - .03]) B.add(slab(.06, 1.62, .6), W, { x, z: z0 + .83 }, 'whitewash')
    // hearthstone, the shelf over it: half a log on two stones
    B.add(soft(1.9, .07, .56, .02), 0x7f7c78, { x: mx, y: .0, z: z0 - .1 }, 'granite'); B.add(soft(1.06, .06, .2, .015), 0x7f7c78, { x: mx, y: .35, z: z0 - .05 }, 'granite')
    B.add(soft(2.2, .13, .34, .04), 0x8a5f38, { x: mx, y: 1.49, z: z0 - .04 }, 'log', { grain: 'x' }); for (const s of [-1, 1]) B.add(soft(.14, .22, .2, .03), 0x8a8782, { x: mx + s * .8, y: 1.28, z: z0 - .06 }, 'granite')
    // the breast, narrowing to the stack, and a niche for the matches
    const br = [[x0, 1.62], [x1, 1.62], [x1, 1.8], [S.x1, 2.35], [S.x1, 6.3], [S.x0, 6.3], [S.x0, 2.35], [x0, 1.8]], sh = new THREE.Shape(br.map(p => new THREE.Vector2(...p)))
    const g = clip(new THREE.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: false }).translate(0, 0, .38), UNDER)
    B.add(g, W, {}, 'whitewash')
    B.add(bevel(.2, .16, .012, .003), IRON, { x: mx, y: 2.75, z: .372 }, 'brushed'); B.add(orb(.012), BRASS, { x: mx + .06, y: 2.83, z: .36 }, 'brushed')
    B.add(bevel(.74, .18, .012, .003), IRON, { x: mx, y: .08, z: z0 - .012 }, 'plain')
  })
  B.in('kok', () => {
    const r = { x0: -5.5, x1: -4.42, y0: .1, y1: .86 }, oven = { x0: -4.24, x1: -3.74, y0: 1.02, y1: 1.5, arch: .16 }, wood = { x0: -4.24, x1: -3.74, y0: .12, y1: .62, arch: .14 }
    B.add(mouthed(x0, x1, 0, 2.5, [{ x0: -5.5, x1: -4.42, y0: .0001, y1: 1.62, arch: .22 }, oven, wood], .5), W, { z: z1 - .5 }, 'whitewash')
    B.add(bevel(1.98, 2.5, .1, .004), 0xd9d0bd, { x: mx, y: 0, z: z1 - .58 }, 'whitewash'); B.add(bevel(1.08, .5, .02, .004), 0xe9eee9, { x: -4.96, y: .92, z: z1 - .49 }, 'tile')
    B.add(slab(.5, .02, .5), 0x6a4a3c, { x: -3.99, y: 1.015, z: z1 - .25 }, 'brick'); B.add(slab(.5, .02, .5), 0x6a4a3c, { x: -3.99, y: .115, z: z1 - .25 }, 'brick')
    // the oven's iron door, ajar on nothing: shut, with its latch
    B.add(mouthed(-.24, .24, 0, .46, [], .02), IRON, { x: -3.99, y: 1.03, z: z1 - .03 }, 'plain', { rough: .55, metal: .5 }); B.add(rod([-4.1, 1.24, z1 + .02], [-3.88, 1.24, z1 + .02], .008, 8), BRASS, {}, 'brushed'); for (const y of [1.12, 1.36]) B.add(rod([-4.23, y, z1 + .012], [-4.06, y, z1 + .012], .009, 6), IRON, {}, 'brushed')
    for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; B.add(bevel(.07, .1, .05, .006), i % 2 ? 0x9a5a44 : 0x834835, { x: -3.99 + Math.cos(a) * .3, y: 1.32 + Math.sin(a) * .2, z: z1 - .008, rz: a - HALF }, 'brick') }
    range(B, -4.96, z1 - .06, r)
    B.add(soft(2.02, .06, .4, .02), 0x7f7c78, { x: mx, y: -.02, z: z1 + .1 }, 'granite')
  })
  B.in('vind', () => B.add(clip(slab(S.x1 - S.x0, 3.2, S.z1 - 1.1).translate(mx, L, (S.z1 + 1.1) / 2), UNDER), 0xb5765a, {}, 'brick'))
  // the stack over the roof
  B.in('ute', () => {
    B.add(clip(slab(1.2, top - .02 - 5.6, 1.3).translate(mx, 5.6, (S.z0 + S.z1) / 2), over(1)), 0x9c4f38, {}, 'brick'); for (const [w, y, h] of [[1.32, top - .32, .1], [1.4, top - .22, .1], [1.3, top - .12, .12]]) B.add(bevel(w, h, w + .1, .01), 0x8f4631, { x: mx, y, z: 1.05 }, 'brick')
    for (const x of [-.28, .28]) B.add(drum(.12, .13, .26, 14), 0xb5684a, { x: mx + x, y: top, z: 1.05 }, 'plain', { rough: .9 }); B.add(bevel(1.3, .02, 1.4, .004), 0x3a3632, { x: mx, y: top + .42, z: 1.05 }, 'plain'); for (const s of [-1, 1]) for (const e of [-1, 1]) B.add(rod([mx + s * .58, top, 1.05 + e * .6], [mx + s * .58, top + .43, 1.05 + e * .6], .012, 6), IRON, {}, 'brushed')
    // (its black collar lies on the shingles)
    B.at(mx, RIDGE + .27 - 1.05 * HOUSE.slope, 1.05, 0, () => B.add(slab(1.36, .07, 1.72), 0x3a3632, {}, 'plain'), { rx: Math.atan(HOUSE.slope) })
    const c = CHIMNEY; B.add(clip(slab(.55, 1.88, .55).translate(c.x - .15, 5.7, c.z), over(-1)), 0x9c4f38, {}, 'brick'); B.add(bevel(.68, .1, .68, .01), 0x8f4631, { x: c.x - .15, y: 7.5, z: c.z }, 'brick')
  })
}
// the kitchen's iron range, its rings, doors and rail
function range(B, x, z) {
  const E = 0x2a2b2d, O = { rough: .42, metal: .45 }, w = 1.04
  B.add(bevel(w, .7, .5, .01), 0xe9e4d6, { x, y: .1, z: z - .21 }, 'plain', { rough: .2 }); B.add(bevel(w + .04, .035, .58, .008), E, { x, y: .8, z: z - .2 }, 'plain', O)
  for (const [u, r] of [[-.27, .13], [.2, .1]]) for (let k = 0; k < 3; k++) B.add(ring(r - k * .036, .006, 26, 6), k % 2 ? 0x3a3b3e : 0x1d1e20, { x: x + u, y: .834, z: z - .2 }, 'plain', O)
  for (const [u, y, dw, dh] of [[-.34, .52, .26, .22], [-.34, .16, .26, .28], [.16, .2, .56, .5]]) { B.add(bevel(dw, dh, .024, .006), E, { x: x + u, y, z: z + .045 }, 'plain', O); B.add(rod([x + u - dw * .3, y + dh - .05, z + .085], [x + u + dw * .3, y + dh - .05, z + .085], .007, 8), BRASS, {}, 'brushed'); for (const s of [-1, 1]) B.add(rod([x + u + s * dw * .27, y + dh - .05, z + .055], [x + u + s * dw * .27, y + dh - .05, z + .085], .005, 6), BRASS, {}, 'brushed') }
  B.glow(new THREE.PlaneGeometry(.13, .035), 0xff8a3a, { x: x - .34, y: .58, z: z + .06 }, .8)
  B.add(rod([x - w / 2, .77, z + .12], [x + w / 2, .77, z + .12], .011, 10), BRASS, {}, 'brushed'); for (const s of [-1, 1]) B.add(rod([x + s * (w / 2 - .04), .77, z + .06], [x + s * (w / 2 - .04), .77, z + .12], .008, 8), BRASS, {}, 'brushed')
  for (const s of [-1, 1]) for (const d of [0, -.4]) B.add(turned([[0, 0], [.03, 0], [.022, .03], [.03, .1], [0, .1]], 10), E, { x: x + s * (w / 2 - .06), z: z + d }, 'plain', O)
}
// the bedroom's round tiled stove, and its flue through the loft
function kakelugn(B) {
  const { x, z } = CHIMNEY
  B.in('sovrum', () => {
    B.add(turned([[0, 0], [.46, 0], [.46, .12], [.43, .14], [.4, .2], [.4, .2], [.4, .26], [.4, 1.55], [.4, 1.55], [.45, 1.58], [.45, 1.64], [.4, 1.66], [.38, 1.7], [.38, 2.12], [.38, 2.12], [.45, 2.16], [.47, 2.24], [.42, 2.28], [.42, 2.5], [0, 2.5]], 36), 0xeceee6, { x, z }, 'tile', { rough: .14, scale: 1.4 })
    for (const y of [.62, 1.08, 1.9]) B.add(ring(.402, .008, 40, 6), 0x6f9484, { x, y, z }, 'plain', { rough: .16 })
    for (let k = 0; k < 10; k++) for (const y of [.42, .85, 1.32, 1.92]) { const a = k / 10 * Math.PI * 2 + (y > 1 ? .3 : 0), r = y > 1.7 ? .384 : .404; B.add(new THREE.CircleGeometry(.035, 6), k % 2 ? 0x5f8a7c : 0xc7796a, { x: x + Math.sin(a) * r, y, z: z + Math.cos(a) * r, ry: a }, 'plain', { rough: .15 }) }
    // its brass doors stand ajar towards the bed
    B.at(x, 0, z, -2.35, () => { B.add(bevel(.34, .36, .05, .01), 0x1b1512, { y: .3, z: .385 }, 'plain'); B.glow(new THREE.PlaneGeometry(.26, .1), 0xff7a2a, { y: .37, z: .412 }, .7); for (const s of [-1, 1]) B.at(s * .17, .3, .41, s < 0 ? -.9 : .9, () => { B.add(bevel(.165, .36, .012, .004), BRASS, { x: -s * .083 }, 'brushed'); B.add(orb(.012), BRASS, { x: -s * .14, y: .18, z: .014 }, 'brushed') }) })
  })
  B.in('loft', () => { B.add(clip(drum(.17, .17, 3.6, 20).translate(x, L, z), UNDER), 0xe6e0d0, {}, 'whitewash'); B.add(turned([[.17, 0], [.24, 0], [.24, .04], [.17, .06]], 20), 0x7f7c78, { x, y: L, z }, 'granite') })
}

// ---------- the stairs ----------
function stairs(B) {
  const { x0, x1, foot, head, steps } = STAIR, run = (foot - head) / steps, rise = L / steps, w = x1 - x0 - .06, xm = (x0 + x1) / 2
  B.in('hall', () => {
    for (let i = 0; i < steps; i++) { const y = rise * (i + 1), z = foot - run * (i + .5); if (i < steps - 1) B.add(bevel(w, .035, run + .035, .01), 0xb98650, { x: xm, y: y - .035, z: z + .012 }, 'wood', { grain: 'x' }); B.add(bevel(w, rise - .035, .018, .003), 0xe6dfcd, { x: xm, y: y - rise, z: z + run / 2 - .01 }, 'wood') ; if (i < steps - 1) B.add(bevel(.5, .006, run - .03, .002), i % 2 ? 0x8a3a30 : 0x7f3a30, { x: xm, y, z: z + .012 }, 'rag') }
    const l = Math.hypot(foot - head, L), a = Math.atan2(L, foot - head)
    for (const x of [x0 + .02, x1 - .02]) B.at(x, 0, foot, 0, () => B.add(bevel(.035, .3, l, .006).translate(0, -.16, -l / 2), 0x9a6f45, {}, 'wood', { grain: 'z' }), { rx: a })
    // under them: boards, a small door to the broom cupboard
    const side = sheet([{ p: [[x0 - .012, 0, foot], [x0 - .012, 0, head], [x0 - .012, L - .2, head], [x0 - .012, .02, foot - .12]].reverse(), n: [-1, 0, 0] }]); B.add(side, 0x9db0a8, {}, 'bead')
    B.add(sheet([{ p: [[x1, 0, head - .02], [x0 - .02, 0, head - .02], [x0 - .02, 2.5, head - .02], [x1, 2.5, head - .02]], n: [0, 0, -1] }]), 0x9db0a8, {}, 'bead')
    B.add(bevel(.022, 1.2, .56, .005), 0x8aa097, { x: x0 - .02, y: .06, z: 1.85 }, 'wood'); B.add(orb(.018), BRASS, { x: x0 - .045, y: .72, z: 2.06 }, 'brushed')
    // the rail: turned balusters, a worn handrail, a newel
    for (let i = 0; i < steps - 1; i++) { const z = foot - run * (i + .5), y = rise * (i + 1); if (y > 1.72) break; B.stamp('baluster', baluster, x0 + .03, y, z) }
    B.add(rod([x0 + .03, .98, foot - .02], [x0 + .03, 2.45, foot - 1.6], .026, 12), 0x8a5f38, {}, 'wood')
    B.add(turned([[0, 0], [.055, 0], [.055, .2], [.035, .24], [.05, .5], [.032, .84], [.05, .9], [.05, 1.0], [.03, 1.02], [.055, 1.07], [.04, 1.13], [0, 1.15]], 18), 0x8a5f38, { x: x0 + .03, z: foot + .04 }, 'wood')
  })
  B.in('loft', () => {
    // round the hole, and along the balcony
    const rail = (xa, za, xb, zb) => { const l = Math.hypot(xb - xa, zb - za), n = Math.max(2, Math.round(l / .13)); for (let i = 0; i <= n; i++) B.stamp('baluster', baluster, xa + (xb - xa) * i / n, L, za + (zb - za) * i / n); B.add(rod([xa, L + .86, za], [xb, L + .86, zb], .03, 12), 0x8a5f38, {}, 'wood'); B.add(rod([xa, L + .03, za], [xb, L + .03, zb], .02, 8), 0x9a6f45, {}, 'wood') }
    rail(x0, head + .02, x0, foot + .04); rail(x0, foot + .04, x1 + .06, foot + .04); rail(.03, -2.46, .03, .91)
  })
}
const baluster = B => B.add(turned([[0, 0], [.018, 0], [.018, .06], [.011, .09], [.02, .2], [.022, .28], [.011, .42], [.011, .5], [.02, .62], [.014, .74], [.018, .78], [.018, .86], [0, .86]], 9), 0xe6dfcd, {}, 'wood', { rough: .5 })

// ---------- the porch, the terrace, the veranda ----------
function outside(B) {
  const G = HOUSE.ground, plankFloor = (p, color) => { const n = Math.round((p.z1 - p.z0) / .125); for (let i = 0; i < n; i++) B.add(bevel(p.x1 - p.x0, .035, .118, .005), color, { x: (p.x0 + p.x1) / 2, y: p.y - .035, z: p.z0 + (i + .5) * (p.z1 - p.z0) / n }, 'rough', { grain: 'x' }) }
  B.in('ute', () => {
    plankFloor(PORCH, 0xa89a84); plankFloor(DECK, 0xa3937c)
    for (const p of [PORCH, DECK]) { for (const x of [p.x0 + .1, (p.x0 + p.x1) / 2, p.x1 - .1]) for (const z of [p.z0 + (p === PORCH ? .4 : .1), p.z1 - (p === PORCH ? .1 : .5)]) B.add(soft(.26, .5, .26, .04), 0x8a8782, { x, y: G - .12, z }, 'granite'); const s = p === PORCH ? 1 : -1, z = p === PORCH ? p.z1 : p.z0; B.add(bevel(p.x1 - p.x0, .14, .03, .005), 0x8f8068, { x: (p.x0 + p.x1) / 2, y: p.y - .17, z: z + s * .012 }, 'rough'); for (const x of [p.x0, p.x1]) B.add(bevel(.03, .14, p.z1 - p.z0, .005), 0x8f8068, { x, y: p.y - .17, z: (p.z0 + p.z1) / 2 }, 'rough') }
    for (const s of STEPS) for (let i = 0; i < s.n; i++) { const up = s.y0 > s.y1, t = (i + .5) / s.n, z = up ? s.z0 + (s.z1 - s.z0) * t : s.z1 - (s.z1 - s.z0) * t, top = Math.max(s.y0, s.y1), y = top + (Math.min(s.y0, s.y1) - top) * (i + .55) / s.n; for (const e of [-1, 1]) B.add(bevel(s.x1 - s.x0, .04, .16, .006), 0xa89a84, { x: (s.x0 + s.x1) / 2, y: y - .04, z: z + e * .085 }, 'rough'); for (const x of [s.x0 + .06, s.x1 - .06]) B.add(bevel(.05, Math.max(.05, y - G + .1), .3, .004), 0x7f7058, { x, y: G - .14, z }, 'rough') }
    // the porch's roof on turned posts, its brackets and its carved edge
    const P = PORCH, ym = 2.35, sl = .5, xm = (P.x0 + P.x1) / 2, hw = 1.42
    for (const x of [P.x0 + .08, P.x1 - .08]) { B.add(turned([[0, 0], [.06, 0], [.06, .75], [.045, .8], [.052, .86], [.038, 1.4], [.045, 1.95], [.06, 2.0], [.06, 2.4], [0, 2.4]], 16), WHITE, { x, y: P.y, z: P.z1 - .1 }, 'wood', { rough: .55 }); const s = x < xm ? 1 : -1; for (let k = 0; k < 3; k++) B.add(pipe([[x + s * .05, 1.85 + k * .06, P.z1 - .1], [x + s * (.12 + k * .02), 2.05 + k * .05, P.z1 - .1], [x + s * .42, 2.3, P.z1 - .1]], .014, 10, 6), WHITE, {}, 'wood') }
    for (const s of [-1, 1]) B.at(xm, ym + hw * sl + .02, 5.8, 0, () => { const l = hw / Math.cos(Math.atan(sl)); B.add(slab(l, .05, 1.895).translate(s * l / 2, 0, .0775), 0x7c4a38, {}, 'shingle'); B.add(slab(l - .02, .025, 1.87).translate(s * l / 2, -.03, .065), 0xe6dfcd, {}, 'bead'); B.add(bevel(l, .16, .03, .005).translate(s * l / 2, -.12, 1.03), WHITE, {}, 'wood') }, { rz: -s * Math.atan(sl) })
    for (const n of [1, -1]) B.add(sheet([{ p: [[xm - hw + .1, ym + .02, 6.72], [xm + hw - .1, ym + .02, 6.72], [xm, ym + hw * sl - .04, 6.72], [xm, ym + hw * sl - .04, 6.72]], n: [0, 0, n] }]), FALU, {}, 'bead'); B.add(bevel(2.66, .12, .1, .01), WHITE, { x: xm, y: ym - .08, z: P.z1 - .1 }, 'wood')
    for (let i = 0; i < 17; i++) B.add(new THREE.CylinderGeometry(.045, .045, .02, 10).rotateX(HALF), WHITE, { x: xm - hw + .16 + i * (hw * 2 - .32) / 16, y: ym - .1, z: P.z1 - .04 }, 'wood')
    // benches with backs at both sides
    for (const [x, s] of [[P.x0 + .05, 1], [P.x1 - .05, -1]]) { B.add(bevel(.36, .035, 1.25, .008), 0x3f6a6a, { x: x + s * .2, y: P.y + .42, z: 5.75 }, 'wood', { grain: 'z' }); for (const z of [5.2, 6.3]) B.add(bevel(.3, .42, .035, .005), 0x3f6a6a, { x: x + s * .2, y: P.y, z }, 'wood'); for (let i = 0; i < 9; i++) B.add(bevel(.02, .46, .07, .005), WHITE, { x, y: P.y + .46, z: 5.2 + i * .138 }, 'wood'); B.add(bevel(.05, .04, 1.36, .008), WHITE, { x, y: P.y + .92, z: 5.75 }, 'wood') }
    // the terrace's rail (one post where two stretches meet)
    const post = (x, z) => B.add(bevel(.07, .95, .07, .008), 0xa3937c, { x, y: DECK.y, z }, 'rough'), bars = (xa, za, xb, zb) => { const l = Math.hypot(xb - xa, zb - za), n = Math.round(l / .12); if (xa === xb) post(xa, za); else if (xa < 1) post(xa, za); post(xb, zb); B.add(bevel(xa === xb ? .1 : l, .035, xa === xb ? l : .1, .008), 0xa3937c, { x: (xa + xb) / 2, y: DECK.y + .94, z: (za + zb) / 2 }, 'rough'); for (let i = 1; i < n; i++) B.add(slab(.028, .84, .028), 0xa3937c, { x: xa + (xb - xa) * i / n, y: DECK.y + .08, z: za + (zb - za) * i / n }, 'rough'); B.add(slab(xa === xb ? .03 : l, .05, xa === xb ? l : .03), 0xa3937c, { x: (xa + xb) / 2, y: DECK.y + .07, z: (za + zb) / 2 }, 'rough') }
    bars(DECK.x1 - .04, DECK.z0 + .04, DECK.x1 - .04, -5.1); bars(DECK.x1 - .04, DECK.z0 + .04, 2.62, DECK.z0 + .04); bars(.38, DECK.z0 + .04, -1.12, DECK.z0 + .04)
  })
  veranda(B)
  const lantern = (id, x, y, z, s) => B.in('ute', () => { B.add(bevel(.11, .012, .11, .002), IRON, { x, y: y - .1, z }, 'plain'); for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(slab(.008, .2, .008), IRON, { x: x + a * .048, y: y - .09, z: z + b * .048 }, 'plain'); B.add(new THREE.ConeGeometry(.095, .08, 4).rotateY(Math.PI / 4), IRON, { x, y: y + .15, z }, 'plain'); B.add(ring(.014, .003, 12, 5).rotateX(HALF), IRON, { x, y: y + .2, z }, 'plain'); for (const [w, d, dx, dz] of [[.09, 0, 0, .048], [.09, 0, 0, -.048], [0, .09, .048, 0], [0, .09, -.048, 0]]) B.glass(new THREE.PlaneGeometry(w || d, .18), 0xfff0d0, { x: x + dx, y: y + .01, z: z + dz, ry: d ? HALF : 0 }); B.glow(orb(.028, 1), 0xffc878, { x, y: y - .01, z, sy: 1.4 }, 1); if (s) B.add(pipe([[x, y + .21, z], [x, y + .3, z], [x, y + .3, z + s * .12], [x, y + .2, z + s * .16]], .008, 12, 6), IRON, {}, 'plain') })
  { const [x, y, z] = lamp('port'); lantern('port', x, y, z, -1) } { const [x, y, z] = lamp('terrass'); lantern('terrass', x, y, z, 1) } { const [x, y, z] = lamp('bastuport'); lantern('bastuport', x, y, z, 0) }
}
function veranda(B) {
  const [x0, x1, z0] = ROOMS.veranda.box, z1 = -5.05, O = { rough: .45 }, sill = .62, top = 2.16
  // a wall of glass: from (xa, za) to (xb, zb), n bays, a door left open in bay `gap`
  const glazed = (xa, za, xb, zb, n) => {
    const l = Math.hypot(xb - xa, zb - za), ry = Math.atan2(-(zb - za), xb - xa)
    B.at(xa, 0, za, ry, () => {
      const w = l / n
      B.in('veranda', () => {
        for (let i = 0; i <= n; i++) B.add(bevel(.08, top + .1, .1, .008), WHITE, { x: i * w, y: 0 }, 'wood', O)
        B.add(slab(l, sill, .05), 0xe6dfcd, { x: l / 2, y: 0 }, 'bead'); B.add(bevel(l, .035, .2, .01), WHITE, { x: l / 2, y: sill }, 'wood', O); B.add(bevel(l + .1, .12, .12, .01), WHITE, { x: l / 2, y: top }, 'wood', O)
        for (let i = 0; i < n; i++) {
          const x = (i + .5) * w, h = top - sill - .035, y = sill + .035, iw = w - .08
          for (const s of [-1, 1]) B.add(slab(.03, h, .035), WHITE, { x: x + s * (iw / 2 - .015), y }, 'wood', O)
          for (const v of [y, y + h - .42, y + h - .03]) B.add(slab(iw, .03, .031), WHITE, { x, y: v }, 'wood', O)
          for (const v of [1, 2]) B.add(slab(.016, .4, .025), WHITE, { x: x - iw / 2 + iw * v / 3, y: y + h - .42 }, 'wood', O)
          B.add(slab(.018, h - .42, .025), WHITE, { x, y }, 'wood', O)
          B.glass(new THREE.PlaneGeometry(iw, h - .4), 0xeaf2f0, { x, y: y + (h - .4) / 2 })
          // small coloured panes along the top, as an old veranda has
          for (let v = 0; v < 3; v++) B.glass(new THREE.PlaneGeometry(iw / 3 - .02, .37), [0xd8643c, 0xe8b84a, 0x5f9a8a, 0x6f8fc0, 0xe8b84a][(i * 3 + v * 2) % 5], { x: x - iw / 2 + iw * (v + .5) / 3, y: y + h - .215 }, { rough: .1 })
        }
      })
      B.in('ute', () => { B.add(slab(l + .06, sill + .02, .02), FALU, { x: l / 2, y: 0, z: -.036 * (ry === 0 ? 1 : 1) }, 'bead'); B.add(bevel(l + .14, .16, .03, .005), WHITE, { x: l / 2, y: top - .02, z: -.075 }, 'wood', O) })
    })
  }
  glazed(x0 - .05, z0 - .05, x1 + .05, z0 - .05, 6); glazed(x0 - .05, z1, x0 - .05, z0 - .05, 3)
  // the east end: a bay on each side of the open door onto the terrace
  const xe = x1 + .05
  B.in('veranda', () => {
    for (const [a, b] of [[z0 - .05, -6.95], [-6, z1]]) { const l = b - a, m = (a + b) / 2; B.add(slab(.05, sill, l - .02), 0xe6dfcd, { x: xe, y: 0, z: m }, 'bead'); B.add(bevel(.2, .035, l + .01, .01), WHITE, { x: xe, y: sill, z: m }, 'wood', O); for (const z of [a + .04, b - .04]) B.add(bevel(.1, top + .1, .08, .008), WHITE, { x: xe, y: 0, z }, 'wood', O); B.add(slab(.025, top - sill, .02), WHITE, { x: xe, y: sill, z: m }, 'wood', O); B.add(slab(.03, .03, l), WHITE, { x: xe, y: top - .45, z: m }, 'wood', O); B.glass(new THREE.PlaneGeometry(l, top - sill), 0xeaf2f0, { x: xe, y: (top + sill) / 2, z: m, ry: HALF }) }
    B.add(bevel(.12, .12, z1 - z0 + .15, .01), WHITE, { x: xe, y: top, z: (z0 + z1) / 2 }, 'wood', O)
    hang(B, 'veranda', 'terrassdorr', WHITE, { lit: true })
    // its roof seen from below, on thin rafters
    const za = -4.95, zb = z0 - .35, ya = 2.86, yb = 2.3, n = [0, -.97, -.22]
    B.add(sheet([{ p: [[x0 - .1, ya, za], [x1 + .1, ya, za], [x1 + .1, yb, zb], [x0 - .1, yb, zb]], n }]), 0xf0ebde, {}, 'bead')
    for (let i = 0; i < 7; i++) B.add(rod([x0 + .2 + i * .75, ya - .05, za], [x0 + .2 + i * .75, yb - .05, zb], .035, 6), WHITE, {}, 'wood')
    // (its two ends over the glass)
    for (const x of [x0 - .05, xe]) B.add(sheet([{ p: [[x, top + .1, z0 - .1], [x, top + .1, za], [x, ya, za], [x, yb + .05, z0 - .1]], n: [x < -4 ? 1 : -1, 0, 0] }]), 0xe6dfcd, {}, 'bead')
    face(B, { at: 'z', c: -5.02, out: -1, a: x0, b: x1, y0: 0, y1: 2.85, styles: Object.assign([bead(0xe6dfcd)], { bare: true }) })
  })
  B.in('ute', () => {
    const a = Math.atan2(.56, 3.3), l = Math.hypot(.56, 3.5)
    B.at((x0 + x1) / 2, 2.93, -4.95, 0, () => { B.add(slab(x1 - x0 + .5, .05, l).translate(0, 0, -l / 2), 0x7c4a38, {}, 'shingle'); B.add(bevel(x1 - x0 + .54, .14, .03, .005).translate(0, -.1, -l), WHITE, {}, 'wood') }, { rx: -a })
    for (const x of [x0 - .09, xe + .04]) B.add(sheet([{ p: [[x, top + .1, z0 - .1], [x, top + .1, -5], [x, 2.88, -5], [x, 2.36, z0 - .1]], n: [x < -4 ? -1 : 1, 0, 0] }, { p: [[x, 2.36, z0 - .1], [x, 2.88, -5], [x, top + .1, -5], [x, top + .1, z0 - .1]], n: [x < -4 ? -1 : 1, 0, 0] }]), FALU, {}, 'bead')
    for (let x = x0; x <= x1 + .1; x += .82) B.add(soft(.5, .75, .4, .05), 0x8a8782, { x, y: -.8, z: z0 + .1 }, 'granite'); for (let z = z0 + .7; z < -5; z += .8) B.add(soft(.4, .75, .5, .05), 0x95918a, { x: x0 + .12, y: -.8, z }, 'granite')
    B.add(slab(x1 - x0 + .2, .08, 2.95), 0x5a2a20, { x: (x0 + x1) / 2, y: -.09, z: -6.45 }, 'wood')
  })
}

export function buildCabinShell(B) {
  rooms(B); roof(B); B.in('ute', () => shell(B)); openings(B); masonry(B); kakelugn(B); stairs(B); outside(B)

}
