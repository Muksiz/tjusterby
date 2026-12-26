// The mouse captured (pointer lock) in every first-person view (issue #419): on the map's walk and drive
// (firstperson.js) and in the first-person places (fpplaces.js). One owner of the lock for the canvas, so the views
// never take it from each other. A view wants it while it is on; it is asked for at once (the browser may refuse
// without a click or a key just before: then the first click on the canvas takes it) and kept until the player frees
// it with Esc (the browser takes that key itself), or the view no longer wants it. Where there is no fine pointer
// (a phone) or fingers are used (touch.js), it is never asked for, and dragging looks round instead. No three.js
// (tests/mouselock.test.js).
//
// el: the canvas; doc: its document; fine: a mouse is there to capture; log(err): a refused request (dev).
// onChange({ wanted, locked }): the lock taken or let go, or the wish changed.
import { touching } from '../touch.js'

export function createMouseLock(el, {
  doc = globalThis.document,
  fine = () => !touching() && (globalThis.matchMedia?.('(any-pointer: fine)').matches ?? true),
  now = () => performance.now(),
  clock = () => Date.now(),
  log = null,
  onChange = () => {},
} = {}) {
  // (ours: the lock is being let go by us, not by the player; freedAt: when the player last freed it)
  // (escDown: Esc is held; owed: the lock to be asked for once it is up)
  let wanted = false, ours = false, freedAt = -Infinity, escDown = false, owed = false, upAt = -Infinity
  const locked = () => !!doc && doc.pointerLockElement === el
  const tell = () => onChange({ wanted, locked: locked() })
  function grab() {
    owed = false
    if (!wanted || locked() || !el.requestPointerLock || !fine()) return
    // (taken while the Esc that closed a menu is still down, the same press would free it again as it repeats or, in
    // Firefox, as it comes up)
    if (escDown) { owed = true; return }
    try {
      const p = el.requestPointerLock()
      p?.catch?.(err => log?.(err))
    } catch (err) { log?.(err) }
  }
  doc?.addEventListener('keydown', e => { escDown = e.key === 'Escape' }, true)
  function escUp() { escDown = false; upAt = clock(); if (owed) grab() }
  doc?.addEventListener('keyup', e => { if (e.key === 'Escape') escUp() }, true)
  // (the key let go in another window or frame: a click takes the mouse then)
  doc?.defaultView?.addEventListener('blur', () => { escDown = owed = false })
  el.addEventListener('pointerdown', e => { escDown = false; if (wanted && e.pointerType === 'mouse' && !locked()) grab() })
  doc?.addEventListener('pointerlockchange', () => {
    // (granted too late: no view wants it any more)
    if (locked() && !wanted) { ours = true; doc.exitPointerLock?.(); return }
    if (!locked() && !ours) freedAt = now()
    ours = false
    tell()
  })
  doc?.addEventListener('pointerlockerror', err => log?.(err))
  return {
    get locked() { return locked() },
    get wanted() { return wanted },
    // the Esc that freed the mouse (some browsers hand the key on too, just before or after): not a second Esc
    get escaping() { return locked() || now() - freedAt < 300 },
    // Esc went down at t (clock's time) in the page round this frame, which has the key's first half: held, unless it
    // has come up here since; escUp: it came up out there
    escHeld(t) { if (upAt < t) escDown = true },
    escUp,
    // on: the mouse wanted for a view (asked for now); off: let go
    want(on) {
      on = !!on
      if (on === wanted) { if (on) grab(); return }
      wanted = on
      if (on) grab()
      else if (locked()) { ours = true; doc.exitPointerLock?.() }
      tell()
    },
  }
}
