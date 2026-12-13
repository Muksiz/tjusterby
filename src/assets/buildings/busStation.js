// Borgå busstation: terminal building (glazed waiting hall, Matkahuolto counter, café corner, cantilevered canopy,
// skylight and parcel dock), island platform canopy (windscreens, timetable, bay numbers, benches, night lights),
// and a covered bicycle rack. Built at the origin, standing on y = 0.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, ball, MAT, mesh, signMesh, signTexture } from '../../world/kit.js'

const BLUE = 0x1d5fa8
const STEEL = 0x3b4248
const ROOF = 0x454c52
const WALL = 0xe8dfd1
const PLINTH = 0xb9b6ad
const WOOD = 0xb68d5c

// Shared translucent architectural glazing for the waiting hall and platform windscreens.
const paneMat = () => standardMat({ color: 0xbfe2f2, roughness: .08, metalness: .25, transparent: true, opacity: .24 })

// Helper for axis-aligned boxes from [xa..xb, ya..yb, za..zb]
const blk = (xa, xb, ya, yb, za, zb, col) => part(box(xb - xa, yb - ya, zb - za), col, { x: (xa + xb) / 2, y: ya, z: (za + zb) / 2 })

// Terminal building: 18 × 5 m hall on a 22 × 6.6 m concrete plinth (x: [-11..11], z: [-3.3..3.3]).
// Front (+z) faces the bus lane and boarding platform.
export function busTerminal() {
  const g = new THREE.Group()
  const H = 4.2, U = .24 // plinth height above y = 0
  const x0 = -9, x1 = 9, z0 = -2.6, z1 = 1.9

  // Concrete sidewalk plinth + kerb edge
  const plinth = [
    blk(-10.5, 11.5, -.1, U, -3.1, 3.5, PLINTH),
    blk(-10.5, 11.5, -.1, U + .03, 3.35, 3.5, 0xc9c6bd),
  ]

  // Hollow shell: terrazzo floor, back wall, side walls, solid corner piers & upper spandrel on front (+z)
  const shell = [
    blk(x0, x1, U - .02, U + .05, z0, z1, 0xc9c3b6), // interior floor
    blk(x0, x1, U, U + H, z0, z0 + .28, WALL), // back wall
    blk(x0, x0 + .28, U, U + H, z0, z1, WALL), // west wall
    blk(x1 - .28, x1, U, U + H, z0, z1, WALL), // east wall
    // Brick/stone dado base around exterior
    blk(x0 - .04, x1 + .04, U, U + .55, z0 - .04, z0 + .04, 0x7b6a5a),
    blk(x0 - .04, x0 + .04, U, U + .55, z0, z1, 0x7b6a5a),
    blk(x1 - .04, x1 + .04, U, U + .55, z0, z1, 0x7b6a5a),
    // Front (+z) framing: corner piers, door piers, upper spandrel and low kick-wall under windows
    blk(x0, x0 + 1.1, U, U + H, z1 - .24, z1, WALL),
    blk(x1 - 1.1, x1, U, U + H, z1 - .24, z1, WALL),
    blk(x0 + 1.1, -1.35, U, U + .5, z1 - .22, z1, 0x7b6a5a),
    blk(1.35, x1 - 1.1, U, U + .5, z1 - .22, z1, 0x7b6a5a),
    blk(x0, x1, U + 3.05, U + H, z1 - .24, z1, WALL),
    // Dark steel window mullions & sliding entrance door frame
    ...[-6.2, -3.8, -1.35, 1.35, 3.8, 6.2].map(x => blk(x - .08, x + .08, U, U + 3.05, z1 - .2, z1 + .02, STEEL)),
    blk(-1.35, 1.35, U + 2.45, U + 2.58, z1 - .2, z1 + .02, STEEL),
    blk(-.05, .05, U, U + 2.45, z1 - .14, z1 - .06, STEEL), // sliding door center seam
    // Side service door on the east wall (Matkahuolto parcel hatch)
    blk(x1 - .04, x1 + .06, U, U + 2.35, -1.5, .4, 0x525b62),
    blk(x1 - .02, x1 + .08, U + 2.35, U + 2.5, -1.6, .5, STEEL),
    // Back small high windows
    ...[-5.5, 0, 5.5].map(x => blk(x - 1.2, x + 1.2, U + 2.1, U + 3.1, z0 - .05, z0 + .02, 0x4b5c68)),
  ]

  // Roof: flat standing-seam roof with generous front cantilever overhang, blue fascia stripe, skylight & HVAC
  const roofY = U + H
  const roof = [
    blk(x0 - .5, x1 + .5, roofY, roofY + .38, z0 - .4, z1 + 1.45, ROOF),
    blk(x0 - .55, x1 + .55, roofY - .12, roofY + .08, z0 - .45, z1 + 1.5, BLUE), // Porvoo blue fascia band
    blk(x0 - .4, x1 + .4, roofY + .38, roofY + .52, z0 - .3, z1 + 1.35, 0x5d6468), // parapet cap
    // Raised clerestory skylight along the roof spine
    blk(-5.5, 5.5, roofY + .52, roofY + 1.05, -1.1, .5, 0x626b70),
    blk(-5.2, 5.2, roofY + 1.05, roofY + 1.16, -.95, .35, 0x9fd3ea),
    // Compact rooftop HVAC unit on the east end
    blk(5.8, 7.8, roofY + .52, roofY + 1.3, -1.7, -.2, 0x8e959a),
    blk(6.0, 7.6, roofY + 1.3, roofY + 1.4, -1.5, -.4, 0x5d6468),
    // Slender steel columns supporting the cantilevered front overhang
    ...[-8.2, -3.8, 3.8, 8.2].map(x => part(cyl(.1, .1, H - .12, 8), STEEL, { x, y: U, z: z1 + 1.2 })),
  ]

  // Visible waiting hall interior: ticket/Matkahuolto counter (east), café corner (west), birch benches (center)
  const interior = [
    // East: Matkahuolto / ticket counter
    blk(3.4, 8.2, U, U + 1.05, -1.2, -.35, 0x2f5378),
    blk(3.3, 8.3, U + 1.05, U + 1.13, -1.28, -.28, 0xe2ddd2),
    // Computer terminal & scale on counter
    blk(4.4, 5.0, U + 1.13, U + 1.55, -.95, -.75, 0x222629),
    blk(6.4, 7.1, U + 1.13, U + 1.24, -1.05, -.5, 0x7c848a),
    // Parcel shelving along back east wall with stacked cardboard parcels
    blk(3.8, 8.3, U, U + 2.2, z0 + .3, z0 + .95, 0x7c848a),
    blk(4.1, 5.0, U + .4, U + .95, z0 + .38, z0 + .88, 0xb88b5a),
    blk(5.2, 6.0, U + .4, U + .82, z0 + .38, z0 + .88, 0xc89e6c),
    blk(6.3, 7.4, U + .4, U + 1.0, z0 + .38, z0 + .88, 0xa87d4e),
    blk(4.3, 5.2, U + 1.25, U + 1.75, z0 + .38, z0 + .88, 0xc89e6c),
    blk(5.6, 6.7, U + 1.25, U + 1.8, z0 + .38, z0 + .88, 0x2f6fb3),
    blk(7.0, 7.9, U + 1.25, U + 1.65, z0 + .38, z0 + .88, 0xb88b5a),

    // West: Station café counter, pastry case, coffee machine & two café tables
    blk(-8.3, -4.4, U, U + 1.05, -1.35, -.5, 0x5c4636),
    blk(-8.4, -4.3, U + 1.05, U + 1.13, -1.42, -.42, 0xe8e2d5),
    blk(-7.8, -6.5, U + 1.13, U + 1.68, -1.2, -.55, 0xc7e3ef), // pastry display case
    blk(-5.8, -5.0, U + 1.13, U + 1.72, -1.25, -.65, 0x2b2f33), // espresso / coffee machine
    // Café tables & stools by the west window
    ...[-7.1, -5.1].flatMap(tx => [
      part(cyl(.06, .08, .78, 8), STEEL, { x: tx, y: U, z: .85 }),
      part(cyl(.48, .48, .06, 12), WOOD, { x: tx, y: U + .78, z: .85 }),
      ...[-.62, .62].map(dx => part(cyl(.2, .18, .48, 8), 0x3b4d5e, { x: tx + dx, y: U, z: .85 })),
    ]),

    // Center waiting benches facing the windows
    ...[-2.4, 2.0].flatMap(bx => [
      blk(bx - 1.1, bx + 1.1, U + .42, U + .52, -.4, .25, WOOD),
      blk(bx - 1.1, bx + 1.1, U + .52, U + .95, -.4, -.28, WOOD),
      blk(bx - .95, bx - .8, U, U + .42, -.35, .2, STEEL),
      blk(bx + .8, bx + .95, U, U + .42, -.35, .2, STEEL),
    ]),
    // Interior departure screen on the back center wall
    blk(-1.8, 1.8, U + 1.9, U + 2.95, z0 + .3, z0 + .4, 0x1b2228),
  ]

  // Exterior details on the plinth: Matkahuolto parcel pallet & red trolley (east), outdoor bench, bins & planters
  const exterior = [
    // East parcel loading bay: wooden pallet + cardboard boxes + red hand trolley
    blk(9.4, 11.0, U, U + .18, -1.4, .2, 0x9c7b4c),
    blk(9.55, 10.35, U + .18, U + .88, -1.25, -.45, 0xb88b5a),
    blk(10.38, 10.9, U + .18, U + .65, -1.2, -.5, 0xc89e6c),
    blk(9.6, 10.45, U + .18, U + .72, -.38, .12, 0xa87d4e),
    blk(9.7, 10.3, U + .88, U + 1.32, -1.15, -.55, 0x2f6fb3),
    // Red hand-truck leaning beside the east door
    blk(9.35, 9.45, U, U + 1.35, .65, .75, 0xc9352b),
    blk(9.35, 9.45, U, U + 1.35, 1.15, 1.25, 0xc9352b),
    blk(9.35, 9.85, U + .06, U + .12, .65, 1.25, 0xc9352b),
    // Outdoor bench & waste bin under the west overhang
    blk(-7.2, -5.0, U + .42, U + .5, z1 + .35, z1 + .85, WOOD),
    blk(-7.05, -6.92, U, U + .42, z1 + .4, z1 + .8, STEEL),
    blk(-5.28, -5.15, U, U + .42, z1 + .4, z1 + .8, STEEL),
    part(cyl(.22, .2, .78, 10), STEEL, { x: -4.4, y: U, z: z1 + .55 }),
    part(cyl(.22, .2, .78, 10), STEEL, { x: 4.4, y: U, z: z1 + .55 }),
    // Concrete planters with low green shrubs flanking the main entrance
    ...[-2.35, 2.35].flatMap(px => [
      blk(px - .5, px + .5, U, U + .58, z1 + .25, z1 + 1.05, 0x9b9890),
      blk(px - .42, px + .42, U + .54, U + .62, z1 + .33, z1 + .97, 0x5c4632),
      part(ball(.42, 0), 0x4b7d3b, { x: px - .12, y: U + .88, z: z1 + .65 }),
      part(ball(.34, 0), 0x5c8f47, { x: px + .2, y: U + .82, z: z1 + .68 }),
    ]),
  ]

  g.add(mesh(merge([...plinth, ...shell, ...roof, ...interior, ...exterior])))

  // Glowing interior ceiling strips & soffit downlights under the front overhang (glow warmly at night)
  const lights = merge([
    blk(-6.8, -1.4, roofY - .12, roofY - .02, -.9, -.6, 0xfff4cf),
    blk(1.4, 6.8, roofY - .12, roofY - .02, -.9, -.6, 0xfff4cf),
    blk(-6.8, 6.8, roofY - .12, roofY - .02, .75, 1.0, 0xfff4cf),
    ...[-6.5, -2.5, 2.5, 6.5].map(x => blk(x - .45, x + .45, roofY - .08, roofY, z1 + .6, z1 + .9, 0xfff4cf)),
  ])
  g.add(mesh(lights, MAT.lamp, { shadow: false }))

  // Translucent front glazing (left, right, and entrance doors)
  const glass = new THREE.Mesh(merge([
    blk(x0 + 1.1, -1.35, U + .5, U + 3.05, z1 - .14, z1 - .08, 0xffffff),
    blk(-1.35, 1.35, U + .05, U + 3.05, z1 - .14, z1 - .08, 0xffffff),
    blk(1.35, x1 - 1.1, U + .5, U + 3.05, z1 - .14, z1 - .08, 0xffffff),
  ]), paneMat())
  g.add(glass)

  // Fascia signage & station clock on the cantilevered front edge (+z)
  const mainSign = signMesh('BORGÅ BUSSTATION', 8.6, 1.05, { w: 512, h: 64, bg: '#1d5fa8', fg: '#ffffff', font: '800 44px Rubik, sans-serif' })
  mainSign.position.set(0, roofY + .36, z1 + 1.54)
  g.add(mainSign)

  const subSign = signMesh('MATKAHUOLTO  •  KAFÉ', 5.2, .56, { w: 384, h: 44, bg: '#2b343c', fg: '#f4f1ea', font: '700 26px Rubik, sans-serif' })
  subSign.position.set(0, U + 3.55, z1 + .05)
  g.add(subSign)

  // Station clock on the front fascia right of the main sign
  const clockFrame = mesh(merge([part(cyl(.56, .56, .14, 16).rotateX(Math.PI / 2), STEEL, { x: 6.2, y: roofY + .36, z: z1 + 1.48 })]))
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(.48, 20),
    standardMat({ map: signTexture('🕓', { w: 96, h: 96, bg: '#ffffff', font: '68px sans-serif' }) }),
  )
  clockFace.position.set(6.2, roofY + .36, z1 + 1.56)
  g.add(clockFrame, clockFace)

  return g
}

// Island platform canopy: 13.4 m long modern steel-and-glass shelter (x: [-6.7..6.7], z: [-1.0..1.0]),
// open towards the buses (-z), glass windscreen on the back (+z), timetable board, benches, bins, bay signs.
export function busCanopy() {
  const g = new THREE.Group()
  const L = 13.4, H = 3.25
  const parts = [
    // Four sturdy dark steel columns along the back spine + roof cantilevers
    ...[-5.8, -1.9, 1.9, 5.8].flatMap(x => [
      part(box(.22, H, .22), STEEL, { x, z: .55 }),
      part(box(.2, .22, 1.95), STEEL, { x, y: H - .14, z: -.1 }),
    ]),
    // Canopy roof & Porvoo blue front trim
    part(box(L, .24, 2.3), ROOF, { y: H, z: -.12 }),
    part(box(L + .08, .18, .12), BLUE, { y: H + .02, z: -1.26 }),
    part(box(L + .08, .14, .1), STEEL, { y: H + .04, z: 1.02 }),
    // Back windscreen mullions & low kick-bar
    part(box(L - 1.2, .12, .12), STEEL, { y: .22, z: .65 }),
    part(box(L - 1.2, .1, .1), STEEL, { y: 2.35, z: .65 }),
    // Two birch waiting benches with steel legs
    ...[-3.85, 3.85].flatMap(bx => [
      part(box(2.4, .1, .56), WOOD, { x: bx, y: .46, z: .18 }),
      part(box(2.4, .34, .08), WOOD, { x: bx, y: .62, z: .42 }),
      part(box(.12, .46, .48), STEEL, { x: bx - .95, z: .18 }),
      part(box(.12, .46, .48), STEEL, { x: bx + .95, z: .18 }),
    ]),
    // Two waste bins by the outer columns
    ...[-6.15, 6.15].map(x => part(cyl(.2, .18, .76, 10), STEEL, { x, z: .25 })),
    // Timetable / departure board frame in the center bay
    part(box(1.9, 1.5, .18), STEEL, { x: 0, y: .95, z: .22 }),
    part(box(.14, .95, .14), STEEL, { x: -.78, z: .22 }),
    part(box(.14, .95, .14), STEEL, { x: .78, z: .22 }),
    // Hanging bay number sign brackets (Bay 1 at east/+x, Bay 2 at west/-x)
    ...[-3.6, 3.6].map(x => part(box(.1, .4, .1), STEEL, { x, y: H - .4, z: -.95 })),
  ]
  g.add(mesh(merge(parts)))

  // Recessed warm strip lights under the canopy roof
  const lamps = merge([-3.8, 0, 3.8].map(x => part(box(2.6, .06, .22), 0xfff4cf, { x, y: H - .05, z: -.2 })))
  g.add(mesh(lamps, MAT.lamp, { shadow: false }))

  // Translucent glass windscreen panels along the back (+z) and end windbreaks
  const glass = new THREE.Mesh(merge([
    part(box(3.5, 2.05, .06), 0xffffff, { x: -3.85, y: .3, z: .65 }),
    part(box(3.5, 2.05, .06), 0xffffff, { x: 0, y: .3, z: .65 }),
    part(box(3.5, 2.05, .06), 0xffffff, { x: 3.85, y: .3, z: .65 }),
    part(box(.06, 2.05, 1.3), 0xffffff, { x: -5.8, y: .3, z: -.02 }),
    part(box(.06, 2.05, 1.3), 0xffffff, { x: 5.8, y: .3, z: -.02 }),
  ]), paneMat())
  g.add(glass)

  // Double-sided Swedish departure timetable board
  const board = signMesh(
    'AVGÅNGAR\n1 Hagalund     :05\n2 Helsingfors  :15\n3 Lovisa       :30\n4 Sköldvik     :45',
    1.72, 1.32,
    { w: 256, h: 196, bg: '#132436', fg: '#ffd859', font: '700 22px monospace', double: true },
  )
  board.position.set(0, 1.7, .22)
  g.add(board)

  // Hanging bay number signs (double-sided so visible from both platform and buses)
  for (const [x, num] of [[3.6, '1'], [-3.6, '2']]) {
    const bay = signMesh(num, .62, .62, { w: 96, h: 96, bg: '#1d5fa8', fg: '#ffffff', font: '800 62px Rubik, sans-serif', double: true })
    bay.position.set(x, H - .62, -.95)
    g.add(bay)
  }

  return g
}

// Covered bicycle rack with steel hoops and 3 parked bicycles (approx 2.2 × 3.0 m).
export function busBikeShelter() {
  const g = new THREE.Group()
  const parts = [
    // Concrete pad
    part(box(2.3, .12, 3.1), PLINTH),
    // Steel shelter frame & sloped translucent-look roof
    ...[-1.0, 1.0].flatMap(z => [
      part(cyl(.06, .06, 2.25, 8), STEEL, { x: -.9, y: .12, z }),
      part(cyl(.06, .06, 1.95, 8), STEEL, { x: .9, y: .12, z }),
    ]),
    part(box(2.3, .1, 3.0), ROOF, { x: 0, y: 2.15, z: 0, rz: -.15 }),
    // Bike rack rail & hoops
    part(box(.12, .12, 2.5), STEEL, { x: -.3, y: .12, z: 0 }),
    ...[-.9, -.3, .3, .9].map(z => part(box(.65, .58, .06), STEEL, { x: -.1, y: .12, z })),
  ]
  // Three simple parked bicycles in distinct frame colours
  const bikes = [[-.6, 0xc9352b], [0, 0x2f6fb3], [.6, 0x3b8a4a]]
  for (const [z, col] of bikes) {
    parts.push(
      part(cyl(.3, .3, .07, 10).rotateX(Math.PI / 2), 0x1e2022, { x: -.42, y: .42, z }),
      part(cyl(.3, .3, .07, 10).rotateX(Math.PI / 2), 0x1e2022, { x: .48, y: .42, z }),
      part(box(.9, .08, .07), col, { x: .03, y: .68, z }),
      part(box(.08, .48, .07), col, { x: .35, y: .42, z }),
      part(box(.07, .07, .42), STEEL, { x: .35, y: .9, z }), // handlebars
      part(box(.2, .07, .12), 0x222222, { x: -.25, y: .8, z }), // saddle
    )
  }
  g.add(mesh(merge(parts)))
  return g
}
