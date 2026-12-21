// Richly decorated Scandinavian interior for the player's starting A-frame home:
// - Wide comfy king bed with the Toyota Supra oil painting (public/art/bluesupra.jpg) mounted prominently above it
// - Woven indoor hammock (hängmatta) suspended right beneath the big sunlit roof skylights
// - Open matte-sage Nordic kitchen with oak counters, appliances, shelves & cozy dining nook
// - Plush TV lounge with glowing TV screen, vinyl record player, woven rug & flickering cast-iron wood stove
// - Tiled bathroom with toilet, vanity, walk-in glass shower & authentic pale-aspen Finnish sauna (kiuas + löyly steam!)
// - Abundant indoor plants: monstera, fiddle-leaf fig, hanging macramé planters, trailing pothos, ferns & herbs.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { spanPart, contactShadows } from './finish.js'
import * as THREE from 'three/webgpu'
import { HOME_LAYOUT } from '../../world/homeplan.js'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, cone, ball } from '../../world/kit.js'

const cushion = (w, h, d) => new RoundedBoxGeometry(w, h, d, 2, .085).translate(0, h / 2, 0)

const OAK = 0xba8e5c
const OAK_DARK = 0x825a36
const WALNUT = 0x5c3c26
const SAGE = 0x738a76
const SAGE_DARK = 0x4c6252
const CREAM = 0xf4eee2
const LINEN = 0xe9e1d2
const TERRA = 0xc66947
const OCHRE = 0xd9a448
const CHARCOAL = 0x2a2d30
const CHROME = 0xcfd6da
const BRASS = 0xd4ad5a
const CERAMIC = 0xf6f6f3
const POT_TERRA = 0xb96444
const POT_CREAM = 0xe8dfd0
const BASKET = 0xc8a46e
const LEAF_DEEP = 0x2c5c34
const LEAF_MID = 0x427c44
const LEAF_BRIGHT = 0x5f9a52
const SAUNA_WOOD = 0xdcb580

// Procedural lush potted plant helper (monstera, fiddle-leaf, fern, snake plant, trailing pothos)
function addPottedPlant(parts, x, y, z, style = 'monstera', scale = 1) {
  const s = scale
  if (style === 'monstera') {
    // Woven seagrass basket & soil
    parts.push(part(cyl(0.24 * s, 0.19 * s, 0.34 * s, 12), BASKET, { x, y, z }))
    parts.push(part(cyl(0.21 * s, 0.21 * s, 0.03 * s, 10), 0x433022, { x, y: y + 0.31 * s, z }))
    // Broad sculpted radiating monstera leaves on arched stems
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996 + x * 3
      const h = (0.55 + (i % 3) * 0.22) * s
      const r = (0.28 + (i % 3) * 0.12) * s
      const lx = x + Math.cos(a) * r, lz = z + Math.sin(a) * r
      parts.push(part(cyl(0.012 * s, 0.016 * s, h, 5), LEAF_DEEP, {
        x: x + Math.cos(a) * r * 0.35, y: y + 0.28 * s, z: z + Math.sin(a) * r * 0.35,
        rx: Math.sin(a) * 0.35, rz: -Math.cos(a) * 0.35,
      }))
      parts.push(part(ball(0.17 * s, 1), i % 2 ? LEAF_DEEP : LEAF_MID, {
        x: lx, y: y + 0.24 * s + h * 0.82, z: lz, sx: 1.25, sy: 0.18, sz: 0.95, ry: -a, rz: 0.28,
      }))
    }
  } else if (style === 'fig') {
    // Tall architectural fiddle-leaf fig in cream ceramic pot
    parts.push(part(cyl(0.22 * s, 0.17 * s, 0.36 * s, 12), POT_CREAM, { x, y, z }))
    parts.push(part(cyl(0.032 * s, 0.045 * s, 1.35 * s, 7), 0x694d36, { x, y: y + 0.3 * s, z }))
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4 + z * 2
      const ly = y + (0.78 + i * 0.09) * s
      const r = (0.22 + (1 - i / 14) * 0.16) * s
      parts.push(spanPart([x, ly - .16 * s, z], [x + Math.cos(a) * r, ly, z + Math.sin(a) * r], .009 * s, LEAF_DEEP))
      parts.push(part(ball(0.15 * s, 1), i % 3 === 0 ? LEAF_BRIGHT : LEAF_MID, {
        x: x + Math.cos(a) * r, y: ly, z: z + Math.sin(a) * r, sx: 1.2, sy: 0.2, sz: 0.85, ry: -a, rz: 0.35,
      }))
    }
  } else if (style === 'snake') {
    // Upright architectural snake plant in terracotta pot
    parts.push(part(cyl(0.17 * s, 0.13 * s, 0.26 * s, 10), POT_TERRA, { x, y, z }))
    for (let i = 0; i < 8; i++) {
      const a = i * 0.82
      const h = (0.48 + (i % 3) * 0.14) * s
      parts.push(part(box(0.07 * s, h, 0.016 * s), i % 2 ? LEAF_MID : LEAF_BRIGHT, {
        x: x + Math.cos(a) * 0.06 * s, y: y + 0.24 * s, z: z + Math.sin(a) * 0.06 * s,
        ry: a, rx: 0.12,
      }))
    }
  } else if (style === 'hanging') {
    // Hanging macramé planter suspended by cords with trailing ivy vines
    const hook = [x, y + .56 * s, z]
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3
      parts.push(spanPart([x + Math.cos(a) * .15 * s, y + .12 * s, z + Math.sin(a) * .15 * s], hook, .008, LINEN))
    }
    parts.push(spanPart(hook, [Math.sign(x) * 1.65, 4.52, z], .008, LINEN))
    parts.push(part(cyl(0.16 * s, 0.11 * s, 0.18 * s, 10), POT_CREAM, { x, y, z }))
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9
      const drop = (0.35 + (i % 3) * 0.22) * s
      parts.push(spanPart([x + Math.cos(a) * .14 * s, y + .15 * s, z + Math.sin(a) * .14 * s],
        [x + Math.cos(a) * .22 * s, y + .15 * s - drop, z + Math.sin(a) * .22 * s], .007, LEAF_DEEP))
      for (let k = 0; k < 8; k++) {
        const t = k / 7
        parts.push(part(ball(0.055 * s, 0), k % 2 ? LEAF_BRIGHT : LEAF_MID, {
          x: x + Math.cos(a) * (0.14 + t * 0.08) * s, y: y + 0.15 * s - t * drop, z: z + Math.sin(a) * (0.14 + t * 0.08) * s,
          sy: .62, sx: 1.3, rz: a + t,
        }))
      }
    }
  } else {
    // Small tabletop fern / herb pot
    parts.push(part(cyl(0.12 * s, 0.09 * s, 0.14 * s, 10), POT_TERRA, { x, y, z }))
    for (let i = 0; i < 7; i++) {
      const a = i * 0.92
      parts.push(part(ball(0.09 * s, 0), i % 2 ? LEAF_BRIGHT : LEAF_MID, {
        x: x + Math.cos(a) * 0.09 * s, y: y + 0.19 * s + (i % 2) * 0.04 * s, z: z + Math.sin(a) * 0.09 * s,
        sx: 1.2, sy: 0.35, sz: 0.8, ry: -a,
      }))
    }
  }
}

// Create a crisp procedural canvas texture for the TV screen (cozy twilight view of Borgå river & wooden houses)
function makeTvTexture() {
  const cv = document.createElement('canvas')
  cv.width = 256; cv.height = 144
  const c = cv.getContext('2d')
  const sky = c.createLinearGradient(0, 0, 0, 96)
  sky.addColorStop(0, '#1e3554')
  sky.addColorStop(0.55, '#5b728e')
  sky.addColorStop(1, '#e8a86b')
  c.fillStyle = sky; c.fillRect(0, 0, 256, 96)
  // Soft sunset disc
  c.fillStyle = '#ffe6a8'
  c.beginPath(); c.arc(178, 66, 13, 0, Math.PI * 2); c.fill()
  // Distant forest silhouette
  c.fillStyle = '#243a31'
  c.beginPath(); c.moveTo(0, 92)
  for (let x = 0; x <= 256; x += 12) c.lineTo(x, 76 + Math.sin(x * 0.09) * 6 - (x % 24 === 0 ? 7 : 0))
  c.lineTo(256, 96); c.lineTo(0, 96); c.fill()
  // Borgå red shore storehouses
  const colors = ['#8c2a20', '#a33b2e', '#7c261d', '#983526']
  for (let i = 0; i < 4; i++) {
    c.fillStyle = colors[i]
    c.fillRect(28 + i * 32, 68 - (i % 2) * 5, 28, 28 + (i % 2) * 5)
    c.fillStyle = '#2d3033'
    c.beginPath(); c.moveTo(26 + i * 32, 68 - (i % 2) * 5); c.lineTo(42 + i * 32, 56 - (i % 2) * 5); c.lineTo(58 + i * 32, 68 - (i % 2) * 5); c.fill()
    c.fillStyle = '#ffd98a'
    c.fillRect(36 + i * 32, 76, 6, 7)
  }
  // Shimmering river reflection
  const water = c.createLinearGradient(0, 96, 0, 144)
  water.addColorStop(0, '#465e78'); water.addColorStop(1, '#1d2d40')
  c.fillStyle = water; c.fillRect(0, 96, 256, 48)
  c.fillStyle = 'rgba(255, 214, 138, 0.55)'
  for (let y = 100; y < 140; y += 5) c.fillRect(156 + Math.sin(y) * 8, y, 36 - (y - 96) * 0.4, 2.5)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// Build the indoor woven hammock (hängmatta) suspended right under the big skylights (returned as pivot to sway!)
function buildHammock() {
  const { x, z, ry, pivotY } = HOME_LAYOUT.hammock
  const root = new THREE.Group()
  root.position.set(x, pivotY, z)
  root.rotation.y = ry

  // Sturdy vertical oak support posts on each end (floorY = 0.22 -> post base at y = 0.22 - pivotY)
  const postParts = []
  const span = 1.62
  // Tie the dining end back to the collar beam at z = -.05, clear of the table.
  const beamX = -1.72 - x, beamZ = -.05 - z
  postParts.push(spanPart([-span, 0, 0], [beamX * Math.cos(ry) - beamZ * Math.sin(ry), 4.62 - pivotY, beamX * Math.sin(ry) + beamZ * Math.cos(ry)], .023, LINEN))
  postParts.push(part(cyl(0.065, 0.075, pivotY - 0.16, 10), OAK_DARK, { x: span, y: 0.22 - pivotY, z: 0 }))
  postParts.push(part(cyl(0.025, 0.025, 0.08, 8), BRASS, { x: span - .06, y: -0.04, z: 0, rz: Math.PI / 2 }))
  const posts = new THREE.Mesh(merge(postParts), standardMat({ vertexColors: true, roughness: 0.75 }))
  posts.castShadow = true; posts.receiveShadow = true
  root.add(posts)

  // Swinging hammock body pivot
  const swing = new THREE.Group()
  const hParts = []
  // Suspension ropes converging to wooden spreader bars
  const barX = 1.02, barY = -0.78
  for (const s of [-1, 1]) {
    for (const dz of [-0.34, 0, 0.34]) {
      hParts.push(spanPart([s * barX, barY, dz], [s * span, 0, 0], .012, LINEN))
    }
    hParts.push(spanPart([s * barX, barY, -.44], [s * barX, barY, .44], .026, OAK))
  }
  // Loft each stripe between two shared cross sections. The sides curl up at the
  // centre and flatten against the wooden spreaders.
  const fabric = new THREE.PlaneGeometry(2, 2, 32, 16)
  const pos = fabric.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i), v = pos.getY(i), slack = 1 - t * t
    pos.setXYZ(i, t * barX, barY - slack * (.56 - .19 * v ** 4) + .008 * Math.cos(v * 16) * slack,
      -v * (.42 + .12 * slack))
  }
  fabric.computeVertexNormals()
  const cloth = part(fabric, CREAM)
  const colors = cloth.attributes.color, tint = new THREE.Color()
  for (let i = 0; i < colors.count; i += 6) {
    const stripe = i / 6 % 32
    tint.setHex(stripe % 8 < 2 ? TERRA : stripe % 8 === 4 ? SAGE : CREAM)
    for (let j = i; j < i + 6; j++) colors.setXYZ(j, tint.r, tint.g, tint.b)
  }
  hParts.push(cloth)
  // Cozy striped bolster pillow & draped plaid throw inside the hammock
  hParts.push(part(cyl(0.13, 0.13, 0.54, 10), TERRA, { x: -0.62, y: barY - 0.24, z: -.27, rx: Math.PI / 2 }))
  hParts.push(part(box(0.55, 0.045, 0.72), OCHRE, { x: 0.35, y: barY - 0.44, z: 0.04, rz: 0.18 }))

  const mesh = new THREE.Mesh(merge(hParts), standardMat({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide }))
  mesh.castShadow = true; mesh.receiveShadow = true
  swing.add(mesh)
  root.add(swing)
  return { root, swing }
}

// Build the complete interior furnishings, Toyota Supra oil painting above bed, hammock, sauna steam, & plants
export function buildHomeInterior() {
  const { floorY } = HOME_LAYOUT.house
  const { bed, painting, sauna } = HOME_LAYOUT
  const parts = []
  const metalParts = []
  const glassParts = []
  const glowParts = []
  const fireParts = []
  const disposables = []

  // ==================== 1. WIDE COMFY KING BED & SUPRA OIL PAINTING (Back-Right) ====================
  const bx = bed.x, bz = bed.z
  // Fluffy sheepskin rug beside bed
  parts.push(part(cyl(0.82, 0.88, 0.03, 14), 0xf4efe6, { x: bx - 1.35, y: floorY, z: bz + 0.3, sx: 0.75, sz: 1.2 }))
  // Solid oak platform frame & tall slatted headboard
  parts.push(part(box(bed.w + 0.14, 0.28, bed.d + 0.12), OAK, { x: bx, y: floorY + 0.12, z: bz }))
  for (const lx of [-bed.w / 2 + 0.06, bed.w / 2 - 0.06]) for (const lz of [-bed.d / 2 + 0.06, bed.d / 2 - 0.06]) {
    parts.push(part(cyl(0.045, 0.035, 0.14, 8), OAK_DARK, { x: bx + lx, y: floorY, z: bz + lz }))
  }
  // Slatted oak headboard
  parts.push(part(box(bed.w + 0.18, 0.09, 0.08), OAK, { x: bx, y: floorY + 1.15, z: bz - bed.d / 2 - 0.02 }))
  for (let hx = -bed.w / 2; hx <= bed.w / 2 + 0.01; hx += 0.14) {
    parts.push(part(box(0.08, 0.84, 0.045), OAK, { x: bx + hx, y: floorY + 0.32, z: bz - bed.d / 2 - 0.02 }))
  }
  // Thick comfy mattress & plush puffed white linen duvet
  parts.push(part(cushion(bed.w - 0.04, 0.26, bed.d - 0.06), 0xf7f4ee, { x: bx, y: floorY + 0.36, z: bz }))
  parts.push(part(cushion(bed.w + 0.06, 0.16, bed.d * 0.72), CREAM, { x: bx, y: floorY + 0.56, z: bz + 0.24 }))
  // Folded cozy waffle throw blanket across the foot of the bed
  parts.push(part(cushion(bed.w + 0.1, 0.09, 0.68), TERRA, { x: bx, y: floorY + 0.67, z: bz + 0.72 }))
  // 4 layered plush pillows + sage accent cushion
  for (const px of [-0.52, 0.52]) {
    parts.push(part(cushion(0.76, 0.26, 0.34), 0xfaf8f4, { x: bx + px, y: floorY + 0.66, z: bz - 0.84, rx: 0.24 }))
    parts.push(part(cushion(0.64, 0.22, 0.28), LINEN, { x: bx + px * 0.92, y: floorY + 0.64, z: bz - 0.58, rx: 0.32 }))
  }
  parts.push(part(cushion(0.46, 0.22, 0.2), SAGE, { x: bx, y: floorY + 0.66, z: bz - 0.42, rx: 0.36 }))

  // Two matching oak nightstands + glowing ceramic bedside lamps + books
  for (const side of [-1, 1]) {
    const nx = bx + side * (bed.w / 2 + 0.38), nz = bz - 0.78
    parts.push(part(box(0.48, 0.52, 0.44), OAK, { x: nx, y: floorY, z: nz }))
    parts.push(part(box(0.42, 0.18, 0.03), OAK_DARK, { x: nx, y: floorY + 0.28, z: nz + 0.22 }))
    metalParts.push(part(box(0.08, 0.025, 0.03), BRASS, { x: nx, y: floorY + 0.36, z: nz + 0.24 }))
    // Ceramic bedside lamp
    parts.push(part(cyl(0.06, 0.085, 0.18, 10), side < 0 ? POT_CREAM : SAGE, { x: nx, y: floorY + 0.52, z: nz - 0.04 }))
    glowParts.push(part(cyl(0.11, 0.15, 0.19, 12), 0xfff0cc, { x: nx, y: floorY + 0.68, z: nz - 0.04 }))
    // Bedside book / alarm clock
    parts.push(part(box(0.18, 0.04, 0.24), side < 0 ? 0x3b5870 : 0x8c3b2e, { x: nx - side * 0.1, y: floorY + 0.52, z: nz + 0.1, ry: 0.2 }))
  }
  // Low oak bedroom dresser along right knee-wall
  parts.push(part(box(0.54, 0.78, 1.38), OAK, { x: 4.28, y: floorY, z: -2.25 }))
  for (const dz of [-0.34, 0.34]) {
    for (const dy of [0.16, 0.46]) {
      metalParts.push(part(box(0.03, 0.025, 0.16), BRASS, { x: 4.0, y: floorY + dy + 0.1, z: -2.25 + dz }))
    }
  }

  // ---- THE TOYOTA SUPRA OIL PAINTING mounted prominently above the wide bed! ----
  const px = painting.x, py = painting.y, pz = painting.z, pw = painting.w, ph = painting.h
  // Ornate multi-step beveled walnut & brushed-gold museum gallery frame
  parts.push(part(box(pw + 0.18, ph + 0.18, 0.05), WALNUT, { x: px, y: py - ph / 2 - 0.09, z: pz - 0.03 }))
  metalParts.push(part(box(pw + 0.08, 0.04, 0.055), BRASS, { x: px, y: py - ph / 2 - 0.04, z: pz - 0.015 }))
  metalParts.push(part(box(pw + 0.08, 0.04, 0.055), BRASS, { x: px, y: py + ph / 2, z: pz - 0.015 }))
  metalParts.push(part(box(0.04, ph + 0.08, 0.055), BRASS, { x: px - pw / 2 - 0.02, y: py - ph / 2 - 0.04, z: pz - 0.015 }))
  metalParts.push(part(box(0.04, ph + 0.08, 0.055), BRASS, { x: px + pw / 2 + 0.02, y: py - ph / 2 - 0.04, z: pz - 0.015 }))
  // Brass gallery picture-light bar directly above the Supra painting
  metalParts.push(part(cyl(0.024, 0.024, 0.72, 10), BRASS, { x: px, y: py + ph / 2 + 0.19, z: pz + 0.22, rz: Math.PI / 2 }))
  for (const sx of [-0.22, 0.22]) {
    metalParts.push(part(box(0.025, 0.025, 0.26), BRASS, { x: px + sx, y: py + ph / 2 + 0.18, z: pz + 0.1 }))
  }
  glowParts.push(part(box(0.62, 0.022, 0.035), 0xffe9b5, { x: px, y: py + ph / 2 + 0.165, z: pz + 0.22 }))

  // Canvas mesh with bluesupra.jpg oil painting texture (lazy-loaded in browsers; headless-safe fallback for tests)
  const supraGeo = new THREE.PlaneGeometry(pw, ph)
  const supraTex = typeof document !== 'undefined' && typeof document.createElementNS === 'function'
    ? new THREE.TextureLoader().load((import.meta.env?.BASE_URL ?? '/') + 'art/bluesupra.jpg')
    : new THREE.Texture()
  supraTex.colorSpace = THREE.SRGBColorSpace
  supraTex.anisotropy = 4
  const supraMat = standardMat({ map: supraTex, roughness: 0.42, metalness: 0.04 })
  const supraPainting = new THREE.Mesh(supraGeo, supraMat)
  supraPainting.position.set(px, py, pz + 0.018)
  disposables.push(supraGeo, supraTex, supraMat)

  // ==================== 2. COZY TV LOUNGE, WOOD STOVE & ENTRY NOOK ====================
  // Procedural woven geometric Nordic wool rug under lounge (crisp weave texture + stitched fringe!)
  const rugTex = makeNordicRugTexture()
  const rugGeo = new THREE.PlaneGeometry(3.15, 2.75).rotateX(-Math.PI / 2)
  const rugMat = standardMat({ map: rugTex, roughness: 0.94, metalness: 0 })
  const rugMesh = new THREE.Mesh(rugGeo, rugMat)
  rugMesh.position.set(2.35, floorY + 0.014, 3.25)
  rugMesh.receiveShadow = true
  disposables.push(rugGeo, rugTex, rugMat)
  // Soft rug fringe tassels along the ends
  for (let rz = 1.98; rz <= 4.52; rz += 0.16) {
    parts.push(part(box(0.14, 0.012, 0.03), CREAM, { x: 0.72, y: floorY + 0.005, z: rz }))
    parts.push(part(box(0.14, 0.012, 0.03), CREAM, { x: 3.98, y: floorY + 0.005, z: rz }))
  }
  // Standing brass & warm-linen arc floor lamp beside the sofa corner
  metalParts.push(part(cyl(0.16, 0.18, 0.035, 14), BRASS, { x: 1.05, y: floorY, z: 4.72 }))
  metalParts.push(part(cyl(0.016, 0.018, 1.55, 8), BRASS, { x: 1.05, y: floorY + 0.03, z: 4.72 }))
  glowParts.push(part(cyl(0.14, 0.22, 0.28, 14), 0xfff0cc, { x: 1.05, y: floorY + 1.52, z: 4.72 }))
  // Nordic wall bookshelf beside the dining/foyer wall with colourful books & brass clock above
  parts.push(part(box(0.24, 0.035, 1.35), OAK, { x: -4.42, y: floorY + 1.46, z: 3.85 }))
  const bkCols = [TERRA, 0x3b5c72, OCHRE, SAGE_DARK, 0x8a4236, CREAM, 0x4c6b58]
  for (let i = 0; i < 7; i++) {
    parts.push(part(box(0.18, 0.24 + (i % 3) * 0.04, 0.055), bkCols[i], { x: -4.4, y: floorY + 1.5, z: 3.35 + i * 0.075 }))
  }
  // Minimalist oak & brass wall clock on the bathroom outer wall facing the living room
  parts.push(part(cyl(0.2, 0.2, 0.035, 18), OAK_DARK, { x: -1.32, y: floorY + 1.85, z: -3.25, rz: Math.PI / 2 }))
  parts.push(part(cyl(0.175, 0.175, 0.02, 18), CREAM, { x: -1.3, y: floorY + 1.85, z: -3.25, rz: Math.PI / 2 }))
  metalParts.push(part(box(0.015, 0.11, 0.018), CHARCOAL, { x: -1.28, y: floorY + 1.85, z: -3.25, rx: 0.45 }))
  metalParts.push(part(box(0.015, 0.08, 0.018), CHARCOAL, { x: -1.28, y: floorY + 1.85, z: -3.25, rx: -1.1 }))
  // Plush sage-green 3-seater sofa (facing +X toward TV)
  const sx = 1.38, sz = 3.25
  parts.push(part(cushion(0.86, 0.24, 2.28), SAGE, { x: sx, y: floorY + 0.12, z: sz }))
  for (const lx of [-0.34, 0.34]) for (const lz of [-1.02, 1.02]) {
    parts.push(part(cyl(0.032, 0.024, 0.14, 7), OAK_DARK, { x: sx + lx, y: floorY, z: sz + lz }))
  }
  // Backrest, armrests, plush seat cushions & throw pillows
  parts.push(part(cushion(0.24, 0.7, 2.28), SAGE_DARK, { x: sx - 0.32, y: floorY + 0.16, z: sz }))
  for (const az of [-1.08, 1.08]) parts.push(part(cushion(0.86, 0.44, 0.18), SAGE_DARK, { x: sx, y: floorY + 0.16, z: sz + az }))
  for (const cz of [-0.66, 0, 0.66]) {
    parts.push(part(cushion(0.68, 0.15, 0.64), 0x809984, { x: sx + 0.08, y: floorY + 0.34, z: sz + cz }))
    parts.push(part(cushion(0.18, 0.38, 0.62), 0x809984, { x: sx - 0.18, y: floorY + 0.44, z: sz + cz, rz: -0.15 }))
  }
  // Chunky knit throw blanket & colorful pillows
  parts.push(part(cushion(0.54, 0.06, 0.56), CREAM, { x: sx + 0.14, y: floorY + 0.48, z: sz + 0.82, ry: 0.12 }))
  parts.push(part(cushion(0.16, 0.32, 0.34), TERRA, { x: sx - 0.06, y: floorY + 0.48, z: sz - 0.82, ry: 0.35, rz: -0.22 }))
  parts.push(part(cushion(0.16, 0.3, 0.32), OCHRE, { x: sx - 0.06, y: floorY + 0.48, z: sz + 0.48, ry: -0.28, rz: -0.2 }))

  // Natural oak coffee table with books, coffee mug, flickering candle & succulent
  parts.push(part(box(0.68, 0.055, 1.24), OAK, { x: 2.68, y: floorY + 0.38, z: 3.25 }))
  for (const lx of [-0.26, 0.26]) for (const lz of [-0.52, 0.52]) {
    parts.push(part(cyl(0.025, 0.02, 0.39, 7), OAK_DARK, { x: 2.68 + lx, y: floorY, z: 3.25 + lz }))
  }
  parts.push(part(box(0.24, 0.04, 0.32), 0x3b5870, { x: 2.65, y: floorY + 0.435, z: 3.55, ry: 0.15 }))
  parts.push(part(box(0.22, 0.035, 0.28), CREAM, { x: 2.66, y: floorY + 0.475, z: 3.55, ry: -0.08 }))
  parts.push(part(cyl(0.045, 0.04, 0.09, 10), CERAMIC, { x: 2.55, y: floorY + 0.435, z: 2.95 })) // coffee mug
  parts.push(part(cyl(0.036, 0.036, 0.11, 9), CREAM, { x: 2.78, y: floorY + 0.435, z: 3.12 })) // candle
  fireParts.push(part(cone(0.018, 0.055, 6), 0xffb84a, { x: 2.78, y: floorY + 0.54, z: 3.12 }))

  // Walnut media console + wide flatscreen TV + speakers + vinyl turntable + record crate!
  parts.push(part(box(0.52, 0.46, 2.35), WALNUT, { x: 4.26, y: floorY + 0.12, z: 3.25 }))
  for (const lz of [-1.05, 1.05]) for (const lx of [-0.18, 0.18]) {
    parts.push(part(cyl(0.025, 0.018, 0.14, 7), OAK_DARK, { x: 4.26 + lx, y: floorY, z: 3.25 + lz }))
  }
  // Flatscreen TV stand & slim charcoal bezel (facing -X toward sofa)
  parts.push(part(box(0.2, 0.04, 0.55), CHARCOAL, { x: 4.28, y: floorY + 0.58, z: 3.25 }))
  parts.push(part(box(0.07, 0.16, 0.12), CHARCOAL, { x: 4.3, y: floorY + 0.6, z: 3.25 }))
  parts.push(part(box(0.055, 0.86, 1.48), 0x1a1c1f, { x: 4.32, y: floorY + 0.72, z: 3.25 }))
  // Glowing procedural TV screen mesh
  const tvTex = makeTvTexture()
  const tvGeo = new THREE.PlaneGeometry(1.4, 0.78)
  const tvMat = standardMat({ map: tvTex, emissiveMap: tvTex, emissive: 0xffffff, emissiveIntensity: 0.65, roughness: 0.18 })
  const tvScreen = new THREE.Mesh(tvGeo, tvMat)
  tvScreen.position.set(4.285, floorY + 1.15, 3.25)
  tvScreen.rotation.y = -Math.PI / 2
  disposables.push(tvGeo, tvTex, tvMat)
  // Bookshelf hi-fi speakers & vinyl turntable
  for (const spz of [2.25, 4.22]) {
    parts.push(part(box(0.24, 0.34, 0.22), WALNUT, { x: 4.24, y: floorY + 0.58, z: spz }))
    parts.push(part(cyl(0.07, 0.07, 0.02, 12), CHARCOAL, { x: 4.12, y: floorY + 0.7, z: spz, rz: Math.PI / 2 }))
    parts.push(part(cyl(0.032, 0.032, 0.02, 10), BRASS, { x: 4.12, y: floorY + 0.84, z: spz, rz: Math.PI / 2 }))
  }
  // Vinyl record crate beside console
  parts.push(part(box(0.36, 0.32, 0.38), OAK, { x: 4.22, y: floorY, z: 4.78 }))
  for (let v = 0; v < 5; v++) {
    const vCols = [TERRA, 0x3b607a, OCHRE, SAGE, 0x7b4354]
    parts.push(part(box(0.28, 0.31, 0.028), vCols[v], { x: 4.22, y: floorY + 0.06, z: 4.65 + v * 0.065 }))
  }

  // Cast-iron wood stove (kamin) on slate hearth + birch firewood basket
  parts.push(part(cyl(0.62, 0.64, 0.04, 10), 0x3d4247, { x: 3.9, y: floorY, z: 0.35 }))
  parts.push(part(cyl(0.34, 0.36, 0.98, 12), CHARCOAL, { x: 3.9, y: floorY + 0.04, z: 0.35 }))
  parts.push(part(cyl(0.38, 0.38, 0.06, 12), 0x1e2022, { x: 3.9, y: floorY + 1.0, z: 0.35 }))
  // Glowing orange embers & flames visible inside stove firebox window!
  fireParts.push(part(box(0.18, 0.3, 0.3), 0xff7b28, { x: 3.64, y: floorY + 0.36, z: 0.35 }))
  fireParts.push(part(cone(0.11, 0.24, 6), 0xffd054, { x: 3.74, y: floorY + 0.42, z: 0.35 }))
  // Basket of split birch logs next to wood stove
  parts.push(part(cyl(0.25, 0.2, 0.32, 10), BASKET, { x: 3.95, y: floorY, z: -0.45 }))
  for (let l = 0; l < 5; l++) {
    parts.push(part(cyl(0.045, 0.048, 0.34, 6), 0xe6dfd1, { x: 3.88 + (l % 3) * 0.07, y: floorY + 0.14, z: -0.52 + Math.floor(l / 3) * 0.12, rz: (l - 2) * 0.12 }))
  }

  // Entry foyer details (front left): doormat, coat rack with jacket, slim oak console & round mirror, boots
  parts.push(part(box(1.15, 0.025, 0.68), 0x9c7b52, { x: -1.5, y: floorY, z: 5.15 }))
  parts.push(part(box(1.1, 0.78, 0.32), OAK, { x: -3.55, y: floorY, z: 5.42 }))
  parts.push(part(cyl(0.34, 0.34, 0.04, 18), OAK_DARK, { x: -3.55, y: floorY + 1.48, z: 5.58, rx: Math.PI / 2 }))
  glassParts.push(part(cyl(0.3, 0.3, 0.02, 18), 0xd8ecf4, { x: -3.55, y: floorY + 1.48, z: 5.55, rx: Math.PI / 2 }))
  // Coat stand with forest-green parka
  parts.push(part(cyl(0.22, 0.24, 0.04, 10), OAK_DARK, { x: -4.2, y: floorY, z: 4.85 }))
  parts.push(part(cyl(0.028, 0.036, 1.72, 8), OAK_DARK, { x: -4.2, y: floorY, z: 4.85 }))
  parts.push(part(cone(0.2, 0.72, 8), 0x3b5946, { x: -4.12, y: floorY + 0.92, z: 4.85 }))
  // Hiking boots by door
  for (const dx of [-0.14, 0.14]) {
    parts.push(part(box(0.11, 0.14, 0.26), 0x6b472d, { x: -2.65 + dx, y: floorY, z: 5.32 }))
  }

  // ==================== 3. OPEN NORDIC KITCHEN & DINING NOOK (Left-Center) ====================
  // Matte-sage lower cabinets & butcher-block oak countertop along x = -4.15, z∈[-0.4, 2.75]
  const kx = -4.15
  parts.push(part(box(0.68, 0.88, 3.15), SAGE, { x: kx, y: floorY, z: 1.18 }))
  parts.push(part(box(0.74, 0.055, 3.22), OAK, { x: kx + 0.02, y: floorY + 0.88, z: 1.18 }))
  // White subway-tile backsplash along knee-wall above counter
  parts.push(part(box(0.035, 0.52, 3.18), 0xf4f4f0, { x: -4.52, y: floorY + 0.93, z: 1.18 }))
  // Cabinet drawer lines & brass pulls
  for (let kz = -0.15; kz <= 2.45; kz += 0.62) {
    metalParts.push(part(box(0.03, 0.025, 0.14), BRASS, { x: kx + 0.36, y: floorY + 0.72, z: kz }))
    metalParts.push(part(box(0.03, 0.025, 0.14), BRASS, { x: kx + 0.36, y: floorY + 0.38, z: kz }))
  }
  // Built-in oven door (z = 0.25)
  parts.push(part(box(0.05, 0.58, 0.56), CHARCOAL, { x: kx + 0.35, y: floorY + 0.2, z: 0.25 }))
  metalParts.push(part(box(0.04, 0.03, 0.44), CHROME, { x: kx + 0.39, y: floorY + 0.7, z: 0.25 }))
  // Glass-ceramic induction hob + gleaming copper kettle + cast-iron skillet
  parts.push(part(box(0.52, 0.02, 0.58), 0x1e2022, { x: kx + 0.02, y: floorY + 0.935, z: 0.25 }))
  metalParts.push(part(cyl(0.08, 0.11, 0.14, 12), 0xc87444, { x: kx + 0.04, y: floorY + 0.95, z: 0.14 })) // copper kettle
  parts.push(part(cyl(0.13, 0.11, 0.045, 12), CHARCOAL, { x: kx + 0.04, y: floorY + 0.95, z: 0.42 })) // cast-iron pan
  // Stainless kitchen sink & arched gooseneck tap (z = 1.45)
  metalParts.push(part(box(0.46, 0.03, 0.62), 0xaeb6bc, { x: kx + 0.02, y: floorY + 0.93, z: 1.45 }))
  metalParts.push(part(cyl(0.018, 0.022, 0.3, 8), CHROME, { x: kx - 0.22, y: floorY + 0.93, z: 1.45 }))
  metalParts.push(part(box(0.18, 0.025, 0.025), CHROME, { x: kx - 0.14, y: floorY + 1.22, z: 1.45 }))
  // Finnish Moccamaster-style coffee maker & cutting board with fresh baguette & tomatoes (z = 2.35)
  parts.push(part(box(0.24, 0.32, 0.18), 0xd4a442, { x: kx - 0.04, y: floorY + 0.935, z: 2.42 }))
  glassParts.push(part(cyl(0.065, 0.075, 0.14, 10), 0x3b2618, { x: kx + 0.08, y: floorY + 0.95, z: 2.42 }))
  parts.push(part(box(0.32, 0.028, 0.42), OAK_DARK, { x: kx + 0.04, y: floorY + 0.935, z: 1.98 }))
  parts.push(part(cyl(0.045, 0.045, 0.28, 8), 0xc99252, { x: kx + 0.06, y: floorY + 0.98, z: 1.98, rx: Math.PI / 2, ry: 0.3 }))
  // Retro cream rounded refrigerator (z = -0.88)
  parts.push(part(box(0.74, 1.82, 0.72), 0xf2ebd9, { x: kx, y: floorY, z: -0.88 }))
  metalParts.push(part(box(0.04, 0.28, 0.03), CHROME, { x: kx + 0.39, y: floorY + 1.15, z: -0.62 }))
  metalParts.push(part(box(0.04, 0.24, 0.03), CHROME, { x: kx + 0.39, y: floorY + 0.55, z: -0.62 }))
  // Floating oak kitchen shelf with stacked ceramic plates, jars & bowls
  parts.push(part(box(0.26, 0.04, 2.2), OAK, { x: -4.42, y: floorY + 1.46, z: 1.3 }))
  for (let p = 0; p < 4; p++) parts.push(part(cyl(0.11, 0.11, 0.022, 10), CERAMIC, { x: -4.4, y: floorY + 1.5 + p * 0.025, z: 0.65 }))
  for (let j = 0; j < 4; j++) {
    const jCols = [0xc98a42, 0x7e9456, 0xc25b3e, 0xe0c87e]
    parts.push(part(cyl(0.055, 0.055, 0.15, 8), jCols[j], { x: -4.4, y: floorY + 1.5, z: 1.12 + j * 0.18 }))
  }

  // Cozy oak dining table + 3 Scandinavian spindle chairs + fruit bowl + rattan pendant lamp
  const tx = -2.12, tz = 1.48
  parts.push(part(box(0.88, 0.055, 1.32), OAK, { x: tx, y: floorY + 0.74, z: tz }))
  for (const lx of [-0.36, 0.36]) for (const lz of [-0.56, 0.56]) {
    parts.push(part(cyl(0.028, 0.02, 0.75, 8), OAK_DARK, { x: tx + lx, y: floorY, z: tz + lz }))
  }
  // Linen table runner & ceramic fruit bowl with apples & oranges
  parts.push(part(box(0.32, 0.012, 1.24), LINEN, { x: tx, y: floorY + 0.795, z: tz }))
  parts.push(part(cyl(0.16, 0.1, 0.08, 12), CERAMIC, { x: tx, y: floorY + 0.8, z: tz }))
  parts.push(part(ball(0.05, 0), 0xc7382e, { x: tx - 0.05, y: floorY + 0.88, z: tz + 0.03 }))
  parts.push(part(ball(0.05, 0), 0xe68c2e, { x: tx + 0.06, y: floorY + 0.88, z: tz - 0.02 }))
  parts.push(part(ball(0.048, 0), 0x8cb542, { x: tx, y: floorY + 0.9, z: tz - 0.05 }))
  // Breakfast for two, with blue-edged stoneware and coffee.
  for (const sign of [-1, 1]) {
    const x = tx + sign * .284, z = tz + sign * .23, y = floorY + .795
    parts.push(part(cyl(.137, .102, .022, 24), CERAMIC, { x, y, z }))
    parts.push(part(new THREE.TorusGeometry(.124, .004, 5, 24), 0x37536b, { x, y: y + .022, z, rx: Math.PI / 2 }))
    parts.push(part(cyl(.052, .044, .093, 16), SAGE_DARK, { x, y, z: z + .22 }))
    parts.push(part(cyl(.044, .044, .003, 16), 0x37221c, { x, y: y + .093, z: z + .22 }))
    parts.push(part(new THREE.TorusGeometry(.031, .007, 6, 12), SAGE_DARK, { x: x + .054, y: y + .05, z: z + .22 }))
    metalParts.push(part(cushion(.19, .009, .014), CHROME, { x, y: y + .005, z: z - .17 }))
  }
  // 3 Spindle chairs around dining table
  const chairs = [
    { x: tx + 0.56, z: tz - 0.28, ry: -Math.PI / 2 },
    { x: tx + 0.56, z: tz + 0.3, ry: -Math.PI / 2 },
    { x: tx - 0.56, z: tz, ry: Math.PI / 2 },
  ]
  for (const ch of chairs) {
    const c = Math.cos(ch.ry), s = Math.sin(ch.ry)
    parts.push(part(box(0.42, 0.04, 0.42), OAK, { x: ch.x, y: floorY + 0.44, z: ch.z, ry: ch.ry }))
    for (const lx of [-0.16, 0.16]) for (const lz of [-0.16, 0.16]) {
      parts.push(part(cyl(0.018, 0.014, 0.45, 6), OAK_DARK, { x: ch.x + lx * c + lz * s, y: floorY, z: ch.z - lx * s + lz * c }))
    }
    for (let i = -2; i <= 2; i++) parts.push(part(cyl(.012, .015, .35, 7), OAK,
      { x: ch.x - .18 * s, y: floorY + .48, z: ch.z + i * .075 }))
    parts.push(part(box(0.42, 0.07, 0.04), OAK, { x: ch.x - 0.18 * s, y: floorY + 0.8, z: ch.z - 0.18 * c, ry: ch.ry }))
  }
  // Woven rattan pendant lamp hanging from the high rafters over the dining table
  parts.push(spanPart([tx, floorY + 2.45, tz], [-1.65, 4.52, tz], .012, CHARCOAL))
  for (let i = 0; i < 28; i++) {
    const a = i * Math.PI / 14
    parts.push(spanPart([tx + .34 * Math.cos(a), floorY + 2.15, tz + .34 * Math.sin(a)],
      [tx + .14 * Math.cos(a + .42), floorY + 2.49, tz + .14 * Math.sin(a + .42)], .01, BASKET))
  }
  for (let i = 0; i <= 6; i++) {
    const r = .34 - i / 30
    parts.push(part(new THREE.TorusGeometry(r, .009, 5, 28), BASKET, { x: tx, y: floorY + 2.15 + i * .34 / 6, z: tz, rx: Math.PI / 2 }))
  }
  glowParts.push(part(ball(0.09, 1), 0xffe4a0, { x: tx, y: floorY + 2.24, z: tz }))

  // A handwoven wall hanging with a stepped island motif and linen fringe.
  const wallX = -2.63
  parts.push(spanPart([wallX - .65, 2.52, -1.46], [wallX + .65, 2.52, -1.46], .022, WALNUT))
  parts.push(part(box(1.02, 1.24, .024), LINEN, { x: wallX, y: 1.28, z: -1.46 }))
  parts.push(part(cyl(.176, .176, .015, 32), TERRA, { x: wallX + .18, y: 2.18, z: -1.44, rx: Math.PI / 2 }))
  for (let i = -12; i <= 12; i++) {
    const x = wallX + i * .04
    for (let k = 0; k < 3; k++) {
      const h = .2 + .14 * k + .17 * Math.cos(i * .21 + k * 2)
      parts.push(part(box(.04, h, .012), [0x34565d, SAGE, OCHRE][k], { x, y: 1.34, z: -1.39 - k * .014 }))
    }
    parts.push(part(cyl(.007, .01, .115, 5), LINEN, { x, y: 1.17, z: -1.46 }))
  }

  // ==================== 4. BATHROOM (TOILET, VANITY, WALK-IN SHOWER) & FINNISH SAUNA ====================
  // Ceramic Toilet (facing -Z at x = -2.2, z = -1.92)
  parts.push(part(cyl(0.14, 0.17, 0.36, 12), CERAMIC, { x: -2.2, y: floorY, z: -1.98 }))
  parts.push(part(cyl(0.2, 0.14, 0.14, 12), CERAMIC, { x: -2.2, y: floorY + 0.3, z: -2.02, sz: 1.25 }))
  parts.push(part(box(0.38, 0.42, 0.18), CERAMIC, { x: -2.2, y: floorY + 0.42, z: -1.78 }))
  metalParts.push(part(cyl(0.025, 0.025, 0.02, 8), CHROME, { x: -2.2, y: floorY + 0.84, z: -1.78 }))
  // Toilet paper roll on wall
  parts.push(part(cyl(0.055, 0.055, 0.11, 10), CERAMIC, { x: -1.72, y: floorY + 0.65, z: -2.08, rz: Math.PI / 2 }))

  // Oak Bathroom Vanity + Ceramic Vessel Sink + Chrome Tap + Backlit Round Mirror + Towel Ladder
  parts.push(part(box(0.52, 0.78, 0.92), OAK, { x: -4.22, y: floorY, z: -2.18 }))
  parts.push(part(cyl(0.2, 0.16, 0.14, 14), CERAMIC, { x: -4.18, y: floorY + 0.78, z: -2.18 }))
  metalParts.push(part(cyl(0.018, 0.022, 0.24, 8), CHROME, { x: -4.42, y: floorY + 0.78, z: -2.18 }))
  metalParts.push(part(box(0.14, 0.022, 0.022), CHROME, { x: -4.35, y: floorY + 1.0, z: -2.18 }))
  parts.push(part(cyl(0.035, 0.035, 0.14, 8), 0x8b5a2b, { x: -4.2, y: floorY + 0.78, z: -1.86 })) // amber soap bottle
  // Round backlit bathroom mirror on left tile wall
  glowParts.push(part(cyl(0.38, 0.38, 0.025, 20), 0xfff3d8, { x: -4.47, y: floorY + 1.48, z: -2.18, rz: Math.PI / 2 }))
  glassParts.push(part(cyl(0.35, 0.35, 0.02, 20), 0xd8eff8, { x: -4.44, y: floorY + 1.48, z: -2.18, rz: Math.PI / 2 }))
  // Wooden towel ladder with fluffy folded linen towels
  for (const lx of [-3.15, -2.75]) parts.push(part(cyl(0.02, 0.02, 1.55, 7), OAK_DARK, { x: lx, y: floorY, z: -1.78, rx: -0.1 }))
  for (const ty of [0.55, 0.95, 1.3]) {
    parts.push(part(box(0.42, 0.03, 0.03), OAK_DARK, { x: -2.95, y: floorY + ty, z: -1.78 - ty * 0.08 }))
    parts.push(part(box(0.32, 0.24, 0.08), ty > 1 ? SAGE : CREAM, { x: -2.95, y: floorY + ty - 0.12, z: -1.78 - ty * 0.08 }))
  }

  // Walk-In Glass Shower (x = -4.55..-3.3, z = -3.5..-2.75)
  glassParts.push(part(box(1.12, 2.08, 0.025), 0xd4eef8, { x: -3.96, y: floorY + 0.02, z: -2.74 }))
  metalParts.push(part(box(1.16, 0.035, 0.04), CHROME, { x: -3.96, y: floorY + 2.1, z: -2.74 }))
  metalParts.push(part(cyl(0.018, 0.018, 1.15, 8), CHROME, { x: -4.44, y: floorY + 1.0, z: -3.14 }))
  metalParts.push(part(box(0.32, 0.025, 0.025), CHROME, { x: -4.28, y: floorY + 2.12, z: -3.14 }))
  metalParts.push(part(cyl(0.13, 0.13, 0.03, 14), CHROME, { x: -4.12, y: floorY + 2.08, z: -3.14 })) // rainfall head
  metalParts.push(part(cyl(0.07, 0.07, 0.02, 10), CHROME, { x: -4.02, y: floorY + 0.01, z: -3.14 })) // drain

  // Authentic Finnish Sauna (Bastu): two-tier wide aspen benches, backrest, kiuas with glowing stones, kiulu & skopa!
  const sMidX = (sauna.x0 + sauna.x1) / 2
  const sW = sauna.x1 - sauna.x0 - 0.3
  // Lower sauna bench (y + 0.46) & upper wide bench (y + 0.92)
  for (let i = 0; i < 4; i++) {
    parts.push(part(box(sW, 0.045, 0.11), SAUNA_WOOD, { x: sMidX, y: floorY + 0.46, z: -4.58 - i * 0.13 }))
    parts.push(part(box(sW, 0.045, 0.12), SAUNA_WOOD, { x: sMidX, y: floorY + 0.92, z: -4.96 - i * 0.14 }))
  }
  // Bench vertical legs & slatted backrest
  for (const lx of [sauna.x0 + 0.25, sauna.x1 - 0.3]) {
    parts.push(part(box(0.08, 0.46, 0.08), OAK_DARK, { x: lx, y: floorY, z: -4.65 }))
    parts.push(part(box(0.08, 0.92, 0.08), OAK_DARK, { x: lx, y: floorY, z: -5.1 }))
  }
  for (let r = 0; r < 3; r++) {
    parts.push(part(box(sW - 0.1, 0.08, 0.035), SAUNA_WOOD, { x: sMidX, y: floorY + 1.24 + r * 0.12, z: -5.5 }))
  }
  // Soft warm amber under-bench sauna LED glow strip
  glowParts.push(part(box(sW - 0.2, 0.035, 0.04), 0xffb357, { x: sMidX, y: floorY + 0.87, z: -4.95 }))
  // Kiuas (Finnish sauna stove) packed with rounded dark olivine stones + subtle red-orange inner ember glow!
  const kxS = sauna.kiuas.x, kzS = sauna.kiuas.z
  parts.push(part(cyl(0.28, 0.3, 0.78, 12), CHARCOAL, { x: kxS, y: floorY, z: kzS }))
  // Wooden safety guardrail around kiuas
  parts.push(part(box(0.76, 0.05, 0.05), SAUNA_WOOD, { x: kxS + 0.05, y: floorY + 0.74, z: kzS + 0.38 }))
  parts.push(part(box(0.05, 0.05, 0.76), SAUNA_WOOD, { x: kxS + 0.4, y: floorY + 0.74, z: kzS }))
  // Sauna stones & glowing embers
  fireParts.push(part(cyl(0.22, 0.22, 0.08, 10), 0xff5a1f, { x: kxS, y: floorY + 0.76, z: kzS }))
  for (let st = 0; st < 11; st++) {
    const a = st * 2.39996, rr = (st % 3) * 0.08
    parts.push(part(ball(0.068, 0), st % 2 ? 0x3b3e42 : 0x4b4e52, {
      x: kxS + Math.cos(a) * rr, y: floorY + 0.82 + (st % 2) * 0.04, z: kzS + Math.sin(a) * rr, sy: 0.7,
    }))
  }
  // Wooden sauna bucket (kiulu) & copper ladle (skopa) on lower bench
  parts.push(part(cyl(0.14, 0.11, 0.22, 12), SAUNA_WOOD, { x: -2.05, y: floorY + 0.5, z: -4.72 }))
  metalParts.push(part(cyl(0.012, 0.012, 0.38, 6), 0xc87444, { x: -1.96, y: floorY + 0.62, z: -4.72, rz: -0.45 }))
  // Wall wooden sauna thermometer
  parts.push(part(cyl(0.09, 0.09, 0.025, 14), SAUNA_WOOD, { x: -1.56, y: floorY + 1.65, z: -4.35, rz: Math.PI / 2 }))

  // ==================== 5. ABUNDANT INDOOR PLANTS EVERYWHERE! ====================
  // Tall fiddle-leaf figs & monsteras in sunlit corners
  addPottedPlant(parts, 4.1, floorY, 5.05, 'fig', 1.15) // sunny front-right window corner!
  addPottedPlant(parts, -0.35, floorY, 5.15, 'monstera', 1.05) // between door & front window
  addPottedPlant(parts, 1.05, floorY, -5.05, 'monstera', 1.1) // beside bed & Supra painting!
  addPottedPlant(parts, 4.15, floorY, -0.95, 'fig', 1.0) // between wood stove & bedroom
  addPottedPlant(parts, -1.65, floorY, -1.25, 'monstera', 0.95) // outside bathroom corner
  addPottedPlant(parts, 0.85, floorY, 1.75, 'snake', 1.05) // beside sofa arm
  addPottedPlant(parts, -3.55, floorY, 3.35, 'snake', 1.0) // kitchen entry corner
  addPottedPlant(parts, -2.55, floorY, 5.2, 'fig', 0.88) // foyer sunlit accent
  // Tabletop & shelf plants
  addPottedPlant(parts, 2.75, floorY + 0.435, 2.78, 'herb', 0.65) // coffee table succulent
  addPottedPlant(parts, 4.26, floorY + 0.78, -1.85, 'herb', 0.85) // bedroom dresser plant
  addPottedPlant(parts, -4.4, floorY + 1.5, 2.15, 'herb', 0.8) // kitchen floating shelf herb
  addPottedPlant(parts, -4.18, floorY + 0.935, 0.85, 'herb', 0.72) // kitchen counter basil
  addPottedPlant(parts, -4.2, floorY + 0.78, -2.5, 'herb', 0.68) // bathroom vanity plant
  addPottedPlant(parts, -3.3, floorY + 0.78, 5.42, 'herb', 0.7) // entry console plant
  // Hanging macramé planters suspended from the tilted A-frame rafters RIGHT IN THE SUNLIGHT!
  addPottedPlant(parts, -1.65, 2.75, 1.85, 'hanging', 1.05)
  addPottedPlant(parts, -1.35, 2.95, -1.2, 'hanging', 1.1)
  addPottedPlant(parts, 1.55, 2.85, 2.35, 'hanging', 1.0)
  addPottedPlant(parts, 1.75, 2.9, -2.55, 'hanging', 1.0)
  // Trailing vines cascading over the overhead loft balcony edge
  for (const vx of [-2.1, -0.5, 1.6]) addPottedPlant(parts, vx, 3.2, 3.55, 'hanging', 0.78)

  // Quilted dog cushion with a raised bolster, and an enamel bowl on a cork mat.
  const { dogBed, bowl } = HOME_LAYOUT
  parts.push(part(cushion(1.54, dogBed.h, .96), 0x527374, { x: dogBed.x, y: floorY, z: dogBed.z }))
  parts.push(part(cushion(1.49, .045, .92), 0x84a49c, { x: dogBed.x, y: floorY + .117, z: dogBed.z }))
  for (const side of [-1, 1]) {
    parts.push(part(cushion(1.5, .15, .16), 0x31575c, { x: dogBed.x, y: floorY + .088, z: dogBed.z + side * .397 }))
    parts.push(part(cushion(.16, .15, .78), 0x31575c, { x: dogBed.x + side * .691, y: floorY + .088, z: dogBed.z }))
    parts.push(part(cushion(.045, .014, .64), 0xe8c679, { x: dogBed.x + side * .52, y: floorY + .154, z: dogBed.z }))
  }
  parts.push(part(cushion(.62, .022, .54), BASKET, { x: bowl.x, y: floorY + .006, z: bowl.z }))
  parts.push(part(cyl(.166, .2, .093, 28), 0x215764, { x: bowl.x, y: floorY + .027, z: bowl.z }))
  parts.push(part(new THREE.TorusGeometry(.161, .015, 8, 28), CREAM, { x: bowl.x, y: floorY + .121, z: bowl.z, rx: Math.PI / 2 }))
  metalParts.push(part(cyl(.15, .15, .005, 28), 0x85c7de, { x: bowl.x, y: floorY + .12, z: bowl.z }))
  for (const side of [-1, 1]) parts.push(part(ball(.014, 1), CREAM, { x: bowl.x + side * .18, y: floorY + .074, z: bowl.z }))

  // Assemble meshes
  const group = new THREE.Group()
  group.name = 'home-interior'

  const mainMesh = new THREE.Mesh(merge(parts), standardMat({ vertexColors: true, roughness: 0.82, metalness: 0.03 }))
  mainMesh.castShadow = true; mainMesh.receiveShadow = true
  group.add(mainMesh)

  const metalMesh = new THREE.Mesh(merge(metalParts), standardMat({ vertexColors: true, roughness: 0.25, metalness: 0.78 }))
  metalMesh.castShadow = true; metalMesh.receiveShadow = true
  group.add(metalMesh)

  const glassMesh = new THREE.Mesh(merge(glassParts), standardMat({
    vertexColors: true, roughness: 0.08, metalness: 0.22, transparent: true, opacity: 0.34, side: THREE.DoubleSide,
  }))
  group.add(glassMesh)

  const glowMat = standardMat({ vertexColors: true, roughness: 0.4, emissive: 0xffc66e, emissiveIntensity: 1.4 })
  const glowMesh = new THREE.Mesh(merge(glowParts), glowMat)
  group.add(glowMesh)

  const fireMat = standardMat({ vertexColors: true, roughness: 0.5, emissive: 0xff6e1a, emissiveIntensity: 2.2 })
  const fireMesh = new THREE.Mesh(merge(fireParts), fireMat)
  group.add(fireMesh)

  group.add(supraPainting, tvScreen, rugMesh)
  const ground = floorY + .008
  group.add(contactShadows([
    [dogBed.x, ground, dogBed.z, 1.18, .79, .76], [bowl.x, ground, bowl.z, .5, .41, .5],
    [bx, ground, bz, 1.8, 1.65, .78], [sx, ground + .01, sz, .84, 1.74, .73],
    [2.68, ground + .01, 3.25, .6, .96, .44], [tx, ground, tz, 1.12, 1.24, .4],
    [4.25, ground, 3.25, .68, 1.65, .62], [3.9, ground, .35, .91, .94, .64],
    [-4.18, ground, 1, 1.04, 2.8, .63], [-.3, ground, .55, 1.42, .75, .32],
    [1.13, ground, -.11, .26, .26, .55],
  ]))

  // Suspended indoor hammock (sways smoothly!)
  const hammock = buildHammock()
  group.add(hammock.root)

  // Rising sauna steam puffs (triggered by throwing löyly!)
  const steamPuffs = []
  const steamGeo = ball(0.24, 1)
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xf4f8fc, transparent: true, opacity: 0.0, depthWrite: false })
  disposables.push(steamGeo, steamMat)
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(steamGeo, steamMat.clone())
    m.visible = false
    group.add(m)
    steamPuffs.push({ mesh: m, age: 99, life: 2.6, vx: 0, vy: 0.5, vz: 0 })
  }

  function triggerLoyly() {
    for (let i = 0; i < steamPuffs.length; i++) {
      const p = steamPuffs[i]
      p.age = -i * 0.08
      p.life = 2.2 + (i % 3) * 0.45
      const a = i * 0.9
      p.vx = Math.cos(a) * 0.16
      p.vy = 0.48 + (i % 3) * 0.12
      p.vz = Math.sin(a) * 0.16
      p.mesh.position.set(sauna.kiuas.x + Math.cos(a) * 0.12, floorY + 0.95, sauna.kiuas.z + Math.sin(a) * 0.12)
      p.mesh.scale.setScalar(0.45)
    }
  }

  function update(clock, dt, night) {
    // Warm flicker on wood-stove fire & candle
    const flick = 1.95 + Math.sin(clock * 11.3) * 0.25 + Math.sin(clock * 19.7) * 0.15
    fireMat.emissiveIntensity = flick
    // Interior lamps brighten cozy & golden in evening/night while staying gently lit by day
    glowMat.emissiveIntensity = 0.65 + night * 1.45
    // Update rising sauna löyly steam clouds
    for (let i = 0; i < steamPuffs.length; i++) {
      const p = steamPuffs[i]
      if (p.age > p.life) { p.mesh.visible = false; continue }
      p.age += dt
      if (p.age < 0) { p.mesh.visible = false; continue }
      const u = p.age / p.life
      p.mesh.visible = true
      p.mesh.position.x += p.vx * dt
      p.mesh.position.y += p.vy * dt
      p.mesh.position.z += p.vz * dt
      p.mesh.scale.setScalar(0.5 + u * 2.2)
      p.mesh.material.opacity = Math.sin(u * Math.PI) * 0.32
    }
  }

  return {
    group,
    hammock,
    triggerLoyly,
    update,
    dispose() {
      for (const d of disposables) d.dispose()
      for (const p of steamPuffs) p.mesh.material.dispose()
    },
  }
}

// Procedural woven Scandinavian geometric wool rug canvas texture
function makeNordicRugTexture() {
  const cv = document.createElement('canvas')
  cv.width = 512; cv.height = 512
  const c = cv.getContext('2d')
  c.fillStyle = '#ece3d2'
  c.fillRect(0, 0, 512, 512)
  // Subtle horizontal woven warp threads
  for (let y = 0; y < 512; y += 4) {
    c.fillStyle = y % 8 === 0 ? 'rgba(130,112,92,0.09)' : 'rgba(255,250,240,0.08)'
    c.fillRect(0, y, 512, 2)
  }
  // Terracotta & sage border bands
  c.strokeStyle = '#c66947'; c.lineWidth = 14; c.strokeRect(24, 24, 464, 464)
  c.strokeStyle = '#6f8772'; c.lineWidth = 6; c.strokeRect(42, 42, 428, 428)
  // Nordic geometric diamond lattice in center
  c.strokeStyle = '#536858'; c.lineWidth = 5
  for (let x = 96; x <= 416; x += 80) {
    for (let y = 96; y <= 416; y += 80) {
      c.beginPath()
      c.moveTo(x, y - 34); c.lineTo(x + 34, y); c.lineTo(x, y + 34); c.lineTo(x - 34, y); c.closePath()
      c.stroke()
      c.fillStyle = ((x + y) / 80) % 2 === 0 ? '#c66947' : '#d8a54a'
      c.beginPath()
      c.moveTo(x, y - 12); c.lineTo(x + 12, y); c.lineTo(x, y + 12); c.lineTo(x - 12, y); c.closePath()
      c.fill()
    }
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
