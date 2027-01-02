// Sköldvik refinery from the inside: the process plant, built with oilkit.js. Steel structures one climbs by their stairs,
// columns with galleries and ladders, furnaces, exchangers, pumps and the pipes between them. Every piece stands round its
// own origin; oilplan.js says where. In a unit +z is towards its pipe rack. No DOM, no three.js.
import { PAINT as C, paint } from './oilkit.js'

// the plant's floors: every structure and the walkway over the pipe racks share them, so bridges run level between them
export const LEVELS = [6.4, 12.6, 18.8, 25, 31.2]
export const WALK = LEVELS[1]
const TAU = Math.PI * 2, PIPES = [C.green, C.green2, C.alu, C.alu, C.alu2, C.white, C.yellow, C.blue]

// ---------- stairs and frames ----------
// a stair tower, 2.7 (x) by 7.6 (z), its first step at the -z end; at each of `levels` it comes out on a landing at that
// end. open: the side its landings are open to ('w' or 'e', where the structure is); shut: the levels where nothing stands
// on that side, railed there too
export function stairTower(S, levels, open = 'w', y0 = 0, { shut = [] } = {}) {
  const s = open === 'w' ? 1 : -1, inner = -.68 * s, outer = .68 * s, up = stairHalf(open, true), down = stairHalf(open, false)
  let y = y0
  for (const L of levels) {
    const mid = (y + L) / 2
    S.stairs(outer, -2.4, outer, 2.4, y, mid, 1.2); S.stairs(inner, 2.4, inner, -2.4, mid, L, 1.2)
    S.floor(-1.35, 2.35, 1.35, 3.8, mid, { rail: { s: true, e: true, w: true } })
    S.floor(-1.35, -3.8, 1.35, -2.35, L, { rail: { n: true, [open === 'w' ? 'e' : 'w']: true, ...(shut.includes(L) ? { [open]: true } : {}), s: L === levels.at(-1) ? [down] : [down, up] } })
    y = L
  }
  for (const [x, z] of [[-1.35, -3.8], [1.35, -3.8], [-1.35, 3.8], [1.35, 3.8]]) S.bar(x, y0, z, x, y + 1.1, z, .16, C.steel)
}

// the half of a tower's landing where the flight up from it starts, or the one down: a gap for S.floor's rail
export const stairHalf = (open, up) => (open === 'w') === up ? [-.08, 1.35] : [-1.35, .08]

// a steel structure of nx by nz bays round the origin, a grated floor on each of `levels`, its stairs on the side `stair`
// ('w' or 'e'); gaps: { level: { side: [[from, to]...] } } where a bridge comes in. lamp: its light (null: none on posts, only those hung under its floors). kit: what stands and
// hangs on its floors. holes: vessels standing up through it ([x, z, r]), kept clear of
export function frame(S, { nx = 3, nz = 2, bay = 7, levels = LEVELS.slice(0, 4), stair = 'w', gaps = {}, lamp = 'sodium', color = C.steel, rnd, holes = [], roof = true }) {
  const W = nx * bay / 2, D = nz * bay / 2, top = levels.at(-1), H = top + (roof ? 0 : 0), zs = -D + 3.8 // (the stairs' middle: their landing at the frame's back corner)
  const px = i => -W + i * bay, pz = j => -D + j * bay, side = stair === 'w' ? -1 : 1
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    S.bar(px(i), 0, pz(j), px(i), H, pz(j), .34, color); S.post(px(i), pz(j), .24, 0, H)
    S.box(px(i), 0, pz(j), .9, .35, .9, C.conc); S.part('base|steel', px(i), .35, pz(j))
  }
  let below = 0
  levels.forEach((y, k) => {
    for (let j = 0; j <= nz; j++) S.bar(-W, y - .25, pz(j), W, y - .25, pz(j), .2, color, { h: .36 })
    for (let i = 0; i <= nx; i++) S.bar(px(i), y - .25, -D, px(i), y - .25, D, .2, color, { h: .36 })
    for (let i = 0; i < nx * 3; i++) if (i % 3) S.bar(-W + i * bay / 3, y - .18, -D, -W + i * bay / 3, y - .18, D, .1, color, { h: .16, fine: true })
    const g = gaps[y] ?? {}, rail = { n: g.n ?? true, s: g.s ?? true, e: g.e ?? true, w: g.w ?? true }, door = [zs - 3.8, zs - 2.35], own = stair === 'w' ? 'w' : 'e'
    rail[own] = [...(Array.isArray(g[own]) ? g[own] : []), door]
    S.floor(-W, -D, W, D, y, { rail })
    // (braces across the outer bays, never where the stairs or a bridge go through)
    for (let i = 0; i < nx; i++) if ((i + k) % 2 === 0) { S.bar(px(i), below, D, px(i + 1), y - .3, D, .14, color); S.bar(px(i + 1), below, D, px(i), y - .3, D, .14, color) }
    for (let i = 0; i < nx; i++) if ((i + k) % 2) { S.bar(px(i), below, -D, px(i + .5), y - .3, -D, .14, color); S.bar(px(i + 1), below, -D, px(i + .5), y - .3, -D, .14, color) }
    // lamps hung under each floor, and on posts by the railing of every other one but the top one
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { S.bar(px(i + .5), y - .65, pz(j + .5), px(i + .5), y - .05, pz(j + .5), .04, C.steel, { fine: true }); S.lamp(px(i + .5), y - .75, pz(j + .5), lamp ?? 'sodium', 1) }
    for (const s of [-1, 1]) for (const e of [-1, 1]) if (lamp && k % 2 && k < levels.length - 1) { S.bar(W * s, y, D * e, W * s, y + 2.7, D * e, .07, C.steel, { fine: true }); S.lamp(W * s, y + 2.7, D * e, lamp, .8) }
    if (rnd) floorKit(S, { W, D, y, below, rnd, holes, side, last: k === levels.length - 1, zs })
    below = y
  })
  S.at(side * (W + 1.345), 0, zs, 0, () => stairTower(S, levels, stair === 'w' ? 'e' : 'w'))
}
const clearOf = (holes, x, z, r) => holes.every(h => Math.hypot(x - h[0], z - h[1]) > h[2] + r)

// what a floor carries: pipes hung in rows under the one above, risers through them, valve stands along its edges, a drum or
// an exchanger or two; leaving a way round everything
function floorKit(S, { W, D, y, below, rnd, holes, side, last, zs }) {
  // (hung under this floor, over the heads of those on the one below; the pipes run on out to the riser at either end)
  const n = Math.floor(D * 2 / 1.15)
  for (let i = 1; i < n; i++) {
    if (rnd() < .3) continue
    const z = -D + i * 1.15, r = rnd.range(.07, .24), h = y - .95 - r - (i % 3) * .42, a = rnd() < .6 ? -W + .6 : rnd.range(-W + .6, 0), e = rnd() < .6 ? W - .6 : rnd.range(1, W - .6), p = PIPES[rnd() * PIPES.length | 0]
    if (h - r < below + 2.15 || holes.some(q => Math.abs(z - q[1]) < q[2] + r + .1)) continue
    const up = rnd() < .5
    // (at the floor's edges they go down to the one below, elsewhere up through the grating)
    const end = x => Math.abs(x) > W - .7 ? [[x, below + .05, z]] : [[x, y + .03, z]], over = Math.abs(e) > W - .7 ? .75 : -.75
    S.pipe([...end(a), [a, h, z], [e, h, z], ...(up && !last ? [[e, y + 1.35, z], [e - over, y + 1.35, z], [e - over, y + .03, z]] : end(e))], r, p)
    if (up && !last) S.valve(e, y + .62, z, r * .8, C.dark, 'y')
    if (rnd() < .5) S.flange((a + e) / 2, h, z, r, p)
  }
  if (last) return
  // (a line of equipment down the middle; 1.6 m left free along every side)
  const spots = []
  for (let x = -W + 4; x < W - 3; x += 5.2) for (const z of D > 5 ? [-D / 2 + .3, D / 2 - .3] : [0]) spots.push([x, z])
  for (const [x, z] of spots) {
    if (!clearOf(holes, x, z, 2.6) || rnd() < .22) continue
    // (nothing before the stairs' landing)
    if (Math.abs(x - side * W) < 4.6 && Math.abs(z - (zs - 3)) < 3) continue
    const k = rnd()
    S.at(x, y, z, 0, () => k < .3 ? exchanger(S, 3.2, .52, rnd) : k < .52 ? drum(S, rnd.range(.6, .85), rnd.range(1.9, 2.9), rnd) : k < .72 ? pump(S, rnd) : k < .88 ? manifold(S, rnd) : cabinet(S))
  }
}

// ---------- equipment ----------
// (which of n it is, by where it stands: nothing that is laid out by chance moves)
const some = (S, n) => { const [x, y, z] = S.world(0, 0, 0); return Math.abs(Math.round(x * 7.3 + y * 3.1 + z * 11.9)) % n }
// a gauge with its back towards what it measures: n is which picture (assets/oil/panels.js dial), a the way it looks, r its face
export function dial(S, x, y, z, a, n, r = .1) {
  const u = Math.sin(a), w = Math.cos(a), k = r / .1
  // (from far off a plain can, from near oilparts.js gauge)
  S.bar(x - u * .05 * k, y, z - w * .05 * k, x - u * .006, y, z - w * .006, r * 1.5, C.dark, { fine: true, cap: true }); S.bar(x - u * .2 * k, y, z - w * .2 * k, x - u * .05 * k, y, z - w * .05 * k, r * .3, C.dark, { fine: true })
  S.part('gauge', x, y, z, [u, 0, w], [0, 1, 0], k); S.screen(`dial${n}`, x + u * .009 * k, y, z + w * .009 * k, r * 1.96, r * 1.96, a, 0, { round: true })
}
// a number on a plate, held off a shell whose outside is at (x, z), looking the way a. None on what has been left to rust
function number(S, text, x, y, z, a, w = .42, h = .16) {
  if (S.rusty) return
  const u = Math.sin(a), q = Math.cos(a); S.part(`tag|${w}|${h}`, x + u * .09, y, z + q * .09, [u, 0, q]); S.sign(text, x + u * .098, y, z + q * .098, w, h, a, { bg: '#f4f1e6', fg: '#22262a', glow: .25 })
}
export function exchanger(S, len = 5, r = .6, rnd = Math.random, stack = 1) {
  const white = rnd() >= .5, p = white ? C.white : C.alu, c = white ? 'white' : 'alu'
  for (let k = 0; k < stack; k++) {
    const y = r + .7 + k * (r * 2 + .5)
    S.lathe(0, y, 0, [[0, -len / 2 - .3], [r * .8, -len / 2 - .1], [r, -len / 2 + .15], [r, -len / 2 + .5], [r * 1.18, -len / 2 + .5], [r * 1.18, -len / 2 + .68], [r, -len / 2 + .68], [r, len / 2 - .5], [r * 1.18, len / 2 - .5], [r * 1.18, len / 2 - .32], [r * 1.05, len / 2 - .32], [r * 1.05, len / 2], [0, len / 2]], p, { axis: 'x', sharp: true, seg: 24 })
    for (const s of [-1, 1]) {
      S.pipe([[s * len * .3, y + r * .9, 0], [s * len * .3, y + r + .5, 0], [s * len * .3, y + r + .5, s * (r + .5)], [s * len * .3, .1, s * (r + .5)]], r * .22, C.green, { seg: 12 })
      S.part('flange|steel', s * len * .3, y + r + .17, 0, [0, 1, 0], [0, 0, 1], [r * .22, r * .22, 1]); S.part('flange|steel', s * len * .3, y - r * .3, s * (r + .5), [0, 1, 0], [0, 0, 1], [r * .22, r * .22, 1]); S.part('strap', s * len * .28, y, 0, [1, 0, 0], [0, 1, 0], [r, r, 1.6])
    }
    // (its ends, bolted on, its number, and how warm it is)
    S.part(`exhead|${c}`, len / 2 - .41, y, 0, [1, 0, 0], [0, 1, 0], [r, r, 1]); S.part(`exdome|${c}`, .59 - len / 2, y, 0, [-1, 0, 0], [0, 1, 0], [r, r, 1]); S.part('strap', len * .06, y, 0, [1, 0, 0], [0, 1, 0], [r, r, 1])
    number(S, `E-10${some(S, 6) + 1}${'AB'[k]}`, -len * .1, y, r - .03, 0); dial(S, len * .16, y + .04, r + .2, 0, [0, 1, 7][(some(S, 3) + k) % 3], .075)
  }
  for (const s of [-1, 1]) S.box(s * len * .28, 0, 0, .3, .8, r * 1.7, C.conc)
  S.wall(0, 0, len + .3, r * 2.1, 0, (r * 2 + .5) * stack + .2, { along: 'x' })
}
export function drum(S, r, h, rnd = Math.random) {
  const p = rnd() < .5 ? C.white : C.alu
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .78; S.bar(Math.cos(a) * r * .8, 0, Math.sin(a) * r * .8, Math.cos(a) * r * .8, .8, Math.sin(a) * r * .8, .12, C.steel) }
  S.lathe(0, .6, 0, [[0, 0], [r * .7, .1], [r, .35], [r, h - .35], [r * .7, h - .1], [0, h]], p, { seg: 26 })
  for (const e of [.3, .74]) S.part('strap', 0, .6 + h * e, 0, [0, 1, 0], [0, 0, 1], [r, r, 1])
  S.pipe([[0, h + .55, 0], [0, h + 1.05, 0], [r + .35, h + 1.05, 0], [r + .35, 0, 0]], .09, C.green, { seg: 12 })
  // (the way into it, the glass its level is read in, what it holds, and its feet)
  const mid = .6 + h * .52, m = Math.min(1, r * .9), side = (a, y, fn) => fn(Math.sin(a), y, Math.cos(a), a)
  S.part(`manway|${p === C.white ? 'white' : 'alu'}`, 0, mid, r, [0, 0, 1], [0, 1, 0], m * .8); S.bar(0, mid, r - .05, 0, mid, r + .31 * m, .43 * m, p, { cap: true, fine: true }); S.part('flange|steel', 0, h + .82, 0, [0, 1, 0], [0, 0, 1], [.09, .09, 1]); S.part('flange|steel', r + .35, .9, 0, [0, 1, 0], [0, 0, 1], [.09, .09, 1])
  side(-.95, .6 + h * .24, (u, y, w) => S.part('level', u * r, y, w * r, [u, 0, w], [0, 1, 0], h * .5)); side(2.4, mid + .2, (u, y, w, a) => { dial(S, u * (r + .2), y, w * (r + .2), a, 4 + some(S, 3), .08); number(S, `V-20${some(S, 7) + 1}`, u * r, y - .3, w * r, a) })
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .78; S.part('base|steel', Math.cos(a) * r * .8, 0, Math.sin(a) * r * .8, [0, 0, 1], [0, 1, 0], .36) }
  S.post(0, 0, r + .05, 0, h + .55)
}
export function pump(S, rnd = Math.random) {
  S.box(0, 0, 0, 2.3, .28, 1, C.conc)
  const blue = rnd() < .6
  S.lathe(-.45, .72, 0, [[0, -.62], [.3, -.6], [.34, -.5], [.34, .4], [.18, .5], [.1, .5], [.1, .85]], blue ? C.blue : C.green2, { axis: 'x', seg: 14, sharp: true })
  // (the rest of it is seen from near: oilparts.js)
  S.part(`pump|${blue ? 'blue' : 'green2'}`, 0, 0, 0); S.pipe([[.72, 1.42, 0], [.72, 1.42, -.2]], .016, C.dark, { fine: true }); dial(S, .72, 1.42, -.25, Math.PI, 4 + some(S, 3), .07)
  S.lathe(.72, .72, 0, [[0, -.3], [.36, -.26], [.42, 0], [.36, .26], [0, .3]], C.steel, { axis: 'x', seg: 12 })
  S.pipe([[.72, 1.1, 0], [.72, 2.5, 0], [.72, 2.5, 1.1], [.72, 0, 1.1]], .11, C.green, { seg: 12 }); S.valve(.72, 1.75, 0, .11, C.dark, 'y')
  S.pipe([[1, .72, 0], [1.5, .72, 0], [1.5, 0, 0]], .13, C.alu, { seg: 12 })
  S.wall(0, 0, 2.3, 1, 0, .28); S.wall(-.05, 0, 2.3, .78, 0, 1.12, { along: 'x' })
}
// a stand of valves on a header
function manifold(S, rnd) {
  const p = PIPES[rnd() * PIPES.length | 0]
  S.pipe([[-1.5, 0, 0], [-1.5, 1.05, 0], [1.5, 1.05, 0], [1.5, 0, 0]], .13, p, { seg: 12 }); for (const s of [-1, 1]) S.part('flange|steel', s * 1.5, .5, 0, [0, 1, 0], [0, 0, 1], [.13, .13, 1]); S.part('stub', 1.28, 1.05, .14, [0, 0, 1], [0, 1, 0], .5); dial(S, 1.28, 1.05, .33, 0, 4 + some(S, 3), .075)
  for (let k = 0; k < 4; k++) { const x = -1.05 + k * .7; S.pipe([[x, 1.05, 0], [x, 1.95, 0], [x, 1.95, -.5], [x, 0, -.5]], .06, p, { seg: 10 }); S.part('flange|steel', x, .6, -.5, [0, 1, 0], [0, 0, 1], [.06, .06, .7]); S.valve(x, 1.5, 0, .07, C.dark, 'y') }
  S.wall(0, -.2, 3.2, .8, 0, 1.18)
}
function cabinet(S) {
  S.box(0, 0, 0, 1.5, 1.9, .6, C.cream, { solid: true }); S.box(-.38, 1.24, .305, .46, .26, .02, C.dark, { fine: true }); S.part('cabinet|cream', 0, 0, 0)
  for (let k = 0; k < 4; k++) S.box(-.56 + k * .12, 1.615, .315, .04, .05, .03, [C.hot, C.cool, C.beacon, C.cool][k], { fine: true })
}

// ---------- columns ----------
// a column h high and r thick (r1 at its top): galleries at the heights in `rings`, a ladder from each to the next, turned a
// quarter round every time (first: the side the lowest is on, 0 +x, 1 +z, 2 -x, 3 -z). bridges: { ring index: [quarters] }
// where a catwalk comes in. top: what it ends in
export const GALLERY = 1.4
export function column(S, { h, r, r1 = r, rings, first = 0, turn = 1, bridges = {}, p = C.alu, lamp = 'sodium', top = 'dome', bands = null, ladder = true, foot = true, wide = GALLERY }) {
  const at = y => r + (r1 - r) * Math.min(1, y / h), seg = r > 2 ? 44 : 32, name = Object.keys(C).find(k => C[k] === p)
  // (its foot, bolted down)
  S.part(`anchors|${name}`, 0, 0, 0, [0, 0, 1], [0, 1, 0], [r, 1, r])
  const profile = [[r * 1.12, 0], [r * 1.12, .5], [r, .5], [r1, h]]
  if (bands) { // (red and white rings, as what stands high is marked for aircraft)
    const n = 7, y0 = h * .62; S.lathe(0, 0, 0, [[r * 1.12, 0], [r * 1.12, .5], [r, .5], [at(y0), y0]], p, { seg })
    for (let k = 0; k < n; k++) { const a = y0 + (h - y0) * k / n, e = y0 + (h - y0) * (k + 1) / n; S.lathe(0, 0, 0, [[at(a), a], [at(e), e]], k % 2 ? C.white : C.red, { seg }) }
  } else S.lathe(0, 0, 0, profile, p, { seg })
  if (top === 'dome') { S.lathe(0, h, 0, [[r1, 0], [r1 * .92, r1 * .3], [r1 * .6, r1 * .52], [0, r1 * .62]], p, { seg }) } else { S.lathe(0, h, 0, [[r1, 0], [r1 * 1.08, 0], [r1 * 1.08, .9], [r1 * .86, .9], [r1 * .86, -3]], C.soot, { seg, sharp: true }) }
  if (top === 'dome') for (let y = 3; y < h; y += 3.1) S.lathe(0, y, 0, [[at(y), -.09], [at(y) * 1.012 + .015, -.06], [at(y) * 1.012 + .015, .06], [at(y), .09]], C.alu2, { seg, fine: true })
  // (it narrows, and so does what one bumps into)
  { const cuts = [0, ...rings, h]; for (let k = 1; k < cuts.length; k++) S.post(0, 0, at(cuts[k - 1]) + .03, cuts[k - 1], cuts[k]); if (top === 'dome') S.post(0, 0, r1, h - .5, h + r1 * .62, { fall: [[0, 0], [r1 * .6, r1 * .1], [r1 * .92, r1 * .32], [r1, r1 * .62]] }) }
  rings.forEach((y, k) => {
    const R = at(y) + wide, q = (first + k * turn + 40) % 4, below = k ? rings[k - 1] : 0, next = k < rings.length - 1 ? (first + (k + 1) * turn + 40) % 4 : null
    const gaps = [...(ladder && (k || foot) ? [q] : []), ...(next !== null && ladder ? [next] : []), ...(bridges[k] ?? [])].map(g => g * Math.PI / 2)
    S.gallery(0, 0, at(y) - .02, R, y, { gaps, seg: r > 1.6 ? 20 : 16 })
    const u = [1, 0, -1, 0][q], w = [0, 1, 0, -1][q]
    if (ladder && (k || foot)) {
      S.ladder(u * (R + .5), w * (R + .5), -u, -w, below, y)
      // (the pad on the gallery below that the ladder stands on)
      if (k) {
        const R0 = at(below) + wide, a = Math.min(R, R0) - .25, b = Math.max(R, R0) + 1.35
        const pad = u ? [u > 0 ? a : -b, -.8, u > 0 ? b : -a, .8] : [-.8, w > 0 ? a : -b, .8, w > 0 ? b : -a]
        S.floor(...pad, below, { rail: u ? { n: true, s: true, [u > 0 ? 'e' : 'w']: true } : { e: true, w: true, [w > 0 ? 's' : 'n']: true } })
      }
    }
    // (its lamps shine on the shell; more of them on the wide ones)
    if (lamp) for (let i = 1, n = r > 2.2 ? 3 : 2; i < n; i++) { const a = (i + .35) / n * TAU + k * .7; S.bar(Math.cos(a) * R, y, Math.sin(a) * R, Math.cos(a) * R, y + 2.3, Math.sin(a) * R, .06, C.steel, { fine: true }); S.lamp(Math.cos(a) * (R - .15), y + 2.3, Math.sin(a) * (R - .15), lamp, .9) }
    // (a manway, and a line up the side)
    S.bar(0, y + 1.1, at(y) - .1, 0, y + 1.1, at(y) + .32, .53, C.alu2, { cap: true, fine: true }); S.part('manway|alu2', 0, y + 1.1, at(y) - .02)
    // (how hot it is in there, off to the side that no ladder is on)
    { const a = ((q + .5) % 4) * Math.PI / 2, u = Math.cos(a), w = Math.sin(a), d = at(y + 1.5), look = Math.atan2(u, w); S.part('stub', u * d, y + 1.55, w * d, [u, 0, w], [0, 1, 0], .5); dial(S, u * (d + .26), y + 1.55, w * (d + .26), look, k % 4, .1); number(S, `TI-${k + 1}0${some(S, 8) + 1}`, u * d, y + 1.28, w * d, look, .36, .13) }
  })
  if (S.rusty) S.olds.push({ ...spotOf(S), r: r * 1.05, h })
}
const spotOf = S => { const [x, y, z] = S.world(0, 0, 0); return { x, y, z } }
// a level bridge between two points along x or z, 1.3 wide, on trestles where ok(x, z) lets one stand
// (straight from end to end, whatever the ground does under it; y1: its height at the far end, where that is another)
export function catwalk(S, x0, z0, x1, z1, y, { y1 = y, ...how } = {}) {
  const [ax, , az] = S.world(x0, 0, z0), [bx, , bz] = S.world(x1, 0, z1)
  S.span(ax, az, S.lift(ax, az), bx, bz, S.lift(bx, bz) + y1 - y, under => strip(S, x0, z0, x1, z1, y, how, under))
}
function strip(S, x0, z0, x1, z1, y, { w = 1.3, posts = 0, ok = () => true, lamp = null, p = C.steel }, under) {
  const lx = Math.abs(x1 - x0) > Math.abs(z1 - z0), h = w / 2
  if (lx) S.floor(Math.min(x0, x1), z0 - h, Math.max(x0, x1), z0 + h, y, { rail: { n: true, s: true } }); else S.floor(x0 - h, Math.min(z0, z1), x0 + h, Math.max(z0, z1), y, { rail: { e: true, w: true } })
  const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l
  for (const s of [-h, h]) S.bar(x0 - uz * s, y - .2, z0 + ux * s, x1 - uz * s, y - .2, z1 + ux * s, .1, p, { h: .3 })
  if (posts) for (let d = posts * .6; d < l - 1; d += posts) {
    const x = x0 + ux * d, z = z0 + uz * d
    const [wx, , wz] = S.world(x, 0, z), g = under(wx, wz)
    if (ok(wx, 0, wz)) { for (const s of [-h, h]) { S.bar(x - uz * s, g, z + ux * s, x - uz * s, y - .3, z + ux * s, .2, p); S.post(x - uz * s, z + ux * s, .14, g, y - .4) } for (const f of [.35, .7]) S.bar(x - uz * h, g + (y - g) * f, z + ux * h, x + uz * h, g + (y - g) * f, z - ux * h, .12, p) }
    if (lamp) { S.bar(x - uz * h, y, z + ux * h, x - uz * h, y + 2.6, z + ux * h, .06, C.steel, { fine: true }); S.lamp(x - uz * h, y + 2.6, z + ux * h, lamp, .7) }
  }
}

// ---------- the furnaces ----------
const BRICK = paint(0xc9622a, .05, { glow: .22 }), TUBE = paint(0xe2541a, .1, { glow: .5 })
// a fired heater, w (x) by d (z): a steel box on legs, its burners roaring under the floor and flames seen inside through
// the open peep doors and the big glass at its -x end; a gallery round it at the burners' height, the convection box and
// the stack on top
export function furnace(S, { w = 16, d = 8, h = 11, stack = 34, lamp = 'sodium', cold = false }) {
  const y0 = 2.7, W = w / 2, D = d / 2, wall = C.steel
  for (let x = -W + .6; x <= W - .5; x += (w - 1.2) / Math.round((w - 1.2) / 4)) for (const z of [-D + .3, D - .3]) { S.box(x, 0, z, .5, y0, .5, C.conc); S.post(x, z, .4, 0, y0) }
  // the shell: a wall of panels with the peep doors left out of it
  const doors = Array.from({ length: Math.floor(w / 3) }, (_, i) => -W + 1.9 + i * 3), dw = .62, dy = y0 + 1.25, dh = .7
  for (const s of [-1, 1]) {
    S.box(0, y0, s * D, w, dy - y0, .16, wall); S.box(0, dy + dh, s * D, w, y0 + h - dy - dh, .16, wall)
    let from = -W
    for (const x of [...doors, W + dw / 2]) { S.box((from + x - dw / 2) / 2, dy, s * D, x - dw / 2 - from, dh, .16, wall); from = x + dw / 2 }
    for (const x of doors) { S.box(x + s * .62, dy - .05, s * (D + .3), .66, dh + .1, .07, C.dark); for (const e of [-1, 1]) S.box(x + e * (dw / 2 + .04), dy - .06, s * (D + .1), .08, dh + .12, .1, C.dark) }
    for (let x = -W; x <= W + .1; x += 1.5) S.box(x, y0, s * (D + .13), .14, h, .14, C.dark)
    for (const y of [y0 + 4.2, y0 + 7.4]) S.box(0, y, s * (D + .12), w, .18, .16, C.dark)
  }
  S.box(W, y0, 0, .16, h, d, wall)
  // (the end wall round its big window)
  const gw = Math.min(2.6, d * .4), gy = y0 + .9, gh = 2.4
  for (const s of [-1, 1]) S.box(-W, y0, s * (D + gw) / 2 - 0, .16, h, D - gw, wall)
  S.box(-W, y0, 0, .16, gy - y0, gw * 2 + .02, wall); S.box(-W, gy + gh, 0, .16, y0 + h - gy - gh, gw * 2 + .02, wall)
  S.box(0, y0 - .2, 0, w, .2, d, C.dark); S.wall(0, 0, w + .3, d + .3, y0 - .2, y0 + h); S.wall(0, 0, w * .6, d * .6, y0, y0 + h + 4.2); S.post(w * .18, 0, 1.3, y0 + h, y0 + h + 4 + stack)
  // inside: glowing brick, tubes up the walls, a row of flames
  const lin = cold ? C.brick : BRICK, tube = cold ? C.dark : TUBE
  S.box(0, y0 + .01, 0, w - .4, .05, d - .4, lin); S.box(0, y0 + h - .4, 0, w - .4, .1, d - .4, lin)
  for (const s of [-1, 1]) { for (let y = y0 + 2.4; y < y0 + h - .8; y += .5) S.pipe([[-W + .5, y, s * (D - .5)], [W - .5, y, s * (D - .5)]], .12, tube, { seg: 6 }) }
  S.box(W - .2, y0, 0, .06, h, d - .3, lin)
  for (const x of doors) { if (!cold) S.fire(x, y0 + .15, 0, 1); S.lathe(x, y0 - 1.3, 0, [[.16, 0], [.42, .5], [.42, 1.1]], C.dark, { seg: 10 }); S.pipe([[x, y0 - 1.2, 0], [x, y0 - 1.6, 0], [x, y0 - 1.6, D + .7]], .07, C.yellow); if (!cold) S.lamp(x, y0 - .7, 0, 'ember', .35, { body: false }) }
  if (!cold) for (const x of doors) for (const s of [-1, 1]) S.lamp(x, dy + .3, s * (D + .5), 'ember', .5, { body: false })
  if (!cold) S.lamp(-W - 1, gy + 1.2, 0, 'ember', 1.6, { body: false })
  S.pipe([[-W, 1.15, D + .7], [W + 1, 1.15, D + .7], [W + 1, 0, D + .7]], .13, C.yellow)
  // the gallery round it, up to the peep doors
  const gl = y0 + .05
  S.floor(-W - 2.6, D + .1, W + 1.4, D + 1.5, gl, { rail: { s: true, e: true, w: true } }); S.floor(-W - 2.6, -D - 1.5, W + 1.4, -D - .1, gl, { rail: { n: true, e: true, w: [[-D - 1.35, -D - .25]] } })
  S.floor(-W - 2.6, -D - .1, -W - .1, D + .1, gl, { rail: { w: true } })
  for (const s of [-1, 1]) S.rail(W + .15, s * (D + .15), W + 1.35, s * (D + .15), gl) // (past the shell's far end)
  S.stairs(-W - 6.6, -D - .8, -W - 2.6, -D - .8, 0, gl, 1.1)
  for (const s of [-1, 1]) for (let x = -W; x <= W; x += 4) { S.bar(x, y0 + 5.7, s * D, x, y0 + 6.12, s * (D + 1.1), .06, C.steel, { fine: true }); S.lamp(x, y0 + 6, s * (D + 1.1), lamp, .7) }
  // on top: a sloped hood, the convection box, the ducts and the stack
  const t = y0 + h
  S.lathe(0, t, 0, [[D * 1.4, 0], [D * .8, 2]], wall, { seg: 4 }); S.box(0, t, 0, w * .6, 4.2, d * .6, C.alu2)
  for (let k = 0; k < 5; k++) S.box(0, t + .5 + k * .75, 0, w * .61, .12, d * .62, C.dark)
  S.at(w * .18, t + 4.2, 0, 0, () => {
    S.lathe(0, 0, 0, [[2, 0], [1.25, 1.4], [1.25, stack - 4], [1.1, stack]], C.conc2, { seg: 18 }); S.lathe(0, stack, 0, [[1.1, 0], [1.2, 0], [1.2, .5], [.95, .5], [.95, -2]], C.soot, { seg: 18, sharp: true })
    for (let y = 6; y < stack; y += 6) S.lathe(0, y, 0, [[1.27, -.1], [1.36, -.1], [1.36, .1], [1.27, .1]], C.dark, { seg: 18, sharp: true, fine: true })
  })
  if (!cold) { S.steam(w * .18, t + 4.2 + stack + .4, 0, 1.4, { rise: 3, size: 1.8 }); S.lamp(w * .18 + 1.3, t + 3 + stack, 0, 'red', 1) }
  if (S.rusty) S.olds.push({ ...spotOf(S), r: Math.min(w, d) / 2 + .2, h: t, box: [w, d], q: S.turn })
}

// fans in a row on top of a floor: an air cooler, w by d, its fans of radius r
export function airCooler(S, w, d, y) {
  const nx = Math.max(1, Math.round(w / 3.6)), nz = Math.max(1, Math.round(d / 3.6))
  S.box(0, y, 0, w, .9, d, C.alu2)
  for (let x = -w / 2; x <= w / 2 + .01; x += .6) S.box(x, y + .1, 0, .06, .7, d + .08, C.dark, { fine: true })
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -w / 2 + (i + .5) * w / nx, z = -d / 2 + (j + .5) * d / nz, r = Math.min(w / nx, d / nz) * .42
    S.lathe(x, y + .9, z, [[r, 0], [r, .55], [r - .08, .55], [r - .08, 0]], C.steel, { seg: 18, sharp: true }); S.fan(x, y + 1.25, z, r - .12)
    S.steam(x, y + 1.6, z, .16, { rise: 1.6, size: 1.1 })
  }
  S.wall(0, 0, w, d, y, y + .9); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) S.post(-w / 2 + (i + .5) * w / nx, -d / 2 + (j + .5) * d / nz, Math.min(w / nx, d / nz) * .42, y, y + 1.28)
}

// ---------- the units ----------
const MOSS = paint(0x4c5c2a, .03, { keep: true })
// Each fills a pad L along its rack (x) by D deep (z), its rack beyond +z. reach: how far the rack's middle is from the
// unit's (a bridge goes there); ok: may a trestle stand at (world x, z)
// doors: where its bridge comes in to the racks' walkway is added to them
export function unit(S, kind, { L, D, rnd, reach, ok, old = false, doors = [] }) {
  const back = -D / 2 + 11, deep = D > 50, lamp = { cdu: 'sodium', frame: rnd() < .5 ? 'sodium' : null, fcc: 'sodium', reformer: 'sodium', hydro: null, sulfur: null }[kind]
  S.box(0, 0, 0, L, .1, D, old ? MOSS : C.conc2)
  if (old) for (let k = 0; k < 26; k++) S.box((rnd() - .5) * (L - 8), .06, (rnd() - .5) * (D - 8), rnd.range(1, 4.5), .06 + rnd() * .06, rnd.range(1, 4), C.conc2)
  S.floor(-L / 2, -D / 2, L / 2, D / 2, .1, { draw: false })
  const up = deep ? D / 2 - 26 : back // (where the structure stands that the bridge goes from)
  const link = (x, z) => { if (old) return; catwalk(S, x, z, x, reach - .65, WALK, { posts: 9, ok: (wx, _, wz) => ok(wx, wz), lamp }); const [wx, , wz] = S.world(x, 0, reach - .75); doors.push({ x: wx, z: wz }) }
  if (kind === 'cdu') {
    chain(S, { x: -10.5, z: back, rnd, lamp, cols: [{ h: 63, r: 3 }, { h: 47, r: 1.9 }], bridgeAt: null })
    S.at(-2, 0, up + 2, 0, () => furnace(S, { w: 17, d: 8, h: 11, stack: 36, lamp }))
    S.at(14.5, 0, up + 1, 0, () => frame(S, { nx: 1, nz: 2, levels: LEVELS.slice(0, 3), stair: 'e', lamp, rnd, gaps: { [WALK]: { s: [[-.65, .65]] } } }))
    link(14.5, up + 8)
  } else if (kind === 'frame' || kind === 'hydro' && deep) {
    chain(S, { x: -10.5, z: back, rnd, lamp, cols: kind === 'hydro' ? [{ h: 34, r: 2.3, p: C.cream }, { h: 34, r: 2.3, p: C.cream }] : [{ h: rnd.range(44, 56), r: 2.4 }, { h: rnd.range(38, 50), r: 1.7 }], cooler: true, bridgeAt: deep || old ? null : WALK })
    if (!deep) link(-10.5, back + 7)
    else if (kind === 'hydro') { S.at(-6, 0, up, 0, () => compressors(S, 24, 13)); S.at(14.5, 0, up, 0, () => frame(S, { nx: 1, nz: 2, levels: LEVELS.slice(0, 2), stair: 'e', lamp, rnd, gaps: { [WALK]: { s: [[-.65, .65]] } } })); link(14.5, up + 7) } else {
      S.at(-6, 0, up, 0, () => { frame(S, { nx: 3, nz: 2, levels: LEVELS.slice(0, 3), stair: 'e', lamp, rnd, color: C.red, gaps: { [WALK]: { s: [[-.65, .65]] } } }); airCooler(S, 15, 9, LEVELS[2] + .02) })
      link(-6, up + 7)
    }
  } else if (kind === 'reformer') {
    const z = -D / 2 + 9.5
    S.at(1.5, 0, z, 0, () => furnace(S, { w: Math.min(30, L - 16), d: 7.5, h: 10, stack: 30, lamp }))
    const r = 1.9, zf = deep ? up : 5
    S.at(-3, 0, zf, 0, () => {
      frame(S, { nx: 4, nz: 1, bay: 7, levels: LEVELS.slice(0, 3), stair: 'e', lamp, rnd, color: C.red, holes: [[-10.5, 0, r], [-3.5, 0, r], [3.5, 0, r]], gaps: { [WALK]: { s: [[-.65, .65]] } } })
      for (const x of [-10.5, -3.5, 3.5]) { S.lathe(x, 0, 0, [[r * .5, 1], [r * .55, 2.4], [r, 4], [r, 20.6], [r * .8, 21.4], [0, 21.8]], C.cream, { seg: 20 }); S.post(x, 0, r + .1, 2, 21.8, { fall: [[0, 0], [r * .8, .4], [r, 1.2]] }); S.pipe([[x, 21.6, 0], [x, 23.6, 0], [x + 3.5, 23.6, 0], [x + 3.5, 3, 0], [x + 3.5, 3, -2.6]], .32, C.alu) }
    })
    link(-3, zf + 3.5)
  } else if (kind === 'fcc') {
    S.at(-6, 0, back, 0, () => {
      frame(S, { nx: 3, nz: 2, bay: 7.4, levels: LEVELS, stair: 'w', lamp, rnd, color: C.red, holes: [[-4.4, 0, 3.7], [6.2, 0, 2.7]], gaps: { [WALK]: { s: [[-.65, .65]], e: [[-.65, .65]] } } })
      S.lathe(-4.4, 0, 0, [[1.2, 2.4], [1.4, 4.2], [3.7, 8], [3.7, 24], [2.2, 28], [2.2, 35], [1.4, 36.4], [0, 36.8]], C.alu, { seg: 28 }); S.post(-4.4, 0, 3.8, 0, 25.6, { fall: [[0, 0], [2.4, 0], [3.7, 1.6]] }); S.post(-4.4, 0, 2.3, 25, 36.8, { fall: [[0, 0], [1.4, .4], [2.2, 1.8]] })
      S.lathe(6.2, 0, 0, [[.9, 4], [2.7, 8.4], [2.7, 32.4], [1.6, 34], [0, 34.6]], C.cream, { seg: 24 }); S.post(6.2, 0, 2.8, 0, 34.6, { fall: [[0, 0], [1.6, .6], [2.7, 2.2]] })
      S.pipe([[-4.4, 36, 0], [-4.4, 40, 0], [6.2, 40, 0], [6.2, 34, 0]], .95, C.alu, { seg: 16 }); S.pipe([[-4.4, 3.4, 0], [-1.4, 3.4, 0], [6.2, 9, 0]], .6, C.alu, { seg: 12 })
      S.lamp(1, 41.1, 0, 'red', 1); S.steam(-2, 37.4, 0, .8);
    })
    S.at(15.5, 0, back, 0, () => column(S, { h: 52, r: 2.1, rings: [WALK, 21, 30, 39, 48], first: 0, bridges: { 0: [2] }, lamp }))
    catwalk(S, 5.1, back, 15.5 - 3.4, back, WALK)
    link(-6, back + 7.4)
  } else if (kind === 'sulfur') {
    S.at(-8, 0, back, 0, () => frame(S, { nx: 3, nz: 2, levels: LEVELS.slice(0, 2), stair: 'w', lamp, rnd, color: old ? C.steel : C.yellow, gaps: old ? {} : { [WALK]: { s: [[-.65, .65]] } } }))
    S.at(13, 0, back, 0, () => column(S, { h: 44, r: 1.5, r1: 1.2, rings: [8, 16.5, 25, 33.5], p: C.conc2, top: 'stack', lamp }))
    for (let k = 0; k < 2; k++) S.at(-10, 0, (deep ? up - 3 : 5) + k * 5.5, 0, () => { S.vessel(0, 2.4, 0, 1.7, 13, k ? C.white : C.alu); for (const x of [-4, 4]) S.box(x, 0, 0, .7, 1.4, 2.6, C.conc); S.wall(0, 0, 13, 3.4, 0, 4.1, { along: 'x' }); S.pipe([[2, 4, 0], [2, 5.4, 0], [9.5, 5.4, 0], [9.5, 0, 0]], .22, C.green) })
    // the sulphur, in a heap between two walls
    if (deep) S.at(11, 0, up + 2, 0, () => { S.lathe(0, 0, 0, [[6, 0], [4.6, 1], [2.4, 2.5], [.6, 3.3], [0, 3.4]], C.sulfur, { seg: 22 }); S.post(0, 0, 6, 0, 3.35, { fall: [[0, 0], [.6, .1], [2.4, .9], [4.6, 2.4], [6, 3.3]] }); for (const s of [-1, 1]) S.box(0, 0, s * 6.6, 14, 1.4, .3, C.conc, { solid: true }) })
    if (!old) link(-8, back + 7)
  } else if (kind === 'hydro') {
    chain(S, { x: -10.5, z: back, rnd, lamp, cols: [{ h: 36, r: 2.2, p: C.cream }, { h: 36, r: 2.2, p: C.cream }], bridgeAt: old ? null : WALK })
    link(-10.5, back + 7)
    S.at(10, 0, 7, 0, () => compressors(S, 17, 11))
  }
  yard(S, { L, D, rnd, lamp, deep, z: D / 2 - (deep ? 15 : 9), old })
}
// a structure and two columns beside it, bridged together at the second floor and again higher up
function chain(S, { x, z, rnd, lamp, cols, cooler = false, bridgeAt }) {
  const top = LEVELS[3], g = { [WALK]: { e: [[-.65, .65]], ...(bridgeAt ? { s: [[-.65, .65]] } : {}) }, [top]: {} }
  S.at(x, 0, z, 0, () => { frame(S, { nx: 3, nz: 2, levels: LEVELS.slice(0, 4), stair: 'w', lamp, rnd, gaps: g }); if (cooler) airCooler(S, 14, 8, top + .02); else S.at(0, top, 0, 0, () => { S.vessel(0, 2.3, -1, 1.5, 12, C.white); for (const e of [-3.5, 3.5]) S.box(e, 0, -1, .5, 1.2, 2.4, C.steel); S.wall(0, -1, 12, 3, 0, 3.8, { along: 'x' }) }) })
  let from = x + 10.5
  cols.forEach((c, i) => {
    const R = c.r + GALLERY, cx = from + (i ? 2.6 : 4.8) + R, rings = [WALK]
    for (let y = WALK + 8.6; y < c.h - 1; y += 8.6) rings.push(y)
    // (the ladder up from the ground is on the far side of the bridge's line: +z)
    S.at(cx, 0, z, 0, () => column(S, { ...c, rings, first: 1, turn: 2, bridges: { 0: i < cols.length - 1 ? [2, 0] : [2] }, lamp }))
    catwalk(S, from - .05, z, cx - R + .1, z, WALK)
    // (the overhead line from its top down to the yard, and a vent that blows)
    S.pipe([[cx, c.h + c.r * .5, z], [cx, c.h + 2.6, z], [cx - R - .9, c.h + 2.6, z], [cx - R - .9, WALK + 4, z], [cx - R - .9, WALK + 4, z - 5], [cx - R - .9, 0, z - 5]], c.r * .17, C.alu)
    S.steam(cx + .6, c.h + 2, z, .7, { size: 1.1 }); S.lamp(cx, c.h + 3, z, 'red', .8)
    from = cx + R
  })
}
// the ground before a unit: exchangers, pumps in a row and the pipes on their sleepers and stands along the edge to the rack
function yard(S, { L, rnd, lamp, z, old }) {
  const n = Math.floor((L - 6) / 6.4)
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + 6 + i * 6.4
    if (rnd() < .12) continue
    S.at(x, .1, z - 1.5, 1, () => rnd() < .45 ? exchanger(S, 5, .62, rnd, 2) : rnd() < .5 ? drum(S, .95, 3.6, rnd) : pump(S, rnd))
    S.at(x + 2.6, .1, z + 3, 0, () => pump(S, rnd))
    if (rnd() < .35) S.steam(x + 1.2, .3, z + 1, .5, { rise: 1.2, size: .8 })
  }
  // (a low stand of pipes over it all, on portals, high enough to walk under)
  const y = 3.6, z0 = z + 4.6
  for (let x = -L / 2 + 1; x <= L / 2 - .9; x += (L - 2) / Math.round((L - 2) / 7)) { for (const e of [z0, z0 + 3.4]) { S.bar(x, 0, e, x, y + 1.6, e, .22, C.steel); S.post(x, e, .16, 0, y + 1) } for (const h of [y - .1, y + 1.5]) S.bar(x, h, z0, x, h, z0 + 3.4, .18, C.steel); S.lamp(x, y - .4, z0 + 1.7, lamp ?? 'sodium', .7) }
  for (const h of [y, y + 1.6]) for (let k = 0; k < 6; k++) { const r = rnd.range(.09, .22); S.pipe([[-L / 2 + .3 + k * .2, 0, z0 + .4 + k * .52], [-L / 2 + .3 + k * .2, h + r, z0 + .4 + k * .52], [L / 2 - .3 - k * .2, h + r, z0 + .4 + k * .52], [L / 2 - .3 - k * .2, 0, z0 + .4 + k * .52]], r, PIPES[rnd() * 8 | 0]) }
  // (up there one walks from pipe to pipe)
  for (const h of [y, y + 1.6]) S.wall(0, z0 + 1.7, L - 2, 3, h - .05, h + .3)
  if (!old) for (const s of [-1, 1]) S.steam(s * L * .3, y + 2, z0 + 1, .6, { rise: 1.6, size: 1 })
}
// the compressor house: a roof on columns, open at the sides, three big machines under green lamps
export function compressors(S, w, d) {
  const h = 8, W = w / 2, D = d / 2
  for (let i = 0; i <= Math.round(w / 6); i++) { const x = -W + i * w / Math.round(w / 6); for (const s of [-1, 1]) { S.bar(x, 0, s * D, x, h, s * D, .3, C.steel); S.post(x, s * D, .2, 0, h); S.bar(x, h, s * D, x, h + 1.8, 0, .22, C.steel) } }
  for (const s of [-1, 1]) { S.bar(-W - .4, h + .05, s * (D + .3), W + .4, h + .05, s * (D + .3), .2, C.steel); for (let x = -W - .3; x < W + .4; x += .5) S.bar(x, h + .12, s * (D + .5), x, h + 2, 0, .5, C.alu2, { h: .05 }) }
  S.wall(0, 0, w + .8, d + 1, h, h + 2.05, { along: 'x', fall: [[0, 0], [D + .5, 1.9]] })
  const n = Math.floor(w / 7)
  for (let k = 0; k < n; k++) S.at(-W + (k + .5) * w / n, 0, 0, 0, () => {
    S.box(0, 0, 0, 4.6, .6, 5.6, C.conc); S.lathe(0, 1.9, .9, [[0, -1.5], [1, -1.4], [1.15, -1], [1.15, .8], [.7, 1.1], [.3, 1.2], [.3, 1.8], [0, 1.8]], C.green2, { axis: 'z', seg: 36, sharp: true })
    // (its cover's bolts and straps, flanges on its pipes, and a stand with its gauges)
    S.part('ring|22|0.035', 0, 1.9, 1.7, [0, 0, 1], [0, 1, 0], [1.02, 1.02, 1]); for (const e of [-.1, .5, 1.1]) S.part('strap', 0, 1.9, e, [0, 0, 1], [0, 1, 0], [1.15, 1.15, 1.4]); S.part('motor|blue', 0, 1.9, -1.78, [0, 0, 1], [0, 1, 0], [1.1, 1.1, 1.12])
    for (const s of [-1, 1]) { S.part('flange|steel', s * .7, 3.5, .6, [0, 1, 0], [0, 0, 1], [.3, .3, 1.4]); S.part('flange|steel', s * 1.8, 1.4, .6, [0, 1, 0], [0, 0, 1], [.3, .3, 1.4]) } S.box(0, .6, 2.45, 1, 1.1, .1, C.cream); for (const [e, n] of [[-.3, 4], [0, 7], [.3, 5]]) dial(S, e, 1.42, 2.56, 0, n, .11)
    S.lathe(0, 1.9, -1.7, [[.3, 0], [.95, .1], [1.05, .3], [1.05, 1], [0, 1.05]], C.blue, { axis: 'z', seg: 32, sharp: true })
    for (const s of [-1, 1]) S.pipe([[s * .7, 2.6, .6], [s * .7, 4.6, .6], [s * 1.8, 4.6, .6], [s * 1.8, .2, .6]], .3, C.alu, { seg: 18 })
    S.wall(0, 0, 4.6, 5.6, 0, .6); S.wall(0, -.2, 2.3, 5, 0, 3.05, { along: 'z' }); for (const s of [-1, 1]) S.post(s * 1.8, .6, .3, 0, 4.6)
    for (const z of [-D + 2, D - 2]) { S.bar(0, h - .2, z, 0, h + 1.95 - 1.9 * Math.abs(z) / (D + .5), z, .04, C.steel); S.lamp(0, h - .3, z, 'sodium', 1.4) }
  })
}

// ---------- stacks, flares, masts ----------
export function chimney(S, h, r, bands) {
  const rings = []; for (let y = 9; y < h * .84; y += 9.2) rings.push(y)
  column(S, { h, r, r1: r * .68, rings, first: 0, turn: 2, p: C.conc2, top: 'stack', bands, lamp: 'sodium', wide: 1.5 })
  for (const f of [.55, 1]) for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .5, R = (r + (r * .68 - r) * f) + .3; S.lamp(Math.cos(a) * R, h * f + (f === 1 ? 1.2 : 0), Math.sin(a) * R, 'red', 1.3) }
  S.box(0, 0, 0, r * 3, .5, r * 3, C.conc, { solid: true })
}
export const FLARE_TOP = 78
// the flare: a riser in a lattice tower, climbed to a gallery not far under the fire
// foot: with the ladder up to its first ring from the ground; way: which side has no braces at the top (0..3: +x, -z, -x, +z), where one gets out from the gallery
export function flareTower(S, { foot = true, way = -1 } = {}) {
  const h = 62, half = y => 7.5 + (3.7 - 7.5) * y / h, rings = [9.5, 19, 28.5, 38, 47.5, 57]
  column(S, { h: FLARE_TOP - 3, r: .8, rings, first: 0, turn: 2, p: C.steel, top: 'stack', foot, wide: 1.7 })
  S.lathe(0, FLARE_TOP - 3, 0, [[.8, 0], [1.3, .6], [1.3, 2.6], [1.1, 3]], C.soot, { seg: 14 })
  const N = 8
  for (let k = 0; k < N; k++) {
    const y0 = h * k / N, y1 = h * (k + 1) / N, a = half(y0), b = half(y1)
    for (let c = 0; c < 4; c++) {
      const u = [1, 1, -1, -1][c], w = [1, -1, -1, 1][c], u2 = [1, 1, -1, -1][(c + 1) % 4], w2 = [1, -1, -1, 1][(c + 1) % 4]
      S.bar(u * a, y0, w * a, u * b, y1, w * b, .3, C.steel); S.bar(u * b, y1, w * b, u2 * b, y1, w2 * b, .16, C.steel)
      if (k && !(k === N - 1 && c === way)) { S.bar(u * a, y0, w * a, u2 * b, y1, w2 * b, .1, C.steel); S.bar(u2 * a, y0, w2 * a, u * b, y1, w * b, .1, C.steel) }
      if (!k) { S.post(u * a, w * a, .3, 0, 3); S.box(u * a, 0, w * a, 1.4, .5, 1.4, C.conc) }
    }
  }
  for (const [x, z] of [[3.7, 3.7], [-3.7, -3.7]]) S.lamp(x, h + .4, z, 'red', 1.2)
}
export function mast(S, h = 26) {
  S.lathe(0, 0, 0, [[.34, 0], [.16, h]], C.alu2, { seg: 10 }); S.post(0, 0, .36, 0, h); S.box(0, 0, 0, 1.3, .5, 1.3, C.conc)
  S.ring(0, h - .3, 0, 1.1, .1, C.steel, { seg: 8 })
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; S.box(Math.cos(a) * 1.1, h - .2, Math.sin(a) * 1.1, .5, .35, .5, C.warm); S.lamp(Math.cos(a) * 1.5, h - .5, Math.sin(a) * 1.5, 'sodium', 4.6, { body: false }) }
}

// ---------- tanks ----------
// what a sign (assets/oil/panels.js faces, on) follows on a shell of seg flat pieces, its middle on one of their corners
export function shell(r, seg) {
  const n = Math.max(6, Math.round(seg / 6)), cols = Array.from({ length: n * 2 + 1 }, (_, k) => r * Math.sin((k - n) * TAU / seg))
  return { cols, at(u) { const k = Math.min(n - 1, Math.floor(Math.asin(Math.min(1, Math.abs(u) / r)) * seg / TAU)), a = k * TAU / seg, b = a + TAU / seg, t = (Math.abs(u) / r - Math.sin(a)) / (Math.sin(b) - Math.sin(a)); return r * (Math.cos(a) + (Math.cos(b) - Math.cos(a)) * t - 1) } }
}
// r, h; float: a roof that floats on the oil, down inside the shell; a0: where its winding stairs start
export function tank(S, { r, h, float = false, a0 = .6, name = '' }) {
  const seg = 96, turn = h / .74 / (r + .7), end = a0 + turn, col = float ? C.cream : C.white, lit = S.rusty ? null : 'sodium'
  S.lathe(0, 0, 0, float ? [[r, 0], [r, h], [r - .14, h], [r - .14, h * .55]] : [[r, 0], [r, h]], col, { seg, sharp: true })
  for (let y = 2.4; y < h - .5; y += 2.4) S.lathe(0, y, 0, [[r, -.05], [r + .025, 0], [r, .05]], col, { seg, fine: true })
  S.lathe(0, h * .9, 0, [[r, -.12], [r + .5, -.12], [r + .5, .02], [r, .02]], C.alu2, { seg, sharp: true })
  S.post(0, 0, r + .02, 0, float ? h * .5 : h - .1)
  S.winding(0, 0, r + .12, r + 1.25, a0, turn, 0, h)
  if (float) {
    
    // the rim walk, the roof below it and the rolling stairs down to it
    const low = h * .72
    S.gallery(0, 0, r - 1.35, r + .2, h, { seg, gaps: [end - .05] })
    for (let k = 0; k < seg; k++) { const a = k / seg * TAU, e = (k + 1) / seg * TAU, R = r - 1.3; if (Math.abs(Math.cos(a) * R + R) < 1.4 && Math.abs(Math.sin(a) * R) < 1.2) continue; S.rail2(Math.cos(a) * R, Math.sin(a) * R, Math.cos(e) * R, Math.sin(e) * R, h) }
    S.gallery(0, 0, 0, r - .15, low, { seg, draw: false }); S.lathe(0, low, 0, [[r - .2, -.3], [r - .2, 0], [r * .93, .02], [r * .93, -.25], [r * .4, -.25], [0, 0]].map(([a, b]) => [a, Math.min(0, b)]), C.alu2, { seg })
    S.stairs(-r + 1.3, 0, -r + 1.3 + (h - low) * 1.7, 0, h, low, 1.1)
  } else {
    const rise = r * .11
    S.lathe(0, h, 0, [[r + .06, 0], [0, rise]], C.alu2, { seg }); S.gallery(0, 0, 0, r + .2, h, { seg, draw: false, cone: rise })
    S.gallery(0, 0, r - .04, r + .2, h, { seg, gaps: [end - .05] })
    S.cyl(r * .5, h + rise * .4, 0, .3, 1, C.alu2, { seg: 10 }); S.steam(r * .5, h + rise * .4 + 1.1, 0, .35, { rise: 1, size: .8 })
  }
  // lamps up the stairs and at their head
  if (lit) for (const t of [.12, .55, 1]) { const a = a0 + turn * t, y = h * t; S.bar(Math.cos(a) * (r + 1.3), y, Math.sin(a) * (r + 1.3), Math.cos(a) * (r + 1.3), y + 2.6, Math.sin(a) * (r + 1.3), .06, C.steel, { fine: true }); S.lamp(Math.cos(a) * (r + 1.5), y + 2.6, Math.sin(a) * (r + 1.5), lit, 1.2) }
  // the pipe in at its foot, with its valve
  S.pipe([[-r + .1, .8, 0], [-r - 2.2, .8, 0], [-r - 2.2, 0, 0]], .26, C.green, { solid: true, seg: 16 }); S.part('flange|green', -r - .35, .8, 0, [1, 0, 0], [0, 1, 0], [.26, .26, 1])
  // (beside it the way in when it is empty, its number and what it holds: where the stairs are well overhead)
  { const by = (d, fn) => { const a = Math.PI + d / r, u = Math.cos(a), w = Math.sin(a); fn(u, w, Math.atan2(u, w)) }, c = float ? 'cream' : 'white'
    by(2.6, (u, w) => { S.part(`manway|${c}`, u * r, .95, w * r, [u, 0, w], [0, 1, 0], 1.3); S.bar(u * (r - .1), .95, w * (r - .1), u * (r + .5), .95, w * (r + .5), .7, col, { cap: true }) }); by(4.1, (u, w, a) => { S.part('stub', u * r, 1.5, w * r, [u, 0, w], [0, 1, 0], .6); dial(S, u * (r + .32), 1.5, w * (r + .32), a, 4 + some(S, 3), .11); if (name) number(S, `LT-${name.replace(/\D/g, '') || 1}`, u * r, 1.16, w * r, a) }) }
  S.valve(-r - 1.1, .8, 0, .28, C.dark, 'x')
  // (its number is painted on the shell: bent as the shell is, a flat piece to each of its, just clear of the bands round it)
  if (name) S.sign(name, 0, h * .55, r + .04, r * .7, r * .35, 0, { fg: '#1f4b7a', bg: null, on: shell(r, seg) })
  if (S.rusty) S.olds.push({ ...spotOf(S), r: r + .05, h })
}
