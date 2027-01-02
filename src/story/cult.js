// Under the control building (docs/story-mode.md): once its door is unlocked (keys.js) and one has read the logbook up in the
// control room, a staircase opens behind one's back, and Näste's innermost circle at its meeting. One gets no further without joining them: hear what
// the leader has to offer, from the moment one walks in, kneel before him, and walk out as one of them. Whoever goes up again without it finds the staircase still there, and a picture puts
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
// what the leader says from when one comes into the hall (s, naste.js lineOf), while one walks up to him; over: one may kneel. The lights sink meanwhile
export const OFFER = { says: [[0, 'traktorer'], [4.2, 'bilder'], [8.4, 'artikel']], over: 11.6 }
// kneeling: sworn: one is made welcome (s), and the lights flare up; film: the film about them all is shown (side.js REELS.under), and
// as soon as it is over, or passed, one may walk again
export const KNEELING = { sworn: 1.8, film: 4.4 }
// how much of the light is left: hush, how far he has come (0..1), and k seconds into the kneeling
export function lightAt(hush, k = 0) {
  if (k >= KNEELING.sworn) return 1 + .3 * Math.exp(-(k - KNEELING.sworn) * 1.1) * min(1, (k - KNEELING.sworn) * 4)
  return 1 - .72 * hush
}

// TURNED: how far away from the book one looks (rad), or stands (m), as the floor opens
export const TURNED = [1.15, 3.2]
// M: the mission's kept state (naste.js); on(what): 'boken', 'tomt', 'trappan', 'mote', 'mork', 'flash', 'ljus' (the lights are back: the player to BACK), 'kna', what the
// leader says (OFFER, 'sagt'), 'film' (it is time for it), 'upp' (one of them now, and on one's feet). filming(): the film is on, or waited for
export function createCult(M, on = () => {}, filming = () => false) {
  const figures = PLACES.map(p => ({ ...p })), o = { x: 0, z: 0 }
  let n = -1, since = 0, lit = 0, talk = -1, knelt = -1, power = 1, found = false, dawn = 0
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
  // (and the leader begins again, unless one had heard him out)
  function relight() { if (talk < OFFER.over) talk = -1; n = -1; since = lit = power = 0; dawn = RELIT; figures.forEach((f, i) => Object.assign(f, PLACES[i])); on('ljus') }
  return {
    figures,
    // the staircase is there
    get open() { return M.cult === 'tomt' || M.cult === 'mote' || !!M.end },
    get dark() { return n >= 0 },
    get kneeling() { return knelt >= 0 },
    get knelt() { return max(0, knelt) },
    // he has begun to speak to the one in there, who isn't one of them yet; how far he has come (0..1); and the welcome has been said
    get speaking() { return talk >= 0 && !M.end }, get hush() { return max(0, min(1, talk / OFFER.over)) }, get sworn() { return knelt >= KNEELING.sworn },
    // how deep they bow (0..1): as they sing for the one who kneels
    get bow() { return knelt > 0 && knelt < KNEELING.film ? sin(knelt / KNEELING.film * PI) : 0 },
    // how much of the candles' light is left, of the flash's, and how black it is before the eyes
    get power() { return power }, get lit() { return lit }, get black() { return n === FLASHES.length - 1 && since > .32 ? 1 : dawn / RELIT },
    get chant() { return n >= 0 ? 0 : 1 },
    // the logbook read (and again, as often as one likes)
    read() { if (!M.cult && !M.end && isOpen(M)) go('boken') },
    // may one kneel now?
    get may() { return M.cult === 'mote' && !M.end && n < 0 && knelt < 0 && talk >= OFFER.over },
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
      // (whoever goes before he is done hears it from the start the next time)
      const there = inMeet(me.x, me.z, me.y)
      if (M.cult === 'mote' && !M.end && knelt < 0 && n < 0 && !dawn) {
        const was = talk
        if (talk < 0) { if (there && hypot(me.x - HALL.x, me.z - HALL.z) < HALL.r) talk = 0 } else if (there) talk = min(OFFER.over, talk + dt); else if (talk < OFFER.over) talk = -1
        for (const [at, what] of OFFER.says) if (was < at && talk >= at) on(what)
      }
      if (n >= 0) {
        since += dt; power *= Math.exp(-dt * 9)
        if (n === FLASHES.length - 1) { if (since > LAST) relight() } else if (since > ALONE) this.flash(me)
      } else if (knelt < 0) { dawn = max(0, dawn - dt); power += ((1 - dawn / RELIT) * (this.speaking && there ? lightAt(this.hush) : 1) - power) * min(1, dt * 4) }
      if (knelt >= 0) {
        const was = knelt, { sworn, film } = KNEELING
        knelt = min(film, knelt + dt); power += (lightAt(1, knelt) - power) * min(1, dt * 5)
        if (was < sworn && knelt >= sworn) on('sagt')
        if (was < film && knelt >= film) on('film')
        else if (was >= film && !filming()) { knelt = talk = -1; M.end = 'kna'; on('upp') }
      }
      // (they turn to the one who has come, and after one of their own as long as they are in there)
      if (knelt >= 0 || n < 0 && there && (M.end || talk >= 0)) for (const f of figures) turn(f, me, dt * (M.end ? .6 : .9))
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
