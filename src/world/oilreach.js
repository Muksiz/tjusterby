// Which of the refinery's floors can be walked and climbed to: a flood over the walker's own rules (oilwalk.js) from every
// stair's and ladder's foot on the ground. For tests/oil.test.js. No DOM, no three.js.
import { BODY } from './oilwalk.js'

const STEP = .3
export function reach(env, { limit = 3e6 } = {}) {
  const { site, ground } = env, seen = new Set(), q = [], p = { x: 0, z: 0 }, met = { decks: new Set(), ladders: new Set() }
  const key = (x, z, y) => (Math.round(x / STEP) + 4096) * 8192 * 256 + (Math.round(z / STEP) + 4096) * 256 + (Math.round(y * 1.6) + 40)
  const add = (x, y, z) => { const k = key(x, z, y); if (!seen.has(k)) { seen.add(k); q.push(x, y, z) } }
  const foot = (x, z, y) => Math.abs(y - Math.max(ground(x, z), 0)) < .7
  // (a fifth of the way up, past what counts as open ground)
  for (const r of site.ramps) for (const [t, x, z, y] of [[.2, r.x0, r.z0, r.y0], [.8, r.x1, r.z1, r.y1]]) if (foot(x, z, y)) add(r.x0 + (r.x1 - r.x0) * t, r.y0 + (r.y1 - r.y0) * t, r.z0 + (r.z1 - r.z0) * t)
  for (const h of site.helixes) if (h.y0 < 1) add(h.x + Math.cos(h.a0 + h.turn * .06) * (h.r0 + h.r1) / 2, h.y0 + (h.y1 - h.y0) * .06, h.z + Math.sin(h.a0 + h.turn * .06) * (h.r0 + h.r1) / 2)
  for (const l of site.ladders) if (foot(l.x, l.z, l.y0)) add(l.x, l.y0, l.z)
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
      env.push(nx, nz, y, p)
      if (Math.hypot(p.x - nx, p.z - nz) > STEP * .9) continue
      const h = env.floorAt(p.x, p.z, y)
      if (h === -Infinity || y - h > BODY.drop) continue
      // (the open ground needs no looking at: only what stands on it)
      if (h - Math.max(ground(p.x, p.z), 0) < .3 && Math.abs(h - ground(p.x, p.z)) < .3 && y < 1) continue
      add(p.x, h, p.z)
    }
  }
  return { met, cells: n }
}
