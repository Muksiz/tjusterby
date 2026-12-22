// Sköldvik refinery from the inside: the control building, as it looks on the map (assets/buildings/refinerysite.js
// controlHouse): a blast-proof ground floor and two floors glazed all round with panes that lean out at the top, over the
// plant. Ground floor: the hall, lockers and the relay room; the first: the canteen of the night shift and the plan table;
// the second: the control room, a horseshoe of mimic panels and the operators' desks. No DOM, no three.js.
import { PAINT as C, paint } from './oilkit.js'
import { stairTower } from './oilunits.js'

// where the glazed bridge to the head office comes in, on the first floor's south side
export const HATCH = 6
export const HOUSE = { w: 28.8, floor: 4.6, floors: 3, lean: .28 }
const R = (c, gloss = .2, glow = 0) => paint(c, gloss, { room: 1, glow })
export const I = {
  wall: R(0xd9d6c8), low: R(0x8fa39a), floor: R(0x8d9089, .5), tile: R(0xb5b2a6, .5), ceil: R(0xe8e6de), lamp: R(0xfff4dc, 0, 1), wood: R(0xa87b4d, .4), dark: R(0x34393d, .4), grey: R(0x9aa0a2, .4), panel: R(0xc9c6b4, .3),
  blue: R(0x1f4b7a, .3), chair: R(0x24282c, .2), green: R(0x1f7a46, .3), red: R(0xb8291f, .4), white: R(0xf0eee6, .4), yellow: R(0xe2b526, .3), carpet: R(0x46525c, .05), plant: R(0x3f7a35, .1), steel: R(0x8b9296, .5),
}
export const LED = [R(0xff3018, 0, .9), R(0x38ff6a, 0, .8), R(0xffc23a, 0, .9), R(0x9fd8ff, 0, .8)]

export function controlHouse(S, rnd) {
  const { w, floor: H, lean } = HOUSE, W = w / 2, out = Math.tan(lean) * (H - .95)
  const y = k => .15 + k * H, stairs = { x0: -13.7, x1: -10.3, z0: -10, z1: -2.8 }
  // ----- the shell -----
  S.box(0, 0, 0, w + 1.6, .15, w + 1.6, C.conc)
  S.floor(-W - .8, -W - .8, W + .8, W + .8, .15, { draw: false })
  // the ground floor's walls, a door in the east side (to the road) and one in the south
  const door = 2.4, dh = 2.5, wallRun = (side, gaps) => {
    let from = -W
    for (const g of [...gaps, W + door / 2]) {
      const a = from, e = g - door / 2, m = (a + e) / 2, l = e - a
      if (l > 0) for (const [p, off, t] of [[C.cream, W - .1, .22], [I.wall, W - .27, .12]]) { const o = side[0] === '-' ? -off : off; if (side.endsWith('x')) S.box(m, .15, o, l, H, t, p); else S.box(o, .15, m, t, H, l, p) }
      if (l > 0) { const t = .4; const o = side[0] === '-' ? .18 - W : W - .18; if (side.endsWith('x')) S.wall(m, o, l, t, 0, H); else S.wall(o, m, t, l, 0, H) }
      if (g < W) for (const [p, off, t] of [[C.cream, W - .1, .22], [I.wall, W - .27, .12]]) if (side === 'x') S.box(g, .15 + dh, off, door, H - dh, t, p); else S.box(off, .15 + dh, g, t, H - dh, door, p)
      from = g + door / 2
    }
  }
  wallRun('x', [8]); wallRun('-x', []); wallRun('z', [-3]); wallRun('-z', [])
  for (const s of [-1, 1]) { S.box(0, H - .75, s * (W + .02), w + .1, .5, .06, C.blue); S.box(s * (W + .02), H - .75, 0, .06, .5, w + .1, C.blue) }
  for (const z of [-9, 4, 9]) { S.box(W + .02, 1.6, z, .05, 1, 1.6, C.window); S.box(W - .34, 1.6, z, .03, 1, 1.6, I.dark) }
  // (each door: its canopy, its lamp and its leaves pushed open)
  S.box(W + 1.1, 2.9, -3, 2.4, .14, 3.8, C.steel); S.lamp(W + 1, 2.8, -3, 'warm', 1.6, { body: false }); S.box(8, 2.9, W + 1.1, 3.8, .14, 2.4, C.steel); S.lamp(8, 2.8, W + 1, 'warm', 1.6, { body: false })
  for (const s of [-1, 1]) { S.box(W + .55, .15, -3 + s * 1.24, 1.1, 2.4, .06, C.dark); S.box(8 + s * 1.24, .15, W + .55, .06, 2.4, 1.1, C.dark) }
  S.sign('KONTROLLRUM', W + .08, H - .5, 5, 6, .62, Math.PI / 2, { bg: '#1f4b7a', fg: '#ffffff', glow: .5 }); S.sign('KONTROLLRUM', -4, H - .5, W + .08, 6, .62, 0, { bg: '#1f4b7a', fg: '#ffffff', glow: .5 })
  // the slabs, with the stairs' hole; the panes between them
  const slab = (yy, e, p, hole) => {
    const h = stairs, parts = hole ? [[-W - e, h.x0, -W - e, W + e], [h.x1, W + e, -W - e, W + e], [h.x0, h.x1, -W - e, h.z0], [h.x0, h.x1, h.z1, W + e]] : [[-W - e, W + e, -W - e, W + e]]
    for (const [a, b, c, d] of parts) { S.box((a + b) / 2, yy - .3, (c + d) / 2, b - a, .24, d - c, p === 'out' ? C.cream : p); S.box((a + b) / 2, yy - .36, (c + d) / 2, b - a, .06, d - c, I.ceil); S.box((Math.max(a, -W) + Math.min(b, W)) / 2, yy - .06, (Math.max(c, -W) + Math.min(d, W)) / 2, Math.min(b, W) - Math.max(a, -W), .06, Math.min(d, W) - Math.max(c, -W), yy > 8 ? I.carpet : I.floor); if (hole) S.floor(a, c, b, d, yy, { draw: false, thick: .36 }) }
  }
  S.box(0, .151, 0, w - .6, .01, w - .6, I.tile)
  for (const k of [1, 2]) {
    const b = y(k), sill = .55, top = b + H - .36
    slab(b, k === 1 ? .35 : out + .3, 'out', true)
    for (const s of [-1, 1]) {
      const runs = k === 1 && s > 0 ? [[-W, HATCH - 1.4], [HATCH + 1.4, W]] : [[-W, W]]
      for (const [u0, u1] of runs) { const m = (u0 + u1) / 2, l = u1 - u0; S.box(m, b, s * (W - .1), l, sill, .2, C.cream); S.box(m, b, s * (W - .26), l - .2, sill, .1, I.low); S.wall(m, s * W, l, .5, b, b + H) }
      S.box(s * (W - .1), b, 0, .2, sill, w, C.cream); S.box(s * (W - .26), b, 0, .1, sill, w - .4, I.low); S.wall(s * W, 0, .5, w, b, b + H)
    }
    const o = Math.tan(lean) * (top - b - sill), n = 14, P = (u, t, side) => { const q = W + o * t, v = u * q, yy = b + sill + (top - b - sill) * t; return side === 0 ? [v, yy, q] : side === 1 ? [q, yy, -v] : side === 2 ? [-v, yy, -q] : [-q, yy, v] }
    for (let side = 0; side < 4; side++) {
      const gate = k === 1 && side === 0, g0 = (HATCH - 1.4) / W, g1 = (HATCH + 1.4) / W
      if (gate) { S.glass(P(-1, 0, 0), P(g0, 0, 0), P(g0, 1, 0), P(-1, 1, 0)); S.glass(P(g1, 0, 0), P(1, 0, 0), P(1, 1, 0), P(g1, 1, 0)); S.glass(P(g0, .62, 0), P(g1, .62, 0), P(g1, 1, 0), P(g0, 1, 0)) } else S.glass(P(-1, 0, side), P(1, 0, side), P(1, 1, side), P(-1, 1, side))
      for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n; if (gate && u > g0 && u < g1) continue; const a = P(u, 0, side), e = P(u, 1, side); S.bar(...a, ...e, i % n ? .07 : .16, C.dark) }
      S.bar(...P(-1, .99, side), ...P(1, .99, side), .12, C.dark); if (gate) { S.bar(...P(-1, 0, 0), ...P(g0, 0, 0), .12, C.dark); S.bar(...P(g1, 0, 0), ...P(1, 0, 0), .12, C.dark); for (const u of [g0, g1]) S.bar(...P(u, 0, 0), ...P(u, 1, 0), .16, C.dark) } else S.bar(...P(-1, 0, side), ...P(1, 0, side), .12, C.dark)
    }
    // (lamps in the ceiling, in rows)
    for (let x = -9; x <= 12; x += 5.2) for (let z = -10.5; z <= 11; z += 5.2) S.box(x, top - (k === 2 ? .09 : .03), z, 2.6, .04, .5, I.lamp)
  }
  S.box(0, y(3) - .36, 0, w + 2 * out + 1, .5, w + 2 * out + 1, C.cream); S.box(0, y(3) - .4, 0, w + 2 * out + .6, .04, w + 2 * out + .6, I.ceil)
  // the roof, up an outside stair at the back: its cooling plant and the mast
  const E = W + out + .5, ry = y(3) + .14
  S.floor(-E, -E, E, E, ry, { draw: false, thick: .6 }); S.floor(-E, -E, E, E, ry, { see: false, p: C.conc2, thick: .02, rail: { n: [[-9.05, -7.65]], s: true, e: true, w: true } })
  // (the stair tower stands clear of the panes: its top landing bridges over to the roof)
  S.at(-5.5, 0, -E - 5.2, 2, () => stairTower(S, [y(1) + 1, y(2) + 1, ry], 'e'))
  S.floor(-9.05, -E - 2.85, -6.85, -E - 1.4, ry, { rail: { n: true, w: true } }); S.floor(-9.05, -E - 1.4, -7.65, -E + .02, ry, { rail: { w: true, e: true } })
  for (const x of [-3, 3]) { S.box(x, ry, -4, 4, 2.1, 3, C.alu2, { solid: true }); S.lathe(x, ry + 2.1, -4, [[1, 0], [1, .4], [.9, .4], [.9, 0]], C.steel, { seg: 16 }); S.fan(x, ry + 2.35, -4, .86); S.steam(x, ry + 2.6, -4, .35, { rise: 1.2, size: .9 }) }
  S.lathe(11, ry, -11, [[.22, 0], [.08, 15]], C.alu2, { seg: 8 }); S.post(11, -11, .3, ry, ry + 10); S.lamp(11, ry + 15.2, -11, 'red', 1.4); for (const [x, z] of [[-13, 12], [13, 12]]) { S.bar(x, ry, z, x, ry + 2.8, z, .08, C.steel); S.lamp(x, ry + 2.8, z, 'warm', 1.2) }

  // ----- the stairs inside -----
  for (const k of [0, 1]) {
    const a = y(k), m = a + H / 2, e = y(k + 1)
    S.stairs(-12.9, -2.8, -12.9, -8.2, a, m, 1.4, { open: false, p: I.grey, rails: 1 }); S.stairs(-11.1, -8.2, -11.1, -2.8, m, e, 1.4, { open: false, p: I.grey, rails: 1 }); S.floor(-13.7, -9.9, -10.3, -8.15, m, { see: false, p: I.grey, thick: .2 })
  }
  for (const k of [1, 2]) { S.rail(-10.3, -9.95, -10.3, -2.8, y(k)); S.wall(-10.3, -6.4, .1, 7.1, y(k), y(k) + 1.1) }
  S.rail(-13.7, -2.75, -12.0, -2.75, y(2)); S.wall(-12.85, -2.75, 1.7, .1, y(2), y(2) + 1.1)

  // ----- the ground floor: hall, lockers, relay room -----
  const g = y(0)
  S.box(9.5, g, 2.4, 3.6, 1.05, .8, I.wood, { solid: true }); S.box(9.5, g + 1.05, 2.4, 3.8, .06, 1, I.white); S.screen('text', 9.9, g + 1.42, 2.5, .6, .42, Math.PI)
  S.box(-3, g, -3, .16, H - .4, 22, I.wall); S.wall(-3, -3, .2, 22, 0, H); S.box(-3, g, 11.6, .16, H - .4, 5, I.wall); S.wall(-3, 11.6, .2, 5, 0, H) // (a doorway at z 8 to 9.1)
  for (let i = 0; i < 9; i++) { S.box(0 + i * .82, g, -13.4, .78, 2, .6, i % 3 ? I.blue : I.low, { solid: true }); S.box(.28 + i * .82, g + 1, -13.08, .05, .16, .03, I.steel, { fine: true }); if (i % 2) S.lathe(i * .82, g + 2, -13.35, [[.19, 0], [.17, .09], [0, .16]], i % 4 === 1 ? I.yellow : I.white, { seg: 10 }) }
  S.box(4, g, -9.6, 5, .45, .5, I.wood, { solid: true }); S.sign('SKYDDSHJÄLM OBLIGATORISK\nRÖKNING FÖRBJUDEN', 3.5, g + 2.9, -13.98, 5, 1, 0, { bg: '#1f4b7a', fg: '#ffffff', glow: .7, room: 1 })
  S.sign('DAGAR UTAN OLYCKA: 3', W - .42, g + 2.6, -8.6, 4.4, .7, -Math.PI / 2, { bg: '#16221d', fg: '#ffd23a', glow: .8, room: 1 })
  for (let x = 0; x <= 12; x += 6) for (let z = -10; z <= 11; z += 5) S.box(x, g + H - .42, z, 2.6, .04, .5, I.lamp)
  for (let z = -9; z <= 11; z += 5) S.box(-8, g + H - .42, z, 2.6, .04, .5, I.lamp)
  for (let i = 0; i < 2; i++) for (let k = 0; k < 6; k++) { const x = -7.7 + i * 3, z = -11 + k * 1.1; S.box(x, g, z, .9, 2.2, 1.06, I.dark, { solid: true }); for (let n = 0; n < 12; n++) S.box(x + .46, g + .25 + (n % 6) * .32, z - .3 + (n > 5 ? .5 : 0), .02, .05, .09, LED[rnd() * 4 | 0], { fine: true }) }
  S.sign('RELÄRUM', -2.9, g + 2.75, 8.55, 1.5, .3, Math.PI / 2, { bg: '#e2b526', fg: '#16221d', glow: .6, room: 1 })
  for (const [x, z] of [[12.6, 12.6], [1, 12.8]]) pot(S, x, g, z)

  // ----- the first floor: the shift's own room, and the refinery on a table -----
  const f = y(1)
  S.box(4, f, -11.6, 9, .92, .8, I.white, { solid: true }); S.box(4, f + .92, -11.6, 9.1, .05, .9, I.wood); S.box(7.6, f + .97, -11.7, .5, .55, .4, I.dark); S.box(1.2, f, -12, .9, 2, .8, I.grey, { solid: true })
  S.spot('coffee', 7.6, f, -10.6, 'Ta en kopp kaffe', 1.6)
  for (const [x, z] of [[-1, -5], [5, -5.5], [10.5, -4.5]]) { S.lathe(x, f, z, [[.4, 0], [.07, .05], [.07, .72], [.85, .72], [.85, .77], [0, .77]], I.wood, { seg: 18, sharp: true }); S.post(x, z, .8, f, f + .8); for (let k = 0; k < 4; k++) chair(S, x + Math.cos(k * 1.57 + .6) * 1.25, f, z + Math.sin(k * 1.57 + .6) * 1.25, -k * 1.57 - .6 + Math.PI / 2) }
  S.box(4, f, 6, 7.2, .8, 5.2, I.wood, { solid: true }); S.box(4, f + .8, 6, 7, .04, 5, I.green); model(S, 4, f + .84, 6, rnd)
  S.spot('model', 4, f, 9.2, 'Titta på modellen av raffinaderiet', 1.8)
  for (const z of [3, 7.6]) { S.box(-7, f, z, 1.1, .45, 3.4, I.blue, { solid: true }); S.box(-7.55, f + .4, z, .25, .5, 3.4, I.blue) }
  S.sign('LUGNA GATAN', 4, f + 3.3, -W + .5, 4, .5, 0, { bg: '#1f7a46', fg: '#ffffff', glow: .6, room: 1 })
  for (const [x, z] of [[12.4, 12.4], [12.4, -12.4], [-9, 12.4]]) pot(S, x, f, z)
  S.person(5.6, f, -10.4, Math.PI, 'stand')

  // ----- the second floor: the control room -----
  // a horseshoe of tall panels, its back to the north-west, its opening towards the plant (east) and the south
  const c = y(2), cx = 1.5, cz = 0, r = 8.6, N = 13, a0 = Math.PI * .62, a1 = Math.PI * 1.62
  for (let i = 0; i < N; i++) {
    const a = a0 + (a1 - a0) * (i + .5) / N, wd = 2 * r * Math.sin((a1 - a0) / N / 2) + .02, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, face = Math.atan2(-Math.cos(a), -Math.sin(a)), nx = -Math.cos(a), nz = -Math.sin(a), tx = -nz * wd / 2, tz = nx * wd / 2
    S.bar(x - tx, c + 1.62, z - tz, x + tx, c + 1.62, z + tz, .5, I.panel, { h: 3.2 }); S.line(x - tx, z - tz, x + tx, z + tz, c, c + 3.4, .3)
    S.screen('mimic' + i % 7, x + nx * .27, c + 2.15, z + nz * .27, wd * .97, 2, face); S.screen('gauges' + i % 3, x + nx * .3, c + 1.02, z + nz * .3, wd * .97, .26, face)
    // (the bench along its foot: a sloping desk of switches)
    const bx = x + nx * .85, bz = z + nz * .85
    S.bar(bx - tx * .9, c + .4, bz - tz * .9, bx + tx * .9, c + .4, bz + tz * .9, .7, I.panel, { h: .8 }); S.line(bx - tx * .9, bz - tz * .9, bx + tx * .9, bz + tz * .9, c, c + 1, .36)
    S.screen('switches' + i % 3, bx, c + .88, bz, wd * .9, .72, face, 1.22)
    S.sign(`NÄ ${11 + i}`, x + nx * .27, c + 3.3, z + nz * .27, .8, .22, face, { bg: null, fg: '#16221d', room: 1 })
  }
  // the operators' desks: two arcs of screens, seen over from the panels to the windows
  for (const [q, R2, n] of [[0, 3.6, 5]]) for (let i = 0; i < n; i++) {
    const a = a0 + .35 + (a1 - a0 - .7) * i / (n - 1) + q, x = cx + Math.cos(a) * R2, z = cz + Math.sin(a) * R2, nx = -Math.cos(a), nz = -Math.sin(a), tx = -nz, tz = nx, face = Math.atan2(nx, nz)
    S.bar(x - tx * .98, c + .74, z - tz * .98, x + tx * .98, c + .74, z + tz * .98, .95, I.wood, { h: .06 }); S.box(x, c, z, .7, .72, .7, I.grey); S.line(x - tx, z - tz, x + tx, z + tz, c, c + 1, .4)
    for (const s of [-.5, .5]) { S.screen(['trend', 'flow', 'alarm', 'text', 'flow'][(i * 2 + (s > 0 ? 1 : 0)) % 5], x + tx * s - nx * .18, c + 1.16, z + tz * s - nz * .18, .86, .54, face, .1); S.bar(x + tx * s - nx * .24 - tx * .44, c + 1.16, z + tz * s - nz * .24 - tz * .44, x + tx * s - nx * .24 + tx * .44, c + 1.16, z + tz * s - nz * .24 + tz * .44, .06, I.dark, { h: .6 }) }
    S.bar(x + nx * .2 - tx * .3, c + .785, z + nz * .2 - tz * .3, x + nx * .2 + tx * .3, c + .785, z + nz * .2 + tz * .3, .2, I.dark, { h: .03, fine: true })
    chair(S, x + nx * .95, c, z + nz * .95, face + Math.PI + (rnd() - .5))
  }
  // the long desk by the east windows, looking out over it all: the shift leader's place, and the red button
  S.box(12, c, 0, 1.2, .75, 9, I.wood, { solid: true }); for (const z of [-3.2, -1.1, 1.1, 3.2]) { S.box(12.35, c + .75, z, .06, .5, .95, I.dark); S.screen(z < -2 ? 'cam' : z < 0 ? 'flow' : z < 2 ? 'trend' : 'alarm', 12.31, c + 1.02, z, .88, .46, -Math.PI / 2) ; chair(S, 10.7, c, z, -Math.PI / 2) }
  S.box(12, c + .75, 4.9, .5, .3, .5, I.yellow); S.lathe(12, c + 1.05, 4.9, [[.15, 0], [.15, .08], [.1, .13], [0, .14]], I.red, { seg: 14 }); S.box(12, c, 4.9, .6, .75, .6, I.grey, { solid: true })
  S.spot('flare', 11.3, c, 4.9, 'Tryck på den röda knappen', 1.5)
  S.spot('seat', 10.7, c, -1.1, 'Sätt dig vid skiftledarens plats', 1.1, { sit: [10.75, c + 1.32, -1.1], yaw: -Math.PI / 2, pitch: -.06 })
  S.sign('NÄSTE · SKÖLDVIK · SKIFT C', 1.5, c + 3.85, -W + .55, 7, .45, 0, { bg: '#1f7a46', fg: '#ffffff', glow: .6, room: 1 })
  for (const [x, z] of [[13, 12.6], [13, -12.6], [-12.6, 12.6]]) pot(S, x, c, z)
  S.person(cx + Math.cos(2.6) * 2.4, c, cz + Math.sin(2.6) * 2.4, Math.atan2(Math.cos(2.6), Math.sin(2.6)), 'work'); S.person(10.9, c, 7.2, Math.PI / 2, 'stand')
}
export function chair(S, x, y, z, a) {
  // (a: the way it faces, as rotation.y; round, so it needs no quarter turn)
  S.lathe(x, y, z, [[.3, .02], [.05, .07], [.05, .42], [.27, .44], [.27, .5], [0, .51]], I.chair, { seg: 10 })
  const bx = -Math.sin(a) * .26, bz = -Math.cos(a) * .26, sx = Math.cos(a) * .24, sz = -Math.sin(a) * .24
  S.bar(x + bx - sx, y + .82, z + bz - sz, x + bx + sx, y + .82, z + bz + sz, .06, I.chair, { h: .5 })
}
export function pot(S, x, y, z) {
  S.lathe(x, y, z, [[.24, 0], [.33, .5], [.28, .5], [0, .46]], I.white, { seg: 12 }); S.post(x, z, .32, y, y + 1)
  for (let k = 0; k < 9; k++) { const a = k * 2.4, l = .35 + k % 3 * .14; S.bar(x, y + .46, z, x + Math.cos(a) * l, y + 1.1 + k % 4 * .2, z + Math.sin(a) * l, .13, I.plant, { h: .02 }) }
}
// the refinery itself, a metre to four hundred
function model(S, x, y, z, rnd) {
  S.box(x + 2.9, y, z + .2, .9, .01, 4.6, I.blue); S.box(x - .3, y, z, 5.4, .012, .14, I.dark); for (const e of [-1.9, .5]) S.box(x + e, y, z - .1, .09, .013, 4.4, I.dark)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) S.lathe(x + .9 + i * .3, y, z - 2 + j * .32, [[.1, 0], [.1, .12], [0, .14]], I.white, { seg: 10 })
  for (let i = 0; i < 3; i++) S.lathe(x + 1.7, y, z + .6 + i * .5, [[.17, 0], [.17, .14], [0, .15]], I.white, { seg: 12 })
  for (let k = 0; k < 9; k++) { const u = x - 2.6 + (k % 3) * 1.2, v = (k < 6 ? z - 1.9 + (k / 3 | 0) * .8 : z + 1.4); S.box(u, y, v, .5, .22, .34, I.steel); for (let n = 0; n < 3; n++) S.lathe(u - .2 + n * .2, y, v, [[.035, 0], [.035, .4 + rnd() * .3], [0, .75]], I.grey, { seg: 6 }) }
  for (const [u, v] of [[-3, 1.9], [2.2, .3]]) S.lathe(x + u, y, z + v, [[.03, 0], [.02, .7], [.045, .78], [0, .95]], LED[0], { seg: 6 })
}
