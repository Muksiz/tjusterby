// From the gallery to a parcel on the map. The soundtrack and cards use the same cut list.
import {
  gold,
  orange,
  red,
  shape,
  at,
  blue,
  box,
  brown,
  caption,
  card,
  clamp,
  oval,
  paper,
  rostrum,
  stamp,
  type,
} from '../arkivet-lib/print.js'
import { person, book, lorry } from '../arkivet-lib/props.js'
import { spruce, view } from '../arkivet-lib/site.js'
import { cuts, falls, speech, depth, close, duration, forest, map, impact, lines, offset, ledger } from './plan.js'
import { tanker } from '../arkivet-lib/harbour.js'
import { sound } from '../arkivet-lib/sound.js'

function hare(c, alert) {
  at(c, 1010, 553, 1.44, 0, () => {
    oval(c, paper, 30, -15, 11)
    oval(c, brown, 0, -20, 35, 22, -0.3)
    oval(c, brown, -24, -4, 23, 5)
    at(c, -30, -24, 1, alert ? 0.52 : 0, () => {
      oval(c, brown, -10, -3, 19, 15)
      for (const a of alert ? [-1.85, -1.34] : [-0.64, -0.33]) {
        oval(c, brown, -5 + 22 * Math.cos(a), -9 + 22 * Math.sin(a), 26, 5, a)
      }
      oval(c, paper, -16, -7, 3)
    })
  })
}
function opening(c, t) {
  if (t < forest) return card(c, lines[0][2], lines[0][3], t)
  view(c, { t: Math.min(t, map) - forest })
  if (t < map) return type(c, lines[1][2], 354, 103, 63, blue, true, 580)
  box(c, '#f1e6c8a9', -6, -6, 1292, 732)
  for (let i = 0; i < 13; i++) {
    box(c, '#25476750', i * 112, 0, 2, 730)
    box(c, '#25476750', 0, i * 112, 1290, 2)
  }
  c.save()
  c.setLineDash([17, 8])
  c.strokeStyle = blue
  c.lineWidth = 4
  c.stroke(new Path2D('M128 529L202 249L695 150L1105 262L1176 541L620 570Z'))
  c.restore()
  const shadow = clamp((t - impact + 1) * 1.5)
  if (t < impact) at(c, 663, 352, shadow, -0.145, () => box(c, '#4a2f2055', -505, -100, 1010, 200))
  hare(c, t >= impact - 0.58)
  stamp(c, lines[3][2], t - impact + 0.16)
  caption(c, [lines[2][2]])
}
export async function init(size) {
  if (new URLSearchParams(location.search).has('kit')) return rostrum(size, [], proof)
  return {
    ...(await rostrum(size, Object.values(cuts), draw)),
    audio: song =>
      sound(song, offset, duration, {
        stamp: impact,
        calls: [
          [2.83, 2650],
          [3.01, 2650],
          [3.24, 2650],
          [4.83, 3300],
          [5.08, 3300],
          [5.18, 3300],
        ],
      }),
  }
}

// --q kit --still 0,1,2 shows the cast, cover and paper without inserting them in the opening.
function proof(c, t) {
  if (t < 1) {
    box(c, '#9ca875', -6, 520, 1292, 210)
    person(c, 310, 526, 335, { hat: 'hat', coat: brown })
    person(c, 519, 526, 330, { arm: 1.04 })
    spruce(c, 715, 526, 120)
    spruce(c, 969, 526, 351)
  } else book(c, ledger, 1, t - 1)
}

function survey(c, t) {
  box(c, '#97a46b', -5, 476, 1290, 250)
  const reach = clamp((t - 11) * 0.65)
  for (const x of [195, 1070]) {
    person(c, x, 505, 246, { arm: 1.55, coat: x === 195 ? blue : brown })
    for (let i = 0; i < 14; i++) box(c, i % 2 ? red : paper, x + 112, 503 - 27 * i, 14, 27)
  }
  person(c, 340 + 105 * reach, 518, 276, { tilt: 0.72 * clamp(t - 12.5), arm: 1.1 })
  spruce(c, 650, 519, 139, t >= 14)
  c.save()
  c.setLineDash([12, 10])
  c.lineWidth = 5
  c.strokeStyle = blue
  c.beginPath()
  c.rect(57, 78, 1160, Math.max(0, 456 * clamp((t - 14.33) * 0.65)))
  c.clip()
  c.stroke(
    new Path2D(
      'M140 429V237H476V429 M120 237L308 163L501 237 M754 437V109Q797 66 840 109V437 M733 176H860M733 297H860 M895 435V235Q1005 170 1115 235V435 M895 235Q1005 300 1115 235',
    ),
  )
  c.restore()
}
function channel(c, t) {
  const u = t - cuts.channel
  box(c, '#6398ac', -5, 351, 1290, 385)
  oval(c, gold, 1006, 179, 93)
  shape(c, '#618363', 'M-5 352V252L121 236L324 327L473 352ZM830 352L1157 290L1290 310V352Z')
  tanker(c, 197 + 85 * u, 362 + 3 * Math.sin(u * 2), 1.36)
  for (let i = 0; i < 8; i++) {
    const x = 136 + 144 * i,
      y = 464 + (i % 2) * 62
    const rise = clamp((u - 2.8 - i * 0.41) * 3)
    if (!rise) continue
    at(c, x, y, rise, 0, () => {
      shape(c, red, 'M-32 0L-16 -57H16L32 0Z')
      box(c, brown, -4, -101, 8, 45)
      oval(c, red, 0, -103, 11)
      type(c, String(i + 1), 0, -24, 31, paper)
      box(c, paper, -42, 5, 84, 3)
    })
  }
}
function rope(c, t) {
  const u = t - cuts.rope
  const tug = t >= 28 && t < 30 ? Math.max(0, Math.sin((t - 28) * 3 * Math.PI)) : 0
  box(c, '#6398ac', -5, 368, 1290, 362)
  box(c, '#457488', -5, 498, 1290, 232)
  for (let i = 0; i < 9; i++) box(c, paper, 33 + 146 * i + 9 * Math.sin(u * 2 + i), 386 + 13 * (i % 2), 56, 4)
  at(c, 435, 373 + tug * 23, 1, 0.04 * tug, () => {
    person(c, -117, -64, 205, { hat: 'hat', coat: brown })
    person(c, 49, -64, 211, { arm: 1.55 - tug * 0.32 })
    shape(c, blue, 'M-243 -73H257L204 0H-191Z')
    box(c, orange, -243, -80, 500, 11)
    type(c, depth[0], -12, -36, 38, paper)
    at(c, 164, -174, 1, Math.min(3.55, u) * 7 + tug * 0.74, () => {
      oval(c, orange, 0, 0, 69)
      oval(c, paper, 0, 0, 54)
      for (let i = 0; i < 3; i++) at(c, 0, 0, 1, (i * Math.PI) / 3, () => box(c, orange, -6, -58, 12, 116))
      oval(c, brown, 0, 0, 15)
    })
    box(c, brown, 229, -179, 109, 7)
  })
  const len = clamp(u / 2.2) * 568
  box(c, brown, 765, 194 + tug * 23, 8, len)
  for (let j = 0; j < 10; j++) {
    const y = (len + 60 * j) % 600
    if (y < len) box(c, paper, 758, 194 + y + tug * 23, 22, 10)
  }
  oval(c, brown, 769, 194 + len, 13, 22)
  type(c, depth[1], 1001, 144, 36, blue)
  type(c, u < 3.55 ? String(Math.floor(6 * u)) + ' m' : '—', 1001, 217, 72, brown, true, 336)
  if (u > 6.85)
    at(c, 998, 316, 1, -0.12, () => {
      box(c, red, -151, -36, 302, 72)
      type(c, depth[2], 0, 0, 42, paper)
    })
}
function clearing(c, t) {
  let cleared = 0
  for (const f of falls) cleared += clamp((t - f) * 3) / 10
  view(c, {
    cleared: Math.min(1, cleared + 1e-8),
    t: t - 27,
    layers: [
      {
        from: 1963,
        draw() {
          if (t < 39) return
          box(c, '#b88c57', -6, 348, 1300, 419)
          box(c, paper, -5, 474, 1290 * clamp(t - 39), 46)
          for (let i = 0; i < 4; i++) lorry(c, (t - 39) * 290 - 240 * i, 506, 0.72)
          at(c, 301, 423, 0.81, 0, () => {
            box(c, brown, -96, -27, 188, 30)
            box(c, gold, -78, -91, 132, 64)
            box(c, blue, -23, -127, 70, 65)
            at(c, 44, -58, 1, Math.sin(t * 4) * 0.33, () => shape(c, orange, 'M0 0L90 -129L169 -24H201L175 19H131L151 -16L91 -85L18 11Z'))
          })
          const blast = clamp((t - 40.5) * 0.8)
          c.globalAlpha = 1 - blast
          for (let i = 0; i < 15; i++)
            oval(c, i % 2 ? brown : gold, 851 + blast * 193 * Math.sin(i * 17), 404 - blast * (1 - blast) * (370 + i * 42), blast * 46)
          c.globalAlpha = 1
        },
      },
    ],
  })
  if (t > 39) spruce(c, 612, 634, 42)
}
function draw(c, t) {
  if (t < cuts.survey) return opening(c, t)
  if (t < cuts.channel) survey(c, t)
  else if (t < cuts.rope) channel(c, t)
  else if (t < cuts.clearing) rope(c, t)
  else if (t < cuts.foundation) clearing(c, t)
  else if (t < cuts.book) {
    box(c, '#b88c57', -6, 433, 1292, 300)
    const p = clamp((t - cuts.foundation) * 0.43)
    lorry(c, 834, 435, 2.1, p * 0.6)
    box(c, brown, 160, 509, 503, 68)
    box(c, '#959690', 160, 509, 503 * p, 53)
    if (p < 1) box(c, '#959690', 556, 350, 37, 175)
    spruce(c, 1124, 535, 157)
  } else if (t < cuts.end) book(c, ledger, 1, clamp((t - cuts.book) * 1.5))
  else card(c, ...close, t - cuts.end)
  for (const [a, b, s] of speech) if (t >= a && t < b) caption(c, [s])
}
