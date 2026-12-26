// The footsteps' coming and going (docs/story-mode.md, "The way there"): each press of T lays a long stretch of the way to
// what the player follows (wayfind.js, world/footway.js), from where they are. It stays a good while and then fades by
// itself; T again lays a new one. footsteps.js draws them. No DOM, no three.js (tests/wayfind.test.js).
import { STRIDE, printsOn, turnedTo, waySteps } from '../world/footway.js'

// long: how much of the way is shown (m), more than one runs in a quarter of a minute; stay: for how long (s), enough to
// walk it; fade: how long it takes to go (s); run: how fast they run out ahead (steps a second)
export const SHOWN = { long: 120, stay: 40, fade: 5, run: 30 }
// as many prints as there ever are (with those that turn one round at the beginning)
export const MOST = Math.ceil(SHOWN.long / STRIDE)
const IN = 5, { hypot, min, max, abs } = Math

// walk: how one walks here; goal(me): where to now ({ goals }), or null: nowhere; budget: ms a frame for the search
export function createTrail({ walk, goal, budget = 6, now = () => performance.now() }) {
  let asked = false, search = null, prints = [], glow = new Float32Array(0), age = 0, front = 0, whole = false, lead = 0
  function laid({ points, there }, me) {
    search = null; prints = printsOn(walk, points, undefined, MOST); lead = 0
    if (me.gaze !== undefined) ({ prints, lead } = turnedTo(walk, me, prints, me.gaze))
    if (prints.length > MOST) prints.length = MOST
    glow = new Float32Array(prints.length); front = age = 0; whole = there && prints.length < MOST
  }
  return {
    get prints() { return prints }, get glow() { return glow }, get seeking() { return asked || !!search }, get lead() { return lead },
    // whether any are shown
    get on() { return prints.length > 0 },
    // T. Those already there stay until the new ones are found. Whether there is anywhere to go
    press(me) { if (!goal(me)?.goals.length) return false; asked = true; search = null; return true },
    // me: { x, y, z, wet, gaze: the yaw they look (a footstep's; none: no turn from there), busy: on a ladder or in the air, where one is on no floor }
    step(dt, me) {
      // (on a ladder: once one is off it)
      if (asked && !me.busy) { asked = false; const to = goal(me); if (to?.goals.length) search = waySteps(walk, { x: me.x, y: me.y, z: me.z, wet: !!me.wet }, to.goals) }
      if (search) { const t = now(); let s; do s = search.next(); while (!s.done && now() - t < budget); if (s.done) laid(s.value, me) }
      if (!prints.length) return
      age += dt; front = min(prints.length, front + SHOWN.run * dt)
      // (there: they have done what they were for)
      const last = prints[prints.length - 1]
      if (whole && age < SHOWN.stay && hypot(last.x - me.x, last.z - me.z) < 1.6 && abs(last.y - me.y) < 1.8) age = SHOWN.stay
      const left = max(0, min(1, 1 - (age - SHOWN.stay) / SHOWN.fade))
      if (!left) { prints = []; glow = new Float32Array(0); lead = 0; return }
      for (let i = 0; i < front; i++) glow[i] = min(left, glow[i] + dt * IN)
    },
  }
}
