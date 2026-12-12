// Headless tests for the loading screen state and map preview crop (src/loader.js): run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'fs'
import { createLoadState, isMapLoading, previewCrop, snowifyPreview } from '../src/loader.js'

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

    const fresh = ld.reset('Återställer vägarna…')
    expect(fresh).toEqual({ progress: 0, pct: 0, message: 'Återställer vägarna…', done: false, error: false })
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

  test('the compass starts empty before the stylesheet and progress updates arrive', () => {
    expect(html).toMatch(/id="loadbar"[^>]*aria-valuenow="0"/)
    expect(html).toMatch(/<circle class="loadarc"[^>]*pathLength="1"[^>]*stroke-dashoffset="1"/)
  })

  test('the loading compass needs no external assets or script to start turning', () => {
    const compass = html.slice(html.indexOf('<div class="compass"'), html.indexOf('<p id="loadmsg"'))
    expect(compass).toContain('class="globe"')
    expect(compass).toContain('class="needle"')
    expect(compass).not.toMatch(/<(img|script|image|canvas)\b/)
    for (const part of ['globe', 'dial', 'needle']) {
      expect(css).toMatch(new RegExp(`\\.${part}\\{[^}]*animation:`))
    }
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

describe('map preview crop', () => {
  test('preserves viewport aspect ratio and stays inside source bounds', () => {
    const c = previewCrop(2000, 1000, 1280, 720, [.5, .5], 1.5)
    expect(c.sw / c.sh).toBeCloseTo(1280 / 720, 4)
    expect(c.sx).toBeGreaterThanOrEqual(0)
    expect(c.sy).toBeGreaterThanOrEqual(0)
    expect(c.sx + c.sw).toBeLessThanOrEqual(2000.001)
    expect(c.sy + c.sh).toBeLessThanOrEqual(1000.001)
  })

  test('clamps focus near edges without overflowing the source canvas', () => {
    const topLeft = previewCrop(1600, 1200, 800, 600, [0, 0], 1.6)
    expect(topLeft.sx).toBe(0)
    expect(topLeft.sy).toBe(0)

    const botRight = previewCrop(1600, 1200, 800, 600, [1, 1], 1.6)
    expect(botRight.sx + botRight.sw).toBeCloseTo(1600, 4)
    expect(botRight.sy + botRight.sh).toBeCloseTo(1200, 4)
  })

  test('handles portrait viewports cleanly', () => {
    const c = previewCrop(2000, 1500, 400, 800, [.4, .6], 1.4)
    expect(c.sw / c.sh).toBeCloseTo(400 / 800, 4)
    expect(c.sx).toBeGreaterThanOrEqual(0)
    expect(c.sy).toBeGreaterThanOrEqual(0)
    expect(c.sx + c.sw).toBeLessThanOrEqual(2000.001)
    expect(c.sy + c.sh).toBeLessThanOrEqual(1500.001)
  })
})

describe('winter map preview tint', () => {
  test('turns green land snowy while keeping water icy blue and preserving alpha', () => {
    // pixel 0: meadow green (90, 140, 70); pixel 1: deep sea blue (35, 95, 130)
    const buf = new Uint8ClampedArray([90, 140, 70, 255, 35, 95, 130, 255])
    snowifyPreview(buf)
    // land becomes bright cool snow-white
    expect(buf[0]).toBeGreaterThan(165)
    expect(buf[1]).toBeGreaterThan(175)
    expect(buf[2]).toBeGreaterThan(175)
    expect(buf[3]).toBe(255)
    // water becomes lighter icy blue (blue still leads red)
    expect(buf[4]).toBeGreaterThan(100)
    expect(buf[6]).toBeGreaterThan(buf[4] + 30)
    expect(buf[7]).toBe(255)
  })
})
