// The safety film's lessons in gas and tanks. As in work.js.
import { at, blue, box, brown, clamp, gold, oil, orange, oval, paper, red, shape, type } from '../arkivet-lib/print.js'
import { PI, burst, ease, figure, floor, grass, ground, helmet, line, min, night, pipe, puff, sin, skin, steel } from './cast.js'
import { dial, rail, rivets, valve, works } from './scenery.js'
import { cuts, texts } from './plan.js'

const HATCH = { x: 760, y: 400 }
const hats = [gold, paper, blue, orange]
const helmetX = i => 388 - i * 104
function helmets(c, count) {
  for (let i = 0; i < count; i++) {
    const x = helmetX(i)
    oval(c, '#392c2444', x + 7, 527, 49, 6)
    helmet(c, x, 519, 1.25, hats[i])
  }
}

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
  // The level stays in view from the first shot of the tank.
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

export function gas(c, t) {
  box(c, '#7f97a0', -8, -8, 1296, 736); tank(c, t)
  for (let i = 0; i < 9; i++) { const u = (t * 0.32 + i / 9) % 1; puff(c, 740 - 420 * u, 400 + 60 * sin(i * 2 + t) - 90 * u, 34 + 60 * u, 0.6 * (1 - u), '#a7b34a') }
  const off = t > 3.7, wild = !off && t > 0.7, on = wild && floor(t * 4) % 2
  figure(c, 380, 524, 340, { look: t < 3 ? 0.7 : off && t > 4.4 ? 0 : 0.8, mouth: t > 4.5 ? 'smile' : 'flat', eyes: t > 5.6 && t < 5.75 ? 'shut' : 'open', nod: t > 4.8 && t < 5.5 ? 0.12 * sin(t * 12) : 0, r: [0.75, 1.35], l: off ? [0.7, 0.9] : t > 3 ? [0.35, 1.9] : [0.2, 0.2], holdL: off ? () => { box(c, gold, -8, -34, 18, 32); box(c, steel, -4, -40, 10, 7) } : null })
  // (the meter, larger than life)
  at(c, 640 + (wild ? 3 * sin(t * 70) : 0), 190, 1, 0.06, () => {
    box(c, brown, -128, -146, 256, 292); box(c, orange, -118, -136, 236, 272); box(c, off ? '#4a4f3f' : on ? red : '#d8e0b0', -92, -112, 184, 108); if (!off) type(c, on ? '!!!' : 'GAS', 0, -56, 66, on ? paper : brown, true)
    rivets(c, -106, -125, 212, 248)
    for (let i = 0; i < 12; i++) box(c, brown, -86 + i * 15, -137, 8, 5)
    oval(c, on ? red : '#6b2119', -60, 40, 24); for (const x of [10, 60]) oval(c, brown, x, 40, 17); box(c, brown, -60, 86, 120, 38); if (!off) box(c, gold, -52, 92, 104, 26)
    if (on) for (const s of [-1, 1]) for (const q of [0, 1]) line(c, red, 9, s * (150 + q * 30), -40 - q * 12, s * (150 + q * 30), 30 + q * 12)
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
  box(c, '#8fb0b4', -8, -8, 1296, 736); tank(c, cuts.vakt - cuts.gas + t)
  const each = 2, n = floor(t / each), u = t - n * each
  // the row outside
  helmets(c, min(n + (u >= 1.85 ? 1 : 0), hats.length))
  // whoever comes next: hears a thud, puts the helmet down, and goes in to look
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
    figure(c, x + 278 * enter, 526 - 48 * enter, 290 - 123 * enter, {
      vest: true, look: 1, hat: u > 1.3 ? 'none' : 'helmet', helmetInk: hats[n],
      mouth: u > 1 ? 'o' : 'flat', step: w < 1 || enter ? sin(t * 14) * .3 : 0,
      tilt: .32 * enter, r: u > 1 && u < 1.35 ? [.7, 2.2] : [.12, 0],
    })
    c.restore()
    // Toss his helmet onto the end of the row, one by one.
    if (u > 1.3 && u < 1.85) {
      const q = (u - 1.3) / .55
      helmet(c, x + (helmetX(n) - x) * q, 262 + 257 * q * q, 1.25, hats[n])
    }
  }
  if (u > 0.98 && u < 1.35) { burst(c, HATCH.x, HATCH.y, 66, gold, 9, 0.2); type(c, 'DUNS', HATCH.x, HATCH.y + 3, 34, brown, true) }
}

export function fylls(c, t) {
  const knob = t > 3.9
  if (!knob) {
    box(c, '#8fb0b4', -8, -8, 1296, 736); tank(c, cuts.fylls - cuts.gas + t, ease(t, 0, .25), clamp((t - 1) / 2.6))
    helmets(c, hats.length)
    if ((t > 2.75 && t < 2.9) || (t > 3 && t < 3.15)) for (const r of [118, 142]) { c.strokeStyle = red; c.lineWidth = 7; c.beginPath(); c.arc(HATCH.x, HATCH.y, r, -2.3, -0.85); c.stroke() }
    return
  }
  // the narrator's hand on the music
  box(c, '#8a5a35', -8, -8, 1296, 736); for (let i = 0; i < 9; i++) box(c, '#7b4e2c', -8, i * 84, 1296, 5); box(c, '#3a3f45', 300, 60, 680, 520); box(c, steel, 316, 76, 648, 488)
  rivets(c, 340, 99, 600, 441)
  for (const x of [390, 890]) {
    dial(c, x, 187, -.85 + ease(t, 4.3, 1.2) * (1.9 + .55 * sin(t * 12)), 1.14)
    for (let j = 0; j < 11; j++) box(c, night, x - 38, 250 + j * 21, 76, 8)
  }
  const v = ease(t, 4.3, 1.2), a = -2.2 + 4.2 * v + (t > 5.7 ? 0.35 * ease(t, 6.05, 0.2) : 0); type(c, texts.volym, 640, 132, 54, brown, true)
  for (let i = 0; i <= 10; i++) at(c, 640, 350, 1, -2.2 + i * 0.44, () => box(c, i > 8 ? red : brown, -5, -172, 10, 28)); oval(c, brown, 640, 350, 126); oval(c, '#3a3f45', 640, 350, 112); at(c, 640, 350, 1, a, () => box(c, paper, -7, -104, 14, 54))
  at(c, 640, 350, 1, a * 0.25 + 0.3, () => { shape(c, '#7d3b2e', 'M60 190L170 160L420 520H200Z'); box(c, paper, 70, 156, 96, 34); shape(c, skin, 'M60 160Q20 60 44 20Q70 -20 96 20L150 150Z'); for (let i = 0; i < 3; i++) at(c, 40 + i * 24, 40, 1, -0.5 + i * 0.12, () => oval(c, skin, 0, -34, 15, 52)); oval(c, skin, -8, 72, 44, 17, 0.5) })
}
