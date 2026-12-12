// Borgå Cathedral (Borgå domkyrka / Porvoon tuomiokirkko) and its separate bell tower (klockstapel) to the south-west.
// Architectural details inspired by the real 15th-century Master of Pernå cathedral and 18th-century belfry:
// - Grey granite plinth, whitewashed stone nave walls, stepped exterior buttresses, tall Gothic pointed-arch stained-glass windows
// - Iconic medieval red-brick west and east gables with whitewashed recessed cross, lancet blind-arch and rose niches, plus stepped brick verges
// - Grand west portal with stone steps & rose wheel window, projecting south weapon-house porch (asehuone), and north sacristy (sakristia)
// - Steep dark-shingle medieval roof with dormers, ridge beam and wrought-iron gable crosses
// - Detached bell tower with whitewashed stone base, flared shingle skirt, octagonal timber belfry with arched louvers & bronze bells,
//   round tower clock faces, tiered cupola, gilded orb and cross spire.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, cone, ball, gable, mesh, MAT, NIGHT_MATS } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'

export const BELL_TOWER_POS = [-31, 0, 19]

const STONE_WHITE = 0xf1ece0
const STONE_WARM = 0xe7e0d1
const STONE_TRIM = 0xd9d1c2
const PLINTH = 0x7b776f
const PLINTH_DARK = 0x64615a
const BRICK = 0x994231
const BRICK_DARK = 0x7a3224
const NICHE_WHITE = 0xf6f2e8
const ROOF_DARK = 0x2f3338
const ROOF_TRIM = 0x3d4248
const ROOF_COPPER = 0x3b4d47
const WOOD_DOOR = 0x4c3323
const WOOD_DARK = 0x2a231e
const IRON = 0x26292c
const BRONZE = 0xb58d47
const GOLD = 0xdba942
const CLOCK_FACE = 0xf9f6ee

let _glassMat = null
export function cathedralGlassMat() {
  if (!_glassMat) {
    _glassMat = standardMat({
      color: 0x3d556b,
      roughness: .2,
      metalness: .35,
      emissive: 0xffc66b,
      emissiveIntensity: 0,
    })
    NIGHT_MATS.push([_glassMat, 0, 1.15])
  }
  return _glassMat
}

// Triangular vertical gable slab on an x-plane (normal ±x) or z-plane (normal ±z), base at y = 0, peak at y = h
function gableTri(span, h, thick, axis = 'x') {
  const s = span / 2, t = thick / 2
  const shape = new THREE.Shape()
  shape.moveTo(-s, 0)
  shape.lineTo(s, 0)
  shape.lineTo(0, h)
  shape.closePath()
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false })
  g.translate(0, 0, -t)
  if (axis === 'x') g.rotateY(Math.PI / 2)
  return g
}

// Pointed Gothic arch prism (extruded pointed lancet shape), base at y = 0, total height h, width w, thickness thick
function lancetShape(w, h, thick, axis = 'z') {
  const hw = w / 2, archH = Math.min(h * .36, w * .85), straightH = Math.max(.1, h - archH)
  const shape = new THREE.Shape()
  shape.moveTo(-hw, 0)
  shape.lineTo(hw, 0)
  shape.lineTo(hw, straightH)
  shape.quadraticCurveTo(hw * .75, straightH + archH * .68, 0, h)
  shape.quadraticCurveTo(-hw * .75, straightH + archH * .68, -hw, straightH)
  shape.closePath()
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 5 })
  g.translate(0, 0, -thick / 2)
  if (axis === 'x') g.rotateY(Math.PI / 2)
  return g
}

// Centered box and disc primitives (for rotated roof slabs, verges, medallions and clock faces)
const cbox = (w, h, d) => new THREE.BoxGeometry(w, h, d)
const disc = (r, thick, seg = 12) => new THREE.CylinderGeometry(r, r, thick, seg)

// Pitched roof slab oriented along x (slope in z) or along z (slope in x)
function pitchedRoof(len, span, rise, overLen, overSpan, thick, color, { x = 0, y = 0, z = 0, along = 'x' } = {}) {
  const halfSpan = span / 2 + overSpan
  const ang = Math.atan2(rise, span / 2)
  const slopeL = halfSpan / Math.cos(ang)
  const cy = y + rise - (halfSpan / 2) * Math.tan(ang) + thick / (2 * Math.cos(ang))
  const ridgeY = y + rise + thick / (2 * Math.cos(ang)) - .04
  const fullLen = len + overLen * 2
  if (along === 'x') {
    return [
      part(cbox(fullLen, thick, slopeL), color, { x, y: cy, z: z + halfSpan / 2, rx: ang }),
      part(cbox(fullLen, thick, slopeL), color, { x, y: cy, z: z - halfSpan / 2, rx: -ang }),
      part(box(fullLen + .2, .42, .56), ROOF_TRIM, { x, y: ridgeY - .15, z }),
    ]
  }
  return [
    part(cbox(slopeL, thick, fullLen), color, { x: x + halfSpan / 2, y: cy, z, rz: -ang }),
    part(cbox(slopeL, thick, fullLen), color, { x: x - halfSpan / 2, y: cy, z, rz: ang }),
    part(box(.56, .42, fullLen + .2), ROOF_TRIM, { x, y: ridgeY - .15, z }),
  ]
}

// Wrought-iron gable finial cross with small gilded orb at base
function gableCross(x, y, z, scale = 1, axis = 'x') {
  const s = scale
  const armW = axis === 'x' ? .18 * s : 2.1 * s
  const armD = axis === 'x' ? 2.1 * s : .18 * s
  return [
    part(cyl(.28 * s, .42 * s, .55 * s, 8), ROOF_COPPER, { x, y: y - .1 * s, z }),
    part(ball(.36 * s, 1), GOLD, { x, y: y + .65 * s, z }),
    part(cyl(.11 * s, .13 * s, 3.6 * s, 6), IRON, { x, y: y + .7 * s, z }),
    part(box(armW, .22 * s, armD), IRON, { x, y: y + 3.05 * s, z }),
  ]
}

// Recessed Gothic pointed-arch window with stone sill, brick/stone frame, glowing glass, and dark tracery mullions
function gothicWindow(solid, glass, { x, y, z, w = 2.4, h = 6.2, side = 1, axis = 'z' }) {
  const out = side
  if (axis === 'z') {
    const zf = z + out * .08
    solid.push(
      part(lancetShape(w + .66, h + .5, .28, 'z'), STONE_TRIM, { x, y: y - .15, z: zf }),
      part(box(w + 1.0, .38, .65), PLINTH, { x, y: y - .34, z: z + out * .22 }),
      // Vertical central mullion + horizontal transom + upper Y-tracery bar
      part(box(.16, h * .82, .12), IRON, { x, y: y + .05, z: z + out * .25 }),
      part(box(w * .92, .14, .12), IRON, { x, y: y + h * .46, z: z + out * .25 }),
      part(box(w * .74, .12, .12), IRON, { x, y: y + h * .72, z: z + out * .25 }),
    )
    glass.push(part(lancetShape(w, h, .14, 'z'), 0xffffff, { x, y: y + .02, z: z + out * .18 }))
  } else {
    const xf = x + out * .08
    solid.push(
      part(lancetShape(w + .66, h + .5, .28, 'x'), STONE_TRIM, { x: xf, y: y - .15, z }),
      part(box(.65, .38, w + 1.0), PLINTH, { x: x + out * .22, y: y - .34, z }),
      part(box(.12, h * .82, .16), IRON, { x: x + out * .25, y: y + .05, z }),
      part(box(.12, .14, w * .92), IRON, { x: x + out * .25, y: y + h * .46, z }),
      part(box(.12, .12, w * .74), IRON, { x: x + out * .25, y: y + h * .72, z }),
    )
    glass.push(part(lancetShape(w, h, .14, 'x'), 0xffffff, { x: x + out * .18, y: y + .02, z }))
  }
}

// Recessed whitewashed cross niche in brick gable (Master of Pernå motif)
function crossNiche(solid, { x, y, z, h = 4.4, armW = 2.6, stemW = .78, dir = -1, axis = 'x' }) {
  const off = dir * .22, out = dir * .12
  if (axis === 'x') {
    solid.push(
      // Brick recessed frame
      part(box(.24, h + .45, stemW + .44), BRICK_DARK, { x: x + out, y: y - .22, z }),
      part(box(.24, stemW + .44, armW + .45), BRICK_DARK, { x: x + out, y: y + h * .58 - .22, z }),
      // Crisp whitewashed cross interior
      part(box(.16, h, stemW), NICHE_WHITE, { x: x + off, y, z }),
      part(box(.16, stemW, armW), NICHE_WHITE, { x: x + off, y: y + h * .58, z }),
    )
  } else {
    solid.push(
      part(box(stemW + .44, h + .45, .24), BRICK_DARK, { x, y: y - .22, z: z + out }),
      part(box(armW + .45, stemW + .44, .24), BRICK_DARK, { x, y: y + h * .58 - .22, z: z + out }),
      part(box(stemW, h, .16), NICHE_WHITE, { x, y, z: z + off }),
      part(box(armW, stemW, .16), NICHE_WHITE, { x, y: y + h * .58, z: z + off }),
    )
  }
}

// Recessed whitewashed pointed-arch blind niche in brick gable
function blindLancet(solid, { x, y, z, w = 1.35, h = 4.2, dir = -1, axis = 'x' }) {
  const out = dir * .14, off = dir * .23
  if (axis === 'x') {
    solid.push(
      part(lancetShape(w + .42, h + .36, .20, 'x'), BRICK_DARK, { x: x + out, y: y - .14, z }),
      part(lancetShape(w, h, .16, 'x'), NICHE_WHITE, { x: x + off, y, z }),
    )
  } else {
    solid.push(
      part(lancetShape(w + .42, h + .36, .20, 'z'), BRICK_DARK, { x, y: y - .14, z: z + out }),
      part(lancetShape(w, h, .16, 'z'), NICHE_WHITE, { x, y, z: z + off }),
    )
  }
}

// Circular whitewashed brick medallion (or stained-glass rose window when glass !== null)
function roseMedallion(solid, glass, { x, y, z, r = .9, dir = -1, axis = 'x' }) {
  const rot = axis === 'x' ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 }
  const pOut = axis === 'x' ? { x: x + dir * .16, y, z } : { x, y, z: z + dir * .16 }
  const pIn = axis === 'x' ? { x: x + dir * .24, y, z } : { x, y, z: z + dir * .24 }
  solid.push(part(disc(r + .24, .22, 12), BRICK_DARK, { ...pOut, ...rot }))
  if (glass) {
    glass.push(part(disc(r, .14, 12), 0xffffff, { ...pIn, ...rot }))
    // Wheel tracery spokes
    const pSpoke = axis === 'x' ? { x: x + dir * .30, y, z } : { x, y, z: z + dir * .30 }
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 4
      if (axis === 'x') solid.push(part(cbox(.10, r * 1.9, .14), STONE_TRIM, { ...pSpoke, rx: a }))
      else solid.push(part(cbox(r * 1.9, .14, .10), STONE_TRIM, { ...pSpoke, rz: a }))
    }
    solid.push(part(disc(r * .28, .18, 8), STONE_TRIM, { ...pSpoke, ...rot }))
  } else {
    solid.push(part(disc(r, .16, 12), NICHE_WHITE, { ...pIn, ...rot }))
  }
}

// Stepped medieval stone exterior buttress (strävpelare) along ±z wall
function sideButtress(solid, x, zWall, side) {
  const z1 = zWall + side * .95, z2 = zWall + side * .68
  solid.push(
    // Heavy granite footing
    part(box(2.1, 6.8, 2.3), PLINTH, { x, y: -5, z: zWall + side * 1.05 }),
    // Lower whitewashed shaft + sloped weathering cap
    part(box(1.85, 6.4, 1.95), STONE_WARM, { x, y: 1.8, z: z1 }),
    part(box(2.05, .42, 2.15), PLINTH_DARK, { x, y: 8.15, z: z1 + side * .05, rx: side * .25 }),
    // Upper recessed shaft + cap under eaves
    part(box(1.5, 4.3, 1.4), STONE_WHITE, { x, y: 8.45, z: z2 }),
    part(box(1.72, .38, 1.62), BRICK, { x, y: 12.65, z: z2 + side * .05, rx: side * .28 }),
  )
}

// Small pitched dormer / roof lucarne on the steep main roof slope
function roofDormer(solid, x, side, naveW, eavesY, roofH) {
  const zMid = side * (naveW * .26)
  const roofAtZ = eavesY + roofH * (1 - Math.abs(zMid) / (naveW / 2))
  const w = 2.0, h = 2.2, d = 2.6
  solid.push(
    part(box(w, h, d), ROOF_TRIM, { x, y: roofAtZ - 1.1, z: zMid }),
    part(box(w - .5, h * .55, .18), WOOD_DARK, { x, y: roofAtZ - .6, z: zMid + side * (d / 2 + .04) }),
    part(gable(d + .4, w + .5, 1.35, .15), ROOF_DARK, { x, y: roofAtZ + h - 1.12, z: zMid, ry: Math.PI / 2 }),
  )
}

function buildMainCathedral() {
  const solid = []
  const glass = []

  const L = 42, W = 20, H = 13.5, RH = 16.0
  const halfL = L / 2, halfW = W / 2

  // 1. Deep granite fieldstone plinth (skirted -5u for Kirkkokallio slope) + bevelled water-table ledge
  solid.push(
    part(box(L + 1.2, 6.8, W + 1.2), PLINTH, { y: -5 }),
    part(box(L + 1.5, .42, W + 1.5), PLINTH_DARK, { y: 1.55 }),
  )

  // 2. Main whitewashed medieval stone nave walls + eaves cornice + corner quoins
  solid.push(
    part(box(L, H - 1.8, W), STONE_WHITE, { y: 1.8 }),
    part(box(L + .6, .55, W + .7), STONE_TRIM, { y: H - .35 }),
  )
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let q = 0; q < 5; q++) {
      const qw = q % 2 ? 1.5 : 1.05, qd = q % 2 ? 1.05 : 1.5
      solid.push(part(box(qw, 1.5, qd), STONE_TRIM, { x: sx * (halfL - qw * .45), y: 2.2 + q * 2.25, z: sz * (halfW - qd * .45) }))
    }
    // Diagonal corner buttress piers
    solid.push(
      part(box(2.3, 6.8, 2.3), PLINTH, { x: sx * (halfL + .35), y: -5, z: sz * (halfW + .35) }),
      part(box(2.0, 9.5, 2.0), STONE_WARM, { x: sx * (halfL + .25), y: 1.8, z: sz * (halfW + .25) }),
      part(box(2.2, .45, 2.2), BRICK, { x: sx * (halfL + .28), y: 11.2, z: sz * (halfW + .28) }),
    )
  }

  // 3. Stepped exterior buttresses & tall pointed Gothic nave windows along South (+z) and North (-z)
  const buttressXs = [-16.2, -8.4, -.6, 7.2, 15.0]
  for (const bx of buttressXs) {
    sideButtress(solid, bx, halfW, 1)
    sideButtress(solid, bx, -halfW, -1)
  }
  const winXs = [-12.3, -4.5, 3.3, 11.1, 18.0]
  for (const wx of winXs) {
    // South (+z): skip bay x = -12.3 where the South Porch (asehuone) attaches
    if (Math.abs(wx - (-12.3)) > 1) {
      gothicWindow(solid, glass, { x: wx, y: 4.1, z: halfW, w: 2.5, h: 6.8, side: 1, axis: 'z' })
    }
    // North (-z): skip bay x = 11.1 where the North Sacristy attaches
    if (Math.abs(wx - 11.1) > 1) {
      gothicWindow(solid, glass, { x: wx, y: 4.1, z: -halfW, w: 2.5, h: 6.8, side: -1, axis: 'z' })
    }
  }

  // 4. Steep medieval dark-shingle roof + eaves overhang + dormers + gable crosses
  solid.push(...pitchedRoof(L, W, RH, .9, 1.15, .58, ROOF_DARK, { y: H }))
  for (const dx of [-10, 8]) {
    roofDormer(solid, dx, 1, W, H, RH)
    roofDormer(solid, dx, -1, W, H, RH)
  }
  solid.push(
    ...gableCross(-halfL - .1, H + RH + .25, 0, 1.05, 'x'),
    ...gableCross(halfL + .1, H + RH + .25, 0, .95, 'x'),
  )

  // 5. Iconic Master of Pernå Red-Brick West Gable (-x at x = -halfL)
  solid.push(
    // Red-brick triangular upper gable + horizontal brick frieze course
    part(gableTri(W + .2, RH + .15, .95, 'x'), BRICK, { x: -halfL - .05, y: H }),
    part(box(.55, .85, W + .6), BRICK_DARK, { x: -halfL - .15, y: H - .35 }),
  )
  // Brick stepped verge coping along the west gable slopes
  const slopeAng = Math.atan2(RH, halfW)
  const vergeL = Math.hypot(halfW + .5, RH + .3)
  solid.push(
    part(cbox(.95, .65, vergeL), BRICK_DARK, { x: -halfL - .35, y: H + RH / 2 + .18, z: halfW / 2 + .1, rx: slopeAng }),
    part(cbox(.95, .65, vergeL), BRICK_DARK, { x: -halfL - .35, y: H + RH / 2 + .18, z: -halfW / 2 - .1, rx: -slopeAng }),
  )
  // Master of Pernå whitewashed recessed brick ornamentation on West Gable:
  // - Central Latin cross niche high in the peak
  crossNiche(solid, { x: -halfL - .4, y: H + 8.9, z: 0, h: 4.9, armW: 3.1, stemW: .86, dir: -1, axis: 'x' })
  // - Flanking circular medallions
  roseMedallion(solid, null, { x: -halfL - .4, y: H + 9.4, z: 2.9, r: .82, dir: -1, axis: 'x' })
  roseMedallion(solid, null, { x: -halfL - .4, y: H + 9.4, z: -2.9, r: .82, dir: -1, axis: 'x' })
  // - Middle tier of 5 stepped Gothic blind lancet arches following the gable pitch
  blindLancet(solid, { x: -halfL - .4, y: H + 3.0, z: 0, w: 1.65, h: 5.1, dir: -1, axis: 'x' })
  for (const sz of [-1, 1]) {
    blindLancet(solid, { x: -halfL - .4, y: H + 3.0, z: sz * 2.65, w: 1.45, h: 4.5, dir: -1, axis: 'x' })
    blindLancet(solid, { x: -halfL - .4, y: H + 2.8, z: sz * 5.2, w: 1.3, h: 3.5, dir: -1, axis: 'x' })
  }
  // - Lower blind-arcade frieze across the base of the brick gable (7 twin-rhythm niches)
  for (const nz of [-7.5, -5.0, -2.5, 0, 2.5, 5.0, 7.5]) {
    blindLancet(solid, { x: -halfL - .4, y: H + .65, z: nz, w: 1.1, h: 1.7, dir: -1, axis: 'x' })
  }
  // - Grand West Portal & Rose Wheel Window on the lower whitewashed west facade
  roseMedallion(solid, glass, { x: -halfL - .1, y: 10.6, z: 0, r: 1.65, dir: -1, axis: 'x' })
  // Recessed stepped brick Gothic entrance surround + oak double doors + stone steps
  solid.push(
    part(box(1.3, 8.0, 5.8), BRICK, { x: -halfL - .45, y: .4, z: 0 }),
    part(lancetShape(4.6, 6.8, .55, 'x'), BRICK_DARK, { x: -halfL - .95, y: .5, z: 0 }),
    part(lancetShape(3.5, 5.6, .24, 'x'), WOOD_DOOR, { x: -halfL - 1.15, y: .55, z: 0 }),
    // Door center stile & wrought-iron strap hinges
    part(box(.14, 5.1, .16), IRON, { x: -halfL - 1.28, y: .55, z: 0 }),
    ...[1.7, 3.4].map(hy => part(box(.12, .18, 3.1), IRON, { x: -halfL - 1.28, y: hy, z: 0 })),
    // Three wide granite portal steps descending into the hillside
    part(box(1.5, 4.8, 6.4), PLINTH, { x: -halfL - 1.45, y: -4.2, z: 0 }),
    part(box(1.2, 4.4, 7.2), PLINTH_DARK, { x: -halfL - 2.35, y: -4.2, z: 0 }),
    part(box(1.2, 4.0, 8.0), PLINTH, { x: -halfL - 3.25, y: -4.2, z: 0 }),
  )
  // Small flanking Gothic west aisle windows
  for (const sz of [-1, 1]) {
    gothicWindow(solid, glass, { x: -halfL, y: 4.5, z: sz * 6.0, w: 1.9, h: 5.4, side: -1, axis: 'x' })
  }

  // 6. East Choir Gable (+x at x = +halfL): red-brick upper gable, whitewashed cross/lancets & triple choir windows
  solid.push(
    part(gableTri(W + .2, RH + .15, .95, 'x'), BRICK, { x: halfL + .05, y: H }),
    part(box(.55, .85, W + .6), BRICK_DARK, { x: halfL + .15, y: H - .35 }),
    part(cbox(.95, .65, vergeL), BRICK_DARK, { x: halfL + .35, y: H + RH / 2 + .18, z: halfW / 2 + .1, rx: slopeAng }),
    part(cbox(.95, .65, vergeL), BRICK_DARK, { x: halfL + .35, y: H + RH / 2 + .18, z: -halfW / 2 - .1, rx: -slopeAng }),
  )
  crossNiche(solid, { x: halfL + .4, y: H + 8.6, z: 0, h: 4.6, armW: 2.9, stemW: .82, dir: 1, axis: 'x' })
  blindLancet(solid, { x: halfL + .4, y: H + 2.6, z: 0, w: 1.6, h: 4.8, dir: 1, axis: 'x' })
  for (const sz of [-1, 1]) {
    blindLancet(solid, { x: halfL + .4, y: H + 2.6, z: sz * 2.8, w: 1.4, h: 4.0, dir: 1, axis: 'x' })
    blindLancet(solid, { x: halfL + .4, y: H + 2.2, z: sz * 5.4, w: 1.2, h: 2.8, dir: 1, axis: 'x' })
  }
  // Grand triple Gothic choir lancet windows (center tallest)
  gothicWindow(solid, glass, { x: halfL, y: 3.8, z: 0, w: 2.8, h: 8.0, side: 1, axis: 'x' })
  gothicWindow(solid, glass, { x: halfL, y: 4.2, z: -4.4, w: 2.1, h: 6.4, side: 1, axis: 'x' })
  gothicWindow(solid, glass, { x: halfL, y: 4.2, z: 4.4, w: 2.1, h: 6.4, side: 1, axis: 'x' })

  // 7. Projecting South Porch / Weapon-House (Asehuone / Vapenhus) at x = -12.3, z = +10..+16.5
  {
    const px = -12.3, pw = 8.4, pd = 6.8, ph = 9.2, prh = 6.2
    const pz = halfW + pd / 2 - .4
    const pzFront = pz + pd / 2
    solid.push(
      part(box(pw + .9, 6.8, pd + .9), PLINTH, { x: px, y: -5, z: pz }),
      part(box(pw, ph - 1.8, pd), STONE_WHITE, { x: px, y: 1.8, z: pz }),
      part(box(pw + .4, .42, pd + .5), STONE_TRIM, { x: px, y: ph - .28, z: pz }),
      part(gableTri(pw + .1, prh, .65, 'z'), BRICK, { x: px, y: ph, z: pzFront - .22 }),
      ...pitchedRoof(pd + .8, pw, prh, .6, .65, .42, ROOF_DARK, { x: px, y: ph, z: pz - .3, along: 'z' }),
      ...gableCross(px, ph + prh + .15, pzFront + .2, .62, 'z'),
    )
    crossNiche(solid, { x: px, y: ph + 2.1, z: pzFront + .05, h: 2.6, armW: 1.7, stemW: .48, dir: 1, axis: 'z' })
    for (const sx of [-1, 1]) {
      blindLancet(solid, { x: px + sx * 2.1, y: ph + .55, z: pzFront + .05, w: .85, h: 1.8, dir: 1, axis: 'z' })
    }
    // South porch arched entrance + stone steps
    solid.push(
      part(lancetShape(3.1, 4.9, .45, 'z'), BRICK, { x: px, y: .4, z: pzFront + .1 }),
      part(lancetShape(2.2, 4.1, .22, 'z'), WOOD_DOOR, { x: px, y: .45, z: pzFront + .24 }),
      part(box(4.6, 4.6, 1.8), PLINTH_DARK, { x: px, y: -4.2, z: pzFront + .95 }),
    )
  }

  // 8. Projecting North Sacristy (Sakristia) at x = +11.1, z = -10..-16.2
  {
    const sx = 11.1, sw = 8.0, sd = 6.4, sh = 8.8, srh = 5.6
    const sz = -(halfW + sd / 2 - .4)
    const szBack = sz - sd / 2
    solid.push(
      part(box(sw + .9, 6.8, sd + .9), PLINTH, { x: sx, y: -5, z: sz }),
      part(box(sw, sh - 1.8, sd), STONE_WARM, { x: sx, y: 1.8, z: sz }),
      part(box(sw + .4, .4, sd + .5), STONE_TRIM, { x: sx, y: sh - .25, z: sz }),
      part(gableTri(sw + .1, srh, .65, 'z'), BRICK, { x: sx, y: sh, z: szBack + .22 }),
      ...pitchedRoof(sd + .8, sw, srh, .55, .6, .4, ROOF_DARK, { x: sx, y: sh, z: sz + .3, along: 'z' }),
    )
    blindLancet(solid, { x: sx, y: sh + 1.0, z: szBack - .05, w: 1.15, h: 2.8, dir: -1, axis: 'z' })
    for (const dx of [-1.9, 1.9]) {
      blindLancet(solid, { x: sx + dx, y: sh + .6, z: szBack - .05, w: .8, h: 1.6, dir: -1, axis: 'z' })
    }
    gothicWindow(solid, glass, { x: sx, y: 3.6, z: szBack, w: 1.6, h: 3.6, side: -1, axis: 'z' })
  }

  const g = new THREE.Group()
  g.name = 'cathedralBody'
  g.add(mesh(merge(solid), MAT.vc))
  if (glass.length) g.add(mesh(merge(glass), cathedralGlassMat(), { shadow: false }))
  return g
}

// Separate medieval-stone and 18th-century wooden bell tower (Klockstapel / Kellotapuli)
function buildBellTower() {
  const solid = []

  // 1. Heavy granite foundation plinth (skirted -6u into hill slope)
  solid.push(
    part(box(11.4, 8.0, 11.4), PLINTH, { y: -6 }),
    part(box(11.8, .48, 11.8), PLINTH_DARK, { y: 1.8 }),
  )

  // 2. Square whitewashed medieval stone lower tower (y = 2.0..12.6)
  const W = 10.2, H1 = 10.6
  solid.push(
    part(box(W, H1, W), STONE_WHITE, { y: 2.0 }),
    // Projecting upper cornice beneath the flared wooden belfry roof
    part(box(W + .9, .55, W + .9), STONE_TRIM, { y: 12.2 }),
  )
  // Corner stone quoins
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let q = 0; q < 4; q++) {
      solid.push(part(box(1.15, 1.35, 1.15), STONE_TRIM, { x: sx * (W / 2 - .48), y: 2.5 + q * 2.35, z: sz * (W / 2 - .48) }))
    }
  }
  // Recessed arched timber door & granite steps on +z face
  const hz = W / 2
  solid.push(
    part(lancetShape(2.9, 4.8, .48, 'z'), BRICK, { y: 1.2, z: hz + .12 }),
    part(lancetShape(2.1, 4.0, .24, 'z'), WOOD_DOOR, { y: 1.25, z: hz + .26 }),
    part(box(4.2, 5.4, 1.7), PLINTH_DARK, { y: -4.2, z: hz + .85 }),
    part(box(4.8, 4.9, 1.2), PLINTH, { y: -4.2, z: hz + 1.85 }),
  )
  // Deep-set narrow medieval stone slit windows on the other 3 faces (lower zone)
  for (const [wx, wz, nx, nz, rot] of [[0, -hz - .05, 0, -1, 'z'], [hz + .05, 0, 1, 0, 'x'], [-hz - .05, 0, -1, 0, 'x']]) {
    const bw = rot === 'z' ? 1.05 : .24, bd = rot === 'z' ? .24 : 1.05
    solid.push(
      part(box(bw + .45, 2.5, bd + .45), STONE_TRIM, { x: wx, y: 4.1, z: wz }),
      part(box(bw, 2.0, bd), WOOD_DARK, { x: wx + nx * .14, y: 4.35, z: wz + nz * .14 }),
    )
  }
  // Four prominent round white-and-gold tower clock faces (kellotaulut) on the upper whitewashed stone walls
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    const cx = Math.sin(a), cz = Math.cos(a)
    const clX = cx * (hz + .14), clZ = cz * (hz + .14), clY = 9.45
    const rot = i % 2 === 0 ? { rx: Math.PI / 2 } : { rz: Math.PI / 2 }
    solid.push(
      part(disc(1.52, .22, 16), GOLD, { x: clX, y: clY, z: clZ, ...rot }),
      part(disc(1.36, .26, 16), IRON, { x: clX + cx * .02, y: clY, z: clZ + cz * .02, ...rot }),
      part(disc(1.22, .30, 16), CLOCK_FACE, { x: clX + cx * .04, y: clY, z: clZ + cz * .04, ...rot }),
      // Clock hands (10:10) + center boss
      part(cbox(i % 2 === 0 ? .13 : .10, .92, i % 2 === 0 ? .10 : .13), IRON, { x: clX + cx * .20, y: clY + .28, z: clZ + cz * .20 }),
      part(cbox(i % 2 === 0 ? .72 : .10, .12, i % 2 === 0 ? .10 : .72), IRON, { x: clX + cx * .20 + (i % 2 === 0 ? .24 : 0), y: clY + .08, z: clZ + cz * .20 + (i % 2 === 0 ? 0 : .24) }),
      part(disc(.14, .34, 8), GOLD, { x: clX + cx * .06, y: clY, z: clZ + cz * .06, ...rot }),
    )
  }

  // 3. Flared 18th-century dark-shingle roof skirt transitioning square stone base to octagonal belfry
  solid.push(
    part(cyl(5.1, 8.2, 2.4, 4), ROOF_DARK, { y: 12.6, ry: Math.PI / 4 }),
    part(cyl(4.2, 5.3, 2.4, 4), ROOF_TRIM, { y: 14.9, ry: Math.PI / 4 }),
    // White moulded transition collar
    part(cyl(4.35, 4.5, .42, 8), STONE_WHITE, { y: 17.1, ry: Math.PI / 8 }),
  )

  // 4. Octagonal whitewashed 18th-century timber belfry stage (y = 17.4..23.2)
  const bR = 3.95, bH = 5.6
  solid.push(
    part(cyl(bR, bR, bH, 8), STONE_WHITE, { y: 17.4, ry: Math.PI / 8 }),
    // Classical overhanging cornice ring above belfry
    part(cyl(bR + .65, bR + .35, .55, 8), STONE_TRIM, { y: 22.8, ry: Math.PI / 8 }),
  )
  // 8 corner pilasters on the octagonal belfry
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8
    solid.push(part(box(.42, bH + .1, .42), STONE_TRIM, { x: Math.cos(a) * (bR + .05), y: 17.4, z: Math.sin(a) * (bR + .05), ry: -a }))
  }
  // 4 tall arched louvered sound openings (ljudgluggar) with bronze church bells visible inside + 4 round clock faces
  const faceR = bR * Math.cos(Math.PI / 8)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    const cx = Math.sin(a), cz = Math.cos(a)
    const ox = cx * (faceR + .06), oz = cz * (faceR + .06)
    const lx = cx * (faceR + .18), lz = cz * (faceR + .18)
    // Dark recessed arched sound opening + white surround
    solid.push(
      part(box(2.2, 3.6, .24), STONE_TRIM, { x: ox, y: 18.0, z: oz, ry: a }),
      part(box(1.65, 3.1, .28), WOOD_DARK, { x: lx, y: 18.2, z: lz, ry: a }),
    )
    // Horizontal timber louver slats
    for (let s = 0; s < 4; s++) {
      solid.push(part(box(1.55, .14, .22), ROOF_TRIM, { x: cx * (faceR + .26), y: 18.5 + s * .55, z: cz * (faceR + .26), ry: a }))
    }
    // Glinting bronze bell suspended inside upper arch
    solid.push(part(cone(.45, .75, 8), BRONZE, { x: cx * (faceR - .1), y: 20.3, z: cz * (faceR - .1) }))
  }

  // 5. Tiered Baroque dark octagonal cupola, lantern collar, slender spire, gilded orb & tall wrought-iron cross
  solid.push(
    part(cyl(3.2, 4.85, 2.3, 8), ROOF_DARK, { y: 23.3, ry: Math.PI / 8 }),
    part(cyl(1.65, 3.35, 2.4, 8), ROOF_TRIM, { y: 25.5, ry: Math.PI / 8 }),
    part(cyl(1.75, 1.75, .45, 8), ROOF_COPPER, { y: 27.8, ry: Math.PI / 8 }),
    part(cone(1.55, 3.8, 8), ROOF_DARK, { y: 28.2, ry: Math.PI / 8 }),
    // Gilded copper finial orb + tall cross spire
    part(ball(.55, 1), GOLD, { y: 32.1 }),
    part(cyl(.13, .16, 4.2, 6), IRON, { y: 32.3 }),
    part(box(2.5, .24, .24), IRON, { y: 35.1 }),
    part(box(.24, .24, 2.5), IRON, { y: 35.1 }),
  )

  const g = new THREE.Group()
  g.name = 'bellTower'
  g.add(mesh(merge(solid), MAT.vc))
  g.position.set(...BELL_TOWER_POS)
  return g
}

export function cathedral() {
  const g = new THREE.Group()
  g.name = 'cathedral'
  g.add(buildMainCathedral())
  g.add(buildBellTower())
  return g
}
