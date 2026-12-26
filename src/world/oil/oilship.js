// Eagle S at the refinery's jetty: a crude carrier some 210 m long, built with oilkit.js in her own frame (bow +x, the
// water at y = 0, her port side -z), to be looked at from the jetty. She can't be boarded. No DOM, no three.js.
import { PAINT as C, paint } from './oilkit.js'

export const SHIP = { L: 210, B: 31, D: 11.5, draft: 7 }
const HULL = paint(0x1c2a33, .3), BOOT = paint(0x8a2b26, .2), DECK = paint(0x8f3a2f, .15), WHITE = paint(0xeae8df, .45), STRIPE = paint(0xe9e6dc, .3), ORANGE = paint(0xf0701c, .4), BAND = paint(0x3b6b9e, .4), LIT = paint(0xffdf9e, 0, { glow: .7 }), GLASS = paint(0x10181c, .95)
// half her beam at x along her, y over the water (a full bow that flares, a stern that tucks under)
export function halfBeam(x, y) {
  const { L, B, D, draft } = SHIP, h = B / 2, u = Math.max(0, Math.min(1.1, (y + draft) / (D + draft)))
  const fore = L / 2 - 3.5 + 3.5 * u ** 1.5, b0 = L / 2 - 36
  if (x >= fore) return 0
  let w = h
  if (x > b0) w = h * Math.pow(1 - Math.pow((x - b0) / (fore - b0), 2.1 + u), .62)
  const a = -L / 2, s = x - a
  if (s < 38) { const t = s / 38, low = Math.pow(Math.max(0, t * 1.02 - (1 - u) * .16), .75 - .3 * u); w = Math.min(w, h * Math.max(u > .55 ? .82 + .18 * t : 0, Math.min(1, low))) }
  return w * (.9 + .1 * Math.min(1, u * 3))
}
export function buildShip(S) {
  const { L, B, D, draft } = SHIP, A = -L / 2
  S.chunk('ship')
  // ----- the hull: skins between waterlines, from the keel to the sheer -----
  const b = S.chunks.get('ship').main, N = 74, X = i => { const t = i / N; return A + L * (t < .8 ? t / .8 * .78 : .78 + (t - .8) / .2 * .2199) }
  const lines = [[-draft, BOOT], [-draft + 2, BOOT], [-2.5, BOOT], [.6, BOOT], [.6, HULL], [3.5, HULL], [6.5, HULL], [D - .9, HULL], [D - .9, STRIPE], [D - .55, STRIPE], [D - .55, HULL], [D, HULL]]
  for (const s of [-1, 1]) for (let j = 0; j < lines.length - 1; j++) {
    const [y0, p] = lines[j], [y1] = lines[j + 1]
    if (y0 === y1) continue
    let last = null
    for (let i = 0; i <= N; i++) {
      const x = X(i), w0 = halfBeam(x, y0), w1 = halfBeam(x, y1), dx = (halfBeam(x + .5, y0) - halfBeam(x - .5, y0)), dy = (w1 - w0) / (y1 - y0), l = Math.hypot(dx, 1, dy)
      const v = [b.v(x, y0, s * w0, -dx / l, -dy / l, s / l, p), b.v(x, y1, s * w1, -dx / l, -dy / l, s / l, p)]
      if (last) b.q(last[0], v[0], v[1], last[1])
      last = v
    }
  }
  // (the transom, the stem's edge and the bulb)
  { const ring = [0, 3, 6, 9, D].map(y => [y, halfBeam(A, y)]); for (let i = 0; i < ring.length - 1; i++) { const [ya, wa] = ring[i], [yb, wb] = ring[i + 1], v = [[ya, -wa], [ya, wa], [yb, wb], [yb, -wb]].map(([y, z]) => b.v(A, y, z, -1, 0, 0, HULL)); b.q(...v) } }
  S.lathe(L / 2 - 3, -4.2, 0, [[2.2, -8], [2.2, 0], [1.6, 3.4], [0, 5]], BOOT, { axis: 'x', seg: 16 })
  // (plate seams, the draught marks, the hawse pipes with the anchors)
  for (const s of [-1, 1]) {
    for (let x = A + 14; x < L / 2 - 30; x += 12) S.bar(x, .8, s * (halfBeam(x, 1) + .02), x, D - 1, s * (halfBeam(x, D - 1) + .02), .05, paint(0x24343e, .3), { fine: true })
    for (const x of [L / 2 - 12, 0, A + 30]) for (let y = -.4; y < 4; y += .6) S.box(x, y, s * (halfBeam(x, y) + .04), .5, .28, .05, C.white, { fine: true })
    const ax = L / 2 - 11, az = halfBeam(ax, 7.6); S.lathe(ax, 7.6, s * (az - .3), [[1.1, -.4], [1.1, .7], [.7, .7], [.7, -.4]], C.dark, { axis: 'z', seg: 12, sharp: true }); S.bar(ax, 7.6, s * (az + .5), ax, 5.2, s * (az + .4), .4, C.dark); S.bar(ax - 1.3, 5.4, s * (az + .5), ax + 1.3, 5.4, s * (az + .5), .5, C.dark); for (const e of [-1, 1]) S.bar(ax + e * 1.3, 5.4, s * (az + .5), ax + e * 1.5, 6.5, s * (az + .6), .35, C.dark)
    // (her name follows the plates of the bow)
    const nx = L / 2 - 25, ny = D - 2.9, nz = halfBeam(nx, ny)
    S.sign('EAGLE S', nx, ny, s * (nz + .1), 13, 2.3, s > 0 ? 0 : Math.PI, { bg: null, fg: '#f2f0e8', on: { cols: [-5, -3.5, -2, -.5, 1, 2.5, 4, 5.5], at: (u, v) => halfBeam(nx + s * u, ny + v) - nz } })
  }
  S.sign('EAGLE S\nAVATIU', A - .08, 7.2, 0, 13, 4.2, -Math.PI / 2, { bg: null, fg: '#f2f0e8' })
  // ----- the decks -----
  const deck = (x0, x1, y, p, inset = .1) => { const n = 26; let last = null; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, w = Math.max(0, halfBeam(x, D) - inset), v = [b.v(x, y, -w, 0, 1, 0, p), b.v(x, y, w, 0, 1, 0, p)]; if (last) b.q(last[0], last[1], v[1], v[0]); last = v } }
  deck(A, L / 2 - .4, D, DECK)
  // the forecastle: a deck up, windlasses, bitts and the foremast
  const fx = L / 2 - 23
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const x0 = fx + i * 22.7 / 16, x1 = fx + (i + 1) * 22.7 / 16; S.bar(x0, D + 1.4, s * halfBeam(x0, D + .9), x1, D + 1.4, s * halfBeam(x1, D + .9), .14, HULL, { h: 2.9 }) }
  deck(fx, L / 2 - 1, D + 2.4, DECK, .2); S.bar(fx, D + 1.2, -halfBeam(fx, D), fx, D + 1.2, halfBeam(fx, D), .15, WHITE, { h: 2.4 })
  for (const s of [-1, 1]) { S.lathe(fx + 9, D + 3.6, s * 3.6, [[1.1, -1.4], [1.1, -1.1], [.6, -1.1], [.6, 1.1], [1.1, 1.1], [1.1, 1.4], [0, 1.4]], C.green, { axis: 'z', seg: 14, sharp: true }); S.box(fx + 7.2, D + 2.4, s * 3.6, 1.6, 1.5, 2, C.green) ; S.pipe([[fx + 10, D + 3.6, s * 4], [fx + 14, D + 2.6, s * 5]], .2, C.dark) }
  S.lathe(fx + 4, D + 2.4, 0, [[.45, 0], [.25, 13]], WHITE, { seg: 10 }); S.bar(fx + 4, D + 12, -2, fx + 4, D + 12, 2, .2, WHITE); S.lamp(fx + 4, D + 15.6, 0, 'cold', 1.6); for (const s of [-1, 1]) { S.bar(fx + 4, D + 12, s * 2, fx + 3.4, D + 11.72, s * 2, .08, WHITE); S.lamp(fx + 3.4, D + 11.6, s * 2, 'cold', 3) }
  // ----- the tank deck -----
  const m0 = A + 46, m1 = fx - 4
  for (let k = 0; k < 9; k++) { const z = -3.2 + k * .8, r = [.36, .3, .36, .24, .42, .24, .36, .3, .36][k]; S.pipe([[m0 + k * .5, D, z], [m0 + k * .5, D + 1.5, z], [m1 - k * .5, D + 1.5, z], [m1 - k * .5, D, z]], r, [C.green, C.green2, C.alu, C.red, C.green, C.yellow, C.alu2, C.green2, C.green][k]) }
  for (let x = m0 + 3; x < m1; x += 6) { S.box(x, D, 0, .3, 1.1, 8, C.steel); if ((x / 6 | 0) % 2) S.valve(x + 2, D + 1.5, -.0, .4, C.dark, 'x') }
  // (a catwalk down her middle with its lamps, tank hatches, vents and ladders down)
  S.floor(m0, 4.6, m1, 6, D + 3, { rail: { n: true, s: true } }); for (let x = m0 + 2; x < m1; x += 8) { S.bar(x, D, 4.7, x, D + 3, 4.7, .14, C.steel); S.bar(x, D, 5.9, x, D + 3, 5.9, .14, C.steel); if ((x - m0) % 16 < 8) { S.bar(x, D + 3, 5.9, x, D + 6, 5.9, .07, C.steel); S.lamp(x, D + 6, 5.7, 'warm', 1.4) } }
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const x = m0 + 7 + k * (m1 - m0 - 10) / 7; S.lathe(x, D, s * 10, [[1, 0], [1, .9], [1.15, .9], [1.15, 1.05], [0, 1.15]], C.red, { seg: 14, sharp: true }); S.lathe(x + 3, D, s * 8.4, [[.18, 0], [.18, 2.4], [.4, 2.6], [.4, 2.9], [0, 3]], WHITE, { seg: 8 }); S.pipe([[x + 3, D + .5, s * 8.2], [x + 3, D + .5, s * 3.4]], .13, C.green); S.box(x - 2.4, D, s * 12.5, 1, .8, .6, WHITE) }
  // the manifold amidships: the pipes across her, their valves and drip trays, and the hose cranes
  for (let k = 0; k < 6; k++) { const x = -5 + k * 2; S.pipe([[x, D + 1.5, -B / 2 + 2.2], [x, D + 1.5, B / 2 - 2.2]], .34, k % 2 ? C.alu : C.green); for (const s of [-1, 1]) { S.valve(x, D + 1.5, s * (B / 2 - 4.4), .36, C.dark, 'z'); S.flange(x, D + 1.5, s * (B / 2 - 2.2), .36, C.steel, 'z') } }
  for (const s of [-1, 1]) { S.box(0, D, s * (B / 2 - 2.6), 13, .4, 2.6, C.steel); S.lathe(9.5, D, s * 8.4, [[.9, 0], [.75, 9], [0, 9.4]], WHITE, { seg: 14 }); S.box(9.5, D + 8.4, s * 8.4, 2.2, 1.7, 1.9, WHITE); S.bar(9.5, D + 9, s * 8.4, -7, D + 13, s * 9.4, .7, ORANGE); S.bar(-7, D + 13, s * 9.4, -7, D + 9, s * 9.4, .06, C.dark); S.bar(4, D + 9.5, s * 9, 4, D + 10.2, s * 8.8, .06, C.dark); S.lamp(4, D + 9.4, s * 9, 'cold', 2.4) }
  // her railings
  for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const x0 = A + .6 + i * (fx - A - .8) / 40, x1 = A + .6 + (i + 1) * (fx - A - .8) / 40; S.rail2(x0, s * (halfBeam(x0, D) - .25), x1, s * (halfBeam(x1, D) - .25), D) }
  // ----- the house: six floors, the bridge and its wings -----
  const hx = A + 30, hw = 15, hd = 25, F = 2.9
  for (let k = 0; k < 6; k++) {
    const y = D + k * F, w = hw - k * .7, d = hd - (k > 0 ? 3 : 0) - k * .5
    S.box(hx, y, 0, w, F - .12, d, WHITE); S.box(hx - .2, y + F - .12, 0, w + 1.6, .12, d + 2.2, C.steel); S.rail(hx - w / 2 - .9, -d / 2 - 1, hx + w / 2 + .5, -d / 2 - 1, y + F); S.rail(hx - w / 2 - .9, d / 2 + 1, hx + w / 2 + .5, d / 2 + 1, y + F); S.rail(hx + w / 2 + .5, -d / 2 - 1, hx + w / 2 + .5, d / 2 + 1, y + F)
    for (let z = -d / 2 + 1.6; z < d / 2 - 1; z += 2.1) for (const s of [-1, 1]) S.box(hx + s * (w / 2 + .01), y + 1.1, z, .06, .75, .75, (z * 7 + k * 3 + s) % 3 > .9 ? LIT : GLASS)
    for (let x = -w / 2 + 1.4; x < w / 2 - 1; x += 2.3) for (const s of [-1, 1]) S.box(hx + x, y + 1.1, s * (d / 2 + .01), .75, .75, .06, (x * 5 + k + s * 2 + 30) % 3 > 1.2 ? LIT : GLASS)
    for (const s of [-1, 1]) { S.lamp(hx + w / 2 + .3, y + F - .3, s * d * .3, 'warm', 1); S.bar(hx - w / 2 + 1.5 + (k % 2) * 4, y, s * (d / 2 + .6), hx - w / 2 + 5.5 - (k % 2) * 4, y + F, s * (d / 2 + .6), .8, C.steel, { h: .12 }) }
  }
  const by = D + 6 * F
  S.box(hx + 1, by, 0, 9.5, 3, 18, WHITE); S.box(hx + 1, by + 1.15, 0, 9.62, 1.15, 18.1, GLASS); for (let z = -9; z <= 9; z += 1.5) S.box(hx + 5.85, by + 1.1, z, .08, 1.25, .12, WHITE); S.box(hx + 1, by + 3, 0, 10.6, .25, 19, C.steel)
  S.floor(hx - 1, -B / 2 - 1, hx + 4, -9, by, { see: false, p: WHITE, thick: .3, rail: { n: true, e: true, w: true } }); S.floor(hx - 1, 9, hx + 4, B / 2 + 1, by, { see: false, p: WHITE, thick: .3, rail: { s: true, e: true, w: true } })
  // (the radar mast, the domes; port red, starboard green)
  S.lathe(hx, by + 3.2, 0, [[.6, 0], [.35, 9]], WHITE, { seg: 10 }); for (const [y, l] of [[4, 5], [6.4, 3.4]]) { S.box(hx + .8, by + 3.2 + y, 0, .4, .5, l, WHITE); S.bar(hx, by + 3.1 + y, -l / 2, hx, by + 3.1 + y, l / 2, .15, WHITE) } S.bar(hx, by + 12.1, 0, hx, by + 12.8, 0, .1, WHITE); S.lamp(hx, by + 12.8, 0, 'red', 1.6)
  for (const s of [-1, 1]) { S.lathe(hx - 2, by + 3.2, s * 6, [[.3, 0], [.3, 1], [.9, 1.5], [.9, 2.2], [0, 3]], WHITE, { seg: 12 }); S.lamp(hx + 4, by + .9, s * (B / 2 + .8), s < 0 ? 'red' : 'green', .9) }
  // the funnel, its band, the pipes out of it and the smoke
  const ux = A + 14
  S.box(ux, D, 0, 11, 9, 13, WHITE); S.lathe(ux, D + 9, 0, [[4.2, 0], [3.7, 11.5], [0, 11.5]], WHITE, { seg: 20, sharp: true }); S.lathe(ux, D + 14, 0, [[4.02, 0], [3.86, 3.6]], BAND, { seg: 20 }); for (const e of [-1, .4, 1.6]) S.lathe(ux + e, D + 20, e * .7, [[.5, 0], [.5, 2.2], [.38, 2.2], [.38, 0]], C.soot, { seg: 10 }); S.steam(ux, D + 22.5, 0, 1.1, { rise: 2, size: 2, tint: 1 }); S.lamp(ux + 4.2, D + 13, 0, 'warm', 2)
  // the lifeboat on its ramp over the stern, and boats at her sides
  S.bar(A + 7, D + 10, 5, A - 1.5, D + 4.4, 5, .3, C.steel); S.bar(A + 7, D + 10, 7.4, A - 1.5, D + 4.4, 7.4, .3, C.steel); S.bar(A + .5, D, 6.2, A + .5, D + 5.4, 6.2, .4, C.steel); S.bar(A + 7, D + 11.4, 6.2, A - .5, D + 6.4, 6.2, 2.4, ORANGE, { h: 2.2 }); S.box(A + 6, D + 11.8, 6.2, 1.6, 1, 1.4, ORANGE)
  for (const s of [-1, 1]) { S.lathe(hx + 1, D + 7.4, s * (hd / 2 + 1.2), [[0, -3.6], [.8, -3], [1.2, -1.6], [1.2, 1.6], [.8, 3], [0, 3.6]], ORANGE, { axis: 'x', seg: 12 }); for (const e of [-2.4, 2.4]) S.pipe([[hx + 1 + e, D + 5, s * hd / 2], [hx + 1 + e, D + 9.4, s * hd / 2], [hx + 1 + e, D + 9.6, s * (hd / 2 + 1.4)]], .14, WHITE) }
  // winches and bitts on the poop, and the flag
  for (const s of [-1, 1]) S.lathe(A + 5, D + 1.2, s * 8, [[.9, -1.3], [.9, -1.1], [.5, -1.1], [.5, 1.1], [.9, 1.1], [.9, 1.3], [0, 1.3]], C.green, { axis: 'z', seg: 12, sharp: true })
  S.bar(A + .4, D, 0, A - .8, D + 4.6, 0, .09, WHITE); S.bar(A - .75, D + 3.9, 0, A - 3, D + 3.5, .5, .04, BAND, { h: 1.2 })
  // the gangway, drawn up: nobody comes aboard
  S.bar(hx + 14, D + .7, -B / 2 - .5, hx + 26, D + .7, -B / 2 - .5, .9, C.alu, { h: .2 })
}
