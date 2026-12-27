// What can be seen from where in Borgå simhall, with no three.js in it: which rooms to draw for an eye (through the doors,
// and out through one room's windows and in through another's), which rooms its mirror in the water shows, and which height
// of water has the one mirrored picture there is. The plan is bathplan.js; bathworld.js draws by it, every frame.
// Matrices are the camera's projection × view, column by column.
import { BATHER, POOLS, PORTALS, ROOMS, ROTUNDA, ROOM_IDS, WATER, WAYS, roomAt } from './bathplan.js'

// The part of the picture a room is seen in, a room: [x0, x1, y0, y1], from -1 to 1
export const createRects = () => Object.fromEntries(ROOM_IDS.map(id => [id, new Float32Array(4)]))
export function fillRect(r, x0 = -1, x1 = 1, y0 = -1, y1 = 1) { r[0] = x0; r[1] = x1; r[2] = y0; r[3] = y1; return r }

const NEAR = .05, _r = [0, 0, 0, 0], _u = new Float64Array(8), _v = new Float64Array(8), _w = new Float64Array(8)
function put(u, v, w) { u /= w; v /= w; if (u < _r[0]) _r[0] = u; if (u > _r[1]) _r[1] = u; if (v < _r[2]) _r[2] = v; if (v > _r[3]) _r[3] = v }
// the opening's own rectangle of the picture, into _r; false: it lies behind the eye
function openingIn(p, m, eye) {
  const [bx0, bx1, bz0, bz1] = p.box, top = p.y + p.h, bottom = Math.min(p.floor, p.y)
  // (the eye in it, or nearly: all of the picture)
  if (eye.x > bx0 - .4 && eye.x < bx1 + .4 && eye.z > bz0 - .4 && eye.z < bz1 + .4 && (!p.flat || (eye.y > p.y - .4 && eye.y < p.y + p.h + .4))) { _r[0] = _r[2] = -1; _r[1] = _r[3] = 1; return true }
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? bx1 : bx0, y = i & 2 ? top : bottom, z = i & 4 ? bz1 : bz0
    _u[i] = m[0] * x + m[4] * y + m[8] * z + m[12]; _v[i] = m[1] * x + m[5] * y + m[9] * z + m[13]; _w[i] = m[3] * x + m[7] * y + m[11] * z + m[15]
  }
  _r[0] = _r[2] = Infinity; _r[1] = _r[3] = -Infinity
  for (let i = 0; i < 8; i++) {
    if (_w[i] >= NEAR) put(_u[i], _v[i], _w[i])
    // (an edge that goes behind the eye: up to just before it)
    for (let bit = 1; bit < 8; bit <<= 1) {
      const j = i | bit
      if (j === i || _w[i] >= NEAR === _w[j] >= NEAR) continue
      const t = (NEAR - _w[i]) / (_w[j] - _w[i])
      put(_u[i] + (_u[j] - _u[i]) * t, _v[i] + (_v[j] - _v[i]) * t, NEAR)
    }
  }
  return _r[0] <= _r[1]
}

// ---------- the openings ----------
// A room's windows, skylights and glass roofs as openings: n is the way out, at a point on the glass (a glass roof has none:
// it is seen through from every side)
function outlooksOf(id) {
  const R = ROOMS[id], [x0, x1, z0, z1] = R.box, list = []
  for (const w of R.windows) {
    const y = R.y + w.y[0], h = w.y[1] - w.y[0], [a, b] = w.a, along = w.side === 'n' || w.side === 's'
    const at = { n: z0, s: z1, w: x0, e: x1 }[w.side], out = w.side === 'n' || w.side === 'w' ? -1 : 1
    list.push({ room: id, box: along ? [a, b, at, at] : [at, at, a, b], y, h, floor: y, n: along ? [0, 0, out] : [out, 0, 0], to: [] })
  }
  // (under the dome, inside its ring of arches, the skylights round it are out of sight)
  for (const box of R.sky) list.push({ room: id, ring: id === 'dom' ? ROTUNDA : null, box, y: R.y + R.h, h: 0, floor: R.y + R.h, flat: true, n: [0, 1, 0], to: [] })
  if (R.custom === 'glasshouse') list.push({ room: id, box: R.box, y: R.y + R.h, h: R.crown - R.h, floor: R.y + R.h, flat: true, n: null, to: [] })
  return list
}
// how far out of the opening a point lies
const outOf = (o, x, y, z) => o.n ? (x - o.box[0]) * o.n[0] + (y - o.y) * o.n[1] + (z - o.box[2]) * o.n[2] : 1
// The rooms as solid blocks, a little smaller than they are: does the straight line from a point to another miss them all?
// (but those in `not`)
const EDGE = .3, BLOCKS = ROOM_IDS.map(id => { const { box: b, y, h } = ROOMS[id]; return { id, lo: [b[0] + EDGE, y + EDGE, b[2] + EDGE], hi: [b[1] - EDGE, y + h - EDGE, b[3] - EDGE] } })
const _from = [0, 0, 0], _way = [0, 0, 0]
function clear(ax, ay, az, bx, by, bz, not = null) {
  _from[0] = ax; _from[1] = ay; _from[2] = az; _way[0] = bx - ax; _way[1] = by - ay; _way[2] = bz - az
  for (const { id, lo, hi } of BLOCKS) {
    if (not?.includes(id)) continue
    let t0 = 0, t1 = 1
    for (let i = 0; i < 3 && t0 < t1; i++) {
      const a = _from[i], d = _way[i]
      if (Math.abs(d) < 1e-6) { if (a < lo[i] || a > hi[i]) t0 = 2; continue }
      const u = (lo[i] - a) / d, v = (hi[i] - a) / d
      t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v))
    }
    if (t0 < t1) return false
  }
  return true
}
const pointsOn = o => {
  const [x0, x1, z0, z1] = o.box, wall = o.n && !o.flat, list = []
  for (let i = 0; i < 9; i++) for (const t of [.05, .5, .95]) {
    const s = .03 + .94 * i / 8
    if (wall) list.push([x0 + (x1 - x0) * s, o.y + o.h * t, z0 + (z1 - z0) * s])
    // (a glass roof: its foot, and its ridge)
    else for (const y of o.h ? [o.y + .1, o.y + o.h] : [o.y]) list.push([x0 + (x1 - x0) * s, y, z0 + (z1 - z0) * (o.h && y > o.y + .1 ? .5 : t)])
  }
  return list
}
// from the eye over the yards and roofs to an opening (the rooms on the way there are seen through)
function reached(eye, o) {
  for (const p of o.points) if (clear(eye.x, eye.y, eye.z, p[0], p[1], p[2], path)) return true
  return false
}
// OUTLOOKS[room]: its openings, each with those of other rooms (to) that can be seen from it over the yards and roofs
const path = []
export const OUTLOOKS = Object.fromEntries(ROOM_IDS.map(id => [id, outlooksOf(id)]))
{
  const every = Object.values(OUTLOOKS).flat(), some = new Map()
  for (const o of every) { o.points = pointsOn(o); some.set(o, o.points.filter((_, i) => i % 2 === 0)) }
  for (const [i, a] of every.entries()) for (const b of every.slice(i + 1)) {
    if (a.room === b.room) continue
    if (!some.get(a).some(p => outOf(b, ...p) > .05 && some.get(b).some(q => outOf(a, ...q) > .05 && clear(...p, ...q)))) continue
    a.to.push(b); b.to.push(a)
  }
  for (const id of ROOM_IDS) OUTLOOKS[id] = OUTLOOKS[id].filter(o => o.to.length)
}

// ---------- the rooms ----------
// From a room, each way whose opening is in the picture shows the room behind it, within that opening's own rectangle of
// the picture, and so on. A window shows the rooms whose windows are seen through it, and what their doors show in turn
// (LEAST: the smallest part of the picture that is worth a whole room: a door in a room across the yard, or in the water's
// mirror, and that room's window)
const DEEP = 6, LEAST_DOOR = .004, LEAST_PANE = .0008
let _seen = null, _rects = null, _m = null, _eye = null, _least = 0
function look(id, x0, x1, y0, y1, deep, outside) {
  const r = _rects?.[id]
  if (r) {
    if (!_seen.has(id)) fillRect(r, x0, x1, y0, y1)
    else fillRect(r, Math.min(r[0], x0), Math.max(r[1], x1), Math.min(r[2], y0), Math.max(r[3], y1))
  }
  _seen.add(id); path.push(id)
  if (deep < DEEP) for (const p of WAYS[id]) {
    const to = p.a === id ? p.b : p.a
    if (path.includes(to) || !openingIn(p, _m, _eye)) continue
    const a = Math.max(x0, _r[0]), b = Math.min(x1, _r[1]), c = Math.max(y0, _r[2]), d = Math.min(y1, _r[3])
    if (a < b && c < d && (b - a) * (d - c) >= (outside ? LEAST_DOOR : _least)) look(to, a, b, c, d, deep + 1, outside)
  }
  if (!outside) for (const o of OUTLOOKS[id]) {
    if ((o.ring && Math.hypot(_eye.x - o.ring.x, _eye.z - o.ring.z) < o.ring.r) || (o.n && outOf(o, _eye.x, _eye.y, _eye.z) > 0) || !openingIn(o, _m, _eye)) continue
    const a = Math.max(x0, _r[0]), b = Math.min(x1, _r[1]), c = Math.max(y0, _r[2]), d = Math.min(y1, _r[3])
    if (a >= b || c >= d) continue
    for (const q of o.to) {
      if (path.includes(q.room) || outOf(q, _eye.x, _eye.y, _eye.z) <= 0 || !openingIn(q, _m, _eye)) continue
      const e = Math.max(a, _r[0]), f = Math.min(b, _r[1]), g = Math.max(c, _r[2]), h = Math.min(d, _r[3])
      if (e < f && g < h && (f - e) * (h - g) > LEAST_PANE && reached(_eye, q)) look(q.room, e, f, g, h, Math.max(deep + 1, DEEP - 2), true)
    }
  }
  path.pop()
}
// The rooms the eye sees: puts their ids in `seen`, their parts of the picture in `rects`, and returns `seen`
export function roomsSeen(eye, m, seen = new Set(), rects = null) {
  seen.clear()
  _seen = seen; _rects = rects; _m = m; _eye = eye; _least = 0
  const y = eye.y - BATHER.eye, here = roomAt(eye.x, eye.z, Math.max(y + .6, -1))
  if (here) look(here.id, -1, 1, -1, 1, 0, false)
  else for (const p of PORTALS) if (inWay(p.box, eye.x, eye.z) && Math.abs(p.y - y) < 3) { look(p.a, -1, 1, -1, 1, 0, false); look(p.b, -1, 1, -1, 1, 0, false) }
  if (!seen.size) for (const id of ROOM_IDS) { seen.add(id); if (rects) fillRect(rects[id]) }
  return seen
}
const inWay = (b, x, z) => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]

// ---------- the mirror ----------
export const LEVELS = [...new Set(POOLS.map(p => p.level))]
// water at this height, or a floor beside it that shines with the same picture
const WET_AT = Object.fromEntries(ROOM_IDS.map(id => [id, new Set(LEVELS.filter(l => Math.abs(ROOMS[id].y + WATER - l) < .1 || POOLS.some(p => p.room === id && p.level === l)))]))
export const wetAt = (id, level) => WET_AT[id].has(level)
// The rooms in the mirrored picture: what the water at that height throws up to the eye, seen by the eye's own mirror image
// (eye, m) from the rooms the water lies in. (WAVE: how far the waves shift the picture)
const WAVE = .15
export function roomsMirrored(eye, m, level, seen, rects, out = new Set()) {
  out.clear()
  _seen = out; _rects = null; _m = m; _eye = eye; _least = LEAST_DOOR
  for (const id of seen) if (wetAt(id, level)) { const r = rects[id]; look(id, r[0] - WAVE, r[1] + WAVE, -r[3] - WAVE, WAVE - r[2], 0, false) }
  return out
}

// how much of the picture a level rectangle fills, within r (0 to 1: all of it): cut by the plane in front of the eye and
// by the four sides
let _a = new Float64Array(48), _b = new Float64Array(48)
export function areaIn(b, y, m, r) {
  let n = 0
  for (let i = 0; i < 4; i++) {
    const x = i === 1 || i === 2 ? b.x1 : b.x0, z = i > 1 ? b.z1 : b.z0
    _a[n++] = m[0] * x + m[4] * y + m[8] * z + m[12]; _a[n++] = m[1] * x + m[5] * y + m[9] * z + m[13]; _a[n++] = m[3] * x + m[7] * y + m[11] * z + m[15]
  }
  for (let side = 0; side < 5; side++) {
    let k = 0
    for (let i = 0; i < n; i += 3) {
      const j = (i + 3) % n, d = inside(side, i, r), e = inside(side, j, r)
      if (d >= 0) { _b[k++] = _a[i]; _b[k++] = _a[i + 1]; _b[k++] = _a[i + 2] }
      if (d >= 0 !== e >= 0) { const t = d / (d - e); for (let c = 0; c < 3; c++) _b[k++] = _a[i + c] + (_a[j + c] - _a[i + c]) * t }
    }
    const was = _a; _a = _b; _b = was
    n = k
    if (!n) return 0
  }
  let sum = 0
  for (let i = 0; i < n; i += 3) { const j = (i + 3) % n; sum += (_a[i] * _a[j + 1] - _a[j] * _a[i + 1]) / (_a[i + 2] * _a[j + 2]) }
  return Math.abs(sum) / 8
}
function inside(side, i, r) {
  const x = _a[i], y = _a[i + 1], w = _a[i + 2]
  return side === 0 ? w - NEAR : side === 1 ? x - r[0] * w : side === 2 ? r[1] * w - x : side === 3 ? y - r[2] * w : r[3] * w - y
}

// There is one mirrored picture and water at many heights: the height that fills most of the view has it. It keeps it until
// another fills clearly more, and the picture fades out and in again (k) when it moves: it never blinks. on: draw it
const FADE = 4, HOLD = 1.6
export function createMirrorChoice() {
  const area = new Float64Array(LEVELS.length), c = { level: LEVELS[0], k: 0, on: false }
  c.step = (dt, eye, m, seen, rects, here) => {
    area.fill(0)
    for (const p of POOLS) if (seen.has(p.room) && eye.y > p.level + .02) area[LEVELS.indexOf(p.level)] += areaIn(p.bounds, p.level, m, rects[p.room]) + (p.room === here ? 1e-5 : 1e-6)
    const now = LEVELS.indexOf(c.level)
    // (the floor one stands on shines too)
    if (here) for (let i = 0; i < area.length; i++) if (area[i] && wetAt(here, LEVELS[i])) area[i] += .02
    let best = now
    for (let i = 0; i < area.length; i++) if (area[i] > (best === now ? area[now] * HOLD : area[best])) best = i
    const first = dt === Infinity
    if (best !== now && (first || c.k <= 0 || !area[now])) { c.level = LEVELS[best]; c.k = first ? 1 : Math.min(1, dt * FADE) }
    else c.k = first ? +(area[now] > 0) : Math.max(0, Math.min(1, c.k + (best === now && area[now] ? dt : -dt) * FADE))
    c.on = c.k > 0 && area[LEVELS.indexOf(c.level)] > 0
    if (!c.on) c.k = 0
    return c
  }
  return c
}
