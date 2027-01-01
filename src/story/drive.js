// The drive to the refinery on the real map, for Välkommen till familjen (docs/story-mode.md): how the day goes, the men who
// smoke by the hole in the fence, and stand aside for one of their own once the mission is done. Night falls in a film, as the player walks up to them
// (nightfall.js plays it; it is rendered by cinematics/nightfall/). outside.js draws it on the map (map.html?story=ute). No DOM, and nothing drawn here
// (tests/story.test.js).
import { climateOf } from '../climate.js'
import { NIGHT_T } from '../world/daytime.js'
import { OIL_PARKED, oilDriveIn, oilParked, oilEntryAt, oilExitPose } from '../world/oilentry.js'
import { bathDoor, bathEntryAt, bathExitPose } from '../world/bathentry.js'
import { HOLE_ON_MAP as HOLE } from '../world/oil/oilstory.js'
import { PLAYER_HOME, homeEntryAt, homeLocalToWorld, playerHomeFront } from '../world/playerhome.js'

// the cabin's gate on Emsalö, by the end of Norrviksvägen, and where the boat from its jetty comes out onto the sea (h: as a
// car's, walk.js): what one goes in by and comes out with in the third level
export const CABIN_GATE = { x: 1160.7, z: 1719 }
export const BOAT_OUT = { x: 1131, z: 1723, h: Math.PI }
// where it lies, by the shore there, if it was left where nobody gets to it from land
export const BOAT_MOORED = { x: 1138.5, z: 1723.5, h: 2.2 }

export { HOLE, OIL_PARKED, oilParked }
const { hypot, PI } = Math

export const START_T = climateOf('ute').tod
// where one stands coming out: before the house (hem: seen from above first, the map as Tycoon has it; grind: on foot at once),
// outside the hole or before the main gate. (Or at the wheel of a car: cars.js)
export const START = {
  hem: playerHomeFront(),
  grind: playerHomeFront(),
  hal: { x: HOLE.x, z: HOLE.z + 4.5, yaw: PI },
  port: oilExitPose(),
  // (at the motor of the boat: outside.js)
  bat: { ...BOAT_OUT, yaw: PI / 2 },
  // (the hall's place is known once the map is loaded)
  get simhall() { return bathExitPose() },
}

// ---------- straight there from the map ----------
// What is pressed on the map seen from above to travel to a level, once its mission is completed (state.js levelsDone), by its kind there
// (world/index.js pick): { id: the level, by: which of its ways in, parked(cars, kind): where the one driven waits meanwhile, cars: those there are out }. Only the refinery:
// the other levels aren't finished, and one gets to them by oneself. When one is, it needs only its line here
export const TRAVEL = {
  refinery: { id: 'raffinaderi', by: 'port', parked: oilParked },
}

// ---------- by the hole ----------
// so near, one sees them there
export const SEEN = 26
// and so near, on foot, one has walked up to them: the film begins
export const MEETS = 4.5
// the smokers, shoulder to shoulder in front of it (the refinery is to the north): { x, z, r }
export const SMOKERS = [[-.86, .95], [.02, .7], [.88, 1.05]].map(([x, z]) => ({ x: HOLE.x + x, z: HOLE.z + z, r: .5 }))
// and where they stand once the player is one of Näste's: along the fence on both sides of it, the way in free. The first three
// spots where no car stands (cars: [{ x, z }...] left out there)
const ASIDE = [[-2.1, .8], [2.2, .9], [3.1, .7], [-3, 1], [4, .9], [-3.9, .8]].map(([x, z]) => ({ x: HOLE.x + x, z: HOLE.z + z, r: .4 }))
export const standAside = (cars = []) => ASIDE.filter(p => cars.every(c => hypot(c.x - p.x, c.z - p.z) > 3)).slice(0, SMOKERS.length)
// (in through it: one just walks, and nothing says so)
export const inHole = (x, z) => Math.abs(x - HOLE.x) < HOLE.w / 2 + .1 && z < HOLE.z + .35 && z > HOLE.z - 2
const poolDoor = () => { const [x, z] = bathDoor(); return { x, z } }
export const homeAt = [homeLocalToWorld(PLAYER_HOME.door.u, PLAYER_HOME.door.v), 12]

// Where the car waits while the player is inside after the film: where it was left, if that is by the hole, else at the end of
// the gravel road there, near where the film has it (cinematics/nightfall/plan.js park), so that it is there on the way out
const LEFT = 40
export const HOLE_PARKED = { x: 857.4, z: 1754.11, h: .058, board: 'main' }
export const waitsByHole = car => car && car.board !== 'lovisa' && !car.sunk && hypot(car.x - HOLE.x, car.z - HOLE.z) < LEFT ? car : HOLE_PARKED

// how long the view takes to go black before the film (s; nightfall.js): only then is it night
export const FADE = .5
// The player's time out there. tod: the hour it starts at; seen: whether the men have been seen before; job: whether the
// hole is there to be used (not on the way to the hall); called: whether the mission has been told of, so the way leads there; done: whether the mission is, so nothing sends the player there,
// no film plays and the clock stands still, but the hole and the main gate are open at any hour and the men stand aside (cars:
// those left out there); nightfall: whether night has fallen in the film. That happens once in a
// game, and from then on the men are gone whatever the hour; swim: on the way to the parkour run
// instead, so its doors are open; cabin: 'hit' once it has been lent and is to be gone to, 'oppen' after that, '' before; swum: come out from it again, so nothing leads there any more
export function createOuting({ tod = START_T, seen = false, job = true, called = true, done = false, nightfall = false, swim = false, swum = false, cabin = '', cars = [] } = {}) {
  // (open: there is nobody in the hole)
  const open = done || nightfall, aside = done ? standAside(cars) : []
  let fading = 0
  const o = {
    get tod() { return tod }, get seen() { return seen }, get open() { return open }, get nightfall() { return nightfall },
    // the men there are to see
    get men() { return done ? aside : open ? [] : SMOKERS },
    // dt seconds on; me: where the player is { x, z }, mode: 'walk', 'drive'...; what came of it: 'seen', 'film' (the view
    // goes black for it), 'night' (behind the black, FADE later: the film can play, and the refinery is loaded behind it). The clock
    // stands still but for that
    step(dt, me, mode) {
      const out = []
      if (fading) { if ((fading -= dt) <= 0) { fading = 0; tod = NIGHT_T; out.push('night') } return out }
      if (open || nightfall || !job || !me) return out
      const d = hypot(me.x - HOLE.x, me.z - HOLE.z)
      if (!seen && d < SEEN) { seen = true; out.push('seen') }
      if (mode === 'walk' && d < MEETS) { nightfall = true; fading = FADE; out.push('film') }
      return out
    },
    // what blocks the way (walk.js solidGrid's): the men, and the hole they bar
    get solids() { return done ? aside : open ? [] : [...SMOKERS, { x: HOLE.x, z: HOLE.z, w: HOLE.w + .4, d: .4, a: 0 }] },
    // the ways in from there ({ id, near: show its prompt, enter: walked in, by: which of the refinery's }, or null)
    placeAt(x, z) {
      if (hypot(x - homeAt[0][0], z - homeAt[0][1]) < homeAt[1]) { const e = homeEntryAt(x, z); return e.near || e.enter ? { id: 'home', near: e.near, enter: e.enter } : null }
      const b = swim ? bathEntryAt(x, z) : null
      if (b && (b.near || b.enter)) return { id: 'simmaren', ...b }
      if (cabin) { const d = hypot(x - CABIN_GATE.x, z - CABIN_GATE.z); if (d < 6) return { id: 'emsalo', near: true, enter: d < 1.2 } }
      if (done && oilEntryAt(x, z).enter) return { id: 'raffinaderi', by: 'port', near: false, enter: true }
      return open && job && inHole(x, z) ? { id: 'raffinaderi', by: 'hal', near: false, enter: true } : null
    },
    // the one a car goes in by (h: its heading), likewise
    driveAt: (x, z, h) => done && oilDriveIn(x, z, h) ? { id: 'raffinaderi', by: 'port', near: false, enter: true } : cabin && hypot(x - CABIN_GATE.x, z - CABIN_GATE.z) < 3.6 ? { id: 'emsalo', near: false, enter: true } : null,
    call() { called = true },
    // where the player is to go now, or null
    get target() { return swim && !swum ? poolDoor() : job && called && !done ? HOLE : cabin === 'hit' ? CABIN_GATE : null },
  }
  return o
}
