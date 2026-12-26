// Cut-paper staff and the red site ledger, shared by the archive films.
import { blue, paper, gold, brown, red, box, shape, oval, at, random, clamp } from './print.js'

export function person(c, x, y, h, { hat = 'helmet', tilt = 0, arm = 0, coat = blue } = {}) {
  at(c, x, y, h / 200, tilt, () => {
    shape(c, coat, 'M-28 -121Q-28 -141 0 -141T28 -121L24 0H5L0 -66L-5 0H-24Z')
    for (const side of [-1, 1])
      at(c, side * 27, -119, 1, side > 0 ? -arm : 0.12, () => {
        oval(c, brown, 0, 59, 9, 10)
        box(c, coat, -9, 0, 18, 55)
        oval(c, coat, 0, 0, 9)
      })
    oval(c, brown, 0, -169, 26)
    if (hat === 'helmet') {
      shape(c, gold, 'M-30 -172A30 30 0 0 1 30 -172H39V-165H-30Z')
      box(c, paper, -3, -199, 6, 25)
    } else if (hat === 'hat') shape(c, brown, 'M-40 -179H-24L-20 -205H20L24 -179H40V-172H-40Z')
  })
}

// Open from right to left. Use a different hand (slant, weight, baseline and spacing) for each entry.
export function book(c, lines, film, open = 1) {
  const turn = Math.cos(Math.PI * clamp(open)),
    rnd = random(film * 831)
  at(c, 640 - 239 * (1 + turn), 360, 1, -0.027, () => {
    box(c, brown, 8, -285, 496, 598)
    box(c, red, 0, -300, 490, 600)
    box(c, paper, 6, -290, 474, 580)
    for (let y = -221; y < 280; y += 49) box(c, '#a0b7bc', 6, y, 474, 1.8)
    box(c, '#d28476', 42, -290, 2, 580)
    c.save()
    c.transform(1, 0, -0.04 - 0.03 * (film % 5), 1, 0, 0)
    c.font = (film % 2 ? 400 : 700) + ' 39px Handfont, cursive'
    c.fillStyle = blue
    const scale = Math.min(1, ...lines.map(s => 385 / (c.measureText(s).width + s.length)))
    lines.forEach((s, i) => {
      let x = 57
      for (const ch of s) {
        at(c, x, -223 + i * 49 + rnd() * 3, scale, (rnd() - 0.5) * 0.09, () => c.fillText(ch, 0, 0))
        x += (c.measureText(ch).width + 1) * scale
      }
    })
    c.restore()
    at(c, 0, 0, 1, 0, () => {
      c.scale(turn, 1)
      box(c, red, 0, -300, 490, 600)
      if (turn < 0) {
        box(c, paper, 10, -290, 468, 580)
        for (let y = -221; y < 280; y += 49) box(c, '#a0b7bc', 10, y, 468, 1.8)
      } else {
        for (let i = 0; i < 490; i += 3) box(c, '#67231a25', i, -300, 1, 600)
        for (let i = -300; i < 300; i += 4) box(c, '#ffd3b318', 0, i, 490, 1)
        box(c, '#862a20', 20, -300, 6, 600)
        box(c, paper, 90, -193, 320, 142)
        for (const y of [-144, -101]) box(c, brown, 115, y, 270, 2)
      }
    })
  })
}

// A short-wheelbase tipper seen again at the foot of the column.
export function lorry(c, x, y, k, tip = 0) {
  at(c, x, y, k, 0, () => {
    box(c, brown, -125, -38, 244, 20)
    at(c, -119, -41, 1, -tip, () => {
      shape(c, gold, 'M0 0L-14 -64H156L164 -77H178L165 0Z')
      for (let i = 0; i < 5; i++) box(c, '#b67a23', 10 + 32 * i, -60, 7, 55)
    })
    shape(c, blue, 'M55 -36V-112H102L121 -63H135V-23H55Z')
    shape(c, paper, 'M65 -66V-102H96L109 -66Z')
    box(c, gold, 124, -48, 11, 13)
    for (const a of [-94, -40, 91]) {
      oval(c, brown, a, -22, 24)
      oval(c, paper, a, -22, 10)
    }
  })
}
