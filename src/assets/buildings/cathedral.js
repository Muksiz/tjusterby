// Borgå Cathedral (Borgå domkyrka / Porvoon tuomiokirkko) and its separate bell tower (klockstapel) to the south-west.
// Architectural details inspired by the real 15th-century Master of Pernå cathedral and 18th-century belfry:
// - Grey granite plinth, whitewashed stone nave walls, stepped exterior buttresses, tall Gothic pointed-arch stained-glass windows
// - Iconic medieval red-brick west and east gables with whitewashed recessed cross, lancet blind-arch and rose niches, plus stepped brick verges
// - Grand west portal with stone steps & rose wheel window, projecting south weapon-house porch (asehuone), and north sacristy (sakristia)
// - Steep dark-shingle medieval roof with ridge beam and wrought-iron gable crosses
// - Detached bell tower with whitewashed stone base, copper dome, clock lantern and gilded weathercock.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, ball, mesh, MAT, NIGHT_MATS } from '../../world/kit.js'
import { CHURCH_WALLS } from '../../world/oldstreets.js'
import { standardMat } from '../../world/material.js'
import { KIND, facade, kindsOf } from '../../world/facade.js'

export const BELL_TOWER_POS = [-31, 0, 19]

const STONE_WHITE = 0xf1ece0
const STONE_WARM = 0xe7e0d1
const STONE_TRIM = 0xd9d1c2
const PLINTH = 0x7b776f
const PLINTH_DARK = 0x64615a
const BRICK = 0x994231
const BRICK_DARK = 0x7a3224
const NICHE_WHITE = 0xf6f2e8
const ROOF_DARK = 0x342f2b
const ROOF_TRIM = 0x3d4248
const ROOF_COPPER = 0x3b4d47
const WOOD_DOOR = 0x4c3323
const WOOD_DARK = 0x2a231e
const IRON = 0x26292c
const GOLD = 0xdba942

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

// The church and its tower: rendered walls, brick gables, granite below and shingles above
const PAINTS = [[STONE_WHITE, KIND.plaster], [STONE_WARM, KIND.plaster], [PLINTH, KIND.stone], [BRICK, KIND.brick], [ROOF_DARK, KIND.shingles]]
let _mat = null
function masonry(parts) {
  const geo = merge(parts)
  geo.setAttribute('facade', new THREE.Float32BufferAttribute(kindsOf(geo.attributes.color.array, PAINTS), 1))
  return mesh(geo, _mat ??= facade(standardMat({ vertexColors: true, roughness: MAT.vc.roughness, metalness: MAT.vc.metalness })))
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

  // 4. Steep medieval dark-shingle roof + eaves overhang + gable crosses
  solid.push(...pitchedRoof(L, W, RH, .9, 1.15, .58, ROOF_DARK, { y: H }))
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
  // Long white cross through the arcade, paired quatrefoils and the
  // continuous white band of brick rings seen from the river.
  const faceX = -halfL - .55
  const white = (z, y, w, h, out = .04) => solid.push(part(box(.09, h, w), NICHE_WHITE, { x: faceX - out, y: H + y, z }))
  white(0, .35, .48, 13.2)
  white(0, 7.8, 9.2, .34, .06)
  white(0, .3, 17.4, 1.32, .02)
  for (let i = -5; i <= 5; i++) {
    const z = i * 1.51
    solid.push(part(new THREE.TorusGeometry(.56, .122, 4, 12), BRICK_DARK, { x: faceX - .085, y: H + .96, z, ry: Math.PI / 2 }))
  }
  for (const sign of [-1, 1]) {
    white(sign * 4.36, 7.58, .24, .8)
    for (const [offset, y] of [[0, 10.1], [0, 9.1], [-.55, 9.6], [.55, 9.6]]) {
      solid.push(part(disc(.59, .1, 12), NICHE_WHITE, { x: faceX - .06, y: H + y, z: sign * (2.18 + offset), rz: Math.PI / 2 }))
    }
    for (const [z, w, h] of [[1.52, .94, 5.24], [3.18, .94, 5.24], [4.78, .8, 5.04], [5.56, .8, 3.73], [6.34, .8, 2.46]]) {
      solid.push(part(lancetShape(w, h, .12, 'x'), NICHE_WHITE, { x: faceX - .05, y: H + 2.05, z: sign * z }))
    }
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

  // Granite courses with dark coping and taller white gateposts.
  for (const { x, z, w, d } of CHURCH_WALLS) {
    solid.push(part(box(w, 4.14, d), PLINTH, { x, y: -3, z }),
      part(box(w + .13, .18, d + .13), PLINTH_DARK, { x, y: 1.14, z }))
    const along = w > d, n = Math.round(Math.max(w, d) / 1.65)
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n - .5
      solid.push(part(box(along ? w / n - .06 : .84, .45, along ? .84 : d / n - .06),
        i % 2 ? 0x908a80 : 0x85817c, { x: x + (along ? w * t : 0), y: .62, z: z + (along ? 0 : d * t) }))
    }
  }
  for (const [x, z] of [[-27, -3.5], [-27, 3.5], [-15.5, 19], [-9.5, 15], [-13, -12.5], [-9, -15]]) {
    solid.push(part(box(1.3, 4.35, 1.3), STONE_WHITE, { x, y: -2, z }),
      part(box(1.56, .24, 1.56), ROOF_TRIM, { x, y: 2.35, z }),
      part(cyl(.14, 1.13, .64, 4), ROOF_DARK, { x, y: 2.59, z, ry: Math.PI / 4 }))
  }

  const g = new THREE.Group()
  g.name = 'cathedralBody'
  g.add(masonry(solid))
  if (glass.length) g.add(mesh(merge(glass), cathedralGlassMat(), { shadow: false }))
  return g
}

// Separate medieval-stone and 18th-century wooden bell tower (Klockstapel / Kellotapuli)
function buildBellTower(cross = false) {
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
      part(box(bw, 2.0, bd), WOOD_DARK, { x: wx + nx * .28, y: 4.35, z: wz + nz * .28 }),
    )
  }
  // Copper roof of the bell chamber. Its four gabled sound openings project
  // through the dome, below the much narrower clock lantern.
  const copper = 0x417064, seam = 0x31534e
  const tiers = (profile, sides) => {
    for (let i = 1; i < profile.length; i++) {
      const [y, r] = profile[i - 1], [top, rt] = profile[i]
      solid.push(part(cyl(rt, r, top - y, sides), copper, { y, ry: Math.PI / sides }))
    }
  }
  solid.push(part(cyl(7.9, 8.45, .8, 4), seam, { y: 12.6, ry: Math.PI / 4 }))
  tiers([[13.2, 6.15], [14, 5.75], [16.4, 5.38], [18, 4.7], [19, 3.75], [19.6, 2.45]], 12)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, dx = Math.sin(a), dz = Math.cos(a)
    const at = (depth, y) => ({ x: dx * depth, y, z: dz * depth, ry: a })
    solid.push(
      part(box(3, 3.45, 2.1), STONE_WHITE, at(4.65, 13.35)),
      part(box(2.54, 3.24, .12), WOOD_DARK, at(5.71, 13.37)),
      part(gableTri(3.2, 1.65, 2.4, 'z'), copper, at(4.62, 16.8)),
      part(gableTri(2.94, 1.5, .12, 'z'), STONE_WHITE, at(5.84, 16.8)),
      part(gableTri(2.24, 1.12, .12, 'z'), WOOD_DOOR, at(5.92, 16.8)),
    )
    for (let j = 0; j < 5; j++) solid.push(part(box(2.48, .1, .14), ROOF_TRIM, at(5.8, 13.7 + j * .55)))
  }

  // Dark dials with a gilt rim on the white, chamfered clock stage.
  solid.push(part(cyl(2.53, 2.53, 3.45, 8), STONE_WHITE, { y: 19.55, ry: Math.PI / 8 }))
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, dx = Math.sin(a), dz = Math.cos(a)
    const face = (r, depth, color) => part(disc(r, .1, 24), color, { x: dx * depth, y: 21.3, z: dz * depth, ...(
      i % 2 ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 }) })
    solid.push(face(1.43, 2.42, GOLD), face(1.28, 2.5, IRON))
    const mark = (angle, distance, length, width) => {
      const u = Math.sin(angle) * distance
      const bar = cbox(width, length, .08).rotateZ(-angle)
      solid.push(part(bar, GOLD, { x: dx * 2.58 + dz * u, z: dz * 2.58 - dx * u, y: 21.3 + Math.cos(angle) * distance, ry: a }))
    }
    for (let j = 0; j < 12; j++) mark(j * Math.PI / 6, 1.1, .23, .09)
    mark(-1, .32, .78, .12)
    mark(1, .46, 1.04, .09)
  }

  // Swept copper crown, gilded ball and weathercock.
  tiers([[22.95, 3.45], [24.3, 2.54], [25.65, 2.06], [27.4, 2.22],
    [28.65, 2.05], [29.65, 1.54], [30.8, .54], [32, .14]], 12)
  if (cross) solid.push(
    part(ball(.4, 1), GOLD, { y: 32.2 }),
    part(cbox(.4, 3.8, .4), GOLD, { y: 34 }),
    part(cbox(2.45, .4, .4), GOLD, { y: 34.6 }),
  )
  else solid.push(
    part(ball(.45, 1), GOLD, { y: 32.2 }),
    part(cyl(.06, .09, 3.4, 6), IRON, { y: 32 }),
    part(ball(.48, 1), GOLD, { x: -.3, y: 33.4, sz: .28 }),
    part(ball(.27, 1), GOLD, { x: -.76, y: 33.97, sz: .5 }),
    part(cbox(.22, .7, .12), GOLD, { x: -.63, y: 33.76, rz: .36 }),
    part(cbox(.82, .42, .16), GOLD, { x: .27, y: 33.65, rz: .58 }),
    part(ball(.17, 1), GOLD, { y: 35.4 }),
  )

  const g = new THREE.Group()
  g.name = 'bellTower'
  g.add(masonry(solid))
  g.position.set(...BELL_TOWER_POS)
  return g
}

// the bell tower alone, standing at the origin (the trailer's museum model, cinematics/trailer/reels/diorama.js)
export function bellTowerModel() {
  const g = buildBellTower(true)
  g.position.set(0, 0, 0)
  return g
}

export function cathedral() {
  const g = new THREE.Group()
  g.name = 'cathedral'
  g.add(buildMainCathedral())
  g.add(buildBellTower())
  return g
}
