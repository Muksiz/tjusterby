// Only detached styles. The L-shaped house already has a garage, and parhus and radhus
// share the 'house' kind with single-family homes.
const detached = new Set(['frontman', 'allmoge', 'mansard', 'gambrel', 'empire'])
export const GARAGE = { w: 3.6, d: 5.4, h: 2.45 }

export function planGarages(houses, { height, roadD, railD, water, free }) {
  const garages = [], { w, d } = GARAGE
  const radius = Math.hypot(w, d) / 2 + .25
  const occupied = houses.map(h => ({ ...h, radius: Math.hypot(h.w, h.d) / 2 }))
  for (const [i, h] of houses.entries()) {
    if (h.kind !== 'house' || !detached.has(h.style) || h.w * h.d < 27) continue
    // Stable across rebuilds and independent of the order of the houses.
    if (Math.abs(Math.round(h.x * 100) + Math.round(h.z * 100)) % 3 !== 0) continue
    const c = Math.cos(h.a), s = Math.sin(h.a), y = height(h.x, h.z)
    for (const side of [1, -1]) {
      const offset = side * ((h.w + w) / 2 - .12)
      const x = h.x + offset * c, z = h.z - offset * s
      if (!free(x, z, radius) || railD(x, z) < radius + 8 || roadD(x, z) < radius + .5) continue
      if (occupied.some((o, j) => i !== j && (o.x - x) ** 2 + (o.z - z) ** 2 < (radius + o.radius) ** 2)) continue
      // Keep the sill close to grade even when the house stands on a high plinth.
      let level = true
      for (const u of [-w / 2, 0, w / 2]) for (const v of [-d / 2, 0, d / 2]) {
        const px = x + u * c + v * s, pz = z - u * s + v * c
        if (water(px, pz) || Math.abs(height(px, pz) - y) > (v > 0 ? .25 : .65)) level = false
      }
      if (!level) continue
      const garage = { ...GARAGE, x, y, z, a: h.a, wall: h.wall, roof: h.roof, radius }
      garages.push(garage)
      occupied.push(garage)
      break
    }
  }
  return garages
}
