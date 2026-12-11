// Headless tests for the loading screen state (src/loader.js): run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { createLoadState, LOAD_TIPS, PIN_AT } from '../src/loader.js'

describe('loading screen state', () => {
  test('starts at 0% with all pins off and a deterministic tip', () => {
    const s = createLoadState(() => 0).snapshot()
    expect(s.progress).toBe(0)
    expect(s.pct).toBe(0)
    expect(s.done).toBe(false)
    expect(s.error).toBe(false)
    expect(s.tip).toBe(LOAD_TIPS[0])
    expect(s.pins).toEqual({ tjusterby: false, borga: false, skoldvik: false })
  })

  test('update advances monotonically, clamps to [0, 1] and lights pins at thresholds', () => {
    const ld = createLoadState(() => 0)

    const a = ld.update('Läser kartan…', PIN_AT.tjusterby)
    expect(a.pct).toBe(Math.round(PIN_AT.tjusterby * 100))
    expect(a.message).toBe('Läser kartan…')
    expect(a.pins).toEqual({ tjusterby: true, borga: false, skoldvik: false })

    // smaller progress must not move the bar backward
    const b = ld.update('Målar marken…', .05)
    expect(b.progress).toBe(PIN_AT.tjusterby)
    expect(b.message).toBe('Målar marken…')

    const c = ld.update('Formar landskapet…', PIN_AT.borga)
    expect(c.pins).toEqual({ tjusterby: true, borga: true, skoldvik: false })

    const d = ld.update('Bygger platserna…', 1.4)
    expect(d.progress).toBe(1)
    expect(d.pct).toBe(100)
    expect(d.pins).toEqual({ tjusterby: true, borga: true, skoldvik: true })
  })

  test('update without a percentage nudges progress forward without hitting 100%', () => {
    const ld = createLoadState(() => 0)
    let prev = 0
    for (let i = 0; i < 10; i++) {
      const s = ld.update(`Steg ${i}`)
      expect(s.progress).toBeGreaterThanOrEqual(prev)
      expect(s.progress).toBeLessThanOrEqual(.92)
      prev = s.progress
    }
    expect(prev).toBe(.92)
  })

  test('finish, fail, nextTip and reset behave cleanly', () => {
    const ld = createLoadState(() => 0)
    expect(ld.nextTip().tip).toBe(LOAD_TIPS[1])
    for (let i = 0; i < LOAD_TIPS.length - 1; i++) ld.nextTip()
    expect(ld.snapshot().tip).toBe(LOAD_TIPS[0])

    const done = ld.finish()
    expect(done.done).toBe(true)
    expect(done.pct).toBe(100)
    expect(done.pins).toEqual({ tjusterby: true, borga: true, skoldvik: true })

    const err = ld.fail('Kunde inte starta')
    expect(err.error).toBe(true)
    expect(err.message).toBe('Kunde inte starta')

    const fresh = ld.reset('Återställer vägarna…')
    expect(fresh.progress).toBe(0)
    expect(fresh.done).toBe(false)
    expect(fresh.error).toBe(false)
    expect(fresh.message).toBe('Återställer vägarna…')
    expect(fresh.pins).toEqual({ tjusterby: false, borga: false, skoldvik: false })
  })
})
