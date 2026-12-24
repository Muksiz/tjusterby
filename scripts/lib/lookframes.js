// The page's frames held still, so that scripts/look.js costs the GPU nothing between pictures. A game draws 60 pictures
// a second for as long as it is open, and look.js leaves it open for the next command; here requestAnimationFrame is
// put behind a gate instead, before the game's own code runs. No imports and nothing from outside: the function is sent
// to the page as text (page.addInitScript).
//   __frames.run()     frames as in any page (how it starts)
//   __frames.hold()    none: what is asked for waits
//   __frames.step(n)   n frames, then held; a promise, done when they are
export function frameGate(win = globalThis) {
  const raf = win.requestAnimationFrame.bind(win)
  const waiting = new Map()
  let id = 0, asked = false, left = Infinity, done = []
  const ask = () => { if (!asked && left > 0) { asked = true; raf(tick) } }
  const finish = () => { const d = done; done = []; for (const f of d) f() }
  function tick(now) {
    asked = false
    // (held since it was asked for)
    if (left <= 0) return
    // (what these ask for is the next frame's; one may still cancel another of this frame's)
    const newest = id
    for (const [k, f] of waiting) {
      if (k > newest) break
      waiting.delete(k)
      try { f(now) } catch (e) { win.reportError(e) }
    }
    left--
    if (left <= 0) finish()
    // (frames are counted down also when nothing asks for one)
    else if (waiting.size || left < Infinity) ask()
  }
  win.requestAnimationFrame = f => { waiting.set(++id, f); ask(); return id }
  win.cancelAnimationFrame = k => { waiting.delete(k) }
  win.__frames = {
    run() { left = Infinity; finish(); if (waiting.size) ask() },
    hold() { left = 0; finish() },
    step(n) { finish(); left = n; return new Promise(r => { done.push(r); ask() }) },
  }
}
