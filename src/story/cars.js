// Where the player's car is (docs/story-mode.md): at home, or where it was left on the map. No DOM, no three.js
// (tests/cars.test.js). There is one for now, the Supra; the map can hold more (world/firstperson.js), so all is by kind.
// The story has them as S.cars: null is at home, else { x, z, h, board, sunk } (sunk: true on the bottom of a lake or the sea, world/sink.js; h: the car's heading, walk.js; board: 'main'
// or 'lovisa'). A story begun again, as every time the game is started, has it at home (a reload by a setting: resume.js).
import { PLAYER_HOME, homeLocalToWorld, playerHomeExitPose } from '../world/playerhome.js'
import { carHeading } from '../world/walk.js'
import { CARS } from '../world/home/homelayout.js'

export { CARS }
// the one the player drives when nothing else is said
export const CAR = CARS[0]
export const freshCars = () => Object.fromEntries(CARS.map(k => [k, null]))

export const carHome = (S, kind = CAR) => !S.cars[kind]
// (on the plot at home it is home; a kind the player doesn't have is left out)
export function place(S, kind, at) {
  if (!CARS.includes(kind)) return
  const s = HOME_SLOTS[kind], out = at && !(at.board !== 'lovisa' && Math.hypot(at.x - s.x, at.z - s.z) < 9)
  S.cars[kind] = out && [at.x, at.z, at.h].every(Number.isFinite) ? { x: at.x, z: at.z, h: at.h, board: at.board === 'lovisa' ? 'lovisa' : 'main', ...at.sunk && { sunk: true } } : null
}
// home with it; whether it was away. (The button in the garage; and whoever sets off from home, or is taken home from a
// level, has the car with them: so the player is never without one)
export function recall(S, kind = CAR) { const away = !carHome(S, kind); S.cars[kind] = null; return away }

// on the gravel at home, its nose towards the road, where it stands in the garden's plan
const { garage, drive, car } = PLAYER_HOME, h = carHeading(playerHomeExitPose().yaw)
const slot = (u, v) => { const [x, z] = homeLocalToWorld(u, v); return { x, z, h, board: 'main' } }
export const HOME_SLOTS = { supra: slot(car.u, car.v) }
// and one just driven off: a little way down the dirt road, so that the camera behind it is out of the garage
export const DRIVEN_OFF = slot(garage.u + 1.65, drive.v0 + 7.6)

// what stands out on the map as the player comes out. driving: the car driven off from home, or null
export const carsOut = (S, driving = null) => Object.fromEntries(CARS.map(k => [k, S.cars[k] ?? (driving === k ? DRIVEN_OFF : HOME_SLOTS[k])]))
