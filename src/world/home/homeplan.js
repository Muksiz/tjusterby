// Pure simulation and floorplan for the detailed player house & fenced backyard scene (1 unit = 1 metre).
// Holds exact room/yard dimensions, collision solids, walkable heights, what can be jumped up on, interactive furniture
// (multi-person backyard porch swing, sunlit indoor hammock, sauna stove löyly, doors, blinds, art catalogue, the
// jacuzzi, what one sits and lies on), and the dog’s yard and indoor routines.
// No DOM, no three.js — directly unit-testable.
import { HIGH_LEGS, createLegs, legsStep, legsFloor, legsPace } from '../legs.js'
import { DAY_T, EVENING_T, MORNING_T, NIGHT_T } from '../daytime.js'
import { curveAt } from '../geo.js'
import { solidGrid } from '../walk.js'
import { CARS, CAR_NAMES, HOME_LAYOUT } from './homelayout.js'

export { CARS, HOME_LAYOUT }

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const smooth = k => k * k * (3 - 2 * k)

// How far (x, z) is outside the fence (negative inside it). One can walk HOME_LAYOUT.roam out from it, all the way round:
// farther off the map takes over
const outside = (x, z) => { const { fence: f } = HOME_LAYOUT; return Math.max(f.x0 - x, x - f.x1, f.z0 - z, z - f.z1) }
const OUT = HOME_LAYOUT.roam + .6
export const HOME_BOUNDS = { x0: HOME_LAYOUT.fence.x0 - OUT, x1: HOME_LAYOUT.fence.x1 + OUT, z0: HOME_LAYOUT.fence.z0 - OUT, z1: HOME_LAYOUT.fence.z1 + OUT }

// Spawn just inside the front door looking across the sunlit living room, hammock, bed & Supra painting, and backyard
export const HOME_SPAWN = { x: -1.5, z: 4.35, y: 0.22, yaw: -0.18, pitch: -0.05 }

// First-person walker metrics in 1:1 metre scale
export const HOME_WALKER = { eye: 1.62, r: 0.26, speed: 3.4, run: 5.8 }
// The jump at home: up on a table, a sofa or the car's bonnet, while the worktop and the greenhouse's boxes take a
// crouch in the air as well
const HOME_LEGS = HIGH_LEGS

// Interactive hotspots inside the house & backyard. aim: only when looked at (doors, blinds and the like, which stand
// close to other things); loft: up there; x0, x1, z0, z1: it is as long as that; in: the room one has to be in, or it is
// reached through a wall or a door; label: what E does, or [when it is shut, when it is open]
const OPEN_SHUT = ['Öppna', 'Stäng']
// The table's three chairs (assets/home/interior.js kitchen), the last with a sheepskin on, and the two loungers by the
// jacuzzi (spa.js): their middles along x
const CHAIRS = [{ x: -1.5, z: 1.15 }, { x: -1.52, z: 1.82 }, { x: -2.74, z: 1.5 }], STOOL = CHAIRS[2], LOUNGERS = [2.675, 3.825]
// (the two chairs at the table behind the house, along x; the one by the door is sat on)
const DECK_CHAIRS = [-3.92, -2.28]
export const HOME_INTERACTABLES = [
  { id: 'swing', x: HOME_LAYOUT.swing.x, z: HOME_LAYOUT.swing.z, r: 2.4, label: 'Sätt dig' },
  { id: 'hammock', x: HOME_LAYOUT.hammock.x, z: HOME_LAYOUT.hammock.z, r: 1.85, label: 'Hängmatta' },
  { id: 'sauna', x: HOME_LAYOUT.sauna.kiuas.x + 0.55, z: HOME_LAYOUT.sauna.kiuas.z - 0.1, r: 1.75, in: HOME_LAYOUT.sauna, label: 'Basta' },
  { id: 'bench', x: -2.9, x0: -3.5, x1: -2.3, z: -4.85, r: 1.4, aim: true, in: HOME_LAYOUT.sauna, label: 'Sätt dig' },
  { id: 'stool', x: STOOL.x, z: STOOL.z, r: 1.2, aim: true, label: 'Sätt dig' },
  { id: 'sofa', x: 1.4, z: 3.25, z0: 2.6, z1: 3.9, r: 1.3, aim: true, label: 'Sätt dig' },
  { id: 'toilet', x: -2.2, z: -2.1, r: 1.2, aim: true, in: HOME_LAYOUT.bathroom, label: 'Sätt dig' },
  { id: 'deckchair', x: DECK_CHAIRS[1], z: -7.05, r: 1.3, aim: true, label: 'Sätt dig' },
  { id: 'lounger', x: LOUNGERS[0], z: -19.6, r: 1.5, aim: true, label: 'Ligg ner' },
  { id: 'frontdoor', x: -1.5, z: HOME_LAYOUT.doors.front.z, r: 2.3, aim: true, label: OPEN_SHUT },
  { id: 'saunadoor', x: -1.97, z: HOME_LAYOUT.doors.sauna.z, r: 1.5, aim: true, label: OPEN_SHUT },
  { id: 'blinds', x: 1.85, z: 5.6, r: 1.8, aim: true, label: OPEN_SHUT },
  { id: 'catalog', x: HOME_LAYOUT.catalog.x, z: HOME_LAYOUT.catalog.z, r: 1.45, aim: true, label: 'Bläddra' },
  { id: 'jacuzzi', x: HOME_LAYOUT.spa.tub.x, z: HOME_LAYOUT.spa.tub.z, r: 2.4, label: 'Kliv i' },
  { id: 'bed', x: HOME_LAYOUT.bed.x - .4, z: HOME_LAYOUT.bed.z + .1, r: 1.95, aim: true, label: 'Sov' },
  { id: 'bag', x: HOME_LAYOUT.bag.x, z: HOME_LAYOUT.bag.z, r: 1.5, label: 'Ta väskan' },
  { id: 'book', x: HOME_LAYOUT.book.x, z: HOME_LAYOUT.book.z, r: 1.5, aim: true, label: 'Öppna' },
  { id: 'board', x: HOME_LAYOUT.board.x, z: HOME_LAYOUT.board.z, r: 1.35, aim: true, label: 'Spela' },
  { id: 'computer', x: HOME_LAYOUT.desk.x, z: HOME_LAYOUT.desk.z, r: 1.7, aim: true, label: 'Sätt dig' },
  { id: 'wardrobe', x: HOME_LAYOUT.wardrobe.x - .3, z: HOME_LAYOUT.wardrobe.z, r: 1.7, aim: true, label: OPEN_SHUT },
  // (the player's vehicles: one longer than the first is got into from all along it)
  ...CARS.map(k => { const { x, z, d } = HOME_LAYOUT[k], e = Math.max(0, d / 2 - 2.2); return { id: k, x, z, z0: z - e, z1: z + e, r: 2.4, aim: true, label: k === 'bike' ? 'Cykla' : 'Kör' } }),
  // (one label each: the home world shows the one that is the player's)
  ...CARS.map(k => ({ id: 'recall', car: k, x: HOME_LAYOUT.recall.x, z: HOME_LAYOUT.recall.z, r: 1.6, aim: true, label: `Hämta ${CAR_NAMES[k]}` })),
  { id: 'fleet', x: HOME_LAYOUT.fleet.x, z: HOME_LAYOUT.fleet.z, r: 1.6, aim: true, label: 'Byt fordon' },
  ...HOME_LAYOUT.beanbags.map(b => ({ id: 'beanbag', x: b.x, z: b.z, r: 1.15, loft: true, bag: b, label: 'Sätt dig' })),
]

// How high a jump's feet may miss a top by, how far outside its edge one still stands on it, how far down one falls rather
// than steps, and how much of the stair is climbed at once
const STEP_UP = .14, LEDGE = .2, FALL = .3, CLIMB = .8
// (over this height the loft's walls and rails are what stops you, under it the rooms')
const UPSTAIRS = 2.4
const aloft = (x, z, feet) => feet > UPSTAIRS && Math.abs(x) < 3 && z > HOME_LAYOUT.stair.z0 && z < HOME_LAYOUT.house.z1
const stairAt = z => {
  const { stair, house, loft } = HOME_LAYOUT
  return house.floorY + (loft.y - house.floorY) * clamp((z - stair.z0) / (stair.z1 - stair.z0), 0, 1)
}
export const onStair = (x, z) => { const { stair } = HOME_LAYOUT; return x > stair.x0 && x < stair.x1 && z > stair.z0 && z < stair.z1 }

// Floor / deck / ground height at (x, z) in metres (smooth step onto front & back decks and inside house). feet: how high
// the walker's are: what lies over them (the loft) is not a floor to them. (what is jumped up on: createHomeEnv's floorAt)
export function homeFloorAt(x, z, feet = 0) {
  const { house, frontDeck, backDeck, garage, loft, spa } = HOME_LAYOUT
  if (feet > UPSTAIRS && z >= loft.z0 && z < house.z1 && Math.abs(x) < 3) return loft.y
  if (onStair(x, z) && stairAt(z) <= feet + CLIMB) return stairAt(z)
  if (x >= house.x0 - 0.05 && x <= house.x1 + 0.05 && z >= backDeck.z0 && z <= frontDeck.z1) return house.floorY
  // Smooth front steps (z = 7.6..8.3)
  if (x >= -2.9 && x <= 0.1 && z > frontDeck.z1 && z <= frontDeck.z1 + 0.7) {
    return house.floorY * (1 - (z - frontDeck.z1) / 0.7)
  }
  // Smooth back patio steps (z = -8.9..-8.2)
  if (x >= -1.8 && x <= 1.8 && z < backDeck.z0 && z >= backDeck.z0 - 0.7) {
    return house.floorY * (1 - (backDeck.z0 - z) / 0.7)
  }
  // The jacuzzi's deck
  if (x >= spa.x0 && x <= spa.x1 && z >= spa.z0 && z <= spa.z1) return spa.y
  // Garage concrete slab
  if (x >= garage.x0 && x <= garage.x1 && z >= garage.z0 && z <= garage.z1) return 0.06
  return 0
}

// The highest the eyes can be at (x, z): under the roof's lining, the loft's boards, the sauna's ceiling,
// the lamp over the kitchen table or the greenhouse's glass
export function homeCeilingAt(x, z, feet = 0) {
  const { house, loft, sauna, bathroom, greenhouse: g } = HOME_LAYOUT
  if (x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1) return 2.08 + 1.05 * (1 - Math.abs(2 * z - g.z0 - g.z1) / (g.z1 - g.z0))
  if (Math.abs(x) > house.x1 || Math.abs(z) > house.z1) return Infinity
  const roof = house.ridgeY - .5 - Math.abs(x) * (house.ridgeY - house.kneeY) / house.x1
  if (x < sauna.x1 && z < bathroom.z1) return Math.min(roof, house.floorY + 2.5)
  // (up on the kitchen table one stoops under its lamp)
  const lamp = Math.hypot(x + 2.12, z - 1.48)
  if (lamp < .7) return Math.min(roof, house.floorY + 1.95 + Math.max(0, lamp - .36) * 1.5)
  if (z > loft.z0 && feet < UPSTAIRS && Math.abs(x) < 3) return Math.min(roof, loft.y - .28)
  return roof
}

// What is over the doorways: the wall from its underside (under) and up. One walks in under it, but nobody whose head is
// higher gets in, jumping or up on something
export const LINTELS = (() => {
  const { house, bathroom, sauna, doors, backDoor, greenhouse: g, garage } = HOME_LAYOUT, F = house.floorY
  return [
    { x0: bathroom.x1 - .14, x1: bathroom.x1, z0: -2.75, z1: -1.75, under: F + 2.1 },
    { x0: doors.sauna.x0, x1: sauna.x1 - .14, z0: sauna.z1 - .12, z1: sauna.z1, under: F + 2.15 },
    { x0: doors.front.x0, x1: doors.front.x1, z0: house.z1 - .16, z1: house.z1 + .16, under: 2.35 },
    { x0: backDoor.x0, x1: backDoor.x1, z0: house.z0 - .15, z1: house.z0 + .24, under: 2.55 },
    // (the greenhouse's: the beam over its door and the glazed gable on it)
    { x0: g.x1 - .18, x1: g.x1, z0: g.doorZ0, z1: g.doorZ1, under: 2.19 },
    // (the garage's gable over its opening, which one reaches from the roof of the car before it)
    { x0: garage.x0, x1: garage.x1, z0: garage.z1 - .16, z1: garage.z1, under: garage.h },
  ]
})()
// (the eyes stay this far under what is over them)
const BROW = .12
// How high the eyes can be under the doorways' lintels within the walker's reach at (x, z). feet: over them (on the loft) none counts
export function homeLintelAt(x, z, feet = 0) {
  let y = Infinity
  for (const l of LINTELS) if (feet < l.under && Math.hypot(x - clamp(x, l.x0, l.x1), z - clamp(z, l.z0, l.z1)) < HOME_WALKER.r - 1e-6) y = Math.min(y, l.under - BROW)
  return y
}

// The rain barrel stands clear of the house's back corner, under the spout of its gutter (the eave is low: half a cask)
export const BARREL = { x: -5.355, z: -6.76, r: .4, top: .52 }

// The outlines from the side: how far behind the nose, and how high the sheet metal is there (the bicycle has none: it is only in the way)
const SIDES = { passat: [[0, .68], [.22, .8], [.5, .86], [1.22, .95], [1.5, 1.1], [2.06, 1.42], [2.4, 1.46], [4.28, 1.41], [4.4, 1.3], [4.64, .99], [4.77, .95]],
  m5: [[0, .8], [.45, .94], [1.45, .99], [1.9, 1.19], [2.35, 1.43], [3, 1.47], [3.58, 1.43], [4.48, 1.1], [4.8, 1.11], [5.1, 1.05]],
  supra: [[0, .62], [.3, .7], [.55, .8], [.8, .85], [1.55, .86], [1.85, 1.02], [2.1, 1.16], [2.35, 1.23], [2.85, 1.29], [3.3, 1.25], [3.8, 1.13], [4.1, 1.02], [4.4, .99]],
  avant: [[0, .6], [.24, .76], [.56, .85], [1.16, .93], [1.34, 1.05], [1.88, 1.4], [2.3, 1.43], [3.95, 1.42], [4.05, 1.36], [4.37, .97], [4.48, .94]],
  van: [[0, .9], [.1, 1.02], [.68, 1.24], [1.5, 2.13], [2.16, 2.31], [5.2, 2.28], [5.32, 1.7]],
  truck: [[0, 2.9], [2, 2.9], [2.1, 2.66], [10.8, 2.66]] }
// A parked car as what stops the walker and what one stands on: thin slices along it, so that one walks up its windscreen.
// at: how far behind its nose the slice's middle is, d: how long it is, w: across, top: over the ground (none: only in the way)
export function carSlices(kind) {
  const c = HOME_LAYOUT[kind], side = SIDES[kind], N = 36, d = c.d / N
  if (!side) return [{ at: c.d / 2, d: c.d, w: c.w }]
  return Array.from({ length: N }, (_, i) => {
    const at = (i + .5) * d, k = Math.max(1, side.findIndex(p => p[0] >= at)), [a, ya] = side[k - 1], [b, yb] = side[k]
    return { at, d, w: c.w, top: ya + (yb - ya) * (at - a) / (b - a) }
  })
}
const carSolids = kind => { const c = HOME_LAYOUT[kind]; return carSlices(kind).map(({ at, d, w, top }) => ({ x: c.x, z: c.z + c.d / 2 - at, w, d, ...top !== undefined && { top: c.y + top } })) }

// Solid collision boxes & circles for walk.js solidGrid: walls (leaving every doorway/gate open),
// major furniture, greenhouse walls (with open doorway), open garage walls (no front gate!), fence, and garden beds.
// What has a top (metres over the ground, the house's floor at floorY) can be jumped up on.
export function buildHomeSolids() {
  const { house, fence, garage, greenhouse, swing, bed, nightstand, mower, sauna, bathroom, beds, trees, desk, wardrobe, woodpile, frontDeck, benches, railing, bicycle } = HOME_LAYOUT
  const list = [], F = house.floorY
  const rect = (x0, x1, z0, z1, top) => {
    const w = x1 - x0, d = z1 - z0
    if (w > 0.02 && d > 0.02) list.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w, d, a: 0, top })
  }
  const t = 0.24 // exterior wall thickness

  // --- House exterior walls (with wide open front door x∈[-2.25,-0.75] and back double doors x∈[-1.15,1.15]) ---
  rect(house.x0, house.x0 + t, house.z0, house.z1) // left knee wall
  rect(house.x1 - t, house.x1, house.z0, house.z1) // right knee wall
  rect(house.x0, -2.25, house.z1 - t, house.z1) // front left
  rect(-0.75, house.x1, house.z1 - t, house.z1) // front right
  rect(house.x0, -1.15, house.z0, house.z0 + t) // back left
  rect(1.15, house.x1, house.z0, house.z0 + t) // back right

  // --- Bathroom & sauna interior partitions (open doorway into bathroom z∈[-2.75,-1.75], open sauna door x∈[-2.45,-1.45]) ---
  rect(bathroom.x1 - 0.14, bathroom.x1, sauna.z0, -2.75) // east wall (sauna + south part of bathroom)
  rect(bathroom.x1 - 0.14, bathroom.x1, -1.75, bathroom.z1) // east wall north of bathroom door
  rect(bathroom.x0, bathroom.x1, bathroom.z1 - 0.14, bathroom.z1) // north bathroom wall (behind fridge)
  rect(sauna.x0, -2.45, sauna.z1 - 0.12, sauna.z1) // glass wall between bathroom & sauna (door open at [-2.45, -1.45])

  // --- Major interior furniture ---
  // Kitchen counter run & retro fridge (left side)
  rect(-4.65, -3.75, -.4, 2.85, F + .92)
  rect(-4.65, -3.35, -1.5, -.42) // the fridge stands out from the slope
  rect(-4.65, -3.95, 3.15, 4.4) // bookcase
  // Dining table (kept compact so you can walk all around it) and its chairs
  rect(-2.55, -1.65, 0.8, 2.15, F + .75)
  for (const c of CHAIRS) list.push({ ...c, r: .2, top: F + .47 })
  // Living room sofa, coffee table, TV console & wood stove
  rect(1.12, 1.85, 2.15, 4.35, F + .47) // the sofa's seat, back and arms
  rect(.94, 1.12, 2.1, 4.4, F + .82)
  for (const z of [2.18, 4.32]) rect(1.12, 1.82, z - .08, z + .08, F + .6)
  rect(2.35, 3.05, 2.6, 3.85, F + .43) // coffee table
  rect(3.72, 4.65, 1.9, 5.0) // TV console and records
  list.push({ x: 3.9, z: 0.35, r: 0.55 }) // wood stove
  // Wide comfy king bed & its nightstand
  rect(bed.x - bed.w / 2, bed.x + bed.w / 2, bed.z - bed.d / 2, bed.z + bed.d / 2, F + .5)
  rect(nightstand.x - nightstand.w / 2, nightstand.x + nightstand.w / 2, house.z0 + t, nightstand.z + nightstand.d / 2)
  // The computer's desk against the bath's wall, and its chair
  rect(desk.x - desk.d / 2, desk.x + desk.d / 2, desk.z - desk.w / 2, desk.z + desk.w / 2, F + desk.top)
  rect(desk.x + desk.d / 2 + .08, desk.x + desk.d / 2 + .4, desk.z - .22, desk.z + .22, F + .46)
  // Bathroom fixtures & sauna benches/kiuas
  rect(-4.05, -3.05, -2.2, -1.65, F + .8) // vanity
  rect(-2.4, -2.0, -2.35, -1.85, F + .45) // toilet, its lid shut, and its cistern
  rect(-2.4, -2.0, -1.85, -1.65, F + .8)
  for (const b of benches) rect(sauna.x0, sauna.x1 - .14, b.z0, b.z1, b.top)
  // the shower's glass screen
  rect(HOME_LAYOUT.screen.x0, HOME_LAYOUT.screen.x1, HOME_LAYOUT.screen.z - .025, HOME_LAYOUT.screen.z + .025)
  // The loft stair: its two sides, and what is under its upper end
  const { stair, spa } = HOME_LAYOUT
  for (const x of [stair.x0, stair.x1]) rect(x - .03, x + .03, stair.z0, stair.z1)
  rect(stair.x0, stair.x1, stair.z1, stair.z1 + .05)
  list.push({ x: sauna.kiuas.x, z: sauna.kiuas.z, r: 0.38 }) // kiuas stove

  // --- Separate always-open garage (back, left, right walls — front z=6.0 is 100% open!) ---
  rect(garage.x0, garage.x1, garage.z0, garage.z0 + 0.25) // back wall
  rect(garage.x0, garage.x0 + 0.25, garage.z0, garage.z1) // left wall
  rect(garage.x1 - 0.25, garage.x1, garage.z0, garage.z1) // right wall
  rect(garage.x0 + 0.35, garage.x1 - 0.35, garage.z0 + 0.25, garage.z0 + 1.1) // workbench
  rect(wardrobe.x - wardrobe.d / 2, wardrobe.x + wardrobe.d / 2, wardrobe.z - wardrobe.w / 2, wardrobe.z + wardrobe.w / 2)
  rect(mower.x - mower.w / 2, mower.x + mower.w / 2, mower.z - mower.d / 2, mower.z + mower.d / 2)

  rect(bicycle.x - .12, garage.x1 - .25, bicycle.z - bicycle.d / 2, bicycle.z + bicycle.d / 2)

  // the firewood against its outer wall, with room to get past between it and the house
  rect(woodpile.x0, woodpile.x1, woodpile.z0, woodpile.z1)

  // --- On the decks: the table with its two chairs behind the house, the bench before it ---
  rect(-3.53, -2.67, -7.48, -6.62, F + .71)
  for (const x of DECK_CHAIRS) rect(x - .27, x + .27, -7.32, -6.78, F + .5)
  rect(1.2, 3.3, frontDeck.z0 + .49, frontDeck.z0 + .95, F + .47)
  // the back deck's railing, open where the steps are
  for (const [a, b] of railing.runs) rect(a - .05, b + .05, railing.z - .065, railing.z + .065, F + railing.h)

  // --- Walk-in greenhouse (open doorway on +X wall at z∈[-13.9, -12.5]) ---
  rect(greenhouse.x0, greenhouse.x1, greenhouse.z0, greenhouse.z0 + 0.18) // back
  rect(greenhouse.x0, greenhouse.x1, greenhouse.z1 - 0.18, greenhouse.z1) // front
  rect(greenhouse.x0, greenhouse.x0 + 0.18, greenhouse.z0, greenhouse.z1) // left
  rect(greenhouse.x1 - 0.18, greenhouse.x1, greenhouse.z0, greenhouse.doorZ0) // right-back
  rect(greenhouse.x1 - 0.18, greenhouse.x1, greenhouse.doorZ1, greenhouse.z1) // right-front
  // Greenhouse side potting benches (wide central aisle remains walkable)
  rect(greenhouse.x0 + 0.22, greenhouse.x1 - 0.45, greenhouse.z0 + 0.2, greenhouse.z0 + 0.95, .95)
  rect(greenhouse.x0 + 0.22, greenhouse.x1 - 0.45, greenhouse.z1 - 0.95, greenhouse.z1 - 0.2, .95)

  // --- Perimeter wooden fence (with open front gate x∈[-2.6,-0.4] and open garage drive x>5.4) ---
  rect(fence.x0, fence.x1, fence.z0 - 0.2, fence.z0 + 0.2) // back fence
  rect(fence.x0 - 0.2, fence.x0 + 0.2, fence.z0, fence.z1) // left fence
  rect(fence.x1 - 0.2, fence.x1 + 0.2, fence.z0, garage.z0) // right fence up to garage
  rect(fence.x0, fence.gateX0, fence.z1 - 0.2, fence.z1 + 0.2) // front left
  rect(fence.gateX1, fence.driveX0, fence.z1 - 0.2, fence.z1 + 0.2) // front middle

  // --- Backyard swing A-frame end posts (its bench is pushed: pushSwing) ---
  const sc = Math.cos(swing.ry), ss = Math.sin(swing.ry)
  for (const sx of [-1.45, 1.45]) {
    list.push({ x: swing.x + sx * sc, z: swing.z - sx * ss, r: 0.42 })
  }

  // --- The jacuzzi's tub, the screen behind it, the pergola's front posts, two loungers and the table between them ---
  const { x: tx, z: tz, half: th } = spa.tub
  rect(tx - th, tx + th, tz - th, tz + th)
  rect(spa.x0, spa.x1, spa.z0, spa.z0 + .16)
  for (const x of [tx - 1.6, tx + 1.6]) list.push({ x, z: tz + 1.75, r: .09 })
  for (const x of LOUNGERS) for (const [z0, z1, top] of [[-19.97, -18.75, .36], [-20.28, -19.97, .52], [-20.6, -20.28, .7]]) rect(x - .325, x + .325, z0, z1, spa.y + top)
  list.push({ x: 3.25, z: -19.75, r: .19, top: spa.y + .43 })
  // the rain barrel at the back corner
  list.push({ x: BARREL.x, z: BARREL.z, r: BARREL.r, top: BARREL.top })

  // --- Raised vegetable garden beds, apple tree trunks & flagpole base ---
  for (const b of beds) rect(b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2, .36)
  for (const tr of trees) list.push({ x: tr.x, z: tr.z, r: tr.r })
  list.push({ x: HOME_LAYOUT.flagpole.x, z: HOME_LAYOUT.flagpole.z, r: 0.32 })

  return list
}

// Up on the loft: its rail (open where the stair comes up), the stair's sides, and as far out as one stands upright
function buildLoftSolids() {
  const { loft, stair, house, beanbags } = HOME_LAYOUT, list = []
  const rect = (x0, x1, z0, z1) => list.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, a: 0 })
  rect(-3, stair.x0, loft.z0, loft.z0 + .08)
  rect(stair.x1, 3, loft.z0, loft.z0 + .08)
  for (const x of [stair.x0, stair.x1]) rect(x - .03, x + .03, stair.z0, stair.z1)
  for (const s of [-1, 1]) rect(Math.min(s * loft.x, s * 3), Math.max(s * loft.x, s * 3), loft.z0, house.z1)
  rect(-3, 3, loft.z1, house.z1 + .3)
  for (const b of beanbags) list.push({ x: b.x, z: b.z, r: .36 })
  return list
}

// What the walker meets: the rooms' and the garden's solids, the loft's, and the doors: the front one shut to begin with.
// cars: which of them stand at home; one that is away is not in the way. floorAt(x, z, feet): what one stands on there, the
// floor or the highest top within reach of the feet. land(x, z), wet(x, z): outside the fence, how high the ground lies and
// whether there is water, which one doesn't walk out into
export function createHomeEnv({ cars = { [CARS[0]]: true }, land = null, wet = null } = {}) {
  const { doors } = HOME_LAYOUT
  const one = (x0, x1, z0, z1) => solidGrid([{ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, a: 0 }], 6)
  const env = {
    solids: solidGrid(buildHomeSolids(), 6),
    upstairs: solidGrid(buildLoftSolids(), 6),
    lintels: LINTELS.map(l => ({ under: l.under, wall: one(l.x0, l.x1, l.z0, l.z1) })),
    // (leaf: the door when shut; ajar: the front door's when open, square to the wall out over the deck)
    doors: Object.fromEntries(Object.entries(doors).map(([k, d]) => [k, { open: k !== 'front', leaf: one(d.x0, d.x1, d.z - .04, d.z + .04), ajar: k === 'front' ? one(d.x0 + .04, d.x0 + .12, d.z, d.z + d.x1 - d.x0 - .12) : null }])),
    cars: Object.fromEntries(CARS.map(k => [k, { home: !!cars[k], body: solidGrid(carSolids(k), 6) }])),
    bounds: HOME_BOUNDS,
    wet: (x, z) => !!wet && outside(x, z) > 0 && wet(x, z),
    floorAt(x, z, feet = 0) {
      let y = land && outside(x, z) > .5 ? land(x, z) : homeFloorAt(x, z, feet)
      if (aloft(x, z, feet)) return y
      y = Math.max(y, env.solids.over(x, z, LEDGE, feet + STEP_UP))
      for (const k in env.cars) if (env.cars[k].home) y = Math.max(y, env.cars[k].body.over(x, z, LEDGE, feet + STEP_UP))
      return y
    },
  }
  return env
}

// Move the walker (x, z, feet and eyes high) out of whatever stands in its way: into _push
function clearOf(env, x, z, feet, eyes) {
  const r = HOME_WALKER.r, high = feet + STEP_UP
  if (aloft(x, z, feet)) return env.upstairs.push(x, z, r, _push)
  env.solids.push(x, z, r, _push, high)
  let n = 0
  for (const k in env.doors) { const d = env.doors[k], at = d.open ? d.ajar : d.leaf; if (at) n += at.push(_push.x, _push.z, r, _push) }
  for (const k in env.cars) if (env.cars[k].home) n += env.cars[k].body.push(_push.x, _push.z, r, _push, high)
  for (const l of env.lintels) if (eyes > l.under - BROW + 1e-6) n += l.wall.push(_push.x, _push.z, r, _push)
  if (n) env.solids.push(_push.x, _push.z, r, _push, high)
}

const within = (room, x, z) => x > room.x0 && x < room.x1 && z > room.z0 && z < room.z1

// Find the interactable within reach of (x, z) that is meant: the nearest, and with a yaw the one looked at. y: the
// floor stood on; not(it): one that can't be used now
export function nearestHomeInteractable(x, z, { yaw = null, y = 0, not = null } = {}) {
  let best = null, bestD = Infinity
  for (const it of HOME_INTERACTABLES) {
    if (!!it.loft !== y > UPSTAIRS || it.in && !within(it.in, x, z) || not?.(it)) continue
    const dx = (it.x0 === undefined ? it.x : clamp(x, it.x0, it.x1)) - x, dz = (it.z0 === undefined ? it.z : clamp(z, it.z0, it.z1)) - z, d = Math.hypot(dx, dz)
    if (d > it.r) continue
    let score = d
    if (yaw !== null) {
      const off = d < .3 ? 0 : Math.acos(clamp((-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d, -1, 1))
      if (it.aim && off > .85) continue
      score = d / it.r + off * .8
    }
    if (score < bestD) { best = it; bestD = score }
  }
  return best
}

// The clock over the bed shows one of four hours, by the part of the day (tod: daytime.js): hours, 0..24
const HOURS = [[MORNING_T, 7 + 10 / 60], [DAY_T, 12 + 35 / 60], [EVENING_T, 18 + 50 / 60], [NIGHT_T, 23 + 20 / 60]]
export function homeClockHour(tod) {
  let best = HOURS[0], bestD = 1
  for (const h of HOURS) { const d = Math.abs(tod - h[0]), round = Math.min(d, 1 - d); if (round < bestD) { best = h; bestD = round } }
  return best[1]
}

// Step first-person walking inside the house & backyard (1:1 metre scale). Returns whether one has walked off, out on the map
const _push = { x: 0, z: 0 }
// (me.lift: how far the eyes are off their standing height, jumping or crouched: legs.js)
export function stepHomeWalk(me, input, dt, env) {
  const legs = me.legs ??= createLegs(), y0 = me.y
  const spd = (input.run ? HOME_WALKER.run : HOME_WALKER.speed) * legsPace(legs, HOME_LEGS) * (onStair(me.x, me.z) ? .38 : 1), feet = me.y + legs.h
  const f = input.f || 0, s = input.s || 0
  const len = Math.hypot(f, s)
  if (len > 1e-4) {
    const nf = f / len, ns = s / len
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw)
    const vx = (-sin * nf + cos * ns) * spd
    const vz = (-cos * nf - sin * ns) * spd
    const nx = clamp(me.x + vx * dt, env.bounds.x0 + HOME_WALKER.r, env.bounds.x1 - HOME_WALKER.r)
    const nz = clamp(me.z + vz * dt, env.bounds.z0 + HOME_WALKER.r, env.bounds.z1 - HOME_WALKER.r)
    clearOf(env, nx, nz, feet, me.y + HOME_WALKER.eye + (me.lift ?? 0))
    const x = clamp(_push.x, env.bounds.x0 + HOME_WALKER.r, env.bounds.x1 - HOME_WALKER.r)
    const z = clamp(_push.z, env.bounds.z0 + HOME_WALKER.r, env.bounds.z1 - HOME_WALKER.r)
    // (along the water's edge)
    if (!env.wet(x, z)) { me.x = x; me.z = z } else if (!env.wet(x, me.z)) me.x = x; else if (!env.wet(me.x, z)) me.z = z
  }
  const targetY = env.floorAt(me.x, me.z, feet)
  if (legs.up) {
    me.y = targetY; legsFloor(legs, me.y - y0)
    // (just short of a top one landed on: the rest of the way up is eased, as over a step)
    if (!legs.up) me.y = Math.min(targetY, feet)
  } else if (me.y - targetY > FALL && !onStair(me.x, me.z)) {
    // (off an edge)
    legs.h = legs.arc = me.y - targetY; legs.v = 0; legs.up = true
    legs.tuck = legs.duck0 = legs.duck; legs.airPace = 1 - legs.duck * (1 - HOME_LEGS.slow)
    me.y = targetY
  } else me.y += (targetY - me.y) * Math.min(1, dt * 18)
  const lift = legsStep(legs, input, dt, HOME_LEGS), ceiling = homeCeilingAt(me.x, me.z, me.y)
  // (no higher than the head goes, knees bent)
  const over = legs.h - Math.max(0, ceiling - me.y - HOME_WALKER.eye + HOME_LEGS.low)
  if (legs.up && over > 0) { legs.h -= over; legs.arc -= over; legs.v = Math.min(0, legs.v) }
  // (under a lintel the jump ends there, however the knees are bent: out on the other side the eyes don't leap up)
  const room = homeLintelAt(me.x, me.z, me.y) - me.y - HOME_WALKER.eye, bump = legs.up ? lift - room : 0
  if (bump > 0) { legs.h -= bump; legs.arc -= bump; legs.v = Math.min(0, legs.v) }
  me.lift = Math.min(lift, ceiling - me.y - HOME_WALKER.eye, room)
  return outside(me.x, me.z) > HOME_LAYOUT.roam
}

// The edge of where one can walk: a step over it is not taken, and asks whether to leave (true) instead. Once for each time
// one sets off: whoever stays home and still holds the key down is not asked again.
export function createHomeEdge() {
  let asked = false
  return {
    // out: stepHomeWalk's answer; x, z: where me was before that step
    step(out, me, x, z, input) {
      if (!input.f && !input.s) asked = false
      if (!out || outside(me.x, me.z) <= outside(x, z)) return false
      me.x = x; me.z = z
      if (asked) return false
      return asked = true
    },
  }
}

// ---------- Interactive multi-person backyard porch swing physics ----------
export function createSwingState() {
  // (lz: how far before its beam the walker was a moment ago, pushSwing)
  return { angle: 0, vel: 0, seated: false, lz: 0 }
}

// Damped pendulum with natural pumping from forward/back/space input while seated, or soft breeze while empty
export function stepSwing(sw, input, dt, clock = 0) {
  const gOverL = 9.81 / HOME_LAYOUT.swing.chainL // natural pendulum frequency^2
  if (sw.seated) {
    let torque = -gOverL * Math.sin(sw.angle) - 0.55 * sw.vel
    const pump = (input.f || 0) + (input.pump ? (sw.vel >= 0 ? 1 : -1) : 0)
    if (Math.abs(pump) > 0.05) {
      // Push naturally in the direction of input / swing rhythm
      torque += clamp(pump, -1, 1) * 3.8 * Math.cos(sw.angle)
    }
    sw.vel += torque * dt
    sw.angle = clamp(sw.angle + sw.vel * dt, -0.68, 0.68)
    if (Math.abs(sw.angle) >= 0.679) sw.vel *= -0.2
  } else {
    // Gentle breeze sway when unoccupied, settling smoothly from any prior swinging
    const target = Math.sin(clock * 1.4) * 0.045
    const torque = -gOverL * Math.sin(sw.angle - target) - 1.35 * sw.vel
    sw.vel += torque * dt
    sw.angle += sw.vel * dt
  }
  // Compute world eye position & seat position on the swinging bench
  const { x, z, ry, pivotY, chainL } = HOME_LAYOUT.swing
  const seatR = chainL - 0.08
  // Local swing displacement along bench's forward (+Z) and vertical (-Y)
  const lz = Math.sin(sw.angle) * seatR
  const ly = pivotY - Math.cos(sw.angle) * seatR
  const c = Math.cos(ry), s = Math.sin(ry)
  // Eye height ~0.82 m above the seat cushion, angled gently with the swing
  const eyeR = seatR - 0.82
  const ez = Math.sin(sw.angle) * eyeR
  const ey = pivotY - Math.cos(sw.angle) * eyeR
  return {
    angle: sw.angle,
    seat: { x: x + lz * s, y: ly, z: z + lz * c },
    eye: { x: x + ez * s, y: ey, z: z + ez * c },
  }
}

// The walker and the empty bench: whoever walks into it shoves it before them, forward or back, as far as it goes, and is
// never let through. half: its length, deep: from its middle to its edge, far: the farthest it is shoved
const SWING = { half: HOME_LAYOUT.swing.width / 2, deep: .4, far: .5 }
export function pushSwing(sw, me, dt) {
  const { x, z, ry, chainL } = HOME_LAYOUT.swing, c = Math.cos(ry), s = Math.sin(ry), dx = me.x - x, dz = me.z - z
  const lx = dx * c - dz * s, lz = dx * s + dz * c, walked = dt > 0 ? clamp((lz - sw.lz) / dt, -8, 8) : 0, reach = SWING.deep + HOME_WALKER.r
  sw.lz = lz
  const at = Math.sin(sw.angle) * chainL, side = lz < at ? -1 : 1
  if (sw.seated || Math.abs(lx) > SWING.half + HOME_WALKER.r || Math.abs(lz - at) >= reach) return false
  sw.angle = clamp(Math.asin(clamp((lz - side * reach) / chainL, -1, 1)), -SWING.far, SWING.far)
  // (off at the walker's pace; swinging back against them it only bumps)
  sw.vel = -side * Math.max(-side * walked / chainL, sw.vel * side * .25, -side * sw.vel, 0)
  const out = Math.sin(sw.angle) * chainL + side * reach
  if ((out - lz) * side > 1e-9) { me.x = x + lx * c + out * s; me.z = z - lx * s + out * c; sw.lz = out }
  return true
}

// ---------- Sitting and lying down ----------
// Where the eyes are, and which way they look, of whoever sits down on `it` (HOME_INTERACTABLES) from where me stands
export function seatOf(it, me, out = {}) {
  const { house: { floorY: F }, benches, spa } = HOME_LAYOUT, at = (x, y, z, yaw, pitch) => Object.assign(out, { x, y, z, yaw, pitch })
  // (looking out over the rail and down the house)
  if (it.id === 'beanbag') return at(it.bag.x - Math.sin(it.bag.face) * .06, me.y + .84, it.bag.z - Math.cos(it.bag.face) * .06, it.bag.face, -.08)
  // (at the table)
  if (it.id === 'stool') return at(STOOL.x + .04, F + 1.24, STOOL.z, -Math.PI / 2, -.12)
  // (on the sofa's cushion one stands by, towards the television)
  if (it.id === 'sofa') return at(1.5, F + 1.2, clamp(me.z, it.z0, it.z1), -Math.PI / 2, -.08)
  // (across the table on the deck, a little out over the garden)
  if (it.id === 'deckchair') return at(it.x + .04, F + 1.22, it.z, 1.15, -.1)
  if (it.id === 'toilet') return at(it.x, F + 1.18, it.z - .06, 0, -.1)
  // (on one's back, the head on the raised end, the feet towards the house)
  if (it.id === 'lounger') return at(it.x, spa.y + .84, -20.12, Math.PI, .12)
  // (from the floor on the lower bench, from up on it on the upper one)
  const b = benches[me.y > F + .3 ? 1 : 0]
  return at(clamp(me.x, it.x0, it.x1), b.top + .76, (b.z0 + b.z1) / 2, Math.PI, -.08)
}

// ---------- Interactive indoor hammock (hängmatta) ----------
// A pendulum hung from its two ends. Whoever lies in it can only shove off and lean along with the swing (A/D), never
// hold it out to one side: a held key pushes while it swings that way and lets it fall back, so it rocks. The cloth
// takes up more the higher it goes, which keeps it well short of tipping over.
const HAMMOCK = { hang: 1.3, eye: .91, lean: .42, shove: 1.4, shoveFor: .3, rest: 2 }

export function createHammockState() {
  // (key: the way A/D is held; to: the way that swings it; shove: seconds left of the shove off; rest: until the next one;
  // pull: the angle that somebody sitting on its edge draws it out to)
  return { angle: 0, vel: 0, seated: false, pull: 0, key: 0, to: 1, shove: 0, rest: 0 }
}

// yaw: the way the eyes look: D is always to their right, whichever end the head is at. A positive angle swings the
// cloth towards the hammock's own -z.
export function stepHammock(hm, input, dt, clock = 0, yaw = null) {
  const { x, z, ry, pivotY } = HOME_LAYOUT.hammock
  const g = 9.81 / HAMMOCK.hang, key = hm.seated ? Math.sign(input.s || 0) : 0
  if (key && key !== hm.key) {
    hm.to = yaw !== null && Math.sin(yaw - ry) < 0 ? -key : key
    if (hm.rest <= 0) { hm.shove = HAMMOCK.shoveFor; hm.rest = HAMMOCK.rest }
  }
  hm.key = key
  hm.rest = Math.max(0, hm.rest - dt)
  let accel
  if (hm.seated && hm.pull) {
    hm.shove = 0
    accel = -g * Math.sin(hm.angle - hm.pull) - 3.5 * hm.vel
  } else if (hm.seated) {
    accel = -g * Math.sin(hm.angle) - (.5 + 6 * hm.angle * hm.angle) * hm.vel
    if (key) accel += hm.to * HAMMOCK.lean * clamp(hm.vel * hm.to / .12, 0, 1)
    if (hm.shove > 0) { accel += hm.to * HAMMOCK.shove; hm.shove -= dt }
  } else {
    hm.shove = 0
    accel = -g * Math.sin(hm.angle - Math.sin(clock * 1.1) * .02) - 1.2 * hm.vel
  }
  hm.vel += accel * dt
  hm.angle += hm.vel * dt
  // (the eyes hang under the ropes too, and swing with the cloth)
  const out = Math.sin(hm.angle) * HAMMOCK.eye
  return {
    angle: hm.angle,
    eye: { x: x - out * Math.sin(ry), y: pivotY - Math.cos(hm.angle) * HAMMOCK.eye, z: z - out * Math.cos(ry) },
  }
}

// Getting up out of it, over the edge on the side one looks towards. The eyes at each moment: [seconds, how far out from
// its middle, height over the floor, how much of the turn to face outwards, pitch, roll]
const RISE = [
  [0, 0, .92, 0, 0, 0],
  [.25, 0, .96, 0, -.04, .02], // (the head off the pillow)
  [.75, .06, 1.25, .3, -.22, .05], // sat up
  [1.2, .32, 1.2, .88, -.62, -.035], // the legs over the edge, a look at the floor
  [1.5, .6, 1.13, 1, -.5, -.01], // leaning forward, the weight on the feet
  [2.1, .85, HOME_WALKER.eye, 1, -.03, 0],
]
export const RISE_TIME = RISE.at(-1)[0]
// (out of the hammock's own swing and into the way up; how long one sits on the edge; how far that draws the cloth out)
const FREE = .8, EDGE = [.6, 1.65], DRAWN = .3
const _rise = [0, 0, 0, 0, 0, 0]

// Which side one gets up on: 1, the hammock's own +z, or -1; and where one then stands
export const hammockSide = yaw => Math.cos(yaw - HOME_LAYOUT.hammock.ry) > 0 ? -1 : 1
export function besideHammock(side, out = {}) {
  const { x, z, ry } = HOME_LAYOUT.hammock, d = side * RISE.at(-1)[1]
  out.x = x + Math.sin(ry) * d; out.z = z + Math.cos(ry) * d
  return out
}

// t: seconds since one began; from: { yaw, pitch } then; lying: the eyes as they would swing if one stayed (stepHammock).
// tilt: how much of the lying head's own tilt is left, 1..0. Draws the cloth along (hm.pull).
export function hammockRise(hm, t, side, from, lying, out = {}) {
  const { x, z, ry } = HOME_LAYOUT.hammock, r = curveAt(RISE, t, _rise), e = smooth(clamp(t / FREE, 0, 1)), d = side * r[1]
  const face = side < 0 ? ry : ry + Math.PI, turn = Math.atan2(Math.sin(face - from.yaw), Math.cos(face - from.yaw))
  hm.pull = t > EDGE[0] && t < EDGE[1] ? -side * DRAWN : 0
  if (t >= EDGE[1]) hm.seated = false
  out.x = lying.x + (x + Math.sin(ry) * d - lying.x) * e
  out.y = lying.y + (HOME_LAYOUT.house.floorY + r[2] - lying.y) * e
  out.z = lying.z + (z + Math.cos(ry) * d - lying.z) * e
  out.yaw = from.yaw + turn * r[3]
  out.pitch = from.pitch * (1 - e) + r[4]
  out.roll = -side * r[5]
  out.tilt = 1 - e
  return out
}

// ---------- Getting out of bed, and into it ----------
// Lying on the room's side of the bed, head on the pillow, looking up at the roof; and standing on the sheepskin beside it
export const BED_EYE = { x: HOME_LAYOUT.bed.x - .4, y: HOME_LAYOUT.house.floorY + .78, z: HOME_LAYOUT.bed.z - HOME_LAYOUT.bed.d / 2 + .42, yaw: Math.PI, pitch: .75 }
export function besideBed(out = {}) {
  const { bed } = HOME_LAYOUT
  out.x = bed.x - bed.w / 2 - .45; out.z = bed.z + .5
  return out
}
// Sitting up from the pillow, swinging the legs over the room's side on to the sheepskin, leaning forward and standing.
// [seconds, share of x to besideBed, share of z to besideBed, height over the floor, share of the turn to face -x, pitch, roll]
const BED_RISE = [
  [0, 0, 0, .78, 0, 0, 0],
  [.35, .05, .12, .88, .08, -.05, -.045], // (head off the pillow, rolling right)
  [.9, .24, .56, 1.28, .42, -.2, -.055], // sat up
  [1.4, .6, .86, 1.2, .9, -.56, .035], // legs over the edge, a look at the sheepskin
  [1.75, .84, .96, 1.15, 1, -.42, .01], // leaning forward, weight on the feet
  [2.3, 1, 1, HOME_WALKER.eye, 1, -.03, 0],
]
export const BED_RISE_TIME = BED_RISE.at(-1)[0]
const BED_FREE = .85, BED_FACE = Math.PI / 2
const _bedRise = [0, 0, 0, 0, 0, 0, 0], _bedTo = {}

// t: seconds since one began; from: { yaw, pitch } then.
export function bedRise(t, from, out = {}) {
  const r = curveAt(BED_RISE, t, _bedRise), e = smooth(clamp(t / BED_FREE, 0, 1))
  const to = besideBed(_bedTo), turn = Math.atan2(Math.sin(BED_FACE - from.yaw), Math.cos(BED_FACE - from.yaw))
  out.x = BED_EYE.x + (to.x - BED_EYE.x) * r[1]
  out.y = HOME_LAYOUT.house.floorY + r[3]
  out.z = BED_EYE.z + (to.z - BED_EYE.z) * r[2]
  out.yaw = from.yaw + turn * r[4]
  out.pitch = from.pitch * (1 - e) + r[5]
  out.roll = r[6]
  return out
}

// Getting into it: a few steps round the corner if need be, sitting down on the edge with one's back to it, the legs up, and
// back until the head is on the pillow. One sits down on the side one comes from: the room's (from the foot end too), or the
// wall's; who stands up on the bed sits down right there.
// [seconds, share of x to the edge, share of z to the edge, share down to sitting, share of x to the pillow, share of z to
// the pillow, share down to lying, share of the turn to look past the feet, turn towards one's own side, share of the
// pitch, pitch, roll]
const BED_LIE = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [.5, .7, .45, .12, 0, 0, 0, .5, .3, .05, -.26, .02], // turning one's back to it, a look down at the edge
  [1, 1, 1, 1, 0, 0, 0, .86, .85, .1, -.38, -.02], // sat on the edge
  [1.25, 1, 1, .95, .04, .03, 0, .92, .75, .12, -.42, -.03], // the mattress gives and lifts again
  [1.75, 1, 1, 1, .42, .34, .08, 1, .2, .25, -.34, .05], // the legs up and across
  [2.45, 1, 1, 1, .95, .94, .93, 1, 0, .85, -.02, .02], // back on the elbows
  [2.65, 1, 1, 1, 1, 1, 1.05, 1, 0, 1, .03, 0], // down into the pillow
  [2.95, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0],
]
// (sitting on the edge: how high the eyes are, and when; how far off a step still reaches, m, and the pace beyond that, m/s)
const BED_SIT = { y: 1.17, t: 1 }, BED_STEP = .6, BED_PACE = 2
const _bedLie = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], _bedEdge = {}
function bedEdge(from, out) {
  const { bed } = HOME_LAYOUT, x0 = bed.x - bed.w / 2, x1 = bed.x + bed.w / 2
  out.x = from.z > bed.z + bed.d / 2 ? x0 : clamp(from.x, x0, x1)
  out.z = clamp(from.z, bed.z - .2, bed.z + .5)
  return out
}
// (seconds more to sit down in, from farther off than a step)
const bedSteps = from => { const e = bedEdge(from, _bedEdge); return Math.max(0, Math.hypot(e.x - from.x, e.z - from.z) - BED_STEP) / BED_PACE }
export const bedLieTime = from => BED_LIE.at(-1)[0] + bedSteps(from)
// t: seconds since one began; from: the eyes then, { x, y, z, yaw, pitch }. Ends at BED_EYE.
export function bedLie(t, from, out = {}) {
  const more = bedSteps(from), e = bedEdge(from, _bedEdge), down = BED_SIT.t + more
  const r = curveAt(BED_LIE, t < down ? t * BED_SIT.t / down : t - more, _bedLie), side = e.x > BED_EYE.x ? 1 : -1
  const sitY = HOME_LAYOUT.house.floorY + BED_SIT.y
  out.x = from.x + (e.x - from.x) * r[1] + (BED_EYE.x - e.x) * r[4]
  out.y = from.y + (sitY - from.y) * r[3] + (BED_EYE.y - sitY) * r[6]
  out.z = from.z + (e.z - from.z) * r[2] + (BED_EYE.z - e.z) * r[5]
  out.yaw = from.yaw + Math.atan2(Math.sin(BED_EYE.yaw - from.yaw), Math.cos(BED_EYE.yaw - from.yaw)) * r[7] + side * r[8]
  out.pitch = from.pitch + (BED_EYE.pitch - from.pitch) * r[9] + r[10]
  out.roll = side * r[11] || 0
  return out
}

// ---------- The computer (index.html) ----------
// The eyes of whoever sits at it: k 0..1 from where they stood (from: { x, y, z, yaw, pitch }) to right before the screen
export function deskSeat(from, k, out = {}) {
  const { screen, z } = HOME_LAYOUT.desk, e = k * k * (3 - 2 * k), turn = Math.atan2(Math.sin(Math.PI / 2 - from.yaw), Math.cos(Math.PI / 2 - from.yaw))
  out.x = from.x + (screen.x + .4 - from.x) * e; out.y = from.y + (screen.y - from.y) * e; out.z = from.z + (z - from.z) * e
  out.yaw = from.yaw + turn * e; out.pitch = from.pitch * (1 - e)
  return out
}

// ---------- The jacuzzi ----------
// Bubbling in summer, under its plastic cover the rest of the year. The eyes of whoever sits in it, bobbing a little
export const spaOpen = ({ winter = 0, spring = 0, autumn = 0 } = {}) => winter + spring + autumn < .5
export function spaSeat(clock, out = {}) {
  const { tub } = HOME_LAYOUT.spa
  out.x = tub.x; out.y = tub.water + .4 + Math.sin(clock * 1.3) * .012; out.z = tub.z - .62
  return out
}

// ---------- Sitting in and rising from the loft beanbags, jacuzzi, sun lounger and backyard swing ----------
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const STAND_PITCH = -.03

// Loft beanbag: step toward the bag, drop deep into the cushions with a soft dip-and-rebound overshoot before settling;
// rising leans low and forward with a weight-shift side roll before heaving up to standing height at `to`.
// [seconds, xz share, y share, y offset, yaw share, pitch share, pitch offset, roll]
const BEANBAG_SIT = [
  [0,   0,   0,    0,     0,   0,    0,     0],
  [.24, .54, .22,  0,    .38, .25, -.14,  .025],
  [.56, .98, 1,   -.095, .92, .85,  .085, -.035], // deep cushion dip
  [.72, 1,   1,    .026, 1,   1,   -.022,  .014], // soft cushioned rebound
  [.85, 1,   1,    0,    1,   1,    0,     0],
]
export const BEANBAG_SIT_TIME = BEANBAG_SIT.at(-1)[0]
// [seconds, xz share, y share, y offset, pitch share, pitch offset, roll]
const BEANBAG_RISE = [
  [0,   0,   0,    0,    0,    0,     0],
  [.28, .26, .02, -.035, .22, -.24,  .055], // awkward low forward lean, shifting weight onto hands/feet
  [.62, .72, .42,  0,    .58, -.32, -.032], // pushing off floor, counter-roll
  [.88, .95, .86,  0,    .88, -.1,   .01],  // heaving up toward standing height
  [1.1, 1,   1,    0,    1,    0,     0],
]
export const BEANBAG_RISE_TIME = BEANBAG_RISE.at(-1)[0]
const _bag = [0, 0, 0, 0, 0, 0, 0, 0]

export function beanbagSit(t, from, target, out = {}) {
  const r = curveAt(BEANBAG_SIT, t, _bag), turn = turnTo(from.yaw, target.yaw)
  out.x = from.x + (target.x - from.x) * r[1]
  out.y = from.y + (target.y - from.y) * r[2] + r[3]
  out.z = from.z + (target.z - from.z) * r[1]
  out.yaw = from.yaw + turn * r[4]
  out.pitch = from.pitch + (target.pitch - from.pitch) * r[5] + r[6]
  out.roll = r[7]
  return out
}

export function beanbagRise(t, from, to, out = {}) {
  const r = curveAt(BEANBAG_RISE, t, _bag), side = to.x < from.x - .05 ? -1 : 1
  out.x = from.x + (to.x - from.x) * r[1]
  out.y = from.y + (to.y - from.y) * r[2] + r[3]
  out.z = from.z + (to.z - from.z) * r[1]
  out.yaw = from.yaw
  out.pitch = from.pitch + (STAND_PITCH - from.pitch) * r[4] + r[5]
  out.roll = side * r[6] || 0
  return out
}

// Jacuzzi: step up over the tub rim (eye rises slightly + brief glance down), then dip smoothly into spaSeat(clock);
// getting out heaves up out of the water, steps over the rim, and settles standing on the spa deck.
export const JACUZZI_FACE = Math.PI
export const JACUZZI_PITCH = .02
export const JACUZZI_SPLASH_T = .58
// [seconds, xz share, y share, y offset, yaw share, pitch share, pitch offset, roll]
const JACUZZI_SIT = [
  [0,   0,   0,    0,     0,   0,    0,     0],
  [.34, .42, 0,    .14,  .32, .2,  -.34,  .048], // step up over tub rim, glance down at rim/water
  [.62, .78, .55,  0,    .76, .62, -.16, -.026], // stepping into water (splash at JACUZZI_SPLASH_T)
  [.88, .97, 1,   -.035, .96, .92,  .035, .01],  // settling into water
  [1.1, 1,   1,    0,    1,   1,    0,     0],
]
export const JACUZZI_SIT_TIME = JACUZZI_SIT.at(-1)[0]
const JACUZZI_RISE = [
  [0,   0,   0,   0,    0,   0,    0,     0],
  [.32, .22, .56, 0,   .35, .25, -.14, -.025], // heave up out of water
  [.64, .62, 1,   .14, .78, .65, -.34,  .05],  // step over tub rim (glance down + slight roll)
  [.9,  .94, 1,   .03, .96, .92, -.1,  -.015], // step down onto spa deck
  [1.1, 1,   1,   0,   1,   1,    0,     0],
]
export const JACUZZI_RISE_TIME = JACUZZI_RISE.at(-1)[0]
const _spa = [0, 0, 0, 0, 0, 0, 0, 0]

export function jacuzziSit(t, from, target, out = {}) {
  const r = curveAt(JACUZZI_SIT, t, _spa), turn = turnTo(from.yaw, JACUZZI_FACE)
  const side = from.x < HOME_LAYOUT.spa.tub.x ? 1 : -1
  out.x = from.x + (target.x - from.x) * r[1]
  out.y = from.y + (target.y - from.y) * r[2] + r[3]
  out.z = from.z + (target.z - from.z) * r[1]
  out.yaw = from.yaw + turn * r[4]
  out.pitch = from.pitch + (JACUZZI_PITCH - from.pitch) * r[5] + r[6]
  out.roll = side * r[7] || 0
  return out
}

export function jacuzziRise(t, from, to, out = {}) {
  const r = curveAt(JACUZZI_RISE, t, _spa), dx = to.x - from.x, dz = to.z - from.z
  const face = Math.hypot(dx, dz) > .05 ? Math.atan2(-dx, -dz) : JACUZZI_FACE
  const turn = turnTo(from.yaw, face), side = to.x < HOME_LAYOUT.spa.tub.x ? -1 : 1
  out.x = from.x + dx * r[1]
  out.y = from.y + (to.y - from.y) * r[2] + r[3]
  out.z = from.z + dz * r[1]
  out.yaw = from.yaw + turn * r[4]
  out.pitch = from.pitch + (STAND_PITCH - from.pitch) * r[5] + r[6]
  out.roll = side * r[7] || 0
  return out
}

// Sun lounger: sit on the side, swing legs up, lean back smoothly onto the raised headrest;
// rising is a lighter cousin of bedRise/hammockRise (head lifts, sit up, swing legs over side, glance down, stand).
// [seconds, x share, z-to-mid share, z-to-end share, y share, yaw share, pitch share, pitch offset, roll]
const LOUNGER_SIT = [
  [0,   0,   0,   0,   0,   0,   0,    0,     0],
  [.36, .84, 1,   0,  .56, .35, .25, -.24, -.025], // sit on the side of the lounger
  [.66, .98, 1,  .36, .72, .82, .62, -.05,  .055], // swing legs up onto the cushion
  [1,   1,   1,   1,   1,   1,   1,    0,     0],  // lean back onto the raised headrest
]
export const LOUNGER_SIT_TIME = LOUNGER_SIT.at(-1)[0]
const LOUNGER_RISE = [
  [0,   0,   0,   0,   0,   0,   0,    0,     0],
  [.24, .04, .22, 0,  .12, .08, .12, -.06,  .03],  // head lifts off headrest
  [.58, .16, .88, 0,  .52, .36, .42, -.16,  .048], // sit up on the lounger
  [.88, .58, 1,  .52, .44, .88, .75, -.46, -.032], // swing legs over the side toward savedPos, glance down
  [1.1, .84, 1,  .85, .48, 1,   .88, -.32, -.01],  // lean forward, weight on feet
  [1.4, 1,   1,   1,   1,   1,   1,    0,     0],
]
export const LOUNGER_RISE_TIME = LOUNGER_RISE.at(-1)[0]
const _lounger = [0, 0, 0, 0, 0, 0, 0, 0, 0]

export function loungerSit(t, from, target, out = {}) {
  const r = curveAt(LOUNGER_SIT, t, _lounger), turn = turnTo(from.yaw, target.yaw)
  const side = from.x < target.x ? 1 : -1, sitZ = clamp(from.z, target.z + .35, target.z + .85)
  const zMid = from.z + (sitZ - from.z) * r[2]
  out.x = from.x + (target.x - from.x) * r[1]
  out.y = from.y + (target.y - from.y) * r[4]
  out.z = zMid + (target.z - zMid) * r[3]
  out.yaw = from.yaw + turn * r[5]
  out.pitch = from.pitch + (target.pitch - from.pitch) * r[6] + r[7]
  out.roll = side * r[8] || 0
  return out
}

export function loungerRise(t, from, to, out = {}) {
  const r = curveAt(LOUNGER_RISE, t, _lounger), dx = to.x - from.x, dz = to.z - from.z
  const face = Math.hypot(dx, dz) > .05 ? Math.atan2(-dx, -dz) : Math.PI
  const turn = turnTo(from.yaw, face), side = to.x < from.x ? -1 : 1
  const sitZ = clamp(to.z, from.z + .35, from.z + .85), zMid = from.z + (sitZ - from.z) * r[2]
  out.x = from.x + dx * r[1]
  out.y = from.y + (to.y - from.y) * r[4]
  out.z = zMid + (to.z - zMid) * r[3]
  out.yaw = from.yaw + turn * r[5]
  out.pitch = from.pitch + (STAND_PITCH - from.pitch) * r[6] + r[7]
  out.roll = side * r[8] || 0
  return out
}

// Backyard swing: turn toward the garden, drop onto the moving bench with a backward weight shift that kicks
// swing.vel once seated; rising damps/brakes the swing while leaning forward and stepping off onto clear ground.
export const SWING_FACE = Math.atan2(-Math.sin(HOME_LAYOUT.swing.ry), -Math.cos(HOME_LAYOUT.swing.ry))
export const SWING_PITCH = -.06
// [seconds, xz share, y share, y offset, yaw share, pitch share, pitch offset, roll]
const SWING_SIT = [
  [0,   0,   0,    0,    0,   0,    0,     0],
  [.26, .52, .35, -.04, .45, .3,  -.14,  .025], // turn toward garden, step in
  [.52, .94, .95, -.11, .92, .85,  .065, -.022], // drop onto bench with backward weight shift (kicks swing.vel)
  [.75, 1,   1,    0,   1,   1,    0,     0],
]
export const SWING_SIT_TIME = SWING_SIT.at(-1)[0]
const SWING_LAND_T = .5
// [seconds, xz share, y share, y offset, pitch share, pitch offset, roll]
const SWING_RISE = [
  [0,   0,   0,    0,    0,    0,     0],
  [.26, .22, .2,  -.1,  .28, -.26,  .03],  // brake swing, lean forward, glance down
  [.52, .72, .62, -.05, .68, -.14, -.018], // step forward off bench
  [.8,  1,   1,    0,   1,    0,     0],
]
export const SWING_RISE_TIME = SWING_RISE.at(-1)[0]
const SWING_OFF_T = .38
const _sw = [0, 0, 0, 0, 0, 0, 0, 0]

export function swingSit(sw, t, from, eye, out = {}) {
  const r = curveAt(SWING_SIT, t, _sw), turn = turnTo(from.yaw, SWING_FACE)
  if (!sw.seated && t >= SWING_LAND_T) {
    sw.seated = true
    sw.vel = clamp(sw.vel - .55, -1, 1)
  }
  out.x = from.x + (eye.x - from.x) * r[1]
  out.y = from.y + (eye.y - from.y) * r[2] + r[3]
  out.z = from.z + (eye.z - from.z) * r[1]
  out.yaw = from.yaw + turn * r[4]
  out.pitch = from.pitch + (SWING_PITCH - from.pitch) * r[5] + r[6]
  out.roll = r[7]
  return out
}

export function swingRise(sw, t, dt, from, eye, to, out = {}) {
  const r = curveAt(SWING_RISE, t, _sw)
  if (t < SWING_OFF_T) sw.vel *= Math.exp(-Math.max(0, dt) * 7)
  else sw.seated = false
  out.x = eye.x + (to.x - eye.x) * r[1]
  out.y = eye.y + (to.y - eye.y) * r[2] + r[3]
  out.z = eye.z + (to.z - eye.z) * r[1]
  out.yaw = from.yaw
  out.pitch = from.pitch + (STAND_PITCH - from.pitch) * r[4] + r[5]
  out.roll = r[6]
  return out
}

// ---------- Autonomous dog walks and indoor visits ----------
export const DOG_ZONE = { x0: -11.8, x1: 11.8, z0: -22.1, z1: -7.9 }

export function createDogState() {
  return {
    x: 1.5, z: -10.2, y: 0,
    yaw: 0.6,
    tx: -3.2, tz: -10.6,
    mode: 'trot',
    nextVisit: 16, destination: 'drink', route: null, stop: 0,
    rest: 0, lap: 0,
    timer: 3.5,
    phase: 0,
    tailPhase: 0,
    headPitch: 0,
    headYaw: 0,
    speed: 1.8,
  }
}

function pickDogTarget(solids, rnd) {
  for (let i = 0; i < 16; i++) {
    const x = DOG_ZONE.x0 + rnd() * (DOG_ZONE.x1 - DOG_ZONE.x0)
    const z = DOG_ZONE.z0 + rnd() * (DOG_ZONE.z1 - DOG_ZONE.z0)
    // Stay outside greenhouse interior & off the back patio steps
    const gh = HOME_LAYOUT.greenhouse
    if (x > gh.x0 - 0.5 && x < gh.x1 + 0.5 && z > gh.z0 - 0.5 && z < gh.z1 + 0.5) continue
    if (!solids || !solids.hit(x, z, 0.55)) return [x, z]
  }
  return [1.2, -10.4]
}

// Approach on the open strip below the beds. Wait until the dog can reach it
// without crossing a planter, then follow the middle of the steps and doorway.
const { dogBed, bowl } = HOME_LAYOUT
const patio = { x: 0, z: -9.65 }
const routes = {
  sleep: [patio, { x: 0, z: dogBed.z }, dogBed],
  drink: [patio, { x: 0, z: bowl.z }, { x: bowl.x - .52, z: bowl.z }],
}

function clearApproach(dog, solids) {
  if (!solids) return true
  const dx = patio.x - dog.x, dz = patio.z - dog.z
  const n = Math.ceil(Math.hypot(dx, dz) / .16)
  for (let i = 1; i <= n; i++) {
    if (solids.hit(dog.x + dx * i / n, dog.z + dz * i / n, .34)) return false
  }
  return true
}

function visit(dog, dt, rnd) {
  const waiting = dog.mode === 'sleep' || dog.mode === 'drink'
  if (waiting && dog.timer <= 0) {
    dog.mode = 'out'
    dog.stop--
  }
  const sleeping = dog.mode === 'sleep', drinking = dog.mode === 'drink'
  dog.rest = clamp(dog.rest + (sleeping ? dt : -dt) * 2, 0, 1)
  dog.lap = clamp(dog.lap + (drinking ? dt : -dt) * 3, 0, 1)
  const target = dog.route[dog.stop]
  const dx = target.x - dog.x, dz = target.z - dog.z, dist = Math.hypot(dx, dz)
  const walking = !waiting && dog.rest === 0 && dog.lap === 0 && dist > .001
  const desired = walking ? Math.atan2(dx, dz) : waiting ? Math.PI / 2 : dog.yaw
  const turn = Math.atan2(Math.sin(desired - dog.yaw), Math.cos(desired - dog.yaw))
  dog.yaw += clamp(turn, -dt * 6, dt * 6)
  dog.headYaw *= Math.max(0, 1 - dt * 6)
  dog.headPitch = dog.lap * (.99 + .09 * Math.sin(dog.timer * 11)) + dog.rest * .42
  dog.speed = walking && Math.abs(turn) < .55 ? 1.65 : 0
  if (walking) {
    const step = Math.min(dog.speed * dt, dist)
    dog.x += dx * step / dist
    dog.z += dz * step / dist
    dog.phase += step * 6.4
  } else if (!waiting && dist <= .001) {
    if (dog.mode === 'out') {
      if (--dog.stop < 0) {
        dog.route = null
        dog.nextVisit = 22 + rnd() * 24
        dog.destination = dog.destination === 'drink' ? 'sleep' : 'drink'
        dog.mode = 'glance'
        dog.timer = 1
      }
    } else if (dog.stop === dog.route.length - 1) {
      dog.mode = dog.destination
      dog.timer = visitDuration(dog.mode, rnd)
    } else dog.stop++
  }
  const onBed = clamp((dog.x - dogBed.x + dogBed.r + .1) / .3, 0, 1)
  dog.y = homeFloorAt(dog.x, dog.z) + dogBed.h * onBed + .018 * dog.speed * Math.abs(Math.sin(dog.phase))
  return dog
}

function visitDuration(mode, rnd) {
  return mode === 'sleep' ? 12 + rnd() * 9 : 4 + rnd() * 2
}

const _dogPush = { x: 0, z: 0 }
export function stepDog(dog, dt, solids, playerPos = null, rnd = Math.random, night = 0) {
  // A time preset can skip dusk entirely. Start in bed even on the first frame
  // of a night visit, and leave by the normal route after sunrise.
  if (night >= .5) {
    dog.x = dogBed.x
    dog.z = dogBed.z
    dog.mode = dog.destination = 'sleep'
    dog.route = routes.sleep
    dog.stop = routes.sleep.length - 1
    dog.timer = .5
    dog.yaw = Math.PI / 2
    dog.rest = 1
    dog.lap = 0
    dog.headYaw = 0
    return visit(dog, dt, rnd)
  }
  // During a gradual sunset, leave time to walk inside before dark.
  if (night > .05) {
    if (dog.mode === 'sleep') dog.timer = 1
    if (!dog.route && dog.nextVisit > 1) {
      dog.destination = 'sleep'
      dog.nextVisit = 0
    }
  }
  dog.timer -= dt
  dog.tailPhase += dt * (dog.mode === 'run' || dog.mode === 'glance' ? 18 : 11)

  if (!dog.route && (dog.nextVisit -= dt) <= 0) {
    if (clearApproach(dog, solids)) {
      dog.mode = 'in'
      dog.route = routes[dog.destination]
      dog.stop = 0
    } else dog.nextVisit = 1
  }
  if (dog.route) return visit(dog, dt, rnd)

  if (dog.mode === 'sniff' || dog.mode === 'glance') {
    dog.speed += (0 - dog.speed) * Math.min(1, dt * 8)
    dog.headPitch += ((dog.mode === 'sniff' ? 0.52 : -0.18) - dog.headPitch) * Math.min(1, dt * 6)
    if (dog.mode === 'glance' && playerPos) {
      const want = Math.atan2(playerPos.x - dog.x, playerPos.z - dog.z)
      let da = want - dog.yaw
      while (da > Math.PI) da -= Math.PI * 2
      while (da < -Math.PI) da += Math.PI * 2
      dog.headYaw = clamp(da, -0.7, 0.7)
    } else {
      dog.headYaw *= Math.max(0, 1 - dt * 5)
    }
    if (dog.timer <= 0) {
      const [tx, tz] = pickDogTarget(solids, rnd)
      dog.tx = tx; dog.tz = tz
      dog.mode = rnd() < 0.38 ? 'run' : 'trot'
      dog.timer = 2.5 + rnd() * 4.5
    }
    dog.y = homeFloorAt(dog.x, dog.z)
    return dog
  }

  // Moving: trot or joyful sprint (zoomies!)
  const dx = dog.tx - dog.x, dz = dog.tz - dog.z, dist = Math.hypot(dx, dz)
  if (dist < 0.55 || dog.timer <= 0) {
    const nearPlayer = playerPos && Math.hypot(playerPos.x - dog.x, playerPos.z - dog.z) < 5.5
    if (nearPlayer && rnd() < 0.45) {
      dog.mode = 'glance'
      dog.timer = 1.0 + rnd() * 1.4
    } else if (rnd() < 0.42) {
      dog.mode = 'sniff'
      dog.timer = 0.8 + rnd() * 1.8
    } else {
      const [tx, tz] = pickDogTarget(solids, rnd)
      dog.tx = tx; dog.tz = tz
      dog.mode = rnd() < 0.42 ? 'run' : 'trot'
      dog.timer = 2.2 + rnd() * 4.5
    }
    return dog
  }

  const targetSpeed = dog.mode === 'run' ? 4.2 : 1.95
  dog.speed += (targetSpeed - dog.speed) * Math.min(1, dt * 5)
  const wantYaw = Math.atan2(dx, dz)
  let da = wantYaw - dog.yaw
  while (da > Math.PI) da -= Math.PI * 2
  while (da < -Math.PI) da += Math.PI * 2
  dog.yaw += da * Math.min(1, dt * (dog.mode === 'run' ? 7.5 : 5.5))
  dog.headPitch += (-0.04 - dog.headPitch) * Math.min(1, dt * 6)
  dog.headYaw += (clamp(da * 0.5, -0.45, 0.45) - dog.headYaw) * Math.min(1, dt * 6)

  const step = Math.min(dist, dog.speed * dt)
  let nx = clamp(dog.x + Math.sin(dog.yaw) * step, DOG_ZONE.x0, DOG_ZONE.x1)
  let nz = clamp(dog.z + Math.cos(dog.yaw) * step, DOG_ZONE.z0, DOG_ZONE.z1)
  if (solids) {
    const hit = solids.push(nx, nz, 0.36, _dogPush)
    nx = clamp(_dogPush.x, DOG_ZONE.x0, DOG_ZONE.x1)
    nz = clamp(_dogPush.z, DOG_ZONE.z0, DOG_ZONE.z1)
    if (hit > 0) {
      // Pick a fresh aimless waypoint when bumping an obstacle
      const [tx, tz] = pickDogTarget(solids, rnd)
      dog.tx = tx; dog.tz = tz
    }
  }
  dog.x = nx; dog.z = nz
  dog.phase += dt * dog.speed * (dog.mode === 'run' ? 4.4 : 5.2)
  dog.y = homeFloorAt(dog.x, dog.z) + Math.abs(Math.sin(dog.phase)) * (dog.mode === 'run' ? 0.14 : 0.05)
  return dog
}
