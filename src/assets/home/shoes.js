// The shoes in the garage's wardrobe (wardrobe.js): each a sole, an upper drawn over its last with an opening for the foot,
// a tongue and laces. A pair is some 2,500 triangles, a part of the wardrobe's one mesh.
import { orb, piece, pipe, rod, smooth, soft } from './pieces.js'

const LONG = .285, ALONG = 22, IN = 4, OUT = 6
const mix = (pts, s) => { let k = 1; while (k < pts.length - 1 && s > pts[k][0]) k++; const [a, p] = pts[k - 1], [b, q] = pts[k], t = Math.min(1, Math.max(0, (s - a) / (b - a))); return p + (q - p) * t * t * (3 - 2 * t) }
// s: along the shoe, 0 its heel, 1 its toe. How far it has closed towards its round ends; half its width; its height over the sole
const round = s => Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - s / .14) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (s - .74) / .26) ** 2.4))
const wide = s => mix([[0, .037], [.35, .033], [.7, .047], [1, .042]], s) * round(s)
const high = s => mix([[0, .078], [.12, .074], [.36, .058], [.5, .064], [.78, .04], [1, .03]], s) * Math.pow(round(s), .45)
// (the foot's opening: how much of the width it takes)
const open = s => s < .05 || s > .55 ? 0 : .8 * Math.sqrt(Math.max(0, 1 - ((s - .3) / .25) ** 4))

// One shoe standing at `at` ({ x, y, z }), its toe towards -x; side: 1 or -1, which foot. Its pieces, for wardrobe.js's list
export function shoe({ x, y, z }, side, { upper, sole, lining, lace, thick = .02, surf = 'weave', finish = {}, tab = null }) {
  const at = { x, y, z }, bend = s => side * .009 * Math.max(0, s - .35) ** 1.3 * 2
  // (a point on it: t across, -1..1, lift over the sole)
  const P = (s, t, lift) => [LONG * (.5 - s), thick + lift, wide(s) * t + bend(s)]
  const over = (s, t) => high(s) * Math.pow(Math.max(0, 1 - Math.abs(t) ** 3), 1 / 2.4)
  const skin = [], inside = [], edge = [], quad = (to, a, b, c, d) => to.push(...a, ...b, ...c, ...a, ...c, ...d)
  // across: out from the opening's edge on each side, and the lining down in it
  const outer = (s, e, j) => { const o = open(s), t = o + (1 - o) * (1 - (1 - j / OUT) ** 1.6); return P(s, e * t, over(s, t)) }
  const inner = (s, j) => { const o = open(s), t = o * j / IN; return P(s, t, over(s, o) - (Math.abs(j) === IN ? 0 : Math.max(0, over(s, o) - .008) * Math.min(1, o * 3))) }
  for (let i = 0; i < ALONG; i++) {
    const [a, b] = [i / ALONG, (i + 1) / ALONG].map(u => .5 - .5 * Math.cos(u * Math.PI)) // (closer at the round ends)
    for (const e of [-1, 1]) {
      for (let j = 0; j < OUT; j++) { const q = [outer(a, e, j), outer(b, e, j), outer(b, e, j + 1), outer(a, e, j + 1)]; quad(skin, ...(e > 0 ? q : q.reverse())) }
      // the sole's edge, a little outside the upper, and its top
      const rim = (s, k, h) => { const p = P(s, e * k, h); p[0] += (.5 - s) * .008; return p }, q = [[1.07, -thick], [1.09, -.003], [.9, .001]].map(([k, h]) => [rim(a, k, h), rim(b, k, h)])
      for (let k = 0; k < 2; k++) { const f = [q[k][0], q[k][1], q[k + 1][1], q[k + 1][0]]; quad(edge, ...(e > 0 ? f.reverse() : f)) }
    }
    if (open(a) + open(b) > 0) for (let j = -IN; j < IN; j++) quad(inside, inner(a, j), inner(b, j), inner(b, j + 1), inner(a, j + 1))
  }
  const out = [piece(smooth(skin), upper, at, surf, finish), piece(smooth(inside), lining, at, 'weave'), piece(smooth(edge), sole, at, 'plain', { rough: .6 })]
  // the tongue up out of the opening, the laces across the instep, tied, and the seam over the toes
  out.push(piece(soft(.07, .006, .04, .003).rotateZ(-.42).translate(LONG * (.5 - .5) + .006, thick + .062, bend(.5)), upper, at, surf, finish))
  for (let k = 0; k < 4; k++) { const s = .56 + k * .05, w = .42, h = over(s, w) + .001; out.push(piece(rod(P(s, -w, h), P(s + .012, w, h), .0024, 5), lace, at, 'plain')) }
  const knot = P(.545, 0, over(.545, 0) + .004)
  for (const e of [-1, 1]) out.push(piece(pipe([knot, [knot[0] - .004, knot[1] + .004, knot[2] + e * .014], [knot[0] - .016, knot[1] - .003, knot[2] + e * .021], [knot[0] - .012, knot[1] - .003, knot[2] + e * .007], knot], .0018, 12, 4), lace, at, 'plain'))
  out.push(piece(orb(.004, 1).translate(...knot), lace, at, 'plain'))
  out.push(piece(pipe([-.96, -.75, -.4, 0, .4, .75, .96].map(t => P(.8 - .03 * t * t, t, over(.8 - .03 * t * t, t))), .0013, 16, 4), sole, at, 'plain'))
  if (tab !== null) out.push(piece(soft(.004, .035, .026, .002).translate(LONG / 2 + .001, thick + .03, bend(0)), tab, at, 'plain'))
  return out
}
