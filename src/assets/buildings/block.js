// Detailed apartment blocks and low-rise commercial/public blocks (kind === 'block' in houses.json).
// Built procedurally in world scale with deterministic per-building variation (plinths, framed multi-pane windows,
// balconies with railings and dividers, entrance canopies and stairwells, and parapet/hipped/gable roofs with
// rooftop penthouses, vents and skylights). All blocks on a board pack directly into up to 4 static meshes.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { NIGHT_MATS } from '../../world/kit.js'
import { sunGlass } from '../../world/glints.js'
import { rng } from '../../world/geo.js'

const SKIRT = 1.4

// Muted Nordic balcony panel accents and sheet-metal/tile roof palettes
const BALCONY_COLORS = [0x9b5a46, 0x596d7b, 0x5c7164, 0xb4925e, 0xdedad0, 0x4b5157, 0x89483d]
const ROOF_COLORS = [0x3b4045, 0x495158, 0x6c3b32, 0x52595e, 0x465952]

const _c = new THREE.Color(), _c2 = new THREE.Color()

function shade(hex, mul, mixHex = null, mixK = 0) {
  _c.set(hex)
  if (mixHex != null) _c.lerp(_c2.set(mixHex), mixK)
  _c.multiplyScalar(mul)
  return _c.getHex()
}

// Deterministic positive integer seed from a building's footprint/position
export function blockSeed(b) {
  const x = Math.round((b.x ?? 0) * 13), z = Math.round((b.z ?? 0) * 17)
  const w = Math.round((b.w ?? 12) * 19), h = Math.round((b.h ?? 8) * 23)
  const s = (x * 73856093 ^ z * 19349663 ^ w * 83492791 ^ h * 2971215073) >>> 0
  return (s % 2147483646) + 1
}

// Tall multi-story blocks and compact 2-3 story blocks render as residential apartment houses;
// wide, deep low-rise footprints render as commercial/public/school blocks.
export function isApartment(b) {
  return b.h > 6.5 || (b.w <= 16.5 && b.d <= 10.5)
}

// Lightweight flat-array accumulator for non-indexed triangles (optional per-vertex colour)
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

// Emit one flat-shaded triangle into a buffer, transformed by `world` ({ x, y, z, c, s }) if provided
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

// Emit an axis-aligned box with base at y (bottom = y, top = y + h)
function pushBox(buf, w, h, d, hex, x, y, z, world) {
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  const x0 = x - w / 2, x1 = x + w / 2
  const y0 = y, y1 = y + h
  const z0 = z - d / 2, z1 = z + d / 2
  // +z front
  pushTri(buf, x0, y0, z1, x1, y0, z1, x1, y1, z1, cr, cg, cb, world)
  pushTri(buf, x0, y0, z1, x1, y1, z1, x0, y1, z1, cr, cg, cb, world)
  // -z back
  pushTri(buf, x1, y0, z0, x0, y0, z0, x0, y1, z0, cr, cg, cb, world)
  pushTri(buf, x1, y0, z0, x0, y1, z0, x1, y1, z0, cr, cg, cb, world)
  // +x right
  pushTri(buf, x1, y0, z1, x1, y0, z0, x1, y1, z0, cr, cg, cb, world)
  pushTri(buf, x1, y0, z1, x1, y1, z0, x1, y1, z1, cr, cg, cb, world)
  // -x left
  pushTri(buf, x0, y0, z0, x0, y0, z1, x0, y1, z1, cr, cg, cb, world)
  pushTri(buf, x0, y0, z0, x0, y1, z1, x0, y1, z0, cr, cg, cb, world)
  // +y top
  pushTri(buf, x0, y1, z1, x1, y1, z1, x1, y1, z0, cr, cg, cb, world)
  pushTri(buf, x0, y1, z1, x1, y1, z0, x0, y1, z0, cr, cg, cb, world)
  // -y bottom
  pushTri(buf, x0, y0, z0, x1, y0, z0, x1, y0, z1, cr, cg, cb, world)
  pushTri(buf, x0, y0, z0, x1, y0, z1, x0, y0, z1, cr, cg, cb, world)
}

// Emit a box rotated around X (used for pitched gable roof slabs), centered at (x, cy, z)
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
  quad(v001, v101, v111, v011) // +z
  quad(v100, v000, v010, v110) // -z
  quad(v101, v100, v110, v111) // +x
  quad(v000, v001, v011, v010) // -x
  quad(v011, v111, v110, v010) // +y
  quad(v000, v100, v101, v001) // -y
}

// Emit a vertical cylinder with base at y (seg sides + top cap)
function pushCyl(buf, rt, rb, h, seg, hex, x, y, z, world) {
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1)
    const bx0 = x + rb * c0, bz0 = z - rb * s0, bx1 = x + rb * c1, bz1 = z - rb * s1
    const tx0 = x + rt * c0, tz0 = z - rt * s0, tx1 = x + rt * c1, tz1 = z - rt * s1
    pushTri(buf, bx0, y, bz0, bx1, y, bz1, tx1, y + h, tz1, cr, cg, cb, world)
    pushTri(buf, bx0, y, bz0, tx1, y + h, tz1, tx0, y + h, tz0, cr, cg, cb, world)
    pushTri(buf, x, y + h, z, tx0, y + h, tz0, tx1, y + h, tz1, cr, cg, cb, world)
  }
}

// Emit a single outward-facing vertical quad (centered at x, y, z, facing yaw ry)
function pushQuad(buf, w, h, hex, x, y, z, ry, world) {
  let cr = 1, cg = 1, cb = 1
  if (buf.col) { _c.set(hex); cr = _c.r; cg = _c.g; cb = _c.b }
  const tx = Math.cos(ry) * (w / 2), tz = -Math.sin(ry) * (w / 2), hh = h / 2
  const ax = x - tx, az = z - tz, bx = x + tx, bz = z + tz
  pushTri(buf, ax, y - hh, az, bx, y - hh, bz, bx, y + hh, bz, cr, cg, cb, world)
  pushTri(buf, ax, y - hh, az, bx, y + hh, bz, ax, y + hh, az, cr, cg, cb, world)
}

// Emit a low-pitched Nordic hipped roof (valmtak), base at y, ridge along x
function pushHipRoof(buf, w, d, h, over, hex, x, y, z, world) {
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  const W = w / 2 + over, D = d / 2 + over
  const R = Math.max(.35, W - D * .72)
  const fl = [x - W, y, z + D], fr = [x + W, y, z + D]
  const br = [x + W, y, z - D], bl = [x - W, y, z - D]
  const rl = [x - R, y + h, z], rr = [x + R, y + h, z]
  // front (+z)
  pushTri(buf, fl[0], fl[1], fl[2], fr[0], fr[1], fr[2], rr[0], rr[1], rr[2], cr, cg, cb, world)
  pushTri(buf, fl[0], fl[1], fl[2], rr[0], rr[1], rr[2], rl[0], rl[1], rl[2], cr, cg, cb, world)
  // back (-z)
  pushTri(buf, br[0], br[1], br[2], bl[0], bl[1], bl[2], rl[0], rl[1], rl[2], cr, cg, cb, world)
  pushTri(buf, br[0], br[1], br[2], rl[0], rl[1], rl[2], rr[0], rr[1], rr[2], cr, cg, cb, world)
  // right (+x) & left (-x)
  pushTri(buf, fr[0], fr[1], fr[2], br[0], br[1], br[2], rr[0], rr[1], rr[2], cr, cg, cb, world)
  pushTri(buf, bl[0], bl[1], bl[2], fl[0], fl[1], fl[2], rl[0], rl[1], rl[2], cr, cg, cb, world)
  // soffit bottom (-y)
  pushTri(buf, fl[0], fl[1], fl[2], bl[0], bl[1], bl[2], br[0], br[1], br[2], cr, cg, cb, world)
  pushTri(buf, fl[0], fl[1], fl[2], br[0], br[1], br[2], fr[0], fr[1], fr[2], cr, cg, cb, world)
}

// Emit two triangular gable end walls at x = ±w/2, base at y, apex at y + h
function pushGableEnds(buf, w, d, h, hex, y, world) {
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  const W = w / 2, D = d / 2
  pushTri(buf, W, y, D, W, y, -D, W, y + h, 0, cr, cg, cb, world)
  pushTri(buf, -W, y, -D, -W, y, D, -W, y + h, 0, cr, cg, cb, world)
}

// Emit a framed two-pane window with crisp frame quad, glass pane, vertical mullion, and protruding 3D sill
function addWindow(out, world, { x, y, z, ry, w, h, frameCol, sillCol, litBucket, mullion = true, sill = true }) {
  const { solid, glassOff, glassWarm, glassCool } = out
  const nx = Math.sin(ry), nz = Math.cos(ry)
  // clear depth separation: wall (0) < frame (+0.04) < glass (+0.075) < mullion (+0.105)
  pushQuad(solid, w + .18, h + .16, frameCol, x + nx * .04, y, z + nz * .04, ry, world)
  const gBuf = litBucket === 1 ? glassWarm : litBucket === 2 ? glassCool : glassOff
  pushQuad(gBuf, w, h, 0xffffff, x + nx * .075, y, z + nz * .075, ry, world)
  if (mullion) pushQuad(solid, .07, h + .02, frameCol, x + nx * .105, y, z + nz * .105, ry, world)
  if (sill) {
    const sw = w + .28, sd = .18
    const boxW = Math.abs(nx) > .5 ? sd : sw
    const boxD = Math.abs(nx) > .5 ? sw : sd
    pushBox(solid, boxW, .10, boxD, sillCol, x + nx * .09, y - h / 2 - .13, z + nz * .09, world)
  }
}

// Pick deterministic window lighting state: 0 = unlit, 1 = warm amber, 2 = soft neutral white
function pickLit(r, warmRate = .38, coolRate = .12) {
  const u = r()
  return u < warmRate ? 1 : u < warmRate + coolRate ? 2 : 0
}

// Build a projecting balcony assembly on a long facade (+z when side = 1, -z when side = -1)
function addBalcony(out, world, { x, y, zFace, side, bw, depth, floorH, slabCol, panelCol, railCol, frameCol, topCanopy, r }) {
  const { solid, glassOff, glassWarm, glassCool } = out
  const ry = side > 0 ? 0 : Math.PI
  const zMid = zFace + side * (depth / 2)
  const zFront = zFace + side * (depth - .06)
  // (where someone would stand out on it: on the slab, by the rail)
  if (out.balconies) {
    const lx = x + bw * .18, lz = zFace + side * (depth - .3), { c, s } = world
    out.balconies.push({ x: world.x + lx * c + lz * s, y: world.y + y + .18, z: world.z - lx * s + lz * c, ry: Math.atan2(s, c) + ry, of: out.building })
  }
  // concrete floor slab
  pushBox(solid, bw, .18, depth, slabCol, x, y, zMid, world)
  // front balustrade panel (solid lower section + dark metal top handrail with open gap)
  const panelH = .64, railY = y + .18 + panelH + .16
  pushBox(solid, bw - .08, panelH, .10, panelCol, x, y + .18, zFront, world)
  pushBox(solid, bw, .06, .08, railCol, x, railY, zFront, world)
  // vertical side privacy cheeks & railing posts (corners + center)
  const cheekH = Math.min(floorH - .24, 1.85)
  for (const sx of [-1, 1]) {
    const px = x + sx * (bw / 2 - .05)
    pushBox(solid, .10, cheekH, depth * .72, slabCol, px, y + .18, zFace + side * (depth * .36), world)
    pushBox(solid, .07, panelH + .22, .07, railCol, px, y + .18, zFront, world)
  }
  pushBox(solid, .06, .20, .06, railCol, x, y + .18 + panelH, zFront, world)
  if (topCanopy) {
    pushBox(solid, bw + .06, .14, depth + .04, slabCol, x, y + floorH - .14, zMid + side * .02, world)
  }
  // balcony door (taller pane) + side window behind the balcony (spaced cleanly inside the side cheeks)
  const doorH = Math.min(floorH * .68, 1.52), doorW = Math.min(.62, bw * .27)
  const winW = Math.min(.78, bw * .33), winH = Math.min(floorH * .48, 1.06)
  const doorX = x - bw * .25, winX = x + bw * .21
  const doorY = y + .18 + doorH / 2
  const winY = y + .18 + doorH - winH / 2
  const lit = pickLit(r, .44, .12)
  pushQuad(solid, doorW + .14, doorH + .10, frameCol, doorX, doorY, zFace + side * .04, ry, world)
  const gBuf = lit === 1 ? glassWarm : lit === 2 ? glassCool : glassOff
  pushQuad(gBuf, doorW, doorH * .76, 0xffffff, doorX, doorY + doorH * .08, zFace + side * .075, ry, world)
  addWindow(out, world, { x: winX, y: winY, z: zFace, ry, w: winW, h: winH, frameCol, sillCol: slabCol, litBucket: lit, mullion: false, sill: true })
}

// Build parapet roof with penthouse & rooftop ventilation details (or commercial HVAC + skylights)
function addParapetRoof(out, world, { w, d, h, wallCol, metalCol, deckCol, trimCol, stairX, isApt, r }) {
  const { solid } = out
  const ph = isApt ? .52 : .58, pt = .30
  // recessed dark membrane roof deck
  pushBox(solid, w - pt, .10, d - pt, deckCol, 0, h - .06, 0, world)
  // four perimeter parapet walls
  pushBox(solid, w + .04, ph, pt, wallCol, 0, h, d / 2 - pt / 2, world)
  pushBox(solid, w + .04, ph, pt, wallCol, 0, h, -d / 2 + pt / 2, world)
  pushBox(solid, pt, ph, d - pt * 2, wallCol, w / 2 - pt / 2, h, 0, world)
  pushBox(solid, pt, ph, d - pt * 2, wallCol, -w / 2 + pt / 2, h, 0, world)
  // dark sheet-metal coping along top of parapet (non-overlapping corners)
  const ch = .09, cw = pt + .10, sideCopingL = Math.max(.2, d - pt - cw)
  pushBox(solid, w + .16, ch, cw, metalCol, 0, h + ph, d / 2 - pt / 2, world)
  pushBox(solid, w + .16, ch, cw, metalCol, 0, h + ph, -d / 2 + pt / 2, world)
  pushBox(solid, cw, ch, sideCopingL, metalCol, w / 2 - pt / 2, h + ph, 0, world)
  pushBox(solid, cw, ch, sideCopingL, metalCol, -w / 2 + pt / 2, h + ph, 0, world)

  if (isApt) {
    // stairwell / elevator machine-room penthouse
    const pw = Math.min(3.1, w * .26), pd = Math.min(2.7, d * .36), pH = 1.65 + r() * .35
    const px = Math.max(-w / 2 + pw / 2 + .7, Math.min(w / 2 - pw / 2 - .7, stairX))
    const pz = -d * .08
    const pentCol = shade(wallCol, .95)
    pushBox(solid, pw, pH, pd, pentCol, px, h, pz, world)
    pushBox(solid, pw + .26, .16, pd + .26, metalCol, px, h + pH, pz, world)
    pushBox(solid, .75, 1.15, .08, 0x3b4248, px, h + .1, pz + pd / 2 + .03, world)
    // rooftop HVAC unit + cylindrical exhaust cowls
    const sideDir = px > 0 ? -1 : 1
    const hx = sideDir * Math.min(w * .28, w / 2 - 1.8)
    pushBox(solid, 1.5, .72, 1.1, 0x8a9196, hx, h, d * .12, world)
    pushBox(solid, 1.3, .28, .08, 0x3a4046, hx, h + .22, d * .12 + .56, world)
    const nVents = r() < .5 ? 2 : 3
    for (let i = 0; i < nVents; i++) {
      const vx = -w * .32 + (i / Math.max(1, nVents - 1)) * w * .64
      const vz = (i % 2 === 0 ? -1 : 1) * d * .24
      if (Math.hypot(vx - px, vz - pz) < 2.2) continue
      pushCyl(solid, .20, .22, .65, 8, 0x7e858b, vx, h, vz, world)
      pushCyl(solid, .32, .32, .08, 8, metalCol, vx, h + .64, vz, world)
    }
  } else {
    // commercial/public roof: skylight monitors + air-handling units
    const nSky = Math.max(2, Math.min(4, Math.floor(w / 5.8)))
    const skyW = Math.min(3.4, (w - 3.6) / nSky - 1.1)
    for (let i = 0; i < nSky; i++) {
      const sx = -w / 2 + 2.2 + (i + .5) * ((w - 4.4) / nSky)
      pushBox(solid, skyW, .35, 1.8, trimCol, sx, h, -d * .14, world)
      pushHipRoof(solid, skyW - .15, 1.65, .52, 0, 0x7e99ab, sx, h + .35, -d * .14, world)
    }
    const nHvac = w > 18 ? 3 : 2
    for (let i = 0; i < nHvac; i++) {
      const hx = -w * .28 + (i / Math.max(1, nHvac - 1)) * w * .56
      pushBox(solid, 2.1, .92, 1.5, 0x8c9398, hx, h, d * .22, world)
      pushBox(solid, 1.7, .38, .08, 0x3b4248, hx, h + .26, d * .22 + .76, world)
      pushCyl(solid, .24, .24, .55, 8, metalCol, hx + 1.4, h, d * .22 - .3, world)
    }
  }
}

// Build low-pitched hipped or shallow two-tone gable roof with vents/chimneys
function addPitchedRoof(out, world, { w, d, h, wallCol, roofCol, trimCol, metalCol, hipped, rise, r }) {
  const { solid } = out
  const over = .46
  // fascia / eaves trim under roof
  pushBox(solid, w + .26, .22, d + .26, trimCol, 0, h - .18, 0, world)
  if (hipped) {
    pushHipRoof(solid, w, d, rise, over, roofCol, 0, h, 0, world)
    const ridgeL = Math.max(.7, (w / 2 + over - (d / 2 + over) * .72) * 2)
    pushBox(solid, ridgeL + .2, .14, .22, shade(roofCol, .82), 0, h + rise - .04, 0, world)
  } else {
    // two-tone gable: wall-coloured end triangles + thick overhanging roof slabs
    pushGableEnds(solid, w, d, rise, wallCol, h, world)
    const D = d / 2 + over, ang = Math.atan2(rise, d / 2), slopeL = D / Math.cos(ang), thick = .18
    const cy = h + rise - (D / 2) * Math.tan(ang) + thick / (2 * Math.cos(ang))
    const slabW = w + over * 2
    pushBoxRx(solid, slabW, thick, slopeL, roofCol, 0, cy, D / 2, ang, world)
    pushBoxRx(solid, slabW, thick, slopeL, roofCol, 0, cy, -D / 2, -ang, world)
    pushBox(solid, slabW + .08, .16, .28, shade(roofCol, .82), 0, h + rise + .02, 0, world)
  }
  // twin ventilation chimneys rising through the roof slope
  const cx1 = -w * .24 + r.range(-.4, .4), cx2 = w * .22 + r.range(-.4, .4)
  for (const [cx, cz] of [[cx1, -d * .14], [cx2, d * .12]]) {
    const roofY = h + rise * (1 - Math.abs(cz) / (d / 2 + over))
    const chH = Math.max(.65, h + rise + .45 - roofY)
    pushBox(solid, .68, chH, .68, 0x6f6862, cx, roofY - .2, cz, world)
    pushBox(solid, .82, .10, .82, metalCol, cx, roofY - .2 + chH, cz, world)
  }
}

// Both levels of detail draw the same floors, entrance, balconies and roof.
// Keep the random stream in map order for the fixtures that follow.
export function blockLayout(b, r = rng(blockSeed(b))) {
  const apt = isApartment(b), { w, h } = b
  const frameCol = r() < .62 ? 0xf1efe9 : 0x383f45
  const balconyCol = r.pick(BALCONY_COLORS)
  const roofCol = r.pick(ROOF_COLORS)
  const doorCol = r() < .5 ? 0x4f3c2f : 0x3b4a56
  const plinthH = apt ? .72 : .56, bodyH = Math.max(2.2, h - plinthH)
  const floors = apt ? Math.max(2, Math.round(bodyH / 2.25)) : h >= 5.3 ? 2 : 1
  const nBays = apt ? Math.max(3, Math.min(7, Math.round((w - 1.1) / 2.45))) : Math.max(3, Math.round(w / 4.2))
  const stairIdx = Math.floor(nBays / 2)
  const allBands = apt && r() < .5, roofRoll = apt ? r() : 0, balcStyle = apt ? r.int(0, 2) : -1
  const frontBalc = new Set(), backBalc = new Set()
  if (apt) for (let i = 0; i < nBays; i++) {
    const outer = i === 0 || i === nBays - 1
    const innerPair = nBays >= 5 && (i === 1 || i === nBays - 2)
    if (balcStyle === 0) {
      if (outer || (nBays >= 4 && i === stairIdx)) backBalc.add(i)
      if (outer && i !== stairIdx) frontBalc.add(i)
    } else if (balcStyle === 1) {
      if (i % 2 === 0 || innerPair) backBalc.add(i)
    } else {
      if (outer && i !== stairIdx) frontBalc.add(i)
      if (outer || (nBays >= 5 && i === stairIdx)) backBalc.add(i)
    }
  }
  const hipped = roofRoll < .8, rise = roofRoll < .45 ? 0 : Math.min(2.2, Math.max(1.35, b.d * (hipped ? .23 : .25)))
  return { apt, frameCol, balconyCol, roofCol, doorCol, plinthH, bodyH, floors, nBays, stairIdx, allBands, hipped, rise, frontBalc, backBalc }
}

function emitBlock(out, b, seed, world) {
  const r = rng(seed)
  const w = b.w, d = b.d, h = b.h
  const { apt, frameCol, balconyCol, roofCol, doorCol, plinthH, bodyH, floors, nBays, stairIdx, allBands, hipped, rise, frontBalc, backBalc } = blockLayout(b, r)
  const wallCol = shade(b.wall ?? 0xd9d2c4, .88)
  const plinthCol = shade(wallCol, .60, 0x565c60, .45)
  const trimCol = shade(wallCol, 1.14, 0xf4f1ea, .42)
  const bandCol = shade(wallCol, .91)
  const metalCol = 0x4b5258
  const deckCol = 0x45494e
  const railCol = 0x2f3439

  const { solid, glassWarm } = out

  // 1. Ground-floor foundation plinth (anchors building into sloped terrain, keeps windows above snow)
  pushBox(solid, w + .16, plinthH + SKIRT, d + .16, plinthCol, 0, -SKIRT, 0, world)
  pushBox(solid, w + .26, .10, d + .26, trimCol, 0, plinthH - .02, 0, world)

  // 2. Main wall mass + corner pilasters
  pushBox(solid, w, bodyH, d, wallCol, 0, plinthH, 0, world)
  const pilW = apt ? .24 : .32
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    pushBox(solid, pilW, bodyH, pilW, trimCol, sx * (w / 2 - pilW * .35), plinthH, sz * (d / 2 - pilW * .35), world)
  }

  if (apt) {
    // ---------- Residential apartment block ----------
    const floorH = bodyH / floors
    const baySpan = (w - 1.1) / nBays
    const bayX = i => -w / 2 + .55 + (i + .5) * baySpan
    const stairX = bayX(stairIdx)

    // subtle horizontal floor stringcourses (every floor on ~50% of buildings, else above floor 1)
    for (let f = 1; f < floors; f++) {
      if (!allBands && f > 1) continue
      pushBox(solid, w + .12, .11, d + .12, bandCol, 0, plinthH + f * floorH - .05, 0, world)
    }

    // stairwell vertical bay surround + ground-floor entrance & projecting canopy (on +z street side)
    const stairW = Math.min(2.3, baySpan * .88)
    pushBox(solid, stairW, bodyH, .14, bandCol, stairX, plinthH, d / 2 + .03, world)
    const canW = Math.min(2.6, stairW + .4), canD = 1.05, canY = plinthH + Math.min(1.65, floorH * .76)
    pushBox(solid, 1.5, canY - .15, .14, 0x3b4046, stairX, .12, d / 2 + .06, world)
    pushBox(solid, 1.12, canY - .35, .16, doorCol, stairX - .14, .14, d / 2 + .08, world)
    pushBox(solid, canW, .16, canD, trimCol, stairX, canY, d / 2 + canD / 2, world)
    pushBox(solid, canW + .08, .06, canD + .06, metalCol, stairX, canY + .15, d / 2 + canD / 2, world)
    pushBox(solid, .08, canY + .4, .08, railCol, stairX - canW / 2 + .16, -.4, d / 2 + canD - .14, world)
    pushBox(solid, .08, canY + .4, .08, railCol, stairX + canW / 2 - .16, -.4, d / 2 + canD - .14, world)
    pushBox(solid, canW * .9, .45, canD * .85, plinthCol, stairX, -.32, d / 2 + canD * .42, world)
    const sideH = Math.min(1.2, canY - .55)
    pushQuad(glassWarm, .30, sideH, 0xffffff, stairX + .54, .22 + sideH / 2, d / 2 + .155, 0, world)
    // Glazed lobby door, brass push plate and the call buttons by the sidelight.
    pushQuad(glassWarm, .69, sideH * .8, 0xffffff, stairX - .22, .39 + sideH / 2, d / 2 + .18, 0, world)
    pushQuad(solid, .09, .44, 0xd7b16d, stairX + .246, .91, d / 2 + .18, 0, world)
    pushQuad(solid, .21, .42, railCol, stairX + .54, 1, d / 2 + .176, 0, world)
    for (let i = 0; i < 4; i++) pushQuad(solid, .115, .04, trimCol, stairX + .54, .88 + i * .08, d / 2 + .19, 0, world)
    // upper stairwell landing windows (tall narrow vertical panes shifted to half-landings, flush on stairwell surround)
    for (let f = 1; f < floors; f++) {
      const sy = plinthH + f * floorH + .12
      if (sy + .65 < h - .25) {
        addWindow(out, world, { x: stairX, y: sy, z: d / 2 + .10, ry: 0, w: .72, h: Math.min(1.35, floorH * .60), frameCol, sillCol: trimCol, litBucket: 1, mullion: false, sill: true })
      }
    }

    // decide roof style early so top-floor balcony canopies only appear under flat parapet roofs (pitched roofs have eaves)
    const parapetRoof = rise === 0

    // balcony columns on upper floors (f >= 1)
    const winW = Math.min(1.36, baySpan * .58), winH = Math.min(1.16, floorH * .52)
    const balcW = Math.min(2.25, baySpan * .92), balcD = .92

    for (const side of [1, -1]) {
      const zFace = side * (d / 2), ry = side > 0 ? 0 : Math.PI
      const bSet = side > 0 ? frontBalc : backBalc
      for (let f = 0; f < floors; f++) {
        const floorY = plinthH + f * floorH
        const winY = floorY + floorH * .54
        for (let i = 0; i < nBays; i++) {
          if (side > 0 && i === stairIdx) continue
          const bx = bayX(i)
          if (f >= 1 && bSet.has(i)) {
            addBalcony(out, world, { x: bx, y: floorY, zFace, side, bw: balcW, depth: balcD, floorH, slabCol: trimCol, panelCol: balconyCol, railCol, frameCol, topCanopy: parapetRoof && f === floors - 1, r })
          } else {
            addWindow(out, world, { x: bx, y: winY, z: zFace, ry, w: winW, h: winH, frameCol, sillCol: trimCol, litBucket: pickLit(r), mullion: true, sill: true })
          }
        }
      }
      // small basement vents along the plinth on long walls
      for (let i = 0; i < nBays; i += 2) {
        if (side > 0 && i === stairIdx) continue
        pushBox(solid, .55, .24, .06, 0x2f353a, bayX(i), .22, zFace + side * .09, world)
      }
    }

    // short end walls (+x and -x): properly proportioned 1–3 bays (never squished)
    const quietEnd = r() < .32
    const endBays = quietEnd ? 1 : d >= 9.4 ? 3 : d >= 6.4 ? 2 : 1
    const endSpan = (d - 1.4) / endBays
    const endWinW = quietEnd ? .92 : Math.min(1.22, endSpan * .46)
    for (const side of [1, -1]) {
      const xFace = side * (w / 2), ry = side > 0 ? Math.PI / 2 : -Math.PI / 2
      for (let f = 0; f < floors; f++) {
        const winY = plinthH + f * floorH + floorH * .54
        for (let j = 0; j < endBays; j++) {
          const bz = -d / 2 + .7 + (j + .5) * endSpan
          addWindow(out, world, { x: xFace, y: winY, z: bz, ry, w: endWinW, h: winH, frameCol, sillCol: trimCol, litBucket: pickLit(r, .30, .10), mullion: !quietEnd, sill: true })
        }
      }
    }

    // roof variety: ~45% parapet flat roof + penthouse, ~35% hipped roof, ~20% two-tone shallow gable
    if (parapetRoof) {
      addParapetRoof(out, world, { w, d, h, wallCol, metalCol, deckCol, trimCol, stairX, isApt: true, r })
    } else {
      addPitchedRoof(out, world, { w, d, h, wallCol, roofCol, trimCol, metalCol, hipped, rise, r })
    }
  } else {
    // ---------- Wide low-rise commercial / school / public block ----------
    const floorH = bodyH / floors
    const canW = Math.min(4.4, w * .24), canD = 1.25, canY = plinthH + Math.min(2.1, floorH * .82)
    const nPilX = nBays
    for (let i = 1; i < nPilX; i++) {
      const px = -w / 2 + (i / nPilX) * w
      if (Math.abs(px) >= canW * .55) pushBox(solid, .28, bodyH, .14, bandCol, px, plinthH, d / 2 + .03, world)
      pushBox(solid, .28, bodyH, .14, bandCol, px, plinthH, -d / 2 - .03, world)
    }
    const nPilZ = Math.max(2, Math.round(d / 4.2))
    for (let j = 1; j < nPilZ; j++) {
      const pz = -d / 2 + (j / nPilZ) * d
      pushBox(solid, .14, bodyH, .28, bandCol, w / 2 + .03, plinthH, pz, world)
      pushBox(solid, .14, bodyH, .28, bandCol, -w / 2 - .03, plinthH, pz, world)
    }
    if (floors === 2) pushBox(solid, w + .14, .14, d + .14, trimCol, 0, plinthH + floorH - .07, 0, world)

    // prominent front entrance canopy + glazed double doorway on +z
    pushBox(solid, canW, .22, canD, metalCol, 0, canY, d / 2 + canD / 2, world)
    pushBox(solid, canW * .72, canY - .15, .14, 0x353c42, 0, .12, d / 2 + .05, world)
    pushBox(solid, .12, canY + .35, .12, metalCol, -canW / 2 + .22, -.35, d / 2 + canD - .16, world)
    pushBox(solid, .12, canY + .35, .12, metalCol, canW / 2 - .22, -.35, d / 2 + canD - .16, world)
    pushQuad(glassWarm, canW * .56, canY - .48, 0xffffff, 0, .22 + (canY - .48) / 2, d / 2 + .145, 0, world)

    const winH = Math.min(1.22, floorH * .48)
    for (const side of [1, -1]) {
      const zFace = side * (d / 2), ry = side > 0 ? 0 : Math.PI
      for (let f = 0; f < floors; f++) {
        const winY = plinthH + f * floorH + floorH * .54
        for (let i = 0; i < nPilX; i++) {
          const bx = -w / 2 + ((i + .5) / nPilX) * w
          if (side > 0 && f === 0 && Math.abs(bx) < canW * .65) continue
          const bw = Math.min(2.3, (w / nPilX) * .66)
          addWindow(out, world, { x: bx, y: winY, z: zFace, ry, w: bw, h: winH, frameCol: 0x384047, sillCol: trimCol, litBucket: pickLit(r, .24, .18), mullion: true, sill: true })
        }
      }
    }
    for (const side of [1, -1]) {
      const xFace = side * (w / 2), ry = side > 0 ? Math.PI / 2 : -Math.PI / 2
      for (let f = 0; f < floors; f++) {
        const winY = plinthH + f * floorH + floorH * .54
        for (let j = 0; j < nPilZ; j++) {
          const bz = -d / 2 + ((j + .5) / nPilZ) * d
          const bw = Math.min(2.2, (d / nPilZ) * .62)
          addWindow(out, world, { x: xFace, y: winY, z: bz, ry, w: bw, h: winH, frameCol: 0x384047, sillCol: trimCol, litBucket: pickLit(r, .20, .16), mullion: true, sill: true })
        }
      }
    }
    addParapetRoof(out, world, { w, d, h, wallCol, metalCol, deckCol, trimCol, stairX: 0, isApt: false, r })
  }
}

// Shared materials for all block buildings across boards (registered once in NIGHT_MATS)
let _mats = null
export function blockMats() {
  if (!_mats) {
    const solid = standardMat({ vertexColors: true, roughness: .82, metalness: .04 })
    const glassOff = standardMat({ color: 0x364754, roughness: .22, metalness: .38 })
    const glassWarm = standardMat({ color: 0x3a4b56, roughness: .24, metalness: .35, emissive: 0xffca72, emissiveIntensity: 0 })
    const glassCool = standardMat({ color: 0x3a4b56, roughness: .24, metalness: .35, emissive: 0xe6e4d6, emissiveIntensity: 0 })
    NIGHT_MATS.push([glassWarm, 0, 1.05], [glassCool, 0, .82])
    for (const m of [glassOff, glassWarm, glassCool]) sunGlass(m)
    _mats = { solid, glassOff, glassWarm, glassCool }
  }
  return _mats
}

// Build BufferGeometries for one block at the origin (base y = 0, skirt down to -SKIRT)
export function blockGeos(b, { seed = blockSeed(b) } = {}) {
  const out = { solid: createBuf(true), glassOff: createBuf(false), glassWarm: createBuf(false), glassCool: createBuf(false) }
  emitBlock(out, b, seed, null)
  return {
    solid: bufToGeo(out.solid),
    glassOff: bufToGeo(out.glassOff),
    glassWarm: bufToGeo(out.glassWarm),
    glassCool: bufToGeo(out.glassCool),
  }
}

// Single detailed block at the origin as a THREE.Group (for tests and previews)
export function blockModel(b, opts) {
  const geos = blockGeos(b, opts)
  const mats = blockMats()
  const g = new THREE.Group()
  g.name = 'block'
  if (geos.solid) {
    const m = new THREE.Mesh(geos.solid, mats.solid)
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }
  for (const [k, mat] of [['glassOff', mats.glassOff], ['glassWarm', mats.glassWarm], ['glassCool', mats.glassCool]]) {
    if (!geos[k]) continue
    const m = new THREE.Mesh(geos[k], mat)
    m.castShadow = false; m.receiveShadow = true
    g.add(m)
  }
  return g
}

// Pack an entire board's block buildings ([{ x, y, z, w, d, h, a, wall }]) into at most 4 static meshes
export function buildBlockGroup(blocks) {
  const g = new THREE.Group()
  g.name = 'blocks'
  if (!blocks.length) return g
  const out = { solid: createBuf(true), glassOff: createBuf(false), glassWarm: createBuf(false), glassCool: createBuf(false), balconies: [] }
  const world = { x: 0, y: 0, z: 0, c: 1, s: 0 }
  for (const b of blocks) {
    const a = b.a || 0
    world.x = b.x; world.y = b.y; world.z = b.z; world.c = Math.cos(a); world.s = Math.sin(a)
    out.building = b
    emitBlock(out, b, blockSeed(b), world)
  }
  // (where one can stand on them, on the map; `of` says whose balcony)
  g.userData.balconies = out.balconies
  const mats = blockMats()
  const solidGeo = bufToGeo(out.solid)
  if (solidGeo) {
    const m = new THREE.Mesh(solidGeo, mats.solid)
    m.castShadow = m.receiveShadow = true
    m.name = 'blocks-solid'
    g.add(m)
  }
  for (const [k, mat] of [['glassOff', mats.glassOff], ['glassWarm', mats.glassWarm], ['glassCool', mats.glassCool]]) {
    const geo = bufToGeo(out[k])
    if (!geo) continue
    const m = new THREE.Mesh(geo, mat)
    m.castShadow = false; m.receiveShadow = true
    m.name = 'blocks-' + k
    g.add(m)
  }
  return g
}
