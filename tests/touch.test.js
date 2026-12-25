// First person by touch (src/touch.js): which computers count as touched, what the stick presses, and that what the stick
// and the buttons hold down between them is pressed once and always let go. And what follows from it elsewhere:
// zoom.js, focus.js, and the car's box.
import { describe, expect, test } from 'bun:test'
import { EDGE, LOOK_GAIN, createHeld, isTouch, stickKeys } from '../src/touch.js'
import { createKeys } from '../src/world/keys.js'
import { SIDE, TALL, createZoom, upright } from '../src/world/zoom.js'
import { createFocus } from '../src/story/focus.js'
import { carKeys } from '../src/story/carbox.js'
import { CARS } from '../src/story/cars.js'

const page = (maxTouchPoints, coarse, userAgent) => ({ navigator: { maxTouchPoints, userAgent }, matchMedia: q => ({ matches: q === '(pointer: coarse)' ? coarse : q === '(any-pointer: fine)' }) })
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36', PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0'

describe('who plays by touch', () => {
  test('a phone, also one that says it has a mouse (a pen), and a tablet', () => {
    expect(isTouch(page(5, true, ANDROID))).toBe(true)
    expect(isTouch(page(5, false, ANDROID))).toBe(true)
    expect(isTouch(page(5, true, PC))).toBe(true)
  })
  test('not a computer, with a touch screen or without, nor where nothing is known', () => {
    expect(isTouch(page(10, false, PC))).toBe(false)
    expect(isTouch(page(0, false, PC))).toBe(false)
    expect(isTouch({})).toBe(false)
  })
})

describe('the stick', () => {
  const at = (deg, far = .7, steer) => stickKeys(Math.sin(deg * Math.PI / 180) * far * 50, -Math.cos(deg * Math.PI / 180) * far * 50, 50, steer).join('+')
  test('eight ways, and nothing in the middle', () => {
    expect([0, 45, 90, 135, 180, 225, 270, 315].map(d => at(d))).toEqual(['KeyW', 'KeyW+KeyD', 'KeyD', 'KeyS+KeyD', 'KeyS', 'KeyS+KeyA', 'KeyA', 'KeyW+KeyA'])
    expect(at(20)).toBe('KeyW'); expect(at(25)).toBe('KeyW+KeyD')
    expect(at(0, .2)).toBe(''); expect(stickKeys(0, 0, 50)).toEqual([])
  })
  test('at the edge, and past it, one runs', () => {
    expect(at(0, EDGE - .05)).toBe('KeyW')
    expect(at(0, 1)).toBe('KeyW+ShiftLeft'); expect(at(90, 4)).toBe('KeyD+ShiftLeft')
  })
  test('at the wheel it only steers: no pedal and no handbrake', () => {
    expect(at(90, 2, true)).toBe('KeyD'); expect(at(-60, 1, true)).toBe('KeyA'); expect(at(0, 2, true)).toBe('')
  })
})

describe('what is held', () => {
  function rig() {
    const keys = createKeys(), sent = []
    const held = createHeld((type, code, shiftKey) => {
      sent.push(`${type === 'keydown' ? '+' : '-'}${code}`)
      const e = { code, shiftKey }
      if (type === 'keyup') keys.up(e); else if (!keys.legs(e)) keys.down(e)
    })
    return { keys, sent, held }
  }
  test('each key pressed once, and let go of as the stick turns', () => {
    const { keys, sent, held } = rig()
    held.set('stick', ['KeyW']); held.set('stick', ['KeyW']); held.set('stick', ['KeyW', 'KeyD']); held.set('stick', ['KeyD'])
    expect(sent).toEqual(['+KeyW', '+KeyD', '-KeyW'])
    expect([...keys.held]).toEqual(['right'])
  })
  test('the game runs for as long as the stick is at its edge, whatever else is pressed', () => {
    const { keys, held } = rig()
    held.set('stick', ['KeyW', 'ShiftLeft']); held.set('Space', ['Space'])
    expect([keys.fast, keys.jump, keys.held.has('fwd')]).toEqual([true, true, true])
    held.set('Space')
    expect([keys.fast, keys.jump]).toEqual([true, false])
    held.set('stick', ['KeyW'])
    expect([keys.fast, keys.held.has('fwd')]).toEqual([false, true])
  })
  test('one key held by two is let go of by the last; and everything at once', () => {
    const { keys, sent, held } = rig()
    held.set('a', ['KeyW']); held.set('b', ['KeyW']); held.set('a')
    expect(sent).toEqual(['+KeyW'])
    held.set('c', ['ShiftLeft']); held.clear()
    expect([keys.active, keys.fast, held.down.size]).toEqual([false, false, 0])
  })
})

describe('what follows from it', () => {
  test('a finger turns the view further than the mouse', () => {
    const win = new EventTarget()
    expect(createZoom({ win, gain: () => LOOK_GAIN }).turn).toBe(LOOK_GAIN)
    expect(createZoom({ win }).turn).toBe(1)
  })
  test('held upright the view is wider, but no wider than it can be; lying down it is as it was', () => {
    const across = (fov, aspect) => Math.atan(Math.tan(fov * Math.PI / 360) * aspect) * 360 / Math.PI
    expect(upright(60, 16 / 9)).toBe(60); expect(upright(60, 1)).toBe(60)
    expect(across(upright(60, .7), .7)).toBeCloseTo(SIDE); expect(upright(60, .45)).toBe(TALL)
    expect(upright(90, .45)).toBe(90)
  })
  test('the game does not wait for the keyboard on a phone, only while it is hidden', () => {
    const doc = Object.assign(new EventTarget(), { hidden: false, hasFocus: () => false })
    const F = createFocus(Object.assign(new EventTarget(), { document: doc, setTimeout() {}, setInterval() {} }), () => true)
    expect(F.away).toBe(false)
    doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange'))
    expect(F.away).toBe(true)
  })
  test('the car\'s box names no key of a keyboard', () => {
    for (const kind of CARS) {
      const told = carKeys(kind, true).groups.flatMap(([, rows]) => rows.flatMap(([keys]) => keys))
      expect(told).toContain('Gas'); expect(told.filter(k => k.length < 2 || k === 'Shift' || k === 'Esc')).toEqual([])
      expect(carKeys(kind, true).title).toBe(carKeys(kind).title)
    }
  })
})
