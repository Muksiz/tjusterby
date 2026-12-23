// The cabin's modelling kit. A Builder gathers thousands of small things from the home's pieces (home/pieces.js), sorted
// by the room they stand in and by what draws them, and packs them into one mesh for each: 40 bytes a corner, alike
// corners shared. What comes many times over (a jar, a book, a plate) is made once and stamped.
import * as THREE from 'three/webgpu'
import { join, piece } from '../home/pieces.js'
import { artOf } from './artlist.js'
import { CSURF } from './surfaces.js'

const WORDS = 10, _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color()
const byte = v => v < 0 ? 0 : v > 255 ? 255 : Math.round(v)

// corners by the thousand, ten 32-bit words each: position 3, normal 1, uv 2, art 1, colour 2, finish 1
class Sink {
  constructor() { this.room = 0; this.n = 0; this.grow(3072) }
  grow(n) {
    const was = this.i32
    this.room = n; this.buf = new ArrayBuffer(n * WORDS * 4)
    this.f32 = new Float32Array(this.buf); this.i32 = new Int32Array(this.buf); this.i8 = new Int8Array(this.buf); this.u8 = new Uint8Array(this.buf); this.u16 = new Uint16Array(this.buf)
    if (was) this.i32.set(was)
  }
  take(g, m, tint, own = false) {
    const { position: P, normal: N, uv: U, color: C, finish: F, art: A } = g.attributes, n = P.count
    if (this.n + n > this.room) this.grow(Math.max(this.n + n, this.room * 2))
    const k = m && !own ? Math.cbrt(Math.abs(m.determinant())) : 1
    for (let i = 0; i < n; i++) {
      const w = (this.n + i) * WORDS, b = w * 4, h = w * 2
      _p.set(P.getX(i), P.getY(i), P.getZ(i)); _n.set(N.getX(i), N.getY(i), N.getZ(i))
      if (m) { _p.applyMatrix4(m); _n.transformDirection(m) }
      this.f32[w] = _p.x; this.f32[w + 1] = _p.y; this.f32[w + 2] = _p.z
      this.i8[b + 12] = Math.round(_n.x * 127); this.i8[b + 13] = Math.round(_n.y * 127); this.i8[b + 14] = Math.round(_n.z * 127)
      this.f32[w + 4] = U.getX(i) * k; this.f32[w + 5] = U.getY(i) * k
      this.u16[h + 12] = Math.round((A ? A.getX(i) : PLAIN[0]) * 65535); this.u16[h + 13] = Math.round((A ? A.getY(i) : PLAIN[1]) * 65535)
      for (let j = 0; j < 3; j++) this.u16[h + 14 + j] = Math.round(Math.min(1, C.array[i * 3 + j] * (tint ? tint[j] : 1)) * 65535)
      this.u16[h + 17] = 65535
      this.u8[b + 36] = F.array[i * 4]; this.u8[b + 37] = byte(F.array[i * 4 + 1] * 255); this.u8[b + 38] = byte(F.array[i * 4 + 2] * 255); this.u8[b + 39] = byte(F.array[i * 4 + 3] * 100)
    }
    this.n += n
  }
  // the geometries: whole, or a square of the plan each (cell metres)
  finish(cell = 0) {
    if (!cell) return [weld(this, null)]
    const cells = new Map()
    for (let i = 0; i < this.n; i += 3) {
      const w = i * WORDS, x = (this.f32[w] + this.f32[w + WORDS] + this.f32[w + 2 * WORDS]) / 3, z = (this.f32[w + 2] + this.f32[w + WORDS + 2] + this.f32[w + 2 * WORDS + 2]) / 3, k = Math.floor(x / cell) * 4096 + Math.floor(z / cell)
      let l = cells.get(k)
      if (!l) cells.set(k, l = [])
      l.push(i)
    }
    return [...cells.values()].map(l => weld(this, l))
  }
}
function weld(S, tris) {
  const n = tris ? tris.length * 3 : S.n, size = 1 << Math.ceil(Math.log2(n * 1.6 + 2)), table = new Int32Array(size).fill(-1), index = new Uint32Array(n), keep = new Uint32Array(n), I = S.i32
  let count = 0
  for (let q = 0; q < n; q++) {
    const w = (tris ? tris[(q / 3) | 0] + q % 3 : q) * WORDS
    let h = 17
    for (let j = 0; j < WORDS; j++) h = Math.imul(h ^ I[w + j], 16777619) ^ h >>> 13
    let slot = (h ^ h >>> 16) & size - 1
    find: for (;;) {
      const at = table[slot]
      if (at < 0) { table[slot] = count; keep[count] = w; index[q] = count++; break }
      const o = keep[at]
      for (let j = 0; j < WORDS; j++) if (I[o + j] !== I[w + j]) { slot = slot + 1 & size - 1; continue find }
      index[q] = at
      break
    }
  }
  const pos = new Float32Array(count * 3), nor = new Int8Array(count * 4), uv = new Float32Array(count * 2), art = new Uint16Array(count * 2), col = new Uint16Array(count * 4), fin = new Uint8Array(count * 4)
  for (let i = 0; i < count; i++) {
    const w = keep[i]
    for (let j = 0; j < 3; j++) pos[i * 3 + j] = S.f32[w + j]
    for (let j = 0; j < 4; j++) { nor[i * 4 + j] = S.i8[w * 4 + 12 + j]; col[i * 4 + j] = S.u16[w * 2 + 14 + j]; fin[i * 4 + j] = S.u8[w * 4 + 36 + j] }
    uv[i * 2] = S.f32[w + 4]; uv[i * 2 + 1] = S.f32[w + 5]; art[i * 2] = S.u16[w * 2 + 12]; art[i * 2 + 1] = S.u16[w * 2 + 13]
  }
  const g = new THREE.BufferGeometry(), set = (k, a, s, norm = false) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm))
  set('position', pos, 3); set('normal', nor, 4, true); set('uv', uv, 2); set('art', art, 2, true); set('color', col, 4, true); set('finish', fin, 4, true)
  g.setIndex(new THREE.BufferAttribute(count < 65536 ? new Uint16Array(index) : index, 1))
  g.computeBoundingSphere(); g.computeBoundingBox()
  return g
}

const PLAIN = (() => { const a = artOf('blank'); return [(a.u0 + a.u1) / 2, (a.v0 + a.v1) / 2] })()
const tintOf = c => { if (c == null) return null; _c.set(c); return [_c.r, _c.g, _c.b] }

// lists: solid (the furniture and the shell), small (what is left out from further off), leaf (two-sided, lit through),
// glass, glow (shines by itself: its colour is its light), shade (lamp shades: lit from within)
export class Builder {
  constructor() { this.sinks = new Map(); this.stock = new Map(); this.m = null; this.room = 'ute'; this.list = 'solid'; this.blobs = {}; this.things = 0; this.rec = null; this.flames = [] }
  in(room, fn) { const was = this.room; this.room = room; fn(this); this.room = was }
  // what fn builds goes to the small things
  small(fn) { const was = this.list; this.list = 'small'; fn(this); this.list = was }
  // fn builds in a frame of its own: at (x, y, z), turned ry (then rx, rz), scaled s
  at(x, y, z, ry, fn, { rx = 0, rz = 0, s = 1 } = {}) {
    const was = this.m, m = new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.setScalar(s))
    this.m = was ? m.premultiply(was) : m
    fn(this); this.m = was
  }
  put(g, list = this.list, tint = null) {
    if (this.rec) { if (this.m) g.applyMatrix4(this.m); (this.rec[list] ??= []).push(g); return }
    const k = this.room + '|' + list
    let s = this.sinks.get(k)
    if (!s) this.sinks.set(k, s = new Sink())
    s.take(g, this.m, tint, list === 'leaf')
  }
  // a piece. surf: a name in CSURF; opts: piece()'s, and art: the printed picture its own uv is laid over
  add(geo, color, xf, surf = 'plain', opts = {}) { this.put(this.made(geo, color, xf, surf, opts), opts.to ?? this.list) }
  made(geo, color, xf, surf, opts) {
    const g0 = geo.index ? geo.toNonIndexed() : geo, own = opts.art && g0.attributes.uv ? g0.attributes.uv.array.slice() : null
    const g = piece(g0, color, xf, CSURF[surf] ?? surf, opts)
    if (opts.art) {
      const a = artOf(opts.art), n = g.attributes.position.count, out = new Float32Array(n * 2), [ku, kv] = opts.times ?? [1, 1]
      if (!own) throw new Error(`${opts.art}: laid on a shape without uv`)
      for (let i = 0; i < n; i++) { let u = own[i * 2] * ku, v = own[i * 2 + 1] * kv; if (opts.turn) [u, v] = [v, 1 - u]; out[i * 2] = a.u0 + (a.u1 - a.u0) * Math.min(1, Math.max(0, u)); out[i * 2 + 1] = a.v0 + (a.v1 - a.v0) * Math.min(1, Math.max(0, v)) }
      g.setAttribute('art', new THREE.BufferAttribute(out, 2))
    } else { const n = g.attributes.position.count, out = new Float32Array(n * 2); for (let i = 0; i < n; i++) { out[i * 2] = PLAIN[0]; out[i * 2 + 1] = PLAIN[1] } g.setAttribute('art', new THREE.BufferAttribute(out, 2)) }
    return g
  }
  leaf(geo, color, xf, opts = {}) { this.put(this.made(geo, color, xf, opts.surf ?? 'leaf', { own: !opts.surf, ...opts }), 'leaf') }
  glass(geo, color, xf, opts = {}) { this.put(this.made(geo, color, xf, 'plain', { rough: .06, ...opts }), 'glass') }
  // power: how bright, 0..1
  glow(geo, color, xf, power = 1) { this.put(this.made(geo, color, xf, 'plain', { rough: power }), 'glow') }
  shade(geo, color, xf, surf = 'weave', opts = {}) { this.put(this.made(geo, color, xf, surf, opts), 'shade') }
  // something burning at (x, y, z), w wide and h high: its flame is drawn by fire.js
  flame(x, y, z, w = .016, h = .045) {
    if (this.rec) { (this.rec.flame ??= []).push([x, y, z, w, h]); return }
    _p.set(x, y, z); if (this.m) _p.applyMatrix4(this.m)
    this.flames.push([_p.x, _p.y, _p.z, w, h])
  }
  // pieces made elsewhere (greenery.js, a Foliage's geometry)
  parts(list, to = this.list) { for (const g of list) { if (!g.attributes.art) plainArt(g); this.put(g, to) } }
  // a flat print, w × h, facing +z
  card(w, h, art, xf, surf = 'plain', opts = {}) { this.add(new THREE.PlaneGeometry(w, h), opts.color ?? 0xffffff, xf, surf, { rough: .75, relief: .4, ...opts, art }) }
  // a thing made once by make(this) and set down: tint: a colour its own colours are multiplied by; blob: its contact shadow's radius
  stamp(key, make, x, y, z, { ry = 0, rx = 0, rz = 0, s = 1, tint = null, blob = 0 } = {}) {
    let kept = this.stock.get(key)
    if (!kept) {
      const was = [this.m, this.rec, this.list]
      this.m = null; this.rec = {}; this.list = 'small'
      make(this)
      const lit = this.rec.flame
      delete this.rec.flame
      kept = Object.entries(this.rec).map(([list, gs]) => [list, join(gs)])
      kept.lit = lit;
      [this.m, this.rec, this.list] = was
      this.stock.set(key, kept)
    }
    this.things++
    const t = tintOf(tint)
    this.at(x, y, z, ry, () => { for (const [list, g] of kept) this.put(this.rec ? g.clone() : g, list, list === 'glow' ? null : t); for (const f of kept.lit ?? []) this.flame(...f) }, { rx, rz, s })
    if (blob) this.blob(x, y, z, blob * s)
  }
  // the soft dark under something: at (x, y, z) in the frame, w (× d) wide
  blob(x, y, z, w, d = w, k = .5) {
    if (this.rec) return
    _p.set(x, y + .002, z); let turned = false
    if (this.m) { const e = this.m.elements; _p.applyMatrix4(this.m); w *= Math.hypot(e[0], e[1], e[2]); d *= Math.hypot(e[8], e[9], e[10]); turned = Math.abs(e[0]) < Math.abs(e[8]) }
    (this.blobs[this.room] ??= []).push([_p.x, _p.y, _p.z, turned ? d : w, turned ? w : d, k])
  }
  // every mesh's geometry: { room, list, geo }; outdoors in squares
  finish() {
    const out = []
    for (const [k, s] of this.sinks) { const [room, list] = k.split('|'); for (const geo of s.finish(room === 'ute' ? 9 : 0)) out.push({ room, list, geo }) }
    this.sinks.clear(); this.stock.clear()
    return out
  }
}
function plainArt(g) { const n = g.attributes.position.count, out = new Float32Array(n * 2); for (let i = 0; i < n; i++) { out[i * 2] = PLAIN[0]; out[i * 2 + 1] = PLAIN[1] } g.setAttribute('art', new THREE.BufferAttribute(out, 2)) }

// Cut a piece off along planes [a, b, c, d]: what has a·x + b·y + c·z > d goes
export function clip(geo, planes) {
  const src = geo.index ? geo.toNonIndexed() : geo, names = Object.keys(src.attributes), A = names.map(k => src.attributes[k]), sizes = A.map(a => a.itemSize), total = sizes.reduce((a, b) => a + b, 0)
  const pi = sizes.slice(0, names.indexOf('position')).reduce((a, b) => a + b, 0), out = names.map(() => []), n = src.attributes.position.count
  const read = i => { const v = []; A.forEach((a, k) => { for (let j = 0; j < sizes[k]; j++) v.push(a.array[i * sizes[k] + j]) }); return v }
  for (let i = 0; i < n; i += 3) {
    let poly = [read(i), read(i + 1), read(i + 2)]
    for (const [a, b, c, d] of planes) {
      const over = v => a * v[pi] + b * v[pi + 1] + c * v[pi + 2] - d, next = []
      for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length], e = over(p), f = over(q); if (e <= 1e-6) next.push(p); if ((e <= 1e-6) !== (f <= 1e-6)) { const t = e / (e - f); next.push(p.map((v, j) => v + (q[j] - v) * t)) } }
      poly = next
      if (poly.length < 3) break
    }
    for (let k = 1; k + 1 < poly.length; k++) for (const v of [poly[0], poly[k], poly[k + 1]]) { let o = 0; for (let q = 0; q < names.length; q++) for (let j = 0; j < sizes[q]; j++) out[q].push(v[o++]) }
  }
  if (total === 0 || !out[0].length) return null
  const g = new THREE.BufferGeometry()
  names.forEach((k, j) => g.setAttribute(k, new THREE.Float32BufferAttribute(out[j], sizes[j])))
  return g
}

