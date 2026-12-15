// Geometry kit for the high-detail set: a Builder collects triangles per material (position, normal, uv, colour), so a
// whole street of houses ends up as one mesh per material. UVs are planar and in map units, so every texture keeps one
// density on every surface (palette.js TEXEL). Nothing here touches the DOM; three.js is only used for BufferGeometry.
import * as THREE from 'three/webgpu'

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3()
const _c = new THREE.Color()

export class Builder {
  constructor() { this.by = new Map() }
  slot(mat) {
    let s = this.by.get(mat)
    if (!s) this.by.set(mat, s = { pos: [], nrm: [], uv: [], col: [] })
    return s
  }
  get triangles() { let n = 0; for (const s of this.by.values()) n += s.pos.length / 9; return n }

  // a triangle a, b, c (counter-clockwise seen from outside); uv: three [u, v] pairs, else planar from a
  tri(mat, a, b, c, color = 0xffffff, uv = null) {
    const s = this.slot(mat)
    _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    _n.crossVectors(_a, _b)
    if (_n.lengthSq() < 1e-14) return this
    _n.normalize()
    _c.set(color)
    for (const p of [a, b, c]) { s.pos.push(p[0], p[1], p[2]); s.nrm.push(_n.x, _n.y, _n.z); s.col.push(_c.r, _c.g, _c.b) }
    if (uv) for (const t of uv) s.uv.push(t[0], t[1])
    else {
      // planar: u along the longest edge, v across it, in map units (wrapped by the texture)
      const e = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]))
      const k = e.indexOf(Math.max(...e)), P = [a, b, c], p0 = P[k], p1 = P[(k + 1) % 3]
      _a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize()
      _b.crossVectors(_n, _a)
      for (const p of P) s.uv.push((p[0] - p0[0]) * _a.x + (p[1] - p0[1]) * _a.y + (p[2] - p0[2]) * _a.z, (p[0] - p0[0]) * _b.x + (p[1] - p0[1]) * _b.y + (p[2] - p0[2]) * _b.z)
    }
    return this
  }

  // a quad a, b, c, d (counter-clockwise from outside). uv: 'plane' (default: u along a→b, v along a→d, in units,
  // scaled by `scale` and moved by `at`), or [[u,v] × 4]
  quad(mat, a, b, c, d, color = 0xffffff, { scale = 1, at = [0, 0], uv = null } = {}) {
    let t
    if (uv) t = uv
    else {
      const u = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * scale, v = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) * scale
      t = [[at[0], at[1]], [at[0] + u, at[1]], [at[0] + u, at[1] + v], [at[0], at[1] + v]]
    }
    this.tri(mat, a, b, c, color, [t[0], t[1], t[2]])
    return this.tri(mat, a, c, d, color, [t[0], t[2], t[3]])
  }

  // an axis-aligned box w × h × d, centred on x and z with its base at y; ry turns it about its own centre's vertical
  // axis through (cx, cz). `mats`: one material or { side, top, bottom }. Faces: +x, -x, +y, -y, +z, -z
  box(mats, color, w, h, d, x = 0, y = 0, z = 0, { ry = 0, scale = 1, skip = '', rx = 0, rz = 0 } = {}) {
    const m = mats?.top !== undefined ? mats : { side: mats, top: mats, bottom: mats }
    const hw = w / 2, hd = d / 2, c = Math.cos(ry), s = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz)
    const P = (px, py, pz) => {
      // (tilted about x, then z, about the box's own centre; then turned about y)
      let ly = py - h / 2, lz = pz
      const y1 = ly * cx - lz * sx, z1 = ly * sx + lz * cx
      const x2 = px * cz - y1 * sz, y2 = px * sz + y1 * cz
      return [x + x2 * c + z1 * s, y + h / 2 + y2, z - x2 * s + z1 * c]
    }
    const f = (key, mat, a, b2, c2, d2) => { if (!skip.includes(key)) this.quad(mat, P(...a), P(...b2), P(...c2), P(...d2), color, { scale }) }
    f('x', m.side, [hw, 0, hd], [hw, 0, -hd], [hw, h, -hd], [hw, h, hd])
    f('X', m.side, [-hw, 0, -hd], [-hw, 0, hd], [-hw, h, hd], [-hw, h, -hd])
    f('y', m.top, [-hw, h, hd], [hw, h, hd], [hw, h, -hd], [-hw, h, -hd])
    f('Y', m.bottom, [-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd])
    f('z', m.side, [-hw, 0, hd], [hw, 0, hd], [hw, h, hd], [-hw, h, hd])
    f('Z', m.side, [hw, 0, -hd], [-hw, 0, -hd], [-hw, h, -hd], [hw, h, -hd])
    return this
  }

  // any BufferGeometry (position, normal, uv optional) moved by a matrix, in one colour
  geometry(mat, geo, color, matrix) {
    const s = this.slot(mat), g = geo.index ? geo.toNonIndexed() : geo
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, nm = new THREE.Matrix3().getNormalMatrix(matrix)
    _c.set(color)
    for (let i = 0; i < P.count; i++) {
      _a.fromBufferAttribute(P, i).applyMatrix4(matrix); s.pos.push(_a.x, _a.y, _a.z)
      if (N) _b.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); else _b.set(0, 1, 0)
      s.nrm.push(_b.x, _b.y, _b.z)
      s.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0)
      s.col.push(_c.r, _c.g, _c.b)
    }
    return this
  }

  // everything added to another builder, moved by a matrix (a house's parts into the street's meshes)
  into(other, matrix) {
    const nm = new THREE.Matrix3().getNormalMatrix(matrix)
    for (const [mat, s] of this.by) {
      const o = other.slot(mat)
      for (let i = 0; i < s.pos.length; i += 3) {
        _a.set(s.pos[i], s.pos[i + 1], s.pos[i + 2]).applyMatrix4(matrix); o.pos.push(_a.x, _a.y, _a.z)
        _b.set(s.nrm[i], s.nrm[i + 1], s.nrm[i + 2]).applyMatrix3(nm).normalize(); o.nrm.push(_b.x, _b.y, _b.z)
      }
      for (const v of s.uv) o.uv.push(v)
      for (const v of s.col) o.col.push(v)
    }
    return other
  }

  // one geometry per material: Map(material → BufferGeometry)
  geometries() {
    const out = new Map()
    for (const [mat, s] of this.by) {
      if (!s.pos.length) continue
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nrm, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2))
      g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3))
      g.computeBoundingBox(); g.computeBoundingSphere()
      out.set(mat, g)
    }
    return out
  }
  // meshes (one per material) in a group
  group(name = 'hd', { shadow = true, receive = true } = {}) {
    const g = new THREE.Group(); g.name = name
    for (const [mat, geo] of this.geometries()) {
      const m = new THREE.Mesh(geo, mat)
      m.castShadow = shadow && !mat.userData?.noShadow; m.receiveShadow = receive
      m.name = `${name}:${mat.name || ''}`
      g.add(m)
    }
    return g
  }
}

// ---------- a wall's frame ----------
// A face { x, z, ry, len }: the middle of a wall on the ground plan, ry its heading outward (0: out along +z, the
// front; the same frame as the old homes' faces), len its length. at(f, u, v, w): u along the wall, v up, w out of it.
export function at(f, u, v, w = 0) {
  const c = Math.cos(f.ry), s = Math.sin(f.ry)
  return [f.x + u * c + w * s, v, f.z - u * s + w * c]
}
// the four faces of a w × d wing about (x, z)
export const facesOf = (w, d, x = 0, z = 0) => ({
  front: { x, z: z + d / 2, ry: 0, len: w }, back: { x, z: z - d / 2, ry: Math.PI, len: w },
  right: { x: x + w / 2, z, ry: Math.PI / 2, len: d }, left: { x: x - w / 2, z, ry: -Math.PI / 2, len: d },
})
// an upright rectangle on a face, from u0 to u1 and v0 to v1, w out of it; flip turns it round (to face inward)
export function rect(b, mat, f, u0, u1, v0, v1, w, color, opts = {}) {
  const q = [at(f, u0, v0, w), at(f, u1, v0, w), at(f, u1, v1, w), at(f, u0, v1, w)]
  return b.quad(mat, ...(opts.flip ? [q[1], q[0], q[3], q[2]] : q), color, { scale: opts.scale ?? 1, at: opts.at ?? [u0 * (opts.scale ?? 1), v0 * (opts.scale ?? 1)], uv: opts.uv })
}
// a solid bar standing out of a face: u0..u1 along it, v0..v1 up, from w0 to w1 out of it
export function bar(b, mat, color, f, u0, u1, v0, v1, w0, w1) {
  const um = (u0 + u1) / 2, c = Math.cos(f.ry), s = Math.sin(f.ry), wm = (w0 + w1) / 2
  return b.box(mat, color, u1 - u0, v1 - v0, w1 - w0, f.x + um * c + wm * s, v0, f.z - um * s + wm * c, { ry: f.ry })
}

// A wall of a face from v0 to v1 with rectangular holes (openings: [{ u0, u1, v0, v1 }], in u along the wall measured
// from its middle): the solid pieces are drawn as quads, each its own rectangle of the grid the holes cut it into.
// `top` (default v1) lets a gable-end wall be drawn by the caller above this height.
export function wallWithHoles(b, mat, color, f, v0, v1, holes, { scale = 1 } = {}) {
  const us = [...new Set([-f.len / 2, f.len / 2, ...holes.flatMap(h => [h.u0, h.u1])])].sort((p, q) => p - q)
  const vs = [...new Set([v0, v1, ...holes.flatMap(h => [h.v0, h.v1])])].filter(v => v >= v0 - 1e-6 && v <= v1 + 1e-6).sort((p, q) => p - q)
  for (let j = 0; j < vs.length - 1; j++) {
    // runs of u where this band is solid, merged so no wall is cut in needless pieces
    let runStart = null
    const solid = u => !holes.some(h => u > h.u0 + 1e-6 && u < h.u1 - 1e-6 && (vs[j] + vs[j + 1]) / 2 > h.v0 && (vs[j] + vs[j + 1]) / 2 < h.v1)
    for (let i = 0; i < us.length - 1; i++) {
      const ok = solid((us[i] + us[i + 1]) / 2)
      if (ok && runStart === null) runStart = us[i]
      if ((!ok || i === us.length - 2) && runStart !== null) {
        const end = ok ? us[i + 1] : us[i]
        if (end - runStart > 1e-5 && vs[j + 1] - vs[j] > 1e-5) rect(b, mat, f, runStart, end, vs[j], vs[j + 1], 0, color, { scale, at: [(runStart + f.len / 2) * scale, vs[j] * scale] })
        runStart = null
      }
    }
  }
}

// A convex polygon on a face, given in the face's (u, v) (u along the wall from its middle, v up), with rectangular holes
// cut out of it (a gable end with its attic windows): horizontal bands between every height where the outline or a hole
// changes, each band cut at the holes, drawn as quads (or triangles at an apex). Like wallWithHoles, but not a rectangle.
export function polyWithHoles(b, mat, color, f, poly, holes, { scale = 1 } = {}) {
  const widthAt = v => {
    let lo = Infinity, hi = -Infinity
    for (let i = 0; i < poly.length; i++) {
      const [u0, v0] = poly[i], [u1, v1] = poly[(i + 1) % poly.length]
      if ((v0 <= v + 1e-9 && v <= v1 + 1e-9) || (v1 <= v + 1e-9 && v <= v0 + 1e-9)) {
        if (Math.abs(v1 - v0) < 1e-9) { lo = Math.min(lo, u0, u1); hi = Math.max(hi, u0, u1) } else { const u = u0 + (u1 - u0) * ((v - v0) / (v1 - v0)); lo = Math.min(lo, u); hi = Math.max(hi, u) }
      }
    }
    return [lo, hi]
  }
  const vmin = Math.min(...poly.map(p => p[1])), vmax = Math.max(...poly.map(p => p[1]))
  const vs = [...new Set([...poly.map(p => p[1]), ...holes.flatMap(h => [h.v0, h.v1])])].filter(v => v >= vmin - 1e-9 && v <= vmax + 1e-9).sort((p, q) => p - q)
  for (let j = 0; j < vs.length - 1; j++) {
    const va = vs[j], vb = vs[j + 1], vm = (va + vb) / 2
    if (vb - va < 1e-6) continue
    const [Lm, Rm] = widthAt(vm)
    if (!(Rm > Lm)) continue
    const hs = holes.filter(h => h.v0 < vm && h.v1 > vm).sort((p, q) => p.u0 - q.u0), parts = []
    let cur = 'L'
    for (const h of hs) { if (h.u0 > Lm + 1e-6 && (cur === 'L' || h.u0 > cur + 1e-6)) parts.push([cur, h.u0]); cur = typeof cur === 'number' ? Math.max(cur, h.u1) : h.u1 }
    parts.push([cur, 'R'])
    const edge = (x, v) => { const [L, R] = widthAt(v); return x === 'L' ? L : x === 'R' ? R : Math.min(R, Math.max(L, x)) }
    for (const [lo, hi] of parts) {
      if (typeof lo === 'number' && typeof hi === 'number' && hi - lo < 1e-6) continue
      if (typeof lo === 'number' && lo >= Rm - 1e-6) continue
      const P = [[edge(lo, va), va], [edge(hi, va), va], [edge(hi, vb), vb], [edge(lo, vb), vb]]
      b.quad(mat, ...P.map(([u, v]) => at(f, u, v, 0)), color, { uv: P.map(([u, v]) => [(u + 50) * scale, v * scale]) })
    }
  }
}
