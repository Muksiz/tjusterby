// The data center's building kit (docs/architecture/places.md): one call draws a thing, says how one walks round or on it and how it
// stops the light, so what is seen and what is met can't drift apart. Meshes are plain arrays (assets/datacenter/draw.js
// makes three.js of them). No DOM, no three.js. 1 unit = 1 metre, y up, north -z.
import { DSURF, SURF_ID } from '../../assets/datacenter/surflist.js'
import { artUv } from '../../assets/datacenter/artlist.js'

export const TAU = Math.PI * 2
export const ART = 255
// a repeatable run of numbers 0..1
export function dice(seed) { let s = seed * 7919 + 17 | 0; return () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(s ^ s >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296 } }

// a mesh as it grows: position 3; normal 4 bytes; colour (sRGB) and glow; surface, roughness, metal, beat (0: steady, else its own blinking); uv 2
export class Buf {
  constructor(n = 256) { this.n = 0; this.m = 0; this.pos = new Float32Array(n * 3); this.nrm = new Int8Array(n * 4); this.col = new Uint8Array(n * 4); this.fin = new Uint8Array(n * 4); this.uv = new Float32Array(n * 2); this.idx = new Uint32Array(n * 2) }
  v(x, y, z, nx, ny, nz, p, u, w) {
    const i = this.n++
    if (i * 3 + 3 > this.pos.length) for (const k of ['pos', 'nrm', 'col', 'fin', 'uv']) { const a = this[k], b = new a.constructor(a.length * 2); b.set(a); this[k] = b }
    const b = i * 4
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z
    this.nrm[b] = nx * 127; this.nrm[b + 1] = ny * 127; this.nrm[b + 2] = nz * 127
    this.col[b] = p.c >> 16; this.col[b + 1] = p.c >> 8; this.col[b + 2] = p.c; this.col[b + 3] = p.glow * 255
    this.fin[b] = p.s; this.fin[b + 1] = p.rough * 255; this.fin[b + 2] = p.metal * 255; this.fin[b + 3] = p.beat
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = w
    return i
  }
  // place for n more corners and m more of the triangles' numbers
  room(n, m) {
    const grow = (k, need) => { if (this[k].length < need) { const b = new this[k].constructor(Math.max(need, this[k].length * 2)); b.set(this[k]); this[k] = b } }
    const v = this.n + n; if (v * 3 > this.pos.length) { grow('pos', v * 3); const c = this.pos.length / 3 | 0; grow('nrm', c * 4); grow('col', c * 4); grow('fin', c * 4); grow('uv', c * 2) }
    grow('idx', this.m + m)
  }
  // (the way round that faces where its corners' normals point)
  t(a, b, c) {
    const P = this.pos, N = this.nrm, i = a * 3, j = b * 3, k = c * 3, ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2]
    const q = n => N[a * 4 + n] + N[b * 4 + n] + N[c * 4 + n]
    if ((uy * vz - uz * vy) * q(0) + (uz * vx - ux * vz) * q(1) + (ux * vy - uy * vx) * q(2) < 0) { const s = b; b = c; c = s }
    if (this.m + 3 > this.idx.length) { const g = new Uint32Array(this.idx.length * 2); g.set(this.idx); this.idx = g }
    this.idx[this.m++] = a; this.idx[this.m++] = b; this.idx[this.m++] = c
  }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d) }
}

const mul = (a, b) => { const o = Array.from({ length: 12 }, () => 0); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); return o }
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
// moved to (x, y, z), turned ry about y, then tipped rx and rz, scaled (sy may be negative: upside down)
export function frame(x, y, z, { ry = 0, rx = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) {
  const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz)
  const m = [a * e + b * d * f, -a * f + b * d * e, b * c, c * f, c * e, -d, -b * e + a * d * f, b * f + a * d * e, a * c]
  return [m[0] * sx, m[1] * sy, m[2] * sz, x, m[3] * sx, m[4] * sy, m[5] * sz, y, m[6] * sx, m[7] * sy, m[8] * sz, z]
}
const paints = new Map()
// what a thing is painted with: colour, surface (surflist.js), and how it shines
export function paint(c, surf = 'plain', { glow = 0, rough, metal, beat = 0 } = {}) {
  const k = [c, surf, glow, rough, metal, beat].join()
  let p = paints.get(k)
  if (!p) { const d = DSURF[surf]; if (!d) throw new Error(`no surface ${surf}`); paints.set(k, p = { c, s: SURF_ID[surf], rough: rough ?? d.rough, metal: metal ?? d.metal ?? 0, glow, beat, size: d.size }) }
  return p
}
const asPaint = p => typeof p === 'number' ? paint(p) : Array.isArray(p) ? paint(...p) : p

export function createKit() {
  const rooms = {}, models = new Map()
  let R = null, M = ID, list = 'solid', model = null, shut = false
  const buf = () => model ? model.buf[list] ??= new Buf(64) : R.buf[list] ??= new Buf(4096)
  const X = (x, y, z) => M[0] * x + M[1] * y + M[2] * z + M[3], Y = (x, y, z) => M[4] * x + M[5] * y + M[6] * z + M[7], Z = (x, y, z) => M[8] * x + M[9] * y + M[10] * z + M[11]
  function vert(b, p, x, y, z, nx, ny, nz, u, w) {
    const l0 = Math.hypot(M[0], M[4], M[8]) ** 2, l1 = Math.hypot(M[1], M[5], M[9]) ** 2, l2 = Math.hypot(M[2], M[6], M[10]) ** 2
    nx /= l0; ny /= l1; nz /= l2
    const ax = M[0] * nx + M[1] * ny + M[2] * nz, ay = M[4] * nx + M[5] * ny + M[6] * nz, az = M[8] * nx + M[9] * ny + M[10] * nz, l = Math.hypot(ax, ay, az) || 1
    return b.v(X(x, y, z), Y(x, y, z), Z(x, y, z), ax / l, ay / l, az / l, p, u, w)
  }
  const box6 = (x0, x1, y0, y1, z0, z1) => {
    const o = [9e9, -9e9, 9e9, -9e9, 9e9, -9e9]
    for (let i = 0; i < 8; i++) { const x = i & 1 ? x1 : x0, y = i & 2 ? y1 : y0, z = i & 4 ? z1 : z0; [X(x, y, z), Y(x, y, z), Z(x, y, z)].forEach((v, k) => { o[k * 2] = Math.min(o[k * 2], v); o[k * 2 + 1] = Math.max(o[k * 2 + 1], v) }) }
    return { x0: o[0], x1: o[1], y0: o[2], y1: o[3], z0: o[4], z1: o[5] }
  }
  // How a walker meets what box6 made of a solid (dcwalk.js): top, how high its top is; and at: its own middle, size and turn,
  // where it isn't square to the room, is round (r) or has a top that slopes (fall)
  const met = (b, x0, x1, z0, z1, y0, y1, o) => {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, top = o.top ?? y1, sx = Math.hypot(M[0], M[8]) || 1, sz = Math.hypot(M[2], M[10]) || 1, c = M[0] / sx, s = -M[8] / sx
    b.top = shut || top === Infinity ? Infinity : Math.max(Y(mx, y0, mz), Y(mx, top, mz))
    if (o.slick) b.slick = true
    if (o.r || o.fall || Math.min(Math.abs(c), Math.abs(s)) > .01) b.at = { x: X(mx, (y0 + y1) / 2, mz), z: Z(mx, (y0 + y1) / 2, mz), w: (x1 - x0) / 2 * sx, d: (z1 - z0) / 2 * sz, c, s, r: o.r ? o.r * sx : 0 }
    if (o.fall) { b.fall = o.fall.map(q => q.map(v => v * sx)); b.along = o.along ?? null }
    return b
  }
  const K = {
    rooms, models,
    // everything until the next call belongs to this room (or is a model's)
    room(id, spec) { R = rooms[id] ??= { id, ...spec, buf: {}, put: {}, solids: [], steps: [], floors: [], lamps: [], spots: [], marks: {}, halos: [], shafts: [], things: 0 }; return K },
    get here() { return R },
    at(x, y, z, o, fn) { const was = M; M = mul(M, frame(x, y, z, typeof o === 'number' ? { ry: o } : o)); fn(K); M = was },
    world: (x, y, z) => [X(x, y, z), Y(x, y, z), Z(x, y, z)],
    // the small things: left out from further off
    fine(fn) { const was = list; list = 'fine'; fn(K); list = was },
    glass(fn) { const was = list; list = 'glass'; fn(K); list = was },
    // a thing made once and set down many times: model(name, fn), then put(name, x, y, z, { ry, s, tint })
    model(name, fn) { if (models.has(name)) throw new Error(`two models ${name}`); const was = [model, M, list]; model = { buf: {}, solids: [], floors: [], lamps: [] }; M = ID; list = 'solid'; fn(K); models.set(name, model); [model, M, list] = was },
    put(name, x, y, z, o = {}) {
      const m = models.get(name)
      if (!m) throw new Error(`no model ${name}`)
      if (model) throw new Error('a model in a model')
      const f = mul(M, frame(x, y, z, o)), was = M;
      const to = o.group ? `${name}@${o.group}` : name;
      (R.put[to] ??= []).push({ m: f, tint: o.tint ?? 0xffffff }); R.things++
      M = f
      if (o.solid !== false) for (const s of m.solids) { M = mul(f, s.m); K.wall(...s.a, o.solid === 'walk' ? { ...s.o, walk: true } : s.o) }
      M = f
      for (const s of m.lamps) K.lamp(...s)
      M = was
    },
    // ----- what one meets -----
    // a solid from corner to corner. dark: whether it stops light. o says how a walker meets it, where that isn't as it stands:
    // top: how high its top is (Infinity: nobody gets over it); slick: nobody stands on it (a plant, a lamp); fall: a top that
    // slopes down from its middle, [[how far out, how far down], ...], along 'x' or 'z' or (left out) all round; r: it is round;
    // walk: only a walker meets it (light and dress.js don't); ghost: the other way round
    wall(x0, x1, z0, z1, y0 = 0, y1 = 3, dark = true, o = {}) {
      if (model) { model.solids.push({ m: M, a: [x0, x1, z0, z1, y0, y1, dark], o: shut ? { ...o, top: Infinity } : o }); return }
      const b = met(box6(x0, x1, y0, y1, z0, z1), x0, x1, z0, z1, y0, y1, o)
      b.dark = dark; if (o.ghost) b.ghost = true; (o.walk ? R.steps : R.solids).push(b)
    },
    // something to stand on or to come over that only a walker meets
    step: (x0, x1, z0, z1, y0, y1, o = {}) => K.wall(x0, x1, z0, z1, y0, y1, false, { ...o, walk: true }),
    post: (x, z, r, y0, y1, o = {}) => K.step(x - r, x + r, z - r, z + r, y0, y1, { ...o, r }),
    // what stands in here is never got up on or over, however high somebody is (a maze's walls)
    shut(fn) { const was = shut; shut = true; fn(K); shut = was },

    // somewhere to stand: level, or (y1) rising from y at its x0/z0 to y1 at its x1/z1 along axis
    floor(x0, x1, z0, z1, y = 0, y1 = y, axis = 'z') {
      const a = K.world(x0, y, z0), b = axis === 'z' ? K.world(x1, y1, z1) : K.world(x1, y1, z1)
      const turned = Math.abs(M[0]) < .5, ax = axis === 'z' ? (turned ? 'x' : 'z') : (turned ? 'z' : 'x'), f = { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[2], b[2]), z1: Math.max(a[2], b[2]), axis: ax, y0: a[1], y1: b[1] }
      if (ax === 'x' ? a[0] > b[0] : a[2] > b[2]) { f.y0 = b[1]; f.y1 = a[1] }
      R.floors.push(f)
    },
    lamp(x, y, z, c = 0xffffff, i = 6, r = 14) { if (model) { model.lamps.push([x, y, z, c, i, r]); return } const [a, b, d] = K.world(x, y, z); R.lamps.push({ x: a, y: b, z: d, c, i, r }) },
    // something to do or read there: r how near
    spot(id, x, y, z, r, prompt, more = {}) { const [a, b, c] = K.world(x, y, z); R.spots.push({ id, room: R.id, x: a, y: b, z: c, r, prompt, ...more }) },
    mark(id, x, y, z, more = {}) { const [a, b, c] = K.world(x, y, z); R.marks[id] = { x: a, y: b, z: c, ...more } },
    // the glare round a lamp: s metres wide, k strong
    halo(x, y, z, s, c = 0xffffff, k = .5) { const [a, b, d] = K.world(x, y, z); R.halos.push([a, b, d, s, c, k]) },
    // light seen in the air: from (x, y, z) towards (dx, dy, dz), r0 wide there and r1 at its end
    shaft(x, y, z, dx, dy, dz, r0, r1, c = 0xffffff, k = .2) { const [a, b, d] = K.world(x, y, z), [e, f, g] = K.world(x + dx, y + dy, z + dz); R.shafts.push([a, b, d, e, f, g, r0, r1, c, k]) },
    // the soft dark under something
    blob(x, y, z, w, d = w, k = .55) {
      const b = model ? model.buf.blob ??= new Buf(64) : R.buf.blob ??= new Buf(256), p = paint(0, 'plain', { glow: k }), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => vert(b, p, x + i * w / 2, y + .012, z + j * d / 2, 0, 1, 0, i, j))
      b.q(...c)
    },
    // ----- shapes -----
    // a face from four corners; uv in metres from the side it looks to, or its art's
    quad(P, n, p, art = null, times = null) {
      p = asPaint(p); const b = buf()
      const side = Math.abs(n[0]) > .7 ? 0 : Math.abs(n[1]) > .7 ? 1 : 2, a = art && artUv(art)
      if (a) p = { ...p, s: ART }
      const [tu, tv] = times ?? [1, 1]
      const c = P.map((q, i) => { let u, v; if (a) { const i0 = i === 1 || i === 2, i1 = i > 1; u = a[0] + (a[2] - a[0]) * (i0 ? tu : 0); v = a[1] + (a[3] - a[1]) * (i1 ? tv : 0) } else { u = (side === 0 ? q[2] : q[0]) / p.size[0]; v = (side === 1 ? q[2] : q[1]) / p.size[1] } return vert(b, p, q[0], q[1], q[2], n[0], n[1], n[2], u, v) })
      b.q(c[0], c[1], c[2], c[3])
      return K
    },
    // a box standing on y, middle at (x, z)
    box(x, y, z, w, h, d, p, { solid = false, art = null, face = 'z+', bottom = true, dark = true, only = null } = {}) {
      const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2, q = (id, P, n) => { if (!only || only.includes(id)) K.quad(P, n, p, art && face.includes(id) ? art : null) }
      q('z+', [[x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]); q('z-', [[x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1])
      q('x+', [[x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]); q('x-', [[x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0])
      q('y+', [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0]); if (bottom) q('y-', [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, -1, 0])
      if (solid) K.wall(x0, x1, z0, z1, y, y1, dark, solid === true ? {} : solid)
      return K
    },
    // a picture w × h, its middle at (x, y, z), turned ry (0: facing +z)
    card(x, y, z, w, h, ry, art, { glow = 0, rough = .7, beat = 0, c = 0xffffff, rx = 0 } = {}) { K.at(x, y, z, { ry, rx }, () => K.quad([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], [0, 0, 1], paint(c, 'plain', { glow, rough, beat }), art)); return K },
    // a round picture, r wide from its middle, turned as a card is
    disc(x, y, z, r, ry, art, { glow = 0, rough = .7, c = 0xffffff, rx = 0, n = 28 } = {}) { K.at(x, y, z, { ry, rx }, () => { const b = buf(), p = { ...paint(c, 'plain', { glow, rough }), s: ART }, [u0, v0, u1, v1] = artUv(art), at = (e, f) => vert(b, p, e * r, f * r, 0, 0, 0, 1, u0 + (u1 - u0) * (e * .49 + .5), v0 + (v1 - v0) * (f * .49 + .5)), m = at(0, 0), L = Array.from({ length: n + 1 }, (_, i) => at(Math.cos(i / n * TAU), Math.sin(i / n * TAU))); for (let i = 0; i < n; i++) b.t(m, L[i], L[i + 1]) }); return K },
    // round, standing on y: r at its foot, r2 at its top
    cyl(x, y, z, r, h, p, { r2 = r, n = 14, caps = true, solid = false, a0 = 0, a1 = TAU, inside = false } = {}) {
      p = asPaint(p); const b = buf(), sl = (r - r2) / (h || 1), k = inside ? -1 : 1, L = []
      for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, c = Math.cos(a), s = Math.sin(a), u = a * Math.max(r, r2) / p.size[0]; L.push([vert(b, p, x + c * r, y, z + s * r, c * k, sl * k, s * k, u, y / p.size[1]), vert(b, p, x + c * r2, y + h, z + s * r2, c * k, sl * k, s * k, u, (y + h) / p.size[1])]) }
      for (let i = 0; i < n; i++) b.q(L[i][0], L[i + 1][0], L[i + 1][1], L[i][1])
      if (caps) for (const [e, rr, ny] of [[y, r, -1], [y + h, r2, 1]]) if (rr > .001) { const m = vert(b, p, x, e, z, 0, ny, 0, x / p.size[0], z / p.size[1]), ring = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, u = x + Math.cos(a) * rr, w = z + Math.sin(a) * rr; ring.push(vert(b, p, u, e, w, 0, ny, 0, u / p.size[0], w / p.size[1])) } for (let i = 0; i < n; i++) b.t(m, ring[i], ring[i + 1]) }
      if (solid) { const s = Math.max(r, r2) * .88; K.wall(x - s, x + s, z - s, z + s, y, y + h, true, solid === true ? {} : solid) }
      return K
    },
    // a turned shape: P [[r, y], ...] from the bottom up
    lathe(x, y, z, P, p, n = 14) {
      p = asPaint(p); const b = buf(), rows = P.map(([r, h], j) => { const a = P[Math.max(0, j - 1)], c = P[Math.min(P.length - 1, j + 1)], dr = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dr, dy) || 1; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n * TAU, s = Math.sin(t), k = Math.cos(t); return vert(b, p, x + k * r, y + h, z + s * r, k * dy / l, -dr / l, s * dy / l, t * .3 / p.size[0], (y + h) / p.size[1]) }) })
      for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) b.q(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i])
      return K
    },
    ball(x, y, z, r, p, n = 10, squash = 1) { return K.lathe(x, y, z, Array.from({ length: n + 1 }, (_, j) => { const a = -Math.PI / 2 + Math.PI * j / n; return [Math.cos(a) * r, Math.sin(a) * r * squash] }), p, n + 4) },
    // a tube along points [x, y, z]; r: a number or r(t)
    tube(P, r, p, n = 6) {
      p = asPaint(p); const b = buf(), rows = []
      let ux = 0, uy = 1, uz = 0, len = 0
      for (let i = 0; i < P.length; i++) {
        const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)]; let dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l
        if (!i && Math.abs(dy) > .9) { ux = 1; uy = 0 }
        const k = ux * dx + uy * dy + uz * dz; ux -= k * dx; uy -= k * dy; uz -= k * dz; const m = Math.hypot(ux, uy, uz) || 1; ux /= m; uy /= m; uz /= m
        const wx = dy * uz - dz * uy, wy = dz * ux - dx * uz, wz = dx * uy - dy * ux, rr = typeof r === 'function' ? r(i / (P.length - 1)) : r
        if (i) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])
        rows.push(Array.from({ length: n + 1 }, (_, j) => { const t = j / n * TAU, e = Math.cos(t), f = Math.sin(t), nx = ux * e + wx * f, ny = uy * e + wy * f, nz = uz * e + wz * f; return vert(b, p, P[i][0] + nx * rr, P[i][1] + ny * rr, P[i][2] + nz * rr, nx, ny, nz, j / n, len / p.size[1]) }))
      }
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < n; j++) b.q(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j])
      return K
    },
    // hanging between two points, sag metres down in the middle
    sag(a, b, sag, r, p, n = 8, sides = 5) { return K.tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t] }), r, p, sides) },
    // ground whose height is f(x, z), in cells of step
    land(x0, x1, z0, z1, step, f, p, pAt = null) {
      p = asPaint(p); const b = buf(), nx = Math.ceil((x1 - x0) / step), nz = Math.ceil((z1 - z0) / step), I = []
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, dx = f(x - .3, z) - f(x + .3, z), dz = f(x, z - .3) - f(x, z + .3), l = Math.hypot(dx, .6, dz); I.push(vert(b, pAt ? asPaint(pAt(x, z)) : p, x, f(x, z), z, dx / l, .6 / l, dz / l, x / p.size[0], z / p.size[1])) }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; b.q(I[a], I[a + 1], I[a + nx + 2], I[a + nx + 1]) }
      return K
    },
    // an outline [[x, y], ...] (convex or star-shaped round its middle) facing +z at depth z, d thick
    plate(P, z, d, p) {
      p = asPaint(p); const b = buf(), cx = P.reduce((s, q) => s + q[0], 0) / P.length, cy = P.reduce((s, q) => s + q[1], 0) / P.length
      for (const [zz, nz] of d ? [[z + d, 1], [z, -1]] : [[z, 1]]) { const m = vert(b, p, cx, cy, zz, 0, 0, nz, cx / p.size[0], cy / p.size[1]), L = P.map(q => vert(b, p, q[0], q[1], zz, 0, 0, nz, q[0] / p.size[0], q[1] / p.size[1])); for (let i = 0; i < P.length; i++) b.t(m, L[i], L[(i + 1) % P.length]) }
      if (d) for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; let nx = (c[1] - a[1]) / l, ny = -(c[0] - a[0]) / l; if (nx * ((a[0] + c[0]) / 2 - cx) + ny * ((a[1] + c[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny } K.quad([[a[0], a[1], z], [c[0], c[1], z], [c[0], c[1], z + d], [a[0], a[1], z + d]], [nx, ny, 0], p) }
      return K
    },
  }
  // (every call hands the kit back, so they can be strung together)
  for (const k of ['at', 'fine', 'glass', 'model', 'put', 'wall', 'step', 'post', 'shut', 'floor', 'lamp', 'spot', 'mark', 'halo', 'shaft', 'blob']) { const f = K[k]; K[k] = (...a) => { f(...a); return K } }
  return K
}

// ---------- rooms ----------
const SIDES = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }
// The inside of a box room: floor, ceiling and walls with the doors' openings left out ({ side, at, w, h, y }: at along the wall in
// the world, y over the floor), and what stops one at them. A null paint draws nothing (it is still there to walk on or into)
export function shell(K, { box: [x0, x1, z0, z1], y, h }, { floor, wall, ceil, doors = [], skirt = null }) {
  const T = .5
  if (floor) K.quad([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [0, 1, 0], floor)
  if (ceil) K.quad([[x0, y + h, z0], [x1, y + h, z0], [x1, y + h, z1], [x0, y + h, z1]], [0, -1, 0], ceil)
  for (const s in SIDES) {
    const [nx, nz] = SIDES[s], along = nz ? 'x' : 'z', a0 = nz ? x0 : z0, a1 = nz ? x1 : z1, w = nz ? (nz < 0 ? z0 : z1) : (nx < 0 ? x0 : x1), paintW = wall && !Array.isArray(wall) && wall.glow === undefined ? wall[s] : wall
    const seg = (b0, b1, c0, c1) => {
      if (b1 - b0 < .001 || c1 - c0 < .001) return
      const P = along === 'x' ? [[b0, c0, w], [b1, c0, w], [b1, c1, w], [b0, c1, w]] : [[w, c0, b0], [w, c0, b1], [w, c1, b1], [w, c1, b0]]
      if (paintW) K.quad(P, [-nx, 0, -nz], paintW)
      if (skirt && c0 === y) { const m = (b0 + b1) / 2, l = b1 - b0; K.box(along === 'x' ? m : w - nx * .015, y, along === 'x' ? w - nz * .015 : m, along === 'x' ? l : .03, .12, along === 'x' ? .03 : l, skirt) }
      if (along === 'x') K.wall(b0, b1, nz < 0 ? w - T : w, nz < 0 ? w : w + T, c0, c1); else K.wall(nx < 0 ? w - T : w, nx < 0 ? w : w + T, b0, b1, c0, c1)
    }
    let at = a0
    for (const d of doors.filter(d => d.side === s).sort((a, b) => a.at - b.at)) {
      const l = d.at - d.w / 2, r = d.at + d.w / 2, dy = y + (d.y ?? 0)
      seg(at, l, y, y + h); seg(l, r, dy + d.h, y + h); seg(l, r, y, dy); at = r
    }
    seg(at, a1, y, y + h)
  }
  K.floor(x0, x1, z0, z1, y)
}
// a way through the thickness between two rooms: box [x0, x1, z0, z1] at y, h high, open along axis
export function passage(K, [x0, x1, z0, z1], y, h, axis, { floor = [0x55595e, 'steel'], wall = [0x3b4046, 'panel'], lit = 0xbfe0ff, i = 2.4 } = {}) {
  K.quad([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [0, 1, 0], floor)
  K.quad([[x0, y + h, z0], [x1, y + h, z0], [x1, y + h, z1], [x0, y + h, z1]], [0, -1, 0], wall)
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2
  if (axis === 'z') {
    K.quad([[x0, y, z0], [x0, y, z1], [x0, y + h, z1], [x0, y + h, z0]], [1, 0, 0], wall); K.quad([[x1, y, z1], [x1, y, z0], [x1, y + h, z0], [x1, y + h, z1]], [-1, 0, 0], wall)
    K.wall(x0 - .5, x0, z0, z1, y, y + h); K.wall(x1, x1 + .5, z0, z1, y, y + h); if (lit) K.box(mx, y + h - .04, mz, (x1 - x0) * .7, .03, .1, paint(lit, 'plain', { glow: .8 }))
  } else {
    K.quad([[x0, y, z0], [x1, y, z0], [x1, y + h, z0], [x0, y + h, z0]], [0, 0, 1], wall); K.quad([[x1, y, z1], [x0, y, z1], [x0, y + h, z1], [x1, y + h, z1]], [0, 0, -1], wall)
    K.wall(x0, x1, z0 - .5, z0, y, y + h); K.wall(x0, x1, z1, z1 + .5, y, y + h); if (lit) K.box(mx, y + h - .04, mz, .1, .03, (z1 - z0) * .7, paint(lit, 'plain', { glow: .8 }))
  }
  K.step(x0, x1, z0, z1, y + h, y + h + .5)
  if (lit) K.lamp(mx, y + h - .3, mz, lit, i, 7)
  K.floor(x0 - .02, x1 + .02, z0 - .02, z1 + .02, y)
}
// a frame round a door in the wall: standing at (x, y, z), w by h, facing ry
export function doorframe(K, x, y, z, w, h, ry, p = [0x2b2f34, 'steel'], d = .16) { K.at(x, y, z, ry, () => { K.box(-w / 2 - .07, 0, 0, .14, h + .14, d, p).box(w / 2 + .07, 0, 0, .14, h + .14, d, p).box(0, h, 0, w, .14, d, p) }) }
