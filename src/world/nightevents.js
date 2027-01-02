// The rare nights (no three.js: world/sky.js draws them): a blood moon, northern lights or a meteor shower. The blood
// moon is the rarest and only one happens a night. It is rolled when a night begins, at most once in half a cycle (so
// the time button can't be toggled to roll again), and again for each whole cycle a night is held.
import { CYCLE } from './daytime.js'
import { smooth } from './geo.js'

// each event's share of the nights
export const EVENT_CHANCES = { blood: 1 / 16, aurora: 1 / 12, meteors: 1 / 12 }
export const NIGHT_EVENTS = Object.keys(EVENT_CHANCES)
// the event of the night for a roll from 0 to 1, or null: each has its share of the roll, in turn
export function eventOf(roll) {
  for (const k of NIGHT_EVENTS) if ((roll -= EVENT_CHANCES[k]) < 0) return k
  return null
}
// seconds for an event to come on or fade away
export const EVENT_EASE = 4

// forced: the names of the events to hold on (?bloodmoon, ?aurora, ?meteors): then nothing is rolled. update returns how
// strong each is, 0..1 (the same object every time).
export function createNightEvents(random = Math.random, forced = []) {
  const amounts = { blood: 0, aurora: 0, meteors: 0 }
  for (const k of forced) amounts[k] = 1
  let tonight = null, since = Infinity, was = false
  function update(dt, night) {
    const dark = night > .02
    since += dt
    if (!forced.length && dark && since >= (was ? CYCLE : CYCLE / 2)) {
      tonight = eventOf(random())
      since = 0
    }
    was = dark
    for (const k of NIGHT_EVENTS) {
      const on = forced.length ? forced.includes(k) : tonight === k
      amounts[k] = on ? Math.min(1, amounts[k] + dt / EVENT_EASE) : Math.max(0, amounts[k] - dt / EVENT_EASE)
    }
    return amounts
  }
  // tonight's as it can be handed on, and on from one kept (readNight's): the house and the map have the same night (climate.js)
  update.keep = (out = {}) => { out.tonight = tonight; out.since = since === Infinity ? null : since; out.was = was; return out }
  update.restore = kept => {
    if (!kept || forced.length) return
    tonight = kept.tonight; since = kept.since ?? Infinity; was = kept.was
    for (const k of NIGHT_EVENTS) amounts[k] = +(was && tonight === k)
  }
  return update
}
export const readNight = n => n && typeof n === 'object' ? { tonight: NIGHT_EVENTS.includes(n.tonight) ? n.tonight : null, since: n.since >= 0 && Number.isFinite(n.since) ? n.since : null, was: !!n.was } : null

// The meteor shower's fireball: one every FIREBALL_EVERY seconds, burning for FIREBALL_TIME of them. Returns how brightly
// it lights the map at clock (s), 0..1.
export const FIREBALL_EVERY = 37, FIREBALL_TIME = 3.6
export function fireballLight(clock) {
  const k = (clock % FIREBALL_EVERY) / FIREBALL_TIME
  return k >= 1 ? 0 : smooth(0, .5, k) * (1 - smooth(.65, 1, k))
}
