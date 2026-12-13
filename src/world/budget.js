// The frame budget: when the frame rate stays low, the world gives up a little of what costs most, one step at a time,
// and takes it back when there is room again. No DOM, no three.js: world/index.js feeds it each frame's length and the
// main thread's time in it (cpuMs) and applies what it says (tests/budget.test.js).
//
// The steps, cheapest to see first:
//   1. the sun's shadow map drawn every second frame (on Hög a third of the frame's draw calls, CPU and GPU both)
//   2. the background cars away from the camera look round themselves 15 times a second, not 30 (vehicles.js setFocus)
//   3. the shadow map at 2048² instead of 4096² (a quarter of its texels to fill and read)
//   4.–6. the resolution: 85 %, 70 %, then 55 % of the pixels the quality asks for
// Steps 3 to 6 only when the GPU is what is slow: they do nothing for a frame that the main thread holds up.
// A step is taken when the frame rate has stayed under LOW for HOLD seconds, and given back once it has stayed over
// HIGH for `wait` seconds. If giving one back brings the frame rate down again within RETRY_FAIL seconds, the wait
// before the next try doubles (up to MAX_WAIT), so it does not swing back and forth. A step that brings no frame rate
// back (a screen that shows 30 frames a second whatever is drawn) is given back after CHECK seconds, and neither it nor
// the steps after it are taken again for MAX_WAIT seconds.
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
// (frames longer than this are the tab coming back, a board built, a save: not counted)
const SKIP_MS = 250

export function createBudget({ steps = STEPS } = {}) {
  let step = 0, low = 0, high = 0, wait = WAIT, sinceUp = Infinity, n = 0, t = 0
  // (the step last taken: the frame rate before it, and when to see whether it helped)
  let took = null
  // (until when each step is not to be taken again: it did not help)
  const blocked = steps.map(() => -Infinity)
  // a short average of the frame's length and of the main thread's time in it (ms)
  let avg = 1000 / 60, cpu = 0
  return {
    get step() { return step },
    get fps() { return 1000 / avg },
    get settings() { return steps[step] },
    // draw the shadow map this frame? (every frame, or every shadowEvery-th)
    shadowNow() { return n % steps[step].shadowEvery === 0 },
    // one frame: its length (ms) and the main thread's time in it (ms). Returns true when the step changed
    frame(ms, cpuMs = 0) {
      n++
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
        const k = took.step, took0 = took.from, helped = fps >= took.fps * GAIN || fps > HIGH
        took = null
        if (!helped && step === k) { for (let j = k; j < steps.length; j++) blocked[j] = t + MAX_WAIT; step = took0; low = high = 0; return true }
      }
      // (not while the last step taken is still to be looked at again)
      if (low > HOLD && step < steps.length - 1 && !took) {
        // (the GPU is slow when the main thread is done with the frame well before it ends)
        const gpuBound = cpu < avg * .6
        let next = step + 1
        while (next < steps.length && ((steps[next].gpu && !gpuBound) || blocked[next] > t)) next++
        low = 0
        if (next >= steps.length) return false
        // (a step given back just now that brought the frame rate down: wait longer before the next try)
        if (sinceUp < RETRY_FAIL) wait = Math.min(MAX_WAIT, wait * 2)
        took = { step: next, from: step, fps, at: t + CHECK }
        step = next; high = 0
        return true
      }
      if (high > wait && step > 0) {
        step--; high = 0; low = 0; sinceUp = 0; took = null
        return true
      }
      // (a long while at full frame rate: the next slow spell starts with a short wait again)
      if (step === 0 && high > MAX_WAIT) { wait = WAIT; high = 0 }
      return false
    },
  }
}
