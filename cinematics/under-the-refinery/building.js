// The plot and the rising frame of Borgå simhall in career.js. Its laminated arches are those over the game's
// great hall (location.js shows it finished).
import * as T from 'three'
import { group, box, cyl, bar, round, steel, white, red, dark, lanterns } from '../arkivet-lib/model.js'
import { spruce } from '../arkivet-lib/oldworks.js'
import { panel, sign, rng } from '../arkivet-lib/fabrication.js'
import { actor } from '../arkivet-lib/actors.js'
import { face } from '../arkivet-lib/crew.js'
import { ease, mix } from '../arkivet-lib/reel.js'
import { slab, finish, surfaceMat } from '../trailer/art/workshop.js'

const { sin, PI } = Math
const ink = 0x151a21, glulam = 0xb97a3c, pale = 0xd3a263, concrete = 0x9a978c, orange = 0xd9822b

function digger(parent) {
  const g = group(parent), coat = finish(0xe2a21c, .42, .2), glass = finish(0x293d51, .16, .43)
  for (const s of [-1, 1]) {
    box(g, ink, 1.12 * s, .48, 0, .56, .86, 3.7)
    for (const z of [-1.85, 1.85]) cyl(g, ink, 1.12 * s, .48, z, .43, .56).rotation.z = PI / 2
    for (let i = -8; i <= 8; i++) for (const y of [.03, .93]) box(g, 0x35383d, 1.12 * s, y, i * .23, .6, .06, .13)
    for (let i = -2; i <= 2; i++) cyl(g, steel, 1.41 * s, .4, i * .74, .2, .04).rotation.z = PI / 2
  }
  cyl(g, dark, 0, 1.03, 0, .82, .24)
  const cab = group(g, 0, 1.15)
  slab(cab, coat, 0, .55, -.75, 2.5, 1.05, 2.3, .12)
  slab(cab, coat, -.74, 1.02, .85, 1, 2.05, 1.5, .1)
  slab(cab, glass, -.74, 1.3, .9, 1.03, 1.15, 1.42, .05)
  slab(cab, coat, -.74, 2.04, .85, 1.06, .1, 1.56, .04)
  box(cab, ink, 0, .55, -1.92, 2.1, .7, .06)
  for (let i = 0; i < 6; i++) box(cab, 0x3a3f45, 0, .28 + i * .11, -1.96, 1.9, .03, .03)
  cyl(cab, ink, .8, 1.45, -1.1, .07, .8)
  const boom = group(cab, .42, .75, 1.1)
  const link = (p, a, b, w) => { bar(p, 0xe2a21c, a, b, w); bar(p, 0xb97f12, [a[0] + .16, a[1], a[2]], [b[0] + .16, b[1], b[2]], w * .7) }
  link(boom, [0, 0, 0], [0, 2.4, 1.6], .34)
  link(boom, [0, 2.4, 1.6], [0, 2.2, 3.3], .3)
  bar(boom, steel, [0, .2, .7], [0, 2, 1.7], .11)
  const stick = group(boom, 0, 2.2, 3.3)
  link(stick, [0, .3, -.2], [0, -2.2, .5], .24)
  bar(stick, steel, [0, .5, -1], [0, .25, -.2], .1)
  const bucket = group(stick, 0, -2.2, .5)
  box(bucket, 0x4c4f52, 0, -.3, -.42, .95, .72, .06)
  box(bucket, 0x4c4f52, 0, -.64, -.12, .95, .06, .62)
  for (const s of [-1, 1]) box(bucket, 0x4c4f52, s * .46, -.32, -.12, .05, .68, .62)
  for (let i = -2; i <= 2; i++) box(bucket, 0x9ea2a4, i * .2, -.64, .24, .09, .06, .18)
  round(bucket, 0x57422f, 0, -.3, -.1, .8, .5, .5)
  return { g, cab, stick, bucket }
}

function billboard(g) {
  for (const x of [-2.6, 2.6]) { box(g, pale, x, 1.9, -.12, .16, 3.8, .16); bar(g, pale, [x, 2.6, -.2], [x, 0, -1.7], .12) }
  box(g, 0x5c4631, 0, 2.75, -.03, 6.3, 2.9, .06)
  panel(g, 0, 2.75, .012, 6.2, 2.8, c => {
    c.fillStyle = '#f3efe2'
    c.fillRect(0, 0, 1024, 640)
    c.fillStyle = '#17668a'
    c.fillRect(0, 0, 1024, 205)
    c.textAlign = 'center'
    c.fillStyle = '#fff'
    c.font = '600 62px Rubik'
    c.fillText('HÄR BYGGS', 512, 82)
    c.font = '700 92px Rubik'
    c.fillText('BORGÅ SIMHALL', 512, 176)
    // The architect's drawing: the roof in one sweep, its windows, and the water below.
    c.fillStyle = '#d9e8ec'
    c.fillRect(40, 232, 944, 260)
    c.fillStyle = '#b97a3c'
    c.beginPath(); c.moveTo(150, 430); c.quadraticCurveTo(512, 190, 874, 430); c.lineTo(842, 430); c.quadraticCurveTo(512, 226, 182, 430); c.fill()
    c.fillStyle = '#7fb4c9'
    for (let i = 0; i < 11; i++) { const x = 206 + i * 56, top = 268 + ((i - 5) / 5) ** 2 * 120; c.fillRect(x, top, 48, 430 - top) }
    c.fillStyle = '#22a0bf'
    c.fillRect(40, 430, 944, 62)
    c.fillStyle = '#ffffff88'
    for (let i = 0; i < 26; i++) c.fillRect(60 + i * 37, 444 + i * 17 % 36, 24, 4)
    c.fillStyle = '#1d2733'
    c.font = '600 50px Rubik'
    c.fillText('Borgå Bad & Bygg Ab', 512, 580)
  })
}

function crane(g, x, z) {
  const h = 27
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, orange, x + a * .6, h / 2, z + b * .6, .13, h, .13)
  for (let y = 0; y < h - 1; y += 1.5) for (const s of [-1, 1]) {
    bar(g, orange, [x - .6, y, z + s * .6], [x + .6, y + 1.5, z + s * .6], .06)
    bar(g, orange, [x + s * .6, y, z + .6], [x + s * .6, y + 1.5, z - .6], .06)
  }
  box(g, concrete, x, .4, z, 4, .8, 4)
  const top = group(g, x, h, z)
  box(top, white, .9, .7, .5, 1.1, 1.5, 1.1)
  bar(top, orange, [0, 0, 0], [0, 4, 0], .3)
  for (const y of [0, 1.1]) for (const s of y ? [0] : [-.5, .5]) bar(top, orange, [s, y, -8], [s, y, 26], .12)
  for (let i = -8; i < 26; i += 1.4) for (const s of [-.5, .5]) { bar(top, orange, [s, 0, i], [0, 1.1, i + .7], .05); bar(top, orange, [0, 1.1, i + .7], [s, 0, i + 1.4], .05) }
  bar(top, ink, [0, 4, 0], [0, 1.1, 20], .05)
  bar(top, ink, [0, 4, 0], [0, 1.1, -7], .05)
  box(top, concrete, 0, -.7, -6.6, 1.3, 1.8, 2)
  return top
}

export function building(stage) {
  const lot = stage(), plot = group(lot), frame = group(lot), rnd = rng(1974)
  const mud = surfaceMat(0x7c6a50, 'gravel', 9, .93, .02)
  slab(lot, mud, 0, -.2, 0, 150, .4, 130)
  box(lot, 0x4d5a37, 0, -.5, -60, 2000, .8, 2000)
  for (let j = 0; j < 380; j++) {
    const x = rnd.range(-120, 120)
    spruce(lot, x, rnd.range(-78, -40), rnd.range(6, 16))
    if (j % 4 === 0) spruce(lot, Math.sign(x) * rnd.range(58, 80), rnd.range(-40, 40), rnd.range(6, 14))
  }
  for (let i = -7; i <= 7; i++) round(lot, 0x40522f, i * 17, -3, -96, 45, 24 + 5 * sin(i * 9), 40)
  for (let i = 0; i < 260; i++) {
    const x = rnd.range(-30, 30), z = rnd.range(-20, 14)
    round(lot, rnd.pick([0x6a583f, 0x8a765a, 0x77746c]), x, 0, z, rnd.range(.08, .5), rnd.range(.05, .24), rnd.range(.08, .5))
  }
  // Wheel tracks, and the puddles left in them.
  for (const x of [-7.4, -5.6]) for (let i = 0; i < 40; i++) box(lot, 0x54452f, x + .3 * sin(i * .3), .006, 14 - i, .5, .012, .8)
  const wet = finish(0x4a5a66, .05, .3)
  for (const [x, z, w] of [[-6.3, 3, 1.7], [-3.2, 6.6, 1.1], [5.4, 4.8, 2.2]]) { const m = new T.Mesh(new T.CircleGeometry(w, 40).rotateX(-PI / 2).scale(1, 1, .5), wet); m.position.set(x, .012, z); lot.add(m) }

  // ----- the empty plot -----
  const board = group(plot, 3.1, 0, -1.6)
  board.rotation.y = -.2
  billboard(board)
  const dig = digger(plot)
  dig.g.position.set(-5.2, 0, -8.4)
  dig.g.rotation.y = 1.15
  for (let i = 0; i < 26; i++) round(plot, rnd.pick([0x6a5138, 0x5d4731, 0x77603f]), .3 + rnd.range(-2, 2), .3, -9.4 + rnd.range(-1.6, 1.6), rnd.range(1, 2.6), rnd.range(1, 2.4), rnd.range(1, 2.4))
  for (let i = -4; i <= 4; i++) {
    const x = i * 3.4
    box(plot, pale, x, .5, -14, .07, 1, .07)
    box(plot, red, x, .92, -14, .09, .14, .09)
    if (i < 4) bar(plot, white, [x, .8, -14], [x + 3.4, .8, -14], .02)
  }

  // ----- the frame: nine arches, the ones at the far end already roofed -----
  const W = 13, arch = t => [W * (2 * t - 1), 2.7 + 7.4 * (1 - (2 * t - 1) ** 2)]
  box(frame, concrete, 0, .25, -14, 30, .5, 36)
  for (let k = 0; k < 9; k++) {
    const z = -30 + k * 4
    for (const s of [-1, 1]) { box(frame, concrete, s * W, 1.6, z, .8, 2.4, .7); box(frame, steel, s * W, 2.76, z, .5, .2, .5) }
    for (let i = 0; i < 24; i++) {
      const [a, b] = arch(i / 24), [c, d] = arch((i + 1) / 24)
      const beam = box(frame, i % 2 ? glulam : 0xc08243, (a + c) / 2, (b + d) / 2, z, Math.hypot(c - a, d - b) + .06, .74, .32)
      beam.rotation.z = Math.atan2(d - b, c - a)
      if (k < 8 && i % 2 === 0) box(frame, pale, a, b + .44, z + 2, .13, .2, 4)
      if (k < 5) { const sheet = box(frame, i % 4 < 2 && i > 5 && i < 18 ? 0x86a9bb : 0x8b5d2e, (a + c) / 2, (b + d) / 2 + .56, z + 2, Math.hypot(c - a, d - b) + .02, .07, 3.98); sheet.rotation.z = Math.atan2(d - b, c - a) }
    }
  }
  // The pool shell in the middle, tiled as far as they have got.
  box(frame, 0x2496b4, 0, .53, -14, 13, .06, 24)
  for (let i = -6; i <= 6; i++) box(frame, white, i, .57, -14, .05, .02, 24)
  for (const s of [-1, 1]) box(frame, white, s * 6.7, .8, -14, .4, .7, 24.6)
  // Scaffolding on the near gable, with a net.
  for (let i = -5; i <= 5; i++) {
    const x = i * 2.4, h = 2.7 + 7.4 * (1 - (x / W) ** 2) - .2
    for (const z of [3.2, 4.4]) cyl(frame, steel, x, h / 2, z, .035, h)
    for (let y = 2; y < h; y += 2) {
      if (i < 5) { box(frame, pale, x + 1.2, y, 3.8, 2.4, .06, 1.1); for (const d of [.5, 1]) bar(frame, steel, [x, y + d, 4.4], [x + 2.4, y + d, 4.4], .035) }
      if (i % 2 && i < 5) bar(frame, steel, [x, y - 2, 4.4], [x + 2.4, y, 4.4], .03)
    }
  }
  const jib = crane(frame, 18.5, -12)
  const load = group(jib, 0, -9, 19)
  for (const s of [-1, 1]) bar(load, ink, [0, 9, 0], [s * 2.4, .4, 0], .035)
  for (let i = 0; i < 10; i++) { const at = q => [6.4 * (q / 5 - 1), 1.3 * (1 - (q / 5 - 1) ** 2)], [a, b] = at(i), [c, d] = at(i + 1); box(load, glulam, (a + c) / 2, (b + d) / 2 - .9, 0, 1.36, .5, .3).rotation.z = Math.atan2(d - b, c - a) }
  // Timber, pipes and tiles on pallets.
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) box(frame, i % 2 ? pale : 0xc99a5c, -11.5 + i * .34, .16 + j * .26, 9.5, .3, .22, 5)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) box(frame, [0x2f9fb9, white, 0x1f7f9c][j], 9 + i * 1.3, .35 + j * .5, 8.6, 1.1, .46, 1)
  for (const x of [-13, 13]) { cyl(frame, steel, x, 4, 6.4, .08, 8); box(frame, white, x, 8, 6.6, 1.2, .5, .25); lanterns(frame, [[x, 8, 6.8]], .7) }
  const hut = group(frame, -18, 0, 2)
  slab(hut, finish(0xd8d4c5, .7), 0, 1.4, 0, 6, 2.7, 2.6, .05)
  sign(hut, 'BORGÅ BAD & BYGG', 0, 2.3, 1.33, 4.2, .5, 0, '#17668a')
  for (const x of [-1.9, 1.9]) box(hut, 0x293d51, x, 1.35, 1.32, 1.3, .9, .04)

  const crew = [[-4.6, 7.4, .5], [-2.8, 8.1, -1.2], [5.6, 6.2, 2.8], [2.4, .8, 1]].map(([x, z, a], i) => actor(frame, x, z, i, 'plant', a))
  // The builder: a suit, a white hard hat, and the drawings under his arm.
  const man = actor(lot, -3.35, 4.3, 1, 'office', -.42)
  man.head.clear()
  man.head.add(face(1, white))
  const roll = group(man.arms[0], -.02, -.52, .1)
  cyl(roll, 0xf1ead6, 0, 0, 0, .05, .78).rotation.x = PI / 2 - .2
  cyl(roll, 0x8f3324, 0, 0, 0, .052, .05).rotation.x = PI / 2 - .2
  return ({ view, name, p, u }) => {
    const rising = name === 'site'
    plot.visible = !rising
    frame.visible = rising
    man.g.position.set(...(rising ? [-1.1, 0, 10.4] : [-3.35, 0, 4.3]))
    man.g.rotation.y = rising ? -2.7 : -.42
    // First he looks at the sign. Then the telephone rings.
    man.head.rotation.y = rising ? .25 * sin(u) : .9 - 1.1 * ease((p - .28) * 4)
    man.arms[1].rotation.x = rising ? -1.5 * ease(p * 3) : 0
    crew.forEach((c, i) => { c.arms[1].rotation.x = -1.1 - .7 * Math.abs(sin(u * 5 + i * 1.7)); c.head.rotation.x = .16 })
    const scoop = ease(sin(u * 1.1) * .5 + .5)
    dig.cab.rotation.y = -.5 * scoop
    dig.stick.rotation.x = .35 - .6 * scoop
    dig.bucket.rotation.x = .5 * scoop
    jib.rotation.y = -1.25 - .16 * p
    load.position.y = -9 - p
    const [eye, target] = rising ? [mix([-9.5, 3.4, 23], [-7.6, 5.2, 21], p), [1, 4.9, -4]]
      : [mix([-4.4, 1.55, 8.4], [-3.9, 1.6, 7.7], p), mix([-.2, 1.85, 1], [.1, 1.85, 1], p)]
    view(lot, eye, target, rising ? 50 : 46, { gold: .7, light: .74, haze: .005, warmth: .4,
      sunDir: [-.72, .5, .5], exposure: 1.2, shadowCenter: rising ? [0, 3, -8] : [0, 1, 1], shadowRange: rising ? 34 : 15 })
  }
}
