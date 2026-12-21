// The intro film (intro.html): the title cards on black while the map loads, then a winter night on the real map with
// no traffic and no lights in the houses, and an old maroon Volvo 745 driving from Hindhår along Kungsvägen, right onto
// Tjusterbyvägen, right onto Storkärrsvägen and into the farm's drive (world/homestead.js), where its engine seizes
// and smoke rises from under the bonnet. Then it cuts to the game (index.html) and its own loading screen. The
// drive, its gears and its shots are worked out in route.js; the diesel is diesel.js. "Hoppa över" goes straight to the game.
import '@fontsource/inter/500.css'
import { createWorld } from '../world/index.js'
import { raggCar } from '../assets/vehicles/raggare.js'
import { standardMat } from '../world/material.js'
import { MAT } from '../world/kit.js'
import { ROAD_UP } from '../world/ground.js'
import { engineAudio } from '../sound.js'
import { titleFrame, TITLE_TOTAL } from '../intro/state.js'
import { filmRoute, drive, gearbox, filmShots, routeAt, timeAt, wheelTracks, halfBumps, BREAK_SHORT, HOLD, SPEED } from './route.js'
import { wheelsOf, REAR, WHEELBASE, TRACK } from './car745.js'
import { createDiesel, SEIZE } from './diesel.js'
import { scrape } from './scrape.js'

const $ = s => document.querySelector(s)
const titleText = $('#title-text'), titleScreen = $('#title-screen'), veil = $('#fade-veil'), loading = $('#loading')
// the 745's paint: maroon, faded
const MAROON = 0x6b2526
// how long the fade up from black takes once the first shot starts
const FADE_IN = 2.2

// where the game is: index.html beside this page, or where a <meta name="tjusterby-game"> says (a build that serves
// the film as its own index.html)
const GAME = document.querySelector('meta[name="tjusterby-game"]')?.content || './'
let gone = false
// to the game: its own loading screen, then the game (the query kept: ?dev and the like)
function toGame() {
  if (gone) return
  gone = true
  veil.hidden = false; veil.style.opacity = '1'
  location.href = GAME + location.search
}
$('#skip').addEventListener('click', toGame)
addEventListener('keydown', e => { if (e.key === 'Escape') toGame() })
// (sound starts with the first click or key, sound.js; the button only says so)
const soundBtn = $('#sound')
soundBtn.addEventListener('click', () => { soundBtn.hidden = true })

// ---------- the title cards, once the map has loaded ----------
let cardsDone = false
function cards() {
  const start = performance.now()
  ;(function step() {
    const t = (performance.now() - start) / 1000, f = titleFrame(t)
    titleText.textContent = f.text
    titleText.style.opacity = String(f.opacity)
    if (t < TITLE_TOTAL) requestAnimationFrame(step)
    else { titleText.textContent = ''; cardsDone = true }
  })()
}

// the map, built for a film (world/index.js opts.film), all of it first, its progress on the black; then the cards,
// with the first shot already set up behind them (so the ground and trees round it are drawn by the time it shows)
loading.hidden = false
loading.textContent = 'Laddar kartan… 0 %'
createWorld($('#stage'), {}, {
  film: true, time: 'night', season: 'winter', weather: 'clear', autoFollow: false,
  onProgress: (_m, p) => { loading.textContent = `Laddar kartan… ${Math.round(p * 100)} %` },
}).then(world => {
  if (gone) return
  loading.hidden = true
  run(world)
  cards()
}, err => { console.error(err); toGame() })

function run(world) {
  const R = filmRoute(world.roadNet)
  if (!R) { toGame(); return }
  const D = drive(R), G = gearbox(D), shots = filmShots(R, D)
  const tBreak = timeAt(D, R.len - BREAK_SHORT)
  // the car: the raggare's 745 (raggare.js), in its dark blue
  const car = raggCar('volvo', { pick: a => a[0] })
  // (its paint and the rest on materials of their own that the winter leaves clear: no snow on the bonnet or the glass,
  // winter.js; MAT.vcShiny, which the parked cars share, has its snow already). The paint a maroon whose clear coat
  // has gone: dull, not shiny
  car.traverse(o => {
    // (the body's: vertex coloured, not glowing; the lamps keep theirs)
    if (!o.isMesh || !o.material?.isWorldStandardMaterial || !o.material.vertexColors || o.material.emissive?.getHex()) return
    const paint = o.material !== MAT.vcShiny
    const m = paint ? standardMat({ vertexColors: true, roughness: .72, metalness: .05, color: MAROON }) : standardMat({ vertexColors: true, roughness: .32, metalness: .25 })
    m.userData.noSnow = true
    o.material = m
  })
  const wheels = wheelsOf(car)
  // (how it sits on the road worked out a slice a frame while the title cards run: rideOf; the film waits for it)
  const riding = rideOf(world, R)
  let ride = null
  world.add(car)
  if (import.meta.env.DEV) window.__film = { world, R, D, G, shots, car }

  let diesel = null, wind = null
  // the winter night's wind, very low, under it all
  const bed = a => {
    const src = a.ctx.createBufferSource(); src.buffer = a.noise; src.loop = true
    const lp = a.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380
    const g = a.ctx.createGain(); g.gain.value = 0
    src.connect(lp).connect(g).connect(a.out); src.start()
    g.gain.setTargetAtTime(.05, a.ctx.currentTime, 1.5)
    return g
  }

  let f = 0, shot = 0, broke = false, smokeT = 0, smokeAcc = 0, lockIn = 0, lastS = -1
  let headX = 0, headZ = 0
  const at = { x: 0, y: 0, z: 0 }, view = { target: [0, 0, 0], dist: 10, phi: 1.2, theta: 0 }
  // (the shots one after another: the film's time at which each starts)
  const starts = []
  shots.reduce((t, s) => { starts.push(t); return t + s.time[1] - s.time[0] }, 0)
  const end = starts[starts.length - 1] + shots[shots.length - 1].time[1] - shots[shots.length - 1].time[0]
  // (the title screen goes once the cards are done)

  world.cinematic(dt => {
    if (gone) return view
    if (!ride) {
      for (const t0 = performance.now(); performance.now() - t0 < 6;) {
        const r = riding.next()
        if (r.done) { ride = r.value; if (import.meta.env.DEV) window.__film.ride = ride; break }
      }
      if (!ride) return view
    }
    // (the dev server: __film.seek jumps to a time in the film and holds it there, for stills)
    const W = import.meta.env.DEV ? window.__film : null
    if (W?.seek != null) { f = W.seek; W.seek = null; W.hold = true; shot = 0 }
    else if (!W?.hold && cardsDone) f += Math.min(dt, .1)
    if (cardsDone && !titleScreen.hidden) titleScreen.hidden = true
    if (f >= end) { toGame(); return view }
    while (shot < shots.length - 1 && f >= starts[shot + 1]) { shot++; headX = headZ = 0 }
    const S = shots[shot], t = S.time[0] + (f - starts[shot])
    // the car at the drive's time t: its front axle on the line, the rear trailing, its wheels on the road (rideOf)
    const { s, v } = D.at(t), p = routeAt(R, s)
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
      const k = headX || headZ ? Math.min(1, dt * 2.5) : 1
      headX += (p.hx - headX) * k; headZ += (p.hz - headZ) * k
      const c = Math.cos(S.chase.swing), sn = Math.sin(S.chase.swing), bx = -headX * c - headZ * sn, bz = -headZ * c + headX * sn
      dist = S.chase.dist; view.phi = S.chase.phi; view.theta = Math.atan2(bx, bz)
    }
    if (!still) { view.target[0] = tx; view.target[1] = ty; view.target[2] = tz; view.dist = Math.max(8.2, dist) }
    // the fade up from black at the start
    veil.style.opacity = String(Math.max(0, 1 - f / FADE_IN))
    if (f > FADE_IN && cardsDone) veil.hidden = true

    // ---------- the sound ----------
    const A = engineAudio()
    if (A && !diesel && cardsDone) { diesel = createDiesel(A); wind = bed(A) }
    const level = Math.min(1, 13 / Math.max(6, dist))
    if (diesel && !broke) {
      const a1 = D.at(t + .2).v, load = Math.max(0, Math.min(1, .3 + (a1 - v) / .2 / SPEED.accel * .7))
      diesel.set(G.rpm(t), load, level)
    }
    // the bumper catching the gravel (rideOf's scrapes): as the car comes to each, a clunk and the stones scraping
    // for as long as it drags (only going forwards through the film: not on a cut back or a seek)
    if (diesel && lastS >= 0 && s > lastS && s - lastS < 2) {
      for (const e of ride.scrapes) if (e.from > lastS && e.from <= s) scrape(A, (e.to - e.from) / Math.max(1, v) + .12, Math.min(1, e.deep / SCRAPE_FULL) * level)
    }
    lastS = s
    // the breakdown: the engine seizing (diesel.js seize: the revs sag, it labours, it locks, and then silence), and
    // smoke from under the bonnet as it rolls to a stop, thin at first and dark once it has locked
    if (!broke && t >= tBreak) {
      broke = true
      lockIn = diesel?.seize() ?? SEIZE.sag + SEIZE.labour
    }
    if (broke) {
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
    if (wind && f > end - HOLD * .6) wind.gain.setTargetAtTime(.02, wind.context.currentTime, .8)
    return view
  })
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
const SCRAPE_GAP = 1.5, SCRAPE_MIN = .015, SCRAPE_FULL = .07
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
