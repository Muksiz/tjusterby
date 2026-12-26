// The 1964–66 layers of the panorama. Elevations and loads after oilforest.js, the six cones after refineryplan.js.
import { at, blue, box, brown, clamp, gold, orange, oval, paper, shape, type } from './print.js'
import { lorry } from './props.js'
import { view } from './site.js'
const metal = '#98acaf',
  dark = '#415973',
  light = '#e1ddc2'

export function pump(c, p = 1) {
  box(c, dark, -168, -9, 336, 9)
  for (let i = 0; i < 8; i++) {
    if (i + 1 > p * 11) break
    for (let j = 0; j < 10; j++) box(c, (i + j) % 3 ? '#ae5132' : '#c56339', -160 + j * 32, -24 - i * 15, 31, 14)
  }
  if (p < 0.74) return
  box(c, blue, -106, -85, 56, 77)
  oval(c, gold, -60, -49, 3)
  box(c, light, 29, -85, 56, 47)
  for (let i = 0; i < 3; i++) box(c, dark, 32 + i * 17, -82, 15, 41)
  if (p > 0.83) {
    box(c, blue, -145, -120, 134, 29)
    type(c, 'PUMPHUS 3', -78, -104, 21, paper)
  }
  if (p > 0.94) at(c, 0, -410 * (1 - p), 1, 0, () => shape(c, blue, 'M-180 -129L0 -176L180 -129V-124H-180Z'))
}
export function rail(c, p = 1) {
  for (let j = 0; j < 40 * p; j++) box(c, brown, -474 + 24 * j, -8, 13, 16)
  box(c, dark, -476, -12, 955 * clamp(p * 2), 6)
  at(c, -1130 * (1 - clamp(p * 1.6 - 0.42)) ** 2, 0, 1, 0, () => {
    for (const x of [-302, 0, 302]) {
      for (const wheel of [-99, -56, 56, 99]) {
        oval(c, dark, x + wheel, -24, 14)
        oval(c, metal, x + wheel, -24, 6)
      }
      box(c, brown, x - 152, -43, 304, 10)
      if (x > 0) {
        for (let i = 0; i < 4; i++) box(c, i % 2 ? dark : metal, x - 130, -61 - 13 * i, 260, 13)
        box(c, orange, x - 138, -76, 276, 34)
        for (const a of [-110, 110]) box(c, brown, x + a, -104, 7, 60)
      } else {
        box(c, dark, x - 12, -132, 24, 17)
        for (const a of [-98, 98]) oval(c, metal, x + a, -83, 40)
        box(c, metal, x - 98, -123, 196, 80)
        type(c, 'NÄSTE', x - 40, -79, 27, blue, true)
        for (const a of [42, 60]) box(c, dark, x + a, -129, 4, 86)
        for (let i = 0; i < 6; i++) box(c, dark, x + 43, -123 + 14 * i, 19, 3)
      }
    }
  })
}
export function tanks(c, p = 1) {
  for (let i = 0; i < 6; i++)
    at(c, 151 * i - 378, 0, 1, 0, () => {
      const n = Math.floor(clamp((p * 10 - i) / 5) * 5)
      for (let j = 0; j < n; j++) {
        box(c, j === 3 ? blue : metal, -61, -26 * (j + 1), 122, 25)
        box(c, '#fff4', -48, -26 * (j + 1), 14, 25)
      }
      if (n === 5) {
        shape(c, dark, 'M-65 -130L0 -150L65 -130Z')
        type(c, 'T–0' + (i + 1), 0, -89, 19, paper)
      }
    })
}
export function basin(c, p = 1) {
  shape(c, dark, 'M-173 -102H173L225 -12V0H-225V-12Z')
  shape(c, metal, 'M-173 -102H173L225 -12H-225Z')
  at(c, 0, -57, clamp(p * 2), 0, () => {
    shape(c, '#4289ad', 'M-162 -36H162L208 36H-208Z')
    for (let i = 0; i < 5; i++) box(c, light, -152 + 60 * i, 13 * Math.sin(i + p * 9), 38, 3)
  })
}
export function portals(c, p = 1) {
  for (let i = 0; i < 8; i++)
    if (p * 12 >= i) {
      const x = -390 + i * 110
      box(c, dark, x, -105, 9, 105)
      box(c, dark, x + 24, -118, 9, 103)
      box(c, dark, x - 7, -114, 47, 10)
    }
  for (let i = 0; i < 4; i++) box(c, i % 2 ? orange : metal, -420, -126 - i * 12, 854 * clamp((p * 12 - 7 - i) / 2), 10)
}
export function column(c, h = 440) {
  box(c, metal, -24, -h, 48, h)
  oval(c, metal, 0, -h, 24, 13)
  box(c, light, -21, -h, 8, h)
  for (let y = -h; y < -15; y += 54) {
    box(c, dark, -27, y, 54, 6)
    box(c, orange, 25, y, 6, 54)
    box(c, orange, 42, y, 6, 54)
    for (let j = 0; j < 5; j++) box(c, dark, 30, y + j * 11, 14, 3)
  }
  box(c, blue, -45, -h + 6, 97, 9)
}
export function flare(c, fire = 0) {
  for (let i = 0; i < 10; i++)
    at(c, 0, -i * 35, 1, 0, () => {
      shape(c, dark, 'M-21 0V-35H-17V0ZM17 0V-35H21V0ZM-20 0L17 -35H21L-15 0Z')
      box(c, dark, -28, -35, 56, 5)
    })
  box(c, orange, -6, -380, 12, 380)
  if (fire)
    at(c, 0, -380, fire, 0, () => {
      shape(c, orange, 'M0 0Q-43 -17 -19 -72L-12 -42L12 -119Q7 -73 27 -47Q39 -15 0 0')
      oval(c, gold, 2, -27, 13, 26)
    })
}
export function works(c, { year = 1966, t = 0, stage = 7, dusk = 0, lamps = 0, fire = 0 } = {}) {
  view(c, {
    year,
    t: t + 13,
    layers: [
      {
        from: 1964,
        draw() {
          box(c, '#ba9c6e', -5, 330, 1290, 430)
          box(c, light, -5, 472, 1290, 35)
          const put = (n, x, y, k, draw) => {
            if (stage > n) at(c, x, y, k, 0, () => draw(c, clamp(stage - n)))
          }
          if (stage >= 5) {
            for (const x of [225, 307, 374]) at(c, x, 363, 0.42, 0, () => column(c, x === 307 ? 495 : 288))
            at(c, 1069, 411, 0.65, 0, () => flare(c, fire))
          }
          put(2, 702, 392, 0.67, tanks)
          put(4, 624, 466, 0.98, portals)
          put(3, 908, 566, 0.73, basin)
          put(0, 746, 606, 0.77, pump)
          put(1, 337, 591, 0.49, rail)
          if (stage >= 6) {
            at(c, 546, 564, 0.82, 0, () => column(c))
            lorry(c, 262, 499, 0.47)
          }
          if (dusk) box(c, 'rgba(9,24,59,' + 0.78 * dusk + ')', -5, -5, 1290, 730)
          for (let j = 0; j < lamps * 6; j++)
            for (let i = 0; i < 9; i++) {
              const x = [210, 430, 310, 511, 650, 902][j] + i * 32
              const y = [328, 380, 449, 479, 543, 500][j]
              oval(c, '#ffb93944', x, y, 13)
              oval(c, '#fff6b8', x, y, 4)
            }
        },
      },
    ],
  })
}
