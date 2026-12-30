// Sköldvik refinery from the inside: the four additional minigames (Backprovet, Rörhoppet, Lunchbiljard,
// Truckkörkortet; rules in src/story/sidegames.js, 3D live state in src/story/sideworld2.js). Built by
// oilside.js sideSite() when story: true. No DOM, no three.js (tests/side.test.js).
import { NASTE_CSS } from '../refineryplan.js'
import { PAINT as C, paint } from './oilkit.js'
import { HOUSES, LOTS, hill, lift } from './oilground.js'
import { I, at0 } from './oilrooms.js'
import { SHEDS, shedAt } from './oilsheds.js'
import { WALK } from './oilunits.js'

const { sin, cos, PI, hypot, max } = Math
const CHALK = paint(0xe9e4d4, .1), DARKWOOD = paint(0x6b4a2e, .15), AMBER = paint(0xe2b526, .25)
const RED = paint(0xc43c32, .25), BLUE = paint(0x2e6ba8, .25), GREEN = paint(0x3a8f52, .25)
const NASTE = { bg: NASTE_CSS, fg: '#ffffff', glow: .7 }, YELLOW = { bg: '#e2b526', fg: '#16221d', glow: .4 }
const ground = (x, z) => hill(x, z)

// ---------- 1. Backprovet (articulated tanker reversing into lot 21) ----------
export const BACK_LOT = 21
const L21 = LOTS[BACK_LOT]
// targetH = +PI/2: tractor faces north (-z) out of the bay, trailer stretches south (+z) into the bay
export const BACK_BAY = { x: L21.x, z0: L21.z0, z1: L21.z1, hw: 2.55, targetH: PI / 2 }
export const BACK_START = { x: 74, z: 78, r: 6.5 }
export const BACK_BOARD = { x: 98.4, z: 91.2 }
export const BACK_CONES = [
  ...[95, 100.5, 106, 111.5].flatMap(z => [{ x: BACK_BAY.x - 2.65, z }, { x: BACK_BAY.x + 2.65, z }]),
  { x: BACK_BAY.x - 1.4, z: BACK_BAY.z1 - .6 }, { x: BACK_BAY.x + 1.4, z: BACK_BAY.z1 - .6 },
]

// ---------- 2. Rörhoppet (elevated pipe-rack parkour sprint) ----------
// Runs north along RACK_PATHS[0] then east along RACK_PATHS[1] at height WALK above local lift(x, z).
export const PARKOUR = [
  { x: -88.8, z: -56, r: 2.2 },
  { x: -88.8, z: -86, r: 2.2 },
  { x: -88.8, z: -116, r: 2.2 },
  { x: -88.8, z: -146, r: 2.2 },
  { x: -88.8, z: -176, r: 2.2 },
  { x: -88.8, z: -206, r: 2.2 },
  { x: -88.8, z: -236.4, r: 2.4 },
  { x: -54, z: -236.4, r: 2.2 },
  { x: -16, z: -236.4, r: 2.2 },
  { x: 22, z: -236.4, r: 2.2 },
  { x: 36, z: -224.4, r: 2.4 },
  { x: 84, z: -224.4, r: 2.4 },
]
// Jumpable and crouch-jumpable crossover pipe hurdles mounted across the rack walkway (all past Gate 0).
export const HURDLES = [
  { x: -88.8, z: -72, axis: 'x', h: .6 },
  { x: -88.8, z: -102, axis: 'x', h: .82 },
  { x: -88.8, z: -132, axis: 'x', h: .6 },
  { x: -88.8, z: -162, axis: 'x', h: 1.05 },
  { x: -88.8, z: -192, axis: 'x', h: .65 },
  { x: -88.8, z: -222, axis: 'x', h: .82 },
  { x: -36, z: -236.4, axis: 'z', h: .7 },
  { x: 4, z: -236.4, axis: 'z', h: 1.05 },
  { x: 60, z: -224.4, axis: 'z', h: .75 },
]
export const PARKOUR_BOARD = { x: -87.4, z: -53.2 }
export const parkourY = ({ x, z }) => lift(x, z) + WALK

// ---------- 3. Lunchbiljard (upstairs in Matsalen / Lunchgalleriet) ----------
const CANTEEN = HOUSES.canteen
export const POOL_TABLE = {
  x: CANTEEN.x + 7.9, z: CANTEEN.z - 6, floor: at0(1),
  hx: .61, hz: 1.21, cloth: .787, r: .028, pocketR: .072,
  // 6 pockets in local table coordinates (x, z)
  pockets: [[-.585, -1.175], [.585, -1.175], [-.595, 0], [.595, 0], [-.585, 1.175], [.585, 1.175]],
}
export const POOL_AT = { x: CANTEEN.x + 6.4, z: CANTEEN.z - 6 }
export const POOL_BOARD = { x: CANTEEN.x + 10.2, z: CANTEEN.z - 6 }
export const poolFloorY = () => lift(CANTEEN.x, CANTEEN.z) + POOL_TABLE.floor

// ---------- 4. Truckkörkortet (forklift pallet stacking inside Utrustningsförrådet) ----------
export const FORK_STORE = SHEDS.find(s => s.i === 8)
const toWorld = (lx, lz) => { const [x, z] = shedAt(FORK_STORE, lx, lz); return { x, z } }
// Forklift heading convention matches oildrive.js: forward = (cos(h), -sin(h)). h = PI faces world -x (down the aisle).
export const FORK_HOME = { ...toWorld(-18, 6.2), h: PI, floor: .15 }
export const FORK_AT = toWorld(-18, 5.0)
export const FORK_BOARD = toWorld(-18.8, 9.55)
// Warehouse interior driving bounds in world coordinates (with wall clearance margin)
export const FORK_BOUNDS = {
  x0: FORK_STORE.x - FORK_STORE.w / 2 + 1.1, x1: FORK_STORE.x + FORK_STORE.w / 2 - 1.1,
  z0: FORK_STORE.z - FORK_STORE.d / 2 + 1.1, z1: FORK_STORE.z + FORK_STORE.d / 2 - 1.1,
}
export const FORK_PALLETS = [
  { id: 0, name: 'Röd', ...toWorld(-14.2, 5.6) },
  { id: 1, name: 'Blå', ...toWorld(-14.2, 7.6) },
  { id: 2, name: 'Grön', ...toWorld(-11.4, 5.6) },
]
export const FORK_BAYS = [
  { id: 0, label: '1', ...toWorld(-1.4, 5.6), r: 1.05 },
  { id: 1, label: '2', ...toWorld(3.6, 5.6), r: 1.05 },
  { id: 2, label: '3', ...toWorld(13.0, 5.8), r: 1.05 },
]

// ---------- static geometry helpers ----------
const flat = (s, chunk, x0, z0, x1, z1, x2, z2, x3, z3, p = CHALK, dy = .045) => {
  const b = s.chunks.get(chunk).main, v = (x, z) => b.v(x, ground(x, z) + dy, z, 0, 1, 0, p)
  b.q(v(x0, z0), v(x1, z1), v(x2, z2), v(x3, z3))
}
const chalkLine = (s, chunk, ax, az, bx, bz, w = .14, p = CHALK) => {
  const l = hypot(bx - ax, bz - az), n = max(1, Math.round(l / .9)), ux = (bx - ax) / (l || 1), uz = (bz - az) / (l || 1)
  for (let k = 0; k < n; k++) {
    const a = l * k / n, b = l * (k + .88) / n, q = w * .5
    flat(s, chunk, ax + ux * a - uz * q, az + uz * a + ux * q, ax + ux * b - uz * q, az + uz * b + ux * q, ax + ux * b + uz * q, az + uz * b - ux * q, ax + ux * a + uz * q, az + uz * a - ux * q, p)
  }
}

function buildBackprov(s) {
  s.chunk('backprov', { near: 260 })
  const { x, z0, z1, hw } = BACK_BAY
  // Chalked reversing bay outline + directional arrow pointing south into the bay
  chalkLine(s, 'backprov', x - hw, z0, x - hw, z1, .16, AMBER)
  chalkLine(s, 'backprov', x + hw, z0, x + hw, z1, .16, AMBER)
  chalkLine(s, 'backprov', x - hw, z1, x + hw, z1, .18, AMBER)
  chalkLine(s, 'backprov', x - hw, z0, x + hw, z0, .1, CHALK)
  chalkLine(s, 'backprov', x, z0 + 3, x, z0 + 10, .16, CHALK)
  for (const e of [-1, 1]) chalkLine(s, 'backprov', x, z0 + 10, x + e * 1.1, z0 + 8.4, .16, CHALK)
  // Chalked start ring in the middle lane
  const st = BACK_START
  for (let k = 0; k < 16; k++) {
    const t0 = k / 16 * PI * 2, t1 = (k + .75) / 16 * PI * 2, r = 3.4
    chalkLine(s, 'backprov', st.x + cos(t0) * r, st.z + sin(t0) * r, st.x + cos(t1) * r, st.z + sin(t1) * r, .14, CHALK)
  }
  // Scoreboard stand beside the bay
  const bx = BACK_BOARD.x, bz = BACK_BOARD.z, y = ground(bx, bz)
  for (const e of [-1.35, 1.35]) { s.bar(bx + e, y - .2, bz, bx + e, y + 3.25, bz, .1, DARKWOOD); s.post(bx + e, bz, .1, y, y + 3.2) }
  s.box(bx, y + .9, bz, 2.8, 1.8, .07, DARKWOOD)
  s.lamp(bx, y + 3.55, bz - .7, 'warm', 1.3); s.bar(bx, y + 3.25, bz, bx, y + 3.55, bz - .7, .05, C.dark)
  s.sign('BACKPROVET', bx, y + 2.95, bz, 2.4, .42, PI, { ...NASTE, double: true })
  s.spot('backprov', bx, y, bz - 1.3, 'Backprovet', 2.2)
}

function buildParkour(s) {
  s.chunk('parkour', { near: 260 })
  const y = WALK
  // Start sign and scoreboard frame at top of Rack 0 south landing
  const { x: bx, z: bz } = PARKOUR_BOARD
  for (const e of [-.85, .85]) s.bar(bx, y, bz + e, bx, y + 2.1, bz + e, .07, C.steel)
  s.box(bx, y + .7, bz, .07, 1.3, 1.8, DARKWOOD)
  s.sign('RÖRHOPPET', bx - .08, y + 2.2, bz, 1.8, .38, -PI / 2, { ...YELLOW, double: true })
  s.spot('rorhopp', PARKOUR[0].x, y, PARKOUR[0].z, 'Starta Rörhoppet', 1.8)
  // Yellow-and-black crossover pipe hurdles along the walkway
  for (const h of HURDLES) {
    const alongX = h.axis === 'x', w = alongX ? 1.46 : .34, d = alongX ? .34 : 1.46
    s.box(h.x, y, h.z, w, h.h, d, C.dark)
    // Hazard stripes on the hurdle top and faces
    const stripes = 5
    for (let k = 0; k < stripes; k++) {
      const off = -.55 + k * .275
      if (alongX) s.box(h.x + off, y + h.h - .12, h.z, .13, .13, d + .03, k % 2 ? C.black : AMBER)
      else s.box(h.x, y + h.h - .12, h.z + off, w + .03, .13, .13, k % 2 ? C.black : AMBER)
    }
    s.wall(h.x, h.z, w, d, y, y + h.h)
  }
  // Finish banner frame at the final checkpoint
  const fin = PARKOUR.at(-1)
  for (const e of [-.75, .75]) s.bar(fin.x, y, fin.z + e, fin.x, y + 2.6, fin.z + e, .07, AMBER)
  s.sign('MÅL', fin.x, y + 2.45, fin.z, 1.5, .42, -PI / 2, { ...NASTE, double: true })
}

function buildPool(s) {
  s.chunk('poolside', { near: 75 })
  const y = POOL_TABLE.floor, bx = POOL_BOARD.x, bz = POOL_BOARD.z
  // Standing chalkboard frame beside the billiards table in the canteen gallery
  for (const e of [-.72, .72]) { s.bar(bx, y, bz + e, bx, y + 1.95, bz + e, .06, I.walnut); s.post(bx, bz + e, .08, y, y + 1.9) }
  s.box(bx, y + .85, bz, .06, 1.05, 1.55, I.walnut)
  s.spot('biljard', POOL_AT.x, y, POOL_AT.z, 'Spela biljard', 2.0)
}

function buildForklift(s) {
  s.chunk('forkside', { near: 90 })
  const y = FORK_HOME.floor, pCols = [RED, BLUE, GREEN], hex = ['#c43c32', '#2e6ba8', '#3a8f52']
  // Floor target bays inside Utrustningsförrådet with overhead hanging bay signs
  FORK_BAYS.forEach((b, i) => {
    const hw = .85, hd = .72, p = pCols[i]
    for (const e of [-1, 1]) {
      s.box(b.x, y + .01, b.z + e * hd, hw * 2 + .1, .008, .1, p)
      s.box(b.x + e * hw, y + .01, b.z, .1, .008, hd * 2, p)
    }
    s.sign(`RUTA ${b.label}`, b.x, y + 3.4, b.z, 1.35, .42, PI / 2, { bg: hex[i], fg: '#ffffff', glow: .55, double: true, room: 1 })
    for (const e of [-.55, .55]) s.bar(b.x, y + 3.6, b.z + e, b.x, y + 8.9, b.z + e, .02, C.dark)
  })
  // Scoreboard mounted by the south wall near the forklift
  const bx = FORK_BOARD.x, bz = FORK_BOARD.z
  s.box(bx, y + 1.05, bz, 2.2, 1.4, .06, DARKWOOD)
  s.sign('TRUCKKÖRKORTET', bx, y + 2.65, bz + .04, 2.2, .38, 0, { ...NASTE, room: 1 })
  s.spot('truckprov', FORK_AT.x, y, FORK_AT.z, 'Kör truck', 2.1)
}

export function sideSite2(s) {
  buildBackprov(s)
  buildParkour(s)
  buildPool(s)
  buildForklift(s)
}
