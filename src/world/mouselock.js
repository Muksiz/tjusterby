// The mouse captured (pointer lock) in every first-person view (issue #419): on the map's walk and drive
// (firstperson.js) and in the first-person places (fpplaces.js). One owner of the lock for the canvas, so the views
// never take it from each other. A view wants it while it is on; it is asked for at once (the browser may refuse
// without a click or a key just before: then the first click on the canvas takes it) and kept until the player frees
// it with Esc (the browser takes that key itself), or the view no longer wants it. Where there is no fine pointer
// (a phone) it is never asked for, and dragging looks round instead. No three.js (tests/mouselock.test.js).
//
// el: the canvas; doc: its document; fine: a mouse is there to capture; log(err): a refused request (dev).
// onChange({ wanted, locked }): the lock taken or let go, or the wish changed (main.js: the "click" note).
export function createMouseLock(el, {
  doc = globalThis.document,
  fine = () => globalThis.matchMedia?.('(any-pointer: fine)').matches ?? true,
  now = () => performance.now(),
  log = null,
  onChange = () => {},
} = {}) {
  // (ours: the lock is being let go by us, not by the player; freedAt: when the player last freed it)
  let wanted = false, ours = false, freedAt = -Infinity
  const locked = () => !!doc && doc.pointerLockElement === el
  const tell = () => onChange({ wanted, locked: locked() })
  function grab() {
    if (!wanted || locked() || !el.requestPointerLock || !fine()) return
    try {
      const p = el.requestPointerLock()
      p?.catch?.(err => log?.(err))
    } catch (err) { log?.(err) }
  }
  el.addEventListener('pointerdown', e => { if (wanted && e.pointerType === 'mouse' && !locked()) grab() })
  doc?.addEventListener('pointerlockchange', () => {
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
