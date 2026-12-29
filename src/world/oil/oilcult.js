// Under Sköldvik's control building, in the story's first mission only (docs/story-mode.md): the staircase that wasn't there
// on the way up, four flights down, a passage, and the round hall where Näste's innermost circle meets. What is walked on
// is part of the refinery's site; what is seen is a site of its own (site.under), drawn in a light of its own by
// story/cultworld.js. The rules are story/cult.js. No DOM, no three.js (tests/story.test.js).
import { NASTE_BLUE } from '../refineryplan.js'
import { createSite, paint } from './oilkit.js'
import { CONTROL, ground, inR, pondBed } from './oilground.js'

const { cos, sin, hypot, PI, min, max } = Math, TAU = PI * 2
const at = (x, z) => [CONTROL.x + x, CONTROL.z + z]
// the opening in the ground floor, in under the stairs' second flight: [x0, z0, x1, z1]. Nothing stands on that ground
export const PIT = [...at(-11.8, -8.2), ...at(-10.4, -2.8)]
export const cultGround = (x, z) => inR(PIT, x, z) ? -30 : pondBed(x, z) ?? ground(x, z)
export const UNDER = -1.5
// the hall: its middle, how wide it is, its floor; the passage's floor and where it comes in; the altar is in the middle
const LX = -12.9, HZ = 26, TOP = -9.05
export const HALL = { x: CONTROL.x + LX, z: CONTROL.z + HZ, r: 11, y: -11.4, eaves: -5.4, dome: -1.6 }
export const PASSAGE = { x: HALL.x, half: .95, z0: CONTROL.z - 2.8, z1: HALL.z - HALL.r + .3, y: TOP, stairs: HALL.z - HALL.r - 3.9 }
// the great windows behind the leader, from pillar to pillar: how far to each side of him (rad), and on up in the dome over
// them, as [how far out, how high]. Outside there is no rock (oilabyss.js)
export const WINDOW = { half: 75 / 180 * PI, roof: [[HALL.r * .86, HALL.dome - 2.2], [HALL.r * .64, HALL.dome - 1]] }
const glazed = a => Math.abs(Math.atan2(sin(a), cos(a))) < WINDOW.half - .01
// where they stand, the leader first, looking at the altar; the last one keeps the door
export const PLACES = [
  { x: HALL.x, z: HALL.z + 6.4, y: HALL.y + .36, a: PI },
  ...[-112, -76, -40, 40, 76, 112].map(d => { const a = d / 180 * PI, x = HALL.x + sin(a) * 4.7, z = HALL.z + cos(a) * 4.7; return { x, z, y: HALL.y, a: Math.atan2(HALL.x - x, HALL.z - z) } }),
  { x: HALL.x - 2.6, z: HALL.z - HALL.r + 1.9, y: HALL.y, a: .15 },
]
// right before the leader, at the foot of the dais, where one may kneel; eye: how high the eyes are then, pitch: looking up at the hood.
// The film Under raffinaderiet begins in the same view (cinematics/under-the-refinery/location.js)
export const KNEEL = { x: HALL.x, z: PLACES[0].z - 1.4, y: HALL.y, eye: 1.02, pitch: .52 }
export const inMeet = (x, z, y) => y < TOP + .6 && hypot(x - HALL.x, z - HALL.z) < HALL.r + 3
// where a body can stand down there, nearest to (x, z): in the hall, or in the passage
export function kept(x, z, m = .5, o = {}) {
  const { r } = HALL, d = hypot(x - HALL.x, z - HALL.z)
  if (d > r - m && z < PASSAGE.z1) { o.x = max(PASSAGE.x - PASSAGE.half + .3, min(PASSAGE.x + PASSAGE.half - .3, x)); o.z = max(PASSAGE.z0 + .5, z); return o }
  const k = d > r - m ? (r - m) / d : 1
  o.x = HALL.x + (x - HALL.x) * k; o.z = HALL.z + (z - HALL.z) * k
  return o
}
// what lights it: { x, y, z, k: how strong, c: its colour, still: it is no flame }
const WAX = [1, .56, .2], TOXIC = [.36, 1, .4], HOLLOW = [.36, .5, 1]
export const LIGHTS = [
  // (down the stairs: over each landing)
  { x: CONTROL.x - 12, y: -.9, z: CONTROL.z - 9.2, k: 2.4 }, { x: CONTROL.x - 12, y: -3, z: CONTROL.z - 2, k: 2.4 }, { x: CONTROL.x - 12, y: -5.5, z: CONTROL.z - 9.2, k: 2.6 }, { x: CONTROL.x - 12, y: -7.4, z: CONTROL.z - 2, k: 2.2 }, { x: LX + CONTROL.x + .7, y: TOP + 1.6, z: CONTROL.z + 4, k: .9 },
  { x: HALL.x, y: HALL.y + 1.3, z: HALL.z, k: 7, c: TOXIC, still: true }, { x: HALL.x, y: HALL.y + 2.6, z: HALL.z + 9.3, k: 9 },
  { x: HALL.x - 8.6, y: HALL.y + 2, z: HALL.z + 2.2, k: 6 }, { x: HALL.x + 8.6, y: HALL.y + 2, z: HALL.z + 2.2, k: 6 },
  { x: HALL.x - 5.4, y: HALL.y + 1.7, z: HALL.z - 7.4, k: 3.4 }, { x: HALL.x + 5.4, y: HALL.y + 1.7, z: HALL.z - 7.4, k: 3.4 },
  // (from the ring of candles over the altar, on the leader's front)
  { x: HALL.x, y: HALL.y + 5.2, z: HALL.z + 2.6, k: 11 },
  { x: HALL.x, y: HALL.y + 4.5, z: HALL.z + HALL.r + 4, k: 34, c: HOLLOW, still: true },
].map(l => ({ c: WAX, ...l }))

const WALL = paint(0x5c5a55, .1), WALL2 = paint(0x4a4844, .1), FLOOR = paint(0x3b3a38, .45), STEP = paint(0x6a6862, .15), INLAY = paint(NASTE_BLUE, .5), GOLD = paint(0xb8923e, .7), WICK = paint(0xe9dfc6, .3), CLOTHS = paint(0x14233f, .05), IRON = paint(0x6b4a34, .3), BLACK = paint(0x0d0e0f, .3), COPPER = paint(0xa8643a, .7), JOINT = paint(0x232323, .2), PLUSH = paint(0x1b3f8c, .12), GAUGE = paint(0xe9e2cc, .5), RED = paint(0x9c2a22, .5), ACID = paint(0x7dff5a, 0, { glow: 1 })

// S: the refinery's site: gets the floors, the stairs and the walls; its `under`: { chunks, flames: [[x, y, z, size]...] }
export function cultSite(S) {
  const s = createSite({ deep: true }), flames = []
  s.chunk('under'); s.at(CONTROL.x, 0, CONTROL.z, 0, () => { shaft(s, flames); passage(s, flames) }); s.at(HALL.x, 0, HALL.z, 0, () => hall(s, flames))
  for (const k of ['decks', 'ramps', 'solids', 'ladders', 'spots']) S[k].push(...s[k])
  // (the piece of the ground floor that is there until it isn't: story/nasteworld.js takes it away)
  S.under = { chunks: s.chunks, flames, lid: { x0: PIT[0], z0: PIT[1], x1: PIT[2], z1: PIT[3], y: .15, thick: .12, name: 'lid' } }
  S.decks.push(S.under.lid)
}
// a candle: its height and how thick
function candle(s, flames, x, y, z, h = .16, r = .032) {
  s.lathe(x, y, z, [[r * 1.5, 0], [r * 1.35, .012], [r, .02], [r, h], [r * .6, h - .01], [0, h - .015]], WICK, { seg: 7 }); const [wx, , wz] = s.world(x, 0, z); flames.push([wx, y + h + .035, wz, .8 + r * 6])
}
function shaft(s, flames) {
  const x0 = -13.85, x1 = -10.35, z0 = -9.95, z1 = -1.15, top = -.02, P = STEP
  const wall = (ax, az, bx, bz, y0, y1) => { const lx = bz === az, l = lx ? bx - ax : bz - az; s.box((ax + bx) / 2, y0, (az + bz) / 2, lx ? l : .2, y1 - y0, lx ? .2 : l, WALL); s.wall((ax + bx) / 2, (az + bz) / 2, lx ? l : .2, lx ? .2 : l, y0 - .5, min(y1, -.36)) }
  wall(x0 - .1, z0, x0 - .1, z1, TOP, top); wall(x1 + .1, z0, x1 + .1, z1, TOP, top); wall(x0, z0 - .1, x1, z0 - .1, TOP, top); wall(x0, z1 + .1, x1, z1 + .1, TOP + 2.5, top); wall(-11.95, z1 + .1, x1, z1 + .1, TOP, TOP + 2.5)
  s.box(-12, TOP, -5.5, .36, top - TOP - .34, 5.2, WALL2); s.wall(-12, -5.5, .36, 5.2, TOP, -.4)
  // (what the floor above it lies on)
  s.box((x0 + x1) / 2, -.22, (z0 - 8.2) / 2, x1 - x0, .2, 1.75, WALL2); s.box(-12.9, -.22, -4.6, 2, .2, 7, WALL2); s.box(-11.1, -.22, -2, 1.7, .2, 1.6, WALL2)
  let y = .15
  for (let k = 0; k < 4; k++) {
    const down = k % 2 === 0, x = down ? -11.1 : -12.9, a = down ? -2.8 : -8.2, b = down ? -8.2 : -2.8, e = y - 2.3
    s.stairs(x, b, x, a, e, y, 1.4, { open: false, p: P, rails: 0, sides: false })
    if (k < 3) { const c = down ? z0 : -2.85, d = down ? -8.15 : z1; s.floor(x0, c, x1, d, e, { see: false, p: P, thick: .22 }) }
    y = e
  }
  s.box((x0 + x1) / 2, TOP - .2, (z0 + z1) / 2, x1 - x0, .2, z1 - z0, STEP); s.floor(x0, z0, x1, z1, TOP, { draw: false })
  for (const [x, h, n] of [[-12.35, -2.15, 3], [-12.5, -6.75, 4]]) for (let i = 0; i < n; i++) candle(s, flames, x + i * .23, h, z0 + .16 + (i % 2) * .1, .1 + i * 7 % 3 * .05)
  // and on ledges beside each flight, and by the landings one turns on
  for (let k = 0; k < 4; k++) for (const u of k ? [.3, .7] : [.7]) { const e = k % 2 ? -1 : 1, x = e > 0 ? x1 : x0, h = .15 - 2.3 * (k + u) + 1.2, z = k % 2 ? -8.2 + 5.4 * u : -2.8 - 5.4 * u; s.box(x - e * .1, h - .05, z, .2, .05, .34, STEP); candle(s, flames, x - e * .11, h, z - .07, .12); candle(s, flames, x - e * .1, h, z + .08, .07) }
  s.box(-12, -3.2, z1 - .1, .5, .05, .2, STEP); for (const [i, h] of [.1, .16, .07].entries()) candle(s, flames, -12.15 + i * .15, -3.15, z1 - .1, h)
  // letters cut in the wall, long before there was a refinery to say it
  s.box(x0 + .02, -4.1, -1.9, .04, .5, 1.2, BLACK)
}
function passage(s, flames) {
  const x0 = LX - .95, x1 = LX + .95, z0 = -1.05, z1 = HZ - HALL.r + .3, za = PASSAGE.stairs - CONTROL.z, h = 2.5, l = z1 - z0
  for (const [x, e] of [[x0, -1], [x1, 1]]) {
    s.box(x + e * .1, HALL.y, (z0 + z1) / 2, .2, TOP + h - HALL.y, l, WALL); s.wall(x + e * .1, (z0 + z1) / 2, .2, l, HALL.y - .5, TOP + h)
    // niches of darker stone with a candle in every other
    for (let k = 0, z = 1; z < za; z += 1.9, k++) { s.box(x - e * .03, TOP + .2, z, .1, 1.9, .24, WALL2); if (k % 2 === (e > 0 ? 0 : 1)) { s.box(x - e * .1, TOP + 1.32, z + .95, .2, .05, .34, STEP); candle(s, flames, x - e * .11, TOP + 1.37, z + .88, .12); candle(s, flames, x - e * .1, TOP + 1.37, z + 1.03, .07) } }
  }
  s.box(LX, TOP + h, (z0 + z1) / 2, 2.3, .2, l, WALL2)
  s.box(LX, TOP - .2, (z0 + za) / 2, 1.9, .2, za - z0, STEP); s.floor(x0, z0 - .2, x1, za, TOP, { draw: false })
  s.stairs(LX, z1, LX, za, HALL.y, TOP, 1.9, { open: false, p: STEP, rails: 0 })
}
// the dome from under it, but for what of it is glass: the bands from WINDOW.roof's top down to the eaves, over the windows
function vault(s, rows) {
  const b = s.chunks.get('under').main, N = 72, n = rows.slice(1).map(([r1, y1], i) => { const [r0, y0] = rows[i], l = hypot(r1 - r0, y1 - y0); return [(y1 - y0) / l, (r0 - r1) / l] }), soft = i => { const a = n[Math.max(0, i - 1)], c = n[min(n.length - 1, i)], l = hypot(a[0] + c[0], a[1] + c[1]); return [(a[0] + c[0]) / l, (a[1] + c[1]) / l] }
  for (let k = 0; k < N; k++) for (let i = 0; i + 1 < rows.length; i++) {
    if (rows[i][0] >= WINDOW.roof[1][0] - .01 && glazed((k + .5) / N * TAU)) continue
    const v = (j, e) => { const a = (k + e) / N * TAU, [q, o] = soft(j), [x, , z] = s.world(sin(a) * rows[j][0], 0, cos(a) * rows[j][0]); return b.v(x, rows[j][1], z, sin(a) * q, o, cos(a) * q, WALL2) }
    b.q(v(i, 0), v(i, 1), v(i + 1, 1), v(i + 1, 0))
  }
}
// what makes it Näste's: pipes along the wall and down between the pillars, a ring of candles hung over the altar from pipes
// of its own, gold on whatever has an edge. (In the hall's own frame, as hall() below.) None of it reaches in where one walks
const ringed = (s, q, h, p, w, seg = 60) => s.ring(0, h, 0, q, w, p, { seg })
function fittings(s, flames) {
  const { r, y, eaves, dome } = HALL, G = WINDOW.half + .06
  // ----- along the wall, from the one side of the windows round to the other, over the way in -----
  const arc = (q, h, n = 40) => Array.from({ length: n + 1 }, (_, k) => { const a = G + (TAU - 2 * G) * k / n; return [sin(a) * q, h, cos(a) * q] })
  for (const [q, h, w, p] of [[r - .2, eaves - .42, .1, GOLD], [r - .16, eaves - .68, .055, COPPER], [r - .16, eaves - .84, .055, COPPER]]) s.pipe(arc(q, h), w, p, { seg: 7, bend: .4 })
  for (let k = 0; k < 12; k++) {
    const a = (k + .5) / 12 * TAU, u = sin(a), w = cos(a), at = (q, e) => [u * q + w * e, w * q - u * e]
    // the pillars: flutes, and bands of gold at the foot and the head
    for (let i = 0; i < 12; i++) { const b = i / 12 * TAU, x = u * (r - .35) + cos(b) * .285, z = w * (r - .35) + sin(b) * .285; s.bar(x, y + .5, z, x, eaves - .55, z, .055, STEP) }
    for (const [h, q] of [[.44, .33], [.52, .315], [eaves - y - .62, .315], [eaves - y - .5, .33]]) s.lathe(u * (r - .35), y + h, w * (r - .35), [[q - .05, 0], [q, .01], [q, .05], [q - .05, .06]], GOLD, { seg: 14 })
    // a rib's rivets, up into the dome
    for (let i = 1; i < 5; i++) { const t = i / 5, q = r * .84 + (r * .62 - r * .84) * t, h = dome - 2.4 + 1.2 * t - .16; s.lathe(u * q, h, w * q, [[0, -.04], [.05, -.02], [.05, .03]], GOLD, { seg: 6 }) }
    if (glazed(a) || Math.abs(sin(a)) < .3) continue
    // down beside each pillar that has wall round it: two pipes, a valve and a gauge
    for (const [e, v, p] of [[.5, .07, GOLD], [.72, .045, COPPER]]) {
      const [x, z] = at(r - .2, e); s.pipe([[x, eaves - .42, z], [x, y + .35, z], at(r + .1, e).toSpliced(1, 0, y + .35)], v, p, { seg: 7 })
      for (const h of [1.1, 2.7, 4.4]) s.lathe(x, y + h, z, [[v, 0], [v * 1.6, 0], [v * 1.6, .07], [v, .07]], p, { seg: 8, sharp: true })
    }
    const [x, z] = at(r - .2, .5); s.lathe(x - u * .12, y + 1.75, z - w * .12, [[.13, -.015], [.15, 0], [.13, .015], [.11, 0], [.13, -.015]], RED, { seg: 12 }); s.bar(x, y + 1.76, z, x - u * .14, y + 1.76, z - w * .14, .04, IRON)
    s.bar(x - u * .06, y + 2.3, z - w * .06, x - u * .13, y + 2.3, z - w * .13, .2, GOLD, { cap: true }); s.bar(x - u * .13, y + 2.3, z - w * .13, x - u * .135, y + 2.3, z - w * .135, .15, GAUGE, { cap: true })
  }
  // the wall's own stone: a rail with a gold line along it, and a joint between its courses
  const round_ = (q, h, w, p, o) => { for (let k = 0, N = 36; k < N; k++) { const a = (k + .5) / N * TAU; if (glazed(a) || cos(a) < 0 && Math.abs(sin(a) * r) < 2) continue; const f = q * Math.tan(PI / N) + .02, u = sin(a), v = cos(a); s.bar(u * q + v * f, h, v * q - u * f, u * q - v * f, h, v * q + u * f, w, p, o) } }
  round_(r - .03, y + .28, .1, STEP, { h: .56 }); round_(r - .06, y + .94, .1, STEP, { h: .1 }); round_(r - .1, y + 1.01, .05, GOLD, { h: .025 }); for (const h of [1.9, 2.8, 3.7, 4.6]) round_(r - .005, y + h, .02, JOINT, { h: .025 })
  // the dome's own rings between its ribs, and the eye they run up to. (What of them is over the windows is where the stone begins)
  for (const [q, h, w, p] of [[.5, .62, .12, STEP], [.17, .16, .1, GOLD]]) ringed(s, r * q, dome - h, p, w, 36)
  s.lathe(0, dome - .32, 0, [[.95, 0], [.95, -.12], [.7, -.2], [.55, -.12]], GOLD, { seg: 24 })
  // ----- hung over the altar: a ring of pipe with candles on it -----
  const Q = 2.1, H = y + 6.6
  s.pipe(Array.from({ length: 37 }, (_, k) => [sin(k / 36 * TAU) * Q, H, cos(k / 36 * TAU) * Q]), .07, GOLD, { seg: 7, bend: .4 }); s.pipe(Array.from({ length: 25 }, (_, k) => [sin(k / 24 * TAU) * .8, H + .5, cos(k / 24 * TAU) * .8]), .05, COPPER, { bend: .4 })
  s.cyl(0, H + .1, 0, .12, dome - .4 - H, GOLD, { seg: 10 }); s.lathe(0, H + .1, 0, [[0, -.42], [.13, -.24], [.2, -.05], [.12, .06]], GOLD, { seg: 14 })
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * TAU, u = sin(a), w = cos(a); s.pipe([[u * Q, H, w * Q], [u * Q * .74, H - .1, w * Q * .74], [u * .8, H + .5, w * .8], [u * .1, H + .9, w * .1]], .035, GOLD); s.bar(u * Q, H, w * Q, u * .3, dome - .45, w * .3, .02, IRON)
    for (const e of [-1, 0, 1]) { const b = a + (e + .5) * TAU / 18, x = sin(b) * Q, z = cos(b) * Q; s.lathe(x, H + .06, z, [[.02, 0], [.09, .05], [.09, .07], [0, .07]], GOLD, { seg: 8 }); candle(s, flames, x, H + .13, z, .14 + (k + e + 1) % 3 * .04) }
  }
  // ----- the floor: laid in rings of slabs, with gold round what is laid in it -----
  for (const q of [1.9, 4.5, 6.9, 8.6]) s.lathe(0, y, 0, [[q, .0025], [q - .025, .0025]], JOINT, { seg: 60, sharp: true })
  for (const [q0, q1, n, o] of [[5.75, 6.9, 24, 0], [6.9, 8.6, 24, .5], [8.6, r - .1, 36, 0]]) for (let k = 0; k < n; k++) { const a = (k + o) / n * TAU; if (cos(a) > 0 && Math.abs(sin(a) * q0) < 2.3) continue; s.bar(sin(a) * q0, y + .002, cos(a) * q0, sin(a) * q1, y + .002, cos(a) * q1, .025, JOINT, { h: .003 }) }
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, x = sin(a) * 3.25, z = cos(a) * 3.25; s.lathe(x, y, z, [[.34, .005], [.3, .016], [.27, .011], [0, .011]], GOLD, { seg: 20 }); s.lathe(x, y, z, [[.2, .016], [0, .016]], INLAY, { seg: 16, sharp: true }) }
  // ----- the altar: gold along its steps, and its drum in the grip of three pipes that come up out of the floor -----
  for (const [q, h] of [[1.255, .15], [1.005, .33]]) ringed(s, q, y + h, GOLD, .03, 32)
  for (const h of [.4, .93, 1.2]) s.lathe(0, y + h, 0, [[.3, 0], [.325, .01], [.325, .035], [.3, .045]], GOLD, { seg: 24 })
  for (let k = 0; k < 3; k++) { const a = (k + .5) / 3 * TAU, u = sin(a), w = cos(a); s.pipe([[u * 1.12, y + .1, w * 1.12], [u * 1.12, y + .74, w * 1.12], [u * .3, y + .74, w * .3]], .045, COPPER, { seg: 8 }); s.lathe(u * 1.12, y + .16, w * 1.12, [[.1, 0], [.1, .04], [.05, .05]], GOLD, { seg: 10 }); s.lathe(u * .72, y + .84, w * .72, [[.085, -.012], [.1, 0], [.085, .012], [.07, 0], [.085, -.012]], RED, { seg: 10 }); s.bar(u * .72, y + .74, w * .72, u * .72, y + .85, w * .72, .022, IRON) }
  // ----- the dais: gold on its steps, borders on the cloth, and a cushion for the one who kneels -----
  for (const [x, z, w, d, h] of [[0, 7.4, 4.4, 4, .165], [0, 7.6, 3.4, 3.2, .345]]) { s.box(x, y + h, z - d / 2 - .012, w + .05, .03, .035, GOLD); for (const e of [-1, 1]) s.box(x + e * (w / 2 + .012), y + h, z, .035, .03, d, GOLD) }
  for (const e of [-1, 1]) { s.box(e * .59, y + .371, 7.4, .045, .002, 2.7, GOLD); s.box(e * .59, y + .0075, 4.1, .045, .002, 2.6, GOLD) }
  s.rbox(KNEEL.x - HALL.x, y + .01, KNEEL.z - HALL.z, .62, .11, .42, .05, PLUSH, { puff: .02 }); for (const a of [-1, 1]) for (const b of [-1, 1]) s.lathe(a * .3, y + .02, KNEEL.z - HALL.z + b * .2, [[0, .07], [.025, .05], [.02, .02], [.035, 0]], GOLD, { seg: 6 })
  // tall lights in a row falling away to both sides of it
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = e * (3.05 + i * .42), z = 7.75 + i * .2, h = 1.62 - i * .24
    s.lathe(x, y, z, [[.15, 0], [.15, .03], [.03, .08], [.022, h * .5], [.045, h * .5 + .03], [.022, h * .5 + .06], [.022, h - .06], [.12, h], [.12, h + .025], [0, h + .025]], GOLD, { seg: 10 }); s.post(x, z, .12, y - .5, y + h); candle(s, flames, x, y + h + .02, z, .26 - i % 2 * .05, .034)
  }
}
function hall(s, flames) {
  const { r, y, eaves, dome } = HALL, N = 36
  s.lathe(0, y - .2, 0, [[r + .4, .2], [0, .2]], FLOOR, { seg: 48, sharp: true }); s.floor(-r - .4, -r - .4, r + .4, r + .4, y, { draw: false })
  // the wall, open where the passage comes in and glazed behind the leader: there only a sill and thin bars, though nobody gets through
  for (let k = 0; k < N; k++) {
    const a = (k + .5) / N * TAU, u = sin(a), w = cos(a), half = r * Math.tan(PI / N) + .03, door = w < 0 && Math.abs(u * r) < 1.2, y0 = door ? TOP + 2.5 : y, glass = glazed(a)
    const p = [(r + .15) * u + w * half, (r + .15) * w - u * half], q = [(r + .15) * u - w * half, (r + .15) * w + u * half]
    if (glass) { s.bar(p[0], y + .1, p[1], q[0], y + .1, q[1], .34, STEP, { h: .2 }); s.bar(p[0], y + 3.3, p[1], q[0], y + 3.3, q[1], .07, BLACK) } else s.bar(p[0], (y0 + eaves) / 2, p[1], q[0], (y0 + eaves) / 2, q[1], .3, k % 3 ? WALL : WALL2, { h: eaves - y0 })
    s.line(p[0], p[1], q[0], q[1], door ? y0 : y - .5, eaves, .15)
  }
  // (either side of the way in, where the wall's pieces stop short of the passage's)
  for (const e of [-1, 1]) { s.box(e * 1.48, y, -r + .1, 1.06, eaves - y, .5, WALL2); s.wall(e * 1.48, -r + .1, 1.06, .5, y - .5, eaves) }
  s.box(0, TOP + 2.45, -r + .1, 2, .5, .5, WALL2)
  // the dome, seen from under it, on ribs from pillars along the wall; and the ring it rests on
  vault(s, [[0, dome], [r * .34, dome - .25], [r * .64, dome - 1], [r * .86, dome - 2.2], [r + .1, eaves]]); s.ring(0, eaves, 0, r - .12, .3, STEP, { seg: 36 })
  for (let k = 0; k < 12; k++) {
    const a = (k + .5) / 12 * TAU, u = sin(a), w = cos(a), rib = [[r - .3, eaves], [r * .84, dome - 2.4], [r * .62, dome - 1.2], [r * .33, dome - .42], [.7, dome - .16]]
    s.lathe(u * (r - .35), y, w * (r - .35), [[.42, 0], [.42, .3], [.3, .42], [.27, eaves - y - .5], [.42, eaves - y - .2], [.42, eaves - y]], STEP, { seg: 12 }); s.post(u * (r - .35), w * (r - .35), .34, y - .5, eaves)
    for (let i = 0; i + 1 < rib.length; i++) s.bar(u * rib[i][0], rib[i][1], w * rib[i][0], u * rib[i + 1][0], rib[i + 1][1], w * rib[i + 1][0], .26, STEP)
    // candles at every pillar's foot, burnt down unevenly
    for (let i = 0; i < 7; i++) { const b = a + (i - 3) * .045, q = r - 1 - (i * 5 % 3) * .16; candle(s, flames, sin(b) * q, y, cos(b) * q, .08 + (i * 7 + k * 3) % 5 * .07, .03 + (i + k) % 3 * .008) }
  }
  // the windows' upright bars, two between each pair of pillars, and on up over the glass to where the stone begins
  const ribs = [[r, y], [r, eaves], ...WINDOW.roof]
  for (let k = -7; k <= 7; k++) { const a = k * PI / 18, u = sin(a), w = cos(a); if (k % 3) for (let i = 0; i + 1 < ribs.length; i++) s.bar(u * ribs[i][0], ribs[i][1], w * ribs[i][0], u * ribs[i + 1][0], ribs[i + 1][1], w * ribs[i + 1][0], .08, BLACK) }
  for (const [q, h] of WINDOW.roof) s.ring(0, h, 0, q, .1, BLACK, { seg: 15, a0: PI / 2 - WINDOW.half, a1: PI / 2 + WINDOW.half })
  // two rings laid in the floor with the lines between them, and on the altar the drum it all began with, standing open
  for (const [q, p] of [[5.7, INLAY], [3.3, INLAY], [5.5, GOLD]]) s.lathe(0, y, 0, [[q, .004], [q - .09, .004]], p, { seg: 60, sharp: true })
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, b = a + TAU / 3; s.bar(sin(a) * 3.25, y + .003, cos(a) * 3.25, sin(b) * 3.25, y + .003, cos(b) * 3.25, .07, INLAY, { h: .006 }) }
  s.lathe(0, y, 0, [[1.25, 0], [1.25, .16], [1, .16], [1, .34], [0, .34]], STEP, { seg: 24, sharp: true }); s.post(0, 0, 1.05, y - .5, y + 1.5)
  s.lathe(0, y + .34, 0, [[.29, 0], [.305, .02], [.29, .04], [.29, .29], [.305, .31], [.29, .33], [.29, .58], [.305, .6], [.29, .62], [.29, .88], [.27, .88], [.27, .8]], IRON, { seg: 24 }); s.lathe(0, y + 1.14, 0, [[.27, 0], [0, .03]], ACID, { seg: 24 })
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; candle(s, flames, sin(a) * (.62 + k % 2 * .2), y + .34, cos(a) * (.62 + k % 2 * .2), .07 + k * 5 % 4 * .06) }
  // the dais, its cloth and the two tall lights beside it
  s.box(0, y, 7.4, 4.4, .18, 4, STEP); s.box(0, y + .18, 7.6, 3.4, .18, 3.2, STEP); s.box(0, y + .362, 7.4, 1.3, .008, 2.7, INLAY); s.floor(-2.2, 5.4, 2.2, 9.4, y + .18, { draw: false }); s.floor(-1.7, 6, 1.7, 9.2, y + .36, { draw: false }); s.box(0, y + .003, 4.1, 1.3, .004, 2.6, INLAY)
  for (const e of [-1, 1]) { s.lathe(e * 2.5, y, 7.6, [[.3, 0], [.3, .05], [.05, .14], [.04, 1.7], [.2, 1.78], [.2, 1.82], [0, 1.82]], GOLD, { seg: 14 }); s.post(e * 2.5, 7.6, .2, y - .5, y + 1.9); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; candle(s, flames, e * 2.5 + sin(a) * .13, y + 1.82, 7.6 + cos(a) * .13, .16 + i % 2 * .06) } }
  fittings(s, flames)
  // cloths hanging down the wall on both sides, clear of the windows, each with a drop in gold on it
  for (const a of [-2.09, -1.57, 1.57, 2.09]) { const u = sin(a), w = cos(a), q = r - .42; s.bar(u * q - w * .7, -8.4, w * q + u * .7, u * q + w * .7, -8.4, w * q - u * .7, .05, CLOTHS, { h: 4.6 }); s.bar(u * (q - .05) - w * .82, -6.05, w * (q - .05) + u * .82, u * (q - .05) + w * .82, -6.05, w * (q - .05) - u * .82, .07, GOLD)
    const on = (e, h) => [u * (q - .035) + w * e, h, w * (q - .035) - u * e], drop = [[0, 1.5], [.1, 1.22], [.27, .93], [.33, .7], [.27, .47], [.1, .36], [-.1, .36], [-.27, .47], [-.33, .7], [-.27, .93], [-.1, 1.22]].map(([e, h]) => on(e, h - 9.2))
    drop.forEach((c, i) => s.bar(...c, ...drop[(i + 1) % drop.length], .035, GOLD)); for (const e of [-.63, .63]) s.bar(...on(e, -10.7), ...on(e, -6.1), .03, GOLD); for (let i = 0; i < 9; i++) s.bar(...on((i - 4) * .16, -10.7), ...on((i - 4) * .16, -10.86), .03, GOLD) }
  s.spot('kna', KNEEL.x - HALL.x, y, KNEEL.z - HALL.z, 'Knäböj', 1.3, { clue: true })
}
