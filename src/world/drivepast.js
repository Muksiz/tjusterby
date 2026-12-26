// How the cars outside a first-person place's windows drive (drawn by assets/vista/traffic.js): to and fro on their streets, or
// each on a route of its own that goes on from one road to the next (home/homevista.js homeRoutes). No DOM, no three.js
// (tests/drivepast.test.js).
import { smooth } from './geo.js'

// Ways joined into one: at each corner (the arc length s of a joint) rounded, driven slowly round it. parts: [{ line, w }],
// each beginning where the one before it ends. Returns { line, w, pace }, w and pace a number for each point: how wide the
// road is there, and how much of its speed a car keeps
const STEP = 1.5, ROUND = 9, BRAKE = 30, SLOW = .42
export function joinWays(parts) {
  const line = [], w = [], joints = [], s = [0]
  for (const q of parts) q.line.forEach((p, i) => {
    if (!i && line.length) { joints.push(s.at(-1)); return }
    if (line.length) s.push(s.at(-1) + Math.hypot(p[0] - line.at(-1)[0], p[1] - line.at(-1)[1]))
    line.push(p); w.push(q.w)
  })
  const l = s.at(-1), out = { line: [], w: [], pace: [] }
  let k = 0
  const at = d => { while (k > 0 && s[k] > d) k--; while (k < s.length - 2 && s[k + 1] < d) k++; const t = (d - s[k]) / (s[k + 1] - s[k] || 1), [a, b] = [line[k], line[k + 1]]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
  for (let i = 0, n = Math.ceil(l / STEP); i <= n; i++) {
    const d = l * i / n; let p = at(d), wide = w[k + 1], pace = 1
    for (const j of joints) {
      const off = d - j, e = Math.min(ROUND, j, l - j), wa = parts[joints.indexOf(j)].w, wb = parts[joints.indexOf(j) + 1].w
      pace = Math.min(pace, SLOW + (1 - SLOW) * smooth(ROUND, BRAKE, Math.abs(off)))
      if (Math.abs(off) >= e) continue
      const a = at(j - e), c = at(j), b = at(j + e), t = (off + e) / e / 2, u = 1 - t
      p = [0, 1].map(m => u * u * a[m] + 2 * u * t * c[m] + t * t * b[m]); wide = wa + (wb - wa) * t
    }
    out.line.push(p); out.w.push(wide); out.pace.push(pace)
  }
  return out
}

// ways: [{ line: [[x, z]], w }]; N: how many cars, spread over them, that start again from the way's other end when they come to
// one. A way with `cars` (how many) is a route: at its end a car is gone for rest: [least, most] seconds, and comes back the
// other way. N left out: only the routes' cars. r: rng; yAt(x, z, was): the road's height, was: what it was a moment ago
// cars[i]: { x, y, z, a (bearing), size (0: not there, 1: whole) }
const APART = 13
export function createDriving(ways, { N = null, r, yAt }) {
  const roads = ways.map(s => { let l = 0; const d = s.line.map((p, i) => i ? l += Math.hypot(p[0] - s.line[i - 1][0], p[1] - s.line[i - 1][1]) : 0); return { ...s, d, l } }).filter(s => s.l > 60), cars = []
  const add = (way, s, v, wait = 0) => cars.push({ way, s, k: 0, v, wait, keep: 1, n: 0, to: 0, x: 0, y: NaN, z: 0, a: NaN, size: 0 })
  if (N === null) for (const way of roads) for (let i = 0; i < way.cars; i++) {
    const v = r.range(8.5, 11.5) * (i % 2 ? 1 : -1), late = way.rest[0] > 60
    // (the first of those that seldom come soon after one has come out, the others in their turn)
    add(way, late ? v > 0 ? 0 : way.l : r() * way.l, v, late ? way.rest[0] * (way.first ?? r()) : 0)
  }
  else if (roads.length) {
    const total = roads.reduce((a, s) => a + s.l, 0)
    for (let i = 0; i < N; i++) { let q = (i + r()) / N * total, k = 0; while (k < roads.length - 1 && q > roads[k].l) q -= roads[k++].l; add(roads[k], Math.min(q, roads[k].l), r.range(8, 12.5) * (i % 2 ? 1 : -1)) }
  }
  // (only the routes meet: a car keeps its distance to one that is before it in its lane)
  const follow = q => { for (const o of cars) { if (o === q || !o.size || Math.cos(o.a - q.a) < .6) continue; const dx = o.x - q.x, dz = o.z - q.z, c = Math.cos(q.a), s = Math.sin(q.a), on = dx * c - dz * s; if (on > 0 && on < APART && Math.abs(dx * s + dz * c) < 2) return Math.max(.15, (on - 6) / APART) } return 1 }
  return {
    cars,
    step(dt) {
      for (let i = 0; i < cars.length; i++) {
        const q = cars[i], { line, d, l, w, pace, rest } = q.way
        if (q.wait > 0) { q.size = 0; if ((q.wait -= dt) > 0) continue }
        while (q.k > 0 && d[q.k] > q.s) q.k--
        while (q.k < d.length - 2 && d[q.k + 1] < q.s) q.k++
        if (rest) q.keep += ((q.size ? follow(q) : 1) - q.keep) * Math.min(1, dt * 3)
        q.s += q.v * dt * (pace ? pace[q.k] : 1) * q.keep
        if (q.s < 0 || q.s >= l) {
          q.a = q.y = NaN
          if (rest) { q.s = q.s < 0 ? 0 : l; q.v = -q.v; q.wait = r.range(rest[0], rest[1]); q.size = 0; continue }
          if (q.s < 0) { q.s += l; q.k = d.length - 2 } else { q.s -= l; q.k = 0 }
        }
        while (q.k > 0 && d[q.k] > q.s) q.k--
        while (q.k < d.length - 2 && d[q.k + 1] < q.s) q.k++
        const a = line[q.k], b = line[q.k + 1], e = d[q.k + 1] - d[q.k] || 1, t = (q.s - d[q.k]) / e, wide = w.length ? w[q.k] : w, way = Math.sign(q.v), to = Math.atan2(-(b[1] - a[1]) * way, (b[0] - a[0]) * way)
        // (it turns its nose little by little, not a corner of the line at a time)
        if (Number.isNaN(q.a)) q.a = to; else q.a += Math.atan2(Math.sin(to - q.a), Math.cos(to - q.a)) * Math.min(1, dt * 8)
        q.x = a[0] + (b[0] - a[0]) * t + Math.sin(q.a) * wide * .23; q.z = a[1] + (b[1] - a[1]) * t + Math.cos(q.a) * wide * .23
        // (the ground under it, asked for now and then: a bridge keeps the height of its banks)
        if (Number.isNaN(q.y)) q.y = q.to = yAt(q.x, q.z); else if ((i + ++q.n) % 4 === 0) q.to = yAt(q.x, q.z, q.to)
        q.y += (q.to - q.y) * Math.min(1, dt * 6)
        q.size = Math.max(0, Math.min(1, q.s / 7, (l - q.s) / 7))
      }
    },
  }
}
