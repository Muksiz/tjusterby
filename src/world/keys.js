// Moving the map's camera from the keyboard (issue #159): no DOM, no three.js.
//
// The keys are read by where they sit on the keyboard (KeyboardEvent.code, named after a US QWERTY board), not by the
// letter they type, so the keys in the WASD places move the camera on any layout: Dvorak's "," "a" "o" "e", AZERTY's
// "z" "q" "s" "d", Swedish QWERTY's own letters. The arrows do the same; Q and E (also by place) turn the camera round
// the point it looks at; R or Space raise it and F or C lower it (along its line of sight, keeping its angle: as the wheel
// zooms); Shift goes faster. (Not Ctrl to lower it: Ctrl+W, with W held to go forward, closes the tab, and a page can't
// stop that.)
//
// createKeys(): which of those keys are held (keys.down(e), keys.up(e), keys.clear(); down and up say whether the key
// was one of them, to keep the page from scrolling). keyMove(held, { theta, dist, dt, fast }): how far to move the
// point looked at ({ dx, dz }), to turn (dTheta) and to scale the camera's distance (zoom: above 1 rises) this frame. keyStep(...): that applied to a camera and its target.
export const KEY_ACTIONS = {
  KeyW: 'fwd', ArrowUp: 'fwd',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyQ: 'turnL', KeyE: 'turnR',
  KeyR: 'up', Space: 'up', KeyF: 'down', KeyC: 'down',
}
// speed: SPEED camera-distances a second (so it feels the same zoomed in or out), FAST times that with Shift; TURN
// radians a second; CLIMB: the distance grows by e^CLIMB a second rising (so it feels the same high or low)
export const SPEED = .9, FAST = 2.5, TURN = 1.4, CLIMB = 1.1

// a key event the camera takes: none with Ctrl, Cmd or Alt held (the browser's and the system's shortcuts), and
// none typed into a field (typing: whether the page's focus is on one, or for Space on a button reached with Tab, which
// Space presses: see keyTyping)
export const forCamera = (e, typing = false) => !typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.code in KEY_ACTIONS

// typing for the key event e, given the element with the page's focus (el) and whether it was reached by keyboard
// (byKey: it matches :focus-visible): a field takes every key; a button, link or the like reached with Tab takes Space
// (a button only clicked keeps the focus, but Space should move the camera then, not press it again)
export function keyTyping(e, el, byKey = false) {
  if (!el) return false
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return true
  return e.code === 'Space' && byKey && (/^(BUTTON|A|SUMMARY)$/.test(el.tagName) || /^(button|link|checkbox|switch|tab|menuitem|option|radio)$/.test(el.getAttribute?.('role') ?? ''))
}

export function createKeys() {
  const held = new Set()
  let fast = false
  return {
    held,
    get fast() { return fast },
    down(e, typing = false) {
      fast = !!e.shiftKey
      if (!forCamera(e, typing)) return false
      held.add(KEY_ACTIONS[e.code])
      return true
    },
    // (a key let go is let go even with a modifier now held or a field now focused, or it would stick)
    up(e) {
      fast = !!e.shiftKey
      const a = KEY_ACTIONS[e.code]
      if (!a) return false
      // (another key for the same action still held: e.g. W let go while ArrowUp is down. Rare: let go of both.)
      held.delete(a)
      return true
    },
    // the window lost focus: nothing is held any more (no keyup comes for keys let go elsewhere)
    clear() { held.clear(); fast = false },
    get active() { return held.size > 0 },
  }
}

// theta: the camera's angle round the point it looks at (three.js Spherical: the camera at target + (sin θ, ·, cos θ)
// × its ground distance), so forward, away from the camera, is (-sin θ, -cos θ) and right is (cos θ, -sin θ)
export function keyMove(held, { theta, dist, dt, fast = false }) {
  const f = (held.has('fwd') ? 1 : 0) - (held.has('back') ? 1 : 0)
  const s = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)
  const t = (held.has('turnL') ? 1 : 0) - (held.has('turnR') ? 1 : 0)
  const u = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0)
  const len = Math.hypot(f, s), v = len ? SPEED * (fast ? FAST : 1) * dist * dt / len : 0
  const sin = Math.sin(theta), cos = Math.cos(theta)
  return {
    dx: (-sin * f + cos * s) * v,
    dz: (-cos * f - sin * s) * v,
    dTheta: t * TURN * (fast ? FAST : 1) * dt,
    zoom: Math.exp(u * CLIMB * (fast ? FAST : 1) * dt),
  }
}

// one frame of keyboard movement on camera (its position) and target (the point it looks at), both { x, y, z } and
// changed in place: the two move together (the view's angle and distance stay), the target kept inside bounds
// ({ x0, x1, z0, z1 }, optional) and the camera with it; then turned round the target, and raised or lowered (its
// distance kept within range: { min, max }, optional). Returns whether anything moved.
export function keyStep(keys, camera, target, dt, bounds = null, range = null) {
  if (!keys.active) return false
  const ox = camera.x - target.x, oz = camera.z - target.z
  const theta = Math.atan2(ox, oz), dist = Math.hypot(ox, camera.y - target.y, oz)
  const { dx, dz, dTheta, zoom } = keyMove(keys.held, { theta, dist, dt, fast: keys.fast })
  let tx = target.x + dx, tz = target.z + dz
  if (bounds) { tx = Math.min(bounds.x1, Math.max(bounds.x0, tx)); tz = Math.min(bounds.z1, Math.max(bounds.z0, tz)) }
  camera.x += tx - target.x; camera.z += tz - target.z
  target.x = tx; target.z = tz
  if (dTheta) {
    const c = Math.cos(dTheta), s = Math.sin(dTheta)
    camera.x = target.x + ox * c + oz * s
    camera.z = target.z - ox * s + oz * c
  }
  let k = zoom
  if (range) k = Math.min(range.max, Math.max(range.min, dist * zoom)) / dist
  // (at a limit, k is 1 give or take rounding: nothing to do)
  if (Math.abs(k - 1) < 1e-9) k = 1
  if (k !== 1) {
    camera.x = target.x + (camera.x - target.x) * k
    camera.y = target.y + (camera.y - target.y) * k
    camera.z = target.z + (camera.z - target.z) * k
  }
  return dx !== 0 || dz !== 0 || dTheta !== 0 || k !== 1
}
