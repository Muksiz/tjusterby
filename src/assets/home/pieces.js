// The home's modelling kit (issue #425): pieces with a surface (surfaces.js SURF) laid on them in metres, softened
// edges that catch the light, cloth, leaves, and the clipping that keeps the rooms under their roof.
import * as THREE from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { HOME_LAYOUT } from '../../world/home/homeplan.js'
import { SURF } from './surfaces.js'

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3()
const _c = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0)
let count = 0
// a repeatable number 0..1 for the n:th piece, so boards cut from one picture don't look alike
const luck = n => { const x = Math.sin(n * 91.17 + 4.7) * 43758.5453; return x - Math.floor(x) }
// (each builder starts counting afresh: the same house every time)
export const startPieces = n => { count = n }

// A primitive placed in the room. surf: its surface (a name in SURF, or a surface's own { i, size, rough }); rough, metal, relief: instead of the surface's own; own: keep the
// geometry's uv (leaves); grain: 'x', 'y' or 'z', the way the grain runs if not along the longest side; tint: a second
// colour over its height [colour, from, to] in the piece's own space
export function piece(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, q = null } = {},
  surf = 'plain', { rough, metal, relief = 1, own = false, grain = null, scale = 1, tint = null } = {}) {
  const spec = typeof surf === 'string' ? SURF[surf] : surf, g = geo.index ? geo.toNonIndexed() : geo
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(own && k === 'uv')) g.deleteAttribute(k)
  const { position: P, normal: N } = g.attributes, n = P.count, id = count++
  _s.set(sx, sy, sz)
  _m.compose(_p.set(x, y, z), q ?? _q.setFromEuler(_e.set(rx, ry, rz)), _s)
  const [su, sv] = spec.size, col = new Float32Array(n * 3), fin = new Float32Array(n * 4)
  _c.set(color)
  const vary = spec.vary ? 1 + (luck(id) - .5) * 2 * spec.vary : 1
  const { r, g: gr, b } = _c.multiplyScalar(vary)
  let second = null
  if (tint) second = new THREE.Color(tint[0])
  for (let i = 0; i < n; i++) {
    let k = 0
    if (second) { k = Math.min(1, Math.max(0, (P.getY(i) - tint[1]) / (tint[2] - tint[1]))) }
    col[i * 3] = second ? r + (second.r - r) * k : r; col[i * 3 + 1] = second ? gr + (second.g - gr) * k : gr; col[i * 3 + 2] = second ? b + (second.b - b) * k : b
    fin[i * 4] = spec.i; fin[i * 4 + 1] = rough ?? spec.rough; fin[i * 4 + 2] = metal ?? spec.metal ?? 0; fin[i * 4 + 3] = relief
  }
  if (!own) {
    // the picture laid on from the side each face looks to. Grained pieces in their own space, along the grain
    g.computeBoundingBox()
    const bb = g.boundingBox, span = [(bb.max.x - bb.min.x) * sx, (bb.max.y - bb.min.y) * sy, (bb.max.z - bb.min.z) * sz]
    const long = grain ? 'xyz'.indexOf(grain) : span.indexOf(Math.max(...span)), scl = [sx, sy, sz]
    const out = new Float32Array(n * 2), a = [0, 0, 0], ou = luck(id + .3) * su, ov = luck(id + .7) * sv
    if (!spec.grain) g.applyMatrix4(_m)
    for (let i = 0; i < n; i += 3) {
      // (one side a triangle: its corners must not part ways)
      let nx = 0, ny = 0, nz = 0
      for (let k = 0; k < 3; k++) { nx += N.getX(i + k); ny += N.getY(i + k); nz += N.getZ(i + k) }
      nx = Math.abs(nx); ny = Math.abs(ny); nz = Math.abs(nz)
      const side = nx > ny && nx > nz ? 0 : ny > nz ? 1 : 2
      for (let k = i; k < i + 3; k++) {
        a[0] = P.getX(k); a[1] = P.getY(k); a[2] = P.getZ(k)
        let u, v
        if (spec.grain) {
          for (let j = 0; j < 3; j++) a[j] *= scl[j]
          const o1 = (long + 1) % 3, o2 = (long + 2) % 3
          // (the ends of a board show it across: a shorter stretch of the same rings)
          if (side === long) { u = a[o1] * .3 + ou; v = a[o2] + ov } else { u = a[long] + ou; v = (side === o1 ? a[o2] : a[o1]) + ov + side * .13 }
        } else if (side === 0) { u = a[2]; v = a[1] } else if (side === 1) { u = a[0]; v = a[2] } else { u = a[0]; v = a[1] }
        out[k * 2] = u / su / scale; out[k * 2 + 1] = v / sv / scale
      }
    }
    if (spec.grain) g.applyMatrix4(_m)
    g.setAttribute('uv', new THREE.BufferAttribute(out, 2))
  } else g.applyMatrix4(_m)
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setAttribute('finish', new THREE.BufferAttribute(fin, 4))
  return g
}
export const join = parts => mergeGeometries(parts.flat(9).filter(Boolean), false)

// ---------- shapes (their base on y = 0 unless noted) ----------
// A box with its edges planed off: the narrow faces take the light between the two sides they join
export function bevel(w, h, d, b = .006) {
  b = Math.min(b, w * .3, h * .3, d * .3)
  const X = w / 2, Yy = h / 2, Z = d / 2, pos = [], nor = []
  const corner = (sx, sy, sz, a) => [sx * (a === 0 ? X : X - b), sy * (a === 1 ? Yy : Yy - b) + Yy, sz * (a === 2 ? Z : Z - b)]
  const dirs = [(sx) => [sx, 0, 0], (_, sy) => [0, sy, 0], (_, __, sz) => [0, 0, sz]]
  const tri = (list, out) => {
    const [p, q, r] = list.map(l => l[0])
    const cx = (q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1])
    const cy = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2])
    const cz = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    const l = cx * out[0] + cy * out[1] + cz * out[2] < 0 ? [list[0], list[2], list[1]] : list
    for (const [v, m] of l) { pos.push(...v); nor.push(...m) }
  }
  const quad = (a, b2, c, e, out) => { tri([a, b2, c], out); tri([a, c, e], out) }
  const S = [-1, 1]
  for (const s of S) {
    quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [corner(s, p, q, 0), [s, 0, 0]]), [s, 0, 0])
    quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [corner(p, s, q, 1), [0, s, 0]]), [0, s, 0])
    quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [corner(p, q, s, 2), [0, 0, s]]), [0, 0, s])
  }
  for (const s of S) for (const t of S) {
    for (const [a, c] of [[0, 1], [0, 2], [1, 2]]) {
      const free = 3 - a - c, sg = k => { const v = [0, 0, 0]; v[a] = s; v[c] = t; v[free] = k; return v }
      const p = sg(-1), q = sg(1), out = [0, 0, 0]
      out[a] = s; out[c] = t
      quad([corner(...p, a), dirs[a](...p)], [corner(...q, a), dirs[a](...q)], [corner(...q, c), dirs[c](...q)], [corner(...p, c), dirs[c](...p)], out)
    }
    for (const u of S) tri([0, 1, 2].map(a => [corner(s, t, u, a), dirs[a](s, t, u)]), [s, t, u])
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  return g
}
export const slab = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)
export const soft = (w, h, d, r = .05, seg = Math.max(w, h, d) < .16 ? 1 : 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)).translate(0, h / 2, 0)
export const drum = (rt, rb, h, seg = 20) => new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0)
// (a knob needs no more than a few faces)
export const orb = (r, d = 2) => new THREE.IcosahedronGeometry(r, r < .03 ? Math.min(d, 1) : d)
export const ring = (r, t, seg = 28, sides = 8) => new THREE.TorusGeometry(r, t, sides, seg).rotateX(Math.PI / 2)
// turned on a lathe: [[radius, height], …], corners kept sharp where a point is given twice
export const turned = (profile, seg = 24) => new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), seg)
export const pot = (r, h, seg = 22) => turned([[0, 0], [r * .72, 0], [r * .74, .008], [r * .97, h * .82], [r * .97, h * .82], [r * 1.05, h * .83], [r * 1.07, h * .98], [r * 1.02, h], [r * .93, h * .99], [r * .9, h * .85], [0, h * .85]], seg)
export function rod(a, b, r, seg = 8, r2 = r) {
  const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), l = v.length()
  return new THREE.CylinderGeometry(r2, r, l, seg, 1).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, v.divideScalar(l))).translate(...a)
}
export const pipe = (pts, r, seg = 24, sides = 8) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), seg, r, sides)
// Capitals drawn with rods, for a maker's name on metal: the strokes of each on a unit square, [x, y, x, y]
const STROKES = {
  A: [[0, 0, .5, 1], [1, 0, .5, 1], [.22, .38, .78, .38]], C: [[1, .85, .7, 1], [.7, 1, .3, 1], [.3, 1, 0, .7], [0, .7, 0, .3], [0, .3, .3, 0], [.3, 0, .7, 0], [.7, 0, 1, .15]],
  E: [[0, 0, 0, 1], [0, 1, .9, 1], [0, .5, .75, .5], [0, 0, .9, 0]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, .5, 1, .5]], I: [[.5, 0, .5, 1]], M: [[0, 0, 0, 1], [0, 1, .5, .35], [.5, .35, 1, 1], [1, 1, 1, 0]],
  O: [[.3, 0, .7, 0], [.7, 0, 1, .3], [1, .3, 1, .7], [1, .7, .7, 1], [.7, 1, .3, 1], [.3, 1, 0, .7], [0, .7, 0, .3], [0, .3, .3, 0]], R: [[0, 0, 0, 1], [0, 1, .8, 1], [.8, 1, .8, .5], [.8, .5, 0, .5], [.35, .5, 1, 0]],
  S: [[1, .85, .7, 1], [.7, 1, .25, 1], [.25, 1, 0, .75], [0, .75, .25, .52], [.25, .52, .75, .48], [.75, .48, 1, .25], [1, .25, .75, 0], [.75, 0, .3, 0], [.3, 0, 0, .15]], T: [[0, 1, 1, 1], [.5, 0, .5, 1]], V: [[0, 1, .5, 0], [1, 1, .5, 0]],
}
// on(n, x, y): where the point (x, y) of the n:th letter lies; r: half a stroke's width
export const lettering = (text, on, r) => [...text].flatMap((ch, n) => STROKES[ch].map(([a, b, c, d]) => rod(on(n, a, b), on(n, c, d), r, 5)))
// A stuffed cushion lying down: full in the middle, pinched at the seam, its corners drawn out a little
export function pillow(w, d, h, seg = 10, sag = .12) {
  const pos = [], at = (i, j, s) => {
    const u = i / seg * 2 - 1, v = j / seg * 2 - 1, e = (1 - u * u) * (1 - v * v), full = Math.pow(Math.max(0, e), .36)
    const pull = 1 - sag * .5 * ((1 - v * v) * u * u + (1 - u * u) * v * v)
    const crease = 1 - .07 * Math.sin(u * 9 + v * 4) * (1 - full)
    return [u * w / 2 * pull, h / 2 + s * h / 2 * full * crease, v * d / 2 * pull]
  }
  for (const s of [1, -1]) for (let i = 0; i < seg; i++) for (let j = 0; j < seg; j++) {
    const a = at(i, j, s), b = at(i + 1, j, s), c = at(i + 1, j + 1, s), e = at(i, j + 1, s)
    if (s > 0) pos.push(a, c, b, a, e, c); else pos.push(a, b, c, a, c, e)
  }
  return smooth(pos.flat())
}
// normals shared by corners in the same place
export function smooth(pos) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  const P = g.attributes.position, N = g.attributes.normal, sum = new Map(), key = i => `${Math.round(P.getX(i) * 4e3)},${Math.round(P.getY(i) * 4e3)},${Math.round(P.getZ(i) * 4e3)}`
  for (let i = 0; i < P.count; i++) { const k = key(i), s = sum.get(k) ?? [0, 0, 0]; s[0] += N.getX(i); s[1] += N.getY(i); s[2] += N.getZ(i); sum.set(k, s) }
  for (let i = 0; i < P.count; i++) { const s = sum.get(key(i)), l = Math.hypot(...s); if (l > .35) N.setXYZ(i, s[0] / l, s[1] / l, s[2] / l) } // (where two sides meet flat, each keeps its own)
  return g
}
// Cloth over something: a sheet of nx × nz squares, f(u, v) → [x, y, z] with u, v 0..1; hem: its thickness, folded under
export function cloth(nx, nz, f, hem = 0) {
  const pos = []
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = f(i / nx, j / nz), b = f((i + 1) / nx, j / nz), c = f((i + 1) / nx, (j + 1) / nz), e = f(i / nx, (j + 1) / nz)
    pos.push(a, e, c, a, c, b)
  }
  if (hem) {
    const down = p => [p[0], p[1] - hem, p[2]], edge = (p, q) => pos.push(p, q, down(q), p, down(q), down(p))
    for (let i = 0; i < nx; i++) { edge(f(i / nx, 0), f((i + 1) / nx, 0)); edge(f((i + 1) / nx, 1), f(i / nx, 1)) }
    for (let j = 0; j < nz; j++) { edge(f(0, (j + 1) / nz), f(0, j / nz)); edge(f(1, j / nz), f(1, (j + 1) / nz)) }
  }
  return smooth(pos.flat())
}

// ---------- leaves ----------
// How wide a leaf is along its length (0..1 → 0..1)
const OUTLINE = {
  oval: u => Math.pow(Math.sin(Math.PI * Math.pow(u, .8)), .8),
  lance: u => Math.pow(Math.sin(Math.PI * Math.pow(u, .62)), 1.1),
  heart: u => Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u * 1.02 - .02), 2.2))) * Math.min(1, .55 + u * 3.4),
  fiddle: u => (.62 + .38 * Math.sin((u - .28) * 4.4)) * Math.sqrt(Math.min(1, u * 9)) * Math.sqrt(Math.min(1, (1 - u) * 5)),
  blade: u => Math.min(1, .55 + u * 1.3) * Math.pow(1 - u, .42),
}
// A leaf from its stalk at the origin out along +x, face up: folded along the midrib, drooping towards the tip.
// cuts: the slits of a monstera, from the edge in towards the rib
export function leaf(shape, len, wide, { fold = .22, droop = .3, cuts = 0, seg = 8, wave = 0 } = {}) {
  const pos = [], uvs = [], out = OUTLINE[shape]
  const at = (u, s) => {
    let w = out(u) * wide / 2
    if (wave) w *= 1 + wave * Math.sin(u * 34)
    const a = droop * u, x = len * (droop ? Math.sin(a) / droop : u), y = -len * (droop ? (1 - Math.cos(a)) / droop : 0)
    return [x - Math.sin(a) * w * fold * -Math.abs(s), y + Math.cos(a) * w * Math.abs(s) * fold, s * w]
  }
  const quad = (a, b, c, d, ua, ub, uc, ud) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uvs.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud) }
  const n = cuts ? cuts * 2 : seg
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n
    // the slit eats most of every second stretch, from a third of the way out
    const reach = cuts && i % 2 && i > 1 && i < n - 1 ? .42 : 1
    const mid = cuts ? .42 : 0
    const strip = (r0, r1) => {
      const sweep = r => cuts ? .06 * r : 0
      const a = at(u0 + sweep(r0) * u0, s * r0), b = at(Math.min(1, u1 + sweep(r0) * u1), s * r0), c = at(Math.min(1, u1 + sweep(r1) * u1), s * r1), d = at(u0 + sweep(r1) * u0, s * r1)
      const t = (u, r) => [u, .5 + s * r * .5]
      if (s > 0) quad(a, d, c, b, t(u0, r0), t(u0, r1), t(u1, r1), t(u1, r0)); else quad(a, b, c, d, t(u0, r0), t(u1, r0), t(u1, r1), t(u0, r1))
    }
    if (mid) strip(0, mid)
    if (reach === 1) strip(mid, 1)
  }
  const g = smooth(pos)
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  return g
}

// Foliage by the thousand: one pointed, folded leaf after another written straight into the arrays, without a piece each.
export class Foliage {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uvs = []; this.fin = []; this.c = new THREE.Color() }
  // at (x, y, z), its tip towards (dx, dy, dz) (a unit vector), lit as if facing (nx, ny, nz)
  add(x, y, z, dx, dy, dz, len, wide, color, shade, nx, ny, nz) {
    // across: level, square to the way it points
    let ax = -dz, az = dx
    const l = Math.hypot(ax, az)
    if (l < .01) { ax = 1; az = 0 } else { ax /= l; az /= l }
    const ux = -az * dy, uy = az * dx - ax * dz, uz = ax * dy, w = wide / 2, m = len * .45, f = w * .35
    const base = [x, y, z], tip = [x + dx * len, y + dy * len - len * .12, z + dz * len]
    const mid = [x + dx * m, y + dy * m, z + dz * m]
    const left = [mid[0] - ax * w + ux * f, mid[1] + uy * f, mid[2] - az * w + uz * f], right = [mid[0] + ax * w + ux * f, mid[1] + uy * f, mid[2] + az * w + uz * f]
    const c = this.c.set(color).multiplyScalar(shade)
    this.pos.push(...base, ...left, ...tip, ...base, ...tip, ...right)
    this.uvs.push(0, .5, .45, 0, 1, .5, 0, .5, 1, .5, .45, 1)
    for (let i = 0; i < 6; i++) { this.nor.push(nx, ny, nz); this.col.push(c.r, c.g, c.b); this.fin.push(SURF.leaf.i, .55, 0, .5) }
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['uv', this.uvs, 2], ['finish', this.fin, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
    return g
  }
}

// ---------- the roof's line ----------
const { x1, kneeY, ridgeY } = HOME_LAYOUT.house
export const ROOF_SLOPE = (ridgeY - kneeY) / x1
// the roof's upper side, and its lining, at x (the slab is .24 thick)
export const roofOver = x => ridgeY - Math.abs(x) * ROOF_SLOPE
export const ROOF_THICK = .24
export const roofUnder = x => roofOver(x) - ROOF_THICK * Math.hypot(1, ROOF_SLOPE)
const CUT = ridgeY - ROOF_THICK * Math.hypot(1, ROOF_SLOPE) * .7

// Cut a geometry along the middle of the roof's slab, both slopes: what is inside ends in the roof, never beyond it
export function underRoof(geo) {
  const src = geo.index ? geo.toNonIndexed() : geo, names = Object.keys(src.attributes), at = names.map(k => src.attributes[k])
  const sizes = at.map(a => a.itemSize), total = sizes.reduce((a, b) => a + b, 0), n = src.attributes.position.count
  const pi = sizes.slice(0, names.indexOf('position')).reduce((a, b) => a + b, 0)
  const over = (v, side) => v[pi + 1] + side * v[pi] * ROOF_SLOPE - CUT
  const out = names.map(() => [])
  const read = i => { const v = Array.from({ length: total }); let o = 0; for (let k = 0; k < at.length; k++) for (let j = 0; j < sizes[k]; j++) v[o++] = at[k].array[i * sizes[k] + j]; return v }
  const emit = v => { let o = 0; for (let k = 0; k < at.length; k++) for (let j = 0; j < sizes[k]; j++) out[k].push(v[o++]) }
  // (nearly everything is well under it: copied as it is)
  const P = src.attributes.position.array, clear = i => P[i * 3 + 1] + Math.abs(P[i * 3]) * ROOF_SLOPE < CUT
  for (let i = 0; i < n; i += 3) {
    if (clear(i) && clear(i + 1) && clear(i + 2)) {
      for (let k = 0; k < at.length; k++) { const a = at[k].array, s = sizes[k], o = out[k]; for (let j = i * s; j < (i + 3) * s; j++) o.push(a[j]) }
      continue
    }
    let poly = [read(i), read(i + 1), read(i + 2)]
    for (const side of [-1, 1]) {
      if (!poly.some(v => over(v, side) > 0)) continue
      const next = []
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k], b = poly[(k + 1) % poly.length], da = over(a, side), db = over(b, side)
        if (da <= 0) next.push(a)
        if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); next.push(a.map((v, j) => v + (b[j] - v) * t)) }
      }
      poly = next
      if (poly.length < 3) break
    }
    for (let k = 1; k + 1 < poly.length; k++) { emit(poly[0]); emit(poly[k]); emit(poly[k + 1]) }
  }
  const g = new THREE.BufferGeometry()
  names.forEach((k, j) => g.setAttribute(k, new THREE.Float32BufferAttribute(out[j], sizes[j])))
  return g
}

// A merged geometry, cut up by where its triangles stand (cell: metres, a square of the plan each), so the camera draws
// only what it faces; corners alike are shared, which leaves the GPU a third of the vertices to work out.
export function chunks(geo, cell = 5.5) {
  const names = ['position', ...Object.keys(geo.attributes).filter(k => k !== 'position')], src = names.map(k => geo.attributes[k].array), sizes = names.map(k => geo.attributes[k].itemSize)
  const P = geo.attributes.position.array, n = P.length / 3, cells = new Map()
  for (let i = 0; i < n; i += 3) {
    const x = (P[i * 3] + P[i * 3 + 3] + P[i * 3 + 6]) / 3, z = (P[i * 3 + 2] + P[i * 3 + 5] + P[i * 3 + 8]) / 3
    const key = Math.floor(x / cell + 50) * 1000 + Math.floor(z / cell + 50)
    let list = cells.get(key)
    if (!list) cells.set(key, list = [])
    list.push(i)
  }
  const total = sizes.reduce((a, b) => a + b, 0), row = new Float32Array(total), bits = new Int32Array(row.buffer)
  return [...cells.values()].map(list => {
    const most = list.length * 3, size = 1 << Math.ceil(Math.log2(most * 2)), table = new Int32Array(size).fill(-1), index = new Uint32Array(most)
    const kept = new Float32Array(most * total), keptBits = new Int32Array(kept.buffer)
    let count = 0, m = 0
    for (const first of list) for (let i = first; i < first + 3; i++) {
      let o = 0, h = 17
      for (let k = 0; k < src.length; k++) for (let j = 0; j < sizes[k]; j++) row[o++] = src[k][i * sizes[k] + j] + 0
      for (let j = 0; j < total; j++) h = Math.imul(h ^ bits[j], 16777619) ^ h >>> 13
      let slot = (h ^ h >>> 16) & size - 1
      find: for (;;) {
        const at = table[slot]
        if (at < 0) { table[slot] = count; kept.set(row, count * total); index[m++] = count++; break }
        for (let j = 0; j < total; j++) if (keptBits[at * total + j] !== bits[j]) { slot = slot + 1 & size - 1; continue find }
        index[m++] = at
        break
      }
    }
    // (each stands on a middle of its own, so the nearest are drawn first and hide what is behind them)
    let cx = 0, cz = 0
    for (let i = 0; i < count; i++) { cx += kept[i * total]; cz += kept[i * total + 2] }
    cx /= count; cz /= count
    for (let i = 0; i < count; i++) { kept[i * total] -= cx; kept[i * total + 2] -= cz }
    // one interleaved buffer: position, normal and the rest of a vertex lie together
    const g = new THREE.BufferGeometry(), buffer = new THREE.InterleavedBuffer(kept.slice(0, count * total), total)
    let at = 0
    names.forEach((k, j) => { g.setAttribute(k, new THREE.InterleavedBufferAttribute(buffer, sizes[j], at)); at += sizes[j] })
    g.setIndex(new THREE.BufferAttribute(count < 65536 ? new Uint16Array(index) : index, 1))
    g.computeBoundingSphere()
    g.userData.at = [cx, 0, cz]
    return g
  })
}
// the chunks of a merged geometry as one group of meshes. far: metres beyond which they aren't worth drawing (within)
export function spread(geo, mat, name, { cell, cast = true, receive = true, far = 0 } = {}) {
  const group = new THREE.Group()
  group.userData.far = far
  group.name = name
  for (const g of chunks(geo, cell)) { const m = new THREE.Mesh(g, mat); m.name = name; m.position.set(...g.userData.at); m.castShadow = cast; m.receiveShadow = receive; group.add(m) }
  return group
}

// Leave out a group's chunks that are further off than they are worth
export function within(group, eye) {
  const { far } = group.userData
  for (const m of group.children) m.visible = Math.hypot(m.position.x - eye.x, m.position.z - eye.z) - m.geometry.boundingSphere.radius < far
}

// the four sides of a frame w × h standing in the xy plane, its middle at the origin: bars t wide and d deep
export function frame(w, h, t, d, color, xf, surf = 'wood', opts = {}, b = .004) {
  const base = new THREE.Matrix4().compose(new THREE.Vector3(xf.x ?? 0, xf.y ?? 0, xf.z ?? 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(xf.rx ?? 0, xf.ry ?? 0, xf.rz ?? 0)), new THREE.Vector3(1, 1, 1))
  return [
    piece(bevel(w, t, d, b), color, { y: h / 2 - t }, surf, opts), piece(bevel(w, t, d, b), color, { y: -h / 2 }, surf, opts),
    piece(bevel(t, h - t * 2, d, b), color, { x: -w / 2 + t / 2, y: -h / 2 + t }, surf, opts), piece(bevel(t, h - t * 2, d, b), color, { x: w / 2 - t / 2, y: -h / 2 + t }, surf, opts),
  ].map(g => g.applyMatrix4(base))
}
