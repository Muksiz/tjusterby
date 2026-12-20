// The surface of a road segment (roadmesh.js drawSeg) for the types it covers (SURFACED): the carriageway as seven
// columns of vertices swept along the segment's samples, so the vertex colours can paint the worn edges, the wheel
// tracks and an odd patch of repair over one tileable asphalt texture (asphalt.js), and beside it a gravel shoulder and
// a verge that follows the ground. The carriageway lies flat between the segment's own edge rows (the junction's rows at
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
const SHOULDER = 0xa89c86, VERGE = 0x6f7a4a
const SHOULDER_W = .5, VERGE_NEAR = .5, VERGE_FAR = 1.6    // widths: the gravel, then the verge's two steps out
const BRIDGE_UP = .6              // a verge lies down when the deck is this much over the ground (gone by + .8)
const TOLERANCE = .05            // how far (units) the thinned surface may stray from what every sample would draw
const TAPER = 3                   // the shoulder and verge draw in over this much at an end that meets a junction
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
  return { n, m, P, C, u: columns.map(c => c.u) }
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
    out.pos.push(P[j], P[j + 1], P[j + 2]); out.col.push(C[j], C[j + 1], C[j + 2]); out.uv.push(P[j] * UV, P[j + 2] * UV)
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
  g.setIndex(out.idx)
  g.computeVertexNormals()
  return g
}

// S: the segment's samples ({ x, y, z, s, row: [left, right] }, as roadgeom.js segShape gives them), type, and
//   ground(x, z): the ground's height
//   taper: [a, b]: whether the start and the end meet a junction (the shoulder and verge draw in, so they do not lie
//     over the junction's own asphalt)
//   open: { [-1]: [[s0, s1], ...], 1: [...] }: where an edge (left -1, right 1) opens onto a junction's asphalt beside it
//     (roadmesh.js: the node's gaps): no shoulder or verge there, drawn in over TAPER either side
//   thinned: leave out the samples the surface does not need (false: a row of vertices on every sample, for tests)
// → { road, edge }: the carriageway's and the shoulders' and verges' geometry (edge: null where there are none)
export function roadSurface(S, type, { ground, taper = [true, true], open = null, thinned = true, tolerance = TOLERANCE } = {}) {
  const road = { pos: [], col: [], uv: [], idx: [] }, edge = { pos: [], col: [], uv: [], idx: [] }
  const len = S[S.length - 1].s, dark = type === 'motorvag' ? MOTORWAY : 1
  // a patch of repair: three samples in thirty-seven, as the old country roads have
  const worn = i => i % 37 < 3 ? PATCH : 1
  const width = i => Math.hypot(S[i].row[1][0] - S[i].row[0][0], S[i].row[1][2] - S[i].row[0][2])
  const across = k => i => {
    const [l, r] = S[i].row, f = ACROSS[k]
    return [lerp(l[0], r[0], f), lerp(l[1], r[1], f), lerp(l[2], r[2], f)]
  }
  const w0 = width(S.length >> 1)    // (the texture's across runs by the width in the middle, so it does not shift along the road)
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
    u: (f - .5) * w0,
  }))

  // beside it: from each edge row outwards, the unit vector away from the middle and how far the ground is under it
  const side = (sg, i) => {
    const [l, r] = S[i].row, e = sg < 0 ? l : r, o = sg < 0 ? r : l
    const dx = e[0] - o[0], dz = e[2] - o[2], w = Math.hypot(dx, dz) || 1
    return { e, dx: dx / w, dz: dz / w }
  }
  // how much of the shoulder and verge there is at a sample: none on a bridge, drawn in at a junction
  const shares = new Float32Array(S.length).fill(-1)
  const share = i => {
    if (shares[i] >= 0) return shares[i]
    const p = S[i], up = p.y - ground(p.x, p.z), t = Math.min(taper[0] ? p.s : Infinity, taper[1] ? len - p.s : Infinity)
    return shares[i] = clamp01(1 - (up - BRIDGE_UP) / .8) * clamp01(t / TAPER)
  }
  // (and on a side where the edge opens onto a junction's asphalt: none in the opening, drawn in over TAPER either side)
  const opening = (sg, i) => {
    let k = 1
    for (const [a, c] of open?.[sg] ?? []) {
      const s = S[i].s, d = s < a ? a - s : s > c ? s - c : 0
      if (d / TAPER < k) k = d / TAPER
    }
    return k
  }
  const out = (sg, d, dy, tint) => ({
    at: i => {
      const { e, dx, dz } = side(sg, i), k = share(i) * opening(sg, i), x = e[0] + dx * d * k, z = e[2] + dz * d * k
      // (the verge follows the ground, a hair above it: in a cutting it climbs the bank, on an embankment it dives)
      const y = dy === null ? Math.max(ground(x, z) + .13, e[1] - .6) : e[1] + dy
      return [x, k ? y : e[1] - .012, z]
    },
    col: () => rgb(tint),
    u: sg * (w0 / 2 + d),
  })
  const edgeCol = sg => ({ at: i => { const { e } = side(sg, i); return [e[0], e[1] - .012, e[2]] }, col: () => rgb(SHOULDER), u: sg * w0 / 2 })
  const L = [out(-1, SHOULDER_W + VERGE_FAR, null, VERGE), out(-1, SHOULDER_W + VERGE_NEAR, null, VERGE), out(-1, SHOULDER_W, -.05, SHOULDER), edgeCol(-1)]
  const R = [edgeCol(1), out(1, SHOULDER_W, -.05, SHOULDER), out(1, SHOULDER_W + VERGE_NEAR, null, VERGE), out(1, SHOULDER_W + VERGE_FAR, null, VERGE)]
  // (one set of samples for all of it, so the shoulders and verges meet the carriageway row for row)
  // (the carriageway and the edges each by their own: the verge follows the ground, which would keep rows the road does not need)
  for (const [columns, out] of [[middle, road], [L, edge], [R, edge]]) {
    const set = evaluate(S, columns)
    grid(S, set, thinned ? thin(S, set, tolerance) : S.map((_, i) => i), out)
  }
  return { road: geometry(road), edge: geometry(edge) }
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
