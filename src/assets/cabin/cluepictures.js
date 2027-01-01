// The pictures of the cabin's puzzles that are drawn twice: small on the cabin's printed sheet (art.js), and large on the papers
// the player reads (story/cabinpapers.js). g: a canvas's 2d context. No DOM of its own.
import { BEDS } from '../../world/cabin/cabinclues.js'

const INK = '#2a2018', TAU = Math.PI * 2
const path = (g, fill, line, f) => { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill() } if (line) { g.strokeStyle = line; g.stroke() } }

// a vegetable (cabinclues.js BEDS) round (x, y), s wide
const CROP = {
  kal(g) {
    for (const [x, r, c] of [[-.24, .3, '#6f9a5a'], [.24, .3, '#6f9a5a'], [0, .38, '#a8c486']]) path(g, c, INK, () => g.arc(x, .04, r, 0, TAU))
    for (const a of [-.9, -.3, .3, .9]) path(g, null, '#5a7f48', () => { g.moveTo(0, .36); g.quadraticCurveTo(a * .2, .05, a * .3, -.22) })
  },
  gronkal(g) {
    for (const a of [-.75, .75, -.35, .35, 0]) { g.save(); g.rotate(a); path(g, '#3f6a48', INK, () => { g.moveTo(0, .42); for (let i = 0; i <= 10; i++) { const k = i / 10; g.lineTo(-.06 - Math.sin(k * 3) * .1 - (i % 2) * .05, .2 - k * .62) } for (let i = 10; i >= 0; i--) { const k = i / 10; g.lineTo(.06 + Math.sin(k * 3) * .1 + (i % 2) * .05, .2 - k * .62) } g.closePath() }); path(g, null, '#b8cfa0', () => { g.moveTo(0, .4); g.lineTo(0, -.34) }); g.restore() }
  },
  pumpa(g) {
    for (const [x, w] of [[-.28, .17], [.28, .17], [-.14, .2], [.14, .2], [0, .17]]) path(g, '#e08a2a', INK, () => g.ellipse(x, .08, w, .32, 0, 0, TAU))
    path(g, '#5a7a38', INK, () => { g.moveTo(-.05, -.22); g.lineTo(-.02, -.42); g.lineTo(.1, -.44); g.lineTo(.05, -.22); g.closePath() })
  },
  purjo(g) {
    for (const a of [-.5, .5, -.2, .2]) path(g, '#4f8a5a', INK, () => { g.moveTo(-.06, -.02); g.quadraticCurveTo(a * .4, -.3, a, -.46); g.quadraticCurveTo(a * .6, -.2, .06, -.02); g.closePath() })
    path(g, '#f0f0dc', INK, () => { g.moveTo(-.075, -.04); g.lineTo(-.07, .36); g.lineTo(.07, .36); g.lineTo(.075, -.04); g.closePath() })
    for (const x of [-.06, -.02, .02, .06]) path(g, null, INK, () => { g.moveTo(x, .36); g.lineTo(x * 1.6, .46) })
  },
  bona(g) {
    for (const [x, a] of [[-.17, -.35], [.15, .3]]) { g.save(); g.translate(x, .02); g.rotate(a); path(g, '#7aa04a', INK, () => { g.moveTo(0, -.42); g.quadraticCurveTo(.2, 0, 0, .44); g.quadraticCurveTo(-.06, 0, 0, -.42) }); for (const y of [-.18, 0, .18]) path(g, '#a8c870', null, () => g.arc(.045, y, .05, 0, TAU)); g.restore() }
  },
}
export function drawCrop(g, crop, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = .022; g.lineJoin = g.lineCap = 'round'; CROP[crop](g); g.restore() }
export const cropLabel = n => (g, w, h) => { g.fillStyle = '#f2ead6'; g.fillRect(0, 0, w, h); drawCrop(g, BEDS[n], w / 2, h / 2, Math.min(w, h) * .86) }

function flame(g, x, y, s) { for (const [k, c] of [[1, '#d8622a'], [.55, '#f2c04a']]) path(g, c, null, () => { g.moveTo(x, y); g.bezierCurveTo(x - s * .5 * k, y - s * .3 * k, x - s * .2 * k, y - s * .6 * k, x, y - s * k); g.bezierCurveTo(x + s * .25 * k, y - s * .6 * k, x + s * .5 * k, y - s * .3 * k, x, y) }) }
export { flame as drawFlame }
function smoker(g, x, y, s) {
  path(g, '#8f9698', INK, () => g.rect(x, y - s * .55, s * .42, s * .55)); path(g, '#8f9698', INK, () => { g.moveTo(x, y - s * .55); g.lineTo(x + s * .42, y - s * .55); g.lineTo(x + s * .56, y - s * .95); g.lineTo(x + s * .42, y - s * .98); g.closePath() })
  path(g, '#8a4a2c', INK, () => { g.moveTo(x - s * .04, y); g.lineTo(x - s * .34, y - s * .06); g.lineTo(x - s * .28, y - s * .56); g.lineTo(x - s * .04, y - s * .5); g.closePath() })
}
function bee(g, x, y, s, cross) {
  for (const a of [-.5, .5]) path(g, 'rgba(255,255,255,.9)', INK, () => g.ellipse(x + a * s * .2, y - s * .34, s * .16, s * .28, a, 0, TAU))
  path(g, '#e0a92c', INK, () => g.ellipse(x, y, s * .44, s * .26, 0, 0, TAU)); for (const k of [-.12, .1]) path(g, null, INK, () => { g.moveTo(x + k * s, y - s * .24); g.lineTo(x + k * s, y + s * .24) })
  path(g, null, INK, () => { const e = x + s * .32; if (cross) { g.moveTo(e - s * .08, y - s * .14); g.lineTo(e + s * .06, y - s * .06) } else g.arc(e, y - s * .04, s * .05, 0, Math.PI) })
}
// the sign by the hives: a smoker at a fire, then at a cross bee, then a bee asleep
export function drawHiveSign(g, w, h) {
  g.fillStyle = '#e9d9b4'; g.fillRect(0, 0, w, h); g.lineWidth = h * .014; g.lineJoin = g.lineCap = 'round'
  const c = w / 3, y = h * .72, s = Math.min(c * .5, h * .42)
  for (const k of [1, 2]) path(g, null, INK, () => { const x = c * k; g.moveTo(x - s * .16, h * .5); g.lineTo(x + s * .12, h * .5); g.moveTo(x, h * .44); g.lineTo(x + s * .12, h * .5); g.lineTo(x, h * .56) })
  smoker(g, c * .34, y, s); for (const x of [.3, .52, .74]) flame(g, c * x, y + s * .5, s * .42)
  smoker(g, c * 1.3, y, s); for (let i = 0; i < 4; i++) path(g, null, '#8a8478', () => g.arc(c * 1.66 + i * s * .1, y - s * (.95 + i * .13), s * (.06 + i * .025), 0, TAU)); bee(g, c * 1.76, h * .2, s * .6, true)
  bee(g, c * 2.5, h * .56, s, false)
}
