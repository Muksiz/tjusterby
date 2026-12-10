// The simplified map's ground (issue #136): the height grid the import writes (public/map/simple-<board>/height.bin,
// in units, the sea bed already shaped under the water), and the ground as drawn: cut and filled to the roads that run
// over it. No DOM, no three.js.
import { lerp, clamp } from '../world/geo.js'

// the grid: { x0, z0, step, w, d } and its samples (row by row from the north-west), in units times `scale` (an
// Int16Array of hundredths with scale .01 keeps a big grid small)
export function makeGrid(h, data, scale = 1) {
  const { x0, z0, step, w, d } = h
  const at = (x, z) => {
    const fx = clamp((x - x0) / step, 0, w - 1.0001), fz = clamp((z - z0) / step, 0, d - 1.0001)
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * w + i
    return ((data[k] * (1 - u) + data[k + 1] * u) * (1 - v) + (data[k + w] * (1 - u) + data[k + w + 1] * u) * v) * scale
  }
  return { ...h, data, at }
}

// Unpack the import's height file: Int16 hundredths of a unit, each row the differences from the row above. Into
// the same hundredths (an Int16Array, for makeGrid with scale .01), or units (Float32Array) with `units`
export function unpackHeights(i16, w, d, units = true) {
  const out = units ? new Float32Array(w * d) : new Int16Array(w * d), k = units ? .01 : 1
  let prev = new Int32Array(w)
  for (let j = 0; j < d; j++) {
    for (let i = 0; i < w; i++) { const v = j ? prev[i] + i16[j * w + i] : i16[i]; prev[i] = v; out[j * w + i] = v * k }
  }
  return out
}
export function packHeights(f, w, d) {
  const q = new Int32Array(w * d), out = new Int16Array(w * d)
  for (let k = 0; k < w * d; k++) q[k] = clamp(Math.round(f[k] * 100), -32000, 32000)
  for (let k = 0; k < w * d; k++) out[k] = k < w ? q[k] : clamp(q[k] - q[k - w], -32768, 32767)
  return out
}

// The roads' beds. From the streets (roadgraph.js streets: lines of [x, z] with .y and .w), a lookup of the road near a
// point: near(x, z) -> { d: distance from the road's middle, y: its surface there, w: its width } for the nearest road
// within `reach`, or null. Points are kept in cells of C units. natural(x, z), when given: the ground before any road, so
// the pieces of a bridge's deck (more than FILL over it) are left out.
export function roadBeds(streets, reach = 12, natural = null) {
  const C = 8, cells = new Map(), key = (i, j) => i * 65536 + j
  for (const r of streets) {
    const l = r.line
    for (let i = 0; i < l.length - 1; i++) {
      const a = l[i], b = l[i + 1], piece = { a, b, w: Math.max(a.w ?? r.w, b.w ?? r.w) }
      // (a bridge's deck, higher over the natural ground than the ground is ever raised, leaves the ground under it be)
      if (natural && a.y - natural(a[0], a[1]) > FILL && b.y - natural(b[0], b[1]) > FILL) continue
      for (let cj = Math.floor((Math.min(a[1], b[1]) - reach) / C); cj <= Math.floor((Math.max(a[1], b[1]) + reach) / C); cj++)
        for (let ci = Math.floor((Math.min(a[0], b[0]) - reach) / C); ci <= Math.floor((Math.max(a[0], b[0]) + reach) / C); ci++) {
          const k = key(ci, cj)
          if (!cells.has(k)) cells.set(k, [])
          cells.get(k).push(piece)
        }
    }
  }
  return {
    near(x, z) {
      let best = null
      for (const { a, b, w } of cells.get(key(Math.floor(x / C), Math.floor(z / C))) ?? []) {
        const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, u = l2 ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1) : 0
        const d = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u)
        // (nearest by how far outside its own edge: a wide road's edge counts, not its middle)
        if (d - w / 2 > reach || (best && d - w / 2 >= best.d - best.w / 2)) continue
        best = { d, y: lerp(a.y, b.y, u), w }
      }
      return best
    },
  }
}

export const ROAD_UP = .12 // a road's surface over the ground under it
export const BANK = 2 // the ground eases back from a road's bed over 1 in BANK: as far out as the height it has to make up, twice over
export const FILL = 2.4 // the most the ground is raised under a road: higher, it stands on a bridge (roadmesh.js draws one
// where it is 1.4 over the ground)
// The ground as drawn: natural at `nat`, cut down or filled up to a road's bed near it. Under a road and 1.2 units out
// from its edge it lies ROAD_UP under the surface (raised by FILL at most); beyond it eases back to the natural ground
// no steeper than 1 in BANK.
export function groundY(nat, bed) {
  if (!bed) return nat
  const top = Math.min(bed.y - ROAD_UP, nat + FILL), dy = top - nat
  const out = Math.max(0, bed.d - bed.w / 2 - 1.2), ease = Math.abs(dy) * BANK + 2
  if (out >= ease) return nat
  const k = out / ease, t = k * k * (3 - 2 * k)
  return lerp(top, nat, t)
}
