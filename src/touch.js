// The game in first person by touch (a phone, a tablet): a stick under the left thumb, buttons under the right, and a drag
// anywhere else looks round (each view does that itself where the mouse is not captured). The stick and the buttons press
// the game's own keys (KeyboardEvents on the window), so every place and car works with them as with a keyboard. Shared by both
// pages: story/main.js has it at home and in the levels, tycoon/main.js out on the map. The look: touch.css.
//   The first half has no DOM (tests/touch.test.js).

// whether the player has the game under their fingers. A phone may say it has a mouse too (one with a pen does), so a
// phone's own name counts as well. page: the window
export function isTouch(page = globalThis) {
  const nav = page.navigator
  if (!(nav?.maxTouchPoints > 0)) return false
  return !!page.matchMedia?.('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent ?? '')
}
// what the page goes by: isTouch() from the start, and after that what the player last used (createTouch)
let using = null
export const touching = () => using ??= isTouch()
// how much further a finger's drag turns the view than the same way with the mouse: a phone is small
export const LOOK_GAIN = 2.2

// The stick pushed (dx, dy) px from its middle, its edge at r: the keys that is. Eight ways; out at the edge one runs.
// steer: at the wheel, where it only steers
export const DEAD = .28, EDGE = .95
export function stickKeys(dx, dy, r, steer = false) {
  const far = Math.hypot(dx, dy) / r, out = []
  if (steer) return Math.abs(dx) / r < DEAD ? out : [dx < 0 ? 'KeyA' : 'KeyD']
  if (far < DEAD) return out
  // (a direction counts from 22.5° off the other one)
  const side = Math.abs(dx) / r / far > .3827, ahead = Math.abs(dy) / r / far > .3827
  if (ahead) out.push(dy < 0 ? 'KeyW' : 'KeyS')
  if (side) out.push(dx < 0 ? 'KeyA' : 'KeyD')
  if (far >= EDGE) out.push('ShiftLeft')
  return out
}

// What is held down by whom: set(who, codes) presses what is new and lets go of what nobody holds any more, through
// send(type, code, shift). clear(): all of it let go
export function createHeld(send) {
  const by = new Map(), down = new Set()
  function sync() {
    const now = new Set([...by.values()].flat()), shift = now.has('ShiftLeft')
    for (const c of down) if (!now.has(c)) { down.delete(c); send('keyup', c, shift) }
    for (const c of now) if (!down.has(c)) { down.add(c); send('keydown', c, shift) }
  }
  return {
    down,
    set(who, codes = []) { if (codes.length) by.set(who, codes); else by.delete(who); sync() },
    clear() { by.clear(); sync() },
  }
}

// ---------- on the screen ----------
const USE = ['use', 'KeyE', 'Använd'], ZOOM = ['zoom', 'KeyZ', 'Zooma'], VIEW = ['view', 'KeyC', 'Vy'], RESCUE = ['rescue', 'KeyB', 'Bärga']
const PEDALS = [['brake', 'KeyS', 'Broms'], ['gas', 'KeyW', 'Gas']]
// what there is in each mode: on foot, on foot with the camera (the refinery), in the player's car, in a van, on a bike,
// and over the map, where there is only the way to the pause menu
const MODES = {
  parkour: { stick: 'Spring', buttons: [['restart', 'KeyR', 'Omstart'], ['exit', 'KeyX', 'Ut'], ['crouch', 'KeyC', 'Glid'], ['jump', 'Space', 'Hoppa']] },
  walk: { stick: 'Gå', buttons: [['crouch', 'KeyC', 'Ducka'], USE, ['jump', 'Space', 'Hoppa']] },
  camera: { stick: 'Gå', buttons: [ZOOM, ['crouch', 'KeyC', 'Ducka'], USE, ['jump', 'Space', 'Hoppa']] },
  drive: { stick: 'Styr', steer: true, buttons: [RESCUE, VIEW, ['clutch', 'ShiftLeft', 'Kopp\u00adling'], ['handbrake', 'Space', 'Hand\u00adbroms'], ...PEDALS] },
  moto: { stick: 'Styr', steer: true, buttons: [RESCUE, VIEW, ['clutch', 'ShiftLeft', 'Wheelie'], ['handbrake', 'Space', 'Broms'], ...PEDALS] },
  van: { stick: 'Styr', steer: true, buttons: [RESCUE, VIEW, ['lights', 'KeyE', 'Ljus'], ...PEDALS] },
  ride: { stick: 'Styr', steer: true, buttons: [RESCUE, ['lights', 'KeyE', 'Ljus'], ...PEDALS] },
  bat: { stick: 'Styr', steer: true, buttons: [VIEW, ['brake', 'KeyS', 'Back'], PEDALS[1]] },
  above: { buttons: [] },
}
const RADIUS = 52

// view(): the canvas being looked at, whose second finger is kept from the view (its drag follows one).
// → { mode(name or null: nothing to steer, whether there are footsteps to ask for) }: cheap to call with what it already is
export function createTouch({ view = () => null, page = globalThis } = {}) {
  const doc = page.document, box = doc.createElement('div'), pad = doc.createElement('div'), knob = doc.createElement('i'), keys = doc.createElement('div'), stop = doc.createElement('button'), way = doc.createElement('button')
  box.className = 'touch'; pad.className = 'tstick'; keys.className = 'tkeys'; stop.className = 'tpause'
  stop.type = 'button'; stop.setAttribute('aria-label', 'Paus')
  // (footsteps to what the player follows, in the places that have them: story/footsteps.js)
  way.className = 'tway'; way.type = 'button'; way.textContent = 'Väg'; way.hidden = true
  pad.append(knob); box.append(stop, way, pad, keys)
  let mode = null, finger = null, looking = null, middle = null
  const press = (type, code, shiftKey = false) => page.dispatchEvent(new page.KeyboardEvent(type, { code, key: code === 'Space' ? ' ' : code === 'Escape' ? code : code.startsWith('Key') ? code.slice(3).toLowerCase() : 'Shift', shiftKey, bubbles: true, cancelable: true }))
  const held = createHeld(press)

  // (a finger or a button that is let go of while the page is away is never told of)
  function rest() { finger = looking = null; for (const b of keys.children) b.classList.remove('on'); knob.style.transform = ''; pad.classList.remove('run'); held.clear() }
  function draw() {
    const M = using ? MODES[mode] : null
    rest()
    doc.body.classList.toggle('touching', using)
    box.hidden = !M
    if (!M) return
    pad.hidden = !M.stick; if (M.stick) pad.setAttribute('aria-label', M.stick)
    keys.className = `tkeys ${mode}`
    keys.replaceChildren(...M.buttons.map(([id, code, label]) => {
      const b = doc.createElement('button')
      b.type = 'button'; b.className = `t-${id}`; b.textContent = label; b.dataset.code = code
      return b
    }))
  }

  // the stick: what it is dragged to from its middle, the knob no further than its edge
  function push(e) {
    const dx = e.clientX - middle.x, dy = e.clientY - middle.y, k = Math.min(1, RADIUS / (Math.hypot(dx, dy) || 1)), codes = stickKeys(dx, dy, RADIUS, MODES[mode]?.steer)
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`
    pad.classList.toggle('run', codes.includes('ShiftLeft'))
    held.set('stick', codes)
  }
  pad.addEventListener('pointerdown', e => {
    if (finger !== null) return
    const r = pad.getBoundingClientRect()
    finger = e.pointerId; middle = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    pad.setPointerCapture(e.pointerId); push(e)
  })
  pad.addEventListener('pointermove', e => { if (e.pointerId === finger) push(e) })
  const lift = e => { if (e.pointerId !== finger) return; finger = null; knob.style.transform = ''; pad.classList.remove('run'); held.set('stick') }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, lift)

  keys.addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b) return
    b.setPointerCapture(e.pointerId); b.classList.add('on'); held.set(b.dataset.code, [b.dataset.code])
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) keys.addEventListener(type, e => {
    const b = e.target.closest('button'); if (!b) return
    held.set(b.dataset.code); b.classList.remove('on')
  })
  stop.addEventListener('click', () => { stop.blur(); press('keydown', 'Escape'); press('keyup', 'Escape') })
  way.addEventListener('click', () => { way.blur(); press('keydown', 'KeyT'); press('keyup', 'KeyT') })
  // (none of it reaches the view behind, which would turn with the stick)
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) box.addEventListener(type, e => { e.stopPropagation(); if (type === 'pointerdown') e.preventDefault() })
  box.addEventListener('contextmenu', e => e.preventDefault())

  // the first finger on the view is the one that looks round; and whichever the player uses, the fingers or a mouse, is
  // what the page is for from then on
  page.addEventListener('pointerdown', e => {
    const touch = e.pointerType === 'touch'
    if (touch !== using && (touch || e.pointerType === 'mouse')) { using = touch; draw() }
    if (!touch || !box.isConnected || box.hidden || mode === 'above' || e.target !== view()) return
    if (looking === null) looking = e.pointerId
    else if (looking !== e.pointerId) e.stopImmediatePropagation()
  }, true)
  const other = e => e.pointerType === 'touch' && looking !== null && e.pointerId !== looking && e.target === view()
  page.addEventListener('pointermove', e => { if (other(e)) e.stopImmediatePropagation() }, true)
  for (const type of ['pointerup', 'pointercancel']) page.addEventListener(type, e => { if (other(e)) e.stopImmediatePropagation(); else if (e.pointerId === looking) looking = null }, true)
  page.addEventListener('blur', rest)
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) rest() })

  touching(); draw(); doc.body.append(box)
  return { mode(m = null, ways = false) { if (way.hidden === ways) way.hidden = !ways; if (m !== mode) { mode = m; draw() } } }
}
