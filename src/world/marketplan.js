// Borgå torg through the year (issue #403): what stands on the square in each season, in the lot's own coordinates
// (x along its 72-unit width, z along its 42-unit depth, the middle at 0, 0). No three.js: assets/buildings/market.js
// draws it, tests/market.test.js checks that nothing overlaps or leaves the lot.
//   spring: flowers and seedlings, May Day balloons, the fountain running, the trees in bud and blossom
//   summer: berries by the litre, peas, new potatoes, the café terraces full, sellers' vans behind the stalls
//   autumn: pumpkins, apples, lingonberries and chanterelles, the trees yellow, leaves on the setts and floating on the
//           fountain's still pool (it is turned off)
//   winter: the Christmas tree on the covered fountain, a Christmas market of wooden huts, strings of lights from the
//           tree's top, arches of light at the four ways in, fire baskets, lit bare trees, Santa's sleigh and Rudolph,
//           snowmen and the ploughed snow
import { rng } from './geo.js'

export const MARKET_SEASONS = ['spring', 'summer', 'autumn', 'winter']
export const HALF = { w: 36, d: 21 }

// what never moves: the café trailer, the kiosk, the planters, the benches, the lamps and the flagpoles
export const CAFE = { x: -21, z: -13.5, w: 5.4, d: 2.1 }
export const KIOSK = { x: 22.5, z: -12.5, w: 7.6, d: 4.8 }
// the fountain's basin: its step's corner reach, and where the water lands (market.js draws it)
export const FOUNTAIN_R = 3.85
export const PLANTERS = [
  ...[-33.5, 33.5].flatMap(x => [-17.5, -7.2, 7.2, 17.5].map(z => ({ x, z, s: 1.05 }))),
  ...[-18.5, 18.5].flatMap(z => [-15, 15].map(x => ({ x, z, s: .95 }))),
]
export const BENCHES = [
  [0, -5.2, Math.PI], [0, 5.2, 0], [-5.2, 0, Math.PI / 2], [5.2, 0, -Math.PI / 2],
  [-31.5, -2.4, Math.PI / 2], [-31.5, 2.4, Math.PI / 2], [-28, -18.5, Math.PI], [28, -18.5, Math.PI],
  [-28, 18.5, 0], [28, 18.5, 0], [0, -18.5, Math.PI], [0, 18.5, 0],
]
export const LAMPS = [[-29, -3.6], [-29, 3.6], [29, -3.6], [29, 3.6], [-11, -3.6], [11, -3.6], [-11, 3.6], [11, 3.6]]
export const LAMP_TOP = 3.3
export const FLAGS = [[31.2, -2.6], [31.2, 0], [31.2, 2.6]]
// a litter bin at one end of each bench round the edge, and the bike rack by the kiosk (along z)
export const BINS = BENCHES.slice(4).map(([x, z, ry]) => [x + Math.cos(ry) * 1.5, z - Math.sin(ry) * 1.5])
export const RACK = { x: 29.6, z: -12.5, len: 3.2 }
export const XMAS_TREE = { r: 2.9, h: 10.5 }

// the stall pitches: the north row faces the square (+z), the two southern double rows face each other over their aisle
const NORTH = [-9, -2.5, 4, 10.5].map(x => ({ x, z: -12.8, dir: 1 }))
const SOUTH = [-23.5, -17, -10.5, 10.5, 17, 23.5].flatMap(x => [{ x, z: 6.8, dir: 1 }, { x, z: 14.7, dir: -1 }])
export const PITCHES = [...NORTH, ...SOUTH]
// a tent's and a hut's footprint (w along x, d along z)
export const STALL = { tent: { w: 2.9, d: 2.7 }, hut: { w: 3.2, d: 2.6 } }

// what each season sells, pitch by pitch (null: the pitch stands empty); the canvas is the tent's colour
const GOODS = {
  spring: ['tulips', 'seedlings', null, 'bakery', 'tulips', null, 'potatoes', 'fish', 'seedlings', null, null, 'flowers', 'tulips', null, 'bakery', null],
  summer: ['berries', 'flowers', 'peas', 'bakery', 'berries', 'potatoes', 'peas', 'berries', 'flowers', 'fish', 'berries', 'potatoes', 'flowers', 'peas', 'bakery', 'berries'],
  autumn: ['apples', 'lingon', 'mushrooms', 'bakery', 'pumpkins', 'potatoes', 'lingon', null, 'woollens', 'apples', 'mushrooms', 'pumpkins', null, 'fish', 'potatoes', null],
  winter: ['glogg', 'gingerbread', 'candles', 'ornaments', 'woollens', 'sausage', 'bakery', 'fish', 'honey', 'candles', 'gingerbread', 'woollens', 'ornaments', 'glogg', 'sausage', null],
}
const CANVAS = ['red', 'cream', 'pine', 'ochre', 'navy', 'orange']
const HUTS = ['falu', 'brown', 'falu', 'pine', 'natural']

// the café's and the kiosk's tables (top: the umbrella's colour, null folded)
const TABLES = {
  spring: [[-21, -8.5, 'cream'], [-16.5, -8.5, 'pine'], [-23.2, -5.2, null], [19.2, -6.8, 'cream'], [26.8, -6.8, null]],
  summer: [[-25.5, -8.5, 'pine'], [-21, -8.5, 'red'], [-16.5, -8.5, 'pine'], [-23.2, -5.2, 'ochre'], [-18.5, -5.2, 'red'],
    [19.2, -6.8, 'red'], [23, -6.8, 'pine'], [26.8, -6.8, 'ochre']],
  autumn: [[-21, -8.5, null], [-16.5, -8.5, null], [23, -6.8, null]],
  winter: [],
}

// the crowd keeps to the ways between the stalls: [x0, z0, x1, z1, weight]
const WALKS = [
  [-30, -2.6, -7, 2.6, 3], [7, -2.6, 30, 2.6, 3], [-2.6, -10, 2.6, -6.5, 1], [-2.6, 6.5, 2.6, 17, 1],
  [-25, 9.4, -9, 12.1, 3], [9, 9.4, 25, 12.1, 3], [-11, -10.6, 12.5, -8.4, 3],
  [-24, -11.2, -17, -9.6, 1], [19, -9.6, 26, -8.4, 1], [-8, 6.2, 8, 16, 2],
]
const COATS = {
  spring: ['beige', 'navy', 'green', 'red', 'grey', 'yellow'],
  summer: ['white', 'blue', 'red', 'yellow', 'green', 'pink', 'sky'],
  autumn: ['brown', 'navy', 'olive', 'red', 'grey', 'mustard'],
  winter: ['black', 'navy', 'red', 'grey', 'brown', 'white', 'green'],
}
const CROWD = { spring: 24, summer: 36, autumn: 22, winter: 34 }
const SEEDS = { spring: 31, summer: 47, autumn: 59, winter: 73 }

const hypot = Math.hypot
// circles round what stands on the square: { x, z, r }
export function footprints(plan) {
  const out = []
  const rect = (x, z, w, d) => out.push({ x, z, r: hypot(w, d) / 2 * .82 })
  out.push({ x: 0, z: 0, r: Math.max(FOUNTAIN_R, plan.centre === 'christmasTree' ? XMAS_TREE.r + .3 : 0) })
  rect(CAFE.x, CAFE.z, CAFE.w, CAFE.d + 1.6)
  rect(KIOSK.x, KIOSK.z, KIOSK.w, KIOSK.d)
  for (const p of PLANTERS) out.push({ x: p.x, z: p.z, r: 1 })
  for (const [x, z] of BENCHES) out.push({ x, z, r: 1.1 })
  for (const [x, z] of LAMPS) out.push({ x, z, r: .4 })
  for (const [x, z] of FLAGS) out.push({ x, z, r: .3 })
  for (const [x, z] of BINS) out.push({ x, z, r: .35 })
  for (const k of [-1, 0, 1]) out.push({ x: RACK.x, z: RACK.z + k * RACK.len / 3, r: .75 })
  for (const s of plan.stalls) {
    const { w, d } = STALL[s.kind]
    for (const k of [-1, 0, 1]) out.push({ x: s.x + k * w / 3, z: s.z + s.dir * .2, r: d / 2 + .1 })
  }
  for (const t of plan.tables) out.push({ x: t.x, z: t.z, r: 1.05 })
  for (const v of plan.vans) for (const k of [-1, 1]) out.push({ x: v.x + k * 1.3, z: v.z, r: 1.15 })
  for (const f of plan.fires) out.push({ x: f.x, z: f.z, r: .7 })
  for (const p of plan.piles) out.push({ x: p.x, z: p.z, r: p.r })
  for (const e of plan.extras) out.push({ x: e.x, z: e.z, r: e.r })
  for (const a of plan.arches) for (const k of [-1, 1]) out.push({ x: a.x + (a.along === 'z' ? 0 : k * a.w / 2), z: a.z + (a.along === 'z' ? k * a.w / 2 : 0), r: .3 })
  return out
}

// a string of lights hung between two points [x, y, z], sagging by sag in the middle, a bulb every step units
export function catenary(a, b, sag, step = .45) {
  const n = Math.max(2, Math.round(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step))
  const out = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t])
  }
  return out
}

// heights in strings are above the paving where they hang (market.js adds the ground)
export function marketPlan(season) {
  if (!MARKET_SEASONS.includes(season)) season = 'summer'
  const r = rng(SEEDS[season]), winter = season === 'winter'
  const kind = winter ? 'hut' : 'tent'
  const stalls = []
  PITCHES.forEach((p, i) => {
    const goods = GOODS[season][i]
    if (goods) stalls.push({ ...p, kind, goods, canvas: winter ? HUTS[i % HUTS.length] : CANVAS[(i * 5 + 1) % CANVAS.length] })
  })
  const tables = TABLES[season].map(([x, z, top]) => ({ x, z, top }))
  // the sellers' vans, parked behind the north row and the southern rows
  const vans = season === 'summer' || season === 'autumn'
    ? [{ x: -6, z: -16.9, color: 'white' }, { x: 7.2, z: -16.9, color: 'white' }, { x: -21, z: 18.4, color: 'blue' }, { x: 21, z: 18.4, color: 'white' }]
    : season === 'spring' ? [{ x: -6, z: -16.9, color: 'white' }] : []
  const fires = winter ? [{ x: -21, z: -7.6 }, { x: 22.5, z: -7.8 }, { x: -6.5, z: 11 }, { x: 6.5, z: 11 }] : []
  const piles = winter ? [
    { x: -35, z: -20, r: 1.3 }, { x: 35, z: -20, r: 1.3 }, { x: -35, z: 20, r: 1.3 }, { x: 35, z: 20, r: 1.3 },
    { x: -23, z: 19.8, r: 1.1 }, { x: 23, z: 19.8, r: 1.1 }, { x: -8, z: -19.8, r: 1 }, { x: 8.5, z: -19.8, r: 1 },
  ] : []
  const extras = season === 'spring' ? [{ kind: 'balloons', x: -4.5, z: 10.5, r: .9 }]
    : season === 'summer' ? [{ kind: 'icecream', x: 4.5, z: 10, r: 1.3 }]
      : winter ? [{ kind: 'santa', x: 0, z: 11.5, r: 2.9 }, { kind: 'snowman', x: -18, z: -1, r: .7 }, { kind: 'snowman', x: 19, z: 1.4, r: .7 }] : []
  // the four ways in, each under an arch of lights in winter
  const arches = winter ? [
    { x: -34.6, z: 0, w: 6, along: 'z' }, { x: 34.6, z: 0, w: 6, along: 'z' },
    { x: 0, z: -20.1, w: 5, along: 'x' }, { x: 0, z: 20.1, w: 5, along: 'x' },
  ] : []
  // strings of lights: from the Christmas tree's top out to the four lamps round it, and between the lamps along the
  // promenade ([x, y, z] ends, sag)
  const strings = winter ? [
    ...[[-11, -3.6], [11, -3.6], [-11, 3.6], [11, 3.6]].map(([x, z]) => ({ a: [0, XMAS_TREE.h - .8, 0], b: [x, LAMP_TOP, z], sag: .9 })),
    ...[-3.6, 3.6].flatMap(z => [[-29, -11], [11, 29]].map(([x0, x1]) => ({ a: [x0, LAMP_TOP, z], b: [x1, LAMP_TOP, z], sag: .7 }))),
    ...[-29, -11, 11, 29].map(x => ({ a: [x, LAMP_TOP, -3.6], b: [x, LAMP_TOP, 3.6], sag: .35 })),
  ] : []
  const plan = {
    season, stalls, tables, vans, fires, piles, extras, arches, strings,
    // the fountain runs in spring and summer, stands still in autumn, and is boarded over under the tree in winter
    centre: winter ? 'christmasTree' : season === 'autumn' ? 'stillFountain' : 'fountain',
    trees: { spring: 'blossom', summer: 'leaf', autumn: 'autumn', winter: 'bare' }[season],
    leaves: [], people: [],
  }
  // fallen leaves round the planters and blown along the kerbs
  if (season === 'autumn') for (const p of PLANTERS) for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, d = 1 + r() * r() * 3.5
    const x = Math.max(-HALF.w + .6, Math.min(HALF.w - .6, p.x + Math.cos(a) * d)), z = Math.max(-HALF.d + .6, Math.min(HALF.d - .6, p.z + Math.sin(a) * d))
    plan.leaves.push({ x, z, s: .18 + r() * .22, tone: r() })
  }
  // the crowd, scattered over the ways between the stalls and clear of everything standing
  const taken = footprints(plan), total = WALKS.reduce((s, w) => s + w[4], 0)
  for (let tries = 0; plan.people.length < CROWD[season] && tries < 4000; tries++) {
    let k = r() * total, w = WALKS[0]
    for (const c of WALKS) { k -= c[4]; if (k <= 0) { w = c; break } }
    const x = w[0] + (w[2] - w[0]) * r(), z = w[1] + (w[3] - w[1]) * r()
    if (taken.some(f => hypot(f.x - x, f.z - z) < f.r + .35)) continue
    if (plan.people.some(p => hypot(p.x - x, p.z - z) < .75)) continue
    const child = r() < .14
    plan.people.push({
      x, z, ry: r() * Math.PI * 2, scale: child ? .68 : .92 + r() * .16,
      coat: r.pick(COATS[season]), hair: r.pick(['dark', 'brown', 'blond', 'grey', 'red']),
      hat: winter ? r() < .85 : season === 'autumn' ? r() < .35 : season === 'spring' ? r() < .12 : r() < .2,
      hatColor: r.pick(['red', 'white', 'navy', 'grey', 'green', 'mustard']),
    })
  }
  // (draft: a smaller square keeps only what stands on it)
  if (HALF.w < 36) {
    const on = o => Math.abs(o.x) < HALF.w - .8 && Math.abs(o.z) < HALF.d - .8
    for (const k of ['tables', 'vans', 'fires', 'piles', 'extras', 'arches', 'leaves', 'people']) plan[k] = plan[k].filter(on)
    plan.strings = []
  }
  return plan
}
