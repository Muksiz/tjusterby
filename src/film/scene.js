// The intro film's picture (main.js plays it in intro.html, cinematics/drive745/ renders it to a video): on a strip of
// the real map (world.js: a winter night, no traffic, no lights in the houses), an old maroon Volvo 745 driving from Hindhår along Kungsvägen, right onto Tjusterbyvägen, right onto Storkärrsvägen and into the farm's drive
// (world/homestead.js), where its engine seizes and smoke rises from under the bonnet. The drive, its gears and its
// shots are worked out in route.js; the sound is soundtrack.js.
import { raggCar } from '../assets/vehicles/raggare.js'
import { standardMat } from '../world/material.js'
import { MAT } from '../world/kit.js'
import { ROAD_UP } from '../world/ground.js'
import { filmRoute, drive, gearbox, filmShots, routeAt, timeAt, wheelTracks, halfBumps, BREAK_SHORT, SPEED } from './route.js'
import { wheelsOf, REAR, WHEELBASE, TRACK } from './car745.js'
import { SEIZE } from './diesel.js'

// the 745's paint: maroon, faded
const MAROON = 0x6b2526
// how long the fade up from black takes at the start (seconds)
const FADE_IN = 2.2

// The film on its world (world.js createFilmWorld): a generator, a slice of the setting up at a time (rideOf), that returns
// { R, D, G, shots, end, car, frame(f, dt), sound(f), scrapes }. frame(f, dt) poses the car and the smoke at the film's
// time f (seconds; dt since the last frame, for the smoke) and returns { view (the camera, for world.cinematic), fade
// (0–1, black over it) }; sound(f) what the soundtrack needs then; scrapes: rideOf's. end: the film's length
export function* filmScene(world) {
  const R = filmRoute(world.roadNet)
  if (!R) throw Error('the intro route is missing from the map')
  const D = drive(R), G = gearbox(D), shots = filmShots(R, D)
  const tBreak = timeAt(D, R.len - BREAK_SHORT)
  // the car: the raggare's 745 (raggare.js), its paint and the rest on materials of their own that the winter leaves
  // clear (no snow on the bonnet or the glass, winter.js; MAT.vcShiny, which the parked cars share, has its snow
  // already). The paint a maroon whose clear coat has gone: dull, not shiny
  const car = raggCar('volvo', { pick: a => a[0] })
  car.traverse(o => {
    // (the body's: vertex coloured, not glowing; the lamps keep theirs)
    if (!o.isMesh || !o.material?.isWorldStandardMaterial || !o.material.vertexColors || o.material.emissive?.getHex()) return
    const paint = o.material !== MAT.vcShiny
    const m = paint ? standardMat({ vertexColors: true, roughness: .72, metalness: .05, color: MAROON }) : standardMat({ vertexColors: true, roughness: .32, metalness: .25 })
    m.userData.noSnow = true
    o.material = m
  })
  const wheels = wheelsOf(car)
  const ride = yield* rideOf(world, R)
  world.add(car)

  // (the shots one after another: the film's time at which each starts, and its end)
  const starts = []
  shots.reduce((t, s) => { starts.push(t); return t + s.time[1] - s.time[0] }, 0)
  const end = starts[starts.length - 1] + shots[shots.length - 1].time[1] - shots[shots.length - 1].time[0]
  // (the smoke: once it has broken down, how long since and how much is owed; it locks SEIZE.sag + .labour after)
  const lockIn = SEIZE.sag + SEIZE.labour
  let shot = -1, headX = 0, headZ = 0, smokeT = 0, smokeAcc = 0
  const at = { x: 0, y: 0, z: 0 }, view = { target: [0, 0, 0], dist: 10, phi: 1.2, theta: 0 }

  function frame(f, dt) {
    f = Math.max(0, Math.min(end, f))
    let k = 0
    while (k < shots.length - 1 && f >= starts[k + 1]) k++
    if (k !== shot) { shot = k; headX = headZ = 0 }
    const S = shots[shot], t = S.time[0] + (f - starts[shot])
    // the car at the drive's time t: its front axle on the line, the rear trailing, its wheels on the road (rideOf)
    const { s } = D.at(t), p = routeAt(R, s)
    ride.place(car, s)
    wheels?.set(ride.steer, s)
    at.x = car.position.x; at.y = car.position.y; at.z = car.position.z
    // the camera: fixed and still, looking at a fixed point (look; the sign's shot at the sign), fixed and looking at
    // the car, or chasing it (its heading smoothed, so the bends don't shake it)
    const tx = at.x, ty = at.y + 1, tz = at.z
    let dist
    const still = S.sign ?? S.look
    if (still) {
      // held on its point from the camera's place while the car goes past (and, the sign's, on after it has gone)
      const sg = still, sy = world.groundAt(sg.x, sg.z) + sg.up, dx = S.cam[0] - sg.x, dy = S.cam[1] - sy, dz = S.cam[2] - sg.z
      const d0 = Math.hypot(dx, dy, dz)
      view.phi = Math.acos(Math.max(-1, Math.min(1, dy / d0))); view.theta = Math.atan2(dx, dz)
      view.target[0] = sg.x; view.target[1] = sy; view.target[2] = sg.z; view.dist = d0
      dist = Math.hypot(S.cam[0] - p.x, S.cam[1] - p.y, S.cam[2] - p.z)
    } else if (S.cam) {
      const dx = S.cam[0] - tx, dy = S.cam[1] - ty, dz = S.cam[2] - tz
      dist = Math.hypot(dx, dy, dz)
      view.phi = Math.acos(Math.max(-1, Math.min(1, dy / dist))); view.theta = Math.atan2(dx, dz)
    } else {
      const e = headX || headZ ? Math.min(1, dt * 2.5) : 1
      headX += (p.hx - headX) * e; headZ += (p.hz - headZ) * e
      const c = Math.cos(S.chase.swing), sn = Math.sin(S.chase.swing), bx = -headX * c - headZ * sn, bz = -headZ * c + headX * sn
      dist = S.chase.dist; view.phi = S.chase.phi; view.theta = Math.atan2(bx, bz)
    }
    if (!still) { view.target[0] = tx; view.target[1] = ty; view.target[2] = tz; view.dist = Math.max(8.2, dist) }
    // smoke from under the bonnet once it has broken down, as it rolls to a stop: thin at first, dark once it has locked
    if (t >= tBreak) {
      smokeT += dt
      smokeAcc += dt * (smokeT < lockIn ? 4 : Math.max(3, 16 - (smokeT - lockIn) * 2))
      const hx = Math.cos(car.rotation.y), hz = -Math.sin(car.rotation.y)
      while (smokeAcc >= 1) {
        smokeAcc--
        const dark = smokeT > lockIn && smokeT < lockIn + 1.5
        world.puff(at.x + hx * 1.7, at.y + 1.05, at.z + hz * 1.7, {
          color: dark ? 0x4a4c50 : 0xb8bec6, size: dark ? 1.3 : .9, grow: dark ? 4.6 : 3.2, life: dark ? 2.6 : 2,
          rise: 2.4, drift: 1, spread: .6, alpha: dark ? .7 : .5,
        })
      }
    }
    return { view, fade: Math.max(0, 1 - f / FADE_IN) }
  }
  // what the soundtrack needs at film time f, the scene left as it is: { t (the drive's time), s, v, rpm, load (0–1:
  // how hard it pulls), level (0–1: how loud, by the camera's distance from the car), broke }
  function sound(f) {
    f = Math.max(0, Math.min(end, f))
    let k = 0
    while (k < shots.length - 1 && f >= starts[k + 1]) k++
    const S = shots[k], t = S.time[0] + (f - starts[k]), { s, v } = D.at(t), p = routeAt(R, s), a1 = D.at(t + .2).v
    const dist = S.cam ? Math.hypot(S.cam[0] - p.x, S.cam[1] - p.y - (S.sign ?? S.look ? 0 : 1), S.cam[2] - p.z) : S.chase.dist
    return { t, s, v, rpm: G.rpm(t), load: Math.max(0, Math.min(1, .3 + (a1 - v) / .2 / SPEED.accel * .7)), level: Math.min(1, 13 / Math.max(6, dist)), broke: t >= tBreak }
  }
  return { R, D, G, shots, end, car, ride, frame, sound, scrapes: ride.scrapes }
}

// How the car sits on the road at each point of R: its wheels' ways (route.js wheelTracks: the front axle on the line,
// the rear one trailing), and under each wheel the surface as drawn (world.surface: the roads, the gravel, the lot),
// its bumps and dips at half their size (halfBumps) so the car rides them rather than every ripple; where nothing is
// drawn under a wheel, the ground and a road's height over it. A generator, a slice of the work at a time; it returns
// { place(car, s), steer }: place sets the car at s (its middle between the axles, turned along them, pitched and
// rolled to its wheels' heights) and steer to the front wheels' angle there
// the bumpers' undersides (local x, y; volvo.js) and how far out to the sides they reach
const BUMPERS = [[-2.3, .17], [2.33, .18]], BUMPER_SIDE = .8
// dips nearer than SCRAPE_GAP along the road heard as one scrape; none shallower than SCRAPE_MIN; SCRAPE_FULL deep at full
// loudness
const SCRAPE_GAP = 1.5, SCRAPE_MIN = .015
export const SCRAPE_FULL = .07
function* rideOf(world, R) {
  const T = wheelTracks(R, WHEELBASE), n = T.at.length
  // (the surface only near the route)
  const cells = new Set(), C = 2, key = (i, j) => i * 100003 + j
  for (const q of R.pts) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) cells.add(key(Math.floor(q.x / C) + i, Math.floor(q.z / C) + j))
  const surf = yield* world.surface((x, z) => cells.has(key(Math.floor(x / C), Math.floor(z / C))))
  const H = [[], [], [], []]
  for (const [i, w] of T.at.entries()) {
    if (i % 500 === 0) yield
    const rx = -w.hz * TRACK, rz = w.hx * TRACK, yF = routeAt(R, w.s).y + .4, yR = routeAt(R, w.s - WHEELBASE).y + .4
    const at = [[w.fx - rx, w.fz - rz, yF], [w.fx + rx, w.fz + rz, yF], [w.rx - rx, w.rz - rz, yR], [w.rx + rx, w.rz + rz, yR]]
    at.forEach(([x, z, y], k) => H[k].push(surf(x, z, y) ?? world.groundAt(x, z) + ROAD_UP))
  }
  const B = H.map(h => halfBumps(h, T.ds))
  // where the bumpers' undersides dip into the road (the car's body tipped to its wheels; its suspension doesn't give):
  // each stretch, its start and end on the route and how deep at most, for the scrape on the gravel
  const scrapes = []
  let cur = null
  for (const [i, w] of T.at.entries()) {
    const hx = (w.fx - w.rx) / WHEELBASE, hz = (w.fz - w.rz) / WHEELBASE, y0 = routeAt(R, w.s).y + .4
    let deep = 0
    for (const [bx, by] of BUMPERS) for (const side of [-1, 0, 1]) {
      // (the bumper's height over the line through the wheels on its side, and the road under it)
      const k = (bx - REAR) / WHEELBASE, sw = side ? (side < 0 ? [0, 2] : [1, 3]) : null
      const yF = sw ? B[sw[0]][i] : (B[0][i] + B[1][i]) / 2, yR = sw ? B[sw[1]][i] : (B[2][i] + B[3][i]) / 2
      const x = w.rx + hx * (bx - REAR) - hz * BUMPER_SIDE * side, z = w.rz + hz * (bx - REAR) + hx * BUMPER_SIDE * side
      const g = surf(x, z, y0)
      if (g != null) deep = Math.max(deep, g - (yR + (yF - yR) * k + by))
    }
    // (dips a little apart one scrape; a touch too slight to hear none)
    if (deep > 0 && cur && w.s - cur.to < SCRAPE_GAP) { cur.to = w.s; cur.deep = Math.max(cur.deep, deep) }
    else if (deep > 0) scrapes.push(cur = { from: w.s, to: w.s, deep })
  }
  scrapes.splice(0, scrapes.length, ...scrapes.filter(e => e.deep > SCRAPE_MIN))
  const out = { steer: 0, T, H, B, scrapes }
  out.place = (car, s) => {
    const f = Math.max(0, Math.min(n - 1.001, s / T.ds)), i = Math.floor(f), u = f - i, a = T.at[i], b = T.at[i + 1]
    const L = (x, y) => x + (y - x) * u
    const rx = L(a.rx, b.rx), rz = L(a.rz, b.rz), fx = L(a.fx, b.fx), fz = L(a.fz, b.fz), l = Math.hypot(fx - rx, fz - rz) || 1
    const hx = (fx - rx) / l, hz = (fz - rz) / l
    const [fl, fr, rl, rr] = B.map(h => L(h[i], h[i + 1]))
    const yF = (fl + fr) / 2, yR = (rl + rr) / 2
    car.position.set(rx + hx * -REAR, yR + (yF - yR) * -REAR / WHEELBASE, rz + hz * -REAR)
    car.rotation.set(Math.atan2((fl + rl) / 2 - (fr + rr) / 2, 2 * TRACK), Math.atan2(-hz, hx), Math.atan2(yF - yR, WHEELBASE))
    out.steer = L(a.steer, b.steer)
  }
  return out
}
