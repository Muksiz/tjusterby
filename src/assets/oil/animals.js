// The refinery's animals in the story (story/sideworld.js): Bensa the cat, and the owls and the sea eagle. In metres, built
// with the refinery's own kit (world/oil/oilkit.js) so they take its light. Each a list of parts to hang on one another:
// the cat faces +x with her belly at y 0, a bird faces +z with its feet at the origin.
import { PAINT as C, createSite, paint } from '../../world/oil/oilkit.js'

const { sin, cos, PI } = Math
export const part = fn => { const s = createSite(); s.chunk('m'); fn(s); const c = s.chunks.get('m'); return [c.main, c.fine] }
const FUR = paint(0xc97a34, .08), STRIPE = paint(0x7a4018, .08), WHITE = paint(0xf2e8d8, .08), NOSE = paint(0xc46a64, .3), PUPIL = paint(0x0b0b0c, .9), LIGHT = paint(0xc8f07a, .9, { glow: .5 })
const egg = (s, x, y, z, a, b, p, axis = 'y', n = 10) => s.lathe(x, y, z, Array.from({ length: n + 1 }, (_, i) => { const t = i / n * PI - PI / 2; return [a * cos(t), b * sin(t)] }), p, { seg: 14, axis })

// pose: 'ligger' (paws under her) or 'springer'
export const catBody = pose => part(s => {
  const up = pose === 'ligger' ? .115 : .27
  egg(s, 0, up, 0, .105, .23, FUR, 'x', 14); egg(s, .13, up + .01, 0, .1, .11, FUR, 'x'); egg(s, .19, up - .02, 0, .062, .06, WHITE, 'x')
  for (let k = 0; k < 6; k++) { const x = -.15 + k * .055, r = .107 * Math.sqrt(Math.max(.1, 1 - (x / .25) ** 2)); for (let q = 0; q < 6; q++) { const a = .45 + q * .37, b = a + .37; s.bar(x, up + sin(a) * r, cos(a) * r, x, up + sin(b) * r, cos(b) * r, .02, STRIPE, { fine: true }) } }
  if (pose === 'ligger') { for (const e of [-1, 1]) { s.rbox(.2, .03, e * .05, .13, .055, .055, .025, WHITE, { n: 3 }); egg(s, -.1, .08, e * .08, .075, .1, FUR, 'x') } } else for (const [x, dx] of [[.17, .1], [.13, -.06], [-.15, .08], [-.19, -.1]]) for (const e of [x > .15 || x < -.17 ? -1 : 1]) { s.bar(x, up - .02, e * .055, x + dx * .6, .12, e * .055, .05, FUR); s.bar(x + dx * .6, .12, e * .055, x + dx, .01, e * .055, .036, WHITE) }
})
// (about its own middle, its neck behind it)
export const catHead = () => part(s => {
  egg(s, 0, 0, 0, .082, .085, FUR); egg(s, .055, -.025, 0, .042, .038, WHITE, 'x'); s.box(.092, -.018, 0, .012, .012, .018, NOSE)
  for (const e of [-1, 1]) {
    s.lathe(-.005, .055, e * .048, [[.034, 0], [.02, .035], [.002, .07]], FUR, { seg: 6 }); s.lathe(.006, .06, e * .048, [[.02, 0], [.002, .045]], NOSE, { seg: 5, fine: true })
    egg(s, .068, .016, e * .034, .017, .015, LIGHT); s.box(.0835, .005, e * .035, .004, .022, .007, PUPIL)
    for (let k = -1; k < 2; k++) s.bar(.075, -.025, e * .03, .07, -.022 + k * .018, e * .13, .0025, WHITE, { fine: true })
    s.bar(.03, .078, e * .016, .058, .056, e * .016, .01, STRIPE, { fine: true })
  }
})
// (from its root, back along -x)
export const catTail = () => part(s => { for (let k = 0; k < 7; k++) { const at = t => [-t * .3, .04 * sin(t * 3), t * t * .1]; s.bar(...at(k / 7), ...at((k + 1) / 7), .042 - k * .002, k % 2 ? STRIPE : FUR) } })
// a basket for the handlebars has her in it; a pike to give her
export const pike = () => part(s => { const G = paint(0x6f7c46, .6), P = paint(0xd8d4b0, .5); s.lathe(0, 0, 0, [[0, -.36], [.03, -.3], [.06, -.12], [.062, .06], [.035, .24], [.018, .28], [0, .29]], G, { seg: 10, axis: 'x' }); for (const e of [-1, 1]) { s.bar(.27, 0, 0, .36, e * .07, 0, .02, P); s.lathe(-.27, .018, e * .026, [[0, 0], [.009, .004], [0, .009]], C.black, { seg: 6 }) } for (let k = 0; k < 8; k++) s.box(-.2 + k * .055, .03, .045, .02, .012, .02, P, { fine: true }) })

// ----- birds -----
const LOOKS = {
  berguv: { k: 1.15, back: 0x7a5634, breast: 0xb98a52, disc: 0xa8784a, eye: 0xff8a1a, ears: 1 }, slaguggla: { k: 1, back: 0x8d8576, breast: 0xd8d0bd, disc: 0xcfc6b2, eye: 0x16120e, ears: 0 }, lappuggla: { k: 1.2, back: 0x6d6c69, breast: 0xa8a69f, disc: 0xb9b6ae, eye: 0xf4d23a, ears: 0, big: 1.25 },
  hornuggla: { k: .72, back: 0x74583a, breast: 0xc09a66, disc: 0xb98550, eye: 0xff9a2a, ears: 1.5 }, parluggla: { k: .5, back: 0x6a5140, breast: 0xe6dfd0, disc: 0xeae4d8, eye: 0xf6dc3a, ears: 0, big: 1.15 }, havsorn: { k: 1.25, back: 0x5b4430, breast: 0x6d5238, eagle: true },
}
export const birdSize = id => LOOKS[id].k * .62
export function birdParts(id) {
  const L = LOOKS[id], k = L.k, back = paint(L.back, .1), breast = paint(L.breast, .1), dark = paint(L.back, .05, {}), yellow = paint(0xe0b030, .5)
  dark.r *= .6; dark.g *= .6; dark.b *= .6
  const legs = s => { for (const e of [-1, 1]) { s.bar(e * .06 * k, .1 * k, .02, e * .06 * k, 0, .03, .035 * k, L.eagle ? yellow : breast); for (const t of [-.03, 0, .03]) s.bar(e * .06 * k, .012, .03, e * .06 * k + t * k, .008, .03 + .08 * k, .014 * k, L.eagle ? yellow : dark, { fine: true }) } }
  return {
    k, neck: .47 * k,
    body: part(s => {
      legs(s); s.lathe(0, .08 * k, 0, [[0, 0], [.1 * k, .03 * k], [.155 * k, .14 * k], [.15 * k, .28 * k], [.1 * k, .4 * k], [0, .44 * k]], back, { seg: 16 }); s.lathe(0, .08 * k, .03 * k, [[0, .02 * k], [.09 * k, .04 * k], [.137 * k, .15 * k], [.13 * k, .28 * k], [0, .39 * k]], breast, { seg: 16 })
      for (let j = 0; j < 5; j++) for (let i = -2; i <= 2; i++) { const a = (i + (j % 2) * .5) * .36, r = [.135, .16, .168, .165, .15][j] * k; s.bar(sin(a) * r, (.16 + j * .062) * k, cos(a) * r + .005, sin(a) * r * 1.01, (.13 + j * .062) * k, cos(a) * r + .008, .016 * k, dark, { fine: true }) }
      s.bar(0, .14 * k, -.12 * k, 0, -.06 * k, -.2 * k, .13 * k, L.eagle ? C.white : dark, { h: .03 * k })
    }),
    head: part(s => {
      if (L.eagle) { egg(s, 0, .06 * k, .03 * k, .085 * k, .1 * k, paint(0xcdbb98, .1), 'z'); s.lathe(0, .06 * k, .12 * k, [[.036 * k, 0], [.034 * k, .05 * k], [.018 * k, .085 * k], [0, .095 * k]], yellow, { seg: 8, axis: 'z' }); s.bar(0, .05 * k, .2 * k, 0, .015 * k, .205 * k, .016 * k, yellow); for (const e of [-1, 1]) { egg(s, e * .058 * k, .085 * k, .085 * k, .015 * k, .015 * k, yellow); egg(s, e * .066 * k, .085 * k, .092 * k, .008 * k, .008 * k, PUPIL) } return }
      const b = L.big ?? 1
      egg(s, 0, .06 * k, 0, .13 * k * b, .115 * k * b, back)
      for (const e of [-1, 1]) {
        s.lathe(e * .055 * k * b, .06 * k, .085 * k * b, [[.066 * k * b, 0], [.06 * k * b, .022 * k], [0, .026 * k]], paint(L.disc, .05), { seg: 16, axis: 'z' }); s.lathe(e * .05 * k * b, .072 * k, .106 * k * b, [[.027 * k, 0], [.024 * k, .012 * k], [0, .016 * k]], paint(L.eye, .9, { glow: id === 'slaguggla' ? 0 : .35 }), { seg: 12, axis: 'z' }); s.lathe(e * .05 * k * b, .072 * k, .118 * k * b, [[.013 * k, 0], [0, .008 * k]], PUPIL, { seg: 10, axis: 'z' })
        if (L.ears) s.lathe(e * .075 * k, .145 * k, .02 * k, [[.028 * k, 0], [.018 * k, .05 * k * L.ears], [0, .1 * k * L.ears]], dark, { seg: 6 })
      }
      s.lathe(0, .045 * k, .11 * k * b, [[.018 * k, 0], [.012 * k, .03 * k], [0, .045 * k]], yellow, { seg: 6, axis: 'z' })
    }),
    // one wing, folded along its side; out from the shoulder along +x when it is spread
    wing: e => part(s => { const l = (L.eagle ? 1 : .62) * k; for (let j = 0; j < 7; j++) { const t = j / 7, w = (.2 - .05 * t) * k; s.bar(e * l * t, 0, -.02 * k * t, e * l * (t + .16), -.01 * k, -.03 * k * t, w, j % 2 ? back : dark, { h: .018 * k }) } }),
  }
}
