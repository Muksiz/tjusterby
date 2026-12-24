// The pause menu's colour themes (src/placethemes.css): one for each of the story's places, readable, its settings told apart
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PLACES } from '../src/story/places.js'

const css = readFileSync(join(import.meta.dir, '../src/placethemes.css'), 'utf8')
const vars = body => Object.fromEntries([...body.matchAll(/--([\w]+):(#[0-9a-f]+)/g)].map(m => [m[1], m[2]]))
const themes = { home: vars(/#pause,\.hud,\.placehud,\.artcat\{(--text:[^}]*)\}/.exec(css)[1]) }
const own = {}
for (const [, id, body] of css.matchAll(/:is\(#pause,\.hud,\.placehud\)\[data-theme=(\w+)\]\{([^}]*)\}/g)) { own[id] = vars(body); themes[id] = { ...themes.home, ...own[id] } }

const rgb = c => { const h = c.length < 7 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) }
const light = c => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]))

describe('the pause menu\'s themes', () => {
  test('every place has one, with all the colours', () => {
    expect(Object.keys(themes).sort()).toEqual(Object.keys(PLACES).sort())
    const words = ['text', 'sub', 'soft', 'on', 'grafik', 'sound', 'warn'], rest = Object.keys(themes.home).filter(k => !words.includes(k)).sort()
    for (const [id, t] of Object.entries(own)) expect(Object.keys(t).filter(k => !words.includes(k)).sort(), id).toEqual(rest)
    // the words look the same in every one but the light one, where they are dark
    for (const [id, t] of Object.entries(themes)) if (id !== 'simmaren') for (const k of words) expect(t[k], `${id} ${k}`).toBe(themes.home[k])
  })
  test('the ground is black or light, never between', () => {
    for (const [id, t] of Object.entries(themes)) { const l = light(t.panel); expect(l < .01 || l > .8, id).toBe(true) }
  })
  for (const [id, t] of Object.entries(themes)) {
    test(`${id}: can be read`, () => {
      for (const k of ['text', 'sub', 'soft']) expect(contrast(t[k], t.panel), k).toBeGreaterThan(4.5)
      for (const k of ['grafik', 'warn']) expect(contrast(t[k], t.panel), k).toBeGreaterThan(4)
      for (const k of ['quality', 'fps', 'engine']) expect(contrast(t.on, t[k]), k).toBeGreaterThan(4.5)
      // (large, or icons, or seen only under the mouse)
      expect(contrast(t.on, t.danger), 'danger').toBeGreaterThan(3)
      for (const k of ['map', 'diary', 'opts', 'sound']) expect(contrast(t[k], t.panel), k).toBeGreaterThan(3)
    })
    test(`${id}: what is done is struck through in green, and seen`, () => {
      const [r, g, b] = rgb(t.done)
      expect(g).toBeGreaterThan(Math.max(r, b)); expect(contrast(t.done, t.panel)).toBeGreaterThan(2.9)
    })
    test(`${id}: the settings and the menu's three choices each have a colour of their own`, () => {
      for (const set of [['quality', 'fps', 'engine'], ['map', 'diary', 'opts']]) for (const a of set) for (const b of set) if (a < b) expect(apart(t[a], t[b]), `${a} ${b}`).toBeGreaterThan(40)
    })
  }
})
