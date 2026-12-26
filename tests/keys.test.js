// Headless tests for moving the camera from the keyboard (src/world/keys.js, issue #159).
import { describe, expect, test } from 'bun:test'
import { createKeys, keyMove, keyStep, forCamera, keyTyping, menuKey, SPEED, FAST, TURN, CLIMB } from '../src/world/keys.js'

// a key event as the browser gives it: code is the key's place, key the character the layout types there
const ev = (code, key = code, mods = {}) => ({ code, key, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...mods })
const held = (...a) => new Set(a)
const close = (a, b) => expect(a).toBeCloseTo(b, 6)

describe('the keys', () => {
  test('read by place, not by letter: on Dvorak the WASD places type , a o e and still move the camera', () => {
    const k = createKeys()
    // (Dvorak: the W place types ",", A types "a", S types "o", D types "e")
    for (const [code, key] of [['KeyW', ','], ['KeyA', 'a'], ['KeyS', 'o'], ['KeyD', 'e']]) expect(k.down(ev(code, key))).toBe(true)
    expect([...k.held].sort()).toEqual(['back', 'fwd', 'left', 'right'])
    // and the letter w on Dvorak (the place of QWERTY's comma) does nothing
    const d = createKeys()
    expect(d.down(ev('Comma', 'w'))).toBe(false)
    expect(d.active).toBe(false)
  })
  test('the arrows do the same, Q and E (by place) turn', () => {
    const k = createKeys()
    for (const c of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE']) k.down(ev(c))
    expect([...k.held].sort()).toEqual(['back', 'fwd', 'left', 'right', 'turnL', 'turnR'])
  })
  test('Space and C do not move the camera', () => {
    const k = createKeys()
    for (const c of ['Space', 'KeyC']) expect(k.down(ev(c))).toBe(false)
    expect(k.active).toBe(false)
  })
  test('Ctrl alone does nothing', () => {
    const k = createKeys()
    expect(k.down(ev('ControlLeft', 'Control', { ctrlKey: true }))).toBe(false)
    expect(k.active).toBe(false)
  })
  test('typing: a field takes every key; a button reached with Tab takes Space, one just clicked does not', () => {
    const el = (tagName, role = null, extra = {}) => ({ tagName, getAttribute: a => a === 'role' ? role : null, ...extra })
    expect(keyTyping(ev('KeyW'), el('INPUT'))).toBe(true)
    expect(keyTyping(ev('KeyW'), el('DIV', null, { isContentEditable: true }))).toBe(true)
    expect(keyTyping(ev('Space'), el('BUTTON'), true)).toBe(true)
    expect(keyTyping(ev('Space'), el('DIV', 'switch'), true)).toBe(true)
    expect(keyTyping(ev('Space'), el('BUTTON'), false)).toBe(false)
    expect(keyTyping(ev('KeyW'), el('BUTTON'), true)).toBe(false)
    expect(keyTyping(ev('Space'), null)).toBe(false)
    expect(keyTyping(ev('Space'), el('CANVAS'), true)).toBe(false)
  })
  test('M and J are the pause menu\'s map and journal, but not with the browser\'s shortcuts', () => {
    expect([menuKey(ev('KeyM')), menuKey(ev('KeyJ')), menuKey(ev('KeyK'))]).toEqual(['map', 'journal', null])
    for (const held of ['ctrlKey', 'metaKey', 'altKey']) expect(menuKey(ev('KeyM', 'm', { [held]: true })), held).toBe(null)
  })
  test('either Shift speeds up flight without moving the camera on its own', () => {
    for (const code of ['ShiftLeft', 'ShiftRight']) {
      const k = createKeys()
      k.down(ev(code, 'Shift', { shiftKey: true }))
      expect(k.fast).toBe(true); expect(k.active).toBe(false)
      k.down(ev('KeyW', 'W', { shiftKey: true }))
      expect(k.fast).toBe(true); expect([...k.held]).toEqual(['fwd'])
      k.up(ev(code, 'Shift'))
      expect(k.fast).toBe(false); expect(k.active).toBe(true)
      k.up(ev('KeyW', 'w'))
      expect(k.active).toBe(false)
    }
  })
  test('losing focus clears movement and speed', () => {
    const k = createKeys()
    k.down(ev('KeyD')); k.down(ev('KeyQ')); k.down(ev('ShiftLeft', 'Shift', { shiftKey: true }))
    k.clear()
    expect(k.active).toBe(false); expect(k.fast).toBe(false)
    // two keys for the same action: letting go of one keeps it going until both are up
    k.down(ev('KeyW')); k.down(ev('ArrowUp'))
    k.up(ev('KeyW'))
    expect([...k.held]).toEqual(['fwd'])
    k.up(ev('ArrowUp'))
    expect(k.active).toBe(false)
    // stuck Shift (e.g. keyup swallowed by a browser menu): cleared when an event arrives with shiftKey false
    k.down(ev('ShiftLeft', 'Shift', { shiftKey: true }))
    expect(k.fast).toBe(true)
    k.syncShift({ shiftKey: false })
    expect(k.fast).toBe(false)
  })
  test('not while typing in a field, nor with Ctrl, Cmd or Alt held (shortcuts); but a key let go is let go anyway', () => {
    const k = createKeys()
    expect(k.down(ev('KeyW'), true)).toBe(false)
    for (const m of ['ctrlKey', 'metaKey', 'altKey']) expect(k.down(ev('KeyS', 's', { [m]: true }))).toBe(false)
    expect(k.active).toBe(false)
    k.down(ev('KeyA'))
    // (Ctrl pressed before letting go of A: A must not stick)
    k.up(ev('KeyA', 'a', { ctrlKey: true }))
    expect(k.active).toBe(false)
    expect(forCamera(ev('KeyF', 'f', { ctrlKey: true }))).toBe(false)
    expect(forCamera(ev('KeyC', 'c', { metaKey: true }))).toBe(false)
  })
})

describe('the movement', () => {
  // theta 0: the camera south of the target (+z), looking north (-z)
  test('W goes away from the camera, S towards it, D to the right, A to the left', () => {
    const o = { theta: 0, dist: 100, dt: .1 }
    const v = SPEED * 100 * .1
    const w = keyMove(held('fwd'), o); close(w.dx, 0); close(w.dz, -v)
    const s = keyMove(held('back'), o); close(s.dz, v)
    const d = keyMove(held('right'), o); close(d.dx, v); close(d.dz, 0)
    const a = keyMove(held('left'), o); close(a.dx, -v)
    // the camera turned to look east (it stands west of the target): forward is +x, right is +z
    const e = keyMove(held('fwd', 'right'), { ...o, theta: -Math.PI / 2 })
    close(e.dx, v / Math.SQRT2); close(e.dz, v / Math.SQRT2)
  })
  test('diagonals no faster than straight; opposite keys cancel; faster zoomed out and with Shift', () => {
    const o = { theta: .7, dist: 80, dt: .05 }
    const len = m => Math.hypot(m.dx, m.dz)
    close(len(keyMove(held('fwd', 'left'), o)), len(keyMove(held('fwd'), o)))
    expect(len(keyMove(held('fwd', 'back'), o))).toBe(0)
    close(len(keyMove(held('fwd'), { ...o, dist: 160 })), 2 * len(keyMove(held('fwd'), o)))
    close(len(keyMove(held('fwd'), { ...o, fast: true })), FAST * len(keyMove(held('fwd'), o)))
    close(keyMove(held('turnL'), o).dTheta, -TURN * .05)
    close(keyMove(held('turnR'), o).dTheta, TURN * .05)
  })
})

describe('a frame of it on the camera', () => {
  const cam = () => ({ camera: { x: 10, y: 50, z: 70 }, target: { x: 10, y: 0, z: 0 } })
  test('the camera and the point it looks at move together: same angle, same distance', () => {
    const k = createKeys(), { camera, target } = cam()
    k.down(ev('KeyW', ','))
    expect(keyStep(k, camera, target, .1)).toBe(true)
    expect(target.z).toBeLessThan(0); close(target.x, 10)
    close(camera.z - target.z, 70); close(camera.y - target.y, 50); close(camera.x - target.x, 0)
  })
  test('turning keeps the target and the distance, and goes round it', () => {
    const k = createKeys(), { camera, target } = cam()
    k.down(ev('KeyE'))
    const before = Math.hypot(camera.x - target.x, camera.z - target.z)
    keyStep(k, camera, target, .2)
    close(target.x, 10); close(target.z, 0)
    close(Math.hypot(camera.x - target.x, camera.z - target.z), before)
    // (E takes the camera round to the right, so the map spins anticlockwise on the screen; Q the other way)
    expect(camera.x - target.x).toBeGreaterThan(1)
    close(camera.y, 50)
    k.up(ev('KeyE')); k.down(ev('KeyQ'))
    keyStep(k, camera, target, .4)
    expect(camera.x - target.x).toBeLessThan(-1)
  })
  test('kept inside the bounds: at the edge it stops, the camera with it', () => {
    const k = createKeys(), { camera, target } = cam(), b = { x0: -100, x1: 100, z0: -5, z1: 100 }
    k.down(ev('KeyW'))
    for (let i = 0; i < 50; i++) keyStep(k, camera, target, .1, b)
    close(target.z, -5); close(camera.z - target.z, 70)
    expect(keyStep(k, camera, target, .1, b)).toBe(false)
  })
  test('R rises straight up and F sinks straight down: camera x and z stay, and the view angle stays', () => {
    for (const [code, sign] of [['KeyR', 1], ['KeyF', -1]]) {
      const k = createKeys(), { camera, target } = cam()
      k.down(ev(code))
      expect(keyStep(k, camera, target, .5)).toBe(true)
      const s = Math.exp(sign * CLIMB * .5)
      close(camera.x, 10); close(camera.y, 50 * s); close(camera.z, 70)
      close(target.x, 10); close(target.y, 0); close(target.z, 70 - 70 * s)
      // same view angle: (camera - target) scaled by s
      close((camera.y - target.y) / (camera.z - target.z), 50 / 70)
    }
    const k = createKeys(); k.down(ev('KeyR')); k.down(ev('KeyF'))
    expect(keyMove(k.held, { theta: 0, dist: 100, dt: .1 }).zoom).toBe(1)
  })
  test('rising and sinking stop at the zoom limits', () => {
    const range = { min: 40, max: 120 }
    for (const [code, to] of [['KeyR', 120], ['KeyF', 40]]) {
      const k = createKeys(), { camera, target } = cam()
      k.down(ev(code))
      for (let i = 0; i < 60; i++) keyStep(k, camera, target, .1, null, range)
      close(Math.hypot(camera.x - target.x, camera.y - target.y, camera.z - target.z), to)
      // (at the limit, another frame changes nothing)
      expect(keyStep(k, camera, target, .1, null, range)).toBe(false)
    }
  })
  test('nothing held: nothing moves', () => {
    const { camera, target } = cam()
    expect(keyStep(createKeys(), camera, target, .1)).toBe(false)
    expect(camera).toEqual({ x: 10, y: 50, z: 70 })
  })
})
