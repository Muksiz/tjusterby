// The frame budget: when the frame rate stays low, the world gives up a little of what costs most, one step at a time,
// and takes it back when there is room again. No DOM, no three.js: world/index.js feeds it each frame's length and the
// main thread's time in it (cpuMs) and applies what it says (tests/budget.test.js).
//
// The steps on the map on Hög, cheapest to see first (elsewhere RES_STEPS, below):
//   1. the sun's shadow map drawn every second frame (on Hög a third of the frame's draw calls, CPU and GPU both)
//   2. the background cars away from the camera look round themselves 15 times a second, not 30 (vehicles.js setFocus)
//   3. the shadow map at 2048² instead of 4096² (a quarter of its texels to fill and read)
//   4.–6. the resolution: 85 %, 70 %, then 55 % of the pixels the quality asks for
// Steps 3 to 6 only when the GPU is what is slow: they do nothing for a frame that the main thread holds up.
// A step is taken when the frame rate has stayed under LOW for HOLD seconds, and given back once it has stayed over
// HIGH for `wait` seconds. If giving one back brings the frame rate down again within RETRY_FAIL seconds, the wait
// before the next try doubles (up to MAX_WAIT), so it does not swing back and forth. A step that brings no frame rate
// back is given back after CHECK seconds and skipped for MAX_WAIT seconds. Only the first step, which saves both CPU
// and GPU work, pauses all further reductions if it fails (a screen capped at 30 frames a second).
// While keepShadows is set (driving: index.js), the step that thins the shadow map is passed over, and shadowNow(true)
// draws it anyway.
export const LOW = 48, HIGH = 57
export const HOLD = 1.5, WAIT = 4, MAX_WAIT = 60, RETRY_FAIL = 3, CHECK = 2.5, GAIN = 1.06
export const STEPS = [
  { shadowEvery: 1, think: 30, shadowSize: 4096, res: 1 },
  { shadowEvery: 2, think: 30, shadowSize: 4096, res: 1 },
  { shadowEvery: 2, think: 15, shadowSize: 4096, res: 1 },
  { shadowEvery: 2, think: 15, shadowSize: 2048, res: 1, gpu: true },
  { shadowEvery: 2, think: 15, shadowSize: 2048, res: .85, gpu: true },
  { shadowEvery: 2, think: 15, shadowSize: 2048, res: .7, gpu: true },
  { shadowEvery: 2, think: 15, shadowSize: 2048, res: .55, gpu: true },
]
// Where the sun's shadow map is not drawn every frame (Låg has none on the map, and every first-person place draws its own
// only when something has moved), STEPS' first step brings nothing, and that pauses all the others. There the resolution
// goes first, and what the main thread can be spared comes last.
export const RES_STEPS = [
  { shadowEvery: 1, think: 30, shadowSize: 4096, res: 1 },
  { shadowEvery: 1, think: 30, shadowSize: 4096, res: .85, gpu: true },
  { shadowEvery: 1, think: 30, shadowSize: 2048, res: .7, gpu: true },
  { shadowEvery: 1, think: 30, shadowSize: 2048, res: .55, gpu: true },
  { shadowEvery: 1, think: 15, shadowSize: 2048, res: .55 },
  { shadowEvery: 2, think: 15, shadowSize: 2048, res: .55 },
]
// the map's steps, by quality (a first-person place has RES_STEPS on both)
export const mapSteps = quality => quality === 'low' ? RES_STEPS : STEPS
// the same steps with the resolution left alone (Dynamisk upplösning off in the settings): those that only lower it are gone
const fixed = steps => steps.map(s => ({ ...s, res: 1 })).filter((s, i, all) => !i || ['shadowEvery', 'think', 'shadowSize'].some(k => s[k] !== all[i - 1][k]))
const FIXED = new Map([STEPS, RES_STEPS].map(steps => [steps, fixed(steps)]))
export const stepsFor = (steps, dynamicRes = true) => dynamicRes ? steps : FIXED.get(steps)
// (frames longer than this are the tab coming back, a board built, a save: not counted)
const SKIP_MS = 250

export function createBudget({ steps = STEPS } = {}) {
  let step = 0, low = 0, high = 0, wait = WAIT, sinceUp = Infinity, shadowFrame = 0, t = 0
  // (the step last taken: the frame rate before it, and when to see whether it helped)
  let took = null
  // (until when each step is not to be taken again: it did not help)
  const blocked = steps.map(() => -Infinity)
  // Keep the path actually taken so recovery skips rejected steps even after their cooldown expires.
  const previous = steps.map(() => 0)
  const settings = steps.map(s => ({ ...s }))
  // a short average of the frame's length and of the main thread's time in it (ms)
  let avg = 1000 / 60, cpu = 0
  return {
    // (set by the caller: the shadow map is wanted every frame, so no step that thins it is taken)
    keepShadows: false,
    get step() { return step },
    get fps() { return 1000 / avg },
    get settings() { return settings[step] },
    // Called once per shadow-enabled frame on either board. Only the main board feeds frame().
    // (force: drawn this frame whatever the step says)
    shadowNow(force = false) { return shadowFrame++ % settings[step].shadowEvery === 0 || force },
    // one frame: its length (ms) and the main thread's time in it (ms). Returns true when the step changed
    frame(ms, cpuMs = 0) {
      if (!(ms > 0) || ms > SKIP_MS) return false
      const s = ms / 1000
      t += s
      avg += (ms - avg) * .1
      cpu += (cpuMs - cpu) * .1
      sinceUp += s
      const fps = 1000 / avg
      low = fps < LOW ? low + s : 0
      high = fps > HIGH ? high + s : 0
      // (the step last taken, looked at again: no better for it, it is given back and left alone a while)
      if (took && t >= took.at) {
        const helped = fps >= took.fps * GAIN || fps > HIGH
        took = null
        if (!helped) {
          if (step === 1) blocked.fill(t + MAX_WAIT)
          else blocked[step] = t + MAX_WAIT
          step = previous[step]; low = high = 0
          return true
        }
      }
      // (not while the last step taken is still to be looked at again)
      if (low > HOLD && step < steps.length - 1 && !took) {
        // (the GPU is slow when the main thread is done with the frame well before it ends)
        const gpuBound = cpu < avg * .6
        let next = step + 1
        while (next < steps.length && ((steps[next].gpu && !gpuBound) || blocked[next] > t ||
          (this.keepShadows && steps[next].shadowEvery !== steps[next - 1].shadowEvery))) next++
        low = 0
        if (next >= steps.length) return false
        // (a step given back just now that brought the frame rate down: wait longer before the next try)
        if (sinceUp < RETRY_FAIL) wait = Math.min(MAX_WAIT, wait * 2)
        // Apply only this step's changes. A smaller shadow map need not slow the cars down again.
        for (const key in steps[0]) {
          settings[next][key] = steps[next][key] === steps[next - 1][key] ? settings[step][key] : steps[next][key]
        }
        previous[next] = step
        took = { fps, at: t + CHECK }
        step = next; high = 0
        return true
      }
      if (high > wait && step > 0) {
        step = previous[step]; high = 0; low = 0; sinceUp = 0; took = null
        return true
      }
      // (a long while at full frame rate: the next slow spell starts with a short wait again)
      if (step === 0 && high > MAX_WAIT) { wait = WAIT; high = 0 }
      return false
    },
  }
}
