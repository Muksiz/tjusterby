// One snow surface for the field, ploughed roads and the banks. At a junction each
// approach contributes to the same vertices, including the ones under the wheels.
import * as T from 'three'
import { ease as E } from '../film.js'
import { NIGHT } from './night745.js'

const { sin, cos } = Math
const mix = T.MathUtils.lerp

const { x0, z0, step, w, h } = NIGHT.box
const cell = 8
const key = (x, z) => Math.floor(x / cell) * 10000 + Math.floor(z / cell)
const grid = new Map()
const close = new Set()
for (const [x, , z] of NIGHT.route.pts)
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) close.add(key(x + i * cell, z + j * cell))

for (const road of NIGHT.roads) {
  const { pts, gravel } = road
  const half = road.w / 2
  for (let i = 1; i < pts.length; i++) {
    const [x, z, y] = pts[i - 1], [bx, bz, by] = pts[i]
    const dx = bx - x, dz = bz - z, len2 = dx * dx + dz * dz
    if (!len2) continue
    const seg = { road, x, z, y, dx, dz, dy: by - y, len2, half, gravel }
    const pad = half + 4
    for (let a = Math.floor((Math.min(x, bx) - pad) / cell); a <= Math.floor((Math.max(x, bx) + pad) / cell); a++)
      for (let b = Math.floor((Math.min(z, bz) - pad) / cell); b <= Math.floor((Math.max(z, bz) + pad) / cell); b++) {
        const k = a * 10000 + b
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(seg)
      }
  }
}

const snow = new T.Color(0xe9edf3), ice = new T.Color(0x9fb0c4)
const packed = new T.Color(0xd0d6e0), asphalt = new T.Color(0xd3dae6)
const mud = new T.Color(0x80583c), grey = new T.Color(0x8e97a8)
const tint = new T.Color(), paint = new T.Color()

// Grid entries are in road order. Only the closest segment of each approach counts.
function sample(x, z, base, color) {
  const segments = grid.get(key(x, z))
  if (!segments) return base
  let level = 0, weight = 0, edge = 4, ploughed = 0
  let best = Infinity, at = 0, nearest
  if (color) tint.setScalar(0)
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i]
    const dx = x - s.x, dz = z - s.z
    const u = Math.max(0, Math.min(1, (dx * s.dx + dz * s.dz) / s.len2))
    const d2 = (dx - u * s.dx) ** 2 + (dz - u * s.dz) ** 2
    if (d2 < best) {
      nearest = s
      at = u
      best = d2
    }
    if (segments[i + 1]?.road === s.road) continue
    const d = Math.sqrt(best), outside = d - s.half
    best = Infinity
    if (outside >= 3) continue
    // Round the inside of a corner, letting the bank die away across the entire mouth.
    const blend = Math.max(0, 1 - Math.abs(edge - outside) / 2.4)
    edge = Math.min(edge, outside) - 0.6 * blend * blend
    const k = 1 - E(outside, -0.5, 3)
    level += k * (nearest.y + nearest.dy * at + 0.04)
    weight += k
    if (!s.gravel) ploughed += k
    if (!color) continue
    const [ax, az] = s.road.pts[0], [bx, bz] = s.road.pts.at(-1)
    const end = Math.min(Math.hypot(x - ax, z - az), Math.hypot(x - bx, z - bz))
    const side = d + 0.08 * sin(x * 0.23 + z * 0.31) + 0.035 * sin(x * 1.1 - z * 0.7)
    const rut = s.gravel ? side - 0.78 : Math.min(Math.abs(side - 2.15), Math.abs(side - 0.65))
    const track = Math.exp(-((rut / 0.27) ** 2)) * E(end, 1, 6) * (0.86 + 0.14 * cos(x * 9 + z * 13))
    paint.copy(s.gravel ? packed : asphalt).lerp(s.gravel ? mud : grey, track * (s.gravel ? 0.8 : 0.55))
    tint.add(paint.multiplyScalar(k))
  }
  if (!weight) return base
  const y = level / weight
  if (!color) return edge <= 0 ? y : null
  color.lerp(tint.multiplyScalar(1 / weight), 1 - E(edge, -0.45, 0.55))
  const bank = ploughed / weight * E(edge, -0.1, 1) * (1 - E(edge, 1, 2.7))
  return mix(y, base, E(edge, 0.6, 3)) + bank * (0.29 + 0.04 * sin(x + z))
}

export const roadY = (x, z) => sample(x, z, null, null)

export function winterGround() {
  const cm = new Int16Array(Uint8Array.from(atob(NIGHT.heights), (c) => c.charCodeAt(0)).buffer)
  const pos = [], colors = [], uv = [], index = [], ids = new Map()
  const color = new T.Color()
  // Keep the baked 2 m grid in the distance. Near the drive, sample the tracks
  // every 20 cm. Shared edge vertices keep the lighting continuous.
  const fine = 10
  const vertex = (i, j) => {
    const id = j * w * fine + i
    if (ids.has(id)) return ids.get(id)
    const u = i / fine, v = j / fine
    const a = Math.min(w - 2, Math.floor(u)), b = Math.min(h - 2, Math.floor(v))
    const k = b * w + a
    const raw = mix(mix(cm[k], cm[k + 1], u - a), mix(cm[k + w], cm[k + w + 1], u - a), v - b) / 100
    const x = x0 + u * step, z = z0 + v * step
    color.copy(raw === 0 ? ice : snow)
    const y = sample(x, z, raw, color)
    const n = pos.length / 3
    ids.set(id, n)
    pos.push(x, y, z)
    colors.push(color.r, color.g, color.b)
    uv.push(x / 7.4, z / 12)
    return n
  }
  const stride = new Uint8Array(w * h).fill(fine)
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const x = x0 + (i + 0.5) * step, z = z0 + (j + 0.5) * step, k = key(x, z)
    if (grid.get(k)?.some((s) => (x - s.x) ** 2 + (z - s.z) ** 2 < 64))
      stride[j * w + i] = close.has(k) ? 1 : 5
  }
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const k = j * w + i, size = stride[k]
    const x = i * fine, z = j * fine
    for (let a = x; a < x + fine; a += size) for (let b = z; b < z + fine; b += size) {
      const tl = vertex(a, b), tr = vertex(a + size, b)
      const bl = vertex(a, b + size), br = vertex(a + size, b + size)
      // Split a coarse edge at every neighbouring fine vertex. This also keeps
      // the bank watertight where a road crosses a change in resolution.
      const left = a === x && i ? stride[k - 1] : size
      const right = a + size === x + fine ? stride[k + 1] : size
      const top = b === z && j ? stride[k - w] : size
      const bottom = b + size === z + fine ? stride[k + w] : size
      if (Math.min(left, right, top, bottom) >= size) {
        index.push(tl, bl, tr, tr, bl, br)
        continue
      }
      const center = vertex(a + size / 2, b + size / 2)
      let last = tl
      const edge = (v) => {
        index.push(center, last, v)
        last = v
      }
      for (let l = left; l < size; l += left) edge(vertex(a, b + l))
      edge(bl)
      for (let l = bottom; l < size; l += bottom) edge(vertex(a + l, b + size))
      edge(br)
      for (let l = right; l < size; l += right) edge(vertex(a + size, b + size - l))
      edge(tr)
      for (let l = top; l < size; l += top) edge(vertex(a + size - l, b))
      edge(tl)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
