// The cabin on Emsalö (docs/story-mode.md, "Det som blir kvar"): its plan, which everything else reads. 1 unit = 1 metre,
// y 0 is the house's floor, north (the sea) is -z, the yard and the road are south (+z). The rooms, the openings in their
// walls, the lamps and the fires, the ground outside, and what a walker meets and stands on.
// No DOM, no three.js (tests/cabin.test.js). The models are in src/assets/cabin/, the scene is cabinworld.js.
import { createLegs, legsFloor, legsPace, legsStep } from './legs.js'
import { solidGrid } from './walk.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

// ---------- the house ----------
// box: its logs' outside; eave: the roof's lining at the long walls' inside; loft: the upper floor, ceil: the rooms' ceiling under it
export const HOUSE = { x0: -7.2, x1: 7.2, z0: -5, z1: 5, in: 4.8, eave: 3.5, slope: .62, ceil: 2.5, loft: 2.72, ground: -.55, turn: 2.1 }
// the roof's lining over z
export const roofAt = z => HOUSE.eave + (HOUSE.in - Math.abs(z)) * HOUSE.slope
const L = HOUSE.loft

// box: [x0, x1, z0, z1] inside the walls; y: its floor; top: its ceiling (none: up to the roof); sees: the other rooms that
// may be seen from it, through doors and windows. (ute, outdoors, sees them all.) open: sides without a wall
export const ROOMS = {
  stuga: { name: 'Storstugan', box: [-7, -.06, -4.8, 1.04], y: 0, sees: ['kok', 'gang', 'hall', 'loft', 'veranda', 'ute'] },
  kok: { name: 'Köket', box: [-7, -.06, 1.16, 4.8], y: 0, top: 2.5, sees: ['stuga', 'skafferi', 'hall', 'gang', 'veranda', 'ute'] },
  skafferi: { name: 'Skafferiet', box: [-1.66, -.06, 1.16, 3.05], y: 0, top: 2.5, sees: ['kok', 'stuga', 'ute'] },
  hall: { name: 'Hallen', box: [.06, 2.4, 1.16, 4.8], y: 0, top: 2.5, open: 'n', sees: ['gang', 'kok', 'loft', 'stuga', 'arbetsrum', 'ute'] },
  gang: { name: 'Gången', box: [.06, 4.4, -.3, 1.16], y: 0, top: 2.5, open: 's', sees: ['hall', 'stuga', 'arbetsrum', 'sovrum', 'bad', 'barn', 'kok', 'loft', 'ute'] },
  arbetsrum: { name: 'Arbetsrummet', box: [.06, 3.2, -4.8, -.42], y: 0, top: 2.5, sees: ['gang', 'hall', 'ute'] },
  sovrum: { name: 'Sovrummet', box: [3.32, 7, -4.8, -.42], y: 0, top: 2.5, sees: ['gang', 'hall', 'bad', 'ute'] },
  bad: { name: 'Badrummet', box: [2.52, 4.4, 1.22, 4.8], y: 0, top: 2.5, sees: ['gang', 'sovrum', 'ute'] },
  barn: { name: 'Barnkammaren', box: [4.52, 7, -.3, 4.8], y: 0, top: 2.5, sees: ['gang', 'ute'] },
  veranda: { name: 'Glasverandan', box: [-6.2, -1.3, -7.9, -5], y: 0, top: 2.6, sees: ['stuga', 'kok', 'ute'] },
  loft: { name: 'Loftet', box: [.06, 7, -4.8, 4.8], y: L, sees: ['stuga', 'vind', 'hall', 'gang', 'ute'] },
  vind: { name: 'Vinden', box: [-7, -.06, 1.16, 4.8], y: L, sees: ['loft', 'ute'] },
  bastu: { name: 'Bastun', box: [9.7, 14.3, -20.3, -16.9], y: -1.02, top: 1.2, sees: ['ute'] },
}
for (const [id, r] of Object.entries(ROOMS)) r.id = id

// Openings: at: the wall runs along the other axis ('z': a wall at z = c, the opening from a to b along x); t: how thick the
// wall is; y0..y1; kind: window (cols × rows panes), door, glassdoor, arch. hung: where
// the open door hangs, [x, z, the turn that points its leaf], and pair: its other half
export const OPENINGS = [
  // the sea side
  { id: 'n1', at: 'z', c: -4.9, t: .2, a: -6.6, b: -5.2, y0: .85, y1: 2.2, kind: 'window', cols: 2, rows: 3 },
  { id: 'verandadorr', at: 'z', c: -4.9, t: .2, a: -3.6, b: -2.5, y0: 0, y1: 2.12, kind: 'glassdoor', hung: [-3.6, -5.03, 2.95], pair: [-2.5, -5.03, .2] },
  { id: 'n2', at: 'z', c: -4.9, t: .2, a: -2.05, b: -.75, y0: .85, y1: 2.2, kind: 'window', cols: 2, rows: 3 },
  { id: 'n3', at: 'z', c: -4.9, t: .2, a: .95, b: 2.45, y0: .9, y1: 2.15, kind: 'window', cols: 3, rows: 2 },
  { id: 'n4', at: 'z', c: -4.9, t: .2, a: 4.4, b: 5.8, y0: .9, y1: 2.15, kind: 'window', cols: 2, rows: 3 },
  // the evening side
  { id: 'v1', at: 'x', c: -7.1, t: .2, a: -3.7, b: -1.5, y0: .7, y1: 2.25, kind: 'window', cols: 4, rows: 3 },
  { id: 'v2', at: 'x', c: -7.1, t: .2, a: 2.25, b: 3.5, y0: .95, y1: 2.15, kind: 'window', cols: 2, rows: 3 },
  { id: 'v3', at: 'x', c: -7.1, t: .2, a: -.75, b: .75, y0: 3.9, y1: 5.2, kind: 'window', cols: 3, rows: 3 },
  { id: 'v4', at: 'x', c: -7.1, t: .2, a: 1.75, b: 2.5, y0: L + .75, y1: L + 1.6, kind: 'window', cols: 2, rows: 2 },
  // the morning side
  { id: 'o1', at: 'x', c: 7.1, t: .2, a: -4.55, b: -3.95, y0: 1, y1: 2.15, kind: 'window', cols: 1, rows: 3 },
  { id: 'o2', at: 'x', c: 7.1, t: .2, a: 1.2, b: 2.4, y0: .95, y1: 2.15, kind: 'window', cols: 2, rows: 3 },
  { id: 'o3', at: 'x', c: 7.1, t: .2, a: -1, b: 1, y0: L + .65, y1: L + 2.15, kind: 'window', cols: 4, rows: 3 },
  // the yard side
  { id: 's1', at: 'z', c: 4.9, t: .2, a: -5, b: -3.4, y0: 1.1, y1: 2.15, kind: 'window', cols: 3, rows: 2 },
  { id: 'ytterdorr', at: 'z', c: 4.9, t: .2, a: .35, b: 1.35, y0: 0, y1: 2.1, kind: 'door', lit: true, hung: [.38, 5.02, -1.3] },
  { id: 's2', at: 'z', c: 4.9, t: .2, a: 3.05, b: 3.75, y0: 1.4, y1: 2.1, kind: 'window', cols: 1, rows: 2 },
  { id: 's3', at: 'z', c: 4.9, t: .2, a: 4.85, b: 5.85, y0: .9, y1: 2.1, kind: 'window', cols: 2, rows: 3 },
  // between the rooms
  { id: 'valv', at: 'z', c: 1.1, t: .12, a: -3.3, b: -2, y0: 0, y1: 2.15, kind: 'arch' },
  { id: 'gangvalv', at: 'x', c: 0, t: .12, a: -.22, b: .7, y0: 0, y1: 2.12, kind: 'arch' },
  { id: 'koksdorr', at: 'x', c: 0, t: .12, a: 3.35, b: 4.25, y0: 0, y1: 2.05, kind: 'door' },
  { id: 'skafferidorr', at: 'x', c: -1.72, t: .12, a: 1.55, b: 2.35, y0: 0, y1: 2, kind: 'door', hung: [-1.83, 2.37, -1.63] },
  { id: 'arbetsdorr', at: 'z', c: -.36, t: .12, a: .9, b: 1.75, y0: 0, y1: 2.05, kind: 'door', hung: [.9, -.45, 1.66] },
  { id: 'sovdorr', at: 'z', c: -.36, t: .12, a: 3.5, b: 4.32, y0: 0, y1: 2.05, kind: 'door', hung: [3.5, -.45, 1.5] },
  { id: 'baddorr', at: 'z', c: 1.19, t: .06, a: 2.85, b: 3.6, y0: 0, y1: 2.05, kind: 'door', hung: [2.86, 1.25, -1.62] },
  { id: 'barndorr', at: 'x', c: 4.46, t: .12, a: .02, b: .84, y0: 0, y1: 2.05, kind: 'door', hung: [4.57, .86, -1.5] },
  { id: 'balkong', at: 'x', c: 0, t: .12, a: -2.5, b: .95, y0: L, y1: 4.75, kind: 'arch' },
  { id: 'vindsdorr', at: 'x', c: 0, t: .12, a: 1.5, b: 2.3, y0: L, y1: L + 1.92, kind: 'door', hung: [-.09, 1.5, 3.1] },
]
export const opening = id => OPENINGS.find(o => o.id === id)

// The stove and the fireplace share one block of masonry between the big room and the kitchen; the stairs and their hole
export const HEARTH = { x0: -5.6, x1: -3.6, z0: .3, z1: 1.9, stack: { x0: -5.2, x1: -4, z0: .4, z1: 1.7 }, top: 7.7 }
export const STAIR = { x0: 1.5, x1: 2.4, foot: 4.3, head: 1.35, steps: 14 }
export const CHIMNEY = { x: 6.5, z: -.95 } // the bedroom's tiled stove, up through the loft
// Outside: the porch, the terrace by the veranda, and their steps ({ x0, x1, z0, z1, from, to }: from z0 or x0 to the other end)
export const PORCH = { x0: -.2, x1: 2.2, z0: 5, z1: 6.7, y: -.04 }
export const DECK = { x0: -1.2, x1: 3.6, z0: -7.9, z1: -5, y: -.06 }
export const JETTY = { x0: 1.1, x1: 3, z0: -42, z1: -24, y: -2.28, head: { x0: -.6, x1: 4.7, z0: -44.4 } }
export const SAUNA = { x0: 9.5, x1: 14.5, z0: -20.5, z1: -16.7, y: -1.02, wall: 11.9, door: [-19.2, -18.35], inner: [-18, -17.25], porch: 1.7 }
export const WATER = -2.75
// (x-runs climb along x, z-runs along z; y0 at the low coordinate, y1 at the high one)
const STEPS = [
  { x0: .1, x1: 1.9, z0: PORCH.z1, z1: PORCH.z1 + 1, y0: PORCH.y, y1: HOUSE.ground, along: 'z', n: 3 },
  { x0: .4, x1: 2.6, z0: DECK.z0 - 1, z1: DECK.z0, y0: HOUSE.ground, y1: DECK.y, along: 'z', n: 3 },
]
export { STEPS }

// ---------- the ground ----------
const wave = (x, z) => Math.sin(x * .21 + z * .13) * .5 + Math.sin(x * .09 - z * .17 + 1.7) * .7 + Math.sin(x * .37 + 2.1) * Math.sin(z * .31) * .35
// where the shore is, going north along x
export const shoreAt = x => -27.6 + Math.sin(x * .13 + .6) * 2.2 + Math.sin(x * .31) * .8 - smooth(10, 40, Math.abs(x)) * 5
// Places kept level: { x, z, r (level), out (where the ground is itself again), y }
const PADS = [
  { x: 12, z: -18.6, r: 3.8, out: 7, y: SAUNA.y - .3 }, { x: -13.6, z: -24.8, r: 3, out: 6, y: -2.35 }, { x: -13.8, z: 5.6, r: 3, out: 5.5, y: -.5 }, { x: -17.6, z: -5, r: 1.6, out: 4, y: -.45 },
  { x: 13.8, z: 6.5, r: 5, out: 8, y: -.55 }, { x: 5.5, z: 15.5, r: 4.5, out: 8, y: -.5 }, { x: -7.5, z: -14.6, r: 2.6, out: 5, y: -.75 },
]
export function groundAt(x, z) {
  // round the house level; down to the shore; rising into the woods
  const far = smooth(11, 30, Math.hypot(x * .85, (z + 1) * .9)), d = z - shoreAt(x)
  let y = HOUSE.ground + wave(x, z) * .34 * far + smooth(16, 60, z) * 2.2 + smooth(18, 60, Math.abs(x)) * smooth(-30, -8, z) * 1.8
  const slope = 1 - smooth(0, 15.5, d)
  y += (WATER + .12 - y) * slope
  if (d < 0) y = WATER + .12 + d * .2 - Math.min(8, d * d * .012)
  // smooth backs of granite by the water
  y += Math.max(0, Math.sin(x * .33 + 1) * Math.cos(z * .27 + x * .1)) * .75 * smooth(-5, 2, d) * (1 - smooth(6, 14, d)) * smooth(3, 8, Math.abs(x - 2))
  for (const p of PADS) { const k = 1 - smooth(p.r, p.out, Math.hypot(x - p.x, z - p.z)); if (k > 0) y += (p.y - y) * k }
  return y
}
// the trodden ways, as lines of [x, z]: gravel from the road, a path to the water and to each house
export const PATHS = [
  { w: 2.9, gravel: true, pts: [[34, 78], [19, 61], [9.5, 45], [5.8, 30], [6.2, 22], [6, 15.5], [4, 11.4], [1.2, 9.4], [1, 7.6]] },
  { w: 1.0, pts: [[1.5, -8.9], [1.4, -12], [2.6, -17], [1.8, -23], [2, -28.4]] },
  { w: .8, pts: [[2.4, -16], [6, -17.6], [7.8, -18.7]] }, { w: .75, pts: [[1.7, -22.6], [-5, -23.6], [-10.6, -24.4]] },
  { w: .9, pts: [[1.6, 9.2], [-5, 8.4], [-10.4, 5.8]] }, { w: .7, pts: [[-10.4, 5.8], [-11.8, 1], [-16, -4.2]] },
  { w: .8, pts: [[3.6, 11], [8, 8.6], [10.4, 7]] }, { w: .7, pts: [[1.3, -11.5], [-3, -13.8], [-5.8, -14.4]] },
]
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t) }
// how much of a path (0..1) there is at (x, z), and of gravel
export function pathAt(x, z, gravel = false) {
  let k = 0
  for (const p of PATHS) if (!!p.gravel === gravel) for (let i = 1; i < p.pts.length; i++) { const d = segD(x, z, p.pts[i - 1], p.pts[i]); if (d < p.w) k = Math.max(k, 1 - smooth(p.w * .36, p.w * .68, d + Math.sin(x * 3.1 + z * 2.3) * .06)) }
  return k
}

// ---------- the lamps and the fires ----------
// [x, y, z, strength, radius of the shade, id]: what the baked light comes from (cabinlight.js), and where the models hang them
export const LAMPS = [
  [-6.55, 1.5, -3.95, 1.5, .17, 'golvlampa'], [-1.4, 1.72, -3.2, 1.9, .2, 'matbord'], [-5.45, 1.18, -4.5, .55, .12, 'skank'], [-.36, 1.42, -.55, .4, .08, 'piano'], [-1, 3.62, -.8, .5, .8, 'slinga'],
  [-4.35, 1.95, 3.1, 1.8, .2, 'kok'], [-6.1, 1.42, 4.6, .6, .2, 'bank1'], [-2.8, 1.42, 4.6, .6, .2, 'bank2'], [-.86, 2.22, 2.1, .9, .07, 'skafferi'],
  [.8, 2.02, 2.7, 1.1, .13, 'hall'], [2.6, 1.72, -.18, .7, .1, 'gang'],
  [2.15, 1.22, -4.45, 1.2, .1, 'skrivbord'], [2.95, 1.5, -.75, 1.5, .14, 'laslampa'],
  [6.72, 1.08, -3.68, .7, .11, 'sang1'], [6.72, 1.08, -1.52, .7, .11, 'sang2'],
  [2.72, 1.78, 2.75, 1.1, .12, 'bad'], [5.6, 2.0, 1.6, 1.1, .2, 'barn'], [6.2, 1.02, .98, .35, .1, 'svamp'],
  [-3.75, 2, -6.5, 1.1, .2, 'veranda'], [-1.7, 2.1, -7.4, .35, .5, 'verandaslinga'],
  [5.7, L + 1.35, -2.4, 1.3, .16, 'loft'], [4.3, L + 1.12, 2.75, .7, .08, 'symaskin'], [2.8, L + 2.5, 0, .5, .6, 'loftslinga'], [-2.4, L + 1.9, 2.1, 2.2, .06, 'vind'],
  [1.95, 1.85, 5.25, 2, .1, 'port'], [-.75, 1.85, -5.2, .7, .1, 'terrass'], [9.3, .95, -17.6, .7, .1, 'bastuport'], [10.8, .75, -17.2, 1.1, .1, 'bastukammare'], [14.05, .5, -19.9, .7, .1, 'laven'], [-12.1, 1.5, 7.4, 1.1, .1, 'vedbod'],
]
export const FIRES = [
  [-4.6, .62, .42, 2.2, .22, 'brasa'], [-4.98, .62, 2.02, .5, .1, 'spis'], [6.12, .42, -1.18, .5, .08, 'kakelugn'], [13.6, -.35, -17.6, 1.4, .12, 'bastuugn'], [-7.5, -.45, -14.6, 1.5, .25, 'eldstad'],
]
export const lamp = id => { const l = LAMPS.find(l => l[5] === id); if (!l) throw new Error(`no lamp ${id}`); return l }

// ---------- what stands about: [x0, x1, z0, z1], or { x, z, r }. Its builder reads the same box ----------
export const THINGS = {
  stuga: {
    soffa: [-5.95, -3.7, -3.2, -2.25], soffbord: [-5.35, -4.25, -1.65, -1.02], fatolj: { x: -6.35, z: -1.05, r: .44 }, gungstol: { x: -3.42, z: -.62, r: .36 }, golvlampa: { x: -6.62, z: -3.98, r: .14 },
    skank: [-6.2, -4.75, -4.78, -4.32], bord: [-1.84, -.96, -4.2, -2.3], bank1: [-2.36, -2.06, -4.1, -2.4], bank2: [-.74, -.44, -4.1, -2.4], piano: [-.66, -.06, -1.78, -.36], pall: { x: -.98, z: -1.07, r: .19 },
    moraklocka: [-1.78, -1.32, .76, 1.04], hylla: [-1.2, -.12, .76, 1.04], vedlar: [-6.98, -5.7, .4, 1.04], korg: { x: -3.35, z: .72, r: .24 },
  },
  kok: { bank: [-6.98, -1.98, 4.18, 4.8], kyl: [-1.95, -1.3, 4.1, 4.8], skap: [-6.95, -5.68, 1.16, 1.62], bord: [-6.95, -6.2, 2.35, 3.35], stol1: { x: -5.92, z: 3.0, r: .2 }, stol2: { x: -6.5, z: 2.02, r: .18 }, vedkorg: { x: -3.38, z: 1.62, r: .2 } },
  skafferi: { n: [-1.66, -.06, 1.16, 1.48], o: [-.42, -.06, 1.48, 2.75], s: [-1.66, -.06, 2.74, 3.05] },
  hall: { bank: [.06, .42, 1.5, 2.9], paraply: { x: .26, z: 3.12, r: .13 }, trappa: [1.5, 2.4, 1.3, 1.45], stolpe: [1.46, 1.54, 1.35, 4.3] },
  gang: { byra: [1.95, 3.25, -.3, .06] },
  arbetsrum: { bord: [.85, 2.55, -4.78, -4.08], stol: { x: 1.6, z: -3.6, r: .26 }, hylla: [.06, .4, -3.75, -.62], glob: { x: .5, z: -4.4, r: .27 }, radio: [2.62, 3.2, -3.6, -2.2], fatolj: { x: 2.62, z: -1.3, r: .42 } },
  sovrum: { sang: [4.95, 7, -3.42, -1.78], nd1: [6.5, 7, -3.92, -3.46], nd2: [6.5, 7, -1.74, -1.3], garderob: [3.32, 3.86, -3.7, -2.05], toalettbord: [4.5, 5.7, -4.8, -4.32], pall: { x: 5.1, z: -4.02, r: .18 }, kista: [4.4, 4.86, -3.2, -2.0], kakelugn: { ...CHIMNEY, r: .44 } },
  bad: { kar: [3.66, 4.38, 2.75, 4.5], toa: [2.52, 3.16, 4.02, 4.42], handfat: [2.52, 2.98, 2.3, 3.2], tvatt: [3.8, 4.4, 1.26, 1.86] },
  barn: { vaning: [6.08, 7, 2.72, 4.78], bord: [6.42, 7, 1.12, 2.5], hylla: [4.52, 4.86, 1.75, 3.35], garderob: [5.85, 6.98, -.3, .24], hast: { x: 5.1, z: 3.85, r: .3 } },
  veranda: { soffa: [-6.18, -5.45, -7.45, -5.75], bord: { x: -4.75, z: -6.55, r: .4 }, stol1: { x: -4.35, z: -5.65, r: .32 }, stol2: { x: -3.7, z: -6.95, r: .32 }, vaxter: [-6.1, -1.45, -7.88, -7.56] },
  loft: { sang: [6.05, 6.98, -1.1, 1.1], sybord: [3.8, 5.05, 2.45, 3.05], stol: { x: 4.4, z: 2.1, r: .2 }, vavstol: [3.1, 4.6, -3.5, -2.0], spinnrock: { x: 1.15, z: -2.75, r: .3 }, fatolj: { x: 5.6, z: -2.55, r: .42 }, teleskop: { x: 5.55, z: 1.55, r: .22 }, kakelror: { ...CHIMNEY, r: .22 }, hyllaN: [.2, 6.9, -4.8, -3.95], hyllaS: [2.5, 6.9, 3.95, 4.8], halN: [1.46, 1.54, 1.35, 4.8], racke: [0, .1, -2.5, .95] },
  vind: { stock: [-5.25, -3.95, 1.16, 1.75], kistor: [-6.9, -5.4, 2.9, 4.8], lador: [-5.35, -3.4, 3.2, 4.8], hogS: [-3.3, -.2, 3.35, 4.8], docka: { x: -3.35, z: 1.5, r: .22 }, gammalt: [-6.95, -5.4, 1.16, 1.65], spegel: [-1.4, -.6, 2.85, 3.25] },
}
export const boxOf = (room, id) => { const t = THINGS[room][id]; return Array.isArray(t) ? { x: (t[0] + t[1]) / 2, z: (t[2] + t[3]) / 2, w: t[1] - t[0], d: t[3] - t[2], x0: t[0], x1: t[1], z0: t[2], z1: t[3] } : t }

// ---------- the yard ----------
export const YARD = {
  vedbod: { x: -13.8, z: 5.6, w: 4.4, d: 2.6 }, dass: { x: -17.6, z: -5, w: 1.5, d: 1.5 }, bathus: { x: -13.8, z: -25.2, w: 3.6, d: 5 }, vaxthus: { x: 15.8, z: 9.6, w: 2.6, d: 3.6 },
  bil: { x: 6.6, z: 15.8, ry: .12 }, flagga: { x: 6.6, z: -11.2 }, eldstad: { x: -7.5, z: -14.6 }, brunn: { x: -6.4, z: 10.8 }, gunga: { x: -11.6, z: -10.4, ry: .7 }, hangmatta: [[10.6, -6.4], [13.9, -8.3]],
  trad: [[-9.5, 11.6], [-4.2, 13.8], [11.2, 12.8]], bord: { x: -11.2, z: -2.2, ry: .15 }, tork: [[9.4, .6], [9.4, -5]], land: [[12.2, 3.2], [12.2, 5.2], [15, 3.2], [15, 5.2], [12.2, 7.2]],
  hugg: { x: -10.6, z: 7.8 }, grind: { x: 5.9, z: 23.6 }, tunna: { x: -7.75, z: 5.35 }, bikupor: [[17.8, -2.6], [19, -1.6], [18.9, -3.8]], bat: { x: 5.8, z: -37.4 }, roddbat: { x: -8.4, z: -26, ry: .35 },
}
export const BOUNDS = { x0: -24, x1: 24, z0: -44.2, z1: 23.2 }

function groundSolids() {
  const list = [], rect = (x0, x1, z0, z1, a = 0) => { if (x1 - x0 > .01 && z1 - z0 > .01) list.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, a }) }
  // a wall with gaps where one walks through
  const wall = (at, c, t, a, b) => {
    const gaps = OPENINGS.filter(o => o.at === at && Math.abs(o.c - c) < .08 && o.y0 < .1 && o.kind !== 'window').sort((p, q) => p.a - q.a)
    let from = a
    for (const g of [...gaps, { a: b, b }]) { if (g.a < a - .01 || g.a > b + .01) continue; if (at === 'z') rect(from, g.a, c - t / 2, c + t / 2); else rect(c - t / 2, c + t / 2, from, g.a); from = g.b }
  }
  wall('z', -4.9, .2, -7.2, 7.2); wall('z', 4.9, .2, -7.2, 7.2); wall('x', -7.1, .2, -5, 5); wall('x', 7.1, .2, -5, 5)
  wall('x', 0, .12, -4.8, 4.8); wall('z', 1.1, .12, -7, 0); wall('x', -1.72, .12, 1.16, 3.11); wall('z', 3.08, .06, -1.78, 0)
  wall('z', -.36, .12, 0, 7); wall('x', 3.26, .12, -4.8, -.4); wall('x', 2.46, .12, 1.16, 4.8); wall('z', 1.19, .06, 2.4, 4.4); wall('x', 4.46, .12, -.3, 4.8)
  rect(HEARTH.x0, HEARTH.x1, HEARTH.z0, HEARTH.z1); rect(HEARTH.x0 + .1, HEARTH.x1 - .1, HEARTH.z0 - .32, HEARTH.z0)
  for (const [room, set] of Object.entries(THINGS)) if (room !== 'loft' && room !== 'vind') for (const t of Object.values(set)) if (Array.isArray(t)) rect(...t); else list.push({ x: t.x, z: t.z, r: t.r })
  // the veranda's glass walls (its door at the terrace's end), the porch's sides and posts
  const V = ROOMS.veranda.box
  rect(V[0] - .1, V[0], V[2] - .1, -5); rect(V[0] - .1, V[1] + .1, V[2] - .1, V[2]); rect(V[1], V[1] + .1, V[2] - .1, -6.95); rect(V[1], V[1] + .1, -6, -5)
  rect(PORCH.x0 - .05, PORCH.x0 + .05, PORCH.z0, PORCH.z1); rect(PORCH.x1 - .05, PORCH.x1 + .05, PORCH.z0, PORCH.z1); rect(PORCH.x0, .1, PORCH.z1 - .05, PORCH.z1 + .05); rect(1.9, PORCH.x1, PORCH.z1 - .05, PORCH.z1 + .05)
  rect(DECK.x1 - .05, DECK.x1 + .05, DECK.z0, DECK.z1); rect(DECK.x0, .4, DECK.z0 - .05, DECK.z0 + .05); rect(2.6, DECK.x1, DECK.z0 - .05, DECK.z0 + .05)
  // the sauna: its walls, benches and stove
  const S = SAUNA
  rect(S.x0, S.x0 + .2, S.z0, S.door[0]); rect(S.x0, S.x0 + .2, S.door[1], S.z1); rect(S.x1 - .2, S.x1, S.z0, S.z1); rect(S.x0, S.x1, S.z0, S.z0 + .2); rect(S.x0, S.x1, S.z1 - .2, S.z1)
  rect(S.wall - .05, S.wall + .05, S.z0, S.inner[0]); rect(S.wall - .05, S.wall + .05, S.inner[1], S.z1); rect(12.1, 14.3, -20.3, -19.2); rect(13.2, 14.3, -17.95, -16.9); rect(9.7, 11.8, -20.3, -19.85)
  // out in the yard
  const Y = YARD, box = (p, w = p.w, d = p.d) => list.push({ x: p.x, z: p.z, w, d, a: p.ry ?? 0 })
  box(Y.dass); box(Y.vaxthus); box(Y.bil, 1.75, 4.3); box({ x: Y.roddbat.x, z: Y.roddbat.z, ry: Y.roddbat.ry }, 1.4, 3.9); box(Y.bord, 1.9, 1.7)
  { const { x, z, w, d } = Y.vedbod; rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2) }
  { const { x, z, w, d } = Y.bathus; rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2) }
  for (const [x, z] of Y.trad) list.push({ x, z, r: .22 }); for (const p of Y.hangmatta) list.push({ x: p[0], z: p[1], r: .2 }); for (const p of Y.tork) list.push({ x: p[0], z: p[1], r: .08 }); for (const p of Y.bikupor) list.push({ x: p[0], z: p[1], r: .36 })
  for (const [x, z] of Y.land) rect(x - 1.1, x + 1.1, z - .6, z + .6)
  for (const [p, r] of [[Y.flagga, .3], [Y.eldstad, .7], [Y.brunn, .75], [Y.gunga, .9], [Y.hugg, .35], [Y.tunna, .36]]) list.push({ x: p.x, z: p.z, r })
  rect(-24, 4.2, 23.3, 23.7); rect(7.6, 24, 23.3, 23.7)
  return list
}
function upperSolids() {
  const list = [], rect = (x0, x1, z0, z1) => list.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, a: 0 }), door = opening('vindsdorr')
  rect(-.06, .06, -4.8, -2.5); rect(-.06, .06, .95, door.a); rect(-.06, .06, door.b, 4.8); rect(-7, 0, 1.04, 1.16); rect(-7.2, -7, -5, 5); rect(7, 7.2, -5, 5); rect(-7.2, 7.2, -5, -3.95); rect(-7.2, 7.2, 3.95, 5)
  rect(STAIR.x0, STAIR.x1 + .06, STAIR.foot, STAIR.foot + .08); rect(STAIR.x1, STAIR.x1 + .06, STAIR.head, STAIR.foot)
  for (const room of ['loft', 'vind']) for (const t of Object.values(THINGS[room])) if (Array.isArray(t)) rect(...t); else list.push({ x: t.x, z: t.z, r: t.r })
  return list
}

// ---------- walking ----------
export const WALKER = { eye: 1.64, r: .22, speed: 2.7, run: 4.8, step: .42 }
export const SPAWN = { x: 1, z: 11.4, y: HOUSE.ground, yaw: .05, pitch: .06 }
const within = (b, x, z, e = 0) => x >= b.x0 - e && x <= b.x1 + e && z >= b.z0 - e && z <= b.z1 + e
export const onStair = (x, z) => x > STAIR.x0 && x < STAIR.x1 && z > STAIR.head && z < STAIR.foot
const stairAt = z => L * clamp((STAIR.foot - z) / (STAIR.foot - STAIR.head), 0, 1)
const UP = 2.3

// what is underfoot at (x, z) for someone whose feet are at `feet`
export function floorAt(x, z, feet = 0) {
  if (onStair(x, z) && stairAt(z) < feet + .9) return stairAt(z)
  if (feet > UP - .1 && Math.abs(x) < 7 && Math.abs(z) < 4.8 && (x > -.06 || z > 1.1)) return L
  if (within(HOUSE, x, z)) return 0
  const V = ROOMS.veranda.box
  if (x > V[0] - .1 && x < V[1] + .1 && z > V[2] - .1 && z < -4.9) return 0
  if (within(PORCH, x, z)) return PORCH.y
  if (within(DECK, x, z)) return DECK.y
  for (const s of STEPS) if (within(s, x, z)) { const t = (z - s.z0) / (s.z1 - s.z0); return Math.max(groundAt(x, z), s.y0 + (s.y1 - s.y0) * t) }
  if (within(SAUNA, x, z) || x > SAUNA.x0 - SAUNA.porch && x < SAUNA.x0 && z > SAUNA.z0 && z < SAUNA.z1) return SAUNA.y
  const J = JETTY
  if (within(J, x, z) || x > J.head.x0 && x < J.head.x1 && z > J.head.z0 && z <= J.z0) return J.y
  return groundAt(x, z)
}
export function ceilingAt(x, z, feet = 0) {
  if (!within(HOUSE, x, z)) return within(SAUNA, x, z) ? 1.2 : z < -5 && z > -8 && x > -6.3 && x < -1.2 ? 2.2 : Infinity
  if (feet < UP && !(x < 0 && z < 1.1) && !onStair(x, z)) return HOUSE.ceil
  return roofAt(z)
}
// the room somebody at (x, z) with the feet at y is in: its id, 'ute' outdoors
export function roomAt(x, z, y = 0) {
  if (y > UP) { if (x > 0) return 'loft'; if (z > 1.1) return 'vind' }
  if (x > -1.72 && x < 0 && z > 1.1 && z < 3.08) return 'skafferi'
  if (within(SAUNA, x, z)) return 'bastu'
  for (const id of ['stuga', 'kok', 'hall', 'gang', 'arbetsrum', 'sovrum', 'bad', 'barn', 'veranda']) { const [a, b, c, d] = ROOMS[id].box; if (x >= a - .1 && x <= b + .1 && z >= c - .1 && z <= d + .1) return id }
  return 'ute'
}

// trunks: the trees one bumps into (cabinvista.js trunks)
export const createEnv = (trunks = []) => ({ ground: solidGrid([...groundSolids(), ...trunks], 4), upper: solidGrid(upperSolids(), 4) })
const _p = { x: 0, z: 0 }
// where one may stand: not up a ledge, nor out in deep water
const free = (x, z, feet) => { const y = floorAt(x, z, feet); return y - feet < WALKER.step && y > WATER - .35 }
export function stepWalk(me, input, dt, env) {
  const legs = me.legs ??= createLegs(), y0 = me.y, feet = me.y + legs.h, f = input.f || 0, s = input.s || 0, len = Math.hypot(f, s)
  if (len > 1e-4) {
    const v = (input.run ? WALKER.run : WALKER.speed) * legsPace(legs) * (onStair(me.x, me.z) ? .45 : 1) * dt / len, sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), r = WALKER.r
    const nx = clamp(me.x + (-sin * f + cos * s) * v, BOUNDS.x0 + r, BOUNDS.x1 - r), nz = clamp(me.z + (-cos * f - sin * s) * v, BOUNDS.z0 + r, BOUNDS.z1 - r)
    const grid = feet > UP - .1 ? env.upper : env.ground
    // (beside the stairs' upper half there is no floor to step off onto, or up from)
    grid.push(nx, nz, r, _p); grid.push(_p.x, _p.z, r, _p)
    let { x, z } = _p
    if (onStair(me.x, me.z) && me.y > .5) x = clamp(x, STAIR.x0 + r, STAIR.x1 - r)
    if (free(x, z, feet)) { me.x = x; me.z = z } else if (free(x, me.z, feet)) me.x = x; else if (free(me.x, z, feet)) me.z = z
  }
  const to = floorAt(me.x, me.z, feet)
  if (legs.up) { me.y = to; legsFloor(legs, me.y - y0) } else me.y += (to - me.y) * Math.min(1, dt * 14)
  me.lift = Math.min(legsStep(legs, input, dt), ceilingAt(me.x, me.z, me.y) - me.y - WALKER.eye - .08)
}
