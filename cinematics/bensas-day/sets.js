// All 3D sets for the film Bensas dag: canteen basket, valve, control console,
// kitchen stoop, forest fence, mossy wagon, fallen column, settling pond, Pumphus 3 (Film 5 continuity),
// secret candlelit stairs, and the red protocol book. Goes with main.js, bensa.js, and animals.js.
import * as T from 'three'
import { group, box, cyl, round, bar, piece, steel, white, dark, red, yellow, blue } from '../arkivet-lib/model.js'
import { panel, process } from '../arkivet-lib/fabrication.js'
import { works } from '../arkivet-lib/oldworks.js'
import { finish, slab } from './finishes.js'
import { fern, spruce, verge, forest, marsh } from './woodland.js'
import { pot, patio, controlRoom, manifold, underframe } from './props.js'
import { actor, cup } from '../arkivet-lib/actors.js'
import { random } from '../arkivet-lib/print.js'
import { createFox, createPike, createPikeSlice, createFrog } from './animals.js'

const { sin, cos, PI } = Math

// Shared archive props carry painted signs on separate canvas panels. Omit those only on these sets.
function unlettered(g) {
  g.traverse(o => {
    if (o.material?.transparent && o.material.map?.isCanvasTexture) o.visible = false
  })
}

// Helper: candle with warm glowing flame
function candle(g, x, y, z, h = 0.18) {
  const c = group(g, x, y, z)
  cyl(c, 0x9b7a3c, 0, 0.01, 0, 0.048, 0.02)
  cyl(c, 0xf2e4c4, 0, h * 0.5 + 0.02, 0, 0.024, h)
  cyl(c, dark, 0, h + .027, 0, .002, .025)
  for (let i = 0; i < 9; i++) {
    const length = h * (.12 + .38 * Math.abs(sin(i * 5)))
    round(c, 0xffefcf, .023 * cos(i * 2.4), h + .024 - length / 2, .023 * sin(i * 2.4), .007, length, .007)
  }
  const flame = new T.Mesh(
    new T.SphereGeometry(0.018, 8, 8),
    new T.MeshBasicMaterial({ color: 0xffd068 }),
  )
  flame.scale.set(0.65, 1.85, 0.65)
  flame.position.y = h + 0.042
  flame.userData.noShadow = true
  c.add(flame)
  return flame
}

// ----- Beat 1a: Canteen wall & wicker basket -----
export function buildBasket(stage) {
  const g = stage()
  // Sunlit concrete patio & grass edge
  slab(g, 'concrete', 0, -0.05, 1.2, 16, 0.1, 8)
  box(g, 0x5c7c46, 0, -0.07, 6.5, 40, 0.1, 14)
  // Terracotta canteen brick wall
  slab(g, 'brick', 0, 1.9, -1.05, 14, 3.8, .36)
  patio(g, -.827)
  pot(g, -.68, 0, -.28, .94, 103)
  pot(g, -.38, 0, -.54, .63, 117)
  // Canteen window & sill
  box(g, white, -1.6, 1.85, -0.84, 1.7, 1.2, 0.08)
  box(g, 0x3b5369, -1.6, 1.85, -0.8, 1.52, 1.02, 0.04)
  box(g, white, -1.6, 1.22, -0.78, 1.8, 0.09, 0.18)
  // Wooden bench beside the basket
  slab(g, 'wood', 1.85, 0.44, -0.45, 1.8, 0.06, 0.44)
  for (const sx of [1.15, 2.55]) box(g, dark, sx, 0.22, -0.45, 0.08, 0.44, 0.38)
  // Round wicker basket (r = 0.46) with red cushion
  const basket = group(g, 0, 0, 0)
  cyl(basket, 0x9e7342, 0, 0.02, 0, 0.44, 0.04)
  // Alternate each willow strand over and under the stakes. The two
  // complementary courses repeat up the basket with a slight outward taper.
  const stakes = 48
  for (let i = 0; i < stakes; i++) {
    const a = i * 2 * PI / stakes
    bar(basket, 0x85532e, [.418 * cos(a), .025, .418 * sin(a)], [.452 * cos(a), .226, .452 * sin(a)], .008)
  }
  for (const side of [-1, 1]) {
    const curve = new T.CatmullRomCurve3(Array.from({ length: stakes * 4 }, (_, j) => {
      const a = j * 2 * PI / (stakes * 4)
      const r = .42 + side * .012 * cos(a * stakes / 2)
      return new T.Vector3(cos(a) * r, 0, sin(a) * r)
    }), true)
    const cane = new T.TubeGeometry(curve, 288, .008, 6, true)
    for (let i = side > 0 ? 0 : 1; i < 12; i += 2) {
      const scale = 1 + .0065 * i
      piece(basket, cane, [0xad703b, 0xb77a41, 0x965527][i % 3], 0, .04 + i * .015, 0, scale, 1, scale)
    }
  }
  const rim = new T.TorusGeometry(.453, .014, 10, 112)
  piece(basket, rim, 0x8e5528, 0, .222, 0, 1, 1, 1).rotation.x = PI / 2
  for (let i = 0; i < 96; i++) {
    const a = i * PI / 48
    const at = b => [.453 * cos(b), .222, .453 * sin(b)]
    bar(basket, 0xd0985b, at(a), at(a + .014), .0155)
  }
  // Plump red cushion inside
  const cushion = new T.Mesh(new T.SphereGeometry(.41, 64, 32), finish('linen'))
  cushion.scale.y = .18
  cushion.position.y = .086
  basket.add(cushion)
  for (let j = 0; j < 80; j++) {
    const a = j * PI / 40
    bar(basket, 0xf2bc8c, [.32 * cos(a), .133, .32 * sin(a)], [.32 * cos(a + .046), .133, .32 * sin(a + .046)], .0018)
  }
  // Distant sunlit refinery & spruces
  for (let i = 0; i < 6; i++) spruce(g, -6 + i * 2.6, 8.5 + (i % 2) * 2, 7 + (i % 3) * 2.5)
  return { g }
}

// ----- Beat 2b: Red valve wheel for chin-rubbing -----
export function buildValve(stage) {
  const g = stage()
  slab(g, 'concrete', 0, -0.05, 0, 26, 0.1, 20)
  // Yellow safety stripe on concrete
  box(g, yellow, 0, 0.005, 0.85, 12, 0.01, 0.16)
  // Vertical pipe manifold & pressure gauge
  cyl(g, 0x5c8c62, 0.42, 0.75, 0, 0.12, 1.5)
  cyl(g, steel, 0.42, 0.34, 0, 0.16, 0.06)
  bar(g, steel, [0.42, 0.34, 0], [0.06, 0.34, 0], 0.055)
  // Bright red spoked valve wheel right at cat chin height (x = 0.02, y = 0.34, z = 0)
  const wheel = group(g, 0.02, 0.34, 0)
  const rim = new T.TorusGeometry(0.165, 0.018, 10, 28)
  piece(wheel, rim, red, 0, 0, 0, 1, 1, 1).rotation.y = PI / 2
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI
    bar(wheel, red, [0, -cos(a) * 0.16, -sin(a) * 0.16], [0, cos(a) * 0.16, sin(a) * 0.16], 0.013)
  }
  cyl(wheel, dark, 0, 0, 0, 0.035, 0.05).rotation.z = PI / 2
  // Background pipes & passing worker boots
  for (let i = 0; i < 4; i++) bar(g, 0xa8b4bc, [-8, 0.6 + i * 0.42, -2.6], [8, 0.6 + i * 0.42, -2.6], 0.11)
  const passer = actor(g, -2.8, -1.5, 1, 'plant', PI / 2)
  manifold(g)
  unlettered(process(g, -6, -24, 'cdu', 5))
  return { g, passer }
}

// ----- Beat 2c: Floor 2 control room horseshoe console -----
export function buildConsole(stage) {
  const g = stage()
  // Bright modern control room floor & walls
  slab(g, 'concrete', 0, -0.05, 0, 12, 0.1, 10)
  box(g, 0xd8d4c6, 0, 1.7, -3.2, 12, 3.4, 0.24)
  // Large sunlit window overlooking refinery
  box(g, 0x8db8dc, 0, 2.0, -3.05, 7.6, 1.6, 0.05)
  // Sloping horseshoe control console (tabletop around y = 0.78)
  slab(g, 'iron', 0, 0.38, 0, 3.2, 0.76, 1.15)
  slab(g, 'iron', 0, 0.8, -0.08, 3.24, 0.08, 1.05).rotation.x = 0.16
  // Back instrument riser with analog gauges
  box(g, 0x2c3640, 0, 1.06, -0.52, 3.2, 0.44, 0.24)
  controlRoom(g)
  // Tactile switches & glowing green/amber/red LEDs on the sloping desk
  const rnd = random(709)
  for (let row = 0; row < 4; row++) {
    for (let col = -10; col <= 10; col++) {
      const x = col * 0.135
      const z = -0.24 + row * 0.16
      const y = 0.855 - row * 0.025
      box(g, row === 3 ? dark : steel, x, y, z, 0.055, 0.032, 0.055)
      if (rnd() > 0.38) {
        const ledColor = rnd() > 0.72 ? 0xffb830 : 0x38d868
        const led = new T.Mesh(new T.SphereGeometry(0.014, 6, 6), new T.MeshBasicMaterial({ color: ledColor }))
        led.position.set(x, y + 0.022, z - 0.035)
        led.userData.noShadow = true
        g.add(led)
      }
    }
  }
  // Gentle 2 Hz red alarm beacon on top of the console
  cyl(g, dark, 0.88, 1.31, -0.48, 0.068, 0.06)
  const beaconMat = new T.MeshStandardMaterial({
    color: 0xcc2218,
    emissive: 0xff2a18,
    emissiveIntensity: 0,
    roughness: 0.25,
  })
  const beacon = new T.Mesh(new T.CylinderGeometry(0.058, 0.062, 0.12, 16), beaconMat)
  beacon.position.set(0.88, 1.4, -0.48)
  g.add(beacon)
  const alarmLight = new T.PointLight(0xff3820, 0, 4.5)
  alarmLight.position.set(0.88, 1.5, -0.42)
  g.add(alarmLight)

  // Operator in blue Näste overalls (arms/torso/knees) standing behind/beside console to lift Bensa
  const op = actor(g, -0.42, 0.92, 0, 'plant', PI)
  return { g, beaconMat, alarmLight, op }
}

// ----- Beat 3: Sunlit kitchen back door, cook, kibble & pike -----
export function buildLunch(stage) {
  const g = stage()
  // Concrete patio & sunlit brick kitchen wall
  slab(g, 'concrete', 0, -0.05, 1.4, 16, 0.1, 10)
  slab(g, 'brick', 0, 1.8, -1.1, 12, 3.6, 0.36)
  // Concrete stoop & stainless kitchen back door
  slab(g, 'stone', 0, 0.07, -0.62, 2.2, 0.14, 0.95)
  box(g, steel, 0, 1.25, -0.94, 1.24, 2.24, 0.12)
  box(g, 0xd8dce0, 0, 1.25, -0.9, 1.08, 2.08, 0.08)
  box(g, dark, 0.42, 1.05, -0.82, 0.14, 0.04, 0.08)
  patio(g, -.874)
  for (let i = 0; i < 5; i++) slab(g, 'wood', -1.35, .04 + i * .083, -.46, .56, .074, .036, .7)
  pot(g, 1.64, 0, -.56, 1.25, 247)
  pot(g, 1.16, 0, -.58, .96, 249)
  for (let i = -8; i <= 8; i++) box(g, dark, .035 * i, .141, -.28, .016, .004, .14)
  for (let i = 0; i < 9; i++) box(g, steel, .024, .305 + .027 * i, -.84, .63, .01, .046).rotation.x = .55

  // Cook (white apron, white trousers, black clogs — framed knees/waist down)
  const cook = group(g, -0.45, .14, -0.25)
  cook.rotation.y = 0.25
  for (const sx of [-0.11, 0.11]) {
    cyl(cook, white, sx, 0.46, 0, 0.095, 0.82)
    round(cook, 0x22232a, sx, .064, .045, .18, .119, .304)
    round(cook, 0x101419, sx, .03, .04, .19, .053, .31)
    for (let i = -2; i <= 2; i++) round(cook, 0x101419, sx + i * .024, .093, .16 - .005 * i * i, .014)
  }
  box(cook, 0xf6f2e8, 0, 0.72, 0.06, 0.46, 0.72, 0.24) // crisp white cook's apron
  box(cook, 0xf2eee4, 0, 1.22, 0, 0.48, 0.56, 0.28)
  for (let j = -1; j <= 1; j++) box(cook, 0x426681, 0, .405 + j * .012, .182, .46, .005, .005)
  const cookArm = group(cook, 0.24, 1.18, 0.04)
  cyl(cookArm, 0xf4f0e6, 0, -0.22, 0, 0.065, 0.44)
  round(cookArm, 0xe0a578, 0, -0.46, 0.02, 0.11, 0.12, 0.12)

  // Silver pet bowl of brown dry kibble
  const kibbleBowl = group(g, -0.04, 0, 0.45)
  cyl(kibbleBowl, 0xbac4cc, 0, 0.032, 0, 0.125, 0.064)
  cyl(kibbleBowl, 0x5c3920, 0, 0.056, 0, 0.108, 0.016)
  piece(kibbleBowl, new T.TorusGeometry(.117, .008, 10, 64), white, 0, .065, 0, 1, 1, 1).rotation.x = PI / 2
  cyl(kibbleBowl, dark, 0, .006, 0, .13, .012)
  const rnd = random(713)
  for (let i = 0; i < 28; i++) {
    const rad = Math.sqrt(rnd()) * 0.092
    const ang = rnd() * PI * 2
    round(kibbleBowl, i % 2 ? 0x6b4222 : 0x563218, cos(ang) * rad, 0.068 + rnd() * 0.01, sin(ang) * rad, 0.022, 0.015, 0.022)
  }

  // Enamel tray + gleaming fresh olive-green pike
  const pikeTray = group(g, -0.04, 0, 0.45)
  box(pikeTray, 0xf2eee2, 0, 0.012, 0, 0.68, 0.024, 0.28)
  box(pikeTray, blue, 0, 0.025, 0, 0.69, 0.008, 0.29)
  box(pikeTray, white, 0, .03, 0, .66, .006, .26)
  for (const x of [-.21, .19]) {
    cyl(pikeTray, 0xeec340, x, .041, .096, .039, .015)
    cyl(pikeTray, 0xffed95, x, .049, .096, .032, .002)
    for (let i = 0; i < 8; i++) bar(pikeTray, white, [x, .051, .096], [x + .032 * cos(i * PI / 4), .051, .096 + .032 * sin(i * PI / 4)], .001)
  }
  const pike = createPike()
  pike.position.set(-.04, .034, 0)
  pikeTray.add(pike)
  pikeTray.visible = false
  return { g, cook, cookArm, kibbleBowl, pikeTray }
}

// ----- Beat 4a: Chain-link fence & sunlit green forest -----
export function buildFence(stage) {
  const g = stage()
  // Gravel yard on -Z side, lush mossy forest floor on +Z side
  slab(g, 'stone', 0, -0.05, -6, 26, 0.1, 12)
  slab(g, 'moss', 0, -0.05, 8, 34, 0.1, 16)
  // Chain-link fence along z = 0 with a tight gap underneath at x = 0!
  for (let x = -8; x <= 8; x += 2.4) {
    cyl(g, steel, x, 1.1, 0, 0.04, 2.2)
  }
  bar(g, steel, [-9, 2.15, 0], [9, 2.15, 0], 0.025)
  // Real diamond links end on a bent lower wire above the gap.
  const floor = x => .032 + .32 * Math.exp(-((x / .31) ** 4))
  for (let i = -32; i < 32; i++) {
    const x = i * .105
    bar(g, steel, [x, floor(x), 0], [x + .105, floor(x + .105), 0], .005)
    const height = (x, j) => floor(x) + (2.15 - floor(x)) * j / 23
    for (let j = 0; j < 23; j++) {
      const a = x + (j % 2) * .0525, y = height(a, j)
      for (const side of [-1, 1]) {
        const b = a + .0525 * side
        bar(g, 0x7a898b, [a, y, .002 * side], [b, height(b, j + 1), .002 * side], .0024)
      }
    }
  }
  verge(g, 0, 0, -.79, 5, 1.6, 27, true)
  verge(g, 0, 0, 1.8, 8, 1.4, 17)
  forest(g, 0, 5, 1, 81)
  // Lush green ferns, mossy rocks, and forest spruces on the +Z side
  const rnd = random(719)
  for (let i = 0; i < 18; i++) {
    fern(g, (rnd() - 0.5) * 9, 0, 0.8 + rnd() * 6.5, 0.75 + rnd() * 0.7, rnd() * PI * 2)
  }
  for (let i = 0; i < 14; i++) {
    const sx = (rnd() - 0.5) * 18
    const sz = 3.2 + rnd() * 14
    if (Math.hypot(sx - 1.2, sz - 5.2) > 2.2) spruce(g, sx, sz, 7 + rnd() * 8)
  }
  // Signature tall spruce with the red ribbon (Film 5 continuity!)
  const ribbonTree = group(g, 1.4, 0, 5.4)
  spruce(ribbonTree, 0, 0, 6.2)
  cyl(ribbonTree, red, 0, 1.05, 0, 0.14, 0.1)
  box(ribbonTree, 0xf42119, 0.26, 1.06, 0, 0.45, 0.1, 0.1).rotation.z = -0.24
  return { g }
}

// ----- Beat 4b: Mossy rails with paw-sized dents & weathered tank wagon -----
export function buildWagon(stage) {
  const g = stage()
  slab(g, 'moss', 0, -0.05, 0, 32, 0.1, 28)
  // Mossy rail bed & wooden sleepers
  slab(g, 'moss', 0, 0.02, 0, 22, 0.06, 2.4)
  for (let x = -9; x <= 9; x += 0.68) {
    slab(g, 'wood', x, .04, 0, 2.15, .08, .2, 1.4, 0x917456).rotation.y = PI / 2
    for (const side of [-1, 1]) for (const dz of [-.077, .077]) cyl(g, dark, x, .091, side * .72 + dz, .028, .03)
  }
  for (const sz of [-.72, .72]) {
    slab(g, 'rust', 0, .115, sz, 20, .09, .04)
    slab(g, 'rust', 0, .163, sz, 20, .034, .084)
    slab(g, 'rust', 0, .087, sz, 20, .018, .14)
  }
  verge(g, -.3, .05, 0, 6, 2.15, 387, true)
  verge(g, 0, 0, -1.55, 9, 1.65, 516)
  verge(g, 0, 0, 1.35, 7, .45, 114)
  forest(g, 10, -3.8, -1, 65)
  forest(g, 0, -6, -1, 35)
  // Row of paw-sized dark dents in the moss along the tracks!
  for (let i = 0; i < 10; i++) {
    round(g, 0x2a3b1e, -2.6 + i * 0.34, 0.052, (i % 2 ? 0.09 : -0.09) + 0.18, 0.075, 0.012, 0.065)
  }
  // Weathered tank wagon parked at x = 2.6
  const wag = group(g, 3.1, 0.12, 0)
  slab(wag, 'rust', 0, 0.65, 0, 7.6, 0.28, 2.1)
  // Weathered wooden end bumper beam where Bensa sharpens her claws (local x = -3.8 -> world x = -0.7)
  slab(wag, 'wood', -3.82, .64, 0, 2.05, .36, .18).rotation.y = PI / 2
  for (const sz of [-0.75, 0.75]) {
    bar(wag, dark, [-3.9, 0.64, sz], [-4.22, 0.64, sz], 0.08)
    cyl(wag, 0x4a3e38, -4.24, 0.64, sz, 0.18, 0.06).rotation.z = PI / 2
  }
  for (const ax of [-2.4, 2.4]) {
    for (const sz of [-0.72, 0.72]) cyl(wag, 0x3b3532, ax, 0.42, sz, 0.42, 0.14).rotation.x = PI / 2
  }
  // Rusted/weathered tank barrel
  const barrel = new T.Mesh(new T.CylinderGeometry(1.12, 1.12, 6.6, 64), finish('rust'))
  barrel.rotation.z = PI / 2
  barrel.position.y = 1.85
  wag.add(barrel)
  underframe(wag)
  cyl(wag, 0x5c4a3e, 0, 2.98, 0, 0.55, 0.45)
  // Surrounding forest ferns & spruces
  const rnd = random(727)
  for (let i = 0; i < 16; i++) fern(g, -4 + rnd() * 10, 0, (rnd() > 0.5 ? 1 : -1) * (1.35 + rnd() * 3.5), 0.8 + rnd() * 0.6, rnd() * 6)
  for (let i = 0; i < 12; i++) spruce(g, -10 + rnd() * 20, -4.5 - rnd() * 10, 8 + rnd() * 8)
  return { g }
}

// ----- Beat 4c: 42 m hollow rusted fallen distillation column -----
export function buildColumn(stage) {
  const g = stage()
  slab(g, 'moss', 0, -0.05, 0, 40, 0.1, 56)
  // Hollow rusted cylindrical shell along Z (from z = -22 to z = +2)
  const rustMat = finish('rust', 0xd7bba7).clone()
  rustMat.side = T.DoubleSide
  const shell = new T.Mesh(new T.CylinderGeometry(1.12, 1.12, 24, 80, 1, true), rustMat)
  const uv = shell.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 12)
  shell.rotation.x = PI / 2
  shell.position.set(0, 1.02, -10)
  g.add(shell)
  // Internal structural steel rings & flange lips inside the tunnel
  const ringGeo = new T.TorusGeometry(1.06, 0.055, 8, 28)
  for (let z = -21; z <= 1; z += 2.4) {
    for (let i = 0; i < 32; i++) {
      const a = i * PI / 16
      cyl(g, 0x9f7753, 1.045 * cos(a), 1.02 + 1.045 * sin(a), z + .055, .029, .054).rotation.x = PI / 2
    }
    piece(g, ringGeo, 0x543222, 0, 1.02, z, 1, 1, 1)
  }
  // Mossy dirt floor strip along the bottom interior of the fallen column
  slab(g, 'moss', 0, -0.01, -10, 0.95, 0.08, 24.5)
  for (const s of [-1, 1]) {
    verge(g, .394 * s, .032, -3, .147, 8.5, 840 + s)
    bar(g, 0x673e2c, [.78 * s, .42, -22], [.78 * s, .42, 2], .036)
  }
  verge(g, 0, .032, -3, .75, 9, 683, true)
  forest(g, 0, -24, -1, 154)
  // Sunlit green forest & ferns visible out the far end & around the near mouth
  for (let i = 0; i < 10; i++) {
    fern(g, (i % 2 ? 1 : -1) * (1.1 + (i % 3) * 0.4), 0, 1.5 + i * 0.35, 0.9, i)
    spruce(g, -6 + i * 1.4, -27 - (i % 3) * 3, 9 + (i % 4) * 2)
  }
  return { g }
}

// ----- Beat 4d: Concrete settling basin with frogs & fox encounter -----
export function buildPond(stage) {
  const g = stage()
  slab(g, 'moss', 0, -0.05, 0, 36, 0.1, 36)
  // Concrete settling basin walls (rim top at y = 0.25, walkway along z = 0)
  slab(g, 'concrete', 0, 0.125, 0, 11, 0.25, 0.95)
  slab(g, 'concrete', 0, 0.125, -7.2, 11, 0.25, 0.85)
  slab(g, 'concrete', -5.1, 0.125, -3.6, 0.85, 0.25, 7.6)
  slab(g, 'concrete', 5.1, 0.125, -3.6, 0.85, 0.25, 7.6)
  // Shimmering emerald pond water shader
  const waterClock = { value: 0 }
  const water = new T.Mesh(
    new T.PlaneGeometry(9.6, 6.6),
    new T.ShaderMaterial({
      uniforms: { clock: waterClock },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vUv;uniform float clock;
      void main(){
        float w=sin(vUv.x*28.+clock*2.2)*cos(vUv.y*22.-clock*1.7);
        vec3 col=mix(vec3(.09,.24,.16),vec3(.2,.44,.28),0.5+0.5*w);
        col+=vec3(.32,.46,.28)*pow(max(0.,w),4.)*0.4;
        gl_FragColor=vec4(col,1.);
      }`,
    }),
  )
  water.rotation.x = -PI / 2
  water.position.set(0, 0.14, -3.6)
  water.userData.noShadow = true
  g.add(water)
  // Lily pads & reeds
  const rnd = random(733)
  for (let i = 0; i < 12; i++) {
    cyl(g, 0x3b7434, -3.2 + rnd() * 6.4, 0.148, -1.1 - rnd() * 4.5, 0.18 + rnd() * 0.14, 0.012)
  }
  for (let i = 0; i < 20; i++) {
    const rx = -4.2 + rnd() * 8.4
    const rz = -0.65 - rnd() * 0.45
    cyl(g, 0x456b2f, rx, 0.42, rz, 0.012, 0.65 + rnd() * 0.35)
  }
  // 3 sculpted green frogs with golden eyes & pulsing throats
  const frogs = [
    [-0.95, 0.155, -1.15, 0.6],
    [0.72, 0.25, -0.32, -2.4],
    [1.85, 0.155, -1.55, 2.2],
  ].map(([fx, fy, fz, fyaw]) => {
    const fr = createFrog()
    fr.root.position.set(fx, fy, fz)
    fr.root.rotation.y = fyaw
    g.add(fr.root)
    return fr
  })
  // Furry fox coming the other way along the concrete rim!
  const fox = createFox()
  fox.root.position.set(1.5, 0.25, 0.04)
  fox.root.rotation.y = PI // facing -X toward Bensa!
  g.add(fox.root)
  marsh(g)
  forest(g, 0, -8, -1, 87)
  verge(g, 0, 0, .61, 6, .22, 511)
  // Forest backdrop
  for (let i = 0; i < 14; i++) fern(g, -6 + rnd() * 12, 0, 1.2 + rnd() * 3, 0.44 + rnd() * 0.28, rnd() * 6)
  for (let i = 0; i < 16; i++) spruce(g, -14 + rnd() * 28, -9 - rnd() * 12, 9 + rnd() * 8)
  return { g, waterClock, frogs, fox }
}

// ----- Beat 5: Pumphus 3 (exact Film 5 continuity!) -----
export function buildPumphus(stage) {
  const g = stage()
  const house = works(g)
  house.lamp.visible = false
  house.label.visible = false
  // Replace the distant stand-in with a layered forest and a ribbon tied to the nearest trunk.
  house.tree.visible = false
  forest(g, 3, 11, 1, 149)
  spruce(g, 4.25, 8, 8.5)
  cyl(g, red, 4.25, 1.58, 8, .124, .085)
  box(g, red, 4.39, 1.48, 7.93, .26, .075, .018).rotation.z = -.68
  verge(g, 2, 0, 6, 5, 1.4, 693)

  // Concrete interior floor
  slab(g, 'concrete', 0, -.035, 0, 14.6, .08, 9.8, 2, 0x858585)
  // Wooden shelf at exact Film 5 coordinates: (2.5, 1.29, 4.84)
  slab(g, 'wood', 2.5, 1.29, 4.84, 2.0, 0.089, 0.51)
  for (const x of [1.46, 3.54]) {
    slab(g, 'brick', x + (x < 2 ? -1 : 1), 1.9, 4.81, 2, 3.8, .09, 2, 0xb49b87)
    slab(g, 'wood', x, 1.88, 4.79, .13, 1.94, .16)
    bar(g, dark, [x, .74, 4.74], [x, 1.24, 4.58], .025)
    for (let j = 0; j < 8; j++) cyl(g, 0x563122, x, 1.02 + j * .24, 4.698, .013, .013).rotation.x = PI / 2
  }
  slab(g, 'brick', 2.5, .61, 4.9, 2.2, 1.22, .21, 2, 0xb49b87)
  slab(g, 'wood', 2.5, 2.76, 4.79, 2.22, .112, .155)
  slab(g, 'wood', 2.81, 2.08, 5.08, .052, 1.5, .072)
  // Jagged glass still caught in the top of the sash, with a bright broken edge.
  const glass = new T.MeshStandardMaterial({ color: 0x8ac3cc, roughness: .12, transparent: true,
    opacity: .46, side: T.DoubleSide, depthWrite: false })
  for (let i = 0; i < 12; i++) {
    const x = 1.53 + i * .161, w = .16, h = .07 + .24 * Math.abs(sin(i * 9 + .5))
    const tip = [x + w * (.5 + .4 * cos(i * 3)), 2.71 - h, 5.04]
    const a = [x, 2.75, 5.04], b = [x + w, 2.75, 5.04]
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute([...a, ...tip, ...b], 3))
    geo.computeVertexNormals()
    g.add(new T.Mesh(geo, glass))
    bar(g, 0xacc6c3, a, tip, .002)
  }
  // White enamel cup + green sprout at (2.5, 1.335, 4.84)
  const mug = cup(g, 2.5, 1.335, 4.84)
  unlettered(g)
  const sprout = group(mug, 0, 0.11, 0)
  cyl(sprout, 0x468441, 0, 0.068, 0, 0.003, 0.14)
  for (const s of [-1, 1]) {
    round(sprout, 0x64a637, 0.028 * s, 0.112 + s * 0.026, 0, 0.085, 0.029, 0.045).rotation.z = 0.51 * s
  }
  // Fragments travel outward from the point of impact, with a shorter second bounce.
  const shards = group(g, 2.54, .006, 4.38)
  const rnd = random(739)
  const pieces = Array.from({ length: 28 }, (_, i) => {
    const a = i * 2.4, d = .045 + rnd() * .32, r = .012 + rnd() ** 2 * .048
    const chip = group(shards)
    if (i === 0) {
      cyl(chip, 0x468441, 0, .003, 0, .003, .13).rotation.z = PI / 2
      for (const side of [-1, 1]) round(chip, 0x64a637, .06, .008, .016 * side, .065, .016, .038).rotation.y = -side * .52
    } else if (i === 1) {
      piece(chip, new T.TorusGeometry(.026, .006, 8, 24, 4.3), white, 0, .006, 0, 1, 1, 1).rotation.x = PI / 2
    } else {
      piece(chip, new T.CylinderGeometry(.5, .47, 1, 3 + i % 3), white, 0, .005, 0, r, .009, r * 1.5)
      if (i % 5 === 0) box(chip, blue, 0, .009, 0, r * .8, .004, .008)
    }
    const flight = .12 + .19 * rnd()
    return t => {
      const covered = d * (1 - Math.exp(-7 * t))
      const b = t < flight ? t : t - flight, duration = t < flight ? flight : flight * .38
      chip.position.set(cos(a) * covered, Math.max(0, 4.9 * b * (duration - b)), sin(a) * covered - .09 * (1 - Math.exp(-6 * t)))
      chip.rotation.set(Math.PI * 2 * Math.min(1, t / flight), a + covered * 5, 0)
    }
  })
  const scatter = t => {
    shards.visible = t >= 0
    if (shards.visible) for (const pose of pieces) pose(t)
  }
  return { g, mug, scatter }
}

// ----- Beat 7a: Narrow candlelit stone staircase at night -----
export function buildStairs(stage) {
  const g = stage()
  // Warm sandstone/granite steps descending along -Z
  for (let i = 0; i < 14; i++) {
    slab(g, 'stone', 0, -i * .22, -i * .44, 1.65, .24, .48, 1.17, i % 2 ? 0xb7aba1 : 0xcebdab)
    box(g, 0x544235, 0, .093 - i * .22, .242 - i * .44, 1.62, .017, .009)
  }
  // Rough stone side walls & vaulted ceiling high overhead
  box(g, 0x62574c, -0.9, -0.6, -2.8, 0.26, 5.4, 7.6)
  box(g, 0x62574c, 0.9, -0.6, -2.8, 0.26, 5.4, 7.6)
  box(g, 0x484038, 0, 2.1, -2.8, 2.05, 0.32, 7.6)
  for (const side of [-1, 1]) {
    for (let row = 0; row < 12; row++) for (let j = 0; j < 9; j++)
      slab(g, 'stone', side * .789, 1.88 - row * .44, .99 - j * .89 - (row % 2) * .445, .13, .423, .87, 1.4, (row + j) % 3 ? 0x9b8a78 : 0xa99984)
    bar(g, 0x4e3422, [.655 * side, 1, 0], [.655 * side, -1.87, -5.74], .034)
    for (let i = 0; i < 7; i++) bar(g, 0x584332, [.655 * side, .978 - i * .44, -i * .88], [.765 * side, .83 - i * .44, -i * .88], .016)
  }
  // Warm candlelit room opening at the bottom of the stairs
  box(g, 0x685a4c, 0, -2.85, -8.2, 5.8, 0.2, 5.8)
  slab(g, 'brick', 0, -.8, -10.6, 5.8, 4.4, .3)
  slab(g, 'wood', 0, -1.96, -8.7, 2.4, .078, 1.1)
  for (const x of [-.9, .9]) {
    slab(g, 'wood', x, -2.37, -8.26, .12, .76, .12)
    candle(g, x * .49, -1.92, -8.46, .26)
  }
  box(g, 0x811721, 0, -1.89, -8.5, .73, .065, .43)
  // Candles lining both stone walls + warm golden point lights
  const flames = []
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 0.64 : -0.64
    const step = Math.round(i * 1.5)
    flames.push(candle(g, side, -step * .22 + .12, -step * .44, .16 + .04 * (i % 3)))
  }
  const warm1 = new T.PointLight(0xffaa4c, 6.5, 8.5)
  warm1.position.set(0, 0.55, -0.8)
  const warm2 = new T.PointLight(0xff9c3e, 7.5, 10.0)
  warm2.position.set(0, -1.0, -3.6)
  const warm3 = new T.PointLight(0xff9434, 7.0, 9.5)
  warm3.position.set(0, -2.1, -6.4)
  g.add(warm1, warm2, warm3)
  return { g, flames, warm1, warm2, warm3 }
}

// ----- Beat 7b: Candlelit table, single dark sleeve + pike slice, open red book and paw print -----
export function buildBook(stage) {
  const g = stage()
  // Heavy wooden table (top at y = 0) & warm stone room walls behind
  slab(g, 'wood', 0, -0.06, 0, 2.4, 0.12, 1.4)
  slab(g, 'stone', 0, 0.8, -1.1, 5.5, 3.2, 0.2)
  // Open red-bound protocol book centered at (0, 0, 0)
  box(g, 0xa21810, 0, 0.015, 0, 0.78, 0.036, 0.48)
  box(g, 0xd8be88, 0, 0.048, 0, 0.7, 0.042, 0.42)
  box(g, 0x947952, 0, 0.07, 0, 0.012, 0.004, 0.42)
  // Rag paper with a marbled edge, a gilt double rule and the shadow of the binding.
  const rnd = random(92)
  for (const side of [-1, 1]) {
    const page = panel(g, .175 * side, .072, 0, .335, .4, c => {
      c.fillStyle = '#ead3a3'
      c.fillRect(0, 0, 1024, 640)
      for (let i = 0; i < 58000; i++) {
        c.fillStyle = i % 2 ? '#74492122' : '#fff9e355'
        c.fillRect(rnd() * 1024, rnd() * 640, rnd() * 6, rnd() * 1.8)
      }
      const shade = c.createLinearGradient(0, 0, 1024, 0)
      shade.addColorStop(0, side > 0 ? '#3d20147a' : '#5e361824')
      shade.addColorStop(.14, '#fff3bb05')
      shade.addColorStop(.86, '#fff3bb05')
      shade.addColorStop(1, side < 0 ? '#3d20147a' : '#5e361824')
      c.fillStyle = shade
      c.fillRect(0, 0, 1024, 640)
      c.strokeStyle = '#955029ad'
      for (const k of [0, 7]) c.strokeRect(51 + k, 29 + k, 922 - k * 2, 582 - k * 2)
      for (const x of [70, 954]) for (const y of [42, 598]) {
        c.save()
        c.translate(x, y)
        c.scale(x > 512 ? -1 : 1, y > 320 ? -1 : 1)
        for (let j = 0; j < 3; j++) {
          c.beginPath()
          c.ellipse(31, 18, 30, 7, .52 * j, 0, 2 * PI)
          c.stroke()
        }
        c.restore()
      }
    }, 0, -PI / 2)
    page.material.map.anisotropy = 8
    for (let i = 0; i < 13; i++) box(g, i % 2 ? 0xb08e58 : 0xe9d2a4, side * .176, .034 + .0027 * i, 0, .348, .0026, .425 + .002 * sin(i))
  }
  box(g, 0x8e2124, -.022, .074, .037, .017, .002, .483)
  // Bensa's dusty paw is the only mark left on the page.
  const entry = panel(g, .175, .073, 0, .335, .4, c => {
    c.translate(504, 312)
    c.rotate(-.16)
    c.scale(1, .52)
    c.fillStyle = '#572b19'
    c.beginPath()
    c.moveTo(-133, 64)
    c.bezierCurveTo(-144, 5, -63, -87, -10, -68)
    c.bezierCurveTo(44, -86, 154, 11, 126, 78)
    c.bezierCurveTo(101, 144, 26, 79, -10, 96)
    c.bezierCurveTo(-62, 85, -115, 145, -133, 64)
    c.fill()
    for (const [x, y, a] of [[-158,-66,-.48], [-61,-150,-.16], [48,-154,.15], [146,-79,.45]]) {
      c.beginPath()
      c.ellipse(x, y, 44, 65, a, 0, PI * 2)
      c.fill()
    }
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 14500; i++) c.clearRect(rnd() * 440 - 220, rnd() * 360 - 230, rnd() ** 3 * 6, rnd() * 4)
  }, 0, -PI / 2)
  entry.renderOrder = 2
  entry.material.depthWrite = false

  // Single dark sleeve from the left edge setting down a small saucer with sliced pike (NO robes, NO hoods!)
  const sleeve = group(g, -0.58, 0.14, -0.02)
  bar(sleeve, 0x1e222a, [-0.55, 0.08, 0], [0.0, 0.02, 0], 0.068)
  round(sleeve, 0xdca57c, 0.05, 0.01, 0, 0.09, 0.055, 0.08)
  const pikePlate = createPikeSlice()
  pikePlate.position.set(-0.52, 0.0, 0.02)
  g.add(pikePlate)

  // Warm candles at the back corners of the table
  const flames = [candle(g, -0.54, 0, -0.32, 0.22), candle(g, 0.56, 0, -0.28, 0.18)]
  const candleLight = new T.PointLight(0xffa448, 2.2, 4.2)
  candleLight.position.set(0.05, 0.58, -0.18)
  g.add(candleLight)
  return { g, entry, sleeve, pikePlate, flames, candleLight }
}
