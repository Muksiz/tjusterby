// The safety film's opening, its heights, its fires and its end. Each drawing gets the canvas and the seconds since its
// joke began (plan.js has the order and timing).
import { at, blue, box, brown, card, clamp, gold, oil, orange, oval, paper, red, shape, type } from '../arkivet-lib/print.js'
import { PI, burst, desk, ease, figure, fire, floor, grass, ground, helmet, line, min, narrator, night, pipe, puff, sea, sin, skin, steel, stool, wall } from './cast.js'
import { panels, rail, surround, valve, works } from './scenery.js'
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
  // A small enamel sign on the front of the reception desk.
  box(c, brown, 490, 538, 300, 64)
  box(c, paper, 495, 543, 290, 54)
  type(c, texts.welcome, 640, 572, 27, blue, true, 272)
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

export function brandvakt(c, t) {
  box(c, '#7f97a0', -8, -8, 1296, 736); works(c, t); ground(c, '#8b8676')
  pipe(c, steel, 60, -20, 210, 560, 210, 560, 540)
  valve(c, 120, 210, .88, .6)
  for (const x of [196, 220, 464]) box(c, '#536874', x, 166, 12, 88)
  figure(c, 300, 524, 280, { look: 0.8, r: [1.35, 0.3], l: [0.4, 0.6], holdR: () => { line(c, brown, 8, -6, 4, 40, -6); line(c, night, 6, 40, -6, 76, -24) }, extra: () => {
    // Two smoked lenses under the brim leave the face visible against the grey sky.
    line(c, brown, 4, -26, -169, 26, -169)
    for (const x of [-10, 10]) {
      oval(c, night, x, -168, 11, 9)
      oval(c, '#365651', x, -168, 8, 6)
      line(c, paper, 1.8, x - 5, -168, x - 2, -171)
    }
  } })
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
