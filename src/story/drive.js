// The drive to the refinery on the real map, for Välkommen till familjen (docs/story-mode.md): how the day goes, the men who
// smoke by the hole in the fence until it is dark, and the film in which night falls. outside.js draws it on the map
// (index.html?story=ute). No DOM, and nothing drawn here (tests/story.test.js).
import { daylight } from '../world/sky.js'
import { climateOf } from '../climate.js'
import { NIGHT_T, stepTod } from '../world/daytime.js'
import { bathDoor, bathEntryAt, bathExitPose } from '../world/bathentry.js'
import { HOLE_ON_MAP as HOLE } from '../world/oilstory.js'
import { PLAYER_HOME, homeEntryAt, homeLocalToWorld, playerHomeExitPose } from '../world/playerhome.js'

export { HOLE }
const { cos, sin, min, max, hypot, atan2, PI } = Math
const clamp = v => min(1, max(0, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v) }, mix = (a, b, k) => a + (b - a) * k

export const START_T = climateOf('ute').tod
// how much faster the evening comes to whoever waits by the hole when the mission is done
const HURRY = 5
// so dark that nobody is left by the fence
export const isDark = tod => daylight(tod).night >= .5
// where one stands coming out: before the house, or outside the hole
export const START = {
  hem: playerHomeExitPose(),
  // in the car, on the gravel before the garage
  bil: (() => { const { garage, drive } = PLAYER_HOME, [x, z] = homeLocalToWorld(garage.u, drive.v0 + 2); return { x, z, yaw: playerHomeExitPose().yaw, drive: true } })(),
  hal: { x: HOLE.x, z: HOLE.z + 4.5, yaw: PI },
  // (the hall's place is known once the map is loaded)
  get simhall() { return bathExitPose() },
}

// ---------- by the hole ----------
// so near, one sees them there
export const SEEN = 26
// the smokers, shoulder to shoulder in front of it (the refinery is to the north): { x, z, r }
export const SMOKERS = [[-.86, .95], [.02, .7], [.88, 1.05]].map(([x, z]) => ({ x: HOLE.x + x, z: HOLE.z + z, r: .5 }))
export const holeAt = (x, z) => ({ near: hypot(x - HOLE.x, z - HOLE.z) < 3.4 && z > HOLE.z - 1, enter: Math.abs(x - HOLE.x) < HOLE.w / 2 + .1 && z < HOLE.z + .35 && z > HOLE.z - 2 })
const poolDoor = () => { const [x, z] = bathDoor(); return { x, z } }
export const homeAt = [homeLocalToWorld(PLAYER_HOME.door.u, PLAYER_HOME.door.v), 12]

// The player's time out there. tod: the hour it starts at; seen: whether the men have been seen before; job: whether the
// editor's mail has come, so the hole is there to be used; done: whether the mission is, so nothing sends the player there
// and no film plays, but the hole can still be used; swim: on the way to a morning swim instead (swim.js)
export function createOuting({ tod = START_T, seen = false, job = true, done = false, swim = false } = {}) {
  let was = null, by = false, film = null, dark = isDark(tod) || tod >= NIGHT_T
  const o = {
    get tod() { return tod }, get seen() { return seen }, get dark() { return dark }, get film() { return film },
    // dt seconds on; me: where the player is { x, z }, mode: 'walk', 'drive'...; what came of it: 'seen', 'film', 'over', 'dark'
    step(dt, me, mode) {
      const out = []
      by = !!me && hypot(me.x - HOLE.x, me.z - HOLE.z) < SEEN
      if (film) {
        film.t += dt
        if (film.t < FILM) tod = filmTod(film.from, film.t)
        else { tod = NIGHT_T; film = null; out.push('over') }
      } else if (job && seen && by && tod !== NIGHT_T) {
        // (the clock stands still but for whoever waits by the men: to them night comes too, and once it is midnight it stays so)
        const next = stepTod(tod, 'cycle', dt * (done ? HURRY : 1), { season: 'autumn' }).tod
        tod = next < tod || next > NIGHT_T ? NIGHT_T : next
      }
      if (!dark && isDark(tod)) { dark = true; out.push('dark') }
      if (!dark && job && !seen && by) { seen = true; out.push('seen') }
      if (!dark && !film && job && !done && seen && mode === 'drive' && was === 'walk') { film = { t: 0, from: tod }; out.push('film') }
      if (mode === 'walk' || mode === 'drive') was = mode
      return out
    },
    skip() { if (film && film.t > 1.5) film.t = FILM },
    // the ways in from there ({ id, near: show its prompt, enter: walked in }, or null)
    placeAt(x, z) {
      if (hypot(x - homeAt[0][0], z - homeAt[0][1]) < homeAt[1]) { const e = homeEntryAt(x, z); return e.near || e.enter ? { id: 'home', near: e.near, enter: e.enter } : null }
      const b = swim ? bathEntryAt(x, z) : null
      if (b && (b.near || b.enter)) return { id: 'simmaren', ...b }
      const h = dark && job ? holeAt(x, z) : null
      return h && (h.near || h.enter) ? { id: 'raffinaderi', ...h } : null
    },
    // where the arrow points, or null
    get target() { return swim ? poolDoor() : job && !done && (dark || !seen) ? HOLE : null },
    get goal() { return swim ? 'Kör till Borgå simhall' : !job || done && !by ? '' : dark ? 'Gå in genom hålet i staketet' : done ? 'Vakterna röker vid hålet. Vänta här tills det är mörkt' : seen ? 'Vakterna röker vid hålet. Kom tillbaka när det är mörkt' : 'Kör till Sköldvik och leta efter hålet i staketet vid gamla delen' },
  }
  return o
}
// how the player should turn for (tx, tz) (radians, right over 0), from (x, z) looking yaw as a walker does
export const turnTo = (x, z, yaw, tx, tz) => { const a = yaw - atan2(-(tx - x), -(tz - z)); return atan2(sin(a), cos(a)) }

// ---------- the film ----------
// straight up from the car; round the refinery and Eagle S; a fox going to sleep in the forest; round Tjusterby as the stars
// turn; and down to the car again. SHOTS: where each begins (s)
export const SHOTS = { car: 0, plant: 8, fox: 23, village: 31, back: 43.5 }, FILM = 48.5
export const FOX = { x: 742, z: 1752 }
const PLANT = { x: 925, z: 1560 }, VILLAGE = { x: 937, z: 505 }
const DUSK = .686, STARS = .697
export function filmTod(from, t) {
  if (t < SHOTS.fox) return mix(from, max(from, DUSK), ease(t / SHOTS.fox))
  if (t < SHOTS.village) return mix(max(from, DUSK), max(from, STARS), (t - SHOTS.fox) / (SHOTS.village - SHOTS.fox))
  return mix(max(from, STARS), NIGHT_T, clamp((t - SHOTS.village) / (SHOTS.back - SHOTS.village)))
}
const over = (car, h, back, turn, to) => { const a = car.h + turn, x = car.x - cos(a) * back, z = car.z + sin(a) * back; return { eye: [x, car.y + h, z], target: [car.x, car.y + 1, car.z], to } }
const round = (c, y, a, r, h, up) => ({ eye: [c.x + sin(a) * r, y + h, c.z + cos(a) * r], target: [c.x, y + up, c.z] })
const between = (p, q, k) => ({ eye: p.eye.map((v, i) => mix(v, q.eye[i], k)), target: p.target.map((v, i) => mix(v, q.target[i], k)) })
// t seconds in: { shot, eye: [x, y, z], target: [x, y, z] }. car: { x, y, z, h } (h as rotation.y, its nose at +x);
// ground(x, z). reduce: a still picture for each shot
export function filmAt(t, car, ground, reduce = false) {
  const names = Object.keys(SHOTS), i = max(0, names.findLastIndex(n => t >= SHOTS[n])), shot = names[i]
  if (reduce) t = (SHOTS[shot] + (i + 1 < names.length ? SHOTS[names[i + 1]] : FILM)) / 2
  const k = (from, to) => clamp((t - from) / (to - from))
  const above = () => { const u = ease(k(0, SHOTS.plant + 3)); return over(car, 9 + 190 * u * u, 1 + 24 * u, .5 * u) }
  const orbit = () => { const u = k(SHOTS.car, SHOTS.fox); return round(PLANT, ground(PLANT.x, PLANT.z), mix(-.5, 2.1, u), mix(330, 250, u), mix(170, 62, ease(u)), mix(0, 22, u)) }
  // (from the car on up to the plant in one sweep, unless it stands too far away)
  if (shot === 'car' || shot === 'plant') {
    const near = hypot(car.x - PLANT.x, car.z - PLANT.z) < 420
    const q = near ? between(above(), orbit(), ease(k(SHOTS.plant - 4.5, SHOTS.plant + 3.5))) : shot === 'car' ? above() : orbit()
    return { shot, ...q }
  }
  if (shot === 'fox') { const u = k(SHOTS.fox, SHOTS.village), y = ground(FOX.x, FOX.z), a = mix(.5, .05, ease(u)), r = mix(2.9, 1.7, ease(u)); return { shot, eye: [FOX.x + sin(a) * r, y + mix(.8, .6, ease(u)), FOX.z + cos(a) * r], target: [FOX.x, y + .28, FOX.z] } }
  if (shot === 'village') { const u = k(SHOTS.village, SHOTS.back); return { shot, ...round(VILLAGE, ground(VILLAGE.x, VILLAGE.z), mix(-.55, .55, u), mix(210, 170, u), mix(52, 38, u), mix(34, 44, ease(u))) } }
  const u = 1 - ease(k(SHOTS.back, FILM))
  return { shot, ...over(car, 3.2 + 90 * u, 9 + 14 * u, .4 * u) }
}
// how far the fox has got: 0 standing, 1 curled up with its nose under its tail; and its eyes: 1 open, 0 shut
export const foxAt = t => ({ down: ease((t - SHOTS.fox - 1.2) / 3.4), eyes: 1 - ease((t - SHOTS.fox - 5.2) / 1.1) })
