// Sköldvik refinery's plan (issues #29, #178, rework): where everything stands, in the main map's own coordinates. No
// three.js here: world/places.js buildRefinery draws it with the models in assets/buildings/refinery.js, world/refinery.js
// fits it to the map (the pad it stands on, what keeps off it), and tests/refinery.test.js checks that it fits together.
//
// Loosely after the real Kilpilahti: one fenced site from the north shore down past where Hamnvägen ran, far to the
// south. The big tank farm fills the north-east by the shore, a grid of tanks in walled bunds; west of it the process
// units stand in two rows along a pipe rack (the spine), the stacks in a row beside them. Hamnvägen ends at the main
// gate (two lanes, a lifting barrier on each and the guard house between); inside it runs on as the site's avenue to
// the harbour, where the tankers load at the jetty. South of the avenue: Näste's truck loading terminal by the gate, the
// main control house, canteen, halls and workshops, a second line of process units, the LPG spheres, crude tanks
// along the south-east shore and a row of small tanks at the bottom. Everything smaller than the old plant, and more of it.
import { inPoly } from './geo.js'

// Näste's own blue, on its signs, roofs, clothes and vehicles (as CSS for what is painted on a canvas), and a deeper one for
// large painted metal. Its tankers have their own colours (assets/vehicles/tanker.js, assets/oil/things.js)
export const NASTE_BLUE = 0x1f4f9c, NASTE_DEEP = 0x173f86
export const NASTE_CSS = '#1f4f9c', NASTE_DEEP_CSS = '#173f86'

// ---------- the site ----------
// the fence, round the whole site (a closed polygon of [x, z], clockwise on the map). The gate is a gap in its west side.
export const FENCE = [
  [764, 1404], [800, 1394], [858, 1398], [890, 1386], [914, 1373], [944, 1371], [955, 1388], [964, 1410], [972, 1438],
  [975, 1498], [976.5, 1520], [976, 1543], [977, 1572], [958, 1584], [930, 1588], [922, 1603],
  [930, 1614], [934, 1621], [934, 1686], [928, 1688], [908, 1692], [900, 1700], [898, 1738], [764, 1742],
]
export const FENCE_H = 2.6
// the main gate on the fence's west side, where Hamnvägen comes in: the road ends at END, just outside; the fence's
// gap from z0 to z1; inside, the way in keeps right (south, +z) and the way out north, LANE from the middle (z), with the
// guard house on the island between them (GUARD: its middle, w along x by d) and a barrier across each lane at BAR_X
// (the way in's before the guard house, the way out's after it: each where its driver's window comes level with the
// guard house's)
export const GATE = { x: 764, z: 1553.5, z0: 1542, z1: 1565, lane: 3.6, end: [752, 1554.9], bar: { in: 767.5, out: 776.5 } }
export const GUARD = { x: 772, z: 1553.5, w: 4.2, d: 2.4, h: 3 }
// the barrier: its arm across its lane, ARM long, raised (up to 1) when a truck comes within BAR_NEAR of it
export const ARM = 4.4, BAR_NEAR = 16
// nothing stands across the gap, but nobody on foot or in a car of their own gets through it (refinery.js solids): what stops
// them can't be seen, STOP_OUT outside the fence's line. Näste's own trucks don't ask it
export const STOP_OUT = .5
// the fences out into the water from the site's corners, over the strip of shore on either side of the jetty, so that nobody
// walks along it to the ship: from the south-east corner and from the north-east one (each run with its outside to the
// left, as FENCE's: the side one comes from)
export const SHORE_FENCES = [[[951.5, 1686], [934, 1686]], [[944, 1371], [961, 1371]]]
// how far round the site no house stands (townplan.js), and no tree or road within the fence (refinery.js)
export const HOUSE_CLEAR = 50

// the site's roads (drawn flat on its paving, refinery.js): each { pts: [[x, z]...], w }. The avenue from the gate to the
// harbour, the ways round the units and the tanks
export const AVENUE_Z = 1553.5
export const ROADS = [
  { pts: [[764, AVENUE_Z], [958, AVENUE_Z]], w: 10 },
  // north: beside the spine rack, between the process units and the tank farm, along the farm's middle
  { pts: [[811.5, AVENUE_Z], [811.5, 1406]], w: 6 },
  { pts: [[869.5, AVENUE_Z], [869.5, 1400]], w: 6 },
  { pts: [[869.5, 1468.5], [962, 1468.5]], w: 6 },
  // south: to the second process line, the spheres and the bottom tanks
  { pts: [[790, AVENUE_Z], [790, 1735]], w: 6 },
  { pts: [[790, 1622], [928, 1622]], w: 6 },
  { pts: [[790, 1702], [895, 1702]], w: 6, old: true },
  { pts: [[896, 1622], [896, 1702]], w: 6 },
  // by the shore, north under the pipe rack between two of its frames: to the harbour plant (VAPOUR, PUMPS) and its tanks
  { pts: [[951.8, AVENUE_Z], [951.8, 1504]], w: 5 },
]

// ---------- Näste's truck loading terminal ----------
// by the gate, south of the avenue: the trucks turn in off it at the west (IN), drive south along the terminal's west
// side, east under the canopy along a bay lane each (BAYS: the lanes' z), stop under the loading arms at BAY_X, go on
// east, north up its east side and back west along the avenue to the gate. The canopy covers the bays (CANOPY: [x0, z0,
// x1, z1]); the parking for the waiting trucks is east of it (PARKING: its bays' rects)
export const TERMINAL = { rect: [794, 1566, 866, 1616], in: 798, out: 862 }
export const BAYS = [1574, 1581, 1588, 1595, 1602, 1609]
export const BAY_X = 832
export const CANOPY = [820, 1569, 846, 1613]
export const PARKING = Array.from({ length: 5 }, (_, i) => [872 + i * 5, 1570, 876 + i * 5, 1586])

// ---------- tanks ----------
// a tank: { x, z, r, h, roof: 'float' (crude: floating roof) | 'cone' (products), bund: its bund's index }; a bund:
// { rect: [x0, z0, x1, z1] } round its tanks, BUND_PAD out from them. The tanks stand in blocks of nx by nz, a block
// to a bund
export const FLOAT_ROOF = .84
export const BUND_PAD = 2.5
export const BUND_H = 1.2
export const BUNDS = [], TANKS = []
function block(x0, z0, nx, nz, r, h, roof, step = 2 * r + 5, old = false) {
  const bi = BUNDS.length, tanks = []
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    // (the heights vary a little, tank by tank)
    const k = (i * 7 + j * 3 + bi * 5) % 4
    tanks.push({ x: x0 + BUND_PAD + r + i * step, z: z0 + BUND_PAD + r + j * step, r, h: h * (1 + (k - 1.5) * .06), roof, bund: bi })
  }
  const x1 = x0 + 2 * (BUND_PAD + r) + (nx - 1) * step, z1 = z0 + 2 * (BUND_PAD + r) + (nz - 1) * step
  BUNDS.push({ rect: [x0, z0, x1, z1], roof, old })
  TANKS.push(...tanks)
}
// the north-east farm: crude tanks by the shore, product tanks inland of them, a road through its middle (z 1468)
block(873, 1403, 2, 2, 4.6, 6.4, 'cone')
block(903, 1393, 2, 2, 5, 6.6, 'cone')
block(940, 1398, 1, 2, 6, 6.8, 'float')
block(873, 1432, 2, 2, 4.6, 6.4, 'cone')
block(940, 1434, 1, 1, 6, 6.8, 'float')
block(873, 1473, 3, 1, 3.6, 7.2, 'cone')
block(873, 1487, 3, 2, 3.6, 7.2, 'cone')
block(911, 1473, 2, 2, 5.6, 6.8, 'float')
block(945, 1473, 1, 1, 6, 6.8, 'float')
// (between the crude tanks and the road: a wooded hill, refinerygreen.js)
// along the south-east shore: crude tanks
block(899, 1627, 1, 3, 6.2, 7, 'float')
// the bottom row: small product tanks, the western six abandoned
block(797, 1707, 6, 1, 3, 6.4, 'cone', 9, true)
block(855, 1707, 3, 1, 3.4, 6.8, 'cone', 9.6)
// by the shore, north of the jetty: what is loaded at the quay next
block(956.5, 1504.5, 1, 2, 4.6, 6.4, 'cone')
export const CRUDE = TANKS.filter(t => t.roof === 'float')
export const PRODUCT = TANKS.filter(t => t.roof === 'cone')
export const bundOf = t => BUNDS[t.bund].rect
// a bund's floor: level, at the highest ground in it ({ y, lo: the lowest }), heightAt(x, z) the ground
export function bundFloor(rect, heightAt) {
  const [x0, z0, x1, z1] = rect
  let hi = -Infinity, lo = Infinity
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const y = heightAt(x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 4); hi = Math.max(hi, y); lo = Math.min(lo, y) }
  return { y: hi + .05, lo }
}
export const tankFloor = (t, heightAt) => bundFloor(bundOf(t), heightAt)

// LPG spheres on legs: { x, z, r }; each stands with its centre r + SPHERE_LEG over the ground. And bullets: LPG lying
// on saddles ({ x, z, len, r }, along x)
export const SPHERE_LEG = 1.8
export const SPHERES = [{ x: 848, z: 1634, r: 3.4 }, { x: 858, z: 1634, r: 3.4 }, { x: 868, z: 1634, r: 3.4 }, { x: 878, z: 1634, r: 3.4 }]
export const BULLETS = [{ x: 820, z: 1630, len: 14, r: 1.4 }, { x: 820, z: 1635, len: 14, r: 1.4 }]

// ---------- process units ----------
// each { x, z, w (along x), d (along z), kind, seed, a (its turn: 0 or π, its pipes towards its rack) }. kind: 'cdu'
// (the crude unit: the old plant's process unit, smaller), 'frame' (columns in a steel frame, air coolers on top), 'fcc'
// (the cat cracker: reactor and regenerator, tall), 'reformer' (a long furnace and reactors in a row), 'hydro'
// (thick-walled reactors, the compressor house), 'sulfur' (low vessels, the incinerator's stack)
export const SPINE_X = 818
export const UNITS = [
  // the north line: two rows along the spine rack (x SPINE_X), west and east of it, each with a gap where a wooded hill
  // rises (refinerygreen.js)
  { x: 793, z: 1419, w: 28, d: 18, kind: 'cdu', a: 0 },
  { x: 793, z: 1444, w: 28, d: 20, kind: 'frame', a: 0 },
  { x: 793, z: 1496, w: 28, d: 20, kind: 'reformer', a: 0 },
  { x: 793, z: 1522, w: 28, d: 20, kind: 'hydro', a: 0 },
  { x: 842, z: 1419, w: 28, d: 18, kind: 'frame', a: Math.PI, hut: 'n' },
  { x: 842, z: 1470, w: 28, d: 20, kind: 'frame', a: Math.PI },
  { x: 842, z: 1496, w: 28, d: 20, kind: 'sulfur', a: Math.PI },
  { x: 842, z: 1522, w: 28, d: 20, kind: 'frame', a: Math.PI },
  // the south line, along its rack (z 1672)
  { x: 815, z: 1657, w: 24, d: 18, kind: 'frame', a: 0 },
  { x: 843, z: 1657, w: 24, d: 18, kind: 'reformer', a: 0 },
  { x: 871, z: 1657, w: 24, d: 18, kind: 'hydro', a: 0 },
  { x: 815, z: 1687, w: 24, d: 18, kind: 'sulfur', a: Math.PI, hut: 'n', old: true },
  { x: 843, z: 1687, w: 24, d: 18, kind: 'frame', a: Math.PI, hut: 'n', old: true },
  { x: 871, z: 1687, w: 24, d: 18, kind: 'fcc', a: Math.PI, hut: 'n' },
].map((u, i) => ({ ...u, seed: i * 17 + 3 }))
// the abandoned corner ([x0, z0, x1, z1]): its units and tanks (old: true) rusty, dark at night and overgrown
export const OLD = [794, 1676.5, 856.5, 1722]
// (the crude unit's model is the old process unit, drawn at CDU_K of its size)
export const CDU_K = .62
// the harbour plant, by the shore just north of the jetty's rack: the vapour recovery, which takes back the petrol out of the
// air that the ships blow out as they load (two carbon beds in a frame, a column), and the loading pumps under a roof of their own.
// Each its middle, w along x by d along z
export const VAPOUR = { x: 944, z: 1514.5, w: 9, d: 13 }, PUMPS = { x: 944, z: 1533, w: 9, d: 14 }
// the process unit the old plan had: the crude unit (its workers and the heater's smoke)
export const PROCESS = [UNITS[0].x, UNITS[0].z]

// the cooling towers: a block of cells each with its fan in a stack on top, { x, z, w (along x), d, h, cells }
export const COOLERS = [{ x: 880, z: 1729, w: 24, d: 9, h: 7, cells: 4 }]

// the stacks in a row east of the north units ([x, z, height]; the first one smokes), each with a platform at
// STACK_DECK of its height; the flare in the far south-west corner, away from the gate and the tanks
export const STACKS = [[861.5, 1410, 34], [861.5, 1432, 28], [861.5, 1446, 30], [861.5, 1484, 26], [861.5, 1510, 24]]
export const STACK_DECK = .82
export const FLARE = [775, 1728]
// and a second one on the green by the harbour, its light over the water (they burn in turn: flareTurn)
export const FLARES = [FLARE, [946, 1574]]
export const FLARE_BASE = 3

// ---------- pipe racks ----------
// each a path of straight runs joined at right angles; loop: an expansion loop on the longest run
export const RACKS = [
  // the spine, north and south between the north units' two rows, and on across the avenue to the south units
  { path: [[SPINE_X, 1410], [SPINE_X, 1534]] },
  // the spine's branch east to the tank farm, between the rows (z 1457), and on through the farm to the shore
  { path: [[SPINE_X + 3, 1457.5], [870, 1457.5]] },
  { path: [[874, 1462.5], [960, 1462.5]], loop: true },
  // from the farm down beside the avenue's end to the jetty
  { path: [[936, 1509], [936, 1546], [974, 1546]] },
  // the south line's rack, from the units to the crude tanks by the shore, and up to the loading terminal
  { path: [[819, 1617], [798, 1617], [798, 1672], [891, 1672]] },
]
export const RACK_W = 3.4
// an expansion loop: the upper pipes bend out LOOP_D to the rack's left (local +z) over LOOP_W in the middle of a run
export const LOOP_W = 5, LOOP_D = 4

// ---------- buildings ----------
// each { x, z, w (along x), d (along z), h, kind, name?, a: its turn (rotation.y; its front, door and name, on +z at 0) }.
// kind: 'control' (the main control house: three storeys, the top two glazed all round with windows leaning out,
// CONTROL_FLOORS), 'office', 'canteen', 'hall' (big doors), 'workshop', 'fire' (the fire station, red doors), 'lab',
// 'substation', 'hut' (a unit's own small control and analyser house)
export const CONTROL_FLOORS = 3, FLOOR_H = 3.4
export const BUILDINGS = [
  { x: 775, z: 1580, w: 12, d: 12, h: CONTROL_FLOORS * FLOOR_H, kind: 'control', name: 'KONTROLLRUM', a: 0 },
  { x: 776, z: 1602, w: 14, d: 8, h: 7, kind: 'office', name: 'NÄSTE', a: 0 },
  { x: 776, z: 1620, w: 14, d: 9, h: 4.2, kind: 'canteen', name: 'MATSAL', a: 0 },
  { x: 776, z: 1642, w: 15, d: 12, h: 7, kind: 'hall', name: 'FÖRRÅD', a: 0 },
  { x: 776, z: 1662, w: 15, d: 12, h: 7, kind: 'workshop', name: 'VERKSTAD', a: 0 },
  { x: 776, z: 1682, w: 14, d: 10, h: 6, kind: 'fire', name: 'BRANDSTATION', a: 0 },
  { x: 777, z: 1701, w: 12, d: 8, h: 4.5, kind: 'lab', name: 'LABORATORIUM', a: 0 },
  { x: 826, z: 1544, w: 8, d: 4, h: 3.2, kind: 'substation', a: Math.PI },
  { x: 900, z: 1543.5, w: 22, d: 9, h: 7, kind: 'hall', name: 'UTRUSTNING', a: Math.PI },
  { x: 925, z: 1543.5, w: 12, d: 9, h: 6, kind: 'workshop', a: Math.PI },
  { x: 852, z: 1544.5, w: 10, d: 6, h: 3.6, kind: 'hut', name: 'KONTROLL NORR', a: Math.PI },
  { x: 903, z: 1584, w: 9, d: 6, h: 3.6, kind: 'hut', name: 'KONTROLL SYD', a: Math.PI },
  { x: 913, z: 1584, w: 7, d: 5, h: 3.2, kind: 'substation', a: Math.PI },
]
// the main control house
export const CONTROL = BUILDINGS[0]
// each unit's own small house: on its side away from the rack, at its corner
export const UNIT_HUT = { w: 4, d: 3, h: 2.8 }
// (on its south side, or its north (hut: 'n') where the south side is taken)
export const unitHut = u => {
  const s = Math.cos(u.a) > 0 ? -1 : 1, n = u.hut === 'n' ? -1 : 1
  return { x: u.x + s * (u.w / 2 - UNIT_HUT.w / 2 - .5), z: u.z + n * (u.d / 2 + UNIT_HUT.d / 2 + 1), w: UNIT_HUT.w, d: UNIT_HUT.d, h: UNIT_HUT.h, kind: 'hut', a: n < 0 ? Math.PI : 0 }
}

// ---------- before the gate ----------
// what is paved outside it, level with the site ([x0, z0, x1, z1] each): the forecourt, from the end of Hamnvägen (which
// widens into it: FLARE_IN) to the fence, and the staff car park north of it with its way in (drawn by refinerypaving.js
// yardSurface and assets/buildings/refinerygate.js)
export const COURT = [755, 1545, 764.1, 1562]
export const STAFF_LOT = [741, 1524, 761, 1540], STAFF_WAY = [755, 1540, 761, 1545]
export const FLARE_IN = [[GATE.end[0] - .1, 1551.7], [755, 1548.6], [755, 1561.6], [GATE.end[0] - .1, 1558.8]]
export const YARD = [COURT, STAFF_WAY, STAFF_LOT]
// is (x, z) on it (or within m of it)
export function onYard(x, z, m = 0) {
  if (x < STAFF_LOT[0] - m || x > COURT[2] + m || z < STAFF_LOT[1] - m || z > COURT[3] + m) return false
  if (YARD.some(([x0, z0, x1, z1]) => x >= x0 - m && x <= x1 + m && z >= z0 - m && z <= z1 + m)) return true
  // (the way in from the road: straight edges from its width to the forecourt's)
  const [a, b, c, d] = FLARE_IN, t = (x - a[0]) / (b[0] - a[0])
  return t >= 0 && t <= 1 && z >= a[1] + (b[1] - a[1]) * t - m && z <= d[1] + (c[1] - d[1]) * t + m
}
// the car park's middle, its bays (BAY_W wide, BAY_D deep: a row on either side of the lane through it) and the cars in
// them: { x, z, a (rotation.y: nose north at π / 2) }
export const STAFF = [751, 1532]
export const BAY_W = 2.3, BAY_D = 4.2
export const STAFF_BAYS = [
  ...Array.from({ length: 8 }, (_, i) => ({ x: 741.8 + BAY_W * (i + .5), z: 1524.4 + BAY_D / 2, n: true })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 741.8 + BAY_W * (i + .5), z: 1539.6 - BAY_D / 2, n: false })),
]
// (some of them backed in)
export const STAFF_CARS = [0, 1, 3, 4, 6, 9, 10, 12].map(i => ({ x: STAFF_BAYS[i].x, z: STAFF_BAYS[i].z, a: STAFF_BAYS[i].n === (i % 4 !== 3) ? Math.PI / 2 : -Math.PI / 2 }))
// at the ends of the gate's gap: a low wall from the fence's post in to the gate's own pillar ([z, z] each, at GATE.x), the
// flagpoles on the grass beside the forecourt (FLAG_H high), and the car park's sign
export const WINGS = [[GATE.z0, 1544.6], [GATE.z1, 1562.4]]
export const PILLAR = .8
export const FLAGS = [[758, 1564.2], [758, 1567.1], [758, 1570]], FLAG_H = 8
export const STAFF_SIGN = [754.2, 1541]
// the lamp posts there ([x, z, which way the lamp reaches: 1 is south, -1 north])
export const YARD_LAMPS = [[751, 1523.2, 1], [752.6, 1563.4, -1]]

// light masts round the site, on the grass or in a corner, never where one drives (tests/oil.test.js, tests/refinery.test.js)
export const MAST_H = 18
export const MASTS = [
  [770, 1412], [770, 1480], [868, 1396], [962, 1425], [874.6, 1543.4], [940, 1523.5], [802, 1545.2], [867.2, 1570], [914, 1612],
  [800, 1640], [890, 1648], [800, 1735], [884, 1736], [784, 1567], [824, 1470], [910, 1513],
]

// how the flare looks at a moment: it burns only after dark and smokes by day. night: 0 by day to 1 at night; t: the
// world clock (seconds); wind: [x, z] the smoke's drift. Gives flame (0..1: how much of it shows; 0 all day), flick (its
// height, flickering round 1), lean ([x, z], downwind, swaying), glow (its light's strength), smoke and sparks (per second).
// lit: how much it burns in its turn (flareTurn)
export const FLAME_DUSK = [.3, .6]
export function flareLook(night, t, wind = [1.2, -.4], lit = 1) {
  const [a, b] = FLAME_DUSK, u = Math.min(1, Math.max(0, (night - a) / (b - a))), flame = u * u * (3 - 2 * u) * lit
  // (several sines of unrelated speeds: a flicker that doesn't repeat to the eye)
  const flick = 1 + Math.sin(t * 9.3) * .07 + Math.sin(t * 15.7 + 1.3) * .05 + Math.sin(t * 23.1 + 2.1) * .03
  const sway = 1 + Math.sin(t * 1.7) * .25 + Math.sin(t * 3.9 + .7) * .1, w = Math.hypot(...wind) || 1
  return {
    flame, flick,
    lean: [wind[0] / w * 2.4 * sway, wind[1] / w * 2.4 * sway],
    glow: flame * flick,
    smoke: 1.6 - flame * .9,
    sparks: flame * 5,
  }
}

// The flares burn in turn, never two at once, so one light serves them all: each for BURN seconds, flaring up and dying
// down over FADE of them, then all dark for DARK before the next. At t: { i: whose turn it is, lit: how much it burns }.
// lit is 0 whenever i changes, so the light moves unseen
export const FLARE_BURN = 180, FLARE_DARK = 20, FLARE_FADE = 5
export function flareTurn(t, n = FLARES.length) {
  const turn = FLARE_BURN + FLARE_DARK, k = Math.floor(t / turn), s = t - k * turn
  const u = Math.max(0, Math.min(1, s / FLARE_FADE, (FLARE_BURN - s) / FLARE_FADE))
  return { i: ((k % n) + n) % n, lit: u * u * (3 - 2 * u) }
}

// a barrier's arm (0 down, 1 up), eased towards up while a truck is within BAR_NEAR of it, down again after: from up,
// the arm now, and dt
export const barStep = (arm, up, dt) => Math.max(0, Math.min(1, arm + (up ? 1.4 : -.8) * dt))

// the workers, in blue and yellow (assets/people/worker.js), each a pose and a turn (a: rotation.y; facing +z at 0) and
// where they stand: on the ground; on a crude tank's floating roof or in a bund (i: in CRUDE or TANKS, dx, dz from its
// middle); on top of a sphere; on a stack's platform (ang: where round it); on the crude unit (at: [x, y, z] round its
// middle at the model's size, y over its ground)
export const WORKERS = [
  // at the control house and the canteen, at the gate, at the terminal
  { on: 'ground', x: 772, z: 1588, a: 0, pose: 'stand' },
  { on: 'ground', x: 780, z: 1588.5, a: 2.6, pose: 'stand' },
  { on: 'ground', x: 784, z: 1626, a: -1.2, pose: 'stand' },
  { on: 'ground', x: 772.5, z: 1557, a: Math.PI / 2, pose: 'work' },
  { on: 'ground', x: 830, z: 1584.5, a: Math.PI, pose: 'work' },
  { on: 'ground', x: 834, z: 1598.5, a: 0, pose: 'work' },
  // up a stack: on its platform, and one on its ladder; at the crude unit's pumps
  { on: 'stack', i: 2, ang: .8, pose: 'reach' },
  { on: 'ladder', i: 1, up: 7, pose: 'climb' },
  { on: 'process', at: [-1.2, 0, 16.6], a: Math.PI, pose: 'work' },
  // on a floating roof, in the bunds checking the valves, on top of a sphere, up a stack, at the jetty's way out
  { on: 'tank', i: 0, dx: 2, dz: 1.5, a: .8, pose: 'stand' },
  { on: 'bund', i: 3, dx: -6.2, dz: 0, a: Math.PI / 2, pose: 'work' },
  { on: 'bund', i: 16, dx: 0, dz: -5, a: 0, pose: 'work' },
  { on: 'sphere', i: 1, a: 2, pose: 'work' },
  { on: 'stack', i: 0, ang: 2.4, pose: 'reach' },
  { on: 'ground', x: 950, z: 1548, a: Math.PI / 2, pose: 'work' },
  { on: 'ground', x: 812, z: 1500, a: -Math.PI / 2, pose: 'work' },
]
// the workers are out by day only (night: 0 by day to 1 at night, as world/index.js has it: they go home once the sun
// is down, WORK_NIGHT)
export const WORK_NIGHT = .5
export const workersOut = night => night < WORK_NIGHT

// where each worker stands: { x, y (their feet), z, a, pose, i (which of them: their look), on }, heightAt(x, z) the ground
export function workerSpots(heightAt) {
  const [px, pz] = PROCESS, py = heightAt(px, pz)
  return WORKERS.map((w, i) => {
    const s = { a: w.a ?? 0, pose: w.pose, i, on: w.on }
    if (w.on === 'ground') return { ...s, x: w.x, z: w.z, y: heightAt(w.x, w.z) }
    if (w.on === 'process') return { ...s, x: px + w.at[0] * CDU_K, y: py + w.at[1] * CDU_K, z: pz + w.at[2] * CDU_K }
    if (w.on === 'tank' || w.on === 'bund') {
      const t = w.on === 'tank' ? CRUDE[w.i] : TANKS[w.i], f = tankFloor(t, heightAt)
      return { ...s, x: t.x + w.dx, z: t.z + w.dz, y: f.y + (w.on === 'tank' ? t.h * FLOAT_ROOF : 0) }
    }
    if (w.on === 'sphere') { const p = SPHERES[w.i]; return { ...s, x: p.x, z: p.z, y: heightAt(p.x, p.z) + 2 * p.r + SPHERE_LEG + .03 } }
    if (w.on === 'stack') {
      const [x, z, h] = STACKS[w.i], r = stackR(h) * .72 + .45
      return { ...s, x: x + Math.cos(w.ang) * r, z: z + Math.sin(w.ang) * r, y: heightAt(x, z) + h * STACK_DECK + .2, a: Math.PI / 2 - w.ang + Math.PI }
    }
    if (w.on === 'ladder') {
      // (up a stack's ladder, on its east side, facing it: refinery.js stack)
      const [x, z, h] = STACKS[w.i]
      return { ...s, x: x + stackR(h) + LADDER_OUT + .3, z, y: heightAt(x, z) + w.up, a: -Math.PI / 2 }
    }
    throw new Error(`a worker on ${w.on}?`)
  })
}
// a stack's radius at its foot, h high; its ladder (up its east side to the platform) LADDER_OUT out from it
export const stackR = h => Math.max(1.3, h * .05)
export const LADDER_OUT = .35

// ---------- the pipe racks' runs and pipes ----------
// a rack's runs: { x, z (the middle), len, a (rotation.y that lays a run built along x on it), from, to }
export function rackRuns(path) {
  const runs = []
  for (let i = 1; i < path.length; i++) {
    const [x0, z0] = path[i - 1], [x1, z1] = path[i]
    runs.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, len: Math.hypot(x1 - x0, z1 - z0), a: -Math.atan2(z1 - z0, x1 - x0), from: path[i - 1], to: path[i] })
  }
  return runs
}

// the run a rack's loop is on (its longest), and the rectangle the loop covers in world coordinates: its four corners
export function loopOf(rack) {
  if (!rack.loop) return null
  const run = rackRuns(rack.path).reduce((a, b) => b.len > a.len ? b : a)
  const c = Math.cos(run.a), s = Math.sin(run.a), at = (u, v) => [run.x + u * c + v * s, run.z - u * s + v * c]
  return { run, corners: [at(-LOOP_W / 2, 0), at(LOOP_W / 2, 0), at(LOOP_W / 2, RACK_W / 2 + LOOP_D), at(-LOOP_W / 2, RACK_W / 2 + LOOP_D)] }
}

// the pipes a rack carries: on its two tiers (TIER: the beams' tops), each at an offset `o` across the rack (to its
// left, +), `r` thick, `up`: on the upper tier
export const TIER = [4.2, 6.4]
export const RACK_PIPES = [
  { o: -1.15, r: .3 }, { o: -.4, r: .3 }, { o: .35, r: .38 }, { o: 1.15, r: .22 },
  { o: -.9, r: .3, up: true }, { o: 0, r: .3, up: true }, { o: .9, r: .26, up: true },
].map(p => ({ ...p, y: (p.up ? TIER[1] : TIER[0]) - .45 + p.r }))
// at a rack's ends (drop) its pipes run on past the last bent, the lower ones DROP_OUT[0], the upper DROP_OUT[1] (so
// none crosses another on the way down) and turn down into the ground, through a footing
export const DROP_OUT = [.7, 1.6]
const PIPE_DOWN = -.3

// each pipe of a rack as one path of [x, y, z] points (y over the rack's base), with every bend a right angle: offset
// from the rack's path, round its corners, out in the loop (the upper pipes: nested U's, the pipe nearest the loop's
// side outermost, so none crosses another) and, with drop, down into the ground at both ends
export function rackPipes(path, { loop = false, drop = false } = {}) {
  const runs = rackRuns(path), dirs = runs.map(r => [(r.to[0] - r.from[0]) / r.len, (r.to[1] - r.from[1]) / r.len])
  const left = ([dx, dz]) => [-dz, dx]
  const loopRun = loop ? runs.indexOf(runs.reduce((a, b) => b.len > a.len ? b : a)) : -1
  const upper = RACK_PIPES.filter(p => p.up).sort((a, b) => a.o - b.o)
  return RACK_PIPES.map(p => {
    const pts = []
    path.forEach((P, i) => {
      // (a corner: the offset lines of the two runs meet at P + o (n1 + n2))
      const n1 = left(dirs[Math.max(0, i - 1)]), n2 = left(dirs[Math.min(dirs.length - 1, i)])
      const n = i === 0 ? n2 : i === path.length - 1 ? n1 : [n1[0] + n2[0], n1[1] + n2[1]]
      pts.push([P[0] + p.o * n[0], p.y, P[1] + p.o * n[1]])
      if (i === loopRun && p.up) {
        const run = runs[i], d = dirs[i], nn = left(d), k = upper.indexOf(p), j = upper.length - 1 - k
        const w = LOOP_W / 2 - j * .7, out = RACK_W / 2 + LOOP_D - j * .7, at = (u, v) => [run.x + u * d[0] + v * nn[0], p.y, run.z + u * d[1] + v * nn[1]]
        pts.push(at(-w, p.o), at(-w, out), at(w, out), at(w, p.o))
      }
    })
    if (drop) {
      const out = DROP_OUT[p.up ? 1 : 0], d0 = dirs[0], d1 = dirs.at(-1), a = pts[0], b = pts.at(-1)
      pts.unshift([a[0] - d0[0] * out, PIPE_DOWN, a[2] - d0[1] * out], [a[0] - d0[0] * out, p.y, a[2] - d0[1] * out])
      pts.push([b[0] + d1[0] * out, p.y, b[2] + d1[1] * out], [b[0] + d1[0] * out, PIPE_DOWN, b[2] + d1[1] * out])
    }
    return { ...p, pts }
  })
}

// ---------- what stands where ----------
// as circles ({ kind, x, z, r }) and rectangles ({ kind, rect: [x0, z0, x1, z1] }): for the tests, the solids of first
// person and the trees' and roads' keep-off
const rectOf = o => [o.x - o.w / 2, o.z - o.d / 2, o.x + o.w / 2, o.z + o.d / 2]
// a building's rectangle turned by a (only by quarter turns: w and d swap)
const turnedRect = o => Math.abs(Math.sin(o.a ?? 0)) > .5 ? rectOf({ ...o, w: o.d, d: o.w }) : rectOf(o)
export function footprints() {
  return [
    ...BUNDS.map((b, i) => ({ kind: 'bund', rect: b.rect, i })),
    ...SPHERES.map(s => ({ kind: 'sphere', x: s.x, z: s.z, r: s.r + .5 })),
    ...BULLETS.map(b => ({ kind: 'bullet', rect: [b.x - b.len / 2 - .5, b.z - b.r - .4, b.x + b.len / 2 + .5, b.z + b.r + .4] })),
    ...UNITS.map((u, i) => ({ kind: 'unit', rect: rectOf(u), i })),
    ...UNITS.map(u => ({ kind: 'hut', rect: rectOf(unitHut(u)) })),
    ...COOLERS.map(c => ({ kind: 'cooler', rect: rectOf(c) })),
    { kind: 'vapour', rect: rectOf(VAPOUR) }, { kind: 'pumps', rect: rectOf(PUMPS) },
    ...STACKS.map(([x, z, h]) => ({ kind: 'stack', x, z, r: stackR(h) + .6 })),
    ...FLARES.map(([x, z]) => ({ kind: 'flare', x, z, r: FLARE_BASE + .2 })),
    ...BUILDINGS.map(b => ({ kind: b.kind === 'control' ? 'control' : 'building', rect: turnedRect(b), name: b.name })),
    { kind: 'guard', rect: rectOf(GUARD) },
    ...MASTS.map(([x, z]) => ({ kind: 'mast', x, z, r: .6 })),
  ]
}
// is (x, z) inside the fence
export const inFence = (x, z) => inPoly(x, z, FENCE)
// the fence's runs: [a, b] each, the gate's gap left out, and any holes in it ([{ x, z, w }]: the middle, on the fence, and
// how wide)
export function fenceRuns(holes = []) {
  if (holes.length) return holes.reduce((runs, h) => runs.flatMap(([a, b]) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), t = ((h.x - a[0]) * dx + (h.z - a[1]) * dz) / l, off = Math.abs((h.x - a[0]) * dz - (h.z - a[1]) * dx) / l
    if (off > 1 || t < h.w / 2 || t > l - h.w / 2) return [[a, b]]
    const at = d => [a[0] + dx * d / l, a[1] + dz * d / l]
    return [[a, at(t - h.w / 2)], [at(t + h.w / 2), b]]
  }), fenceRuns())
  const out = []
  FENCE.forEach((a, i) => {
    const b = FENCE[(i + 1) % FENCE.length]
    // (the gate: on the west side, x = GATE.x)
    if (a[0] === GATE.x && b[0] === GATE.x && Math.min(a[1], b[1]) < GATE.z0 && Math.max(a[1], b[1]) > GATE.z1) {
      // (from a to the gap's near side, and from its far side on to b)
      const sg = Math.sign(b[1] - a[1]), near = sg > 0 ? GATE.z0 : GATE.z1, far = sg > 0 ? GATE.z1 : GATE.z0
      out.push([a, [GATE.x, near]], [[GATE.x, far], b])
    } else out.push([a, b])
  })
  return out
}
