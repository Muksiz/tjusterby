// Long work done a little a frame (issue #376): a builder written as a generator yields between its pieces, and the
// caller chooses how it runs. finish(steps) runs it straight through, as a plain function would. spread(steps, breathe)
// runs it in the background of a frame loop, waiting for the next frame whenever this one's share is used up. No DOM, no
// three.js (tests/slices.test.js).
export function finish(steps) {
  let r = steps.next()
  while (!r.done) r = steps.next()
  return r.value
}

export async function spread(steps, breathe) {
  for (;;) {
    const r = steps.next()
    if (r.done) return r.value
    const wait = breathe()
    if (wait) await wait
  }
}

// ms: a number, or a function that says how long now
// breathe(): nothing while there is time left of this frame's ms, else a promise for the next frame. frame(fn): calls fn
// on the next frame (requestAnimationFrame stops in a hidden tab, so there a timer does)
const nextFrame = fn => globalThis.document?.hidden || !globalThis.requestAnimationFrame ? setTimeout(fn, 16) : requestAnimationFrame(fn)
export function createBreather(ms, { frame = nextFrame, now = () => performance.now() } = {}) {
  let from = now()
  return () => now() - from < (typeof ms === 'function' ? ms() : ms) ? null : new Promise(r => frame(() => { from = now(); r() }))
}
