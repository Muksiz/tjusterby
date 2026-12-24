// The frame rate shown in the story's corner (main.js): the frames of about a second at a time. No DOM (tests/storyfps.test.js).
export function createFps() {
  let from = null, last = 0, n = 0
  return {
    // a frame drawn at now (ms): the rate once a second, otherwise null
    frame(now) {
      // (the first one, or the first after the page was hidden: counted from here)
      if (from === null || now - last > 2000) { from = last = now; n = 0; return null }
      last = now; n++
      if (now - from < 1000) return null
      const fps = Math.round(n * 1000 / (now - from))
      from = now; n = 0
      return fps
    },
    // nothing is drawn (paused, loading): that time isn't counted
    reset() { from = null },
  }
}
