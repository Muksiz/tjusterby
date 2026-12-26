// Sköldvik refinery from the inside: the control building, as it looks on the map (assets/buildings/refinerysite.js
// controlHouse): a blast-proof ground floor and two floors glazed all round with panes that lean out at the top, over the
// plant. Ground floor: the hall, lockers and the relay room; the first: the canteen of the night shift and the plan table;
// the second: the control room, a horseshoe of mimic panels and the operators' desks. No DOM, no three.js.
import { PAINT as C } from './oilkit.js'
import { controlRooms } from './oilcontrolrooms.js'
import { I, panelLamp, skirt } from './oilfurniture.js'
import { stairTower } from './oilunits.js'

// where the glazed bridge to the head office comes in, on the first floor's south side
export const HATCH = 6
export const HOUSE = { w: 28.8, floor: 4.6, floors: 3, lean: .28 }
const DEEP = { ...I.carpet, r: 74, g: 86, b: 100 }
// pit: [x0, z0, x1, z1] in its own frame, left open in the ground floor (the story's: oilcult.js), or null
export const beside = ([x0, z0, x1, z1], pit) => !pit ? [[x0, z0, x1, z1]] : [[x0, z0, pit[0], z1], [pit[2], z0, x1, z1], [pit[0], z0, pit[2], pit[1]], [pit[0], pit[3], pit[2], z1]]
export function controlHouse(S, rnd, pit = null) {
  const { w, floor: H, lean } = HOUSE, W = w / 2, out = Math.tan(lean) * (H - .95)
  const y = k => .15 + k * H, stairs = { x0: -13.7, x1: -10.3, z0: -10, z1: -2.8 }
  // ----- the shell -----
  for (const [x0, z0, x1, z1] of beside([-W - .8, -W - .8, W + .8, W + .8], pit)) { S.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, .15, z1 - z0, C.conc); S.floor(x0, z0, x1, z1, .15, { draw: false }) }
  // the ground floor's walls, a door in the east side (to the road) and one in the south
  const door = 2.4, dh = 2.5, wallRun = (side, gaps) => {
    let from = -W
    for (const g of [...gaps, W + door / 2]) {
      const a = from, e = g - door / 2, m = (a + e) / 2, l = e - a
      if (l > 0) for (const [p, off, t] of [[C.cream, W - .1, .22], [I.wall, W - .27, .12]]) { const o = side[0] === '-' ? -off : off; if (side.endsWith('x')) S.box(m, .15, o, l, H, t, p); else S.box(o, .15, m, t, H, l, p) }
      if (l > 0) { const t = .4; const o = side[0] === '-' ? .18 - W : W - .18; if (side.endsWith('x')) S.wall(m, o, l, t, 0, H); else S.wall(o, m, t, l, 0, H) }
      if (g < W) for (const [p, off, t] of [[C.cream, W - .1, .22], [I.wall, W - .27, .12]]) if (side === 'x') S.box(g, .15 + dh, off, door, H - dh, t, p); else S.box(off, .15 + dh, g, t, H - dh, door, p)
      if (g < W) if (side === 'x') S.wall(g, W - .18, door, .4, .15 + dh, H); else S.wall(W - .18, g, .4, door, .15 + dh, H)
      from = g + door / 2
    }
  }
  wallRun('x', [8]); wallRun('-x', []); wallRun('z', [-3]); wallRun('-z', [])
  for (const s of [-1, 1]) { S.box(0, H - .75, s * (W + .02), w + .1, .5, .06, C.blue); S.box(s * (W + .02), H - .75, 0, .06, .5, w + .1, C.blue) }
  for (const z of [-9, 4, 9]) { S.box(W + .02, 1.6, z, .05, 1, 1.6, C.window); S.box(W - .34, 1.6, z, .03, 1, 1.6, I.dark) }
  // (each door: its canopy, its lamp and its leaves pushed open)
  S.box(W + 1.1, 2.9, -3, 2.4, .14, 3.8, C.steel, { solid: true }); S.lamp(W + 1, 2.8, -3, 'warm', 1.6, { body: false }); S.box(8, 2.9, W + 1.1, 3.8, .14, 2.4, C.steel, { solid: true }); S.lamp(8, 2.8, W + 1, 'warm', 1.6, { body: false })
  for (const s of [-1, 1]) { S.box(W + .55, .15, -3 + s * 1.24, 1.1, 2.4, .06, C.dark); S.box(8 + s * 1.24, .15, W + .55, .06, 2.4, 1.1, C.dark) }
  // Put the names on the canopies, visible from the road under the projecting upper floors.
  const label = { bg: '#1f4b7a', fg: '#ffffff', glow: .5 }
  S.box(W + 2.26, 2.81, -3, .1, .52, 3.8, C.dark); S.sign('KONTROLLRUM', W + 2.32, 3.07, -3, 3.74, .46, Math.PI / 2, label)
  S.box(8, 2.81, W + 2.26, 3.8, .52, .1, C.dark); S.sign('KONTROLLRUM', 8, 3.07, W + 2.32, 3.74, .46, 0, label)
  // the slabs, with the stairs' hole; the panes between them
  const slab = (yy, e, p, hole) => {
    const h = stairs, parts = hole ? [[-W - e, h.x0, -W - e, W + e], [h.x1, W + e, -W - e, W + e], [h.x0, h.x1, -W - e, h.z0], [h.x0, h.x1, h.z1, W + e]] : [[-W - e, W + e, -W - e, W + e]]
    for (const [a, b, c, d] of parts) { S.box((a + b) / 2, yy - .3, (c + d) / 2, b - a, .24, d - c, p === 'out' ? C.cream : p); S.box((a + b) / 2, yy - .36, (c + d) / 2, b - a, .06, d - c, I.ceil); S.box((Math.max(a, -W) + Math.min(b, W)) / 2, yy - .06, (Math.max(c, -W) + Math.min(d, W)) / 2, Math.min(b, W) - Math.max(a, -W), .06, Math.min(d, W) - Math.max(c, -W), yy > 8 ? DEEP : I.oak); if (hole) S.floor(a, c, b, d, yy, { draw: false, thick: .36 }) }
  }
  for (const [x0, z0, x1, z1] of beside([.3 - W, .3 - W, W - .3, W - .3], pit)) S.box((x0 + x1) / 2, .151, (z0 + z1) / 2, x1 - x0, .01, z1 - z0, I.floor)
  for (const k of [1, 2]) {
    const b = y(k), sill = .55, top = b + H - .36
    slab(b, k === 1 ? .35 : out + .3, 'out', true)
    for (const s of [-1, 1]) {
      const runs = k === 1 && s > 0 ? [[-W, HATCH - 1.4], [HATCH + 1.4, W]] : [[-W, W]]
      for (const [u0, u1] of runs) { const m = (u0 + u1) / 2, l = u1 - u0; S.box(m, b, s * (W - .1), l, sill, .2, C.cream); S.box(m, b, s * (W - .26), l - .2, sill, .1, I.sage); S.box(m, b + sill, s * (W - .3), l - .2, .035, .3, I.white); skirt(S, m - l / 2, s * (W - .32), m + l / 2, s * (W - .32), b, -s); S.wall(m, s * W, l, .5, b, b + H) }
      S.box(s * (W - .1), b, 0, .2, sill, w, C.cream); S.box(s * (W - .26), b, 0, .1, sill, w - .4, I.sage); S.box(s * (W - .3), b + sill, 0, .3, .035, w - .3, I.white); skirt(S, s * (W - .32), -W + .3, s * (W - .32), W - .3, b, s); S.wall(s * W, 0, .5, w, b, b + H)
    }
    const o = Math.tan(lean) * (top - b - sill), n = 14, P = (u, t, side) => { const q = W + o * t, v = u * q, yy = b + sill + (top - b - sill) * t; return side === 0 ? [v, yy, q] : side === 1 ? [q, yy, -v] : side === 2 ? [-v, yy, -q] : [-q, yy, v] }
    for (let side = 0; side < 4; side++) {
      const gate = k === 1 && side === 0, g0 = (HATCH - 1.4) / W, g1 = (HATCH + 1.4) / W
      if (gate) { S.glass(P(-1, 0, 0), P(g0, 0, 0), P(g0, 1, 0), P(-1, 1, 0)); S.glass(P(g1, 0, 0), P(1, 0, 0), P(1, 1, 0), P(g1, 1, 0)); S.glass(P(g0, .62, 0), P(g1, .62, 0), P(g1, 1, 0), P(g0, 1, 0)) } else S.glass(P(-1, 0, side), P(1, 0, side), P(1, 1, side), P(-1, 1, side))
      for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n; if (gate && u > g0 && u < g1) continue; const a = P(u, 0, side), e = P(u, 1, side); S.bar(...a, ...e, i % n ? .07 : .16, C.dark) }
      S.bar(...P(-1, .99, side), ...P(1, .99, side), .12, C.dark); if (gate) { S.bar(...P(-1, 0, 0), ...P(g0, 0, 0), .12, C.dark); S.bar(...P(g1, 0, 0), ...P(1, 0, 0), .12, C.dark); for (const u of [g0, g1]) S.bar(...P(u, 0, 0), ...P(u, 1, 0), .16, C.dark) } else S.bar(...P(-1, 0, side), ...P(1, 0, side), .12, C.dark)
    }
    // (lamps in the ceiling, in rows)
    for (let x = -9; x <= 12; x += 5.2) for (let z = -10.5; z <= 11; z += 5.2) { if (k === 2 && Math.hypot(x - 1.5, z) < 8) continue; panelLamp(S, x, top - (k === 2 ? .04 : 0), z, 2.4, .6) }
  }
  S.box(0, y(3) - .36, 0, w + 2 * out + 1, .5, w + 2 * out + 1, C.cream); S.box(0, y(3) - .4, 0, w + 2 * out + .6, .04, w + 2 * out + .6, I.ceil)
  // the roof, up an outside stair at the back: its cooling plant and the mast
  const E = W + out + .5, ry = y(3) + .14
  S.floor(-E, -E, E, E, ry, { draw: false, thick: .6 }); S.floor(-E, -E, E, E, ry, { see: false, p: C.conc2, thick: .02, rail: { n: [[-9.05, -7.65]], s: true, e: true, w: true } })
  // (the stair tower stands clear of the panes: its top landing bridges over to the roof)
  S.at(-5.5, 0, -E - 5.2, 2, () => stairTower(S, [y(1) + 1, y(2) + 1, ry], 'e', 0, { shut: [y(1) + 1, y(2) + 1] }))
  S.floor(-9.05, -E - 2.85, -6.85, -E - 1.4, ry, { rail: { n: true, w: true, s: [[-9.05, -7.65]] } }); S.floor(-9.05, -E - 1.4, -7.65, -E + .02, ry, { rail: { w: true, e: true } })
  for (const x of [-3, 3]) { S.box(x, ry, -4, 4, 2.1, 3, C.alu2, { solid: true }); S.lathe(x, ry + 2.1, -4, [[1, 0], [1, .4], [.9, .4], [.9, 0]], C.steel, { seg: 16 }); S.fan(x, ry + 2.35, -4, .86); S.steam(x, ry + 2.6, -4, .35, { rise: 1.2, size: .9 }) }
  S.lathe(11, ry, -11, [[.22, 0], [.08, 15]], C.alu2, { seg: 8 }); S.post(11, -11, .3, ry, ry + 10); S.lamp(11, ry + 15.2, -11, 'red', 1.4); for (const [x, z] of [[-13, 12], [13, 12]]) { S.bar(x, ry, z, x, ry + 2.8, z, .08, C.steel); S.lamp(x, ry + 2.8, z, 'warm', 1.2) }

  // ----- the stairs inside -----
  for (const k of [0, 1]) {
    const a = y(k), m = a + H / 2, e = y(k + 1)
    S.stairs(-12.9, -2.8, -12.9, -8.2, a, m, 1.4, { open: false, p: I.grey, rails: 1 }); S.stairs(-11.1, -8.2, -11.1, -2.8, m, e, 1.4, { open: false, p: I.grey, rails: 1 }); S.floor(-13.7, -9.9, -10.3, -8.15, m, { see: false, p: I.grey, thick: .2, rail: { n: true, e: true, w: true } })
  }
  for (const k of [1, 2]) { S.rail(-10.3, -9.95, -10.3, -2.8, y(k)); S.wall(-10.3, -6.4, .1, 7.1, y(k), y(k) + 1.1); S.rail(-13.7, -10.02, -10.3, -10.02, y(k)); S.wall(-12, -10.02, 3.4, .1, y(k), y(k) + 1.1) }
  S.rail(-13.7, -2.75, -12.0, -2.75, y(2)); S.wall(-12.85, -2.75, 1.7, .1, y(2), y(2) + 1.1)

  controlRooms(S, rnd, k => y(k), r => beside(r, pit))
}
