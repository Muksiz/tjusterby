// Walking in the data center: what one meets and stands on, which room one is in, and which rooms can be seen from there.
// One is in one room at a time and meets only what is in it and in those it opens to, so that rooms may lie where others
// already do (the stairs run through the floors above them, dctricks.js). What has a top is jumped up on, or over with bent
// knees, with the house's and the refinery's jump; over a railing one falls as far as it goes, unhurt. No DOM, no three.js.
import { HIGH_LEGS as LEGS, createLegs, legsFall, legsFloor, legsPace, legsStep } from '../legs.js'

export const WALK = { r: .27, eye: 1.62, tall: 1.76, low: 1.1, step: .46, drop: .75, pace: 2.7, run: 5 }
// In the air, as in the refinery (oil/oilwalk.js): how far under a top the feet may be and still get up on it, how high a thing is
// walked up on without a jump, how wide it must be to stand on, how far outside its edge one still stands, how far down one falls
// rather than steps
export const JUMP = { reach: .2, kerb: .31, wide: .15, ledge: .15, fall: .32 }
const C = 2, key = (i, k) => i * 4096 + k, T = Math.tan, clamp = (v, a, b) => v < a ? a : v > b ? b : v
export function createGround(plan) {
  // by room, as one meets it from in there (grids) and from the rooms beside it (beside): of the stairs, whose flights run on
  // through the levels above and below, only the storey with the door
  const grids = {}, beside = {}
  const file = (r, all) => {
    const g = new Map(), put = (o, kind) => { for (let i = Math.floor((o.x0 - .4) / C); i <= Math.floor((o.x1 + .4) / C); i++) for (let k = Math.floor((o.z0 - .4) / C); k <= Math.floor((o.z1 + .4) / C); k++) { const q = key(i, k); let c = g.get(q); if (!c) g.set(q, c = { s: [], f: [] }); c[kind].push(o) } }
    for (const s of [...r.solids, ...r.steps]) if (!s.ghost && (all || s.y1 > r.y + .1 && s.y0 < r.y + r.h - .1)) put(s, 's')
    for (const f of r.floors) if (all || Math.max(f.y0, f.y1) > r.y - 2 && Math.min(f.y0, f.y1) < r.y + 1) put(f, 'f')
    return g
  }
  for (const r of Object.values(plan.rooms)) { grids[r.id] = file(r, true); beside[r.id] = r.open ? file(r, false) : grids[r.id] }
  const cell = (id, room, x, z) => (id === room ? grids : beside)[id].get(key(Math.floor(x / C), Math.floor(z / C)))
  const near = {}; for (const id in plan.rooms) near[id] = [id, ...(plan.links[id] ?? []).map(l => l.to)]
  // what moves: solids of the moment, by room (dctricks.js puts them there)
  const live = {}
  const H = (f, x, z) => f.y0 === f.y1 ? f.y0 : f.y0 + (f.y1 - f.y0) * Math.max(0, Math.min(1, f.axis === 'x' ? (x - f.x0) / (f.x1 - f.x0) : (z - f.z0) / (f.z1 - f.z0)))
  const G = {
    live, near,
    // what stand found: true if it is a thing's top, which one steps off as one likes
    loose: false,
    // the floor under (x, z) within reach of y: the highest one that can be stepped up on. -Infinity: none
    floor(room, x, z, y, up = WALK.step) {
      let best = -Infinity
      for (const id of near[room]) {
        const c = cell(id, room, x, z)
        if (c) for (const f of c.f) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) { const h = H(f, x, z); if (h <= y + up && h > best) best = h }
        const r = plan.rooms[id]
        if (r.ground && x >= r.box[0] && x <= r.box[1] && z >= r.box[2] && z <= r.box[3]) { const h = r.y + r.ground(x, z); if (h <= y + up && h > best) best = h }
      }
      return best
    },
    // the same for somebody who may stand on things too. y: what they stand on; air: how high over it their jump has them
    stand(room, x, z, y, air = 0) {
      let best = G.floor(room, x, z, y, Math.max(WALK.step, air + JUMP.reach))
      const most = y + Math.max(JUMP.kerb, air + JUMP.reach)
      G.loose = false
      G.each(room, x, z, s => { if (s.top === Infinity || s.slick || s.top <= best || s.y0 > most || !upon(s, x, z)) return; const h = topAt(s, x, z); if (h <= most && h > best) { best = h; G.loose = true } })
      return best
    },
    each(room, x, z, fn) { for (const id of near[room]) { const c = cell(id, room, x, z); if (c) for (const s of c.s) fn(s); if (live[id]) for (const s of live[id]) fn(s) } },
    // how high one can stand there
    head(room, x, z, y) {
      const r = plan.rooms[room]; let top = !r.open && x > r.box[0] && x < r.box[1] && z > r.box[2] && z < r.box[3] ? r.y + r.h : Infinity
      G.each(room, x, z, s => { if (s.y0 > y + .8 && s.y0 < top && x > s.x0 - .1 && x < s.x1 + .1 && z > s.z0 - .1 && z < s.z1 + .1 && covers(s, x, z, .1)) top = s.y0 })
      return top - y
    },
  }
  return G
}
// ---------- a solid as a walker meets it (dckit.js wall) ----------
// (x, z) from its own middle, along its own sides
const _l = { x: 0, z: 0 }
function own(a, x, z) { const dx = x - a.x, dz = z - a.z; _l.x = a.c * dx - a.s * dz; _l.z = a.s * dx + a.c * dz; return _l }
function covers(s, x, z, m) {
  const a = s.at
  if (!a) return x > s.x0 - m && x < s.x1 + m && z > s.z0 - m && z < s.z1 + m
  if (a.r) return Math.hypot(x - a.x, z - a.z) < a.r + m
  const l = own(a, x, z); return Math.abs(l.x) < a.w + m && Math.abs(l.z) < a.d + m
}
// is (x, z) on top of it
function upon(s, x, z) { const a = s.at, w = a ? a.w : (s.x1 - s.x0) / 2, d = a ? a.d : (s.z1 - s.z0) / 2; return w >= JUMP.wide && d >= JUMP.wide && covers(s, x, z, JUMP.ledge) }
// how high its top is there
export function topAt(s, x, z) {
  const f = s.fall
  if (!f) return s.top
  const l = own(s.at, x, z), o = s.along === 'x' ? Math.abs(l.z) : s.along ? Math.abs(l.x) : Math.hypot(l.x, l.z)
  for (let i = 1; i < f.length; i++) if (o < f[i][0]) return s.top - f[i - 1][1] - (f[i][1] - f[i - 1][1]) * (o - f[i - 1][0]) / (f[i][0] - f[i - 1][0])
  return s.top - f[f.length - 1][1]
}
// a body at _p moved out of it the shortest way; false where it is in its midst and only got further in
const _p = { x: 0, z: 0 }
function clear(s, was, R, air, foot) {
  const a = s.at, x = _p.x, z = _p.z
  if (a?.r) { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz) || 1e-6; if (d < a.r + R) { _p.x = a.x + dx / d * (a.r + R); _p.z = a.z + dz / d * (a.r + R) } return true }
  const c = a ? a.c : 1, n = a ? a.s : 0, w = a ? a.w : (s.x1 - s.x0) / 2, h = a ? a.d : (s.z1 - s.z0) / 2, mx = a ? a.x : (s.x0 + s.x1) / 2, mz = a ? a.z : (s.z0 + s.z1) / 2
  let lx = c * (x - mx) - n * (z - mz), lz = n * (x - mx) + c * (z - mz)
  const px = clamp(lx, -w, w), pz = clamp(lz, -h, h), ex = lx - px, ez = lz - pz, d = Math.hypot(ex, ez)
  if (d >= R) return true
  if (d > 1e-6) { lx = px + ex / d * R; lz = pz + ez / d * R } else if (air && s.y0 > foot + .8) return true /* (its underside: bump) */; else if (air) {
    // (come down inside it: out at its nearest side)
    if (w - Math.abs(lx) < h - Math.abs(lz)) lx = (lx < 0 ? -1 : 1) * (w + R); else lz = (lz < 0 ? -1 : 1) * (h + R)
  } else {
    // (inside it: only out again, never further in)
    const wx = c * (was.x - mx) - n * (was.z - mz), wz = n * (was.x - mx) + c * (was.z - mz)
    return Math.min(w - Math.abs(lx), h - Math.abs(lz)) <= Math.min(w - Math.abs(wx), h - Math.abs(wz))
  }
  _p.x = mx + c * lx + n * lz; _p.z = mz - n * lx + c * lz
  return true
}

export const createWalker = at => ({ x: at.x, y: at.y, z: at.z, yaw: at.yaw ?? 0, pitch: at.pitch ?? 0, room: at.room, lift: 0, legs: createLegs(), pace: 0, gone: 0, loose: false, low: false, fell: 0, landed: 0 })
// how high the feet are: y is what one stands on, or comes down on
export const feet = me => me.y + me.legs.h
// input: { f, s, run, jump, crouch }; push: [x, z] metres a second of wind. me.landed: how far one fell, the frame one is down
export function stepWalk(plan, G, me, input, dt, push = null) {
  // (one ducks of oneself where it is low, a step before)
  const b = me.legs, n = Math.hypot(input.f, input.s), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), ax = n ? (-sn * input.f + cs * input.s) / n * .5 : 0, az = n ? (-cs * input.f - sn * input.s) / n * .5 : 0
  if (!b.up) me.low = G.head(me.room, me.x, me.z, me.y) < WALK.tall || (n > 0 && G.head(me.room, me.x + ax, me.z + az, me.y) < WALK.tall)
  me.lift = legsStep(b, { jump: input.jump, f: input.f, s: input.s, crouch: input.crouch || me.low }, dt, LEGS)
  me.landed = b.landed ? Math.max(me.fell - me.y, .01) : 0
  if (b.up) bump(G, me)
  const v = n ? (input.run ? WALK.run : WALK.pace) * legsPace(b, LEGS) / Math.max(1, n) : 0
  let vx = (-sn * input.f + cs * input.s) * v, vz = (-cs * input.f - sn * input.s) * v
  if (push) { vx += push[0]; vz += push[1] }
  const x0 = me.x, z0 = me.z, parts = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / .12))
  for (let i = 0; i < parts; i++) { if (vx) move(plan, G, me, vx * dt / parts, 0); if (vz) move(plan, G, me, 0, vz * dt / parts) }
  // (falling past something: clear of its side)
  if (b.up) move(plan, G, me, 0, 0)
  me.pace = dt > 0 ? Math.hypot(me.x - x0, me.z - z0) / dt : 0; me.gone += Math.hypot(me.x - x0, me.z - z0)
  const f = G.stand(me.room, me.x, me.z, me.y, b.up ? b.h : 0)
  if (f > -Infinity) { if (b.up) settle(me, f, G.loose); else { me.loose = G.loose; const d = f - me.y; me.y += d * (Math.abs(d) < .002 ? 1 : 1 - Math.exp(-dt * 16)) } }
  me.fell = b.up ? Math.max(me.fell, feet(me)) : me.y
  enter(plan, me)
  return me
}
// in the air over a floor at f: down on it, once the feet are there (the rest of the way up to it is eased, as over a step)
function settle(me, f, loose) {
  const b = me.legs, y = feet(me)
  legsFloor(b, f - me.y); me.y = f
  if (!b.up) land(me, y, f, loose)
}
function land(me, y, f, loose) { me.y = Math.min(f, y); me.loose = loose; me.landed = Math.max(me.landed, me.fell - f, .01) }
// how tall one is in the air, knees bent or not
const body = b => WALK.tall - b.duck * (WALK.tall - WALK.low)
// the head stops at what is over it
function bump(G, me) {
  const b = me.legs, y = feet(me), over = body(b) + .22 - G.head(me.room, me.x, me.z, y - .2)
  if (over > 0) { const k = Math.min(over, b.h); b.h -= k; b.arc -= k; b.v = Math.min(0, b.v); me.lift -= k }
}
function move(plan, G, me, dx, dz) {
  const b = me.legs, y0 = feet(me), tall = b.up ? body(b) : b.duck > .5 ? WALK.low : WALK.tall, lo = y0 + (b.up ? JUMP.reach : JUMP.kerb), R = WALK.r
  let bad = false, out = false
  // (out: come down between a thing and a wall, one gets out past the thing)
  const meets = s => !(s.top <= lo || s.y0 >= y0 + tall || s.fall && topAt(s, _p.x, _p.z) <= lo || out && s.top < Infinity && covers(s, me.x, me.z, R - .02))
  const go = () => {
    bad = false; _p.x = me.x + dx; _p.z = me.z + dz
    // pushed out of what is met, the shortest way, twice over (a corner is two walls)
    for (let n = 0; n < 2; n++) G.each(me.room, _p.x, _p.z, s => { if (meets(s) && !clear(s, me, R, b.up, y0)) bad = true })
    // (and not by the one thing into the other, or through it)
    const tx = _p.x - me.x, tz = _p.z - me.z, far = Math.max(1, Math.ceil(Math.hypot(tx, tz) / .12))
    for (let i = 1; i <= far && !bad; i++) { const x = me.x + tx * i / far, z = me.z + tz * i / far; G.each(me.room, x, z, s => { if (meets(s) && covers(s, x, z, 0) && !covers(s, me.x, me.z, 0)) bad = true }) }
  }
  go()
  if (bad) { out = true; go() }
  if (bad) return
  const { x, z } = _p, f = G.stand(me.room, x, z, me.y, b.up ? b.h : 0), loose = G.loose
  if (f === -Infinity || !b.up && !me.loose && f < me.y - WALK.drop) return
  // (up on nothing with no room over it, not even for bent knees)
  if (f > me.y + .05 && G.head(me.room, x, z, f) < WALK.low) return
  const r = plan.rooms[me.room]
  // (a slope too steep to climb: one slides along it)
  if (r.ground && !b.up && !loose && f - me.y > Math.hypot(x - me.x, z - me.z) * (r.steep ?? T(1.05)) + .001 && f > me.y + .01) return
  me.x = x; me.z = z
  if (!b.up && f < me.y - JUMP.fall) { me.fell = me.y; legsFall(b, LEGS) }
  if (b.up) settle(me, f, loose)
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
