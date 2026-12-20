// Historic Old Porvoo (Gamla Borgå / Vanha Porvoo) 18th- and 19th-century wooden town houses,
// burgher mansions (replacing modern concrete blocks inside the historic quarter), cozy punamulta cottages,
// and Lilla kyrkan (Pikkukirkko, the 1740 red wooden chapel beside Porvoo Cathedral).
// Packed into at most 3 static meshes (solid + unlit/warm-lit glass) using WorldStandardMaterial + NIGHT_MATS.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { NIGHT_MATS } from '../../world/kit.js'
import { sunGlass } from '../../world/glints.js'
import { rng } from '../../world/geo.js'

const SKIRT = 2.4

// Authentic historic Old Porvoo timber & plaster palettes (ochre, Falu red, terracotta, antique cream, sage, rose)
export const OLD_PORVOO_WALLS = [
  0xdca644, // warm Gustavian ochre yellow
  0x9a2e23, // traditional punamulta / Falu red
  0xe7cc74, // pale Swedish imperial yellow
  0xc45c3c, // warm historic terracotta
  0xede3cb, // antique lime-cream
  0x8c9e82, // muted historic sage green
  0xd49284, // dusty Old Porvoo rose
  0xd8c39b, // warm flax / sandstone ochre
]

export const OLD_PORVOO_ROOFS = [
  0x303439, // dark charcoal standing-seam metal
  0x6b352a, // weathered rust-red metal / clay tile
  0x3f454b, // slate grey
  0x2c2a29, // dark tarred shingle
  0x485e55, // aged verdigris copper-grey
]

const _c = new THREE.Color(), _c2 = new THREE.Color()
function shade(hex, mul, mixHex = null, mixK = 0) {
  _c.set(hex)
  if (mixHex != null) _c.lerp(_c2.set(mixHex), mixK)
  _c.multiplyScalar(mul)
  return _c.getHex()
}

export function oldHouseSeed(b) {
  const x = Math.round((b.x ?? 0) * 17), z = Math.round((b.z ?? 0) * 23)
  const w = Math.round((b.w ?? 7) * 13), d = Math.round((b.d ?? 5) * 19)
  const s = (x * 73856093 ^ z * 19349663 ^ w * 83492791 ^ d * 2971215073) >>> 0
  return (s % 2147483646) + 1
}

function createBuf(colored) {
  return { pos: [], norm: [], col: colored ? [] : null }
}

function bufToGeo(buf) {
  if (!buf.pos.length) return null
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3))
  if (buf.col) g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3))
  return g
}

function pushTri(buf, ax, ay, az, bx, by, bz, cx, cy, cz, cr, cg, cb, world) {
  const ux = bx - ax, uy = by - ay, uz = bz - az
  const vx = cx - ax, vy = cy - ay, vz = cz - az
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
  const l = Math.hypot(nx, ny, nz) || 1
  nx /= l; ny /= l; nz /= l
  const { pos, norm, col } = buf
  if (world) {
    const { x, y, z, c, s } = world
    const wnx = nx * c + nz * s, wnz = -nx * s + nz * c
    pos.push(
      x + ax * c + az * s, y + ay, z - ax * s + az * c,
      x + bx * c + bz * s, y + by, z - bx * s + bz * c,
      x + cx * c + cz * s, y + cy, z - cx * s + cz * c,
    )
    norm.push(wnx, ny, wnz, wnx, ny, wnz, wnx, ny, wnz)
  } else {
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz)
    norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz)
  }
  if (col) col.push(cr, cg, cb, cr, cg, cb, cr, cg, cb)
}

function pushBox(buf, w, h, d, hex, x, y, z, world) {
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  const x0 = x - w / 2, x1 = x + w / 2, y0 = y, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2
  pushTri(buf, x0, y0, z1, x1, y0, z1, x1, y1, z1, cr, cg, cb, world)
  pushTri(buf, x0, y0, z1, x1, y1, z1, x0, y1, z1, cr, cg, cb, world)
  pushTri(buf, x1, y0, z0, x0, y0, z0, x0, y1, z0, cr, cg, cb, world)
  pushTri(buf, x1, y0, z0, x0, y1, z0, x1, y1, z0, cr, cg, cb, world)
  pushTri(buf, x1, y0, z1, x1, y0, z0, x1, y1, z0, cr, cg, cb, world)
  pushTri(buf, x1, y0, z1, x1, y1, z0, x1, y1, z1, cr, cg, cb, world)
  pushTri(buf, x0, y0, z0, x0, y0, z1, x0, y1, z1, cr, cg, cb, world)
  pushTri(buf, x0, y0, z0, x0, y1, z1, x0, y1, z0, cr, cg, cb, world)
  pushTri(buf, x0, y1, z1, x1, y1, z1, x1, y1, z0, cr, cg, cb, world)
  pushTri(buf, x0, y1, z1, x1, y1, z0, x0, y1, z0, cr, cg, cb, world)
  pushTri(buf, x0, y0, z0, x1, y0, z0, x1, y0, z1, cr, cg, cb, world)
  pushTri(buf, x0, y0, z0, x1, y0, z1, x0, y0, z1, cr, cg, cb, world)
}

function pushBoxRx(buf, w, h, d, hex, x, cy, z, rx, world) {
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  const co = Math.cos(rx), si = Math.sin(rx)
  const hw = w / 2, hh = h / 2, hd = d / 2
  const pt = (lx, ly, lz) => [x + lx, cy + ly * co - lz * si, z + ly * si + lz * co]
  const v000 = pt(-hw, -hh, -hd), v100 = pt(hw, -hh, -hd), v110 = pt(hw, hh, -hd), v010 = pt(-hw, hh, -hd)
  const v001 = pt(-hw, -hh, hd), v101 = pt(hw, -hh, hd), v111 = pt(hw, hh, hd), v011 = pt(-hw, hh, hd)
  const quad = (a, b, c, dd) => {
    pushTri(buf, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], cr, cg, cb, world)
    pushTri(buf, a[0], a[1], a[2], c[0], c[1], c[2], dd[0], dd[1], dd[2], cr, cg, cb, world)
  }
  quad(v001, v101, v111, v011)
  quad(v100, v000, v010, v110)
  quad(v101, v100, v110, v111)
  quad(v000, v001, v011, v010)
  quad(v011, v111, v110, v010)
  quad(v000, v100, v101, v001)
}

function pushQuad(buf, w, h, hex, x, y, z, ry, world) {
  let cr = 1, cg = 1, cb = 1
  if (buf.col) { _c.set(hex); cr = _c.r; cg = _c.g; cb = _c.b }
  const tx = Math.cos(ry) * (w / 2), tz = -Math.sin(ry) * (w / 2), hh = h / 2
  const ax = x - tx, az = z - tz, bx = x + tx, bz = z + tz
  pushTri(buf, ax, y - hh, az, bx, y - hh, bz, bx, y + hh, bz, cr, cg, cb, world)
  pushTri(buf, ax, y - hh, az, bx, y + hh, bz, ax, y + hh, az, cr, cg, cb, world)
}

function pushGableEnds(buf, w, d, h, hex, y, world) {
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  const W = w / 2, D = d / 2
  pushTri(buf, W, y, D, W, y, -D, W, y + h, 0, cr, cg, cb, world)
  pushTri(buf, -W, y, -D, -W, y, D, -W, y + h, 0, cr, cg, cb, world)
}

function pushHipRoof(buf, w, d, h, over, hex, x, y, z, world, ridgeRatio = .62) {
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  const W = w / 2 + over, D = d / 2 + over
  const R = Math.max(.35, W - D * ridgeRatio)
  const fl = [x - W, y, z + D], fr = [x + W, y, z + D]
  const br = [x + W, y, z - D], bl = [x - W, y, z - D]
  const rl = [x - R, y + h, z], rr = [x + R, y + h, z]
  pushTri(buf, fl[0], fl[1], fl[2], fr[0], fr[1], fr[2], rr[0], rr[1], rr[2], cr, cg, cb, world)
  pushTri(buf, fl[0], fl[1], fl[2], rr[0], rr[1], rr[2], rl[0], rl[1], rl[2], cr, cg, cb, world)
  pushTri(buf, br[0], br[1], br[2], bl[0], bl[1], bl[2], rl[0], rl[1], rl[2], cr, cg, cb, world)
  pushTri(buf, br[0], br[1], br[2], rl[0], rl[1], rl[2], rr[0], rr[1], rr[2], cr, cg, cb, world)
  pushTri(buf, fr[0], fr[1], fr[2], br[0], br[1], br[2], rr[0], rr[1], rr[2], cr, cg, cb, world)
  pushTri(buf, bl[0], bl[1], bl[2], fl[0], fl[1], fl[2], rl[0], rl[1], rl[2], cr, cg, cb, world)
  pushTri(buf, fl[0], fl[1], fl[2], bl[0], bl[1], bl[2], br[0], br[1], br[2], cr, cg, cb, world)
  pushTri(buf, fl[0], fl[1], fl[2], br[0], br[1], br[2], fr[0], fr[1], fr[2], cr, cg, cb, world)
}

// Steep traditional Old Porvoo mansard / gambrel-hipped roof (two-slope 18th-century Swedish roof)
function pushMansardRoof(buf, w, d, h1, h2, over, hex, y, world) {
  const inset = Math.min(w, d) * .20
  const W0 = w / 2 + over, D0 = d / 2 + over
  const W1 = Math.max(.8, w / 2 - inset), D1 = Math.max(.8, d / 2 - inset)
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  const bfl = [-W0, y, D0], bfr = [W0, y, D0], bbr = [W0, y, -D0], bbl = [-W0, y, -D0]
  const tfl = [-W1, y + h1, D1], tfr = [W1, y + h1, D1], tbr = [W1, y + h1, -D1], tbl = [-W1, y + h1, -D1]
  const quad = (a, b, c, dd) => {
    pushTri(buf, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], cr, cg, cb, world)
    pushTri(buf, a[0], a[1], a[2], c[0], c[1], c[2], dd[0], dd[1], dd[2], cr, cg, cb, world)
  }
  quad(bfl, bfr, tfr, tfl)
  quad(bbr, bbl, tbl, tbr)
  quad(bfr, bbr, tbr, tfr)
  quad(bbl, bfl, tfl, tbl)
  quad(bfl, bbl, bbr, bfr) // soffit
  // Upper hipped cap
  pushHipRoof(buf, W1 * 2, D1 * 2, h2, .12, shade(hex, 1.07), 0, y + h1, 0, world, .58)
}

// Traditional 6-pane Nordic window with white wooden surround, pediment crown, sill, and cross muntins
function addNordicWindow(out, world, { x, y, z, ry, w, h, trimCol, sillCol, lit, crown = true }) {
  const { solid, glassOff, glassWarm } = out
  const nx = Math.sin(ry), nz = Math.cos(ry)
  // Outer white wooden frame casing
  pushQuad(solid, w + .24, h + .22, trimCol, x + nx * .04, y, z + nz * .04, ry, world)
  // Glass pane
  pushQuad(lit ? glassWarm : glassOff, w, h, 0xffffff, x + nx * .075, y, z + nz * .075, ry, world)
  // 6-pane cross muntins (vertical center + two horizontal bars)
  pushQuad(solid, .06, h + .02, trimCol, x + nx * .105, y, z + nz * .105, ry, world)
  pushQuad(solid, w + .02, .055, trimCol, x + nx * .105, y + h * .16, z + nz * .105, ry, world)
  pushQuad(solid, w + .02, .055, trimCol, x + nx * .105, y - h * .16, z + nz * .105, ry, world)
  // Keep the sill and crown in the facade plane. There are over a thousand
  // windows in the quarter, all sharing the same static mesh.
  pushQuad(solid, w + .38, .09, sillCol, x + nx * .11, y - h / 2 - .14, z + nz * .11, ry, world)
  if (crown) pushQuad(solid, w + .44, .12, trimCol, x + nx * .11, y + h / 2 + .09, z + nz * .11, ry, world)
}

// Traditional Old Porvoo steep two-tone gable roof with overhanging eaves, white bargeboards & ridge cap
function addSteepGableRoof(solid, world, { w, d, h, rise, over, wallCol, roofCol, trimCol }) {
  pushGableEnds(solid, w, d, rise, wallCol, h, world)
  const D = d / 2 + over
  const ang = Math.atan2(rise, d / 2)
  const slopeL = D / Math.cos(ang)
  const thick = .18
  const cy = h + rise - (D / 2) * Math.tan(ang) + thick / (2 * Math.cos(ang))
  const slabW = w + over * 2
  pushBoxRx(solid, slabW, thick, slopeL, roofCol, 0, cy, D / 2, ang, world)
  pushBoxRx(solid, slabW, thick, slopeL, roofCol, 0, cy, -D / 2, -ang, world)
  // White fascia bargeboards at the gable ends
  for (const sx of [-1, 1]) {
    const bx = sx * (w / 2 + over - .04)
    pushBoxRx(solid, .12, .22, slopeL, trimCol, bx, cy - .05, D / 2, ang, world)
    pushBoxRx(solid, .12, .22, slopeL, trimCol, bx, cy - .05, -D / 2, -ang, world)
  }
  pushBox(solid, slabW + .1, .16, .26, shade(roofCol, .82), 0, h + rise + .02, 0, world)
}

// Small classical gable dormer on a pitched/hipped roof
function addRoofDormer(out, world, { x, y, z, side, w = 1.45, h = 1.35, d = 1.6, wallCol, roofCol, trimCol, lit }) {
  const { solid } = out
  const ry = side > 0 ? 0 : Math.PI
  pushBox(solid, w, h, d, wallCol, x, y, z, world)
  pushHipRoof(solid, w, d, .62, .16, roofCol, x, y + h, z, world, .45)
  addNordicWindow(out, world, { x, y: y + h * .52, z: z + side * (d / 2), ry, w: w * .56, h: h * .58, trimCol, sillCol: trimCol, lit, crown: false })
}

// Traditional red-brick chimney with stone cap
function addBrickChimney(solid, world, x, yBase, yTop, z) {
  const h = Math.max(.9, yTop - yBase)
  pushBox(solid, .72, h, .72, 0x8b4232, x, yBase, z, world)
  pushBox(solid, .90, .14, .90, 0x4b4642, x, yBase + h, z, world)
  pushBox(solid, .50, .16, .50, 0x2f3134, x, yBase + h + .14, z, world)
}

// Wooden entrance porch / stoop (farstukvist) on +z street facade
function addEntrancePorch({ solid, glassWarm }, world, { x, y, zFace, w, h, d, doorCol, trimCol, roofCol, plinthCol }) {
  const zm = zFace + d / 2, tread = .18, landing = d + .125 - 3 * tread
  // Stone cheeks support the posts on either side of the stairs, even on the hill.
  pushBox(solid, w + .3, y + SKIRT + .1, landing, plinthCol, x, -SKIRT, zFace + landing / 2, world)
  for (const sx of [-1, 1]) {
    pushBox(solid, .39, y + SKIRT + .1, 3 * tread, plinthCol, x + sx * (w / 2 - .045), -SKIRT, zFace + landing + 1.5 * tread, world)
  }
  for (let i = 1; i <= 3; i++) {
    pushBox(solid, w - .48, SKIRT + (y + .1) * (1 - i / 4), tread, plinthCol, x, -SKIRT, zFace + landing + (i - .5) * tread, world)
  }
  // Paired glazed panels, a brass latch and a painted surround.
  pushBox(solid, w * .68, h * .86, .12, trimCol, x, y + .05, zFace + .05, world)
  pushBox(solid, w * .52, h * .78, .15, doorCol, x, y + .06, zFace + .07, world)
  for (const sx of [-1, 1]) {
    const u = x + sx * w * .118
    pushQuad(glassWarm, w * .19, h * .22, 0xffffff, u, y + h * .635, zFace + .16, 0, world)
    pushQuad(solid, w * .195, h * .34, 0x282728, u, y + h * .295, zFace + .155, 0, world)
    pushQuad(solid, w * .153, h * .30, doorCol, u, y + h * .295, zFace + .17, 0, world)
  }
  pushQuad(solid, .14, .045, 0xe7b259, x + w * .15, y + h * .49, zFace + .18, 0, world)
  // Two white wooden porch posts + small hipped/gabled canopy hood
  for (const sx of [-1, 1]) {
    pushBox(solid, .12, h, .12, trimCol, x + sx * (w / 2 - .12), y, zFace + d - .12, world)
  }
  pushBox(solid, w + .18, .14, d + .18, trimCol, x, y + h - .06, zm, world)
  pushHipRoof(solid, w + .12, d + .12, .52, .14, roofCol, x, y + h + .08, zm, world, .4)
}

// Strandbodar. Local -X faces the water.
function emitStorehouse(out, { w, d, h, rh, wall, roof }, r, world) {
  const { solid } = out
  const W = w / 2, D = d / 2, base = .65
  const red = shade(wall, r.range(.78, 1.18)), trim = 0x642e25, iron = 0x272523
  const timber = r.pick([0x523328, 0x643c2b, 0x40332b])
  // Timber sill on granite, with a plank landing on tarred piles.
  pushBox(solid, w + .1, 5 + base, d + .1, 0x605953, 0, -5, 0, world)
  for (let i = 0; i < 6; i++) {
    pushBox(solid, .26, .17, d - .32, shade(0x84644d, r.range(.76, 1.18)), -W - .135 - i * .27, base - .18, 0, world)
  }
  for (const end of [-1, 0, 1]) {
    pushBox(solid, .26, 5.95, .26, timber, -W - 1.42, -5, end * (D - .48), world)
  }
  pushBox(solid, .22, .21, d - .34, timber, -W - 1.48, base - .37, 0, world)
  pushBox(solid, w, h - base, d, red, 0, base, 0, world)
  addSteepGableRoof(solid, world, { w, d, h, rise: rh, over: .09, wallCol: red, roofCol: roof, trimCol: trim })
  const pitch = Math.atan2(rh, D)
  for (const side of [-1, 1]) {
    // Raised seams run down each roof plane.
    for (let i = -3; i <= 3; i++) {
      pushBoxRx(solid, .045, .07, D / Math.cos(pitch), shade(roof, .65),
        i * w / 7.3, h + rh / 2 + .18 / Math.cos(pitch), side * D / 2, side * pitch, world)
    }
    const x = side * W, ry = side * Math.PI / 2
    // Narrow boards follow the rake of the gable. Leave a dark reveal between boards.
    for (let i = -12; i <= 12; i++) {
      const z = i * d / 25, height = h - base + rh * (1 - (Math.abs(z) + d / 50) / D)
      pushQuad(solid, d / 25 - .02, height, shade(red, r.range(1.05, 1.38)),
        x + side * .016, base + height / 2, z, ry, world)
    }
    for (const end of [-1, 1]) {
      pushBox(solid, .18, h - base, .18, trim, x - side * .035, base, end * (D - .05), world)
      if (side > 0) addNordicWindow(out, world, { x, y: 2.8, z: end * D * .65, ry, w: 1.05, h: 1.4,
        trimCol: 0xe9decd, sillCol: trim, lit: end > 0 })
      else if (r() < .55) {
        pushQuad(solid, .83, 1.04, timber, x - .05, 2.98, end * D * .67, ry, world)
        for (const dy of [-.32, .32]) pushQuad(solid, .72, .07, iron, x - .07, 2.98 + dy, end * D * .67, ry, world)
      }
      addNordicWindow(out, world, { x: end * 1.55, y: 3, z: side * D, ry: side > 0 ? 0 : Math.PI,
        w: 1.05, h: 1.42, trimCol: trim, sillCol: trim, lit: r() < .5, crown: false })
    }
    pushBox(solid, .12, .17, d, shade(red, .63), x + side * .05, h - .18, 0, world)
    // Paired plank doors with iron strap hinges and a projecting threshold.
    function doors(y, width, height) {
      pushBox(solid, .12, height + .16, width + .32, trim, x + side * .05, y, 0, world)
      pushBox(solid, .15, height, width, iron, x + side * .07, y, 0, world)
      for (const leaf of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          pushQuad(solid, width / 8 - .02, height, shade(timber, r.range(.85, 1.25)),
            x + side * .16, y + height / 2, leaf * (i + .5) * width / 8, ry, world)
        }
        for (const f of [.2, .8]) pushBox(solid, .06, .09, width * .33, iron, x + side * .18, y + height * f, leaf * width * .36, world)
      }
      pushBox(solid, .46, .16, width + .55, timber, x + side * .19, y - .16, 0, world)
    }
    doors(base, 2.54, 3.35)
    if (side < 0 && rh > 2.55 && r() < .7) {
      doors(h + .08, 1.53, 1.55)
      const beamY = h + 2.11
      pushBox(solid, 1.56, .22, .22, timber, x - .72, beamY, 0, world)
      pushBox(solid, .24, .32, .14, iron, x - 1.33, beamY - .18, 0, world)
      pushBox(solid, .045, .85, .045, 0xab8453, x - 1.33, beamY - 1, 0, world)
    } else {
      addNordicWindow(out, world, { x, y: h + rh * .41, z: 0, ry, w: 1.08, h: .93,
        trimCol: trim, sillCol: trim, lit: false })
    }
  }
  if (r() < .45) addBrickChimney(solid, world, 1.46, h + rh * .52, h + rh + .44, r.pick([-1, 1]))
}

// The Old Town Hall's salmon plaster, white pediment and clock cupola.
function hallRoof(solid, world, w, d, h, roof, trim, wall) {
  const z = d / 2 + .1
  for (const x of [-1.84, 1.84]) pushBox(solid, .22, h - .8, .26, trim, x, .8, z, world)
  pushBox(solid, 4.65, .2, .38, trim, 0, h, z, world)
  const triangle = (half, y, depth, colour) => {
    _c.set(colour)
    pushTri(solid, -half, h + .2, depth, half, h + .2, depth, 0, h + y, depth, _c.r, _c.g, _c.b, world)
  }
  triangle(2.42, 1.55, z + .18, trim)
  triangle(2.03, 1.32, z + .2, wall)
  pushQuad(solid, .36, .36, roof, 0, h + .68, z + .22, 0, world)
  const y = h + 3.15
  pushBox(solid, 2.4, 3.3, 2.4, wall, 0, y - .6, 0, world)
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    pushBox(solid, .14, 2.8, .14, trim, 1.16 * side, y, 1.16 * end, world)
  }
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a)
    for (let k = 0; k < 12; k++) {
      const t = k * Math.PI / 6, t1 = t + Math.PI / 6
      _c.set(0x28272a)
      pushTri(solid, nx * 1.23, y + 1.64, nz * 1.23,
        nx * 1.23 + nz * .62 * Math.cos(t), y + 1.64 + .62 * Math.sin(t), nz * 1.23 - nx * .62 * Math.cos(t),
        nx * 1.23 + nz * .62 * Math.cos(t1), y + 1.64 + .62 * Math.sin(t1), nz * 1.23 - nx * .62 * Math.cos(t1),
        _c.r, _c.g, _c.b, world)
    }
    pushQuad(solid, .06, .48, trim, nx * 1.25, y + 1.84, nz * 1.25, a, world)
    pushQuad(solid, .38, .06, trim, nx * 1.25 + nz * .16, y + 1.64, nz * 1.25 - nx * .16, a, world)
  }
  pushBox(solid, 2.65, .16, 2.65, trim, 0, y + 2.6, 0, world)
  pushHipRoof(solid, 2.76, 2.76, 1.25, .16, roof, 0, y + 2.76, 0, world, 1)
  pushBox(solid, .16, 1.65, .16, roof, 0, y + 4, 0, world)
  pushBox(solid, .36, .36, .36, 0x597465, 0, y + 4.44, 0, world)
  pushBox(solid, .66, .24, .08, 0xc8923e, .3, y + 5.35, 0, world)
}

// Painted shop blinds over the display windows and a projecting iron lantern.
function shopFront(out, world, b, r) {
  const { solid, glassWarm } = out, z = b.d / 2, y = b.h - .42
  const paint = r.pick([0x914737, 0x355d50, 0x3e5363])
  for (const side of [-1, 1]) {
    const x = side * (b.w - 1) / 3
    for (let i = -3; i <= 3; i++) {
      const colour = i % 2 ? paint : 0xffefcf
      pushBoxRx(solid, .24, .06, .87, colour, x + i * .24, y, z + .36, .36, world)
      pushQuad(solid, .24, .14, colour, x + i * .24, y - .23, z + .78, 0, world)
    }
  }
  const x = b.w / 2 - .46
  pushBox(solid, .06, .07, .78, 0x242528, x, y, z + .35, world)
  pushBox(solid, .36, .1, .36, 0x242528, x, y - .16, z + .62, world)
  pushBox(solid, .26, .08, .26, 0x242528, x, y - .56, z + .62, world)
  pushQuad(glassWarm, .25, .34, 0xffffff, x, y - .32, z + .66, 0, world)
}

function emitOldHouse(out, b, seed, world) {
  const r = rng(seed)
  if (b.style === 'storehouse') return emitStorehouse(out, b, r, world)
  const solid = out.solid
  const w = b.w, d = b.d, h = b.h
  const style = b.style || (w > 10.5 || h > 5.2 ? 'mansion' : 'townhouse')
  const wallCol = b.wall ?? r.pick(OLD_PORVOO_WALLS)
  const roofCol = b.roof ?? r.pick(OLD_PORVOO_ROOFS)
  const trimCol = 0xf4efe3
  const plinthCol = 0x76726a
  const plinthTop = 0x625e57
  const doorCol = r() < .5 ? 0x3b4d3f : 0x563626

  if (style === 'chapel') {
    // Lilla kyrkan (Pikkukirkko, 1740): iconic Falu-red wooden chapel with white pilasters, steep hipped-gable roof & ridge cross
    const plinthH = .75
    pushBox(solid, w + .32, plinthH + SKIRT, d + .32, plinthCol, 0, -SKIRT, 0, world)
    pushBox(solid, w + .42, .12, d + .42, plinthTop, 0, plinthH - .02, 0, world)
    const bodyH = h - plinthH
    pushBox(solid, w, bodyH, d, 0x9b2c22, 0, plinthH, 0, world)
    pushBox(solid, w + .28, .22, d + .28, trimCol, 0, h - .14, 0, world)
    // White corner pilasters & mid pilasters
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      pushBox(solid, .32, bodyH, .32, trimCol, sx * (w / 2 - .10), plinthH, sz * (d / 2 - .10), world)
    }
    // Tall white-framed multi-pane church windows on long sides (warmly lit at night!)
    const nWin = 3
    for (const side of [1, -1]) {
      const zf = side * (d / 2), ry = side > 0 ? 0 : Math.PI
      for (let i = 0; i < nWin; i++) {
        const wx = -w * .31 + (i / (nWin - 1)) * w * .62
        addNordicWindow(out, world, { x: wx, y: plinthH + bodyH * .54, z: zf, ry, w: 1.05, h: 1.85, trimCol, sillCol: trimCol, lit: true, crown: true })
      }
    }
    // West wooden entrance porch at -x
    const pw = 2.6, pd = 3.2, ph = bodyH * .78
    pushBox(solid, pw + .2, plinthH + SKIRT, pd + .2, plinthCol, -w / 2 - pw / 2 + .1, -SKIRT, 0, world)
    pushBox(solid, pw, ph, pd, 0x9b2c22, -w / 2 - pw / 2 + .1, plinthH, 0, world)
    pushBox(solid, .14, ph * .72, 1.35, 0x483123, -w / 2 - pw + .08, plinthH + .05, 0, world)
    pushHipRoof(solid, pw + .2, pd + .2, 1.35, .22, 0x2d3035, -w / 2 - pw / 2 + .1, plinthH + ph, 0, world, .45)
    // Steep dark-shingle hipped roof + small ridge cross
    const rh = Math.max(3.6, d * .58)
    pushHipRoof(solid, w, d, rh, .45, 0x2d3035, 0, h, 0, world, .48)
    pushBox(solid, .14, 1.8, .14, 0x25282c, 0, h + rh - .1, 0, world)
    pushBox(solid, .14, .16, 1.05, 0x25282c, 0, h + rh + 1.15, 0, world)
    return
  }

  if (style === 'mansion' || style === 'hall') {
    // 18th/19th-century Old Porvoo burgher mansion / Gustavian merchant townhouse
    const plinthH = .95
    pushBox(solid, w + .32, plinthH + SKIRT, d + .32, plinthCol, 0, -SKIRT, 0, world)
    pushBox(solid, w + .44, .14, d + .44, plinthTop, 0, plinthH - .03, 0, world)

    const bodyH = Math.max(3.6, h - plinthH)
    pushBox(solid, w, bodyH, d, wallCol, 0, plinthH, 0, world)

    // Classical white corner pilasters & eaves cornice
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      pushBox(solid, .34, bodyH, .34, trimCol, sx * (w / 2 - .11), plinthH, sz * (d / 2 - .11), world)
    }
    pushBox(solid, w + .36, .24, d + .36, trimCol, 0, h - .16, 0, world)

    const floors = bodyH >= 4.4 ? 2 : 1
    const floorH = bodyH / floors
    if (floors === 2) {
      pushBox(solid, w + .18, .14, d + .18, trimCol, 0, plinthH + floorH - .07, 0, world)
    }

    // Symmetrical classical window bays + central grand entrance portico on +z
    const nBays = Math.max(3, Math.min(7, Math.round((w - 1.4) / 2.25) | 1))
    const baySpan = (w - 1.4) / nBays
    const centerIdx = Math.floor(nBays / 2)
    const winW = Math.min(1.08, baySpan * .48), winH = Math.min(1.42, floorH * .56)

    // Grand entrance portico at center of +z facade
    addEntrancePorch(out, world, {
      x: 0, y: plinthH, zFace: d / 2,
      w: Math.min(2.6, baySpan * 1.05), h: Math.min(2.15, floorH * .86), d: 1.05,
      doorCol, trimCol, roofCol, plinthCol,
    })

    for (const side of [1, -1]) {
      const zf = side * (d / 2), ry = side > 0 ? 0 : Math.PI
      for (let f = 0; f < floors; f++) {
        const wy = plinthH + f * floorH + floorH * .54
        for (let i = 0; i < nBays; i++) {
          if (side > 0 && f === 0 && i === centerIdx) continue
          const bx = -w / 2 + .7 + (i + .5) * baySpan
          addNordicWindow(out, world, { x: bx, y: wy, z: zf, ry, w: winW, h: winH, trimCol, sillCol: plinthTop, lit: r() < .52, crown: true })
        }
      }
      // Basement cellar vents along stone plinth
      for (let i = 0; i < nBays; i += 2) {
        if (side > 0 && i === centerIdx) continue
        const bx = -w / 2 + .7 + (i + .5) * baySpan
        pushBox(solid, .58, .32, .08, 0x26292d, bx, .28, zf + side * .17, world)
      }
    }

    // Short end walls (+x / -x)
    const endBays = d >= 7.5 ? 3 : 2
    const endSpan = (d - 1.4) / endBays
    for (const side of [1, -1]) {
      const xf = side * (w / 2), ry = side > 0 ? Math.PI / 2 : -Math.PI / 2
      for (let f = 0; f < floors; f++) {
        const wy = plinthH + f * floorH + floorH * .54
        for (let j = 0; j < endBays; j++) {
          const bz = -d / 2 + .7 + (j + .5) * endSpan
          addNordicWindow(out, world, { x: xf, y: wy, z: bz, ry, w: Math.min(1.0, endSpan * .44), h: winH, trimCol, sillCol: plinthTop, lit: r() < .42, crown: true })
        }
      }
    }

    // 18th-century mansard or steep hipped roof + roof dormers + twin brick chimneys
    const useMansard = style === 'hall' || r() < .55
    const roofH = useMansard ? Math.min(3.8, d * .42) : Math.min(3.6, d * .44)
    if (useMansard) {
      pushMansardRoof(solid, w, d, roofH * .58, roofH * .42, .42, roofCol, h, world)
    } else {
      pushHipRoof(solid, w, d, roofH, .48, roofCol, 0, h, 0, world, .56)
      const ridgeL = Math.max(.8, (w / 2 + .48 - (d / 2 + .48) * .56) * 2)
      pushBox(solid, ridgeL + .2, .16, .24, shade(roofCol, .8), 0, h + roofH - .04, 0, world)
    }
    if (style === 'hall') hallRoof(solid, world, w, d, h, roofCol, trimCol, wallCol)
    // Roof dormers on the square side
    const nDorm = w >= 12 ? 2 : 1
    for (let i = 0; i < nDorm; i++) {
      const dx = nDorm === 1 ? 0 : (i === 0 ? -w * .24 : w * .24)
      addRoofDormer(out, world, { x: dx, y: h + .35, z: d * .30, side: 1, wallCol, roofCol, trimCol, lit: r() < .45 })
    }
    addBrickChimney(solid, world, -w * .22, h + roofH * .45, h + roofH + .85, -d * .08)
    addBrickChimney(solid, world, w * .22, h + roofH * .45, h + roofH + .85, d * .08)
    return
  }

  // Classic 1-to-1.5 story Old Porvoo wooden townhouse / cottage
  const plinthH = .72
  pushBox(solid, w + .24, plinthH + SKIRT, d + .24, plinthCol, 0, -SKIRT, 0, world)
  pushBox(solid, w + .32, .10, d + .32, plinthTop, 0, plinthH - .02, 0, world)
  const bodyH = Math.max(2.3, h - plinthH)
  pushBox(solid, w, bodyH, d, wallCol, 0, plinthH, 0, world)

  // Crisp white Nordic timber corner boards (knutbrädor) & eaves frieze
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    pushBox(solid, .24, bodyH, .24, trimCol, sx * (w / 2 - .07), plinthH, sz * (d / 2 - .07), world)
  }
  pushBox(solid, w + .24, .16, d + .24, trimCol, 0, h - .10, 0, world)

  // Traditional 6-pane windows on street & courtyard facades + wooden entrance porch on +z
  const nBays = w >= 7.2 ? 3 : 2
  const baySpan = (w - 1.0) / nBays
  const winW = Math.min(.95, baySpan * .44), winH = Math.min(1.22, bodyH * .48)
  const wy = plinthH + bodyH * .54

  if (nBays === 3) {
    addEntrancePorch(out, world, {
      x: 0, y: plinthH, zFace: d / 2,
      w: 1.7, h: Math.min(1.9, bodyH * .78), d: .85,
      doorCol, trimCol, roofCol, plinthCol,
    })
  } else {
    // Side entry stoop on compact cottages
    addEntrancePorch(out, world, {
      x: -w * .24, y: plinthH, zFace: d / 2,
      w: 1.5, h: Math.min(1.85, bodyH * .76), d: .78,
      doorCol, trimCol, roofCol, plinthCol,
    })
  }

  for (const side of [1, -1]) {
    const zf = side * (d / 2), ry = side > 0 ? 0 : Math.PI
    for (let i = 0; i < nBays; i++) {
      if (side > 0 && ((nBays === 3 && i === 1) || (nBays === 2 && i === 0))) continue
      const bx = -w / 2 + .5 + (i + .5) * baySpan
      addNordicWindow(out, world, { x: bx, y: wy, z: zf, ry, w: winW, h: winH, trimCol, sillCol: trimCol, lit: r() < .55, crown: true })
    }
  }

  // End wall windows + attic gable windows
  if (b.street && nBays === 3 && r() < .46) shopFront(out, world, b, r)
  const hip = w >= 7.8 && r() < .25
  const rise = b.rh > 0 ? b.rh : d * r.range(.54, .66)
  for (const side of [1, -1]) {
    const xf = side * (w / 2), ry = side > 0 ? Math.PI / 2 : -Math.PI / 2
    addNordicWindow(out, world, { x: xf, y: wy, z: 0, ry, w: .88, h: winH, trimCol, sillCol: trimCol, lit: r() < .42, crown: true })
    // Small attic gable window under the roof peak
    if (!hip && rise >= 2.2) {
      addNordicWindow(out, world, { x: xf, y: h + rise * .42, z: 0, ry, w: .72, h: .82, trimCol, sillCol: trimCol, lit: r() < .32, crown: false })
    }
  }

  // Steep two-tone gable roof (or hipped roof on ~20% of larger townhouses)
  if (hip) {
    pushHipRoof(solid, w, d, rise * .82, .38, roofCol, 0, h, 0, world, .55)
  } else {
    addSteepGableRoof(solid, world, { w, d, h, rise, over: .34, wallCol, roofCol, trimCol })
    if (w >= 7.0 && r() < .45) {
      addRoofDormer(out, world, { x: 0, y: h + .25, z: d * .26, side: 1, w: 1.25, h: 1.1, d: 1.35, wallCol, roofCol, trimCol, lit: r() < .4 })
    }
  }

  // Traditional red-brick chimney
  const chX = r.range(-w * .22, w * .22), chZ = r() < .5 ? -d * .12 : d * .12
  addBrickChimney(solid, world, chX, h + rise * .35, h + rise + .72, chZ)
}

let _mats = null
export function oldPorvooMats() {
  if (!_mats) {
    const solid = standardMat({ vertexColors: true, roughness: .84, metalness: .03 })
    const glassOff = standardMat({ color: 0x354654, roughness: .22, metalness: .35 })
    const glassWarm = standardMat({ color: 0x3a4a56, roughness: .22, metalness: .32, emissive: 0xffc86e, emissiveIntensity: 0 })
    NIGHT_MATS.push([glassWarm, 0, 1.1])
    sunGlass(glassOff); sunGlass(glassWarm)
    _mats = { solid, glassOff, glassWarm }
  }
  return _mats
}

export function oldPorvooGeos(b, { seed = oldHouseSeed(b) } = {}) {
  const out = { solid: createBuf(true), glassOff: createBuf(false), glassWarm: createBuf(false) }
  emitOldHouse(out, b, seed, null)
  return {
    solid: bufToGeo(out.solid),
    glassOff: bufToGeo(out.glassOff),
    glassWarm: bufToGeo(out.glassWarm),
  }
}

export function buildOldPorvooGroup(items, yAt = null) {
  const g = new THREE.Group()
  g.name = 'oldPorvoo'
  if (!items.length) return g
  const out = { solid: createBuf(true), glassOff: createBuf(false), glassWarm: createBuf(false) }
  const world = { x: 0, y: 0, z: 0, c: 1, s: 0 }
  for (const b of items) {
    const a = b.a || 0
    world.x = b.x
    world.y = b.y ?? (yAt ? yAt(b.x, b.z) : 0)
    // Load from the quay, even where the bank behind rises to the road.
    if (b.style === 'storehouse') world.y = Math.min(1.45, Math.max(.45, world.y))
    world.z = b.z
    world.c = Math.cos(a)
    world.s = Math.sin(a)
    emitOldHouse(out, b, oldHouseSeed(b), world)
  }
  const mats = oldPorvooMats()
  const solidGeo = bufToGeo(out.solid)
  if (solidGeo) {
    const m = new THREE.Mesh(solidGeo, mats.solid)
    m.castShadow = m.receiveShadow = true
    m.name = 'oldporvoo-solid'
    g.add(m)
  }
  for (const [k, mat] of [['glassOff', mats.glassOff], ['glassWarm', mats.glassWarm]]) {
    const geo = bufToGeo(out[k])
    if (!geo) continue
    const m = new THREE.Mesh(geo, mat)
    m.castShadow = false; m.receiveShadow = true
    m.name = 'oldporvoo-' + k
    g.add(m)
  }
  return g
}
