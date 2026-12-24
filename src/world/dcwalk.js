// Walking in the data center: what one meets and stands on, which room one is in, and which rooms can be seen from there.
// One is in one room at a time and meets only what is in it and in those it opens to, so that rooms may lie where others
// already do (the stairs run through the floors above them, dctricks.js). No DOM, no three.js.
import { createLegs, legsFloor, legsPace, legsStep } from './legs.js'

export const WALK = { r: .27, eye: 1.62, tall: 1.76, low: 1.1, step: .46, drop: .75, pace: 2.7, run: 5 }
const C = 2, key = (i, k) => i * 4096 + k, T = Math.tan
export function createGround(plan) {
  const grids = {}
  for (const r of Object.values(plan.rooms)) {
    const g = new Map(), put = (o, kind) => { for (let i = Math.floor((o.x0 - .4) / C); i <= Math.floor((o.x1 + .4) / C); i++) for (let k = Math.floor((o.z0 - .4) / C); k <= Math.floor((o.z1 + .4) / C); k++) { const q = key(i, k); let c = g.get(q); if (!c) g.set(q, c = { s: [], f: [] }); c[kind].push(o) } }
    for (const s of r.solids) put(s, 's')
    for (const f of r.floors) put(f, 'f')
    grids[r.id] = g
  }
  const near = {}; for (const id in plan.rooms) near[id] = [id, ...(plan.links[id] ?? []).map(l => l.to)]
  // what moves: solids of the moment, by room (dctricks.js puts them there)
  const live = {}
  const H = (f, x, z) => f.y0 === f.y1 ? f.y0 : f.y0 + (f.y1 - f.y0) * Math.max(0, Math.min(1, f.axis === 'x' ? (x - f.x0) / (f.x1 - f.x0) : (z - f.z0) / (f.z1 - f.z0)))
  return {
    live, near,
    // the floor under (x, z) within reach of y: the highest one that can be stepped up on. -Infinity: none
    floor(room, x, z, y, up = WALK.step) {
      let best = -Infinity
      for (const id of near[room]) {
        const c = grids[id].get(key(Math.floor(x / C), Math.floor(z / C)))
        if (c) for (const f of c.f) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) { const h = H(f, x, z); if (h <= y + up && h > best) best = h }
        const r = plan.rooms[id]
        if (r.ground && x >= r.box[0] && x <= r.box[1] && z >= r.box[2] && z <= r.box[3]) { const h = r.y + r.ground(x, z); if (h <= y + up && h > best) best = h }
      }
      return best
    },
    each(room, x, z, fn) { for (const id of near[room]) { const c = grids[id].get(key(Math.floor(x / C), Math.floor(z / C))); if (c) for (const s of c.s) fn(s); if (live[id]) for (const s of live[id]) fn(s) } },
    // how high one can stand there
    head(room, x, z, y) { let top = Infinity; this.each(room, x, z, s => { if (x > s.x0 - .1 && x < s.x1 + .1 && z > s.z0 - .1 && z < s.z1 + .1 && s.y0 > y + .8 && s.y0 < top) top = s.y0 }); return top - y },
  }
}
export const createWalker = at => ({ x: at.x, y: at.y, z: at.z, yaw: at.yaw ?? 0, pitch: at.pitch ?? 0, room: at.room, lift: 0, legs: createLegs(), pace: 0, gone: 0 })
const DT = 1 / 60
// input: { f, s, run, jump, crouch }; push: [x, z] metres a second of wind
export function stepWalk(plan, G, me, input, dt, push = null) {
  // (one ducks of oneself where it is low, a step before)
  const b = me.legs, n = Math.hypot(input.f, input.s), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), ax = n ? (-sn * input.f + cs * input.s) / n * .5 : 0, az = n ? (-cs * input.f - sn * input.s) / n * .5 : 0
  const held = { jump: input.jump, f: input.f, s: input.s, crouch: input.crouch || G.head(me.room, me.x, me.z, me.y) < WALK.tall || (n > 0 && G.head(me.room, me.x + ax, me.z + az, me.y) < WALK.tall) }
  me.lift = legsStep(b, held, dt)
  const v = n ? (input.run ? WALK.run : WALK.pace) * legsPace(b) / Math.max(1, n) : 0
  let vx = (-sn * input.f + cs * input.s) * v, vz = (-cs * input.f - sn * input.s) * v
  if (push) { vx += push[0]; vz += push[1] }
  const x0 = me.x, z0 = me.z, parts = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / .12))
  for (let i = 0; i < parts; i++) { move(plan, G, me, vx * dt / parts, 0); move(plan, G, me, 0, vz * dt / parts) }
  me.pace = dt > 0 ? Math.hypot(me.x - x0, me.z - z0) / dt : 0; me.gone += Math.hypot(me.x - x0, me.z - z0)
  const f = G.floor(me.room, me.x, me.z, me.y)
  if (f > -Infinity) { const d = f - me.y, k = Math.abs(d) < .002 || b.up ? 1 : 1 - Math.exp(-dt * 16); if (b.up) { if (d > 0 || d > -WALK.drop) { legsFloor(b, d); me.y = f } } else me.y += d * k }
  enter(plan, me)
  return me
}
export const stepWalkNow = (plan, G, me, input, secs) => { for (let t = 0; t < secs; t += DT) stepWalk(plan, G, me, input, DT) }
function move(plan, G, me, dx, dz) {
  if (!dx && !dz) return
  let x = me.x + dx, z = me.z + dz, bad = false
  const y0 = me.y + me.legs.h, tall = me.legs.duck > .5 ? WALK.low : WALK.tall, lo = y0 + (me.legs.up ? .1 : WALK.step), R = WALK.r
  // pushed out of what is met, the shortest way, twice over (a corner is two walls)
  for (let n = 0; n < 2; n++) G.each(me.room, x, z, s => {
    if (s.y1 <= lo || s.y0 >= y0 + tall) return
    const px = Math.max(s.x0, Math.min(x, s.x1)), pz = Math.max(s.z0, Math.min(z, s.z1)), ex = x - px, ez = z - pz, d = Math.hypot(ex, ez)
    if (d >= R) return
    if (d > 1e-6) { x = px + ex / d * R; z = pz + ez / d * R; return }
    // (inside it: only out again, never further in)
    if (Math.min(x - s.x0, s.x1 - x, z - s.z0, s.z1 - z) > Math.min(me.x - s.x0, s.x1 - me.x, me.z - s.z0, s.z1 - me.z)) bad = true
  })
  if (bad) return
  const f = G.floor(me.room, x, z, me.y)
  if (f < me.y - WALK.drop) return
  const r = plan.rooms[me.room]
  // (a slope too steep to climb: one slides along it)
  if (r.ground && f - me.y > Math.hypot(x - me.x, z - me.z) * (r.steep ?? T(1.05)) + .001 && f > me.y + .01) return
  me.x = x; me.z = z
}
const within = (r, x, y, z) => x > r.box[0] && x < r.box[1] && z > r.box[2] && z < r.box[3] && y > r.y - 1.6 && y < r.y + r.h
function enter(plan, me) {
  for (const l of plan.links[me.room] ?? []) { const r = plan.rooms[l.to]; if (!within(r, me.x, me.y, me.z)) continue; const now = plan.rooms[me.room]; if (r.car || now.car || !within(now, me.x, me.y, me.z)) { if (now.car && within(now, me.x, me.y, me.z)) continue; me.room = l.to; return } }
}

// ---------- what can be seen ----------
// The rooms one sees from the eye: through the way out of the room, as large as it is on the screen (m: the camera's
// projection × view, column by column), and through that room's in turn. open(link): whether a lift's doors are
const win = [0, 0, 0, 0]
// (from the shaft, the doors of the levels above and below are dark: a sliver of a room is not worth drawing it)
const DEEP = 9
function opening({ box: [x0, x1, z0, z1], y, h }, m, e) {
  if (e.x > x0 - .7 && e.x < x1 + .7 && e.z > z0 - .7 && e.z < z1 + .7 && e.y > y - .5 && e.y < y + h + .5) { win[0] = win[2] = -1; win[1] = win[3] = 1; return true }
  let a = 9, b = -9, c = 9, d = -9, front = 0
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? x1 : x0, u = i & 2 ? y + h : y, z = i & 4 ? z1 : z0, w = m[3] * x + m[7] * u + m[11] * z + m[15]
    if (w < .05) continue
    front++
    const p = (m[0] * x + m[4] * u + m[8] * z + m[12]) / w, q = (m[1] * x + m[5] * u + m[9] * z + m[13]) / w
    if (p < a) a = p; if (p > b) b = p; if (q < c) c = q; if (q > d) d = q
  }
  if (!front) return false
  if (front < 8) { win[0] = win[2] = -1; win[1] = win[3] = 1; return true }
  win[0] = a; win[1] = b; win[2] = c; win[3] = d
  return true
}
export function roomsSeen(plan, room, e, m, open = () => true, seen = new Set(), far = 130) {
  seen.clear()
  const path = [], look = (id, a, b, c, d, deep) => {
    seen.add(id); path.push(id)
    if (deep < 5) for (const l of plan.links[id] ?? []) {
      if (path.includes(l.to)) continue
      if (l.free) { seen.add(l.to); if (id !== room && plan.rooms[id].car) look(l.to, a, b, c, d, deep + 1); if (id === room && plan.rooms[id].car && open(l)) look(l.to, a, b, c, d, deep + 1); continue }
      if (!open(l) || Math.hypot((l.box[0] + l.box[1]) / 2 - e.x, (l.box[2] + l.box[3]) / 2 - e.z) > far || Math.abs(l.y - e.y) > DEEP || !opening(l, m, e)) continue
      const p = Math.max(a, win[0]), q = Math.min(b, win[1]), r = Math.max(c, win[2]), s = Math.min(d, win[3])
      if (p < q && r < s) look(l.to, p, q, r, s, deep + 1)
    }
    path.pop()
  }
  look(room, -1, 1, -1, 1, 0)
  return seen
}
