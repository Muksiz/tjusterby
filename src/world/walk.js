// First person on the map (issue #308): walking on the ground and driving a car, with no DOM or three.js, for the
// tests. index.js draws it: the camera at the walker's eyes, or behind the car.
//
// - solidGrid(list): what neither the walker nor the car goes through (the houses, the landmarks' and sites' parts),
//   oriented boxes ({ x, z, w, d, a }: w along the box's own x, d along its z, turned a about y as three.js turns an
//   object) and circles ({ x, z, r }), in a grid. push(x, z, r, out) slides a circle out of them; hit(x, z, r).
// - createSurface({ ground, roads }): the height underfoot: the ground, or a road's surface on it, a bridge's deck over
//   the water or another road (the highest one no higher than the one asking can step up to, so a car under a bridge
//   stays under it).
// - walkStep(me, input, dt, env), driveStep(car, input, dt, env): one frame of each, kept out of the solids, the deep
//   water, off slopes too steep to climb and drops too deep to step down, and on the board (env: walkEnv's shape).
// - chaseStep(cam, car, dt, env): the follow camera close behind the car, pulled in front of a wall or a hill between.
// - zoomWheel(gate, ...): when zooming in on the map has gone far enough to step down into first person; leaveGate
//   keeps it from happening again at once after Esc.
import { M5, pull, createBox, boxStep } from './m5drive.js'

// The walker: eye height, body radius, speeds (units a second; a unit is about 1.35 m of the models), the steepest
// grade climbed, the highest step up (a kerb, a deck's edge) and the deepest step down
export const WALKER = { eye: 1.35, r: .35, speed: 3.2, run: 8, grade: 1.3, step: .5, drop: 2.5 }
// km/h for a speed in units a second (a unit is about 1.35 m)
export const KMH = 1.35 * 3.6
// The car (an M5: m5drive.js has its gearbox and its pull): two circles of radius r, axle in front of and behind its
// middle; wheelbase; top speed forward and back (305 and about 35 km/h); reversing, braking,
// coasting (rolling and drag); the steering's lock at a standstill and the speed (steerV) at which it is halved, grip:
// the most sideways acceleration steering asks for at speed, and how fast the wheel follows the keys; grades, steps and
// drops as the walker's; bounce: how much of its speed a car keeps backwards off a wall it hits head on
export const CAR = {
  r: .95, axle: 1.35, wheelbase: 2.7, top: M5.top / KMH, back: 7, rev: 4.5, brake: 10.36 * 3.6 / KMH,
  coast: 1.2, drag: .0025, steer: .6, steerV: 5, grip: 9, grade: .7, step: .4, drop: 1.6, bounce: .2, side: .8,
}
// The follow camera: how far behind and above the car (back a little further at speed: far), the point it looks
// at (up from the car's middle and ahead of it), how fast it swings round behind the car as it turns (1/s), how fast
// it eases back out after something pulled it in (its share of the way a second), and how far it keeps clear of the
// ground and of walls. It moves with the car exactly and only its angle is eased, so the car stays still on screen
// whatever the speed or the frame rate. Its height rides on a softer spring of its own (ride, rad/s) over the car's,
// following how fast the car climbs eased at rise (1/s): steady up a grade, it rounds off the jolts the car takes where
// the road's line has corners.
export const CHASE = { back: 6.2, far: .2, up: 2.4, look: 1.3, ahead: 2.5, turn: 5, out: 1.5, clear: .45, r: .3, rise: 12, ride: 8 }
// the speed (km/h) from which it sits no further back
const FAR_AT = 200
// Deep water: the walker and the car go no deeper than this
export const DEEP = .5

const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// ---------- the solids ----------
// The biggest body pushed (the car's circles, the camera's ball): each item is filed in every cell within this of it,
// so a query looks in one cell only
const MAX_R = 1.2
export function solidGrid(list, C = 16) {
  const cells = new Map(), key = (i, j) => i * 131071 + j
  const items = []
  for (const o of list) {
    const circle = o.r != null && o.w == null
    const it = circle
      ? { x: o.x, z: o.z, r: o.r, c: 1, s: 0, hw: 0, hd: 0 }
      : { x: o.x, z: o.z, r: 0, c: Math.cos(o.a ?? 0), s: Math.sin(o.a ?? 0), hw: o.w / 2, hd: o.d / 2 }
    if (!(it.r > 0) && !(it.hw > 0 && it.hd > 0)) continue
    items.push(it)
    const R = (circle ? it.r : Math.hypot(it.hw, it.hd)) + MAX_R
    for (let i = Math.floor((o.x - R) / C); i <= Math.floor((o.x + R) / C); i++)
      for (let j = Math.floor((o.z - R) / C); j <= Math.floor((o.z + R) / C); j++) {
        const k = key(i, j)
        let cell = cells.get(k)
        if (!cell) { cell = []; cells.set(k, cell) }
        cell.push(it)
      }
  }
  // how far the circle (x, z, r) must move out of item it: into _p (x, z), or false if it is clear of it
  const _p = { x: 0, z: 0 }
  function out(it, x, z, r) {
    const dx = x - it.x, dz = z - it.z
    if (it.hw === 0) {
      const d2 = dx * dx + dz * dz, rr = it.r + r
      if (d2 >= rr * rr) return false
      const d = Math.sqrt(d2)
      if (d < 1e-9) { _p.x = rr; _p.z = 0; return true }
      _p.x = dx / d * (rr - d); _p.z = dz / d * (rr - d)
      return true
    }
    // (into the box's own frame: three.js turns (lx, lz) by a to (c lx + s lz, -s lx + c lz))
    const lx = it.c * dx - it.s * dz, lz = it.s * dx + it.c * dz
    const qx = clamp(lx, -it.hw, it.hw), qz = clamp(lz, -it.hd, it.hd)
    const ex = lx - qx, ez = lz - qz, d2 = ex * ex + ez * ez
    if (d2 >= r * r) return false
    let px, pz
    if (d2 > 1e-12) {
      const d = Math.sqrt(d2)
      px = ex / d * (r - d); pz = ez / d * (r - d)
    } else {
      // (the middle inside the box: out by the nearer side)
      const ox = it.hw - Math.abs(lx) + r, oz = it.hd - Math.abs(lz) + r
      if (ox < oz) { px = lx < 0 ? -ox : ox; pz = 0 } else { px = 0; pz = lz < 0 ? -oz : oz }
    }
    _p.x = it.c * px + it.s * pz; _p.z = -it.s * px + it.c * pz
    return true
  }
  return {
    count: items.length,
    // slides the circle (x, z, r) out of every solid it is in (twice round, for corners): the place into o ({ x, z });
    // returns how many it touched
    push(x, z, r, o) {
      let n = 0
      for (let pass = 0; pass < 2; pass++) {
        const cell = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
        if (!cell) break
        let moved = false
        for (let i = 0; i < cell.length; i++) if (out(cell[i], x, z, r)) { x += _p.x; z += _p.z; n++; moved = true }
        if (!moved) break
      }
      o.x = x; o.z = z
      return n
    },
    hit(x, z, r) {
      const cell = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      if (cell) for (let i = 0; i < cell.length; i++) if (out(cell[i], x, z, r)) return true
      return false
    },
  }
}

// ---------- the ground underfoot ----------
// ground(x, z): the ground as drawn; roads: the streets (roadgraph.js: each { line: [[x, z] with .y and maybe .w], w }).
// at(x, z, top): the highest of the ground and the road surfaces there that is no higher than top (the ground counts
// whatever its height: a hill is climbed or not by the grade); deck(y, x, z): whether y is a road's deck over the ground
export function createSurface({ ground, roads = [], segments, C = 8 }) {
  const cells = new Map(), key = (i, j) => i * 131071 + j
  let stamp = 0
  for (const r of roads) {
    const l = r.line, road = { stamp: 0, beside: 0, ends: 0 }
    for (let i = 0; i < l.length - 1; i++) {
      const a = l[i], b = l[i + 1]
      if (a.y == null || b.y == null) continue
      const hw = Math.max(a.w ?? r.w, b.w ?? r.w) / 2
      if (!(hw > 0)) continue
      const dx = b[0] - a[0], dz = b[1] - a[1]
      const p = { ax: a[0], az: a[1], ay: a.y, by: b.y, dx, dz, l2: dx * dx + dz * dz, hw2: hw * hw, road, gravel: (segments?.[b.seg]?.type ?? r.type) === 'grus' }
      for (let ci = Math.floor((Math.min(a[0], b[0]) - hw) / C); ci <= Math.floor((Math.max(a[0], b[0]) + hw) / C); ci++)
        for (let cj = Math.floor((Math.min(a[1], b[1]) - hw) / C); cj <= Math.floor((Math.max(a[1], b[1]) + hw) / C); cj++) {
          const k = key(ci, cj)
          let cell = cells.get(k)
          if (!cell) { cell = []; cells.set(k, cell) }
          cell.push(p)
        }
    }
  }
  return {
    ground,
    // (each road's height there: a segment's where the point is beside it, between its ends; the rounded ends of its
    // segments only where none of them is beside the point, on the outside of a bend. With the ends always counted, the
    // segment ahead, its end higher on a climb, won wherever segments are shorter than the road is wide: the motorway's
    // surface was a staircase, a jolt every 1.5 units under a car at speed)
    at(x, z, top = Infinity, contact = null) {
      // A bare height field (no road network) is a uniform test track.
      if (contact) contact.surface = roads.length ? 'ground' : 'asphalt'
      let best = ground(x, z), roadY = -Infinity
      const cell = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      if (!cell) return best
      const now = ++stamp
      for (let i = 0; i < cell.length; i++) {
        const p = cell[i], px = x - p.ax, pz = z - p.az
        const t = p.l2 ? (px * p.dx + pz * p.dz) / p.l2 : 0
        const u = t < 0 ? 0 : t > 1 ? 1 : t
        const ex = px - p.dx * u, ez = pz - p.dz * u
        if (ex * ex + ez * ez > p.hw2) continue
        const y = p.ay + (p.by - p.ay) * u
        if (y > top) continue
        const r = p.road
        if (r.stamp !== now) { r.stamp = now; r.beside = -Infinity; r.ends = -Infinity }
        if (u === t) {
          if (y > r.beside) { r.beside = y; r.gravel = p.gravel }
        } else if (y > r.ends) { r.ends = y; r.endGravel = p.gravel }
      }
      for (let i = 0; i < cell.length; i++) {
        const r = cell[i].road
        if (r.stamp !== now) continue
        const y = r.beside > -Infinity ? r.beside : r.ends
        if (contact && y >= best - .08 && y >= roadY) {
          roadY = y
          contact.surface = (r.beside > -Infinity ? r.gravel : r.endGravel) ? 'gravel' : 'asphalt'
        }
        if (y > best) best = y
      }
      return best
    },
    deck: (y, x, z) => y > ground(x, z) + .3,
  }
}

// env: { surface (createSurface's), solids (solidGrid's), water(x, z) (deep water there), bounds: { x0, z0, x1, z1 } }
const inBounds = (b, x, z) => !b || (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1)
// whether a body may stand at (x, z) at height y (deep water only under a deck)
const dry = (env, x, z, y) => !env.water?.(x, z) || env.surface.deck(y, x, z)

// the height at (x, z) for a body coming from height y0, h units away, by spec's rules (step, drop, grade), or NaN if
// it can't go there. (A frame's step is small: the grade is checked over probe ahead, along the way it goes (ux, uz))
function stepTo(env, x, z, y0, h, ux, uz, spec, probe) {
  const y = env.surface.at(x, z, y0 + spec.step + spec.grade * h)
  if (y - y0 > spec.step + spec.grade * h || y0 - y > spec.drop + spec.grade * h) return NaN
  if (probe > 0) {
    const ya = env.surface.at(x + ux * probe, z + uz * probe, y + spec.step + spec.grade * probe)
    if (ya - y > spec.step * .5 + spec.grade * probe) return NaN
  }
  return dry(env, x, z, y) ? y : NaN
}

// ---------- walking ----------
export const createWalker = (x, z, y, yaw = 0, pitch = 0) => ({ x, y, z, yaw, pitch, eyeY: y + WALKER.eye, blocked: false })

// The way the walker faces: forward (-sin yaw, -cos yaw), as the map's camera (keys.js) and a three.js camera turned
// yaw about y; right (cos yaw, -sin yaw)
const _o = { x: 0, z: 0 }
// one frame: input { f (1 forward, -1 back), s (1 right, -1 left), run }; returns whether it moved
export function walkStep(me, input, dt, env) {
  const len = Math.hypot(input.f, input.s)
  me.blocked = false
  if (len > 0 && dt > 0) {
    const v = (input.run ? WALKER.run : WALKER.speed) * dt / len
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw)
    const dx = (-sin * input.f + cos * input.s) * v, dz = (-cos * input.f - sin * input.s) * v
    if (!moveBody(me, dx, dz, WALKER.r, WALKER, env)) me.blocked = true
  }
  // (the eyes ease over a kerb or a step rather than jump)
  const to = me.y + WALKER.eye
  me.eyeY = dt > 0 && Math.abs(to - me.eyeY) < 2 ? me.eyeY + (to - me.eyeY) * (1 - Math.exp(-14 * dt)) : to
  return !me.blocked
}

// moves a round body at (b.x, b.z), standing at b.y, by (dx, dz): straight, else along x or z alone (sliding along a
// slope or the water's edge); the solids slide it along themselves. Returns whether it moved.
function moveBody(b, dx, dz, r, spec, env) {
  for (let k = 0; k < 3; k++) {
    const mx = k === 2 ? 0 : dx, mz = k === 1 ? 0 : dz
    if (k > 0 && (mx === 0 && mz === 0 || dx === 0 || dz === 0)) continue
    env.solids.push(b.x + mx, b.z + mz, r, _o)
    const x = _o.x, z = _o.z
    if (!inBounds(env.bounds, x, z) || env.solids.hit(x, z, r * .98)) continue
    const h = Math.hypot(x - b.x, z - b.z)
    if (h < 1e-9) return false
    const y = stepTo(env, x, z, b.y, h, (x - b.x) / h, (z - b.z) / h, spec, r + .25)
    if (y !== y) continue
    b.x = x; b.z = z; b.y = y
    return true
  }
  return false
}

// A free place for a body of radius r near (x, z): there, or the nearest on rings round it out to max; null if none
export function freeSpot(env, x, z, r, max = 40) {
  const ok = (x, z) => inBounds(env.bounds, x, z) && !env.solids.hit(x, z, r) && dry(env, x, z, env.surface.at(x, z))
  if (ok(x, z)) return { x, z }
  for (let d = 1; d <= max; d += 1) {
    const n = Math.max(8, Math.round(d * 2 * Math.PI / 1.5))
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d
      if (ok(px, pz)) return { x: px, z: pz }
    }
  }
  return null
}

// ---------- driving ----------
// heading h: the car's nose points (cos h, -sin h) on the ground, as a three.js model with its nose on +x turned h about
// y; so a walker facing yaw gets into a car heading yaw + π/2. v: its speed along that (below 0 backing); steer: the
// front wheels' angle (above 0 to the left); pitch and roll as drawn (nose up, right side up)
export const createCar = (x, z, y, h = 0) => ({ x, y, z, h, v: 0, slip: 0, skid: 0, surface: 'asphalt', wet: 0, winter: 0, grip: 1, lock: 0, steer: 0, pitch: 0, roll: 0, vy: 0, vp: 0, vr: 0, hit: 0, blocked: false, throttle: 0, box: createBox() })
export const carHeading = yaw => yaw + Math.PI / 2
export const walkerYaw = h => h - Math.PI / 2

// the most the front wheels turn at speed v: less the faster it goes, and at speed no more than the grip allows (a turn
// of radius wheelbase / tan(steer) at v asks for v² / radius sideways)
export const steerMax = v => Math.min(CAR.steer / (1 + Math.abs(v) / CAR.steerV), Math.atan(CAR.wheelbase * CAR.grip / (v * v)))

// A/D move a virtual rack between -1 and 1. Short taps use the fine
// centre of the curve. Unwinding and crossing centre take less time than
// winding on lock, particularly when catching the rear of the car.
export function steerStep(car, key, v, dt, handbrake = false) {
  const input = -clamp(key, -1, 1)
  const speed = Math.min(1, Math.abs(v) / 40)
  const catchSlide = v > 0 && input * car.slip < 0
  const reversing = input * car.lock < 0
  const rate = !input ? 5.8 : reversing ? 10 : catchSlide ? 6.5 : 1 / (.29 + .22 * speed)
  car.lock += clamp(input - car.lock, -rate * dt, rate * dt)
  const centre = .62 - .29 * speed
  const rack = car.lock * (centre + (1 - centre) * Math.abs(car.lock))
  const assist = !input && !handbrake && v > 3 ? clamp(car.slip * .52, -.24, .24) : 0
  car.steer = clamp(rack - assist * (1 - Math.abs(rack)), -1, 1) * steerMax(v)
}

// the acceleration for input { f (1 gas, -1 brake or reverse) } at speed v (units: a unit is 3.6 / KMH metres)
export function carAccel(f, v, pedal = 1) {
  if (f > 0) {
    if (v < 0) return CAR.brake
    return pull(v * KMH, pedal) * 3.6 / KMH
  }
  if (f < 0) return v > 0 ? -CAR.brake : -CAR.rev * pedal * Math.max(0, 1 + v / CAR.back)
  return 0
}

// one frame: input { f (W 1, S -1), s (A -1, D 1: the walker's sign, right positive) }. Returns whether it hit something
// (at speed in several short steps, so a thin wall is never jumped over between two frames)
export function driveStep(car, input, dt, env) {
  if (!(dt > 0)) return false
  env.surface.at(car.x, car.z, car.y + CAR.step, car)
  car.wet = clamp(env.wet ?? 0, 0, 1)
  car.winter = clamp(env.winter ?? 0, 0, 1)
  const base = car.surface === 'asphalt' ? 1 : car.surface === 'gravel' ? .74 : .61
  car.grip = base * (1 - .32 * car.wet) * (1 - .55 * car.winter)
  const n = Math.max(1, Math.ceil(60 * dt), Math.ceil(Math.abs(car.v) * dt / STRIDE))
  let hit = false
  for (let i = 0; i < n; i++) {
    const braking = input.f * car.v < 0
    hit = moveStep(car, input, dt / n, env) || hit
    if (braking && !car.v) break // never start reversing within the same braking frame
  }
  return hit
}
// the furthest the car moves in one step
const STRIDE = .6
function moveStep(car, input, dt, env) {
  // the speed: gas, brakes, reverse, and rolling to a stop
  let v = car.v
  const hand = input.handbrake
  boxStep(car.box, v * KMH, input.f, dt, hand)
  car.throttle = Math.sign(input.f) * car.box.drive
  const demand = carAccel(input.f, v, car.box.drive * (car.box.launch ? 1.075 : 1))
  const braking = demand * v < 0
  // Fit average braking to Car and Driver’s G90 stops from 70 and 100 mph.
  // Hold the fitted force beyond the measured range.
  const brake = CAR.brake - .00025 * Math.min(45, Math.abs(v) * KMH / 3.6) ** 2 * 3.6 / KMH
  const limit = (braking ? brake : CAR.grip) * car.grip
  const a = hand ? 0 : clamp(demand, -limit, limit)
  // (gas held at the top speed keeps it there)
  if (a || (!hand && input.f > 0)) v += a * dt
  else {
    const slow = (CAR.coast + CAR.drag * v * v + (hand ? 9 * car.grip : 0)) * dt
    v = Math.abs(v) <= slow ? 0 : v - Math.sign(v) * slow
  }
  // (braking stops at zero; holding the key on goes into reverse, or forward, from there)
  if (input.f < 0 && car.v > 0 && v < 0) v = 0
  if (input.f > 0 && car.v < 0 && v > 0) v = 0
  v = clamp(v, -CAR.back, CAR.top)
  steerStep(car, input.s, v, dt, hand)
  // Front grip limits the path. Soften the last third of the steering
  // range into understeer instead of turning excess lock into rear yaw.
  const speed = Math.abs(v), turn = v * Math.tan(car.steer) / CAR.wheelbase
  // AWD spreads drive torque, preserving more steering grip under power.
  const effort = Math.abs(a) / (braking ? CAR.brake : 2 * CAR.grip)
  const lateral = CAR.grip * car.grip * (hand ? .26 : Math.sqrt(Math.max(.22, 1 - effort * effort)))
  const maxTurn = lateral / Math.max(1, speed)
  const load = Math.abs(turn) / maxTurn
  const excess = Math.max(0, load - .7)
  const corner = Math.min(load, .7) + .3 * excess / (.3 + excess)
  const path = car.h - car.slip + Math.sign(turn) * corner * maxTurn * dt

  // Keep the rear planted through ordinary bends. Full power can nudge
  // it loose at the limit, but locking the rear wheels starts a drift.
  const rolling = clamp((speed - 2) / 6, 0, 1)
  const power = clamp((car.throttle - .7) / .3, 0, 1)
  const rear = hand ? Math.min(.8, load * .32) : .06 * power * clamp(load - 1, 0, 1)
  const target = Math.sign(turn) * rolling * rear * Math.min(1, 25 / Math.max(1, speed))
  const response = hand ? 5 + 2 * (1 - car.grip) : 2 + 3 * car.grip
  const slip = car.slip + (target - car.slip) * (1 - Math.exp(-dt * response))
  car.slip = slip
  const h = path + slip
  car.skid = Math.min(1, Math.abs(slip) * 1.8 + (hand || braking ? rolling * .64 : 0) +
    Math.max(0, Math.abs(demand) - limit) / CAR.grip + .3 * Math.max(0, Math.abs(turn) * speed / CAR.grip - .7))
  v *= Math.exp(-dt * Math.abs(slip) * .32)
  const fx = Math.cos(h), fz = -Math.sin(h), vx = Math.cos(path), vz = -Math.sin(path)
  const travel = (braking ? (car.v + v) * .5 : v) * dt
  let x = car.x + vx * travel, z = car.z + vz * travel, pushed = 0, px = 0, pz = 0
  for (let pass = 0; pass < 2; pass++) {
    let moved = false
    for (let sgn = 1; sgn >= -1; sgn -= 2) {
      const cx = x + fx * CAR.axle * sgn, cz = z + fz * CAR.axle * sgn
      if (env.solids.push(cx, cz, CAR.r, _o)) { x += _o.x - cx; z += _o.z - cz; px += _o.x - cx; pz += _o.z - cz; pushed++; moved = true }
    }
    if (!moved) break
  }
  car.blocked = false
  const moved = Math.hypot(x - car.x, z - car.z)
  const ok = inBounds(env.bounds, x, z) && !solidAt(env, x, z, fx, fz) && moved < 5 &&
    groundOk(car, env, x, z, fx, fz, v, moved)
  if (ok) {
    car.x = x; car.z = z; car.h = h
    if (pushed) {
      // (off a wall: the speed into it lost, some back off it head on; along it, it slides on)
      const pl = Math.hypot(px, pz) || 1, nx = px / pl, nz = pz / pl, into = (vx * nx + vz * nz) * Math.sign(v)
      if (into < 0) v *= 1 + into * (1 + CAR.bounce)
      car.hit = Math.max(car.hit, -into)
    }
  } else {
    car.blocked = true
    // (a slope too steep, deep water, a drop or the board's edge: it stops, turning on the spot only if that's clear)
    car.hit = Math.max(car.hit, Math.min(1, Math.abs(v) / 10))
    v = Math.abs(v) > 3 ? -v * CAR.bounce : 0
    if (!solidAt(env, car.x, car.z, fx, fz) && groundOk(car, env, car.x, car.z, fx, fz, 0, 0)) car.h = h
  }
  if (pushed || car.blocked || !v) car.slip = 0
  car.v = v
  car.hit = Math.max(0, car.hit - dt * 2)
  settle(car, env, dt)
  return pushed > 0 || car.blocked
}

// whether the car with its middle at (x, z), heading (fx, fz), is in a solid
const solidAt = (env, x, z, fx, fz) => env.solids.hit(x + fx * CAR.axle, z + fz * CAR.axle, CAR.r * .9) || env.solids.hit(x - fx * CAR.axle, z - fz * CAR.axle, CAR.r * .9)

// whether its wheels can stand at (x, z), moved h from where they are going at speed v: no step, drop or slope too
// steep at either axle, no deep water, and not climbing a grade too steep the way it goes
function groundOk(car, env, x, z, fx, fz, v, h) {
  const ax = CAR.wheelbase / 2, top = car.y + CAR.step + CAR.grade * (h + ax)
  const yf = env.surface.at(x + fx * ax, z + fz * ax, top), yb = env.surface.at(x - fx * ax, z - fz * ax, top)
  const y = (yf + yb) / 2
  if (y - car.y > CAR.step + CAR.grade * h || car.y - y > CAR.drop + CAR.grade * h) return false
  // (up the way it goes: the wheels ahead higher than those behind by more than the grade)
  const up = (yf - yb) / CAR.wheelbase * (v < 0 ? -1 : 1)
  if (h > 0 && up > CAR.grade) return false
  if (!dry(env, x + fx * ax, z + fz * ax, yf) || !dry(env, x - fx * ax, z - fz * ax, yb)) return false
  return true
}

// The car's springs: how stiff (rad/s; critically damped, so it settles without bouncing) for its height and for its
// pitch and roll
export const RIDE = { y: 14, tilt: 12 }

// A critically damped spring at x (speed v) after a target now at to, moving at tv: dt later. Exact for any dt, so it
// never overshoots or blows up on a long frame. Returns the new place; the new speed in _sp.v
const _sp = { v: 0 }
export function spring(x, v, to, tv, w, dt) {
  // (the error from where the target was at the frame's start, and its rate; e'' = -w² e - 2w e')
  const e0 = x - (to - tv * dt), ev0 = v - tv, c = ev0 + w * e0, k = Math.exp(-w * dt)
  _sp.v = tv + (ev0 - w * c * dt) * k
  return to + (e0 + c * dt) * k
}

// the car's height, pitch and roll from its wheels on the surface, on springs, as a car's suspension. The height's
// target moves as fast as the road climbs under the car (its speed times the slope between the axles), so it follows a
// grade with no lag, and where the grade changes (the road's line has corners: the motorway onto a bridge) it rises
// smoothly into the new one rather than being kicked at once: at 200 km/h a kick a frame was a jolt on screen
function settle(car, env, dt) {
  const ax = CAR.wheelbase / 2, fx = Math.cos(car.h), fz = -Math.sin(car.h), rx = -fz, rz = fx
  const top = car.y + CAR.step + 1
  const yf = env.surface.at(car.x + fx * ax, car.z + fz * ax, top), yb = env.surface.at(car.x - fx * ax, car.z - fz * ax, top)
  const yr = env.surface.at(car.x + rx * CAR.side, car.z + rz * CAR.side, top), yl = env.surface.at(car.x - rx * CAR.side, car.z - rz * CAR.side, top)
  const y = (yf + yb) / 2, pitch = Math.atan2(yf - yb, CAR.wheelbase), roll = Math.atan2(yr - yl, CAR.side * 2)
  if (!(dt > 0)) { car.y = y; car.pitch = pitch; car.roll = roll; car.vy = car.vp = car.vr = 0; return }
  car.y = spring(car.y, car.vy, y, car.v * (yf - yb) / CAR.wheelbase, RIDE.y, dt); car.vy = _sp.v
  car.pitch = spring(car.pitch, car.vp, pitch, 0, RIDE.tilt, dt); car.vp = _sp.v
  car.roll = spring(car.roll, car.vr, roll, 0, RIDE.tilt, dt); car.vr = _sp.v
}

// Where the walker gets out of the car: by the driver's door (the left), else the right, behind, in front, or the
// nearest free place
export function exitSpot(car, env) {
  const fx = Math.cos(car.h), fz = -Math.sin(car.h), rx = -fz, rz = fx
  for (const [u, w] of [[0, -1.8], [0, 1.8], [-3.2, 0], [3.2, 0]]) {
    const x = car.x + fx * u + rx * w, z = car.z + fz * u + rz * w
    if (inBounds(env.bounds, x, z) && !env.solids.hit(x, z, WALKER.r) && dry(env, x, z, env.surface.at(x, z, car.y + 1))) return { x, z }
  }
  return freeSpot(env, car.x, car.z, WALKER.r)
}

// ---------- the follow camera ----------
// cam: { x, y, z, tx, ty, tz (where it looks), orbit (turned round the car by the mouse), tilt, fresh (snap there);
// yaw: the heading it sits behind, eased after the car's; pull: how much of the way out it is (1: all, less when a
// wall or a hill is between) }
// It moves with the car exactly: easing its place after the car's would leave it a distance behind that depends on
// the frame's length, and at speed every uneven frame would jerk the car on screen. Only its angle is eased.
export const createChase = () => ({ x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, orbit: 0, tilt: 0, yaw: 0, pull: 1, base: 0, vb: 0, rate: 0, fresh: true })
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
// (the line from the car to where the camera would be, for blocked(u): set by chaseStep, no closure a frame)
const _l = { px: 0, py: 0, pz: 0, dx: 0, dy: 0, dz: 0, env: null }
function blocked(u) {
  const x = _l.px + _l.dx * u, y = _l.py + _l.dy * u, z = _l.pz + _l.dz * u
  return _l.env.solids.hit(x, z, CHASE.r) || y < _l.env.surface.at(x, z, y) + CHASE.clear
}
export function chaseStep(cam, car, dt, env) {
  const fx = Math.cos(car.h), fz = -Math.sin(car.h)
  const heading = car.h - .64 * (car.slip ?? 0)
  const fresh = cam.fresh || !(dt > 0)
  if (fresh) { cam.yaw = heading; cam.pull = 1; cam.base = car.y; cam.vb = cam.rate = car.vy ?? 0; cam.fresh = false }
  else {
    cam.yaw += wrap(heading - cam.yaw) * (1 - Math.exp(-CHASE.turn * dt))
    cam.rate += ((car.vy ?? 0) - cam.rate) * (1 - Math.exp(-CHASE.rise * dt))
    cam.base = spring(cam.base, cam.vb, car.y, cam.rate, CHASE.ride, dt); cam.vb = _sp.v
  }
  // behind the car, turned round it by the orbit, raised by the tilt; a little further back the faster it goes
  const a = cam.yaw + Math.PI + cam.orbit, bx = Math.cos(a), bz = -Math.sin(a)
  const sp = Math.min(1, Math.abs(car.v) * KMH / FAR_AT), dist = CHASE.back * (1 + CHASE.far * sp * sp)
  const back = dist * Math.cos(cam.tilt), up = CHASE.up + dist * Math.sin(cam.tilt)
  const px = car.x, py = cam.base + CHASE.look, pz = car.z
  _l.px = px; _l.py = py; _l.pz = pz; _l.dx = bx * back; _l.dy = up - CHASE.look; _l.dz = bz * back; _l.env = env
  // in front of a wall or a hill between it and the car: along the line from the car, stop where it would go in (the
  // first blocked step found, then narrowed down, so the camera doesn't jump a step at a time); pulled in at once,
  // eased back out
  const n = 20
  let t = 1
  for (let i = 1; i <= n; i++) {
    if (!blocked(i / n)) continue
    let lo = (i - 1) / n, hi = i / n
    for (let k = 0; k < 5; k++) { const m = (lo + hi) / 2; if (blocked(m)) hi = m; else lo = m }
    t = lo
    break
  }
  cam.pull = fresh || t < cam.pull ? t : Math.min(t, cam.pull + CHASE.out * dt)
  cam.x = px + _l.dx * cam.pull; cam.y = py + _l.dy * cam.pull; cam.z = pz + _l.dz * cam.pull
  _l.env = null
  const floor = env.surface.at(cam.x, cam.z, cam.y + 1) + CHASE.clear
  if (cam.y < floor) cam.y = floor
  cam.tx = car.x + fx * CHASE.ahead; cam.ty = py; cam.tz = car.z + fz * CHASE.ahead
  return cam
}

// ---------- into first person from the map ----------
// The map steps down into first person when the wheel keeps zooming in (PUSH px of deltaY, about three notches) with
// the camera already at its closest (within NEAR times controls.minDistance). After leaving (Esc), it stays off until
// the wheel has been still for QUIET s (and FRAMES frames, where the caller counts them: a frame slower than QUIET
// delivers the wheel events queued during it after a gap that is no rest) and the camera is further out than REARM
// times the closest: the rest of a trackpad's swipe, or the wheel still turning, doesn't take it straight back down.
export const ZOOM = { PUSH: 300, NEAR: 1.15, QUIET: .5, FRAMES: 3, REARM: 1.6, SPAN: 1 }
export const createGate = () => ({ armed: true, push: 0, wheelAt: -1e9, wheelFrame: -1e9, pushAt: -1e9 })
// a wheel event: dy its deltaY in px (below 0 zooms in), dist the camera's distance from what it looks at after it,
// min the closest it goes, t the time in s, f (optional) the frame's number. Returns true when it is time to go into
// first person.
export function zoomWheel(g, dy, dist, min, t, f) {
  const quiet = t - g.wheelAt > ZOOM.QUIET && (f === undefined || f - g.wheelFrame > ZOOM.FRAMES)
  g.wheelAt = t
  if (f !== undefined) g.wheelFrame = f
  if (!g.armed) {
    if (!(quiet && dist > min * ZOOM.REARM)) return false
    g.armed = true
  }
  if (dy >= 0 || dist > min * ZOOM.NEAR) { g.push = 0; return false }
  if (t - g.pushAt > ZOOM.SPAN) g.push = 0
  g.pushAt = t
  g.push += -dy
  if (g.push < ZOOM.PUSH) return false
  g.push = 0; g.armed = false
  return true
}
// left first person at time t (frame f): off until the wheel has been still a while
export function leaveGate(g, t, f) { g.armed = false; g.push = 0; g.wheelAt = t; if (f !== undefined) g.wheelFrame = f }
// a wheel event while in first person (or on the way back up to the map): it only keeps the gate shut
export function holdGate(g, t, f) { g.wheelAt = t; if (f !== undefined) g.wheelFrame = f }
// the wheel's deltaY in px, whatever its deltaMode (lines, pages)
export const wheelPx = e => e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1)

// Where a ray from o along d ({ x, y, z }, d need not be unit) first meets the ground (ground(x, z)), within max units
// along it: { x, y, z }, or null
export function rayGround(o, d, ground, max = 2000) {
  const len = Math.hypot(d.x, d.y, d.z)
  if (!(len > 0)) return null
  const ux = d.x / len, uy = d.y / len, uz = d.z / len
  const below = t => o.y + uy * t - ground(o.x + ux * t, o.z + uz * t)
  if (below(0) <= 0) return { x: o.x, y: ground(o.x, o.z), z: o.z }
  let prev = 0
  for (let t = .5; t <= max; t += t < 50 ? .5 : 2) {
    if (below(t) <= 0) {
      let lo = prev, hi = t
      for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (below(m) > 0) lo = m; else hi = m }
      const x = o.x + ux * hi, z = o.z + uz * hi
      return { x, y: ground(x, z), z }
    }
    prev = t
  }
  return null
}

// The map's camera when first person ends, standing back from (x, y, z) facing the way yaw does: { tx, ty, tz, x, y,
// z } (where it looks and where it is), dist away at polar angle phi
export function mapViewFrom(x, y, z, yaw, dist = 45, phi = .95) {
  const s = Math.sin(phi) * dist
  return { tx: x, ty: y, tz: z, x: x + Math.sin(yaw) * s, y: y + Math.cos(phi) * dist, z: z + Math.cos(yaw) * s }
}
