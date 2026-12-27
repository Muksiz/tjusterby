// Whether the player looks at the game (src/story/focus.js): not in another window or tab, but still in the map's frame,
// and told once at each change; and the marker on the Tycoon map, a dot without words (src/world/youmark.js)
import { describe, expect, test } from 'bun:test'
import { createFocus } from '../src/story/focus.js'
import { createYouMark } from '../src/world/youmark.js'

function rig(focused = true) {
  const page = new EventTarget(), doc = new EventTarget(), told = []
  let poll = null, soon = []
  Object.assign(doc, { hidden: false, focused, hasFocus: () => doc.focused })
  Object.assign(page, { document: doc, setTimeout: f => soon.push(f), setInterval: f => { poll = f } })
  const F = createFocus(page); F.on(away => told.push(away))
  return { F, doc, told, fire: type => page.dispatchEvent(new Event(type)), later: () => { for (const f of soon.splice(0)) f() }, poll: () => poll(), show(on) { doc.hidden = !on; doc.dispatchEvent(new Event('visibilitychange')) } }
}

describe('whether the player looks at the game', () => {
  test('another window: away, and back, each told once', () => {
    const r = rig()
    r.doc.focused = false; r.fire('blur'); r.later(); r.poll(); r.poll()
    expect([r.F.away, r.F.times, r.told]).toEqual([true, 1, [true]])
    r.doc.focused = true; r.fire('focus'); r.poll()
    expect([r.F.away, r.F.times, r.told]).toEqual([false, 1, [true, false]])
  })
  test('whoever has stopped listening is told no more', () => {
    const r = rig(), heard = [], off = r.F.on(away => heard.push(away))
    r.show(false); off(); r.show(true)
    expect(heard).toEqual([true]); expect(r.told).toEqual([true, false])
  })
  test('another tab, at once', () => {
    const r = rig()
    r.show(false); expect(r.told).toEqual([true])
    r.show(true); expect(r.told).toEqual([true, false])
  })
  test('the keyboard going into the map\'s frame is not leaving', () => {
    const r = rig()
    // (nobody has it while the blur is told)
    r.doc.focused = false; r.fire('blur'); r.doc.focused = true; r.later(); r.poll()
    expect(r.told).toEqual([])
  })
  test('the window left from inside the frame, which this page hears nothing of', () => {
    const r = rig()
    r.doc.focused = false; r.poll()
    expect(r.told).toEqual([true])
  })
  test('opened in the background it starts away', () => { expect(rig(false).F.away).toBe(true) })
})

test('the marker on the map is a dot without words, that says what it is to a screen reader', () => {
  const was = globalThis.document, el = new EventTarget(), attrs = {}
  Object.assign(el, { dataset: {}, setAttribute: (k, v) => { attrs[k] = v }, blur() {} })
  let pressed = 0
  globalThis.document = { createElement: () => el }
  try { createYouMark({ append() {} }, () => pressed++) } finally { globalThis.document = was }
  expect(el.innerHTML.replace(/<[^>]*>/g, '')).toBe('')
  expect(attrs['aria-label']).toContain('Du är här')
  el.dispatchEvent(new Event('click')); expect(pressed).toBe(1)
})
