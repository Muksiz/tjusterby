// Sköldvik refinery from the inside: the kit it is built with. One call draws a thing and says how one walks on it, so
// what is seen and what is climbed can't drift apart. Meshes are plain arrays here (assets/oil/geometry.js makes three.js of
// them) and the walkable parts plain lists (oilwalk.js walks them). No DOM, no three.js. 1 unit = 1 metre, y up.
import { NASTE_BLUE } from '../refineryplan.js'

// ---------- paint ----------
// keep: stays as it is where the rest has rusted. c: its colour; gloss: how sharp its shine; rust 0..1; glow 0..1 (it shines by itself); room: lit as the inside of a house;
// tex: what it is made of, indoors, or the bare metal it is anywhere (sheet: aluminium; zinc: galvanised steel), which mirrors
// what is round it (assets/oil/air.js draws it)
export const TEX = { plank: 1, plankz: 2, carpet: 3, ceiling: 4, wood: 5, terrazzo: 6, plaster: 7, tile: 8, fabric: 9, concrete: 10, raised: 11, slats: 12, brushed: 13, leather: 14, sheet: 15, zinc: 16 }
export const paint = (c, gloss = .35, { rust = 0, glow = 0, room = 0, keep = false, tex = null } = {}) => ({ keep, tex: tex ? TEX[tex] * 10 : 255, r: c >> 16 & 255, g: c >> 8 & 255, b: c & 255, gloss: gloss * 255 | 0, rust: rust * 255 | 0, glow: glow * 255 | 0, room: room * 255 | 0 })
export const PAINT = {
  steel: paint(0x8b9296, .45, { tex: 'zinc' }), dark: paint(0x4c5255, .4), red: paint(0x9c3527, .35), alu: paint(0xc6cbcb, .75, { tex: 'sheet' }), alu2: paint(0xaab1b1, .7, { tex: 'sheet' }),
  white: paint(0xe4e2d8, .5), cream: paint(0xd6cfb8, .45), green: paint(0xa3b79a, .5), green2: paint(0x7f9a80, .5), yellow: paint(0xe2b526, .45), rail: paint(0xd9a91f, .4),
  blue: paint(0x2f69a3, .5), conc: paint(0x99968c, .1), conc2: paint(0x7d7a72, .1), soot: paint(0x2a2826, .1), brick: paint(0x8d6f5c, .1),
  naste: paint(NASTE_BLUE, .5), black: paint(0x17191b, .4), grate: paint(0x80878a, .4), sulfur: paint(0xe6cf2a, .1),
  worn: paint(0xc9b894, .3, { rust: .5 }), worn2: paint(0x9a9f9e, .4, { rust: .46 }), iron: paint(0x7a4a30, .15, { rust: .85 }), beam: paint(0x2f5f9f, .4), silver: paint(0xb9bfc0, .8, { tex: 'sheet' }), orange: paint(0xd9702a, .3),
  hot: paint(0xff7a1c, 0, { glow: 1 }), ember: paint(0xff4a0c, 0, { glow: .6 }), warm: paint(0xffd9a0, 0, { glow: .8 }), cool: paint(0xe4f4ff, 0, { glow: .8 }), window: paint(0xffc97a, 0, { glow: .32 }), beacon: paint(0xff2410, 0, { glow: 1 }),
}
const rusty = new WeakMap()
// a paint as decades out in the rain leave it
export function rusted(p) {
  let m = rusty.get(p)
  if (!m) rusty.set(p, m = { ...p, rust: 255 * (p === PAINT.conc || p === PAINT.conc2 || p === PAINT.brick ? .3 : 1) | 0, gloss: p.gloss * .3 | 0, glow: 0 })
  return m
}

// ---------- a mesh as it grows ----------
export class Buf {
  constructor(lift = null) { this.lift = lift; this.n = 0; this.m = 0; this.pos = new Float32Array(3 * 1024); this.nrm = new Int8Array(4 * 1024); this.col = new Uint8Array(4 * 1024); this.aux = new Uint8Array(4 * 1024); this.idx = new Uint32Array(6 * 1024) }
  v(x, y, z, nx, ny, nz, p) {
    const i = this.n++
    if (i * 3 + 3 > this.pos.length) for (const k of ['pos', 'nrm', 'col', 'aux']) { const a = this[k], b = new a.constructor(a.length * 2); b.set(a); this[k] = b }
    const a = i * 3, b = i * 4
    this.pos[a] = x; this.pos[a + 1] = this.lift ? y + this.lift.f(x, z) : y; this.pos[a + 2] = z
    this.nrm[b] = nx * 127; this.nrm[b + 1] = ny * 127; this.nrm[b + 2] = nz * 127
    this.col[b] = p.r; this.col[b + 1] = p.g; this.col[b + 2] = p.b; this.col[b + 3] = p.gloss
    this.aux[b] = p.glow; this.aux[b + 1] = p.rust; this.aux[b + 2] = p.room; this.aux[b + 3] = p.tex ?? 255
    return i
  }
  // (the way round that faces where its corners' normals point)
  t(a, b, c) {
    const P = this.pos, N = this.nrm, i = a * 3, j = b * 3, k = c * 3, ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2]
    const nx = N[a * 4] + N[b * 4] + N[c * 4], ny = N[a * 4 + 1] + N[b * 4 + 1] + N[c * 4 + 1], nz = N[a * 4 + 2] + N[b * 4 + 2] + N[c * 4 + 2]
    if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0) { const q = b; b = c; c = q }
    if (this.m + 3 > this.idx.length) { const b2 = new Uint32Array(this.idx.length * 2); b2.set(this.idx); this.idx = b2 }
    this.idx[this.m++] = a; this.idx[this.m++] = b; this.idx[this.m++] = c
  }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d) }
}
// the corners of a box with rounded edges: v(x, y, z, nx, ny, nz) makes one, q(a, b, c, d) joins four. r: how round, n: in
// how many steps, puff: how much its faces swell (a cushion)
export function roundBox(w, h, d, r, n, puff, v, q) {
  const H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H)
  // (a face's lines: its middle, and round each edge as far as the next face's own, 45 degrees)
  const steps = i => { const o = [], t = k => Math.tan(k / n * Math.PI / 4); for (let k = n; k >= 0; k--) o.push([-(H[i] - r), -t(k)]); if (puff) o.push([0, 0]); for (let k = 0; k <= n; k++) o.push([H[i] - r, t(k)]); return o }
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, U = steps(b), V = steps(c), grid = U.map(([cu, au]) => V.map(([cv, av]) => {
      const l = Math.hypot(1, au, av), N = [0, 0, 0], P = [0, 0, 0]
      N[a] = s / l; N[b] = au / l; N[c] = av / l
      const e = puff ? puff * (1 - Math.min(1, (cu / Math.max(1e-6, H[b] - r)) ** 2)) * (1 - Math.min(1, (cv / Math.max(1e-6, H[c] - r)) ** 2)) : 0
      P[a] = s * (H[a] - r + e) + N[a] * r; P[b] = cu + N[b] * r; P[c] = cv + N[c] * r
      return v(P[0], P[1], P[2], N[0], N[1], N[2])
    }))
    for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < V.length; j++) q(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1])
  }
}
// a thing made once and set down many times, at any angle (S.stamp): fn(site) builds it round the origin
export function createModel(fn) { const s = createSite(); s.chunk('m'); fn(s); const c = s.chunks.get('m'); return { main: c.main, fine: c.fine, softs: c.softs, solids: s.solids } }
// the same, made the first time it is asked for
export const once = fn => { let m = null; return () => m ??= createModel(fn) }

// how a round top falls away from its middle, as a solid's `fall`: r its radius, out to `to`
const roundTop = (r, to = r) => [0, .3, .5, .7, .82, .92].map(k => Math.min(k * r, to)).map(o => [o, r - Math.sqrt(r * r - o * o)])

const TAU = Math.PI * 2, ALONG = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
// how high a step up is taken as a stair rather than a ledge, and the walker's own size: oilwalk.js
export const CELL = 6
// how far under a grating's own top its edges lie, and twice that the last step of a flight up to it: they reach in over one
// another, and what lies at the same height flickers
const SUNK = .012

// The bars of a ladder's safety cage, as real ones are built (WAC 296-876-60070, which OSHA's rules match): hoops bolted to
// the ladder's side rails (RAIL_AT out from its middle) at most 1.2 m apart, from 2.3 m over its foot, the lowest wider, to
// 1.07 m over its top, and upright bars inside them, 0.24 m apart or less. Each bar: [from, to, thickness, height], its ends as [how far
// behind the rungs, height, how far aside]
export const RAIL_AT = .24
const HOOP = [[0, RAIL_AT], [.1, .35], [.33, .385], [.54, .31], [.69, .165], [.74, 0], [.69, -.165], [.54, -.31], [.33, -.385], [.1, -.35], [0, -RAIL_AT]]
export function cageBars(y0, y1) {
  const from = y0 + 2.3, to = y1 + 1.07, n = Math.ceil((to - from) / 1.2), bars = []
  // (the flare: a tenth of a metre wider all round, but for the ends, which stay on the rails)
  const at = (k, i) => { const [b, s] = HOOP[i], end = i === 0 || i === HOOP.length - 1, w = k || end ? 1 : 1.14; return [b * w, from + (to - from) * k / n, s * (k || end ? 1 : 1.26)] }
  for (let k = 0; k <= n; k++) for (let i = 1; i < HOOP.length; i++) bars.push([at(k, i - 1), at(k, i), .02, .06])
  for (let i = 1; i < HOOP.length - 1; i++) bars.push([at(0, i), at(1, i), .025, .025], [at(1, i), at(n, i), .025, .025])
  return bars
}

// ---------- the site ----------
// at(x, y, z, a, fn): what fn builds stands there, turned by a quarter turns. chunk(name): what follows goes into that piece
// of the site, each drawn (and left out) by itself: `main`, `fine` (rails, rungs, handles: only from near) and `grate`
// (see-through steel floors and mesh)
// lift(x, z): how much higher the ground lies there (oilground.js): everything is raised by it where it stands, floors and
// pipes over a slope bending with it. Heights given to the calls below are over that ground
// deep: it lies under the ground, so the undersides of what stands low are seen too
export function createSite({ lift = null, deep = false } = {}) {
  const L = lift && { f: lift }, up = (x, z) => L ? L.f(x, z) : 0, openings = []
  const chunks = new Map(), decks = [], ramps = [], helixes = [], solids = [], ladders = [], lamps = [], steams = [], rails = [], spots = [], signs = [], flames = [], plants = [], fans = [], olds = [], panes = [], screens = [], people = [], socks = [], parts = []
  let ch = null, ox = 0, oy = 0, oz = 0, q = 0, old = 0, trim = PAINT.steel
  const X = (x, z) => ox + (q === 0 ? x : q === 1 ? z : q === 2 ? -x : -z), Z = (x, z) => oz + (q === 0 ? z : q === 1 ? -x : q === 2 ? -z : x)
  const DX = (x, z) => q === 0 ? x : q === 1 ? z : q === 2 ? -x : -z, DZ = (x, z) => q === 0 ? z : q === 1 ? -x : q === 2 ? -z : x
  const P = p => old && !p.keep ? rusted(p) : p
  // (from the world back into the frame that is being built in)
  const local = (wx, wz) => q === 0 ? [wx - ox, wz - oz] : q === 1 ? [oz - wz, wx - ox] : q === 2 ? [ox - wx, oz - wz] : [wz - oz, ox - wx]
  const S = {
    chunks, decks, ramps, helixes, solids, rails, ladders, lamps, steams, spots, signs, flames, plants, fans, olds, panes, screens, people, socks, parts,
    // (near: all of it is drawn only from within so many metres: what is inside a house)
    // room: the storey of a house it is in ({ x, z, w, d, y, stairs: [x, z] }): from another storey of it none of it is drawn
    chunk(name, { near = 0, room = null } = {}) { ch = chunks.get(name); if (!ch) chunks.set(name, ch = { name, near, room, main: new Buf(L), fine: new Buf(L), grate: new Buf(L), softs: [] }); return S },
    // what the edges and brackets of floors are painted in
    trim(p = PAINT.steel) { trim = p; return S },
    // a railing or gallery that passes (x, z) in the world, at y, is left open there: where a bridge will come in
    open(x, z, y, w = 1.3) { openings.push({ x, z, y, w }); return S },
    // what fn builds is raised evenly from ha at (ax, az) to hb at (bx, bz), whatever the ground does between them (in the
    // world): a bridge. under(x, z) in it: how far the ground is from that
    span(ax, az, ha, bx, bz, hb, fn) {
      const f0 = L?.f, l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1
      if (!L) { fn(() => 0); return S }
      const f = (x, z) => ha + (hb - ha) * Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2))
      L.f = f; fn((x, z) => f0(x, z) - f(x, z)); L.f = f0
      return S
    },
    lift: up,
    // (rust: everything till the next call has stood unpainted for decades)
    rust(on) { old = on ? 1 : 0; return S },
    get rusty() { return !!old },
    at(x, y, z, a, fn) {
      const k = [ox, oy, oz, q], nx = X(x, z), nz = Z(x, z)
      ox = nx; oy += y; oz = nz; q = (q + a) % 4
      fn(S); [ox, oy, oz, q] = k
      return S
    },
    world: (x, y, z) => [X(x, z), oy + y, Z(x, z)],
    get turn() { return q },

    // ----- shapes -----
    // a box on y, w (x) by h by d (z) round (x, z)
    box(x, y, z, w, h, d, p, { fine = false, solid = false } = {}) {
      const b = fine ? ch.fine : ch.main, c = P(p), x0 = x - w / 2, x1 = x + w / 2, y0 = y + oy, y1 = y0 + h, z0 = z - d / 2, z1 = z + d / 2
      const face = (nx, ny, nz, a, e, f, g) => { const n0 = DX(nx, nz), n2 = DZ(nx, nz), v = p => b.v(X(p[0], p[2]), p[1], Z(p[0], p[2]), n0, ny, n2, c); b.q(v(a), v(e), v(f), v(g)) }
      face(0, 0, 1, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
      face(0, 0, -1, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
      face(1, 0, 0, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
      face(-1, 0, 0, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
      face(0, 1, 0, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
      if (y0 > .3 || deep) face(0, -1, 0, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
      if (solid) S.wall(x, z, w, d, y, y + h)
      return S
    },
    // the same with rounded edges: r how round, puff how much its faces swell; lean: tipped back about its bottom, along x
    rbox(x, y, z, w, h, d, r, p, { n = 2, puff = 0, lean = 0, turn = 0, fine = false, solid = false } = {}) {
      const b = fine ? ch.fine : ch.main, c = P(p), cs = Math.cos(lean), sn = Math.sin(lean), ct = Math.cos(turn), st = Math.sin(turn)
      roundBox(w, h, d, r, n, puff, (a, e, f, na, ne, nf) => { e += h / 2; const u = a * cs - e * sn, v = a * sn + e * cs, nu = na * cs - ne * sn, nv = na * sn + ne * cs, lx = x + u * ct + f * st, lz = z - u * st + f * ct, nx = nu * ct + nf * st, nz = -nu * st + nf * ct; return b.v(X(lx, lz), y + oy + v, Z(lx, lz), DX(nx, nz), nv, DZ(nx, nz), c) }, (i, j, k, l) => b.q(i, j, k, l))
      if (solid) S.wall(x, z, w, d, y, y + h)
      return S
    },
    // a model (createModel) set down at (x, y, z), turned a (any angle), k times its size. solid: with what one bumps into
    stamp(model, x, y, z, a = 0, { k = 1, solid = true, tint = null } = {}) {
      const c = Math.cos(a), s = Math.sin(a), put = (lx, lz) => [x + (lx * c + lz * s) * k, z + (lz * c - lx * s) * k]
      for (const w of ['main', 'fine']) {
        const m = model[w], b = ch[w], o = b.n, p = { r: 0, g: 0, b: 0, gloss: 0, glow: 0, rust: 0, room: 0, tex: 255 }
        for (let i = 0; i < m.n; i++) {
          const [lx, lz] = put(m.pos[i * 3], m.pos[i * 3 + 2]), nx = m.nrm[i * 4] / 127, nz = m.nrm[i * 4 + 2] / 127, wx = nx * c + nz * s, wz = nz * c - nx * s
          p.r = m.col[i * 4]; p.g = m.col[i * 4 + 1]; p.b = m.col[i * 4 + 2]; p.gloss = m.col[i * 4 + 3]; p.glow = m.aux[i * 4]; p.rust = m.aux[i * 4 + 1]; p.room = m.aux[i * 4 + 2]; p.tex = m.aux[i * 4 + 3]
          // (what is painted pure magenta in the model takes the tint)
          if (tint && p.r === 255 && p.g === 0 && p.b === 255) { p.r = tint.r; p.g = tint.g; p.b = tint.b }
          b.v(X(lx, lz), y + oy + m.pos[i * 3 + 1] * k, Z(lx, lz), DX(wx, wz), m.nrm[i * 4 + 1] / 127, DZ(wx, wz), p)
        }
        for (let i = 0; i < m.m; i += 3) b.t(o + m.idx[i], o + m.idx[i + 1], o + m.idx[i + 2])
      }
      for (const q2 of model.softs) ch.softs.push({ ...q2, at: q2.at.map(([lx, ly, lz]) => { const [px, pz] = put(lx, lz); return [X(px, pz), y + oy + ly * k + up(X(px, pz), Z(px, pz)), Z(px, pz)] }) })
      if (solid) for (const o of model.solids) { const [px, pz] = put(o.x ?? 0, o.z ?? 0); if (o.r) S.post(px, pz, o.r * k, y + o.y0 * k, y + o.y1 * k, { fall: o.fall }); else if (o.hw) { const t = Math.abs(c) * o.hw + Math.abs(s) * o.hd, e = Math.abs(s) * o.hw + Math.abs(c) * o.hd; S.wall(px, pz, t * 2 * k, e * 2 * k, y + o.y0 * k, y + o.y1 * k) } }
      return S
    },
    // a model (createModel) at any tilt: X1, Y1, Z1 are which way its x, y and z point in the world (unit vectors). Only
    // drawn: it brings nothing one bumps into
    place(model, x, y, z, X1, Y1, Z1) {
      const to = (a, b, c, i) => a * X1[i] + b * Y1[i] + c * Z1[i]
      for (const w of ['main', 'fine']) {
        const m = model[w], b = ch[w], o = b.n, p = { r: 0, g: 0, b: 0, gloss: 0, glow: 0, rust: 0, room: 0, tex: 255 }
        // (raised as one piece, not bent by the ground under it)
        const h = y + oy + up(X(x, z), Z(x, z))
        for (let i = 0; i < m.n; i++) {
          const j = i * 3, k = i * 4, a = m.pos[j], e = m.pos[j + 1], c = m.pos[j + 2], na = m.nrm[k] / 127, ne = m.nrm[k + 1] / 127, nc = m.nrm[k + 2] / 127, wx = X(x, z) + to(a, e, c, 0), wz = Z(x, z) + to(a, e, c, 2)
          p.r = m.col[k]; p.g = m.col[k + 1]; p.b = m.col[k + 2]; p.gloss = m.col[k + 3]; p.glow = m.aux[k]; p.rust = m.aux[k + 1]; p.room = m.aux[k + 2]; p.tex = m.aux[k + 3]
          const u = to(na, ne, nc, 0), v = to(na, ne, nc, 1), w1 = to(na, ne, nc, 2), l = Math.hypot(u, v, w1) || 1
          b.v(wx, h + to(a, e, c, 1) - up(wx, wz), wz, u / l, v / l, w1 / l, p)
        }
        for (let i = 0; i < m.m; i += 3) b.t(o + m.idx[i], o + m.idx[i + 1], o + m.idx[i + 2])
      }
      return S
    },
    // a model of oilparts.js, drawn only from near: out is which way its z points, up its y (unit vectors, at right angles). k: its size,
    // or [across, up, along]. parts: { name, m: where its x, y and z axes and its middle lie in the world, twelve numbers }
    part(name, x, y, z, out = [0, 0, 1], up1 = [0, 1, 0], k = 1) {
      const wx = X(x, z), wz = Z(x, z), K = Array.isArray(k) ? k : [k, k, k], side = [up1[1] * out[2] - up1[2] * out[1], up1[2] * out[0] - up1[0] * out[2], up1[0] * out[1] - up1[1] * out[0]]
      parts.push({ name: old ? `${name}|rust` : name, m: [...[side, up1, out].flatMap((v, i) => [DX(v[0], v[2]) * K[i], v[1] * K[i], DZ(v[0], v[2]) * K[i]]), wx, y + oy + up(wx, wz), wz] })
      return S
    },
    // the soft dark there is under a table or where a wall meets the floor (light: a pool of light instead): a patch w by d
    // on a floor at y, its edges fading over r. k: how dark
    soft(x, y, z, w, d, { k = .5, r = .25, light = 0, down = false } = {}) {
      const c = (a, e) => { const lx = x + a * w / 2, lz = z + e * d / 2, wx = X(lx, lz), wz = Z(lx, lz); return [wx, y + oy + up(wx, wz) + (down ? -.006 : .006), wz] }
      ch.softs.push({ at: [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], w, d, r, k, light }); return S
    },
    // the same up a wall: from (x0, z0) to (x1, z1), dark at height y and faded out h over it (h under 0: under it)
    fade(x0, z0, x1, z1, y, h, k = .35) {
      const c = (x, z, e) => { const wx = X(x, z), wz = Z(x, z); return [wx, y + oy + e + up(wx, wz), wz] }
      ch.softs.push({ at: [c(x0, z0, 0), c(x1, z1, 0), c(x1, z1, h), c(x0, z0, h)], w: 1, d: 1, r: -1, k, light: 0 }); return S
    },
    // a bar of w by h between two points, open at its ends; cap: closed there, for one thick enough to be looked into
    bar(x0, y0, z0, x1, y1, z1, w, p, { h = w, fine = false, cap = false } = {}) {
      const b = fine ? ch.fine : ch.main, c = P(p), ax = X(x0, z0), az = Z(x0, z0), bx = X(x1, z1), bz = Z(x1, z1), ay = y0 + oy, by = y1 + oy
      let dx = bx - ax, dy = by - ay, dz = bz - az
      const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l
      if (L && l > 9 && Math.abs(up((ax + bx) / 2, (az + bz) / 2) - (up(ax, az) + up(bx, bz)) / 2) > .04) { const m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; S.bar(x0, y0, z0, ...m, w, p, { h, fine, cap }); return S.bar(...m, x1, y1, z1, w, p, { h, fine, cap }) }
      // (its side level, its other side up)
      let sx = -dz, sz = dx, sl = Math.hypot(sx, sz)
      if (sl < 1e-3) { sx = 1; sz = 0; sl = 1 }
      sx /= sl; sz /= sl
      const ux = -sz * dy, uy = sz * dx - sx * dz, uz = sx * dy, W = w / 2, H = h / 2
      for (let k = 0; k < 4; k++) {
        const a = k === 0 ? 1 : k === 2 ? -1 : 0, e = k === 1 ? 1 : k === 3 ? -1 : 0, nx = sx * a + ux * e, ny = uy * e, nz = sz * a + uz * e, tx = sx * -e + ux * a, ty = uy * a, tz = sz * -e + uz * a
        const D = a ? W : H, T = a ? H : W, i = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([t, end]) => b.v((end ? bx : ax) + nx * D + tx * T * t, (end ? by : ay) + ny * D + ty * T * t, (end ? bz : az) + nz * D + tz * T * t, nx, ny, nz, c))
        b.q(i[0], i[3], i[2], i[1])
      }
      if (cap) for (const e of [-1, 1]) {
        const o = e < 0 ? [ax, ay, az] : [bx, by, bz]
        b.q(...[[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, f]) => b.v(o[0] + sx * W * a + ux * H * f, o[1] + uy * H * f, o[2] + sz * W * a + uz * H * f, dx * e, dy * e, dz * e, c)))
      }
      return S
    },
    // turned round an axis through (x, y, z): pts [[radius, along]...]; axis: 'y' up, 'x' or 'z' lying down
    lathe(x, y, z, pts, p, { seg = 14, axis = 'y', fine = false, sharp = false } = {}) {
      const b = fine ? ch.fine : ch.main, c = P(p), vert = (r, h, a, nr, nh) => {
        const u = Math.cos(a), w = Math.sin(a), g = axis === 'y' ? [u * r, h, w * r, u * nr, nh, w * nr] : axis === 'x' ? [h, u * r, w * r, nh, u * nr, w * nr] : [w * r, u * r, h, w * nr, u * nr, nh]
        return b.v(X(x + g[0], z + g[2]), y + oy + g[1], Z(x + g[0], z + g[2]), DX(g[3], g[5]), g[4], DZ(g[3], g[5]), c)
      }
      const nor = i => { const [r0, h0] = pts[i], [r1, h1] = pts[i + 1], l = Math.hypot(r1 - r0, h1 - h0) || 1; return [(h1 - h0) / l, -(r1 - r0) / l] }
      const N = pts.length - 1, ns = Array.from({ length: N }, (_, i) => nor(i))
      let last = null
      for (let i = 0; i < N; i++) {
        const mix = (a, e) => { if (!a || !e || sharp || a[0] * e[0] + a[1] * e[1] < .5) return null; const s = [a[0] + e[0], a[1] + e[1]], l = Math.hypot(...s) || 1; return [s[0] / l, s[1] / l] }
        const n0 = mix(ns[i - 1], ns[i]) ?? ns[i], n1 = mix(ns[i], ns[i + 1]) ?? ns[i], ring = (pt, n) => Array.from({ length: seg + 1 }, (_, k) => vert(pt[0], pt[1], k / seg * TAU, n[0], n[1]))
        const A = last && mix(ns[i - 1], ns[i]) ? last : ring(pts[i], n0), B = ring(pts[i + 1], n1)
        for (let k = 0; k < seg; k++) b.q(A[k], A[k + 1], B[k + 1], B[k])
        last = B
      }
      return S
    },
    cyl(x, y, z, r, h, p, { r1 = r, seg = 14, cap = true, fine = false, solid = false } = {}) {
      S.lathe(x, y, z, cap ? [[r, 0], [r1, h], [0, h]] : [[r, 0], [r1, h]], p, { seg, fine, sharp: true })
      if (solid) S.post(x, z, Math.max(r, r1), y, y + h)
      return S
    },
    // a vessel lying along an axis, its ends domed; and standing
    vessel(x, y, z, r, len, p, { axis = 'x', seg = 16 } = {}) {
      const e = r * .5, L = len / 2, dome = s => [.0, .38, .71, .92].map(t => [r * Math.sqrt(1 - (1 - t) ** 2), s * (L - e * t)])
      S.lathe(x, y, z, [...dome(-1), [r, -L + e], [r, L - e], ...dome(1).reverse()], p, { axis, seg })
      for (const f of [-.62, .62]) S.lathe(x, y, z, [[r * 1.015, f * L - .12], [r * 1.015, f * L + .12]], PAINT.alu2, { axis, seg })
      return S
    },
    // a pipe along points, its corners bent
    pipe(pts, r, p, { seg = r > .3 ? 10 : r > .12 ? 7 : 5, bend = 1.9, fine = false, solid = false } = {}) {
      // (solid: its level lengths are something to jump up on)
      if (solid) for (let i = 1; i < pts.length; i++) { const [ax, ay, az] = pts[i - 1], [ex, ey, ez] = pts[i]; if (Math.abs(ay - ey) < .5 && Math.hypot(ex - ax, ez - az) > .6) S.line(ax, az, ex, ez, (ay + ey) / 2 - r, (ay + ey) / 2 + r, r, 4) }
      const W = pts.map(([x, y, z]) => [X(x, z), y + oy, Z(x, z)]).filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1], p[2] - a[i - 1][2]) > 1e-3), line = []
      for (let i = 0; i < W.length; i++) {
        const a = W[i - 1], b = W[i], e = W[i + 1]
        if (!a || !e) { line.push(b); continue }
        const u = b.map((v, k) => a[k] - v), w = b.map((v, k) => e[k] - v), lu = Math.hypot(...u), lw = Math.hypot(...w), R = Math.min(r * bend + .05, lu * .49, lw * .49), n = r > .12 ? 4 : 2
        for (let k = 0; k <= n; k++) { const t = k / n, A = (1 - t) ** 2 * R / lu, B = t * t * R / lw; line.push(b.map((v, j) => v + u[j] * A + w[j] * B)) }
      }
      if (L) for (let i = line.length - 1; i > 0; i--) { const a = line[i - 1], e = line[i], n = Math.ceil(Math.hypot(e[0] - a[0], e[2] - a[2]) / 7); if (n > 1) { const add = []; for (let k = 1; k < n; k++) add.push(a.map((v, j) => v + (e[j] - v) * k / n)); if (Math.max(...add.map((m, k) => Math.abs(up(m[0], m[2]) - up(a[0], a[2]) - (up(e[0], e[2]) - up(a[0], a[2])) * (k + 1) / n))) > .02) line.splice(i, 0, ...add) } }
      const b = fine ? ch.fine : ch.main, c = P(p)
      let N = null, last = null
      for (let i = 0; i < line.length; i++) {
        const a = line[Math.max(0, i - 1)], e = line[Math.min(line.length - 1, i + 1)]
        let d = e.map((v, k) => v - a[k]); const l = Math.hypot(...d) || 1; d = d.map(v => v / l)
        if (!N) N = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]
        const k = N[0] * d[0] + N[1] * d[1] + N[2] * d[2]; N = N.map((v, j) => v - d[j] * k); const nl = Math.hypot(...N) || 1; N = N.map(v => v / nl)
        const B = [d[1] * N[2] - d[2] * N[1], d[2] * N[0] - d[0] * N[2], d[0] * N[1] - d[1] * N[0]], ring = []
        for (let s = 0; s <= seg; s++) { const q2 = s / seg * TAU, u = Math.cos(q2), w = Math.sin(q2), n = [0, 1, 2].map(j => N[j] * u + B[j] * w); ring.push(b.v(line[i][0] + n[0] * r, line[i][1] + n[1] * r, line[i][2] + n[2] * r, n[0], n[1], n[2], c)) }
        if (last) for (let s = 0; s < seg; s++) b.q(last[s], last[s + 1], ring[s + 1], ring[s])
        last = ring
      }
      return S
    },
    // a leaf from its foot at (x, y, z): the way it points (a, as an angle in x and z), how steeply up it goes (e), its length
    // and breadth and how much it hangs; both its sides are drawn
    leaf(x, y, z, a, e, l, w, p, { droop = .5, fine = false } = {}) {
      const b = fine ? ch.fine : ch.main, c = P(p), ca = Math.cos(a), sa = Math.sin(a), rows = [[0, .1], [.38, 1], [.75, .7], [1, 0]]
      let px = 0, py = 0, was = null, ang = e, t0 = 0
      for (const [t, k] of rows) {
        const d = (t - t0) * l; ang = e - droop * t * 1.6; px += Math.cos(ang) * d; py += Math.sin(ang) * d; t0 = t
        const lx = x + ca * px, lz = z + sa * px, u = -Math.sin(ang), n = [u * ca, Math.cos(ang), u * sa], h = k * w / 2, row = []
        for (const s of [1, -1]) for (const q2 of [-1, 1]) { const wx = lx - sa * h * q2, wz = lz + ca * h * q2; row.push(b.v(X(wx, wz), y + oy + py, Z(wx, wz), DX(n[0], n[2]) * s, n[1] * s, DZ(n[0], n[2]) * s, c)) }
        if (was) { b.q(was[0], was[1], row[1], row[0]); b.q(was[2], was[3], row[3], row[2]) }
        was = row
      }
      return S
    },
    // a flange where a pipe is bolted together, and a valve with its wheel. axis: the pipe's
    // (from near with its bolts, and the valve with its spindle: oilparts.js. A valve on an upright pipe has its wheel to the side, +z)
    flange(x, y, z, r, p, axis = 'x') {
      const name = Object.keys(PAINT).find(k => PAINT[k] === p); if (name) S.part(`flange|${name}`, x, y, z, ALONG[axis], axis === 'y' ? [0, 0, 1] : [0, 1, 0], [r, r, 1])
      return S.lathe(x, y, z, [[r, -.09], [r * 1.5, -.09], [r * 1.5, .09], [r, .09]], p, { axis, seg: 10, fine: true, sharp: true })
    },
    valve(x, y, z, r, p, axis = 'x') {
      const flat = axis === 'y', far = (a, pts, paint1, seg) => S.lathe(x, y + (flat ? 0 : a), z + (flat ? a : 0), pts, paint1, { axis: flat ? 'z' : 'y', seg, fine: true })
      S.part('valve', x, y, z, ALONG[axis], flat ? [0, 0, 1] : [0, 1, 0], r)
      S.lathe(x, y, z, [[r, -r * 1.7], [r * 1.5, -r * 1.7], [r * 1.5, -r * 1.3], [r * 1.25, 0], [r * 1.5, r * 1.3], [r * 1.5, r * 1.7], [r, r * 1.7]], p, { axis, seg: 9, sharp: true })
      far(r, [[r * .3, 0], [r * .3, r * 2.1], [0, r * 2.1]], PAINT.dark, 6)
      return far(r * 3, [[r * 1.22, 0], [r * 1.4, 0], [r * 1.4, r * .16], [r * 1.22, r * .16], [r * 1.22, 0]], PAINT.red, 12)
    },
    ring(x, y, z, r, w, p, { seg = 16, a0 = 0, a1 = TAU, fine = false } = {}) {
      for (let k = 0; k < seg; k++) { const a = a0 + (a1 - a0) * k / seg, e = a0 + (a1 - a0) * (k + 1) / seg; S.bar(x + Math.cos(a) * r, y, z + Math.sin(a) * r, x + Math.cos(e) * r, y, z + Math.sin(e) * r, w, p, { fine }) }
      return S
    },

    // ----- what one bumps into -----
    // y1 is where its top is seen to be: up there one stands, if it is wide enough and the jump reaches (oilwalk.js).
    // along: it lies along 'x' or 'z' and its top is round (a vessel). fall: how far under y1 its top is [so far out, so
    // deep]..., from the middle (post) or from the middle line (along). dome: a ball's top, of that radius
    wall(x, z, w, d, y0, y1, { along = null, fall = null } = {}) {
      const t = q & 1, wx = X(x, z), wz = Z(x, z), h = oy + up(wx, wz), o = { x: wx, z: wz, hw: (t ? d : w) / 2, hd: (t ? w : d) / 2, y0: y0 + h, y1: y1 + h }
      if (along) { o.along = (along === 'x') === !t ? 'x' : 'z'; o.fall = fall ?? roundTop((along === 'x' ? d : w) / 2) }
      solids.push(o)
      return S
    },
    post(x, z, r, y0, y1, { dome = 0, fall = null } = {}) {
      const wx = X(x, z), wz = Z(x, z), h = oy + up(wx, wz), o = { x: wx, z: wz, r, y0: y0 + h, y1: y1 + h }
      if (dome) o.fall = roundTop(dome, r); else if (fall) o.fall = fall
      solids.push(o)
      return S
    },
    // a long thin wall at any angle (slick: nobody can stand on it)
    line(ax, az, bx, bz, y0, y1, r = .1, most = 8, slick = false) {
      const a = [X(ax, az), Z(ax, az)], b = [X(bx, bz), Z(bx, bz)], n = L ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / most)) : 1, at = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]
      for (let k = 0; k < n; k++) { const p = at(k), e = at(k + 1), h = oy + up((p[0] + e[0]) / 2, (p[1] + e[1]) / 2); solids.push({ ax: p[0], az: p[1], bx: e[0], bz: e[1], r, y0: y0 + h, y1: y1 + h, slick }) }
      return S
    },

    // ----- what one stands on -----
    // floor(x0, z0, x1, z1, y): a deck; see: steel grating (or a plate); rail: the sides with a railing: 'n', 's', 'e', 'w',
    // each with the gaps left in it ({ n: [[from, to]...] } along x or z)
    floor(x0, z0, x1, z1, y, { see = true, p = PAINT.grate, thick = .12, rail = null, edge = true, draw = true, name = '' } = {}) {
      const ax = X(x0, z0), az = Z(x0, z0), bx = X(x1, z1), bz = Z(x1, z1)
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, h0 = up((ax + bx) / 2, (az + bz) / 2), slopes = L && Math.min(w, d) < 3.2 && Math.max(w, d) > 1 && [[ax, az], [bx, bz], [ax, bz], [bx, az]].some(c => Math.abs(up(...c) - h0) > .015)
      // (over a slope: a row of short ramps)
      if (slopes) {
        const n = Math.ceil(Math.max(w, d) / 4), lx = w > d, c = P(p), b = see ? ch.grate : ch.main
        const at = t => lx ? [x0 + w * t, cz] : [cx, z0 + d * t], wy = (x, z) => up(X(x, z), Z(x, z))
        for (let k = 0; k < n; k++) {
          const [px, pz] = at(k / n), [ex, ez] = at((k + 1) / n), yp = wy(px, pz), ye = wy(ex, ez), W = (lx ? d : w) / 2, o = .01
          ramps.push({ x0: X(px, pz) + Math.sign(X(px, pz) - X(ex, ez)) * o, z0: Z(px, pz) + Math.sign(Z(px, pz) - Z(ex, ez)) * o, x1: X(ex, ez) - Math.sign(X(px, pz) - X(ex, ez)) * o, z1: Z(ex, ez) - Math.sign(Z(px, pz) - Z(ex, ez)) * o, w: W * 2, y0: y + oy + yp, y1: y + oy + ye })
          // (level from side to side, as the ramp under the feet is)
          if (draw) for (const s of see ? [1, -1] : [1]) { const v = (x, z, h) => { const wx = X(x, z), wz = Z(x, z); return b.v(wx, y + oy + (s > 0 ? 0 : -.05) + h - up(wx, wz), wz, 0, s, 0, c) }, [A, B, E, F] = lx ? [v(px, z0, yp), v(ex, z0, ye), v(ex, z1, ye), v(px, z1, yp)] : [v(x0, pz, yp), v(x1, pz, yp), v(x1, ez, ye), v(x0, ez, ye)]; b.q(A, B, E, F) }
          if (draw && edge) for (const s of [-1, 1]) if (lx) S.bar(px, y - .08 - SUNK, cz + s * W, ex, y - .08 - SUNK, cz + s * W, .06, trim, { h: .16 }); else S.bar(cx + s * W, y - .08 - SUNK, pz, cx + s * W, y - .08 - SUNK, ez, .06, trim, { h: .16 })
        }
      } else decks.push({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz), y: y + oy + h0, thick, name })
      if (slopes) ; else if (draw && see) {
        const b = ch.grate, c = P(p), v = (x, z, n) => b.v(X(x, z), y + oy + (n > 0 ? 0 : -.05), Z(x, z), 0, n, 0, c)
        b.q(v(x0, z1, 1), v(x1, z1, 1), v(x1, z0, 1), v(x0, z0, 1)); b.q(v(x0, z0, -1), v(x1, z0, -1), v(x1, z1, -1), v(x0, z1, -1))
        if (edge) { for (const z of [z0, z1]) S.box(cx, y - .16 - SUNK, z, w, .16, .06, trim); for (const x of [x0, x1]) S.box(x, y - .16 - SUNK, cz, .06, .16, d, trim) }
      } else if (draw) S.box(cx, y - thick, cz, w, thick, d, p)
      if (rail) for (const k in rail) {
        const along = k === 'n' || k === 's', a = along ? x0 : z0, e = along ? x1 : z1, c = k === 'n' ? z0 + .05 : k === 's' ? z1 - .05 : k === 'w' ? x0 + .05 : x1 - .05
        let from = a
        const cut = Array.isArray(rail[k]) ? [...rail[k]] : []
        for (const o of openings) if (Math.abs(o.y - y - oy) < .3) { const [lx, lz] = local(o.x, o.z), u = along ? lx : lz, off = along ? lz : lx; if (Math.abs(off - c) < .35 && u > a && u < e) cut.push([u - o.w / 2, u + o.w / 2]) }
        for (const [g0, g1] of [...cut.sort((m, n) => m[0] - n[0]), [e, e]]) {
          if (g0 - from > .2) if (along) S.rail(from, c, g0, c, y); else S.rail(c, from, c, g0, y)
          from = Math.max(from, g1)
        }
      }
      return S
    },
    // a railing: a yellow top rail, a knee rail and a kick plate on posts
    rail(x0, z0, x1, z1, y0, y1 = y0) {
      const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.8)), c = PAINT.rail
      S.bar(x0, y0 + 1.08, z0, x1, y1 + 1.08, z1, .05, c); S.bar(x0, y0 + .56, z0, x1, y1 + .56, z1, .035, c, { fine: true }); S.bar(x0, y0 + .07, z0, x1, y1 + .07, z1, .02, c, { h: .13, fine: true })
      for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; S.bar(x, y, z, x, y + 1.08, z, .045, c, { fine: true }) }
      return S.bars(x0, z0, x1, z1, y0, y1)
    },
    // a round gallery from r0 to r1; gaps: angles its railing is open round
    gallery(x, z, r0, r1, y, { seg = 18, gaps = [], see = true, rail = true, name = '', cone = 0, draw = true } = {}) {
      decks.push({ x: X(x, z), z: Z(x, z), r0, r1, y: y + oy + up(X(x, z), Z(x, z)), thick: .12, name, cone })
      if (!draw) return S
      for (const o of openings) if (Math.abs(o.y - y - oy) < .3) { const [lx, lz] = local(o.x, o.z); if (Math.abs(Math.hypot(lx - x, lz - z) - r1) < .5) gaps = [...gaps, Math.atan2(lz - z, lx - x)] }
      const b = see ? ch.grate : ch.main, c = P(PAINT.grate), v = (a, r, n) => { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; return b.v(X(px, pz), y + oy + (n > 0 ? 0 : -.05), Z(px, pz), 0, n, 0, c) }
      for (let k = 0; k < seg; k++) { const a = k / seg * TAU, e = (k + 1) / seg * TAU; b.q(v(e, r0, 1), v(e, r1, 1), v(a, r1, 1), v(a, r0, 1)); b.q(v(a, r0, -1), v(a, r1, -1), v(e, r1, -1), v(e, r0, -1)) }
      S.ring(x, y - .1, z, r1, .1, trim, { seg })
      for (let k = 0; k < Math.max(4, seg / 3 | 0); k++) { const a = (k + .5) / Math.max(4, seg / 3 | 0) * TAU, u = Math.cos(a), w = Math.sin(a); S.bar(x + u * r0, y - 1.1, z + w * r0, x + u * r1, y - .1, z + w * r1, .08, trim, { fine: true }) }
      if (rail) {
        // (the railing in pieces between the gaps)
        const R = r1 - .05, half = .6 / R, cuts = gaps.map(g => ((g % TAU) + TAU) % TAU).sort((m, n) => m - n)
        const runs = cuts.length ? cuts.map((g, i) => [g + half, (cuts[i + 1] ?? cuts[0] + TAU) - half]) : [[0, TAU]]
        for (const [a, e] of runs) {
          const n = Math.max(2, Math.round((e - a) / TAU * seg))
          for (let k = 0; k < n; k++) { const f = a + (e - a) * k / n, t = a + (e - a) * (k + 1) / n; S.rail2(x + Math.cos(f) * R, z + Math.sin(f) * R, x + Math.cos(t) * R, z + Math.sin(t) * R, y) }
          S.bar(x + Math.cos(e) * R, y, z + Math.sin(e) * R, x + Math.cos(e) * R, y + 1.08, z + Math.sin(e) * R, .045, PAINT.rail, { fine: true })
        }
      }
      return S
    },
    rail2(x0, z0, x1, z1, y) {
      const c = PAINT.rail
      S.bar(x0, y + 1.08, z0, x1, y + 1.08, z1, .05, c); S.bar(x0, y + .56, z0, x1, y + .56, z1, .035, c, { fine: true }); S.bar(x0, y, z0, x0, y + 1.08, z0, .045, c, { fine: true })
      return S.bars(x0, z0, x1, z1, y, y)
    },
    // what the railing is to somebody who jumps: over it or not at all. a, b: the height of its foot at either end; h: how high it is, where that is more than a railing
    bars(x0, z0, x1, z1, y0, y1, h = 0) {
      const ax = X(x0, z0), az = Z(x0, z0), bx = X(x1, z1), bz = Z(x1, z1)
      rails.push({ ax, az, bx, bz, a: y0 + oy + up(ax, az), b: y1 + oy + up(bx, bz), h })
      return S
    },
    // a flight of open steps, its middle line from (x0, z0) at y0 to (x1, z1) at y1, w wide; along x or z. draw false: only what one walks on (oilstairs.js); sides: the beams along them
    stairs(x0, z0, x1, z1, y0, y1, w, { rails = 3, p = PAINT.steel, open = true, draw = true, sides = true } = {}) {
      const ax = X(x0, z0), az = Z(x0, z0), bx = X(x1, z1), bz = Z(x1, z1)
      ramps.push({ x0: ax, z0: az, x1: bx, z1: bz, w, y0: y0 + oy + up(ax, az), y1: y1 + oy + up(bx, bz) })
      if (!draw) return S
      const l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l, nx = -dz, nz = dx, n = Math.max(2, Math.round(Math.abs(y1 - y0) / .19)), W = w / 2, run = l / n
      for (let k = 0; k < n; k++) { const t = (k + .5) / n, y = y0 + (y1 - y0) * (k + 1) / n - (k === n - 1 ? 2 * SUNK : 0), cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t, h = open ? .04 : (y1 - y0) / n + .02; S.box(cx, y - h, cz, dx ? run + .02 : w, h, dx ? w : run + .02, p, { fine: open }) }
      for (const s of [-1, 1]) {
        if (sides) S.bar(x0 + nx * W * s, y0 - .02, z0 + nz * W * s, x1 + nx * W * s, y1 - .02, z1 + nz * W * s, .05, p, { h: .26 })
        if (rails & (s < 0 ? 1 : 2)) S.rail(x0 + nx * W * s, z0 + nz * W * s, x1 + nx * W * s, z1 + nz * W * s, y0, y1)
      }
      return S
    },
    // steps winding round a tank: from angle a0, turning by `turn`, between r0 and r1
    winding(x, z, r0, r1, a0, turn, y0, y1) {
      // (the angle as the world has it: a quarter turn of the piece turns it too)
      helixes.push({ x: X(x, z), z: Z(x, z), r0, r1, a0: a0 - q * Math.PI / 2, turn, y0: y0 + oy + up(X(x, z), Z(x, z)), y1: y1 + oy + up(X(x, z), Z(x, z)) })
      const n = Math.round((y1 - y0) / .2), c = PAINT.steel, at = (a, r) => [x + Math.cos(a) * r, z + Math.sin(a) * r]
      for (let k = 0; k < n; k++) { const a = a0 + turn * (k + .5) / n, y = y0 + (y1 - y0) * (k + 1) / n, i = at(a, r0), o = at(a, r1); S.bar(i[0], y - .02, i[1], o[0], y - .02, o[1], Math.abs(turn) * r1 / n * 1.05, c, { h: .04, fine: true }) }
      const m = Math.max(6, Math.ceil(Math.abs(turn) * 5))
      for (let k = 0; k < m; k++) {
        const a = a0 + turn * k / m, e = a0 + turn * (k + 1) / m, ya = y0 + (y1 - y0) * k / m, ye = y0 + (y1 - y0) * (k + 1) / m
        const o = at(a, r1), f = at(e, r1), i = at(a, r0)
        S.bar(o[0], ya, o[1], f[0], ye, f[1], .05, c, { h: .24 }); S.rail(o[0], o[1], f[0], f[1], ya, ye); S.bar(i[0], ya - .5, i[1], o[0], ya - .02, o[1], .06, c, { fine: true })
      }
      return S
    },
    // a ladder up from y0 to y1. (x, z): where the climber's body is; (fx, fz): the way they face (a unit vector towards
    // the rungs, .42 away); off: where they step off at the top (as far ahead). cage: a safety cage round them (cageBars)
    ladder(x, z, fx, fz, y0, y1, { off = 1.15, cage = true } = {}) {
      const rx = x + fx * .42, rz = z + fz * .42, sx = -fz * .24, sz = fx * .24, c = PAINT.rail
      for (const s of [-1, 1]) S.bar(rx + sx * s, y0, rz + sz * s, rx + sx * s, y1 + 1.1, rz + sz * s, .055, c)
      for (let y = y0 + .3; y < y1 + .02; y += .3) S.bar(rx - sx, y, rz - sz, rx + sx, y, rz + sz, .032, c, { fine: true })
      if (cage && y1 - y0 > 5) for (const [a, e, thick, h] of cageBars(y0, y1)) S.bar(rx - fx * a[0] + sx / .24 * a[2], a[1], rz - fz * a[0] + sz / .24 * a[2], rx - fx * e[0] + sx / .24 * e[2], e[1], rz - fz * e[0] + sz / .24 * e[2], thick, c, { fine: true, h })
      const h = oy + up(X(x, z), Z(x, z))
      ladders.push({ x: X(x, z), z: Z(x, z), fx: DX(fx, fz), fz: DZ(fx, fz), y0: y0 + h, y1: y1 + h, tx: X(x + fx * off, z + fz * off), tz: Z(x + fx * off, z + fz * off) })
      return S
    },

    // ----- light, steam and the rest -----
    // a lamp: kind 'sodium' (orange), 'warm' (yellow), 'red' (warning), 'green' (only a ship's side light); no white ones; k: how strong; body: its fitting.
    // Whatever shows hangs from something: see: false only lights what is round it, a sign for one, with no ball of light in the air
    lamp(x, y, z, kind = 'sodium', k = 1, { body = true, dark = false, see = true } = {}) {
      if (old && !dark) return S
      lamps.push({ x: X(x, z), y: y + oy + up(X(x, z), Z(x, z)), z: Z(x, z), kind, k, ...(see ? {} : { unseen: true }) })
      if (body && see && kind !== 'red') { S.cyl(x, y + .06, z, .24, .09, PAINT.dark, { r1: .1, seg: 8, fine: true }); S.part('lamp', x, y, z) }
      return S
    },
    steam(x, y, z, k = 1, { rise = 2.4, size = 1.5, tint = 0 } = {}) { if (!old) steams.push({ x: X(x, z), y: y + oy + up(X(x, z), Z(x, z)), z: Z(x, z), k, rise, size, tint }); return S },
    sign(text, x, y, z, w, h, a = 0, style = {}) { signs.push({ text, x: X(x, z), y: y + oy + up(X(x, z), Z(x, z)), z: Z(x, z), w, h, a: a + q * Math.PI / 2, ...style }); return S },
    // something to do there: { id, label, r }
    spot(id, x, y, z, label, r = 1.5, more = {}) { spots.push({ id, x: X(x, z), y: y + oy + up(X(x, z), Z(x, z)), z: Z(x, z), label, r, ...more }); return S },
    // a pane of glass, its corners in order; a screen or a painted panel w by h (round: more { round: true }), its middle at (x, y, z), turned a and leaning back by lean
    glass(...pts) { panes.push(pts.map(([x, y, z]) => [X(x, z), y + oy + up(X(x, z), Z(x, z)), Z(x, z)])); return S },
    screen(kind, x, y, z, w, h, a = 0, lean = 0, more = {}) { screens.push({ ...more,  kind, x: X(x, z), y: y + oy + up(X(x, z), Z(x, z)), z: Z(x, z), w, h, a: a + q * Math.PI / 2, lean }); return S },
    person(x, y, z, a, pose = 'stand') { people.push({ x: X(x, z), y: y + oy + up(X(x, z), Z(x, z)), z: Z(x, z), a: a + q * Math.PI / 2, pose }); return S },
    fan(x, y, z, r) { fans.push({ x: X(x, z), y: y + oy + up(X(x, z), Z(x, z)), z: Z(x, z), r, still: !!old }); return S },
    fire(x, y, z, s) { flames.push({ x: X(x, z), y: y + oy + up(X(x, z), Z(x, z)), z: Z(x, z), s }); return S },
    plant(kind, x, y, z, s = 1, more = {}) { plants.push({ kind, x: X(x, z), y: y + oy + up(X(x, z), Z(x, z)), z: Z(x, z), s, ...more }); return S },
  }
  return S
}
