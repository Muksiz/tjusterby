// Under the control building (docs/story-mode.md): once the guard has opened its door (keys.js) and one has read the logbook up in the
// control room, a staircase opens behind one's back, and Näste's innermost circle at its meeting. One gets no further without joining them: kneel before the leader, hear
// what he has to say, get up and walk out. Whoever goes up again without it finds the staircase still there, and a picture puts
// the lights out for a while. No DOM, no three.js (tests/story.test.js); cultworld.js draws it, world/oil/oilcult.js is the
// place.
import { CONTROL } from '../world/oil/oilground.js'
import { HALL, PASSAGE, PLACES, inMeet, kept } from '../world/oil/oilcult.js'
import { BOOK_AT } from '../world/oil/oilkeys.js'
import { isOpen } from './keys.js'

const { PI, hypot, sin, cos, atan2, min, max, abs } = Math
// boken: the logbook in the control room has been read; tomt: they have turned from it, and the floor has opened, for good; mote: the
// meeting has been seen
export const STAGES = ['boken', 'tomt', 'mote']
// how it ended: knelt, and one of them
export const ENDS = ['kna']
// lights out: how near they stand at each flash (the first is the picture itself), the shortest time between two (s), after
// how long the camera flashes by itself, what is left of the dark after the last, and how long the candles take to burn again
export const FLASHES = [0, 6.4, 4.4, 2.9, 1.7, .85], GAP = .75, ALONE = 7, LAST = .55, RELIT = 2.4
// where one stands as they do: just inside the hall, with everybody back in place as if nothing had happened
export const BACK = { x: HALL.x + .8, z: HALL.z - HALL.r + 3.4, y: HALL.y, yaw: PI }
// kneeling: what is said when (s, naste.js LINES), and when one may get up again. The lights sink until sworn, and flare up at it.
// film: when the film about them all is shown (side.js REELS.under), once one has been made welcome; the rest waits for it
export const KNEELING = { says: [[4, 'sett'], [9, 'svar'], [14, 'kapital'], [18.5, 'sagt'], [24, 'kapa']], low: 9, sworn: 18.5, film: 22.8, up: 29 }
// how much of the light is left k seconds into it
export function lightAt(k) {
  if (k >= KNEELING.sworn) return 1 + .3 * Math.exp(-(k - KNEELING.sworn) * .7) * min(1, (k - KNEELING.sworn) * 4)
  return 1 - .72 * min(1, k / KNEELING.low)
}

// TURNED: how far away from the book one looks (rad), or stands (m), as the floor opens
export const TURNED = [1.15, 3.2]
// M: the mission's kept state (naste.js); on(what): 'boken', 'tomt', 'trappan', 'mote', 'mork', 'flash', 'ljus' (the lights are back: the player to BACK), 'kna', what the
// leader says (KNEELING), 'film' (it is time for it), 'upp' (one of them now, and on one's feet). filming(): the film is on, or waited for
export function createCult(M, on = () => {}, filming = () => false) {
  const figures = PLACES.map(p => ({ ...p })), o = { x: 0, z: 0 }
  let n = -1, since = 0, lit = 0, knelt = -1, power = 1, found = false, dawn = 0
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
  const turn = (f, { x, z }, k) => { const to = atan2(x - f.x, z - f.z); f.a += atan2(sin(to - f.a), cos(to - f.a)) * min(1, k) }
  // the candles burn again, and everybody stands where they stood
  function relight() { n = -1; since = lit = power = 0; dawn = RELIT; figures.forEach((f, i) => Object.assign(f, PLACES[i])); on('ljus') }
  return {
    figures,
    // the staircase is there
    get open() { return M.cult === 'tomt' || M.cult === 'mote' || !!M.end },
    get dark() { return n >= 0 },
    get kneeling() { return knelt >= 0 },
    get knelt() { return max(0, knelt) },
    // how deep they bow (0..1): as they sing for the one who kneels
    get bow() { const [, , [a], [b]] = KNEELING.says; return knelt > a && knelt < b ? sin((knelt - a) / (b - a) * PI) : 0 },
    // how much of the candles' light is left, of the flash's, and how black it is before the eyes
    get power() { return power }, get lit() { return lit }, get black() { return n === FLASHES.length - 1 && since > .32 ? 1 : dawn / RELIT },
    get chant() { return n >= 0 ? 0 : 1 },
    // the logbook read (and again, as often as one likes)
    read() { if (!M.cult && !M.end && isOpen(M)) go('boken') },
    // may one kneel now?
    get may() { return M.cult === 'mote' && !M.end && n < 0 && knelt < 0 },
    kneel() { if (!this.may) return false; knelt = 0; on('kna'); return true },
    // the camera's flash down there: true if it was (they don't mind one of their own)
    flash(me) {
      // (once it is dark it goes on wherever they stand: the passage they may back into reaches a little past the hall)
      if (M.end || dawn || knelt >= 0 || n < 0 && !inMeet(me.x, me.z, me.y) || n >= 0 && (since < GAP || n === FLASHES.length - 1)) return false
      n++; since = 0; lit = 1; close(me)
      on(n ? 'flash' : 'mork')
      return true
    },
    // me: the feet, and which way they look; reading: the book's page is before the eyes
    update(dt, me, reading = false) {
      lit *= Math.exp(-dt * 5.5)
      if (M.cult === 'boken' && !reading) { const dx = BOOK_AT.x - me.x, dz = BOOK_AT.z - me.z, a = atan2(-dx, -dz) - me.yaw; if (hypot(dx, dz) > TURNED[1] || abs(atan2(sin(a), cos(a))) > TURNED[0]) go('tomt') }
      if (M.cult === 'tomt') {
        if (!found && me.y < 2 && me.y > -2 && hypot(me.x - CONTROL.x + 11.1, me.z - CONTROL.z + 2.8) < 5.5) { found = true; on('trappan') }
        if (me.y < HALL.eaves && hypot(me.x - HALL.x, me.z - HALL.z) < HALL.r + 4.5) go('mote')
      }
      if (n >= 0) {
        since += dt; power *= Math.exp(-dt * 9)
        if (n === FLASHES.length - 1) { if (since > LAST) relight() } else if (since > ALONE) this.flash(me)
      } else if (knelt < 0) { dawn = max(0, dawn - dt); power += (1 - dawn / RELIT - power) * min(1, dt * 4) }
      if (knelt >= 0) {
        const was = knelt, { film } = KNEELING; if (was < film || !filming()) knelt += dt
        if (was < film && knelt >= film) { knelt = film; on('film') }
        power += (lightAt(knelt) - power) * min(1, dt * 5)
        for (const [at, what] of KNEELING.says) if (was < at && knelt >= at) on(what)
        if (knelt >= KNEELING.up) { knelt = -1; M.end = 'kna'; on('upp') }
      }
      // (they turn to the one who has come, and after one of their own as long as they are in there)
      if (knelt >= 0 || M.end && inMeet(me.x, me.z, me.y)) for (const f of figures) turn(f, me, dt * (knelt >= 0 ? .9 : .6))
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
