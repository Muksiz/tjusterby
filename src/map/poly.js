// Polygon basics shared by the map import and the game (issue #89). No DOM, no three.js.
export function area2(R) {
  let a = 0
  for (let i = 0, n = R.length; i < n; i++) { const p = R[i], q = R[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1] }
  return a
}
export const ringArea = R => Math.abs(area2(R)) / 2
export function centroid(R) {
  let a = 0, x = 0, z = 0
  for (let i = 0, n = R.length; i < n; i++) {
    const p = R[i], q = R[(i + 1) % n], c = p[0] * q[1] - q[0] * p[1]
    a += c; x += (p[0] + q[0]) * c; z += (p[1] + q[1]) * c
  }
  if (Math.abs(a) < 1e-9) return [R.reduce((s, p) => s + p[0], 0) / R.length, R.reduce((s, p) => s + p[1], 0) / R.length]
  return [x / (3 * a), z / (3 * a)]
}
export function bounds(P) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  for (const [x, z] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z }
  return { x0, z0, x1, z1 }
}
export const lineLength = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l }

// even-odd point in a polygon given as rings (an outer ring and its holes, or islands inside a sea)
export function inRings(rings, x, z) {
  let c = false
  for (const R of rings) for (let i = 0, n = R.length, j = n - 1; i < n; j = i++) {
    const a = R[i], b = R[j]
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c
  }
  return c
}

