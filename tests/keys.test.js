// Headless tests for moving the camera from the keyboard (src/world/keys.js, issue #159).
import { describe, expect, test } from 'bun:test'
import { createKeys, keyMove, keyStep, forCamera, SPEED, FAST, TURN } from '../src/world/keys.js'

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
  test('let go, the key stops; Shift is fast; the window losing focus lets go of everything', () => {
    const k = createKeys()
    k.down(ev('KeyW', 'w', { shiftKey: true }))
    expect(k.fast).toBe(true); expect(k.active).toBe(true)
    k.up(ev('KeyW', 'w'))
    expect(k.active).toBe(false); expect(k.fast).toBe(false)
    k.down(ev('KeyD')); k.down(ev('KeyQ'))
    k.clear()
    expect(k.active).toBe(false)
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
    expect(forCamera(ev('Space'))).toBe(false)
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
    close(keyMove(held('turnL'), o).dTheta, TURN * .05)
    close(keyMove(held('turnR'), o).dTheta, -TURN * .05)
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
    expect(Math.abs(camera.x - target.x)).toBeGreaterThan(1)
    close(camera.y, 50)
  })
  test('kept inside the bounds: at the edge it stops, the camera with it', () => {
    const k = createKeys(), { camera, target } = cam(), b = { x0: -100, x1: 100, z0: -5, z1: 100 }
    k.down(ev('KeyW'))
    for (let i = 0; i < 50; i++) keyStep(k, camera, target, .1, b)
    close(target.z, -5); close(camera.z - target.z, 70)
  })
  test('nothing held: nothing moves', () => {
    const { camera, target } = cam()
    expect(keyStep(createKeys(), camera, target, .1)).toBe(false)
    expect(camera).toEqual({ x: 10, y: 50, z: 70 })
  })
})
