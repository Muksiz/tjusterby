// The computer's map's view: { x, z, s }, the point in the middle of the window and how many px a unit is. It glides to
// where it is asked to go, so the wheel, the buttons and the keys all feel the same. No DOM (tests/story.test.js).
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
export const MAX = 7

// rect: the board; size: { w, h } of the window in px; max: the closest it comes
export function createMapCam(rect, size, max = MAX) {
  const W = rect.x1 - rect.x0, H = rect.z1 - rect.z0
  // (never so far out that the board doesn't fill the window)
  const least = () => Math.max(size.w / W, size.h / H)
  const at = { x: rect.x0 + W / 2, z: rect.z0 + H / 2, s: 0 }, to = { ...at }, v = { x: 0, z: 0 }
  const keep = c => { c.s = clamp(c.s, least(), Math.max(max, least())); const w = size.w / 2 / c.s, h = size.h / 2 / c.s; c.x = clamp(c.x, rect.x0 + w, rect.x1 - w); c.z = clamp(c.z, rect.z0 + h, rect.z1 - h); return c }
  keep(at); keep(to)
  return {
    at, to,
    toScreen: (x, z) => [(x - at.x) * at.s + size.w / 2, (z - at.z) * at.s + size.h / 2],
    toMap: (px, py) => [(px - size.w / 2) / at.s + at.x, (py - size.h / 2) / at.s + at.z],
    resize(w, h) { size.w = w; size.h = h; keep(at); keep(to) },
    // straight there, or gliding
    look(x, z, s = to.s, now = false) { Object.assign(to, { x, z, s }); keep(to); v.x = v.z = 0; if (now) Object.assign(at, to) },
    // k times closer, what is under (px, py) staying there
    zoom(k, px = size.w / 2, py = size.h / 2) {
      const x = (px - size.w / 2) / to.s + to.x, z = (py - size.h / 2) / to.s + to.z
      to.s = clamp(to.s * k, least(), Math.max(max, least()))
      to.x = x - (px - size.w / 2) / to.s; to.z = z - (py - size.h / 2) / to.s
      keep(to); v.x = v.z = 0
    },
    // dragged by so many px: it follows the hand exactly
    drag(dx, dy) { at.x -= dx / at.s; at.z -= dy / at.s; keep(at); Object.assign(to, at); v.x = v.z = 0 },
    // let go of at so many px a second: it slides on
    fling(vx, vy) { v.x = -vx / at.s; v.z = -vy / at.s },
    // a frame; whether anything moved
    step(dt) {
      if (Math.hypot(v.x, v.z) * at.s > 8) { to.x += v.x * dt; to.z += v.z * dt; keep(to); at.x = to.x; at.z = to.z; const k = Math.exp(-dt * 4.5); v.x *= k; v.z *= k; return true }
      const k = 1 - Math.exp(-dt * 14), far = Math.hypot(to.x - at.x, to.z - at.z) * at.s + Math.abs(Math.log(to.s / at.s)) * 400
      if (far < .05) { const moved = at.x !== to.x || at.z !== to.z || at.s !== to.s; Object.assign(at, to); return moved }
      // (the point the two views share stays still on the way, so a zoom to the pointer doesn't swim)
      const s = at.s * (to.s / at.s) ** k, r = Math.abs(to.s - at.s) < 1e-9 ? k : (1 / at.s - 1 / s) / (1 / at.s - 1 / to.s)
      at.x += (to.x - at.x) * r; at.z += (to.z - at.z) * r; at.s = s
      return true
    },
  }
}
