// The safety film's opening, its heights, its fires and its end. Each drawing gets the canvas and the seconds since its
// joke began (plan.js has the order and the narrator's lines).
import { at, blue, box, brown, card, clamp, gold, oil, orange, oval, paper, red, shape, type } from '../arkivet-lib/print.js'
import { PI, abs, burst, desk, ease, figure, fire, floor, grass, ground, helmet, line, max, min, narrator, night, pipe, puff, sand, sea, sin, skin, steel, stool, wall } from './cast.js'
import { dial, panels, rail, rivets, surround, valve, windowPane, works } from './scenery.js'
import { texts } from './plan.js'

// the narrator's room: a desk before a map of the works
export function studio(c, t, talk = true, more = {}) {
  box(c, wall, -8, -8, 1296, 736); box(c, '#b98f5a', -8, 520, 1296, 220)
  panels(c)
  box(c, '#80533543', 109, 84, 350, 250)
  box(c, brown, 96, 70, 350, 250); box(c, sea, 106, 80, 330, 230); shape(c, grass, 'M106 80H330Q270 150 320 200T260 310H106Z')
  line(c, '#f3db8e', 7, 107, 214, 176, 214, 217, 180, 277, 180, 277, 237, 310, 237)
  for (let x = 132; x < 272; x += 38) for (const y of [114, 281]) oval(c, '#eff2d8', x, y, 10)
  line(c, brown, 4, 277, 237, 381, 237)
  shape(c, blue, 'M334 248H410L396 262H343Z')
  box(c, paper, 341, 230, 16, 18)
  for (const y of [177, 191, 278]) line(c, '#f9eecc77', 3, 340, y, 359, y, 366, y - 4, 374, y, 393, y)
  for (const [x, y] of [[170, 150], [220, 210], [160, 250]]) { box(c, paper, x, y, 34, 24); box(c, red, x + 12, y - 26, 9, 28) }
  for (let i = 0; i < 6; i++) { box(c, i % 2 ? blue : orange, 906 + i * 40, 174 - (i % 3) * 14, 30, 126 + (i % 3) * 14) } box(c, brown, 880, 300, 290, 14)
  for (let i = 0; i < 6; i++) {
    const x = 921 + i * 40
    box(c, paper, x - 11, 193, 22, 38)
    for (let j = 0; j < 3; j++) box(c, brown, x - 8, 201 + j * 7, 16, 2)
    oval(c, brown, x, 279, 7)
  }
  for (const x of [895, 1150]) shape(c, brown, `M${x} 314h26l-26 26Z`)
  narrator(c, 640, 640, 460, t, { talk, r: [0.5, 1.5 + sin(t * 2.2) * 0.15], l: [0.25, 0.6], ...more })
  desk(c, 640, 480, 620)
  oval(c, '#49271c66', 430, 477, 65, 6)
  box(c, brown, 701, 432, 45, 48)
  for (let i = 0; i < 3; i++) line(c, [red, blue, gold][i], 6, 710 + i * 12, 432, 698 + i * 22, 396 + i * 5)
  helmet(c, 430, 473, 1.3); box(c, paper, 800, 462, 96, 18); box(c, paper, 806, 452, 96, 10)
}
export function kort(c, t) {
  card(c, ...texts.kort, t)
  surround(c, t)
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) {
    at(c, 640, 240, ease(t, .12, .32), i * .18, () => box(c, i % 2 ? orange : gold, s * 165 - 31, -4, 62, 8))
  }
}
export const valkommen = (c, t) => studio(c, t, t < 3.6 || t > 4, { look: t > 3.6 ? 0.9 : 0 })

export function stege(c, t) {
  box(c, sea, -8, -8, 1296, 736); ground(c, grass)
  works(c, t)
  rail(c, 770, 60, 525)
  box(c, '#cfd2c6', 770, 60, 520, 462); box(c, '#b4b8ab', 770, 60, 26, 462); for (const y of [170, 290, 410]) box(c, '#a5a99c', 770, y, 520, 5)
  for (const y of [170, 290, 410]) for (let x = 804; x < 1280; x += 68) oval(c, '#777c78', x, y + 3, 4)
  pipe(c, steel, 38, 1100, 60, 1100, 448, 1310, 448)
  valve(c, 1100, 324, .95, .4)
  const sway = sin(t * 3.4) * 0.03
  // (the colleague is what it stands on)
  figure(c, 585, 522, 225, { l: [0.35, -0.2], r: t < 2.5 ? [0.5, 1.6] : [1.1, 1.9], look: t > 2.5 ? 0 : 0.6, mouth: t > 2.5 ? 'smile' : 'flat', eyes: t > 2.5 && t < 2.7 ? 'happy' : 'open', holdR: t > 2.5 ? () => { box(c, skin, -4, -24, 9, 22) } : null, tilt: sway * 0.6 })
  at(c, 585, 292, 1, 0.42 + sway, () => {
    for (const s of [-1, 1]) box(c, orange, s * 26 - 5, -262, 10, 262); for (let i = 0; i < 8; i++) {
      box(c, gold, -26, -30 - i * 31, 52, 8)
      for (const s of [-1, 1]) oval(c, brown, s * 26, -26 - i * 31, 2.5)
    }
    at(c, 4, -84, 1, -0.42 - sway, () => figure(c, 0, 0, 175, { l: [0.9, 0.7], r: [1.5 + 0.35 * sin(t * 5), 0.3], look: 0.8, holdR: () => { box(c, brown, -3, -34, 7, 34); box(c, blue, -20, -50, 42, 18) } }))
  })
  const n = 1 + floor(t * 1.2); for (let i = 0; i < min(n, 6); i++) box(c, blue, 800 + (i % 2) * 3, 92 + i * 14, 90 + i * 17, 12)
}

export function nat(c, t) {
  box(c, '#8fb0b4', -8, -8, 1296, 736)
  works(c, t)
  const bang = max(0, 1 - abs(t - 3.35) * 5) * 14
  c.save(); c.translate(0, bang * sin(t * 80))
  ground(c, sand); for (const x of [150, 330, 510]) box(c, brown, x, 220, 14, 302)
  for (const y of [220, 365]) box(c, '#8a5a35', 120, y, 440, 18); line(c, brown, 8, 157, 520, 337, 378, 517, 520); line(c, brown, 8, 157, 365, 337, 230)
  for (const x of [157, 337, 517]) for (const y of [228, 374]) oval(c, gold, x, y, 5)
  // the net, on its stand
  for (const x of [735, 1115]) box(c, brown, x, 430, 14, 92)
  box(c, orange, 700, 372, 460, 66); for (let i = 0; i < 12; i++) line(c, '#a94f18', 4, 706 + i * 39, 374, 730 + i * 39, 436); for (const x of [780, 930, 1080]) box(c, paper, x, 366, 12, 78)
  oval(c, '#c9662a', 700, 405, 16, 33); oval(c, '#c9662a', 1160, 405, 16, 33)
  box(c, brown, 924, 300, 10, 70); box(c, gold, 780, 190, 300, 120); rivets(c, 795, 204, 270, 92); type(c, texts.nat, 930, 252, 34, brown)
  const f = t - 2.1, x = 330 + 150 * min(1, t / 1.9) + 120 * ease(t, 1.8, 0.6)
  if (f < 0) figure(c, x, 221, 190, { step: sin(t * 9) * 0.35, look: 1, r: [0.3, 1.3], holdR: () => box(c, paper, -20, -26, 40, 30) })
  else if (f < 1.2) { const y = 221 + 261 * min(1.3, f / 1.05) ** 2; if (f < 1.12) figure(c, 600 + 10 * f, y, 190, { l: [2.6, 0.2], r: [2.6, 0.2], mouth: 'o', tilt: f * 0.2, look: 0, step: 0.4 }) }
  if (t > 3.2) {
    shape(c, '#6f5236', 'M540 528L575 512L600 524L640 508L678 526L650 544H570Z')
    at(c, 610, 526, 1.5, PI, () => { for (const s of [-1, 1]) at(c, s * 13, 0, 1, s * (0.24 + 0.12 * sin(t * 8) * (t < 4.6)), () => { box(c, blue, -10, 0, 19, 66); oval(c, brown, 3, 66, 14, 6) }) })
    const k = clamp((t - 3.25) * 1.4); for (let i = 0; i < 6; i++) puff(c, 610 + (i - 2.5) * 95 * k, 505 - 30 * k, 26 + 24 * k, 0.8 * (1 - k), '#c8b58c')
    helmet(c, 720 + 40 * ease(t, 3.3, 0.8), 517, 0.95)
  }
  c.restore()
}

export function rokning(c, t) {
  box(c, wall, -8, -8, 1296, 736); ground(c, '#a08a62')
  panels(c)
  windowPane(c, 312, 89, 190, 132, t)
  box(c, paper, 92, 90, 190, 190); c.strokeStyle = red; c.lineWidth = 15; c.beginPath(); c.arc(187, 185, 72, 0, 7); c.stroke(); box(c, brown, 142, 178, 74, 15); box(c, orange, 216, 178, 14, 15); line(c, red, 15, 136, 134, 238, 236)
  // the pipe that leaks
  pipe(c, steel, 56, 800, -20, 800, 250, 1300, 250); box(c, '#5f707a', 756, 160, 88, 20); box(c, '#5f707a', 930, 208, 20, 84)
  rivets(c, 767, 170, 66, 0)
  valve(c, 1114, 250, .88, .3)
  line(c, steel, 10, 800, 132, 870, 132)
  dial(c, 888, 132, 1.24 + .12 * sin(t * 11))
  for (let i = 0; i < 7; i++) { const u = (t * 0.55 + i / 7) % 1; puff(c, 940 + sin(i * 3 + t) * 30, 300 + u * 190, 18 + 44 * u, 0.55 * (1 - u), '#a7b34a') }
  oval(c, oil, 942, 292 + ((t * 1.4) % 1) * 220, 6, 10); oval(c, oil, 942, 526, 70, 9)
  const out = t > 3, nodding = t > 1.9 && t < 2.8, weld = t > 3.5
  figure(c, 620, 524, 330, { look: t < 1.8 ? -0.8 : out ? 1 : 0, nod: nodding ? 0.16 * sin((t - 1.9) * 14) : 0, mouth: out ? 'smile' : 'flat', l: out ? [0.12, 0] : [0.5, 2.3], r: out ? [1.25 + 0.03 * sin(t * 20), 0.35] : [0.12, 0], step: t > 2.75 && t < 3.1 ? 0.3 : 0,
    holdL: t < 2.75 ? () => { box(c, paper, -4, -6, 26, 6); box(c, red, -8, -6, 5, 6); puff(c, -14, -26 - (t % 1) * 20, 10, 0.5) } : null,
    holdR: out ? () => { line(c, steel, 9, -8, 6, 26, -8, 44, -4); if (weld) { burst(c, 58, 0, 17 + 7 * sin(t * 40), gold, 9, t * 9); burst(c, 58, 0, 9, paper, 7, t * 6) } } : null })
  if (t > 2.75) { box(c, paper, 540, 518, 26, 6); if (t < 3) puff(c, 550, 505, 14, 0.5) }
  if (weld) for (let i = 0; i < 12; i++) { const u = (t * 2 + i / 12) % 1; oval(c, i % 2 ? gold : orange, 850 + 100 * u * sin(i * 5), 340 + 190 * u * u, 4) }
  if (t > 5.25) burst(c, 900, 380, 1600 * clamp((t - 5.25) * 1.7), paper, 13, 0.2)
}

export function brandvakt(c, t) {
  box(c, '#7f97a0', -8, -8, 1296, 736); works(c, t); ground(c, '#8b8676')
  pipe(c, steel, 60, -20, 210, 560, 210, 560, 540)
  valve(c, 120, 210, .88, .6)
  for (const x of [196, 220, 464]) box(c, '#536874', x, 166, 12, 88)
  figure(c, 300, 524, 280, { look: 0.8, r: [1.35, 0.3], l: [0.4, 0.6], holdR: () => { line(c, brown, 8, -6, 4, 40, -6); line(c, night, 6, 40, -6, 76, -24) }, extra: () => { shape(c, steel, 'M-27 -186H27V-144H-27Z'); box(c, oil, -16, -172, 32, 14) } })
  for (let i = 0; i < 16; i++) { const u = (t * 1.7 + i / 16) % 1; oval(c, i % 2 ? gold : paper, 530 + (150 + 20 * i) * u, 330 - 90 * u + 280 * u * u, 4.5) }
  burst(c, 528, 330, 26 + 9 * sin(t * 37), gold, 9, t * 7); burst(c, 528, 330, 13, paper, 7, -t * 7)
  // what he guards, with great interest
  const h = 130 + 90 * clamp(t / 4); for (let i = 0; i < 5; i++) line(c, brown, 15, 680 + i * 34, 526, 730 + i * 24, 496); fire(c, 760, 522, 230, h, t); puff(c, 760, 240 - 20 * sin(t), 60, 0.35)
  stool(c, 1040, 524, 1.15)
  figure(c, 1040, 524, 290, { vest: true, sit: true, look: -1, mouth: t > 3.4 ? 'open' : 'smile', eyes: t > 3.4 ? 'happy' : 'open', l: [1.05, 0.35 + 0.05 * sin(t * 3)], r: [0.4, 1.3], holdL: () => { line(c, brown, 6, 14, 4, -150, -26); at(c, -150, -28, 1, -0.2 + sin(t * 2) * 0.15, () => { oval(c, '#9c3f22', 0, 0, 36, 13); for (const x of [-15, 0, 15]) line(c, '#5c2413', 4, x - 4, -9, x + 4, 7) }) }, holdR: () => { box(c, gold, -9, -26, 17, 24); box(c, red, -7, -34, 13, 9) } })
}

export function samling(c, t) {
  box(c, night, -8, -8, 1296, 736); ground(c, '#6f6a50')
  works(c, t, 520, '#101e2b', .62)
  for (let i = 0; i < 12; i++) {
    const u = (t * .44 + i / 12) % 1
    oval(c, gold, 950 - 246 * u + 67 * sin(i), 455 - 465 * u, 2, 5, u)
  }
  oval(c, '#e0762c30', 1010, 420, 420, 330)
  fire(c, 1010, 524, 420, 420, t, 2)
  box(c, brown, 1000, 190, 20, 334); box(c, '#2f7a4a', 830, 90, 360, 140); type(c, texts.samling, 1010, 194, 38, paper, false, 330)
  for (const x of [960, 1010, 1060]) { oval(c, paper, x, 120, 9); shape(c, paper, `M${x - 13} 164Q${x - 13} 132 ${x} 132T${x + 13} 164Z`) }
  fire(c, 900, 94, 140, 90, t, 5); fire(c, 1120, 94, 110, 66, t, 1); fire(c, 1010, 524, 330, 200, t, 4)
  // the queue: a step on now and then
  const n = floor(t / 1.6), go = ease(t % 1.6, 1.1, 0.4) + n
  for (let i = 0; i < 8; i++) {
    const x = 790 - i * 118 + go * 34, walk = t % 1.6 > 1.1 ? sin(t * 14) * 0.25 : 0
    if (x > -60) figure(c, x, 526 + (i % 2) * 6, 232 + (i % 3) * 12, { step: walk, look: i === 3 ? 0 : 1, coat: i === 5 ? brown : blue, hat: i === 5 ? 'hat' : 'helmet', l: i === 3 ? [0.4, 1.9] : [0.12, 0], r: i === 1 ? [0.3, 1.8] : [0.12, 0], holdR: i === 1 ? () => box(c, paper, -3, -30, 34, 40) : null, holdL: i === 6 ? () => box(c, brown, -26, 0, 52, 36) : null, eyes: i === 4 && t % 3 > 2.8 ? 'shut' : 'open' })
  }
}

export function aska(c, t) {
  box(c, '#8d8a86', -8, -8, 1296, 736); oval(c, '#c9b79a', 980, 150, 60); ground(c, '#4c4743')
  works(c, t, 520, '#433c39', .31)
  at(c, 260, 480, .8, -.26, () => {
    box(c, '#423f37', -185, -46, 370, 85)
    type(c, texts.samling, 0, 0, 35, '#a39277')
  })
  for (const [x, h, a] of [[130, 300, -0.1], [330, 190, 0.16], [880, 250, -0.2], [1080, 330, 0.07], [1190, 160, 0.3]]) at(c, x, 530, 1, a, () => { box(c, oil, -13, -h, 26, h); shape(c, oil, `M-13 ${-h}L-4 ${-h - 28}L4 ${-h - 6}L13 ${-h - 18}V${-h}Z`) })
  line(c, oil, 16, 330, 350, 560, 250); shape(c, '#37322f', 'M60 540Q220 470 420 526T760 520T1240 540V600H60Z')
  for (let i = 0; i < 6; i++) { const u = (t * 0.16 + i / 6) % 1; puff(c, 190 + i * 190 + 30 * sin(t + i), 500 - 330 * u, 16 + 34 * u, 0.4 * (1 - u)) }
  stool(c, 640, 534, 1.2)
  figure(c, 640, 534, 320, { vest: true, sit: true, look: -0.7, l: [0.55, 1.75 + 0.1 * (floor(t) % 2)], r: [0.35, 0.9], eyes: t % 2.6 > 2.45 ? 'shut' : 'open', holdL: () => { box(c, brown, 2, -4, 20, 18); oval(c, paper, 12, 5, 9) }, holdR: () => line(c, brown, 6, -10, 8, 60, 34) })
  // the hour that goes
  oval(c, brown, 1010, 260, 104); oval(c, paper, 1010, 260, 92); for (let i = 0; i < 12; i++) at(c, 1010, 260, 1, i * PI / 6, () => box(c, brown, -3, -86, 6, 14))
  at(c, 1010, 260, 1, 0.5 + floor(t) * 0.1, () => box(c, red, -4, -76, 8, 82)); at(c, 1010, 260, 1, -1.2 + floor(t) * 0.01, () => box(c, brown, -5, -50, 10, 54))
}

export function buller(c, t) {
  const loud = t > 2.2, j = loud ? 3 : 0
  c.save(); c.translate(j * sin(t * 71), j * sin(t * 53))
  box(c, wall, -8, -8, 1296, 736); ground(c, '#8b8676')
  panels(c)
  windowPane(c, 546, 60, 390, 144, t)
  // the compressor
  box(c, '#42698f', 700, 250, 470, 230); box(c, brown, 680, 480, 510, 44); oval(c, brown, 800, 365, 94); at(c, 800, 365, 1, loud ? t * 23 : 0.3, () => { oval(c, steel, 0, 0, 78); for (let i = 0; i < 5; i++) at(c, 0, 0, 1, i * PI * 0.4, () => box(c, brown, -7, -72, 14, 60)) })
  for (let i = 0; i < 6; i++) box(c, '#2f4f70', 950 + i * 32, 290, 16, 150); pipe(c, steel, 40, 1080, 250, 1080, -20)
  rivets(c, 714, 263, 442, 204)
  oval(c, gold, 800, 365, 18)
  dial(c, 922, 362, loud ? 1.5 + .35 * sin(t * 14) : -.6, .7)
  narrator(c, 330, 640, 480, t * (loud ? 1.3 : 1), { r: [0.9, 1.2 + 0.3 * sin(t * 4)], l: [0.3, 1.1 + 0.3 * sin(t * 5)] })
  if (loud) { c.globalAlpha = 0.85; for (let i = 0; i < 4; i++) { const r = 150 + ((t * 3 + i) % 4) * 90; c.strokeStyle = i % 2 ? orange : red; c.lineWidth = 9; c.beginPath(); for (let k = 0; k <= 30; k++) { const a = 2.2 + k * 0.065, q = r + (k % 2 ? 14 : -14); c.lineTo(800 + q * Math.cos(a), 365 + q * sin(a)) } c.stroke() } c.globalAlpha = 1 }
  c.restore()
}

export function paus(c, t) {
  box(c, wall, -8, -8, 1296, 736); ground(c, '#a08a62'); box(c, '#c4b182', -8, 120, 1296, 10)
  windowPane(c, 559, 38, 440, 119, t)
  for (const x of [1106, 1167]) pipe(c, steel, 26, x, -12, x, 530)
  valve(c, 1167, 292, .88, .3)
  box(c, night, 38, 149, 399, 375)
  rivets(c, 48, 160, 378, 350)
  for (let i = 0; i < 5; i++) {
    const x = 89 + i * 74
    box(c, '#718695', x - 33, 170, 66, 326)
    dial(c, x, 214, sin(t * 2 + i) * .6 + (t > 4.5 ? 1.6 : 0), .79)
    box(c, paper, x - 20, 264, 40, 15)
    box(c, brown, x - 12, 270, 24, 3)
    oval(c, night, x, 315, 17)
    oval(c, t > 4.5 ? red : gold, x, 315, 12)
    if (t > 4.5) oval(c, '#ff751e55', x, 315, 23 + 4 * sin(t * 12))
    for (let j = 0; j < 6; j++) box(c, night, x - 21, 390 + j * 13, 42, 5)
  }
  // the big red button
  const x = 850, press = ease(t, 4.35, 0.2) * 26; box(c, gold, x - 130, 432, 260, 92); for (let i = 0; i < 6; i++) shape(c, brown, `M${x - 130 + i * 42} 524L${x - 104 + i * 42} 500H${x - 82 + i * 46}L${x - 108 + i * 42} 524Z`)
  box(c, '#8d231a', x - 84, 400 + press, 168, 40 - press); oval(c, red, x, 400 + press, 84, 20)
  const go = clamp(t / 3), X = 420 + 300 * go, up = ease(t, 3.1, 0.5), sit = t > 3.5
  figure(c, sit ? x : X + (x - X) * up, (sit ? 0 : 524 * (1 - up)) + (sit ? 478 + press : 478 * up), 270, { hat: 'bandage', sit, step: go < 1 ? sin(t * 5) * 0.2 : 0, tilt: go < 1 ? 0.05 * sin(t * 5) : 0, eyes: t > 3.7 && t < 4.4 ? 'happy' : 'open', mouth: t > 4.6 ? 'o' : t > 3.6 ? 'smile' : 'flat', l: [0.5, 1.4], r: [0.14, 0.2], look: t > 4.6 ? 0 : 0.8,
    extra: () => { box(c, paper, -30, -122, 62, 9); box(c, paper, -28, -98, 58, 9); box(c, paper, -27, -76, 54, 9) }, holdR: () => { if (!sit) line(c, brown, 8, 0, -4, 0, 84); box(c, paper, -11, -9, 22, 13) } })
  if (t > 5.2) { c.globalAlpha = clamp((t - 5.2) * 5); box(c, '#fffdf2', -8, -8, 1296, 736); c.globalAlpha = 1 }
}
export function slut(c, t) {
  box(c, '#fffdf2', -8, -8, 1296, 736)
  c.globalAlpha = clamp(t * 1.6); box(c, paper, -8, -8, 1296, 736); c.globalAlpha = 1
  if (t > 0.6) {
    surround(c, t)
    helmet(c, 640, 234, 2.5)
    type(c, texts.slut, 640, 360, 118, blue, true)
    box(c, orange, 520, 464, 240, 8)
  }
}
