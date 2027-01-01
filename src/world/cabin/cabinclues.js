// The puzzles of the cabin on Emsalö (docs/story-mode.md, "Den som var här före dig"): what the clues say and where everything of
// them stands. One place for it, as the yard's models (assets/cabin/yard.js, puzzles.js), the papers and dialogs
// (story/cabinpapers.js, cabindialogs.js) and the rules (story/emsalo.js) must all say the same.
// No DOM, no three.js (tests/emsalo.test.js).
import { HOUSE, YARD, groundAt } from './cabinplan.js'

// ---------- the tune in the guest book ----------
// Those who have signed it: [the name, when, the white key drawn beside it (0..7, C to C) or null]. Played from the top
export const GUESTS = [
  ['Rune & Maj-Lis', 'juli 1998', 4], ['Familjen Ek', 'augusti 2003', null], ['Gunvor', 'midsommar 2007', 2], ['Direktör Palm', 'september 2011', 5],
  ['Anders', 'augusti 2014', null], ['Siv och Tage', 'juli 2018', 1], ['Birgitta', 'oktober 2022', 6],
]
// (the white keys a black one comes after, of the octave C to C)
export const BLACK_AFTER = [0, 1, 3, 4, 5]
export const TUNE = GUESTS.map(g => g[2]).filter(k => k !== null)

// ---------- the beds and the jars ----------
// What grows in the beds (YARD.land, in its order), and how many strokes there are on each one's sign (0: a bare one)
export const BEDS = ['kal', 'gronkal', 'pumpa', 'purjo', 'bona'], STROKES = [3, 1, 4, 0, 2]
// the jars on the bench from the left: what is drawn on the label, and how many seeds lie in it
export const JARS = [['purjo', 5], ['pumpa', 3], ['kal', 7], ['bona', 9], ['gronkal', 4]]
// the lock on the cupboard: the seeds of each bed, in the order of their strokes
export const CODE = [1, 2, 3, 4].map(n => JARS.find(([crop]) => crop === BEDS[STROKES.indexOf(n)])[1])

// ---------- the lights on the shore ----------
// Five lamps on posts, and which of them the chart has lit
export const LAMPS = [{ x: -.42, z: -42.3, y: -2.28 }, { x: 4.4, z: -25.6 }, { x: -10.9, z: -22.2 }, { x: 8.2, z: -21.9 }, { x: -6.1, z: -24.4 }].map(p => ({ ...p, y: p.y ?? groundAt(p.x, p.z) }))
export const LIT = [true, false, true, true, false]

// ---------- where it all is ----------
const L = HOUSE.loft, out = (x, z, more) => ({ x, z, y: groundAt(x, z), r: 1.5, ...more })
// the cupboard by the woodshed (facing east), the bench by the greenhouse (facing west), the sign by the hives, the panel on the loft
export const CUPBOARD = { x: YARD.vedbod.x + YARD.vedbod.w / 2 + .36, z: 5.1, w: .95, d: .5, h: 1.55 }
export const BENCH = { x: YARD.vaxthus.x - YARD.vaxthus.w / 2 - .42, z: 9.9, w: 1.9, d: .46, h: .8 }
export const HIVE_SIGN = { x: 17.1, z: -4.3 }
// the smoker on the attic's floor
export const SMOKER = { x: -1.95, y: L, z: 2.85 }
export const PANEL = { x: .06, y: L + .8, z: 1.22, w: .42, h: .5 }
// each thing one can do something at: the walker's feet within r of (x, z), about as high as y
export const SPOTS = {
  gastbok: { x: .7, z: 2.2, y: 0, r: 1 },
  piano: { x: -.5, z: -1.07, y: 0, r: 1.25 },
  panel: { x: .5, z: PANEL.z, y: L, r: .95 },
  bathus: out(YARD.bathus.x, YARD.bathus.z + YARD.bathus.d / 2 + .5, { r: 1.7 }),
  burkar: out(BENCH.x - .5, BENCH.z, { r: 1.3 }),
  skap: out(CUPBOARD.x + .5, CUPBOARD.z, { r: 1.2 }),
  rokpust: { ...SMOKER, r: 1.1 },
  brasa: { x: -4.6, z: -.1, y: 0, r: 1.2 },
  skylt: out(HIVE_SIGN.x, HIVE_SIGN.z, { r: 1.2 }),
  bin: out(18.5, -2.7, { r: 2.6 }),
  brunn: out(YARD.brunn.x, YARD.brunn.z, { r: 1.7 }),
  spis: { x: -4.98, z: 2.4, y: 0, r: 1.1 },
  grind: out(YARD.grind.x, YARD.grind.z - .6, { r: 2.2 }),
  ...Object.fromEntries(LAMPS.map((p, i) => [`lykta${i}`, { ...p, r: 1.35 }])),
}
// The spots at (x, z) with the feet at y, the nearest first: into out
export function spotsAt(x, z, y, out = []) {
  out.length = 0
  for (const id in SPOTS) { const s = SPOTS[id]; if (Math.abs(y - s.y) < 1 && Math.hypot(x - s.x, z - s.z) < s.r) out.push(id) }
  return out.length > 1 ? out.sort((a, b) => Math.hypot(x - SPOTS[a].x, z - SPOTS[a].z) / SPOTS[a].r - Math.hypot(x - SPOTS[b].x, z - SPOTS[b].z) / SPOTS[b].r) : out
}
