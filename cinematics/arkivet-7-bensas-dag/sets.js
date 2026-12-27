// All 3D sets for Arkivet 1975, Film 7 (Bensas dag): canteen basket, loading gate, pipe rack, valve, control console,
// kitchen stoop, forest fence, mossy wagon, fallen column, settling pond, Pumphus 3 (Film 5 continuity), Tank T-109 roof,
// secret candlelit stairs, and the red protocol book. Goes with main.js, bensa.js, and animals.js.
import * as T from 'three'
import { group, box, cyl, round, bar, piece, steel, white, dark, red, yellow, blue, lanterns } from '../arkivet-lib/model.js'
import { panel, sign, process, battery, stack, tanker } from '../arkivet-lib/fabrication.js'
import { works, spruce } from '../arkivet-lib/oldworks.js'
import { actor, cup, truck } from '../arkivet-lib/actors.js'
import { sea } from '../arkivet-lib/voyage.js'
import { random } from '../arkivet-lib/print.js'
import { createFox, createPike, createPikeSlice, createFrog, createFlare } from './animals.js'

const { sin, cos, PI } = Math

// Helper: lush forest fern cluster
function fern(g, x, y, z, scale = 1, yaw = 0) {
  const f = group(g, x, y, z)
  f.rotation.y = yaw
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 2
    const blade = group(f, 0, 0.02, 0)
    blade.rotation.y = a
    blade.rotation.z = 0.55 + (i % 2) * 0.16
    box(blade, i % 2 ? 0x2f6831 : 0x3f7d3a, 0.22 * scale, 0.02, 0, 0.44 * scale, 0.015, 0.12 * scale)
    box(blade, 0x4b8d3f, 0.42 * scale, 0.01, 0, 0.24 * scale, 0.012, 0.07 * scale).rotation.z = -0.25
  }
}

// Helper: candle with warm glowing flame
function candle(g, x, y, z, h = 0.18) {
  const c = group(g, x, y, z)
  cyl(c, 0x9b7a3c, 0, 0.01, 0, 0.048, 0.02)
  cyl(c, 0xf2e4c4, 0, h * 0.5 + 0.02, 0, 0.024, h)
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
  box(g, 0x9d998d, 0, -0.05, 1.2, 16, 0.1, 8)
  box(g, 0x5c7c46, 0, -0.07, 6.5, 40, 0.1, 14)
  // Terracotta canteen brick wall
  box(g, 0x9c4832, 0, 1.9, -1.05, 14, 3.8, 0.36)
  const rnd = random(701)
  for (let row = 0; row < 12; row++) {
    for (let col = -8; col < 8; col++) {
      box(
        g,
        [0xa85239, 0x8e402c, 0xb25c42][Math.floor(rnd() * 3)],
        col * 0.58 + (row % 2) * 0.26,
        0.15 + row * 0.22,
        -0.86,
        0.54,
        0.19,
        0.02,
      )
    }
  }
  // Canteen window & sill
  box(g, white, -1.6, 1.85, -0.84, 1.7, 1.2, 0.08)
  box(g, 0x3b5369, -1.6, 1.85, -0.8, 1.52, 1.02, 0.04)
  box(g, white, -1.6, 1.22, -0.78, 1.8, 0.09, 0.18)
  // Wooden bench beside the basket
  box(g, 0x7c5334, 1.85, 0.44, -0.45, 1.8, 0.06, 0.44)
  for (const sx of [1.15, 2.55]) box(g, dark, sx, 0.22, -0.45, 0.08, 0.44, 0.38)
  // Round wicker basket (r = 0.46) with red cushion
  const basket = group(g, 0, 0, 0)
  cyl(basket, 0x9e7342, 0, 0.02, 0, 0.44, 0.04)
  const wickerRing = new T.TorusGeometry(0.45, 0.022, 8, 28)
  for (let i = 0; i < 6; i++) {
    piece(basket, wickerRing, i % 2 ? 0xb4844b : 0x9a6d3a, 0, 0.04 + i * 0.036, 0, 1, 1, 1).rotation.x = PI / 2
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2
    cyl(basket, 0x895e30, cos(a) * 0.45, 0.13, sin(a) * 0.45, 0.012, 0.21)
  }
  // Plump red cushion inside
  round(basket, 0xb8362a, 0, 0.075, 0, 0.82, 0.13, 0.82)
  // 'BENSA' sign post right next to the basket
  cyl(g, 0x5c3e26, -0.68, 0.34, -0.22, 0.028, 0.68)
  sign(g, 'BENSA', -0.68, 0.56, -0.18, 0.42, 0.16, 0.12, '#1f4f9c', '#fff7e2')
  // Distant sunlit refinery & spruces
  for (let i = 0; i < 6; i++) spruce(g, -6 + i * 2.6, 8.5 + (i % 2) * 2, 7 + (i % 3) * 2.5)
  return { g }
}

// ----- Beat 1b: Diesel loading rack & SKÖLDVIK gate -----
export function buildGate(stage) {
  const g = stage()
  // Asphalt road & grass verge
  box(g, 0x45494e, 0, -0.05, 0, 48, 0.1, 14)
  box(g, 0x627a48, 0, -0.08, -14, 90, 0.1, 20)
  box(g, 0x627a48, 0, -0.08, 14, 90, 0.1, 20)
  // White painted stop line & zebra dashes
  box(g, white, -0.8, 0.006, 0, 0.32, 0.01, 7.6)
  for (let i = -3; i <= 3; i++) box(g, white, 0.5, 0.006, i * 0.95, 1.4, 0.01, 0.42)
  // Diesel loading rack canopy ('LASTNING') on left background
  const rack = group(g, -10.5, 0, -5.2)
  box(rack, steel, 0, 4.6, 0, 12, 0.45, 5.4)
  box(rack, blue, 0, 4.86, 2.72, 12, 0.52, 0.08)
  sign(rack, 'LASTNING', 0, 4.86, 2.78, 4.2, 0.46, 0, '#1f4f9c', '#fff7e2')
  for (const sx of [-5.2, 0, 5.2]) {
    for (const sz of [-2.2, 2.2]) cyl(rack, steel, sx, 2.3, sz, 0.18, 4.6)
    cyl(rack, yellow, sx, 0.55, 2.4, 0.12, 1.1)
  }
  // SKÖLDVIK gatehouse & gantry
  box(g, 0xc8c2b2, 1.6, 1.45, -5.1, 3.6, 2.9, 2.8)
  box(g, blue, 1.6, 2.95, -5.1, 3.8, 0.25, 3.0)
  box(g, 0x2f4860, 1.6, 1.75, -3.68, 2.2, 1.1, 0.06)
  sign(g, 'SKÖLDVIK', 1.6, 2.65, -3.65, 2.6, 0.42, 0, '#1f4f9c', '#fff7e2')
  // Lifting red/white striped barrier arm
  box(g, yellow, 0.4, 0.52, -3.55, 0.36, 1.04, 0.36)
  const barrier = group(g, 0.4, 0.92, -3.45)
  for (let i = 0; i < 12; i++) {
    box(barrier, i % 2 ? white : red, 0, 0, 0.35 + i * 0.55, 0.08, 0.1, 0.55)
  }
  // Waiting Näste road tanker facing +X behind the stop line
  const lorry = truck(g, -6.1, -0.35, 'NÄSTE')
  // Distant refinery skyline
  battery(g, -24, -28, 5, 6.5)
  stack(g, 18, -36, 48)
  process(g, 28, -32, 'cdu', 4)
  return { g, barrier, lorry }
}

// ----- Beat 2a: Pipe rack, warm pipe, steam trap & passing boots -----
export function buildRack(stage) {
  const g = stage()
  box(g, 0x747779, 0, -0.05, 0, 44, 0.1, 24)
  // Steel pipe rack bents towering overhead
  for (let x = -12; x <= 12; x += 4) {
    for (const z of [-2.4, 2.4]) cyl(g, steel, x, 3.6, z, 0.18, 7.2)
    box(g, steel, x, 3.4, 0, 0.24, 0.26, 5.2)
    box(g, steel, x, 5.2, 0, 0.24, 0.26, 5.2)
  }
  // Overhead & low-level insulated pipes
  const colors = [0x9eb2b8, 0x5c8c62, 0xb8c0c4, yellow, 0x6b8aa6]
  for (let i = 0; i < 6; i++) {
    bar(g, colors[i % colors.length], [-14, 3.72, -1.8 + i * 0.72], [14, 3.72, -1.8 + i * 0.72], 0.2 + (i % 2) * 0.08)
  }
  // Cat-level warm insulated pipe (top surface at y = 0.26) & yellow railing along walkway
  bar(g, 0xc2c8cc, [-10, 0.14, 0], [10, 0.14, 0], 0.14)
  for (let x = -8; x <= 8; x += 2.2) {
    box(g, 0x5a5d60, x, 0.06, 0, 0.22, 0.12, 0.42)
    cyl(g, yellow, x, 0.55, -0.78, 0.032, 1.1)
  }
  bar(g, yellow, [-9, 1.05, -0.78], [9, 1.05, -0.78], 0.03)
  bar(g, yellow, [-9, 0.58, -0.78], [9, 0.58, -0.78], 0.025)

  // Steam trap beside the pipe at x = 1.15, z = 0.52
  cyl(g, dark, 1.15, 0.14, 0.52, 0.085, 0.28)
  bar(g, steel, [1.15, 0.14, 0.08], [1.15, 0.14, 0.52], 0.04)
  cyl(g, red, 1.15, 0.3, 0.52, 0.04, 0.05)
  // Animated puffing steam cloud (*pff*)
  const steamGroup = group(g, 1.15, 0.34, 0.52)
  const steamMat = new T.MeshStandardMaterial({ color: 0xf4f8fc, transparent: true, opacity: 0.72, roughness: 1 })
  const puffs = Array.from({ length: 8 }, (_, i) => {
    const m = new T.Mesh(new T.SphereGeometry(0.055 + i * 0.015, 10, 8), steamMat)
    m.userData.noShadow = true
    steamGroup.add(m)
    return m
  })
  // Passing refinery worker (seen from knees down at cat eye level)
  const worker = actor(g, -3.5, -1.35, 0, 'plant', PI / 2)
  process(g, 0, -28, 'fcc', 7)
  return { g, puffs, worker }
}

// ----- Beat 2b: Red valve wheel for chin-rubbing -----
export function buildValve(stage) {
  const g = stage()
  box(g, 0x828482, 0, -0.05, 0, 26, 0.1, 20)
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
  process(g, -6, -24, 'cdu', 5)
  return { g, passer }
}

// ----- Beat 2c: Floor 2 control room horseshoe console -----
export function buildConsole(stage) {
  const g = stage()
  // Bright modern control room floor & walls
  box(g, 0xb8b2a2, 0, -0.05, 0, 12, 0.1, 10)
  box(g, 0xd8d4c6, 0, 1.7, -3.2, 12, 3.4, 0.24)
  // Large sunlit window overlooking refinery
  box(g, 0x8db8dc, 0, 2.0, -3.05, 7.6, 1.6, 0.05)
  // Sloping horseshoe control console (tabletop around y = 0.78)
  box(g, 0x45525e, 0, 0.38, 0, 3.2, 0.76, 1.15)
  box(g, 0x35414c, 0, 0.8, -0.08, 3.24, 0.08, 1.05).rotation.x = 0.16
  // Back instrument riser with analog gauges
  box(g, 0x2c3640, 0, 1.06, -0.52, 3.2, 0.44, 0.24)
  for (let i = -4; i <= 4; i++) {
    cyl(g, 0xe8e4d4, i * 0.34, 1.08, -0.39, 0.095, 0.02).rotation.x = PI / 2
    box(g, red, i * 0.34, 1.08, -0.37, 0.012, 0.07, 0.01).rotation.z = (i % 3) * 0.5
  }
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
  box(g, 0x9b968a, 0, -0.05, 1.4, 16, 0.1, 10)
  box(g, 0x9e4b34, 0, 1.8, -1.1, 12, 3.6, 0.36)
  // Concrete stoop & stainless kitchen back door
  box(g, 0xb2ada0, 0, 0.07, -0.62, 2.2, 0.14, 0.95)
  box(g, steel, 0, 1.25, -0.94, 1.24, 2.24, 0.12)
  box(g, 0xd8dce0, 0, 1.25, -0.9, 1.08, 2.08, 0.08)
  box(g, dark, 0.42, 1.05, -0.82, 0.14, 0.04, 0.08)
  sign(g, 'KÖK', 0, 2.52, -0.9, 0.65, 0.22, 0, '#1f4f9c', '#fff7e2')
  // Wooden crate & potted herb by door
  box(g, 0x9a7042, -1.35, 0.2, -0.68, 0.56, 0.4, 0.42)
  cyl(g, 0x9e5236, 1.25, 0.14, -0.68, 0.14, 0.28)
  round(g, 0x457c3a, 1.25, 0.34, -0.68, 0.32, 0.24, 0.32)

  // Cook (white apron, white trousers, black clogs — framed knees/waist down)
  const cook = group(g, -0.45, 0, -0.25)
  cook.rotation.y = 0.25
  for (const sx of [-0.11, 0.11]) {
    cyl(cook, white, sx, 0.46, 0, 0.095, 0.82)
    box(cook, 0x1b1d22, sx, 0.06, 0.04, 0.15, 0.12, 0.28)
  }
  box(cook, 0xf6f2e8, 0, 0.72, 0.06, 0.46, 0.72, 0.24) // crisp white cook's apron
  box(cook, 0xf2eee4, 0, 1.22, 0, 0.48, 0.56, 0.28)
  const cookArm = group(cook, 0.24, 1.18, 0.04)
  cyl(cookArm, 0xf4f0e6, 0, -0.22, 0, 0.065, 0.44)
  round(cookArm, 0xe0a578, 0, -0.46, 0.02, 0.11, 0.12, 0.12)

  // Silver pet bowl of brown dry kibble
  const kibbleBowl = group(g, -0.04, 0, 0.45)
  cyl(kibbleBowl, 0xbac4cc, 0, 0.032, 0, 0.125, 0.064)
  cyl(kibbleBowl, 0x5c3920, 0, 0.056, 0, 0.108, 0.016)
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
  const pike = createPike()
  pike.position.set(0, 0.024, 0)
  pikeTray.add(pike)
  pikeTray.visible = false
  return { g, cook, cookArm, kibbleBowl, pikeTray }
}

// ----- Beat 4a: Chain-link fence & sunlit green forest -----
export function buildFence(stage) {
  const g = stage()
  // Gravel yard on -Z side, lush mossy forest floor on +Z side
  box(g, 0x868176, 0, -0.05, -6, 26, 0.1, 12)
  box(g, 0x456b34, 0, -0.05, 8, 34, 0.1, 16)
  // Chain-link fence along z = 0 with a tight gap underneath at x = 0!
  for (let x = -8; x <= 8; x += 2.4) {
    cyl(g, steel, x, 1.1, 0, 0.04, 2.2)
  }
  bar(g, steel, [-9, 2.15, 0], [9, 2.15, 0], 0.025)
  // Diagonal fence wire lattice (bent upward slightly at x = -0.35..0.35 to make a 0.20 m cat gap!)
  for (let x = -6; x <= 6; x += 0.22) {
    const gap = Math.abs(x) < 0.45 ? 0.21 * cos((x / 0.45) * (PI / 2)) : 0.03
    bar(g, 0x8c969e, [x, gap, 0], [x + 0.35, 2.12, 0], 0.006)
    bar(g, 0x8c969e, [x + 0.35, gap, 0], [x, 2.12, 0], 0.006)
  }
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

// ----- Beat 4b: Mossy rails with paw-sized dents & weathered NESTE tank wagon -----
export function buildWagon(stage) {
  const g = stage()
  box(g, 0x466b35, 0, -0.05, 0, 32, 0.1, 28)
  // Mossy rail bed & wooden sleepers
  box(g, 0x52753b, 0, 0.02, 0, 22, 0.06, 2.4)
  for (let x = -9; x <= 9; x += 0.68) {
    box(g, 0x4f3e2e, x, 0.04, 0, 0.2, 0.08, 2.15)
  }
  for (const sz of [-0.72, 0.72]) bar(g, 0x6e4730, [-10, 0.11, sz], [10, 0.11, sz], 0.045)
  // Row of paw-sized dark dents in the moss along the tracks!
  for (let i = 0; i < 10; i++) {
    round(g, 0x2a3b1e, -2.6 + i * 0.34, 0.052, (i % 2 ? 0.09 : -0.09) + 0.18, 0.075, 0.012, 0.065)
  }
  // Weathered NESTE tank wagon parked at x = 2.6
  const wag = group(g, 3.1, 0.12, 0)
  box(wag, 0x4e3b30, 0, 0.65, 0, 7.6, 0.28, 2.1)
  // Weathered wooden end bumper beam where Bensa sharpens her claws (local x = -3.8 -> world x = -0.7)
  box(wag, 0x765a40, -3.82, 0.64, 0, 0.18, 0.36, 2.05)
  for (const sz of [-0.75, 0.75]) {
    bar(wag, dark, [-3.9, 0.64, sz], [-4.22, 0.64, sz], 0.08)
    cyl(wag, 0x4a3e38, -4.24, 0.64, sz, 0.18, 0.06).rotation.z = PI / 2
  }
  for (const ax of [-2.4, 2.4]) {
    for (const sz of [-0.72, 0.72]) cyl(wag, 0x3b3532, ax, 0.42, sz, 0.42, 0.14).rotation.x = PI / 2
  }
  // Rusted/weathered tank barrel
  bar(wag, 0x69594e, [-3.3, 1.85, 0], [3.3, 1.85, 0], 1.12)
  cyl(wag, 0x5c4a3e, 0, 2.98, 0, 0.55, 0.45)
  sign(wag, 'NESTE', -0.4, 1.9, 1.13, 2.6, 0.58, 0, '#4a5054', '#dcd4be')
  // Surrounding forest ferns & spruces
  const rnd = random(727)
  for (let i = 0; i < 16; i++) fern(g, -4 + rnd() * 10, 0, (rnd() > 0.5 ? 1 : -1) * (1.35 + rnd() * 3.5), 0.8 + rnd() * 0.6, rnd() * 6)
  for (let i = 0; i < 12; i++) spruce(g, -10 + rnd() * 20, -4.5 - rnd() * 10, 8 + rnd() * 8)
  return { g }
}

// ----- Beat 4c: 42 m hollow rusted fallen distillation column -----
export function buildColumn(stage) {
  const g = stage()
  box(g, 0x446734, 0, -0.05, 0, 40, 0.1, 56)
  // Hollow rusted cylindrical shell along Z (from z = -22 to z = +2)
  const rustMat = new T.MeshStandardMaterial({ color: 0x6c422c, roughness: 0.9, metalness: 0.25, side: T.DoubleSide })
  const shell = new T.Mesh(new T.CylinderGeometry(1.12, 1.12, 24, 24, 1, true), rustMat)
  shell.rotation.x = PI / 2
  shell.position.set(0, 1.02, -10)
  g.add(shell)
  // Internal structural steel rings & flange lips inside the tunnel
  const ringGeo = new T.TorusGeometry(1.06, 0.055, 8, 28)
  for (let z = -21; z <= 1; z += 2.4) {
    piece(g, ringGeo, 0x543222, 0, 1.02, z, 1, 1, 1)
  }
  // Mossy dirt floor strip along the bottom interior of the fallen column
  box(g, 0x4d5c34, 0, -0.01, -10, 0.95, 0.08, 24.5)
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
  box(g, 0x486b36, 0, -0.05, 0, 36, 0.1, 36)
  // Concrete settling basin walls (rim top at y = 0.25, walkway along z = 0)
  box(g, 0x868882, 0, 0.125, 0, 11, 0.25, 0.95)
  box(g, 0x868882, 0, 0.125, -7.2, 11, 0.25, 0.85)
  box(g, 0x868882, -5.1, 0.125, -3.6, 0.85, 0.25, 7.6)
  box(g, 0x868882, 5.1, 0.125, -3.6, 0.85, 0.25, 7.6)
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
  // Forest backdrop
  for (let i = 0; i < 14; i++) fern(g, -6 + rnd() * 12, 0, 0.9 + rnd() * 3, 0.8 + rnd() * 0.5, rnd() * 6)
  for (let i = 0; i < 16; i++) spruce(g, -14 + rnd() * 28, -9 - rnd() * 12, 9 + rnd() * 8)
  return { g, waterClock, frogs, fox }
}

// ----- Beat 5: Pumphus 3 (exact Film 5 continuity!) -----
export function buildPumphus(stage) {
  const g = stage()
  const house = works(g)
  house.lamp.visible = false
  house.label.visible = false
  sign(g, 'GAMLA DELEN', -0.52, 2.12, 5.23, 3.02, 0.58, 0, '#274039')
  // Position the tall red-ribbon spruce cleanly outside the broken window so it reads right behind Bensa & the cup
  house.tree.position.set(3.55, 0, 8.6)
  house.tree.scale.setScalar(1.9)
  // Concrete interior floor
  box(g, 0x6c6e6a, 0, -0.04, 0, 14.6, 0.08, 9.8)
  // Wooden shelf at exact Film 5 coordinates: (2.5, 1.29, 4.84)
  box(g, 0x62402d, 2.5, 1.29, 4.84, 2.0, 0.089, 0.51)
  // Broken window glass shards (exact Film 5 coordinates, clearly visible at top of window frame)
  for (let i = 0; i < 12; i++) {
    box(g, 0x86a8aa, 1.55 + i * 0.166, 2.74, 5.04, 0.145, 0.34 * Math.abs(sin(i * 9 + 0.5)), 0.016).rotation.z = 0.24
  }
  // Film 5's white NÄSTE cup + green sprout at (2.5, 1.335, 4.84)
  const mug = cup(g, 2.5, 1.335, 4.84)
  const sprout = group(mug, 0, 0.11, 0)
  cyl(sprout, 0x468441, 0, 0.068, 0, 0.003, 0.14)
  for (const s of [-1, 1]) {
    round(sprout, 0x64a637, 0.028 * s, 0.112 + s * 0.026, 0, 0.085, 0.029, 0.045).rotation.z = 0.51 * s
  }
  // Ceramic shards + fallen sprout on the concrete floor (shown after the cup shatters!)
  const shards = group(g, 2.52, 0.01, 4.38)
  const rnd = random(739)
  for (let i = 0; i < 14; i++) {
    const a = rnd() * PI * 2
    const d = 0.04 + rnd() * 0.28
    box(shards, i % 4 === 0 ? blue : white, cos(a) * d, 0.006, sin(a) * d, 0.045 + rnd() * 0.04, 0.008, 0.03 + rnd() * 0.03).rotation.y =
      rnd() * PI
  }
  cyl(shards, 0x468441, 0.06, 0.01, -0.05, 0.003, 0.13).rotation.z = 1.4
  round(shards, 0x64a637, 0.11, 0.012, -0.04, 0.07, 0.02, 0.04)
  shards.visible = false
  return { g, mug, shards }
}

// ----- Beat 6: Tank T-109 roof, sea, buoy 8, passing tanker & volumetric flare -----
export function buildTank(stage) {
  const g = stage()
  const wave = sea(g)
  // Tank T-109 standing 20 m tall at origin (roof deck at y = 20.0)
  cyl(g, 0xd4d2c8, 0, 10, 0, 11.2, 20.0)
  // Floating aluminum roof deck (y = 20.0) + radial seam strips
  cyl(g, 0xbec6cc, 0, 19.95, 0, 10.9, 0.12)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2
    box(g, 0x9aa4ac, cos(a) * 5.2, 20.02, sin(a) * 5.2, 10.2, 0.012, 0.05).rotation.y = -a
  }
  // Roof parapet & yellow safety railing around the rim
  const railRing = new T.TorusGeometry(11.05, 0.045, 8, 56)
  piece(g, railRing, yellow, 0, 21.05, 0, 1, 1, 1).rotation.x = PI / 2
  piece(g, railRing, yellow, 0, 20.55, 0, 1, 1, 1).rotation.x = PI / 2
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * PI * 2
    cyl(g, steel, cos(a) * 11.05, 20.55, sin(a) * 11.05, 0.035, 1.1)
  }
  // Winding stairs coming up the side of T-109
  for (let i = 0; i < 20; i++) {
    const a = 0.8 + i * 0.08
    box(g, steel, cos(a) * 11.55, 19.9 - i * 0.45, sin(a) * 11.55, 0.85, 0.08, 0.34).rotation.y = -a
  }
  // Shore & refinery skyline on the left (-X), leaving wide-open sea on the right (+X) for buoy 8 and the tanker!
  box(g, 0x566448, -76, 1.5, -52, 136, 3, 120)
  battery(g, -68, -36, 4, 7.2)
  process(g, -78, -62, 'fcc', 9)
  process(g, -36, -68, 'cdu', 3)
  stack(g, -54, -68, 62)
  // Flare stack + volumetric flare ("the flare is a very big stove") framed on the left sky behind T-109
  cyl(g, steel, -22, 16, -48, 0.42, 32)
  cyl(g, dark, -22, 32.2, -48, 0.55, 0.8)
  const flare = createFlare(g, -22, 32.6, -48)
  // Sodium refinery lamps that come on brightly as dusk turns to night
  const lampPts = []
  for (let i = 0; i < 26; i++) {
    lampPts.push([-84 + i * 3.1, 10 + (i % 4) * 5.5, -36 - (i % 3) * 12])
  }
  const nightLamps = lanterns(g, lampPts, 7.8)
  nightLamps.visible = false
  // Warm stove-like orange flare glow cast across the tank roof at night
  const flareGlow = new T.PointLight(0xff8228, 0, 32)
  flareGlow.position.set(-4.5, 22.8, -12.5)
  g.add(flareGlow)
  // Red-and-white eighth buoy ('8') floating prominently on the open sea on the right!
  const buoy = group(g, 11.5, 0, -34)
  for (let j = 0; j < 6; j++) cyl(buoy, j % 2 ? white : red, 0, 1.05 * j, 0, j ? 0.82 : 2.35, 1.08)
  sign(buoy, '8', 0, 4.6, 0.88, 1.3, 1.45, 0, '#1f4f9c', '#fff7e2')
  // Passing tanker gliding past buoy 8 across the bay
  const ship = tanker(g)
  ship.scale.setScalar(0.85)
  ship.rotation.y = -0.12
  return { g, wave, ship, buoy, flare, nightLamps, flareGlow }
}

// ----- Beat 7a: Narrow candlelit stone staircase at night -----
export function buildStairs(stage) {
  const g = stage()
  // Warm sandstone/granite steps descending along -Z
  for (let i = 0; i < 14; i++) {
    box(g, i % 2 ? 0x7c7062 : 0x6e6254, 0, -i * 0.22, -i * 0.44, 1.65, 0.24, 0.48)
  }
  // Rough stone side walls & vaulted ceiling high overhead
  box(g, 0x62574c, -0.9, -0.6, -2.8, 0.26, 5.4, 7.6)
  box(g, 0x62574c, 0.9, -0.6, -2.8, 0.26, 5.4, 7.6)
  box(g, 0x484038, 0, 2.1, -2.8, 2.05, 0.32, 7.6)
  // Warm candlelit room opening at the bottom of the stairs
  box(g, 0x685a4c, 0, -2.85, -8.2, 5.8, 0.2, 5.8)
  box(g, 0x5c5044, 0, -0.8, -10.6, 5.8, 4.4, 0.3)
  // Candles lining both stone walls + warm golden point lights
  const flames = []
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 0.64 : -0.64
    flames.push(candle(g, side, -i * 0.33 + 0.14, -i * 0.66 - 0.15, 0.16))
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

// ----- Beat 7b: Candlelit table, single dark sleeve + pike slice, open red book (§7. paw print Justerat.) -----
export function buildBook(stage) {
  const g = stage()
  // Heavy wooden table (top at y = 0) & warm stone room walls behind
  box(g, 0x583422, 0, -0.06, 0, 2.4, 0.12, 1.4)
  box(g, 0x3b352f, 0, 0.8, -1.1, 5.5, 3.2, 0.2)
  // Open red-bound protocol book centered at (0, 0, 0)
  box(g, 0xa21810, 0, 0.015, 0, 0.78, 0.036, 0.48)
  box(g, 0xd8be88, 0, 0.048, 0, 0.7, 0.042, 0.42)
  box(g, 0x947952, 0, 0.07, 0, 0.012, 0.004, 0.42)
  // Left page: N Ä S T E
  panel(
    g,
    -0.175,
    0.072,
    0,
    0.335,
    0.4,
    c => {
      c.fillStyle = '#ead4a2'
      c.fillRect(0, 0, 1024, 640)
      c.fillStyle = '#6c5d42'
      c.font = 'bold 38px serif'
      c.fillText('N Ä S T E', 120, 64)
      for (let j = 0; j < 12; j++) c.fillRect(77, 114 + j * 43, 874, 2)
      c.fillStyle = '#a45d44'
      c.fillRect(161, 20, 3, 599)
      for (let j = 0; j < 9; j++) for (let k = 0; k < 7 - (j % 3); k++) c.fillRect(188 + k * 92, 98 + j * 43, 56, 5)
    },
    0,
    -PI / 2,
  )
  // Right page: P R O T O K O L L + §7. + crisp brown paw print + Justerat.
  panel(
    g,
    0.175,
    0.072,
    0,
    0.335,
    0.4,
    c => {
      c.fillStyle = '#ead4a2'
      c.fillRect(0, 0, 1024, 640)
      c.fillStyle = '#6c5d42'
      c.font = 'bold 38px serif'
      c.fillText('P R O T O K O L L', 105, 64)
      for (let j = 0; j < 12; j++) c.fillRect(77, 114 + j * 43, 874, 2)
      c.fillStyle = '#a45d44'
      c.fillRect(161, 20, 3, 599)
    },
    0,
    -PI / 2,
  )
  // Reveal layer on the right page (visible once Bensa steps off!)
  const entry = panel(
    g,
    0.175,
    0.075,
    0,
    0.335,
    0.4,
    c => {
      // §7. in crisp dark ink
      c.fillStyle = '#18130e'
      c.font = '700 92px serif'
      c.fillText('§7.', 200, 195)
      // Crisp brown paw print (main pad + 4 toe beans!)
      c.fillStyle = '#4e2812'
      c.beginPath()
      c.ellipse(545, 305, 78, 56, -0.08, 0, PI * 2)
      c.fill()
      const toes = [
        [450, 218, 28, 36, -0.35],
        [512, 190, 28, 38, -0.12],
        [580, 194, 28, 38, 0.14],
        [638, 230, 26, 34, 0.38],
      ]
      for (const [tx, ty, rx, ry, rot] of toes) {
        c.beginPath()
        c.ellipse(tx, ty, rx, ry, rot, 0, PI * 2)
        c.fill()
      }
      // Justerat. positioned cleanly above the lower closing caption bar
      c.fillStyle = '#18130e'
      c.font = 'italic 700 82px serif'
      c.fillText('Justerat.', 220, 448)
    },
    0,
    -PI / 2,
  )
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
