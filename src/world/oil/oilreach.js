// Which of the refinery's floors can be walked and climbed to: a flood over the walker's own rules (oilwalk.js) from every
// stair's and ladder's foot on the ground; or, with from: [x, y, z] and area: [x0, z0, x1, z1], over all there is to walk
// on from there within the area, open ground too. For tests/oil.test.js. No DOM, no three.js.
import { BODY } from './oilwalk.js'

const STEP = .3
export function reach(env, { limit = 3e6, from = null, area = null } = {}) {
  const { site, ground } = env, seen = new Set(), q = [], p = { x: 0, z: 0 }, met = { decks: new Set(), ladders: new Set() }
  const key = (x, z, y) => (Math.round(x / STEP) + 4096) * 8192 * 256 + (Math.round(z / STEP) + 4096) * 256 + (Math.round(y * 1.6) + 40)
  const add = (x, y, z) => { const k = key(x, z, y); if (!seen.has(k)) { seen.add(k); q.push(x, y, z) } }, seed = (x, y, z) => add(x + .0137, y, z + .0071) // (never right on the seam between two floors)
  const base = (x, z) => { const g = ground(x, z); return g < -20 ? 0 : g }, foot = (x, z, y) => Math.abs(y - base(x, z)) < .7
  if (from) seed(...from)
  // (a fifth of the way up, past what counts as open ground)
  if (!from) for (const r of site.ramps) for (const [t, x, z, y] of [[.2, r.x0, r.z0, r.y0], [.8, r.x1, r.z1, r.y1]]) if (foot(x, z, y)) seed(r.x0 + (r.x1 - r.x0) * t, r.y0 + (r.y1 - r.y0) * t, r.z0 + (r.z1 - r.z0) * t)
  if (!from) for (const h of site.helixes) if (foot(h.x, h.z, h.y0)) seed(h.x + Math.cos(h.a0 + h.turn * .06) * (h.r0 + h.r1) / 2, h.y0 + (h.y1 - h.y0) * .06, h.z + Math.sin(h.a0 + h.turn * .06) * (h.r0 + h.r1) / 2)
  if (!from) for (const l of site.ladders) if (foot(l.x, l.z, l.y0)) seed(l.x, l.y0, l.z)
  // (and on to what is a step up from the open ground, which isn't looked at: from just outside its edges)
  if (!from) for (const d of site.decks) {
    const cx = d.x ?? (d.x0 + d.x1) / 2, cz = d.z ?? (d.z0 + d.z1) / 2, up = d.y - base(cx, cz)
    if (d.r1 || up < .3 || up > .75) continue
    for (let i = 0; i < 16; i++) { const s = i >> 2, t = (i % 4 + .5) / 4, x = s === 0 ? d.x0 - STEP : s === 1 ? d.x1 + STEP : d.x0 + (d.x1 - d.x0) * t, z = s === 2 ? d.z0 - STEP : s === 3 ? d.z1 + STEP : d.z0 + (d.z1 - d.z0) * t, y = env.floorAt(x, z, base(x, z) + .3); if (y === -Infinity || Math.abs(y - base(x, z)) > .4) continue; env.push(x + (s === 0 ? 2 : s === 1 ? -2 : 0) * STEP, z + (s === 2 ? 2 : s === 3 ? -2 : 0) * STEP, y, p); if (Math.abs(env.floorAt(p.x, p.z, y) - d.y) < .02) seed(p.x, d.y, p.z) }
  }
  let n = 0
  while (q.length && n++ < limit) {
    const z = q.pop(), y = q.pop(), x = q.pop(), c = env.cellAt(x, z)
    if (c) {
      for (const d of c.decks) if (!met.decks.has(d) && Math.abs(d.y - y) < (d.cone ? 1.5 : .06) && (d.r1 ? Math.hypot(x - d.x, z - d.z) <= d.r1 && Math.hypot(x - d.x, z - d.z) >= d.r0 : x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1)) met.decks.add(d)
      for (const l of c.ladders) {
        if (Math.abs(l.y0 - y) < .7 && Math.hypot(x - l.x, z - l.z) < .75) { met.ladders.add(l); add(l.tx, l.y1, l.tz) }
        if (Math.abs(l.y1 - y) < .7 && Math.hypot(x - l.tx, z - l.tz) < .75) { met.ladders.add(l); add(l.x, l.y0, l.z) }
      }
    }
    for (let i = 0; i < 4; i++) {
      const nx = x + (i === 0 ? STEP : i === 1 ? -STEP : 0), nz = z + (i === 2 ? STEP : i === 3 ? -STEP : 0)
      if (area && (nx < area[0] || nz < area[1] || nx > area[2] || nz > area[3])) continue
      env.push(nx, nz, y, p)
      if (Math.hypot(p.x - nx, p.z - nz) > STEP * .9) continue
      const h = env.floorAt(p.x, p.z, y)
      if (h === -Infinity || y - h > BODY.drop || env.railed(x, z, p.x, p.z, y)) continue
      // (the open ground needs no looking at: only what stands on it)
      if (!from && Math.abs(h - ground(p.x, p.z)) < .3 && y - base(p.x, p.z) < 1) continue
      add(p.x, h, p.z)
    }
  }
  // was (x, z) come to at y, or a step from it
  const at = (x, z, y) => { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (let k = -2; k <= 2; k++) if (seen.has(key(x + i * STEP, z + j * STEP, y + k * .6))) return true; return false }
  return { met, cells: n, at }
}
