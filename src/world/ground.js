// The map's ground (issue #136): the height grid the import writes (public/map/<board>/height.bin,
// in units, the sea bed already shaped under the water), and the ground as drawn: cut and filled to the roads that run
// over it. No DOM, no three.js.
import { lerp, clamp } from './geo.js'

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
// within `reach`, or null; all(x, z) -> every road piece within `reach` (its nearest point each), for groundAt;
// heightAt(nat, x, z) -> groundAt(nat, all(x, z)) without allocating; distAt(x, z) -> distance off the nearest road's
// edge within `reach` (0 on the road, 99 beyond `reach`) without allocating. Points are kept in cells of C units.
// natural(x, z), when given: the ground before any road, so the pieces of a bridge's deck (more than FILL over it) are
// left out.
export function roadBeds(streets, reach = 12, natural = null) {
  const C = 8, cells = new Map(), key = (i, j) => i * 65536 + j
  for (const r of streets) {
    const l = r.line
    for (let i = 0; i < l.length - 1; i++) {
      const a = l[i], b = l[i + 1]
      // (a bridge's deck, higher over the natural ground than the ground is ever raised, leaves the ground under it be)
      if (natural && !r.disc && a.y - natural(a[0], a[1]) > FILL && b.y - natural(b[0], b[1]) > FILL) continue
      const ax = a[0], az = a[1], ay = a.y, bx = b[0], bz = b[1], by = b.y
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
      const w = Math.max(a.w ?? r.w, b.w ?? r.w), hw = w * .5
      const lim = reach + hw, lim2 = lim >= 0 ? (lim + 1e-9) * (lim + 1e-9) : -1
      const piece = { ax, az, ay, dx, dz, by, l2, w, hw, lim2, disc: !!r.disc }
      // (in every cell within reach of its edge: a wide piece's, a roundabout's disc, reaches further from its line)
      const R = reach + hw
      for (let cj = Math.floor((Math.min(az, bz) - R) / C); cj <= Math.floor((Math.max(az, bz) + R) / C); cj++)
        for (let ci = Math.floor((Math.min(ax, bx) - R) / C); ci <= Math.floor((Math.max(ax, bx) + R) / C); ci++) {
          const k = key(ci, cj)
          let cell = cells.get(k)
          if (!cell) { cell = []; cells.set(k, cell) }
          cell.push(piece)
        }
    }
  }
  const bedOf = (p, x, z) => {
    const px = x - p.ax, pz = z - p.az
    let u = p.l2 ? (px * p.dx + pz * p.dz) / p.l2 : 0
    if (u < 0) u = 0
    else if (u > 1) u = 1
    const ex = px - p.dx * u, ez = pz - p.dz * u
    return { d: Math.sqrt(ex * ex + ez * ez), y: lerp(p.ay, p.by, u), w: p.w }
  }
  return {
    near(x, z) {
      const list = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      if (!list) return null
      let best = null, bestEdge = Infinity
      for (let i = 0, len = list.length; i < len; i++) {
        const p = list[i], bed = bedOf(p, x, z), edge = bed.d - p.hw
        // (nearest by how far outside its own edge: a wide road's edge counts, not its middle)
        if (edge > reach || edge >= bestEdge) continue
        best = bed; bestEdge = edge
      }
      return best
    },
    all(x, z) {
      const list = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      if (!list) return []
      const out = []
      for (let i = 0, len = list.length; i < len; i++) {
        const p = list[i], bed = bedOf(p, x, z)
        if (bed.d - p.hw <= reach) out.push(bed)
      }
      return out
    },
    // zero-allocation hot path identical to groundAt(nat, all(x, z))
    heightAt(nat, x, z) {
      const list = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      if (!list) return nat
      let up = 0, down = 0, cap = Infinity, hit = false, discY = 0, discE = Infinity
      const natFill = nat + FILL
      for (let i = 0, len = list.length; i < len; i++) {
        const p = list[i]
        const px = x - p.ax, pz = z - p.az
        let u = p.l2 ? (px * p.dx + pz * p.dz) / p.l2 : 0
        if (u < 0) u = 0
        else if (u > 1) u = 1
        const ex = px - p.dx * u, ez = pz - p.dz * u
        const d2 = ex * ex + ez * ez
        if (d2 > p.lim2) continue
        const edge = Math.sqrt(d2) - p.hw
        if (edge > reach) continue
        hit = true
        const by = p.ay + (p.by - p.ay) * u
        // (a roundabout's disc or a lot's pad: level with it on it and just round it, whatever the roads tucked under its
        // ring do; further out eased back to the ground the other roads give, below)
        if (p.disc) { if (edge < discE) { discE = edge; discY = by - ROAD_UP } continue }
        const top = by - ROAD_UP < natFill ? by - ROAD_UP : natFill
        const delta = top - nat
        const out = edge - 1.2
        if (out <= 0) {
          if (delta > up) up = delta
          if (delta < down) down = delta
        } else {
          const ease = (delta < 0 ? -delta : delta) * BANK + 2
          if (out < ease) {
            const k = out / ease
            const dy = delta * (1 - k * k * (3 - 2 * k))
            if (dy > up) up = dy
            if (dy < down) down = dy
          }
        }
        // (never over the road's own bed, but under a road raised more than FILL that is the road's height, not FILL's: the
        // ground may come up to it from something else, a roundabout's disc)
        const c = by - ROAD_UP + (edge > CAP ? edge - CAP : 0)
        if (c < cap) cap = c
      }
      let res = nat + up + down
      if (res > cap) res = cap
      if (discE === Infinity) return hit ? res : nat
      const out = discE - 1.2
      if (out <= 0) return discY
      const dy = res - discY, ease = (dy < 0 ? -dy : dy) * BANK + 3
      if (out >= ease) return res
      const k = out / ease, y = discY + dy * k * k * (3 - 2 * k)
      // (never over another road's bed: the cap the other roads give)
      return y < cap ? y : cap
    },
    // zero-allocation hot path identical to: const b = near(x, z); return b ? Math.max(0, b.d - b.w / 2) : 99
    distAt(x, z) {
      const list = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      if (!list) return 99
      let best = Infinity
      for (let i = 0, len = list.length; i < len; i++) {
        const p = list[i]
        const px = x - p.ax, pz = z - p.az
        let u = p.l2 ? (px * p.dx + pz * p.dz) / p.l2 : 0
        if (u < 0) u = 0
        else if (u > 1) u = 1
        const ex = px - p.dx * u, ez = pz - p.dz * u
        const d2 = ex * ex + ez * ez
        if (d2 > p.lim2) continue
        const edge = Math.sqrt(d2) - p.hw
        if (edge > reach || edge >= best) continue
        if (edge <= 0) return 0
        best = edge
      }
      return best === Infinity ? 99 : best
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

// The ground as drawn with every road near (beds: roadBeds(…).all there). One road at a time (groundY) breaks where two
// meet or run side by side at different heights: the ground jumps from one's bed to the other's, and the slope drawn
// across the jump covers the lower road. So: the most any road raises the ground, less the most any lowers it, and never
// above any road's bed under that road (to CAP out from its edge, then rising 1 in 1). Each part runs smooth, so the
// ground does too.
export const CAP = .6
export function groundAt(nat, beds) {
  if (!beds.length) return nat
  let up = 0, down = 0, cap = Infinity
  for (const bed of beds) {
    const dy = groundY(nat, bed) - nat
    if (dy > up) up = dy
    if (dy < down) down = dy
    cap = Math.min(cap, bed.y - ROAD_UP + Math.max(0, bed.d - bed.w / 2 - CAP))
  }
  return Math.min(nat + up + down, cap)
}

// How wet each pixel of the ground picture is, 0 to 255 (wet(k): whether pixel k is a lake, river or the sea), blurred
// `passes` times 1-2-1 each way, so read between pixels (fieldAt) it runs smooth across a shore, not in steps.
export function wetness(wet, w, h, passes = 2) {
  let a = new Float32Array(w * h), b = new Float32Array(w * h)
  for (let k = 0; k < w * h; k++) a[k] = wet(k) ? 1 : 0
  for (let p = 0; p < passes; p++) {
    for (let j = 0; j < h; j++) { const r = j * w; for (let i = 0; i < w; i++) b[r + i] = (a[r + Math.max(0, i - 1)] + 2 * a[r + i] + a[r + Math.min(w - 1, i + 1)]) / 4 }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = (b[Math.max(0, j - 1) * w + i] + 2 * b[j * w + i] + b[Math.min(h - 1, j + 1) * w + i]) / 4
  }
  const out = new Uint8Array(w * h)
  for (let k = 0; k < w * h; k++) out[k] = Math.round(a[k] * 255)
  return out
}
// a field of pixels (one a unit, from (x0, z0)) read between their middles (bilinear), times scale
export function fieldAt(f, w, h, x0, z0, scale = 1) {
  return (x, z) => {
    const fx = clamp(x - x0 - .5, 0, w - 1.001), fz = clamp(z - z0 - .5, 0, h - 1.001)
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * w + i
    return ((f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + w] * (1 - u) + f[k + w + 1] * u) * v) * scale
  }
}
