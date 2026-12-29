// The safety film's lessons in gas and tanks. As in work.js.
import { at, blue, box, brown, clamp, gold, oil, orange, oval, paper, red, type } from '../arkivet-lib/print.js'
import { PI, burst, ease, figure, floor, grass, ground, line, night, pipe, puff, sin, skin, steel } from './cast.js'
import { rail, valve, works } from './scenery.js'
import { cuts } from './plan.js'

const HATCH = { x: 760, y: 400 }
const hats = [gold, paper, blue, orange]

function tank(c, t, shut = 0, level = 0) {
  works(c, t)
  ground(c, grass)
  box(c, '#cfd2c6', 560, 40, 740, 484)
  for (const [x, w, ink] of [[560, 35, '#a3aba2'], [595, 54, '#bbc1b7'], [649, 62, '#c3cabe'], [772, 76, '#dee0d0']])
    box(c, ink, x, 40, w, 484)
  rail(c, 560, 40, 736)
  for (const y of [114, 272]) {
    box(c, '#a5a99c', 560, y, 740, 5)
    for (let x = 575; x < 1280; x += 64) oval(c, '#7f8a84', x, y + 2, 4)
  }
  for (const x of [1196, 1254]) box(c, night, x, -10, 8, 534)
  for (let y = 8; y < 520; y += 34) box(c, night, 1196, y, 58, 6)
  type(c, '35', 1062, 202, 141, blue, true)
  pipe(c, steel, 33, 1152, 530, 1152, 398, 1070, 398)
  valve(c, 1070, 398, .88, .4 + shut * 1.3)
  pipe(c, steel, 40, 660, -20, 660, 60)
  // The level stays in view while the guards go in and the hatch closes.
  box(c, brown, 936, 250, 54, 262)
  box(c, paper, 944, 258, 38, 246)
  const h = 246 * level
  box(c, oil, 944, 504 - h, 38, h)
  for (let j = 0; j <= 10; j++) box(c, j > 7 ? red : brown, 993, 498 - j * 23, j % 5 ? 10 : 24, 4)
  // Bolted rim, fixed hinge and a lid turning out of profile across the hatch.
  const { x, y } = HATCH
  oval(c, '#697779', x, y, 115)
  oval(c, brown, x, y, 101)
  oval(c, oil, x, y, 90)
  for (let i = 0; i < 16; i++) at(c, x, y, 1, i * PI / 8, () => oval(c, paper, 0, -108, 4))
  for (const dy of [-52, 52]) box(c, night, x + 87, y + dy, 46, 13)
  at(c, x + 104 * (1 - Math.cos((1 - shut) * PI * .58)), y, 1, 0, () => {
    c.scale(.18 + .82 * Math.abs(Math.cos((1 - shut) * PI * .58)), 1)
    oval(c, night, 0, 0, 103)
    oval(c, steel, 0, 0, 94)
    for (let i = 0; i < 12; i++) oval(c, brown, 78 * Math.cos(i * PI / 6), 78 * sin(i * PI / 6), 8)
    box(c, night, -34, -6, 68, 12)
  })
}

export function svavel(c, t) {
  box(c, '#b9b48a', -8, -8, 1296, 736); ground(c, '#8d8560', 496); pipe(c, steel, 54, -20, 160, 420, 160, 420, 470)
  // the egg
  box(c, paper, 830, 392, 240, 106); type(c, 'PROV 4', 950, 450, 40, brown, true); at(c, 950, 322, 1, 0, () => { oval(c, '#efe3bd', 0, 0, 58, 74); line(c, brown, 5, -50, -14, -24, -34, -6, -12, 18, -36, 48, -16); oval(c, '#7f8a2f', 6, 14, 15, 9) })
  const thick = clamp(t / 6); for (let i = 0; i < 10; i++) { const u = (t * 0.22 + i / 10) % 1; puff(c, 950 - 640 * u + 30 * sin(i * 5), 260 - 60 * sin(u * 3 + i) + 60 * (i % 3), 30 + 80 * u, 0.55 * thick * (1 - u * 0.6), '#a7b34a') }
  // smells it; smells it no longer; and that was that
  const bad = t > 1 && t < 3.6, fine = t > 4.2 && t < 7, down = clamp((t - 6.8) / 0.4) ** 2
  at(c, 560, 500 - 14 * down, 1, -1.5 * down, () => figure(c, 0, 0, 340, { look: down ? 0 : 0.9, eyes: bad ? 'shut' : down > 0 ? 'shut' : fine ? 'happy' : 'open', mouth: bad ? 'sad' : fine ? 'smile' : down ? 'smile' : 'flat', r: bad ? [0.6, 2.2] : [0.12, 0], l: fine ? [0.7, 1.9] : [0.12, 0], nod: t < 1 ? 0.15 : 0, holdL: fine && !down ? () => box(c, skin, -4, -25, 9, 22) : null }))
  if (t > 7.2) { const k = clamp((t - 7.2) * 1.5); for (const s of [-1, 1]) puff(c, 390 + s * 170 * k, 492, 24 + 20 * k, 0.7 * (1 - k), '#c8b58c') }
}

export function vakt(c, t) {
  box(c, '#8fb0b4', -8, -8, 1296, 736); tank(c, t)
  const each = 2, n = floor(t / each), u = t - n * each
  // Each guard hears a thud and follows the last one through the hatch.
  if (n < hats.length) {
    const w = n ? ease(u, 0, .66) : 1, enter = ease(u, 1.33, .6)
    const x = -70 + 560 * w
    c.save()
    if (enter) {
      c.beginPath()
      c.rect(-8, -8, HATCH.x - 56, 736)
      c.moveTo(HATCH.x + 90, HATCH.y)
      c.arc(HATCH.x, HATCH.y, 90, 0, 2 * PI)
      c.clip()
    }
    c.globalAlpha = 1 - ease(enter, .78, .22)
    figure(c, x + 278 * enter, 526 - 58 * enter, 290 - 149 * enter, {
      vest: true, look: 1, helmetInk: hats[n],
      mouth: u > 1 ? 'o' : 'flat', step: w < 1 || enter ? sin(t * 14) * .3 : 0,
      tilt: .32 * enter, r: u > 1 && u < 1.35 ? [.7, 2.2] : [.12, 0],
    })
    c.restore()
  }
  if (u > 0.98 && u < 1.35) { burst(c, HATCH.x, HATCH.y, 66, gold, 9, 0.2); type(c, 'DUNS', HATCH.x, HATCH.y + 3, 34, brown, true) }
}

export function fylls(c, t) {
  box(c, '#8fb0b4', -8, -8, 1296, 736)
  tank(c, cuts.fylls - cuts.vakt + t, ease(t, 0, .25), clamp((t - 1) / 2.6))
  if ((t >= 2.75 && t < 2.9) || (t >= 3 && t < 3.15)) for (const r of [118, 142]) {
    c.strokeStyle = red
    c.lineWidth = 7
    c.beginPath()
    c.arc(HATCH.x, HATCH.y, r, -2.3, -.85)
    c.stroke()
  }
  c.globalAlpha = ease(t, 3.75, .25)
  box(c, '#fffdf2', -8, -8, 1296, 736)
}
