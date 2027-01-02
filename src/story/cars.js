// Where the player's vehicles are (docs/story-mode.md): at home, or where they were left on the map; and which of them the
// player has. No DOM, no three.js (tests/cars.test.js).
// The story has them as S.cars, by kind: null is not out on the map, else { x, z, h, th, board, sunk } (th: the truck's trailer's heading; sunk: true on the bottom of a lake or the sea, world/sink.js; h: the car's heading, walk.js; board: 'main'
// or 'lovisa'); and S.garage: { owned: the kinds collected, chosen: the one the player drives }. One at a time stands out: the chosen
// one, on the drive at home (S.cars null) or where it was left. The others are in the garage's catalogue, and are seen nowhere.
// One driven out through Näste's gate is on loan, with a place on the map beside the chosen one's, until it has come to
// Tjusterby: from then on it is the player's, and the chosen one. A story begun again, as every time the game is started, has
// the chosen one at home, and a loan where it was left (a reload by a setting: resume.js).
import { PLAYER_HOME, homeLocalToWorld, playerHomeExitPose } from '../world/playerhome.js'
import { carHeading } from '../world/walk.js'
import { CARS, CAR_NAMES, OWN } from '../world/home/homelayout.js'

export { CARS, CAR_NAMES }
// the one the player starts with (OWN: what they have from the start)
export const CAR = CARS[0]
export const freshCars = () => Object.fromEntries(CARS.map(k => [k, null]))
export const freshGarage = () => ({ owned: [...OWN], chosen: CAR })

// on the gravel at home, its nose towards the road, where it stands in the garden's plan
const { garage, drive, cars } = PLAYER_HOME, h = carHeading(playerHomeExitPose().yaw)
const slot = (u, v) => { const [x, z] = homeLocalToWorld(u, v); return { x, z, h, board: 'main' } }
export const HOME_SLOTS = Object.fromEntries(CARS.map(k => [k, slot(cars[k].u, cars[k].v)]))
// and one just driven off (the truck stands that far out already): a little way down the dirt road, so that the camera behind it is out of the garage
export const DRIVEN_OFF = slot(garage.u + 1.65, drive.v0 + 7.6)

export const has = (S, kind) => S.garage.owned.includes(kind)
export const carHome = (S, kind = S.garage.chosen) => kind === S.garage.chosen && !S.cars[kind]
const spot = at => at && [at.x, at.z, at.h].every(Number.isFinite) ? { x: at.x, z: at.z, h: at.h, ...Number.isFinite(at.th) && { th: at.th }, board: at.board === 'lovisa' ? 'lovisa' : 'main', ...at.sunk && { sunk: true } } : null
export const atHome = (kind, at) => at.board !== 'lovisa' && Math.hypot(at.x - HOME_SLOTS[kind].x, at.z - HOME_SLOTS[kind].z) < 9
// (the chosen one on the plot at home is home, and a loan there has come all the way; a kind there is none of is left out)
export function place(S, kind, at) {
  if (!CARS.includes(kind)) return
  const p = spot(at)
  if (p && !p.sunk && atHome(kind, p)) { if (kind === S.garage.chosen) S.cars[kind] = null; else arrive(S, kind); return }
  S.cars[kind] = p
}
// home with the chosen one; whether it was away. (The button in the garage; and whoever sets off from home, or is taken home
// from a level, has the car with them: so the player is never without one)
export function recall(S) { const kind = S.garage.chosen, away = !carHome(S, kind); S.cars[kind] = null; return away }

// ---------- collecting them ----------
// Driven out through Näste's gate, to stand at `at`. One loan at a time: another that was left on the way is gone, back to Näste
// (paint: a truck's colour, tanker.js tankerPaint; kept as S.garage.paint, the last one's taken)
export function take(S, kind, at, paint) {
  if (!CARS.includes(kind)) return
  for (const k of CARS) if (k !== S.garage.chosen) S.cars[k] = null
  S.cars[kind] = spot(at)
  if (kind === 'truck') S.garage.paint = paint ?? 0
}
// Bought in Tycoon (tycoon/extras.js), or brought home: one more in the garage's catalogue. Whether the player didn't have it
export function give(S, kind) {
  if (!CARS.includes(kind) || has(S, kind)) return false
  S.garage.owned = CARS.filter(k => k === kind || has(S, k))
  return true
}
// Come to Tjusterby with it: the player's own from now on, and the one that is driven; the one before it is in the garage's
// catalogue, wherever it was left. Whether it is a kind the player didn't have
export function arrive(S, kind) {
  if (!CARS.includes(kind)) return false
  const fresh = give(S, kind)
  choose(S, kind)
  return fresh
}
// The one chosen in the catalogue: it stands on the drive, and the one before it no longer does. Whether it changed
export function choose(S, kind) {
  if (!has(S, kind) || kind === S.garage.chosen) return false
  S.cars[S.garage.chosen] = S.cars[kind] = null
  S.garage.chosen = kind
  return true
}
// Where Tjusterby begins, for one who brings a vehicle there: so near the player's house
export const TOWN = 110
export const inTown = at => at.board !== 'lovisa' && Math.hypot(at.x - PLAYER_HOME.house.x, at.z - PLAYER_HOME.house.z) < TOWN

// as they were kept, from a save (a broken one: none but the first).
export function restoreGarage(kept) {
  const owned = CARS.filter(k => OWN.includes(k) || Array.isArray(kept?.owned) && kept.owned.includes(k))
  return { owned, chosen: owned.includes(kept?.chosen) ? kept.chosen : CAR, ...Number.isInteger(kept?.paint) && { paint: kept.paint } }
}
// (the chosen one is home again; a loan stands where it was left, unless it lies under the water)
export function restoreCars(kept, { chosen }) {
  const out = freshCars(), k = CARS.find(k => k !== chosen && spot(kept?.[k]) && !kept[k].sunk)
  if (k) out[k] = spot(kept[k])
  return out
}

// what stands out on the map as the player comes out, null for a kind that doesn't. driving: the one driven off from home, or null
export const carsOut = (S, driving = null) => Object.fromEntries(CARS.map(k => {
  const at = S.cars[k] ?? (k !== S.garage.chosen ? null : driving === k && k !== 'truck' ? DRIVEN_OFF : HOME_SLOTS[k])
  return [k, at && k === 'truck' ? { ...at, paint: S.garage.paint ?? 0 } : at]
}))
