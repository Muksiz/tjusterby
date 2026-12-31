// The player's superbike, a detailed BMW S1000RR (K67 M Motorsport livery: Light White with M Blue, Light Blue,
// Racing Red, sculpted shark-nose fairings, carbon M aero winglets, twin LED headlights, gold USD forks,
// dual drilled rotors, exposed inline-4 with Akrapovic titanium exhaust, hollow race tail, and the exact same
// player model that drives Näste's van). +X forward, +Y up, +Z right, in metres (2.07 m long, 1.46 m wheelbase).
// Exposes the standard player-vehicle userData handles so firstperson.js drives, leans, wheelies, crashes and parks it.
import * as THREE from 'three/webgpu'
import { MAT, merge, mesh, part } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { between, workerHead } from '../people/worker.js'
import { addBeams } from './lights.js'
import { createBackfire } from './backfire.js'
import { block, carMaterials, disc, plate } from './playercar.js'
import { roundel } from './roundel.js'

export const S1000RR_WHITE = 0xf0f3f6
export const S1000RR_BLUE = 0x1664c0
export const S1000RR_CYAN = 0x3ba4e8
export const S1000RR_RED = 0xd9232a

const WHITE = S1000RR_WHITE, BLUE = S1000RR_BLUE, CYAN = S1000RR_CYAN, RED = S1000RR_RED
const CARBON = 0x1a1e24, CARBON_HI = 0x282e37, FRAME = 0x303640, ENGINE = 0x262b33, BLACK = 0x0d1014
const GOLD = 0xc99c38, CHROME = 0xdce4ec, TITANIUM = 0xb8c0c8, HEADER = 0x9b8d78, TYRE = 0x141518
const SEAT = 0x181b20, DISC = 0x9ea8b2, CALIPER = 0x1c5ec9, CHAIN = 0xc49c3c
// Exact Näste van driver palette (src/assets/oil/driver.js)
const DRIVER_BLUE = 0x1f4f9c, DRIVER_BAND = 0xf5ac27, DRIVER_GLOVE = 0xd29132, DRIVER_BOOT = 0x181b24

// Real K67 BMW S1000RR geometry (metres)
export const MOTO = {
  frontAxle: .74,
  rearAxle: -.72,
  radius: .315,
  rake: .415, // 23.8 deg steering head rake
  head: [.46, .91],
  eye: [-.22, 1.31, 0],
  halfLen: 1.04,
  roofY: 1.18,
}

// ---------- watertight geometry builders ----------
const _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vc = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0)

function rod(a, b, r0, r1, c, seg = 10) {
  _va.set(...a); _vb.set(...b); _vc.copy(_vb).sub(_va)
  const len = _vc.length()
  const g = new THREE.CylinderGeometry(r1, r0, len, seg)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, _vc.normalize()))
  g.translate((a[0] + b[0]) * .5, (a[1] + b[1]) * .5, (a[2] + b[2]) * .5)
  return part(g, c)
}

// Watertight loft between closed cross-section rings ordered along +X (from rear to front).
// Each ring is an array of [x, y, z] vertices ordered clockwise when looking along +X (so normals always point outward).
// Optional per-quad colorFn(sectionIdx, vertIdx) paints stripes directly onto the sculpted hull with zero z-fighting!
function loft(rings, defaultColor, colorFn = null, capBack = true, capFront = true) {
  const pos = [], col = [], C = new THREE.Color()
  const pushTri = (a, b, c, hex) => {
    C.setHex(hex)
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])
    col.push(C.r, C.g, C.b, C.r, C.g, C.b, C.r, C.g, C.b)
  }
  const n = rings[0].length
  // Verify ring winding orientation once from first band's outward normal vs ring centroid so no lofted mesh is ever inside-out.
  let flip = false
  {
    const r0 = rings[0], r1 = rings[1], ctr = [0, 0, 0]
    for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) ctr[k] += (r0[j][k] + r1[j][k]) / (2 * n)
    let dotSum = 0
    for (let j = 0; j < n; j++) {
      const a = r0[j], b = r0[(j + 1) % n], c = r1[(j + 1) % n]
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
      dotSum += nx * (a[0] - ctr[0]) + ny * (a[1] - ctr[1]) + nz * (a[2] - ctr[2])
    }
    flip = dotSum < 0
  }
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i], r1 = rings[i + 1]
    for (let j = 0; j < n; j++) {
      const jn = (j + 1) % n
      const a = r0[j], b = r0[jn], c = r1[jn], d = r1[j]
      const hex = colorFn ? (colorFn(i, j) ?? defaultColor) : defaultColor
      if (flip) { pushTri(a, c, b, hex); pushTri(a, d, c, hex) }
      else { pushTri(a, b, c, hex); pushTri(a, c, d, hex) }
    }
  }
  const cap = (ring, reverse, hex) => {
    const ctr = [0, 0, 0]
    for (const p of ring) { ctr[0] += p[0]; ctr[1] += p[1]; ctr[2] += p[2] }
    ctr[0] /= n; ctr[1] /= n; ctr[2] /= n
    const rev = flip ? !reverse : reverse
    for (let j = 0; j < n; j++) {
      const a = ring[j], b = ring[(j + 1) % n]
      if (rev) pushTri(ctr, b, a, hex); else pushTri(ctr, a, b, hex)
    }
  }
  if (capBack) cap(rings[0], false, colorFn ? (colorFn(-1, 0) ?? defaultColor) : defaultColor)
  if (capFront) cap(rings[rings.length - 1], true, colorFn ? (colorFn(rings.length, 0) ?? defaultColor) : defaultColor)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

// Helper to build a symmetric closed ring around Z = 0 from right-half profile points [[y, z], ...] (top-center to bottom-center).
// Returns clockwise-around-+X ring: top-center -> right side down -> bottom-center -> left side up.
function symRing(x, rightProfile) {
  const ring = []
  for (let i = 0; i < rightProfile.length; i++) ring.push([x, rightProfile[i][0], rightProfile[i][1]])
  for (let i = rightProfile.length - 2; i >= 1; i--) ring.push([x, rightProfile[i][0], -rightProfile[i][1]])
  return ring
}

// Smooth curved thin-shell mudguard or fairing arch hugging a wheel at (cx, cy) from angle a0 to a1.
function fenderShell(cx, cy, r, halfW, a0, a1, thick, segs, color) {
  const rings = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, a = a0 + (a1 - a0) * t
    const ca = Math.cos(a), sa = Math.sin(a)
    // Taper width slightly toward the leading/trailing tips
    const w = halfW * (.78 + .22 * Math.sin(t * Math.PI))
    const dro = thick * .8
    const ro = r + thick, ri = r
    // Cross-section in radial/Z plane: outer crown -> outer edge -> inner edge -> inner crown
    const pt = (rad, z) => [cx + ca * rad, cy + sa * rad, z]
    // Order clockwise along +a tangent (a decreases or increases: keep consistent outward winding)
    rings.push([
      pt(ro, 0),
      pt(ro - dro * .4, w * .68),
      pt(ro - dro * 1.4, w),
      pt(ri - dro * .8, w),
      pt(ri, 0),
      pt(ri - dro * .8, -w),
      pt(ro - dro * 1.4, -w),
      pt(ro - dro * .4, -w * .68),
    ])
  }
  // Ensure outward normals: if a increases (CCW around +Z), reverse ring sequence so loft tangent aligns with +a
  if (a1 > a0) rings.reverse()
  return loft(rings, color)
}

// Sculpted airfoil winglet (for one side s = ±1)
function winglet(s) {
  // 4 spanwise stations from fairing root out to winglet tip
  const stations = [
    { z: .18, x0: .49, x1: .74, y: .785, th: .018, dy: 0 },
    { z: .25, x0: .48, x1: .72, y: .775, th: .015, dy: -.004 },
    { z: .32, x0: .48, x1: .69, y: .760, th: .012, dy: -.008 },
    { z: .355, x0: .49, x1: .66, y: .745, th: .009, dy: -.010 },
  ]
  const rings = stations.map(st => {
    const z = s * st.z, xm = (st.x0 + st.x1) * .5
    const pts = [
      [st.x1, st.y + st.dy, z],
      [xm, st.y + st.th, z],
      [st.x0, st.y + .018, z],
      [xm, st.y - st.th * .45, z],
    ]
    return s > 0 ? pts : pts.reverse()
  })
  // Endplate vertical fin at the tip
  const endplate = block(CARBON, .575, .748, s * .358, .175, .078, .012, -.12)
  return [loft(rings, CARBON), endplate]
}

// ---------- wheels & brakes ----------
function motoWheel(width, dualDisc) {
  const r = MOTO.radius, rim = .218, hw = width * .5
  const prof = [
    [rim, -hw * .80],
    [r - .062, -hw],
    [r - .030, -hw * .90],
    [r - .010, -hw * .55],
    [r - .002, -hw * .22],
    [r, 0],
    [r - .002, hw * .22],
    [r - .010, hw * .55],
    [r - .030, hw * .90],
    [r - .062, hw],
    [rim, hw * .80],
    [rim, -hw * .80],
  ]
  const parts = [
    part(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), 28).rotateX(Math.PI / 2), TYRE),
    part(new THREE.CylinderGeometry(rim + .004, rim + .004, width * .74, 24, 1, true).rotateX(Math.PI / 2), CARBON),
    disc(CARBON_HI, 0, 0, 0, .056, width * .82),
    disc(CHROME, 0, 0, 0, .022, width * .92),
  ]
  // Crisp BMW M Motorsport rim lip stripes (blue + red segments!)
  for (const s of [-1, 1]) {
    parts.push(
      part(new THREE.RingGeometry(rim - .012, rim + .003, 24, 1, 0, Math.PI * 1.45), BLUE, { z: s * hw * .79, ry: s < 0 ? Math.PI : 0 }),
      part(new THREE.RingGeometry(rim - .012, rim + .003, 12, 1, Math.PI * 1.48, Math.PI * .48), RED, { z: s * hw * .79, ry: s < 0 ? Math.PI : 0 }),
    )
  }
  // 7 forged Y-spokes (split pair per spoke!)
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7
    const r0 = .052, r1 = rim - .008
    for (const d of [-.14, .14]) {
      const a1 = a + d
      parts.push(rod([Math.cos(a) * r0, Math.sin(a) * r0, 0], [Math.cos(a1) * r1, Math.sin(a1) * r1, 0], .012, .009, CARBON_HI, 6))
    }
  }
  // Floating drilled brake rotors with gold inner carriers & bobbins
  const sides = dualDisc ? [-1, 1] : [1]
  for (const s of sides) {
    const dz = s * (hw * .70 + .018)
    const rOut = dualDisc ? .162 : .122, rIn = dualDisc ? .115 : .086
    parts.push(
      part(new THREE.RingGeometry(rIn, rOut, 26), DISC, { z: dz, ry: s < 0 ? Math.PI : 0 }),
      part(new THREE.RingGeometry(rIn, rOut, 26), DISC, { z: dz - s * .005, ry: s > 0 ? Math.PI : 0 }),
      disc(GOLD, 0, 0, dz - s * .0025, rIn - .004, .007),
    )
    // Floating rotor bobbins
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4
      parts.push(disc(CHROME, Math.cos(a) * rIn, Math.sin(a) * rIn, dz - s * .0025, .007, .011))
    }
  }
  // Rear 45-tooth gold sprocket + dark carrier on left (-Z)
  if (!dualDisc) {
    parts.push(
      disc(CHAIN, 0, 0, -(hw * .72 + .022), .118, .010),
      disc(CARBON, 0, 0, -(hw * .72 + .024), .088, .012),
    )
  }
  const g = merge(parts)
  g.computeVertexNormals()
  return g
}

// ---------- steering front assembly (gold USD forks, clamps, carbon mudguard, calipers, clip-ons) ----------
function buildFrontEnd(unhang) {
  const parts = []
  const [hx, hy] = MOTO.head, fx = MOTO.frontAxle, fy = MOTO.radius
  // CNC machined upper & lower triple clamps + steering damper
  parts.push(
    block(CARBON_HI, hx - .01, hy + .008, 0, .078, .024, .232, -MOTO.rake),
    block(CARBON_HI, hx + .068, hy - .155, 0, .076, .034, .232, -MOTO.rake),
    disc(CHROME, hx - .014, hy + .024, 0, .018, .014),
    rod([hx + .04, hy - .13, -.11], [hx + .04, hy - .13, .11], .012, .012, GOLD, 8), // steering damper
  )
  for (const s of [-1, 1]) {
    const z = s * .096
    const top = [hx - .018, hy + .042, z]
    const mid = [hx + (fx - hx) * .60, hy + (fy - hy) * .60, z]
    const bot = [fx, fy, z]
    parts.push(
      // Thick anodized gold USD upper fork leg + chrome inner tube + blue/red top adjuster
      rod(top, mid, .028, .026, GOLD, 14),
      rod(mid, bot, .021, .021, CHROME, 12),
      rod([top[0] - .004, top[1] + .008, z], top, .018, .018, s > 0 ? BLUE : RED, 10),
      // Radial fork bottom lug + M blue 4-piston monobloc caliper + braided brake line
      block(CARBON_HI, fx, fy, z, .062, .068, .036),
      block(CALIPER, fx - .088, fy - .052, s * .080, .060, .102, .050, -.44),
      block(CHROME, fx - .094, fy - .052, s * .106, .026, .055, .008, -.44), // caliper bridge detail
      // Clip-on handlebar + switchgear + textured grip + lever + bar-end weight
      rod([hx - .02, hy - .012, s * .105], [hx - .095, hy - .026, s * .33], .014, .013, CARBON_HI, 8),
      rod([hx - .068, hy - .020, s * .225], [hx - .102, hy - .028, s * .355], .018, .018, BLACK, 10),
      rod([hx - .102, hy - .028, s * .355], [hx - .109, hy - .030, s * .38], .015, .015, CHROME, 8),
      block(CARBON, hx - .062, hy - .018, s * .20, .038, .044, .044, 0, 0, -s * .24),
      rod([hx - .058, hy - .022, s * .22], [hx - .018, hy - .032, s * .345], .006, .005, CHROME, 6),
    )
  }
  // Brake fluid reservoir cup on right clip-on
  parts.push(
    part(new THREE.CylinderGeometry(.020, .018, .038, 12), 0xd8cfb4, { x: hx - .02, y: hy + .035, z: .155 }),
    part(new THREE.CylinderGeometry(.021, .021, .010, 12), BLACK, { x: hx - .02, y: hy + .056, z: .155 }),
  )
  // Smooth curved carbon front mudguard closely hugging the 120/70 front tyre!
  parts.push(fenderShell(fx, fy, MOTO.radius + .014, .072, .72, 2.38, .014, 10, CARBON))
  // Mudguard side fork-mount brackets
  for (const s of [-1, 1]) parts.push(block(CARBON, fx + .01, fy + .14, s * .078, .12, .14, .012, .25))
  parts.push(disc(CHROME, fx, fy, 0, .018, .228))

  const g = merge(parts)
  g.applyMatrix4(unhang)
  g.computeVertexNormals()
  return g
}

// ---------- sculpted watertight bodywork, mechanicals & exhaust ----------
function buildChassis() {
  const paintParts = [], trimParts = [], lamps = [], lights = []
  const rx = MOTO.rearAxle, ry = MOTO.radius

  // 1. SCULPTED SHARK-NOSE & FULL SIDE FAIRING (7 watertight cross-sections from engine waist to sharp beak!)
  const fairingRings = [
    // x = -0.18: rear lower bellypan keel tapering cleanly beneath engine
    symRing(-.18, [[.34, 0], [.33, .14], [.27, .17], [.22, .14], [.20, 0]]),
    // x = 0.08: mid-body behind shark gills (sweeps up toward tank waist & lower bellypan)
    symRing(.08, [[.76, 0], [.75, .17], [.64, .215], [.44, .21], [.28, .175], [.22, 0]]),
    // x = 0.34: broad side fairing flank with BMW roundel & M stripes
    symRing(.34, [[.86, 0], [.85, .20], [.73, .238], [.52, .228], [.34, .185], [.26, 0]]),
    // x = 0.56: fairing nose shoulders behind winglets & headlight cheek
    symRing(.56, [[.98, 0], [.96, .215], [.82, .235], [.62, .215], [.45, .175], [.36, 0]]),
    // x = 0.76: aggressive twin-headlight brow & sculpted chin
    symRing(.76, [[.94, 0], [.92, .175], [.82, .185], [.70, .155], [.60, .115], [.55, 0]]),
    // x = 0.90: sharp K67 shark nose with central Ram-Air snout
    symRing(.90, [[.86, 0], [.85, .105], [.79, .115], [.73, .085], [.69, .055], [.68, 0]]),
    // x = 0.95: tip of the aerodynamic shark beak
    symRing(.95, [[.82, 0], [.815, .045], [.785, .05], [.755, .038], [.74, .022], [.735, 0]]),
  ]
  // Note: symRing with 6 profile points produces 10 vertices per ring (0=top, 1..4=right side, 5=bottom, 6..9=left side).
  // Use 6 points on ALL sections so every ring has 10 vertices!
  fairingRings[0] = symRing(-.18, [[.34, 0], [.33, .12], [.31, .16], [.27, .17], [.22, .13], [.20, 0]])
  const fairingColor = (sec, j) => {
    // Bellypan bottom & rear keel: carbon + racing red accent stripe!
    if (sec === 0) return j === 2 || j === 7 ? RED : CARBON
    if (sec === 1 && (j >= 3 && j <= 6)) return j === 3 || j === 6 ? RED : CARBON
    if (sec === 2 && (j >= 4 && j <= 5)) return CARBON
    // Front snout Ram-Air dark mouth on tip
    if (sec >= 5 && (j === 2 || j === 3 || j === 6 || j === 7)) return BLACK
    if (sec === 6 || sec === 7) return BLACK
    // M Motorsport diagonal stripes sweeping cleanly along the side fairing (sections 1..3)!
    if (sec === 1 && (j === 1 || j === 8)) return BLUE
    if (sec === 1 && (j === 2 || j === 7)) return CYAN
    if (sec === 2 && (j === 1 || j === 8)) return BLUE
    if (sec === 2 && (j === 2 || j === 7)) return CYAN
    if (sec === 2 && (j === 3 || j === 6)) return RED
    if (sec === 3 && (j === 3 || j === 6)) return CARBON_HI
    return WHITE
  }
  paintParts.push(loft(fairingRings, WHITE, fairingColor, true, true))

  // 2. SCULPTED BMW S1000RR FUEL TANK (7 watertight cross-sections: narrow waist -> muscular shoulders -> triple-clamp nose)
  const tankRings = [
    symRing(-.14, [[.81, 0], [.80, .09], [.76, .13], [.70, .12], [.67, 0]]),
    symRing(-.02, [[.90, 0], [.89, .11], [.82, .165], [.72, .145], [.68, 0]]),
    symRing(.10, [[1.01, 0], [1.00, .13], [.91, .215], [.78, .185], [.72, 0]]),
    symRing(.22, [[1.045, 0], [1.035, .14], [.95, .225], [.82, .195], [.76, 0]]),
    symRing(.34, [[1.025, 0], [1.015, .13], [.94, .205], [.84, .175], [.80, 0]]),
    symRing(.44, [[.965, 0], [.955, .095], [.90, .145], [.84, .12], [.82, 0]]),
  ]
  const tankColor = (sec, j) => {
    // Carbon center spine strip on top of the fuel tank (facets 0 and 7 adjacent to top-center)
    if (sec >= 1 && sec <= 4 && (j === 0 || j === 7)) return CARBON
    if (sec === 1 && (j === 1 || j === 6)) return BLUE
    if (sec === 2 && (j === 1 || j === 6)) return BLUE
    if (sec === 2 && (j === 2 || j === 5)) return CYAN
    if (sec === 3 && (j === 2 || j === 5)) return RED
    return WHITE
  }
  paintParts.push(loft(tankRings, WHITE, tankColor, true, true))

  // Billet aluminum fuel filler cap + knee grip pads
  trimParts.push(
    part(new THREE.CylinderGeometry(.044, .048, .016, 16), CHROME, { x: .22, y: 1.046, z: 0, rz: -.08 }),
    part(new THREE.CylinderGeometry(.028, .028, .018, 12), BLACK, { x: .22, y: 1.048, z: 0, rz: -.08 }),
  )

  // 3. RIDER SADDLE (sculpted matte black sport seat)
  const seatRings = [
    symRing(-.44, [[.86, 0], [.85, .105], [.81, .12], [.78, 0]]),
    symRing(-.30, [[.82, 0], [.815, .125], [.77, .14], [.74, 0]]),
    symRing(-.16, [[.81, 0], [.805, .12], [.765, .13], [.73, 0]]),
    symRing(-.08, [[.83, 0], [.825, .09], [.79, .10], [.76, 0]]),
  ]
  trimParts.push(loft(seatRings, SEAT, null, true, true))

  // 4. RAZOR-SHARP UPSWEPT K67 SPLIT RACE TAIL & SOLO COWL (6 watertight cross-sections!)
  const tailRings = [
    symRing(-.96, [[1.01, 0], [1.00, .035], [.97, .042], [.94, .025], [.93, 0]]),
    symRing(-.84, [[1.015, 0], [1.00, .072], [.95, .088], [.89, .058], [.87, 0]]),
    symRing(-.68, [[.995, 0], [.98, .105], [.91, .125], [.84, .085], [.82, 0]]),
    symRing(-.52, [[.95, 0], [.935, .122], [.87, .138], [.80, .10], [.78, 0]]),
    symRing(-.38, [[.875, 0], [.86, .125], [.81, .14], [.76, .105], [.74, 0]]),
  ]
  const tailColor = (sec, j) => {
    if (j === 3 || j === 4) return CARBON // black aerodynamic undertray
    if (sec === 1 && (j === 1 || j === 6)) return BLUE
    if (sec === 2 && (j === 1 || j === 6)) return CYAN
    if (sec === 2 && (j === 2 || j === 5)) return RED
    return WHITE
  }
  paintParts.push(loft(tailRings, WHITE, tailColor, true, true))

  // 5. EXPOSED INLINE-4 ENGINE, RADIATOR, MONOSHOCK, FRAME, SWINGARM, EXHAUST, CHAIN, WINGLETS
  trimParts.push(
    // Dark magnesium engine core, cylinder bank, finned radiator & oil cooler
    block(ENGINE, .05, .49, 0, .42, .34, .34),
    block(CARBON_HI, .18, .64, 0, .24, .14, .33, -.26), // DOHC cylinder head
    block(CARBON, .06, .27, 0, .46, .12, .25), // sump & collector box
    block(FRAME, .41, .55, 0, .065, .28, .33, .22), // finned radiator core
    block(BLACK, .44, .55, 0, .016, .26, .31, .22),
    block(FRAME, .44, .37, 0, .055, .10, .25, .14), // lower oil cooler
    // Rear coil-over monoshock with stacked red spring coils + gold piggyback reservoir
    rod([-.28, .69, 0], [-.44, .44, 0], .014, .014, CHROME, 8),
    rod([-.25, .67, .055], [-.34, .55, .055], .018, .018, GOLD, 8),
    // Tail tidy bracket + TJ-100 license plate
    rod([-.78, .90, 0], [-.96, .71, 0], .016, .013, CARBON, 6),
    block(CARBON, -.965, .69, 0, .014, .135, .178, -.32),
    // Smooth carbon rear tyre hugger hugging the wide 190/55 rear tyre!
    fenderShell(rx, ry, MOTO.radius + .016, .102, 1.05, 2.25, .014, 8, CARBON),
    // Instrument dash housing neatly tucked inside nose fairing
    block(CARBON, .62, .97, 0, .055, .095, .18, -.52),
  )
  // Stacked red rear shock spring coils
  for (let i = 0; i < 6; i++) {
    const t = .18 + i * .12
    trimParts.push(part(new THREE.TorusGeometry(.032, .007, 6, 12).rotateX(Math.PI / 2), RED, {
      x: -.28 - .16 * t, y: .69 - .25 * t, z: 0, rz: -.55,
    }))
  }
  plate(trimParts, -.975, .685, -1, '100', { h: .11, w: .165, band: .022, at: .07, row: .026, line: .012, first: -.048, step: .024, col: .009 })

  // 4 stainless exhaust header downpipes emerging from cylinder head into collector
  for (const z of [-.105, -.035, .035, .105]) {
    trimParts.push(
      rod([.26, .58, z], [.34, .44, z * .9], .017, .017, HEADER, 8),
      rod([.34, .44, z * .9], [.26, .27, z * .65], .017, .017, HEADER, 8),
      rod([.26, .27, z * .65], [.02, .25, z * .45], .017, .019, HEADER, 8),
    )
  }
  // Right-side upswept Akrapovic titanium slip-on muffler + carbon heat shield + carbon outlet cap
  trimParts.push(
    rod([-.06, .25, .13], [-.34, .29, .20], .028, .033, HEADER, 10),
    block(CARBON, -.22, .31, .215, .20, .065, .018, .18), // carbon heel/exhaust heat shield
    rod([-.34, .29, .20], [-.70, .44, .235], .048, .058, TITANIUM, 12), // titanium canister
    rod([-.69, .436, .235], [-.77, .472, .242], .056, .040, CARBON, 12), // carbon endcap
    disc(BLACK, -.775, .474, .243, .032, .012, Math.PI / 2), // dark exhaust bore
    rod([-.48, .70, .145], [-.62, .45, .23], .009, .009, CARBON_HI, 6), // exhaust hanger bracket
  )
  // Left-side gold drive chain + carbon chain guard + tucked kickstand
  trimParts.push(
    rod([-.15, .435, -.132], [rx, ry + .105, -.132], .009, .009, CHAIN, 6),
    rod([-.15, .365, -.132], [rx, ry - .105, -.132], .009, .009, CHAIN, 6),
    block(CARBON, -.44, .475, -.132, .38, .022, .034, -.04), // upper chain guard
    rod([-.14, .24, -.165], [-.40, .22, -.205], .012, .009, CARBON, 6), // folded kickstand
  )

  // Symmetric left/right details: winglets, shark gills, roundels, Flex Frame, swingarm, mirrors, LED eyes & tail
  for (const s of [-1, 1]) {
    trimParts.push(
      ...winglet(s),
      // Iconic S1000RR shark-gill side fairing vents (3 angled carbon louvres!)
      block(BLACK, .21, .63, s * .222, .16, .14, .016, -.22),
      block(WHITE, .24, .67, s * .231, .14, .016, .012, -.28),
      block(WHITE, .21, .63, s * .231, .14, .016, .012, -.28),
      block(WHITE, .18, .59, s * .231, .14, .016, .012, -.28),
      // BMW roundel cleanly mounted on upper side fairing
      roundel(.42, .81, s * .232, .033, s > 0 ? 0 : Math.PI),
      // Cast aluminum twin-spar Flex Frame + trellis subframe
      rod([.44, .88, s * .105], [-.18, .56, s * .148], .034, .028, FRAME, 8),
      rod([.36, .79, s * .118], [-.18, .44, s * .145], .022, .020, FRAME, 6),
      rod([-.18, .56, s * .148], [-.58, .86, s * .105], .018, .015, FRAME, 6),
      rod([-.20, .54, s * .145], [-.46, .81, s * .115], .014, .012, FRAME, 6),
      // Billet rearset bracket, footpeg & heel guard
      block(CHROME, -.26, .42, s * .185, .10, .022, .078),
      block(CARBON, -.22, .47, s * .172, .09, .065, .012, .25),
      // Underslung braced aluminum swingarm + chain adjuster block
      rod([-.19, .41, s * .135], [rx, ry, s * .138], .036, .026, FRAME, 8),
      rod([-.26, .34, s * .135], [rx + .08, ry - .02, s * .138], .024, .018, FRAME, 6),
      block(CARBON_HI, rx, ry, s * .142, .075, .048, .022),
      // Engine crankcase covers (clutch on +Z, stator on -Z)
      disc(CARBON_HI, .04, .43, s * .188, .092, .036),
      disc(ENGINE, .04, .43, s * .206, .062, .012),
      // Sculpted aerodynamic wing mirrors anchored cleanly into the upper fairing cowl!
      rod([.66, .95, s * .165], [.69, 1.09, s * .325], .010, .008, CARBON, 8),
      block(CARBON, .69, 1.10, s * .365, .052, .058, .125, 0, 0, -s * .28),
      block(0xe89624, .716, 1.10, s * .375, .008, .012, .065, 0, 0, -s * .28), // integrated LED mirror blinker
      // Twin aggressive recessed headlight pods tucked flush into the shark nose
      block(BLACK, .79, .845, s * .108, .15, .048, .092, -.30, 0, -s * .28),
    )
    // Crisp twin LED headlight eyebrows & projectors (illuminated white!)
    lamps.push(
      block(0xffffff, .835, .858, s * .115, .11, .016, .082, -.30, 0, -s * .28),
      block(0xffffff, .805, .838, s * .12, .024, .042, -.24, 0, -s * .26),
    )
    // Sleek integrated LED tail/brake light strips embedded on the split race tail
    lights.push(
      block(0xffffff, -.92, .965, s * .058, .042, .068, .022, .38),
    )
  }

  return { paintParts, trimParts, lamps, lights }
}

// Smooth curved double-bubble racing windscreen seamlessly fitted over the nose cowl
function buildWindscreen() {
  const rings = [
    // 5 cross-sections curving smoothly back & up from nose cowl (.86, .87) to crest (.48, 1.18)
    symRing(.48, [[1.175, 0], [1.14, .085], [1.06, .145], [1.05, .145], [1.13, .085], [1.165, 0]]),
    symRing(.58, [[1.145, 0], [1.11, .105], [1.02, .165], [1.01, .165], [1.10, .105], [1.135, 0]]),
    symRing(.69, [[1.07, 0], [1.035, .115], [.95, .17], [.94, .17], [1.025, .115], [1.06, 0]]),
    symRing(.80, [[.965, 0], [.935, .105], [.88, .15], [.87, .15], [.925, .105], [.955, 0]]),
    symRing(.89, [[.865, 0], [.85, .07], [.83, .10], [.82, .10], [.84, .07], [.855, 0]]),
  ]
  return loft(rings, 0x162230, null, true, true)
}

// Exact same player model that drives Näste's van (src/assets/oil/driver.js: workerHead with pale hard hat,
// glasses & brown hair, blue hi-vis jacket with yellow reflective bands, white chest tag, yellow gloves, dark boots),
// posed in a realistic tucked sportbike stance on the BMW S1000RR!
function buildVanStyleRider() {
  const parts = []
  const oval = (c, x, y, z, sx, sy, sz, rz = 0) =>
    parts.push(part(new THREE.SphereGeometry(1, 10, 7), c, { x, y, z, sx, sy, sz, rz }))

  // Head: exact same workerHead(1, { hat: 0xe6e1d0, glasses: true, hair: 0x806344 }) from driver.js!
  // workerHead faces +Z at y = 1.56; rotate +90 deg around Y to face +X, slight forward tuck, place at (.12, 1.33, 0).
  const headParts = workerHead(1, { hat: 0xe6e1d0, glasses: true, hair: 0x806344 })
  for (const g of headParts) {
    g.translate(0, -1.56, 0).rotateY(Math.PI / 2).rotateZ(-.16).translate(.11, 1.34, 0)
    parts.push(g)
  }

  // Torso: blue Näste workwear jacket leaning forward over the S1000RR fuel tank, with yellow hi-vis chest & waist bands
  const hipMid = new THREE.Vector3(-.27, .89, 0)
  const chestMid = new THREE.Vector3(-.02, 1.16, 0)
  const neckBase = new THREE.Vector3(.06, 1.24, 0)
  parts.push(
    between(hipMid, chestMid, .16, .185, DRIVER_BLUE),
    between(hipMid.clone().lerp(chestMid, .22), hipMid.clone().lerp(chestMid, .36), .172, .178, DRIVER_BAND),
    between(hipMid.clone().lerp(chestMid, .64), hipMid.clone().lerp(chestMid, .78), .185, .190, DRIVER_BAND),
    between(chestMid, neckBase, .13, .085, DRIVER_BLUE),
  )
  oval(DRIVER_BLUE, -.27, .87, 0, .16, .11, .175) // pelvis on saddle
  oval(DRIVER_BLUE, -.01, 1.17, 0, .145, .125, .235) // broad shoulders
  // White Näste name badge on left chest (matching driver.js!)
  parts.push(part(new THREE.BoxGeometry(.032, .052, .078), 0xe6e1d0, { x: .09, y: 1.14, z: -.11, rz: -.65 }))

  for (const s of [-1, 1]) {
    // Shoulders -> bent elbows -> gloved hands gripping the clip-on bars!
    const sh = new THREE.Vector3(.00, 1.19, s * .21)
    const el = new THREE.Vector3(.16, 1.00, s * .275)
    const gr = new THREE.Vector3(.37, .885, s * .305)
    const cuff = el.clone().lerp(gr, .62)
    oval(DRIVER_BLUE, sh.x, sh.y, sh.z, .082, .080, .080)
    oval(DRIVER_BLUE, el.x, el.y, el.z, .070, .070, .070)
    parts.push(
      between(sh, el, .078, .068, DRIVER_BLUE),
      between(el, gr, .068, .052, DRIVER_BLUE),
      between(cuff, cuff.clone().lerp(gr, .38), .062, .059, DRIVER_BAND),
    )
    // Yellow work gloves gripping the bars (matching driver.js)
    oval(DRIVER_GLOVE, gr.x, gr.y, gr.z, .052, .050, .052)
    oval(DRIVER_GLOVE, gr.x - .025, gr.y + .020, gr.z - s * .032, .028, .034, .024)

    // Hips -> knees tucked tight against fuel tank -> ankles & dark work boots on the rearset pegs!
    const hip = new THREE.Vector3(-.26, .87, s * .115)
    const knee = new THREE.Vector3(-.01, .72, s * .235)
    const ankle = new THREE.Vector3(-.25, .46, s * .195)
    const shinBand = knee.clone().lerp(ankle, .58)
    parts.push(
      between(hip, knee, .098, .082, DRIVER_BLUE),
      between(knee, ankle, .080, .062, DRIVER_BLUE),
      between(shinBand, knee.clone().lerp(ankle, .75), .072, .068, DRIVER_BAND),
    )
    oval(DRIVER_BLUE, knee.x, knee.y, knee.z, .080, .076, .072)
    oval(DRIVER_BOOT, ankle.x + .03, ankle.y - .03, ankle.z, .135, .056, .068, -.16)
  }

  const g = merge(parts)
  g.computeVertexNormals()
  return g
}

// Lean and wheelie pivot around the rear wheel axle (-0.72, 0.315, 0) so the rear tyre stays planted on the tarmac.
export function tiltMoto(hull, q) {
  const L = (q.lean || 0) + (q.tip || 0)
  const up = q.up || 0
  const c = Math.cos(up), s = Math.sin(up)
  const tx = MOTO.rearAxle * (1 - c) + MOTO.radius * s
  const ty = MOTO.radius * (1 - c) - MOTO.rearAxle * s + Math.abs(q.tip || 0) * .05
  hull.rotation.set(-L, 0, up)
  hull.position.set(tx, ty * Math.cos(L), -ty * Math.sin(L))
}

let _mats = null, _glass = null

export function s1000rrBike() {
  const M = _mats ??= carMaterials()
  const glassMat = _glass ??= standardMat({
    color: 0x101a26, roughness: .06, metalness: .18, envMap: M.paint.envMap, envMapIntensity: .9,
    transparent: true, opacity: .52, depthWrite: false,
  })
  glassMat.userData.noSnow = true
  glassMat.userData.shine = .9

  const car = new THREE.Group(), hull = new THREE.Group(), exterior = new THREE.Group()
  car.rotation.order = 'YZX'
  hull.rotation.order = 'YZX'

  // Steering head pivot (rake 23.8 deg) holding front fork + front wheel
  const [hx, hy] = MOTO.head
  const hang = new THREE.Matrix4().makeTranslation(hx, hy, 0).multiply(new THREE.Matrix4().makeRotationZ(MOTO.rake))
  const unhang = hang.clone().invert()
  const head = new THREE.Group(), fork = new THREE.Group()
  head.position.set(hx, hy, 0)
  head.rotation.z = MOTO.rake
  head.add(fork)

  const forkMesh = mesh(buildFrontEnd(unhang), M.trim)
  const frontPivot = new THREE.Group(), frontSpin = new THREE.Group()
  const frontRim = mesh(motoWheel(.125, true), M.wheel, { shadow: false })
  frontSpin.add(frontRim)
  frontPivot.position.set(MOTO.frontAxle, MOTO.radius, 0).applyMatrix4(unhang)
  frontPivot.add(frontSpin)
  frontPivot.userData.spin = frontSpin
  fork.add(forkMesh, frontPivot)

  const rearPivot = new THREE.Group(), rearSpin = new THREE.Group()
  const rearRim = mesh(motoWheel(.195, false), M.wheel, { shadow: false })
  rearSpin.add(rearRim)
  rearPivot.position.set(MOTO.rearAxle, MOTO.radius, 0)
  rearPivot.add(rearSpin)
  rearPivot.userData.spin = rearSpin

  const { paintParts, trimParts, lamps, lights } = buildChassis()
  const paintGeo = merge(paintParts); paintGeo.computeVertexNormals()
  const trimGeo = merge(trimParts); trimGeo.computeVertexNormals()
  const lampGeo = merge(lamps); lampGeo.computeVertexNormals()
  const lightGeo = merge(lights); lightGeo.computeVertexNormals()

  const rear = MAT.red.clone()
  rear.userData.noSnow = true
  const paintMesh = mesh(paintGeo, M.paint)
  const trimMesh = mesh(trimGeo, M.trim)
  const rearMesh = new THREE.Mesh(lightGeo, rear)
  const frontLampMesh = new THREE.Mesh(lampGeo, MAT.ledLamp)
  const screenMesh = new THREE.Mesh(buildWindscreen(), glassMat)
  screenMesh.castShadow = false
  screenMesh.renderOrder = 3

  // Exact Näste van player model seated on the superbike (shown in chase view only; hidden when parked or in rider view)
  const riderMesh = mesh(buildVanStyleRider(), M.trim)
  riderMesh.name = 's1000rrRider'
  riderMesh.visible = false

  // Akrapovic single right-side exhaust flame
  const fire = createBackfire([[-.81, .48, .245]])
  hull.add(...fire.glow, fire.mesh)

  exterior.add(paintMesh, trimMesh, rearMesh, frontLampMesh, screenMesh, head, rearPivot, riderMesh)
  hull.add(exterior)
  car.add(hull)

  Object.assign(car.userData, {
    moto: true,
    exterior, hull, rear, reverse: null,
    wheels: [],
    fire, flames: fire.mesh, glow: fire.glow,
    materials: M, reflective: [...Object.values(M), glassMat],
    damageMeshes: [paintMesh, trimMesh, rearMesh, frontLampMesh],
    damaged: false, brokenFront: false, brokenRear: false,
    wheelRadius: MOTO.radius, halfLen: MOTO.halfLen, roofY: MOTO.roofY,
    eye: MOTO.eye,
    tilt(q) {
      tiltMoto(hull, q)
      // Subtle rider weight shift: leans slightly deeper into corners and leans slightly back during high wheelies!
      if (riderMesh.visible) {
        riderMesh.rotation.x = -(q.lean || 0) * .16
        riderMesh.rotation.z = -(q.up || 0) * .18
      }
    },
    sits: on => { riderMesh.visible = !!on },
    roll(frontDist, steer, _pedalling, rearDist = frontDist) {
      frontSpin.rotation.z -= frontDist / MOTO.radius
      rearSpin.rotation.z -= rearDist / MOTO.radius
      fork.rotation.y = steer * .85
    },
  })

  addBeams(car, .88, .15, .84, false, .95, true)
  for (const b of car.userData.beam) hull.add(b)
  exterior.add(...car.userData.flare)

  return car
}
