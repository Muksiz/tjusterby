// When a car can't get on by itself: how one tells that it is stuck, and the place on the nearest road where it is stood
// again (firstperson.js). No DOM, no three.js (tests/rescue.test.js).

// The key for it (B, bärga): the nearest road, at a crawl or standing; pressed again without having got away from there (again:
// where it was put the last time), one further off
export const RECOVER = { kmh: 40, near: 6, further: 10 }
export const recoverFrom = (car, again) => again && Math.hypot(car.x - again.x, car.z - again.z) < RECOVER.near ? RECOVER.further : 0

// Stuck: gas and reverse both tried for a while, and the car got nowhere. (Only one of them is a wall ahead, which one
// backs away from; the handbrake held is a start being staged.) SPAN: getting further than this is getting on
export const STUCK = { each: 1.2, both: 3.6, span: 1.5 }
export function createStuck() {
  let x = 0, z = 0, ahead = 0, back = 0
  const reset = (at = null) => { ahead = back = 0; if (at) { x = at.x; z = at.z } }
  return {
    reset,
    // a frame: f the pedals (1 gas, -1 back), hand the handbrake. Whether it is stuck
    step(dt, car, f, hand = false) {
      if (Math.hypot(car.x - x, car.z - z) > STUCK.span) reset(car)
      if (hand) return false
      if (f > 0) ahead += dt; else if (f < 0) back += dt
      return ahead >= STUCK.each && back >= STUCK.each && ahead + back >= STUCK.both
    },
  }
}

// The place on the nearest road for a car at (x, z) heading h: { x, z, y, h }, turned along the road the way it was
// going and in the right-hand lane where there are two, or null. roads: [{ w, line: [[x, z] with y and w] }]; free(x, z, h, y): whether a
// car can stand there; min: at least so far away (from where it was stuck)
export function roadSpot(roads, x, z, h, free = () => true, min = 0) {
  const spots = [], hx = Math.cos(h), hz = -Math.sin(h)
  for (const r of roads) {
    const l = r.line
    for (let i = 0; i < l.length - 1; i++) {
      const a = l[i], b = l[i + 1]
      if (a.y == null || b.y == null) continue
      const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, w = a.w ?? r.w
      if (!l2 || !(w > 0)) continue
      const near = ((x - a[0]) * dx + (z - a[1]) * dz) / l2, add = t => {
        const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(px - x, pz - z)
        if (d >= min - 1e-6) spots.push({ d, px, pz, dx, dz, w, y: a.y + (b.y - a.y) * t })
      }
      add(Math.min(1, Math.max(0, near)))
      // (too close by there: on along it, either way, to where it is far enough)
      const off = Math.hypot(a[0] + dx * near - x, a[1] + dz * near - z)
      if (off < min) for (const e of [1, -1]) { const t = near + e * Math.sqrt((min * min - off * off) / l2); if (t >= 0 && t <= 1) add(t) }
    }
  }
  spots.sort((p, q) => p.d - q.d)
  for (const s of spots) {
    const k = (s.dx * hx + s.dz * hz < 0 ? -1 : 1) / Math.hypot(s.dx, s.dz), fx = s.dx * k, fz = s.dz * k
    const side = s.w >= 4 ? s.w / 4 : 0
    const at = { x: s.px - fz * side, z: s.pz + fx * side, y: s.y, h: Math.atan2(-fz, fx) }
    if (free(at.x, at.z, at.h, at.y)) return at
  }
  return null
}
