// First person on the map (issue #308): walking on the ground and driving a car, with no DOM or three.js, for the
// tests. index.js draws it: the camera at the walker's eyes, or behind the car.
//
// - solidGrid(list): what neither the walker nor the car goes through (the houses, the landmarks' and sites' parts),
//   oriented boxes ({ x, z, w, d, a }: w along the box's own x, d along its z, turned a about y as three.js turns an
//   object) and circles ({ x, z, r }), in a grid. push(x, z, r, out) slides a circle out of them; hit(x, z, r). One with a
//   top is only as high as that: push with a feet height passes over it, over(x, z, ...) is the top one stands on (not with
//   stand: false). One with a base hangs that high: push with a head height passes under it, under(x, z, ...) is its underside.
// - createSurface({ ground, roads, shapes }): the height underfoot: the ground, or a road's or a junction's surface on it,
//   a bridge's deck over the water or another road (the highest one no higher than the one asking can step up to, so a car under a bridge
//   stays under it).
// - walkStep(me, input, dt, env), driveStep(car, input, dt, env): one frame of each, kept out of the solids, off slopes
//   too steep to climb and drops too deep to step down, and on the board (env: walkEnv's shape). The walker stays out of
//   deep water; the car goes in, though not off a bridge or on to ice, and there sink.js has it.
// - chaseStep(cam, car, dt, env): the follow camera close behind the car, pulled in front of a wall or a hill between.
import { finish } from './slices.js'
import { LEGS, createLegs, legsStep, legsFall, legsFloor, legsPace } from './legs.js'
import { nodeTriangles } from './roadgeom.js'
import { islandAt } from './roundabouts.js'
import { UP, topAt, glideStep } from './carride.js'
import { rock } from './rocking.js'
import { angleOf, behind, follow, seat, straight, wrap } from './oil/oilhaul.js'
import { freshWheelie } from './oil/oilwheelie.js'
import { AVANT, BIKE, M5, PASSAT, S1000RR, SUPRA, TRUCK, VAN, drivetrain, pull, createBox, boxStep, cancelCruise, cruisePedal } from './m5drive.js'
import { castor, tyreStep } from './tyres.js'

// The walker: eye height, body radius, speeds (units a second; a unit is about 1.35 m of the models), the steepest
// grade climbed, the highest step up (a kerb, a deck's edge) and the deepest step down
// (jump, gravity, low, slow: legs.js, in units; a little springier than in the house)
export const WALKER = { jump: 2.9, gravity: 7.3, low: .52, slow: LEGS.slow, eye: 1.35, r: .35, speed: 3.2, run: 8, grade: 1.3, step: .5, drop: 2.5 }
// km/h for a speed in units a second (a unit is about 1.35 m)
export const KMH = 1.35 * 3.6
// The car (an M5: m5drive.js has its gearbox and its pull): two circles of radius r, axle in front of and behind its
// middle; wheelbase; top speed forward and back (380 and about 35 km/h); reversing, braking,
// coasting (rolling and drag); the steering's lock at a standstill and the speed (steerV) at which it is halved, grip:
// the most sideways acceleration steering asks for at speed, and how fast the wheel follows the keys; grades, steps and
// drops as the walker's; bounce: how much of its speed a car keeps backwards off a wall it hits head on; wheels: where the
// model's stand (the front axle, the rear one, how far out: src/assets/vehicles/); belly: how high its underside is
export const CAR = {
  id: 'm5', awd: true,
  r: .95, axle: 1.35, wheelbase: 2.7, top: M5.top / KMH, back: 7, rev: 4.5, brake: 15.0 * 3.6 / KMH, brakeFade: .00012,
  coast: 1.2, drag: .0025, steer: .62, steerV: 9.0, grip: 16.0, steerQuick: 1.08, rideScale: 1, squatScale: 1, rollScale: 1,
  grade: .7, step: .4, drop: 1.6, bounce: .2, side: .8, wheels: [1.44, -1.265, .75], belly: .13,
}
// Toyota GR Supra 3.0 (A90): shorter wheelbase, lighter RWD coupe, sharper brakes and cornering grip.
// press: how much harder the air presses it on to the road at speed, as a share of its grip in bends (gripAt)
export const SUPRA_CAR = {
  id: 'supra', awd: false,
  r: .88, axle: 1.11, wheelbase: 2.223, top: SUPRA.top / KMH, back: 7, rev: 4.5, brake: 15.8 * 3.6 / KMH, brakeFade: .00009,
  coast: 1.05, drag: .0022, steer: .65, steerV: 10.5, grip: 17.5, press: .25, steerQuick: 1.22, rideScale: 1.16, squatScale: .72, rollScale: .68,
  grade: .7, step: .4, drop: 1.6, bounce: .2, side: .74, wheels: [1.152, -1.071, .72], belly: .12,
}
// The Avant (B5 A4 quattro): narrower tyres and a little softer springs than the Supra's, its steering nearly as quick. quattro: the same pull at both ends, always; on the road they hold, and on
// snow, gravel and grass all four wheels let go together (tyres.js). slick: how much of the usual grip its hard road tyres have on
// gravel and grass
export const AVANT_CAR = {
  id: 'avant', awd: true, quattro: true, slick: .64,
  r: .86, axle: 1.2, wheelbase: 2.349, top: AVANT.top / KMH, back: 7, rev: 4, brake: 13.4 * 3.6 / KMH, brakeFade: .00012,
  coast: 1.1, drag: .0025, steer: .65, steerV: 10.3, grip: 15.2, steerQuick: 1.2, rideScale: 1.02, squatScale: .92, rollScale: .95,
  grade: .75, step: .4, drop: 1.6, bounce: .2, side: .72, wheels: [1.161, -1.188, .67], belly: .15,
}
// The Passat (B8 Variant 4Motion): a family car, comfortable, heavier on its feet than the others and safe in a bend
export const PASSAT_CAR = {
  id: 'passat', awd: true,
  r: .9, axle: 1.26, wheelbase: 2.511, top: PASSAT.top / KMH, back: 7, rev: 4, brake: 13.6 * 3.6 / KMH, brakeFade: .00012,
  coast: 1.1, drag: .0025, steer: .64, steerV: 9.4, grip: 14.6, steerQuick: 1.05, rideScale: .96, squatScale: 1, rollScale: 1.05,
  grade: .75, step: .4, drop: 1.6, bounce: .2, side: .78, wheels: [1.341, -1.17, .71], belly: .15,
}
// Näste's van: tall, soft and slow to turn (rocks: its body on the springs of rocking.js)
export const VAN_CAR = {
  id: 'van', awd: false, rocks: true,
  r: .9, axle: 1.48, wheelbase: 2.9, top: VAN.top / KMH, back: 5, rev: 3.4, brake: 9.4 * 3.6 / KMH, brakeFade: .00012,
  coast: 1.2, drag: .003, steer: .6, steerV: 8, grip: 8.6, steerQuick: .72, rideScale: .8, squatScale: 0, rollScale: 0,
  grade: .7, step: .4, drop: 1.6, bounce: .2, side: .76, wheels: [1.548, -1.35, .756], belly: .16,
}
// BMW S1000RR (K67): 999cc inline-4 superbike. Leans deep into corners, carves cleanly (rolls: true in tyreStep
// so it does not drift sideways like a four-wheel car), pops controllable wheelies on Shift (motowheelie.js),
// and supports rear wheelspin/burnouts with DTC OFF as well as crash recovery.
export const S1000RR_CAR = {
  id: 's1000rr', awd: false, leans: true, moto: true, rolls: true, out: 1.05,
  r: .38, axle: .65, wheelbase: 1.314, top: S1000RR.top / KMH, back: 1.6, rev: 1.8, brake: 16.0 * 3.6 / KMH, brakeFade: .00007,
  coast: .85, drag: .0023, steer: .62, steerV: 11.8, grip: 18.2, steerQuick: 1.45, rideScale: 1.3, squatScale: 1.55, rollScale: 0,
  grade: .75, step: .4, drop: 1.6, bounce: .18, side: .28, wheels: [.666, -.648, .14], belly: .16,
}
// and the bicycle (leans: into the bends; noCrash: it is not wrecked by anything). out: how far to its side one gets off
export const BIKE_CAR = {
  id: 'bike', awd: false, leans: true, noCrash: true, rolls: true, out: .95,
  r: .34, axle: .46, wheelbase: 1.008, top: BIKE.top / KMH, back: 1.1, rev: 1.6, brake: 6.5 * 3.6 / KMH, brakeFade: 0,
  coast: .5, drag: .002, steer: .72, steerV: 4.6, grip: 5, steerQuick: 1.2, rideScale: 1.3, squatScale: 0, rollScale: 0,
  grade: .7, step: .4, drop: 1.6, bounce: .1, side: .1, wheels: [.504, -.504, .1], belly: .2,
}
// and Näste's truck, as big as the tankers on the roads (SIZE: units a metre of the refinery's, oil/oildrive.js KINDS.truck): its
// tractor, with the trailer H after it (oil/oilhaul.js). mass: against that of a car, which it shoves aside
const SIZE = .7 / 1.35
export const TRUCK_CAR = {
  id: 'truck', awd: false, rocks: true, rolls: true, size: SIZE, mass: 7,
  r: 1.6 * SIZE, axle: 2.2 * SIZE, wheelbase: 4.83 * SIZE, top: TRUCK.top / KMH, back: 2.7, rev: 1.5, brake: 5.8 * 3.6 / KMH, brakeFade: .00012,
  coast: 1, drag: .002, steer: .66, steerV: 6.5, grip: 5, steerQuick: .5, rideScale: .7, squatScale: 0, rollScale: 0,
  grade: .7, step: .4, drop: 1.6, bounce: .08, side: 1.42 * SIZE, wheels: [2.23 * SIZE, -2.6 * SIZE, 1.42 * SIZE], belly: .24,
  H: { pin: -1.73 * SIZE, axle: 10.97 * SIZE, nose: 1.2 * SIZE, tail: 13.1 * SIZE, most: 1.35, track: 1.42 * SIZE, r: 1.6 * SIZE, body: [1.4, 3.7, 6, 8.3, 10.4, 11.5].map(d => d * SIZE) },
}
// how big each is round its middle, for what meets it (trailer: what the truck pulls)
export const SIZES = { m5: { half: 2.3, hw: .95, mass: 1.5 }, supra: { half: 2.3, hw: .95, mass: 1.5 }, avant: { half: 2.15, hw: .88, mass: 1.5 }, passat: { half: 2.2, hw: .9, mass: 1.5 }, s1000rr: { half: .98, hw: .36, mass: .28 }, van: { half: 2.4, hw: .92, mass: 2.3 }, bike: { half: .82, hw: .25, mass: .1 }, truck: { half: 3.8 * SIZE, hw: 1.7 * SIZE, mass: 7 }, trailer: { half: 7.15 * SIZE, hw: 1.7 * SIZE, mass: 7 } }
export const CAR_SPECS = { m5: CAR, supra: SUPRA_CAR, avant: AVANT_CAR, passat: PASSAT_CAR, s1000rr: S1000RR_CAR, van: VAN_CAR, bike: BIKE_CAR, truck: TRUCK_CAR }
export const carSpec = car => CAR_SPECS[typeof car === 'string' ? car : car?.kind] ?? CAR
// The follow camera: how far behind and above the car (back a little further at speed: far), the point it looks
// at (up from the car's middle and ahead of it), how fast it swings round behind the car as it turns (1/s), how fast
// it eases back out after something pulled it in (its share of the way a second), and how far it keeps clear of the
// ground and of walls. It moves with the car exactly and only its angle is eased, so the car stays still on screen
// whatever the speed or the frame rate. Its height rides on a softer spring of its own (ride, rad/s) over the car's,
// following how fast the car climbs eased at rise (1/s): steady up a grade, it rounds off the jolts the car takes where
// the road's line has corners.
// (tilt: how far the mouse lowers and raises it, rad; low: its height over a car on the bottom, so that it goes under with it)
export const CHASE = { back: 6.2, far: .2, up: 2.4, low: 1.3, look: 1.3, ahead: 2.5, turn: 5, out: 1.5, clear: .45, r: .3, rise: 12, ride: 8, tilt: [-.15, .9] }
// behind the motorcycle: tighter and slightly lower so the superbike and wheelies fill the frame
export const MOTO_CHASE = { ...CHASE, back: 3.9, far: .22, up: 1.68, low: .95, look: 1.02, ahead: 2.5, turn: 6.8 }
// behind the truck: from back over its trailer, round the middle of the whole of it (mid behind the tractor's)
export const TRUCK_CHASE = { ...CHASE, back: 12.5, up: 4.4, look: 1.7, ahead: 3.5, turn: 3, mid: 4.5 * SIZE }
// the speed (km/h) from which it sits no further back
const FAR_AT = 200
// Deep water: the walker goes no deeper than this, and a car stalls and sinks (sink.js)
export const DEEP = .5

// Collision damage and GTA/Burnout-style slow-motion crash camera tuning
export const CRASH = {
  minKmh: 12,
  fatalKmh: 65,
  wallFatalKmh: 55,
  bumpKmh: 30, // slower than this never wrecks it, however battered it is
  scaleKmh: 85,
  hitstop: .085,
  slowMo: .18,
  gravity: 16,
  duration: 4.3,
  skipAfter: .9,
  dist: 5.8,
  pullBack: 3.1,
  height: 1.35,
  orbitRate: .52,
  tilt: .105,
}

const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// ---------- dynamic vehicles (solid cars, trucks, buses, parked player car) ----------
// Each vehicle box: { x, y, z, hx, hz, half, hw, vx, vz, mass, kind, ref }
// where (hx, hz) is its unit nose vector (cos yaw, -sin yaw), half its half-length, hw its half-width. One with tops (or
// topsOf(box), which finds them) is only as high as they say (carride.js) to somebody on foot, and rise is how it leans.
const _vp = { x: 0, z: 0 }
const _vbuf = []
const topsOf = v => v.topsOf ? v.topsOf(v) : v.tops
// (feet: how high they may be that it is in the way of: those of somebody on foot, and what they get up on by themselves)
function pushVehicleBox(v, x, z, r, feet = -Infinity) {
  const dx = x - v.x, dz = z - v.z
  const reach = v.half + v.hw + r
  if (dx * dx + dz * dz > reach * reach) return false
  const lf = dx * v.hx + dz * v.hz
  const lr = -dx * v.hz + dz * v.hx
  const T = feet > -Infinity ? topsOf(v) : null, back = T ? T.back : -v.half, front = T ? T.front : v.half
  const qf = clamp(lf, back, front), qr = clamp(lr, -v.hw, v.hw)
  if (T && v.y + topAt(T, qf, v.rise) <= feet) return false
  const ef = lf - qf, er = lr - qr, d2 = ef * ef + er * er
  if (d2 >= r * r) return false
  let pf, pr
  if (d2 > 1e-12) {
    const d = Math.sqrt(d2)
    pf = ef / d * (r - d); pr = er / d * (r - d)
  } else {
    const ahead = lf > (back + front) / 2, of = (ahead ? front - lf : lf - back) + r, or = v.hw - Math.abs(lr) + r
    if (of < or) { pf = ahead ? of : -of; pr = 0 } else { pf = 0; pr = lr < 0 ? -or : or }
  }
  _vp.x = pf * v.hx - pr * v.hz
  _vp.z = pf * v.hz + pr * v.hx
  return true
}
// (foot: for somebody on foot, whom the parked cars that only stand there stop too: env.standing)
function queryVehicles(env, x, z, y, r, includeParked = true, foot = false) {
  _vbuf.length = 0
  if (env.vehicles) {
    if (typeof env.vehicles === 'function') env.vehicles(x, z, y, r, _vbuf)
    else for (let i = 0; i < env.vehicles.length; i++) {
      const v = env.vehicles[i]
      if (Math.abs((v.y ?? 0) - y) < 2.6) _vbuf.push(v)
    }
  }
  if (includeParked && env.parkedCar && Math.abs((env.parkedCar.y ?? 0) - y) < 2.6) _vbuf.push(env.parkedCar)
  if (foot) env.standing?.(x, z, y, r, _vbuf)
  return _vbuf
}
function pushVehicles(env, x, z, y, r, o, hitOut = null, includeParked = true, feet = -Infinity) {
  const list = queryVehicles(env, x, z, y, r, includeParked, feet > -Infinity)
  let n = 0
  for (let pass = 0; pass < 2; pass++) {
    let moved = false
    for (let i = 0; i < list.length; i++) {
      const v = list[i]
      if (pushVehicleBox(v, x, z, r, feet)) {
        x += _vp.x; z += _vp.z; n++; moved = true
        // nearVehicles reuses its boxes on the next axle or clearance query.
        if (hitOut && n === 1) {
          hitOut.x = v.x; hitOut.y = v.y; hitOut.z = v.z
          hitOut.hx = v.hx; hitOut.hz = v.hz; hitOut.half = v.half; hitOut.hw = v.hw
          hitOut.vx = v.vx; hitOut.vz = v.vz; hitOut.mass = v.mass
          hitOut.kind = v.kind; hitOut.ref = v.ref
        }
      }
    }
    if (!moved) break
  }
  o.x = x; o.z = z
  return n
}
function hitVehicles(env, x, z, y, r, includeParked = true, feet = -Infinity) {
  const list = queryVehicles(env, x, z, y, r, includeParked, feet > -Infinity)
  for (let i = 0; i < list.length; i++) if (pushVehicleBox(list[i], x, z, r, feet)) return true
  return false
}
// the highest vehicle under (x, z) that somebody with that up to `feet` stands on: into _on ({ y, base: its ground, vx, vz }); false if none
const _on = { y: 0, base: 0, vx: 0, vz: 0 }
function vehicleUnder(env, x, z, y, feet) {
  const list = queryVehicles(env, x, z, y, 0, true, true)
  let found = false
  for (let i = 0; i < list.length; i++) {
    const v = list[i], dx = x - v.x, dz = z - v.z, reach = v.half + v.hw + UP.ledge
    if (dx * dx + dz * dz > reach * reach) continue
    const T = topsOf(v), u = dx * v.hx + dz * v.hz, w = -dx * v.hz + dz * v.hx, m = UP.ledge
    if (!T || u < T.back - m || u > T.front + m || Math.abs(w) > v.hw + m) continue
    const top = v.y + topAt(T, clamp(u, T.back, T.front), v.rise)
    if (top > feet || found && top <= _on.y) continue
    found = true
    _on.y = top; _on.base = v.y; _on.vx = v.vx; _on.vz = v.vz
  }
  return found
}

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
      ? { x: o.x, z: o.z, r: o.r, c: 1, s: 0, hw: 0, hd: 0, top: o.top ?? Infinity, base: o.base ?? -Infinity, stand: o.stand !== false }
      : { x: o.x, z: o.z, r: 0, c: Math.cos(o.a ?? 0), s: Math.sin(o.a ?? 0), hw: o.w / 2, hd: o.d / 2, top: o.top ?? Infinity, base: o.base ?? -Infinity, stand: o.stand !== false }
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
    // returns how many it touched. feet: those whose top is no higher are not in the way; head: nor
    // those that begin over it
    push(x, z, r, o, feet = -Infinity, head = Infinity) {
      let n = 0
      for (let pass = 0; pass < 2; pass++) {
        const cell = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
        if (!cell) break
        let moved = false
        for (let i = 0; i < cell.length; i++) if (cell[i].top > feet && cell[i].base < head && out(cell[i], x, z, r)) { x += _p.x; z += _p.z; n++; moved = true }
        if (!moved) break
      }
      o.x = x; o.z = z
      return n
    },
    // whether the circle is in any. y: for a ball at that height (the camera's), those wholly under or over it left out
    hit(x, z, r, y = NaN) {
      // (a body bigger than what the items are filed for reaches into the cells beside)
      const m = Math.max(0, r - MAX_R)
      for (let ci = Math.floor((x - m) / C); ci <= Math.floor((x + m) / C); ci++) for (let cj = Math.floor((z - m) / C); cj <= Math.floor((z + m) / C); cj++) {
        const cell = cells.get(key(ci, cj))
        if (cell) for (let i = 0; i < cell.length; i++) if (!(cell[i].top < y - r || cell[i].base > y + r) && out(cell[i], x, z, r)) return true
      }
      return false
    },
    // the highest top, no higher than feet, of what the circle (x, z, r) is over: -Infinity if there is none
    over(x, z, r, feet) {
      const cell = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      let best = -Infinity
      if (cell) for (let i = 0; i < cell.length; i++) { const t = cell[i].top; if (t <= feet && t > best && cell[i].stand && out(cell[i], x, z, r)) best = t }
      return best
    },
    // the lowest underside, no lower than from, of what is over (x, z): Infinity if there is none
    under(x, z, from) {
      const cell = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      let best = Infinity
      if (cell) for (let i = 0; i < cell.length; i++) { const b = cell[i].base; if (b >= from && b < best && out(cell[i], x, z, .01)) best = b }
      return best
    },
  }
}

// ---------- the ground underfoot ----------
const CUT = 2.5
// ground(x, z): the ground as drawn; roads: the streets (roadgraph.js: each { line: [[x, z] with .y and maybe .w], w });
// shapes: the junctions' (roadgeom.js nodeShape, L.net.shapes), whose asphalt reaches out past the roads' own widths round
// its corners: without it there was a hole down to the ground there in a junction on a bridge, which stopped the car.
// at(x, z, top): the highest of the ground and the road surfaces there that is no higher than top (the ground counts
// whatever its height: a hill is climbed or not by the grade); deck(y, x, z): whether y is a road's deck over the ground
export function createSurface(opts) { return finish(surfaceSteps(opts)) }
// (the same a part at a time: slices.js)
// wheel(x, z, top): the height a car's wheel stands at there, which is what is drawn: a gravel road has humps, holes and a
// crown up to .3 over its line, a small road lies a little over the ground, and the ground is flat triangles. drawn: {
// ground(x, z) (terrain.js drawnAt), tops: [(x, z, top) → the height of the roads' meshes there, or -Infinity], paved(x, z):
// whether a yard's asphalt lies there, off every road, lots(x, z, top): how high a car park's does, or -Infinity (lotfloor.js) }; without it, as at
// islands: the roundabouts' (roundabouts.js islandsOf), for the walker: no car comes up on one
export function* surfaceSteps({ ground, roads = [], segments, shapes = {}, drawn = null, islands = [], C = 8 }) {
  const cells = new Map(), fills = new Map(), key = (i, j) => i * 131071 + j
  let stamp = 0
  for (const r of roads) {
    const l = r.line, road = { stamp: 0, beside: 0, ends: 0 }
    for (let i = 0; i < l.length - 1; i++) {
      if (i % 200 === 199) yield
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
  // the junctions' asphalt: each triangle as its corner c, the two weights' slopes from there, and the heights
  let n = 0
  for (const sh of Object.values(shapes)) {
    if (!sh?.fills?.length) continue
    if (++n % 50 === 0) yield
    const ids = Object.keys(sh.trims ?? {}), gravel = ids.length > 0 && ids.every(id => segments?.[id]?.type === 'grus')
    for (const [a, b, c] of nodeTriangles(sh)) {
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
      if (Math.abs(den) < 1e-9) continue
      const t = { x: c[0], z: c[1], y: c[2], ux: (b[1] - c[1]) / den, uz: (c[0] - b[0]) / den, vx: (c[1] - a[1]) / den, vz: (a[0] - c[0]) / den, ya: a[2] - c[2], yb: b[2] - c[2], gravel }
      for (let ci = Math.floor(Math.min(a[0], b[0], c[0]) / C); ci <= Math.floor(Math.max(a[0], b[0], c[0]) / C); ci++)
        for (let cj = Math.floor(Math.min(a[1], b[1], c[1]) / C); cj <= Math.floor(Math.max(a[1], b[1], c[1]) / C); cj++) {
          const k = key(ci, cj), cell = fills.get(k)
          if (cell) cell.push(t); else fills.set(k, [t])
        }
    }
  }
  const _w = {}
  const surface = {
    ground,
    // (each road's height there: a segment's where the point is beside it, between its ends; the rounded ends of its
    // segments only where none of them is beside the point, on the outside of a bend. With the ends always counted, the
    // segment ahead, its end higher on a climb, won wherever segments are shorter than the road is wide: the motorway's
    // surface was a staircase, a jolt every 1.5 units under a car at speed)
    // The drawn ground is kept under the roads (roadfloor.js), so a road that lies a little under the ground, in a cutting
    // or on a hillside, is what is underfoot there (CUT: at most this far under)
    at(x, z, top = Infinity, contact = null) {
      // A bare height field (no road network) is a uniform test track.
      if (contact) { contact.surface = roads.length ? 'ground' : 'asphalt'; contact.road = false }
      const g = ground(x, z), k = key(Math.floor(x / C), Math.floor(z / C)), cell = cells.get(k), fill = fills.get(k)
      let best = -Infinity, gravel = false
      if (fill) for (let i = 0; i < fill.length; i++) {
        const t = fill[i], px = x - t.x, pz = z - t.z, u = px * t.ux + pz * t.uz, v = px * t.vx + pz * t.vz
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue
        const y = t.y + u * t.ya + v * t.yb
        if (y <= top && y > best) { best = y; gravel = t.gravel }
      }
      if (cell) {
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
          const on = r.beside > -Infinity, y = on ? r.beside : r.ends
          if (y > best) { best = y; gravel = on ? r.gravel : r.endGravel }
        }
      }
      // (a roundabout: its asphalt, which the roads run in a little under, and its island on that)
      for (let i = 0; i < islands.length; i++) {
        const o = islands[i], dx = x - o.x, dz = z - o.z
        if (dx * dx + dz * dz > o.ro * o.ro) continue
        const y = islandAt(o, x, z)
        if (y > best && y <= top) { if (contact) contact.road = true; return y }
        if (o.y > best && o.y <= top) { best = o.y; gravel = false }
      }
      // (a car park's asphalt, over the ground and over the roads' ends that run in under it: lotfloor.js)
      const lot = drawn?.lots?.(x, z, top) ?? -Infinity
      if (lot > g - CUT && lot >= best) { if (contact) { contact.surface = 'asphalt'; contact.road = true } return lot }
      if (best < g - CUT) return g
      if (contact) { contact.surface = gravel ? 'gravel' : 'asphalt'; contact.road = true }
      return best
    },
    wheel(x, z, top = Infinity, contact = null) {
      const y = surface.at(x, z, top, contact ??= _w)
      if (!drawn) return y
      const g = drawn.ground(x, z)
      if (drawn.paved?.(x, z)) { contact.surface = 'asphalt'; contact.road = true }
      let best = drawn.lots?.(x, z, top) ?? -Infinity
      for (let i = 0; i < drawn.tops.length; i++) best = Math.max(best, drawn.tops[i](x, z, top))
      // (none drawn there, or one far under the ground: a road's line or the ground alone)
      if (best < g - CUT) return contact.road ? y : g
      return Math.max(best, g)
    },
    deck: (y, x, z) => y > ground(x, z) + .3,
  }
  return surface
}

// env: { surface (createSurface's), solids (solidGrid's, with the trees' trunks: trunks.js), walls (them without the
// trunks, for the follow camera: a tree going by between it and the car doesn't pull it in; solids if left out), water(x, z) (deep water there), level(x, z) (its surface,
// or -Infinity on land), ice (true: frozen over), bounds: { x0, z0, x1, z1 } }
// (bounds.has(x, z): any shape of ground, the main map with the E18's corridor: tripdrive.js; bounds.shut(x, z): ground
// within them that nobody comes onto, the refinery's: refinery.js)
export const inBounds = (b, x, z) => !b || !b.shut?.(x, z) && (b.has ? b.has(x, z) : x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1)
// whether a body may stand at (x, z) at height y (deep water only under a deck)
const dry = (env, x, z, y) => !env.water?.(x, z) || env.surface.deck(y, x, z)

// the height at (x, z) for a body coming from height y0, h units away, by spec's rules (step, drop, grade), or NaN if
// it can't go there. (A frame's step is small: the grade is checked over probe ahead, along the way it goes (ux, uz))
function stepTo(env, x, z, y0, h, ux, uz, spec, probe, air = 0) {
  const up = Math.max(spec.step, air + .2)
  const y = env.surface.at(x, z, y0 + up + spec.grade * h)
  if (y - y0 > up + spec.grade * h || y0 - y > spec.drop + spec.grade * h) return NaN
  if (probe > 0) {
    const base = Math.max(y, y0 + air)
    const ya = env.surface.at(x + ux * probe, z + uz * probe, base + spec.step + spec.grade * probe)
    if (ya - base > spec.step * .5 + spec.grade * probe) return NaN
  }
  return dry(env, x, z, y) ? y : NaN
}

// ---------- walking ----------
export const createWalker = (x, z, y, yaw = 0, pitch = 0) => ({ x, y, z, yaw, pitch, eyeY: y + WALKER.eye, blocked: false, legs: createLegs(), lift: 0 })

// The way the walker faces: forward (-sin yaw, -cos yaw), as the map's camera (keys.js) and a three.js camera turned
// yaw about y; right (cos yaw, -sin yaw)
const _o = { x: 0, z: 0 }
// one frame: input { f (1 forward, -1 back), s (1 right, -1 left), run, jump, crouch }; returns whether it moved
// Up on a vehicle me.aboard is what they stand on ({ y, base, vx, vz }), and me.y its top; one that moves glides away under them.
export function walkStep(me, input, dt, env) {
  const len = Math.hypot(input.f, input.s), y0 = me.y, legs = me.legs ??= createLegs(), cars = !!(env.vehicles || env.parkedCar || env.standing)
  const was = me.aboard ?? null, foot = glideStep(me, !!was && !legs.up, was?.vx ?? 0, was?.vz ?? 0, legs.up, dt)
  me.blocked = false
  let moved = false
  if ((len > 0 || me.gx || me.gz) && dt > 0) {
    const v = len > 0 ? (input.run ? WALKER.run : WALKER.speed) * legsPace(legs, WALKER) * foot * dt / len : 0
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw)
    const dx = (-sin * input.f + cos * input.s) * v + me.gx * dt, dz = (-cos * input.f - sin * input.s) * v + me.gz * dt
    // (in steps no longer than the body is wide, or a slow frame's run would come out on the far side of a thin wall)
    const n = Math.ceil(Math.hypot(dx, dz) / WALKER.r) || 1
    for (let i = 0; i < n && moveBody(me, dx / n, dz / n, WALKER.r, was ? ABOARD : WALKER, env); i++) moved = true
    if (!moved) me.blocked = true
  }
  if (!moved && dt > 0 && cars) {
    // Even while standing still, a moving car cannot pass through the walker: nudge aside onto valid ground.
    if (pushVehicles(env, me.x, me.z, baseOf(me), WALKER.r, _o, null, true, upTo(me)) > 0) {
      env.solids.push(_o.x, _o.z, WALKER.r, _o)
      const x = _o.x, z = _o.z
      if (inBounds(env.bounds, x, z) && !env.solids.hit(x, z, WALKER.r * .95)) {
        const y = env.surface.at(x, z, me.y + WALKER.step + (was ? 0 : 1))
        if (dry(env, x, z, y) && Math.abs(y - me.y) < (was ? ABOARD : WALKER).drop) { me.x = x; me.z = z; me.y = y; moved = true }
      }
    }
  }
  if (cars && dt > 0) aboard(me, was, y0, moved, env)
  // (the eyes ease over a kerb or a step rather than jump)
  // (in the air the ground may rise and fall under the feet: the eyes keep their own way)
  let eye = me.eyeY - (me.lift ?? 0)
  if (legs.up) {
    const h0 = legs.h
    legsFloor(legs, me.y - y0)
    eye += me.y > y0 ? Math.min(me.y - y0, h0) : me.y - y0
  }
  me.lift = legsStep(legs, input, dt, WALKER)
  const to = me.y + WALKER.eye
  me.eyeY = me.lift + (dt > 0 && Math.abs(to - eye) < 2 ? eye + (to - eye) * (1 - Math.exp(-14 * dt)) : to)
  return !me.blocked
}

// (off a vehicle one steps down as far as it is)
const ABOARD = { ...WALKER, drop: 8 }
// the ground of the vehicle somebody is up on, or theirs; and how high one may be that they get up on (carride.js UP)
const baseOf = me => me.aboard?.base ?? me.y
const upTo = me => me.legs?.up ? me.y + me.legs.h + UP.reach : me.y + (me.aboard ? UP.aboard : UP.kerb)
// What is underfoot after a step from height y0: a vehicle's top or the ground, which one falls to off the vehicle (was)
function aboard(me, was, y0, moved, env) {
  const legs = me.legs, y = moved ? me.y : was ? env.surface.at(me.x, me.z, was.base + WALKER.step) : me.y
  me.y = y0
  const feet = upTo(me), on = vehicleUnder(env, me.x, me.z, baseOf(me), feet) && _on.y > y
  me.y = on ? _on.y : y
  if (on) Object.assign(me.aboard = was ?? {}, _on); else me.aboard = null
  if (was && !legs.up && y0 - me.y > UP.aboard) legsFall(legs, WALKER)
}

// moves a round body at (b.x, b.z), standing at b.y, by (dx, dz): straight, else along x or z alone (sliding along a
// slope or the water's edge); the solids and vehicles slide it along themselves. Returns whether it moved.
function moveBody(b, dx, dz, r, spec, env) {
  const cars = !!(env.vehicles || env.parkedCar || env.standing), base = baseOf(b), feet = upTo(b)
  for (let k = 0; k < 3; k++) {
    const mx = k === 2 ? 0 : dx, mz = k === 1 ? 0 : dz
    if (k > 0 && (mx === 0 && mz === 0 || dx === 0 || dz === 0)) continue
    env.solids.push(b.x + mx, b.z + mz, r, _o)
    if (cars) {
      pushVehicles(env, _o.x, _o.z, base, r, _o, null, true, feet)
      env.solids.push(_o.x, _o.z, r, _o)
    }
    const x = _o.x, z = _o.z
    if (!inBounds(env.bounds, x, z) || env.solids.hit(x, z, r * .98) || (cars && hitVehicles(env, x, z, base, r * .95, true, feet))) continue
    const h = Math.hypot(x - b.x, z - b.z)
    if (h < 1e-9) return false
    const y = stepTo(env, x, z, b.y, h, (x - b.x) / h, (z - b.z) / h, spec, r + .25, b.legs?.up ? b.legs.h : 0)
    if (y !== y) continue
    b.x = x; b.z = z; b.y = y
    return true
  }
  return false
}

// A free place for a body of radius r near (x, z): there, or the nearest on rings round it out to max; null if none
export function freeSpot(env, x, z, r, max = 40) {
  const ok = (x, z) => {
    if (!inBounds(env.bounds, x, z) || env.solids.hit(x, z, r)) return false
    const y = env.surface.at(x, z)
    if (!dry(env, x, z, y)) return false
    if ((env.vehicles || env.parkedCar || env.standing) && hitVehicles(env, x, z, y, r, true, y)) return false
    return true
  }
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
export const createCar = (x, z, y, h = 0, kind = 'm5', th = null) => hitchUp({
  kind,
  x, y, z, h, v: 0, accel: 0, gSmooth: 0, latG: 0, wheelKmh: 0, abs: false, launched: false, split: 0, bump: 0, crossfall: 0, chirp: 0, slip: 0, skid: 0, spin: 0, surface: 'asphalt', wet: 0, winter: 0, grip: 1, lock: 0, steer: 0,
  pitch: 0, roll: 0, ride: [0, 0, 0, 0], vy: 0, vp: 0, vr: 0, hit: 0, blocked: false, throttle: 0, box: createBox(Math.random, kind),
  impVx: 0, impVz: 0, yawRate: 0, loose: 0, beta: 0, turning: 0, castor: 0, workF: 0, workR: 0,
  lean: 0, ...freshWheelie(), wheelieT: 0, crank: 0, gone: 0, dive: 0, diveV: 0, sway: 0, swayV: 0,
  ...CAR_SPECS[kind]?.H && { th: h, tx: 0, tz: 0, ty: y, tp: 0, tr: 0, tsway: 0, hauled: 0, haul: { kind: 'trailer', x, y, z, h, v: 0, pitch: 0, board: null } },
  airY: 0, airVy: 0, pitchOff: 0, rollOff: 0, pitchRate: 0, rollRate: 0, bounced: false, bounceSev: 0, scrape: 0,
  damage: { total: 0, front: 0, rear: 0, left: 0, right: 0 },
  crashed: false,
  impact: null,
  _imp: { speed: 0, severity: 0, x: 0, y: 0, z: 0, nx: 0, nz: 0, lx: 0, lz: 0, zone: 'front', kind: 'wall', fatal: false, ref: null },
}, th)
export const carHeading = yaw => yaw + Math.PI / 2
export const walkerYaw = h => h - Math.PI / 2

// the grip in bends at speed v: a car with press gets more of it from PRESS[0] km/h, all of it at PRESS[1]
const PRESS = [70, 160]
export const gripAt = (v, C) => C.press ? C.grip * (1 + C.press * clamp((Math.abs(v) * KMH - PRESS[0]) / (PRESS[1] - PRESS[0]), 0, 1)) : C.grip

// the most the front wheels turn at speed v: less the faster it goes, and at speed no more than the grip allows (a turn
// of radius wheelbase / tan(steer) at v asks for v² / radius sideways)
export const steerMax = (v, spec = CAR) => {
  const C = typeof spec === 'string' ? carSpec(spec) : spec
  return Math.min(C.steer / (1 + Math.abs(v) / C.steerV), Math.atan(C.wheelbase * gripAt(v, C) / (v * v)))
}

// how far the front wheels turn at most when they follow a slide (more than the keys alone turn them)
const SLIDE_LOCK = .8

// A/D move a virtual rack between -1 and 1. Short taps use the fine
// centre of the curve. Unwinding and crossing centre take less time than
// winding on lock, particularly when catching the rear of the car.
export function steerStep(car, key, v, dt, handbrake = false) {
  const C = carSpec(car)
  const input = -clamp(key, -1, 1)
  const speed = Math.min(1, Math.abs(v) / 40)
  const catchSlide = v > 0 && Math.abs(car.slip) > .14 && input * car.slip < 0
  const reversing = input * car.lock < 0
  const modeGain = 1.16
  const rate = !input ? 7.2 * C.steerQuick : reversing ? 12 * C.steerQuick : catchSlide ? 8.4 * C.steerQuick : modeGain * C.steerQuick / (.24 + .14 * speed)
  car.lock += clamp(input - car.lock, -rate * dt, rate * dt)
  const centre = .60 - .28 * speed
  const rack = car.lock * (centre + (1 - centre) * Math.abs(car.lock))
  // (the wheels follow the way the car slides by themselves, a moment behind it: the keys steer from there)
  const self = v > 3 && !C.rolls ? castor(car.slip) * (handbrake ? .35 : 1) : 0
  car.castor += (self - car.castor) * (1 - Math.exp(-dt * 9))
  if (Math.abs(car.castor) < 1e-4 && !self) car.castor = 0
  // (and in a slide they have as much to say at any speed; during a high motorcycle wheelie steering softens slightly)
  const slid = clamp((Math.abs(car.castor) - .05) / .3, 0, 1), most = steerMax(v, C)
  const wheelieSteer = C.moto && car.up > .05 ? 1 - .52 * clamp(car.up / .75, 0, 1) : 1
  car.steer = clamp(rack * (most + (.13 - most) * slid) * wheelieSteer + car.castor, -SLIDE_LOCK, SLIDE_LOCK)
}

// the acceleration for input { f (1 gas, -1 brake or reverse) } at speed v (units: a unit is 3.6 / KMH metres)
export function carAccel(f, v, pedal = 1, spec = CAR) {
  const C = typeof spec === 'string' ? carSpec(spec) : spec
  const D = drivetrain(C.id)
  if (f > 0) {
    if (v < 0) return C.brake
    return Math.max(-v, pull(v * KMH, pedal, D) * 3.6 / KMH)
  }
  if (f < 0) return v > 0 ? -C.brake : -C.rev * pedal * Math.max(0, 1 + v / C.back)
  return 0
}

// how far a quattro's slide has come, 0 to 1: until then its tyres (studded, in winter) bite better on what is loose
const sliding = car => clamp((Math.abs(car.slip) - .1) / .16, 0, 1)
const surfaceGrip = surface => surface === 'asphalt' ? 1 : surface === 'gravel' ? .78 : .66
const leftTyre = { surface: 'asphalt' }, rightTyre = { surface: 'asphalt' }

// one frame: input { f (W 1, S -1), brake (S held as well as W), handbrake, clutch (held down), s (A -1, D 1: the walker's sign, right positive) }. Returns whether it hit something
// (at speed in several short steps, so a thin wall is never jumped over between two frames)
export function driveStep(car, input, dt, env) {
  car.impact = null
  car._imp.fatal = false
  if (!(dt > 0)) return false
  const C = carSpec(car)
  env.surface.at(car.x, car.z, car.y + C.step, car)
  car.wet = clamp(env.wet ?? 0, 0, 1)
  car.winter = clamp(env.winter ?? 0, 0, 1)
  const dx = Math.sin(car.h) * C.side, dz = Math.cos(car.h) * C.side
  const top = car.y + C.step
  const left = env.surface.at(car.x - dx, car.z - dz, top, leftTyre)
  const right = env.surface.at(car.x + dx, car.z + dz, top, rightTyre)
  const l = surfaceGrip(leftTyre.surface), r = surfaceGrip(rightTyre.surface)
  const base = (l + r) / 2, slick = base < 1 ? 1 - (1 - (C.slick ?? 1)) * Math.min(1, (1 - base) / .22) : 1
  car.split = r - l
  // A change in crossfall kicks the rack briefly. A constant bank does not.
  car.bump = clamp((right - left - car.crossfall) / dt, -2, 2)
  car.crossfall = right - left
  car.loose = Math.max(car.winter, base < .99 ? 1 : 0, car.wet * .3)
  car.grip = base * slick * (1 - .26 * car.wet) * (1 - (C.quattro ? .29 + .09 * sliding(car) : .38) * car.winter)
  const totalSpeed = Math.hypot(car.v, Math.hypot(car.impVx, car.impVz))
  const n = Math.max(1, Math.ceil(60 * dt), Math.ceil(totalSpeed * dt / STRIDE))
  let hit = false
  for (let i = 0; i < n; i++) {
    const braking = !car.crashed && input.f * car.v < 0
    hit = moveStep(car, input, dt / n, env) || hit
    if (braking && !car.v) break // never start reversing within the same braking frame
  }
  return hit
}
// the furthest the car moves in one step
const STRIDE = .6
const _vhit = {}
function applyImpact(car, env, v, fx, fz, vx, vz, nx, nz, cx, cz, obs) {
  const ovx = obs ? (obs.vx ?? 0) : 0, ovz = obs ? (obs.vz ?? 0) : 0
  const mass = obs ? (obs.mass ?? 1) : Infinity
  const massRatio = Number.isFinite(mass) ? mass / ((carSpec(car).mass ?? 1) + mass) : 1
  const cvx = vx * v + car.impVx, cvz = vz * v + car.impVz
  const closing = -((cvx - ovx) * nx + (cvz - ovz) * nz)
  if (!(closing > 0)) return v
  const closingKmh = closing * KMH
  const C = carSpec(car)
  const e = C.bounce * (.7 + .5 * Math.min(1, closingKmh / 100))
  const j = closing * (1 + e) * massRatio
  const newVx = cvx + nx * j, newVz = cvz + nz * j
  const nextV = clamp(newVx * fx + newVz * fz, -C.top, C.top)
  const lat = newVx * (-fz) + newVz * fx
  car.impVx = -fz * lat * .85
  car.impVz = fx * lat * .85
  // Angular impulse from off-center contact
  const rx = cx - car.x, rz = cz - car.z
  const tau = rx * nz - rz * nx
  car.yawRate = clamp(car.yawRate + tau * j * .14, -5.5, 5.5)
  // Speed-scaled suspension jolt
  const sev = Math.min(1, closingKmh / CRASH.fatalKmh)
  const lnf = nx * fx + nz * fz, lnr = -nx * fz + nz * fx
  car.vp += lnf * sev * 2.2
  car.vr += lnr * sev * 2.4
  car.vy += sev * (car.crashed ? 1.8 : .9)
  car.hit = Math.max(car.hit, sev)
  // Contact point in car local frame (+x forward, +z right)
  const lx = rx * fx + rz * fz, lz = -rx * fz + rz * fx
  const zone = Math.abs(lx) >= Math.abs(lz) * 1.1 ? (lx >= 0 ? 'front' : 'rear') : (lz >= 0 ? 'right' : 'left')
  const kind = obs ? (obs.kind ?? 'car') : 'wall'
  let fatal = false
  // (what is much lighter than it is hardly felt)
  const felt = C.mass ? closingKmh * Math.min(1, massRatio * 2) : closingKmh
  if (felt >= CRASH.minKmh && !C.noCrash) {
    const dmg = Math.min(1, ((felt - CRASH.minKmh) / CRASH.scaleKmh) ** 1.35 * (.65 + .55 * massRatio))
    car.damage[zone] = Math.min(1, car.damage[zone] + dmg)
    car.damage.total = Math.min(1, car.damage.total + dmg * .85)
    const fatalThresh = (!obs || mass >= 3) ? CRASH.wallFatalKmh : CRASH.fatalKmh
    if (!car.crashed && (felt >= fatalThresh || car.damage.total >= 1 && felt >= CRASH.bumpKmh)) {
      fatal = true
      car.crashed = true
      car.damage[zone] = Math.max(car.damage[zone], Math.min(1, .55 + closingKmh / 160))
      car.damage.total = 1
      // Brutal spin, airborne launch, and barrel-roll / end-over-end tumble on fatal crash
      // (heavier vehicles like the tanker launch lower and roll with weighty momentum)
      const heavy = C.mass ? Math.min(1, 2.2 / C.mass) : 1
      const spinDir = tau ? Math.sign(tau) : (lz >= 0 ? -1 : 1)
      car.yawRate = clamp(car.yawRate + spinDir * (2.0 + sev * 3.4) * (.55 + .45 * heavy), -8.5, 8.5)
      car.airVy = Math.max(car.airVy, Math.min(9.6, (3.2 + sev * 5.8) * (.5 + .5 * heavy)))
      car.pitchRate = clamp(car.pitchRate + lnf * (2.4 + sev * 3.6) * (.55 + .45 * heavy), -6.5, 6.5)
      const rollSign = Math.abs(lnr) > .2 ? Math.sign(lnr) : (lz >= 0 ? -1 : 1)
      car.rollRate = clamp(car.rollRate + rollSign * (2.8 + sev * 5.0) * (.55 + .45 * heavy), -8.5, 8.5)
      car.vy += (2.0 + sev * 2.2) * (.6 + .4 * heavy)
    }
  }
  if (!car.impact || closingKmh > car.impact.speed || fatal) {
    const imp = car._imp
    imp.speed = closingKmh; imp.severity = sev
    imp.x = cx; imp.y = car.y + .6; imp.z = cz
    imp.nx = nx; imp.nz = nz; imp.lx = lx; imp.lz = lz
    imp.zone = zone; imp.kind = kind; imp.fatal = fatal || imp.fatal
    imp.ref = obs?.ref ?? null
    car.impact = imp
  }
  if (obs && env.onVehicleHit) env.onVehicleHit(obs, nx, nz, closingKmh)
  return nextV
}
// Launch control's extra pull and tyre grip (1: none): the whole of it off the line, eased out until it lets go at
// LAUNCH.done km/h. A start without it is not touched.
const LAUNCH = { boost: .3, full: 29, done: 80 }
const launchPull = (car, kmh) => car.launched ? 1 + LAUNCH.boost * clamp((LAUNCH.done - kmh) / (LAUNCH.done - LAUNCH.full), 0, 1) : 1

// Acceleration budget in world units/s². Reserve grip for cornering, then
// split the load between axles. AWD (M5) can divert excess rear torque forward,
// quattro (Avant) shares it evenly, so that all four spin or none;
// RWD (Supra) sends all torque to the rear axle and breaks loose more eagerly with VSC OFF.
// least: how much they spin at least, 0 to 1 (held on the brakes)
function driveLimit(car, demand, kmh, dt, C, launch, least = 0) {
  const b = car.box
  const available = launch * (C.awd
    ? 6.85 * car.grip * (1 - .11 * car.wet - .38 * car.winter)
    : 6.45 * car.grip * (1 - .15 * car.wet - .44 * car.winter))
  // (quattro: how loose the ground is, and how much it goes straight on: the wheels spin less there than in a slide)
  // (on asphalt they hold until something else has thrown it sideways, the handbrake or the clutch: then the gas keeps it there)
  const ground = C.quattro ? Math.max(clamp((car.loose - .3) / .5, 0, 1), b.dsc && demand > 0 ? .8 * clamp((Math.abs(car.slip) - .16) / .14, 0, 1) : 0) : 1, straight = C.quattro ? ground * (1 - Math.max(sliding(car), clamp((b.corner - .25) / .4, 0, 1))) : 0
  const lateral = Math.min(.95, b.corner)
  const budget = available * Math.sqrt(1 - lateral * lateral)
  const rearLoad = (C.awd ? .51 : .53) + clamp(car.gSmooth * (C.awd ? .023 : .026), 0, .16)
  let unassisted
  if (C.quattro) unassisted = budget * .96
  else if (C.awd) {
    const rearBias = rearLoad + (.94 - rearLoad) * clamp(1 - kmh / 65, 0, 1) * clamp((b.drive - .36) / .55, 0, 1)
    const rear = budget * rearLoad, front = budget - rear
    unassisted = Math.min(rear / rearBias, front / (1 - rearBias))
  } else {
    // Pure RWD: rear tyres carry all drive torque; weight transfer under launch helps them hook up
    unassisted = budget * Math.min(1, rearLoad * 1.24)
  }
  // (quattro: on asphalt, wet too, it holds what the engine gives; how loose the ground is decides how freely the wheels spin)
  const freedom = car.launched || !b.dsc ? 0 : ground * (1 - .45 * straight)
  // (and once all four slide on it they go on spinning on less, through a gear change too)
  if (C.quattro && ground && b.dsc && demand > 0) least = Math.max(least, .6 * ground * clamp((Math.abs(car.slip) - .16) / .12, 0, 1))
  const threshold = budget - freedom * (budget - unassisted)
  const excess = Math.max(0, demand - threshold)
  const target = Math.max(least, freedom * Math.min(1, excess / (threshold * (C.awd ? .44 : .36))))
  if (target > .1 && car.spin < .01) car.chirp = .12
  else car.chirp = Math.max(0, car.chirp - dt)
  // (a clutch let up breaks them loose at once)
  car.spin += clamp(target - car.spin, -dt * (C.quattro && Math.abs(car.slip) > .14 ? 1.5 : 6), dt * (b.dump > .1 ? 16 : 3))
  b.cut = excess ? (1 - freedom) * excess / demand : 0
  return budget * (1 - (.32 + .32 * car.winter) * car.spin)
}

const wheelSlipKmh = car => car.spin * (carSpec(car).quattro ? 24 + 8 * car.winter : 52 + 28 * car.winter)

function moveStep(car, input, dt, env) {
  // the speed: gas, brakes, reverse, and rolling to a stop
  const C = carSpec(car), D = drivetrain(car.kind)
  let v = car.v
  const was = v
  const crashed = car.crashed
  const fIn = crashed ? 0 : input.f
  const sIn = crashed ? 0 : input.s
  const hand = !crashed && !!input.handbrake
  const b = car.box, kmh = Math.abs(v) * KMH
  if (crashed || fIn !== 0 || hand || v < -.1) {
    if (b.cruise > 0) cancelCruise(b)
  }
  const pedal = fIn !== 0 ? fIn : cruisePedal(b, v * KMH, dt)
  const corner = Math.min(1, Math.max(Math.abs(car.latG) / (gripAt(v, C) * car.grip), b.dsc ? (car.workR - .8) * .9 : 0))
  // Gas and brake together (input.brake): the brakes hold the front wheels and the engine spins the rear ones, a burnout standing
  // still and a slide kept alive while it slows; with stability control on the brakes win. wild: the rear wheels spin or slide on the
  // gas; spun: they do while the car goes backwards, after half a turn
  const both = !crashed && fIn > 0 && !!input.brake && (!C.rolls || C.moto), free = !!b.dsc && (!C.rolls || C.moto)
  b.clutch = !crashed && !!input.clutch && !C.rolls
  const wild = free && fIn > 0 && (both || b.dump > .1 || Math.abs(car.slip) > .14), spun = free && fIn > 0 && v < -1.5
  // Actual road speed drives shift decisions even when the tyres are spinning (in a slide on the gas it may change down).
  b.corner = wild ? .3 : corner
  boxStep(b, spun ? 0 : v * KMH, pedal, dt, hand, wheelSlipKmh(car) * (both && kmh < 30 ? 1.9 : 1), wild || spun)
  b.corner = corner
  if (b.launch) car.launched = true
  else if (pedal < .9 || kmh >= LAUNCH.done || hand) car.launched = false
  const launch = launchPull(car, kmh)
  car.throttle = Math.sign(pedal) * b.drive
  const dmgPull = !crashed && car.damage.total > .35 ? 1 - .25 * (car.damage.total - .35) : 1
  const demand = crashed ? 0 : carAccel(pedal, spun ? 0 : v, b.drive * launch * dmgPull, C)
  const braking = both ? v > 0 : pedal * v < 0 && !spun
  const traction = driveLimit(car, !braking && !hand ? demand : 0, kmh, dt, C, launch, hand ? 0 : spun ? 1 : both && free ? clamp(1.5 - kmh / 110, 0, 1) * b.pedal : free && fIn > 0 ? b.dump : 0)
  // Fit average braking to measured stops (Car and Driver 70 & 100 mph).
  // Hold the fitted force beyond the measured range.
  const brake = C.brake - C.brakeFade * Math.min(45, Math.abs(v) * KMH / 3.6) ** 2 * 3.6 / KMH
  const limit = braking ? brake * car.grip : traction
  const a = hand ? 0 : both ? (v > 0 ? -limit * (free ? .42 : .8) : 0) : clamp(demand, -limit, limit)
  // Regeneration applies only to hybrid cars (M5).
  if (D.hybrid) {
    b.regen = !hand && !crashed && v > 0 && pedal <= 0
      ? Math.min(braking ? 1.6 : .55, v * .2, 18 / v, (1 - b.charge) * 80) : 0
    const motorPull = braking ? 0 : Math.abs(a) * b.motor / Math.max(.001, b.drive)
    const watts = D.mass * Math.abs(v) * (KMH / 3.6) ** 2 * (motorPull - .74 * b.regen)
    b.charge = clamp(b.charge - watts * dt / (18.6 * 3.6e6), 0, 1)
  } else {
    b.regen = 0
  }
  car.accel = a
  // Smooth G-force feel that ignores brief torque dips during gear shifts so the car and camera never jerk on shifts
  const steadyDrive = !pedal ? 0 : (b.steadyDrive ?? b.drive)
  const steadyDemand = crashed ? 0 : carAccel(pedal, v, steadyDrive * launch * dmgPull, C)
  const steadyA = hand ? 0 : clamp(steadyDemand, -limit, limit)
  car.gSmooth += (steadyA - car.gSmooth) * (1 - Math.exp(-dt * 4.5))
  // ABS engages under hard braking near the tyre grip limit above ~14 km/h
  car.abs = !crashed && !hand && braking && Math.abs(v) * KMH > 14 && Math.abs(demand) >= limit * .85
  // (gas held at the top speed keeps it there)
  if (both) v = Math.max(0, v + a * dt)
  else if (a || (!hand && pedal > 0)) v += a * dt
  else {
    const engineBrake = !crashed && !hand && !b.clutch && v > 0 && b.gear > 0 ? .8 * b.rpm / D.redline / Math.sqrt(b.gear) : 0
    const slow = (C.coast * (crashed ? 2.6 : .55) + b.regen + engineBrake + C.drag * v * v + (hand ? 2.8 * car.grip : 0)) * dt
    v = Math.abs(v) <= slow ? 0 : v - Math.sign(v) * slow
  }
  // (braking stops at zero; holding the key on goes into reverse, or forward, from there)
  if (fIn < 0 && car.v > 0 && v < 0) v = 0
  if (fIn > 0 && car.v < 0 && v > 0) v = 0
  v = clamp(v, Math.min(-C.back, was), C.top)
  const dmgPullSteer = !crashed && car.damage.total > .35 ? (car.damage.right - car.damage.left) * .08 : 0
  steerStep(car, sIn + dmgPullSteer, v, dt, hand)
  const speed = Math.abs(v), grip = gripAt(v, C) * car.grip
  // Trail braking transfers load forward onto the front axle for sharper turn-in bite;
  // lifting off the throttle after accelerating mid-corner gently tucks the nose in too.
  const brakeDive = braking && speed > 3 ? clamp(-car.gSmooth / C.brake, 0, 1) : 0
  const liftOff = !braking && !hand && pedal <= .05 && b.history > .35 && speed > 5 ? clamp((b.history - .35) / .65, 0, 1) : 0
  const frontBite = 1 + brakeDive * (C.awd ? .09 : .12) + liftOff * (C.awd ? .06 : .1)
  // The tyres (tyres.js): how far it turns and slides. Only unequal contact or a kerb disturbs a straight run.
  const yaw = (car.split * a * .055 + car.bump * .05) * Math.min(1, speed / 5)
  car.v = v
  // (a burnout standing still: the tail swings round the front wheels, the way they are turned)
  const pinned = both && free && Math.abs(v) < .7
  const side = pinned ? 0 : tyreStep(car, C, dt, { grip: crashed ? grip * .5 : grip, a: braking || pedal * v > 0 ? a : 0, hand, spin: car.spin, dsc: !b.dsc, front: frontBite, snap: b.dsc ? b.dump : 0, loose: car.loose, knock: yaw, gain: !braking && !hand ? a * dt : 0, push: fIn > 0 && !hand && !crashed ? carAccel(1, Math.max(0, v), b.drive, C) * (both ? .55 : 1) : 0 })
  v = car.v
  if (pinned) { v = car.v = car.beta = car.slip = 0; car.turning += (-sIn * 1.5 * car.spin - car.turning) * (1 - Math.exp(-dt * 2.5)) }
  car.latG += ((crashed ? 0 : side) - car.latG) * (1 - Math.exp(-dt * 8))
  const rolling = clamp((Math.abs(v) - 2) / 6, 0, 1)
  car.skid = !v && !pinned ? 0 : Math.min(1, rolling * Math.max(clamp((car.workF - .85) * .4, 0, .5), clamp((car.workR - .85) * .5, 0, 1)) + (hand ? rolling * .64 : braking ? rolling * .18 : 0) +
    car.spin * .9 + (braking ? Math.max(0, Math.abs(demand) - limit) / C.grip : 0))
  // Decay residual collision knockback and spin
  const impDecay = Math.exp(-dt * (crashed ? 3.2 : 6.5))
  car.impVx *= impDecay; car.impVz *= impDecay
  if (Math.abs(car.impVx) < .01) car.impVx = 0
  if (Math.abs(car.impVz) < .01) car.impVz = 0
  car.yawRate *= Math.exp(-dt * (crashed ? 2.8 : 5.5))
  if (Math.abs(car.yawRate) < .005) car.yawRate = 0

  const h = car.h + (car.turning + car.yawRate) * dt, path = h + car.beta
  const fx = Math.cos(h), fz = -Math.sin(h), vx = Math.cos(path), vz = -Math.sin(path)
  const travel = (braking ? (was + v) * .5 : v) * dt
  let x = car.x + vx * travel + car.impVx * dt, z = car.z + vz * travel + car.impVz * dt
  if (pinned) { x += C.wheels[0] * (Math.cos(car.h) - fx); z += C.wheels[0] * (-Math.sin(car.h) - fz) }
  let pushed = 0, px = 0, pz = 0, hitCx = x, hitCz = z, hitObs = null
  for (let pass = 0; pass < 2; pass++) {
    let moved = false
    for (let sgn = 1; sgn >= -1; sgn -= 2) {
      const cx = x + fx * C.axle * sgn, cz = z + fz * C.axle * sgn
      if (carSolids(env).push(cx, cz, C.r, _o)) {
        const dx = _o.x - cx, dz = _o.z - cz
        x += dx; z += dz; px += dx; pz += dz; hitCx = cx; hitCz = cz; pushed++; moved = true
      }
      if (env.vehicles) {
        const cx2 = x + fx * C.axle * sgn, cz2 = z + fz * C.axle * sgn
        if (pushVehicles(env, cx2, cz2, car.y, C.r, _o, _vhit, false)) {
          const dx = _o.x - cx2, dz = _o.z - cz2
          x += dx; z += dz; px += dx; pz += dz; hitCx = cx2; hitCz = cz2; hitObs = _vhit; pushed++; moved = true
        }
      }
    }
    if (!moved) break
  }
  car.blocked = false
  if (C.H) keepPose(car)
  const moved = Math.hypot(x - car.x, z - car.z)
  const ok = inBounds(env.bounds, x, z) && !solidAt(env, x, z, fx, fz, car.y, C) && moved < 5 &&
    groundOk(car, env, x, z, fx, fz, v, moved, C)
  if (ok) {
    car.x = x; car.z = z; car.h = h
    if (pushed) {
      const pl = Math.hypot(px, pz) || 1
      v = applyImpact(car, env, v, fx, fz, vx, vz, px / pl, pz / pl, hitCx, hitCz, hitObs)
    }
  } else {
    car.blocked = true
    if (pushed) {
      const pl = Math.hypot(px, pz) || 1
      v = applyImpact(car, env, v, fx, fz, vx, vz, px / pl, pz / pl, hitCx, hitCz, hitObs)
    } else {
      // (a slope too steep, ice, a drop or the board's edge: it stops, turning on the spot only if that's clear)
      car.hit = Math.max(car.hit, Math.min(1, Math.abs(v) / 10))
      v = Math.abs(v) > 3 ? -v * C.bounce : 0
    }
    if (!solidAt(env, car.x, car.z, fx, fz, car.y, C) && groundOk(car, env, car.x, car.z, fx, fz, 0, 0, C)) car.h = h
  }
  if (C.H && dt > 0 && !haulOn(car, env, C.H, v)) { car.blocked = true; v = 0 }
  else if (C.H) v = _haul.v
  if (pushed || car.blocked || !v && !pinned) car.slip = car.beta = car.turning = 0
  car.v = v
  car.wheelKmh = Math.min(D.top, Math.abs(v) * KMH + wheelSlipKmh(car))
  car.hit = Math.max(0, car.hit - dt * 2)
  settle(car, env, dt, C)
  return pushed > 0 || car.blocked
}

// ---------- the truck's trailer ----------
// car: th, tx, tz as oil/oilhaul.js has them (its heading, where its wheels are), ty, tp, tr: its height at the wheels, pitch and
// roll, tsway: how it leans on its springs, hauled: how far its wheels have rolled; haul: itself as a body in others' way
const _haul = { v: 0 }, _was = { x: 0, z: 0, h: 0, th: 0, tx: 0, tz: 0 }, _t = { x: 0, z: 0 }
const keepPose = car => { for (const k in _was) _was[k] = car[k] }
// after the tractor, which has moved, at speed v: out of what it runs into, swung round its kingpin and the tractor pulled along.
// False where there is no room, or the two would fold up: all of it back where it stood. The speed that is left in _haul.v
function haulOn(car, env, H, v) {
  let free = follow(car, H, v < 0)
  _haul.v = v
  for (let pass = 0, hit = free; pass < 4 && hit; pass++) {
    hit = false
    for (const d of H.body) {
      behind(car, H, d, 0, _t)
      const { x, z } = _t
      carSolids(env).push(x, z, H.r, _o)
      if (env.vehicles && pushVehicles(env, _o.x, _o.z, car.ty, H.r, _o, _vhit, false) && env.onVehicleHit) env.onVehicleHit(_vhit, (_o.x - x) / (Math.hypot(_o.x - x, _o.z - z) || 1), (_o.z - z) / (Math.hypot(_o.x - x, _o.z - z) || 1), Math.abs(v) * KMH)
      const ex = _o.x - x, ez = _o.z - z, e = Math.hypot(ex, ez)
      if (e < .003) continue
      hit = true
      const c = Math.cos(car.th), s = Math.sin(car.th), aside = ex * s + ez * c, on = ex * c - ez * s
      car.th = wrap(car.th + clamp(aside / d, -.05, .05)); car.x += c * on; car.z -= s * on
      if (Math.abs(angleOf(car)) > H.most) car.th = wrap(car.h - Math.sign(angleOf(car)) * H.most)
      seat(car, H)
      // (into something it stops, along it it scrapes)
      _haul.v *= on * v * Math.cos(angleOf(car)) < 0 ? 1 - Math.min(1, Math.abs(on) / e) : .97
    }
    if (hit && pass === 3) free = false
  }
  if (free) {
    const C = carSpec(car), y = env.surface.at(car.tx, car.tz, car.ty + C.step + 1)
    free = inBounds(env.bounds, car.tx, car.tz) && y - car.ty < C.step + .8 && car.ty - y < C.drop + .8 && !solidAt(env, car.x, car.z, Math.cos(car.h), -Math.sin(car.h), car.y, C)
  }
  if (!free) { Object.assign(car, _was); return false }
  car.hauled += (car.tx - _was.tx) * Math.cos(car.th) - (car.tz - _was.tz) * Math.sin(car.th)
  return true
}
// its height and slope between the kingpin and its own wheels, k of the way there; and where its middle is
function levelHaul(car, env, H, k) {
  const top = car.ty + 1.4
  behind(car, H, H.axle, -H.track, _t); const l = env.surface.wheel(_t.x, _t.z, top)
  behind(car, H, H.axle, H.track, _t); const r = env.surface.wheel(_t.x, _t.z, top)
  car.ty += ((l + r) / 2 - car.ty) * k
  car.tp += (Math.atan2(car.y + Math.sin(car.pitch) * H.pin - car.ty, H.axle) - car.tp) * k; car.tr += (Math.atan2(r - l, H.track * 2) - car.tr) * k
  hauledBody(car, H)
}
export function hauledBody(car, H = carSpec(car).H) {
  const b = car.haul, m = behind(car, H, (H.tail - H.nose) / 2, 0, _t)
  b.x = m.x; b.z = m.z; b.y = car.ty; b.h = car.th; b.v = car.v; b.pitch = car.tp; b.board = car.board
}
// straight behind the tractor, or (th) as it was left
export function hitchUp(car, th = null) {
  const { H } = carSpec(car)
  if (!H) return car
  straight(car, H)
  if (Number.isFinite(th)) { car.th = Math.abs(wrap(car.h - th)) < H.most ? th : car.h; seat(car, H) }
  car.ty = car.y
  hauledBody(car, H)
  return car
}

// (env.carSolids: the solids with what only stops a car, the roundabouts' whole islands, which the walker steps up on)
const carSolids = env => env.carSolids ?? env.solids
// whether the car with its middle at (x, z), heading (fx, fz), is in a solid or another vehicle
export const solidAt = (env, x, z, fx, fz, y = 0, C = CAR) =>
  carSolids(env).hit(x + fx * C.axle, z + fz * C.axle, C.r * .9) ||
  carSolids(env).hit(x - fx * C.axle, z - fz * C.axle, C.r * .9) ||
  (!!env.vehicles && (hitVehicles(env, x + fx * C.axle, z + fz * C.axle, y, C.r * .88, false) ||
    hitVehicles(env, x - fx * C.axle, z - fz * C.axle, y, C.r * .88, false)))

// whether its wheels can stand at (x, z), moved h from where they are going at speed v: no step, drop or slope too
// steep at either axle, no ice, no water off a bridge, and not climbing a grade too steep the way it goes
const PAVED = 1, _front = {}, _back = {}
function groundOk(car, env, x, z, fx, fz, v, h, C = CAR) {
  const ax = C.wheelbase / 2, top = car.y + C.step + C.grade * (h + ax)
  const yf = env.surface.at(x + fx * ax, z + fz * ax, top, _front), yb = env.surface.at(x - fx * ax, z - fz * ax, top, _back)
  const y = (yf + yb) / 2
  // (into deep water it may go, down off a quay too, but not over the side of a bridge)
  const wet = !dry(env, x + fx * ax, z + fz * ax, yf) || !dry(env, x - fx * ax, z - fz * ax, yb)
  if (wet && (env.ice || env.surface.deck(env.surface.at(car.x, car.z, car.y + C.step), car.x, car.z))) return false
  if (y - car.y > C.step + C.grade * h || !wet && car.y - y > C.drop + C.grade * h) return false
  // (up the way it goes: the wheels ahead higher than those behind by more than the grade)
  const up = (yf - yb) / C.wheelbase * (v < 0 ? -1 : 1)
  // (on a road it climbs a little steeper: some ramps end in a short kink up to the road they meet)
  return !(h > 0 && up > (_front.road && _back.road ? PAVED : C.grade))
}

// The car's springs: how stiff (rad/s; critically damped, so it settles without bouncing) for its height and for its
// pitch and roll
export const RIDE = { y: 14, tilt: 12 }

// A critically damped spring at x (speed v) after a target now at to, moving at tv: dt later. Exact for any dt, so it
// never overshoots or blows up on a long frame. Returns the new place; the new speed in _sp.v, and in o[key] if given
const _sp = { v: 0 }
export function spring(x, v, to, tv, w, dt, o = null, key = '') {
  // (the error from where the target was at the frame's start, and its rate; e'' = -w² e - 2w e')
  const e0 = x - (to - tv * dt), ev0 = v - tv, c = ev0 + w * e0, k = Math.exp(-w * dt)
  _sp.v = tv + (ev0 - w * c * dt) * k
  if (o) o[key] = _sp.v
  return to + (e0 + c * dt) * k
}

// How the car stands on what is drawn under its four wheels, into _s: the height of its middle, its slope along and across
// (y a unit), and each wheel's own height (front left, front right, rear left, rear right). A wheel out over an edge (a
// deck's, a quay's: more than HANG from the height at its axle's middle) hangs level with it. The body is held up where the ground between the
// wheels would come through its belly
const HANG = .8, _s = { y: 0, along: 0, across: 0, at: [0, 0, 0, 0] }
function stand(car, env, C) {
  const [f, b, w] = C.wheels, fx = Math.cos(car.h), fz = -Math.sin(car.h), rx = -fz, rz = fx, S = env.surface, at = _s.at
  const top = car.y - car.airY + C.step + 1
  for (let k = 0; k < 2; k++) {
    // (the middle where groundOk looked: the model's own axles are a little further forward)
    const u = k ? b : f, x = car.x + fx * u, z = car.z + fz * u, a = (k ? -1 : 1) * C.wheelbase / 2, mid = S.wheel(car.x + fx * a, car.z + fz * a, top)
    for (let m = 0; m < 2; m++) {
      const o = m ? w : -w, y = S.wheel(x + rx * o, z + rz * o, top)
      at[k * 2 + m] = Math.abs(y - mid) > HANG ? mid : y
    }
  }
  const front = (at[0] + at[1]) / 2, back = (at[2] + at[3]) / 2
  _s.along = (front - back) / (f - b)
  _s.across = (at[1] + at[3] - at[0] - at[2]) / (4 * w)
  _s.y = front - _s.along * f
  const l = S.wheel(car.x - rx * w, car.z - rz * w, top), r = S.wheel(car.x + rx * w, car.z + rz * w, top)
  _s.y += clamp(Math.max(l + _s.across * w, r - _s.across * w) - _s.y - C.belly, 0, HANG)
}
// The wheels put on the ground whatever the body does: how far each stands over the body's level there, within the
// springs' travel (up, down). A wheel at the end of its travel up lifts the body with it, so it never sinks in
const TRAVEL = [.22, .14]
function rideOn(car, C) {
  const [f, b, w] = C.wheels, tp = Math.tan(car.pitch), tr = Math.tan(car.roll)
  let most = 0
  for (let k = 0; k < 4; k++) {
    car.ride[k] = _s.at[k] - car.y - tp * (k < 2 ? f : b) - tr * (k % 2 ? w : -w)
    most = Math.max(most, car.ride[k] - TRAVEL[0])
  }
  if (most) { car.y += most; car.vy = Math.max(car.vy, 0) }
  for (let k = 0; k < 4; k++) car.ride[k] = Math.max(-TRAVEL[1], car.ride[k] - most)
}
// a car nobody drives, standing where it is
export function standCar(car, env, top = Infinity) {
  const C = carSpec(car)
  // (from the ground there, whatever its height was; top: what is over it doesn't count, the bridge it stands under)
  car.y = env.surface.at(car.x, car.z, top); car.airY = 0
  if (C.H) car.ty = env.surface.at(car.tx, car.tz, Math.min(top, car.y + 2.5))
  settle(car, env, 0, C)
}

// the car's height, pitch and roll from its wheels on the surface, on springs, as a car's suspension. The height's
// target moves as fast as the road climbs under the car (its speed times the slope between the axles), so it follows a
// grade with no lag: the grade of the road's line, not of the humps and holes drawn on it, which reach the body only through
// the springs. They are stiff: at a crawl it follows every hump, at speed the wheels take the small ones (rideOn). Where the grade changes (the road's line has corners: the motorway onto a bridge) it rises
// smoothly into the new one rather than being kicked at once: at 200 km/h a kick a frame was a jolt on screen
function settle(car, env, dt, C = CAR) {
  stand(car, env, C)
  const y = _s.y
  // Longitudinal weight transfer (squat/dive; motorcycles dive noticeably harder on front brakes) and lateral cornering body roll
  const squat = car.crashed ? 0 : clamp((car.gSmooth || 0) * .0075 * C.squatScale, C.moto ? -.075 : -.045, C.moto ? .06 : .04)
  const bodyRoll = car.crashed ? 0 : clamp(-(car.latG || 0) * .0038 * (C.rollScale ?? 1), -.068, .068)
  const pitch = Math.atan(_s.along) + squat
  // (a bicycle's or motorcycle's own lean, car.lean, is what its bend asks for, whatever the ground's slope to its side; standing, on its stand)
  const rawLean = C.leans ? Math.atan((car.latG || 0) * 1.35 / 9.8) - (Math.abs(car.v) < .3 ? (C.moto ? .11 : .09) : 0) : Math.atan(_s.across) + bodyRoll
  const roll = C.moto ? clamp(rawLean, -.88, .88) * (1 - .72 * clamp((car.up || 0) / .85, 0, 1)) : rawLean
  car.bounced = false
  car.bounceSev = 0
  car.scrape = 0
  if (!(dt > 0)) { car.y = y; car.pitch = pitch; car.roll = C.leans ? 0 : roll; car.lean = C.leans ? roll : 0; car.vy = car.vp = car.vr = car.dive = car.diveV = car.sway = car.swayV = 0; rideOn(car, C); if (C.H) { car.tsway = 0; levelHaul(car, env, C.H, 1) } return }
  const stiffness = 1.08 * C.rideScale, ax = C.wheelbase / 2, fx = Math.cos(car.h), fz = -Math.sin(car.h), top = car.y - car.airY + C.step + 1
  const grade = (env.surface.at(car.x + fx * ax, car.z + fz * ax, top) - env.surface.at(car.x - fx * ax, car.z - fz * ax, top)) / C.wheelbase
  const baseY = spring(car.y - car.airY, car.vy, y, car.v * grade, RIDE.y * stiffness, dt); car.vy = _sp.v
  const baseP = spring(car.pitch - car.pitchOff, car.vp, pitch, 0, RIDE.tilt * stiffness, dt); car.vp = _sp.v
  const baseR = spring(C.leans ? car.lean : car.roll - car.rollOff, car.vr, roll, 0, RIDE.tilt * stiffness, dt); car.vr = _sp.v
  let wreckLift = 0
  if (car.crashed && (car.airY > 0 || car.airVy > 0 || Math.abs(car.pitchOff) > .003 || Math.abs(car.rollOff) > .003 || Math.abs(car.pitchRate) > .01 || Math.abs(car.rollRate) > .01)) {
    car.airVy -= CRASH.gravity * dt
    car.airY += car.airVy * dt
    if (car.airY <= 0) {
      car.airY = 0
      if (car.airVy < -1.4) {
        car.bounced = true
        car.bounceSev = clamp((-car.airVy - 1.2) / 7.5, .22, 1)
        car.airVy = -car.airVy * .42
        car.pitchRate *= .55
        car.rollRate *= .62
      } else {
        car.airVy = 0
        car.pitchRate *= Math.exp(-dt * 7)
        car.rollRate *= Math.exp(-dt * 6)
      }
    }
    car.pitchOff = clamp(car.pitchOff + car.pitchRate * dt, -1.35, 1.35)
    // Unrestricted barrel rolls while airborne; on the ground settle onto nearest natural side/roof/wheels
    car.rollOff += car.rollRate * dt
    if (car.airY === 0) {
      const wrapped = Math.atan2(Math.sin(car.rollOff), Math.cos(car.rollOff))
      const targetRoll = Math.round(wrapped / (Math.PI / 2)) * (Math.PI / 2)
      car.rollOff = wrapped + (targetRoll - wrapped) * (1 - Math.exp(-dt * 5.2))
      car.pitchOff *= Math.exp(-dt * 5.2)
    }
    // Keep a rolled/inverted car's side or crushed roof resting on top of the road instead of sinking into it
    const sinR = Math.abs(Math.sin(car.rollOff)), inv = Math.max(0, -Math.cos(car.rollOff))
    wreckLift = (sinR * .55 + inv * .95) * (C.size ?? .9)
    if (car.airY === 0 && (sinR > .55 || inv > .3)) {
      const slideSpd = Math.hypot(car.v, car.impVx, car.impVz)
      car.scrape = clamp(slideSpd / 6, 0, 1)
    }
  }
  // (the body of one that rocks, over its wheels: car.dive, car.sway)
  if (C.rocks) rock(car, (car.gSmooth || 0) * 1.35, (car.latG || 0) * 1.35, car.surface !== 'asphalt', dt, Math.abs(car.v) * 1.35)
  // (what is in the tank goes over after the cab)
  if (C.H) { car.tsway += (car.sway * .8 - car.tsway) * (1 - Math.exp(-3 * dt)); levelHaul(car, env, C.H, 1 - Math.exp(-12 * dt)) }
  car.y = baseY + car.airY + wreckLift
  car.pitch = baseP + car.pitchOff
  if (C.leans) car.lean = baseR; else car.roll = baseR + car.rollOff
  if (car.airY > 0) car.ride.fill(-TRAVEL[1]); else rideOn(car, C)
}

// Where the walker gets out of the car: by the driver's door (the left), else the right, behind, in front, or the
// nearest free place
export function exitSpot(car, env) {
  const fx = Math.cos(car.h), fz = -Math.sin(car.h), rx = -fz, rz = fx
  const out = carSpec(car).out ?? 1.8, end = out + 1.4
  for (const [u, w] of [[0, -out], [0, out], [-end, 0], [end, 0]]) {
    const x = car.x + fx * u + rx * w, z = car.z + fz * u + rz * w
    const y = env.surface.at(x, z, car.y + 1)
    if (inBounds(env.bounds, x, z) && !env.solids.hit(x, z, WALKER.r) && dry(env, x, z, y) &&
      !((env.vehicles || env.standing) && hitVehicles(env, x, z, y, WALKER.r, false, y))) return { x, z }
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
// (the line from the car to where the camera would be, for blocked(u): set by chaseStep, no closure a frame)
const _l = { px: 0, py: 0, pz: 0, dx: 0, dy: 0, dz: 0, env: null }
function blocked(u) {
  const x = _l.px + _l.dx * u, y = _l.py + _l.dy * u, z = _l.pz + _l.dz * u
  return (_l.env.walls ?? _l.env.solids).hit(x, z, CHASE.r, y) || y < _l.env.surface.at(x, z, y) + CHASE.clear
}
// (C: how far off it sits and the rest, for something bigger than a car: oilchase.js)
export function chaseStep(cam, car, dt, env, C = CHASE) {
  // (the truck: halfway between the ways the two point, round the middle of both)
  const bend = C.mid ? wrap(car.h - car.th) / 2 : 0, ch = car.h - bend
  const fx = Math.cos(ch), fz = -Math.sin(ch), cx = car.x - fx * (C.mid ?? 0), cz = car.z - fz * (C.mid ?? 0)
  const heading = ch - .64 * (car.slip ?? 0)
  const fresh = cam.fresh || !(dt > 0)
  if (fresh) { cam.yaw = heading; cam.pull = 1; cam.base = car.y; cam.vb = cam.rate = car.vy ?? 0; cam.fresh = false }
  else {
    cam.yaw += wrap(heading - cam.yaw) * (1 - Math.exp(-C.turn * dt))
    cam.rate += ((car.vy ?? 0) - cam.rate) * (1 - Math.exp(-C.rise * dt))
    cam.base = spring(cam.base, cam.vb, car.y, cam.rate, C.ride, dt); cam.vb = _sp.v
  }
  // behind the car, turned round it by the orbit, raised by the tilt; a little further back at speed and under smooth acceleration
  const a = cam.yaw + Math.PI + cam.orbit, bx = Math.cos(a), bz = -Math.sin(a)
  const sp = Math.min(1, Math.abs(car.v) * KMH / FAR_AT)
  const gPull = car.crashed ? 0 : clamp((car.gSmooth || 0) / CAR.grip, -.25, 1) * .32
  const dist = C.back * (1 + C.far * sp * sp) + gPull
  const high = car.sunk ? C.up + (C.low - C.up) * Math.min(1, car.sunk.t / 4) : C.up
  const back = dist * Math.cos(cam.tilt), up = high + dist * Math.sin(cam.tilt)
  const px = cx, py = cam.base + C.look, pz = cz
  _l.px = px; _l.py = py; _l.pz = pz; _l.dx = bx * back; _l.dy = up - C.look; _l.dz = bz * back; _l.env = env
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
  cam.pull = fresh || t < cam.pull ? t : Math.min(t, cam.pull + C.out * dt)
  cam.x = px + _l.dx * cam.pull; cam.y = py + _l.dy * cam.pull; cam.z = pz + _l.dz * cam.pull
  _l.env = null
  const floor = env.surface.at(cam.x, cam.z, cam.y + 1) + C.clear
  if (cam.y < floor) cam.y = floor
  cam.tx = cx + fx * C.ahead; cam.ty = py; cam.tz = cz + fz * C.ahead
  return cam
}

// ---------- GTA-style slow-motion crash camera ----------
// Frames the damaged exterior of the crashed car from a low dramatic 3/4 angle, slowly orbiting and pulling back
// while time dilates to CRASH.slowMo, keeping clear of buildings and terrain.
export function createCrashCam(car, impact = null, reduce = false) {
  const side = (impact?.lz ?? 0) >= 0 ? 1 : -1
  const frontHit = !impact || impact.zone === 'front' || Math.abs(impact.lx) >= Math.abs(impact.lz)
  // Start on a dramatic low front-3/4 or rear-3/4 angle showing the crushed zone
  const baseOffset = frontHit ? (impact?.zone === 'rear' ? Math.PI - side * .65 : side * .62) : side * 1.15
  const angle = car.h + baseOffset
  return {
    t: 0, dur: reduce ? 1.8 : CRASH.duration, angle, dir: -side,
    x: car.x, y: car.y + CRASH.height, z: car.z,
    tx: car.x, ty: car.y + .85, tz: car.z,
    roll: 0, shake: reduce ? 0 : 1, jolt: 0, fov: reduce ? 52 : 44,
    timeScale: reduce ? .5 : .02, done: false,
    zone: impact?.zone ?? 'front',
  }
}
export function crashCamStep(cam, car, dt, env, reduce = false) {
  cam.t += Math.max(0, dt)
  const u = clamp(cam.t / cam.dur, 0, 1)
  const smoothU = u * u * (3 - 2 * u)
  // Burnout-style impact hitstop freeze, then silky slow motion
  cam.timeScale = reduce ? .5 : (cam.t < CRASH.hitstop ? .02 : CRASH.slowMo + .15 * smoothU * smoothU)
  cam.fov = reduce ? 52 : 44 + 11 * smoothU
  if (!reduce && cam.t >= CRASH.hitstop) cam.angle += cam.dir * CRASH.orbitRate * dt
  const dist = CRASH.dist + CRASH.pullBack * smoothU
  const height = CRASH.height + 1.55 * smoothU
  const fx = Math.cos(car.h), fz = -Math.sin(car.h)
  const focusShift = cam.zone === 'front' ? .7 : cam.zone === 'rear' ? -.7 : 0
  const px = car.x + fx * focusShift, py = car.y + .85, pz = car.z + fz * focusShift
  const ox = Math.cos(cam.angle) * dist, oz = -Math.sin(cam.angle) * dist
  _l.px = px; _l.py = py; _l.pz = pz; _l.dx = ox; _l.dy = height - .85; _l.dz = oz; _l.env = env
  let t = 1
  for (let i = 1; i <= 18; i++) {
    if (!blocked(i / 18)) continue
    let lo = (i - 1) / 18, hi = i / 18
    for (let k = 0; k < 5; k++) { const m = (lo + hi) / 2; if (blocked(m)) hi = m; else lo = m }
    t = lo
    break
  }
  cam.x = px + ox * t; cam.y = py + (height - .85) * t; cam.z = pz + oz * t
  _l.env = null
  const floor = env.surface.at(cam.x, cam.z, cam.y + 1) + CHASE.clear
  if (cam.y < floor) cam.y = floor
  cam.tx = px; cam.ty = py; cam.tz = pz
  cam.shake = reduce ? 0 : Math.max(0, 1 - cam.t * 1.9)
  cam.jolt = reduce ? 0 : Math.max(0, (cam.jolt || 0) - dt * 2.8)
  cam.roll = reduce ? 0 : CRASH.tilt * cam.dir * Math.min(1, cam.t * 1.8)
  if (cam.t >= cam.dur) cam.done = true
  return cam
}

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
