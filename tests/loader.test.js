// Headless tests for the loading screen's state and markup (src/loader.js): run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'fs'
import { createLoadState, isMapLoading } from '../src/loader.js'

describe('loading screen state', () => {
  test('starts at 0% and updates monotonically, clamped to [0, 1]', () => {
    const ld = createLoadState()
    expect(ld.snapshot()).toEqual({ progress: 0, pct: 0, message: 'Laddar karta', done: false, error: false })

    const a = ld.update('Läser kartan…', .25)
    expect(a.pct).toBe(25)
    expect(a.message).toBe('Läser kartan…')

    // smaller progress must not move the bar backward
    const b = ld.update('Målar marken…', .1)
    expect(b.progress).toBe(.25)
    expect(b.message).toBe('Målar marken…')

    const c = ld.update('Klar…', 1.4)
    expect(c.progress).toBe(1)
    expect(c.pct).toBe(100)
  })

  test('update without a percentage nudges progress forward without hitting 100%', () => {
    const ld = createLoadState()
    let prev = 0
    for (let i = 0; i < 10; i++) {
      const s = ld.update(`Steg ${i}`)
      expect(s.progress).toBeGreaterThanOrEqual(prev)
      expect(s.progress).toBeLessThanOrEqual(.92)
      prev = s.progress
    }
    expect(prev).toBe(.92)
  })

  test('finish, fail and reset behave cleanly', () => {
    const ld = createLoadState()
    const done = ld.finish()
    expect(done.done).toBe(true)
    expect(done.pct).toBe(100)

    const err = ld.fail('Kunde inte starta')
    expect(err.error).toBe(true)
    expect(err.message).toBe('Kunde inte starta')

    const fresh = ld.reset('Återställer vägarna')
    expect(fresh).toEqual({ progress: 0, pct: 0, message: 'Återställer vägarna', done: false, error: false })
  })

  test('isMapLoading is true while loading or after reset, false on finish or WebGL error', () => {
    const ld = createLoadState()
    expect(isMapLoading(ld.snapshot())).toBe(true)
    expect(isMapLoading(ld.update('Läser kartan…', .48))).toBe(true)
    expect(isMapLoading(ld.finish())).toBe(false)
    expect(isMapLoading(ld.reset())).toBe(true)
    expect(isMapLoading(ld.fail('3D-kartan kunde inte startas'))).toBe(false)
  })
})

describe('loading screen layout', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')

  test('progress starts at 0 before any script runs', () => {
    expect(html).toMatch(/id="loadbar"[^>]*aria-valuenow="0"/)
    expect(html).toContain('id="loadpct" aria-hidden="true">0 %</span>')
    expect(css).toMatch(/\.loadtrack i\{[^}]*transform:scaleX\(0\)/)
  })

  test('no rule sets transform together with translate, scale or rotate, which the minifier then drops', () => {
    const rules = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)]
    const both = rules.filter(([, , body]) => /(^|[;\s])(translate|scale|rotate):/.test(body) && /(^|[;\s])transform:/.test(body))
    expect(both.map(m => m[1].trim())).toEqual([])
  })

  test('three dots follow the message, outside the text scripts replace and screen readers hear', () => {
    expect(html).toMatch(/<span id="loadmsg" role="status">Laddar karta<\/span><span class="dots" aria-hidden="true">(<i>\.<\/i>){3}<\/span>/)
    // each dot starts hidden and comes a quarter of the turn after the one before
    for (const n of [1, 2, 3]) expect(css).toContain(`@keyframes dot${n}{0%{opacity:0}${n * 25}%,100%{opacity:1}}`)
    expect(css).toMatch(/\.loader\.err :is\([^)]*\.entry\b[^)]*\.dots\)\{display:none\}/)
  })

  test('initial markup starts in the loading state so the panel never flashes before JS runs', () => {
    expect(html).toMatch(/<main\s+class="[^"]*\bgame\b[^"]*\bloading\b[^"]*">/)
  })

  test('stylesheet hides .panel and .showp under .game.loading after the mobile media query without display:none', () => {
    const mobileIdx = css.indexOf('@media(max-width:820px)')
    const loadingRule = css.match(/\.game\.loading\s+\.panel\s*,\s*\.game\.loading\s+\.showp\s*\{([^}]+)\}/)
    expect(loadingRule).not.toBeNull()
    expect(loadingRule.index).toBeGreaterThan(mobileIdx)
    const body = loadingRule[1]
    expect(body).toContain('visibility:hidden')
    expect(body).toContain('opacity:0')
    expect(body).toContain('pointer-events:none')
    expect(body).not.toContain('display:none')
  })
})
