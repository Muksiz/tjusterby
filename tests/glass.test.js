// Headless tests for the glass in src/style.css (#101): run with `bun test`.
// The ledger and the boxes over the map are see-through, so what their text stands on depends on the map behind them.
// These read every theme's colours from the stylesheet itself and check that text keeps WCAG AA contrast (4.5:1) over the
// worst map that can lie behind the glass: snow-white in winter and black at night (OLED's table), and the map's vivid
// colours, each first toned by the theme's --bd backdrop filter, as the browser does, then under the glass's tint.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'fs'

const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, '')

// the declarations of the first top-level rule with exactly this selector
function rule(sel) {
  const i = css.search(new RegExp(`(^|[}\\n])\\s*${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{`))
  if (i < 0) throw new Error(`no rule for ${sel}`)
  const open = css.indexOf('{', i), close = css.indexOf('}', open)
  return css.slice(open + 1, close)
}
const varsOf = sel => Object.fromEntries([...rule(sel).matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)].map(m => [m[1], m[2].trim()]))

// a theme's variables as an element in it sees them: the root's, then the theme's, then (in GEM) body.gem's
const THEMES = {
  green: [':root'],
  light: [':root', 'html[data-theme=light]'],
  oled: [':root', 'html[data-theme=oled]'],
  'green gem': [':root', 'body.gem'],
  'light gem': [':root', 'html[data-theme=light]', 'body.gem', '[data-theme=light] body.gem'],
  'oled gem': [':root', 'html[data-theme=oled]', 'body.gem', '[data-theme=oled] body.gem'],
}
const themeVars = name => Object.assign({}, ...THEMES[name].map(varsOf))
function resolve(v, value, depth = 0) {
  if (depth > 8) throw new Error('var loop')
  return value.replace(/var\((--[\w-]+)\)/g, (_, n) => {
    if (!(n in v)) throw new Error(`undefined ${n}`)
    return resolve(v, v[n], depth + 1)
  })
}

// '#rgb', '#rrggbb', 'rgb(r g b / a)', 'rgba(r, g, b, a)' -> [r, g, b, a] (0-255, alpha 0-1)
function color(s) {
  s = s.trim()
  let m = /^#([0-9a-f]{3})$/i.exec(s)
  if (m) return [...m[1]].map(c => parseInt(c + c, 16)).concat(1)
  m = /^#([0-9a-f]{6})$/i.exec(s)
  if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)).concat(1)
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[/,]\s*([\d.]+))?\s*\)$/.exec(s)
  if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]]
  throw new Error(`not a colour: ${s}`)
}
const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 }
const lum = ([r, g, b]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b)
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
const over = (top, bottom) => [0, 1, 2].map(i => top[i] * top[3] + bottom[i] * (1 - top[3]))
// the backdrop filter's tone: contrast() then brightness(), per channel, clipped as the browser does
function tone(bd) {
  const con = +(/contrast\(([\d.]+)\)/.exec(bd)?.[1] ?? 1), bri = +(/brightness\(([\d.]+)\)/.exec(bd)?.[1] ?? 1)
  return c => c.map(x => Math.max(0, Math.min(255, ((x / 255 - .5) * con + .5) * bri * 255)))
}
// what can lie behind the glass: snow, night, sea, fields, and the vivid colours of vehicles, roofs and beacons
const BACKDROPS = ['#ffffff', '#000000', '#e8eef0', '#9cc97c', '#3c7d4f', '#1d4d6a', '#ffe14a', '#ff3030', '#3060ff', '#e4b45c']
  .map(c => color(c).slice(0, 3))

const AA = 4.5
// fails naming the text and the glass, so a tint retuned too thin says what it broke
const readable = (v, text, layers) => {
  const c = worst(v, text, layers)
  expect(`${text} on ${layers.join(' + ')}: ${c >= AA ? 'ok' : c.toFixed(2)}`).toBe(`${text} on ${layers.join(' + ')}: ok`)
}
// the worst contrast of `text` on `layers` of glass (bottom first) over every backdrop
function worst(v, text, layers) {
  const t = tone(resolve(v, v['--bd'])), fg = color(resolve(v, v[text]))
  let min = Infinity
  for (const b of BACKDROPS) {
    let bg = t(b)
    for (const l of layers) bg = over(color(resolve(v, v[l])), bg)
    min = Math.min(min, contrast(fg, bg))
  }
  return min
}

describe('glass text stays readable over any map', () => {
  for (const theme of Object.keys(THEMES)) {
    const v = themeVars(theme)
    test(`${theme}: the ledger's text on its frost`, () => {
      for (const text of ['--text', '--strong', '--mut', '--gold']) readable(v, text, ['--frost'])
    })
    test(`${theme}: the ledger's text on a lit control (a shop row, hovered)`, () => {
      for (const text of ['--text', '--mut']) readable(v, text, ['--frost', '--ctl-a'])
    })
    test(`${theme}: the boxes over the map`, () => {
      for (const text of ['--text', '--gtext', '--tooltext']) {
        for (const glass of ['--glass', '--glass-hi', '--glass-solid']) readable(v, text, [glass])
      }
    })
  }
})

describe('text on the accent buttons stays readable', () => {
  // an accent button is the accent under a white sheen at its top (--acc-sheen) and, in Norrsken, a violet tint at its left
  // (--acc-tint): its text must read where both are strongest, and on the hovered colour too
  for (const theme of Object.keys(THEMES)) test(theme, () => {
    const v = themeVars(theme), ink = color(resolve(v, v['--acc-ink']))
    const sheen = +resolve(v, v['--acc-sheen']), tintS = resolve(v, v['--acc-tint'])
    const tint = tintS === 'transparent' ? [0, 0, 0, 0] : color(tintS)
    for (const fill of ['--acc', '--acc-hi']) {
      const base = color(resolve(v, v[fill])).slice(0, 3)
      for (const bg of [base, over(tint, base), over([255, 255, 255, sheen], over(tint, base))]) {
        const c = contrast(ink, bg)
        expect(`${fill}: ${c >= AA ? 'ok' : c.toFixed(2)}`).toBe(`${fill}: ok`)
      }
    }
  })

  test('each theme has an accent of its own, and none of them is the envelopes\' manila', () => {
    const acc = ['green', 'light', 'oled'].map(t => resolve(themeVars(t), themeVars(t)['--acc']).toLowerCase())
    expect(new Set(acc).size).toBe(3)
    for (const a of acc) expect(a).not.toBe('#e4b45c')
  })

  test('the controls take the accent; only the envelopes are manila', () => {
    // each control's rule, and what it must not use
    const GOLD = /var\(--env\)|var\(--gold-glass|#e4b45c|228,\s*180,\s*92/
    for (const sel of ['.act{', '.act:hover{', '.btn{', '.segs label:has(input:checked){', '.sl input{', '.roadbox button[aria-pressed=true]{',
      '.tool.on{', '.loadring .lfill{', '.gods .gbar.offer i{', '.th:has(input:checked){', '.gs.end{', '.gs.q{']) {
      const i = css.indexOf(sel)
      expect([sel, i >= 0]).toEqual([sel, true])
      const body = css.slice(i, css.indexOf('}', i))
      expect([sel, GOLD.test(body)]).toEqual([sel, false])
    }
    const kb = css.slice(css.indexOf('.kbtn{'), css.indexOf('}', css.indexOf('.kbtn{')))
    expect(kb).toContain('var(--gold-glass)')
  })

  test('an action card that can\'t be used is unlit glass with muted text, not a faded accent', () => {
    // --mut on --frost + --ctl-a is checked for contrast above; a faded accent (opacity) is not, and washed out in Dimma
    const sel = '.act:disabled{', i = css.indexOf(sel)
    expect(i).toBeGreaterThan(-1)
    const body = css.slice(i, css.indexOf('}', i))
    expect(body).toContain('opacity:1')
    expect(body).toContain('var(--ctl-a)')
    expect(body).toContain('color:var(--mut)')
  })
})

describe('the glass is defined for every theme', () => {
  const NEED = ['--frost', '--glass', '--glass-hi', '--glass-solid', '--bd', '--blur', '--blur-o', '--sat', '--rim', '--edge', '--shade', '--ctl-a', '--ctl-b', '--ctl-rim', '--panel',
    '--acc', '--acc-hi', '--acc-ink', '--acc-soft', '--acc-sheen', '--acc-tint', '--acc-shadow']
  for (const theme of Object.keys(THEMES)) test(theme, () => {
    const v = themeVars(theme)
    for (const n of NEED) expect([n, n in v]).toEqual([n, true])
  })

  test('it is glass: the tints let the map through', () => {
    for (const theme of Object.keys(THEMES)) {
      const v = themeVars(theme)
      for (const n of ['--frost', '--glass']) expect(color(resolve(v, v[n]))[3]).toBeLessThan(.85)
    }
  })

  test('the surfaces that blur are the ledger, the settings and the boxes over the map, and the fallbacks turn them all off', () => {
    const blurred = new Set([...css.matchAll(/([^{}]+)\{[^}]*(?<!-webkit-)backdrop-filter:blur\(var\(--blur/g)].flatMap(m => m[1].split(',').map(s => s.trim())))
    for (const sel of ['.panel', '.sheet', '.tools', '.dbg', '.follow', '.travel', '.hint', '.roadbox', '.tip3']) expect([sel, blurred.has(sel)]).toEqual([sel, true])
    const reduced = /@media\(prefers-reduced-transparency:reduce\)\{([^]*?)\n\}/.exec(css)?.[1] ?? ''
    for (const sel of blurred) expect([sel, reduced.includes(sel)]).toEqual([sel, true])
    // and they come after everything, so they win
    expect(css.lastIndexOf('prefers-reduced-transparency')).toBeGreaterThan(css.lastIndexOf('.roadbox .go:disabled'))
  })
})
