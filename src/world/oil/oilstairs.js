// Sköldvik refinery from the inside: the stairs in its houses (oilrooms.js shell, oilcontrol.js, oilhalls.js lecture), built as
// an office's are: two flights to a storey with a landing between, shallow steps on a sloping slab, a handrail on upright
// bars along every open side, the landings on posts from the ground. The plant's own, of steel and grating: oilkit.js
// stairs and oilunits.js stairTower. No DOM, no three.js (tests/oil.test.js).
import { I } from './oilfurniture.js'

const { abs, sign, floor, max, round } = Math
// a flight: how many steps, how deep each is (2.3 m up: 16.4 cm a step); a landing's depth; the slab under the steps and the landing's;
// how far in from an edge its railing stands
export const FLIGHT = { n: 14, going: .3, landing: 2, slab: .18, thick: .25, inset: .06 }
export const RUN = FLIGHT.n * FLIGHT.going
// how long the opening in a floor is that a staircase comes up through
export const WELL = FLIGHT.landing + RUN
const RAIL = 1.08, STEP = I.tile, SOFFIT = I.white, POST = I.dark, fine = { fine: true }

// A railing from (x0, z0) to (x1, z1), its foot at y0 and y1. steps: so many of them under it, which its bars stand on. solid: a level one one also bumps into from
// the floor beside it
export function guard(S, x0, z0, x1, z1, y0, y1 = y0, { steps = 0, solid = false } = {}) {
  const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), n = max(1, round(l / .1)), foot = t => steps ? y0 + (y1 - y0) * Math.min(steps, floor(t * steps + 1e-6) + 1) / steps : y0 + .09
  S.bar(x0, y0 + RAIL - .02, z0, x1, y1 + RAIL - .02, z1, .055, I.walnut, { h: .04 }); S.bar(x0, y0 + RAIL - .05, z0, x1, y1 + RAIL - .05, z1, .035, POST, { h: .02 })
  if (!steps) S.bar(x0, y0 + .08, z0, x1, y1 + .08, z1, .03, POST, { h: .02 })
  for (let k = 0; k <= n; k++) { const t = k / n, end = k === 0 || k === n, y = y0 + (y1 - y0) * t; S.bar(x0 + dx * t, end ? y - .02 : foot(t), z0 + dz * t, x0 + dx * t, y + RAIL - .05, z0 + dz * t, end ? .045 : .016, POST, end ? {} : fine) }
  if (solid) S.wall((x0 + x1) / 2, (z0 + z1) / 2, max(.1, abs(dx)), max(.1, abs(dz)), y0, y0 + 1.1)
  return S.bars(x0, z0, x1, z1, y0, y1)
}

// One flight along z, its middle at x, w wide, from z0 at y0 to z1 at y1. base: closed under it down to that height, as over a floor
export function flight(S, x, z0, z1, y0, y1, w, { base = null } = {}) {
  const { n, slab, inset } = FLIGHT, g = (z1 - z0) / n, r = (y1 - y0) / n, way = sign(g), slope = (y1 - y0) / abs(z1 - z0), lean = Math.hypot(1, slope)
  S.stairs(x, z0, x, z1, y0, y1, w, { draw: false })
  for (let k = 0; k < n; k++) {
    const low = base ?? y0 + k * r, y = y0 + (k + 1) * r
    S.box(x, low, z0 + (k + .5) * g, w, y - low, abs(g), STEP)
    // (a dark strip along each step's edge)
    S.box(x, y, z0 + k * g + way * .035, w - .02, .003, .04, I.black, fine)
    if (base !== null && k > 1 && k % 2 === 0) S.wall(x, z0 + (k + 1) * g, w, abs(g) * 2, base, y0 + k * r)
  }
  // (the slab they are cast on, its foot run on into the floor)
  if (base === null) { const d = slab / 2 * lean, e = .1; S.bar(x, y0 - d - e * slope, z0 - way * e, x, y1 - d, z1, w, SOFFIT, { h: slab }) }
  for (const s of [-1, 1]) { const u = x + s * (w / 2 - inset); guard(S, u, z0, u, z1, y0, y1, { steps: n }) }
}

// The staircase of a house: its opening's corner (x, z), w wide and WELL long, on the floors at heights `ys`. One goes up from
// the +z end on the -x side, turns on the landing at the -z end and comes back beside where one started, a storey up
export function staircase(S, x, z, w, ys) {
  const { landing, thick, inset } = FLIGHT, x1 = x + w, z1 = z + WELL, zl = z + landing, fw = (w - .3) / 2, a = x + fw / 2, b = x1 - fw / 2, ia = x + fw - inset, ib = x1 - fw + inset, top = ys.length - 1
  for (let k = 0; k < top; k++) {
    const y = ys[k], up = ys[k + 1], m = (y + up) / 2
    flight(S, a, z1, zl, y, m, fw, { base: k ? null : y }); flight(S, b, zl, z1, m, up, fw)
    S.box((x + x1) / 2, m - thick, (z + zl) / 2, w, thick - .02, landing, SOFFIT); S.box((x + x1) / 2, m - .02, (z + zl) / 2, w, .02, landing, STEP); S.floor(x, z, x1, zl + .05, m, { draw: false, thick })
    // the landing's railing: round its three open sides, and over the gap between the flights
    guard(S, x + inset, zl, x + inset, z + inset, m); guard(S, x + inset, z + inset, x1 - inset, z + inset, m); guard(S, x1 - inset, z + inset, x1 - inset, zl, m); guard(S, ia, zl - inset, ib, zl - inset, m)
    // and round the opening upstairs: its open side and its end, and where no flight goes on up
    guard(S, x1 + .05, z - .05, x1 + .05, z1, up, up, { solid: true }); guard(S, x, z - .05, x1 + .05, z - .05, up, up, { solid: true }); guard(S, k === top - 1 ? x : ia, z1 - inset, ib, z1 - inset, up, up, { solid: k === top - 1 })
  }
  // the posts the landings rest on
  const head = (ys[top - 1] + ys[top]) / 2 - .02
  for (const px of [x + .1, x1 - .1]) { S.box(px, ys[0], z + .1, .16, head - ys[0], .16, POST); S.wall(px, z + .1, .16, .16, ys[0], head) }
}

// One straight up along a wall, its middle at x, w wide, from z0 at y0 towards -z to y1, a landing half-way; closed under it
export function straight(S, x, z0, y0, y1, w) {
  const { landing, inset } = FLIGHT, m = (y0 + y1) / 2, za = z0 - RUN, zb = za - landing
  flight(S, x, z0, za, y0, m, w, { base: y0 }); flight(S, x, zb, zb - RUN, m, y1, w, { base: y0 })
  S.box(x, y0, (za + zb) / 2, w, m - y0, landing, STEP); S.floor(x - w / 2, zb - .05, x + w / 2, za + .05, m, { draw: false, thick: m - y0 }); S.wall(x, (za + zb) / 2, w, landing, y0, m)
  for (const s of [-1, 1]) guard(S, x + s * (w / 2 - inset), za, x + s * (w / 2 - inset), zb, m)
}
