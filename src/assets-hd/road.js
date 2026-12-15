// High-detail roads (src/assets-hd/README.md): a street's centre line, as the game has it (points with their own
// heights, roads.json through roadland.js), drawn again as a cross-section swept along it: a crowned carriageway of
// worn asphalt, its crumbling edge, a gravel shoulder and a verge that dives to the ground, and the painted lines
// (worn white edge lines and a broken yellow centre line, as the old country roads have; a double yellow for a street).
// A street ('gata') has kerbs and pavements instead of a shoulder. All the surfaces are strips of quads into a
// Builder (hdkit.js); the lines lie a hair above the surface.
import { TYPES } from '../world/roadgraph.js'
import { rng } from '../world/geo.js'

// the asphalt's tint over the greyscale texture (the old roads' #585a5c), the shoulder's gravel, a kerb's granite
export const TINT = { asphalt: 0xb4b6ba, patch: 0x9fa1a5, shoulder: 0xa89c86, verge: 0x6f7a4a, kerb: 0xbdb9b0, pave: 0xa7a49c, white: 0xe9e9e0, yellow: 0xe0b83c }
const UV = .42 // a texture tile covers 1 / UV units

// the line resampled every `step` units, smoothed by two rounds of corner cutting (the ends stay); right vectors added
export function samples(pts, step = 1) {
  let P = pts.map(p => [p[0], p[1], p[2] ?? 0])
  for (let k = 0; k < 2; k++) {
    const Q = [P[0]]
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1]
      Q.push(a.map((v, j) => v * .75 + b[j] * .25), a.map((v, j) => v * .25 + b[j] * .75))
    }
    Q.push(P[P.length - 1]); P = Q
  }
  const S = []; let s = 0
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(l / step))
    for (let k = 0; k < n; k++) { const t = k / n; S.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t, s: s + l * t }) }
    s += l
  }
  const e = P[P.length - 1]; S.push({ x: e[0], z: e[1], y: e[2], s })
  for (let i = 0; i < S.length; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1
    // (the right-hand side looking along the road: x right, z towards the viewer)
    S[i].rx = -dz / l; S[i].rz = dx / l
  }
  return S
}

// the resampled line of a road, kept (a long street is drawn in pieces, each asking for the same samples)
const cache = new WeakMap()
export function roadSamples(road) {
  let S = cache.get(road.pts)
  if (!S) cache.set(road.pts, S = samples(road.pts))
  return S
}
// a road cut into pieces of `size` samples (about that many units): [{ i0, i1, x, z }], i0..i1 the samples a piece draws
// (neighbouring pieces share their end sample, so the pieces meet exactly), (x, z) its middle
export function roadPieces(road, size = 32) {
  const S = roadSamples(road), out = []
  for (let i = 0; i < S.length - 1; i += size) { const j = Math.min(S.length - 1, i + size), m = S[(i + j) >> 1]; out.push({ i0: i, i1: j, x: m.x, z: m.z }) }
  return out
}

// runs [[from, to]] of dashes along s: on, off lengths
const dashes = (len, on, off, start = 0) => { const o = []; for (let s = start; s < len; s += on + off) o.push([s, Math.min(len, s + on)]); return o }

// the road drawn into builder b. M maps keys to materials (asphalt, stone, paint, trim); ground(x, z): the ground's height
export function buildRoad(b, road, M, ground, { type = road.type ?? 'vag', i0 = 0, i1 = Infinity } = {}) {
  const T = TYPES[type] ?? TYPES.vag, h = (road.w ?? T.w) / 2, S = roadSamples(road), len = S[S.length - 1].s, lo = Math.max(0, i0), hi = Math.min(S.length - 1, i1), r = rng(Math.round(road.pts[0][0] * 7 + road.pts[0][1]))
  const at = (p, o, dy) => [p.x + p.rx * o, p.y + dy, p.z + p.rz * o]
  // a strip between two rows (offset, dy), each given as a function of the sample; the surface faces up
  const strip = (mat, a, c, color, scale = UV, vary = null) => {
    for (let i = lo; i < hi; i++) {
      const p = S[i], q = S[i + 1], A0 = a(p), A1 = a(q), C0 = c(p), C1 = c(q), col = vary ? vary(i) : color
      const ua = A0.o * scale, uc = C0.o * scale, v0 = p.s * scale, v1 = q.s * scale
      // (from the lower offset to the higher: counter-clockwise from above)
      if (C0.o >= A0.o) b.quad(mat, at(p, A0.o, A0.dy), at(p, C0.o, C0.dy), at(q, C1.o, C1.dy), at(q, A1.o, A1.dy), col, { uv: [[ua, v0], [uc, v0], [uc, v1], [ua, v1]] })
      else b.quad(mat, at(p, C0.o, C0.dy), at(p, A0.o, A0.dy), at(q, A1.o, A1.dy), at(q, C1.o, C1.dy), col, { uv: [[uc, v0], [ua, v0], [ua, v1], [uc, v1]] })
    }
  }
  const row = (o, dy = 0) => () => ({ o, dy })
  const crown = o => .06 * (1 - (o / h) ** 2)
  const patch = () => TINT.asphalt

  if (type === 'gata') {
    // pavement, kerb, parking lane, carriageway: a street's pieces from the building line to the middle
    const pave = T.park.pave
    for (const sg of [-1, 1]) {
      const oe = sg * h, op = sg * (h - pave), g = p => ground(p.x, p.z) - p.y
      strip(M.stone, p => ({ o: oe, dy: Math.max(.16, g(p) + .02) }), () => ({ o: op - sg * .08, dy: .16 }), TINT.pave, .8)
      strip(M.stone, () => ({ o: op - sg * .08, dy: .16 }), () => ({ o: op, dy: .16 }), TINT.kerb, .8)
      // the kerb's face, down to the gutter
      for (let i = lo; i < hi; i++) { const p = S[i], q = S[i + 1]; b.quad(M.stone, at(p, op, .16), at(p, op, 0), at(q, op, 0), at(q, op, .16), TINT.kerb, { scale: .8 }); b.quad(M.stone, at(q, op, .16), at(q, op, 0), at(p, op, 0), at(p, op, .16), TINT.kerb, { scale: .8 }) }
      strip(M.asphalt, row(op, 0), () => ({ o: 0, dy: .05 }), TINT.asphalt, UV, patch)
    }
  } else {
    const shoulder = type === 'grus' ? .2 : .5
    for (const sg of [-1, 1]) {
      // the asphalt's edge, the shoulder, the verge down to the ground
      // (the verge follows the ground, a hair above it: in a cutting it climbs the bank, on an embankment it dives, and the
      // old terrain never hides it)
      const g = (p, o) => Math.max(ground(p.x + p.rx * o, p.z + p.rz * o) - p.y + .13, -.6)
      strip(M.asphalt, () => ({ o: sg * h, dy: -.012 }), () => ({ o: sg * (h + shoulder), dy: -.05 }), TINT.shoulder, UV * 1.2)
      strip(M.asphalt, () => ({ o: sg * (h + shoulder), dy: -.05 }), p => ({ o: sg * (h + shoulder + .5), dy: g(p, sg * (h + shoulder + .5)) }), TINT.verge, UV * 1.4)
      strip(M.asphalt, p => ({ o: sg * (h + shoulder + .5), dy: g(p, sg * (h + shoulder + .5)) }), p => ({ o: sg * (h + shoulder + 1.6), dy: g(p, sg * (h + shoulder + 1.6)) }), TINT.verge, UV * 1.4)
    }
    // the carriageway in four strips (edge, wheel track, middle, wheel track, edge) so the vertex colour paints the wear
    const offs = [-h, -h * .62, -h * .3, 0, h * .3, h * .62, h]
    // (a gravel road: pale packed gravel, darker wheel tracks and a rough, grassy middle; a cobbled street: grey-tan setts
    // in a coarser pattern; the rest: worn asphalt)
    const tones = type === 'grus' ? [0xb7ab95, 0x9a8f7b, 0xa79f7f, 0xa79f7f, 0x9a8f7b, 0xb7ab95]
      : type === 'sten' ? [0xb9b4aa, 0xaaa59b, 0xb3aea4, 0xb3aea4, 0xaaa59b, 0xb9b4aa]
        : [0xaeb0b4, 0xa6a8ac, 0xb4b6ba, 0xb4b6ba, 0xa6a8ac, 0xaeb0b4]
    const scale = type === 'sten' ? UV * 2.2 : type === 'grus' ? UV * 1.6 : UV, patchTone = type === 'vag' || type === 'ramp' || type === 'motorvag' ? TINT.patch : null
    for (let k = 0; k < offs.length - 1; k++) strip(M.asphalt, row(offs[k], crown(offs[k])), row(offs[k + 1], crown(offs[k + 1])), tones[k], scale, i => patchTone && i % 37 < 3 ? patchTone : tones[k])
  }

  // ---- the paint: a thin ribbon a hair above the surface, in worn runs ----
  const line = (o, wid, color, runs, dyOf = o2 => crown(o2) + .012) => {
    for (const [s0, s1] of runs) {
      const j0 = Math.max(0, S.findIndex(p => p.s >= s0)), j1 = S.findIndex(p => p.s >= s1)
      const to = Math.min(hi, j1 < 0 ? S.length - 1 : j1)
      for (let i = Math.max(lo, j0); i < to; i++) {
        const p = S[i], q = S[i + 1]
        b.quad(M.paint, at(p, o - wid / 2, dyOf(o - wid / 2)), at(p, o + wid / 2, dyOf(o + wid / 2)), at(q, o + wid / 2, dyOf(o + wid / 2)), at(q, o - wid / 2, dyOf(o - wid / 2)), color)
      }
    }
  }
  // an edge line gets small gaps where the paint has worn away
  const worn = () => { const out = []; let s = 0; while (s < len) { const l = r.range(4, 11); out.push([s, Math.min(len, s + l)]); s += l + r.range(.08, .35) } return out }
  if (type === 'vag' || type === 'ramp') {
    for (const sg of [-1, 1]) line(sg * (h - .3), .16, TINT.white, worn())
    if (type === 'vag') line(0, .16, TINT.yellow, dashes(len, 2.25, 2.25))
  } else if (type === 'motorvag') {
    for (const sg of [-1, 1]) line(sg * (h - .35), .2, TINT.white, [[0, len]])
    for (const sg of [-1, 1]) line(sg * h / 2, .16, TINT.white, dashes(len, 3, 9))
    line(0, .16, TINT.white, [[0, len]])
  } else if (type === 'gata') {
    const { pave, lane } = T.park, cw = h - pave - lane
    for (const sg of [-1, 1]) {
      line(sg * (pave + lane), .16, TINT.white, [[0, len]], () => .05 + .012)
      line(sg * (pave + lane + cw / 2), .14, TINT.white, dashes(len, 3, 3), () => .05 + .012)
      line(sg * .12, .1, TINT.yellow, [[0, len]], () => .05 + .012)
    }
  }
  return b
}
