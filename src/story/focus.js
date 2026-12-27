// Whether the player is looking at the game: false as soon as another window, another tab or the browser's own bar has
// the keyboard. The game then stands still under a blur, without a word and without the pause menu, and goes on by itself
// when the player is back: the film at the start in intro.js, everything after it in main.js (freeze, thaw).
//   The map in its frame (outing.js) counts as the game: the document's hasFocus() is true for a frame in it too. But the
// page round a frame hears nothing when the window is left from in there, so the answer is also asked for now and then.
//   Where fingers are used (touch.js) only the page hidden counts: a phone shows one thing at a time, and a page in a frame
// has the keyboard there only once it has been tapped.

import { touching } from '../touch.js'

const EVERY = 100

// page: the window; touch(): fingers are used. { away, times (how often the player has gone), on(fn): fn(away) at every change, until what it returns is called, check() }
export function createFocus(page = globalThis, touch = touching) {
  const doc = page.document, told = [], gone = () => doc.hidden || !touch() && !doc.hasFocus()
  const F = {
    away: gone(), times: 0,
    // (returns what stops it: whoever is told for a while only, as a film, must)
    on(fn) { told.push(fn); return () => { const i = told.indexOf(fn); if (i >= 0) told.splice(i, 1) } },
    check() {
      const now = gone()
      if (now === F.away) return
      F.away = now
      if (now) F.times++
      for (const fn of told) fn(now)
    },
  }
  page.addEventListener('focus', F.check)
  // (a blur is also the keyboard going into the frame, which has it only after this)
  page.addEventListener('blur', () => page.setTimeout(F.check, 0))
  doc.addEventListener('visibilitychange', F.check)
  page.setInterval(F.check, EVERY)
  return F
}
export const focus = globalThis.document?.hasFocus ? createFocus() : { away: false, times: 0, on: () => () => {}, check() {} }

// the blur over everything (index.html #frost): a popover, so it lies over open dialogs too
export function frost(on) {
  const el = document.querySelector('#frost')
  if (el.matches(':popover-open') !== on) el.togglePopover(on)
}
