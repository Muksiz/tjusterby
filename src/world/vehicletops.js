// How high the vehicles are along their length, for whoever jumps up on them (walk.js): bonnet, windscreen, roof and boot,
// measured from the models as they are drawn, so a new or changed model needs nothing here. A model is measured the first
// time somebody on foot comes near one of its kind (vehicles.js), never at the start. No DOM (tests/carjump.test.js).
import { Matrix4, Vector3 } from 'three/webgpu'

// the slices a vehicle is measured in from end to end, and the share of its width that counts (not its mirrors)
export const SLICES = 28, BAND = .62
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _m = new Matrix4(), _inv = new Matrix4()

// Raises tops (SLICES heights from the back to the front, x from -half to half) to a geometry's own, m turning it into the vehicle's frame
function raise(tops, geo, m, half, hw) {
  const p = geo.attributes?.position, ix = geo.index, n = SLICES, band = hw * BAND
  if (!p) return
  for (let i = 0, k = ix ? ix.count : p.count; i + 2 < k; i += 3) {
    const at = (v, j) => { v.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j); if (m) v.applyMatrix4(m) }
    at(_a, 0); at(_b, 1); at(_c, 2)
    const lo = Math.min(_a.x, _b.x, _c.x), hi = Math.max(_a.x, _b.x, _c.x)
    const from = Math.max(0, Math.ceil((lo + half) / (2 * half) * n - .5)), to = Math.min(n - 1, Math.floor((hi + half) / (2 * half) * n - .5))
    for (let s = from; s <= to; s++) {
      // (where the slice cuts the triangle: a line, of which only what lies within the band counts)
      const x = ((s + .5) / n * 2 - 1) * half
      let z0 = NaN, y0 = 0, z1 = NaN, y1 = 0
      for (const [q, r] of [[_a, _b], [_b, _c], [_c, _a]]) {
        if ((q.x - x) * (r.x - x) > 0 || q.x === r.x) continue
        const u = (x - q.x) / (r.x - q.x), z = q.z + (r.z - q.z) * u, y = q.y + (r.y - q.y) * u
        if (z0 !== z0) { z0 = z; y0 = y } else if (z1 !== z1 || Math.abs(z - z0) > Math.abs(z1 - z0)) { z1 = z; y1 = y }
      }
      if (z0 !== z0) continue
      if (z1 !== z1) { z1 = z0; y1 = y0 }
      if (Math.max(z0, z1) < -band || Math.min(z0, z1) > band) continue
      const y = z => z1 === z0 ? Math.max(y0, y1) : y0 + (y1 - y0) * (z - z0) / (z1 - z0), c = z => Math.max(-band, Math.min(band, z))
      tops[s] = Math.max(tops[s], y(c(z0)), y(c(z1)))
    }
  }
}

// heights, k times as big in the world, as carride.js reads them: without what lies past either end, no hole in between
function trimmed(tops, half, k) {
  let a = 0, b = tops.length
  while (a < b && !(tops[a] > 0)) a++
  while (b > a && !(tops[b - 1] > 0)) b--
  if (a === b) return null
  const y = Array.from(tops.subarray(a, b), v => v * k), at = i => (i / tops.length * 2 - 1) * half * k
  for (let i = 1; i < y.length; i++) if (!y[i]) y[i] = y[i - 1]
  return { y, back: at(a), front: at(b) }
}

// from geometries in the vehicle's own frame (nose to +x), half its half length, hw its half width there, k: how big it is
// drawn. null if there is nothing there
export function geometryTops(geos, half, hw, k = 1) {
  const tops = new Float32Array(SLICES)
  for (const g of geos) if (g) raise(tops, g, null, half, hw)
  return trimmed(tops, half, k)
}
// from a model as it stands: what is solid and shown of it (not its beams, nor boxes there to be clicked)
export function modelTops(obj, half, hw, k = 1) {
  const tops = new Float32Array(SLICES)
  obj.updateWorldMatrix(true, true)
  _inv.copy(obj.matrixWorld).invert()
  const visit = o => {
    if (o !== obj && !o.visible) return
    if (o.isMesh && !o.isInstancedMesh && o.material.visible !== false && !o.material.transparent) raise(tops, o.geometry, _m.multiplyMatrices(_inv, o.matrixWorld), half, hw)
    for (const c of o.children) visit(c)
  }
  visit(obj)
  return trimmed(tops, half, k)
}

// The parked cars drawn under a scene (assets/vehicles/car.js carParts), as boxes for somebody on foot (walk.js env.standing):
// near(x, z, y, r, out) adds those within r. One drawn again elsewhere is found when first person gathers its surroundings again
export function parkedCars(scene, boxOf) {
  const C = 16, cells = new Map(), key = (i, j) => i * 131071 + j
  let count = 0
  scene.traverse(g => {
    const items = g.userData.parkedCars
    if (!items) return
    g.updateWorldMatrix(true, false)
    for (const it of items) {
      _a.set(it.x, it.y, it.z).applyMatrix4(g.matrixWorld)
      _b.set(Math.cos(it.ry ?? 0), 0, -Math.sin(it.ry ?? 0)).transformDirection(g.matrixWorld)
      const l = Math.hypot(_b.x, _b.z) || 1, b = { x: _a.x, y: _a.y, z: _a.z, hx: _b.x / l, hz: _b.z / l, vx: 0, vz: 0, mass: 1, kind: 'car', ref: it, group: g, ...boxOf(it) }
      const k = key(Math.floor(b.x / C), Math.floor(b.z / C)), cell = cells.get(k)
      if (cell) cell.push(b); else cells.set(k, [b])
      count++
    }
  })
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true }
  return {
    count, cells,
    near(x, z, y, r, out) {
      const m = r + 4
      for (let i = Math.floor((x - m) / C); i <= Math.floor((x + m) / C); i++) for (let j = Math.floor((z - m) / C); j <= Math.floor((z + m) / C); j++) {
        const cell = cells.get(key(i, j))
        if (cell) for (const b of cell) if (Math.abs(b.x - x) < m && Math.abs(b.z - z) < m && Math.abs(b.y - y) < 2.6 && shown(b.group)) out.push(b)
      }
      return out
    },
  }
}
