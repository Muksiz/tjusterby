// Fixed gallery composition for films 1, 2 and 5. Industrial layers draw between the fields and foreground.
import { at, box, clamp, gold, orange, oval, paper, random, red, shape, brown } from './print.js'

// Metres from oilforest.js, independent of the exaggerated spacing of the illustrated panorama.
export const site = {
  gallery: [-192, 63, 413],
  pump: [-82, 422],
  column: [-133, 431],
  basin: [-34, 424],
  wagons: [
    [-201, 420],
    [-187, 420],
    [-174.5, 420],
  ],
  lorry: [-172, 389],
  portals: [
    [-140, 398],
    [-131, 396.5],
    [-121, 396],
    [-111, 394.6],
    [-101, 395.4],
    [-91, 397.4],
    [-80, 398],
    [-69, 396.6],
  ],
}
const greens = ['#9ca875', '#798f62', '#50765a', '#305e52', '#204a45', '#153d39']
function fir(c, x, y, h, ink, lean = 0) {
  at(c, x, y, h / 100, lean, () => {
    box(c, brown, -2, -23, 4, 23)
    shape(c, ink, 'M0 -100L15 -61H8L23 -36H14L31 -9H-31L-14 -36H-23L-8 -61H-15Z')
    shape(c, '#f8cb572a', 'M0 -100V-9H-31L-14 -36H-23L-8 -61H-15Z')
  })
}
export function spruce(c, x, y, h, ribbon = true) {
  fir(c, x, y, h, greens[4])
  if (ribbon)
    at(c, x, y - h * 0.39, Math.max(0.35, h / 125), 0, () => {
      shape(c, red, 'M-23 -5L18 -2Q34 -14 57 -8L48 -2L56 4Q36 -1 20 7L42 20L30 19L27 25L14 6L-23 3Z')
      oval(c, '#ed4c2b', 16, 1, 6)
    })
}
function shore(c, t) {
  oval(c, orange, 999, 173, 111)
  for (let i = 0; i < 3; i++) {
    const x = 820 + 155 * i + t * 4
    box(c, paper, x, 147 + i * 18, 133, 6)
  }
  for (let i = 0; i < 5; i++) {
    const x = 655 + 41 * t + i * 34,
      y = 134 + Math.abs(i - 2) * 15 - t * 4
    at(c, x, y, i === 2 ? 1 : 0.73, 0, () => {
      const dy = Math.round(9 * Math.cos(t * 7 + i))
      shape(c, brown, `M0 5Q-6 ${dy} -18 ${dy}Q-7 ${dy - 5} 0 -1Q7 ${dy - 5} 18 ${dy}Q6 ${dy} 0 5`)
    })
  }
  box(c, '#649aab', -8, 207, 1300, 255)
  const rnd = random(13)
  for (let i = 0; i < 70; i++) box(c, i % 4 ? '#a1bcc0' : paper, 650 + rnd() * 640, 212 + rnd() * 115, 10 + rnd() * 76, 2)
  shape(c, greens[1], 'M-8 165Q230 135 536 191L878 209L545 224L955 255L-8 325Z')
  shape(c, greens[2], 'M1290 224L1145 219L1077 230L1290 239Z')
  shape(c, gold, 'M-8 216L373 210L734 248L275 371H-8Z')
  shape(c, '#f0c967', 'M-8 231L310 213L101 322H-8ZM369 214L495 225L254 339L119 327Z')
  // Manor, two wings and the avenue.
  box(c, paper, 238, 199, 97, 32)
  shape(c, brown, 'M225 201L247 180H326L347 201Z')
  box(c, brown, 307, 171, 8, 15)
  for (let i = 0; i < 7; i++) box(c, brown, 246 + 12 * i, 207, 6, i === 3 ? 24 : 11)
  for (const x of [165, 361]) {
    box(c, '#a24e2c', x, 216, 49, 21)
    shape(c, brown, `M${x - 6} 216l11 -14h39l11 14Z`)
  }
  for (let i = 0; i < 8; i++) for (const side of [-1, 1]) oval(c, greens[3], 287 + i * 17 + side * (17 + 3 * i), 239 + i * 8, 6 + i, 9 + i)
  shape(c, greens[1], 'M-8 256Q270 355 610 283T1030 307L1290 265V730H-8Z')
}
export function view(c, { year = 1963, t = 0, cleared = year > 1963 ? 1 : 0, ribbon = year > 1963, layers = [] } = {}) {
  shore(c, t)
  const rnd = random(1963)
  for (let row = 0; row < 10; row++) {
    const y = 320 + row * 28 + row * row * 2.7
    const h = 48 + row * 12 + row * row * 1.7
    for (let x = -90; x < 1390; x += h * (0.21 + 0.21 * rnd())) {
      const height = h * (0.55 + rnd() * 0.62),
        ink = greens[Math.min(5, 1 + Math.floor(row * 0.41 + rnd() * 1.55))]
      const base = y + Math.sin(x * 0.009 + row * 0.7) * 22 + rnd() * 16
      const fall = clamp(cleared * 10 - row)
      if (fall < 1) fir(c, x, base, height, ink, fall * 1.5)
    }
  }
  for (const { from, draw } of layers) if (year >= from) draw(c, year, t)
  if (ribbon) spruce(c, 612, 634, Math.min(240, 36 + (year - 1963) * 4))
  for (const x of [12, 104, 1215, 1290]) fir(c, x, 791, 320 + rnd() * 190, greens[5])
}
