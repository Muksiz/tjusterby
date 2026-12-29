// The intro film's picture (cinematics/game-intro/ renders it to the video the game starts with, src/story/intro.js): on a strip of
// the real map (world.js: a winter night, no traffic, no lights in the houses), an old maroon Volvo 745 driving from Hindhår along Kungsvägen, right onto Tjusterbyvägen, right onto Storkärrsvägen and into the farm's drive
// (world/homestead.js), where its engine seizes and smoke rises from under the bonnet. The opening takes the turn past
// Tjusterby's sign is shown, the tail out on the snow, fading under the sign in optics.js (route.js introShots). The drive, its gears and its
// shots are worked out in route.js; the sound is soundtrack.js.
import { raggCar } from '../../../src/assets/vehicles/raggare.js'
import { standardMat } from '../../../src/world/material.js'
import { MAT } from '../../../src/world/kit.js'
import { ROAD_UP } from '../../../src/world/ground.js'
import { filmRoute, drive, gearbox, introShots, routeAt, timeAt, wheelTracks, halfBumps, slipAt, slideAt, limiterAt, BLACK, BREAK_SHORT, RPM, SPEED } from './route.js'
import { wheelsOf, REAR, WHEELBASE, TRACK } from './car745.js'
import { SEIZE } from './diesel.js'

// the 745's paint: maroon, faded
const MAROON = 0x6b2526
// the end of the tailpipe (local x, y, z; volvo.js body15)
const PIPE = [-2.45, .21, .65]
// the clutch kick: how long the revs climb (seconds), to what, what they drop to as it bites, and how long it labours
const KICK = { up: .42, top: 3850, held: 3050, ease: .85 }
// how long the start takes (seconds): the picture up from black and the sound up from nothing, together
const FADE_IN = 1
// and down to black at the end, once the car has gone
const FADE_OUT = 1.2

// The film on its world (world.js createFilmWorld): a generator, a slice of the setting up at a time (rideOf), that returns
// { R, D, G, shots, end, car, frame(f, dt), sound(f), scrapes }. frame(f, dt) poses the car and the smoke at the film's
// time f (seconds; dt since the last frame, for the smoke) and returns { view (the camera, for world.cinematic), fade
// (0–1, black over it) }; sound(f) what the soundtrack needs then; scrapes: rideOf's. end: the film's length
export function* filmScene(world) {
  const R = filmRoute(world.roadNet)
  if (!R) throw Error('the intro route is missing from the map')
  const D = drive(R), G = gearbox(D), shots = introShots(R, D)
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
  const cutAt = starts[starts.length - 1] + shots[shots.length - 1].time[1] - shots[shots.length - 1].time[0]
  // (then black, the engine still heard going away)
  const end = cutAt + BLACK
  // (the smoke: once it has broken down, how long since and how much is owed; it locks SEIZE.sag + .labour after)
  const lockIn = SEIZE.sag + SEIZE.labour
  let shot = -1, headX = 0, headZ = 0, smokeT = 0, smokeAcc = 0, snowAcc = 0, sootAcc = 0, soot = 0, lastPipe = null
  const at = { x: 0, y: 0, z: 0 }, view = { target: [0, 0, 0], dist: 10, phi: 1.2, theta: 0 }

  // (the slide started by a clutch kick, route.js slideAt: the clutch down and the foot in it from tIn, dropped at tKick)
  const sKick = slideAt(R), tKick = timeAt(D, sKick), tIn = tKick - KICK.up
  // how far the rear wheels have turned at s: spinning faster than the car goes once the clutch bites
  const rearRoll = s => s < sKick ? s : s + 7 * (1 - Math.exp((sKick - s) / 5)) + 1.1 * Math.max(0, Math.min(Q.to, s) - Q.from)
  // (out of the corner the rear wheels spin up until the engine is on its limiter, till they grip: route.js limiterAt)
  const Q = limiterAt(R), tClimb = timeAt(D, Q.from), tLimit = timeAt(D, Q.at), tGrip = timeAt(D, Q.to)
  const limited = t => t >= tLimit && t < tGrip
  // how hard the engine labours as the clutch bites (1, easing off to 0)
  const bite = t => t < tKick ? 0 : Math.exp((tKick - t) / KICK.ease)
  // the throttle (0–1) at the drive's time t: what the acceleration takes; wide open for the clutch kick, and as long as
  // the tail is out
  const throttle = t => {
    if ((t >= tIn && t < tKick + .8) || (t >= tClimb && t < tGrip)) return 1
    const { s, v } = D.at(t), loose = slipAt(R, s).loose
    return Math.max(loose, Math.min(1, Math.max(0, .3 + (D.at(t + .2).v - v) / .2 / SPEED.accel * .7)))
  }
  function frame(f, dt) {
    f = Math.max(0, Math.min(end, f))
    world.setTime(f)
    let k = 0
    while (k < shots.length - 1 && f >= starts[k + 1]) k++
    if (k !== shot) { shot = k; headX = headZ = 0 }
    const S = shots[shot], t = S.time[0] + (f - starts[shot])
    // the car at the drive's time t: its front axle on the line, the rear trailing, its wheels on the road (rideOf)
    const { s } = D.at(t), p = routeAt(R, s)
    ride.place(car, s)
    wheels?.set(ride.steer, s, rearRoll(s))
    // (the tail squatting as the clutch bites)
    car.rotation.z += t < tKick ? 0 : .035 * (Math.exp((tKick - t) / .4) - Math.exp((tKick - t) / .07))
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
    // snow thrown up by the rear wheels while the tail is out
    const loose = slipAt(R, s).loose
    snowAcc = loose > .12 ? snowAcc + dt * 70 * loose : 0
    while (snowAcc >= 1) {
      snowAcc--
      const k = Math.random() < .5 ? 1 : -1, hx = Math.cos(car.rotation.y), hz = -Math.sin(car.rotation.y)
      world.puff(at.x + hx * (REAR - .3) - hz * TRACK * k, at.y + .08, at.z + hz * (REAR - .3) + hx * TRACK * k, { color: 0xdfe6f2, size: .3, grow: 1.1, life: .8, rise: .6, drift: 1.8, spread: .3, alpha: .4 * loose })
    }
    // the old diesel's soot out of the tailpipe, one plume: thick and black as the throttle is stabbed open (the clutch
    // kick, and again as it bites, the next gear going in: the foot is off it through each change), thinning slowly after, a haze as long as it
    // is held wide open, nothing off it nor once the engine has died. Many small faint puffs that overlap, laid along the
    // way the pipe has come since the last frame, so it hangs together
    if (t < tBreak) {
      const foot = u => G.shifts.some(g => u >= g.t && u < g.t + RPM.shift) ? 0 : throttle(u)
      const now = foot(t), stab = Math.min(1, Math.max(0, now - foot(t - .3)) * 1.6)
      soot = Math.max(stab, .95 * bite(t), limited(t) ? .45 + .35 * Math.random() : 0, .3 * Math.max(0, (now - .7) / .3), soot * Math.exp(-dt / .45))
      const hx = Math.cos(car.rotation.y), hz = -Math.sin(car.rotation.y)
      const px = at.x + hx * PIPE[0] - hz * PIPE[2], pz = at.z + hz * PIPE[0] + hx * PIPE[2], way = lastPipe && k === lastPipe[2] ? lastPipe : [px, pz]
      sootAcc = soot > .04 ? sootAcc + Math.max(dt * (30 + 60 * soot), Math.hypot(px - way[0], pz - way[1]) * 14) : 0
      const n = Math.floor(sootAcc)
      sootAcc -= n
      for (let i = 0; i < n; i++) {
        // (blown out backwards, some of it further than the rest, so a gust stretches into a jet and not a ball)
        const u = (i + Math.random()) / n, out = soot * (.3 + 3 * Math.random() ** 1.4), big = Math.random()
        world.puff(px + (way[0] - px) * u, at.y + PIPE[1] + .1, pz + (way[1] - pz) * u, {
          color: big > .6 ? 0x24231f : 0x14130f, size: .3 + .35 * big, grow: .8 + (.5 + big) * soot, life: 1 + (.9 + 1.3 * Math.random()) * soot,
          rise: .5 + .6 * Math.random(), drift: .5 + .9 * soot, spread: .25, alpha: .055 + .15 * soot, vx: -hx * out, vz: -hz * out,
        })
      }
      lastPipe = [px, pz, k]
    }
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
    return { view, fade: Math.min(1, Math.max(0, 1 - f / FADE_IN, 1 - (cutAt - f) / FADE_OUT)) }
  }
  // what the soundtrack needs at film time f, the scene left as it is: { t (the drive's time), s, v, rpm, load (0–1:
  // how hard it pulls, more as the clutch bites), level (0–1: how loud, by the camera's distance from the car), loose (0–1: how far the tail is out),
  // dist (the camera's from the car), dull (0–1: how
  // much the snow dulls the sound), limited (the engine on its rev limiter), broke, up (0–1: all of the sound fading in at the start) }
  function sound(f) {
    f = Math.max(0, Math.min(end, f))
    let k = 0
    while (k < shots.length - 1 && f >= starts[k + 1]) k++
    const S = shots[k], t = S.time[0] + (f - starts[k]), { s, v } = D.at(t), p = routeAt(R, s)
    const dist = S.cam ? Math.hypot(S.cam[0] - p.x, S.cam[1] - p.y - (S.sign ?? S.look ? 0 : 1), S.cam[2] - p.z) : S.chase.dist
    // (the tail out: the rear wheels spin, so the engine runs away from the road speed; in the black it fades off)
    const loose = slipAt(R, s).loose, away = Math.max(0, Math.min(1, (end - f) / BLACK))
    const up = Math.max(0, Math.min(1, f / FADE_IN))
    // the revs: the road speed's, higher while the wheels spin; the clutch kick: up fast with the clutch down, and as it
    // is dropped down again, in a blink to KICK.held and from there back to the road's. Once the car is out of the
    // picture (tOff) they change by less than its slowing for the next bend would have them
    const road = t => G.rpm(t) * (1 + .45 * slipAt(R, D.at(t).s).loose)
    let rpm = road(t)
    if (t >= tIn && t < tKick) { const u = (t - tIn) / KICK.up; rpm += (KICK.top - rpm) * (1 - (1 - u) ** 2.2) }
    else if (t >= tKick) rpm += (KICK.held - rpm) * bite(t) + (KICK.top - KICK.held) * Math.exp((tKick - t) / .06)
    // (and out of the corner, the wheels spinning up: a climb to the limiter, held there bouncing (diesel.js limiter), and
    // a quick drop as they grip)
    if (t >= tClimb && t < tGrip) { const u = Math.min(1, (t - tClimb) / (tLimit - tClimb)); rpm += (RPM.limit - rpm) * u * u * (3 - 2 * u) }
    else if (t >= tGrip) rpm += (RPM.limit - rpm) * Math.exp((tGrip - t) / .16)
    const tOff = S.sign ? S.time[0] + S.sign.gone : Infinity
    if (t > tOff) rpm = road(tOff) + (rpm - road(tOff)) * .2
    // (free of the car with the clutch down it runs light; biting, it is loaded past what a wide open throttle does)
    const load = t >= tIn && t < tKick ? .4 : Math.max(throttle(t) + .9 * bite(t), t > tOff ? .4 : 0)
    // (the snow dulls the sound (soundtrack.js SNOW) as it fades up, clear by a second or so in, and again once the car
    // is out of the picture)
    const ease = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u) }
    const dull = Math.max(1 - ease(.5, 1.4, f), S.sign ? ease(tOff, tOff + .7, t) : 0)
    return { t, s, v, up, loose, dist, dull, load, rpm: Math.min(RPM.limit, rpm), limited: limited(t), level: Math.min(1, 13 / Math.max(6, dist)) * away, broke: t >= tBreak }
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
  const out = { steer: 0, slip: 0, T, H, B, scrapes }
  out.place = (car, s) => {
    const f = Math.max(0, Math.min(n - 1.001, s / T.ds)), i = Math.floor(f), u = f - i, a = T.at[i], b = T.at[i + 1]
    const L = (x, y) => x + (y - x) * u
    const rx = L(a.rx, b.rx), rz = L(a.rz, b.rz), fx = L(a.fx, b.fx), fz = L(a.fz, b.fz), l = Math.hypot(fx - rx, fz - rz) || 1
    const hx = (fx - rx) / l, hz = (fz - rz) / l
    const [fl, fr, rl, rr] = B.map(h => L(h[i], h[i + 1]))
    const yF = (fl + fr) / 2, yR = (rl + rr) / 2
    car.position.set(rx + hx * -REAR, yR + (yF - yR) * -REAR / WHEELBASE, rz + hz * -REAR)
    car.rotation.set(Math.atan2((fl + rl) / 2 - (fr + rr) / 2, 2 * TRACK), Math.atan2(-hz, hx), Math.atan2(yF - yR, WHEELBASE))
    out.steer = L(a.steer, b.steer); out.slip = L(a.slip, b.slip)
    // (the body leaning out of the slide)
    car.rotation.x -= .07 * out.slip
  }
  return out
}
