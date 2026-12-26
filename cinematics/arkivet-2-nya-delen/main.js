// Näste's opening ceremony. The same scale models are used in each instruction and in the finished works.
import {
  at,
  blue,
  box,
  brown,
  caption,
  card,
  clamp,
  gold,
  oil,
  orange,
  oval,
  paper,
  red,
  rostrum,
  shape,
  type,
} from '../arkivet-lib/print.js'
import { person, book, lorry } from '../arkivet-lib/props.js'
import { spruce } from '../arkivet-lib/site.js'
import { basin, column, flare, portals, pump, rail, tanks, works } from '../arkivet-lib/works.js'
import { tanker } from '../arkivet-lib/harbour.js'
import { sound } from '../arkivet-lib/sound.js'
import { beat, cuts as cut, duration, cargo, title, close, labels, captions, ledger, offset } from './plan.js'

function lift(c, t) {
  const u = t - cut.lift,
    p = clamp((u - 1.6) / 3.2),
    swing = Math.sin(p * 8) * p * 0.17
  const a = ((1 - p) * Math.PI) / 2 + swing * (1 - clamp(u - 4.8))
  for (const x of [198, 1008]) {
    box(c, orange, x, 101, 17, 410)
    box(c, gold, x - 115, 105, 327, 16)
    for (let i = 0; i < 8; i++) at(c, x, 132 + 45 * i, 1, -0.7, () => box(c, brown, -6, 0, 45, 6))
    box(c, brown, x - 54, 487, 144, 31)
  }
  lorry(c, 921, 518, 0.78)
  box(c, brown, 367, 446, 460, 17)
  for (const x of [405, 448, 743, 786]) oval(c, brown, x, 488, 28)
  at(c, 358, 417 + 97 * p, 1, a, () => column(c, 388))
  c.beginPath()
  c.moveTo(276, 115)
  c.lineTo(358 + Math.sin(a) * 366, 417 + 97 * p - Math.cos(a) * 366)
  c.lineTo(1032, 115)
  c.strokeStyle = brown
  c.lineWidth = 4
  c.stroke()
  for (let i = 0; i < 40; i++) {
    const x = 108 + 54 * (i % 20),
      y = 557 + 91 * Math.floor(i / 20)
    const cheer = u > 5.7
    person(c, x, y, 93, {
      tilt: -swing * 2.7 * (1 - clamp(u - 4.8)),
      hat: cheer ? 'none' : 'helmet',
      arm: cheer ? 2.75 : 0.6,
      coat: i % 3 ? blue : brown,
    })
    if (cheer) oval(c, gold, x, y - 110 - 202 * Math.sin((u - 5.7) * 2) * (1 + (i % 3) * 0.13), 17, 8, i)
  }
}
function sign(c, t) {
  const y = 380 - 143 * clamp(t - cut.sign)
  box(c, '#909e6c', -5, 520, 1290, 220)
  for (const x of [275, 675]) {
    box(c, brown, x - 12, y, 24, 532 - y)
    person(c, x - 71, 532, 268, { arm: 2.72 + 0.35 * Math.sin(10 * t) })
  }
  box(c, blue, 170, y - 80, 613, 146)
  type(c, labels[0], 477, y, 78, paper, true)
  spruce(c, 909, 547, 192)
  person(c, 1124, 535, 255, { tilt: -0.13 })
  at(c, 1048, 404, 0.84, -0.63, () => {
    box(c, orange, -53, -50, 106, 91)
    shape(c, orange, 'M-45 35L-128 -60L-110 -65L-43 0Z')
  })
  for (let i = 0; i < 6; i++) oval(c, blue, 917 + i * 6, 418 + ((t * 130 + i * 19) % 89), 3, 7)
}
function cake(c, x, y, n) {
  box(c, brown, x - 119, y, 238, 9)
  for (let i = 0; i < n; i++) {
    box(c, orange, x - 90 + i * 36, y - 58, 35, 58)
    box(c, paper, x - 90 + i * 36, y - 37, 35, 7)
    oval(c, red, x - 72 + i * 36, y - 61, 9)
  }
}
function button(c, t) {
  const u = t - cut.start,
    i = Math.min(2, Math.floor(u / beat(3))),
    phase = u - i * beat(3)
  type(c, labels[i + 1], 640, 118, 69, blue, true)
  box(c, '#a5ad9b', 179, 418, 380, 125)
  box(c, brown, 235, 385, 268, 33)
  const press = phase > 0.66 && phase < 1.17
  box(c, red, 267, press ? 346 : 293, 204, press ? 39 : 92)
  oval(c, '#ea5739', 369, press ? 346 : 293, 102, 24)
  box(c, gold, 342, press ? 227 : 173, 53, 112)
  shape(c, gold, press ? 'M310 302H426L368 351Z' : 'M310 250H426L368 299Z')
  const x = 1420 - 568 * clamp(Math.min(phase, beat(3) - phase) * 1.8)
  person(c, x + 153, 545, 272, { hat: 'hat' })
  cake(c, x, 415, 5 - i)
}
function listen(c, t) {
  const pulse = Math.sin(Math.PI * clamp((t - cut.listen - 2.7) * 0.75))
  box(c, '#798f90', 759, 64, 222 + 31 * pulse, 679)
  for (const y of [114, 489]) {
    box(c, brown, 736, y, 266 + 31 * pulse, 37)
    for (let i = 0; i < 6; i++) oval(c, gold, 758 + i * 43, y + 18, 7)
  }
  person(c, 594, 594, 433, { tilt: 0.35, arm: 0.43 })
  person(c, 211, 556, 317, { hat: 'hat', coat: brown })
  at(c, 340, 371, 1, Math.PI * clamp((t - cut.listen) * 0.76), () => blueprint(c, 1))
}
function blueprint(c, p) {
  box(c, blue, -130, -96, 260, 192)
  for (let i = 0; i < 4; i++) {
    box(c, paper, -109 + i * 54, -44 + i * 9, 37, 97 - i * 9)
    box(c, gold, -100 + i * 54, -56 + i * 9, 19, 16)
  }
  box(c, paper, -88, -72, 169 * p, 6)
  box(c, paper, -108, 66, 182, 6)
}
function start(c, t) {
  if (t < cut.lamps) {
    type(c, labels[4], 640, 122, 69, blue, true)
    oval(c, blue, 640, 493, 227)
    oval(c, paper, 640, 493, 203)
    box(c, paper, 390, 525, 497, 199)
    for (let j = 0; j <= 12; j++) at(c, 640, 493, 1, -1.5 + j * 0.25, () => box(c, j > 9 ? red : brown, -6, -196, 12, 32))
    at(c, 640, 493, 1, -1.4 + 2.55 * clamp((t - cut.gauge - 0.8) * 0.9), () => shape(c, red, 'M-10 0L0 -176L10 0Z'))
    oval(c, brown, 640, 493, 23)
    cake(c, 1051, 521, t < cut.gauge + 2 ? 1 : 0)
  } else works(c, { t, dusk: 1, lamps: Math.floor(clamp((t - cut.lamps + 0.2) / 3.2) * 6) / 6 })
}
function ceremony(c, t) {
  const u = t - cut.speech,
    boom = clamp((t - cut.fire - 1.55) * 2)
  if (t < cut.speech) return type(c, labels[5], 640, 360, 61, blue, true)
  box(c, '#aeab7b', -5, 509, 1290, 223)
  at(c, 1011, 489, 1, 0, () => flare(c, boom ? 1 + 0.2 * Math.sin(t * 16) : t > cut.fire + 0.9 ? 0.14 : 0))
  person(c, 376, 532, 325, { hat: boom ? 'none' : 'hat', coat: brown, arm: 1.55 })
  if (boom)
    at(c, 376 - boom * 143, 222 - boom * 310, 1.7, -boom * 4, () => {
      box(c, brown, -24, -24, 48, 29)
      box(c, brown, -39, 0, 78, 6)
    })
  if (t < cut.ribbon) {
    const len = clamp(u / 3) * 361
    box(c, '#d7c69e', 422, 316, 139, len)
    for (let y = 330; y < 306 + len; y += 14) box(c, brown, 434, y, 100 + (y % 3) * 7, 3)
    box(c, '#d7c69e', 555, 649, 373 * clamp(u - 2.6), 28)
  } else {
    const fall = clamp(t - cut.ribbon - 1.6)
    for (const side of [-1, 1]) at(c, 540 + side * 331, 393, 1, -side * fall * 0.54, () => box(c, red, 0, 0, -side * 331, 23))
    box(c, orange, 463, 462, 155, 42)
    for (const side of [-1, 1])
      at(c, 541, 401, 1, side * (0.6 - 0.54 * clamp((t - cut.ribbon - 1.1) * 2)), () => {
        oval(c, brown, 0, 55, 18, 23)
        oval(c, paper, 0, 55, 9, 13)
        box(c, '#81929b', -6, -81, 12, 121)
      })
  }
  for (let i = 0; i < 10; i++) {
    const x = 126 + i * 114,
      y = 627 + (i % 2) * 37
    person(c, x, y, 164, { hat: boom ? 'none' : 'hat', tilt: -boom * 0.21 })
    if (boom)
      at(c, x - boom * (50 + i * 29), y - 162 - boom * (337 + (i % 3) * 110), 0.84, boom * i, () => {
        box(c, brown, -24, -24, 48, 29)
        box(c, brown, -39, 0, 78, 6)
      })
    if (i < 3) at(c, x + 20, y - 109, 0.76, 0, () => shape(c, gold, 'M0 0H63L98 -31V40L63 9H0Z'))
  }
}
function draw(c, t) {
  if (t < cut.pump) return card(c, ...title, t)
  if (t < cut.view) {
    const steps = [cut.pump, cut.rail, cut.tanks, cut.basin, cut.portals, cut.view]
    const i = steps.findIndex(s => s > t) - 1
    const p = clamp(((t - steps[i]) / (steps[i + 1] - steps[i])) * 1.39)
    box(c, '#bda578', -6, 500, 1292, 230)
    at(c, 640, 500, [2.13, 1.13, 1.14, 2.1, 1.2][i], 0, () => [pump, rail, tanks, basin, portals][i](c, p))
  } else if (t < cut.lift) works(c, { t, stage: 5 })
  else if (t < cut.sign) lift(c, t)
  else if (t < cut.start) sign(c, t)
  else if (t < cut.listen) button(c, t)
  else if (t < cut.gauge) listen(c, t)
  else if (t < cut.cargo) start(c, t)
  else if (t < cut.opening) refine(c, t)
  else if (t < cut.plan) ceremony(c, t)
  else if (t < cut.drip) {
    box(c, brown, -6, -6, 1292, 732)
    const p = clamp((t - cut.plan) * 0.58)
    box(c, blue, 109, 91, 1062 * p, 539)
    for (let i = 0; i < 13 * p; i++) box(c, '#96b9d1', 166 + 76 * i, 102, 3, 497)
    for (let i = 0; i < 6; i++) box(c, '#96b9d1', 131, 144 + 78 * i, 998 * p, 3)
    at(c, 278, 481, 0.97, 0, () => blueprint(c, 1))
    box(c, paper, 109 + 1062 * p, 68, 57, 585)
  } else if (t < cut.book) {
    box(c, '#bda578', -5, 436, 1290, 300)
    at(c, 400, 436, 1.6, 0, () => pump(c))
    box(c, blue, 745, 371, 209, 246)
    for (const y of [378, 461, 557, 610]) box(c, brown, 738, y, 223, 10)
    oval(c, brown, 850, 375, 107, 21)
    box(c, '#839496', 838, 165, 453, 61)
    oval(c, oil, 856, 222 + 151 * ((t - cut.drip) % 1) ** 2, 11, 17)
  } else if (t < cut.end) {
    const u = t - cut.book
    if (u < 0.75) book(c, [], 2, clamp(u * 2))
    else {
      const pair = Math.min(4, Math.floor((u - 0.75) / 2.24))
      at(c, 640, 360, 2.14, 0.027, () => {
        c.translate(-883, -153)
        book(c, ledger.slice(2 * pair, 2 * pair + 2), 2)
      })
    }
  } else card(c, ...close, t - cut.end)
  for (const [a, b, s] of captions) if (t >= beat(a) && t < beat(b)) caption(c, [s])
}
export async function init(size) {
  return { ...(await rostrum(size, Object.values(cut), draw)), audio: song => sound(song, offset, duration, { level: 0.52, stamp: cut.fire + 1.55 }) }
}

// Follow one cargo from the quay to the two products. The plant symbol stands for the entire refinery.
function refine(c, t) {
  const u = t - cut.cargo
  box(c, '#649aab', -8, 426, 464, 61)
  box(c, brown, 456, 366, 45, 121)
  tanker(c, 227 - 137 * (1 - clamp(u)) ** 2, 426, 0.93)
  type(c, cargo[0], 238, 207, 44, blue, true)
  const filled = clamp((u - 0.92) / 1.32)
  box(c, oil, 385, 335, 193 * filled, 12)
  if (filled === 1) shape(c, oil, 'M561 321L590 341L561 361Z')
  for (let i = 0; i < 3; i++) at(c, 617 + i * 63, 488, 0.72, 0, () => column(c, [391, 495, 301][i]))
  box(c, blue, 574, 455, 214, 44)
  type(c, 'NÄSTE', 681, 479, 32, paper, true)
  for (const [i, y, color] of [
    [1, 206, orange],
    [2, 419, blue],
  ]) {
    const p = clamp((u - 1.6 - i * 0.8) * 1.45)
    if (!p) continue
    box(c, color, 782, y, 188 * p, 12)
    if (p === 1) {
      at(c, 954, y + 6, 1, 0, () => shape(c, color, 'M0 -21L31 0L0 21Z'))
      box(c, color, 1004, y - 42, 181, 96)
      oval(c, color, 1094, y - 42, 91, 20)
      oval(c, color, 1094, y + 54, 91, 20)
      type(c, cargo[i], 1094, y + 9, 37, paper, true, 158)
    }
  }
}
