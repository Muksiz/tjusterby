// Where the player's two cars are (docs/story-mode.md): at home, or where they were left on the map. No DOM, no three.js
// (tests/cars.test.js). The story has them as S.cars: null is at home, else { x, z, h, board } (h: the car's heading,
// walk.js; board: 'main' or 'lovisa'). A story begun again, as every time the page is loaded, has both at home.
import { PLAYER_HOME, homeLocalToWorld, playerHomeExitPose } from '../world/playerhome.js'
import { carHeading } from '../world/walk.js'

export const CARS = ['m5', 'supra']
export const freshCars = () => ({ m5: null, supra: null })

export const carHome = (S, kind) => !S.cars[kind]
// (on the plot at home it is home)
export function place(S, kind, at) {
  const s = HOME_SLOTS[kind], out = at && !(at.board !== 'lovisa' && Math.hypot(at.x - s.x, at.z - s.z) < 9)
  S.cars[kind] = out && [at.x, at.z, at.h].every(Number.isFinite) ? { x: at.x, z: at.z, h: at.h, board: at.board === 'lovisa' ? 'lovisa' : 'main' } : null
}
// home with it; whether it was away
export function recall(S, kind) { const away = !carHome(S, kind); S.cars[kind] = null; return away }
// the player is home: the BMW with them, so that there is always a car. The Supra stays where it was left
export const comeHome = S => { recall(S, 'm5') }

// on the gravel at home, noses towards the road: the two side by
// side before the garage, clear of its walls and of the fence
const { garage, drive } = PLAYER_HOME, h = carHeading(playerHomeExitPose().yaw)
const slot = (u, v = drive.v0 + 3.4) => { const [x, z] = homeLocalToWorld(u, v); return { x, z, h, board: 'main' } }
export const HOME_SLOTS = { m5: slot(garage.u - .7), supra: slot(garage.u + 1.35) }
// and one just driven off: a little way down the dirt road, so that the camera behind it is out of the garage
export const DRIVEN_OFF = slot(garage.u + 1.65, drive.v0 + 7.6)

// what stands out on the map as the player comes out. driving: the car driven off from home, or null (a Supra at home is in the
// garage: not out there)
export const carsOut = (S, driving = null) => ({ m5: S.cars.m5 ?? (driving === 'm5' ? DRIVEN_OFF : HOME_SLOTS.m5), supra: S.cars.supra ?? (driving === 'supra' ? DRIVEN_OFF : null) })
