// The triangle buffers the apartment blocks (block.js) and Old Porvoo's houses (oldporvoo.js) are built in: many
// buildings into one non-indexed mesh. `world` ({ x, y, z, c, s }) places and turns what is pushed.
import * as THREE from 'three/webgpu'
import { kindsOf } from '../../world/facade.js'

// What a house is made of (world/facade.js KIND), by its paints: build() pushes it and returns them, [[hex, KIND], …]
export function madeOf(buf, build) {
  const from = buf.pos.length / 3
  kindsOf(buf.col, build(), buf.kind, from, buf.pos.length / 3)
}

const _c = new THREE.Color(), _c2 = new THREE.Color()

export function shade(hex, mul, mixHex = null, mixK = 0) {
  _c.set(hex)
  if (mixHex != null) _c.lerp(_c2.set(mixHex), mixK)
  _c.multiplyScalar(mul)
  return _c.getHex()
}

// Lightweight flat-array accumulator for non-indexed triangles (optional per-vertex colour)
export function createBuf(colored) {
  return { pos: [], norm: [], col: colored ? [] : null, kind: [] }
}

export function bufToGeo(buf) {
  if (!buf.pos.length) return null
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3))
  if (buf.col) {
    g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3))
    g.setAttribute('facade', new THREE.Float32BufferAttribute(buf.kind, 1))
  }
  return g
}

// Emit one flat-shaded triangle into a buffer, transformed by `world` ({ x, y, z, c, s }) if provided
export function pushTri(buf, ax, ay, az, bx, by, bz, cx, cy, cz, cr, cg, cb, world) {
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
export function pushBox(buf, w, h, d, hex, x, y, z, world) {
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
export function pushBoxRx(buf, w, h, d, hex, x, cy, z, rx, world) {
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
export function pushCyl(buf, rt, rb, h, seg, hex, x, y, z, world) {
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
export function pushQuad(buf, w, h, hex, x, y, z, ry, world) {
  let cr = 1, cg = 1, cb = 1
  if (buf.col) { _c.set(hex); cr = _c.r; cg = _c.g; cb = _c.b }
  const tx = Math.cos(ry) * (w / 2), tz = -Math.sin(ry) * (w / 2), hh = h / 2
  const ax = x - tx, az = z - tz, bx = x + tx, bz = z + tz
  pushTri(buf, ax, y - hh, az, bx, y - hh, bz, bx, y + hh, bz, cr, cg, cb, world)
  pushTri(buf, ax, y - hh, az, bx, y + hh, bz, ax, y + hh, az, cr, cg, cb, world)
}

// Emit a low-pitched Nordic hipped roof (valmtak), base at y, ridge along x (shorter with a larger ridgeRatio)
export function pushHipRoof(buf, w, d, h, over, hex, x, y, z, world, ridgeRatio = .72) {
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  const W = w / 2 + over, D = d / 2 + over
  const R = Math.max(.35, W - D * ridgeRatio)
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
export function pushGableEnds(buf, w, d, h, hex, y, world) {
  _c.set(hex)
  const cr = _c.r, cg = _c.g, cb = _c.b
  const W = w / 2, D = d / 2
  pushTri(buf, W, y, D, W, y, -D, W, y + h, 0, cr, cg, cb, world)
  pushTri(buf, -W, y, -D, -W, y, D, -W, y + h, 0, cr, cg, cb, world)
}
