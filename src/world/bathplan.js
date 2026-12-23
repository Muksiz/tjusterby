// Borgå simhall from the inside (issue #427): the plan. Far bigger than the building on the map, 1 unit = 1 metre.
// Rooms, the ways between them, the pools, stairs, columns and furniture, and from them what blocks the way, how high
// the floor is, how a visitor walks, wades, swims and dives, and which rooms can be seen from where.
// No DOM, no three.js: assets/bath/ builds the same plan in three.js, bathworld.js runs it.
//
// +z is south (the entrance and the sun at noon), +x east. The pools' deck is y = 0 and the entrance floor, with the aula,
// the locker rooms and the showers, UP above it. Pools lie on both, and on terraces between and above: a pool's y is the deck
// round it, and its water stands WATER under that.
import { LEGS, createLegs, legsStep, legsFloor, legsPace } from './legs.js'
import { solidGrid } from './walk.js'
import { rect, circle, blob, boundsOf, inside, nearestOn } from './bathshapes.js'

export const WATER = -.12, UP = 4.8, TOP = 5.6
// eye and body, walking and swimming (metres, metres a second). step: the highest step up
export const BATHER = { eye: 1.62, r: .27, speed: 3.6, run: 7, swim: 2.3, dash: 3.6, step: .52, chin: .2 }
// the feet of somebody swimming with their eyes `chin` over the water
export const FLOAT = WATER + BATHER.chin - BATHER.eye
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// ---------- the rooms ----------
// box: [x0, x1, z0, z1]; y: its floor, h: up to its ceiling; tall: walked on both storeys; always: how much of its lamps
// burn by day too (rooms without a window); windows: { side: 'n' | 's' | 'e' | 'w', a: [from, to], y: [from, to] over the
// floor, n: panes across, arch }; sky: skylights in a flat ceiling [x0, x1, z0, z1]; name: what the HUD calls it
export const ROOMS = {
  hall: { name: 'Stora hallen', box: [-50, 50, -62, 0], y: 0, h: 15, crown: 25, tall: true, custom: 'roof', windows: [
    { side: 'n', a: [-4, 49], y: [.5, 14.2], n: 18, bars: 4 }, { side: 'n', a: [-36, -6], y: [6.4, 14.2], n: 10, bars: 2 }, { side: 'n', a: [-49, -38], y: [9.8, 14.2], n: 4, bars: 1 },
    { side: 's', a: [-48, 48], y: [11, 14.4], n: 32, bars: 1 }, { side: 'w', a: [-60, -30], y: [9.6, 14.2], n: 10, bars: 1 }, { side: 'w', a: [-26, -2], y: [5.6, 14.2], n: 8, bars: 3 },
    { side: 'e', a: [-60, -20], y: [9.8, 14.2], n: 13, bars: 1 }] },
  aula: { name: 'Aulan', box: [-6, 42, .6, 28], y: UP, h: 5.4, windows: [{ side: 's', a: [-5, 13.6], y: [.3, 5], n: 7, bars: 1 }, { side: 's', a: [20.4, 41], y: [.3, 5], n: 8, bars: 1 }, { side: 'e', a: [3, 26], y: [.6, 4.8], n: 9, bars: 1 }],
    sky: [[4, 8, 8, 12], [16, 20, 8, 12], [28, 32, 8, 12]] },
  gang: { name: 'Korridoren', box: [-49.5, -6.6, 23.5, 28], y: UP, h: 3.2, windows: [{ side: 's', a: [-48, -8], y: [.9, 2.8], n: 16, bars: 0 }] },
  dOmk: { name: 'Damernas omklädningsrum', box: [-27.6, -7, 12, 23], y: UP, h: 3.2, sky: [[-26.6, -25.2, 14, 20], [-22.9, -21.5, 14, 20], [-17.4, -14.6, 14, 20], [-9.8, -8.4, 14, 20]] },
  hOmk: { name: 'Herrarnas omklädningsrum', box: [-49.5, -28.9, 12, 23], y: UP, h: 3.2, sky: [[-31.3, -29.9, 14, 20], [-35, -33.6, 14, 20], [-41.9, -39.1, 14, 20], [-48.1, -46.7, 14, 20]] },
  dDusch: { name: 'Damernas duschar', box: [-21.6, -7, .6, 11.4], y: UP, h: 3.2, sky: [[-19.6, -16.6, 3, 9], [-14.6, -11.8, 3, 9]] },
  hDusch: { name: 'Herrarnas duschar', box: [-49.5, -34.9, .6, 11.4], y: UP, h: 3.2, sky: [[-39.9, -36.9, 3, 9], [-44.7, -41.9, 3, 9]] },
  dBastu: { name: 'Bastun', box: [-28.1, -22, 5.4, 11.4], y: UP, h: 2.9, always: .8 },
  dAnga: { name: 'Ångbastun', box: [-27.6, -22, .6, 4.8], y: UP, h: 2.8, always: .9 },
  hBastu: { name: 'Bastun', box: [-34.5, -28.4, 5.4, 11.4], y: UP, h: 2.9, always: .8 },
  hAnga: { name: 'Ångbastun', box: [-34.5, -28.9, .6, 4.8], y: UP, h: 2.8, always: .9 },
  dom: { name: 'Kupolen', box: [-86, -52, -62, -28], y: 0, h: 4.4, custom: 'dome',
    sky: [[-85, -80, -61, -56], [-85, -80, -34, -29], [-58, -53, -61, -56], [-58, -53, -34, -29]] },
  trapp: { name: 'Solstegen', box: [-86, -52, -92, -64], y: 0, h: 9, tall: true, windows: [{ side: 's', a: [-84, -56], y: [5.2, 8.4], n: 4, gap: 1.6 }], sky: [[-84.6, -79.4, -82, -66], [-64.6, -59.4, -84, -70]] },
  vinter: { name: 'Vinterträdgården', box: [-50, -8, -92, -63.2], y: 0, h: 6, crown: 9.6, custom: 'glasshouse', windows: [{ side: 'n', a: [-49, -9], y: [.4, 5.4], n: 14, arch: true, gap: .5 }, { side: 'e', a: [-83, -64.5], y: [.4, 5.4], n: 6, arch: true, gap: .5 }] },
  kolonnad: { name: 'Pelarsalen', box: [-86, -52, -26, -1], y: 0, h: 4.6, windows: [{ side: 'w', a: [-24, -3], y: [.6, 3.6], n: 5, gap: .9 }], sky: [[-66, -62, -12, -4], [-81, -77, -16, -8]] },
  lutande: { name: 'Snedseglet', box: [-86, -52, 1, 20], y: 0, h: 7, custom: 'lean', windows: [{ side: 'w', a: [5, 14], y: [.3, 6.2], n: 2, bars: 1, gap: .3 }], sky: [[-84, -59, 4.6, 6.2]] },
  gron: { name: 'Gröna salen', box: [52, 80, -62, -42], y: 0, h: 6.6, sky: [[56, 74, -58, -51]] },
  aero: { name: 'Aerobadet', box: [52, 88, -94, -63.2], y: 0, h: 9.5, tall: true, windows: [{ side: 'n', a: [54, 86], y: [.4, 8.6], n: 12, bars: 1 }, { side: 'w', a: [-83, -70], y: [.4, 8.6], n: 5, bars: 1 }], sky: [[58, 82, -86, -71]] },
  spiral: { name: 'Spiralen', box: [52, 74, -39, -19], y: 0, h: 5 },
  lykta: { name: 'Lanternan', box: [54, 74, -38, -20], y: TOP, h: 3.8, windows: [{ side: 'n', a: [54.6, 73.4], y: [.5, 3.5], n: 7 }, { side: 'e', a: [-37.4, -20.6], y: [.5, 3.5], n: 6 }, { side: 's', a: [54.6, 73.4], y: [.5, 3.5], n: 7 }], sky: [[59, 67, -33, -25]] },
  manet: { name: 'Manetbadet', box: [52, 90, -16, 28], y: 0, h: 13, tall: true, custom: 'sea', windows: [{ side: 'e', a: [-15, 27], y: [.6, 12], hex: true }, { side: 's', a: [53, 89], y: [.6, 12], hex: true }] },
  grotta: { name: 'Värmegrottan', box: [-49.5, -30, 1.2, 20], y: 0, h: 3.8, always: 1, custom: 'cave' },
  blakalla: { name: 'Blå källan', box: [-28.5, -8, 1.2, 22], y: 0, h: 4.1, always: 1 },
  vita: { name: 'Vita trappan', box: [-4.5, 10, 1.2, 27], y: 0, h: 4.15, always: 1 },
  neon: { name: 'Rosa porten', box: [13, 27, 1.2, 23.4], y: 0, h: 4.1, always: 1 },
  rosa: { name: 'Rosa porten', box: [17.4, 22.6, 24.2, 27.4], y: 0, h: 3.7, always: 1 },
  // (the ways round: a maze, a canal under glass, a foot bath, a river that goes in a ring, and a place where it is always dusk)
  labyrint: { name: 'Kakellabyrinten', box: [-122, -87.2, -62, -27.2], y: 0, h: 4.2, always: .55, sky: [[-115.4, -112, -55.4, -52], [-103.8, -100.4, -37.9, -34.6], [-98, -94.6, -55.4, -52], [-121, -117.8, -37.9, -34.6], [-109.6, -106.2, -49.6, -46.2]] },
  djungel: { name: 'Regnskogssjön', box: [-122, -87.2, -94, -63.4], y: 0, h: 8.5, crown: 13, custom: 'glasshouse' },
  fot: { name: 'Fotgången', box: [-100.4, -94.6, -26, 7], y: 0, h: 3.4, windows: [{ side: 'w', a: [-25, 6], y: [.5, 3], n: 12, gap: .3 }, { side: 'e', a: [-25, 1], y: [.5, 3], n: 10, gap: .3 }] },
  kanal: { name: 'Långa kanalen', box: [-6.8, 50.8, -91, -83], y: 0, h: 4.8, windows: [{ side: 's', a: [-5.6, 49.6], y: [.35, 4.2], n: 17, arch: true, gap: .6 }, { side: 'n', a: [-5.6, 49.6], y: [.35, 4.2], n: 17, arch: true, gap: .6 }] },
  strom: { name: 'Strömmen', box: [81.2, 112, -62, -40.2], y: 0, h: 6.4, windows: [{ side: 'e', a: [-60.5, -41.7], y: [.5, 5.8], n: 6, gap: .5 }, { side: 'n', a: [90, 110.5], y: [.5, 5.8], n: 6, gap: .5 }], sky: [[90.5, 102.7, -54.6, -47.6]] },
  skymning: { name: 'Skymningsbadet', box: [75.2, 112, -39, -17.2], y: 0, h: 4.4, always: 1 },
  is: { name: 'Kallkällan', box: [30, 50, 1.2, 26], y: 0, h: 4.1, always: 1 },
}
export const ROOM_IDS = Object.keys(ROOMS)
for (const id of ROOM_IDS) Object.assign(ROOMS[id], { id, windows: ROOMS[id].windows ?? [], sky: ROOMS[id].sky ?? [], always: ROOMS[id].always ?? 0 })

// ---------- the ways between them ----------
// at: 'x' or 'z', the axis one walks along through the wall; c: its middle on the other axis; w, h: its opening;
// y: its floor; arch: rounded; wet: water that deep runs through it; see: glass, or a hole one can look through only
const DOOR = 2.15
export const PORTALS = [
  { a: 'aula', b: 'gang', at: 'x', c: 25.75, w: 3.6, h: 2.8, y: UP },
  { a: 'aula', b: 'hall', at: 'z', c: 18, w: 46, h: 4.9, y: UP + .25, see: true, glass: 15 },
  { a: 'gang', b: 'dOmk', at: 'z', c: -17, w: 1.5, h: DOOR, y: UP },
  { a: 'gang', b: 'hOmk', at: 'z', c: -39.5, w: 1.5, h: DOOR, y: UP },
  { a: 'dOmk', b: 'dDusch', at: 'z', c: -14, w: 1.8, h: DOOR, y: UP },
  { a: 'hOmk', b: 'hDusch', at: 'z', c: -42.5, w: 1.8, h: DOOR, y: UP },
  { a: 'dDusch', b: 'dBastu', at: 'x', c: 8.4, w: 1.1, h: DOOR, y: UP },
  { a: 'dDusch', b: 'dAnga', at: 'x', c: 3, w: 1.1, h: DOOR, y: UP },
  { a: 'hDusch', b: 'hBastu', at: 'x', c: 8.4, w: 1.1, h: DOOR, y: UP },
  { a: 'hDusch', b: 'hAnga', at: 'x', c: 3, w: 1.1, h: DOOR, y: UP },
  { a: 'dDusch', b: 'hall', at: 'z', c: -14, w: 2.2, h: 2.4, y: UP },
  { a: 'hDusch', b: 'hall', at: 'z', c: -42.5, w: 2.2, h: 2.4, y: UP },
  { a: 'hall', b: 'dom', at: 'x', c: -45, w: 5, h: 3.9, y: 0, arch: true },
  { a: 'hall', b: 'kolonnad', at: 'x', c: -13, w: 4.4, h: 3.2, y: 0 },
  { a: 'hall', b: 'vinter', at: 'z', c: -40, w: 4.4, h: 4.6, y: 0, arch: true },
  { a: 'hall', b: 'vinter', at: 'z', c: -17, w: 4.4, h: 4.6, y: 0, arch: true },
  { a: 'hall', b: 'vinter', at: 'z', c: -28.5, w: 15, h: 4.8, y: .3, see: true, glass: 6 },
  { a: 'hall', b: 'gron', at: 'x', c: -47, w: 3.6, h: 3, y: 0 },
  { a: 'hall', b: 'spiral', at: 'x', c: -29, w: 4, h: 3.6, y: 0, arch: true },
  { a: 'hall', b: 'manet', at: 'x', c: -9, w: 6, h: 5, y: 0, arch: true },
  { a: 'hall', b: 'grotta', at: 'z', c: -40, w: 2.6, h: 2.7, y: 0, arch: true },
  { a: 'hall', b: 'blakalla', at: 'z', c: -15, w: 3.4, h: 3, y: 0 },
  { a: 'hall', b: 'vita', at: 'z', c: 2.75, w: 9, h: 3.6, y: 0 },
  { a: 'hall', b: 'neon', at: 'z', c: 20, w: 4, h: 3.2, y: 0 },
  { a: 'hall', b: 'is', at: 'z', c: 40, w: 5, h: 3.2, y: 0, arch: true },
  { a: 'dom', b: 'trapp', at: 'z', c: -55, w: 3, h: 3.4, y: 0, arch: true },
  { a: 'trapp', b: 'vinter', at: 'x', c: -70, w: 4, h: 4.4, y: 0 },
  { a: 'dom', b: 'kolonnad', at: 'z', c: -55, w: 3, h: 3.3, y: 0, arch: true },
  { a: 'kolonnad', b: 'lutande', at: 'z', c: -54.6, w: 3.2, h: 3.2, y: 0 },
  { a: 'lutande', b: 'grotta', at: 'x', c: 11, w: 2.6, h: 2.7, y: 0, arch: true },
  { a: 'grotta', b: 'blakalla', at: 'x', c: 3.2, w: 2.2, h: 2.6, y: 0, arch: true },
  { a: 'blakalla', b: 'vita', at: 'x', c: 2.6, w: 1.9, h: 2.8, y: 0 },
  { a: 'vita', b: 'neon', at: 'x', c: 2.6, w: 1.9, h: 2.8, y: 0 },
  { a: 'neon', b: 'rosa', at: 'z', c: 20, w: 2.2, h: 3.3, y: 0, wet: 1.1 },
  { a: 'neon', b: 'is', at: 'x', c: 3.4, w: 2.2, h: 2.8, y: 0 },
  { a: 'is', b: 'manet', at: 'x', c: 14, w: 3.4, h: 3.2, y: 0, arch: true },
  { a: 'gron', b: 'aero', at: 'z', c: 66, w: 4.4, h: 3.4, y: 0, arch: true },
  { a: 'dom', b: 'labyrint', at: 'x', c: -47.7, w: 2.6, h: 3, y: 0, arch: true },
  { a: 'dom', b: 'labyrint', at: 'x', c: -35.9, w: 2.2, h: 2.8, y: 0, arch: true },
  { a: 'trapp', b: 'djungel', at: 'x', c: -87.6, w: 2.6, h: 3, y: 0, arch: true },
  { a: 'djungel', b: 'labyrint', at: 'z', c: -107.5, w: 2.6, h: 3, y: 0, arch: true },
  { a: 'labyrint', b: 'fot', at: 'z', c: -97.5, w: 2.6, h: 2.8, y: 0, arch: true },
  { a: 'fot', b: 'lutande', at: 'x', c: 2.9, w: 2.2, h: 2.7, y: 0 },
  { a: 'fot', b: 'kolonnad', at: 'x', c: -1.9 - .3, w: 1.6, h: 2.6, y: 0, arch: true },
  { a: 'vinter', b: 'kanal', at: 'x', c: -86, w: 2.8, h: 3.2, y: 0, arch: true },
  { a: 'kanal', b: 'aero', at: 'x', c: -86.6, w: 2.8, h: 3.2, y: 0, arch: true },
  { a: 'gron', b: 'strom', at: 'x', c: -45.6, w: 3, h: 3.2, y: 0 },
  { a: 'strom', b: 'skymning', at: 'z', c: 97, w: 3.4, h: 3, y: 0, arch: true },
  { a: 'spiral', b: 'skymning', at: 'x', c: -29, w: 3, h: 3, y: 0, arch: true },
  { a: 'manet', b: 'skymning', at: 'z', c: 80.6, w: 2.6, h: 2.8, y: 0, arch: true },
  { a: 'gron', b: 'spiral', at: 'z', c: 66, w: 3.4, h: 3.2, y: 0 },
  { a: 'spiral', b: 'manet', at: 'z', c: 58, w: 3.4, h: 3.2, y: 0 },
]
// the wall it goes through: lo and hi, the two rooms' faces along `at`; low and high: the room on either side
for (const [i, p] of PORTALS.entries()) {
  const k = p.at === 'x' ? 0 : 2, A = ROOMS[p.a].box, B = ROOMS[p.b].box, first = A[k + 1] <= B[k]
  Object.assign(p, { i, lo: first ? A[k + 1] : B[k + 1], hi: first ? B[k] : A[k], low: first ? p.a : p.b, high: first ? p.b : p.a, floor: p.wet ? -p.wet : p.y })
  p.box = p.at === 'x' ? [p.lo, p.hi, p.c - p.w / 2, p.c + p.w / 2] : [p.c - p.w / 2, p.c + p.w / 2, p.lo, p.hi]
}
export const portalsOf = id => PORTALS.filter(p => p.a === id || p.b === id)
// the side of a room a way through is in
export const sideOf = (p, id) => p.at === 'x' ? (p.low === id ? 'e' : 'w') : (p.low === id ? 's' : 'n')
// the middle and half width of a portal, a wall's face along its side, and the side's own axis
export const faceOf = (room, side) => ({ n: { at: 'z', c: room.box[2], out: -1, a: room.box[0], b: room.box[1] }, s: { at: 'z', c: room.box[3], out: 1, a: room.box[0], b: room.box[1] },
  w: { at: 'x', c: room.box[0], out: -1, a: room.box[2], b: room.box[3] }, e: { at: 'x', c: room.box[1], out: 1, a: room.box[2], b: room.box[3] } })[side]

// ---------- the pools ----------
// outline, holes (islands); depth; slope: { axis, pts: [[along, depth], …] } in place of depth: a beach or steps (two
// depths at one place: a riser); sub: a deeper part inside it; murk: its water's colour (assets/bath/water.js);
// skin: its tiles (assets/bath/skins.js); calm: how still its surface is; bubbles: how much it boils; bare: no curb
const steps = (from, dir, run, depths) => { const pts = [[from, depths[0]]]; depths.forEach((d, i) => { if (i) pts.push([from + dir * run * i, d]); pts.push([from + dir * run * (i + 1), d]) }); return pts }
const byAlong = pts => pts.sort((a, b) => a[0] - b[0])
const round = (x, z, r, depth) => ({ outline: circle(x, z, r), depth: .4, sub: { outline: circle(x, z, r - .55), depth: Math.min(.8, depth), sub: depth > .8 ? { outline: circle(x, z, r - 1.1), depth } : null } })

export const POOLS = [
  { id: 'tavling', room: 'hall', outline: rect(-4, 46, -57, -36), depth: 2, murk: 'blue', skin: 'race', calm: .8 },
  { id: 'lagun', room: 'hall', outline: blob([[-13, -30], [-17, -24.6], [-26, -22.6], [-36, -22.6], [-43.5, -26], [-45.6, -34], [-43.6, -42], [-45.6, -50], [-41, -56.4], [-32, -58], [-22, -56.2], [-14.6, -51.5], [-17.6, -44], [-12.4, -37]]),
    holes: [blob([[-27, -44], [-30, -40], [-35, -41], [-36, -46], [-32, -48.5], [-28, -47.5]]), blob([[-19, -33], [-21, -31.6], [-23, -33], [-22, -35.4], [-19.8, -35.2]])],
    slope: { axis: 'z', pts: [[-59, 1.6], [-40, 1.5], [-30, .85], [-22.2, 0]] }, murk: 'lagoon', skin: 'lagoon', calm: 1 },
  { id: 'barn', room: 'hall', outline: blob([[8, -21], [10, -26.5], [16, -27.4], [23, -26], [26.4, -21], [23, -15.4], [15, -14], [9.4, -15.8]]), depth: .36, murk: 'pale', skin: 'kids', calm: 1.1 },
  // (up on the terraces: the bubble pool over a crescent on the lower step; the cloud pool out over the lagoon, level with
  // the locker rooms; and a round one under the roof, whose water falls nine metres)
  { id: 'bubbel', room: 'hall', ...round(40.5, -25.2, 3, 1.05), y: 3.2, murk: 'pale', skin: 'pearl', calm: 1.5, bubbles: 1 },
  { id: 'kaskad', room: 'hall', outline: blob([[30, -27.6], [32.6, -27.4], [33, -23], [34.4, -20], [38, -20.3], [42.4, -19], [43, -16.4], [40, -14.4], [34, -14.3], [30.4, -16], [29.4, -21]]), y: 1.6, depth: 1.05, murk: 'turquoise', skin: 'azure', calm: 1.3 },
  { id: 'moln', room: 'hall', outline: rect(-46.6, -35.2, -26.5, -11.6), y: UP, depth: 1.2, murk: 'blue', skin: 'white', calm: .7, brink: 'n' },
  { id: 'topp', room: 'hall', ...round(-43.4, -54.6, 3.7, 1.05), y: 9, murk: 'lagoon', skin: 'jade', calm: .8 },
  { id: 'kupol', room: 'dom', ...round(-69, -45, 9.8, 1.4), murk: 'jade', skin: 'jade', calm: .8 },
  { id: 'pelare', room: 'kolonnad', outline: blob([[-81.5, -22.5], [-73, -23.6], [-64, -22.6], [-58.4, -18.4], [-58, -10.6], [-62.4, -7.2], [-66.4, -9.4], [-67.6, -14.6], [-71.4, -16.4], [-75, -14], [-75.6, -8], [-79, -4.6], [-83.4, -6.8], [-84.2, -14]]), depth: 1.35, murk: 'teal', skin: 'cream', calm: .7 },
  { id: 'sned', room: 'lutande', outline: rect(-86, -57.6, 4.2, 15), slope: { axis: 'x', pts: byAlong(steps(-57.6, -1, .45, [.3, .6, .9]).concat([[-59, 1.25], [-86, 1.25]])) }, murk: 'teal', skin: 'cool', calm: .9 },
  ...[-82, -75.5, -69, -62.5].map((x, i) => ({ id: 'nisch' + i, room: 'lutande', outline: rect(x - 1.6, x + 1.6, 15, 19.4), depth: 1.25, murk: 'teal', skin: 'cool', calm: .6, bare: true, open: 'n' })),
  { id: 'sol', room: 'trapp', outline: rect(-86, -57, -84, -64), slope: { axis: 'x', pts: [[-86, 1.2], [-64, 1.2], [-57, 0]] }, murk: 'teal', skin: 'white', calm: .8 },
  { id: 'soltopp', room: 'trapp', outline: rect(-83.4, -69.4, -90.8, -86), y: 2.6, depth: 1.05, murk: 'mint', skin: 'white', calm: .7 },
  { id: 'vinter', room: 'vinter', outline: rect(-43, -14, -84, -73, 2.4), slope: { axis: 'x', pts: byAlong([[-43, 1.5], ...steps(-14, -1, .5, [.35, .7, 1.05]), [-15.5, 1.4]]) }, murk: 'spring', skin: 'sage', calm: .9 },
  { id: 'gron', room: 'gron', outline: rect(56, 73, -59, -49.5), depth: 1.35, murk: 'green', skin: 'moss', calm: .7 },
  // (the bright future as it looked in 2007: a clear pool round a green island, and a round one like a drop beside it)
  { id: 'aero', room: 'aero', outline: blob([[57, -79], [59.6, -86.6], [67, -90], [75, -88.4], [81.4, -89.4], [84.6, -83], [82.4, -76.4], [76, -74.6], [71.6, -71.2], [64, -69.8], [58.4, -72.6]]), holes: [blob([[67.6, -80.6], [69.6, -83.4], [73.6, -83.6], [75.4, -81], [73.6, -78.4], [69.6, -78.2]])],
    slope: { axis: 'z', pts: [[-91, 1.55], [-78, 1.45], [-69.8, .2]] }, murk: 'aero', skin: 'aero', calm: .7 },
  { id: 'droppe', room: 'aero', ...round(80.6, -69.6, 2.7, 1.05), murk: 'aero', skin: 'aero', calm: 1.5, bubbles: 1 },
  { id: 'sjo', room: 'djungel', outline: blob([[-113.6, -76], [-111.8, -84], [-108.4, -88.3], [-101.4, -88.3], [-95.6, -84.6], [-93.6, -78.4], [-96.6, -72.4], [-103, -70.2], [-110, -71]]), holes: [blob([[-97.4, -79], [-98.6, -77.2], [-100.8, -77.4], [-101.4, -79.6], [-99.8, -81.2], [-98, -80.8]])], slope: { axis: 'z', pts: [[-89, 2.1], [-79, 1.6], [-73.4, .9], [-70, .12]] }, murk: 'lake', skin: 'lake', calm: .8 },
  // (the maze's: each in a cell of its own, each another colour)
  { id: 'lab1', room: 'labyrint', outline: rect(-115.6, -111.8, -55.6, -51.8), depth: 1.1, murk: 'turquoise', skin: 'azure', calm: .5 },
  { id: 'lab2', room: 'labyrint', outline: rect(-104, -100.2, -38.1, -34.4), depth: 1.1, murk: 'rose', skin: 'rose', calm: .5 },
  { id: 'lab3', room: 'labyrint', outline: circle(-96.3, -53.7, 1.9), depth: .9, murk: 'amber', skin: 'ember', calm: .5 },
  { id: 'lab4', room: 'labyrint', outline: rect(-121.2, -117.6, -38.1, -34.4), depth: 1.1, murk: 'mint', skin: 'jade', calm: .5 },
  { id: 'lab5', room: 'labyrint', outline: circle(-107.9, -47.9, 1.9), depth: 1.5, murk: 'blue', skin: 'race', calm: .4 },
  { id: 'fot', room: 'fot', outline: rect(-99.6, -97.9, -23.4, 4, .4), depth: .38, murk: 'mint', skin: 'pearl', calm: 1 },
  { id: 'kanal', room: 'kanal', outline: rect(-3, 47, -89.2, -85.6 + .2, .3), slope: { axis: 'x', pts: [[-3, .3], [0, 1.45], [44, 1.45], [47, .3]] }, murk: 'blue', skin: 'cobalt', calm: .7 },
  { id: 'strom', room: 'strom', outline: rect(84.4, 108.8, -59, -43.4, 6), holes: [rect(89.6, 103.6, -54.2, -48.2, 2.6)], depth: 1.25, murk: 'lagoon', skin: 'sol', calm: 1.6, flow: 1.1 },
  { id: 'skym1', room: 'skymning', outline: blob([[80, -34], [86, -36.4], [92, -34.6], [94, -29], [91, -22.6], [85, -20.4], [80.4, -23], [81.6, -28.6]]), depth: 1.3, murk: 'dusk', skin: 'dusk', calm: .6 },
  { id: 'skym2', room: 'skymning', ...round(103.4, -27, 4.6, 1.15), murk: 'peach', skin: 'peach', calm: .7 },
  { id: 'spiral', room: 'spiral', outline: rect(52, 74, -39, -19), depth: .5, murk: 'mint', skin: 'white', calm: .7, bare: true },
  { id: 'manet', room: 'manet', outline: blob([[58, -8], [66, -11.6], [76, -11.4], [82, -6], [82.6, 3], [80, 11], [82, 19], [77, 24], [68, 24.4], [60, 21], [57.6, 13], [60.4, 4]]), slope: { axis: 'z', pts: [[-12, .15], [-7, .9], [2, 1.5], [24.6, 1.5]] }, murk: 'blue', skin: 'sea', calm: 1.5 },
  { id: 'varm', room: 'grotta', outline: blob([[-46.6, 8], [-43, 5], [-37.6, 5.4], [-33.6, 8.4], [-33, 13], [-36.4, 16.8], [-42, 17.4], [-46.4, 14.4]]), depth: .45, murk: 'amber', skin: 'ember', calm: .8,
    sub: { outline: blob([[-45.4, 8.6], [-42.6, 6.2], [-38, 6.6], [-34.8, 9], [-34.2, 12.7], [-37, 15.7], [-41.8, 16.2], [-45.3, 13.8]]), depth: 1 } },
  { id: 'kalla', room: 'blakalla', outline: rect(-26, -10, 5.4, 19.6), slope: { axis: 'z', pts: byAlong(steps(5.4, 1, .45, [.35, .7, 1.05]).concat([[6.75, 1.4], [12, 1.4], [12, 1.75], [19.6, 1.75]])) }, murk: 'turquoise', skin: 'azure', calm: .6 },
  { id: 'vita', room: 'vita', outline: rect(-4.5, 10, 5, 19), slope: { axis: 'z', pts: byAlong([...steps(5, 1, .4, [.32, .62]), [5.8, .95], [18.2, .95], ...steps(19, -1, .4, [.3, .62])]) }, murk: 'turquoise', skin: 'white', calm: .8 },
  { id: 'vitatopp', room: 'vita', outline: rect(-2.6, 8.1, 23.7, 26.2), y: 2, depth: .5, murk: 'turquoise', skin: 'white', calm: .9 },
  { id: 'lyktbad', room: 'lykta', outline: rect(55.2, 58.2, -34, -24.4, .5), y: TOP, depth: .48, murk: 'mint', skin: 'cream', calm: .6 },
  { id: 'neon', room: 'neon', outline: rect(15.8, 24.2, 4.8, 23.4), slope: { axis: 'z', pts: byAlong(steps(4.8, 1, .4, [.35, .72]).concat([[5.6, 1.1], [23.4, 1.1]])) }, murk: 'night', skin: 'night', calm: 1 },
  { id: 'rosa', room: 'rosa', outline: rect(17.4, 22.6, 24.2, 27.4), depth: 1.1, murk: 'rose', skin: 'rose', calm: .8, bare: true },
  { id: 'is1', room: 'is', ...round(40.5, 17.6, 5.2, 1.5), murk: 'ice', skin: 'ice', calm: .5 },
  { id: 'is2', room: 'is', ...round(34.4, 8.4, 2.6, 1.05), murk: 'ice', skin: 'ice', calm: .4 },
  { id: 'is3', room: 'is', ...round(46, 8.6, 2.2, 1.05), murk: 'ice', skin: 'ice', calm: .4 },
]
for (const p of POOLS) { p.bounds = boundsOf(p.outline); p.y ??= 0; p.level = p.y + WATER }
export const POOL = Object.fromEntries(POOLS.map(p => [p.id, p]))

const along = (pts, t) => {
  if (t <= pts[0][0]) return pts[0][1]
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, d] = pts[i - 1], [b, e] = pts[i]; return b - a < 1e-6 ? e : d + (e - d) * (t - a) / (b - a) }
  return pts.at(-1)[1]
}
export const inPool = (p, x, z) => { const b = p.bounds; return x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inside(p.outline, x, z) && !p.holes?.some(h => inside(h, x, z)) }
// how deep a pool's floor is under the deck at (x, z) inside it
export function depthIn(p, x, z) {
  let d = p.slope ? along(p.slope.pts, p.slope.axis === 'x' ? x : z) : p.depth
  for (let s = p.sub; s && inside(s.outline, x, z); s = s.sub) d = s.depth
  return d
}
const poolsIn = Object.fromEntries(ROOM_IDS.map(id => [id, POOLS.filter(p => p.room === id)]))
// the pool at (x, z), on the floor y (pools lie over each other)
export function poolAt(x, z, room = null, y = 0) {
  for (const p of room ? poolsIn[room] : POOLS) if (p.y === y && inPool(p, x, z)) return p
  return null
}
// the pool whose water, or whose bottom, somebody with their feet at y stands or floats in
export function waterAt(x, z, y) {
  for (const p of POOLS) if (y < p.y - .02 && y > p.y - 2.6 && inPool(p, x, z) && y > p.y - depthIn(p, x, z) - .2) return p
  return null
}

// ---------- stairs, terraces, columns ----------
// up: the way they climb; solid down to the ground, but for open ones (thin slabs one can walk under)
export const STAIRS = [
  { id: 'stora', room: 'hall', box: [-32, -24, -15.6, -6], up: 's', y0: 0, y1: UP, n: 28 },
  { id: 'vitaV', room: 'vita', box: [-4.5, .3, 19, 23], up: 's', y0: 0, y1: 2, n: 12 },
  { id: 'vitaH', room: 'vita', box: [5.2, 10, 19, 23], up: 's', y0: 0, y1: 2, n: 12 },
  { id: 'sol', room: 'trapp', box: [-66.4, -60.4, -84, -74.4], up: 'n', y0: -1.2, y1: 2.6, n: 23 },
  { id: 'torn', room: 'manet', box: [86.4, 88.6, 9, 24], up: 'n', y0: 0, y1: 7.6, n: 42 },
  { id: 'kaskad1', room: 'hall', box: [35, 40, -13, -10], up: 'n', y0: 0, y1: 1.6, n: 9 },
  { id: 'kaskad2', room: 'hall', box: [44, 46, -20.6, -17.6], up: 'n', y0: 1.6, y1: 3.2, n: 9 },
  { id: 'topp', room: 'hall', box: [-49.7, -47.6, -48.6, -26.5], up: 'n', y0: UP, y1: 9, n: 26, open: true },
]
// raised floors: open: one can walk under it
export const DECKS = [
  { id: 'balkong', room: 'hall', box: [-50, -6, -6, 0], y: UP, thick: .4, open: true },
  { id: 'moln', room: 'hall', box: [-50, -34, -26.5, -6], y: UP, thick: .4, open: true },
  { id: 'topp', room: 'hall', box: [-50, -38.4, -62, -48.6], y: 9, thick: .4, open: true },
  { id: 'kaskad1', room: 'hall', box: [28, 46, -29.5, -13], y: 1.6 },
  { id: 'kaskad2', room: 'hall', box: [34, 46, -29.5, -20.6], y: 3.2 },
  { id: 'vita', room: 'vita', box: [-4.5, 10, 23, 27], y: 2 },
  { id: 'sol', room: 'trapp', box: [-86, -52, -92, -84], y: 2.6 },
  { id: 'torn', room: 'manet', box: [83.6, 88.6, 4.4, 9], y: 7.6, thick: .3, open: true },
]
// the spiral stair: round (x, z) from r0 to r1, turning by `turn` from angle a0; the hole over it
export const SPIRAL = { x: 63, z: -29, r0: 1.1, r1: 3.36, hole: 3.3, a0: -.6, turn: Math.PI * 2.42, y0: -.5, y1: TOP, n: 33, thick: .24 }
const stairAt = (s, x, z) => {
  const [x0, x1, z0, z1] = s.box
  if (x < x0 || x > x1 || z < z0 || z > z1) return null
  const t = s.up === 's' ? (z - z0) / (z1 - z0) : s.up === 'n' ? (z1 - z) / (z1 - z0) : s.up === 'e' ? (x - x0) / (x1 - x0) : (x1 - x) / (x1 - x0)
  return s.y0 + Math.min(s.n, Math.floor(t * s.n) + 1) / s.n * (s.y1 - s.y0)
}
const inBox = ([x0, x1, z0, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1

// r: round, w: square; flare: how wide its head opens (a mushroom); skin
export const COLUMNS = [
  ...[-48, -41.4, -34.8, -21.2, -14.6, -8].map(x => ({ room: 'hall', x, z: -5.4, r: .34, top: UP - .4, skin: 'pearl' })),
  ...[[-48.9, -8.6], [-35, -9.4], [-35, -20.4], [-48.9, -21.6]].map(([x, z]) => ({ room: 'hall', x, z, r: .34, top: UP - .4, skin: 'pearl' })),
  ...[[-48.4, -61], [-39.4, -61], [-48.9, -49.4]].map(([x, z]) => ({ room: 'hall', x, z, r: .42, top: 8.6, skin: 'pearl' })),
  ...[[-73.6, -19.6], [-64.6, -17.4], [-79.8, -18.2]].map(([x, z]) => ({ room: 'kolonnad', x, z, r: .78, skin: 'cream' })),
  ...[[-71.2, -10.6], [-55.4, -20.8], [-63.6, -4]].map(([x, z]) => ({ room: 'kolonnad', x, z, r: .78, skin: 'cream' })),
  ...[56, 62, 68, 74].map(x => ({ room: 'gron', x, z: -47, r: .56, top: 3.5, skin: 'moss' })),
  ...[[-22, 9.6], [-14, 9.6], [-22, 15.6], [-14, 15.6]].map(([x, z]) => ({ room: 'blakalla', x, z, r: .42, flare: 1.9, skin: 'azure' })),
  ...[[-72.4, -69.6], [-72.4, -77.4], [-80, -73.4]].map(([x, z]) => ({ room: 'trapp', x, z, w: 1.7, skin: 'white' })),
  ...[[2, 7], [2, 17], [14, 7], [14, 20], [26, 7], [26, 17], [38, 7], [38, 14]].map(([x, z]) => ({ room: 'aula', x, z, r: .3, skin: 'pearl' })),
  { room: 'spiral', x: SPIRAL.x, z: SPIRAL.z, r: SPIRAL.r0, top: TOP + 3.8, skin: 'white', core: true },
  ...[[84, 4.8], [84, 8.6], [88.2, 4.8]].map(([x, z]) => ({ room: 'manet', x, z, r: .16, top: 7.3, skin: 'steel' })),
]

// the dome room's arcade: the wall between the pool and the walk round it, n arches in it
export const ROTUNDA = { x: -69, z: -45, r: 12.6, thick: .9, n: 12, w: 3.4, h: 3.5, top: 4.4, crown: 12, eye: 2.3 }
// the big slide: the middle of its tube from the tower into the water
export const SLIDE = { r: .72, start: [84, 8.05, 6.7], pts: [[84, 8.05, 6.7], [81, 7.7, 6.6], [77, 7.2, 5], [73.4, 6.7, .4], [68.6, 6.1, -3.4], [63.6, 5.5, -.6], [63, 4.9, 5], [67.4, 4.3, 8.8], [73, 3.7, 8.4], [77.4, 3.1, 11.6], [76.6, 2.45, 17], [71.6, 1.75, 19.6], [66.6, 1.05, 17], [65, .5, 12.4], [65.2, .22, 9.6]], speed: 7.5 }

// ---------- the furniture ----------
// kind; x, z; ry: its turn; w, d or r: the floor it takes (else FOOT's); y: what it stands on if not the floor; free: nothing blocked
export const FOOT = { lounger: [.72, 1.95], table: { r: .42 }, chair: { r: .24 }, bench: [1.8, .42], stool: { r: .2 }, start: [.6, .7], pot: { r: .42 }, bin: { r: .2 }, guard: [1.1, 1.3], pillar: { r: .3 }, rail: null, ring: null, shower: null, sink: null }
// the maze's inner walls: between the cells across (a) and down (b)
export const MAZE = { a: ['11011', '01110', '11011', '10111', '01101', '11110'], b: ['101101', '110111', '011011', '111110', '101101'] }
export const ITEMS = []
const put = (room, kind, x, z, ry = 0, more = {}) => { ITEMS.push({ room, kind, x, z, ry, ...more }) }
const HALF = Math.PI / 2
{ // the aula
  put('aula', 'desk', 5, 17.6, 0, { w: 9, d: 1.1 })
  put('aula', 'deskback', 5, 21.4, 0, { w: 9, d: .5 })
  put('aula', 'totem', 11.99, 20.2, -HALF, { w: 1.1, d: .16 })
  put('aula', 'gates', -4.4, 22.4, 0, { free: true })
  put('aula', 'sofa', -4.9, 17.2, HALF, { w: 4.6, d: 1.15 })
  put('aula', 'sofa', -1.4, 13.3, 0, { w: 3.4, d: 1.15 })
  put('aula', 'lowtable', -1.7, 16.6, 0, { w: 1.5, d: .9 })
  put('aula', 'rug', -2.4, 16.4, 0, { free: true })
  put('aula', 'counter', 33.6, 21, 0, { w: 11, d: .95 })
  put('aula', 'counterback', 33.6, 26.4, 0, { w: 11, d: .7 })
  put('aula', 'glasscase', 27, 23, HALF, { w: 2.4, d: .8 })
  for (const [i, [x, z]] of [[24.5, 3.6], [29.5, 3.2], [34.5, 3.6], [39.4, 3.2], [23.6, 9.6], [30.2, 13], [35, 9.6], [39.2, 17], [24, 15.6]].entries()) {
    put('aula', 'table', x, z, 0, { laid: i % 3 })
    const n = i % 2 ? 4 : 3
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + i; put('aula', 'chair', x + Math.sin(a) * .85, z + Math.cos(a) * .85, a + Math.PI) }
  }
  put('aula', 'board', 15.6, 6.4, 0, { w: 2.6, d: .3 })
  put('aula', 'shop', 12.4, 23.4, HALF, { w: 3.4, d: .8 })
  put('aula', 'trophies', -5.7, 8, HALF, { w: 4.4, d: .5 })
  for (const [x, z, s] of [[-4.8, 11.2, 1.1], [-4.6, 21.8, .9], [12.4, 18, 1], [21.6, 26.4, 1.15], [12.6, 26.6, 1.15], [40.8, 1.8, 1], [-4.8, 1.8, 1.1], [20.4, 2, .9], [28.2, 19.4, .8]]) put('aula', 'pot', x, z, 0, { s })
  for (const x of [1, 7, 13]) put('aula', 'viewbench', x, 2.4, 0, { w: 2.6, d: .55 })
  put('aula', 'bin', 40.9, 19.6); put('aula', 'bin', 13.2, 14.8)
}
{ // the corridor, the locker rooms and the showers: the men's mirror the women's
  for (const x of [-12, -23, -33, -45]) put('gang', 'bench', x, 27.3, 0, { w: 2.2, d: .42 })
  put('gang', 'pot', -28.4, 27.2, 0, { s: .9 }); put('gang', 'pot', -7.4, 27.3, 0, { s: .8 }); put('gang', 'hooks', -28.2, 23.7, 0, { w: 6, d: .2 })
  for (const [who, X, s] of [['d', -27.6, 1], ['h', -28.9, -1]]) {
    const O = who + 'Omk', D = who + 'Dusch', B = who + 'Bastu', A = who + 'Anga', x = o => X + s * o
    put(O, 'lockers', x(.28), 16.8, s * HALF, { w: 7.2, d: .52, single: true })
    for (const o of [3.6, 7.2, 16.4]) put(O, 'lockers', x(o), 16.8, s * HALF, { w: 7.2, d: 1.04, mine: o === 7.2 })
    put(O, 'lockers', x(20.32), 16.8, -s * HALF, { w: 7.2, d: .52, single: true })
    for (const o of [1.85, 5.4, 18.4]) for (const z of [15, 18.6]) put(O, 'bench', x(o), z, HALF, { w: 2.6, d: .4 })
    put(O, 'screen', x(10.6), 21.2, 0, { w: 3.6, d: .16 })
    put(O, 'vanity', x(9.2), 12.34, 0, { w: 4.6, d: .62 })
    put(O, 'vanity', x(4.2), 12.34, 0, { w: 3.6, d: .62 })
    put(O, 'mirrorwall', x(18.6), 12.06, 0, { w: 3, d: .1 })
    put(O, 'swimdryer', x(16), 12.3, 0, { w: .5, d: .45 }); put(O, 'bin', x(6.6), 12.5); put(O, 'pot', x(12), 22.4, 0, { s: .75 })
    // the showers: rows along both long walls and either side of two walls standing in the room
    for (const o of [9.6, 16.6]) {
      put(D, 'showerwall', x(o), 6, HALF, { w: 4.4, d: .24 })
      for (const z of [4.4, 5.9, 7.4]) for (const e of [-1, 1]) put(D, 'shower', x(o) + e * .12, z, e * HALF)
    }
    for (const o of [7.4, 9, 10.6]) put(D, 'shower', x(o), 11.4, Math.PI)
    for (const o of [7.4, 9, 10.6]) put(D, 'shower', x(o), .6, 0)
    put(D, 'stalls', x(19.75), 6.6, -s * HALF, { w: 4.8, d: 1.7 })
    put(D, 'sinks', x(16.8), .95, 0, { w: 2.4, d: .5 })
    put(D, 'towels', x(16.7), 11.1, Math.PI, { w: 2.4, d: .3 })
    // the sauna: the great stove in the middle, benches in two steps round it on three sides (low: how long the lower is)
    put(B, 'saunabench', x(.1), 8.4, s * HALF, { w: 6, d: 1.2, low: 3.6 })
    put(B, 'saunabench', x(2.66), 6, 0, { w: 5.08, d: 1.2, low: 5.08, towel: true }); put(B, 'saunabench', x(2.66), 10.8, Math.PI, { w: 5.08, d: 1.2, low: 5.08 })
    put(B, 'kiuas', x(2.95), 8.4, s * HALF, { r: .9 }); put(B, 'pail', x(4.55), 9.7, .4, { r: .2 })
    put(A, 'steambench', x(.62), 2.7, s * HALF, { w: 4.2, d: 1.24 })
    put(A, 'steambench2', x(2.6), .95, 0, { w: 2.7, d: .7 })
    put(A, 'steamwell', x(3.1), 3.5, 0, { r: .45 })
  }
}
{ // the great hall
  for (let i = 0; i < 8; i++) { const z = -57 + 21 / 16 * (2 * i + 1); put('hall', 'start', -4.5, z, -HALF, { n: i + 1 }); put('hall', 'start', 46.5, z, HALF, { n: i + 1 }) }
  put('hall', 'stand', 21, -32, 0, { w: 38, d: 3 })
  put('hall', 'guard', 10, -34.6, Math.PI); put('hall', 'guard', -10, -40, -HALF)
  for (const x of [-1, 3, 7, 11, 15, 27, 31]) put('hall', 'lounger', x, -8.2, 0)
  for (const [x, z, a] of [[-9, -29, HALF], [-9, -32, HALF], [-9, -35, HALF], [29.4, -10.4, .3], [32, -10.8, .1]]) put('hall', 'lounger', x, z, a)
  for (const [x, z, y, a] of [[-44.6, -9.4, UP, 0], [-42.6, -9.4, UP, 0], [-39.6, -9.4, UP, 0], [-37.6, -9.4, UP, 0], [35.2, -27.6, 3.2, -HALF]]) put('hall', 'lounger', x, z, a, { y })
  for (const [x, z, s] of [[-9.4, -26, 1.3], [-9.2, -20, 1.2], [-33.4, -17, 1.1], [-22.6, -17, 1.1], [29, -8, 1], [44.6, -28, 1.3], [47.8, -4, 1.2], [-47.8, -17.4, 1.1], [5.6, -12, 1], [23.4, -5, 1.1], [-3, -3, 1.1], [48.4, -34.4, 1.1], [27, -30, 1]]) put('hall', 'pot', x, z, 0, { s, palm: s > 1.15 })
  for (const [x, z, y, s] of [[-49, -8, UP, 1.1], [-34.9, -7.2, UP, 1], [-49.2, -61, 9, 1.1], [-39.2, -61.2, 9, 1.2], [45.2, -28.8, 3.2, 1.1], [35, -21.4, 3.2, .9], [28.8, -28.8, 1.6, 1], [45.2, -13.8, 1.6, 1], [28.8, -13.8, 1.6, .9]]) put('hall', 'pot', x, z, 0, { s, y, palm: s > 1.15 })
  put('hall', 'mushroom', 14, -21, 0, { r: .2 })
  put('hall', 'minislide', 21, -23.6, 2.4, { w: 1, d: 2.6 }); put('hall', 'duckboat', 19, -18, .7, { w: 1.4, d: 2 })
  put('hall', 'toybox', 6.4, -16.4, .2, { w: 1.4, d: .8 }); put('hall', 'boards', 1.6, -34.9, 0, { w: 1.8, d: .7 })
  put('hall', 'trough', -43.4, -49.7, 0, { w: 2.4, d: 2.5, y: 9, free: true }); put('hall', 'trough', 40.5, -21.35, 0, { w: 3.6, d: 1.7, y: 3.2, free: true })
  put('hall', 'fallrock', -44, -58.4, .3, { r: 2.2 })
  for (const [x, z, a] of [[8.4, -36, 0], [33.6, -36, 0], [8.4, -57, Math.PI], [33.6, -57, Math.PI]]) put('hall', 'ladder', x, z, a)
  put('hall', 'ladder', -41, -11.6, 0, { y: UP })
  for (const [x, z, a] of [[-24, -23, 0], [-36, -23, 0], [15, -14.1, 0]]) put('hall', 'rail', x, z, a)
  put('hall', 'rail', 40.5, -22.3, 0, { y: 3.2 }); put('hall', 'rail', 38, -14.3, 0, { y: 1.6 }); put('hall', 'rail', -43.4, -58.2, Math.PI, { y: 9 })
  for (const [x, z, a] of [[-49.9, -32, HALF], [49.9, -40, -HALF]]) put('hall', 'buoy', x, z, a)
  for (const x of [-46, -11]) put('hall', 'bench', x, -.6, Math.PI, { w: 3, d: .42, y: 0 })
}
{ // the pool rooms
  for (const [x, z] of [[-83, -59], [-83, -31], [-55, -59.4], [-54.6, -31]]) put('dom', 'pot', x, z, 0, { s: 1.3, palm: true })
  for (const a of [0, 2, 4, 6, 8, 10]) { const b = (a + .5) / 12 * Math.PI * 2; put('dom', 'curvebench', -69 + Math.cos(b) * 15.1, -45 + Math.sin(b) * 15.1, HALF - b, { w: 2.6, d: .5 }) }
  put('dom', 'rail', -59.1, -45, HALF); put('dom', 'rail', -78.9, -45, -HALF)
  put('trapp', 'parapet', -66.75, -79.2, 0, { w: .7, d: 9.6 })
  for (const x of [-57.6, -55.2]) put('trapp', 'lounger', x, -88, Math.PI, { y: 2.6 })
  put('trapp', 'pot', -58, -90.4, 0, { s: 1.4, y: 2.6, palm: true }); put('trapp', 'pot', -84.9, -91, 0, { s: 1, y: 2.6 }); put('trapp', 'pot', -53.4, -81.6, 0, { s: 1.2 })
  put('trapp', 'edgewall', -73, -84.15, 0, { w: 12.6, d: .3 }); put('trapp', 'edgewall', -82.8, -84.15, 0, { w: 6.4, d: .3 }); put('trapp', 'edgewall', -56.2, -84.15, 0, { w: 8.4, d: .3 })
  // the winter garden: beds of plants round the pool, paths between
  for (const [x, z, w, d, k] of [[-28.5, -65.2, 15.4, 2.2, 0], [-46.9, -65.2, 4, 2.6, 1], [-10.6, -66, 3.6, 4, 2], [-47.4, -80, 3.2, 12, 3], [-34, -89.8, 16, 3, 4], [-17, -89.8, 14, 3, 5], [-9.9, -78, 2.6, 12, 6], [-33, -69.6, 7, 1.8, 7], [-21, -69.6, 7, 1.8, 8]]) put('vinter', 'bed', x, z, 0, { w, d, k })
  for (const x of [-38, -30, -22]) put('vinter', 'lounger', x, -86, Math.PI)
  put('vinter', 'bench', -27, -71.4, 0, { w: 2.2, d: .5 }); put('vinter', 'rail', -14.1, -78.5, HALF); put('vinter', 'table', -45, -71.4, 0, { laid: 1 }); put('vinter', 'chair', -45.8, -71, 1.9); put('vinter', 'chair', -44.3, -72, -1)
  put('kolonnad', 'rail', -57.9, -14, HALF); put('kolonnad', 'rail', -72.8, -15.4, Math.PI); for (const [x, z, a] of [[-60.4, -2.6, Math.PI], [-67, -3.2, Math.PI], [-54, -8, -HALF]]) put('kolonnad', 'lounger', x, z, a)
  put('kolonnad', 'pot', -84.6, -24.6, 0, { s: 1.2 }); put('kolonnad', 'pot', -53.4, -24.6, 0, { s: 1.3, palm: true })
  for (const x of [-83, -74, -65]) put('lutande', 'cube', x, 1.9, 0, { w: 1.5, d: .5 })
  put('lutande', 'pot', -53.4, 18.6, 0, { s: 1.3, palm: true }); put('lutande', 'pot', -53, 5, 0, { s: 1 })
  put('gron', 'cube', 60, -43, 0, { w: 2.4, d: .6 }); put('gron', 'cube', 72, -43, 0, { w: 2.4, d: .6 }); for (const z of [-58, -54.6]) put('gron', 'lounger', 76.4, z, -HALF)
  put('gron', 'pot', 53.4, -60.6, 0, { s: 1.2 }); put('gron', 'pot', 78.6, -43.4, 0, { s: 1.3, palm: true }); put('gron', 'rail', 64.5, -49.6, 0)
  put('aero', 'hill', 71.4, -80.9, 0, { free: true }); put('aero', 'aquarium', 55.2, -67, 0, { r: 1.25 }); put('aero', 'aquarium', 85.2, -91.2, 0, { r: 1.25 }); put('aero', 'gelseat', 61, -66.4, 0, { r: .55, c: 0 }); put('aero', 'gelseat', 63, -65.6, 0, { r: .55, c: 1 }); put('aero', 'gelseat', 71.6, -66, 0, { r: .55, c: 2 }); put('aero', 'gelseat', 73.6, -67, 0, { r: .55, c: 0 })
  for (const [x, z, a] of [[54.4, -76, HALF], [54.4, -79.4, HALF], [54.4, -82.8, HALF]]) put('aero', 'aerolounger', x, z, a); put('aero', 'rail', 64, -70.4, 0)
  { // the maze: six by six cells; a wall between two (0), or a doorway in it (1). a: across, b: down; every cell can be reached, most in more ways than one
    const X0 = -122, Z0 = -62, C = 5.8, mid = (o, i) => o + C * (i + .5), wall = (x, z, up) => put('labyrint', 'mazewall', x, z, 0, up ? { w: .36, d: C } : { w: C, d: .36 })
    const door = (x, z, up) => { for (const e of [-1, 1]) put('labyrint', 'mazewall', up ? x : x + e * 2.05, up ? z + e * 2.05 : z, 0, up ? { w: .36, d: 1.7 } : { w: 1.7, d: .36 }); put('labyrint', 'mazehead', x, z, 0, { up, free: true }) }
    MAZE.a.forEach((row, j) => [...row].forEach((v, i) => (v === '1' ? door : wall)(X0 + C * (i + 1), mid(Z0, j), true)))
    MAZE.b.forEach((row, j) => [...row].forEach((v, i) => (v === '1' ? door : wall)(mid(X0, i), Z0 + C * (j + 1), false)))
    for (const [i, j] of [[0, 0], [5, 0], [2, 3], [0, 3], [5, 5]]) put('labyrint', 'pot', mid(X0, i) + (i ? -1.9 : 1.9), mid(Z0, j) + 1.9, 0, { s: 1 })
  }
  // the jungle: the cliff its water falls from, banks thick with green along the walls, boulders on the shore
  put('djungel', 'cliff', -105, -91.3, 0, { w: 12, d: 4.4 }); put('djungel', 'islet', -99.4, -79.2, 0, { free: true })
  for (const [x, z, r] of [[-119.8, -91.6, 2.4], [-114.4, -91.4, 2.3], [-120.4, -85.6, 2.1], [-120.4, -80, 2], [-120.2, -74.6, 2.1], [-120.4, -69.4, 1.9], [-119.6, -65.2, 2.1], [-115.2, -64.8, 1.7], [-111.4, -64.6, 1.3], [-103.6, -64.7, 1.5], [-99.6, -64.8, 1.7], [-94.6, -64.9, 1.9], [-89.4, -65.4, 2.1], [-88.9, -70.6, 1.9], [-88.7, -76, 1.8], [-88.8, -81.4, 1.9], [-96.2, -91.8, 2.2], [-91.6, -92.6, 1.6]]) put('djungel', 'bank', x, z, 0, { r })
  for (const [x, z, r] of [[-114.6, -78.6, .7], [-114, -72.8, .55], [-92.6, -76.2, .75], [-94.4, -71, .6], [-93.2, -83, .8], [-112.8, -87, .9], [-97, -88, .8]]) put('djungel', 'boulder', x, z, x, { r })
  for (const [x, z, a] of [[-104.6, -67.6, Math.PI + .1], [-101.9, -67.4, Math.PI - .12]]) put('djungel', 'lounger', x, z, a)
  for (const z of [-20, -12, -4]) put('fot', 'bench', -95.3, z, HALF, { w: 2.4, d: .42 }); put('fot', 'pot', -95.4, -25.2, 0, { s: .9 }); put('fot', 'pot', -95.4, 6.2, 0, { s: .9 }); put('fot', 'pot', -99.7, 6.2, 0, { s: .9 })
  for (const x of [4, 14, 24, 34, 44]) put('kanal', 'bench', x, -83.7, 0, { w: 2.2, d: .42 }); for (const x of [-1, 9, 19, 29, 39, 48.6]) put('kanal', 'pot', x, -83.8, 0, { s: .85 })
  put('strom', 'pot', 82.6, -60.8, 0, { s: 1.2, palm: true }); put('strom', 'pot', 110.8, -41.6, 0, { s: 1.2, palm: true }); put('strom', 'pot', 82.4, -41.4, 0, { s: 1 }); put('strom', 'ladder', 90, -43.4, 0); put('strom', 'ladder', 102, -59, Math.PI)
  for (const [x, z] of [[92.4, -51.2], [100.8, -51.2]]) put('strom', 'pot', x, z, 0, { s: 1.35, palm: true }); put('strom', 'lounger', 95.4, -51.2, 0); put('strom', 'lounger', 97.8, -51.2, 0)
  for (const [x, z, a] of [[96.4, -36.4, .2], [98.8, -36.8, -.1], [110, -21, -HALF], [110, -23.6, -HALF], [86, -18.6, 0]]) put('skymning', 'lounger', x, z, a)
  for (const [x, z] of [[76.6, -38], [110.6, -37.6], [97.4, -18.6], [76.4, -18.6], [96.6, -30.4]]) put('skymning', 'lanterns', x, z, 0, { r: .45 }); put('skymning', 'pot', 110.6, -18.6, 0, { s: 1.2, palm: true }); put('skymning', 'pot', 93, -37.8, 0, { s: 1 }); put('skymning', 'rail', 94.6, -28, HALF)
  for (const [x, z, a] of [[71.6, -35, -HALF], [71.6, -31, -HALF], [71.6, -27, -HALF], [57.4, -22, Math.PI]]) put('lykta', 'lounger', x, z, a, { y: TOP })
  put('lykta', 'pot', 55.2, -37, 0, { s: 1.2, y: TOP, palm: true }); put('lykta', 'pot', 72.8, -21.4, 0, { s: 1.2, y: TOP }); put('lykta', 'table', 69.4, -29, 0, { y: TOP, laid: 2 })
  for (const [x, z, a] of [[54.6, 6, HALF], [54.6, 9, HALF], [54.6, 18.6, HALF], [54.6, 21.6, HALF], [70, -13.8, 0], [74, -13.8, 0]]) put('manet', 'lounger', x, z, a)
  put('manet', 'coral', 85.4, -10, 0, { r: 1.7 }); put('manet', 'coral', 54.6, 25.4, 1, { r: 1.4 }); put('manet', 'coral', 85, 26, 2, { r: 1.1 }); put('manet', 'rail', 58.1, 12.8, -HALF)
  put('manet', 'minislide', 78, -13.4, .2, { w: 1, d: 2.6, free: true })
  for (const [x, z] of [[-48.4, 2.4], [-31.2, 18.6], [-48.4, 18.8], [-31.4, 6.4], [-40.4, 19.2]]) put('grotta', 'lanterns', x, z, 0, { r: .45 })
  put('grotta', 'cube', -44, 19.4, 0, { w: 3, d: .7 }); put('grotta', 'cube', -48.9, 11, HALF, { w: 4, d: .7 }); put('grotta', 'rail', -33.2, 11.4, HALF)
  put('blakalla', 'cage', -9.7, 18, 0, { free: true }); put('blakalla', 'cube', -18, 21.4, 0, { w: 4, d: .6 }); put('blakalla', 'rail', -20.6, 5.4, Math.PI); put('blakalla', 'rail', -15.4, 5.4, Math.PI)
  put('vita', 'pot', -3.7, 26.2, 0, { s: 1.2, y: 2 }); put('vita', 'pot', 9.2, 26.2, 0, { s: 1.2, y: 2 }); put('vita', 'wedge', 2.75, 21, 0, { w: 4.9, d: 4 })
  for (const s of [-1, 1]) for (const z of [8, 12, 16, 20]) { put('neon', 'pilaster', 20 + s * 6.7, z, 0, { w: .6, d: .9 }); put('neon', 'pot', 20 + s * 6.3, z + 2, 0, { s: 1.15, palm: true }) }
  put('neon', 'rail', 18, 4.9, Math.PI); put('neon', 'rail', 22, 4.9, Math.PI)
  for (const [x, z] of [[31.4, 24.4], [48.6, 24.6], [31.4, 13.6], [48.6, 2.6]]) put('is', 'icelantern', x, z, 0, { r: .5 })
  put('is', 'cube', 40, 25.4, 0, { w: 4, d: .6 }); put('is', 'rail', 40.5, 12.5, Math.PI); put('is', 'rail', 34.4, 5.9, Math.PI); put('is', 'rail', 46, 6.5, Math.PI)
}

// ---------- what one can do ----------
// at: where the eyes go; yaw: what they look at (atan2 of the way away from it, as the walker's)
const SIT = [], sit = (id, room, x, z, at, yaw, label, text, r = 1.35, pitch = -.04) => SIT.push({ id, kind: 'sit', room, x, z, at, yaw, pitch, label, text, r })
sit('soffa', 'aula', -4.4, 17.2, [-4.7, UP + 1.2, 17.6], -HALF - .5, 'Sätt dig och vänta', 'Soffan vid omklädningsrummen: någon tar alltid längre tid på sig', 1.8)
sit('soffa2', 'aula', -1.4, 13.8, [-1.4, UP + 1.2, 13.4], Math.PI + .2, 'Sätt dig i soffan', 'Soffan vid omklädningsrummen', 1.5)
sit('utsikt', 'aula', 7, 2.9, [7, UP + 1.25, 2.4], 0, 'Sätt dig vid fönstret', 'Utsikt över Stora hallen', 1.4, -.22)
sit('kafe', 'aula', 29.5, 4.05, [29.5, UP + 1.22, 4.05], .12, 'Slå dig ner i kaféet', 'Kafé Kallsupen: munk och kaffe 4,50 €', 1.5, -.14)
sit('laktare', 'hall', 21, -30.2, [21, 1.75, -31.6], 0, 'Sätt dig på läktaren', 'Läktaren', 2.2, -.12)
sit('bubbel', 'hall', 40.5, -25.2, [40.5, 3.36, -27.6], Math.PI, 'Sätt dig i bubblet', 'Bubbelpoolen: 36 grader', 2.8, -.05)
for (const [id, room, X, s] of [['dbastu', 'dBastu', -27.6, 1], ['hbastu', 'hBastu', -28.9, -1]]) {
  sit(id, room, X + s * 1.25, 8.4, [X - s * .1, UP + 1.68, 8.4], -s * HALF, 'Sätt dig på laven', 'Bastun: 85 grader', .9, -.1)
  for (const [k, z, a] of [['n', 6.75, Math.PI], ['s', 10.05, 0]]) sit(id + k, room, X + s * 2.9, z, [X + s * 2.9, UP + 1.68, k === 'n' ? 5.8 : 11], a, 'Sätt dig på laven', 'Bastun: 85 grader', .7, -.1)
}
sit('danga', 'dAnga', -26, 2.7, [-26.7, UP + 1.3, 2.7], -HALF, 'Sätt dig i ångan', 'Ångbastun: 45 grader och hundra procents luftfuktighet', 1.6)
sit('hanga', 'hAnga', -30.5, 2.7, [-29.8, UP + 1.3, 2.7], HALF, 'Sätt dig i ångan', 'Ångbastun: 45 grader och hundra procents luftfuktighet', 1.6)
sit('grotta', 'grotta', -39.6, 11.2, [-45.4, .2, 11.2], -HALF, 'Sjunk ner i värmen', 'Värmegrottan: 38 grader, uppvärmd av servrarna', 3.4, .03)
for (const it of ITEMS) if (it.kind.endsWith('lounger')) {
  const y = it.y ?? 0, s = Math.sin(it.ry), c = Math.cos(it.ry)
  sit(`vila${SIT.length}`, it.room, it.x, it.z, [it.x + s * .42, y + .95, it.z + c * .42], it.ry, 'Lägg dig i solstolen', 'Solstolen: ingen har lagt sin handduk här', 1.25, .06)
}
export const SPOTS = [
  ...SIT,
  { id: 'dloyly', kind: 'loyly', room: 'dBastu', x: -23.2, z: 8.6, r: 1.15, label: 'Kasta bad' },
  { id: 'hloyly', kind: 'loyly', room: 'hBastu', x: -33.3, z: 8.6, r: 1.15, label: 'Kasta bad' },
  { id: 'dskap', kind: 'locker', room: 'dOmk', x: -19, z: 16.6, r: 1.1, label: 'Ditt skåp' },
  { id: 'hskap', kind: 'locker', room: 'hOmk', x: -37.5, z: 17, r: 1.1, label: 'Ditt skåp' },
  { id: 'rutsch', kind: 'slide', room: 'manet', x: 84.6, z: 6.7, y: 7.6, r: 1.5, label: 'Åk rutschkanan' },
  ...ITEMS.filter(i => i.kind === 'shower').map((s, i) => ({ id: `dusch${i}`, kind: 'shower', room: s.room, x: s.x + Math.sin(s.ry) * .55, z: s.z + Math.cos(s.ry) * .55, hx: s.x + Math.sin(s.ry) * .36, hz: s.z + Math.cos(s.ry) * .36, r: .75, label: 'Duscha' })),
  { id: 'exit', kind: 'exit', room: 'aula', x: 17, z: 27.2, r: 2.3, label: 'Gå ut till Borgå' },
]
export const SPAWN = { x: 17, y: UP, z: 25.2, yaw: 0, pitch: -.05 }

// ---------- what blocks the way ----------
const storeysOf = r => r.tall ? [0, 1] : [r.y > 2.4 ? 1 : 0]
export const storeyAt = y => y > 2.4 ? 1 : 0
export function buildSolids() {
  const out = [[], []]
  const box = (lv, x0, x1, z0, z1) => { if (x1 - x0 > .01 && z1 - z0 > .01) for (const l of lv) out[l].push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, a: 0 }) }
  // the walls, open where a way goes through on that storey
  for (const id of ROOM_IDS) for (const lv of storeysOf(ROOMS[id])) for (const side of 'nsew') {
    const f = faceOf(ROOMS[id], side), t0 = Math.min(f.c, f.c + f.out * .34), t1 = Math.max(f.c, f.c + f.out * .34)
    const doors = portalsOf(id).filter(p => !p.see && sideOf(p, id) === side && storeyAt(p.y) === lv).sort((a, b) => a.c - b.c)
    let from = f.a - .3
    const wall = to => f.at === 'x' ? box([lv], t0, t1, from, to) : box([lv], from, to, t0, t1)
    for (const p of doors) { wall(p.c - p.w / 2); from = p.c + p.w / 2 }
    wall(f.b + .3)
  }
  // the sides of each way through
  for (const p of PORTALS) if (!p.see) for (const s of [-1, 1]) {
    const e = p.c + s * p.w / 2, a = Math.min(e, e + s * .3), b = Math.max(e, e + s * .3)
    if (p.at === 'x') box([storeyAt(p.y)], p.lo, p.hi, a, b); else box([storeyAt(p.y)], a, b, p.lo, p.hi)
  }
  for (const c of COLUMNS) for (const lv of c.core ? [0, 1] : storeysOf({ ...ROOMS[c.room], tall: ROOMS[c.room].tall && !(c.top < UP) })) out[lv].push(c.r ? { x: c.x, z: c.z, r: c.r } : { x: c.x, z: c.z, w: c.w, d: c.w, a: 0 })
  { // the arcade under the dome
    const R = ROTUNDA, step = Math.PI * 2 / R.n, half = (step * (R.r + R.thick / 2) - R.w) / 2
    for (let i = 0; i < R.n; i++) {
      const a = (i + .5) * step
      for (const o of [-half * .62, 0, half * .62]) { const b = a + o / R.r; out[0].push({ x: R.x + Math.cos(b) * (R.r + R.thick / 2), z: R.z + Math.sin(b) * (R.r + R.thick / 2), w: R.thick, d: half * .76, a: -b }) }
    }
  }
  // railings: the balcony's, open at the stair; the stair's sides; the tower's; round the hole in the lantern's floor
  box([1], -34, -32, -6.1, -5.9); box([1], -34.1, -33.9, -26.5, -6); box([1], -24, -6, -6.1, -5.9); box([1], -6.1, -5.9, -6, 0)
  for (const x of [-32.05, -23.95]) box([0, 1], x - .08, x + .08, -15.6, -6)
  box([1], 83.5, 83.7, 4.4, 5.9); box([1], 83.5, 83.7, 7.5, 9); box([1], 83.5, 88.7, 4.3, 4.5); box([1], 83.5, 86.3, 8.9, 9.1); box([0, 1], 86.24, 86.4, 9, 24); box([0, 1], 88.6, 88.8, 4.4, 24)
  for (const x of [-66.4, -60.4]) box([0], x - .1, x + .1, -84, -74.4)
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2, end = SPIRAL.a0 + SPIRAL.turn, off = Math.abs(Math.atan2(Math.sin(a - end), Math.cos(a - end)))
    if (off > .46) out[1].push({ x: SPIRAL.x + Math.cos(a) * 3.46, z: SPIRAL.z + Math.sin(a) * 3.46, r: .1 })
  }
  // the slanting wall between its openings
  { let x = -86; for (const c of [-82, -75.5, -69, -62.5, null]) { box([0], x, c === null ? -52 : c - 1.6, 15, 20); if (c !== null) x = c + 1.6 } }
  for (const it of ITEMS) {
    const f = it.r ? { r: it.r } : it.w ? [it.w, it.d] : FOOT[it.kind]
    if (!f || it.free) continue
    // (on the terraces only for who stands up there; on the ground of a tall room only for who is down there)
    const lv = storeyAt(it.y ?? ROOMS[it.room].y), s = f.r ? f.r * (it.kind === 'pot' ? it.s : 1) : 0
    const o = s ? { x: it.x, z: it.z, r: s } : { x: it.x, z: it.z, w: f[0], d: f[1], a: it.ry }
    out[lv].push(o)
    if (it.kind === 'parapet') out[1].push(o)
  }
  return out
}

// ---------- the floor ----------
const _all = ROOM_IDS.map(id => ROOMS[id])
export function roomAt(x, z, y = 0) {
  let best = null
  for (const r of _all) if (inBox(r.box, x, z) && y > r.y - 1.1 && (!best || r.y > best.y)) best = r
  return best
}
const PI2 = Math.PI * 2
// The height underfoot at (x, z) for somebody whose feet are at y: the highest floor they can step up to, or -Infinity
// where there is none, or where something stands in the way (a stair's side, a step at head height)
export function floorAt(x, z, y = 0, low = 0, air = 0) {
  const top = y + Math.max(BATHER.step, air + .2)
  let best = -Infinity, shut = false
  const on = h => { if (h <= top && h > best) best = h }
  for (const r of _all) {
    if (!inBox(r.box, x, z)) continue
    if (r.id === 'lykta' && (x - SPIRAL.x) ** 2 + (z - SPIRAL.z) ** 2 < SPIRAL.hole ** 2) continue
    const p = poolAt(x, z, r.id, r.y)
    on(p ? r.y - depthIn(p, x, z) : r.y)
  }
  for (const p of PORTALS) if (!p.see && inBox(p.box, x, z)) on(p.floor)
  for (const s of STAIRS) { const h = stairAt(s, x, z); if (h !== null) { if (h > top && y < h - .1) { if (!s.open || y + 1.8 - low > h - .5) shut = true } else on(h) } }
  for (const d of DECKS) if (inBox(d.box, x, z)) {
    const p = poolAt(x, z, d.room, d.y)
    if (p) { const h = d.y - depthIn(p, x, z); if (h > top && !(d.open && y + 1.75 - low < h - .2)) shut = true; else on(h); continue }
    if (d.y > top && !(d.open && y + 1.75 - low < d.y - d.thick)) shut = true; else on(d.y) }
  const S = SPIRAL, dx = x - S.x, dz = z - S.z, r2 = dx * dx + dz * dz
  if (r2 < S.r1 ** 2 && r2 > S.r0 ** 2) {
    const a = (Math.atan2(dz, dx) - S.a0 + PI2 * 2) % PI2
    for (let k = 0; a + k * PI2 <= S.turn; k++) {
      const h = S.y0 + Math.min(S.n, Math.floor((a + k * PI2) / S.turn * S.n) + 1) / S.n * (S.y1 - S.y0)
      if (h > top && h - S.thick < y + 1.72 - low) shut = true
      on(h)
    }
  }
  return shut ? -Infinity : best
}

// ---------- walking, wading, swimming ----------
export function createBathEnv() {
  const lists = buildSolids()
  return { lists, solids: lists.map(l => solidGrid(l, 6)) }
}
export const createBather = (at = SPAWN) => ({ ...at, legs: createLegs(), lift: 0, vy: 0, swim: false, dive: 0, under: false, pool: null, level: 0, wade: 0, stride: 0 })
const _p = { x: 0, z: 0 }, TURNS = [0, .6, -.6, 1.15, -1.15]
const WET = { y: 0, level: WATER }
const wetAt = (x, z, y) => waterAt(x, z, y) ?? (y < 0 && PORTALS.some(p => p.wet && inBox(p.box, x, z)) ? WET : null)
// One frame. input: { f, s, run, dive }; me.pace, me.drift: how many times as fast as usual they go, and a river carries (the
// story's: story/swimworld.js). Returns what happened: 'splash', 'exit', 'step' or null
export function stepBather(me, input, dt, env) {
  const f = input.f || 0, s = input.s || 0, len = Math.hypot(f, s)
  let event = null
  // (a diver lies flat: asked for by where the body is, not where the feet would stand)
  const lie = me.dive * 1.1, legs = me.legs, y0 = me.y, air = !me.swim && !me.dive && legs.up ? legs.h : 0, low = legs.duck * LEGS.low
  if (len > 1e-4) {
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), wade = clamp(me.wade / 1.1, 0, 1)
    const land = input.run ? BATHER.run : BATHER.speed, wet = input.run ? BATHER.dash : BATHER.swim
    const go = (land + (wet - land) * wade) * (me.swim ? 1 : legsPace(legs)) * (me.pace ?? 1) * dt, vx = (-sin * f + cos * s) / len, vz = (-cos * f - sin * s) / len
    const grid = env.solids[storeyAt(me.y)]
    // (straight on, or else the nearest way along what stops it: a pool's side, a stair's)
    for (const turn of TURNS) {
      const c = Math.cos(turn), k = Math.sin(turn), d = go * (turn ? c * .9 : 1)
      grid.push(me.x + (vx * c - vz * k) * d, me.z + (vx * k + vz * c) * d, BATHER.r, _p)
      const h = floorAt(_p.x, _p.z, me.y + lie, low, air)
      if (h === -Infinity) continue
      // (down: a step, or into the water; never off a terrace)
      if (me.y + lie - h > .75) { const w = wetAt(_p.x, _p.z, h); if (!w || w.y - me.y > 3 || me.y - w.y > .6) continue }
      const gone = Math.hypot(_p.x - me.x, _p.z - me.z)
      if (turn && gone < go * .08) continue
      me.stride += gone
      me.x = _p.x; me.z = _p.z
      break
    }
  }
  if (me.pool?.flow && me.wade > .4) { // the river carries one round
    const b = me.pool.bounds, dx = me.x - (b.x0 + b.x1) / 2, dz = (me.z - (b.z0 + b.z1) / 2) * 1.7, l = Math.hypot(dx, dz) || 1, go = me.pool.flow * (me.drift ?? 1) * dt
    env.solids[0].push(me.x - dz / l * go, me.z + dx / l * go, BATHER.r, _p)
    if (inPool(me.pool, _p.x, _p.z)) { me.x = _p.x; me.z = _p.z } else if (inPool(me.pool, _p.x, me.z)) me.x = _p.x; else if (inPool(me.pool, me.x, _p.z)) me.z = _p.z
  }
  const f0 = floorAt(me.x, me.z, me.y + lie, low, air), floor = f0 === -Infinity ? me.y : f0, wet = wetAt(me.x, me.z, floor), level = wet ? wet.level : 0, depth = wet ? level - floor : 0
  const was = me.wade
  me.swim = depth > WATER - FLOAT - .02
  // C goes down and Space comes up; with neither, a diver stays at the depth they are at
  if (depth > .85) me.dive = clamp(me.dive + ((input.crouch ? .95 : 0) - (input.jump ? 1.25 : 0)) * dt, 0, 1)
  else me.dive = me.dive < .01 ? 0 : me.dive * Math.exp(-3 * dt)
  // (on the feet: a jump, or the knees bent; from the water's edge a jump lands in it)
  if (me.swim || me.dive) { if (legs.up || legs.h) { legs.h = legs.arc = legs.v = legs.tuck = legs.duck0 = 0; legs.up = false; event = 'splash' } legs.ready = false; legs.duck *= Math.exp(-9 * dt); legs.tuck = legs.duck; me.lift = -legs.duck * LEGS.low }
  let want = floor
  const inAir = legs.up
  if (me.swim) want = level + FLOAT - WATER
  // (under water the eyes sink to half a metre over the bottom)
  if (me.dive > .01) want += (floor + .55 - BATHER.eye - want) * me.dive
  if (inAir && !me.swim && !me.dive) { me.vy = 0; me.y = want; legsFloor(legs, me.y - y0) }
  else if (want < me.y - .3 && !me.swim && !me.dive) { me.vy += 12 * dt; me.y = Math.max(want, me.y - me.vy * dt) }
  else { me.vy = 0; me.y += (want - me.y) * Math.min(1, dt * (me.swim ? 6 : 14)) }
  if (!me.swim && !me.dive) {
    me.lift = legsStep(legs, input, dt)
  }
  me.wade = wet ? Math.max(0, Math.min(depth, level - me.y)) : 0
  me.pool = wet; me.level = level
  if (was < .05 && me.wade > .05 && depth > .6) event = 'splash'
  me.under = !!wet && me.y + BATHER.eye + me.lift < level - .02
  if (me.y > UP - .5 && me.z > ROOMS.aula.box[3] - .55 && Math.abs(me.x - 17) < 3) event = 'exit'
  return event
}
// Out of the water: the nearest place on the deck round the pool the bather is in, if its side is within reach
const _n = {}
export function wayOut(me, out = {}) {
  if (me.wade < .5) return null
  const p = me.pool
  if (!p?.outline) return null
  let best = 1.25, found = false
  for (const o of [p.outline, ...(p.holes ?? [])]) {
    nearestOn(o, me.x, me.z, _n)
    if (_n.d >= best) continue
    const l = _n.d || 1, dx = (_n.x - me.x) / l, dz = (_n.z - me.z) / l, x = _n.x + dx * .5, z = _n.z + dz * .5, h = floorAt(x, z, p.y)
    if (h > p.y - .05 && h < p.y + .3) { best = _n.d; out.x = x; out.z = z; out.y = h; found = true }
  }
  return found ? out : null
}
export function nearestSpot(me, y = me.y) {
  let best = null, bd = Infinity
  for (const s of SPOTS) {
    const d = Math.hypot(me.x - s.x, me.z - s.z)
    if (d > s.r || d >= bd) continue
    const at = s.y ?? s.at?.[1] ?? ROOMS[s.room].y
    if (Math.abs(at - y) > 3 || (s.id === 'exit' ? me.z < 25.9 : false)) continue
    best = s; bd = d
  }
  return best
}

// ---------- the slide ----------
// the tube's middle line, evenly spaced points [x, y, z] a quarter of a metre apart
export const SLIDE_LINE = (() => {
  const P = SLIDE.pts, dense = []
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 40; k++) {
    const t = k / 40, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]
    dense.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)))
  }
  dense.push(P.at(-1))
  const out = [dense[0]]
  for (const p of dense) if (Math.hypot(...p.map((v, j) => v - out.at(-1)[j])) >= .25) out.push(p)
  return out
})()
export const SLIDE_LENGTH = (SLIDE_LINE.length - 1) * .25
export function slideAt(s, out) {
  const i = clamp(s / .25, 0, SLIDE_LINE.length - 1.001), k = Math.floor(i), t = i - k, a = SLIDE_LINE[k], b = SLIDE_LINE[k + 1]
  out.x = a[0] + (b[0] - a[0]) * t; out.y = a[1] + (b[1] - a[1]) * t; out.z = a[2] + (b[2] - a[2]) * t
  out.yaw = Math.atan2(a[0] - b[0], a[2] - b[2]); out.pitch = Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))
  return out
}

// ---------- what can be seen from where ----------
// Rooms are seen through the ways between them. From the room the eye is in, each way whose opening is in the picture
// (m: the camera's projection × view matrix, column by column) shows the room behind it, within that opening's own
// rectangle of the picture, and so on. Adds the rooms' ids to `seen`, and returns it
const _r = [0, 0, 0, 0]
function openingIn(p, m, eye) {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9
  const [bx0, bx1, bz0, bz1] = p.box, top = p.y + p.h, bottom = Math.min(p.floor, p.y)
  // (the eye in it, or nearly: all of the picture)
  if (eye.x > bx0 - .4 && eye.x < bx1 + .4 && eye.z > bz0 - .4 && eye.z < bz1 + .4) { _r[0] = _r[2] = -1; _r[1] = _r[3] = 1; return true }
  let ahead = 0
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? bx1 : bx0, y = i & 2 ? top : bottom, z = i & 4 ? bz1 : bz0, w = m[3] * x + m[7] * y + m[11] * z + m[15]
    if (w < .05) continue
    ahead++
    const u = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, v = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w
    if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v
  }
  if (!ahead) return false
  // (partly behind the eye: how far it reaches can't be told)
  if (ahead < 8) { x0 = y0 = -1; x1 = y1 = 1 }
  _r[0] = x0; _r[1] = x1; _r[2] = y0; _r[3] = y1
  return true
}
export const WAYS = Object.fromEntries(ROOM_IDS.map(id => [id, portalsOf(id)]))
// (the lantern stands over the hole its stair comes up through)
const HOLE = { box: [SPIRAL.x - 3.3, SPIRAL.x + 3.3, SPIRAL.z - 3.3, SPIRAL.z + 3.3], y: 5, h: .6, floor: 5, a: 'spiral', b: 'lykta' }
WAYS.spiral.push(HOLE); WAYS.lykta.push(HOLE)
export function roomsSeen(eye, m, seen = new Set()) {
  seen.clear()
  const path = [], look = (id, x0, x1, y0, y1, deep) => {
    seen.add(id); path.push(id)
    if (deep < 6) for (const p of WAYS[id]) {
      const to = p.a === id ? p.b : p.a
      if (path.includes(to) || !openingIn(p, m, eye)) continue
      const a = Math.max(x0, _r[0]), b = Math.min(x1, _r[1]), c = Math.max(y0, _r[2]), d = Math.min(y1, _r[3])
      if (a < b && c < d) look(to, a, b, c, d, deep + 1)
    }
    path.pop()
  }
  const y = eye.y - BATHER.eye, here = roomAt(eye.x, eye.z, Math.max(y + .6, -1))
  if (here) look(here.id, -1, 1, -1, 1, 0)
  else for (const p of PORTALS) if (inBox(p.box, eye.x, eye.z) && Math.abs(p.y - y) < 3) { look(p.a, -1, 1, -1, 1, 0); look(p.b, -1, 1, -1, 1, 0) }
  if (!seen.size) for (const id of ROOM_IDS) seen.add(id)
  return seen
}
