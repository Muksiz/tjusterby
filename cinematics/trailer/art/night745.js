// The opening drive as the game's intro film has it (cinematics/game-intro/film/), worked out from what
// bake/night745.js took from the map: the title cards, then the 745's shots one after another, where the car is and
// where the camera looks at any moment. Pure numbers (no three.js), so the picture (reels/night745.js) and the
// sound (sound.js) follow the same drive.
import data from './night745.json'

export const NIGHT = data
// The card on black: only Gupi Games Presents, as the game's first (cinematics/game-intro/film/titles.js), since the trailer ends on
// Tjusterby Tycoon; then the game's beat of black after its cards, and the drive, from the frame (24 fps) nearest
export const CARD_END = data.cards.ends[0]
export const CARDS = Math.round((CARD_END + data.cards.total - data.cards.ends[1]) * 24) / 24
// the fade up from black as the first shot starts, and the seizure's timing (cinematics/game-intro/film/diesel.js SEIZE)
const FADE_IN = 2.2
export const SEIZE = { sag: 0.9, labour: 0.75, last: 0.42 }
export const LOCK = SEIZE.sag + SEIZE.labour
const AXLE = 1.39

// The tired engine's shudder through the body: slight while it drives, worse as it tightens and labours, gone once it
// has locked. Two slow beats (about 5 and 7 a second, which 24 frames a second still show), the same at any time
// however the film is sampled.
function shudder(td) {
  const since = td - data.breakAt
  const amp = since < 0 ? 0.0025 : since < LOCK ? 0.0025 + 0.0095 * Math.min(1, since / SEIZE.sag) : 0
  return { pitch: amp * (0.6 * Math.sin(td * 31.4) + 0.4 * Math.sin(td * 44.9 + 1.3)), roll: amp * (0.6 * Math.sin(td * 37.7 + 0.7) + 0.4 * Math.sin(td * 27.6 + 2.1)) }
}

const { route, drive } = data
// (the shots trimmed for the trailer, shorter than the game's intro: the first from a second later; the sign's from the car
// coming up the road to its driving off round the corner, the camera holding on the corner without the game's push in on
// the sign; the turn onto Storkärrsvägen from a second and a half later)
const TRIM = { hindhar: [1, 0], turn1: [1, 8.5], turn2: [1.5, 0] }
const shots = data.shots.map((s) => {
  const [from, until] = TRIM[s.name] ?? [0, 0]
  const time = [s.time[0] + from, until ? s.time[0] + until : s.time[1]]
  return s.sign ? { ...s, time, sign: { ...s.sign, zoom: Infinity } } : { ...s, time }
})
// the route's arc length at each of its points
const P = route.pts.map(([x, y, z, hx, hz]) => ({ x, y, z, hx, hz, s: 0 }))
for (let i = 1; i < P.length; i++) P[i].s = P[i - 1].s + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)
const stretch = route.len / P[P.length - 1].s
for (const p of P) p.s *= stretch

// the shots one after another: each starts where the one before ends
export const STARTS = []
export const DRIVE = shots.reduce((t, s) => (STARTS.push(t), t + s.time[1] - s.time[0]), 0)

// How far right of the road's middle the car keeps, at arc length s: in its own lane on the asphalt, a little loosely
// (a slow wander of a few decimetres), and in the middle of the farm's narrow gravel drive. Worked out once per route
// point from the road it is on, then smoothed along the route so it moves across gently.
const LANE = (() => {
  const near = P.map((q) => {
    let best = Infinity, gravel = false
    for (const r of data.roads)
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az
        const t = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.z - az) * dz) / (dx * dx + dz * dz || 1)))
        const d = Math.hypot(q.x - ax - dx * t, q.z - az - dz * t)
        if (d < best) {
          best = d
          gravel = !!r.gravel
        }
      }
    return gravel ? 0 : 1.4 + 0.25 * Math.sin(q.s / 37)
  })
  return near.map((_, i) => {
    let sum = 0, n = 0
    for (let j = 0; j < P.length; j++)
      if (Math.abs(P[j].s - P[i].s) < 14) {
        sum += near[j]
        n++
      }
    return sum / n
  })
})()
export function laneAt(s) {
  let lo = 0, hi = P.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (P[m].s <= s) lo = m
    else hi = m
  }
  const t = P[hi].s > P[lo].s ? Math.max(0, Math.min(1, (s - P[lo].s) / (P[hi].s - P[lo].s))) : 0
  return LANE[lo] + (LANE[hi] - LANE[lo]) * t
}
// where on the route at arc length s (route.js routeAt)
export function routeAt(s) {
  s = Math.max(0, Math.min(route.len, s))
  let lo = 0, hi = P.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (P[m].s <= s) lo = m
    else hi = m
  }
  const a = P[lo], b = P[hi], t = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0
  const lerp = (u, v) => u + (v - u) * t
  const hx = lerp(a.hx, b.hx), hz = lerp(a.hz, b.hz), l = Math.hypot(hx, hz) || 1
  return { x: lerp(a.x, b.x), y: lerp(a.y, b.y), z: lerp(a.z, b.z), hx: hx / l, hz: hz / l, grade: b.s > a.s ? (b.y - a.y) / (b.s - a.s) : 0 }
}
// the drive at its own time t: { s, v, rpm }
function sample(key, t) {
  const a = drive[key], k = Math.max(0, Math.min(a.length - 1, t / drive.dt)), i = Math.floor(k), j = Math.min(a.length - 1, i + 1)
  return a[i] + (a[j] - a[i]) * (k - i)
}
export const driveAt = (t) => ({ s: sample('s', t), v: sample('v', t), rpm: sample('rpm', t) })
// how hard the engine pulls (0 to 1), from how much faster it goes 0.2 s on (cinematics/game-intro/film/scene.js)
export function loadAt(t) {
  const v = sample('v', t), ahead = sample('v', t + 0.2)
  return Math.max(0, Math.min(1, 0.3 + ((ahead - v) / 0.2 / drive.accel) * 0.7))
}

// The chase camera's heading, smoothed as the game smooths it from frame to frame (2.5 a second), here worked out
// from the shot's start each time so it is the same however the film is sampled.
function chaseHeading(S, td) {
  let hx = 0, hz = 0
  const dt = 1 / 60
  for (let t = S.time[0]; ; t += dt) {
    const p = routeAt(sample('s', Math.min(t, td)))
    if (!hx && !hz) {
      hx = p.hx
      hz = p.hz
    } else {
      const k = Math.min(1, dt * 2.5)
      hx += (p.hx - hx) * k
      hz += (p.hz - hz) * k
    }
    if (t >= td) return [hx, hz]
  }
}

// Two short bursts of throttle on the right turns. Integrating a sine-squared
// pulse gives the extra distance spun by the rear tyres, even when seeking.
const slides = [
  { start: 503.5, length: 9, extra: 11 },
  { start: 639.5, length: 6.8, extra: 8 },
]
function slideAt(s) {
  let slip = 0, power = 0
  for (const turn of slides) {
    const u = Math.max(0, Math.min(1, (s - turn.start) / turn.length))
    const phase = 2 * Math.PI * u
    slip += turn.extra * (u - Math.sin(phase) / (2 * Math.PI))
    power += (1 - Math.cos(phase)) / 2
  }
  return { slip, power }
}

// The drive at film time f (seconds since the first shot): the shot, the drive's own time, the car's pose, the camera
// (eye and the point it looks at), how far it is from the car, and how far the picture has faded up from black.
export function driveFrame(f) {
  let k = 0
  while (k < shots.length - 1 && f >= STARTS[k + 1]) k++
  const S = shots[k], td = S.time[0] + Math.max(0, f - STARTS[k])
  const { s, v, rpm } = driveAt(td), p = routeAt(s)
  // (sat on the road under its two axles, half the 745's wheelbase either side, so it rides over the ground's small
  // bumps as a car does rather than rocking on each of the route's half-metre steps)
  const front = routeAt(s + AXLE), rear = routeAt(s - AXLE)
  const shake = shudder(td)
  // (right of the middle, in its lane: right of a heading (hx, hz) is (-hz, hx))
  // Open the line a little on entry, then pivot about the front wheels as the tail slides out.
  const { power, slip } = slideAt(s)
  const lane = laneAt(s) * (1 - 0.46 * power)
  p.x -= p.hz * lane
  p.z += p.hx * lane
  const car = { x: p.x, y: (front.y + rear.y) / 2, z: p.z, yaw: Math.atan2(-p.hz, p.hx), pitch: Math.atan2(front.y - rear.y, 2 * AXLE) + shake.pitch, roll: shake.roll }
  car.yaw -= 0.25 * power
  car.x += AXLE * (p.hx - Math.cos(car.yaw))
  car.z += AXLE * (p.hz + Math.sin(car.yaw))
  const target = [p.x, p.y + 1, p.z]
  let eye, look = target, dist
  if (S.sign) {
    // the sign's shot: held on the sign while the car goes past and turns, then easing in on it
    const g = S.sign, sy = data.sign.y + g.up, dx = S.cam[0] - g.x, dy = S.cam[1] - sy, dz = S.cam[2] - g.z
    const d0 = Math.hypot(dx, dy, dz), u = Math.max(0, Math.min(1, (f - STARTS[k] - g.zoom) / g.len)), e = u * u * (3 - 2 * u)
    const d = d0 + (g.near - d0) * e
    look = [g.x, sy, g.z]
    eye = [g.x + (dx / d0) * d, sy + (dy / d0) * d, g.z + (dz / d0) * d]
    dist = Math.hypot(eye[0] - p.x, eye[1] - p.y, eye[2] - p.z)
  } else if (S.cam) {
    // fixed, looking at the car (never nearer it than 8.2, as the game's view keeps)
    const dx = S.cam[0] - target[0], dy = S.cam[1] - target[1], dz = S.cam[2] - target[2]
    dist = Math.hypot(dx, dy, dz)
    const d = Math.max(8.2, dist) / dist
    eye = [target[0] + dx * d, target[1] + dy * d, target[2] + dz * d]
  } else if (S.name === 'kungsvagen') {
    // Kungsvägen as a crane shot rather than the game's chase: the camera glides on a straight line from where the car
    // starts the shot to where it ends it, behind it and up to its left, keeping pace with it along the road, and only
    // pans to hold it, so the car weaves through the bends in a steady frame and the camera never swings round it
    const a = routeAt(sample('s', S.time[0])), b = routeAt(sample('s', S.time[1]))
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / len, dz = (b.z - a.z) / len
    const k = Math.max(0, Math.min(1, (s - sample('s', S.time[0])) / (sample('s', S.time[1]) - sample('s', S.time[0]))))
    const bx = a.x + (b.x - a.x) * k, by = a.y + (b.y - a.y) * k, bz = a.z + (b.z - a.z) * k
    eye = [bx - dx * 10 + dz * 6, by + 5.5, bz - dz * 10 - dx * 6]
    dist = Math.hypot(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2])
  } else {
    // the chase: behind and above, swung a little to one side of straight behind
    const [hx, hz] = chaseHeading(S, td), c = Math.cos(S.chase.swing), sn = Math.sin(S.chase.swing)
    const bx = -hx * c - hz * sn, bz = -hz * c + hx * sn, theta = Math.atan2(bx, bz), phi = S.chase.phi
    dist = Math.max(8.2, S.chase.dist)
    eye = [target[0] + dist * Math.sin(phi) * Math.sin(theta), target[1] + dist * Math.cos(phi), target[2] + dist * Math.sin(phi) * Math.cos(theta)]
  }
  return { shot: S.name, td, s, v, rpm, power, slip, car, eye, look, dist, broke: td >= data.breakAt, since: td - data.breakAt, veil: Math.min(1, Math.max(0, 1 - f / FADE_IN)) }
}
