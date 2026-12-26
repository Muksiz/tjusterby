// Borgå simhall from the inside: how the way to somewhere is walked and swum there (../footway.js), over the bather's own
// rules (bathplan.js stepBather, bathsolids.js). No DOM, no three.js (tests/footway.test.js).
import { keep } from '../footway.js'
import { BATHER, FLOAT, WATER, wayOut, wetAt } from './bathplan.js'
import { JUMP } from './bathsolids.js'

const DROP = .75
// env: createBathEnv()'s; blocked(x, z, y): is it a door that is shut now
export function bathWalk(env, { blocked = () => false } = {}) {
  const out = {}
  // (h: the floor one ends up on, or -Infinity; w: the water over it)
  const spots = keep((x, z, y, q) => { env.push(x, z, BATHER.r, q, y); q.h = blocked(q.x, q.z, y) ? -Infinity : env.standAt(q.x, q.z, y); q.w = q.h === -Infinity ? null : wetAt(q.x, q.z, q.h) }, () => ({ x: 0, z: 0, h: 0, w: null, from: NaN }))
  return {
    begin: spots.clear, rise: BATHER.step,
    step(a, x, z, o, spot) {
      const q = spots.at(x, z, a.y, spot), { h, w } = q
      if (h === -Infinity || h - a.y > Math.max(BATHER.step, JUMP.kerb)) return false
      if (a.y - h > DROP && (!w || w.y - a.y > 3 || a.y - w.y > .6)) return false
      o.x = q.x; o.z = q.z; o.wet = !!w && w.level - h > .05
      // (a swimmer floats)
      o.y = Math.max(h, o.wet ? w.level + FLOAT - WATER : h)
      return true
    },
    // up out of a pool over its edge
    links(a, add) {
      if (!a.wet) return
      const w = wetAt(a.x, a.z, a.y)
      if (w?.outline && wayOut({ x: a.x, z: a.z, wade: 1, pool: w }, out)) add(out.x, out.y, out.z, 3)
    },
    // where the eye sees the way: on the water, not down on the pool's floor
    level: (x, z, y) => wetAt(x, z, y)?.level ?? y,
  }
}
