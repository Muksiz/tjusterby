// Detailed 1:1 metre A-frame house architecture for the player's starting home (world/homeworld.js):
// charcoal vertical-board exterior, steep brown standing-seam roof with genuinely cut-out large roof skylights
// (casting real sunlight and volumetric sunbeams inside!), glazed front & back gables, exposed pine rafters,
// loft mezzanine balcony, wide-plank honey pine floor, tiled bathroom, and pale aspen Finnish sauna shell.
import * as THREE from 'three/webgpu'
import { materialOpacity, smoothstep, uv } from 'three/tsl'
import { outdoorFinish, rainGlass, spanPart } from './finish.js'
import { HOME_LAYOUT } from '../../world/homeplan.js'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl } from '../../world/kit.js'

const CHARCOAL = 0x2f3336
const CHARCOAL_TRIM = 0x222528
const ROOF_BROWN = 0x5d3a2e
const ROOF_SEAM = 0x3b251e
const PLINTH = 0x6b6761
const WHITE_TRIM = 0xf4efe2
const WALL_WARM = 0xf3ede0
const CEILING_SPRUCE = 0xe8d9be
const RAFTER_OAK = 0x9c6e42
const DECK_WOOD = 0x8f7252
const BATH_TILE = 0xd8dce0
const BATH_FLOOR_A = 0x767d82
const BATH_FLOOR_B = 0x6c7378
const SAUNA_ASPEN = 0xdcb47e
const SAUNA_ASPEN_ALT = 0xd3a972
const METAL_DARK = 0x32363a

// Build a non-indexed triangle geometry from raw vertex triplets (for custom sloped roof / gable polygons)
function polyGeo(pts) {
  const v = []
  for (let i = 1; i < pts.length - 1; i++) v.push(...pts[0], ...pts[i], ...pts[i + 1])
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g
}

// Extruded quad panel between 4 corners (a, b, c, d) in CCW order seen from front, with thickness t along normal
function addSlab(parts, a, b, c, d, thick, colorFront, colorBack = colorFront, colorEdge = colorBack) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), vc = new THREE.Vector3(...c), vd = new THREE.Vector3(...d)
  const n = new THREE.Vector3().subVectors(vb, va).cross(new THREE.Vector3().subVectors(vc, va)).normalize()
  const off = n.clone().multiplyScalar(thick)
  const a2 = va.clone().sub(off).toArray(), b2 = vb.clone().sub(off).toArray()
  const c2 = vc.clone().sub(off).toArray(), d2 = vd.clone().sub(off).toArray()
  parts.push(part(polyGeo([a, b, c, d]), colorFront))
  parts.push(part(polyGeo([d2, c2, b2, a2]), colorBack))
  parts.push(part(polyGeo([a, a2, b2, b]), colorEdge))
  parts.push(part(polyGeo([b, b2, c2, c]), colorEdge))
  parts.push(part(polyGeo([c, c2, d2, d]), colorEdge))
  parts.push(part(polyGeo([d, d2, a2, a]), colorEdge))
}

// Build a single sloped A-frame roof panel with rectangular skylight cutouts!
// side = -1 (-X slope) or +1 (+X slope). holes = [{ t0, t1, z0, z1 }] in slope-fraction t∈[0,1] (0=eave, 1=ridge)
function addSlopedRoof(opaque, glass, side, holes) {
  const { x1, z0, z1, kneeY, ridgeY } = HOME_LAYOUT.house
  const halfW = x1 // 4.8
  const overX = 0.48, overZ = 0.42
  const eaveX = side * (halfW + overX)
  const slopeDx = -side * halfW, slopeDy = ridgeY - kneeY
  const slopeLen = Math.hypot(slopeDx, slopeDy)
  // Extend eave slightly down along the slope line
  const eaveY = kneeY - (overX / halfW) * slopeDy
  const thick = 0.24

  // Parametric point on the outer roof surface: t=0 at eave overhang, t=1 at ridge
  const pt = (t, z) => [eaveX + (0 - eaveX) * t, eaveY + (ridgeY - eaveY) * t, z]

  // Partition (t, z) into non-overlapping rectangles around the skylight holes
  const zMin = z0 - overZ, zMax = z1 + overZ
  const zCuts = [zMin, zMax]
  for (const h of holes) zCuts.push(h.z0, h.z1)
  zCuts.sort((a, b) => a - b)
  const uniqZ = zCuts.filter((v, i) => i === 0 || v - zCuts[i - 1] > 1e-4)

  for (let zi = 0; zi < uniqZ.length - 1; zi++) {
    const za = uniqZ[zi], zb = uniqZ[zi + 1], zm = (za + zb) / 2
    const active = holes.filter(h => zm > h.z0 && zm < h.z1).sort((a, b) => a.t0 - b.t0)
    const spans = []
    let cur = 0
    for (const h of active) {
      if (h.t0 > cur) spans.push([cur, h.t0])
      cur = Math.max(cur, h.t1)
    }
    if (cur < 1) spans.push([cur, 1])

    for (const [ta, tb] of spans) {
      const p00 = pt(ta, za), p10 = pt(tb, za), p11 = pt(tb, zb), p01 = pt(ta, zb)
      if (side < 0) addSlab(opaque, p00, p01, p11, p10, thick, ROOF_BROWN, CEILING_SPRUCE, CHARCOAL_TRIM)
      else addSlab(opaque, p00, p10, p11, p01, thick, ROOF_BROWN, CEILING_SPRUCE, CHARCOAL_TRIM)
    }
  }

  // Standing seams on the exterior roof surface (skipping skylight openings)
  const seamCount = 18
  for (let i = 1; i < seamCount; i++) {
    const z = zMin + (zMax - zMin) * i / seamCount
    const hit = holes.find(h => z > h.z0 - 0.08 && z < h.z1 + 0.08)
    const segs = hit ? [[0.02, hit.t0 - 0.01], [hit.t1 + 0.01, 0.99]] : [[0.02, 0.99]]
    for (const [ta, tb] of segs) {
      if (tb <= ta + 0.02) continue
      const a = pt(ta, z), b = pt(tb, z)
      const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 + 0.025
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      const rz = Math.atan2(b[1] - a[1], b[0] - a[0])
      opaque.push(part(box(len, 0.04, 0.035), ROOF_SEAM, { x: cx, y: cy, z, rz }))
    }
  }

  // Build deep warm-pine skylight frames, dark flashing, mullions, and clear glass panes for each hole
  for (const h of holes) {
    const a = pt(h.t0, h.z0), b = pt(h.t1, h.z0)
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, cz = (h.z0 + h.z1) / 2
    const slen = Math.hypot(b[0] - a[0], b[1] - a[1])
    const zw = h.z1 - h.z0
    const rz = side < 0 ? Math.atan2(b[1] - a[1], b[0] - a[0]) : Math.atan2(a[1] - b[1], a[0] - b[0])
    // Outer metal flashing frame
    opaque.push(part(box(slen + 0.16, 0.14, 0.12), METAL_DARK, { x: cx, y: cy + 0.02, z: h.z0, rz }))
    opaque.push(part(box(slen + 0.16, 0.14, 0.12), METAL_DARK, { x: cx, y: cy + 0.02, z: h.z1, rz }))
    const botX = a[0], botY = a[1], topX = b[0], topY = b[1]
    opaque.push(part(box(0.12, 0.16, zw + 0.16), METAL_DARK, { x: botX, y: botY + 0.02, z: cz, rz }))
    opaque.push(part(box(0.12, 0.16, zw + 0.16), METAL_DARK, { x: topX, y: topY + 0.02, z: cz, rz }))
    // Inner pine light-well lining & sleek mullion bar
    opaque.push(part(box(slen - 0.04, 0.24, 0.07), RAFTER_OAK, { x: cx, y: cy - 0.1, z: h.z0 + 0.04, rz }))
    opaque.push(part(box(slen - 0.04, 0.24, 0.07), RAFTER_OAK, { x: cx, y: cy - 0.1, z: h.z1 - 0.04, rz }))
    opaque.push(part(box(0.06, 0.06, zw - 0.08), WHITE_TRIM, { x: cx, y: cy - 0.03, z: cz, rz }))
    // Clear skylight glass pane
    glass.push(part(box(slen - 0.08, 0.025, zw - 0.08), 0xc8e8f5, { x: cx, y: cy - 0.02, z: cz, rz }))
  }
  return slopeLen
}

// Build a triangular gable wall (front or back) with rectangular/triangular window & door openings
function addGableWall(opaque, glass, zPos, isFront) {
  const { x1, floorY, kneeY, ridgeY } = HOME_LAYOUT.house
  const W = x1 // 4.8
  const t = 0.22
  const roofYAt = x => kneeY + (1 - Math.abs(x) / W) * (ridgeY - kneeY)
  const dir = isFront ? 1 : -1
  const zIn = zPos - dir * t / 2
  const zOut = zPos + dir * t / 2

  // Helper: rectangular wall piece (exterior charcoal, interior warm off-white)
  const wallBox = (xa, xb, ya, yb, innerColor = WALL_WARM) => {
    const w = xb - xa, h = yb - ya
    if (w <= 0.01 || h <= 0.01) return
    const cx = (xa + xb) / 2
    opaque.push(part(box(w, h, t * 0.55), CHARCOAL, { x: cx, y: ya, z: zPos + dir * (t * 0.225) }))
    opaque.push(part(box(w, h, t * 0.45), innerColor, { x: cx, y: ya, z: zPos - dir * (t * 0.275) }))
  }
  // Helper: right-triangular/trapezoidal wall piece under the sloped roof edge
  const slopedPiece = (xa, xb, yBot, innerColor = WALL_WARM) => {
    if (xb - xa <= 0.01) return
    const ya = roofYAt(xa), yb = roofYAt(xb)
    if (Math.max(ya, yb) <= yBot + 0.01) return
    const ptsOut = [[xa, yBot, zOut], [xb, yBot, zOut], [xb, Math.max(yBot, yb), zOut], [xa, Math.max(yBot, ya), zOut]]
    const ptsIn = [[xa, yBot, zIn], [xb, yBot, zIn], [xb, Math.max(yBot, yb), zIn], [xa, Math.max(yBot, ya), zIn]]
    if (isFront) {
      opaque.push(part(polyGeo(ptsOut), CHARCOAL))
      opaque.push(part(polyGeo([...ptsIn].reverse()), innerColor))
    } else {
      opaque.push(part(polyGeo([...ptsOut].reverse()), CHARCOAL))
      opaque.push(part(polyGeo(ptsIn), innerColor))
    }
  }
  const addWindow = (xa, xb, ya, yb, mullionX = 1, mullionY = 1) => {
    const w = xb - xa, h = yb - ya, cx = (xa + xb) / 2, cy = (ya + yb) / 2
    // White frame jambs, sill, lintel
    opaque.push(part(box(w + 0.14, 0.09, t + 0.08), WHITE_TRIM, { x: cx, y: ya - 0.04, z: zPos }))
    opaque.push(part(box(w + 0.14, 0.09, t + 0.08), WHITE_TRIM, { x: cx, y: yb - 0.05, z: zPos }))
    opaque.push(part(box(0.09, h, t + 0.06), WHITE_TRIM, { x: xa + 0.04, y: ya, z: zPos }))
    opaque.push(part(box(0.09, h, t + 0.06), WHITE_TRIM, { x: xb - 0.04, y: ya, z: zPos }))
    if (mullionX) opaque.push(part(box(0.055, h, 0.08), WHITE_TRIM, { x: cx, y: ya, z: zPos }))
    if (mullionY) opaque.push(part(box(w, 0.055, 0.08), WHITE_TRIM, { x: cx, y: cy, z: zPos }))
    glass.push(part(box(w - 0.12, h - 0.1, 0.03), 0xc5e4f2, { x: cx, y: ya + 0.05, z: zPos }))
  }

  if (isFront) {
    // Front gable: door opening x∈[-2.25,-0.75] y∈[0.22,2.42], lower right picture window x∈[0.45,3.25] y∈[0.52,2.62],
    // wide upper window x∈[-2.35,2.35] y∈[3.15,4.35], triangular apex glass y∈[4.65,6.45]
    // Ground band (below y = 2.62)
    wallBox(-W, -2.25, floorY, kneeY)
    slopedPiece(-W, -2.25, kneeY)
    wallBox(-2.25, -0.75, 2.42, 3.15) // lintel over front door
    wallBox(-0.75, 0.45, floorY, 3.15) // pier between door and lower window
    wallBox(0.45, 3.25, floorY, 0.52) // sill below lower right window
    wallBox(0.45, 3.25, 2.62, 3.15) // lintel above lower right window
    wallBox(3.25, W, floorY, kneeY)
    slopedPiece(3.25, W, kneeY)
    // Upper band (y = 3.15..4.35) outside upper window
    slopedPiece(-3.4, -2.35, 3.15)
    slopedPiece(2.35, 3.4, 3.15)
    // Spandrel between upper window (4.35) and apex glass (4.65)
    wallBox(-2.15, 2.15, 4.35, 4.65)
    // Outer cheeks beside the apex triangle
    slopedPiece(-2.35, -1.65, 4.35)
    slopedPiece(1.65, 2.35, 4.35)
    // Peak cap above apex window (y = 6.45..7.25)
    opaque.push(part(polyGeo([[-0.65, 6.45, zOut], [0.65, 6.45, zOut], [0, ridgeY, zOut]]), CHARCOAL))
    opaque.push(part(polyGeo([[0.65, 6.45, zIn], [-0.65, 6.45, zIn], [0, ridgeY, zIn]]), WALL_WARM))
    // Apex triangular glass & crisp frame
    glass.push(part(polyGeo([[-1.42, 4.68, zPos], [1.42, 4.68, zPos], [0, 6.42, zPos]]), 0xc5e4f2))
    glass.push(part(polyGeo([[1.42, 4.68, zPos - 0.02], [-1.42, 4.68, zPos - 0.02], [0, 6.42, zPos - 0.02]]), 0xc5e4f2))
    opaque.push(part(box(3.0, 0.08, t + 0.06), WHITE_TRIM, { x: 0, y: 4.62, z: zPos }))
    opaque.push(part(box(0.06, 1.8, 0.09), WHITE_TRIM, { x: 0, y: 4.65, z: zPos }))

    // Windows & open welcoming front door
    addWindow(0.45, 3.25, 0.52, 2.62, 1, 1)
    addWindow(-2.35, 2.35, 3.15, 4.35, 1, 1)
    // Front door casing + door leaf swung open inward to the left so player walks straight in!
    opaque.push(part(box(0.11, 2.25, t + 0.08), CHARCOAL_TRIM, { x: -2.25, y: floorY, z: zPos }))
    opaque.push(part(box(0.11, 2.25, t + 0.08), CHARCOAL_TRIM, { x: -0.75, y: floorY, z: zPos }))
    opaque.push(part(box(1.62, 0.11, t + 0.08), CHARCOAL_TRIM, { x: -1.5, y: 2.42, z: zPos }))
    // Swung-open dark timber door leaf with narrow side window & silver lever handle
    opaque.push(part(box(0.07, 2.15, 1.38), 0x3b2a20, { x: -2.18, y: floorY + 0.02, z: zPos - 0.72 }))
    opaque.push(part(box(0.09, 0.04, 0.16), 0xc7ced1, { x: -2.18, y: floorY + 1.05, z: zPos - 1.24 }))
    glass.push(part(box(0.09, 1.35, 0.24), 0xb8dce8, { x: -2.18, y: floorY + 0.62, z: zPos - 0.52 }))

  } else {
    // Back gable (z = -5.8):
    // - Double terrace patio doors open at x∈[-1.15, 1.15], y∈[0.22, 2.55]
    // - Left back wall (x∈[-4.8, -1.15]): warm aspen sauna interior wall!
    // - Right back wall (x∈[1.15, 4.8]): solid warm gallery wall behind the wide bed & Toyota Supra oil painting!
    // - Big bright upper gable window x∈[-2.2, 2.2], y∈[3.35, 4.75] flooding the interior with garden light!
    wallBox(-W, -1.15, floorY, kneeY, SAUNA_ASPEN)
    slopedPiece(-W, -2.05, kneeY, SAUNA_ASPEN)
    wallBox(-2.05, -1.15, kneeY, 3.35, SAUNA_ASPEN)
    // Solid right gallery wall behind the wide bed & Supra painting, with vertical oak slat accent behind headboard
    wallBox(1.15, W, floorY, kneeY, WALL_WARM)
    slopedPiece(2.05, W, kneeY, WALL_WARM)
    wallBox(1.15, 2.05, kneeY, 3.35)
    // Vertical decorative oak accent slats framing the wide bed wall (kept clear behind painting canvas!)
    for (let sx = 1.35; sx <= 4.15; sx += 0.18) {
      opaque.push(part(box(0.06, 1.25, 0.03), 0xb88c5c, { x: sx, y: floorY, z: zIn + 0.02 }))
    }
    // Lintel over back patio double doors
    wallBox(-1.15, 1.15, 2.55, 3.35, WALL_WARM)
    // Upper gable wall above upper window
    opaque.push(part(polyGeo([[2.2, 4.75, zOut], [-2.2, 4.75, zOut], [0, ridgeY, zOut]]), CHARCOAL))
    opaque.push(part(polyGeo([[-2.2, 4.75, zIn], [2.2, 4.75, zIn], [0, ridgeY, zIn]]), WALL_WARM))
    // Big luminous upper back gable window
    addWindow(-2.05, 2.05, 3.35, 4.75, 1, 0)
    // Back patio double-door framing & wide open glass terrace doors swung outward onto the back deck!
    opaque.push(part(box(0.11, 2.35, t + 0.08), WHITE_TRIM, { x: -1.15, y: floorY, z: zPos }))
    opaque.push(part(box(0.11, 2.35, t + 0.08), WHITE_TRIM, { x: 1.15, y: floorY, z: zPos }))
    opaque.push(part(box(2.42, 0.11, t + 0.08), WHITE_TRIM, { x: 0, y: 2.55, z: zPos }))
    for (const side of [-1, 1]) {
      const dx = side * 1.12
      opaque.push(part(box(0.07, 2.28, 0.09), WHITE_TRIM, { x: dx, y: floorY + 0.02, z: zPos - 0.1 }))
      opaque.push(part(box(0.07, 2.28, 0.09), WHITE_TRIM, { x: dx, y: floorY + 0.02, z: zPos - 1.05 }))
      opaque.push(part(box(0.07, 0.12, 1.02), WHITE_TRIM, { x: dx, y: floorY + 0.02, z: zPos - 0.58 }))
      opaque.push(part(box(0.07, 0.1, 1.02), WHITE_TRIM, { x: dx, y: floorY + 2.2, z: zPos - 0.58 }))
      glass.push(part(box(0.03, 2.08, 0.88), 0xc5e4f2, { x: dx, y: floorY + 0.14, z: zPos - 0.58 }))
    }
  }
}

// Build complete A-frame architectural shell, interior floors/walls/rafters/loft, bathroom & sauna structure, and sunbeams
export function buildHomeArchitecture() {
  const { house, frontDeck, backDeck, bathroom, sauna } = HOME_LAYOUT
  const opaque = []
  const glass = []
  const warmGlow = []
  const { x0, x1, z0, z1, floorY, kneeY, ridgeY } = house

  // 1. Stone foundation plinth & front/back wooden decks with steps
  opaque.push(part(box(x1 - x0 + 0.25, floorY + 0.35, z1 - z0 + 0.25), PLINTH, { x: 0, y: -0.35, z: 0 }))
  // Front wooden deck + steps + iconic wooden bench on right side
  for (let i = 0; i < 8; i++) {
    const pz = frontDeck.z0 + 0.11 + i * 0.22
    opaque.push(part(box(x1 - x0 + 0.1, 0.08, 0.2), i % 2 ? DECK_WOOD : 0x826649, { x: 0, y: floorY - 0.08, z: pz }))
  }
  opaque.push(part(box(x1 - x0, floorY - 0.08, frontDeck.z1 - frontDeck.z0 - 0.1), 0x5c4734, { x: 0, y: 0, z: (frontDeck.z0 + frontDeck.z1) / 2 }))
  // Front steps
  opaque.push(part(box(2.6, 0.12, 0.35), DECK_WOOD, { x: -1.5, y: 0, z: frontDeck.z1 + 0.18 }))
  opaque.push(part(box(2.6, 0.06, 0.35), 0x826649, { x: -1.5, y: 0, z: frontDeck.z1 + 0.52 }))
  // Iconic front deck wooden bench (right of door)
  opaque.push(part(box(2.1, 0.07, 0.48), 0xb88c58, { x: 2.25, y: floorY + 0.44, z: frontDeck.z0 + 0.72 }))
  for (const bx of [1.4, 3.1]) opaque.push(part(box(0.1, 0.44, 0.42), 0x705136, { x: bx, y: floorY, z: frontDeck.z0 + 0.72 }))

  // Back wooden patio deck + wide steps into backyard
  for (let i = 0; i < 11; i++) {
    const pz = backDeck.z1 - 0.11 - i * 0.215
    opaque.push(part(box(x1 - x0 + 0.1, 0.08, 0.2), i % 2 ? DECK_WOOD : 0x826649, { x: 0, y: floorY - 0.08, z: pz }))
  }
  opaque.push(part(box(x1 - x0, floorY - 0.08, backDeck.z1 - backDeck.z0 - 0.1), 0x5c4734, { x: 0, y: 0, z: (backDeck.z0 + backDeck.z1) / 2 }))
  opaque.push(part(box(3.2, 0.13, 0.36), DECK_WOOD, { x: 0, y: 0, z: backDeck.z0 - 0.18 }))
  opaque.push(part(box(3.2, 0.06, 0.36), 0x826649, { x: 0, y: 0, z: backDeck.z0 - 0.54 }))
  // Low cozy patio railing along back deck ends (wide open middle to lawn)
  for (const [rx0, rx1] of [[-4.75, -1.75], [1.75, 4.75]]) {
    const rw = rx1 - rx0, rcx = (rx0 + rx1) / 2
    opaque.push(part(box(rw, 0.07, 0.09), 0x6b5039, { x: rcx, y: floorY + 0.82, z: backDeck.z0 + 0.08 }))
    for (const px of [rx0 + 0.06, rcx, rx1 - 0.06]) {
      opaque.push(part(box(0.09, 0.84, 0.09), 0x5c4330, { x: px, y: floorY, z: backDeck.z0 + 0.08 }))
    }
  }

  // Bathroom slate tile floor (checker subtlety)
  const tileS = 0.45
  for (let tx = bathroom.x0 + 0.1; tx < bathroom.x1 - 0.05; tx += tileS) {
    for (let tz = bathroom.z0; tz < bathroom.z1; tz += tileS) {
      const ix = Math.round(tx / tileS), iz = Math.round(tz / tileS)
      opaque.push(part(box(tileS - 0.012, 0.045, tileS - 0.012), (ix + iz) % 2 ? BATH_FLOOR_A : BATH_FLOOR_B, {
        x: tx + tileS / 2, y: floorY - 0.018, z: tz + tileS / 2,
      }))
    }
  }

  // Sauna wooden duckboard slatted floor over dark wet base
  opaque.push(part(box(sauna.x1 - sauna.x0, 0.03, sauna.z1 - sauna.z0), 0x54595e, {
    x: (sauna.x0 + sauna.x1) / 2, y: floorY - 0.01, z: (sauna.z0 + sauna.z1) / 2,
  }))
  for (let sx = sauna.x0 + 0.28; sx < sauna.x1 - 0.2; sx += 0.16) {
    opaque.push(part(box(0.12, 0.028, sauna.z1 - sauna.z0 - 0.3), SAUNA_ASPEN, {
      x: sx, y: floorY + 0.01, z: (sauna.z0 + sauna.z1) / 2,
    }))
  }

  // 3. Left & right vertical knee walls (charcoal outside, warm off-white/tile/aspen inside)
  for (const side of [-1, 1]) {
    const wx = side * (x1 - 0.11)
    opaque.push(part(box(0.13, kneeY - floorY + 0.1, z1 - z0), CHARCOAL, { x: side * (x1 - 0.065), y: floorY, z: 0 }))
    opaque.push(part(box(0.11, kneeY - floorY, z1 - z0), WALL_WARM, { x: side * (x1 - 0.175), y: floorY, z: 0 }))
    // Crisp white baseboards inside
    opaque.push(part(box(0.03, 0.12, z1 - z0 - 0.3), WHITE_TRIM, { x: wx - side * 0.13, y: floorY, z: 0 }))
  }
  // Vertical board-and-batten exterior texture strips along the gables and knee walls
  for (let bz = z0 + 0.3; bz < z1 - 0.2; bz += 0.42) {
    for (const side of [-1, 1]) {
      opaque.push(part(box(0.03, kneeY - floorY, 0.05), CHARCOAL_TRIM, { x: side * (x1 + 0.01), y: floorY, z: bz }))
    }
  }

  // 4. Steep A-frame sloped roofs WITH HUGE GENUINELY CUT-OUT SKYLIGHTS!
  // Left (-X) slope: TWO huge iconic skylights matching the screenshots!
  const leftSkylights = [
    { t0: 0.23, t1: 0.77, z0: -2.85, z1: -0.25 },
    { t0: 0.23, t1: 0.77, z0: 0.45, z1: 3.15 },
  ]
  // Right (+X) slope: one large skylight in the front living zone (leaving the back roof solid for the chimney!)
  const rightSkylights = [
    { t0: 0.28, t1: 0.76, z0: 0.65, z1: 3.25 },
  ]
  addSlopedRoof(opaque, glass, -1, leftSkylights)
  addSlopedRoof(opaque, glass, 1, rightSkylights)
  // Dark ridge cap beam running along the roof peak
  opaque.push(part(box(0.24, 0.18, z1 - z0 + 0.9), CHARCOAL_TRIM, { x: 0, y: ridgeY + 0.02, z: 0 }))

  // 5. Front and back gables with cut-out windows & open doors
  addGableWall(opaque, glass, z1, true)
  addGableWall(opaque, glass, z0, false)

  // Charcoal battens stop at the casings. Let the raised timber catch the raking sun.
  for (const side of [-1, 1]) {
    for (let i = -22; i <= 22; i++) {
      const x = i * .21, top = ridgeY - Math.abs(x) * (ridgeY - kneeY) / x1 - .08
      const strip = (base, end) => {
        const h = Math.min(end, top) - base
        if (h > 0) opaque.push(part(box(.045, h, .046), 0x404547, { x, y: base, z: side * 5.928 }))
      }
      if (side < 0) {
        if (Math.abs(x) > 1.23) strip(floorY, 3.28)
        else strip(2.68, 3.28)
        strip(Math.abs(x) > 2.13 ? 3.28 : 4.83, top)
      } else {
        if (x < -2.34 || x > -.64 && x < .36 || x > 3.34) strip(floorY, 3.06)
        else strip(2.72, 3.06)
        if (Math.abs(x) > 2.44) strip(3.06, top)
      }
    }
    const x = side * 1.58
    opaque.push(part(box(.22, .45, .12), CHARCOAL_TRIM, { x, y: 1.72, z: -6 }))
    warmGlow.push(part(box(.14, .29, .1), 0xffe6af, { x, y: 1.8, z: -6.08 }))
    for (let j = 0; j < 4; j++) opaque.push(part(box(.18, .018, .12), METAL_DARK, { x, y: 1.8 + j * .096, z: -6.09 }))
  }

  // 6. Exposed interior Douglas-fir A-frame structural rafters, ridge beam & collar ties
  opaque.push(part(box(0.2, 0.28, z1 - z0 - 0.2), RAFTER_OAK, { x: 0, y: ridgeY - 0.34, z: 0 }))
  const rafterZs = [-5.4, -3.55, -0.05, 3.45, 5.4]
  const slopeAngle = Math.atan2(ridgeY - kneeY, x1)
  const rafterLen = Math.hypot(x1, ridgeY - kneeY) - 0.25
  for (const rz of rafterZs) {
    for (const side of [-1, 1]) {
      opaque.push(part(box(rafterLen, 0.18, 0.15), RAFTER_OAK, {
        x: side * (x1 / 2 - 0.12), y: (kneeY + ridgeY) / 2 - 0.48, z: rz, rz: -side * slopeAngle,
      }))
    }
    // Horizontal collar tie high up in the cathedral peak
    opaque.push(part(box(4.6, 0.16, 0.14), RAFTER_OAK, { x: 0, y: 4.55, z: rz }))
  }

  // 7. Architectural front loft mezzanine balcony (visual warmth + books + fairy lights + trailing ivy!)
  const loftY = 3.22, loftZ0 = 3.55, loftZ1 = 5.62, loftW = 6.2
  opaque.push(part(box(loftW, 0.18, loftZ1 - loftZ0), RAFTER_OAK, { x: 0, y: loftY, z: (loftZ0 + loftZ1) / 2 }))
  // Vertical oak balustrade railing along the loft edge
  opaque.push(part(box(loftW, 0.07, 0.08), RAFTER_OAK, { x: 0, y: loftY + 0.95, z: loftZ0 + 0.05 }))
  for (let bx = -loftW / 2 + 0.15; bx <= loftW / 2 - 0.15; bx += 0.26) {
    opaque.push(part(box(0.035, 0.86, 0.035), 0xb88b5b, { x: bx, y: loftY + 0.14, z: loftZ0 + 0.05 }))
  }
  // Books & woven basket sitting up on the loft floor (visible looking up!)
  opaque.push(part(cyl(0.28, 0.22, 0.34, 10), 0xc7a46c, { x: -1.4, y: loftY + 0.18, z: loftZ0 + 0.65 }))
  for (let b = 0; b < 6; b++) {
    const bCols = [0x8c3a2b, 0x3b5c4d, 0xd4a445, 0x435772, 0xc77d50, 0x6b4c5e]
    opaque.push(part(box(0.06, 0.28 + (b % 2) * 0.05, 0.22), bCols[b], { x: 1.0 + b * 0.07, y: loftY + 0.18, z: loftZ0 + 0.5 }))
  }
  // Warm glowing fairy light bulbs along the loft railing
  for (let fx = -2.7; fx <= 2.7; fx += 0.45) {
    warmGlow.push(part(box(0.045, 0.045, 0.045), 0xffe4a8, { x: fx, y: loftY + 0.88 - Math.abs(Math.sin(fx * 2)) * 0.08, z: loftZ0 + 0.01 }))
  }

  // 8. Bathroom & Finnish Sauna enclosed interior walls (back-left suite)
  const bWallH = 2.68 // neat flat ceiling over the bathroom & sauna (giving cozy enclosure + storage top!)
  // Bathroom east wall (x = -1.35), with open doorway at z∈[-2.75, -1.75]
  opaque.push(part(box(0.14, bWallH, -2.75 - sauna.z0), WALL_WARM, { x: bathroom.x1 - 0.07, y: floorY, z: (sauna.z0 - 2.75) / 2 }))
  opaque.push(part(box(0.14, bWallH, bathroom.z1 - (-1.75)), WALL_WARM, { x: bathroom.x1 - 0.07, y: floorY, z: (-1.75 + bathroom.z1) / 2 }))
  opaque.push(part(box(0.14, bWallH - 2.1, 1.04), WALL_WARM, { x: bathroom.x1 - 0.07, y: floorY + 2.1, z: -2.25 }))
  // Crisp wood bathroom doorway jambs & lintel
  opaque.push(part(box(0.18, 2.12, 0.06), RAFTER_OAK, { x: bathroom.x1 - 0.07, y: floorY, z: -2.75 }))
  opaque.push(part(box(0.18, 2.12, 0.06), RAFTER_OAK, { x: bathroom.x1 - 0.07, y: floorY, z: -1.75 }))
  opaque.push(part(box(0.18, 0.07, 1.08), RAFTER_OAK, { x: bathroom.x1 - 0.07, y: floorY + 2.1, z: -2.25 }))
  // Bathroom north wall (z = -1.55)
  opaque.push(part(box(bathroom.x1 - bathroom.x0, bWallH, 0.14), WALL_WARM, {
    x: (bathroom.x0 + bathroom.x1) / 2, y: floorY, z: bathroom.z1 - 0.07,
  }))
  // Interior light ceramic tiles on bathroom walls
  opaque.push(part(box(0.03, 2.35, bathroom.z1 - bathroom.z0 - 0.1), BATH_TILE, {
    x: bathroom.x0 + 0.06, y: floorY, z: (bathroom.z0 + bathroom.z1) / 2,
  }))
  opaque.push(part(box(bathroom.x1 - bathroom.x0 - 0.16, 2.35, 0.03), BATH_TILE, {
    x: (bathroom.x0 + bathroom.x1) / 2, y: floorY, z: bathroom.z1 - 0.15,
  }))
  // Flat ceiling slab over bathroom & sauna (tucked cleanly under the A-frame slope)
  opaque.push(part(box(bathroom.x1 - bathroom.x0 + 0.1, 0.14, bathroom.z1 - sauna.z0), RAFTER_OAK, {
    x: (bathroom.x0 + bathroom.x1) / 2, y: floorY + bWallH, z: (sauna.z0 + bathroom.z1) / 2,
  }))
  // Warm aspen tongue-and-groove horizontal paneling inside the Finnish Sauna!
  for (let sy = 0; sy < 14; sy++) {
    const py = floorY + 0.06 + sy * 0.185
    const col = sy % 2 ? SAUNA_ASPEN : SAUNA_ASPEN_ALT
    // Sauna east interior wall
    opaque.push(part(box(0.04, 0.17, sauna.z1 - sauna.z0 - 0.08), col, {
      x: sauna.x1 - 0.16, y: py, z: (sauna.z0 + sauna.z1) / 2,
    }))
    // Sauna left knee wall
    if (py < kneeY + 0.2) {
      opaque.push(part(box(0.04, 0.17, sauna.z1 - sauna.z0 - 0.08), col, {
        x: sauna.x0 + 0.05, y: py, z: (sauna.z0 + sauna.z1) / 2,
      }))
    }
    // Sauna back wall paneling
    opaque.push(part(box(sauna.x1 - sauna.x0 - 0.22, 0.17, 0.04), col, {
      x: (sauna.x0 + sauna.x1) / 2, y: py, z: sauna.z0 + 0.08,
    }))
  }
  // Sauna bronze-tinted glass wall & swung-open glass door (between bathroom and sauna at z = -3.6)
  opaque.push(part(box(0.08, bWallH, 0.08), RAFTER_OAK, { x: -2.48, y: floorY, z: sauna.z1 }))
  opaque.push(part(box(0.08, bWallH, 0.08), RAFTER_OAK, { x: -1.48, y: floorY, z: sauna.z1 }))
  opaque.push(part(box(sauna.x1 - sauna.x0 - 0.1, 0.09, 0.09), RAFTER_OAK, { x: (sauna.x0 + sauna.x1) / 2, y: floorY + 2.15, z: sauna.z1 }))
  const saunaGlass = []
  // Fixed sauna glass panel (x = -4.6..-2.48)
  saunaGlass.push(part(box(2.06, 2.1, 0.03), 0xb88b5a, { x: -3.54, y: floorY + 0.04, z: sauna.z1 }))
  // Open sauna glass door swung slightly into bathroom with vertical wooden pull handle
  saunaGlass.push(part(box(0.03, 2.04, 0.88), 0xb88b5a, { x: -2.45, y: floorY + 0.06, z: sauna.z1 + 0.46 }))
  opaque.push(part(box(0.06, 0.36, 0.05), RAFTER_OAK, { x: -2.45, y: floorY + 0.95, z: sauna.z1 + 0.78 }))

  // Rails between the collar ties carry the pendant and suspended planters.
  for (const x of [-1.65, 1.65]) {
    opaque.push(part(box(.065, .065, 9.1), RAFTER_OAK, { x, y: 4.49, z: .95 }))
  }
  for (const x of [-2.65, 2.65]) {
    const z = 6.05
    opaque.push(part(box(.215, .34, .18), METAL_DARK, { x, y: 1.9, z }))
    warmGlow.push(part(box(.15, .235, .09), 0xffe7b6, { x, y: 1.95, z: z + .08 }))
    opaque.push(part(box(.27, .036, .255), METAL_DARK, { x, y: 2.23, z }))
  }

  // 9. Chimney stack rising above the right roof slope (matching the exterior screenshots!)
  opaque.push(part(box(0.68, 2.2, 0.68), 0x7b4c3d, { x: 3.15, y: 4.1, z: 0.35 }))
  opaque.push(part(box(0.82, 0.12, 0.82), CHARCOAL_TRIM, { x: 3.15, y: 6.3, z: 0.35 }))
  // Black insulated flue pipe rising cleanly from the wood stove up through the ceiling
  opaque.push(part(cyl(.1, .1, .72, 12), METAL_DARK, { x: 3.9, y: 1.15, z: .35 }))
  opaque.push(spanPart([3.9, 1.84, .35], [3.15, 2.59, .35], .104, METAL_DARK))
  opaque.push(part(cyl(.1, .1, 1.6, 12), METAL_DARK, { x: 3.15, y: 2.55, z: .35 }))

  // Assemble meshes (minimal draw calls!)
  const group = new THREE.Group()
  group.name = 'home-architecture'

  const mainMat = standardMat({ vertexColors: true, roughness: 0.78, metalness: 0.04 })
  const finish = outdoorFinish(mainMat, true)
  const mainMesh = new THREE.Mesh(merge(opaque), mainMat)
  mainMesh.castShadow = true
  mainMesh.receiveShadow = true
  group.add(mainMesh)

  const glassMat = standardMat({
    color: 0xdaf0fa, roughness: 0.06, metalness: 0.18, transparent: true, opacity: 0.24, side: THREE.DoubleSide,
  })
  const glassMesh = new THREE.Mesh(merge(glass), glassMat)
  glassMesh.castShadow = false
  glassMesh.receiveShadow = false
  const beads = rainGlass(glassMesh)
  const bronze = new THREE.Mesh(merge(saunaGlass), standardMat({
    vertexColors: true, transparent: true, depthWrite: false, opacity: .31, roughness: .12,
  }))
  group.add(glassMesh, bronze)

  const glowMat = standardMat({
    vertexColors: true, roughness: 0.3, emissive: 0xffc872, emissiveIntensity: 1.5,
  })
  const glowMesh = new THREE.Mesh(merge(warmGlow), glowMat)
  glowMesh.castShadow = false
  group.add(glowMesh)

  // 10. Volumetric natural sunlight shafts (god-rays) streaming diagonally through the big tilted skylights!
  const beams = buildSunbeams(leftSkylights, rightSkylights)
  const beamMat = new THREE.MeshBasicNodeMaterial({
    color: 0xfff0c4,
    vertexColors: true,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const edge = uv().x.sub(.5).abs()
  beamMat.opacityNode = materialOpacity.mul(smoothstep(.22, .5, edge).oneMinus()).mul(smoothstep(0, .28, uv().y))
  beamMat.forceSinglePass = true
  const sunbeams = new THREE.Mesh(beams.geometry, beamMat)
  sunbeams.frustumCulled = false
  sunbeams.castShadow = false
  sunbeams.receiveShadow = false
  group.add(sunbeams)

  // 11. Warm Scandinavian wide-plank pine wood-grain overlay texture on the living/bedroom floor
  const floorTex = makePineFloorTexture()
  const floorMat = standardMat({ map: floorTex, roughness: 0.56, metalness: 0.02 })
  const floorRightGeo = new THREE.PlaneGeometry(x1 - bathroom.x1 - 0.1, z1 - z0 - 0.25).rotateX(-Math.PI / 2)
  const floorRight = new THREE.Mesh(floorRightGeo, floorMat)
  floorRight.position.set((bathroom.x1 + x1) / 2 - 0.05, floorY + 0.004, 0)
  floorRight.receiveShadow = true
  const floorFrontLeftGeo = new THREE.PlaneGeometry(bathroom.x1 - x0 - 0.12, z1 - bathroom.z1 - 0.12).rotateX(-Math.PI / 2)
  const floorFrontLeft = new THREE.Mesh(floorFrontLeftGeo, floorMat)
  floorFrontLeft.position.set((x0 + bathroom.x1) / 2 + 0.06, floorY + 0.004, (bathroom.z1 + z1) / 2 - 0.04)
  floorFrontLeft.receiveShadow = true
  // One continuous grain across both panels, including the staggered end joints.
  for (const panel of [floorRight, floorFrontLeft]) {
    const { uv, position } = panel.geometry.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i,
      (position.getX(i) + panel.position.x) / 2.16, (position.getZ(i) + panel.position.z) / 3.8)
  }
  group.add(floorRight, floorFrontLeft)

  // 12. Floating golden sunlight dust motes lazily drifting inside the skylight sunbeams!
  const moteCount = 64
  const motePos = new Float32Array(moteCount * 3)
  const moteBase = new Float32Array(moteCount * 4) // x0, y0, z0, phase
  let ms = 77416
  const mr = () => { ms = (Math.imul(ms, 1664525) + 1013904223) >>> 0; return ms / 4294967296 }
  for (let i = 0; i < moteCount; i++) {
    const mx = -2.4 + mr() * 5.2
    const my = floorY + 0.5 + mr() * 4.2
    const mz = -3.4 + mr() * 6.8
    moteBase[i * 4] = mx; moteBase[i * 4 + 1] = my; moteBase[i * 4 + 2] = mz; moteBase[i * 4 + 3] = mr() * Math.PI * 2
    motePos[i * 3] = mx; motePos[i * 3 + 1] = my; motePos[i * 3 + 2] = mz
  }
  const moteGeo = new THREE.BufferGeometry()
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3))
  const moteMat = new THREE.PointsMaterial({
    color: 0xfff0c4, size: 0.045, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  const motes = new THREE.Points(moteGeo, moteMat)
  group.add(motes)

  function update(clock, climate, reduce) {
    finish(climate)
    const sunStrength = climate.direct * Math.min(1, Math.max(0, (climate.y - .16) * 3))
    beamMat.opacity = .034 * sunStrength
    sunbeams.visible = beamMat.opacity > .002
    if (sunbeams.visible) beams.project(climate)
    beads.update(climate)

    motes.visible = !reduce && sunStrength > 0.2
    if (!motes.visible) return
    moteMat.opacity = 0.45 * sunStrength
    const attr = moteGeo.attributes.position
    for (let i = 0; i < moteCount; i++) {
      const ph = moteBase[i * 4 + 3]
      attr.setXYZ(
        i,
        moteBase[i * 4] + Math.sin(clock * 0.35 + ph) * 0.22,
        moteBase[i * 4 + 1] + Math.sin(clock * 0.25 + ph * 1.7) * 0.18,
        moteBase[i * 4 + 2] + Math.cos(clock * 0.3 + ph * 1.3) * 0.2,
      )
    }
    attr.needsUpdate = true
  }

  return {
    group, sunbeams, beamMat, glowMat, update,
    dispose() {
      beads.dispose()
      floorTex.dispose(); floorMat.dispose(); floorRightGeo.dispose(); floorFrontLeftGeo.dispose()
      moteGeo.dispose(); moteMat.dispose()
    },
  }
}

// Procedural warm Scandinavian honey-pine plank wood-grain canvas texture (no external requests)
function makePineFloorTexture() {
  const cv = document.createElement('canvas')
  cv.width = 512; cv.height = 512
  const c = cv.getContext('2d')
  const planks = 8, pw = 512 / planks
  const tones = ['#c89b67', '#c1925e', '#cfa370', '#bc8c57', '#c69864', '#cba06c', '#bf905c', '#c99c68']
  let s = 41601
  const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
  for (let i = 0; i < planks; i++) {
    c.fillStyle = tones[i % tones.length]
    c.fillRect(i * pw, 0, pw, 512)
    // Subtle organic wood grain streaks
    for (let g = 0; g < 26; g++) {
      const gx = i * pw + 2 + r() * (pw - 4)
      c.strokeStyle = r() < 0.5 ? 'rgba(128,84,42,0.12)' : 'rgba(240,214,174,0.10)'
      c.lineWidth = 1 + r() * 2
      c.beginPath()
      c.moveTo(gx, 0)
      c.bezierCurveTo(gx + (r() - 0.5) * 6, 170, gx + (r() - 0.5) * 6, 340, gx, 512)
      c.stroke()
    }
    // Warm pine knots
    if (r() < 0.65) {
      c.fillStyle = 'rgba(116,74,38,0.22)'
      c.beginPath(); c.ellipse(i * pw + 14 + r() * (pw - 28), 60 + r() * 390, 4 + r() * 3, 9 + r() * 6, 0, 0, Math.PI * 2); c.fill()
    }
    // Crisp dark plank groove
    c.fillStyle = 'rgba(84,54,28,0.34)'
    c.fillRect(i * pw, 0, 1.5, 512)
    c.fillRect(i * pw, 35 + r() * 440, pw, 1.2)
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

// Fade a set of translucent slices along the same rays that cast the window shadows.
// Clip at the opposite roof plane and gables so the shafts never extend into the garden.
function buildSunbeams(left, right) {
  const { x1, z1, kneeY, ridgeY, floorY } = HOME_LAYOUT.house
  const slope = (ridgeY - kneeY) / x1
  const origins = [], coords = []
  for (const side of [-1, 1]) for (const h of side < 0 ? left : right) {
    for (let i = 1; i <= 6; i++) {
      const x = side * (x1 + .48) * (1 - h.t0 - (h.t1 - h.t0) * i / 7)
      const y = ridgeY - Math.abs(x) * slope
      for (const corner of [0, 1, 2, 0, 2, 3]) {
        origins.push(x, y, corner === 0 || corner === 3 ? h.z0 + .09 : h.z1 - .09)
        coords.push(+(corner === 1 || corner === 2), +(corner >= 2))
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  const pos = new THREE.Float32BufferAttribute(origins, 3)
  const color = new THREE.Float32BufferAttribute(new Float32Array(origins.length), 3)
  geometry.setAttribute('position', pos)
  geometry.setAttribute('color', color)
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2))
  let lastX, lastZ
  function project({ x, y, z }) {
    if (x === lastX && z === lastZ) return
    lastX = x
    lastZ = z
    for (let i = 0; i < pos.count; i++) {
      const end = coords[i * 2 + 1]
      const a = origins[3 * i], b = origins[3 * i + 1], d = origins[3 * i + 2]
      const incidence = y + Math.sign(a) * slope * x
      const k = end ? Math.min((b - floorY) / y, (z1 + d * Math.sign(z)) / Math.abs(z),
        (ridgeY - b + a * Math.sign(x) * slope) / Math.max(.001, Math.abs(x) * slope - y), 8) : 0
      pos.setXYZ(i, a - x * k, b - y * k, d - z * k)
      const light = end ? 0 : Math.min(1, Math.max(0, incidence - .18))
      color.setXYZ(i, light, light, light)
    }
    pos.needsUpdate = color.needsUpdate = true
  }
  return { geometry, project }
}
