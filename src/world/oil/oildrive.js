// Näste's vans, trucks and bicycles at the refinery, as things to drive: who stands where, getting in and out, and one frame at the
// wheel or in the saddle over the same floors and solids the walker has (oilwalk.js). A ride's own frame: +x ahead, +z to
// its right, its heading h as rotation.y. What they look like is assets/oil/rides.js. A truck is its tractor, with the trailer
// after it (oilhaul.js). No DOM, no three.js (tests/oilrides.test.js, tests/oiltruckdrive.test.js).
import { BODY } from './oilwalk.js'
import { BIKES, VANS, bikesIn } from './oilstands.js'
import { GATE_AT, LOTS, pave } from './oilground.js'
import { UP, sideTops, topAt } from '../carride.js'
import { PARKED, TRACTOR, TRUCK } from './oiltrucks.js'
import { angleOf, behind, follow, seat, straight, wrap } from './oilhaul.js'
import { falling, freshWheelie, settleWheelie, steady, stepWheelie } from './oilwheelie.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (dt, k) => 1 - Math.exp(-dt * k)
export const KINDS = {
  // body: the circles it is made of, [ahead, radius]; wheels: [ahead, aside]; grade: how steep it climbs; up, down: kerbs
  // tops: how high it is along it, to be got up on (carride.js; as assets/oil/van.js draws it: tests/carjump.test.js)
  van: {
    tops: sideTops([[-2.66, 1.7], [-2.54, 2.28], [.5, 2.31], [1.16, 2.13], [1.98, 1.24], [2.56, 1.02], [2.66, .9]]),
    half: 2.66, wide: 1.01, tall: 2.38, front: 1.72, back: -1.5, track: .84, body: [[1.68, .98], [.56, .98], [-.56, .98], [-1.68, .98]], eye: [.44, 1.62, -.43], reach: 1.5,
    top: 23, reverse: 6.5, power: 5.2, brake: 10.5, grip: 8.2, lock: .62, grade: .36, up: .28, down: .4, rough: .62,
    turn: 1.5, roll: [.9, .07], aside: .16, exits: .6, revs: 4150, idle: .2, gears: [0, 4.6, 8.6, 13.4, 18.5, 30],
  },
  // the tractor of a tanker, its middle TRACTOR ahead of the whole truck's, and what it pulls (H: oilhaul.js; body there: how far
  // behind the kingpin). Some 40 tonnes when loaded: slow off the mark and slower to stop, a wheel to be wound round, and bends
  // to be taken wide
  truck: {
    tops: sideTops([[-3.8, TRUCK.tank], [.3, TRUCK.tank], [.5, TRUCK.cab], [3.8, TRUCK.cab]]),
    half: 3.8, wide: 1.7, tall: 5.4, front: 2.23, back: -2.6, track: 1.42, body: [[2.2, 1.6], [.75, 1.6], [-.75, 1.6], [-2.2, 1.6]], eye: [2.2, 3.02, -.82], reach: 1.5,
    top: 22.5, reverse: 3.6, power: 2, brake: 5.6, grip: 4.2, lock: .66, grade: .3, up: .3, down: .42, rough: .5,
    turn: .75, roll: [.3, .025], aside: .03, exits: 2.1, revs: 1900, idle: .315, gears: [0, 2.6, 4.2, 6.4, 9.2, 12.4, 16, 20.5, 27],
    H: { pin: TRUCK.kingpin - TRACTOR, axle: TRUCK.trailer, nose: 1.2, tail: 13.1, most: 1.35, track: 1.42, wide: 1.7, tall: 4.7, top: TRUCK.tank, body: [[1.4, 1.6], [3.7, 1.6], [6, 1.6], [8.3, 1.6], [10.4, 1.6], [11.5, 1.6]] },
  },
  // (faster than a runner, also in the grass: oilwalk.js BODY.run; the vans are still the fastest)
  bike: {
    half: .9, wide: .3, tall: 1.8, front: .56, back: -.56, track: 0, body: [[.52, .3], [-.45, .3]], eye: [-.12, 1.62, 0], reach: 1.35,
    top: 10.5, reverse: 1.1, power: 3.5, brake: 6.5, grip: 5.6, lock: .75, aside: .16, grade: .42, up: .2, down: .42, rough: .74,
  },
}
// A van's springs, old and soft, their dampers long gone: it heels over out of a bend, swings back past the upright and rocks on
// a while, about once a second. A truck's: heavy, slow and stiffer. give: radians for each m/s² (dive: braking, sway: bends);
// stiff, damp: the spring; most: where it hits the stops. road: how hard an even road rocks it (rough: the grass), waves: in how
// many radians a metre
export const SPRINGS = {
  van: { dive: { give: .0066, stiff: 52, damp: 4, most: .12 }, sway: { give: .0145, stiff: 30, damp: 2.3, most: .2 }, road: .011, rough: 2.4, waves: [.31, .53, .97] },
  truck: { dive: { give: .0085, stiff: 24, damp: 5, most: .07 }, sway: { give: .011, stiff: 15, damp: 3.6, most: .09 }, road: .0035, rough: 2.6, waves: [.21, .37, .7] },
}
export const WHEEL = { van: .355, bike: .345, truck: .67 }
// a point of a ride's in the world
export const outOf = (q, lx, lz, o = { x: 0, z: 0 }) => { const c = Math.cos(q.h), s = Math.sin(q.h); o.x = q.x + lx * c + lz * s; o.z = q.z - lx * s + lz * c; return o }
// a van's or a truck's revs a minute out of its q.rpm, as its dial shows them and its engine sounds (audio/vansound.js)
export const revsOf = q => q.K.revs * q.rpm
// what the engine's sound goes by (story/main.js), into m. The truck's is as big a six at half the revs: the same recording at
// twice of its, played at half its pace
export function motorOf(q, outside, m = {}) {
  const k = q.kind === 'truck' ? 2 : 1
  m.rpm = revsOf(q) * k; m.pitch = 1 / k; m.load = q.load; m.speed = Math.abs(q.v) / 23; m.slack = q.slack; m.outside = outside
  return m
}
// and the gear it is in, as one reads it: R, N or its number
export const gearOf = q => q.v < -.2 ? 'R' : Math.round(Math.abs(q.v) * 3.6) < 1 ? 'N' : String(q.gear)

// indoors(x, z, y, q): is that inside a house (no place for a van or a truck q). lots: the places in the truck park with a truck to
// take (oilground.js LOTS). env: createEnv()'s, without the rides in it. movers: [{ push(x, z, y, r, o) }...] what else moves there (trucks, people). racks: bicycle racks besides oilstands.js's
export function createRides({ env, movers = [], racks = [], gate = GATE_AT.x + 3.4, indoors = () => false, lots = PARKED } = {}) {
  const list = [], _p = { x: 0, z: 0 }, _q = { x: 0, z: 0 }, _w = { x: 0, z: 0 }, was = {}, _e = { land: 0, fell: false }, _k = { x: 0, z: 0 }
  const add = (kind, s) => list.push({ id: list.length, kind, K: KINDS[kind], home: s, x: s.x, z: s.z, h: s.h, y: 0, v: 0, steer: 0, pitch: 0, roll: 0, lean: 0, spin: 0, haul: 0, dive: 0, diveV: 0, sway: 0, swayV: 0, gone: 0, lights: false, brake: false, horn: 0, gear: 1, slack: 0, rpm: 0, load: 0, crank: 0, bump: 0, moved: false, idle: 0, blocking: 0, glide: null, ...freshWheelie(), ys: [0, 0, 0, 0], r: kind === 'bike' ? .7 : 1.6, th: 0, tx: 0, tz: 0, ty: 0, tp: 0, tr: 0, tsway: 0 })
  for (const s of VANS) add('van', s)
  for (const s of [...BIKES, ...bikesIn(racks)]) add('bike', s)
  // (last, so that the others keep their numbers in what has been saved)
  for (const i of lots) { const l = LOTS[i]; add('truck', { x: l.x, z: (l.z0 + l.z1) / 2 + TRACTOR, h: -Math.PI / 2, at: 'Lastbilsparkeringen' }) }

  // the wheels' floors at a pose, into ys; false if it can't stand there
  const ys = [0, 0, 0, 0]
  function stand(q, x, z, h, first = false) {
    const K = q.K, c = Math.cos(h), s = Math.sin(h), n = K.track ? 4 : 2, low = BODY.head - K.tall
    for (let i = 0; i < n; i++) {
      const lx = i < n / 2 ? K.front : K.back, lz = K.track ? i % 2 ? K.track : -K.track : 0, wx = x + lx * c + lz * s, wz = z - lx * s + lz * c, y0 = first ? env.ground(wx, wz) + .1 : q.ys[i], f = env.floorAt(wx, wz, y0, low)
      if (f === -Infinity || !first && (f - y0 > K.up || y0 - f > K.down)) return false
      ys[i] = f
    }
    const f = K.track ? (ys[0] + ys[1]) / 2 : ys[0], b = K.track ? (ys[2] + ys[3]) / 2 : ys[1]
    return first || Math.abs(f - b) / (K.front - K.back) < K.grade || Math.abs(f - b) <= Math.abs((K.track ? q.ys[0] + q.ys[1] - q.ys[2] - q.ys[3] : 2 * (q.ys[0] - q.ys[1])) / 2)
  }
  // the floor under a trailer's wheels, or -Infinity where they can't go
  function haulFloor(q) {
    const H = q.K.H; let a = 0
    for (const e of [-1, 1]) { behind(q, H, H.axle, e * H.track, _k); const f = env.floorAt(_k.x, _k.z, q.ty + .1, BODY.head - H.tall); if (f === -Infinity || f - q.ty > .5 || q.ty - f > .7) return -Infinity; a += f / 2 }
    return a
  }
  const settle = q => { for (let i = 0; i < 4; i++) q.ys[i] = ys[i] }
  // (pitch: the nose up; roll: the right side up, as the player's own car has it, walk.js)
  const level = (q, k) => {
    const K = q.K, Y = q.ys, f = K.track ? (Y[0] + Y[1]) / 2 : Y[0], b = K.track ? (Y[2] + Y[3]) / 2 : Y[1], L = K.front - K.back
    const y = b + (f - b) * -K.back / L, p = Math.atan2(f - b, L), r = K.track ? Math.atan2((Y[1] + Y[3] - Y[0] - Y[2]) / 2, K.track * 2) : 0
    q.y += (y - q.y) * k; q.pitch += (p - q.pitch) * k; q.roll += (r - q.roll) * k
    const H = K.H
    if (!H) return
    // (the trailer from the kingpin to its own wheels)
    const [l, m] = [-1, 1].map(e => { behind(q, H, H.axle, e * H.track, _k); const f = env.floorAt(_k.x, _k.z, q.ty + .1, BODY.head - H.tall); return f === -Infinity ? q.ty : f })
    q.ty += ((l + m) / 2 - q.ty) * k; q.tp += (Math.atan2(q.y + Math.sin(q.pitch) * H.pin - q.ty, H.axle) - q.tp) * k; q.tr += (Math.atan2(m - l, H.track * 2) - q.tr) * k
  }
  // is there room for it, moved (dx, dz) from where it stands
  function room(q, dx, dz) {
    for (const [lx, r] of q.K.body) {
      outOf(q, lx, 0, _p)
      const x = _p.x + dx, z = _p.z + dz
      env.pushWide(x, z, q.y + .32, q.y + q.K.tall, _p, r)
      if (Math.hypot(_p.x - x, _p.z - z) > .05 || push(x, z, q.y, r, _q, q)) return false
    }
    return stand(q, q.x + dx, q.z + dz, q.h)
  }
  // a van's or a truck's body on its springs for dt: acc ahead and side to the left, in m/s²; off: in the grass
  function rock(q, acc, side, off, dt) {
    const { dive: D, sway: S, road, rough, waves: [a, b, c] } = SPRINGS[q.kind], n = Math.ceil(dt / .02), m = dt / n, v = Math.abs(q.v)
    // (the road is never quite even: now one side is up, now the other)
    q.gone = (q.gone + v * dt) % 6283
    const g = q.gone, uneven = (Math.sin(g * a) + Math.sin(g * b + 1) + .7 * Math.sin(g * c + 2)) * road * (off ? rough : 1) * Math.min(1, v / 5)
    const nose = clamp(acc, -11, 6) * D.give, lean = clamp(side, -9, 9) * S.give + uneven
    for (let i = 0; i < n; i++) {
      q.diveV += ((nose - q.dive) * D.stiff - q.diveV * D.damp) * m; q.dive += q.diveV * m
      q.swayV += ((lean - q.sway) * S.stiff - q.swayV * S.damp) * m; q.sway += q.swayV * m
      if (Math.abs(q.dive) > D.most) { q.dive = Math.sign(q.dive) * D.most; q.diveV *= -.2 }
      if (Math.abs(q.sway) > S.most) { q.sway = Math.sign(q.sway) * S.most; q.swayV *= -.2 }
    }
    // (what is in the tank goes over after the cab)
    if (q.K.H) q.tsway += (q.sway * .8 - q.tsway) * ease(dt, 3)
  }
  const haulStraight = q => { if (!q.K.H) return; straight(q, q.K.H); q.ty = env.ground(q.tx, q.tz) }
  function park(q) { q.glide = null; const s = q.home; q.x = s.x; q.z = s.z; q.h = s.h; q.v = q.steer = q.lean = q.dive = q.sway = q.diveV = q.swayV = q.tsway = 0; q.moved = q.lights = q.brake = false; steady(q); q.blocking = q.idle = q.rpm = q.load = q.slack = 0; stand(q, q.x, q.z, q.h, true); settle(q); haulStraight(q); level(q, 1) }
  list.forEach(park)

  // the middle of a trailer, into o; and p out of the way of it, as push does
  const midOf = (q, o) => behind(q, q.K.H, (q.K.H.tail - q.K.H.nose) / 2, 0, o)
  function pushHaul(q, y, r, p, foot = null) {
    const H = q.K.H, half = (H.tail + H.nose) / 2
    midOf(q, _k)
    const dx = p.x - _k.x, dz = p.z - _k.z
    if (Math.abs(dx) > half + 2 || Math.abs(dz) > half + 2 || y > q.ty + H.top - .1 || y + BODY.head < q.ty || foot !== null && q.ty + H.top <= y + foot) return false
    const c = Math.cos(q.th), s = Math.sin(q.th), u = dx * c - dz * s, v = dx * s + dz * c, a = half + r - Math.abs(u), e = H.wide + r - Math.abs(v)
    if (a <= 0 || e <= 0) return false
    if (e < a) { const k = Math.sign(v || 1) * e; p.x += s * k; p.z += c * k } else { const k = Math.sign(u || 1) * a; p.x += c * k; p.z -= s * k }
    return true
  }
  // out of the way of every ride but `not`: a circle at (x, z), feet at y, into p; true if one was there
  // (foot: for somebody on foot, how high over their feet a van may be that they get up on it)
  function push(x, z, y, r, p, not = null, foot = null) {
    let hit = false
    p.x = x; p.z = z
    for (const q of list) {
      if (q === not) continue
      if (q.K.H && pushHaul(q, y, r, p, foot)) hit = true
      const dx = p.x - q.x, dz = p.z - q.z
      const far = q.K.half + 1.84
      if (Math.abs(dx) > far || Math.abs(dz) > far || y > q.y + q.K.tall - .1 || y + BODY.head < q.y) continue
      const c = Math.cos(q.h), s = Math.sin(q.h), u = dx * c - dz * s, v = dx * s + dz * c, a = q.K.half + r - Math.abs(u), e = q.K.wide * (q.kind === 'bike' ? .6 : 1) + r - Math.abs(v)
      if (a <= 0 || e <= 0 || foot !== null && q.K.tops && q.y + topAt(q.K.tops, clamp(u, -q.K.half, q.K.half), Math.tan(q.pitch)) <= y + foot) continue
      hit = true
      if (e < a) { const k = Math.sign(v || 1) * e; p.x += s * k; p.z += c * k } else { const k = Math.sign(u || 1) * a; p.x += c * k; p.z -= s * k }
    }
    return hit
  }

  // the top of the van or truck under (x, z), no higher than feet, into o ({ y, vx, vz }); true if there is one
  function under(x, z, feet, o) {
    let hit = false
    for (const q of list) {
      const T = q.K.tops, H = q.K.H, dx = x - q.x, dz = z - q.z, far = q.K.half + 1.84
      if (!T || q === rides.on) continue
      if (H) {
        midOf(q, _k)
        const tx = x - _k.x, tz = z - _k.z, tc = Math.cos(q.th), ts = Math.sin(q.th), top = q.ty + H.top
        if (Math.abs(tx * tc - tz * ts) < (H.tail + H.nose) / 2 + UP.ledge && Math.abs(tx * ts + tz * tc) < H.wide + UP.ledge && top <= feet && !(hit && top <= o.y)) { hit = true; o.y = top; o.vx = o.vz = 0 }
      }
      if (Math.abs(dx) > far || Math.abs(dz) > far) continue
      const c = Math.cos(q.h), s = Math.sin(q.h), u = dx * c - dz * s
      if (Math.abs(u) > q.K.half + UP.ledge || Math.abs(dx * s + dz * c) > q.K.wide + UP.ledge) continue
      const h = q.y + topAt(T, clamp(u, -q.K.half, q.K.half), Math.tan(q.pitch))
      if (h > feet || hit && h <= o.y) continue
      hit = true; o.y = h; o.vx = o.vz = 0
    }
    return hit
  }

  // the ride within reach of somebody on foot, the nearest
  function near(x, z, y) {
    let best = null, bd = 1e9
    for (const q of list) {
      const dx = x - q.x, dz = z - q.z
      if (Math.abs(dx) > q.K.half + 2.34 || Math.abs(dz) > q.K.half + 2.34 || Math.abs(y - q.y) > 1.2) continue
      const c = Math.cos(q.h), s = Math.sin(q.h), d = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - q.K.half), Math.max(0, Math.abs(dx * s + dz * c) - q.K.wide))
      if (d < q.K.reach && d < bd) { bd = d; best = q }
    }
    return best
  }
  // the trailer out of what it has run into, swung round its kingpin and the truck pushed along with it; true if it was free
  function haulFree(q, event) {
    const H = q.K.H
    let free = true
    for (const [d, r] of H.body) {
      behind(q, H, d, 0, _p)
      const px = _p.x, pz = _p.z
      env.pushWide(px, pz, q.ty + .32, q.ty + H.tall, _p, r)
      if (push(_p.x, _p.z, q.ty, r, _q, q)) { _p.x = _q.x; _p.z = _q.z }
      for (const o of movers) if (o.push(_p.x, _p.z, q.ty, r, _q)) { _p.x = _q.x; _p.z = _q.z }
      const ex = _p.x - px, ez = _p.z - pz, e = Math.hypot(ex, ez)
      if (e < .004) continue
      free = false
      const c = Math.cos(q.th), s = Math.sin(q.th), aside = ex * s + ez * c, on = ex * c - ez * s, go = Math.sign(q.v) * Math.cos(angleOf(q))
      q.th = wrap(q.th + clamp(aside / d, -.05, .05)); q.x += c * on; q.z -= s * on
      if (Math.abs(angleOf(q)) > H.most) q.th = wrap(q.h - Math.sign(angleOf(q)) * H.most)
      seat(q, H)
      if (on * go < 0) { const k = Math.min(1, Math.abs(on) / e); event.hit = Math.max(event.hit, Math.abs(q.v) * k); q.v *= 1 - k }
      // (along a wall it scrapes, and that costs too)
      else q.v *= .97
    }
    return free
  }
  // the side with more room to fall to: 1 left, -1 right
  const roomy = q => {
    const taken = e => { outOf(q, -.1, -e, _p); const { x, z } = _p; env.pushWide(x, z, q.y + .3, q.y + 1.2, _p, .4); return Math.hypot(_p.x - x, _p.z - z) }, l = taken(1), r = taken(-1)
    return Math.abs(l - r) > .02 ? l < r ? 1 : -1 : q.lean < 0 ? -1 : 1
  }
  // is there no wall and no shut door between (x, z) and the place `ahead` along the middle of the ride
  function clearTo(q, ahead, x, z) {
    const from = outOf(q, ahead, 0, { x: 0, z: 0 }), n = Math.ceil(Math.hypot(x - from.x, z - from.z) / .12)
    for (let i = 0; i <= n; i++) {
      const px = from.x + (x - from.x) * i / n, pz = from.z + (z - from.z) * i / n
      env.pushWide(px, pz, q.y + .9, q.y + 1.3, _p, .05)
      if (Math.hypot(_p.x - px, _p.z - pz) > .001 || movers.some(m => m.push(px, pz, q.y, .05, _w))) return false
    }
    return true
  }
  const rides = {
    list, push, under, near, park, on: null,
    // the ones that have been ridden, as JSON, and there again (story/resume.js)
    keep: () => list.filter(q => q.moved).map(q => ({ id: q.id, x: q.x, y: q.y, z: q.z, h: q.h, lights: q.lights, ...(q.K.H ? { th: q.th } : {}) })),
    back(kept) {
      for (const { id, x, y, z, h, lights, th } of kept) {
        const q = list[id]
        if (!q) continue
        Object.assign(q, { x, y, z, h, lights, moved: true }); q.ys.fill(y)
        if (q.K.H) { q.th = th ?? h; seat(q, q.K.H); q.ty = env.ground(q.tx, q.tz) }
        if (stand(q, x, z, h) || stand(q, x, z, h, true)) { settle(q); level(q, 1) }
      }
    },
    // (a van gives under whoever climbs in or out, on the driver's side; a truck hardly)
    enter(q) { rides.on = q; q.moved = true; q.idle = 0; steady(q); q.spent = true; if (q.kind !== 'bike') { q.lights = true; q.rpm = q.K.idle; q.swayV -= q.kind === 'van' ? .22 : .03 } return q },
    // out again: { x, z, y } a free place beside it, or null where there is none (it stands in something's way: try elsewhere)
    exit() {
      const q = rides.on, K = q.K, w = K.wide + .48, l = K.half + .5
      for (const [a, b] of q.kind !== 'bike' ? [[K.exits, -w], [K.exits, w], [-1, -w], [-1, w], [-l, 0], [l, 0]] : [[-.1, -w], [-.1, w], [-l, 0], [l, 0]]) {
        outOf(q, a, b, _p)
        const y = env.floorAt(_p.x, _p.z, q.y + .1)
        if (y === -Infinity || Math.abs(y - q.y) > .7) continue
        env.push(_p.x, _p.z, y, _q)
        if (Math.hypot(_q.x - _p.x, _q.z - _p.z) > .25) continue
        if (K.H && (_w.x = _q.x, _w.z = _q.z, pushHaul(q, y, BODY.r, _w)) || push(_q.x, _q.z, y, BODY.r, _w, q) || movers.some(m => m.push(_q.x, _q.z, y, BODY.r, _w))) continue
        // (and nothing between it and the ride: no wall is climbed through)
        if (!clearTo(q, clamp(a, -K.half + .3, K.half - .3), _q.x, _q.z)) continue
        rides.on = null; q.v = 0; q.brake = false; if (q.kind === 'van') q.swayV += .22; else if (q.kind === 'truck') q.swayV += .03; q.lights = q.lights && q.kind === 'bike'; q.rpm = q.load = 0
        return { x: _q.x, z: _q.z, y }
      }
      return null
    },
    // doors come together there (oilstory.js barred: from a to b through them, half wide): what is left standing between them glides
    // out of their way in secs, to the side where most of it is if there is room, or else to the other
    clear(way, a, b, half, secs) {
      for (const q of list) {
        if (q === rides.on) continue
        let on = -Infinity, back = -Infinity, mid = 0, hit = false
        for (const [lx, r] of q.K.body) {
          outOf(q, lx, 0, _p)
          const dx = _p.x - way.x, dz = _p.z - way.z, u = dx * way.ux + dz * way.uz
          if (Math.abs(dz * way.ux - dx * way.uz) < half + r && u > a - r && u < b + r) hit = true
          on = Math.max(on, b + r - u); back = Math.max(back, u - a + r); mid += u
        }
        if (!hit) continue
        const ways = mid > 0 ? [on, -back] : [-back, on], d = ways.find(d => room(q, way.ux * d, way.uz * d)) ?? ways[0]
        q.glide = { dx: way.ux * d, dz: way.uz * d, left: secs }
      }
    },
    // one frame of the one that is ridden. input: { f, s, run, jump, pull: what else turns the wheel, as s (a cat) }: Shift (run) is a van's and a truck's handbrake, as in the
    // player's own car; on a bicycle it lifts the front wheel (oilwheelie.js), and Space (jump) brakes. Returns { hit: how hard it struck,
    // gate: true at the way out, folds: true where a truck backs its trailer so far round that it goes no further, land: how hard a lifted front wheel came down, fell: true as the bicycle falls over }
    drive(input, dt) {
      const q = rides.on, K = q.K, van = q.kind !== 'bike', H = K.H, event = { hit: 0, gate: false, land: 0, fell: false }, down = !van && falling(q)
      // (the first frame after the game stood still can have no time in it. Dividing by that, one that stood still got a speed
      // that is no number, then its headlights a place that is none, and everything they could light went black for good)
      if (!(dt > 0)) return event
      dt = Math.min(dt, .1)
      const f = down ? 0 : input.f || 0, off = pave(q.x, q.z) > .6 && Math.abs(q.y - env.ground(q.x, q.z)) < .3, slope = Math.sin(q.pitch)
      const top = K.top * (off ? K.rough : 1) * (van || slope <= 0 ? 1 : clamp(1 - slope * 3.4, .3, 1)), v0 = q.v
      const stop = (van ? input.run : input.jump) ? K.brake * (van ? .85 : 1) : 0, slide = down ? 7 : stop
      let a = 0
      // (a truck pulls nothing while it changes gear)
      if (f > 0) a = q.v < -.2 ? K.brake : q.v < top ? K.power * (1 - .72 * clamp(q.v / top, 0, 1)) * (H ? 1 - q.slack : 1) : -2.2
      else if (f < 0) a = q.v > .2 ? -K.brake : q.v > -K.reverse ? -K.power * .55 : 0
      // (rolling to a stop by itself; downhill it rolls)
      else a = -Math.sign(q.v) * Math.min(Math.abs(q.v) / dt, (van ? K.roll[0] : .42) + Math.abs(q.v) * (van ? K.roll[1] : .05) + (off ? .8 : 0)) - (Math.abs(q.v) > .4 ? 9.8 * slope * .5 : 0)
      q.v += a * dt
      if (slide) q.v -= Math.sign(q.v) * Math.min(Math.abs(q.v), slide * dt)
      q.brake = !!stop || f < 0 && v0 > .2 || f > 0 && v0 < -.2
      if (!van) {
        stepWheelie(q, !!input.run, q.brake, dt, () => roomy(q), _e)
        event.land = _e.land; event.fell = _e.fell
        if (_e.fell) q.v *= .3
      }
      q.load += ((f > 0 ? 1 : f < 0 && q.v < 0 ? .6 : 0) - q.load) * ease(dt, 7)
      // the wheels turned: less the faster it goes, so it never asks for more than the tyres hold
      const L = K.front - K.back, most = Math.min(K.lock, Math.atan(K.grip * .82 * L / Math.max(1, q.v * q.v))), want = down ? 0 : -clamp((input.s || 0) + (input.pull || 0), -1, 1) * most * (1 - .5 * clamp(q.up * 3, 0, 1))
      q.steer += clamp(want - q.steer, -dt * (van ? K.turn : 2.6), dt * (van ? K.turn : 2.6)); q.steer = clamp(q.steer, -Math.max(most, Math.abs(q.steer) - dt * 3), Math.max(most, Math.abs(q.steer) - dt * 3))
      const n = Math.max(1, Math.ceil(Math.abs(q.v) * dt / .22))
      let rate = 0
      for (let i = 0; i < n; i++) {
        const d = q.v * dt / n
        if (!d) break
        was.x = q.x; was.z = q.z; was.h = q.h; was.th = q.th; was.tx = q.tx; was.tz = q.tz
        // (round the back axle)
        const turn = d * Math.tan(q.steer) / L; rate = turn / (dt / n)
        const bx = q.x + Math.cos(q.h) * K.back, bz = q.z - Math.sin(q.h) * K.back, m = q.h + turn / 2
        q.h += turn; q.x = bx + Math.cos(m) * d - Math.cos(q.h) * K.back; q.z = bz - Math.sin(m) * d + Math.sin(q.h) * K.back
        let free = false, folds = false
        if (H) folds = !follow(q, H, d < 0)
        for (let pass = 0; pass < 4 && !free && !folds; pass++) {
          free = true
          for (const [lx, r] of K.body) {
            outOf(q, lx, 0, _p)
            const px = _p.x, pz = _p.z
            env.pushWide(px, pz, q.y + (van ? .32 : .24), q.y + K.tall, _p, r)
            if (push(_p.x, _p.z, q.y, r, _q, q)) { _p.x = _q.x; _p.z = _q.z }
            for (const o of movers) if (o.push(_p.x, _p.z, q.y, r, _q)) { _p.x = _q.x; _p.z = _q.z }
            if (_p.x < gate + r && Math.abs(_p.z - GATE_AT.z) < 40) { _p.x = gate + r; event.gate = true }
            const ex = _p.x - px, ez = _p.z - pz, e = Math.hypot(ex, ez)
            if (e < .004) continue
            free = false
            q.x += ex; q.z += ez
            // (struck ahead of or behind its middle it is turned aside, and it loses what it had into the thing)
            const c = Math.cos(q.h), s = Math.sin(q.h), aside = ex * s + ez * c, along = (ex * c - ez * s) / e
            q.h -= clamp(aside * lx * K.aside, -.05, .05)
            if (q.v * along < 0) { event.hit = Math.max(event.hit, Math.abs(q.v * along)); q.v *= 1 - Math.min(1, Math.abs(along) * 1.1); if (Math.abs(along) > .75 && event.hit > 2) q.v = -Math.sign(d) * Math.min(1.1, event.hit * .1) }
          }
          if (H && !haulFree(q, event)) free = false
        }
        if (free && !(van && (indoors(outOf(q, K.half, 0, _p).x, _p.z, q.y, q) || indoors(outOf(q, -K.half, 0, _p).x, _p.z, q.y, q) || H && indoors(behind(q, H, H.tail, 0, _p).x, _p.z, q.y, q))) && !(H && haulFloor(q) === -Infinity) && stand(q, q.x, q.z, q.h)) { settle(q); q.spin += d / WHEEL[q.kind]; if (H) q.haul += ((q.tx - was.tx) * Math.cos(q.th) - (q.tz - was.tz) * Math.sin(q.th)) / WHEEL.truck; if (f > 0) q.crank += d / WHEEL[q.kind] * .42; continue }
        // (no room: back to where it stood)
        if (!folds) event.hit = Math.max(event.hit, Math.abs(q.v))
        if (folds) event.folds = true
        q.x = was.x; q.z = was.z; q.h = was.h; q.th = was.th; q.tx = was.tx; q.tz = was.tz; q.v = 0
        break
      }
      q.h = Math.atan2(Math.sin(q.h), Math.cos(q.h))
      const y0 = q.y, p0 = q.pitch, r0 = q.roll
      level(q, ease(dt, van ? 12 : 18))
      q.bump = (q.y - y0) / Math.max(dt, .001)
      // the springs: the nose dips under braking, the body leans out of the bends; a bicycle leans into them
      const acc = (q.v - v0) / Math.max(dt, .001), side = q.v * rate
      if (van) {
        // (where the wheels tip, over a kerb, the body comes after)
        q.dive -= (q.pitch - p0) * .5; q.sway += (q.roll - r0) * .6
        rock(q, acc, side, off, dt)
        const s = Math.abs(q.v)
        const gear = q.gear
        const G = K.gears
        while (q.gear < G.length - 1 && s > G[q.gear] * .97) q.gear++
        while (q.gear > 1 && s < G[q.gear - 1] * .74) q.gear--
        // (the clutch is down for a moment; nothing but the engine's sound knows of it)
        q.slack = q.gear === gear ? Math.max(0, q.slack - dt / .34) : 1
        const revs = H ? Math.max(K.idle, s / G[q.gear] * .95) : Math.max(.17, .2 + s / G[q.gear] * .72 - (q.gear > 1 ? .06 : 0))
        q.rpm += (revs + q.load * .05 - q.rpm) * ease(dt, H ? 4 : 6)
      } else q.lean += (clamp(Math.atan(side / 9.8) + (Math.abs(q.v) < .3 ? -.09 : 0), -.55, .55) - q.lean) * ease(dt, 6)
      if (event.hit < .6) event.hit = 0
      return event
    },
    // everything else about them. far: how far off the rider must be before one that stands in a tanker's way is driven home
    update(dt, at, blocks = null) {
      for (const q of list) {
        if (q.horn > 0) q.horn -= dt
        if (q.glide) {
          const g = q.glide, k = Math.min(1, dt / g.left), mx = g.dx * k, mz = g.dz * k
          q.x += mx; q.z += mz; q.tx += mx; q.tz += mz; g.dx -= mx; g.dz -= mz; g.left -= dt
          if (stand(q, q.x, q.z, q.h)) settle(q)
          level(q, 1)
          if (k === 1) q.glide = null
        }
        if (q === rides.on || !q.moved) continue
        if (!q.brake && q.kind === 'bike') { q.lean += (-.09 - q.lean) * ease(dt, 6); q.steer += (.3 - q.steer) * ease(dt, 4) } else if (q.kind !== 'bike' && dt > 0 && Math.abs(q.sway) + Math.abs(q.dive) + Math.abs(q.swayV) + Math.abs(q.diveV) > 1e-4) rock(q, 0, 0, false, Math.min(dt, .5))
        q.idle += dt; settleWheelie(q, dt)
        if (blocks?.(q)) q.blocking += dt; else q.blocking = 0
        if (q.blocking > 12 && Math.hypot(at.x - q.x, at.z - q.z) > 30) park(q)
      }
    },
  }
  return rides
}
