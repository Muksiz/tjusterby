// The simhall's modelling kit (issue #427): one Mesher a room gathers everything built in it, sorted by what draws it,
// and hands back a mesh for each. Flat things (walls, floors, pools) are laid here in metres with tiles on them; shaped
// things come from the home's kit (home/pieces.js).
import * as THREE from 'three/webgpu'
import { piece } from '../home/pieces.js'
import { SURF } from '../home/surfaces.js'
import { archTop, grow } from '../../world/bath/bathshapes.js'
import { LIGHT_ROOMS, probeAt } from '../../world/bath/bathlight.js'
import { ROOMS } from '../../world/bath/bathplan.js'
import { FLOORS, TILE } from './surfaces.js'
import { MURK } from './skins.js'

const _c = new THREE.Color(), _v = new THREE.Vector3()
const list = () => ({ pos: [], nor: [], uv: [], col: [], fin: [], lev: [], murk: [] })

// A flat outline with holes as corners [x, z], three a triangle, each facing up. Holes that touch the outline are kept a
// hair inside it
export function triangulate(outline, holes = []) {
  const V = o => o.map(p => new THREE.Vector2(p[0], p[1])), a = V(outline), hs = (holes ?? []).map(V), all = [a, ...hs].flat()
  if (THREE.ShapeUtils.isClockWise(a)) a.reverse()
  for (const h of hs) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse()
  all.length = 0; all.push(...a, ...hs.flat())
  const out = []
  for (const f of THREE.ShapeUtils.triangulateShape(a, hs)) {
    const [p, q, r] = f.map(i => all[i]), up = (q.y - p.y) * (r.x - p.x) - (q.x - p.x) * (r.y - p.y)
    if (Math.abs(up) < 1e-9) continue
    for (const v of up > 0 ? [p, q, r] : [p, r, q]) out.push([v.x, v.y])
  }
  return out
}
// an outline kept a hair inside a box
export const tuck = (o, [x0, x1, z0, z1], e = 5e-4) => o.map(([x, z]) => [Math.min(x1 - e, Math.max(x0 + e, x)), Math.min(z1 - e, Math.max(z0 + e, z))])

export class Mesher {
  constructor(room) { this.room = room; this.lists = {}; this.pool = null; this.frame = null }
  // the list what is clad in `skin` goes to. ground: a floor one walks on; sunk: it lies in a pool's water
  into(skin, ground) {
    const k = skin.surf ? (this.pool ? 'sunkThing' : 'thing') : this.pool ? 'basin' : ground ? 'floor' : 'wall'
    return this.lists[k] ??= list()
  }
  // corners in order (seen from the front, counter clockwise), three a triangle: pos [x, y, z], uv in metres, normals
  // given or the triangles' own
  tris(pts, skin, { uv = null, nor = null, ground = false, color = null } = {}) {
    const L = this.into(skin, ground), spec = skin.surf ? SURF[skin.surf] : null
    const fin = spec ? [spec.i, (skin.r ?? spec.rough) * 255, (skin.m ?? spec.metal ?? 0) * 255, 100] : [TILE[skin.k], skin.r * 255, skin.v * 255, skin.s]
    const level = this.pool ? this.pool.level : -9, mk = this.pool ? MURK[this.pool.murk] : null
    const [su, sv] = spec ? spec.size : [1, 1]
    for (let i = 0; i < pts.length; i += 3) {
      const a = pts[i], b = pts[i + 1], c = pts[i + 2]
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
      const l = Math.hypot(nx, ny, nz)
      if (l < 1e-9) continue
      nx /= l; ny /= l; nz /= l
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), side = ay > .6 ? 1 : ax > az ? 0 : 2
      for (let k = 0; k < 3; k++) {
        const p = pts[i + k], n = nor ? nor[i + k] : null, F = this.frame
        // (frame: a thing's own place in the room: turned and set down there)
        if (F) { _v.set(p[0], p[1], p[2]).applyMatrix4(F); L.pos.push(_v.x, _v.y, _v.z); _v.set(n ? n[0] : nx, n ? n[1] : ny, n ? n[2] : nz).transformDirection(F); L.nor.push(_v.x, _v.y, _v.z) } else { L.pos.push(p[0], p[1], p[2]); L.nor.push(n ? n[0] : nx, n ? n[1] : ny, n ? n[2] : nz) }
        let u, v
        if (uv) [u, v] = uv[i + k]; else if (side === 1) { u = p[0]; v = p[2] } else if (side === 0) { u = p[2]; v = p[1] } else { u = p[0]; v = p[1] }
        if (skin.turn) { const t = u; u = v; v = t }
        L.uv.push(u / su, v / sv)
        _c.set(color ? color[i + k] : skin.c)
        L.col.push(_c.r, _c.g, _c.b); L.fin.push(...fin); L.lev.push(level)
        if (mk) L.murk.push(mk[0] * 255, mk[1] * 255, mk[2] * 255, mk[3] * 510)
      }
    }
  }
  quad(a, b, c, d, skin, o = {}) {
    const six = x => x && [x[0], x[1], x[2], x[0], x[2], x[3]]
    this.tris([a, b, c, a, c, d], skin, { ...o, uv: six(o.uv), nor: six(o.nor) })
  }
  // a level outline at height y: facing up, or down
  flat(outline, y, skin, { holes = [], down = false, ground = !down } = {}) {
    const p = triangulate(outline, holes), out = []
    for (let i = 0; i < p.length; i += 3) for (const k of down ? [0, 2, 1] : [0, 1, 2]) out.push([p[i + k][0], y, p[i + k][1]])
    this.tris(out, skin, { ground })
  }
  // an upright band along a line of [x, z], from y0 to y1 (numbers, or by corner); it faces left of the way it runs seen
  // from above with z down (that is: outwards round an outline that runs x towards z), or the other way
  band(line, y0, y1, skin, { closed = true, flip = false, smooth = false, skip = null, start = 0 } = {}) {
    const N = line.length, Y = (y, i, j) => typeof y === 'function' ? y(i, j) : y
    const nor = smooth ? line.map((_, i) => { const a = line[(i + N - 1) % N], b = line[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = flip ? -1 : 1; return [(b[1] - a[1]) / l * s, 0, -(b[0] - a[0]) / l * s] }) : null
    let u = start
    for (let i = 0; i < (closed ? N : N - 1); i++) {
      const j = (i + 1) % N, [ax, az] = line[i], [bx, bz] = line[j], l = Math.hypot(bx - ax, bz - az), v = u + l
      if (l > 1e-6 && !skip?.((ax + bx) / 2, (az + bz) / 2)) {
        const a0 = Y(y0, i, 0), b0 = Y(y0, j, 1), a1 = Y(y1, i, 0), b1 = Y(y1, j, 1)
        const A = [ax, a0, az], B = [bx, b0, bz], C = [bx, b1, bz], D = [ax, a1, az]
        const t = [[u, a0], [v, b0], [v, b1], [u, a1]], n = nor && [nor[i], nor[j], nor[j], nor[i]]
        if (flip) this.quad(A, B, C, D, skin, { uv: t, nor: n }); else this.quad(B, A, D, C, skin, { uv: [t[1], t[0], t[3], t[2]], nor: n && [n[1], n[0], n[3], n[2]] })
      }
      u = v
    }
  }
  // a box standing on y0: any of its sides 'nsew' and its top and bottom ('u', 'd')
  block([x0, x1, z0, z1], y0, y1, skin, sides = 'nsewu', ground = false) {
    const q = (a, b, c, d, g) => this.quad(a, b, c, d, skin, { ground: g })
    for (const s of sides) {
      if (s === 'n') q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
      if (s === 's') q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
      if (s === 'w') q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
      if (s === 'e') q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
      if (s === 'u') q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], ground)
      if (s === 'd') q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
    }
  }
  // turned round an upright axis at (x, z): profile [[radius, height], …] from the bottom up, clad in tiles laid in metres
  lathe(x, z, profile, skin, { seg = 32, a0 = 0, a1 = Math.PI * 2, inward = false, sharp = false } = {}) {
    let v = 0
    for (let i = 0; i + 1 < profile.length; i++) {
      const [r0, y0] = profile[i], [r1, y1] = profile[i + 1], l = Math.hypot(r1 - r0, y1 - y0), at = k => { const p = profile[Math.max(0, k - 1)], q = profile[Math.min(profile.length - 1, k + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / d, -(q[0] - p[0]) / d] }
      if (l < 1e-6) continue
      const own = [(y1 - y0) / l, -(r1 - r0) / l], n0 = sharp ? own : at(i), n1 = sharp ? own : at(i + 1), R = Math.max(r0, r1), pts = [], uv = [], nor = [], s = inward ? -1 : 1
      // (tiles keep a whole number round the widest place)
      const around = skin.surf ? R * (a1 - a0) : Math.max(1, Math.round(R * (a1 - a0) / (skin.s / 100))) * skin.s / 100
      for (let k = 0; k < seg; k++) {
        const b = a0 + (a1 - a0) * k / seg, c = a0 + (a1 - a0) * (k + 1) / seg, P = (a, r, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r], T = (f, w) => [f / seg * around, w], N = (a, n) => [Math.cos(a) * n[0] * s, n[1] * s, Math.sin(a) * n[0] * s]
        const q = [[P(b, r0, y0), T(k, v), N(b, n0)], [P(c, r0, y0), T(k + 1, v), N(c, n0)], [P(c, r1, y1), T(k + 1, v + l), N(c, n1)], [P(b, r1, y1), T(k, v + l), N(b, n1)]]
        for (const j of inward ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pts.push(q[j][0]); uv.push(q[j][1]); nor.push(q[j][2]) }
      }
      this.tris(pts, skin, { uv, nor })
      v += l
    }
  }
  // a shape of the home's kit. to: which list (thing, leaf, glow, glass)
  add(geo, color, xf = {}, surf = 'plain', opts = {}, to = null) { this.take(piece(geo, color, xf, surf, opts), to ?? (this.pool ? 'sunkThing' : 'thing')) }
  take(g, to = 'thing') {
    if (this.frame) g.applyMatrix4(this.frame)
    const L = this.lists[to] ??= list(), A = g.attributes, n = A.position.count, idx = g.index?.array, level = this.pool ? this.pool.level : -9, mk = this.pool ? MURK[this.pool.murk] : null
    for (let q = 0; q < (idx?.length ?? n); q++) {
      const i = idx ? idx[q] : q
      L.pos.push(A.position.getX(i), A.position.getY(i), A.position.getZ(i)); L.nor.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)); L.uv.push(A.uv.getX(i), A.uv.getY(i))
      L.col.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); L.fin.push(A.finish.getX(i), A.finish.getY(i) * 255, A.finish.getZ(i) * 255, Math.min(255, A.finish.getW(i) * 100)); L.lev.push(level)
      if (mk) L.murk.push(mk[0] * 255, mk[1] * 255, mk[2] * 255, mk[3] * 510)
    }
  }
  // build something at (x, y, z), turned by ry, in its own space
  at(x, y, z, ry, f) { const was = this.frame; this.frame = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); if (was) this.frame.premultiply(was); f(this); this.frame = was }
  leaf(g) { this.take(g, 'leaf') }
  cards(C) { if (C.pos.length) this.take(C.geometry(), 'card') }
  // a thing that shines: power: how bright, 0..6 (a lamp's own face, not what it gives the room)
  lit(geo, color, xf = {}, power = 2) { const g = piece(geo, color, xf, 'plain', { rough: Math.min(1, power / 6) }); this.take(g, 'glow') }
  // a pane: corners as quad's
  pane(a, b, c, d) {
    const keep = this.pool
    this.pool = null
    const L = this.lists.glass ??= list()
    this.lists.thing ??= list()
    const real = this.lists.thing
    this.lists.thing = L
    this.quad(a, b, c, d, { c: 0xdcebea, surf: 'plain', r: .04 })
    this.lists.thing = real; this.pool = keep
  }
  // the meshes' geometries, by list
  finish() {
    const out = {}
    for (const [k, L] of Object.entries(this.lists)) if (L.pos.length) { out[k] = weld(L); probeCoords(out[k], this.room) }
    this.lists = {}
    return out
  }
}
export const LAYER = { floor: FLOORS, basin: FLOORS, sunkThing: FLOORS }

// alike corners shared, and every number as small as it can be (a corner is 48 bytes)
function weld(L) {
  const n = L.pos.length / 3, size = 1 << Math.ceil(Math.log2(n * 2 + 1)), table = new Int32Array(size).fill(-1), index = new Uint32Array(n), murky = L.murk.length > 0
  const pos = new Float32Array(L.pos), uv = new Float32Array(L.uv), pb = new Int32Array(pos.buffer), ub = new Int32Array(uv.buffer)
  const nor = new Int8Array(n * 4), col = new Uint16Array(n * 4), fin = new Uint8Array(n * 4), b = v => v < 0 ? 0 : v > 255 ? 255 : Math.round(v)
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { nor[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, L.nor[i * 3 + k])) * 127); col[i * 4 + k] = Math.round(Math.max(0, Math.min(1, L.col[i * 3 + k])) * 65535) }
    // (the height of the water it lies in, in the colour's fourth number: LEVEL in surfaces.js reads it back)
    col[i * 4 + 3] = Math.round((L.lev[i] + 10) / 30 * 65535)
    for (let k = 0; k < 4; k++) fin[i * 4 + k] = b(L.fin[i * 4 + k])
  }
  const nb = new Int32Array(nor.buffer), cb = new Int32Array(col.buffer), fb = new Int32Array(fin.buffer), keep = new Uint32Array(n)
  let count = 0
  for (let i = 0; i < n; i++) {
    const p = i * 3, u = i * 2
    let h = Math.imul(pb[p] ^ Math.imul(pb[p + 1], 31) ^ Math.imul(pb[p + 2], 1009), 16777619) ^ nb[i] ^ Math.imul(ub[u] ^ Math.imul(ub[u + 1], 7), 40503) ^ cb[u]
    h ^= h >>> 15
    let slot = h & size - 1
    for (;;) {
      const j = table[slot]
      if (j < 0) { table[slot] = i; keep[count] = i; index[i] = count++; break }
      const q = j * 3, w = j * 2
      if (pb[p] === pb[q] && pb[p + 1] === pb[q + 1] && pb[p + 2] === pb[q + 2] && nb[i] === nb[j] && fb[i] === fb[j] && ub[u] === ub[w] && ub[u + 1] === ub[w + 1] && cb[u] === cb[w] && cb[u + 1] === cb[w + 1]) { index[i] = index[j]; break }
      slot = slot + 1 & size - 1
    }
  }
  const pick = (a, s) => { const o = new a.constructor(count * s); for (let i = 0; i < count; i++) for (let k = 0, j = keep[i] * s; k < s; k++) o[i * s + k] = a[j + k]; return o }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pick(pos, 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(pick(nor, 4), 4, true))
  g.setAttribute('uv', new THREE.BufferAttribute(pick(uv, 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(pick(col, 4), 4, true)); g.setAttribute('finish', new THREE.BufferAttribute(pick(fin, 4), 4, true))
  if (murky) g.setAttribute('murk', new THREE.BufferAttribute(pick(Uint8Array.from(L.murk, b), 4), 4, true))
  g.setIndex(new THREE.BufferAttribute(count < 65536 ? new Uint16Array(index) : index, 1))
  g.computeBoundingSphere(); g.computeBoundingBox()
  return g
}
// where in the baked light each corner stands: a hand out from its surface
const _o = [0, 0, 0]
export function probeCoords(g, id) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, out = new Uint16Array(n * 4), always = Math.round(ROOMS[id].always * 65535), off = LIGHT_ROOMS[id].box[1] - LIGHT_ROOMS[id].box[0] < 7 ? .16 : .3
  for (let i = 0; i < n; i++) {
    _v.set(N.getX(i), N.getY(i), N.getZ(i))
    probeAt(id, P.getX(i) + _v.x * off, P.getY(i) + _v.y * off, P.getZ(i) + _v.z * off, _o)
    out[i * 4] = _o[0] * 65535; out[i * 4 + 1] = _o[1] * 65535; out[i * 4 + 2] = _o[2] * 65535; out[i * 4 + 3] = always
  }
  g.setAttribute('probe', new THREE.BufferAttribute(out, 4, true))
}

// ---------- walls with openings ----------
// (an opening: { u0, u1, y0, y1, arch }, bathshapes.js archTop.) Where along it a wall is cut to follow its arch
export const archCuts = o => {
  if (!o.arch) return [o.u0, o.u1]
  const r = Math.min((o.u1 - o.u0) / 2, o.y1 - o.y0), out = [o.u0]
  for (let i = 1; i <= 12; i++) out.push(o.u0 + r - Math.cos(i / 12 * Math.PI / 2) * r)
  for (let i = 0; i <= 12; i++) out.push(o.u1 - r + Math.sin(i / 12 * Math.PI / 2) * r)
  return out
}
// f: { at: 'x' | 'z', c, out, a, b } (bathplan faceOf): the wall's inside, from y0 to top(u), in bands of skins
// [{ to, skin }] from the floor up. flip: seen from outside
export function wall(m, f, y0, top, bands, openings, { flip = false, cuts = [] } = {}) {
  const T = typeof top === 'function' ? top : () => top, us = [...new Set([f.a, f.b, ...cuts, ...openings.flatMap(archCuts)])].filter(u => u >= f.a - 1e-6 && u <= f.b + 1e-6).sort((a, b) => a - b)
  const P = (u, y) => f.at === 'x' ? [f.c, y, u] : [u, y, f.c]
  // (which way round a face looks into the room)
  const turn = ((f.at === 'z') === (f.out < 0)) !== flip
  for (let i = 0; i + 1 < us.length; i++) {
    const a = us[i], b = us[i + 1], mid = (a + b) / 2
    if (b - a < 1e-5) continue
    const gaps = openings.filter(o => mid > o.u0 && mid < o.u1).sort((p, q) => p.y0 - q.y0)
    let la = y0, lb = y0
    const strip = (a0, b0, a1, b1) => {
      let from = -1e9
      for (const { to, skin } of bands) {
        const c = v => Math.min(to, Math.max(from, v)), p = c(a0), q = c(b0), r = c(b1), s = c(a1)
        from = to
        if (s - p < 1e-5 && r - q < 1e-5) continue
        const A = P(a, p), B = P(b, q), C = P(b, r), D = P(a, s)
        if (turn) m.quad(A, B, C, D, skin); else m.quad(B, A, D, C, skin)
      }
    }
    for (const o of gaps) { strip(la, lb, o.y0, o.y0); la = archTop(o, a); lb = archTop(o, b) }
    strip(la, lb, T(a), T(b))
  }
}
// the inside of an opening through a wall, from the plane c0 to c1 (c0 < c1) along `at`: jambs, top (lintel: false: none), and a sill or none
export function reveal(m, at, c0, c1, o, skin, { sill = skin, lintel = true } = {}) {
  const P = (c, y, u) => at === 'x' ? [c, y, u] : [u, y, c], Q = (a, b, c, d, s) => at === 'x' ? m.quad(a, b, c, d, s) : m.quad(d, c, b, a, s), us = archCuts(o)
  const y0 = archTop(o, o.u0), y1 = archTop(o, o.u1)
  Q(P(c0, o.y0, o.u0), P(c1, o.y0, o.u0), P(c1, y0, o.u0), P(c0, y0, o.u0), skin)
  Q(P(c1, o.y0, o.u1), P(c0, o.y0, o.u1), P(c0, y1, o.u1), P(c1, y1, o.u1), skin)
  if (lintel) for (let i = 0; i + 1 < us.length; i++) if (us[i + 1] - us[i] > 1e-5) Q(P(c0, archTop(o, us[i]), us[i]), P(c1, archTop(o, us[i]), us[i]), P(c1, archTop(o, us[i + 1]), us[i + 1]), P(c0, archTop(o, us[i + 1]), us[i + 1]), skin)
  if (sill) Q(P(c1, o.y0, o.u0), P(c0, o.y0, o.u0), P(c0, o.y0, o.u1), P(c1, o.y0, o.u1), sill)
}
// How far along a strip its far corners lie, over a → b (its near ones, from u): straight out from the line, or its tiles
// would lie slanting from corner to corner
export function along(a, b, far0, far1, u) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, at = p => u + ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l
  return [at(far0), at(far1)]
}
// a ring round an outline, from it out to d further: level at y, facing up
export function rim(m, outline, d, y, skin, { box = null, skip = null } = {}) {
  let o = grow(outline, d)
  if (box) o = tuck(o, box, 0)
  const N = outline.length
  let u = 0
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, a = outline[i], b = outline[j], c = o[j], e = o[i], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (!skip?.((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) { const [p, q] = along(a, b, e, c, u); m.quad([b[0], y, b[1]], [c[0], y, c[1]], [e[0], y, e[1]], [a[0], y, a[1]], skin, { ground: true, uv: [[u + l, 0], [q, d], [p, d], [u, 0]] }) }
    u += l
  }
  return o
}
