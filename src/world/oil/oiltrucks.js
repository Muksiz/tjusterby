// Näste's tankers at the refinery (first person): they come in off the road through the main gate, wait for the barrier, load
// at a bay of the terminal, now and then stand a while in the truck park, and drive out again. They keep their distance and
// stop for whoever stands in their way. No DOM, no three.js (tests/oil.test.js).
import { BAYS, BAY_X, TERMINAL } from '../refineryplan.js'
import { UP } from '../carride.js'
import { X, Z, GATE_AT, LOTS, PARK, BARS } from './oilplan.js'

// (cab, tank: how high their roofs are, to be stood on: tests/carjump.test.js)
export const TRUCK = { front: 9.4, back: 9.4, half: 1.35, kingpin: 3.77, trailer: 10.97, cab: 5.06, tank: 4.61 }
// where a parked one's tractor has its middle, ahead of the lot's: what is driven by hand counts from there (oildrive.js)
export const TRACTOR = 5.5
const BENDS = 11, SEES = 32 // (how far off a place where two ways meet a tanker looks out for others)
// a polyline with its corners rounded, evenly spaced points half a metre apart: { p: [[x, z]...], length }
export function route(pts, R = BENDS) {
  const line = []
  pts.forEach((b, i) => {
    const a = pts[i - 1], c = pts[i + 1]
    if (!a || !c) { line.push(b); return }
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(R, la * .48, lc * .48)
    for (let k = 0; k <= 12; k++) { const t = k / 12, u = (1 - t) ** 2 * r / la, v = t * t * r / lc; line.push([b[0] + (a[0] - b[0]) * u + (c[0] - b[0]) * v, b[1] + (a[1] - b[1]) * u + (c[1] - b[1]) * v]) }
  })
  const p = [line[0]]
  let left = .5
  for (let i = 1; i < line.length; i++) {
    let [ax, az] = line[i - 1]; const [bx, bz] = line[i]
    let l = Math.hypot(bx - ax, bz - az)
    while (l >= left) { ax += (bx - ax) * left / l; az += (bz - az) * left / l; l -= left; left = .5; p.push([ax, az]) }
    left -= l
  }
  return { p, length: (p.length - 1) * .5 }
}
// where road b crosses road a or comes in on it, after they have been apart: [{ a, b: how far along each it begins, a1, b1: and
// how far along each a tanker's back must be to be out of it }]. Two that come in together keep to one lane from there on, and
// the one behind sees the one ahead (blocked, below)
const NEAR = 4.4, STEP = 2, MERGED = 12, EDGE = 6
export function meetings(a, b) {
  const out = []
  let open = []
  for (let s = 0; s <= a.length; s += STEP) {
    const [x, z] = a.p[s * 2], next = []
    // (b may pass here more than once: each time is a meeting of its own)
    for (let k = 0, u = -1, best = NEAR; k <= b.length + STEP; k += STEP) {
      const q = b.p[k * 2], d = q && Math.abs(q[0] - x) < NEAR ? Math.hypot(q[0] - x, q[1] - z) : NEAR
      if (d < NEAR) { if (d < best) { best = d; u = k } continue }
      if (u < 0) continue
      let m = open.find(m => Math.abs(m.last - u) <= 12)
      if (!m) out.push(m = { a: s, a1: s, b: u, b1: u, last: u })
      m.last = u; m.a1 = s; m.b = Math.min(m.b, u); m.b1 = Math.max(m.b1, u); next.push(m); u = -1; best = NEAR
    }
    open = next
  }
  // (a tanker that stands at its bay or in its lot is not in the place yet)
  const from = (r, s) => s > r.stop + TRUCK.front ? Math.max(s - EDGE, Math.min(s, r.stop + TRUCK.front + 1)) : s - EDGE
  return out.filter(m => m.a > 0 && m.b > 0).map(m => ({ a: from(a, m.a), b: from(b, m.b), a1: Math.min(m.a1, m.a + MERGED) + EDGE, b1: Math.min(m.b1, m.b + MERGED) + EDGE }))
}
const gz = GATE_AT.z, inZ = gz + GATE_AT.lane, outZ = gz - GATE_AT.lane, wx = X(TERMINAL.in) + 2, ex = X(TERMINAL.out) - 3, bx = X(BAY_X)
// the way in and out, a bay or a place in the park each; stop: how far along it stands to load or to rest
// road: the road outside, points from far off to the gate's end (or a straight piece of it)
const far = [[GATE_AT.x - 190, gz - 60], [GATE_AT.x - 90, gz - 10], [GATE_AT.x - 40, gz]]
const beside = (line, o) => line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * o, p[1] + (b[0] - a[0]) / l * o] })
export function routes(road = far) {
  const cameBy = beside(road, 4), leaves = beside(road, -4).reverse(), done = (pts, mark) => {
    const r = route(pts); let best = 0, bd = Infinity
    r.p.forEach(([x, z], i) => { const d = Math.hypot(x - mark[0], z - mark[1]); if (d < bd) { bd = d; best = i / 2 } })
    // (where the barriers stand on it)
    r.stop = best; r.bars = BARS.map(b => { let at = null, m = 3; r.p.forEach(([x, z], i) => { const d = Math.hypot(x - b.x, z - b.z); if (d < m) { m = d; at = i / 2 } }); return at })
    return r
  }
  const bays = BAYS.map(b => done([...cameBy, [GATE_AT.x + 4, inZ], [wx, inZ], [wx, Z(b)], [ex, Z(b)], [ex, outZ], [GATE_AT.x - 4, outZ], ...leaves], [bx + 6, Z(b)]))
  const lots = LOTS.map(l => {
    const m = (l.z0 + l.z1) / 2, z1 = l.z0 < 80 ? 78 : PARK[3] - 7
    return done([...cameBy, [GATE_AT.x + 4, inZ], [l.x, inZ], [l.x, z1], [PARK[0] - 9, z1], [PARK[0] - 9, outZ], [GATE_AT.x - 4, outZ], ...leaves], [l.x, m + 8])
  })
  return { bays, lots }
}

// lots kept by trucks that stand there all night (which stalls), and the ones driving. The way to a lot in the southern row
// goes through the one north of it, so the free ones lie behind each other, and nobody is sent to one while the other is taken
export const PARKED = [0, 1, 3, 4, 6, 7, 9, 11, 12, 14, 15, 17, 18, 20]
const ROW = LOTS.length / 2
// the colour of the truck that stands in lot i (vehicles/tanker.js tankerPaint): another than those beside, before and behind it
export const lotPaint = i => i * 2
// parked: the lots that are taken; still: the ones of them whose trucks are walked round here, and not by who has them
// to be driven (createRides)
export function createTrucks({ road, parked = PARKED, still = parked, reserve = [], rnd = Math.random, count = 6 } = {}) {
  const f = [0, 0], b = [0, 0]
  const R = routes(road), free = LOTS.map((_, i) => i).filter(i => !parked.includes(i) && !reserve.includes(i)), bars = BARS.map(() => 0), list = []
  const pick = t => {
    const used = list.filter(o => o !== t).map(o => o.route), open = r => !used.includes(r)
    const lots = rnd() < .68 ? [] : free.filter(i => open(R.lots[i]) && open(R.lots[(i + ROW) % LOTS.length])).map(i => R.lots[i])
    const from = lots.length ? lots : R.bays.filter(open)
    t.route = from[rnd() * from.length | 0] ?? R.bays[0]; t.bay = R.bays.includes(t.route)
  }
  for (let i = 0; i < count; i++) {
    const t = { id: i, s: 0, v: 0, wait: 6 + i * 17, dwell: 0, out: true, stuck: 0, x: 0, z: 0, h: 0, tx: 0, tz: 0, th: 0, brake: false, loading: false }
    list.push(t); pick(t)
    // (some are there already when one comes)
    if (i < 3) { t.out = false; t.wait = 0; t.s = t.route.stop - (i === 2 ? 60 : 0); t.dwell = i === 2 ? 0 : 8 + i * 14; t.loading = i < 2 }
    pose(t, true)
  }
  function at(r, s, o) { const u = Math.max(0, Math.min(r.p.length - 1.001, s * 2)), i = Math.floor(u), f = u - i, a = r.p[i], b = r.p[i + 1]; o[0] = a[0] + (b[0] - a[0]) * f; o[1] = a[1] + (b[1] - a[1]) * f; return o }
  function pose(t, fresh = false) {
    // the tractor by its axles, the trailer drawn after its kingpin
    at(t.route, t.s + 5, f); at(t.route, t.s + 1, b)
    const dx = f[0] - b[0], dz = f[1] - b[1], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l
    t.h = Math.atan2(-uz, ux); t.x = f[0] - ux * 5; t.z = f[1] - uz * 5
    const kx = t.x + ux * TRUCK.kingpin, kz = t.z + uz * TRUCK.kingpin
    if (fresh) { at(t.route, t.s - 6, b); t.tx = b[0]; t.tz = b[1] }
    const ax = kx - t.tx, az = kz - t.tz, m = Math.hypot(ax, az) || 1
    t.tx = kx - ax / m * TRUCK.trailer; t.tz = kz - az / m * TRUCK.trailer; t.th = Math.atan2(-az, ax)
  }
  // the boxes the trucks near (x, z) are: see(x, z, h, half, wide, top, v) for each cab and tank
  function boxes(x, z, see) {
    for (const t of list) if (!t.out && Math.hypot(x - t.x, z - t.z) < 20) {
      see(t.x + Math.cos(t.h) * 6, t.z - Math.sin(t.h) * 6, t.h, 3.4, TRUCK.half, TRUCK.cab, t.v)
      see(t.tx + Math.cos(t.th) * 5, t.tz - Math.sin(t.th) * 5, t.th, 7.2, TRUCK.half, TRUCK.tank, t.v)
    }
    for (const i of still) {
      const l = LOTS[i], m = (l.z0 + l.z1) / 2
      if (Math.abs(x - l.x) < 4 && Math.abs(z - m) < 12) { see(l.x, m + 6, -Math.PI / 2, 3.4, TRUCK.half, TRUCK.cab, 0); see(l.x, m - 3.4, -Math.PI / 2, 6, TRUCK.half, TRUCK.tank, 0) }
    }
  }
  // is a circle in the way of truck t, within `reach` ahead along its own road
  // how far truck t may go before it must wait for another one that is in a place where their ways meet, or has been let go
  // first there (turn.first: the nearer one when both came near, so that they don't both hesitate). Which places those are is
  // worked out the first time two ways are driven at once (a way is one truck's at a time: pick)
  const met = new Map(R.bays.concat(R.lots).map(r => [r, new Map()]))
  function meet(a, b) {
    let l = met.get(a).get(b)
    if (!l) {
      l = meetings(a, b).map(m => ({ ...m, turn: { first: null } })); met.get(a).set(b, l)
      met.get(b).set(a, l.map(m => ({ a: m.b, b: m.a, a1: m.b1, b1: m.a1, turn: m.turn })))
    }
    return l
  }
  function room(t) {
    let least = Infinity
    for (const q of list) {
      if (q === t || q.out) continue
      const l = meet(t.route, q.route)
      for (let i = 0; i < l.length; i++) {
        const m = l[i], d = m.a - t.s - TRUCK.front, e = m.b - q.s - TRUCK.front
        if (d > SEES || e > SEES || t.s - TRUCK.back > m.a1 || q.s - TRUCK.back > m.b1) { m.turn.first = null; continue }
        // (it is in it already, or has a stop to make before it)
        if (d < 0 || t.dwell >= 0 && t.route.stop < m.a) continue
        if (e > 0) {
          if (q.dwell >= 0 && q.route.stop < m.b) continue
          // (nobody waits for one that somebody stands before)
          if (q.honk > 3) m.turn.first = t; else m.turn.first ??= d < e || d === e && t.id < q.id ? t : q
          if (m.turn.first === t) continue
        }
        least = Math.min(least, d)
      }
    }
    return least
  }
  const o = [0, 0]
  function blocked(t, x, z, r, reach) {
    if (Math.hypot(x - t.x, z - t.z) > reach + 14) return false
    for (let d = 1.5; d < reach; d += 1.5) { at(t.route, t.s + TRUCK.front + d, o); if (Math.hypot(o[0] - x, o[1] - z) < TRUCK.half + .5 + r) return true }
    return false
  }
  return {
    list, bars, routes: R,
    // is something at (x, z) in a tanker's way, so near that it waits for it
    waits: (x, z, r = 1.2) => list.some(t => !t.out && t.v < .4 && !t.loading && blocked(t, x, z, r, 9)),
    // player: { x, z, y, r } or null; others: more that stands about, the same (cars somebody has left)
    update(dt, player = null, others = []) {
      dt = Math.min(dt, .1)
      const up = bars.map(() => false)
      for (const t of list) {
        if (t.out) { t.wait -= dt; if (t.wait > 0) continue
          // (none sets off on top of another that has just come or is about to leave)
          if (list.some(o2 => o2 !== t && !o2.out && (o2.s < 45 || o2.route.length - o2.s < 40))) { t.wait = 4; continue }
          t.out = false; t.s = 0; t.v = 7; t.dwell = 0; t.loading = false; pick(t); pose(t, true) }
        const r = t.route
        let want = 9.5
        // slower round the bends, among the bays and by the gate
        at(r, t.s + 14, f); at(r, t.s + 9, b); const h2 = Math.atan2(-(f[1] - b[1]), f[0] - b[0]); let turn = Math.abs(h2 - t.h); turn = Math.min(turn, Math.PI * 2 - turn)
        if (turn > .12) want = Math.max(3.2, 8 - turn * 7)
        r.bars.forEach((s, i) => { if (s === null) return; const d = s - t.s - TRUCK.front; if (d > -22 && d < 24) { up[i] = true; want = Math.min(want, 4.2); if (d > 0 && bars[i] < .85) want = Math.min(want, Math.sqrt(Math.max(0, d - 2.5)) * 1.7) } })
        if (t.dwell >= 0 && t.s < r.stop + .2) { const d = r.stop - t.s; if (d < 30) want = Math.min(want, Math.max(.25, Math.sqrt(Math.max(0, d)) * 1.6)); if (d < .3) { if (!t.loading) { t.loading = true; t.dwell = t.bay ? 24 + rnd() * 22 : 40 + rnd() * 70 } } }
        if (t.loading) { want = 0; t.dwell -= dt; if (t.dwell <= 0) { t.loading = false; t.dwell = -1; t.s = Math.max(t.s, r.stop + .25) } }
        // (where another's way meets its own they go one at a time)
        const clear = room(t); if (clear < SEES) want = Math.min(want, Math.sqrt(Math.max(0, clear - 1.5)) * 1.7)
        // (whoever is ahead: trucks, seen at their front, middle and back; after a long wait the one with the lower number goes)
        const reach = 7 + t.v * 1.6
        let by = false
        for (const q of list) if (q !== t && !q.out && !(t.stuck > 14 && t.id < q.id)) { const c = Math.cos(q.h), s = Math.sin(q.h), ct = Math.cos(q.th), st = Math.sin(q.th); if (blocked(t, q.x + c * 8, q.z - s * 8, 1.2, reach) || blocked(t, q.x + c * 2, q.z - s * 2, 1.2, reach) || blocked(t, q.tx + ct * 6, q.tz - st * 6, 1.2, reach) || blocked(t, q.tx - ct * 1, q.tz + st * 1, 1.2, reach)) { by = true; break } }
        const me = !!player && player.y < 3 && blocked(t, player.x, player.z, player.r ?? .7, reach) || others.some(o2 => o2.y < 3 && blocked(t, o2.x, o2.z, o2.r, reach))
        if (by || me) want = 0
        t.stuck = by && !t.loading ? t.stuck + dt : 0
        t.honk = me && t.v < .3 ? (t.honk ?? 0) + dt : 0
        t.brake = want < t.v - .2
        t.v = want > t.v ? Math.min(want, t.v + 1.3 * dt) : Math.max(want, t.v - (by || me ? 7 : 3.4) * dt)
        t.s += t.v * dt
        if (t.s >= r.length - 14) { t.out = true; t.v = 0; t.wait = 20 + rnd() * 50; continue }
        pose(t)
      }
      for (let i = 0; i < bars.length; i++) bars[i] = Math.max(0, Math.min(1, bars[i] + (up[i] ? .6 : -.45) * dt))
    },
    // out of the way: the walker's circle pushed clear of every truck, driving or parked, into p; true if it was (foot: how
    // high over the feet at y a roof may be that somebody on foot gets up on)
    push(x, z, y, r, p, foot = null) {
      let hit = false
      p.x = x; p.z = z
      if (foot === null && y > 3.6) return false
      boxes(x, z, (cx, cz, h, half, w, top) => {
        if (foot !== null && top <= y + foot) return
        const c = Math.cos(h), s = Math.sin(h), dx = p.x - cx, dz = p.z - cz, u = dx * c - dz * s, v = dx * s + dz * c
        if (Math.abs(u) >= half + r || Math.abs(v) >= w + r) return
        const a = half + r - Math.abs(u), e = w + r - Math.abs(v); hit = true
        if (e < a) { const k = Math.sign(v || 1) * e; p.x += s * k; p.z += c * k } else { const k = Math.sign(u || 1) * a; p.x += c * k; p.z -= s * k }
      })
      return hit
    },
    // the roof under (x, z), no higher than feet, into o ({ y, vx, vz: how it goes }); true if there is one
    under(x, z, feet, o) {
      let hit = false
      boxes(x, z, (cx, cz, h, half, w, top, v) => {
        const c = Math.cos(h), s = Math.sin(h), dx = x - cx, dz = z - cz
        if (top > feet || hit && top <= o.y || Math.abs(dx * c - dz * s) > half + UP.ledge || Math.abs(dx * s + dz * c) > w + UP.ledge) return
        hit = true; o.y = top; o.vx = c * v; o.vz = -s * v
      })
      return hit
    },
  }
}
