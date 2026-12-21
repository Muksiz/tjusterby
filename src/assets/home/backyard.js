// Ultra-detailed fenced backyard, separate always-open garage, walk-in greenhouse, interactive multi-person
// backyard porch swing (trädgårdsgunga), homegrown vegetable beds, plants, apple trees, patio string lights,
// lightweight Tjusterby scenic surround, and articulated animated backyard dog for the player's home scene.
import { contactShadows, buildShowers, outdoorFinish, spanPart } from './finish.js'
import * as THREE from 'three/webgpu'
import { HOME_LAYOUT } from '../../world/homeplan.js'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, cone, ball, gable } from '../../world/kit.js'

const WOOD_DARK = 0x563e2c
const WOOD_WARM = 0x9b7047
const WOOD_LIGHT = 0xb98f5f
const CHARCOAL = 0x2f3336
const ROOF_BROWN = 0x5d3a2e
const PLINTH = 0x6f6b65
const CONCRETE = 0xa9a69f
const SOIL = 0x443022
const LEAF_A = 0x4a7b3e
const LEAF_B = 0x63984e
const LEAF_DARK = 0x31592e
const BERRY_RED = 0xcc332a
const FLOWER_GOLD = 0xeeb83b
const FLOWER_PINK = 0xe07b8e
const CANOPY_SAGE = 0x5a7960
const CANOPY_CREAM = 0xefe7d4
const CUSHION_TERRA = 0xc66947
const POT_TERRA = 0xb86242
const METAL = 0x3b4046
const CHROME = 0xc8d0d6

// Procedural textured lawn & driveway ground plane (canvas texture built once, disposed cleanly on unload)
function buildYardGround(winterK) {
  const cv = document.createElement('canvas')
  cv.width = 512; cv.height = 512
  const c = cv.getContext('2d')
  // Lush summer-meadow green base (winter shifts gently toward frosty white via material/colour)
  c.fillStyle = '#e2e2e2'
  c.fillRect(0, 0, 512, 512)
  // Soft organic lawn mottling & clover speckles
  let s = 41699
  const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 512, y = rand() * 512, r = 2 + rand() * 9
    c.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(142,142,142,0.2)'
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill()
  }
  for (let i = 0; i < 18000; i++) {
    c.fillStyle = rand() < .5 ? '#ffffff55' : '#54545440'
    c.fillRect(rand() * 512, rand() * 512, .8, 1 + rand() * 3)
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(9, 9)
  const mat = standardMat({ map: tex, roughness: 0.96, metalness: 0.0 })
  mat.color.setHex(winterK > .5 ? 0xf4f8ff : 0x72974b)
  const geo = new THREE.PlaneGeometry(110, 110).rotateX(-Math.PI / 2)
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.set(0, -0.01, -3)
  mesh.receiveShadow = true
  return { mesh, geo, tex, mat }
}

// Add a detailed wooden perimeter fence run with stone post bases, rails, slats, and climbing greenery
function addDetailedFence(parts, x0, z0, x1, z1, h = 1.48) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz)
  if (len < 0.2) return
  const ry = Math.atan2(-dz, dx)
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  for (const y of [0.34, h - 0.26]) {
    parts.push(part(box(len, 0.08, 0.065), WOOD_DARK, { x: cx, y, z: cz, ry }))
  }
  const np = Math.max(2, Math.round(len / 2.4) + 1)
  for (let i = 0; i < np; i++) {
    const t = i / (np - 1), px = x0 + dx * t, pz = z0 + dz * t
    parts.push(part(box(0.22, 0.16, 0.22), PLINTH, { x: px, y: 0, z: pz }))
    parts.push(part(box(0.14, h + 0.08, 0.14), WOOD_DARK, { x: px, y: 0.08, z: pz }))
    parts.push(part(box(0.19, 0.05, 0.19), WOOD_LIGHT, { x: px, y: h + 0.16, z: pz }))
  }
  const ns = Math.max(2, Math.round(len / 0.22))
  for (let i = 0; i < ns; i++) {
    const t = (i + 0.5) / ns, px = x0 + dx * t, pz = z0 + dz * t
    parts.push(part(box(0.16, h - 0.08, 0.036), i % 3 === 0 ? 0x8e6640 : WOOD_WARM, { x: px, y: 0.1, z: pz, ry }))
  }
}

// Separate always-open garage (NO GATE/DOOR!) with detailed interior workshop, tools, tyres, bike & firewood
function addDetailedOpenGarage(parts, metalParts, glowParts) {
  const g = HOME_LAYOUT.garage
  const w = g.x1 - g.x0, d = g.z1 - g.z0, cx = (g.x0 + g.x1) / 2, cz = (g.z0 + g.z1) / 2
  const h = g.h, rise = g.rise, t = 0.24
  // Concrete slab & smooth entry apron
  parts.push(part(box(w + 0.2, 0.2, d + 0.2), PLINTH, { x: cx, y: -0.14, z: cz }))
  parts.push(part(box(w, 0.07, d + 0.5), CONCRETE, { x: cx, y: 0, z: cz + 0.2 }))
  // Three solid walls (back, left, right) — front z = g.z1 is COMPLETELY OPEN (no gate!)
  parts.push(part(box(w, h, t), CHARCOAL, { x: cx, y: 0.05, z: g.z0 + t / 2 }))
  parts.push(part(box(t, h, d), CHARCOAL, { x: g.x0 + t / 2, y: 0.05, z: cz }))
  parts.push(part(box(t, h, d), CHARCOAL, { x: g.x1 - t / 2, y: 0.05, z: cz }))
  // Match the house siding, with timber trellises on the garden side.
  for (let i = 0; i <= 24; i++) {
    const x = g.x0 + .11 + i * (w - .22) / 24
    parts.push(part(box(.044, h, .046), 0x41474a, { x, y: .04, z: g.z0 - .018 }))
  }
  for (const side of [-1, 1]) {
    const x = cx + side * 1.42
    for (let i = -4; i <= 4; i++) {
      parts.push(part(box(.038, 1.96, .035), WOOD_WARM, { x: x + i * .203, y: .24, z: g.z0 - .08 }))
      parts.push(part(box(1.81, .034, .035), WOOD_WARM, { x, y: 1.22 + i * .22, z: g.z0 - .11 }))
    }
  }
  // Interior warm raw-plywood lining on inner walls
  parts.push(part(box(w - 0.5, h - 0.1, 0.04), 0xc7aa82, { x: cx, y: 0.06, z: g.z0 + t + 0.02 }))
  parts.push(part(box(0.04, h - 0.1, d - 0.35), 0xc7aa82, { x: g.x0 + t + 0.02, y: 0.06, z: cz + 0.05 }))
  parts.push(part(box(0.04, h - 0.1, d - 0.35), 0xc7aa82, { x: g.x1 - t - 0.02, y: 0.06, z: cz + 0.05 }))
  // Open front lintel & white trim fascia (no door, no gate!)
  parts.push(part(box(w, 0.36, 0.28), CHARCOAL, { x: cx, y: h - 0.31, z: g.z1 - 0.14 }))
  parts.push(part(box(w + 0.12, 0.09, 0.1), 0xf4efe2, { x: cx, y: h - 0.33, z: g.z1 + 0.02 }))
  // Pitched brown roof + exposed interior timber rafters
  parts.push(part(gable(d + 0.4, w + 0.65, rise, 0.15), ROOF_BROWN, { x: cx, y: h, z: cz, ry: Math.PI / 2 }))
  parts.push(part(box(0.16, 0.12, d + 0.7), 0x2f2d2c, { x: cx, y: h + rise - 0.02, z: cz }))
  for (let tz = g.z0 + 1.0; tz <= g.z1 - 0.8; tz += 1.6) {
    parts.push(part(box(w - 0.5, 0.12, 0.1), WOOD_WARM, { x: cx, y: h - 0.12, z: tz }))
  }
  // Overhead shop fluorescent tube light
  glowParts.push(part(box(0.12, 0.05, 1.8), 0xfff5dc, { x: cx, y: h - 0.18, z: cz + 0.3 }))

  // Detailed Workbench along back wall + pegboard + red toolbox + vice
  parts.push(part(box(w - 1.1, 0.08, 0.78), WOOD_LIGHT, { x: cx, y: 0.92, z: g.z0 + 0.68 }))
  for (const lx of [g.x0 + 0.7, cx, g.x1 - 0.7]) {
    parts.push(part(box(0.1, 0.9, 0.68), WOOD_DARK, { x: lx, y: 0.06, z: g.z0 + 0.68 }))
  }
  parts.push(part(box(2.4, 0.85, 0.04), 0x8a6d4b, { x: cx, y: 1.25, z: g.z0 + 0.32 })) // tool pegboard
  // Hanging wrenches, hammer, saw on pegboard
  for (let i = 0; i < 6; i++) {
    metalParts.push(part(box(0.035, 0.24 + (i % 3) * 0.07, 0.025), CHROME, { x: cx - 0.9 + i * 0.24, y: 1.52, z: g.z0 + 0.36 }))
  }
  parts.push(part(box(0.62, 0.32, 0.34), 0xc22e24, { x: cx - 1.25, y: 1.0, z: g.z0 + 0.66 })) // red toolbox
  metalParts.push(part(box(0.22, 0.18, 0.2), 0x3b607a, { x: cx + 1.45, y: 1.0, z: g.z0 + 0.92 })) // bench vice
  // Wooden storage shelves on left wall with motor oil cans & paint tins
  parts.push(part(box(0.45, 1.75, 2.2), WOOD_WARM, { x: g.x0 + 0.54, y: 0.06, z: cz + 0.55 }))
  for (let s = 0; s < 4; s++) {
    const cols = [0xd9a438, 0x2e648c, 0xc93a2e, 0x4f7d52]
    parts.push(part(box(0.18, 0.26, 0.14), cols[s], { x: g.x0 + 0.56, y: 1.82, z: cz - 0.25 + s * 0.45 }))
  }
  // Stacked spare winter tyres on right wall + classic bicycle leaning beside them
  for (let k = 0; k < 4; k++) {
    parts.push(part(cyl(0.36, 0.36, 0.23, 14), 0x212326, { x: g.x1 - 0.72, y: 0.07 + k * 0.24, z: cz - 0.35 }))
    metalParts.push(part(cyl(0.2, 0.2, 0.24, 10), CHROME, { x: g.x1 - 0.72, y: 0.07 + k * 0.24, z: cz - 0.35 }))
  }
  // Bicycle leaning against right garage wall
  const bkx = g.x1 - 0.62, bkz = cz + 1.55
  for (const dz of [-0.52, 0.52]) {
    parts.push(part(cyl(0.34, 0.34, 0.06, 14), 0x222427, { x: bkx, y: 0.4, z: bkz + dz, rz: Math.PI / 2 }))
  }
  parts.push(part(box(0.05, 0.05, 0.96), 0x356d5c, { x: bkx, y: 0.72, z: bkz }))
  parts.push(part(cyl(0.025, 0.025, 0.55, 6), 0x356d5c, { x: bkx, y: 0.45, z: bkz + 0.36, rx: -0.22 }))
  parts.push(part(box(0.42, 0.04, 0.04), CHROME, { x: bkx, y: 1.0, z: bkz + 0.44 }))
  // Stacked birch firewood rack under outer left garage eaves
  parts.push(part(box(0.5, 1.15, 2.2), 0xd8cdb8, { x: g.x0 - 0.28, y: 0.05, z: cz - 0.5 }))
  parts.push(part(box(0.68, 0.07, 2.4), ROOF_BROWN, { x: g.x0 - 0.32, y: 1.24, z: cz - 0.5, rz: 0.18 }))
}

// Walk-in Backyard Greenhouse (Växthus) — open door on +X wall so you can walk inside among tomato vines & herbs!
function addDetailedGreenhouse(parts, glassParts, metalParts) {
  const gh = HOME_LAYOUT.greenhouse
  const w = gh.x1 - gh.x0, d = gh.z1 - gh.z0, cx = (gh.x0 + gh.x1) / 2, cz = (gh.z0 + gh.z1) / 2
  const wallH = 1.95, ridgeH = 1.05, frameCol = 0x34463d

  // Stone perimeter curbing & warm brick-paved central walkway inside
  parts.push(part(box(w + 0.16, 0.24, 0.18), PLINTH, { x: cx, y: 0, z: gh.z0 + 0.08 }))
  parts.push(part(box(w + 0.16, 0.24, 0.18), PLINTH, { x: cx, y: 0, z: gh.z1 - 0.08 }))
  parts.push(part(box(0.18, 0.24, d), PLINTH, { x: gh.x0 + 0.08, y: 0, z: cz }))
  parts.push(part(box(w - 0.2, 0.04, 1.55), 0x9c624c, { x: cx, y: 0, z: cz }))
  // Corner & intermediate posts
  for (const px of [gh.x0 + 0.06, cx, gh.x1 - 0.06]) {
    for (const pz of [gh.z0 + 0.06, gh.z1 - 0.06]) {
      parts.push(part(box(0.08, wallH, 0.08), frameCol, { x: px, y: 0.22, z: pz }))
    }
  }
  // Door jambs on +X wall (open doorway at z∈[gh.doorZ0, gh.doorZ1])
  for (const dz of [gh.doorZ0, gh.doorZ1]) {
    parts.push(part(box(0.08, wallH, 0.08), frameCol, { x: gh.x1 - 0.06, y: 0.22, z: dz }))
  }
  // Eaves & ridge beams
  for (const pz of [gh.z0 + 0.06, gh.z1 - 0.06]) parts.push(part(box(w, 0.08, 0.08), frameCol, { x: cx, y: 0.22 + wallH, z: pz }))
  for (const px of [gh.x0 + 0.06, gh.x1 - 0.06]) parts.push(part(box(0.08, 0.08, d), frameCol, { x: px, y: 0.22 + wallH, z: cz }))
  parts.push(part(box(w + 0.1, 0.09, 0.09), frameCol, { x: cx, y: 0.22 + wallH + ridgeH, z: cz }))
  // Rafters
  const rLen = Math.hypot(d / 2, ridgeH), rAng = Math.atan2(ridgeH, d / 2)
  for (const px of [gh.x0 + 0.08, cx - 1.15, cx, cx + 1.15, gh.x1 - 0.08]) {
    for (const sz of [-1, 1]) {
      parts.push(part(box(0.06, 0.07, rLen), frameCol, {
        x: px, y: 0.22 + wallH + ridgeH / 2, z: cz + sz * d / 4, rx: sz * rAng,
      }))
    }
  }
  // Glass walls (leaving the doorway open!) & pitched glass roof
  glassParts.push(part(box(w - 0.12, wallH, 0.025), 0xd4f0f8, { x: cx, y: 0.22, z: gh.z0 + 0.06 }))
  glassParts.push(part(box(w - 0.12, wallH, 0.025), 0xd4f0f8, { x: cx, y: 0.22, z: gh.z1 - 0.06 }))
  glassParts.push(part(box(0.025, wallH, d - 0.12), 0xd4f0f8, { x: gh.x0 + 0.06, y: 0.22, z: cz }))
  glassParts.push(part(box(0.025, wallH, gh.doorZ0 - gh.z0 - 0.08), 0xd4f0f8, { x: gh.x1 - 0.06, y: 0.22, z: (gh.z0 + gh.doorZ0) / 2 }))
  glassParts.push(part(box(0.025, wallH, gh.z1 - gh.doorZ1 - 0.08), 0xd4f0f8, { x: gh.x1 - 0.06, y: 0.22, z: (gh.doorZ1 + gh.z1) / 2 }))
  glassParts.push(part(gable(w - 0.08, d - 0.08, ridgeH, 0.02), 0xdff5fa, { x: cx, y: 0.22 + wallH, z: cz }))

  // Inside the greenhouse: wooden potting benches, tomato stakes with lush vines & red cherry tomatoes, pots, watering can!
  for (const side of [-1, 1]) {
    const bz = side < 0 ? gh.z0 + 0.56 : gh.z1 - 0.56
    parts.push(part(box(w - 0.72, 0.06, 0.72), WOOD_WARM, { x: cx - 0.12, y: 0.72, z: bz }))
    for (const lx of [gh.x0 + 0.4, gh.x1 - 0.65]) parts.push(part(box(0.07, 0.72, 0.64), WOOD_DARK, { x: lx, y: 0, z: bz }))
    // Soil planter boxes & tall staked tomato plants bursting with red tomatoes!
    parts.push(part(box(w - 0.9, 0.22, 0.56), WOOD_LIGHT, { x: cx - 0.12, y: 0.78, z: bz }))
    parts.push(part(box(w - 1.0, 0.06, 0.48), SOIL, { x: cx - 0.12, y: 0.96, z: bz }))
    for (let i = 0; i < 6; i++) {
      const tx = gh.x0 + 0.65 + i * 0.62
      parts.push(part(cyl(0.015, 0.018, 1.25, 5), WOOD_DARK, { x: tx, y: 0.98, z: bz }))
      for (let k = 0; k < 4; k++) {
        parts.push(part(ball(0.16, 0), (i + k) % 2 ? LEAF_B : LEAF_A, {
          x: tx + ((k % 2) - 0.5) * 0.12, y: 1.15 + k * 0.24, z: bz + ((i % 2) - 0.5) * 0.12,
        }))
      }
      // Bright red tomatoes hanging on the vines!
      for (let t = 0; t < 3; t++) {
        parts.push(part(ball(0.045, 0), BERRY_RED, { x: tx + (t - 1) * 0.09, y: 1.24 + t * 0.22, z: bz - side * 0.14 }))
      }
    }
    // Terracotta pots & soil bags tucked under the potting bench
    for (let p = 0; p < 4; p++) {
      parts.push(part(cyl(0.11, 0.08, 0.16, 8), POT_TERRA, { x: gh.x0 + 0.7 + p * 0.42, y: 0.02, z: bz }))
    }
  }
  // Gleaming galvanised metal watering can sitting right by the greenhouse bench
  metalParts.push(part(cyl(0.12, 0.14, 0.24, 10), 0x8da09a, { x: gh.x0 + 0.6, y: 0.04, z: cz + 0.35 }))
  metalParts.push(part(cyl(0.02, 0.03, 0.3, 6), 0x8da09a, { x: gh.x0 + 0.76, y: 0.14, z: cz + 0.35, rz: -0.95 }))
}

// Interactive Multi-Person Backyard Porch Swing (Trädgårdsgunga!)
function buildInteractiveSwing() {
  const sw = HOME_LAYOUT.swing
  const root = new THREE.Group()
  root.position.set(sw.x, 0, sw.z)
  root.rotation.y = sw.ry

  const frameParts = []
  const w = 3.1, d = 1.95, topY = sw.pivotY
  // Sturdy heavy timber A-frame legs with diagonal cross-braces
  for (const sx of [-w / 2, w / 2]) {
    frameParts.push(part(box(0.14, 2.52, 0.14), WOOD_DARK, { x: sx, y: 0, z: -d / 2 + 0.28, rx: 0.27 }))
    frameParts.push(part(box(0.14, 2.52, 0.14), WOOD_DARK, { x: sx, y: 0, z: d / 2 - 0.28, rx: -0.27 }))
    frameParts.push(part(box(0.12, 0.12, d - 0.26), WOOD_DARK, { x: sx, y: 0.68, z: 0 }))
    // Stone footing pads
    for (const sz of [-d / 2 + 0.12, d / 2 - 0.12]) {
      frameParts.push(part(box(0.24, 0.08, 0.24), PLINTH, { x: sx, y: 0, z: sz }))
    }
  }
  // Top horizontal crossbar beam
  frameParts.push(part(box(w + 0.5, 0.16, 0.16), WOOD_DARK, { x: 0, y: topY, z: 0 }))
  // Peaked sage-and-cream striped canvas canopy awning on top
  for (const sz of [-1, 1]) {
    frameParts.push(part(box(w + 0.65, 0.07, d * 0.62), CANOPY_SAGE, { x: 0, y: topY + 0.25, z: sz * 0.54, rx: sz * 0.22 }))
    // Decorative cream stripes along awning
    for (let st = -1.2; st <= 1.21; st += 0.6) {
      frameParts.push(part(box(0.24, 0.078, d * 0.63), CANOPY_CREAM, { x: st, y: topY + 0.255, z: sz * 0.54, rx: sz * 0.22 }))
    }
    // Scalloped fabric valance edge
    frameParts.push(part(box(w + 0.66, 0.14, 0.03), CANOPY_CREAM, { x: 0, y: topY + 0.02, z: sz * (d * 0.58) }))
  }
  const frameMesh = new THREE.Mesh(merge(frameParts), standardMat({ vertexColors: true, roughness: 0.8 }))
  frameMesh.castShadow = true; frameMesh.receiveShadow = true
  root.add(frameMesh)

  // Swinging 3-seater bench pivot suspended from topY!
  const pivot = new THREE.Group()
  pivot.position.set(0, topY, 0)
  const benchParts = []
  const bw = sw.width, L = sw.chainL
  // Suspension chains on both ends (V-split down to front & back of bench seat)
  for (const sx of [-bw / 2 + 0.06, bw / 2 - 0.06]) {
    benchParts.push(part(cyl(0.018, 0.018, L - 0.55, 6), METAL, { x: sx, y: -(L - 0.55), z: 0 }))
    benchParts.push(part(cyl(0.015, 0.015, 0.68, 6), METAL, { x: sx, y: -L, z: 0.16, rx: -0.34 }))
    benchParts.push(part(cyl(0.015, 0.015, 0.68, 6), METAL, { x: sx, y: -L, z: -0.16, rx: 0.34 }))
  }
  // Wide 3-seater slatted wooden bench, armrests & curved backrest
  benchParts.push(part(box(bw, 0.09, 0.68), WOOD_WARM, { x: 0, y: -L - 0.06, z: 0.02 }))
  for (let sl = 0; sl < 5; sl++) {
    benchParts.push(part(box(bw - 0.04, 0.08, 0.045), WOOD_WARM, { x: 0, y: -L + 0.12 + sl * 0.11, z: -0.32 - sl * 0.02, rx: -0.18 }))
  }
  for (const sx of [-bw / 2 + 0.04, bw / 2 - 0.04]) {
    benchParts.push(part(box(0.09, 0.28, 0.68), WOOD_DARK, { x: sx, y: -L + 0.02, z: 0.02 }))
  }
  // Plush outdoor seat & backrest cushions + 3 throw pillows!
  benchParts.push(part(box(bw - 0.18, 0.12, 0.6), CUSHION_TERRA, { x: 0, y: -L + 0.02, z: 0.04 }))
  benchParts.push(part(box(bw - 0.18, 0.46, 0.11), CUSHION_TERRA, { x: 0, y: -L + 0.12, z: -0.22, rx: -0.18 }))
  for (const [px, col] of [[-0.74, CANOPY_CREAM], [0, CANOPY_SAGE], [0.74, CANOPY_CREAM]]) {
    benchParts.push(part(box(0.38, 0.3, 0.12), col, { x: px, y: -L + 0.14, z: -0.12, rx: -0.24, ry: px * 0.15 }))
  }
  const benchMesh = new THREE.Mesh(merge(benchParts), standardMat({ vertexColors: true, roughness: 0.85 }))
  benchMesh.castShadow = true; benchMesh.receiveShadow = true
  pivot.add(benchMesh)
  root.add(pivot)

  return { root, pivot }
}

// Detailed articulated golden-amber Nordic farm dog for the fenced backyard!
export function createHomeDog() {
  const root = new THREE.Group()
  const coat = 0xcf9148, coatDark = 0xab6c2b, cream = 0xefe0c0, nose = 0x1e1915, collar = 0xc73228, tag = 0xe8c456
  const mat = standardMat({ vertexColors: true, roughness: 0.86 })

  // Torso, chest fluff, collar & gold tag
  const torsoMesh = new THREE.Mesh(merge([
    part(box(0.32, 0.28, 0.66), coat, { y: 0.34 }),
    part(box(0.28, 0.12, 0.56), cream, { y: 0.29 }),
    part(ball(0.18, 1), cream, { y: 0.44, z: 0.24 }), // fluffy chest
    part(box(0.31, 0.06, 0.08), collar, { y: 0.48, z: 0.29 }),
    part(cyl(0.032, 0.032, 0.015, 8), tag, { y: 0.42, z: 0.35, rx: Math.PI / 2 }),
  ]), mat)
  torsoMesh.castShadow = true; torsoMesh.receiveShadow = true
  root.add(torsoMesh)

  // Articulated head & snout & expressive ears pivot
  const head = new THREE.Group()
  head.position.set(0, 0.56, 0.33)
  const headMesh = new THREE.Mesh(merge([
    part(box(0.26, 0.24, 0.27), coat, { y: -0.04, z: 0.08 }),
    part(box(0.15, 0.12, 0.2), cream, { y: -0.07, z: 0.25 }), // snout
    part(box(0.07, 0.055, 0.05), nose, { y: -0.02, z: 0.35 }), // wet black nose
    // Expressive dark eyes with bright glints
    part(ball(0.028, 0), nose, { x: -0.085, y: 0.09, z: 0.21 }),
    part(ball(0.028, 0), nose, { x: 0.085, y: 0.09, z: 0.21 }),
    // Perky/slightly tipped ears
    part(cone(0.065, 0.15, 5), coatDark, { x: -0.1, y: 0.15, z: 0.05, rz: 0.28, rx: 0.18 }),
    part(cone(0.065, 0.15, 5), coatDark, { x: 0.1, y: 0.15, z: 0.05, rz: -0.28, rx: 0.18 }),
    // Happy pink tongue peeking slightly!
    part(box(0.05, 0.04, 0.06), 0xe67c84, { y: -0.1, z: 0.3 }),
  ]), mat)
  headMesh.castShadow = true
  head.add(headMesh)
  root.add(head)

  // Fluffy curved wagging tail pivot
  const tail = new THREE.Group()
  tail.position.set(0, 0.52, -0.31)
  const tailMesh = new THREE.Mesh(merge([
    part(cyl(0.045, 0.06, 0.26, 7), coat, { y: 0, rx: -0.7 }),
    part(cyl(0.03, 0.048, 0.18, 7), cream, { y: 0.18, z: -0.14, rx: -0.25 }),
  ]), mat)
  tailMesh.castShadow = true
  tail.add(tailMesh)
  root.add(tail)

  // 4 independently pivoted legs with cream paws
  const legGeo = merge([
    part(box(0.09, 0.28, 0.09), coat, { y: -0.28 }),
    part(box(0.095, 0.06, 0.12), cream, { y: -0.34, z: 0.02 }),
  ])
  const legPos = [[-0.11, 0.34, 0.23], [0.11, 0.34, 0.23], [-0.11, 0.34, -0.23], [0.11, 0.34, -0.23]]
  const legs = legPos.map(([lx, ly, lz]) => {
    const m = new THREE.Mesh(legGeo, mat)
    m.position.set(lx, ly, lz)
    m.castShadow = true
    root.add(m)
    return m
  })

  return {
    root, head, tail, legs,
    pose(st) {
      root.position.set(st.x, st.y, st.z)
      root.rotation.y = st.yaw
      head.rotation.x = st.headPitch
      head.rotation.y = st.headYaw
      tail.rotation.z = Math.sin(st.tailPhase) * (st.mode === 'run' || st.mode === 'glance' ? 0.58 : 0.36)
      const amp = Math.min(1, st.speed / 2.2) * (st.mode === 'run' ? 0.72 : 0.48)
      const a = Math.sin(st.phase) * amp
      const b = Math.sin(st.phase + (st.mode === 'run' ? 0.6 : Math.PI)) * amp
      legs[0].rotation.x = a
      legs[1].rotation.x = st.mode === 'run' ? b : -a
      legs[2].rotation.x = st.mode === 'run' ? -a : -a
      legs[3].rotation.x = st.mode === 'run' ? -b : a
    },
  }
}

// Finnish-Swedish pennant (finlandssvensk vimpel) texture from cinematics/trailer/art/kit.js:
// red (#d21034) with a yellow (#ffcc00) horizontal stripe along it and cross stripe near the hoist.
function makeVimpelTexture() {
  const cv = document.createElement('canvas')
  cv.width = 1024; cv.height = 96
  const g = cv.getContext('2d')
  g.fillStyle = '#d21034'
  g.fillRect(0, 0, cv.width, cv.height)
  g.fillStyle = '#ffcc00'
  g.fillRect(0, cv.height / 3, cv.width, cv.height / 3)
  g.fillRect(cv.width * 0.067, 0, cv.width * 0.033, cv.height)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// White tapered flagpole with golden brass knob, halyard rope, stone base, and real-time wind-waving vimpel!
function buildVimpelFlagpole(x, z, h = 9.5) {
  const root = new THREE.Group()
  root.position.set(x, 0, z)
  // Orient into a breezy SW/W wind so the pennant streams cleanly across the sunlit backyard view
  root.rotation.y = 0.55

  const poleParts = [
    part(cyl(0.24, 0.3, 0.24, 10), PLINTH, { y: 0 }),
    part(cyl(0.052, 0.095, h, 14), 0xe9e7df, { y: 0.12 }),
    part(ball(0.12, 1), 0xdcb65c, { y: h + 0.16 }),
    // Cleat & halyard rope down the pole
    part(box(0.04, 0.14, 0.06), 0x8d9398, { x: 0.1, y: 1.45, z: 0 }),
    part(cyl(0.008, 0.008, h - 1.5, 5), 0xf0ece0, { x: 0.1, y: 1.45, z: 0 }),
  ]
  const poleMesh = new THREE.Mesh(merge(poleParts), standardMat({ vertexColors: true, roughness: 0.45, metalness: 0.12 }))
  poleMesh.castShadow = true; poleMesh.receiveShadow = true
  root.add(poleMesh)

  // Flowing Finnish-Swedish vimpel ribbon (half the pole long, tapering cleanly toward the tail)
  const L = h * 0.48, W = L / 9.5, N = 40
  const clothGeo = new THREE.PlaneGeometry(1, 1, N, 2)
  const clothTex = makeVimpelTexture()
  const clothMat = standardMat({ map: clothTex, roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide })
  const cloth = new THREE.Mesh(clothGeo, clothMat)
  cloth.position.set(0.07, h - 0.08, 0)
  cloth.castShadow = true
  cloth.frustumCulled = false
  root.add(cloth)

  const at = clothGeo.attributes.position
  function wave(t) {
    let px = 0, py = -W / 2
    const gust = 0.55 + 0.45 * Math.sin(t * 0.85 + 0.7) + 0.2 * Math.sin(t * 2.1)
    for (let i = 0; i <= N; i++) {
      const k = i / N
      // Breezy lift with lively rippling waves travelling from hoist to tip!
      const droop = -(0.62 - 0.34 * gust) * Math.min(1, k * 4.5)
      const tailLift = (0.14 + 0.24 * gust) * k * k
      const ripple = (0.14 + 0.12 * gust) * Math.sin(k * 9.5 - t * 4.4) * k
      const a = droop + tailLift + ripple
      if (i) {
        px += (L / N) * Math.cos(a)
        py += (L / N) * Math.sin(a)
      }
      const wide = (W / 2) * (1 - 0.68 * k)
      const flutterZ = (0.18 + 0.14 * gust) * L * 0.42 * Math.sin(k * 10.5 - t * 5.1) * Math.pow(k, 0.85)
      for (let j = 0; j < 3; j++) {
        at.setXYZ(j * (N + 1) + i, px - (1 - j) * wide * Math.sin(a), py + (1 - j) * wide * Math.cos(a), flutterZ)
      }
    }
    at.needsUpdate = true
    clothGeo.computeVertexNormals()
  }
  wave(0)

  return {
    root,
    wave,
    dispose() { clothGeo.dispose(); clothTex.dispose(); clothMat.dispose() },
  }
}

// Delicate fluttering garden butterflies by day, softly glowing fireflies at dusk/night!
function buildGardenButterflies() {
  const group = new THREE.Group()
  const wingGeo = new THREE.CircleGeometry(.05, 7).scale(1, .74, 1)
  const items = []
  const spots = [[-2.0, -12.4, 0xffe066], [1.8, -14.1, 0xf8f4e8], [-5.2, -10.5, 0xffc66e], [4.5, -10.2, 0xffe478], [-0.4, -14.5, 0xf4eee0]]
  for (let i = 0; i < spots.length; i++) {
    const [cx, cz, col] = spots[i]
    const b = new THREE.Group()
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    const left = new THREE.Mesh(wingGeo, mat)
    const right = new THREE.Mesh(wingGeo, mat)
    left.position.x = -0.055; right.position.x = 0.055
    b.add(left, right)
    group.add(b)
    items.push({ b, left, right, mat, cx, cz, phase: i * 1.37, baseCol: col })
  }
  return {
    group,
    update(clock, night, winter) {
      const show = winter < 0.45
      group.visible = show
      if (!show) return
      for (const it of items) {
        const t = clock * 0.75 + it.phase
        const x = it.cx + Math.sin(t * 1.1) * 1.8 + Math.cos(t * 0.45) * 0.7
        const z = it.cz + Math.cos(t * 0.95) * 1.5
        const y = 0.95 + Math.sin(t * 2.4) * 0.32 + (night > 0.4 ? 0.35 : 0)
        it.b.position.set(x, y, z)
        it.b.rotation.y = Math.atan2(Math.cos(t * 1.1) * 1.8, -Math.sin(t * 0.95) * 1.5)
        const flap = Math.sin(clock * (night > 0.4 ? 6 : 18) + it.phase) * 0.85
        it.left.rotation.y = flap
        it.right.rotation.y = -flap
        it.mat.color.setHex(night > 0.45 ? 0xdcff78 : it.baseCol)
      }
    },
    dispose() {
      wingGeo.dispose()
      for (const it of items) it.mat.dispose()
    },
  }
}

// Build complete backyard, separate open garage, greenhouse, interactive swing, vimpel flagpole, garden, surround & dog
export function buildHomeBackyard(winterK = 0, reduce = false) {
  const { fence, garage, beds, trees, backDeck } = HOME_LAYOUT
  const parts = []
  const glassParts = []
  const metalParts = []
  const glowParts = []
  const disposables = []

  // 1. Textured lawn ground + gravel front driveway + Tjusterbyvägen road strip beyond front gate
  const ground = buildYardGround(winterK)
  disposables.push(ground.geo, ground.tex, ground.mat)

  // Gravel front driveway pad connecting front gate & open garage out toward Tjusterbyvägen
  parts.push(part(box(15.5, 0.035, 9.2), 0xb7a78a, { x: 4.2, y: -0.01, z: 11.4 }))
  // Asphalt Tjusterbyvägen road strip in the foreground beyond the driveway (for authentic immersion!)
  parts.push(part(box(90, 0.04, 7.2), 0x45484c, { x: 0, y: -0.015, z: 19.8 }))
  for (let rx = -38; rx <= 38; rx += 5.5) {
    parts.push(part(box(2.6, 0.05, 0.16), 0xded39a, { x: rx, y: -0.012, z: 19.8 }))
  }

  // 2. Wooden perimeter fence enclosing the big backyard & sides + welcoming arched front gate & mailbox
  addDetailedFence(parts, fence.x0, fence.z0, fence.x1, fence.z0) // back fence
  addDetailedFence(parts, fence.x0, fence.z0, fence.x0, fence.z1) // left fence
  addDetailedFence(parts, fence.x1, fence.z0, fence.x1, garage.z0) // right fence up to garage
  addDetailedFence(parts, fence.x0, fence.z1, fence.gateX0, fence.z1) // front-left fence
  addDetailedFence(parts, fence.gateX1, fence.z1, fence.driveX0, fence.z1) // front-middle fence
  // Welcoming timber gate arch & open gate wing at x∈[gateX0, gateX1], z = fence.z1
  for (const gx of [fence.gateX0, fence.gateX1]) {
    parts.push(part(box(0.2, 2.38, 0.2), WOOD_DARK, { x: gx, y: 0, z: fence.z1 }))
  }
  parts.push(part(box(fence.gateX1 - fence.gateX0 + 0.5, 0.15, 0.24), WOOD_DARK, {
    x: (fence.gateX0 + fence.gateX1) / 2, y: 2.35, z: fence.z1,
  }))
  // Climbing ivy & pink roses twining up the front gate arch
  for (const gx of [fence.gateX0, fence.gateX1]) {
    for (let k = 0; k < 5; k++) {
      parts.push(part(ball(0.18, 0), k % 2 ? LEAF_B : LEAF_A, { x: gx + (gx < -1.5 ? -0.1 : 0.1), y: 0.7 + k * 0.36, z: fence.z1 }))
      if (k > 1) parts.push(part(ball(0.065, 0), FLOWER_PINK, { x: gx + (gx < -1.5 ? -0.18 : 0.18), y: 0.78 + k * 0.34, z: fence.z1 + 0.12 }))
    }
  }
  // Classic Finnish forest-green mailbox beside the front gate
  parts.push(part(box(0.1, 1.12, 0.1), WOOD_DARK, { x: fence.gateX0 - 0.5, y: 0, z: fence.z1 + 0.45 }))
  parts.push(part(box(0.28, 0.34, 0.18), 0x2b4a3d, { x: fence.gateX0 - 0.5, y: 1.05, z: fence.z1 + 0.5 }))

  // 3. Separate Always-Open Garage & Walk-in Greenhouse
  addDetailedOpenGarage(parts, metalParts, glowParts)
  addDetailedGreenhouse(parts, glassParts, metalParts)

  const crops = [], foliage = [], fruit = [], blossom = [], litter = []
  // 4. Homegrown Raised Vegetable Garden Beds, Berry Bushes, Apple Trees & Cozy Backyard Details!
  for (let b = 0; b < beds.length; b++) {
    const bd = beds[b]
    parts.push(part(box(bd.w, 0.38, bd.d), WOOD_WARM, { x: bd.x, y: 0, z: bd.z }))
    parts.push(part(box(bd.w - 0.14, 0.08, bd.d - 0.14), SOIL, { x: bd.x, y: 0.34, z: bd.z }))
    // Wooden row marker stake
    parts.push(part(box(0.03, 0.24, 0.09), WOOD_LIGHT, { x: bd.x - bd.w / 2 + 0.2, y: 0.38, z: bd.z + bd.d / 2 - 0.18 }))
    const cols = 5
    for (let i = 0; i < cols; i++) {
      const px = bd.x - bd.w / 2 + 0.32 + i * (bd.w - 0.64) / (cols - 1)
      for (const dz of [-0.26, 0.26]) {
        if (b === 0) {
          // Lush frilly lettuce & kale heads
          crops.push(part(ball(0.18, 1), i % 2 ? LEAF_B : LEAF_A, { x: px, y: 0.48, z: bd.z + dz, sy: 0.72 }))
        } else if (b === 1) {
          // Strawberry plants with bright red strawberries & golden marigolds!
          crops.push(part(ball(0.16, 0), LEAF_A, { x: px, y: 0.46, z: bd.z + dz, sy: 0.65 }))
          crops.push(part(ball(0.05, 0), dz > 0 ? BERRY_RED : FLOWER_GOLD, { x: px + 0.07, y: 0.56, z: bd.z + dz + 0.06 }))
        } else {
          // Feathery carrot tops & blooming herbs
          for (let k = -2; k <= 2; k++) crops.push(part(ball(.062, 0), k % 2 ? LEAF_B : LEAF_DARK,
            { x: px + k * .044, y: .53, z: bd.z + dz, sy: 2.45, sz: .5, rz: -k * .32, ry: k * .34 }))
          if (i % 2) crops.push(part(ball(0.055, 0), FLOWER_GOLD, { x: px, y: 0.66, z: bd.z + dz }))
        }
      }
    }
  }

  // Lush berry bushes (redcurrants & raspberries) & wildflower patches lining the fence
  const bushes = [
    [-11.8, -10.2], [-11.8, -6.2], [-11.8, -2.8], [-11.8, 1.5], [-11.8, 6.2],
    [-4.8, -16.1], [-1.2, -16.1], [2.8, -16.1], [7.2, -16.1], [11.6, -15.6], [11.8, -11.4], [11.8, -4.4],
  ]
  for (let i = 0; i < bushes.length; i++) {
    const [bx, bz] = bushes[i]
    foliage.push(part(ball(0.68, 1), i % 2 ? LEAF_DARK : LEAF_A, { x: bx, y: 0.54, z: bz, sy: 0.8 }))
    foliage.push(part(ball(0.45, 1), LEAF_B, { x: bx + 0.28, y: 0.44, z: bz + 0.22, sy: 0.8 }))
    for (let k = 0; k < 3; k++) {
      foliage.push(part(ball(0.06, 0), i % 3 === 0 ? FLOWER_PINK : BERRY_RED, {
        x: bx - 0.22 + k * 0.22, y: 0.72 + (k % 2) * 0.14, z: bz + 0.34,
      }))
    }
  }

  // Two cozy backyard apple trees with gnarled trunks, lush dappled canopies & red apples!
  for (const t of trees) {
    parts.push(part(cyl(0.18, 0.28, 2.2 * t.s, 9), 0x5c402c, { x: t.x, y: 0, z: t.z }))
    parts.push(part(cyl(0.09, 0.14, 1.2 * t.s, 7), 0x5c402c, { x: t.x + 0.4 * t.s, y: 1.7 * t.s, z: t.z, rz: -0.6 }))
    parts.push(part(cyl(0.08, 0.13, 1.1 * t.s, 7), 0x5c402c, { x: t.x - 0.35 * t.s, y: 1.8 * t.s, z: t.z + 0.2 * t.s, rz: 0.55 }))
    foliage.push(part(ball(1.85 * t.s, 1), LEAF_A, { x: t.x, y: 3.1 * t.s, z: t.z, sy: 0.76 }))
    foliage.push(part(ball(1.35 * t.s, 1), LEAF_B, { x: t.x + 0.85 * t.s, y: 2.75 * t.s, z: t.z - 0.45 * t.s, sy: 0.75 }))
    foliage.push(part(ball(1.25 * t.s, 1), LEAF_DARK, { x: t.x - 0.75 * t.s, y: 2.8 * t.s, z: t.z + 0.55 * t.s, sy: 0.78 }))
    for (const [ax, ay, az] of [[-0.8, 2.6, 1.0], [0.9, 2.8, 0.7], [0.1, 2.4, -1.2], [-0.4, 3.2, -0.7], [1.1, 2.5, -0.4]]) {
      fruit.push(part(ball(0.095, 0), BERRY_RED, { x: t.x + ax * t.s, y: ay * t.s, z: t.z + az * t.s }))
    }
  }

  // Curving slate stepping stones connecting back patio, greenhouse, garden beds & swing, plus front gate walkway
  const stones = [
    [0, -9.2], [-0.8, -10.1], [-1.9, -10.8], [-3.4, -11.4], [-4.8, -12.2], [-5.8, -13.0],
    [1.2, -9.8], [2.6, -10.6], [4.0, -11.4], [5.1, -12.0],
    [-1.5, 8.4], [-1.5, 9.1], [-1.5, 9.9], [-1.5, 10.6],
  ]
  for (const [sx, sz] of stones) {
    parts.push(part(cyl(0.42, 0.46, 0.055, 8), 0x8d8b84, { x: sx, y: 0, z: sz, sx: 1.15 }))
  }

  // Cozy back patio coffee table with 2 warm coffee mugs + terracotta flowerpots + rain barrel + compost bin
  const deckY = backDeck.y
  parts.push(part(cyl(0.42, 0.42, 0.05, 14), WOOD_LIGHT, { x: -3.1, y: deckY + 0.62, z: -7.05 }))
  parts.push(part(cyl(0.05, 0.06, 0.62, 8), WOOD_DARK, { x: -3.1, y: deckY, z: -7.05 }))
  parts.push(part(cyl(0.045, 0.04, 0.09, 9), 0xf4f2ec, { x: -3.22, y: deckY + 0.67, z: -7.0 }))
  parts.push(part(cyl(0.045, 0.04, 0.09, 9), CUSHION_TERRA, { x: -2.96, y: deckY + 0.67, z: -7.12 }))
  // Two wooden patio chairs by the back patio table
  for (const [cx, ry] of [[-3.85, 1.3], [-2.35, -1.4]]) {
    parts.push(part(box(0.48, 0.06, 0.48), WOOD_WARM, { x: cx, y: deckY + 0.44, z: -7.05, ry }))
    parts.push(part(box(0.48, 0.44, 0.06), WOOD_WARM, { x: cx + (cx < -3 ? -0.22 : 0.22), y: deckY + 0.48, z: -7.05, ry }))
    for (const dx of [-0.18, 0.18]) for (const dz of [-0.18, 0.18]) {
      parts.push(part(box(0.05, 0.44, 0.05), WOOD_DARK, { x: cx + dx, y: deckY, z: -7.05 + dz }))
    }
  }
  // Wooden rain barrel by house corner & rustic compost box by fence
  parts.push(part(cyl(0.32, 0.3, 0.85, 12), 0x6b4d34, { x: -5.25, y: 0, z: -5.4 }))
  parts.push(part(box(1.1, 0.82, 1.1), WOOD_DARK, { x: -11.9, y: 0, z: -15.8 }))

  for (const x of [-4.5, 4.5]) parts.push(part(cyl(.037, .05, 2.54), WOOD_DARK, { x, y: .22, z: -8.1 }))
  // Draped backyard patio festoon string lights (ljusslinga) glowing warmly at dusk/night!
  for (const [ax, az, bx, bz] of [[-4.5, -8.1, -9.4, -7.8], [4.5, -8.1, 6.4, -12.6], [-4.5, -8.1, 4.5, -8.1]]) {
    const bulbs = 7
    let previous = [ax, 2.73, az]
    for (let i = 1; i <= bulbs; i++) {
      const t = i / bulbs
      const lx = ax + (bx - ax) * t, lz = az + (bz - az) * t
      const sag = Math.sin(t * Math.PI) * 0.42
      const next = [lx, 2.73 - sag, lz]
      parts.push(spanPart(previous, next, .012, CHARCOAL))
      previous = next
      parts.push(part(cyl(.027, .03, .065, 6), METAL, { x: lx, y: 2.68 - sag, z: lz }))
      glowParts.push(part(ball(0.055, 0), 0xffe29c, { x: lx, y: 2.65 - sag, z: lz }))
    }
  }

  // 5. Lightweight scenic Tjusterby horizon backdrop (birches & pines outside the fence so looking out feels real!)
  let sd = 912508
  const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296 }
  for (const dx of [-1.42, 1.42]) for (let i = 0; i < 48; i++) {
    const y = rnd() * 2.1, x = (garage.x0 + garage.x1) * .5 + dx + Math.sin(y * 4) * .42 + rnd() * .55 - .275
    foliage.push(part(ball(.18, 0), i % 2 ? LEAF_B : LEAF_DARK, { x, y, z: garage.z0 - .16, sz: .55 }))
    if (i % 3 === 0) crops.push(part(ball(.09, 0), 0xcd9fbf, { x, y, z: garage.z0 - .26 }))
  }
  // Porch planters, and drifts of daisies and pink campion beneath the fence.
  for (const [x, z] of [[-3.46, 6.46], [.35, 6.38], [3.76, 6.5], [2, -7.46], [4.1, -6.5], [-4.3, -7.75]]) {
    parts.push(part(cyl(.255, .18, .38, 14), POT_TERRA, { x, y: deckY, z }))
    parts.push(part(cyl(.273, .27, .066, 14), 0xcf8058, { x, y: .556, z }))
    parts.push(part(cyl(.24, .24, .016, 14), SOIL, { x, y: .614, z }))
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, r = .09 + rnd() * .24
      const end = [x + r * Math.cos(a), .77 + rnd() * .27, z + r * Math.sin(a)]
      crops.push(spanPart([x, .61, z], end, .009, LEAF_DARK))
      crops.push(part(ball(.105, 0), i % 2 ? LEAF_A : LEAF_DARK, { x: end[0], y: end[1] - .09, z: end[2], sy: .5, rz: a }))
      crops.push(part(ball(.07, 1), i % 3 ? FLOWER_PINK : 0xfff0cf, { x: end[0], y: end[1], z: end[2] }))
    }
  }
  for (let i = 0; i < 210; i++) {
    const x = rnd() * 24 - 12, z = -16.65 + rnd() * .98, h = .18 + rnd() * .36
    crops.push(part(cyl(.008, .016, h, 4), LEAF_DARK, { x, y: 0, z }))
    crops.push(part(ball(.064, 0), i % 3 ? 0xf6eed1 : FLOWER_PINK, { x, y: h, z, sy: .54 }))
  }
  // Forked apple boughs, spring blossom clusters and a skirt of copper leaves in autumn.
  for (const { x, z, s } of trees) {
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, dx = Math.cos(a) * s, dz = Math.sin(a) * s
      const fork = [x + dx * .84, (2.18 + rnd() * .6) * s, z + dz * .84]
      parts.push(spanPart([x, 1.48 * s, z], fork, .047, WOOD_DARK))
      parts.push(spanPart(fork, [x + dx * 1.24, fork[1] + .69, z + dz * 1.24], .024, WOOD_DARK))
      for (let j = 0; j < 5; j++) {
        const r = 1.4 + rnd() * 1.52
        litter.push(part(ball(.09, 0), j % 2 ? 0xbd5721 : 0xecad34, { x: x + dx * r, z: z + dz * r, y: .006, sy: .12, sz: .5, ry: rnd() * 6 }))
        const h = rnd() * 1.8 - .9, angle = a + rnd() * .48
        const reach = 1.84 * Math.sqrt(1 - h * h)
        blossom.push(part(ball(.14, 0), j % 2 ? 0xffe6dc : 0xf6bdbb,
          { x: x + Math.cos(angle) * reach * s, y: (3.1 + h * 1.4) * s, z: z + Math.sin(angle) * reach * s }))
      }
    }
  }
  for (let i = 0; i < 44; i++) {
    const ang = (i / 44) * Math.PI * 2 + (rnd() - 0.5) * 0.12
    const rad = 24 + rnd() * 19
    const tx = Math.cos(ang) * rad, tz = Math.sin(ang) * rad - 3
    // Keep clear of the front driveway & Tjusterbyvägen road strip
    if (tz > 13 && tz < 25) continue
    const s = 0.85 + rnd() * 0.75
    if (i % 2 === 0) {
      // Finnish birch tree (white bark + airy golden-green crown)
      parts.push(part(cyl(0.14 * s, 0.22 * s, 4.2 * s, 6), 0xe6e2d8, { x: tx, y: 0, z: tz }))
      for (let j = 0; j < 8; j++) {
        const a = j * 2.4, r = s * (1.55 - j * .14)
        const x = tx + Math.sin(a) * r, z = tz + Math.cos(a) * r, y = (3.9 + j * .43) * s
        parts.push(spanPart([tx, (2.24 + j * .25) * s, tz], [x, y, z], .062 * s, 0x847971))
        parts.push(spanPart([x, y, z], [x + .42 * s, y + .81 * s, z], .032 * s, 0x695a4c))
        foliage.push(part(ball(1.34 * s, 1), j % 3 ? LEAF_B : LEAF_A, { x, y, z, sy: 1.14 }))
      }
    } else {
      // Nordic spruce
      parts.push(part(cyl(0.16 * s, 0.24 * s, 2.2 * s, 6), 0x523b2a, { x: tx, y: 0, z: tz }))
      parts.push(part(cone(2.1 * s, 5.2 * s, 7), 0x2c4f34, { x: tx, y: 1.8 * s, z: tz }))
      parts.push(part(cone(1.5 * s, 4.0 * s, 7), 0x355c3c, { x: tx, y: 4.5 * s, z: tz }))
    }
  }

  // Assemble meshes
  const group = new THREE.Group()
  group.name = 'home-backyard'
  group.add(ground.mesh, contactShadows([
    ...beds.map(b => [b.x, .002, b.z, b.w * .85, b.d * 1.17, .7]),
    ...trees.map(t => [t.x, .002, t.z, 2.4, 2.3, .56]),
    ...stones.map(([x, z]) => [x, .002, z, .74, .66, .64]),
    [0, .002, -7.7, 7, 2.25, .6], [6.4, .002, -12.8, 2.28, 1.48, .54],
    [-3.1, deckY + .005, -7.05, 1.62, .79, .55],
  ]))

  const mainMesh = new THREE.Mesh(merge(parts), standardMat({ vertexColors: true, roughness: 0.84, metalness: 0.03 }))
  mainMesh.castShadow = true; mainMesh.receiveShadow = true
  group.add(mainMesh)

  const metalMesh = new THREE.Mesh(merge(metalParts), standardMat({ vertexColors: true, roughness: 0.28, metalness: 0.75 }))
  metalMesh.castShadow = true; metalMesh.receiveShadow = true
  group.add(metalMesh)

  const glassMesh = new THREE.Mesh(merge(glassParts), standardMat({
    vertexColors: true, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide,
  }))
  group.add(glassMesh)

  const glowMat = standardMat({ vertexColors: true, roughness: 0.35, emissive: 0xffc86a, emissiveIntensity: 0.2 })
  const glowMesh = new THREE.Mesh(merge(glowParts), glowMat)
  group.add(glowMesh)

  // Interactive multi-person backyard porch swing, articulated roaming dog, Finnish-Swedish vimpel flagpole,
  // garden butterflies and fireflies
  const swing = buildInteractiveSwing()
  const dog = createHomeDog()
  const flagpole = buildVimpelFlagpole(HOME_LAYOUT.flagpole.x, HOME_LAYOUT.flagpole.z, HOME_LAYOUT.flagpole.h)
  const butterflies = buildGardenButterflies()
  group.add(swing.root, dog.root, flagpole.root, butterflies.group)

  const finish = outdoorFinish(mainMesh.material)
  const showers = reduce ? null : buildShowers()
  if (showers) group.add(showers.mesh)
  // Recolour the foliage once per season step. Keep flowers and fruit in separate batches.
  const leaves = new THREE.Mesh(merge(foliage), standardMat({ vertexColors: true, roughness: .92 }))
  leaves.castShadow = leaves.receiveShadow = true
  const accents = standardMat({ vertexColors: true, roughness: .85 })
  const vegetables = new THREE.Mesh(merge(crops), accents)
  vegetables.receiveShadow = true
  const apples = new THREE.Mesh(merge(fruit), accents)
  const flowers = new THREE.Mesh(merge(blossom), accents)
  const fallen = new THREE.Mesh(merge(litter), accents)
  group.add(leaves, vegetables, apples, flowers, fallen)
  const lawnSpring = new THREE.Color(0x94b75d), lawnAutumn = new THREE.Color(0xb3984b)
  const snowColor = new THREE.Color(0xf4f8ff), copper = new THREE.Color(0xe88724), tint = new THREE.Color()
  const colors = leaves.geometry.attributes.color, base = colors.array.slice()
  let last = -1
  function update(clock, climate) {
    const { night, winter, autumn, spring, rain, snow, wet, lamps } = climate
    finish(climate)
    showers?.update(clock, climate)
    ground.mat.color.setHex(0x72974b).lerp(lawnSpring, spring).lerp(lawnAutumn, autumn)
      .multiplyScalar(1 - wet * .34).lerp(snowColor, winter)
    ground.mat.roughness = .96 - wet * .43
    const key = Math.round(autumn * 24) + 32 * Math.round(spring * 24)
    if (key !== last) {
      last = key
      for (let i = 0; i < colors.count; i++) {
        tint.fromArray(base, 3 * i)
        const light = tint.g
        tint.lerp(lawnSpring, spring * .32).lerp(copper, autumn * .94).multiplyScalar(1 + autumn * (light * 3 - .9))
        colors.setXYZ(i, tint.r, tint.g, tint.b)
      }
      colors.needsUpdate = true
    }
    leaves.visible = winter < .6
    vegetables.visible = leaves.visible
    apples.visible = leaves.visible && spring < .5
    flowers.visible = leaves.visible && spring >= .5
    fallen.visible = autumn > .4 && winter < .4
    butterflies.group.visible = !reduce && rain + snow < .15 && winter < .45 && autumn < .5
    glowMat.emissiveIntensity = .1 + lamps * 2.1
    if (!reduce) flagpole.wave(clock)
    if (butterflies.group.visible) butterflies.update(clock, night, winter)
  }

  return {
    group,
    swing,
    dog,
    flagpole,
    update,
    dispose() {
      flagpole.dispose()
      butterflies.dispose()
      for (const d of disposables) d.dispose()
    },
  }
}
