// Moving the map's camera from the keyboard (issue #159): no DOM, no three.js.
//
// The keys are read by where they sit on the keyboard (KeyboardEvent.code, named after a US QWERTY board), not by the
// letter they type, so the keys in the WASD places move the camera on any layout: Dvorak's "," "a" "o" "e", AZERTY's
// "z" "q" "s" "d", Swedish QWERTY's own letters. The arrows do the same; Q and E (also by place) turn the camera round
// the point it looks at, so that the map spins clockwise on the screen with Q and the other way with E; R raises it and F lowers it (camera x and z stay, shifting
// the point looked at on the ground to keep the view angle); hold Shift to go faster.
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
  KeyR: 'up', KeyF: 'down',
  ShiftLeft: 'fast', ShiftRight: 'fast',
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
// (a button only clicked keeps the focus, but Space should follow a vehicle then, not press it again)
export function keyTyping(e, el, byKey = false) {
  if (!el) return false
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return true
  return e.code === 'Space' && byKey && (/^(BUTTON|A|SUMMARY)$/.test(el.tagName) || /^(button|link|checkbox|switch|tab|menuitem|option|radio)$/.test(el.getAttribute?.('role') ?? ''))
}

// The pause menu opened at its map or its journal, and put away again from there: M and J, in the page, the frame out on the
// map and the menu itself. Which of them the key event e is, or null
const MENU_KEYS = { KeyM: 'map', KeyJ: 'journal' }
export const menuKey = e => !e.ctrlKey && !e.metaKey && !e.altKey && MENU_KEYS[e.code] || null

// On foot in first person (legs.js): Space jumps, C crouches (in water: up and down). At the wheel Space (jump) is the handbrake
// and Shift (fast) the clutch (firstperson.js)
export const LEG_KEYS = { Space: 'jump', KeyC: 'crouch' }

export function createKeys() {
  const codes = new Set(), held = new Set(), legs = new Set()
  const sync = () => {
    held.clear()
    for (const c of codes) { const a = KEY_ACTIONS[c]; if (a && a !== 'fast') held.add(a) }
  }
  return {
    held, control: false,
    get jump() { return legs.has('jump') },
    get crouch() { return legs.has('crouch') },
    // a key for the legs pressed, by somebody on foot: whether it was one (let go of in up(), as the others)
    legs(e, typing = false) {
      if (typing || e.ctrlKey || e.metaKey || e.altKey || !(e.code in LEG_KEYS)) return false
      legs.add(LEG_KEYS[e.code])
      return true
    },
    // (into a car, say: nothing pressed on foot goes with it)
    still() { legs.clear() },
    get fast() { return codes.has('ShiftLeft') || codes.has('ShiftRight') },
    down(e, typing = false) {
      if (e.shiftKey === false) { codes.delete('ShiftLeft'); codes.delete('ShiftRight'); sync() }
      if (!forCamera(e, typing)) return false
      codes.add(e.code); sync()
      return true
    },
    // (a key let go is let go even with a modifier now held or a field now focused, or it would stick)
    up(e) {
      if (!e.ctrlKey || e.code === 'ControlLeft' || e.code === 'ControlRight') this.control = false
      if (e.code in LEG_KEYS) legs.delete(LEG_KEYS[e.code])
      if (e.shiftKey === false) { codes.delete('ShiftLeft'); codes.delete('ShiftRight') }
      if (!(e.code in KEY_ACTIONS)) { sync(); return false }
      codes.delete(e.code); sync()
      return true
    },
    // drop stuck Shift keys if a pointer or key event arrives with shiftKey false (e.g. keyup swallowed by a browser menu)
    syncShift(e) {
      if (e.shiftKey === false && (codes.has('ShiftLeft') || codes.has('ShiftRight'))) {
        codes.delete('ShiftLeft'); codes.delete('ShiftRight'); sync()
      }
    },
    // the window lost focus, hid, or opened a context menu: nothing is held any more (no keyup comes for keys let go elsewhere)
    clear() { this.control = false; codes.clear(); held.clear(); legs.clear() },
    get active() { return held.size > 0 },
  }
}

// theta: the camera's angle round the point it looks at (three.js Spherical: the camera at target + (sin θ, ·, cos θ)
// × its ground distance), so forward, away from the camera, is (-sin θ, -cos θ) and right is (cos θ, -sin θ)
export function keyMove(held, { theta, dist, dt, fast = false }) {
  const f = (held.has('fwd') ? 1 : 0) - (held.has('back') ? 1 : 0)
  const s = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)
  const t = (held.has('turnR') ? 1 : 0) - (held.has('turnL') ? 1 : 0)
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
// ({ x0, x1, z0, z1 }, optional) and the camera with it; then turned round the target; then raised straight up or lowered
// straight down (camera x and z stay, target shifts on the ground to keep the view angle, distance kept within range:
// { min, max }, optional). Returns whether anything moved.
export function keyStep(keys, camera, target, dt, bounds = null, range = null) {
  if (!keys.active) return false
  let ox = camera.x - target.x, oy = camera.y - target.y, oz = camera.z - target.z
  const theta = Math.atan2(ox, oz), dist = Math.hypot(ox, oy, oz)
  const { dx, dz, dTheta, zoom } = keyMove(keys.held, { theta, dist, dt, fast: keys.fast })
  let tx = target.x + dx, tz = target.z + dz
  if (bounds) { tx = Math.min(bounds.x1, Math.max(bounds.x0, tx)); tz = Math.min(bounds.z1, Math.max(bounds.z0, tz)) }
  const mx = tx - target.x, mz = tz - target.z
  camera.x += mx; camera.z += mz
  target.x = tx; target.z = tz
  if (dTheta) {
    const c = Math.cos(dTheta), s = Math.sin(dTheta)
    const nx = ox * c + oz * s, nz = -ox * s + oz * c
    ox = nx; oz = nz
    camera.x = target.x + ox
    camera.z = target.z + oz
  }
  let k = zoom
  if (range && dist > 0) k = Math.min(range.max, Math.max(range.min, dist * zoom)) / dist
  // (at a limit, k is 1 give or take rounding: nothing to do)
  if (Math.abs(k - 1) < 1e-9) k = 1
  if (k !== 1) {
    camera.y = target.y + oy * k
    let ntx = camera.x - ox * k, ntz = camera.z - oz * k
    if (bounds) { ntx = Math.min(bounds.x1, Math.max(bounds.x0, ntx)); ntz = Math.min(bounds.z1, Math.max(bounds.z0, ntz)) }
    target.x = ntx; target.z = ntz
  }
  return mx !== 0 || mz !== 0 || dTheta !== 0 || k !== 1
}
