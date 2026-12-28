// The safety film's painted backdrops, industrial fittings and title borders. Drawn behind the action in work, people and tanks.
import { at, blue, box, brown, gold, orange, oval, paper, red, shape } from '../arkivet-lib/print.js'
import { PI, line, night, puff, sin, steel } from './cast.js'

// Two planes of cut paper. A little steam drifts seaward even when the foreground holds still.
export function works(c, t, y = 520, ink = night, opacity = .24) {
  c.save()
  c.translate(0, y)
  c.globalAlpha *= opacity
  for (const [x, h] of [[85, 252], [157, 170], [405, 102], [860, 191], [1154, 288], [1210, 213]]) {
    if (h > 230) for (let i = 0; i < 6; i++) {
      const u = (t * .25 + i / 6) % 1
      puff(c, x + u * 143, -h - u * 64 + 7 * sin(u * 7), 12 + u * 25, .48 * (1 - u), ink)
    }
    box(c, ink, x - 10, -h, 20, h)
    for (let j = 0; j < 3; j++) {
      const top = -h + j * 38 + 18
      box(c, ink, x - 21, top, 42, 6)
      for (const s of [-1, 1]) box(c, ink, x + s * 19 - 1, top - 13, 3, 14)
      box(c, ink, x - 20, top - 13, 40, 2)
    }
  }
  for (const [x, h, w] of [[-25, 82, 176], [235, 119, 142], [474, 75, 182], [740, 128, 99], [965, 85, 165], [1180, 120, 146]]) {
    box(c, ink, x, -h, w, h)
    oval(c, ink, x + w / 2, -h, w / 2, 14)
    box(c, ink, x + w / 2 - 8, -h - 23, 16, 11)
  }
  for (const dy of [0, 12]) line(c, ink, 7, -8, -50 + dy, 177, -50 + dy, 177, -89 + dy, 438, -89 + dy, 438, -45 + dy, 1290, -45 + dy)
  for (let x = 25; x < 1280; x += 74) box(c, ink, x, -50, 5, 50)
  c.restore()
}

export function rail(c, x, y, w, ink = night) {
  for (let i = 0; i <= w; i += 58) box(c, ink, x + i, y - 46, 5, 46)
  for (const dy of [24, 46]) box(c, ink, x, y - dy, w, 4)
  box(c, ink, x - 5, y - 7, w + 10, 9)
}

export function rivets(c, x, y, w, h) {
  for (const a of [x, x + w]) for (const b of h ? [y, y + h] : [y]) {
    oval(c, '#392c24a6', a, b, 5)
    line(c, '#f4e3b6aa', 2, a - 2, b + 2, a + 2, b - 2)
  }
}

export function valve(c, x, y, size, angle = 0) {
  at(c, x, y, size, angle, () => {
    oval(c, night, 0, 0, 27)
    for (let i = 0; i < 4; i++) at(c, 0, 0, 1, i * PI / 2, () => box(c, red, -5, -46, 10, 47))
    c.lineWidth = 10
    c.strokeStyle = red
    c.beginPath()
    c.arc(0, 0, 45, 0, 2 * PI)
    c.stroke()
    oval(c, brown, 0, 0, 14)
    oval(c, paper, 0, 0, 7)
  })
}

// A strip window gives the committee rooms the same view as the workshop.
export function windowPane(c, x, y, w, h, t) {
  box(c, '#55362227', x + 7, y + 9, w + 10, h + 14)
  box(c, brown, x - 7, y - 7, w + 14, h + 14)
  box(c, '#a4bec0', x, y, w, h)
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.translate(x, y)
  c.scale(.54, .54)
  works(c, t, h / .54 + 36, night, .37)
  c.restore()
  for (let i = 1; i < 3; i++) box(c, paper, x + i * w / 3 - 3, y, 6, h)
  for (const dy of [0, 13, 26]) box(c, '#88704e', x - 5, y + dy, w + 10, 8)
  box(c, '#8a5a35', x - 18, y + h, w + 36, 12)
}

export function panels(c) {
  box(c, '#96734224', -8, 320, 1296, 200)
  box(c, '#9d795377', -8, 320, 1296, 7)
  for (let x = 35; x < 1280; x += 92) box(c, '#8c60302d', x, 327, 3, 188)
  box(c, '#8c603061', -8, 506, 1296, 14)
}

export function dial(c, x, y, angle, k = 1) {
  at(c, x, y, k, 0, () => {
    oval(c, night, 0, 0, 40)
    oval(c, steel, 0, 0, 36)
    oval(c, paper, 0, 0, 32)
    for (let i = -4; i <= 4; i++) at(c, 0, 0, 1, i * .48, () => box(c, i > 2 ? red : brown, -1.5, -29, 3, 7))
    at(c, 0, 0, 1, angle, () => box(c, red, -2, -25, 4, 31))
    oval(c, brown, 0, 0, 5)
  })
}

export function surround(c, t) {
  // A pair of narrow printer's rules and a refinery cut out along the bottom of the card.
  for (const s of [-1, 1]) {
    box(c, blue, 640 + 602 * s - 2, 31, 4, 658)
    for (let i = 0; i < 2; i++) box(c, i ? orange : blue, 36, 360 + s * (327 - i * 10) - 2, 1208, 4)
    for (let i = 0; i < 3; i++) box(c, i === 1 ? gold : orange, 640 + s * (435 + i * 26) - 8, 510, 16, 5)
  }
  c.save()
  c.beginPath()
  c.rect(40, 48, 1200, 620)
  c.clip()
  c.translate(0, 667)
  c.scale(1, .61)
  works(c, t, 0, blue, .5)
  c.restore()
  shape(c, blue, 'M40 632L168 622L356 648L645 640L911 653L1240 626V669H40Z')
}
