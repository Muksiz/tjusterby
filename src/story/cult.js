// Under the control building (docs/story-mode.md): the flickering one follows there, the staircase that opens behind one's
// back, and Näste's innermost circle at its meeting. Three ways out of it: go up again as if nothing had happened, kneel
// before the leader, or take a picture. No DOM, no three.js (tests/story.test.js); cultworld.js draws it, world/oil/oilcult.js
// is the place.
import { CONTROL } from '../world/oil/oilground.js'
import { HALL, KNEEL, PASSAGE, PLACES, inMeet, kept } from '../world/oil/oilcult.js'

const { hypot, sin, cos, atan2, min, max, abs } = Math
// blink: once the picture of the ship is taken; tomt: nobody up there, and the floor has opened; mote: the meeting has been seen;
// borta: up again, and the floor is whole
export const STAGES = ['blink', 'tomt', 'mote', 'borta']
// how it ended, where it did: knelt, or lights out
export const ENDS = ['kna', 'mork']
// lights out: how near they stand at each flash (the first is the picture itself), the shortest time between two (s), after
// how long the camera flashes by itself, and what is left of the dark after the last
export const FLASHES = [0, 6.4, 4.4, 2.9, 1.7, .85], GAP = .75, ALONE = 7, LAST = .55
// kneeling: when what is said is said, and when one is gone (s)
export const KNEELING = { said: 3.2, dark: 7.5, gone: 9 }
const indoors = (x, z, m = 0) => abs(x - CONTROL.x) < 14.4 + m && abs(z - CONTROL.z) < 14.4 + m

// M: the mission's kept state (naste.js); on(what): 'tomt', 'trappan', 'mote', 'borta', 'mork', 'flash', 'ute', 'kna', 'sagt', 'hem'
export function createCult(M, on = () => {}) {
  const figures = PLACES.map(p => ({ ...p })), o = { x: 0, z: 0 }
  let n = -1, since = 0, lit = 0, knelt = -1, power = 1, found = false, over = false
  const go = stage => { M.cult = stage; on(stage) }
  // where they stand the nth time they are seen, from where the camera is
  function close(me) {
    const d = FLASHES[n], last = n === FLASHES.length - 1
    figures.forEach((f, j) => {
      if (n) {
        // (one straight ahead, the rest to both sides of it and at last all round)
        const k = (j + 1 >> 1) * (j % 2 ? 1 : -1), a = me.yaw + k * (last ? .72 : .34 + n * .05) + (j ? sin(j * 7.3 + n) * .05 : 0), r = d * (1 + abs(k) * (last ? .22 : .1)) + (j && last ? .35 : 0)
        kept(me.x - sin(a) * r, me.z - cos(a) * r, .5, o)
        // (nobody within another, nor in the one who looks)
        f.x = o.x; f.z = o.z; f.y = me.y
        if (j && last && hypot(f.x - me.x, f.z - me.z) < .7) f.y = -99
      }
      f.a = atan2(me.x - f.x, me.z - f.z)
    })
  }
  return {
    figures,
    get blinks() { return M.cult === 'blink' },
    // the staircase is there
    get open() { return M.cult === 'tomt' || M.cult === 'mote' },
    get dark() { return n >= 0 },
    get kneeling() { return knelt >= 0 },
    get knelt() { return max(0, knelt) },
    // how much of the candles' light is left, of the flash's, and how black it is before the eyes
    get power() { return power }, get lit() { return lit }, get black() { return n === FLASHES.length - 1 && since > .32 ? 1 : knelt > KNEELING.dark ? min(1, (knelt - KNEELING.dark) / 1.2) : 0 },
    get chant() { return n >= 0 ? 0 : 1 },
    // out over the site: seen from the warehouse's roof
    see() { if (!M.cult && !M.end) go('blink') },
    // may one kneel now?
    get may() { return M.cult === 'mote' && n < 0 && knelt < 0 },
    kneel() { if (!this.may) return false; knelt = 0; on('kna'); return true },
    // the camera's flash down there: true if it was
    flash(me) {
      if (over || knelt >= 0 || !inMeet(me.x, me.z, me.y) || n >= 0 && (since < GAP || n === FLASHES.length - 1)) return false
      n++; since = 0; lit = 1; close(me)
      on(n ? 'flash' : 'mork')
      return true
    },
    // me: the feet, and which way they look
    update(dt, me) {
      lit *= Math.exp(-dt * 5.5)
      if (over) return
      if (M.cult === 'blink' && indoors(me.x, me.z) && me.y > 9) go('tomt')
      if (M.cult === 'tomt') {
        if (!found && me.y < 2 && me.y > -2 && hypot(me.x - CONTROL.x + 11.1, me.z - CONTROL.z + 2.8) < 5.5) { found = true; on('trappan') }
        if (me.y < HALL.eaves && hypot(me.x - HALL.x, me.z - HALL.z) < HALL.r + 4.5) go('mote')
      }
      // (up again and out of the house: the floor closes behind one)
      if (M.cult === 'mote' && n < 0 && me.y > -.5 && !indoors(me.x, me.z, 2)) go('borta')
      if (n >= 0) {
        since += dt; power *= Math.exp(-dt * 9)
        if (n === FLASHES.length - 1) { if (since > LAST) { over = true; M.end = 'mork'; on('ute') } } else if (since > ALONE) this.flash(me)
      }
      if (knelt >= 0) {
        const was = knelt; knelt += dt
        // (they turn to the one who has come)
        for (const f of figures) { const to = atan2(KNEEL.x - f.x, KNEEL.z - f.z); f.a += atan2(sin(to - f.a), cos(to - f.a)) * min(1, dt * .9) }
        if (was < KNEELING.said && knelt >= KNEELING.said) on('sagt')
        if (knelt >= KNEELING.gone) { over = true; M.end = 'kna'; on('hem') }
      }
    },
    // nobody walks through them, nor out of there once the lights are gone: o is moved, true if it was
    push(p, y, r) {
      if (y > HALL.eaves) return false
      let hit = false
      for (const f of figures) { if (abs(f.y - y) > 1.2) continue; const dx = p.x - f.x, dz = p.z - f.z, d = hypot(dx, dz), m = r + .34; if (d < m) { const k = d || 1e-3; p.x = f.x + (dx || 1e-3) / k * m; p.z = f.z + dz / k * m; hit = true } }
      if (n >= 0 && p.z < PASSAGE.stairs + r) { p.z = PASSAGE.stairs + r; hit = true }
      return hit
    },
  }
}
