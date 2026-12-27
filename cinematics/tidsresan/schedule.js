// When each part of the refinery is built, by the name its piece of the plan has in src/world/oil/oilplan.js (site.chunk). What the
// plan gets later and nobody has named here is built with the shot that covers its corner of the site.
import { cuts, duration } from './plan.js'

const { hamn, torn, cisterner, slitage, lager, kontroll, forfall } = cuts
export const site = { x0: -222, x1: 296, z0: -448, z1: 450 }
// The old yard in the south-west has a set of its own (decay.js; only its office is the plan's), and what lies inside houses or belongs to the story is not
// seen from the air
const LEFT_OUT = new RegExp('^(' + [
  'inside', 'control\\d', 'office\\d', 'canteen\\d', 'aula\\d', 'lab\\d', 'guards', 'drums', 'returned', 'storethings', 'goran', 'chalk', 'raceboard',
  'ride', 'heap', 'bowling', 'cat$', 'sauna', 'safety', 'grill', 'perches', 'mushrooms', 'hole', 'valves', 'socks', 'cult',
  'unit1[12]$', 'bund10$', 'feed1[12]$', 'kit1[12]$', 'tankpipes10$', 'pumphouse', 'fallen', 'wagons', 'wreck', 'pond', 'leaning', 'lookout', 'laavu', 'boards', 'lanterns', 'track2$', 'quayhut', 'shipload',
].join('|') + ')')
// (the old yard's office is drawn only from close by in the game, but the film is about it)
export const leftOut = (name, near) => LEFT_OUT.test(name) || near > 0 && near < 200 && name !== 'gamlakontoret'

// a piece of work within a shot: from a to b of it (0..1)
const within = (from, to, a, b) => [from + (to - from) * a, from + (to - from) * b]
const north = (a, b) => within(torn, cisterner, a, b), farm = (a, b) => within(cisterner, slitage, a, b)
const south = (a, b) => within(kontroll, forfall, a, b), east = (a, b) => within(lager, kontroll, a, b), quay = (a, b) => within(hamn, torn, a, b)
const PLAN = [
  // the office in the old yard, where the player has just found the keys
  [/^gamlakontoret/, () => [3, 5.6]],
  [/^jetty/, () => quay(0, .62)],
  [/^(loadpumps|vapour)/, () => quay(.1, .85)],
  [/^(rack2|rackpipes2|rackwalk2|racktower2|trestle)/, () => quay(.12, .9)],
  [/^(bund12|tankpipes12)/, () => quay(.3, .95)],
  // the north line, unit by unit from the avenue up to the crude distillation
  [/^(unit|feed|kit)([0-7])$/, m => { const k = [.36, .24, .1, 0, .4, .28, .14, .04][m[2]]; return m[1] === 'unit' ? north(k, k + .5) : north(k + .3, k + .56) }],
  [/^rack0/, () => north(0, .34)], [/^rack1/, () => north(.2, .6)],
  [/^rackpipes0/, () => north(.2, .74)], [/^rackpipes1/, () => north(.36, .9)], [/^(rackwalk|racktower)[01]/, () => north(.5, .9)],
  [/^twins/, () => north(.26, .8)], [/^stack(\d)/, m => north(.5 - .08 * m[1], .94 - .06 * m[1])],
  // the tank farm, from the shore inland
  [/^(bund|tankpipes)([0-8])$/, m => { const k = { 2: 0, 4: .08, 8: .12, 7: .18, 1: .16, 5: .3, 6: .34, 0: .32, 3: .38 }[m[2]]; return farm(k, k + .52) }],
  // warehouse 5 with its skybridge, and the harbour's flare
  [/^(storeframe)/, () => east(0, .4)], [/^(store|storeroof)$/, () => east(.2, .56)], [/^storeladder/, () => east(.5, .7)],
  [/^storetower/, () => east(.36, .64)], [/^storebridge/, () => east(.56, .82)],
  [/^crude/, () => east(.16, .9)],
  [/^(flare1|towerway|towerlift)/, () => east(.1, .8)],
  // the south line, the crude tanks by the shore, and the houses along the office street
  [/^(unit|feed|kit)(8|9|13|10)$/, m => { const k = { 8: 0, 9: .1, 10: .2, 13: .24 }[m[2]]; return south(k, k + .54) }],
  [/^rack3/, () => south(0, .3)], [/^rackpipes3/, () => south(.14, .66)], [/^(rackwalk|racktower)3/, () => south(.4, .8)],
  [/^control/, () => south(.04, .6)], [/^gate|^guard/, () => south(.3, .7)], [/^office/, () => south(.12, .66)], [/^canteen/, () => south(.2, .7)],
  [/^aula/, () => south(.26, .74)], [/^lab/, () => south(.36, .82)], [/^glassway/, () => south(.66, .86)], [/^house/, () => south(.24, .76)],
  [/^(terminal|canopies|park)/, () => south(.3, .8)], [/^(spheres|bullets)/, () => south(.16, .74)], [/^(bund|tankpipes)(9|11)/, () => south(.3, .86)],
  [/^(coolers|flare0)/, () => south(.2, .8)], [/^(fence|masts|marks|avenues|yard|stands)/, () => south(.5, .96)],
]
// (the corners of the site and the shot that is over them)
export function builtAt(name, x, z) {
  for (const [match, span] of PLAN) { const m = name.match(match); if (m) return span(m) }
  if (x > 180 && z > -56 && z < 80) return east(.16, .9)
  if (z < -50) return x < 30 ? north(.3, .9) : farm(.3, .9)
  return south(.3, .9)
}
export const end = duration
