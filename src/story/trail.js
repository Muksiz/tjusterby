// The footsteps' coming and going (docs/story-mode.md, "The way there"): asked for with T, they are laid out before the
// player along the way to what they follow (wayfind.js, world/footway.js), a stretch at a time as they walk, and go out
// behind them. footsteps.js draws them. No DOM, no three.js (tests/wayfind.test.js).
import { STRIDE, printsOn, turnedTo, waySteps } from '../world/footway.js'

// how far ahead they show (m), and further for whoever goes fast (s of their way); how many stay lit behind; how fast they
// run out ahead (steps a second); how far from them one is off the way (m), and for how long before it is looked for anew (s)
export const SHOWN = { ahead: 15, fast: 1.6, behind: 2, run: 16, off: 6, patience: .8 }
export const MOST = 60
const FADE = { in: 5, out: 2.2 }, { hypot, min, max, abs, round } = Math

// walk: how one walks here; goal(me): where to now ({ key, goals }), or null: nowhere; budget: ms a frame for the search
export function createTrail({ walk, goal, budget = 6, now = () => performance.now() }) {
  let on = false, search = null, to = null, prints = [], glow = new Float32Array(0), at = 0, front = 0, astray = 0, asked = 0, whole = false, lead = 0, turned = true
  const began = { x: 0, z: 0 }
  const start = me => { search = waySteps(walk, { x: me.x, y: me.y, z: me.z, wet: !!me.wet }, to.goals); astray = 0 }
  function laid({ points, there }, me) {
    search = null; prints = printsOn(walk, points); lead = 0
    if (me.gaze !== undefined) ({ prints, lead } = turnedTo(walk, me, prints, me.gaze))
    glow = new Float32Array(prints.length); at = lead; front = 0; whole = there; turned = false; began.x = me.x; began.z = me.z
    if (!prints.length) on = false
  }
  const far = (p, me) => hypot(p.x - me.x, p.z - me.z) + max(0, abs(p.y - me.y) - 1.8)
  return {
    get on() { return on }, get prints() { return prints }, get glow() { return glow }, get seeking() { return !!search }, get whole() { return whole }, get at() { return at }, get lead() { return lead },
    // T: on, or off again. Whether there is anywhere to go
    press(me) { if (on) { this.stop(); return true } to = goal(me); if (!to?.goals.length) return false; on = true; asked = 0; start(me); return true },
    // (again: asked for anew, whatever is shown)
    show(me) { if (on) this.stop(); return this.press(me) },
    stop() { on = false; search = null },
    // me: { x, y, z, wet, speed, gaze: the yaw they look (a footstep's; none: no turn from there), busy: on a ladder or in the air, where one is on no floor }
    step(dt, me) {
      if (on && (asked += dt) > .4) {
        asked = 0
        const next = goal(me)
        if (!next?.goals.length) this.stop(); else if (next.key !== to.key) {
          to = next
          // (on a ladder: once one is off it)
          if (me.busy) { search = null; prints = []; glow = new Float32Array(0); astray = SHOWN.patience } else start(me)
        }
      }
      if (search) { const t = now(); let s; do s = search.next(); while (!s.done && now() - t < budget); if (s.done) laid(s.value, me) }
      const shown = on && !search
      if (shown && !me.busy) {
        let best = Infinity, k = at
        for (let i = max(lead, at - 4), end = min(prints.length, at + 40); i < end; i++) { const d = far(prints[i], me); if (d < best) { best = d; k = i } }
        if (best < SHOWN.off) { at = k; astray = 0 } else if ((astray += dt) > SHOWN.patience) start(me)
        // (there)
        if (on && at >= prints.length - 2 && best < 1.6) on = false
      }
      // (the turn at the beginning goes out once one is on one's way)
      turned ||= hypot(me.x - began.x, me.z - began.z) > 1.5
      const ahead = min(MOST - 14, round((SHOWN.ahead + (me.speed ?? 0) * SHOWN.fast) / STRIDE))
      front = min(prints.length, max(front, turned ? at : 0) + SHOWN.run * dt, at + ahead)
      for (let i = max(0, at - 20), end = min(prints.length, at + MOST); i < end; i++) {
        const want = on && !search && (i < lead ? !turned : i >= at - SHOWN.behind) && i < front
        glow[i] = want ? min(1, glow[i] + dt * FADE.in) : max(0, glow[i] - dt * FADE.out)
      }
    },
  }
}
