// Sköldvik refinery from the inside: the harbour plant by the shore, north of the rack to the jetty (refineryplan.js VAPOUR,
// PUMPS; its two tanks are a bund like the others). The vapour recovery takes the petrol back out of the air that Eagle S blows
// out as she loads: two carbon beds in a frame one climbs, a column and a drum. The loading pumps stand under a roof, between the
// tanks and the rack. Nothing of it comes near the rack's walkway: the only ways up there are the rack's own (oilstory.js
// rackStairs). All its lamps are yellow. No DOM, no three.js.
import { BUNDS, NASTE_CSS, PUMPS, TANKS, VAPOUR } from '../refineryplan.js'
import { PAINT as C } from './oilkit.js'
import { LEVELS, column, dial, drum, exchanger, frame, pump } from './oilunits.js'
import { RACK_PATHS, S as K, X, Z } from './oilground.js'

const TAG = { bg: NASTE_CSS, fg: '#ffffff', glow: .5 }, BED = 1.75, BED_H = 16.4
// a T-shaped stand under pipes that run along z at height y, w wide
const stand = (s, x, z, y, w) => { s.bar(x, 0, z, x, y, z, .2, C.steel); s.bar(x - w / 2, y, z, x + w / 2, y, z, .16, C.steel); s.box(x, 0, z, .7, .3, .7, C.conc); s.post(x, z, .16, 0, y) }

function vapour(s, r) {
  const W = VAPOUR.w * K / 2, D = VAPOUR.d * K / 2, fz = -D + 7.6, col = { x: 5.4, z: 4.4 }, bed = [-3.5, 3.5]
  s.box(0, 0, 0, W * 2, .1, D * 2, C.conc2); s.floor(-W, -D, W, D, .1, { draw: false })
  // the beds, up through a frame of two floors, as far from the rack as the plot lets it stand (nobody is to jump over there); the gas is led from the one to the other over them
  s.at(4.5, 0, fz, 0, () => {
    frame(s, { nx: 1, nz: 2, levels: LEVELS.slice(0, 2), stair: 'e', lamp: 'sodium', rnd: r, holes: bed.map(z => [0, z, BED]) })
    for (const z of bed) {
      s.lathe(0, 0, z, [[BED * .5, .9], [BED * .6, 1.6], [BED, 2.8], [BED, BED_H - 1], [BED * .7, BED_H - .3], [0, BED_H]], C.white, { seg: 22 })
      for (const y of [4.4, 9.4, 14.2]) s.lathe(0, y, z, [[BED, -.1], [BED + .05, -.1], [BED + .05, .1], [BED, .1]], C.alu2, { seg: 22, fine: true })
      s.post(0, z, BED + .05, .9, BED_H, { fall: [[0, 0], [BED * .7, .3], [BED, 1]] })
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .78; s.bar(Math.cos(a) * BED * .9, 0, z + Math.sin(a) * BED * .9, Math.cos(a) * BED * .9, 3, z + Math.sin(a) * BED * .9, .2, C.steel) }
    }
    s.pipe([[0, BED_H - .1, bed[0]], [0, BED_H + 1.3, bed[0]], [0, BED_H + 1.3, bed[1]], [0, BED_H - .1, bed[1]]], .24, C.alu); s.valve(0, BED_H + 1.3, 0, .24, C.dark, 'z')
  })
  // the column that washes the petrol out, with its ladders, and what it drips into
  s.at(col.x, 0, col.z, 0, () => column(s, { h: 26, r: 1.5, rings: [8, 16.5], first: 1, lamp: 'sodium' }))
  s.vessel(-4.6, 2.5, D - 5, 1.4, 9, C.alu); for (const e of [-2.8, 2.8]) s.box(-4.6 + e, 0, D - 5, .6, 1.5, 2.2, C.conc); s.wall(-4.6, D - 5, 9, 2.8, 0, 3.9, { along: 'x' })
  s.pipe([[-4.6, 3.8, D - 5], [-4.6, 5.2, D - 5], [col.x, 5.2, D - 5], [col.x, 5.2, col.z + 5.2], [col.x, 0, col.z + 5.2]], .18, C.green)
  for (const [k, z] of [-11, -6.4, -1.8].entries()) s.at(-5.6, .1, z, 0, () => exchanger(s, 5.6, .6, r, k === 1 ? 2 : 1)); for (const x of [-7.4, -3.4]) s.at(x, .1, 4.2, 1, () => pump(s, r)); s.at(8.4, .1, D - 5.4, 0, () => drum(s, .8, 2.6, r))
  // (its name by the road)
  s.sign('GASÅTERVINNING', W - .3, 2.4, 6.6, 4.4, .8, Math.PI / 2, { ...TAG, double: true }); for (const e of [-2, 2]) s.bar(W - .36, 0, 6.6 + e, W - .36, 2.9, 6.6 + e, .1, C.steel)
}

function pumps(s) {
  const W = PUMPS.w * K / 2, D = PUMPS.d * K / 2, w = 7, d = D - 3.4, h = 5.6
  s.box(0, 0, 0, W * 2, .1, D * 2, C.conc2); s.floor(-W, -D, W, D, .1, { draw: false })
  // the roof on its posts, a lamp hung over every pump
  s.box(0, h, 0, w * 2, .5, d * 2, C.alu2, { solid: true }); for (const e of [-1, 1]) { s.box(e * w, h - .05, 0, .16, .6, d * 2 + .16, C.naste); s.box(0, h - .05, e * d, w * 2 + .16, .6, .16, C.naste) }
  for (const e of [-1, 1]) for (let k = 0; k <= 4; k++) { const z = -d + .6 + k * (d * 2 - 1.2) / 4; s.bar(e * (w - .5), 0, z, e * (w - .5), h, z, .3, C.steel); s.post(e * (w - .5), z, .22, 0, h); s.box(e * (w - .5), 0, z, .8, .3, .8, C.conc) }
  s.sign('LASTPUMPAR', w + .1, h + .25, 0, 7, .55, Math.PI / 2, TAG)
  // four pumps, big enough to fill a ship, each between the header from the tanks (east) and the one to the quay (west)
  const east = W - 1.5, west = -W + 1.5, green = C.green, body = [C.naste, C.blue]
  for (let k = 0; k < 4; k++) {
    const z = -d + 4 + k * (d * 2 - 8) / 3
    s.box(0, 0, z, 6.4, .5, 2, C.conc, { solid: true })
    s.lathe(1.3, 1.45, z, [[0, -1.5], [.75, -1.45], [.82, -1.2], [.82, 1], [.5, 1.2], [.5, 1.6], [0, 1.6]], body[k % 2], { axis: 'x', seg: 24, sharp: true }); s.part(`motor|${['naste', 'blue'][k % 2]}`, 2.86, 1.45, z, [-1, 0, 0], [0, 1, 0], [.85, .85, 2.7])
    s.lathe(-.8, 1.45, z, [[.14, -.7], [.14, .7]], C.dark, { axis: 'x', seg: 8 }); s.lathe(-2, 1.45, z, [[0, -.6], [.8, -.5], [1, 0], [.8, .5], [0, .6]], C.steel, { axis: 'x', seg: 32 }); s.part('ring|18|0.04', -2.28, 1.45, z, [-1, 0, 0], [0, 1, 0], [.88, .88, 1]); dial(s, -1.55, 2.75, z, Math.PI / 2, 4 + k % 3, .11); s.part('flange|steel', -2, 2.6, z, [0, 1, 0], [0, 0, 1], [.24, .24, 1])
    s.wall(0, z, 6, 1.7, .5, 2.3, { along: 'x' })
    s.pipe([[east, 1, z + 1.7], [-2, 1, z + 1.7], [-2, 1, z + .7]], .24, C.alu, { solid: true }); s.valve(3.4, 1, z + 1.7, .25, C.dark, 'x')
    s.pipe([[-2, 2.3, z], [-2, 3.4, z], [west, 3.4, z], [west, 1.2, z]], .24, green); s.valve(-2, 2.9, z, .25, C.dark, 'y')
    s.bar(0, h - .7, z, 0, h, z, .05, C.steel); s.lamp(0, h - .8, z, 'sodium', 2)
  }
  // the headers. The quay's goes on south and up into the rack to the jetty
  const rackZ = RACK_PATHS[2].path[1][1] - Z(PUMPS.z), low = 4.6
  s.pipe([[east, 1, -d + 1.5], [east, 1, d - .8], [east, 0, d - .8]], .4, C.alu, { solid: true })
  s.pipe([[west, 1.2, -d + 2.4], [west, 1.2, d + 1], [west, low, d + 1], [west, low, rackZ - 1.6], [west, 6.4, rackZ - 1.6]], .42, green, { solid: true })
  s.pipe([[west + 1.2, 0, d - .2], [west + 1.2, low, d - .2], [west + 1.2, low, rackZ - 2.6], [west + 1.2, 6.4, rackZ - 2.6]], .26, C.yellow, { solid: true })
  for (const z of [d + 2.4, rackZ - 4.6]) stand(s, west + .6, z, low - .44, 2.4)
  for (const z of [-d + 3, 0, d - 2]) { s.box(east, 0, z, 1.1, .6, .4, C.conc); s.box(west, 0, z, 1.1, .78, .4, C.conc) }
}

// from the tanks' feet over the road to the pumps, high enough to drive under
function over(s) {
  const bund = BUNDS.length - 1, from = X(BUNDS[bund].rect[0]), to = X(PUMPS.x + PUMPS.w / 2) - 1.5, z0 = Z(PUMPS.z) - PUMPS.d * K / 2 + 4.9, y = 5.8
  for (const [k, t] of TANKS.filter(q => q.bund === bund).entries()) {
    const z = z0 + k * 1.1, x = X(t.x - t.r) - 3, tz = Z(t.z)
    s.pipe([[X(t.x - t.r) + .1, 1.6, tz], [x + k * .9, 1.6, tz], [x + k * .9, y, tz], [x + k * .9, y, z], [to + k * .02, y, z], [to + k * .02, 1, z]], .26, k ? C.alu : C.green); s.valve(x + 1.6, 1.6, tz, .27, C.dark, 'x')
  }
  for (const x of [from + .9, X(PUMPS.x + PUMPS.w / 2) - .6]) { for (const e of [-.5, 1.6]) { s.bar(x, 0, z0 + e, x, y + .6, z0 + e, .2, C.steel); s.post(x, z0 + e, .16, 0, y) } s.bar(x, y - .34, z0 - .5, x, y - .34, z0 + 1.6, .16, C.steel) }
  s.sign('FRI HÖJD 5 M', from + .7, y - .9, z0 + .55, 2, .4, -Math.PI / 2, { bg: '#e2b526', fg: '#16221d', glow: .3, double: true })
}

export function quayPlant(s, r) {
  s.chunk('vapour'); s.at(X(VAPOUR.x), 0, Z(VAPOUR.z), 0, () => vapour(s, r))
  s.chunk('loadpumps'); s.at(X(PUMPS.x), 0, Z(PUMPS.z), 0, () => pumps(s))
  over(s)
}
