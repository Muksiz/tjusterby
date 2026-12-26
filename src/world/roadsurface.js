// The surface of a road segment (roadmesh.js drawSeg) for the types it covers (SURFACED): the carriageway as seven
// columns of vertices swept along the segment's samples, so the vertex colours can paint the worn edges, the wheel
// tracks and an odd patch of repair over one tileable asphalt texture (asphalt.js). Its edge is a clean one, straight onto
// the ground's own colour, with nothing beside it: only a skirt straight down where it stands over the ground
// (roadmesh.js). The carriageway lies flat between the segment's own edge rows (the junction's rows at
// its ends, a merge lane's own), so the painted lines (roadmesh.js painter) and the junctions' asphalt meet it as before.
// No DOM: tests build it headless.
import * as THREE from 'three/webgpu'

// the road types drawn here (the rest, gravel, cobbles and streets with their kerbs, keep their own look)
export const SURFACED = new Set(['vag', 'ramp', 'motorvag'])

export const UV = .42             // one texture tile covers 1 / UV units
const ACROSS = [0, .19, .35, .5, .65, .81, 1]   // where the columns are across the carriageway
// the asphalt's tint over the grey texture, in each column (the edges lighter, the wheel tracks darker), the
// motorway's a little darker; a repaired patch is darker still
const TONE = [0xaeb0b4, 0xa6a8ac, 0xb4b6ba, 0xb4b6ba, 0xb4b6ba, 0xa6a8ac, 0xaeb0b4]
const PATCH = .88, MOTORWAY = .88
// a dirt road's edge fades out into the ground over this much, by the attribute soft (1 to 0: the material's opacity,
// roadmesh.js); nothing else beside a road is drawn
export const DIRT_FADE = .9
const TOLERANCE = .05            // how far (units) the thinned surface may stray from what every sample would draw
const OVERLAP = .35               // how far a dirt corner's fading edge runs on over the road's at each end (dirtEdge)
const TAPER = 3                   // the tones even out over this much either side of an opening
const BLEND = 6                   // the carriageway's tones (edges, wheel tracks, patches) even out over this much into a junction's

const _c = new THREE.Color()
const rgb = (hex, k = 1) => { _c.set(hex); return [_c.r * k, _c.g * k, _c.b * k] }
const lerp = (a, b, t) => a + (b - a) * t
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v

// A set of columns evaluated at every sample, once: columns [{ at(i) → [x, y, z], col(i) → [r, g, b], u }] left to right.
// P: the places (sample-major, a column's three after another), C: the colours.
function evaluate(S, columns) {
  const n = S.length, m = columns.length, P = new Float32Array(n * m * 3), C = new Float32Array(n * m * 3)
  for (let i = 0; i < n; i++) columns.forEach((c, k) => { P.set(c.at(i), (i * m + k) * 3); C.set(c.col(i), (i * m + k) * 3) })
  return { n, m, P, C, soft: columns.map(c => c.soft ?? 1) }
}
// The samples worth a row of vertices: the segment's samples are 1.5 apart so that its lines and rows follow the ground,
// but where everything the set is made of (the columns' places and colours) lies, within tolerance, on the straight line
// between the samples either side, those between are left out. The first and last stay.
function thin(S, { n, m, P, C }, tolerance) {
  const D = m * 3, fits = (a, c) => {
    const span = S[c].s - S[a].s || 1
    for (let i = a + 1; i < c; i++) {
      const t = (S[i].s - S[a].s) / span
      for (let d = 0; d < D; d++) {
        if (Math.abs(P[i * D + d] - (P[a * D + d] + (P[c * D + d] - P[a * D + d]) * t)) > tolerance) return false
        // (the colours count four times: a patch of repair is a step of a tenth of them)
        if (Math.abs(C[i * D + d] - (C[a * D + d] + (C[c * D + d] - C[a * D + d]) * t)) * 4 > tolerance) return false
      }
    }
    return true
  }
  const keep = [0]
  for (let a = 0; a < n - 1;) {
    let b = a + 1
    while (b + 1 < n && fits(a, b + 1)) b++
    keep.push(b); a = b
  }
  return keep
}
// the strips between a set's neighbouring columns, over the samples kept, facing up; appended to out
function grid(S, set, keep, out) {
  const { m, P, C } = set, base = out.pos.length / 3
  for (const i of keep) for (let k = 0; k < m; k++) {
    const j = (i * m + k) * 3
    // (the picture laid by the world's x and z, as a junction's and a ring's asphalt is (asphaltLook): it runs on across
    // where the road meets them, with no seam in its flecks and cracks)
    out.pos.push(P[j], P[j + 1], P[j + 2]); out.col.push(C[j], C[j + 1], C[j + 2]); out.uv.push(P[j] * UV, P[j + 2] * UV); out.soft.push(set.soft[k])
  }
  for (let r = 0; r < keep.length - 1; r++) for (let k = 0; k < m - 1; k++) {
    const a = base + r * m + k, b = a + 1, c = a + m, d = c + 1
    out.idx.push(a, b, c, b, d, c)
  }
}
const geometry = out => {
  if (!out.idx.length) return null
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2))
  if (out.soft.some(v => v !== 1)) g.setAttribute('soft', new THREE.Float32BufferAttribute(out.soft, 1))
  g.setIndex(out.idx)
  g.computeVertexNormals()
  return g
}

// S: the segment's samples ({ x, y, z, s, row: [left, right] }, as roadgeom.js segShape gives them), type, and
//   taper: [a, b]: whether the start and the end meet a junction (its tones even out to the junction's)
//   open: { [-1]: [[s0, s1], ...], 1: [...] }: where an edge (left -1, right 1) opens onto a junction's asphalt beside it
//     (roadmesh.js: the node's gaps)
//   thinned: leave out the samples the surface does not need (false: a row of vertices on every sample, for tests)
// → the carriageway's geometry
export function roadSurface(S, type, { taper = [true, true], open = null, thinned = true, tolerance = TOLERANCE } = {}) {
  const road = { pos: [], col: [], uv: [], soft: [], idx: [] }
  const len = S[S.length - 1].s, dark = type === 'motorvag' ? MOTORWAY : 1
  // a patch of repair: three samples in thirty-seven, as the old country roads have
  const worn = i => i % 37 < 3 ? PATCH : 1
  const across = k => i => {
    const [l, r] = S[i].row, f = ACROSS[k]
    return [lerp(l[0], r[0], f), lerp(l[1], r[1], f), lerp(l[2], r[2], f)]
  }
  // (towards an end that meets a junction, and beside an opening onto a junction's asphalt, the tones even out to the
  // junction's own, asphaltTone, over BLEND: no lighter or darker block where the road's surface meets its asphalt)
  const flat = rgb(TONE[3], dark)
  const evened = (k, i) => {
    const t = Math.min(taper[0] ? S[i].s : Infinity, taper[1] ? len - S[i].s : Infinity)
    let w = 1 - clamp01(t / BLEND)
    if (k < 2) w = Math.max(w, 1 - opening(-1, i)); else if (k > ACROSS.length - 3) w = Math.max(w, 1 - opening(1, i))
    return w
  }
  const middle = ACROSS.map((f, k) => ({
    at: across(k),
    col: i => { const c = rgb(TONE[k], dark * worn(i)), w = evened(k, i); return w ? c.map((v, d) => lerp(v, flat[d], w)) : c },
  }))

  // (and on a side where the edge opens onto a junction's asphalt: the carriageway's tones evened out over w either side)
  const opening = (sg, i, w = TAPER) => {
    let k = 1
    for (const [a, c] of open?.[sg] ?? []) {
      const s = S[i].s, d = s < a ? a - s : s > c ? s - c : 0
      if (d / w < k) k = d / w
    }
    return k
  }
  const set = evaluate(S, middle)
  grid(S, set, thinned ? thin(S, set, tolerance) : S.map((_, i) => i), road)
  return geometry(road)
}

// how far out from its edge a road of a type is drawn: a dirt road's fading edge
export const vergeWidth = type => type === 'grus' ? DIRT_FADE : 0

// The bank a dirt road lies on (roadmesh.js): opaque earth the colour of the ground beside it, close under the road and its
// see-through edge, humps and all, and from there down into the ground, so no gap shows under a road that stands clear of the
// ground. rows: for each sample along the road the points across it, [x, y, z] each, as the road is drawn; ground(x, z): the
// ground's height; feet: on which sides it goes down (the first point's, the last one's); under(i): true where other asphalt
// lies there, so that it must keep well below. It keeps below too where the road lies on the ground (within LOW), out of
// the way of the small roads that meet it. None on a bridge (CLEAR and more up).
// → the geometry, or null where there is nothing of it
export const CLEAR = 1.4
const LOW = .3, NEAR = .04, SUNK = .2, FOOT = .8
export function dirtBank(rows, ground, feet = [true, true], under = () => false) {
  const pos = [], idx = []
  let last = -1
  rows.forEach((row, i) => {
    const n = row.length, foot = side => {
      const p = row[side ? n - 1 : 0], q = row[side ? n - 2 : 1], l = Math.hypot(p[0] - q[0], p[2] - q[2]) || 1
      const x = p[0] + (p[0] - q[0]) / l * DIRT_FADE, z = p[2] + (p[2] - q[2]) / l * DIRT_FADE
      return [x, Math.min(p[1], ground(x, z)) - FOOT, z]
    }
    const up = Math.max(...row.map(([x, y, z]) => y - ground(x, z)))
    if (up > CLEAR) { last = -1; return }
    const d = up > LOW && !under(i) ? NEAR : SUNK, k = pos.length / 3
    const all = [...feet[0] ? [foot(0)] : [], ...row.map(([x, y, z]) => [x, y - d, z]), ...feet[1] ? [foot(1)] : []]
    for (const p of all) pos.push(...p)
    if (last >= 0) for (let c = 0; c < all.length - 1; c++) idx.push(last + c, last + c + 1, k + c, last + c + 1, k + c + 1, k + c)
    last = k
  })
  if (!idx.length) return null
  // (facing up, whichever way the rows run)
  let area = 0
  for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3]; area += (pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]) }
  if (area < 0) for (let t = 0; t < idx.length; t += 3) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  return g
}

// The fading edge round a dirt junction's corner (roadmesh.js drawNode), as a dirt road's own beside it. pts: [x, z, y]
// along the kerb; out(i): the unit vector [x, z] away from the junction there; ground(x, z): the ground's height.
// → the geometry, or null for fewer than two points
export function dirtEdge(pts, out, ground) {
  if (pts.length < 2) return null
  // (run on a little past each end, along the kerb, over the road's own edge there: the two overlap rather than
  // meet edge to edge, which left a hairline of ground between them where their directions differ a hair)
  const ext = (p, q) => { const dx = p[0] - q[0], dz = p[1] - q[1], l = Math.hypot(dx, dz) || 1; return [p[0] + dx / l * OVERLAP, p[1] + dz / l * OVERLAP, p[2]] }
  const n = pts.length, own = out
  pts = [ext(pts[0], pts[1]), ...pts, ext(pts[n - 1], pts[n - 2])]
  out = i => own(Math.min(n - 1, Math.max(0, i - 1)))
  const white = [1, 1, 1]
  const columns = [
    { at: i => { const [x, z] = pts[i], [nx, nz] = out(i), px = x + nx * DIRT_FADE, pz = z + nz * DIRT_FADE; return [px, Math.max(pts[i][2] - .1, ground(px, pz) + .04), pz] }, col: () => white, soft: 0 },
    { at: i => [pts[i][0], pts[i][2] - .012, pts[i][1]], col: () => white, soft: 1 },
  ]
  // (far to near where the edge lies left of the way the points run, else near to far: either way the strip faces up)
  const m = pts.length >> 1, a = pts[Math.max(0, m - 1)], b = pts[Math.min(pts.length - 1, m + 1)], [ox, oz] = out(m)
  if ((b[1] - a[1]) * ox - (b[0] - a[0]) * oz < 0) columns.reverse()
  const g = { pos: [], col: [], uv: [], soft: [], idx: [] }
  grid(pts, evaluate(pts, columns), pts.map((_, i) => i), g)
  return geometry(g)
}

// A junction's, a roundabout's or a turning circle's asphalt (roadmesh.js) the same as the carriageway's: the asphalt
// picture laid on it in world space at the carriageway's scale, its vertex colour the carriageway's middle (the
// motorway's a shade darker: e18), and its normals from its own slope. (dx, dz): where its local origin lies.
export function asphaltLook(geo, e18 = false, dx = 0, dz = 0) {
  const pos = geo.attributes.position, n = pos.count, uv = new Float32Array(n * 2), col = new Float32Array(n * 3)
  const [r, g, b] = rgb(TONE[3], e18 ? MOTORWAY : 1)
  for (let i = 0; i < n; i++) {
    uv[i * 2] = (pos.getX(i) + dx) * UV; uv[i * 2 + 1] = (pos.getZ(i) + dz) * UV
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b
  }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  geo.computeVertexNormals()
  return geo
}
// the carriageway's middle tone, linear rgb (the gravel's blend into a junction: roadmesh.js approach)
export const asphaltTone = (e18 = false) => rgb(TONE[3], e18 ? MOTORWAY : 1)
