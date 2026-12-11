// The sea on the map (issue #146), as the old board's sea-going modules ask for it: no DOM, no three.js.
// The board knows how far every point is from the shore (land.js sdf: negative in the water); here that is worked out
// from the map's own water (seaSdf), and the harbour at Sköldvik is laid on this map's coast: the pier, the tanker's
// berth beside it, and its way out down the fjord (harbour), and the fishing spot in the bay east of it (fishSpot).
import { HULL } from './voyage.js'

// isWater(x, z); rect: the board. Returns sdf(x, z): how far (x, z) is from the shore, negative in the water, to within
// a cell (cell units apart, worked out once for the whole board); off the board as at its nearest edge
export function seaSdf(isWater, rect, cell = 4) {
  const w = Math.ceil((rect.x1 - rect.x0) / cell) + 1, h = Math.ceil((rect.z1 - rect.z0) / cell) + 1
  const wet = new Uint8Array(w * h)
  // (the last row and column looked up just inside the board: the water runs on to its edge)
  const X = i => Math.min(rect.x1 - .5, rect.x0 + i * cell), Z = j => Math.min(rect.z1 - .5, rect.z0 + j * cell)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) wet[j * w + i] = isWater(X(i), Z(j)) ? 1 : 0
  // the distance to the nearest cell of the other kind (a chamfer pass each way: 1 along a side, 1.414 across a corner)
  const dist = kind => {
    const d = new Float32Array(w * h).fill(1e9)
    for (let k = 0; k < w * h; k++) if (wet[k] !== kind) d[k] = 0
    const pass = (j0, j1, dj, i0, i1, di) => {
      for (let j = j0; j !== j1; j += dj) for (let i = i0; i !== i1; i += di) {
        const k = j * w + i
        if (!d[k]) continue
        let m = d[k]
        if (i - di >= 0 && i - di < w) m = Math.min(m, d[k - di] + 1)
        if (j - dj >= 0 && j - dj < h) {
          m = Math.min(m, d[k - dj * w] + 1)
          if (i - di >= 0 && i - di < w) m = Math.min(m, d[k - dj * w - di] + 1.414)
          if (i + di >= 0 && i + di < w) m = Math.min(m, d[k - dj * w + di] + 1.414)
        }
        d[k] = m
      }
    }
    pass(0, h, 1, 0, w, 1); pass(h - 1, -1, -1, w - 1, -1, -1)
    return d
  }
  const inW = dist(1), inL = dist(0)
  const S = new Float32Array(w * h)
  for (let k = 0; k < w * h; k++) S[k] = wet[k] ? -(inW[k] - .5) * cell : (inL[k] - .5) * cell
  const at = (i, j) => S[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))]
  return (x, z) => {
    const u = (x - rect.x0) / cell, v = (z - rect.z0) / cell, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j
    return (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv
  }
}

// The harbour at Sköldvik. sdf: as above; pier: where the board's pier stands, on this map (oldAt); route: the
// board's way out to sea on this map, from its third point on (voyage.js ROUTE, through oldAt). The pier is a jetty
// out from the shore nearest that, PIER long; the tanker lies alongside it, bow to the shore, and backs straight out
// along it to the route. Returns { pier: { x, z, a } (the jetty's middle, its length along a), berth: { x, z, a }
// (as voyage.js BERTH), route (voyage.js ROUTE's like) }, or null with no shore near.
export const PIER = 44
export function harbour(sdf, pier, route) {
  // the shore nearest the board's pier: the way down the slope of sdf from it, to the water's edge
  let [x, z] = pier
  for (let k = 0; k < 400 && Math.abs(sdf(x, z)) > .5; k++) {
    const d = sdf(x, z), gx = sdf(x + 1, z) - sdf(x - 1, z), gz = sdf(x, z + 1) - sdf(x, z - 1), l = Math.hypot(gx, gz) || 1
    x -= gx / l * d * .8; z -= gz / l * d * .8
  }
  if (Math.abs(sdf(x, z)) > 2) return null
  // out to sea: the way sdf falls
  const gx = sdf(x - 2, z) - sdf(x + 2, z), gz = sdf(x, z - 2) - sdf(x, z + 2), l = Math.hypot(gx, gz) || 1, ox = gx / l, oz = gz / l
  // a heading a turns local +x to (cos a, -sin a), as three.js's rotation.y does
  const out = Math.atan2(-oz, ox), along = (d, s = 0) => [x + ox * d - oz * s, z + oz * d + ox * s]
  // the ship: alongside the jetty, a little off its side, its bow 4 out from the shore
  const side = 2 + HULL.BEAM / 2 + 3, d0 = HULL.FORE + 4
  const [sx, sz] = along(d0, side)
  const berth = { x: sx, z: sz, a: out + Math.PI }
  const [px, pz] = along(PIER / 2)
  // two points straight astern so the Catmull-Rom line starts straight along the berth (no heading snap on departure
  // or docking), turning round in the wide water at the second (turn: 2)
  const p1 = along(d0 + 18, side), p2 = along(d0 + 36, side), mid = []
  if (route.length) {
    const r0 = route[0], dx = r0[0] - p2[0], dz = r0[1] - p2[1], D = Math.hypot(dx, dz) || 1
    const tx = dx / D, tz = dz / D
    // when the fjord route lies far off-axis, bridge the bend through deep water so the ship curves smoothly
    if (D > 120 && ox * tx + oz * tz < .7) {
      const deepen = (p, minD = -50) => {
        let [qx, qz] = p
        for (let i = 0; i < 20 && sdf(qx, qz) > minD; i++) {
          const dgx = sdf(qx + 2, qz) - sdf(qx - 2, qz), dgz = sdf(qx, qz + 2) - sdf(qx, qz - 2), dl = Math.hypot(dgx, dgz) || 1
          qx -= dgx / dl * 3; qz -= dgz / dl * 3
        }
        return [qx, qz]
      }
      mid.push(deepen([p2[0] + ox * 15 + tx * 45, p2[1] + oz * 15 + tz * 45]), deepen([p2[0] + tx * 135, p2[1] + tz * 135]))
    }
  }
  return { pier: { x: px, z: pz, a: out }, berth, route: [[sx, sz], p1, p2, ...mid, ...route], turn: 2 }
}

// the fishing spot (world/fishspot.js FISH_SPOT): in the water nearest `near` that is about `depth` from the shore,
// so its boats and holes stay in the water and the shore angler is within reach of it
export function fishSpot(sdf, near, depth = 24) {
  let best = null, bd = Infinity
  for (let r = 0; r <= 400; r += 4) for (let k = 0, n = Math.max(1, Math.round(r * .8)); k < n; k++) {
    const a = k / n * Math.PI * 2, x = near[0] + Math.cos(a) * r, z = near[1] + Math.sin(a) * r, d = sdf(x, z)
    if (d > -depth - 4 && d < -depth + 4 && r < bd) { bd = r; best = [x, z] }
  }
  return best
}
