// The safety film's lessons in gas and tanks. As in work.js.
import { at, blue, box, brown, clamp, gold, oil, orange, oval, paper, red, shape, type } from '../arkivet-lib/print.js'
import { PI, burst, ease, figure, floor, grass, ground, helmet, line, min, pipe, puff, sin, skin, steel } from './cast.js'
import { texts } from './plan.js'

const HATCH = { x: 760, y: 400 }
// the tank, its hatch open or shut (0 to 1), and what one sees in it
function tank(c, shut = 0) {
  box(c, '#cfd2c6', 560, 40, 740, 484); box(c, '#b4b8ab', 560, 40, 34, 484); for (const y of [160, 290]) box(c, '#a5a99c', 560, y, 740, 5); type(c, '35', 1080, 200, 150, blue, true)
  oval(c, brown, HATCH.x, HATCH.y, 104); oval(c, oil, HATCH.x, HATCH.y, 90)
  const s = 1 - shut; at(c, HATCH.x + 104 * s + 104 * s, HATCH.y, 1, 0, () => { oval(c, brown, 0, 0, 104 * (shut || 0.32), 104); oval(c, steel, 0, 0, 94 * (shut || 0.28), 94); if (shut > 0.9) { for (let i = 0; i < 12; i++) oval(c, brown, 78 * Math.cos(i * PI / 6), 78 * sin(i * PI / 6), 8); box(c, brown, -34, -6, 68, 12) } })
}

export function gas(c, t) {
  box(c, '#7f97a0', -8, -8, 1296, 736); ground(c, '#8b8676'); tank(c)
  for (let i = 0; i < 9; i++) { const u = (t * 0.32 + i / 9) % 1; puff(c, 740 - 420 * u, 400 + 60 * sin(i * 2 + t) - 90 * u, 34 + 60 * u, 0.6 * (1 - u), '#a7b34a') }
  const off = t > 3.7, wild = !off && t > 0.7, on = wild && floor(t * (t > 2.2 ? 9 : 4)) % 2
  figure(c, 380, 524, 340, { look: t < 3 ? 0.7 : off && t > 4.4 ? 0 : 0.8, mouth: t > 4.5 ? 'smile' : 'flat', eyes: t > 5.6 && t < 5.75 ? 'shut' : 'open', nod: t > 4.8 && t < 5.5 ? 0.12 * sin(t * 12) : 0, r: [0.75, 1.35], l: off ? [0.7, 0.9] : t > 3 ? [0.35, 1.9] : [0.2, 0.2], holdL: off ? () => { box(c, gold, -8, -34, 18, 32); box(c, steel, -4, -40, 10, 7) } : null })
  // (the meter, larger than life)
  at(c, 640 + (wild ? 3 * sin(t * 70) : 0), 190, 1, 0.06, () => {
    box(c, brown, -128, -146, 256, 292); box(c, orange, -118, -136, 236, 272); box(c, off ? '#4a4f3f' : on ? red : '#d8e0b0', -92, -112, 184, 108); if (!off) type(c, on ? '!!!' : 'GAS', 0, -56, 66, on ? paper : brown, true)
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
  box(c, '#8fb0b4', -8, -8, 1296, 736); ground(c, grass); tank(c)
  const each = 2, n = floor(t / each), u = t - n * each, inks = [gold, paper, blue, orange, red]
  // the row outside
  for (let i = 0; i < min(n + (u > 1.3 ? 1 : 0), 5); i++) helmet(c, 470 - i * 98, 519, 1.25, inks[i])
  // whoever comes next: hears a thud, puts the helmet down, and goes in to look
  if (u < 1.75 && n < 4) {
    const w = n ? ease(u, 0, 0.45) : 1, inn = ease(u, 1.35, 0.35), x = -70 + (560 - 0) * w + 0
    if (inn < 1) { c.save(); if (inn) { c.beginPath(); c.rect(-8, -8, HATCH.x + 60, 736); c.arc(HATCH.x, HATCH.y, 90, 0, 7); c.clip() } figure(c, x + 250 * inn, 526 - 50 * inn, 290 - 80 * inn, { vest: true, look: 1, hat: u > 1.3 ? 'none' : 'helmet', mouth: u > 1 ? 'o' : 'flat', step: (w < 1 && n) || inn ? sin(t * 14) * 0.3 : 0, tilt: 0.25 * inn, r: u > 1 && u < 1.35 ? [0.7, 2.2] : [0.12, 0] }); c.restore() }
  }
  if (u > 0.98 && u < 1.35) { burst(c, HATCH.x, HATCH.y, 66, gold, 9, 0.2); type(c, 'DUNS', HATCH.x, HATCH.y + 3, 34, brown, true) }
}

export function fylls(c, t) {
  const knob = t > 3.9
  if (!knob) {
    box(c, '#8fb0b4', -8, -8, 1296, 736); ground(c, grass); tank(c, ease(t, 0, 0.25) || 0.01)
    for (let i = 0; i < 5; i++) helmet(c, 470 - i * 98, 519, 1.25, [gold, paper, blue, orange, red][i])
    // the gauge on its side
    pipe(c, steel, 40, 660, -20, 660, 60); box(c, brown, 920, 250, 54, 262); box(c, paper, 928, 258, 38, 246); const h = 246 * clamp((t - 1) / 2.6); box(c, oil, 928, 504 - h, 38, h)
    if ((t > 2.75 && t < 2.9) || (t > 3 && t < 3.15)) for (const r of [118, 142]) { c.strokeStyle = red; c.lineWidth = 7; c.beginPath(); c.arc(HATCH.x, HATCH.y, r, -2.3, -0.85); c.stroke() }
    return
  }
  // the narrator's hand on the music
  box(c, '#8a5a35', -8, -8, 1296, 736); for (let i = 0; i < 9; i++) box(c, '#7b4e2c', -8, i * 84, 1296, 5); box(c, '#3a3f45', 300, 60, 680, 520); box(c, steel, 316, 76, 648, 488)
  const v = ease(t, 4.3, 1.2), a = -2.2 + 4.2 * v + (t > 5.7 ? 0.35 * ease(t, 6.05, 0.2) : 0); type(c, texts.volym, 640, 132, 54, brown, true)
  for (let i = 0; i <= 10; i++) at(c, 640, 350, 1, -2.2 + i * 0.44, () => box(c, i > 8 ? red : brown, -5, -172, 10, 28)); oval(c, brown, 640, 350, 126); oval(c, '#3a3f45', 640, 350, 112); at(c, 640, 350, 1, a, () => box(c, paper, -7, -104, 14, 54))
  at(c, 640, 350, 1, a * 0.25 + 0.3, () => { shape(c, '#7d3b2e', 'M60 190L170 160L420 520H200Z'); box(c, paper, 70, 156, 96, 34); shape(c, skin, 'M60 160Q20 60 44 20Q70 -20 96 20L150 150Z'); for (let i = 0; i < 3; i++) at(c, 40 + i * 24, 40, 1, -0.5 + i * 0.12, () => oval(c, skin, 0, -34, 15, 52)); oval(c, skin, -8, 72, 44, 17, 0.5) })
}
