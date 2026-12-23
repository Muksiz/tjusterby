// Headless tests for the loading screens on the way somewhere (src/entry.js, scripts/entryart.js): run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync, statSync } from 'fs'
import { ANYWHERE, OWN, scenesTo } from '../src/entry.js'
import { PLACES } from '../src/world/fpplaces.js'
import { PLACES as STORY } from '../src/story/places.js'
import { SCENES } from '../scripts/entryscenes.js'

const file = f => new URL(`../${f}`, import.meta.url)
// (a seeded generator: mulberry32)
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const all = [...ANYWHERE, ...new Set(Object.values(OWN).flat())] // (the simhall's is the story's too)

describe('the pictures', () => {
  test('each scene has one, small enough to come fast, and nothing else is there', () => {
    expect([...all].sort()).toEqual(Object.keys(SCENES).sort())
    expect(new Set(all).size).toBe(all.length)
    expect(readdirSync(file('public/entry')).sort()).toEqual(all.map(s => `${s}.webp`).sort())
    for (const s of all) expect(statSync(file(`public/entry/${s}.webp`)).size).toBeLessThan(260e3)
  })
  test('both cars and every season are among those shown on any way', () => {
    const cars = new Set(ANYWHERE.map(s => SCENES[s].car?.kind)), look = ANYWHERE.map(s => SCENES[s].look.join(' '))
    expect(cars.has('m5') && cars.has('supra')).toBe(true)
    for (const season of ['spring', 'summer', 'autumn', 'winter']) expect(look.some(l => l.includes(`--season ${season}`))).toBe(true)
  })
  // (ute: out on the map, where any scene does)
  test('the house and every level have a scene of their own', () => {
    // (the story's way out on the map, ute, has the ones shown on the way to anywhere, as the map itself has)
    for (const id of [...Object.keys(PLACES), ...Object.keys(STORY)]) if (id !== 'ute') expect(OWN[id].length).toBeGreaterThan(0)
  })
  test('the game itself starts with its compass, not with these', () => {
    const html = readFileSync(file('index.html'), 'utf8')
    expect(html).toContain('class="compass"')
    expect(html).not.toContain('entry/')
  })
})

describe('the scenes on the way', () => {
  const ways = [null, 'main', ...Object.keys(OWN)]
  test('come one after the other, none twice', () => {
    const rnd = seeded(1)
    for (const to of ways) for (let i = 0; i < 200; i++) {
      const s = scenesTo(to, rnd, [])
      expect(s).toHaveLength(4)
      expect(new Set(s).size).toBe(4)
      for (const id of s) expect(SCENES[id]).toBeDefined()
    }
  })
  test("another place's own never shows, nor Lovisa on any other way: its picture is not fetched", () => {
    const rnd = seeded(2)
    for (const to of ways) for (let i = 0; i < 200; i++) for (const id of scenesTo(to, rnd, [])) expect([...ANYWHERE, ...(OWN[to] ?? [])]).toContain(id)
  })
  test("the place's own comes first now and then, the cars and seasons the other times", () => {
    const rnd = seeded(3), first = Array.from({ length: 1000 }, () => scenesTo('simhall', rnd, [])[0]), own = first.filter(s => s === 'simhall').length
    expect(own).toBeGreaterThan(300); expect(own).toBeLessThan(500)
  })
  test('the last ones shown wait their turn', () => {
    const rnd = seeded(4), seen = ANYWHERE.slice(0, 8)
    for (let i = 0; i < 300; i++) for (const id of scenesTo(null, rnd, seen)) expect(seen).not.toContain(id)
    // (the only one of its own not twice in a row)
    for (let i = 0; i < 300; i++) expect(scenesTo('emsalo', rnd, ['emsalo'])).not.toContain('emsalo')
    // (all of them seen: still four)
    expect(new Set(scenesTo(null, rnd, ANYWHERE)).size).toBe(4)
  })
})

test('only moves what the compositor can while the build blocks the page, and stands still for those who want less motion', () => {
  const css = readFileSync(file('src/entry.css'), 'utf8')
  const frames = [...css.matchAll(/@keyframes \w+\{((?:[^{}]*\{[^}]*\})+)\}/g)]
  expect(frames).toHaveLength(2)
  for (const [, body] of frames) for (const [, prop] of body.matchAll(/[{;]([a-z-]+):/g)) expect(['transform', 'opacity']).toContain(prop)
  expect(css.slice(css.indexOf('prefers-reduced-motion'))).toContain('animation:none')
})
