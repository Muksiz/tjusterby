// Sköldvik refinery from the inside: what ties it together. Skybridges between units that stand near one another, from
// tank to tank and out to the pipe racks, pipes slung under them; the bundles of pipe that cross from each unit to its
// rack; and the reactor pair with its regenerators, ducts and beds of silver pipe. No DOM, no three.js.
import { BUNDS, TANKS, UNITS, NASTE_CSS } from '../refineryplan.js'
import { PAINT as C } from './oilkit.js'
import { catwalk, stairTower, LEVELS, WALK } from './oilunits.js'
import { S as K, X, Z, lift, onRoad } from './oilground.js'

const TAU = Math.PI * 2
// a unit's place, how it is turned (as oilplan.js sets it up), and its own coordinates made into the site's
export const unitAt = u => { const north = u.z < 1553, q = north ? (u.x < 818 ? 1 : 3) : u.a ? 2 : 0; return { x: X(u.x), z: Z(u.z), q, L: (north ? u.d : u.w) * K, D: (north ? u.w : u.d) * K, reach: (north ? Math.abs(818 - u.x) : 15) * K } }
const from = i => { const { x, z, q } = unitAt(UNITS[i]); return (a, b) => q === 0 ? [x + a, z + b] : q === 1 ? [x + b, z - a] : q === 2 ? [x - a, z - b] : [x - b, z + a] }
const U = UNITS.map((_, i) => from(i)), HIGH = LEVELS[3], U5X = U[5](-21, -18.6)[0]

// ---------- where the bridges go ----------
// each { y: over the ground at its first end, y1: at its last (y if left out), pts: [x, z] corners, all along x or z }
const BRANCH = Z(1457.5), FARM = Z(1462.5)
export const LINKS = [
  { y: WALK, pts: [U[3](18, 10), U[2](-17, 10)] },
  { y: WALK, pts: [U[1](4.5, 12), U[1](10, 12), U[1](10, 17.5), U[0](12.3, 17.5), U[0](12.3, 15.6)] },
  { y: HIGH, pts: [U[1](0, -16.4), U[0](-21, -16.4)] },
  { y: WALK, pts: [U[5](4.5, 12), U[5](9, 12), U[5](9, -12.5), U[6](-14, -12.5), U[6](-14, -15.6)] },
  { y: WALK, pts: [U[6](0, -15.6), U[6](0, -12.5), U[6](28, -12.5), U[6](28, 4), U[7](-16.5, 4)] },
  { y: WALK, pts: [U[8](21.15, -10.6), U[8](28.5, -10.6), U[8](28.5, 3), U[9](-17, 3)] },
  { y: WALK, pts: [U[9](8, 8.5), U[9](8, 10.8), U[10](-17, 10.8), U[10](-17, -3.6)] },
  // the reactor pair, between the two distillation units
  { y: WALK, pts: [U[4](21.15, -22.6), [U[4](21.15, -22.6)[0], -281], [-28.95, -281]] },
  { y: WALK, pts: [[-35, -257.05], [-35, -247], [U5X, -247], [U5X, BRANCH - .75]], rack: 1 },
  { y: WALK, pts: [[U5X, BRANCH + .75], U[5](-21, -18.6)], rack: 0 },
]
// from rim to rim of tanks that stand side by side, wherever neither's winding stairs are in the way
const RIMS = TANKS.map((t, i) => { const n = i + 1, r = t.r * K, h = t.h * K * (t.r < 4 ? .8 : 1), a0 = 1.2 + (n % 4) * .5; return { x: X(t.x), z: Z(t.z), r, h: h + .05, a0, end: a0 + h / .74 / (r + .7), bund: t.bund } })
const clear = (t, a) => [0, TAU].every(k => a + k < t.a0 - 1.9 / t.r || a + k > t.end + 1.6 / t.r)
for (const a of RIMS) for (const b of RIMS) {
  const dx = b.x - a.x, dz = b.z - a.z
  if (a.bund !== b.bund || BUNDS[a.bund].old || !(Math.abs(dz) < .1 && dx > 1 || Math.abs(dx) < .1 && dz > 1) || dx + dz > a.r + b.r + 17) continue
  if (dx > 1 ? clear(a, 0) && clear(b, Math.PI) : clear(a, Math.PI / 2) && clear(b, Math.PI * 1.5)) LINKS.push({ tank: true, y: a.h, y1: b.h, pts: dx > 1 ? [[a.x + a.r + .15, a.z], [b.x - b.r - .15, b.z]] : [[a.x, a.z + a.r + .15], [b.x, b.z - b.r - .15]] })
}
// (and one from the product tanks down on to the farm's pipe rack)
{ const t = RIMS.find(q => q.bund === 3 && q.z > -262 && clear(q, Math.PI / 2)); if (t) LINKS.push({ tank: true, y: t.h, y1: WALK, pts: [[t.x, t.z + t.r + .15], [t.x, FARM - .75]], rack: 1 }) }
// told to the site before anything is built, so that every railing they come to is left open; and to the racks
export function openings(s) { for (const l of LINKS) { s.open(...l.pts[0], l.y); s.open(...l.pts.at(-1), l.y1 ?? l.y) } }
export const rackDoors = () => LINKS.filter(l => l.rack !== undefined).map(l => { const [x, z] = l.rack ? l.pts.at(-1) : l.pts[0]; return { x, z } })

export function bridges(s) {
  LINKS.forEach((l, i) => { s.chunk(`bridge${i}`).trim(C.beam); walkway(s, l) })
  s.trim()
}
const H = .65
function walkway(s, { y, y1 = y, pts, tank = false }) {
  const n = pts.length, len = [0]
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const h0 = lift(...pts[0]) + y, h1 = lift(...pts.at(-1)) + y1, at = i => h0 + (h1 - h0) * len[i] / len[n - 1], dir = i => [Math.sign(Math.round((pts[i + 1][0] - pts[i][0]) * 10)), Math.sign(Math.round((pts[i + 1][1] - pts[i][1]) * 10))]
  const stands = (x, z, g) => !onRoad(x, z, .7) && !s.solids.some(o => o.y0 < g + 6 && (o.ax === undefined ? Math.abs(o.x - x) < (o.r ?? o.hw) + .5 && Math.abs(o.z - z) < (o.r ?? o.hd) + .5 : Math.hypot((o.ax + o.bx) / 2 - x, (o.az + o.bz) / 2 - z) < 5))
  for (let i = 0; i < n - 1; i++) {
    const [dx, dz] = dir(i), a = i ? H : 0, b = i < n - 2 ? H : 0, [ax, az] = pts[i], [bx, bz] = pts[i + 1], x0 = ax + dx * a, z0 = az + dz * a, x1 = bx - dx * b, z1 = bz - dz * b, l = Math.hypot(x1 - x0, z1 - z0)
    s.span(x0, z0, at(i), x1, z1, at(i + 1), under => {
      s.floor(Math.min(x0, x1) - (dx ? 0 : H), Math.min(z0, z1) - (dz ? 0 : H), Math.max(x0, x1) + (dx ? 0 : H), Math.max(z0, z1) + (dz ? 0 : H), 0, { rail: dx ? { n: true, s: true } : { e: true, w: true } })
      for (const e of [-H, H]) s.bar(x0 - dz * e, -.24, z0 + dx * e, x1 - dz * e, -.24, z1 + dx * e, .12, C.beam, { h: .34 })
      for (let d = 1.6; d < l; d += 1.6) s.bar(x0 + dx * d - dz * H, -.3, z0 + dz * d + dx * H, x0 + dx * d + dz * H, -.3, z0 + dz * d - dx * H, .07, C.beam, { fine: true })
      // (legs where there is room for them, braced; lamps on hooked posts)
      const step = 11, m = Math.floor((l - 3) / step)
      for (let k = 1; k <= m; k++) {
        const d = l * k / (m + 1), x = x0 + dx * d, z = z0 + dz * d, g = under(x, z), leg = [-1, 1].every(e => stands(x - dz * e * 1.1, z + dx * e * 1.1, g + lift(x, z)))
        if (leg) { for (const e of [-1, 1]) { s.bar(x - dz * e * 1.3, g, z + dx * e * 1.3, x - dz * e * H, -.3, z + dx * e * H, .22, C.beam); s.post(x - dz * e * 1.2, z + dx * e * 1.2, .16, g, -2); s.box(x - dz * e * 1.3, g, z + dx * e * 1.3, .7, .3, .7, C.conc) } for (const f of [.3, .62]) s.bar(x - dz * (1.3 - .65 * f), g * (1 - f), z + dx * (1.3 - .65 * f), x + dz * (1.3 - .65 * f), g * (1 - f), z - dx * (1.3 - .65 * f), .12, C.beam); s.bar(x - dz * 1.1, g * .7, z + dx * 1.1, x + dz * .9, g * .38, z - dx * .9, .09, C.beam) }
        if (k % 2 || tank) { const e = k % 4 > 1 ? 1 : -1, px = x - dz * H * e, pz = z + dx * H * e; s.bar(px, 0, pz, px, 2.5, pz, .06, C.steel, { fine: true }); s.bar(px, 2.5, pz, px + dz * .5 * e, 2.7, pz - dx * .5 * e, .05, C.steel, { fine: true }); s.lamp(px + dz * .5 * e, 2.6, pz - dx * .5 * e, k % 3 ? 'cold' : 'sodium', .7) }
      }
    })
    // the corner where it turns
    if (i < n - 2) { const [ex, ez] = dir(i + 1), open = (sx, sz) => dx === -sx && dz === -sz || ex === sx && ez === sz; s.span(bx, bz, at(i + 1), bx + 1, bz, at(i + 1), () => s.floor(bx - H, bz - H, bx + H, bz + H, 0, { rail: { ...(open(0, -1) ? {} : { n: true }), ...(open(0, 1) ? {} : { s: true }), ...(open(-1, 0) ? {} : { w: true }), ...(open(1, 0) ? {} : { e: true }) } })) }
  }
  // what is slung under it, in the open air's own heights; at both ends it turns down out of the way
  s.span(0, 0, 0, 1, 0, 0, () => {
    const paints = tank ? [[-.36, .1, C.alu], [.3, .14, C.silver]] : [[-.42, .16, C.silver], [-.05, .1, C.alu], [.28, .2, C.silver], [.55, .06, C.yellow]]
    for (const [o, r, p] of paints) {
      const line = pts.map(([x, z], i) => { const a = dir(Math.max(0, i - 1)), b = dir(Math.min(n - 2, i)), nx = i && i < n - 1 ? -a[1] - b[1] : -(i ? a : b)[1], nz = i && i < n - 1 ? a[0] + b[0] : (i ? a : b)[0]; return [x + nx * o, at(i) - .62 - r, z + nz * o] })
      const d0 = dir(0), d1 = dir(n - 2), e = .5 + Math.abs(o); line[0][0] += d0[0] * e; line[0][2] += d0[1] * e; line.at(-1)[0] -= d1[0] * e; line.at(-1)[2] -= d1[1] * e
      s.pipe([[line[0][0], line[0][1] - 1.6, line[0][2]], ...line, [line.at(-1)[0], line.at(-1)[1] - 1.6, line.at(-1)[2]]], r, p)
    }
  })
}

// ---------- the bundles from the units to the racks ----------
export function feeds(s, r) {
  UNITS.forEach((u, i) => {
    if (u.old) return
    const { x, z, q, L, D, reach } = unitAt(u), z0 = D / 2 - (D > 50 ? 15 : 9) + 4.6, to = reach - 2.2
    s.chunk(`feed${i}`); s.at(x, 0, z, q, () => {
      for (const lx of [-L / 2 + 4.5, L / 2 - 5.5]) {
        const n = 6, y = 9.75
        for (let k = 0; k < n; k++) {
          const px = lx + (k - 2.5) * .5, rad = r.range(.09, .19), p = [C.silver, C.alu, C.green, C.silver, C.alu2, C.yellow][(k + i) % 6], up = y + (k % 2) * .55
          s.pipe([[px, 5.3, z0 + 1 + k * .25], [px, up, z0 + 1 + k * .25], [px, up, to + (k % 3) * .7], [px, 8.75, to + (k % 3) * .7]], rad, p)
          s.valve(px, 6.5 + (k % 2) * .7, z0 + 1 + k * .25, rad, C.dark, 'y'); for (let d = z0 + 5 + k; d < to - 2; d += 7) s.flange(px, up, d, rad, p, 'z')
        }
        // (on top of them all)
        s.wall(lx, (z0 + to) / 2 + .8, 3, to - z0 - 1, y - .15, y + .65)
        // (portals either side of the road)
        for (let d = z0 + 4.5; d < to - 1; d += 6.5) { const [wx, , wz] = s.world(lx, 0, d); if (onRoad(wx, wz, 1.4) || s.solids.some(o => o.ax === undefined && o.y0 < lift(wx, wz) + 5 && Math.hypot(o.x - wx, o.z - wz) < 1.5 + (o.r ?? 0))) continue; for (const e of [-1.7, 1.7]) { s.bar(lx + e, 0, d, lx + e, y + .9, d, .22, C.beam); s.post(lx + e, d, .16, 0, y); s.box(lx + e, 0, d, .7, .3, .7, C.conc) } for (const h of [y - .26, y + .3]) s.bar(lx - 1.7, h, d, lx + 1.7, h, d, .16, C.beam, { h: .22 }); s.bar(lx - 1.7, 6.5, d, lx + 1.7, 3, d, .1, C.beam); s.lamp(lx, y - .54, d, 'sodium', .9) }
      }
    })
  })
}

// ---------- ducts and beds of pipe ----------
// a duct a man could walk in, its joints strapped; along x, y and z only
export function duct(s, pts, r, p = C.worn2) {
  s.pipe(pts, r, p, { seg: 18, bend: 1.7 })
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], k = [0, 1, 2].find(j => Math.abs(a[j] - b[j]) > .1), l = Math.abs(b[k] - a[k]), g = Math.sign(b[k] - a[k])
    for (let d = r * 1.8; d < l - r * 1.5; d += 1.9) { const c = [...a]; c[k] += g * d; s.lathe(...c, [[r, -.09], [r + .09, -.09], [r + .09, .09], [r, .09]], C.iron, { axis: 'xyz'[k], seg: 18, sharp: true, fine: true }) }
  }
}
// w (x) by d (z) of low silver pipes on blue posts, crossing over and under one another, with their valves
export function pipeBed(s, w, d, r) {
  const W = w / 2, D = d / 2
  for (let x = -W; x <= W + .1; x += w / Math.max(1, Math.round(w / 3.4))) { for (const z of [-D, D]) s.bar(x, 0, z, x, 2.3, z, .16, C.beam); for (const y of [.62, 1.42, 2.22]) s.bar(x, y, -D, x, y, D, .12, C.beam) }
  for (const y of [.62, 1.42, 2.22]) for (let z = -D + .3; z < D - .2;) {
    const rad = r.range(.07, .2), a = r() < .7 ? -W - r() * .6 : r.range(-W + 1, 0), b = r() < .7 ? W + r() * .6 : r.range(.5, W - 1), p = r() < .72 ? C.silver : r() < .5 ? C.alu : C.worn2, h = y + .07 + rad, turn = r()
    s.pipe([[a, turn < .5 ? 0 : h + .8, z], [a, h, z], ...(r() < .3 ? [[(a + b) / 2, h, z], [(a + b) / 2, h + .55, z], [(a + b) / 2 + 1, h + .55, z], [(a + b) / 2 + 1, h, z]] : []), [b, h, z], [b, turn < .25 || turn > .75 ? 0 : h + .7, z]], rad, p)
    if (r() < .5) s.valve(a + (b - a) * r.range(.15, .4), h, z, rad, C.dark, 'x'); if (r() < .6) s.flange(a + (b - a) * r.range(.6, .9), h, z, rad, p)
    z += rad * 2 + r.range(.12, .5)
  }
  s.wall(0, 0, w + .6, d + .3, 0, 2.45)
}

// ---------- the reactor pair ----------
export function twins(s, r) {
  const L = 46, D = 62, G = 6
  s.box(0, 0, 0, L, .1, D, C.conc2); s.floor(-L / 2, -D / 2, L / 2, D / 2, .1, { draw: false }); s.trim(C.beam)
  // two squat reactors in silver cladding, bridged together at three heights
  for (const e of [-1, 1]) s.at(e * 9, 0, 4, 0, () => {
    const R = 4.6
    s.lathe(0, 0, 0, [[4.3, 0], [4.3, 1], [R, 1.5], [R, 15.2], [4.1, 16.8], [2.6, 17.9], [0, 18.3]], C.worn2, { seg: 32 }); s.post(0, 0, R + .03, 0, 18.3, { fall: [[0, 0], [2.6, .4], [4.1, 1.5], [R, 2.6]] })
    for (let y = 2.6; y < 15; y += 2.5) s.lathe(0, y, 0, [[R, -.05], [R + .03, 0], [R, .05]], C.alu2, { seg: 32, fine: true })
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; s.bar(Math.cos(a) * (R + .02), 1.5, Math.sin(a) * (R + .02), Math.cos(a) * (R + .02), 15.2, Math.sin(a) * (R + .02), .05, C.alu2, { fine: true }) }
    for (const y of [LEVELS[0], WALK]) {
      s.gallery(0, 0, R - .02, G, y, { seg: 26, gaps: [e < 0 ? 0 : Math.PI, ...(e < 0 ? [Math.PI] : []), ...(y === LEVELS[0] ? [-Math.PI / 2] : [])] })
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + .35; s.bar(Math.cos(a) * R, y - 1.7, Math.sin(a) * R, Math.cos(a) * (G - .1), y - .14, Math.sin(a) * (G - .1), .2, C.beam); if (k % 3 === 0) { s.lathe(Math.cos(a) * (R - .1), y + 1.2, Math.sin(a) * (R - .1), [[0, .55], [.5, .5], [.5, -.5], [0, -.55]], C.alu, { seg: 12 }) } if (k % 4 === 1) { const u = Math.cos(a) * (G - .1), w = Math.sin(a) * (G - .1); s.bar(u, y, w, u, y + 2.4, w, .06, C.steel, { fine: true }); s.bar(u, y + 2.4, w, u * .93, y + 2.55, w * .93, .05, C.steel, { fine: true }); s.lamp(u * .93, y + 2.45, w * .93, k % 2 ? 'cold' : 'sodium', 1) } }
    }
    // (pipes that hug the shell, up a bit, round a bit)
    for (let k = 0; k < 11; k++) { const rad = r.range(.07, .2), o = R + .22 + rad + (k % 3) * .16, pts = []; let a = r() * TAU, y = r.range(1, 3); pts.push([Math.cos(a) * o, 0, Math.sin(a) * o]); for (let j = 0; j < 4; j++) { pts.push([Math.cos(a) * o, y, Math.sin(a) * o]); const to = a + r.range(.4, 1.1) * (k % 2 ? 1 : -1); for (let t = 1; t <= 4; t++) { const b = a + (to - a) * t / 4; pts.push([Math.cos(b) * o, y, Math.sin(b) * o]) } a = to; const was = y; y += r.range(1.2, 3.4); if (y > 5 && y < 7.2) y = was === 5.1 ? 7.4 : 5.1; if (y > 11.4) break } pts.push([Math.cos(a) * R * .97, pts.at(-1)[1], Math.sin(a) * R * .97]); s.pipe(pts, rad, k % 4 ? C.silver : C.alu, { seg: 7 }) }
    // the platform over it, and the great duct out of its top
    s.floor(-3.5, -3.5, 3.5, 3.5, LEVELS[2], { rail: { n: true, s: true, e: e < 0 ? [[-.65, .65]] : true, w: [[-.65, .65]] } }); for (const [x, z] of [[-3.3, -3.3], [3.3, -3.3], [3.3, 3.3], [-3.3, 3.3]]) s.bar(x * .7, 16.6, z * .7, x, LEVELS[2] - .15, z, .24, C.beam)
    duct(s, [[0, 17.8, 0], [0, 23, 0], [0, 23, 9.4], [0, 1.7, 9.4], [e * -5.6, 1.7, 9.4]], 1.15); s.post(0, 0, 1.2, 17, 24.1); s.post(0, 9.4, 1.2, 0, 24.1)
    for (const [x, z] of [[-2.6, 2.4], [2.6, -2.4]]) { s.lathe(x, LEVELS[2], z, [[.3, 0], [.3, 1.1], [.45, 1.1], [.45, 1.3], [0, 1.3]], C.red, { seg: 10, sharp: true }); s.post(x, z, .45, LEVELS[2], LEVELS[2] + 1.3) }
    s.lamp(3, LEVELS[2] + 3, 3, 'cold', 1.6); s.bar(3.4, LEVELS[2], 3.4, 3.4, LEVELS[2] + 3, 3.4, .07, C.steel); s.bar(3.4, LEVELS[2] + 3, 3.4, 3, LEVELS[2] + 3.12, 3, .06, C.steel); s.steam(-2.6, 20.4, 2.4, .8, { size: 1 })
  })
  for (const y of [LEVELS[0], WALK]) catwalk(s, -3.05, 4, 3.05, 4, y, { p: C.beam }); catwalk(s, -5.5, 4, 5.5, 4, LEVELS[2], { p: C.beam })
  s.box(0, 0, 13.4, 5.4, 4, 3.6, C.worn2, { solid: true }); for (let y = .6; y < 4; y += .7) s.box(0, y, 13.4, 5.5, .08, 3.7, C.alu2, { fine: true }); duct(s, [[0, 3.8, 13.4], [0, 8.4, 13.4], [0, 8.4, 20.4], [5.4, 8.4, 20.4]], 1)
  // (its stairs, out to every level)
  s.at(-17.2, 0, 7.075, 0, () => stairTower(s, LEVELS.slice(0, 3), 'e')); for (const y of [LEVELS[0], WALK]) catwalk(s, -15.9, 4, -14.95, 4, y); catwalk(s, -15.9, 4, -12.5, 4, LEVELS[2])
  // the regenerators: white drums, rusted cones and a stack each with a collar in struts
  for (const x of [-2, 9]) s.at(x, 0, -17, 0, () => {
    s.lathe(0, 0, 0, [[3.1, 0], [3.1, .4], [3, .4], [3, 7.4], [3.2, 7.4], [3.2, 7.8]], C.worn, { seg: 26, sharp: true }); s.lathe(0, 7.8, 0, [[3.2, 0], [1.9, 2.4], [1.55, 4.8]], C.iron, { seg: 26 }); s.lathe(0, 12.6, 0, [[1.55, 0], [1.55, 11.4]], C.worn, { seg: 22 }); s.post(0, 0, 3.05, 0, 9); s.post(0, 0, 1.7, 9, 27)
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, c = Math.cos(a), w = Math.sin(a); s.bar(c * 3.02, .4, w * 3.02, c * 3.02, 7.4, w * 3.02, .12, C.worn); s.bar(c * 3.15, 7.8, w * 3.15, c * 1.6, 12.4, w * 1.6, .1, C.iron) }
    for (const y of [2.6, 5, 9.6, 15, 18, 21]) s.lathe(0, y, 0, y < 7 ? [[3, -.07], [3.06, 0], [3, .07]] : [[1.55 + Math.max(0, 11 - y) * .75, 0], [1.62 + Math.max(0, 11 - y) * .75, .05], [1.55, .12]], C.iron, { seg: 22, fine: true })
    s.lathe(0, 24, 0, [[1.55, 0], [2.1, .3], [1.75, 2.5], [1.5, 2.5], [1.5, -.5]], C.soot, { seg: 22, sharp: true }); s.lathe(0, 24, 0, [[2.1, 0], [3.1, 0], [3.1, .22], [2.1, .22]], C.worn, { seg: 26, sharp: true }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, b = a + (k % 2 ? .3 : -.3); s.bar(Math.cos(a) * 3, 24.2, Math.sin(a) * 3, Math.cos(b) * 1.85, 26.1, Math.sin(b) * 1.85, .07, C.worn) }
    s.gallery(0, 0, 2.98, 4.4, LEVELS[0], { seg: 22, gaps: [x < 0 ? 0 : Math.PI, Math.PI / 2, ...(x < 0 ? [Math.PI - .06] : [])] })
    s.steam(0, 27, 0, 1.6, { rise: 3, size: 2 }); s.lamp(2, 24.8, 0, 'red', .9); for (const a of [.8, 2.4, 4]) { s.bar(Math.cos(a) * 4.3, LEVELS[0], Math.sin(a) * 4.3, Math.cos(a) * 4.3, LEVELS[0] + 2.4, Math.sin(a) * 4.3, .06, C.steel, { fine: true }); s.lamp(Math.cos(a) * 4.2, LEVELS[0] + 2.4, Math.sin(a) * 4.2, 'sodium', 1) }
  })
  s.winding(-2, -17, 4.45, 5.65, Math.PI - 1.72, 1.72, 0, LEVELS[0]); catwalk(s, 2.35, -17, 4.65, -17, LEVELS[0], { p: C.beam }); catwalk(s, 9, -12.65, 9, -1.95, LEVELS[0], { p: C.beam }); catwalk(s, -2, -12.65, -2, -9, LEVELS[0], { p: C.beam })
  s.floor(-9.65, -9, -1.35, -7.7, LEVELS[0], { rail: { n: [[-2.65, -1.35]], e: true, w: true, s: [[-9.65, -8.35]] } }); catwalk(s, -9, -7.7, -9, -1.95, LEVELS[0], { p: C.beam })
  // the coke drum's old dome, the ducts between, and the beds of pipe before it all
  s.lathe(12, 0, 21, [[6, 0], [6, 7], [5.5, 9.4], [4.2, 11.3], [2.2, 12.6], [0, 13]], C.iron, { seg: 30 }); s.post(12, 21, 6.05, 0, 13, { fall: [[0, 0], [2.2, .4], [4.2, 1.7], [5.5, 3.6], [6, 6]] }); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; s.bar(12 + Math.cos(a) * 6, 0, 21 + Math.sin(a) * 6, 12 + Math.cos(a) * 6, 7, 21 + Math.sin(a) * 6, .14, C.iron) }
  duct(s, [[12, 12.4, 21], [12, 16, 21], [20.4, 16, 21], [20.4, 1, 21], [20.4, 1, 6]], .9); s.post(20.4, 21, 1, 0, 16); s.wall(20.4, 13, 1.8, 15, 0, 1.9, { along: 'z' }); s.steam(12, 13.4, 21, 1.8, { rise: 2, size: 2.6 })
  s.at(-9, .1, 20.5, 0, () => pipeBed(s, 17, 3.4, r)); s.at(-9, .1, 27, 0, () => pipeBed(s, 24, 3, r)); s.at(-18.5, .1, -14, 1, () => pipeBed(s, 18, 3, r))
  for (const [x, z] of [[-21, 15], [21.5, -8], [-14, -24], [15, -27], [-21, 29]]) { s.bar(x, 0, z, x, 7, z, .12, C.steel); s.bar(x, 7, z, x + (x > 0 ? -1 : 1), 7.4, z, .09, C.steel); s.lamp(x + (x > 0 ? -1 : 1), 7.2, z, 'sodium', 2.4); s.post(x, z, .12, 0, 4) }
  s.sign('KRACKER 2  ·  TVILLINGARNA', 0, 5.4, 30.6, 9, .9, 0, { bg: NASTE_CSS, fg: '#ffffff', glow: .7, double: true }); for (const e of [-4, 4]) s.bar(e, 0, 30.5, e, 5.9, 30.5, .14, C.beam)
  s.trim()
}

