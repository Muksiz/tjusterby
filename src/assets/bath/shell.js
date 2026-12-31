// The simhall's shells (issue #427): floors, walls, ceilings, windows, the ways between the rooms, the pools and their
// curbs, stairs, terraces and columns, all from the plan (world/bath/bathplan.js) and clad as skins.js says.
import { HALF_WIDTH, HEAD } from '../../world/bath/courses.js'
import * as THREE from 'three/webgpu'
import { COLUMNS, DECKS, PORTALS, POOLS, ROOMS, ROTUNDA, SPIRAL, STAIRS, TOP, UP, faceOf, portalsOf, sideOf } from '../../world/bath/bathplan.js'
import { archTop, circle, grow, rect } from '../../world/bath/bathshapes.js'
import { LAMPS } from '../../world/bath/bathlight.js'
import { bevel, drum, pipe, ring, rod, slab } from '../home/pieces.js'
import { along, archCuts, reveal, rim, triangulate, tuck, wall } from './kit.js'
import { ROOM_SKINS, SKINS } from './skins.js'

const CHROME = 0xd6dbde, FRAME = 0xf4f3ee, HALF = Math.PI / 2
const steel = { rough: .2, metal: .85 }
const _c = new THREE.Color(), _d = new THREE.Color()
const shade = (c, k) => _c.set(c).multiplyScalar(k).getHex()
const blend = (a, b, k) => _c.set(a).lerp(_d.set(b), k).getHex()

// ---------- windows ----------
// the openings of a room's windows on one side, over its floor
export const windowsOf = (r, side) => r.windows.filter(w => w.side === side).flatMap(w => {
  const [a, b] = w.a, n = w.gap ? w.n : 1, wide = (b - a - (n - 1) * (w.gap ?? 0)) / n
  return Array.from({ length: n }, (_, i) => ({ u0: a + i * (wide + (w.gap ?? 0)), u1: a + i * (wide + (w.gap ?? 0)) + wide, y0: r.y + w.y[0], y1: r.y + w.y[1], arch: w.arch, panes: w.gap ? Math.max(1, Math.round(wide / 1.7)) : w.n, bars: w.bars ?? (w.arch ? 1 : 0), hex: w.hex }))
})
// a pane and its bars in the plane at c
function glaze(m, at, c, o, { color = FRAME, surf = 'plain', bar = .07, deep = .12, inward = 1, rough = .35 } = {}) {
  const P = (u, y) => at === 'x' ? [c, y, u] : [u, y, c], put = (w, h, u, y, d = deep) => { const g = bevel(w, h, d, .008); if (at === 'x') g.rotateY(HALF); const [px, py, pz] = P(u, y); m.add(g, color, { x: px, y: py, z: pz }, surf, { rough }) }
  const us = archCuts(o)
  for (let i = 0; i + 1 < us.length; i++) if (us[i + 1] - us[i] > 1e-5) { const a = P(us[i], o.y0), b = P(us[i + 1], o.y0), d = P(us[i], archTop(o, us[i])), e = P(us[i + 1], archTop(o, us[i + 1])); if ((at === 'z') === (inward > 0)) m.pane(a, b, e, d); else m.pane(b, a, d, e) }
  if (o.hex) return hexes(m, at, c, o, color)
  const wide = o.u1 - o.u0, high = o.y1 - o.y0
  put(wide, bar, (o.u0 + o.u1) / 2, o.y0)
  if (!o.arch) put(wide, bar, (o.u0 + o.u1) / 2, o.y1 - bar)
  else m.add(pipe(us.map(u => P(Math.min(o.u1 - bar / 2, Math.max(o.u0 + bar / 2, u)), archTop(o, u) - bar / 2)), bar / 2, 40, 5), color, {}, surf, { rough })
  for (let i = 0; i <= o.panes; i++) { const u = o.u0 + bar / 2 + (wide - bar) * i / o.panes, top = archTop(o, Math.min(o.u1 - 1e-4, Math.max(o.u0 + 1e-4, u))); if (top - o.y0 > .1) put(bar, top - o.y0, u, o.y0, deep + .006) } // (a hair deeper than those across: where they meet, two alike would flicker)
  for (let i = 1; i <= o.bars; i++) { const y = o.arch ? o.y1 - Math.min(wide / 2, high) - bar / 2 : o.y0 + high * i / (o.bars + 1) - bar / 2; put(wide, bar * .85, (o.u0 + o.u1) / 2, y, deep * .8) }
}
// a wall of glass in six-sided cells (the jellyfish hall)
function hexes(m, at, c, o, color) {
  const R = 1.32, dx = R * Math.sqrt(3), dy = R * 1.5, P = (u, y) => at === 'x' ? [c, y, u] : [u, y, c], done = new Set()
  const cut = (u, y) => [Math.min(o.u1, Math.max(o.u0, u)), Math.min(o.y1, Math.max(o.y0, y))]
  for (let j = 0; o.y0 + j * dy < o.y1 + R; j++) for (let i = 0; o.u0 + i * dx < o.u1 + dx; i++) {
    const u = o.u0 + (i + (j % 2) * .5) * dx, y = o.y0 + j * dy
    for (let k = 0; k < 6; k++) {
      const p = k => cut(u + Math.sin(k / 6 * Math.PI * 2) * R, y + Math.cos(k / 6 * Math.PI * 2) * R), a = p(k), b = p(k + 1), l = Math.hypot(a[0] - b[0], a[1] - b[1])
      const key = [Math.round((a[0] + b[0]) * 20), Math.round((a[1] + b[1]) * 20)].join()
      if (l < .1 || done.has(key)) continue
      done.add(key); m.add(rod(P(...a), P(...b), .055, 6), color, {}, 'plain', { rough: .3 })
    }
  }
  const e = [[o.u0, o.y0], [o.u1, o.y0], [o.u1, o.y1], [o.u0, o.y1]]
  for (let k = 0; k < 4; k++) m.add(rod(P(...e[k]), P(...e[(k + 1) % 4]), .09, 8), color, {}, 'plain', { rough: .3 })
}

// ---------- railings ----------
// glass between posts along a line of [x, y, z] (their feet), a steel tube on top
export function railing(m, line, { h = 1.02, glass = true, step = 1.5 } = {}) {
  m.add(pipe(line.map(([x, y, z]) => [x, y + h, z]), .024, Math.max(2, line.length * 3), 10), CHROME, {}, 'brushed', steel)
  let carry = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2])
    const n = Math.max(1, Math.round(l / step))
    if (glass) for (let k = 0; k < n; k++) {
      const P = (t, y) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t], s = k / n + .03 / l, e = (k + 1) / n - .03 / l
      m.pane(P(s, .08), P(e, .08), P(e, h - .06), P(s, h - .06))
    }
    if (l < step * .7 && carry + l < step && i) { carry += l; continue }
    carry = 0
    for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; m.add(drum(.017, .017, h, 10), CHROME, { x, y, z }, 'brushed', steel); m.add(drum(.045, .045, .012, 14), CHROME, { x, y, z }, 'brushed', steel) }
  }
}

// ---------- pools ----------
const lineCut = (o, axis, c) => { // where the line at c crosses an outline: pairs along the other axis
  const k = axis === 'x' ? 0 : 1, out = []
  for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; if ((a[k] > c) !== (b[k] > c)) out.push(a[1 - k] + (b[1 - k] - a[1 - k]) * (c - a[k]) / (b[k] - a[k])) }
  return out.sort((a, b) => a - b)
}
// a triangle list clipped to lo <= p[k] <= hi
function clip(tris, k, lo, hi) {
  const out = []
  for (let i = 0; i < tris.length; i += 3) {
    let poly = [tris[i], tris[i + 1], tris[i + 2]]
    for (const [c, s] of [[lo, 1], [hi, -1]]) {
      const next = []
      for (let j = 0; j < poly.length; j++) { const a = poly[j], b = poly[(j + 1) % poly.length], da = (a[k] - c) * s, db = (b[k] - c) * s; if (da >= 0) next.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) } }
      poly = next
    }
    for (let j = 1; j + 1 < poly.length; j++) out.push(poly[0], poly[j], poly[j + 1])
  }
  return out
}
function subdivide(o, k, cs) {
  const out = []
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length]
    out.push(a)
    cs.filter(c => (a[k] - c) * (b[k] - c) < -1e-9).map(c => (c - a[k]) / (b[k] - a[k])).sort((p, q) => p - q).forEach(t => out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]))
  }
  return out
}
const depthOn = (pts, t, side = 0) => { // (at a riser: side < 0 the depth before it, > 0 after)
  let d = pts[0][1]
  for (let i = 1; i < pts.length; i++) { const [a, p] = pts[i - 1], [b, q] = pts[i]; if (b - a < 1e-6) { if (t > a + 1e-6 || Math.abs(t - a) < 1e-6 && side > 0) d = q; continue } if (t >= a - 1e-9) d = t >= b ? q : p + (q - p) * (t - a) / (b - a); if (t < b) break }
  return d
}
const WET = { 'neon|rosa': (x, z) => Math.abs(x - 20) < 1.1 && z > 23 && z < 24.6 }
function buildPool(m, p) {
  const K = SKINS[p.skin], y = p.y, box = ROOMS[p.room].box, basin = K.basin, round = p.outline.length > 30
  const deckBox = DECKS.find(d => d.room === p.room && d.y === y && y > 0)?.box ?? box
  const cuts = p.slope ? [...new Set(p.slope.pts.map(q => q[0]))] : [], axis = p.slope?.axis === 'x' ? 0 : 1
  // the sides that aren't there: into the niches, through the wet doorway
  const open = p.id === 'sned' ? (x, z) => Math.abs(z - 15) < .01 && [-82, -75.5, -69, -62.5].some(c => Math.abs(x - c) < 1.6) : p.open === 'n' ? (x, z) => Math.abs(z - 15) < .01 : p.id === 'neon' || p.id === 'rosa' ? WET['neon|rosa'] : null
  let line = p.outline
  if (p.id === 'sned') line = subdivide(line, 0, [-82, -75.5, -69, -62.5].flatMap(c => [c - 1.6, c + 1.6]))
  if (p.id === 'neon' || p.id === 'rosa') line = subdivide(line, 0, [18.9, 21.1])
  m.pool = p
  const bandSkin = { ...K.curb, c: blend(K.curb.c, basin.c, .35), r: .14 }
  const sides = (o, from, to, flip, smooth) => {
    // (a band of the curb's own tiles along the water's edge)
    m.band(o, (i, j) => Math.max(y - .32, to(o[i], j)), from, bandSkin, { flip, smooth, skip: open })
    m.band(o, (i, j) => to(o[i], j), (i, j) => Math.max(y - .32, to(o[i], j)), basin, { flip, smooth, skip: open })
  }
  // floor and sides. The outline runs x towards z: its band faces outwards, so into the pool is the flip
  if (p.slope) {
    const S = p.slope.pts, L = subdivide(line, axis, cuts), tri = triangulate(line, p.holes)
    for (let i = 0; i + 1 < S.length; i++) {
      const [a, d0] = S[i], [b, d1] = S[i + 1]
      if (b - a < 1e-6) { // a riser, and the dark line along its step's edge
        const s = lineCut(line, p.slope.axis, a), hi = y - Math.min(d0, d1), lo = y - Math.max(d0, d1), faceUp = d1 > d0
        for (let k = 0; k + 1 < s.length; k += 2) {
          const Q = (u, v) => axis === 0 ? [a, v, u] : [u, v, a], one = [Q(s[k], lo), Q(s[k + 1], lo), Q(s[k + 1], hi), Q(s[k], hi)], q = (axis === 0) === faceUp ? [one[1], one[0], one[3], one[2]] : one
          m.quad(...q, basin)
          const w = faceUp ? -.045 : .045, E = u => axis === 0 ? [a + w, hi + .002, u] : [u, hi + .002, a + w], F = u => axis === 0 ? [a, hi + .002, u] : [u, hi + .002, a]
          const e = [F(s[k]), F(s[k + 1]), E(s[k + 1]), E(s[k])], g = (axis === 0) === faceUp ? [e[1], e[0], e[3], e[2]] : e
          m.quad(...g, { ...basin, c: blend(basin.c, 0x14324a, .82), s: 5, k: 'grid' })
        }
        continue
      }
      const t = clip(tri, axis, i ? a : -1e3, i + 2 < S.length ? b : 1e3)
      m.tris(t.map(q => [q[0], y - (d0 + (d1 - d0) * Math.min(1, Math.max(0, (q[axis] - a) / (b - a)))), q[1]]), basin, { ground: true })
    }
    // (each corner of a side as deep as the floor on the side's own side of a riser)
    const side = (o, flip) => sides(o, y, (q, end) => { const i = o.indexOf(q), n = end ? o[(i + o.length - 1) % o.length] : o[(i + 1) % o.length]; return y - Math.max(0, depthOn(S, q[axis], Math.sign(n[axis] - q[axis]) || (q[axis] >= S.at(-1)[0] ? 1 : -1))) }, flip, o.length > 60 || round)
    side(L, true)
    for (const h of p.holes ?? []) side(subdivide(h, axis, cuts), false)
  } else {
    let o = line, d = p.depth, sub = p.sub, from = 0
    for (;;) {
      m.flat(o, y - d, basin, { holes: sub ? [sub.outline] : [], ground: true })
      if (from) m.band(o, y - d, y - from, basin, { flip: true, smooth: round })
      else sides(o, y, () => y - d, true, round)
      if (!sub) break
      // (a dark line round the edge of the deeper part, a hair in front of its side)
      m.band(grow(sub.outline, -.004), y - d - .05, y - d + .003, { ...basin, c: blend(basin.c, 0x14324a, .75), s: 5, k: 'grid' }, { flip: true, smooth: round })
      from = d; o = sub.outline; d = sub.depth; sub = sub.sub
    }
  }
  m.pool = null
  if (p.bare) return
  // the curb: flush with the deck but for its rounded lip, and round a race pool the grille the water runs off through
  const curb = K.curb, atWall = (x, z) => Math.abs(x - box[0]) < .02 || Math.abs(x - box[1]) < .02 || Math.abs(z - box[2]) < .02 || Math.abs(z - box[3]) < .02
  const skip = (x, z) => atWall(x, z) || !!open?.(x, z) || p.brink === 'n' && z < p.bounds.z0 + .01 || p.slope && depthOn(p.slope.pts, axis ? z : x) < .06
  const lip = (o, s) => {
    const a = grow(o, 0), b = grow(o, .012 * s), c = grow(o, .035 * s)
    const strip = (P, y0, Q, y1) => {
      const N = P.length
      let u = 0
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, l = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1])
        // (facing up: from the edge at i to the one at j, and back along the far side)
        if (!skip((P[i][0] + P[j][0]) / 2, (P[i][1] + P[j][1]) / 2)) { const q = [[P[j][0], y0, P[j][1]], [Q[j][0], y1, Q[j][1]], [Q[i][0], y1, Q[i][1]], [P[i][0], y0, P[i][1]]], [a, b] = along(P[i], P[j], Q[i], Q[j], u), t = [[u + l, 0], [b, .02], [a, .02], [u, 0]]; m.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), curb, { ground: true, uv: s > 0 ? t : [t[1], t[0], t[3], t[2]] }) }
        u += l
      }
    }
    strip(a, y, b, y + .016); strip(b, y + .016, c, y + .022)
    if (s > 0) rim(m, c, .27, y + .022, curb, { box: deckBox, skip }); else rim(m, grow(c, -.27), .27, y + .022, curb, { skip })
    if (p.id === 'tavling') rim(m, grow(o, .32), .24, y + .012, { c: 0xe9eeec, s: 4, r: .4, v: .02, k: 'bond' }, { box, skip })
  }
  lip(p.outline, 1)
  for (const h of p.holes ?? []) lip(h, -1)
}
// lines on the race pool's floor and its lane ropes' anchors, numbers are furniture (hall.js)
function raceLines(m) {
  const p = POOLS.find(q => q.id === 'tavling'), [x0, x1, z0, z1] = [p.bounds.x0, p.bounds.x1, p.bounds.z0, p.bounds.z1], dark = { c: 0x16406e, s: 15, r: .14, v: .05, k: 'grid' }, w = (z1 - z0) / 8
  m.pool = p
  for (let i = 0; i < 8; i++) {
    const z = z0 + w * (i + .5), y = -p.depth + .004
    m.block([x0 + 2, x1 - 2, z - .125, z + .125], y, y, dark, 'u', true)
    for (const x of [x0 + 2, x1 - 2]) m.block([x - .125, x + .125, z - .5, z + .5], y, y + .001, dark, 'u', true)
    for (const [x, s] of [[x0 + .004, 1], [x1 - .004, -1]]) { const q = [[x, -1.6, z - .125], [x, -1.6, z + .125], [x, -.4, z + .125], [x, -.4, z - .125]], r = [[x, -.85, z - .4], [x, -.85, z + .4], [x, -.6, z + .4], [x, -.6, z - .4]]; for (const k of [q, r]) m.quad(...(s > 0 ? [k[1], k[0], k[3], k[2]] : k), dark) }
  }
  m.pool = null
}

// ---------- stairs and terraces ----------
function buildStair(m, s, K) {
  const [x0, x1, z0, z1] = s.box, alongZ = s.up === 's' || s.up === 'n', dir = s.up === 's' || s.up === 'e' ? 1 : -1, len = alongZ ? z1 - z0 : x1 - x0, run = len / s.n, rise = (s.y1 - s.y0) / s.n
  const start = alongZ ? (dir > 0 ? z0 : z1) : (dir > 0 ? x0 : x1), open = s.open || s.id === 'torn', tread = K.floor, edge = { c: blend(K.floor.c, 0x24485a, .7), s: 5, r: .3, v: .05, k: 'grid' }
  const sol = s.id === 'sol', P = sol ? POOLS.find(p => p.id === 'sol') : null
  for (let i = 0; i < s.n; i++) {
    const a = start + dir * run * i, b = start + dir * run * (i + 1), y = s.y0 + rise * (i + 1), lo = Math.min(a, b), hi = Math.max(a, b)
    // (the sun stair starts down in the water)
    m.pool = P && y < 0 ? P : null
    const box = alongZ ? [x0, x1, lo, hi] : [lo, hi, z0, z1], front = { s: 'n', n: 's', e: 'w', w: 'e' }[s.up]
    m.block(box, y, y, tread, 'u', true); m.block(box, y - rise, y, K.dado ?? K.wall.surf ? K.floor : K.wall, front)
    const nose = alongZ ? [x0, x1, dir > 0 ? lo : hi - .05, dir > 0 ? lo + .05 : hi] : [dir > 0 ? lo : hi - .05, dir > 0 ? lo + .05 : hi, z0, z1]
    m.block(nose, y + .002, y + .002, edge, 'u', true)
    if (open) { const t = .16, under = [...box]; m.block(under, y - t - rise, y - t - rise, { c: 0xf3f1ea, surf: 'plain', r: .6 }, 'd'); if (i + 1 < s.n) m.block(under, y - t - rise, y - t, { c: 0xf3f1ea, surf: 'plain', r: .6 }, s.up); m.block(under, y - rise - t, y, { c: 0xe8e4d8, surf: 'plain', r: .5 }, alongZ ? 'ew' : 'ns') }
    else m.block(box, P ? (y > 0 ? 0 : s.y0 - .05) : s.y0, y, K.wall.surf ? { c: 0xece6d8, s: 10, r: .18, v: .08, k: 'bond' } : K.wall, alongZ ? 'ew' : 'ns')
    if (P && y > 0) { m.pool = P; m.block(box, s.y0 - .05, 0, SKINS.white.basin, alongZ ? 'ew' : 'ns') }
  }
  m.pool = null
  // (its back, where the floor it leads up to is open underneath)
  const top = DECKS.find(d => d.open && d.room === s.room && d.y === s.y1)
  if (!open && top && s.up === 's') m.block([x0, x1, z0, z1], s.y0, s.y1 - top.thick, K.wall.surf ? { c: 0xece6d8, s: 10, r: .18, v: .08, k: 'bond' } : K.wall, 's')
}
function stairRails(m, s, sides) {
  const [x0, x1, z0, z1] = s.box, dir = s.up === 's' ? 1 : -1, a = dir > 0 ? z0 : z1, b = dir > 0 ? z1 : z0, k = (s.y1 - s.y0) / s.n
  const from = s.y0 < 0 ? -s.y0 / (s.y1 - s.y0) : 0
  for (const x of sides ?? [x0 + .05, x1 - .05]) railing(m, [[x, Math.max(0, s.y0) + k, a + (b - a) * from + dir * .1], [x, s.y1, b]])
}

function buildColumns(m, id) {
  for (const c of COLUMNS) if (c.room === id) {
    const r = ROOMS[id], top = c.core ? TOP : c.top ?? r.y + r.h, pool = POOLS.find(p => p.room === id && p.y === r.y && inside(p, c.x, c.z)), base = pool ? -(pool.slope ? 1.6 : pool.depth) - .02 : r.y
    const sk = SKINS[c.skin], skin = c.skin === 'steel' ? sk.basin : c.skin === 'pearl' ? { c: 0xf0ebdf, s: 5, r: .2, v: .12, k: 'penny' } : { ...sk.curb, r: .15 }
    const edge = pool ? pool.level : base
    if (c.w) { // square: rounded at its corners by a narrow bevel
      const o = rect(c.x - c.w / 2, c.x + c.w / 2, c.z - c.w / 2, c.z + c.w / 2, .06)
      if (pool) { m.pool = pool; m.band(o, base, edge, sk.basin); m.pool = null }
      m.band(o, edge, top, skin)
      continue
    }
    if (pool) { m.pool = pool; m.lathe(c.x, c.z, [[c.r, base], [c.r, edge]], sk.basin); m.pool = null }
    if (c.flare) { // a mushroom: its cap swells out into the ceiling
      const p = [[c.r, edge], [c.r, top - 1.5]]
      for (let i = 1; i <= 10; i++) { const t = i / 10 * HALF; p.push([c.r + (c.flare - c.r) * (1 - Math.cos(t)), top - 1.5 + 1.5 * Math.sin(t)]) }
      m.lathe(c.x, c.z, p, skin, { seg: 40 })
    } else m.lathe(c.x, c.z, c.r > .3 && !c.core ? [[c.r, edge], [c.r, top - .22], [c.r * 1.12, top - .1], [c.r * 1.22, top]] : [[c.r, edge], [c.r, top]], skin, { seg: c.r > .5 ? 40 : 24 })
    if (!pool && c.r > .2 && !c.core) m.lathe(c.x, c.z, [[c.r + .02, base], [c.r + .02, base + .12], [c.r, base + .13]], { ...skin, c: shade(skin.c, .7) }, { seg: 32 })
  }
}
const inside = (p, x, z) => { let odd = false; const o = p.outline; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if ((o[i][1] > z) !== (o[j][1] > z) && x < (o[j][0] - o[i][0]) * (z - o[i][1]) / (o[j][1] - o[i][1]) + o[i][0]) odd = !odd; return odd }

// ---------- ceilings ----------
// flat, with skylights (shafts up to the glass) and lamps let into it
function flatCeiling(m, r, K, outline, more = []) {
  const y = r.y + r.h, sky = r.sky.map(([a, b, c, d]) => ({ o: rect(a, b, c, d), up: .75, glass: true })), lamps = LAMPS.filter(l => l.room === r.id && l.kind === 'panel' && !l.wall).map(l => ({ o: rect(l.x - l.w / 2, l.x + l.w / 2, l.z - l.d / 2, l.z + l.d / 2), up: .3, lamp: l }))
  m.flat(outline, y, K.ceil, { holes: [...sky, ...lamps].map(h => h.o).concat(more), down: true })
  for (const h of [...sky, ...lamps]) {
    const skin = h.lamp ? { ...(K.wall.surf ? K.ceil : K.wall) } : { c: 0xf7f6f0, surf: 'plain', r: .7 }
    m.band(h.o, y, y + h.up, skin, { flip: true })
    const [a, , c] = h.o, [x0, z0] = a, [x1, z1] = c
    if (h.glass) {
      m.pane([x0, y + h.up, z0], [x1, y + h.up, z0], [x1, y + h.up, z1], [x0, y + h.up, z1])
      const n = Math.max(1, Math.round((x1 - x0) / 1.4)), k = Math.max(1, Math.round((z1 - z0) / 1.6))
      for (let i = 1; i < n; i++) m.add(slab(.06, .1, z1 - z0), FRAME, { x: x0 + (x1 - x0) * i / n, y: y + h.up - .1, z: (z0 + z1) / 2 })
      for (let i = 1; i < k; i++) m.add(slab(x1 - x0, .08, .05), FRAME, { x: (x0 + x1) / 2, y: y + h.up - .08, z: z0 + (z1 - z0) * i / k })
    } else m.lit(slab(x1 - x0, .02, z1 - z0), h.lamp.c.reduce((s, v) => s * 256 + Math.round(255 * Math.min(1, v) ** (1 / 2.2)), 0), { x: (x0 + x1) / 2, y: y + h.up - .02, z: (z0 + z1) / 2 }, 2.2)
  }
}
// A slope of a roof: P(u, t) → [x, y, z], u across, t 0..1 from the eave to the ridge, seen from below; holes: [u0, u1, t0, t1]
function slope(m, P, us, ts, holes, skin, up, { flip = false, step = 1 } = {}) {
  const U = [...new Set([...us, ...holes.flatMap(h => [h[0], h[1]])])].sort((a, b) => a - b), T = [...new Set([...ts, ...holes.flatMap(h => [h[2], h[3]])])].sort((a, b) => a - b), lift = p => [p[0] + up[0], p[1] + up[1], p[2] + up[2]]
  const q = (a, b, c, d, s, o) => flip ? m.quad(b, a, d, c, s, o && { uv: [o.uv[1], o.uv[0], o.uv[3], o.uv[2]] }) : m.quad(a, b, c, d, s, o)
  for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < T.length; j++) {
    const u = (U[i] + U[i + 1]) / 2, t = (T[j] + T[j + 1]) / 2, c = [P(U[i], T[j]), P(U[i + 1], T[j]), P(U[i + 1], T[j + 1]), P(U[i], T[j + 1])]
    if (!holes.some(h => u > h[0] && u < h[1] && t > h[2] && t < h[3])) q(...c, skin, { uv: [[U[i], T[j] * step], [U[i + 1], T[j] * step], [U[i + 1], T[j + 1] * step], [U[i], T[j + 1] * step]] })
  }
  for (const h of holes) {
    const c = [P(h[0], h[2]), P(h[1], h[2]), P(h[1], h[3]), P(h[0], h[3])], d = c.map(lift), w = { c: 0xf4f1e8, surf: 'plain', r: .6 }
    for (let k = 0; k < 4; k++) q(c[(k + 1) % 4], d[(k + 1) % 4], d[k], c[k], w)
    m.pane(...d)
  }
}
export const HALL_ROOF = { arches: [-45, -35, -25, -15, -5, 5, 15, 25, 35, 45] }
function hallRoof(m, r, K) {
  const [x0, x1, z0, z1] = r.box, mid = (z0 + z1) / 2, H = r.h, C = r.crown, L = Math.hypot(mid - z0, C - H), A = HALL_ROOF.arches
  const bays = [x0, ...A, x1], slats = { ...K.ceil, turn: true }
  for (const s of [-1, 1]) {
    const e = s < 0 ? z0 : z1, P = (u, t) => [u, H + (C - H) * t, e + (mid - e) * t], holes = []
    for (let i = 0; i + 1 < bays.length; i++) if (bays[i + 1] - bays[i] > 6) holes.push([bays[i] + 1.5, bays[i + 1] - 1.5, .3, .64])
    // (and glass all along the ridge)
    holes.push([x0 + .4, x1 - .4, .84, .985])
    slope(m, P, bays, [0, 1], holes, slats, [0, .7, 0], { flip: s > 0, step: L })
    for (const h of holes) {
      const n = Math.round((h[1] - h[0]) / 1.75), k = h[2] > .8 ? 1 : 3
      for (let i = 0; i <= n; i++) { const u = h[0] + (h[1] - h[0]) * i / n, a = P(u, h[2]), b = P(u, h[3]); m.add(rod([a[0], a[1] + .62, a[2]], [b[0], b[1] + .62, b[2]], .045, 6), FRAME, {}, 'plain', { rough: .4 }) }
      for (let i = 1; i < k; i++) { const a = P(h[0], h[2] + (h[3] - h[2]) * i / k); m.add(slab(h[1] - h[0], .08, .08), FRAME, { x: (h[0] + h[1]) / 2, y: a[1] + .56, z: a[2] }) }
    }
    // laths across the slope, a hand apart: the roof is a wooden one
    for (let j = 1; j < 60; j++) { const t = j / 60; if (t > .29 && t < .65 || t > .83) continue; const p = P(0, t); m.add(slab(x1 - x0, .05, .07), 0xb98a52, { x: 0, y: p[1] - .055, z: p[2] }, 'wood', { grain: 'x' }) }
  }
  // the great timber arches: a leg up the wall, bent in one sweep into the slope, two and two
  const PINE = 0xd8a869
  for (const x of A) for (const s of [-1, 1]) {
    const e = s < 0 ? z0 : z1, pts = [], n = 26
    for (let i = 0; i <= n; i++) {
      const t = i / n, z = e - s * .35 + (mid - e + s * .35) * t, under = H + (C - H) * t - .42, knee = 5.2 * Math.exp(-t * 6.2)
      pts.push([z, under - knee * 1.1])
    }
    const deep = i => .62 + .7 * Math.exp(-((i / n) ** 2) * 14), out = pts.map(([z, y], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nz = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, w = deep(i) * -s; return [z + nz * w, y + ny * w * 1] })
    const W = .19, uv = (i, k) => [i * .9, k]
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1], c = out[i + 1], d = out[i], S = { c: PINE, surf: 'wood', r: .42 }, V = (p, k) => [x + k * W, p[1], p[0]]
      const face = (q, k) => { const o = s * k > 0 ? q : [q[1], q[0], q[3], q[2]]; m.quad(...o, S, { uv: s * k > 0 ? [uv(i, 0), uv(i + 1, 0), uv(i + 1, 1), uv(i, 1)] : [uv(i + 1, 0), uv(i, 0), uv(i, 1), uv(i + 1, 1)] }) }
      face([V(a, 1), V(b, 1), V(c, 1), V(d, 1)], -1); face([V(a, -1), V(b, -1), V(c, -1), V(d, -1)], 1)
      const lo = [V(d, -1), V(c, -1), V(c, 1), V(d, 1)]; m.quad(...(s > 0 ? lo : [lo[1], lo[0], lo[3], lo[2]]), S, { uv: s > 0 ? [uv(i, 0), uv(i + 1, 0), uv(i + 1, .4), uv(i, .4)] : [uv(i + 1, 0), uv(i, 0), uv(i, .4), uv(i + 1, .4)] })
    }
    const foot = pts[0]
    m.add(bevel(.38, .5, .7, .01), 0x3c4346, { x, y: foot[1] - .9, z: e - s * .36 }, 'plain', { rough: .5 })
  }
  m.add(bevel(x1 - x0, .7, .3, .02), PINE, { x: 0, y: C - .85, z: mid }, 'wood', { grain: 'x', rough: .42 })
  for (const s of [-1, 1]) for (const t of [.27, .67]) { const z = (s < 0 ? z0 : z1) + (mid - (s < 0 ? z0 : z1)) * t; m.add(bevel(x1 - x0, .34, .2, .01), PINE, { x: 0, y: H + (C - H) * t - .42, z }, 'wood', { grain: 'x', rough: .42 }) }
}
function glasshouse(m, r) {
  const [x0, x1, z0, z1] = r.box, mid = (z0 + z1) / 2, H = r.h, C = r.crown, wild = r.id === 'djungel', n = wild ? 12 : 28, FRAME = wild ? 0x2f4336 : 0xf4f1e6
  for (const s of [-1, 1]) {
    const e = s < 0 ? z0 : z1, bend = t => H + (C - H) * Math.sin(t * HALF * .92) / Math.sin(HALF * .92), P = (u, t) => [u, bend(t), e + (mid - e) * t], T = [0, .2, .42, .66, .9]
    for (let j = 0; j + 1 < T.length; j++) {
      const a = P(x0, T[j]), b = P(x1, T[j]), c = P(x1, T[j + 1]), d = P(x0, T[j + 1])
      if (s < 0) m.pane(a, b, c, d); else m.pane(b, a, d, c)
      if (j) m.add(rod(a, b, .04, 8), FRAME, {}, 'plain', { rough: .35 })
    }
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, big = i % 4 === 0; m.add(pipe([0, .2, .42, .66, .9, 1].map(t => { const p = P(x, t); return [p[0], p[1] - (big ? .06 : 0), p[2]] }), big ? .075 : .032, 14, 6), FRAME, {}, 'plain', { rough: .35 }) }
    m.add(bevel(x1 - x0, .22, .26, .02), FRAME, { x: (x0 + x1) / 2, y: H - .22, z: e - s * .13 }, 'plain', { rough: .4 })
  }
  // the lantern along the ridge, tie rods, and curls where they meet the ribs
  m.pane([x0, C + .02, mid - 1.6], [x1, C + .02, mid - 1.6], [x1, C + .02, mid + 1.6], [x0, C + .02, mid + 1.6])
  for (const s of [-1, 1]) m.add(bevel(x1 - x0, .2, .1, .01), FRAME, { x: (x0 + x1) / 2, y: C - .14, z: mid + s * 1.5 }, 'plain', { rough: .4 })
  for (let i = 0; i <= n; i += 4) {
    const x = x0 + (x1 - x0) * i / n
    m.add(rod([x, H + .1, z0], [x, H + .1, z1], .022, 8), FRAME, {}, 'plain', { rough: .35 }); m.add(rod([x, H + .1, mid], [x, C, mid], .018, 8), FRAME, {}, 'plain', { rough: .35 })
    if (!wild) for (const s of [-1, 1]) for (const k of [3.2, 6.4]) m.add(ring(.34, .018, 28, 6).rotateX(HALF).rotateY(HALF), FRAME, { x, y: H + .46, z: mid + s * (k + 1.6) }, 'plain', { rough: .35 })
  }
}
function domeRoom(m, r, K) {
  const R = ROTUNDA, [x0, x1, z0, z1] = r.box, out = R.r + R.thick, step = Math.PI * 2 / R.n
  flatCeiling(m, r, K, rect(x0, x1, z0, z1), [circle(R.x, R.z, out, 72)])
  // the arcade: two round walls and the arches through them
  const P = (a, rr, y) => [R.x + Math.cos(a) * rr, y, R.z + Math.sin(a) * rr], half = R.w / 2 / (R.r + R.thick / 2)
  const o = { u0: -R.w / 2, u1: R.w / 2, y0: 0, y1: R.h, arch: true }, cuts = [...new Set(archCuts(o))].sort((a, b) => a - b), rad = u => u / (R.r + R.thick / 2)
  for (let i = 0; i < R.n; i++) {
    const mid = i * step, W = [...cuts.map(u => [mid + rad(u), u]), ...[1, 2, 3, 4].map(k => [mid + half + (step - 2 * half) * k / 4, null])]
    for (let k = 0; k + 1 < W.length; k++) {
      const [a, ua] = W[k], [b, ub] = W[k + 1], through = ub !== null, ya = through ? archTop(o, ua) : 0, yb = through ? archTop(o, ub) : 0
      for (const [rr, inn] of [[R.r, true], [out, false]]) for (const [lo, hi, skin] of [[0, 1.5, K.dado], [1.5, R.top, K.wall]]) {
        const c = v => Math.min(hi, Math.max(lo, v)), p = c(ya), q = c(yb)
        if (hi - Math.min(p, q) < 1e-4) continue
        const Q = [P(a, rr, p), P(b, rr, q), P(b, rr, hi), P(a, rr, hi)], t = [[a * rr, p], [b * rr, q], [b * rr, hi], [a * rr, hi]], s = inn ? -1 : 1, n = [a, b, b, a].map(v => [Math.cos(v) * s, 0, Math.sin(v) * s])
        if (inn) m.quad(...Q, skin, { uv: t, nor: n }); else m.quad(Q[1], Q[0], Q[3], Q[2], skin, { uv: [t[1], t[0], t[3], t[2]], nor: [n[1], n[0], n[3], n[2]] })
      }
      if (through) m.quad(P(a, R.r, ya), P(a, out, ya), P(b, out, yb), P(b, R.r, yb), K.trim)
    }
    for (const s of [-1, 1]) { const a = mid + s * half, q = [P(a, R.r, 0), P(a, out, 0), P(a, out, archTop(o, s * R.w / 2)), P(a, R.r, archTop(o, s * R.w / 2))]; m.quad(...(s > 0 ? [q[1], q[0], q[3], q[2]] : q), K.trim) }
  }
  // the dome: tiles paling upwards, eight ribs of darker ones, a ring of light behind the cornice, and the open eye
  const prof = [], H = R.crown - R.top, n = 22, end = Math.acos(R.eye / R.r)
  for (let i = 0; i <= n; i++) { const t = i / n * end; prof.push([Math.cos(t) * R.r, R.top + Math.sin(t) / Math.sin(end) * H]) }
  for (let i = 0; i < n; i += 2) m.lathe(R.x, R.z, prof.slice(i, i + 3), { ...K.dome, c: blend(K.domeLow, K.dome.c, Math.min(1, i / n * 1.7)) }, { seg: 72, inward: true })
  for (let i = 0; i < 12; i++) { const a = (i + .5) * step, w = .22; for (let k = 0; k < n; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], q = (rr, y, s) => { const b = a + s * w / Math.max(rr, 4); return P(b, rr - .06, y - .02) }; m.quad(q(r0, y0, -1), q(r0, y0, 1), q(r1, y1, 1), q(r1, y1, -1), { c: 0x7cc2a4, s: 5, r: .12, v: .25, k: 'grid' }) } }
  m.lathe(R.x, R.z, [[R.r, R.top - .1], [R.r - .34, R.top - .04], [R.r - .36, R.top + .1], [R.r - .3, R.top + .14]], { c: 0xf4f7f0, surf: 'plain', r: .5 }, { seg: 72, inward: true })
  m.lathe(R.x, R.z, [[R.eye, R.crown - .05], [R.eye, R.crown + .7]], { c: 0xf4f7f0, surf: 'plain', r: .5 }, { seg: 48, inward: true })
  m.add(ring(R.eye, .09, 56, 10), 0xe0c179, { x: R.x, y: R.crown, z: R.z }, 'brushed', { rough: .25, metal: .9 })
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; m.add(rod(P(a, R.eye, R.crown + .62), P(a + Math.PI, R.eye, R.crown + .62), .03, 6), FRAME) }
  m.pane([R.x - R.eye, R.crown + .7, R.z - R.eye], [R.x + R.eye, R.crown + .7, R.z - R.eye], [R.x + R.eye, R.crown + .7, R.z + R.eye], [R.x - R.eye, R.crown + .7, R.z + R.eye])
}
// the slanting wall: it leans out over the water, and four openings, narrower at the top, lead into bays of light behind it
function leaning(m, r, K) {
  const [x0, x1, z0] = r.box, H = r.h, back = 15, fore = 9.4, at = y => back + (fore - back) * y / H, h = 4.4
  const C = [-82, -75.5, -69, -62.5], half = y => 1.6 - .62 * y / h, S = K.wall
  m.flat(rect(x0, x1, z0, fore), H, K.ceil, { holes: r.sky.map(([a, b, c, d]) => rect(a, b, c, d)), down: true })
  for (const [a, b, c, d] of r.sky) { m.band(rect(a, b, c, d), H, H + .9, { c: 0xf7f6f0, surf: 'plain', r: .7 }, { flip: true }); m.pane([a, H + .9, c], [b, H + .9, c], [b, H + .9, d], [a, H + .9, d]); for (let i = 1; i < 14; i++) m.add(slab(.06, .1, d - c), FRAME, { x: a + (b - a) * i / 14, y: H + .8, z: (c + d) / 2 }) }
  const P = (x, y) => [x, y, at(y)], L = Math.hypot(H, back - fore) / H, q = (a, b, c, d) => m.quad(b, a, d, c, S, { uv: [b, a, d, c].map(p => [p[0], p[1] * L]) })
  let from = x0
  for (const c of [...C, null]) {
    const l = c === null ? x1 : c - 1.6, lt = c === null ? x1 : c - half(h)
    const prev = from === x0 ? null : from, pt = prev === null ? x0 : prev - 1.6 + half(h)
    q(P(prev ?? x0, 0), P(l, 0), P(lt, h), P(pt, h))
    if (c !== null) {
      from = c + 1.6
      const A = (s, y, z) => [c + s * half(y), y, z], n = K.trim, e = 19.4
      m.quad(A(-1, 0, e), A(-1, 0, at(0)), A(-1, h, at(h)), A(-1, h, e), n); m.quad(A(1, 0, at(0)), A(1, 0, e), A(1, h, e), A(1, h, at(h)), n)
      m.quad(A(-1, h, at(h)), A(1, h, at(h)), A(1, h, e), A(-1, h, e), n); m.quad(A(1, 0, e), A(-1, 0, e), A(-1, h, e), A(1, h, e), { ...n, c: 0x9fd6cd })
    }
  }
  q(P(x0, h), P(x1, h), P(x1, H), P(x0, H))
}
const wob = (x, z) => Math.sin(x * .9 + z * .4) * .5 + Math.sin(z * 1.3 - x * .5 + 2) * .35 + Math.sin(x * 2.1 + z * 1.7) * .15
function cave(m, r, K) {
  const [x0, x1, z0, z1] = r.box, N = 30, M = 30, low = 2.95, f = (x, z) => { const e = Math.min(x - x0, x1 - x, z - z0, z1 - z), t = Math.min(1, e / 4.5); return low + (r.h - low) * Math.sin(t * HALF) + wob(x, z) * .13 * Math.min(1, e) }
  const n = (x, z) => { const e = .05, a = (f(Math.min(x1, x + e), z) - f(Math.max(x0, x - e), z)) / (2 * e), b = (f(x, Math.min(z1, z + e)) - f(x, Math.max(z0, z - e))) / (2 * e), l = Math.hypot(a, 1, b); return [a / l, -1 / l, b / l] }
  const pts = [], nor = []
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const X = k => x0 + (x1 - x0) * k / N, Z = k => z0 + (z1 - z0) * k / M, c = [[X(i), Z(j)], [X(i + 1), Z(j)], [X(i + 1), Z(j + 1)], [X(i), Z(j + 1)]]
    for (const k of [0, 1, 2, 0, 2, 3]) { pts.push([c[k][0], f(...c[k]), c[k][1]]); nor.push(n(...c[k])) }
  }
  m.tris(pts, K.ceil, { nor })
}
function spiralStair(m, K) {
  const S = SPIRAL, n = S.n, da = S.turn / n, rise = (S.y1 - S.y0) / n, pool = POOLS.find(p => p.id === 'spiral'), tread = { c: 0xf3f6f1, s: 5, r: .14, v: .08, k: 'penny' }, under = { c: 0xf5f8f4, surf: 'plain', r: .5 }, P = (a, r, y) => [S.x + Math.cos(a) * r, y, S.z + Math.sin(a) * r]
  for (let i = 0; i < n; i++) {
    const a = S.a0 + i * da, b = a + da, y = S.y0 + rise * (i + 1), mid = (a + b) / 2, wet = y <= pool.level, sk = wet ? { ...tread, c: 0xdff0ea } : tread
    m.pool = wet ? pool : null
    const top = [P(a, S.r0, y), P(b, S.r0, y), P(b, S.r1, y), P(a, S.r1, y)], uv = [[0, 0], [da * S.r0, 0], [da * S.r1, S.r1 - S.r0], [0, S.r1 - S.r0]]
    m.quad(...top, sk, { ground: true, uv })
    const lo = y - rise - .004
    m.quad(P(a, S.r1, lo), P(a, S.r0, lo), P(a, S.r0, y), P(a, S.r1, y), sk, { uv: [[2.2, 0], [0, 0], [0, rise], [2.2, rise]] })
    // the soffit: one smooth ribbon under the steps, and their outer edge
    if (!wet) {
      const u0 = y - rise - S.thick + rise * .5, u1 = u0 + rise
      for (let k = 0; k < 2; k++) { const c = a + da * k / 2, d = c + da / 2, p = u0 + rise * k / 2, q = p + rise / 2; m.quad(P(c, S.r0, p), P(c, S.r1, p), P(d, S.r1, q), P(d, S.r0, q), under) ; const v = P(c, S.r1 + .02, p), w = P(d, S.r1 + .02, q); m.quad(w, v, P(c, S.r1 + .02, y + .02), P(d, S.r1 + .02, y + .02), under) }
      void u1
    }
    void mid
  }
  m.pool = null
  // a rail that winds up with it, and one round the hole in the lantern's floor
  const line = [], first = 4
  // (not over its last steps, where one gets off)
  for (let i = first; i <= n - 2; i++) line.push(P(S.a0 + i * da, S.r1 - .06, S.y0 + rise * i))
  railing(m, line, { step: .8 })
  void K
}
function holeRail(m) {
  const S = SPIRAL, end = S.a0 + S.turn, line = []
  for (let i = 0; i <= 40; i++) { const a = end + .46 + (Math.PI * 2 - .92) * i / 40; line.push([S.x + Math.cos(a) * 3.46, TOP, S.z + Math.sin(a) * 3.46]) }
  railing(m, line, { step: 1.1 })
}

// ---------- the terraces ----------
function buildDeck(m, d, K) {
  const pools = POOLS.filter(p => p.room === d.room && p.y === d.y && d.y > 0 && p.bounds.x0 >= d.box[0] - .1 && p.bounds.x1 <= d.box[1] + .1 && p.bounds.z0 >= d.box[2] - .1 && p.bounds.z1 <= d.box[3] + .1)
  const holes = pools.map(p => tuck(p.outline, d.box)), o = rect(...d.box), soffit = { c: 0xf4f1e8, surf: 'plain', r: .6 }, face = d.room === 'hall' ? { c: 0xcfe6e4, s: 10, r: .16, v: .12, k: 'bond' } : K.wall
  // (a lower step has no floor under the one that stands on it)
  const over = DECKS.filter(e => e !== d && !e.open && e.y > d.y && e.room === d.room && e.box[0] >= d.box[0] && e.box[1] <= d.box[1] && e.box[2] >= d.box[2] - .01 && e.box[3] <= d.box[3]).map(e => tuck(rect(...e.box), d.box))
  m.flat(o, d.y, K.floor, { holes: [...holes, ...over] })
  const [x0, x1, z0, z1] = d.box, [a, b, c, e] = ROOMS[d.room].box, sides = [z0 > c + .01 && 'n', z1 < e - .01 && 's', x0 > a + .01 && 'w', x1 < b - .01 && 'e'].filter(Boolean).join('')
  if (d.open) {
    m.flat(o, d.y - d.thick, soffit, { holes, down: true }); m.block(d.box, d.y - d.thick, d.y, soffit, sides)
    // the pool hangs under it: its own underside and sides, tiled
    for (const p of pools) {
      const low = d.y - (p.sub?.sub?.depth ?? p.sub?.depth ?? p.depth) - .2, big = tuck(grow(p.outline, .2), ROOMS[d.room].box)
      m.flat(big, low, face, { down: true }); m.band(big, low, d.y - d.thick + .001, face, { smooth: p.outline.length > 30, skip: p.brink === 'n' ? (x, z) => z < p.bounds.z0 + .3 : null })
    }
  } else m.block(d.box, d.under ?? (DECKS.find(q => q !== d && !q.open && q.room === d.room && q.y < d.y && q.box[0] <= x0 && q.box[1] >= x1)?.y ?? ROOMS[d.room].y), d.y, face, sides)
}

// ---------- all of it ----------
export function buildShell(m, id, section) {
  const r = ROOMS[id], K = ROOM_SKINS[id], [x0, x1, z0, z1] = r.box, y = r.y, own = section ? [] : portalsOf(id)
  // the floor, open where the pools are
  const holes = POOLS.filter(p => p.room === id && p.y === y).map(p => tuck(p.outline, r.box)), covered = POOLS.some(p => p.id === 'spiral' && p.room === id) || id === 'rosa'
  if (!section && id === 'lykta') holes.push(circle(SPIRAL.x, SPIRAL.z, SPIRAL.hole, 48))
  if (!covered) m.flat(rect(...r.box), y, K.floor, { holes })
  for (const p of POOLS) if (p.room === id) {
    if (p.holes && p.y === y) for (const h of p.holes) m.flat(h, y, K.floor)
    buildPool(m, p)
  }
  if (id === 'hall') raceLines(m)
  // the walls
  const mid = (z0 + z1) / 2, peak = r.crown && (r.custom === 'roof' || r.custom === 'glasshouse')
  const bend = t => r.custom === 'glasshouse' ? Math.sin(Math.min(1, t) * HALF * .92) / Math.sin(HALF * .92) : t
  const gable = z => y + r.h + (r.crown - r.h) * bend(1 - Math.abs(z - mid) / (mid - z0)), low = id === 'grotta' ? 2.95 : r.h
  for (const side of 'nsew') {
    const f = faceOf(r, side), gone = own.filter(p => sideOf(p, id) === side && p.b !== undefined)
    const doors = gone.map(p => ({ u0: p.c - p.w / 2, u1: p.c + p.w / 2, y0: p.wet ? -p.wet : p.y, y1: p.y + p.h, arch: p.arch })), windows = windowsOf(r, side)
    const centre = side === 'w' ? section?.entry : side === 'e' ? section?.exit : null
    if (centre != null) {
      const u0 = centre - HALF_WIDTH, u1 = centre + HALF_WIDTH
      doors.push({ u0, u1, y0: y, y1: y + HEAD })
      // Keep the windows on either side of the new opening.
      for (let i = windows.length - 1; i >= 0; i--) {
        const w = windows[i]
        if (w.u1 <= u0 || w.u0 >= u1 || w.y0 >= y + HEAD) continue
        windows.splice(i, 1)
        for (const [a, b] of [[w.u0, u0 - .15], [u1 + .15, w.u1]]) if (b - a > .6)
          windows.push({ ...w, u0: a, u1: b, panes: Math.max(1, Math.round((b - a) / 2)) })
      }
    }
    if (id === 'lutande' && side === 's') continue
    const bands = K.dado ? [{ to: y + K.dadoTop, skin: K.dado }, { to: y + K.dadoTop + .06, skin: K.trim }, { to: 99, skin: K.wall }] : [{ to: 99, skin: K.wall }]
    const sloped = peak && f.at === 'x'
    const y0 = covered ? Math.min(0, ...POOLS.filter(p => p.room === id).map(p => -p.depth)) : y
    wall(m, f, covered ? 0 : y0, sloped ? gable : y + low, bands, [...doors.map(d => covered ? { ...d, y0: 0 } : d), ...windows], { cuts: sloped ? Array.from({ length: 17 }, (_, i) => z0 + (z1 - z0) * i / 16) : [] })
    for (const o of windows) { const c = [Math.min(f.c, f.c + f.out * .34), Math.max(f.c, f.c + f.out * .34)]; reveal(m, f.at, c[0], c[1], o, K.trim); glaze(m, f.at, f.c + f.out * .22, o, { inward: -f.out, color: id === 'aula' || id === 'gang' || id === 'hall' ? 0xd2a56f : FRAME, surf: id === 'aula' || id === 'gang' || id === 'hall' ? 'wood' : 'plain', bar: id === 'hall' ? .11 : .07, deep: id === 'hall' ? .22 : .12 }) }
    // a skirting where a plastered wall meets the floor
    if (K.wall.surf && !K.dado) { const cuts = doors.filter(d => d.y0 <= y + .05).sort((a, b) => a.u0 - b.u0); let u = f.a; const strip = to => { if (to - u > .1) { const g = bevel(to - u, .1, .018, .004); if (f.at === 'x') g.rotateY(HALF); m.add(g, 0xe7dcc8, f.at === 'x' ? { x: f.c - f.out * .009, y, z: (u + to) / 2 } : { x: (u + to) / 2, y, z: f.c - f.out * .009 }, K.wall.surf === 'wood' ? 'wood' : 'plain', { rough: .45 }) } }; for (const d of cuts) { strip(d.u0); u = d.u1 } strip(f.b) }
  }
  // the ways out, each built with the room on its low side
  for (const p of own) if (p.low === id) {
    const o = { u0: p.c - p.w / 2, u1: p.c + p.w / 2, y0: p.wet ? -p.wet : p.y, y1: p.y + p.h, arch: p.arch }, B = ROOM_SKINS[p.high]
    const trim = p.see ? { c: 0xd2a56f, surf: 'wood', r: .5 } : K.trim.surf && !B.trim.surf ? B.trim : K.trim
    if (p.wet) { const w = POOLS.find(q => q.id === 'rosa'); m.pool = w; reveal(m, p.at, p.lo, p.hi, { ...o, y1: w.level }, SKINS.rose.basin, { sill: SKINS.rose.basin, lintel: false }); m.pool = null; reveal(m, p.at, p.lo, p.hi, { ...o, y0: w.level }, B.trim, { sill: null }) }
    else {
      reveal(m, p.at, p.lo, p.hi, o, trim, { sill: p.see ? trim : null })
      if (!p.see) m.flat(rect(...p.box), p.y, K.floor.surf || !B.floor.surf && p.high !== 'hall' ? B.floor : K.floor)
    }
    if (p.see) glaze(m, p.at, (p.lo + p.hi) / 2, { ...o, panes: p.glass, bars: p.a === 'aula' ? 1 : 2 }, { color: 0xd2a56f, surf: 'wood', bar: .1, deep: .24 })
  }
  // what is overhead
  if (r.custom === 'roof') hallRoof(m, r, K)
  else if (r.custom === 'dome') domeRoom(m, r, K)
  else if (r.custom === 'glasshouse') glasshouse(m, r)
  else if (r.custom === 'lean') leaning(m, r, K)
  else if (r.custom === 'cave') cave(m, r, K)
  else flatCeiling(m, r, K, rect(...r.box), !section && id === 'spiral' ? [circle(SPIRAL.x, SPIRAL.z, SPIRAL.hole, 48)] : [])
  if (id === 'spiral') { m.band(circle(SPIRAL.x, SPIRAL.z, SPIRAL.hole, 48), r.h, TOP, K.trim, { flip: true, smooth: true }); spiralStair(m, K) }
  if (id === 'lykta') { // (and the stair's core, which stands in both rooms, each part in its own room's light)
    holeRail(m)
    const c = COLUMNS.find(c => c.core); m.lathe(c.x, c.z, [[c.r, TOP], [c.r, c.top]], { ...SKINS[c.skin].curb, r: .15 }, { seg: 40 })
  }
  if (id === 'aula') for (let x = x0 + 1.5; x < x1; x += 3) m.add(bevel(.12, .34, z1 - z0, .01), 0xd2a56f, { x, y: y + r.h - .34, z: (z0 + z1) / 2 }, 'wood', { grain: 'z', rough: .45 })
  buildColumns(m, id)
  for (const d of DECKS) if (d.room === id) buildDeck(m, d, K)
  for (const s of STAIRS) if (s.room === id) { buildStair(m, s, K); if (s.id !== 'vitaV' && s.id !== 'vitaH') stairRails(m, s, s.id === 'topp' ? [s.box[1] - .05] : s.id === 'kaskad2' ? [s.box[0] + .05] : null) }
  if (id === 'hall') {
    const L = (a, b, y) => railing(m, [[a[0], y, a[1]], [b[0], y, b[1]]])
    L([-33.95, -26.4], [-33.95, -6.05], UP); L([-34, -6.05], [-32.05, -6.05], UP); L([-23.95, -6.05], [-6.05, -6.05], UP); L([-6.05, -6.05], [-6.05, -.05], UP); L([-49.95, -26.45], [-49.7, -26.45], UP); L([-47.55, -26.45], [-46.8, -26.45], UP); L([-35, -26.45], [-34, -26.45], UP)
    L([-47.5, -48.65], [-38.45, -48.65], 9); L([-38.45, -48.65], [-38.45, -61.95], 9)
    L([28.05, -29.45], [28.05, -13.05], 1.6); L([28.05, -13.05], [34.95, -13.05], 1.6); L([40.05, -13.05], [45.95, -13.05], 1.6); L([45.95, -13.05], [45.95, -20.6], 1.6); L([28.05, -29.45], [34, -29.45], 1.6)
    L([34.05, -29.45], [45.95, -29.45], 3.2); L([45.95, -29.45], [45.95, -20.65], 3.2); L([34.05, -29.45], [34.05, -20.65], 3.2); L([34.05, -20.65], [38.6, -20.65], 3.2); L([42.4, -20.65], [43.95, -20.65], 3.2)
    // the cloud pool's brink: a sheet of glass the water stands against, a finger under the deck
    const b = POOLS.find(p => p.id === 'moln').bounds
    m.pane([b.x1, UP - 1.4, b.z0 - .02], [b.x0, UP - 1.4, b.z0 - .02], [b.x0, UP - .13, b.z0 - .02], [b.x1, UP - .13, b.z0 - .02])
  }
  if (id === 'manet') { const L = (a, b) => railing(m, [[a[0], 7.6, a[1]], [b[0], 7.6, b[1]]]); L([83.65, 4.45], [83.65, 5.9]); L([83.65, 7.5], [83.65, 8.95]); L([83.65, 4.45], [88.55, 4.45]); L([83.65, 8.95], [86.3, 8.95]); L([88.55, 4.45], [88.55, 9]) }
}
void PORTALS
