// The tower cranes and the lorries of the building years, for main.js. Nothing here is left in the game.
import { group } from '../arkivet-lib/model.js'
import { fabricate } from '../arkivet-lib/fabrication.js'
import { PAINT as C } from '../arkivet-lib/oilkit.js'
import { ease } from '../arkivet-lib/reel.js'
import { height } from './land.js'
import { cuts } from './plan.js'

const { hamn, torn, cisterner, slitage, lager, kontroll, forfall } = cuts
// x, z, how high, how long its arm is, and when it stands there
const SITES = [
  [-104, 392, 47, 34, 1.7, 7.7],
  [196, -132, 34, 30, hamn, torn],
  [-196, -300, 82, 46, torn - .5, cisterner], [-36, -240, 70, 44, torn - .5, cisterner], [-190, -190, 60, 42, torn - .5, cisterner - .8], [-196, -84, 62, 40, torn - .5, cisterner - 1.6],
  [120, -210, 44, 44, cisterner - .4, slitage], [196, -300, 44, 44, cisterner - .4, slitage], [38, -304, 44, 40, cisterner - .4, slitage],
  [232, 52, 46, 44, lager - .4, kontroll], [296, -26, 50, 40, lager - .4, kontroll - 1],
  [-138, 212, 64, 44, kontroll - .4, forfall], [4, 212, 64, 44, kontroll - .4, forfall], [-158, 90, 36, 34, kontroll - .4, forfall], [92, 330, 50, 44, kontroll - .4, forfall],
]
function lattice(s, a, b, w, step = 3) {
  const d = a.map((v, i) => b[i] - v), l = Math.hypot(...d), up = Math.abs(d[1]) > l * .5
  const at = (k, p, q) => { const u = a.map((v, i) => v + d[i] * k / l); return up ? [u[0] + p * w, u[1], u[2] + q * w] : [u[0], u[1] + (q > 0 ? w * 1.4 : 0), u[2] + (q > 0 ? 0 : p * w)] }
  const rails = up ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, -1], [0, 1]]
  for (const [p, q] of rails) s.bar(...at(0, p, q), ...at(l, p, q), .2, C.yellow)
  for (let k = 0; k < l - .1; k += step) rails.forEach(([p, q], i) => { const [e, f] = rails[(i + 1) % rails.length]; s.bar(...at(k, p, q), ...at(Math.min(l, k + step), e, f), .11, C.yellow) })
}
export function cranes(g) {
  const all = SITES.map(([x, z, h, reach, from, to], i) => {
    const foot = group(g, x, height(x, z), z), arm = group(foot, 0, h, 0), load = group(arm, reach * .7, 0, 0)
    fabricate(foot, s => { s.box(0, -1, 0, 5, 1.6, 5, C.conc); lattice(s, [0, 0, 0], [0, h, 0], .85) }, { night: false })
    fabricate(arm, s => {
      lattice(s, [-1, 0, 0], [reach, 0, 0], .7); lattice(s, [-12, 0, 0], [0, 0, 0], .7)
      s.box(-11, -2.2, 0, 3.4, 2.6, 2, C.conc); s.box(1.5, -2.4, 1.2, 1.8, 2, 1.7, C.white); s.bar(0, 0, 0, 0, 7, 0, .4, C.yellow)
      s.bar(0, 7, 0, reach * .72, 1.1, 0, .09, C.dark); s.bar(0, 7, 0, -11, .4, 0, .09, C.dark)
    }, { night: false })
    // what hangs in it: a bundle of beams on its line
    const line = group(load), bundle = group(load)
    fabricate(line, s => { for (const e of [-.14, .14]) s.bar(e, -1, 0, e, 0, 0, .05, C.dark) }, { night: false })
    fabricate(bundle, s => { for (let k = 0; k < 3; k++) s.bar(-4, -1.6 - k * .34, k % 2 * .4, 4, -1.6 - k * .34, k % 2 * .4, .3, [C.steel, C.red, C.alu][i % 3], { h: .3 }); for (const e of [-3, 3]) s.bar(e, -1.5, 0, 0, 0, 0, .05, C.dark) }, { night: false })
    return { foot, arm, load, line, bundle, h, reach, from, to, i }
  })
  return t => {
    for (const { foot, arm, load, line, bundle, h, reach, from, to, i } of all) {
      foot.visible = t > from && t < to
      if (!foot.visible) continue
      foot.scale.y = .02 + .98 * ease((t - from) / .5) * (1 - .98 * ease((t - to + .4) / .4))
      // (it swings from the pile to the work and back, over and over)
      const turn = (t * .52 + i * .37) % 1, there = ease(turn / .4) * (1 - ease((turn - .55) / .4))
      arm.rotation.y = i * 1.9 + .3 * Math.sin(t * .4 + i) + there * 2.1
      load.position.x = reach * (.86 - .34 * there)
      const drop = h * (.5 + .36 * Math.cos(turn * Math.PI * 4))
      line.scale.y = drop
      bundle.position.y = -drop + 1
      bundle.visible = turn < .47
    }
  }
}
