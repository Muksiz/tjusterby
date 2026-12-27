// The intro film's two title cards, as the trailer has them (cinematics/trailer/film.js): 94 BPM, cut on its bars at 24
// frames a second, 0.65 s smoothstep fades, gamma 2.2. No DOM, no three.js (tests/film.test.js)
const BEAT = 60 / 94, FPS = 24
const bar = n => Math.round((1.06 + n * 4 * BEAT) * FPS) / FPS
export const TITLE_CARDS = ['Gupi Games Presents', 'Tjusterby Tycoon']
export const TITLE_ENDS = [bar(1), bar(3)] // [3.625, 8.7083...]
const BLACK_HOLD = .85 // a beat of black after the second card
export const TITLE_TOTAL = TITLE_ENDS[1] + BLACK_HOLD

const ease = (x, a, b) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u) }

// the card at t seconds from the start of the titles: { active, index, text, opacity }
export function titleFrame(t) {
  if (t < 0) return { active: true, index: 0, text: TITLE_CARDS[0], opacity: 0 }
  if (t >= TITLE_ENDS[1]) return { active: t < TITLE_TOTAL, index: 1, text: '', opacity: 0 }
  const index = t < TITLE_ENDS[0] ? 0 : 1, start = index ? TITLE_ENDS[0] : 0
  return { active: true, index, text: TITLE_CARDS[index], opacity: ease(Math.min(t - start, TITLE_ENDS[index] - t), 0, .65) ** 2.2 }
}
