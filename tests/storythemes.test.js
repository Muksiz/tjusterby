// The pause menu's colour themes (src/placethemes.css): one for each of the story's places, readable, its settings told apart
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PLACES } from '../src/story/places.js'
import { THEMES } from '../src/tycoon/extras.js'

const css = readFileSync(join(import.meta.dir, '../src/placethemes.css'), 'utf8')
const vars = body => Object.fromEntries([...body.matchAll(/--([\w]+):(#[0-9a-f]+)/g)].map(m => [m[1], m[2]]))
// a row of buttons each: in the settings, then in developer mode's tools
const ROWS = ['quality', 'dynamic', 'clouds', 'fps', 'engine', 'camera', 'dev', 'debug', 'stress'], VOLUME = ['vol0', 'vol1', 'vol2', 'vol3', 'vol4']
const themes = { home: vars(/#pause,\.hud,\.placehud,\.artcat,\.askbox\{(--text:[^}]*)\}/.exec(css)[1]) }
const own = {}
for (const [, id, body] of css.matchAll(/:is\(#pause,\.hud,\.placehud\)\[data-theme=(\w+)\]\{([^}]*)\}/g)) { own[id] = vars(body); themes[id] = { ...themes.home, ...own[id] } }
// the ones bought in Tycoon, on the map and at home
const bought = {}
for (const [, id, body] of css.matchAll(/^#pause\[data-skin=(\w+)\]\{([^}]*)\}/gm)) bought[id] = vars(body)

const rgb = c => { const h = c.length < 7 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) }
const light = c => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
// how different two colours look (their distance in Oklab)
const oklab = c => {
  const [r, g, b] = rgb(c).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  const [l, m, s] = [.4122214708 * r + .5363325363 * g + .0514459929 * b, .2119034982 * r + .6806995451 * g + .1073969566 * b, .0883024619 * r + .2817188376 * g + .6299787005 * b].map(Math.cbrt)
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]
}
const apart = (a, b) => { const q = oklab(b); return Math.hypot(...oklab(a).map((v, i) => v - q[i])) }

describe('the pause menu\'s themes', () => {
  const places = { ...themes }
  test('every place has one, with all the colours', () => {
    expect(Object.keys(places).sort()).toEqual(Object.keys(PLACES).sort())
    const words = ['text', 'sub', 'soft', 'on', 'grafik', 'sound', 'warn'], rest = Object.keys(themes.home).filter(k => !words.includes(k)).sort()
    for (const [id, t] of Object.entries(own)) expect(Object.keys(t).filter(k => !words.includes(k)).sort(), id).toEqual(rest)
    // the words look the same in every one but the light one, where they are dark
    for (const [id, t] of Object.entries(places)) if (id !== 'simmaren') for (const k of words) expect(t[k], `${id} ${k}`).toBe(themes.home[k])
  })
  test('every theme sold in Tycoon has one too, with all the colours, and a picture', () => {
    expect(Object.keys(bought).sort()).toEqual(THEMES.map(t => t.id).sort())
    for (const [id, t] of Object.entries(bought)) { expect(Object.keys({ ...themes.home, ...t }).sort(), id).toEqual(Object.keys(themes.home).sort()); for (const k of Object.keys(own.ute)) expect(k in t, `${id} ${k}`).toBe(true) }
    for (const id of ['original', ...Object.keys(bought)]) { expect(css).toContain(`url(./tycoon/scenes/${id}.svg)`); expect(existsSync(join(import.meta.dir, `../src/tycoon/scenes/${id}.svg`)), id).toBe(true) }
  })
  for (const [id, t] of Object.entries(bought)) themes[`bought: ${id}`] = { ...themes.home, ...t }
  test('the ground is black or light, never between', () => {
    for (const [id, t] of Object.entries(themes)) { const l = light(t.panel); expect(l < .01 || l > .8, id).toBe(true) }
  })
  for (const [id, t] of Object.entries(themes)) {
    test(`${id}: can be read`, () => {
      for (const k of ['text', 'sub', 'soft']) expect(contrast(t[k], t.panel), k).toBeGreaterThan(4.5)
      for (const k of ['grafik', 'warn']) expect(contrast(t[k], t.panel), k).toBeGreaterThan(4)
      for (const k of ROWS) expect(contrast(t.on, t[k]), k).toBeGreaterThan(4.4)
      // (large, or icons, or seen only under the mouse)
      expect(contrast(t.on, t.danger), 'danger').toBeGreaterThan(3)
      for (const k of ['map', 'diary', 'opts', 'sound']) expect(contrast(t[k], t.panel), k).toBeGreaterThan(3)
    })
    test(`${id}: what is done is struck through in green, and seen`, () => {
      const [r, g, b] = rgb(t.done)
      expect(g).toBeGreaterThan(Math.max(r, b)); expect(contrast(t.done, t.panel)).toBeGreaterThan(2.9)
    })
    test(`${id}: every row of buttons and each of the menu's choices has a colour of its own`, () => {
      for (const set of [ROWS, ['map', 'diary', 'opts', 'fps']]) for (const a of set) for (const b of set) if (a < b) expect(apart(t[a], t[b]), `${a} ${b}`).toBeGreaterThan(.07)
    })
    test(`${id}: the volume goes through five colours, all seen on the ground`, () => {
      VOLUME.forEach((k, i) => { expect(contrast(t[k], t.panel), k).toBeGreaterThan(2.2); if (i) expect(apart(t[k], t[VOLUME[i - 1]]), k).toBeGreaterThan(.05) })
    })
  }
  test('every row in the settings is given its own', () => {
    const style = readFileSync(join(import.meta.dir, '../src/story/story.css'), 'utf8'), page = readFileSync(join(import.meta.dir, '../index.html'), 'utf8')
    const given = Object.fromEntries([...style.matchAll(/^#(?:options|devtools) \.(\w+)\{--choice:var\(--(\w+)\)\}/gm)].map(m => [m[1], m[2]]))
    // (the first, quality, is what a row has when nothing else is said)
    const rows = [...page.matchAll(/<fieldset(?: class="(\w+)")?><legend>(?!Över)/g)].map(m => given[m[1]] ?? 'quality')
    expect(rows.sort()).toEqual([...ROWS].sort())
  })
})
