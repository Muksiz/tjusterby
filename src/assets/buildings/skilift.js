// Kokonbacken's drag lift, in world coordinates: up beside the slope from its wheel at the bottom to the one at the top, the cable over its masts with
// the bars hanging from it, and at the bottom the lift man's hut. from, to: [x, z] of the two ends; top(x, z): the ground; S: a point beside the lift at the
// bottom, where the hut stands. Returns { parts, glass }
import { box, cyl, gable, part } from '../../world/kit.js'

const RED = 0x9c2f24, DARK = 0x2e3032, IRON = 0x5b666c, WHITE = 0xf4f0e4, YELLOW = 0xe3a72c
export function skiLift([ax, az], [bx, bz], top, [hx, hz]) {
  const P = [], glass = [], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, ry = Math.atan2(-uz, ux), H = 3.1, G = .85
  const at = (s, w, y, geo, color, o = {}) => P.push(part(geo, color, { x: ax + ux * s - uz * w, y, z: az + uz * s + ux * w, ry, ...o }))
  // the wheels, lying flat: the motor under the lower one on its concrete foot, a mast under the upper
  const y0 = top(ax, az), y1 = top(bx, bz)
  at(0, 0, y0 - .8, box(1.9, 1.15, 1.7), 0xa19d94); at(0, 0, y0 + .35, box(1.2, 1.2, 1), YELLOW); for (let i = 0; i < 4; i++) at(0, 0, y0 + .5 + i * .22, box(1.24, .08, .8), DARK); at(0, 0, y0 + 1.5, cyl(.16, .2, H - 1.6, 8), IRON)
  at(L, 0, y1 - .6, cyl(.17, .24, H + .5, 8), IRON)
  for (const [s, y] of [[0, y0], [L, y1]]) { at(s, 0, y + H - .12, cyl(G, G, .18, 18), IRON); at(s, 0, y + H - .1, cyl(G + .08, G + .08, .05, 18), DARK); at(s, 0, y + H - .02, cyl(.26, .26, .2, 8), YELLOW) }
  // the masts between, a crossbar with its rollers on each, and the cable both ways, straight from one to the next
  const n = Math.max(2, Math.round(L / 6)), Y = [y0 + H]
  for (let i = 1; i < n; i++) { const s = L * i / n, y = top(ax + ux * s, az + uz * s); Y.push(y + H); at(s, 0, y - .6, cyl(.1, .15, H + .7, 8), IRON); at(s, 0, y + H - .04, box(.14, .12, G * 2 + .3), IRON); for (const w of [-G, G]) at(s, w, y + H - .1, box(.5, .16, .12), DARK) }
  Y.push(y1 + H)
  for (let i = 0; i < n; i++) for (const w of [-G, G]) { const d = L / n, e = Y[i + 1] - Y[i], s = d * (i + .5); at(s, w, (Y[i] + Y[i + 1]) / 2 - .03, box(Math.hypot(d, e), .05, .05), DARK, { rz: Math.atan2(e, d) }); const hy = (Y[i] + Y[i + 1]) / 2; at(s, w, hy - 1.75, box(.05, 1.75, .05), IRON); at(s, w, hy - 1.8, box(.07, .07, .8), w < 0 ? YELLOW : RED) }
  // the lift man's hut: red boards, white corners, a window onto the lift, its door and a stove pipe
  const hy = Math.max(top(hx, hz), ...[-1, 1].flatMap(i => [-1, 1].map(j => top(hx + i, hz + j)))), q = (x, y, z, geo, color, o = {}) => (o.glass ? glass : P).push(part(geo, color, { x: hx + x * ux - z * uz, y: hy + y, z: hz + x * uz + z * ux, ry, ...o }))
  q(0, -1.5, 0, box(2.4, 1.62, 2), 0x8b8880); q(0, .1, 0, box(2.2, 2.1, 1.8), RED); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) q(-.9 + i * .36, .1, s * .91, box(.04, 2.1, .04), 0x7f241b); for (const x of [-1.1, 1.1]) for (const z of [-.9, .9]) q(x, .1, z, box(.16, 2.1, .16), WHITE)
  q(0, 2.2, 0, gable(2.9, 2.5, .75), DARK); q(.6, 2.5, -.5, cyl(.08, .08, .8, 6), IRON)
  q(-.4, 1.05, .92, box(1.05, .8, .06), WHITE); q(-.4, 1.12, .95, box(.9, .66, .06), 0xffffff, { glass: true }); q(.65, .1, .92, box(.66, 1.75, .06), WHITE); q(.65, .1, .95, box(.54, 1.66, .06), 0x5b3a26); q(1.12, 1.05, 0, box(.06, .8, .8), WHITE); q(1.15, 1.12, 0, box(.06, .66, .66), 0xffffff, { glass: true })
  // (skis stood up against it, and the little sign)
  for (let i = 0; i < 4; i++) q(-1.18, .05, -.6 + i * .16, box(.04, 1.5, .08), [0x2f63a6, 0xd6455a, YELLOW, 0x3a8a5a][i], { rz: -.1 }); q(0, 2.28, 1.28, box(1.4, .34, .05), WHITE)
  return { parts: P, glass }
}
