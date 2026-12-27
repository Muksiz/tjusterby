// The refinery from the inside: how the way to somewhere is walked there (../footway.js), over the walker's own rules
// (oilwalk.js) but without what moves: no trucks, no vans. No DOM, no three.js (tests/footway.test.js).
import { keep } from '../footway.js'
import { oilDeep } from './oilground.js'
import { BODY, JUMP } from './oilwalk.js'

// env: createEnv()'s, before the vehicles are in it (withVehicles); shut(o, y, r): moves o out of what the story keeps shut
// now, true if it was in it; lift(): the staff's lift ({ x, z, half, y0, y1 }) if the player may take it, or null
export function oilWalk({ standAt, floorAt, ground, push, railed, cellAt }, { shut = () => false, lift = () => null } = {}) {
  const p = { x: 0, z: 0 }
  // (h: the floor one ends up on, or -Infinity)
  const spots = keep((x, z, y, q) => { push(x, z, y, q, BODY.r, JUMP.kerb); q.h = shut(q, y, BODY.r) ? -Infinity : standAt(q.x, q.z, y) }, () => ({ x: 0, z: 0, h: 0, from: NaN }))
  // the floor a ladder's end stands on: its foot may be told a slab's height too low, and from there no step back would fit
  const landed = (x, z, y) => { const h = floorAt(x, z, y); return Math.abs(h - y) < .3 ? h : y }
  return {
    begin: spots.clear,
    rise: BODY.step,
    at(x, z, y, o) {
      const foot = y ?? ground(x, z)
      if (foot < JUMP.none) return false
      push(x, z, foot, p, BODY.r, JUMP.kerb)
      const h = floorAt(p.x, p.z, foot)
      if (h < JUMP.none || shut(p, foot, BODY.r)) return false
      o.x = p.x; o.z = p.z; o.y = h; o.wet = oilDeep(o.x, o.z, h) > 0
      return true
    },
    step(a, x, z, o, spot) {
      const q = spots.at(x, z, a.y, spot), h = q.h
      if (h < JUMP.none || h - a.y > BODY.step || a.y - h > BODY.drop || railed(a.x, a.z, q.x, q.z, a.y)) return false
      // (out of the pond of oil, but never into it)
      const wet = oilDeep(q.x, q.z, h) > 0
      if (wet && !oilDeep(a.x, a.z, a.y)) return false
      o.x = q.x; o.z = q.z; o.y = h; o.wet = wet
      return true
    },
    links(a, add) {
      const c = cellAt(a.x, a.z), up = lift()
      if (c) for (const l of c.ladders) {
        const cost = (l.y1 - l.y0) * 1.5 + 2
        if (Math.abs(l.y0 - a.y) < .7 && Math.hypot(a.x - l.x, a.z - l.z) < .8) add(l.tx, landed(l.tx, l.tz, l.y1), l.tz, cost)
        if (Math.abs(l.y1 - a.y) < .7 && Math.hypot(a.x - l.tx, a.z - l.tz) < .8) add(l.x, landed(l.x, l.z, l.y0), l.z, cost)
      }
      if (up && Math.hypot(a.x - up.x, a.z - up.z) < up.half) for (const [from, to] of [[up.y0, up.y1], [up.y1, up.y0]]) if (Math.abs(a.y - from) < .7) add(up.x, to, up.z, 12)
    },
  }
}
// where a goal of the story's is ({ spot, n } one of the site's spots, the one nearest `by` if there are more of the same; or
// { x, z, y, r } as it is)
export const spotGoals = (site, { spot, n, by }) => {
  const all = site.spots.filter(s => s.id === spot && (n === undefined || s.n === n)), d = s => by ? Math.hypot(s.x - by.x, s.z - by.z) : 0
  return (by ? all.sort((a, b) => d(a) - d(b)).slice(0, 1) : all).map(s => ({ x: s.x, y: s.y, z: s.z, r: s.r * .8, up: 1.5 }))
}
