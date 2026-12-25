// The follow camera behind Näste's van at the refinery: the one behind the player's own cars (walk.js chaseStep), which
// counts in the map's units, led through this place's metres, floors, solids and roofs (oilwalk.js). No DOM, no three.js
// (tests/oilchase.test.js).
import { CHASE, chaseStep, createChase } from '../walk.js'

// metres in a unit; and how much of a lens it has (firstperson.js FOV.drive)
const UNIT = 1.35, CLEAR = .35
export const CHASE_FOV = 58
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => v < a ? a : v > b ? b : v

// env: createEnv()'s; movers: what else stands in its way ([{ push(x, z, y, r, o) }...]); rides: createRides()'s
export function createVanChase({ env, rides, movers = [] }) {
  const cam = createChase(), out = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 }, car = { x: 0, y: 0, z: 0, h: 0, v: 0, vy: 0 }, p = { x: 0, z: 0 }
  let on = null, still = 9
  const led = {
    walls: {
      // (a wall, a vehicle, or something overhead that it would rise through)
      hit(x, z, r, y) {
        x *= UNIT; z *= UNIT; r *= UNIT; y *= UNIT
        env.pushWide(x, z, y - r, y + r, p, r)
        if (Math.hypot(p.x - x, p.z - z) > 1e-3) return true
        if (env.ceilingAt(x, z, on.y + 1) < y + CLEAR) return true
        return rides.push(x, z, y - r, r, p, on) || movers.some(m => m.push(x, z, y - r, r, p))
      },
    },
    surface: {
      at(x, z, y) {
        x *= UNIT; z *= UNIT
        const f = env.floorAt(x, z, Math.max(on.y, y * UNIT - .5)), g = env.ground(x, z)
        return (f > g ? f : g) / UNIT
      },
    },
  }
  return {
    cam,
    // seen anew, from straight behind
    reset() { cam.orbit = cam.tilt = 0; cam.fresh = true; still = 9 },
    // the mouse, in radians
    turn(dx, dy) { cam.orbit -= dx; cam.tilt = clamp(cam.tilt + dy, CHASE.tilt[0], CHASE.tilt[1]); still = 0 },
    // one frame behind the van q: where the camera is (x, y, z) and looks (tx, ty, tz)
    step(q, dt) {
      on = q
      if (dt > 0 || cam.fresh) {
        still += dt
        // (left alone it swings back behind the van, once that moves)
        if (still > 1.5 && Math.abs(q.v) > 2) { const k = 1 - Math.exp(-1.5 * dt); cam.orbit -= wrap(cam.orbit) * k; cam.tilt -= cam.tilt * k }
        car.x = q.x / UNIT; car.y = q.y / UNIT; car.z = q.z / UNIT; car.h = q.h; car.v = q.v / UNIT; car.vy = q.bump / UNIT
        chaseStep(cam, car, dt, led)
      }
      for (const k in out) out[k] = cam[k] * UNIT
      on = null
      return out
    },
  }
}
