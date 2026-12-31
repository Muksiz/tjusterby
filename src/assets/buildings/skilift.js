// Kokonbacken's T-bar lift: masts up the slope's side, the rope round a big wheel at each end, the bars hanging from it, and the attendant's little
// hut by the drive at the bottom. masts: [x, y, z], bottom to top, the wheels at the first and the last; the rope's two sides HALF to each side of them. Returns
// parts for the scene's merge
import { box, cyl, part } from '../../world/kit.js'
import { rod } from '../nature/hull.js'

const HALF = .75, H = 3.7, IRON = 0x5b666c, DARK = 0x2f3336, YELLOW = 0xf2b51d, RED = 0x8c2a20, WHITE = 0xf4f0e4
export function skiLift(masts) {
  const a = masts[0], z = masts.at(-1), l = Math.hypot(z[0] - a[0], z[2] - a[2]), d = [(z[0] - a[0]) / l, (z[2] - a[2]) / l], n = [-d[1], d[0]], ry = Math.atan2(-d[1], d[0])
  // (u: up the slope, v: to its side, from a mast)
  const at = ([x, y, q], u, v, h) => [x + d[0] * u + n[0] * v, y + h, q + d[1] * u + n[1] * v], put = (geo, c, m, u, v, h, o = {}) => { const [x, y, q] = at(m, u, v, h); return part(geo, c, { x, y, z: q, ry, ...o }) }
  const P = []
  for (const [i, m] of masts.entries()) {
    const end = i === 0 || i === masts.length - 1
    P.push(put(box(.9, 1.2, .9), 0xa19d94, m, 0, 0, -1), put(cyl(end ? .16 : .09, end ? .22 : .15, H + .2, 8), end ? YELLOW : IRON, m, 0, 0, 0))
    if (end) P.push(put(cyl(HALF, HALF, .14, 18), IRON, m, 0, 0, H - .1), put(cyl(HALF + .07, HALF + .07, .05, 18), DARK, m, 0, 0, H - .05), put(cyl(.2, .2, .34, 10), YELLOW, m, 0, 0, H - .16))
    else P.push(put(box(.14, .14, HALF * 2 + .4), IRON, m, 0, 0, H), ...[-1, 1].flatMap(s => [put(box(.6, .1, .08), IRON, m, 0, s * HALF, H - .12), ...[-.2, .2].map(u => put(cyl(.09, .09, .07, 8), DARK, m, u, s * HALF - .03, H - .1, { rx: Math.PI / 2 }))]))
  }
  // the rope, from mast to mast on both sides, a bar on its line every few metres on the side that goes up
  for (let i = 1; i < masts.length; i++) for (const s of [-1, 1]) P.push(rod(at(masts[i - 1], 0, s * HALF, H), at(masts[i], 0, s * HALF, H), .028, DARK))
  for (let k = 0; k < masts.length * 2 - 3; k++) { const t = (k + .7) / 2, i = Math.floor(t), f = t - i; if (!masts[i + 1]) break; const m = masts[i].map((v, q) => v + (masts[i + 1][q] - v) * f), s = k % 2 ? 1 : -1; P.push(put(cyl(.1, .1, .22, 8), RED, m, 0, s * HALF, H - .3), put(box(.03, 1.5, .03), DARK, m, 0, s * HALF, H - 1.8), put(box(.06, .06, .8), RED, m, 0, s * HALF, H - 1.86)) }
  // the hut: boards, a window to the slope and one to the queue, a felt roof; its lamp, the stop button, and rails to queue between
  const w = (g, c, u, v, h, o) => P.push(put(g, c, a, u, v, h, o)), V = 2.7
  w(box(2, 1.4, 2), 0xa19d94, 0, V, -1.3); w(box(1.8, 2.1, 1.8), RED, 0, V, .1); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { w(box(.05, 2.1, .04), 0x77231b, -.78 + i * .26, V + s * .91, .1); w(box(.04, 2.1, .05), 0x77231b, s * .91, V - .78 + i * .26, .1) }
  for (const u of [-.9, .9]) for (const v of [-.9, .9]) w(box(.14, 2.12, .14), WHITE, u, V + v, .1); w(box(2.5, .12, 2.5), DARK, 0, V, 2.25, { rz: .09 })
  w(box(1.05, .85, .06), WHITE, 0, V - .93, 1); w(box(.9, .7, .06), 0x7f97a3, 0, V - .96, 1.07); w(box(.06, .85, 1.05), WHITE, .93, V, 1); w(box(.06, .7, .9), 0x7f97a3, .96, V, 1.07); w(box(.06, 1.8, .75), WHITE, -.93, V, .12); w(box(.06, 1.7, .62), 0x5b3a26, -.96, V, .12)
  w(box(.22, .5, .16), YELLOW, .7, 1.35, .9); w(box(.05, .9, .05), IRON, .7, 1.35, 0); w(cyl(.07, .07, .1, 8), 0xd63f2e, .7, 1.26, 1.2, { rx: Math.PI / 2 })
  for (const v of [-1.7, .1]) { for (const u of [-3.4, -2.2, -1]) w(box(.06, .95, .06), IRON, u, v, 0); w(box(2.5, .06, .06), IRON, -2.2, v, .92); w(box(2.5, .06, .06), IRON, -2.2, v, .5) }
  return P
}
