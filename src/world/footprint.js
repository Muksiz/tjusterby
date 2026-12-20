// local x is (cos a, -sin a), local z (the front) is (sin a, cos a): as the game draws a house
export const toWorld = (h, u, v) => { const c = Math.cos(h.a), s = Math.sin(h.a); return [h.x + u * c + v * s, h.z - u * s + v * c] }
// do two footprints come within gap of each other? (separating axes, both grown by half the gap)
export function overlaps(p, q, gap = 0) {
  const axes = h => [[Math.cos(h.a), -Math.sin(h.a)], [Math.sin(h.a), Math.cos(h.a)]]
  const A = axes(p), B = axes(q), dx = q.x - p.x, dz = q.z - p.z
  const reach = (h, H, [ax, az]) => Math.abs(H[0][0] * ax + H[0][1] * az) * (h.w + gap) / 2 + Math.abs(H[1][0] * ax + H[1][1] * az) * (h.d + gap) / 2
  for (const n of [...A, ...B]) if (Math.abs(dx * n[0] + dz * n[1]) > reach(p, A, n) + reach(q, B, n)) return false
  return true
}
