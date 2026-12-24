// The drive to the refinery on the real map, for Välkommen till familjen (docs/story-mode.md): how the day goes, the men who
// smoke by the hole in the fence until it is dark, and when night falls, in a film (nightfall.js plays it; it is rendered by
// cinematics/nightfall/). outside.js draws it on the map (map.html?story=ute). No DOM, and nothing drawn here
// (tests/story.test.js).
import { daylight } from '../world/sky.js'
import { climateOf } from '../climate.js'
import { NIGHT_T, stepTod } from '../world/daytime.js'
import { bathDoor, bathEntryAt, bathExitPose } from '../world/bathentry.js'
import { HOLE_ON_MAP as HOLE } from '../world/oil/oilstory.js'
import { PLAYER_HOME, homeEntryAt, homeLocalToWorld, playerHomeExitPose } from '../world/playerhome.js'

export { HOLE }
const { cos, sin, hypot, atan2, PI } = Math

export const START_T = climateOf('ute').tod
// how much faster the evening comes to whoever waits by the hole when the mission is done
const HURRY = 5
// so dark that nobody is left by the fence
export const isDark = tod => daylight(tod).night >= .5
// where one stands coming out: before the house, or outside the hole. (Or at the wheel of a car: cars.js)
export const START = {
  hem: playerHomeExitPose(),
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

// how long the view takes to go black before the film (s; nightfall.js): only then is it night
export const FADE = .5
// The player's time out there. tod: the hour it starts at; seen: whether the men have been seen before; job: whether the
// editor's mail has come, so the hole is there to be used; done: whether the mission is, so nothing sends the player there
// and no film plays, but the hole can still be used; nightfall: whether night has fallen in the film. That happens once in a
// game: from then on the men are gone whatever the hour, and the clock is left alone; swim: on the way to a morning swim
// instead (swim.js)
export function createOuting({ tod = START_T, seen = false, job = true, done = false, nightfall = false, swim = false } = {}) {
  // (open: the men are gone from the hole)
  let was = null, by = false, fading = 0, open = nightfall || isDark(tod) || tod >= NIGHT_T
  const o = {
    get tod() { return tod }, get seen() { return seen }, get open() { return open }, get nightfall() { return nightfall },
    // dt seconds on; me: where the player is { x, z }, mode: 'walk', 'drive'...; what came of it: 'seen', 'film' (the view
    // goes black for it), 'night' (behind the black, FADE later: the film can play), 'open'
    step(dt, me, mode) {
      const out = []
      by = !!me && hypot(me.x - HOLE.x, me.z - HOLE.z) < SEEN
      if (fading) {
        if ((fading -= dt) <= 0) { fading = 0; tod = NIGHT_T; out.push('night') }
      } else if (job && seen && by && !nightfall && tod !== NIGHT_T) {
        // (the clock stands still but for whoever waits by the men: to them night comes too, and once it is midnight it stays so)
        const next = stepTod(tod, 'cycle', dt * (done ? HURRY : 1), { season: 'autumn' }).tod
        tod = next < tod || next > NIGHT_T ? NIGHT_T : next
      }
      if (!open && isDark(tod)) { open = true; out.push('open') }
      if (!open && job && !seen && by) { seen = true; out.push('seen') }
      if (!open && !nightfall && job && !done && seen && mode === 'drive' && was === 'walk') { nightfall = true; fading = FADE; out.push('film') }
      if (mode === 'walk' || mode === 'drive') was = mode
      return out
    },
    // what blocks the way (walk.js solidGrid's): the men, and the hole they bar
    get solids() { return open ? [] : [...SMOKERS, { x: HOLE.x, z: HOLE.z, w: HOLE.w + .4, d: .4, a: 0 }] },
    // the ways in from there ({ id, near: show its prompt, enter: walked in }, or null)
    placeAt(x, z) {
      if (hypot(x - homeAt[0][0], z - homeAt[0][1]) < homeAt[1]) { const e = homeEntryAt(x, z); return e.near || e.enter ? { id: 'home', near: e.near, enter: e.enter } : null }
      const b = swim ? bathEntryAt(x, z) : null
      if (b && (b.near || b.enter)) return { id: 'simmaren', ...b }
      const h = open && job ? holeAt(x, z) : null
      return h && (h.near || h.enter) ? { id: 'raffinaderi', ...h } : null
    },
    // where the arrow points, or null
    get target() { return swim ? poolDoor() : job && !done && (open || !seen) ? HOLE : null },
    get goal() { return swim ? 'Kör till Borgå simhall' : !job || done && !by ? '' : open ? 'Gå in genom hålet i staketet' : done ? 'Vakterna röker vid hålet. Vänta här tills det är mörkt' : seen ? 'Vakterna röker vid hålet. Kom tillbaka när det är mörkt' : 'Kör till Sköldvik och leta efter hålet i staketet vid gamla delen' },
  }
  return o
}
// how the player should turn for (tx, tz) (radians, right over 0), from (x, z) looking yaw as a walker does
export const turnTo = (x, z, yaw, tx, tz) => { const a = yaw - atan2(-(tx - x), -(tz - z)); return atan2(sin(a), cos(a)) }
