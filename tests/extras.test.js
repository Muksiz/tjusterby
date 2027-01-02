// What the player buys for themselves in the panel (src/tycoon/extras.js): when it is on offer, what it costs, that it is kept, and
// that the themes' colours (panelthemes.css) can be read
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { freshGarage, give, has } from '../src/story/cars.js'
import { newTycoon } from '../src/story/state.js'
import { CARS, THEMES, buyCar, buyTheme, canBuyCar, canBuyTheme, carsShown, extrasOpen, hasTheme, themeOf, themesShown, wearTheme } from '../src/tycoon/extras.js'
import { fresh, rate, restore } from '../src/tycoon/game.js'
import { play } from '../scripts/lib/simplayer.js'
import { FOR_SALE, OWN } from '../src/world/home/homelayout.js'

const rich = (earned, money = earned) => Object.assign(fresh(), { earned, money })
const json = v => JSON.parse(JSON.stringify(v))

describe('cars for sale', () => {
  test('all that the player doesn\'t start with and can\'t drive home from the refinery', () => {
    expect(CARS.map(c => c.kind)).toEqual(FOR_SALE); expect(freshGarage()).toEqual({ owned: OWN, chosen: 'passat' })
  })
  test('nothing at the start; the Avant first, then the Supra, then the M5 and the motorcycle', () => {
    const have = new Set(OWN), on = S => carsShown(S, have).map(c => c.kind)
    expect(extrasOpen(fresh(), have)).toBe(false); expect(on(rich(CARS[0].cost / 2 - 1))).toEqual([])
    expect(on(rich(CARS[0].cost / 2))).toEqual(['avant']); expect(on(rich(1e9))).toEqual(['avant'])
    const S = rich(1e9, CARS[0].cost - 1); expect(buyCar(S, have, 'avant')).toBe(false); expect(S.money).toBe(CARS[0].cost - 1)
    expect(buyCar(rich(1e9), have, 'supra')).toBe(false); expect(buyCar(rich(1e9), have, 'avant')).toBe(true); expect(on(rich(1))).toEqual(['supra'])
    expect(buyCar(rich(1e9), have, 'supra')).toBe(true); expect(on(rich(1))).toEqual(['m5', 's1000rr'])
  })
  // (an active player, scripts/lib/simplayer.js, who puts a third of what comes in aside for the next car)
  test('five to ten minutes of play from one to the next', () => {
    for (const route of ['ostbanan', 'googol']) {
      // (the council's votes are chance, so the typical one of five games)
      const games = Array.from({ length: 5 }, () => {
        const at = []
        let last = 0, saved = 0, i = 0
        play({ route, each: S => { saved += (S.earned - last) / 3; last = S.earned; if (i < 3 && saved >= CARS[i].cost) { at.push(S.t / 60); saved = 0; i++ } } })
        expect(at.length).toBe(3)
        return at.map((t, k) => t - (at[k - 1] ?? 0))
      })
      CARS.slice(0, 3).forEach((_, k) => { const d = games.map(g => g[k]).sort((a, b) => a - b)[2]; expect(d, `${route} ${CARS[k].kind} ${d}`).toBeGreaterThan(4.5); expect(d, `${route} ${CARS[k].kind} ${d}`).toBeLessThan(11) })
    }
  })
  test('bought once: it costs its price, earns nothing and is off the list; it is in the garage\'s catalogue, and not yet the one driven', () => {
    const S = rich(3e5), have = new Set([...OWN, 'avant']), story = { garage: freshGarage() }, { cost } = CARS.find(c => c.kind === 'supra')
    expect(buyCar(S, have, 'supra')).toBe(true); expect(S.money).toBe(3e5 - cost); expect(rate(S)).toBe(0)
    expect(canBuyCar(S, have, 'supra')).toBe(false); expect(carsShown(S, have).map(c => c.kind)).toEqual(['m5', 's1000rr'])
    expect(give(story, 'supra')).toBe(true); expect(give(story, 'supra')).toBe(false); expect(has(story, 'supra')).toBe(true); expect(story.garage.chosen).toBe('passat')
  })
  test('a car there is none of can\'t be bought, nor anything from prison', () => {
    const S = rich(1e9), have = new Set(OWN)
    expect(buyCar(S, have, 'van')).toBe(false); expect(buyCar(S, have, 'x')).toBe(false)
    S.jailed = true; expect(buyCar(S, have, 'm5')).toBe(false); expect(canBuyTheme(S, 'ho')).toBe(false)
  })
})

describe('the panel\'s themes', () => {
  test('bought it is on at once, can be changed for the panel\'s own look and back, and costs no more', () => {
    const S = rich(1500)
    expect(themesShown(S).map(t => t.id)).toEqual(['ho']); expect(wearTheme(S, 'ho')).toBe(false)
    expect(buyTheme(S, 'ho')).toBe(true); expect(themeOf(S)).toBe('ho'); expect(S.money).toBe(500)
    expect(buyTheme(S, 'ho')).toBe(false)
    expect(wearTheme(S, null)).toBe(true); expect(themeOf(S)).toBe(null); expect(wearTheme(S, 'ho')).toBe(true); expect(S.money).toBe(500)
  })
  test('kept in the save; an older or a broken one has none', () => {
    const S = rich(1e4); buyTheme(S, 'blatt')
    const back = restore(fresh(), json(S)); expect(themeOf(back)).toBe('blatt')
    const { mine: _, ...older } = json(S); expect(themeOf(restore(fresh(), older))).toBe(null)
    for (const mine of [null, 7, { themes: 'blatt', theme: 'blatt' }, { themes: ['x'], theme: 'x' }]) { const B = restore(fresh(), { ...older, mine }); expect(themeOf(B)).toBe(null); expect(themesShown(B).every(t => !hasTheme(B, t.id))).toBe(true) }
  })
  test('a new game keeps the themes and nothing else of Tycoon\'s', () => {
    const kept = {}, storage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v }, removeItem: k => { delete kept[k] } }
    const S = rich(1e4); buyTheme(S, 'ho'); storage.setItem('t', JSON.stringify(S)); newTycoon(storage, 't')
    expect(restore(fresh(), JSON.parse(kept.t))).toEqual({ ...fresh(), mine: { themes: ['ho'], theme: 'ho' } })
    for (const was of [JSON.stringify(fresh()), '{', undefined]) { kept.t = was; newTycoon(storage, 't'); expect('t' in kept).toBe(false) }
  })

  const at = f => readFileSync(join(import.meta.dir, '../src/tycoon', f), 'utf8')
  const vars = body => Object.fromEntries([...body.matchAll(/--([\w-]+):(#[0-9a-f]+)/g)].map(m => [m[1], m[2]]))
  const base = vars(/:root\{([\s\S]*?)\n\*/.exec(at('style.css'))[1])
  const skins = Object.fromEntries([...at('panelthemes.css').matchAll(/^:is\(\.panel,\.swatch\)\[data-skin=(\w+)\]\{([^}]*)\}/gm)].map(m => [m[1], vars(m[2])]))
  const light = c => { const h = c.length < 7 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1), [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
  test('each one for sale has its colours', () => { expect(Object.keys(skins).sort()).toEqual(THEMES.map(t => t.id).sort()) })
  for (const { id } of THEMES) test(`${id}: can be read`, () => {
    const t = { ...base, ...skins[id] }
    for (const k of ['text', 'strong', 'mut', 'gtext', 'gold', 'dis', 'warnt', 'not', 'cardt']) expect(contrast(t[k], t.panel), k).toBeGreaterThan(4.5)
    expect(contrast(t.envt ?? t.env, t.panel), 'influence').toBeGreaterThan(4.5); expect(contrast(t['acc-ink'], t.acc), 'buttons').toBeGreaterThan(4.5); expect(contrast(t.acc, t.panel), 'accent').toBeGreaterThan(3)
  })
})
