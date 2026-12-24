// Headless tests for the loading screen state and map preview crop (src/tycoon/loader.js): run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'fs'
import { createLoadState, isMapLoading, previewCrop, previewFrame, paintPreview, PREVIEW_AT, snowifyPreview } from '../src/tycoon/loader.js'
import { KIND } from '../src/world/paint.js'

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
  const html = readFileSync(new URL('../map.html', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../src/tycoon/style.css', import.meta.url), 'utf8')

  test('progress starts at 0 before any script runs, and only the text shows it', () => {
    expect(html).toMatch(/id="loadbar"[^>]*aria-valuenow="0"/)
    expect(html).toContain('id="loadpct" aria-hidden="true">0 %</span>')
    expect(html + css).not.toContain('loadarc')
  })

  test('the loading compass needs no external assets or script to start turning', () => {
    const compass = html.slice(html.indexOf('<div class="compass"'), html.indexOf('<p class="loadline"'))
    expect(compass).toContain('class="globe"')
    expect(compass).toContain('class="needle"')
    expect(compass).not.toMatch(/<(img|script|image|canvas)\b/)
    for (const part of ['globe', 'gimbal.outer', 'gimbal.inner', 'dial', 'rose', 'needle']) {
      expect(compass).toContain(`class="${part.replace('.', ' ')}"`)
      expect(css).toMatch(new RegExp(`(^|\\n)\\.${part.replace('.', '\\.')}\\{[^}]*animation:`))
    }
  })

  test('the compass only animates what the compositor can move while the map blocks the main thread', () => {
    for (const name of ['spin', 'tumbleX', 'tumbleY', 'dialTurn', 'globeTurn', 'dot1', 'dot2', 'dot3']) {
      const frames = css.match(new RegExp(`@keyframes ${name}\\{((?:[^{}]*\\{[^}]*\\})+)\\}`))
      expect(frames).not.toBeNull()
      const props = [...frames[1].matchAll(/([a-z-]+):/g)].map(m => m[1])
      expect(props.filter(p => p !== 'transform' && p !== 'opacity')).toEqual([])
    }
  })

  test('every colouring the page can draw is complete and its letters and degrees show on the face', () => {
    const [, list, count] = html.match(/dataset\.compass = \[([^\]]+)\]\[Math\.floor\(Math\.random\(\) \* (\d+)\)\]/)
    const names = [...list.matchAll(/'(\w+)'/g)].map(m => m[1])
    expect(names).toHaveLength(+count)
    expect(html.indexOf('dataset.compass')).toBeLessThan(html.indexOf('<body>'))
    const colours = block => Object.fromEntries([...block.matchAll(/--(\w+):(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]))
    const base = colours(css.match(/\n\.loadstatus\{(--[^}]*)\}/)[1])
    const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0)
    const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
    for (const name of names) {
      const rule = css.match(new RegExp(`\\[data-compass=${name}\\] \\.loadstatus\\{([^}]*)\\}`))
      const c = name === 'silver' ? base : colours(rule[1])
      expect(Object.keys(c)).toEqual(Object.keys(base))
      for (const face of [c.sea, c.night]) {
        expect(contrast(c.paper, face)).toBeGreaterThan(4.5)
        expect(contrast(c.mark, face)).toBeGreaterThan(3)
      }
      expect(contrast(c.tick, c.case)).toBeGreaterThan(4.5)
      // the message and the percentage, on the dark themes' loading screens
      for (const map of ['#15382b', '#000000']) {
        expect(contrast(c.tick, map)).toBeGreaterThan(4.5)
        expect(contrast(c.lit, map)).toBeGreaterThan(4.5)
      }
    }
  })

  test('no rule sets transform together with translate, scale or rotate, which the minifier then drops', () => {
    const rules = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)]
    const both = rules.filter(([, , body]) => /(^|[;\s])(translate|scale|rotate):/.test(body) && /(^|[;\s])transform:/.test(body))
    expect(both.map(m => m[1].trim())).toEqual([])
  })

  test('only the loading message is set in capitals, never an error', () => {
    const caps = [...css.matchAll(/([^{}]*)\{[^{}]*text-transform:uppercase[^{}]*\}/g)].map(m => m[1]).filter(q => q.includes('.loadline'))
    expect(caps).toHaveLength(1)
    expect(caps[0]).toContain('.loader:not(.err) .loadline')
  })

  test('three dots follow the message, outside the text scripts replace and screen readers hear', () => {
    expect(html).toMatch(/<span id="loadmsg" role="status">Laddar karta<\/span><span class="dots" aria-hidden="true">(<i>\.<\/i>){3}<\/span>/)
    // each dot starts hidden and comes a quarter of the turn after the one before
    for (const n of [1, 2, 3]) expect(css).toContain(`@keyframes dot${n}{0%{opacity:0}${n * 25}%,100%{opacity:1}}`)
    expect(css).toMatch(/\.loader\.err \.dots[^{]*\{display:none\}/)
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

describe('the map painted behind the compass before the world is loaded', () => {
  const read = f => JSON.parse(readFileSync(new URL(`../public/map/main/${f}`, import.meta.url), 'utf8'))
  const { ground: G } = read('meta.json')
  test('is centred on Tjusterby, on the picture the map import wrote', () => {
    const tj = read('places.json').labels.find(l => l[0] === 'Tjusterby')
    expect(PREVIEW_AT).toEqual([tj[1], tj[2]])
    expect(G.file).toBe('ground.png')
    const f = previewFrame(G.w, G.h, 900, 900)
    expect(G.x0 + f.sx + f.sw / 2).toBeCloseTo(tj[1], 0)
  })
  test('the compass has no perspective, which in Firefox would put its animations on the busy main thread', () => {
    const css = readFileSync(new URL('../src/tycoon/style.css', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, '')
    expect(css).not.toMatch(/perspective\s*[:(]/)
  })
  test('fades in by keyframes from nothing, which play even when it is ready before the first frame', () => {
    const css = readFileSync(new URL('../src/tycoon/style.css', import.meta.url), 'utf8')
    expect(css).toMatch(/\.loader\.hasbg \.loadbg\{opacity:1;animation:loadbgfade [^}]*backwards/)
    expect(css).toContain('@keyframes loadbgfade{from{opacity:0}}')
  })
  test('fills any screen without stretching, on a canvas no bigger than it needs', () => {
    for (const [w, h] of [[2492, 1285], [1280, 720], [390, 844], [5000, 600], [320, 3000]]) {
      const f = previewFrame(G.w, G.h, w, h)
      expect(f.w).toBeLessThanOrEqual(1280); expect(f.h).toBeLessThanOrEqual(900)
      expect(Math.abs(f.w / f.h / (w / h) - 1)).toBeLessThan(.01)
      expect(f.sw / f.w).toBeCloseTo(f.sh / f.h, 3)
      expect(f.sx).toBeGreaterThanOrEqual(0); expect(f.sx + f.sw).toBeLessThanOrEqual(G.w + .001)
      expect(f.sy).toBeGreaterThanOrEqual(0); expect(f.sy + f.sh).toBeLessThanOrEqual(G.h + .001)
    }
  })
  test('in the map\'s own colours: forest green, sea blue, and white in winter', () => {
    const f = { w: 40, h: 10, sx: 100, sy: 50, sw: 80, sh: 20 }
    const paint = winter => {
      const d = new Uint8ClampedArray(f.w * f.h * 4)
      for (let k = 0; k < f.w * f.h; k++) { d[k * 4] = k % f.w < 20 ? KIND.forest : KIND.sea; d[k * 4 + 3] = 255 }
      paintPreview(d, f, winter)
      const at = i => d.slice((5 * f.w + i) * 4, (5 * f.w + i) * 4 + 4)
      return { forest: at(5), sea: at(34) }
    }
    const s = paint(false), w = paint(true)
    expect(s.forest[1]).toBeGreaterThan(s.forest[2] + 30); expect(s.sea[2]).toBeGreaterThan(s.sea[0] + 40)
    expect(s.forest[3]).toBe(255)
    expect(w.forest[0]).toBeGreaterThan(s.forest[0] + 50)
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
