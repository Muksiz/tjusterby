// Exterior ensemble for the player's starting house on the main Tjusterby map (world/playerhome.js):
// separate always-open garage, big fenced yard with front gate, greenhouse, multi-person backyard porch swing,
// raised garden beds, berry bushes, apple trees, stepping stones, and an animated dog roaming the backyard.
// Where everything stands is the house's own plan (world/home/homelayout.js, through PLAYER_HOME): no places of its own here.
// Keeps draw calls minimal (merged opaque mesh + glass mesh + swinging bench + articulated dog).
import { vimpel } from './vimpel.js'
import * as THREE from 'three/webgpu'
import { PLAYER_HOME } from '../../world/playerhome.js'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, cone, ball, gable, MAT } from '../../world/kit.js'

const WOOD_DARK = 0x5c4330
const WOOD_WARM = 0x9c7248
const WOOD_LIGHT = 0xb98f60
const CHARCOAL = 0x3c4042
const ROOF_BROWN = 0x5d3a2e
const PLINTH = 0x6f6b65
const CONCRETE = 0xa8a59e
const SOIL = 0x4a3525
const LEAF_A = 0x4d7c41
const LEAF_B = 0x62964e
const LEAF_DARK = 0x355f32
const BERRY_RED = 0xc9352c
const FLOWER_GOLD = 0xe8b43c
const CANOPY_SAGE = 0x5f7d64
const CANOPY_CREAM = 0xede5d0
const CUSHION = 0xc86a48

// Add a fence segment between (u0, v0) and (u1, v1) with posts, rails, and vertical slats
function addFenceRun(parts, u0, v0, u1, v1, h = 1.15) {
  const dx = u1 - u0, dz = v1 - v0, len = Math.hypot(dx, dz)
  if (len < 0.2) return
  const ry = Math.atan2(-dz, dx)
  const cx = (u0 + u1) / 2, cz = (v0 + v1) / 2
  // Two horizontal rails
  for (const y of [0.28, h - 0.22]) {
    parts.push(part(box(len, 0.08, 0.07), WOOD_DARK, { x: cx, y, z: cz, ry }))
  }
  // Posts every ~2.2 units
  const np = Math.max(2, Math.round(len / 2.2) + 1)
  for (let i = 0; i < np; i++) {
    const t = i / (np - 1)
    const x = u0 + dx * t, z = v0 + dz * t
    parts.push(part(box(0.14, h + 0.12, 0.14), WOOD_DARK, { x, y: -0.25, z }))
    parts.push(part(box(0.18, 0.05, 0.18), WOOD_LIGHT, { x, y: h + 0.11, z }))
  }
  // Vertical fence slats
  const ns = Math.max(2, Math.round(len / 0.38))
  for (let i = 0; i < ns; i++) {
    const t = (i + 0.5) / ns
    const x = u0 + dx * t, z = v0 + dz * t
    parts.push(part(box(0.22, h - 0.06, 0.045), i % 2 ? WOOD_WARM : 0x8f6640, { x, y: 0.08, z, ry }))
  }
}

// Separate always-open garage (no gate/door!) matching the A-frame's charcoal walls & brown roof
function addOpenGarage(parts) {
  const { u, v, w, d, h, rise, window: win } = PLAYER_HOME.garage
  const t = 0.22
  // Concrete slab & skirt into ground
  parts.push(part(box(w + 0.2, 0.85, d + 0.2), PLINTH, { x: u, y: -0.75, z: v }))
  parts.push(part(box(w - 0.1, 0.12, d - 0.1), CONCRETE, { x: u, y: 0, z: v }))
  // Driveway apron lip
  parts.push(part(box(w - 0.3, 0.1, 0.7), CONCRETE, { x: u, y: 0, z: v + d / 2 + 0.3 }))
  // Back wall + left & right walls (front +v stays completely open!)
  parts.push(part(box(w, h, t), CHARCOAL, { x: u, y: 0.05, z: v - d / 2 + t / 2 }))
  parts.push(part(box(t, h, d), CHARCOAL, { x: u - w / 2 + t / 2, y: 0.05, z: v }))
  parts.push(part(box(t, h, d), CHARCOAL, { x: u + w / 2 - t / 2, y: 0.05, z: v }))
  // Open front lintel header beam (no door, no gate!)
  parts.push(part(box(w, 0.32, 0.26), CHARCOAL, { x: u, y: h - 0.26, z: v + d / 2 - 0.13 }))
  parts.push(part(box(w + 0.06, 0.09, 0.1), 0xf0ead8, { x: u, y: h - 0.28, z: v + d / 2 + 0.02 }))
  // Pitched gable roof (ridge along depth d)
  parts.push(part(gable(d + 0.3, w + 0.55, rise, 0.15), ROOF_BROWN, { x: u, y: h, z: v, ry: Math.PI / 2 }))
  parts.push(part(box(0.14, 0.12, d + 0.65), 0x2f2d2c, { x: u, y: h + rise - 0.03, z: v }))
  // Its roof window on the slope towards the house: a pale frame with dark glass in it
  const run = (w + 0.55) / 2 + 0.15, tilt = Math.atan2(rise, run), up = (win.t0 + win.t1) / 2, across = (win.t1 - win.t0) * Math.hypot(run, rise), along = win.z1 - win.z0
  for (const [grow, color, lift] of [[0.12, 0xf0ead8, 0.02], [0, 0x587584, 0.05]])
    parts.push(part(box(across + grow, 0.06, along + grow).center(), color, { x: u - run * (1 - up) - Math.sin(tilt) * lift, y: h + rise * up + Math.cos(tilt) * lift, z: (win.z0 + win.z1) / 2, rz: tilt }))
  // Visible workshop interior inside the open garage: workbench, red toolbox, stacked spare tires, shelf
  parts.push(part(box(w - 0.9, 0.09, 0.72), WOOD_LIGHT, { x: u, y: 0.85, z: v - d / 2 + 0.62 }))
  for (const sx of [-1.2, 1.2]) {
    parts.push(part(box(0.1, 0.85, 0.65), WOOD_DARK, { x: u + sx, y: 0.05, z: v - d / 2 + 0.62 }))
  }
  parts.push(part(box(0.55, 0.3, 0.32), 0xb83028, { x: u - 0.75, y: 0.94, z: v - d / 2 + 0.6 }))
  // Stacked tyres on right side
  for (let k = 0; k < 3; k++) {
    parts.push(part(cyl(0.32, 0.32, 0.22, 10), 0x222427, { x: u + w / 2 - 0.65, y: 0.12 + k * 0.22, z: v - 0.7 }))
  }
  // On the right wall by the opening, as at home: the red button in its yellow box, and the clipboard with the vehicles
  const on = (id, geo, color, out, y = 0, z = 0) => { const p = PLAYER_HOME[id]; parts.push(part(geo.center(), color, { x: u + w / 2 - t - out, y: p.y + y, z: p.v + z })) }
  on('recall', box(0.06, 0.16, 0.12), FLOWER_GOLD, 0.03)
  on('recall', cyl(0.027, 0.03, 0.04, 14).center().rotateZ(Math.PI / 2), 0xcc332a, 0.075)
  on('recall', box(0.014, h - PLAYER_HOME.recall.y - 0.08, 0.014), 0xb9c1c7, 0.01, (h - PLAYER_HOME.recall.y + 0.08) / 2)
  on('fleet', box(0.014, 0.26, 0.19), 0x7a5334, 0.007)
  on('fleet', box(0.006, 0.22, 0.16), 0xf2eee2, 0.016, -0.01)
  on('fleet', box(0.014, 0.03, 0.08), 0xb9c1c7, 0.022, 0.11)
  for (const [k, c] of [0x5aa9d8, 0x2a5a9c, 0x2a5a9c].entries()) on('fleet', box(0.004, 0.026, 0.1 - k * 0.015), c, 0.02, 0.05 - k * 0.062)
  // Stacked firewood outside the left garage wall
  parts.push(part(box(0.45, 0.85, 1.6), 0xab8255, { x: u - w / 2 - 0.24, y: 0.05, z: v - 0.4 }))
}

// Walk-in backyard greenhouse with stone foundation, dark wood framing, glass panes, and tomatoes inside
function addGreenhouse(parts, glassParts) {
  const { u, v, w, d, h } = PLAYER_HOME.greenhouse
  const wallH = 1.45, ridgeH = h - wallH
  // Stone foundation curb
  parts.push(part(box(w + 0.15, 0.5, d + 0.15), PLINTH, { x: u, y: -0.25, z: v }))
  // Corner & intermediate posts
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) {
    parts.push(part(box(0.09, wallH, 0.09), 0x3b4942, { x: u + sx * (w / 2 - 0.05), y: 0.25, z: v + sz * (d / 2 - 0.05) }))
  }
  // Top eaves & ridge bar
  for (const sz of [-1, 1]) parts.push(part(box(w, 0.09, 0.09), 0x3b4942, { x: u, y: 0.25 + wallH, z: v + sz * (d / 2 - 0.05) }))
  parts.push(part(box(w + 0.1, 0.1, 0.1), 0x3b4942, { x: u, y: 0.25 + wallH + ridgeH, z: v }))
  // Interior soil beds & potted tomatoes visible through glass
  for (const sz of [-0.75, 0.75]) {
    parts.push(part(box(w - 0.6, 0.38, 0.72), WOOD_WARM, { x: u, y: 0.12, z: v + sz }))
    parts.push(part(box(w - 0.75, 0.08, 0.6), SOIL, { x: u, y: 0.48, z: v + sz }))
    for (let i = -2; i <= 2; i++) {
      const px = u + i * 0.56, pz = v + sz
      parts.push(part(cone(0.24, 0.75, 7), LEAF_B, { x: px, y: 0.52, z: pz }))
      parts.push(part(ball(0.08, 0), BERRY_RED, { x: px + 0.09, y: 0.82, z: pz + 0.06 }))
    }
  }
  // Glass walls & pitched roof
  glassParts.push(part(box(w - 0.06, wallH, d - 0.06), 0xc8e4ea, { x: u, y: 0.25, z: v }))
  glassParts.push(part(gable(w, d, ridgeH, 0.04), 0xd4edf2, { x: u, y: 0.25 + wallH, z: v }))
}

// Multi-person backyard porch swing (trädgårdsgunga) — frame in static mesh, bench returned to sway gently
function addBackyardSwing(parts) {
  const { u, v, w, d, ry } = PLAYER_HOME.swing
  const c = Math.cos(ry), s = Math.sin(ry)
  const at = (lx, ly, lz) => ({ x: u + lx * c + lz * s, y: ly, z: v - lx * s + lz * c, ry })
  // Sturdy wooden A-frame end posts
  for (const sx of [-w / 2, w / 2]) {
    parts.push(part(box(0.13, 2.35, 0.13), WOOD_DARK, { ...at(sx, 0, -d / 2 + 0.2), rx: 0.26 }))
    parts.push(part(box(0.13, 2.35, 0.13), WOOD_DARK, { ...at(sx, 0, d / 2 - 0.2), rx: -0.26 }))
    parts.push(part(box(0.11, 0.11, d - 0.2), WOOD_DARK, at(sx, 0.65, 0)))
  }
  // Top ridge crossbar
  parts.push(part(box(w + 0.45, 0.15, 0.15), WOOD_DARK, at(0, 2.22, 0)))
  // Sloped fabric canopy awning
  parts.push(part(box(w + 0.55, 0.08, d + 0.25), CANOPY_SAGE, { ...at(0, 2.36, 0), rx: -0.14 }))
  parts.push(part(box(w + 0.57, 0.05, 0.35), CANOPY_CREAM, { ...at(0, 2.38, 0), rx: -0.14 }))

  // Swinging 3-seater bench pivot at the crossbar
  const benchParts = []
  const bw = w - 0.72
  // Suspension chains
  for (const sx of [-bw / 2 + 0.08, bw / 2 - 0.08]) {
    benchParts.push(part(cyl(0.025, 0.025, 1.52, 6), 0x45494e, { x: sx, y: -1.52, z: 0 }))
  }
  // Slatted wooden bench seat & back + cushions
  benchParts.push(part(box(bw, 0.1, 0.68), WOOD_WARM, { x: 0, y: -1.58, z: 0 }))
  benchParts.push(part(box(bw, 0.58, 0.09), WOOD_WARM, { x: 0, y: -1.52, z: -0.32, rx: -0.16 }))
  benchParts.push(part(box(bw - 0.1, 0.12, 0.6), CUSHION, { x: 0, y: -1.48, z: 0.02 }))
  benchParts.push(part(box(bw - 0.1, 0.46, 0.12), CUSHION, { x: 0, y: -1.4, z: -0.22, rx: -0.16 }))
  for (const sx of [-bw / 2 + 0.04, bw / 2 - 0.04]) {
    benchParts.push(part(box(0.09, 0.3, 0.66), WOOD_DARK, { x: sx, y: -1.5, z: 0 }))
  }
  const swingPivot = new THREE.Mesh(merge(benchParts), MAT.vc)
  swingPivot.position.set(u, 2.22, v)
  swingPivot.rotation.y = ry
  swingPivot.castShadow = true
  swingPivot.receiveShadow = true
  return swingPivot
}

// Raised garden beds, berry bushes, apple trees, stepping stones, mailbox, and patio details
function addGardenDetails(parts) {
  // Raised vegetable beds with lush greenery, strawberries & marigolds
  for (let b = 0; b < PLAYER_HOME.beds.length; b++) {
    const { u, v, w, d } = PLAYER_HOME.beds[b]
    parts.push(part(box(w, 0.34, d), WOOD_WARM, { x: u, y: 0, z: v }))
    parts.push(part(box(w - 0.14, 0.08, d - 0.14), SOIL, { x: u, y: 0.3, z: v }))
    const cols = Math.max(3, Math.round(w / 0.5))
    for (let i = 0; i < cols; i++) {
      const px = u - w / 2 + 0.35 + i * (w - 0.7) / Math.max(1, cols - 1)
      for (const dz of [-0.24, 0.24]) {
        parts.push(part(ball(0.18, 0), (i + b) % 2 ? LEAF_A : LEAF_B, { x: px, y: 0.46, z: v + dz }))
        if ((i + b) % 2 === 0) {
          parts.push(part(ball(0.06, 0), b === 1 ? FLOWER_GOLD : BERRY_RED, { x: px + 0.06, y: 0.58, z: v + dz + 0.05 }))
        }
      }
    }
  }
  // Berry bushes along the fence
  const { backDeck: deck, bushes, stones, gate, yard } = PLAYER_HOME
  for (let i = 0; i < bushes.length; i++) {
    const [u, v] = bushes[i]
    parts.push(part(ball(0.55, 1), i % 2 ? LEAF_DARK : LEAF_A, { x: u, y: 0.44, z: v, sy: 0.8 }))
    parts.push(part(ball(0.09, 0), BERRY_RED, { x: u + 0.22, y: 0.62, z: v + 0.22 }))
  }
  // Two backyard apple trees
  for (const t of PLAYER_HOME.trees) {
    parts.push(part(cyl(0.15, 0.22, 1.85 * t.s, 8), 0x5c412d, { x: t.u, y: 0, z: t.v }))
    parts.push(part(ball(1.45 * t.s, 1), LEAF_A, { x: t.u, y: 2.35 * t.s, z: t.v, sy: 0.78 }))
    parts.push(part(ball(1.05 * t.s, 1), LEAF_B, { x: t.u + 0.55 * t.s, y: 2.1 * t.s, z: t.v - 0.35 * t.s, sy: 0.76 }))
    for (const [ax, ay, az] of [[-0.6, 2.1, 0.8], [0.7, 2.3, 0.5], [0.1, 1.9, -0.9]]) {
      parts.push(part(ball(0.11, 0), BERRY_RED, { x: t.u + ax * t.s, y: ay * t.s, z: t.v + az * t.s }))
    }
  }
  // Stepping stones from back deck to garden & swing, plus front path to gate
  for (const [u, v] of stones) {
    parts.push(part(cyl(0.33, 0.37, 0.08, 7), 0x8f8c84, { x: u, y: 0.01, z: v }))
  }
  // Back patio wooden deck behind the A-frame
  parts.push(part(box(deck.w, 0.26, deck.d), 0x8b7355, { x: deck.u, y: 0, z: deck.v }))
  // The jacuzzi's deck, its tub in cedar with a slatted screen behind and two posts of a pergola, two loungers
  const spa = PLAYER_HOME.spa, { u: tu, v: tv } = spa.tub, back = spa.v - spa.d / 2
  parts.push(part(box(spa.w, 0.16, spa.d), 0x8b7355, { x: spa.u, y: 0, z: spa.v }))
  parts.push(part(box(1.6, 0.6, 1.6), 0x7a4f34, { x: tu, y: 0.14, z: tv }), part(box(1.7, 0.07, 1.7), 0x2e3236, { x: tu, y: 0.7, z: tv }))
  parts.push(part(box(spa.w, 1.4, 0.07), 0x7a5a40, { x: spa.u, y: 0.1, z: back + 0.05 }))
  for (const s of [-1, 1]) {
    for (const v of [back + 0.1, tv + 1.3]) parts.push(part(box(0.1, 1.95, 0.1), WOOD_DARK, { x: tu + s * 1.2, y: 0.1, z: v }))
    parts.push(part(box(0.09, 0.1, spa.d - 0.2), WOOD_DARK, { x: tu + s * 1.2, y: 2.0, z: spa.v - 0.05 }))
    parts.push(part(box(0.46, 0.09, 1.35), CANOPY_CREAM, { x: tu + 2.15 + (s > 0 ? 0.42 : -0.28), y: 0.34, z: spa.v + 0.05 }))
  }
  for (let i = 0; i < 7; i++) parts.push(part(box(2.6, 0.08, 0.05), WOOD_WARM, { x: tu, y: 2.1, z: back + 0.2 + i * (spa.d - 0.6) / 6 }))
  // Little mailbox & wooden post beside the front gate
  parts.push(part(box(0.1, 1.05, 0.1), WOOD_DARK, { x: yard.gate0 - .41, y: 0, z: gate.v + .31 }))
  parts.push(part(box(0.28, 0.24, 0.38), 0x2d4b3e, { x: yard.gate0 - .41, y: 1.02, z: gate.v + .31 }))
  // Potted plants beside front door
  for (const u of [PLAYER_HOME.door.u - 1, PLAYER_HOME.door.u + 1.1]) {
    parts.push(part(cyl(0.2, 0.15, 0.28, 8), 0xb86242, { x: u, y: 0.24, z: PLAYER_HOME.house.d / 2 + 0.55 }))
    parts.push(part(ball(0.26, 0), LEAF_B, { x: u, y: 0.64, z: PLAYER_HOME.house.d / 2 + 0.55 }))
  }
  // White flagpole with Finnish-Swedish red-and-yellow vimpel in the back-right corner of the yard!
  const { u: fpU, v: fpV, h: fpH } = PLAYER_HOME.flagpole
  parts.push(part(cyl(0.18, 0.22, 0.2, 8), PLINTH, { x: fpU, y: 0, z: fpV }))
  parts.push(part(cyl(0.04, 0.07, fpH, 8), 0xe9e7df, { x: fpU, y: 0.1, z: fpV }))
  parts.push(part(ball(0.1, 0), 0xdcb65c, { x: fpU, y: fpH + 0.14, z: fpV }))
  const ribbon = vimpel(fpH, true)
  ribbon.cloth.position.x += fpU
  ribbon.cloth.position.z = fpV
  ribbon.cloth.rotation.y = .55
  ribbon.cloth.name = 'vimpel'
  return ribbon
}

// Cute compact animated dog for the main map backyard (matches the detailed interior-scene dog!)
function buildMapDog() {
  const root = new THREE.Group()
  const coat = 0xc98d48, belly = 0xe8c48e, dark = 0x2a1f18
  const body = merge([
    part(box(0.34, 0.28, 0.62), coat, { y: 0.28 }),
    part(box(0.28, 0.12, 0.52), belly, { y: 0.24 }),
    part(box(0.26, 0.24, 0.28), coat, { y: 0.46, z: 0.32 }),
    part(box(0.14, 0.12, 0.18), belly, { y: 0.44, z: 0.48 }),
    part(box(0.07, 0.06, 0.06), dark, { y: 0.48, z: 0.57 }),
    part(box(0.07, 0.14, 0.08), 0xa86b2d, { x: -0.12, y: 0.58, z: 0.28, rz: 0.25 }),
    part(box(0.07, 0.14, 0.08), 0xa86b2d, { x: 0.12, y: 0.58, z: 0.28, rz: -0.25 }),
    part(box(0.29, 0.06, 0.07), 0xc43028, { y: 0.44, z: 0.22 }),
  ])
  const bodyMesh = new THREE.Mesh(body, MAT.vc)
  bodyMesh.castShadow = false
  root.add(bodyMesh)
  const tailGeo = part(box(0.08, 0.28, 0.08), coat, { y: 0, rx: -0.5 })
  const tail = new THREE.Mesh(tailGeo, MAT.vc)
  tail.position.set(0, 0.46, -0.3)
  root.add(tail)
  const legGeo = part(box(0.09, 0.28, 0.09), coat, { y: -0.26 })
  const legs = [[-0.11, 0.28, 0.22], [0.11, 0.28, 0.22], [-0.11, 0.28, -0.22], [0.11, 0.28, -0.22]].map(([x, y, z]) => {
    const m = new THREE.Mesh(legGeo, MAT.vc)
    m.position.set(x, y, z)
    root.add(m)
    return m
  })
  const jacket = new THREE.Mesh(merge([
    part(box(.37, .23, .54), 0x226675, { y: .36, z: -.035 }),
    part(box(.38, .235, .055), 0xe9b957, { y: .36, z: -.2 }),
  ]), MAT.vc)
  jacket.visible = false
  root.add(jacket)
  return { root, tail, legs, jacket }
}

// Build the player's exterior yard, separate open garage, greenhouse, swing, garden, and roaming dog on the main map.
export function buildPlayerHomeExterior(scene, height) {
  const { x, z, a } = PLAYER_HOME.house
  const y0 = height(x, z)
  const group = new THREE.Group()
  group.name = 'player-home-exterior'
  group.position.set(x, y0, z)
  group.rotation.y = a

  const parts = []
  const glassParts = []

  addOpenGarage(parts)
  addGreenhouse(parts, glassParts)
  const swingPivot = addBackyardSwing(parts)
  const ribbon = addGardenDetails(parts)
  group.add(ribbon.cloth)

  // Perimeter fence enclosing the big backyard & sides, leaving the front gate & garage drive open
  const yr = PLAYER_HOME.yard
  const gr = PLAYER_HOME.garage
  addFenceRun(parts, yr.u0, yr.v0, yr.u1, yr.v0) // back fence
  addFenceRun(parts, yr.u0, yr.v0, yr.u0, yr.v1) // left fence
  addFenceRun(parts, yr.u1, yr.v0, yr.u1, gr.v - gr.d / 2) // right fence up to garage back
  addFenceRun(parts, yr.u0, yr.v1, yr.gate0, yr.v1) // front-left fence up to gate
  addFenceRun(parts, yr.gate1, yr.v1, yr.drive0, yr.v1) // front-middle fence to the garage's drive
  // Welcoming timber archway posts at the front gate
  for (const gu of [yr.gate0, yr.gate1]) {
    parts.push(part(box(0.18, 1.55, 0.18), WOOD_DARK, { x: gu, y: -0.2, z: yr.v1 }))
    parts.push(part(box(0.24, 0.08, 0.24), WOOD_LIGHT, { x: gu, y: 1.35, z: yr.v1 }))
  }

  const staticMesh = new THREE.Mesh(merge(parts), MAT.vc)
  staticMesh.castShadow = true
  staticMesh.receiveShadow = true
  staticMesh.userData.kind = 'playerHome'
  group.add(staticMesh)

  const glassMat = standardMat({ color: 0xbfe3ec, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.52 })
  const glassMesh = new THREE.Mesh(merge(glassParts), glassMat)
  glassMesh.castShadow = false
  glassMesh.receiveShadow = true
  glassMesh.userData.kind = 'playerHome'
  group.add(glassMesh)

  swingPivot.userData.kind = 'playerHome'
  group.add(swingPivot)

  // The jacuzzi's water in summer, its taut plastic cover the rest of the year
  const lid = (color, h, w) => new THREE.Mesh(part(box(w, h, w), color, {}), MAT.vc), { tub } = PLAYER_HOME.spa
  const water = lid(0x58c4cf, 0.03, 1.4), cover = lid(0x3f4a52, 0.13, 1.68)
  water.position.set(tub.u, 0.75, tub.v); cover.position.set(tub.u, 0.76, tub.v)
  water.name = 'spa-water'; cover.name = 'spa-cover'
  group.add(water, cover)

  // Invisible click-pickable hitbox wrapping the A-frame house so the house on the map has a name under the pointer
  const pickHit = new THREE.Mesh(
    box(PLAYER_HOME.house.w + 0.6, 5.4, PLAYER_HOME.house.d + 0.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  pickHit.userData.kind = 'playerHome'
  group.add(pickHit)

  // Roaming backyard dog
  const dog = buildMapDog()
  dog.root.position.set(1.2, 0, -6.5)
  dog.root.name = 'yardDog'
  dog.root.userData.kind = 'playerHome'
  group.add(dog.root)

  scene.add(group)

  // Simple aimless Lissajous-like wandering path inside the open backyard lawn on the main map
  let dogU = 1.2, dogV = -6.5, dogA = 0, dogPhase = 0
  let targetU = -1.8, targetV = -6.0, waitT = 0, seed = 41607
  const nextRand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  const { greenhouse, swing } = PLAYER_HOME
  const pickTarget = () => {
    for (let k = 0; k < 8; k++) {
      const u = -7.2 + nextRand() * 14.4
      const v = -12.2 + nextRand() * 7.5
      // Stay clear of the greenhouse and the swing
      if (Math.hypot(u - greenhouse.u, v - greenhouse.v) < 2.9) continue
      if (Math.hypot(u - swing.u, v - swing.v) < 2.6) continue
      targetU = u; targetV = v; return
    }
    targetU = 0.8; targetV = -6.4
  }

  let lastWave = -1
  return {
    group,
    pickables: [pickHit, staticMesh],
    update(clock, dt, eye, reduce, winter = 0, night = 0, summer = winter < .5) {
      water.visible = summer; cover.visible = !summer
      dog.root.visible = night < .5
      dog.jacket.visible = winter > .5
      if (reduce) return
      // Gentle breeze sway on the backyard porch swing
      swingPivot.rotation.x = Math.sin(clock * 1.45) * 0.06
      // Only animate the small dog when the camera is reasonably close
      if (eye && Math.hypot(eye.x - x, eye.z - z) > 140) return
      if (clock - lastWave >= 1 / 24) {
        ribbon.wave(clock)
        lastWave = clock
      }
      if (!dog.root.visible) return
      if (waitT > 0) {
        waitT -= dt
        dog.tail.rotation.z = Math.sin(clock * 14) * 0.45
        for (let i = 0; i < 4; i++) dog.legs[i].rotation.x *= 0.85
        return
      }
      const dx = targetU - dogU, dz = targetV - dogV, dist = Math.hypot(dx, dz)
      if (dist < 0.45) {
        waitT = 0.4 + nextRand() * 1.3
        pickTarget()
        return
      }
      const spd = dist > 5 ? 2.6 : 1.7
      const step = Math.min(dist, spd * dt)
      dogU += (dx / dist) * step
      dogV += (dz / dist) * step
      const wantA = Math.atan2(dx, dz)
      let da = wantA - dogA
      while (da > Math.PI) da -= Math.PI * 2
      while (da < -Math.PI) da += Math.PI * 2
      dogA += da * Math.min(1, dt * 7)
      dogPhase += dt * spd * 6.5
      dog.root.position.set(dogU, Math.abs(Math.sin(dogPhase)) * 0.06, dogV)
      dog.root.rotation.y = dogA
      const sw = Math.sin(dogPhase) * 0.55
      dog.legs[0].rotation.x = sw
      dog.legs[3].rotation.x = sw
      dog.legs[1].rotation.x = -sw
      dog.legs[2].rotation.x = -sw
      dog.tail.rotation.z = Math.sin(clock * 16) * 0.5
    },
  }
}
