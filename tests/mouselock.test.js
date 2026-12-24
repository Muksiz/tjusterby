// The mouse captured in every first-person view (issue #419, world/mouselock.js): asked for when a view wants it, taken
// on the first click if the browser refused, kept until Esc or the view lets it go; the Esc that freed it is not taken
// for a second one; never asked for without a mouse.
import { describe, expect, test } from 'bun:test'
import { createMouseLock } from '../src/world/mouselock.js'

// a canvas and its document: the lock granted (or refused) at once, as a browser does a moment later
function rig({ refuse = false, fine = true } = {}) {
  const doc = new EventTarget(), el = new EventTarget()
  let t = 0
  const asked = [], logged = [], changes = []
  doc.pointerLockElement = null
  const change = to => { doc.pointerLockElement = to; doc.dispatchEvent(new Event('pointerlockchange')) }
  el.requestPointerLock = () => {
    asked.push(t)
    if (refuse) return Promise.reject(new Error('refused'))
    change(el)
    return Promise.resolve()
  }
  doc.exitPointerLock = () => change(null)
  const lock = createMouseLock(el, { doc, fine: () => fine, now: () => t, clock: () => t, log: e => logged.push(e.message), onChange: s => changes.push(s) })
  const press = (pointerType = 'mouse') => { const e = new Event('pointerdown'); e.pointerType = pointerType; el.dispatchEvent(e) }
  // (the player's Esc: the browser lets the lock go itself)
  const esc = () => change(null)
  const key = (type, k = 'Escape') => { const e = new Event(type); e.key = k; doc.dispatchEvent(e) }
  return { lock, el, doc, asked, logged, changes, press, esc, key, at: v => { t = v } }
}

describe('the mouse captured in first person (mouselock.js)', () => {
  test('asked for as soon as a view wants it, and let go when none does', () => {
    const r = rig()
    expect(r.lock.locked).toBe(false)
    r.lock.want(true)
    expect(r.asked).toHaveLength(1)
    expect(r.lock.locked).toBe(true)
    expect(r.changes.at(-1)).toEqual({ wanted: true, locked: true })
    // (wanted again by the next view: no second request while it is held)
    r.lock.want(true)
    expect(r.asked).toHaveLength(1)
    r.lock.want(false)
    expect(r.lock.locked).toBe(false)
    expect(r.changes.at(-1)).toEqual({ wanted: false, locked: false })
  })

  test('kept across clicks: a press does not let it go, nor take it again', () => {
    const r = rig()
    r.lock.want(true)
    r.press(); r.press()
    expect(r.asked).toHaveLength(1)
    expect(r.lock.locked).toBe(true)
  })

  test('refused without a click: logged, and the first click on the canvas takes it', async () => {
    const r = rig({ refuse: true })
    r.lock.want(true)
    await Promise.resolve()
    expect(r.lock.locked).toBe(false)
    expect(r.logged).toEqual(['refused'])
    expect(r.lock.wanted).toBe(true)
    r.press()
    expect(r.asked).toHaveLength(2)
  })

  test('a click takes it only while a view wants it, and only with a mouse', () => {
    const r = rig()
    r.press()
    expect(r.asked).toHaveLength(0)
    r.lock.want(true)
    r.esc()
    r.press('touch')
    expect(r.asked).toHaveLength(1)
    r.press('mouse')
    expect(r.asked).toHaveLength(2)
    expect(r.lock.locked).toBe(true)
  })

  test('Esc frees it and stays wanted; that Esc is not a second one, the next is', () => {
    const r = rig()
    r.at(1000)
    r.lock.want(true)
    // (held: an Esc the browser hands on now is the one that frees it)
    expect(r.lock.escaping).toBe(true)
    r.esc()
    expect(r.lock.locked).toBe(false)
    expect(r.lock.wanted).toBe(true)
    expect(r.changes.at(-1)).toEqual({ wanted: true, locked: false })
    r.at(1100)
    expect(r.lock.escaping).toBe(true)
    r.at(1500)
    expect(r.lock.escaping).toBe(false)
  })

  test('let go by the game, not by Esc: the next Esc goes back at once', () => {
    const r = rig()
    r.at(1000)
    r.lock.want(true)
    r.lock.want(false)
    expect(r.lock.escaping).toBe(false)
  })

  test('wanted while Esc is down (it closed a menu): asked for only once the key is up', () => {
    const r = rig()
    r.key('keydown')
    r.lock.want(true)
    r.key('keydown')
    expect(r.asked).toHaveLength(0)
    expect(r.lock.wanted).toBe(true)
    r.key('keyup')
    expect(r.asked).toHaveLength(1)
    expect(r.lock.locked).toBe(true)
  })

  test('Esc held and the wish gone again: nothing asked for; a click does not wait for the key', () => {
    const r = rig()
    r.key('keydown')
    r.lock.want(true); r.lock.want(false)
    r.key('keyup')
    expect(r.asked).toHaveLength(0)
    r.key('keydown')
    r.lock.want(true)
    r.press()
    expect(r.lock.locked).toBe(true)
  })

  test('Esc went down in the page round the frame: the mouse waits until it is up, here or there', () => {
    for (const up of [r => r.key('keyup'), r => r.lock.escUp()]) {
      const r = rig()
      r.at(1000); r.lock.escHeld(990)
      r.lock.want(true)
      expect(r.asked).toHaveLength(0)
      up(r)
      expect(r.lock.locked).toBe(true)
    }
  })

  test('that Esc already up here when the page tells of it: the mouse taken at once', () => {
    const r = rig()
    r.at(1000); r.key('keyup')
    r.at(1010); r.lock.escHeld(950)
    r.lock.want(true)
    expect(r.lock.locked).toBe(true)
  })

  test('granted after the view stopped wanting it: let go at once, not taken for an Esc', () => {
    const r = rig()
    r.doc.pointerLockElement = r.el
    r.doc.dispatchEvent(new Event('pointerlockchange'))
    expect(r.lock.locked).toBe(false)
    expect(r.lock.escaping).toBe(false)
  })

  test('never asked for without a mouse (a touch screen drags instead)', () => {
    const r = rig({ fine: false })
    r.lock.want(true)
    r.press('mouse')
    expect(r.asked).toHaveLength(0)
    expect(r.lock.locked).toBe(false)
  })

  test('no pointer lock in this browser: nothing breaks', () => {
    const doc = new EventTarget(), el = new EventTarget()
    const lock = createMouseLock(el, { doc, fine: () => true })
    expect(() => lock.want(true)).not.toThrow()
    expect(lock.locked).toBe(false)
    expect(() => lock.want(false)).not.toThrow()
  })
})
