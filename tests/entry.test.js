// Headless tests for the loading screens' scenes (src/entry.js, scripts/entryart.js): run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync, statSync } from 'fs'
import { SIDES, START, sceneInto, sceneOutOf } from '../src/entry.js'
import { PLACES } from '../src/world/fpplaces.js'
import { PLACES as STORY } from '../src/story/places.js'
import { SCENES } from '../scripts/entryscenes.js'
import { FIGURES, figureSvg } from '../scripts/entryfigures.js'

const file = f => new URL(`../${f}`, import.meta.url)
const html = readFileSync(file('index.html'), 'utf8'), css = readFileSync(file('src/entry.css'), 'utf8').replace(/\/\*[^]*?\*\//g, '')

describe('the scenes', () => {
  test('each has its picture, small enough to come before the game, and its character', () => {
    expect(Object.keys(SIDES).sort()).toEqual(Object.keys(SCENES).sort())
    for (const id in SIDES) {
      expect(existsSync(file(`public/entry/${id}.webp`))).toBe(true)
      expect(statSync(file(`public/entry/${id}.webp`)).size).toBeLessThan(260e3)
      expect(readFileSync(file(`public/entry/${id}-who.svg`), 'utf8')).toBe(figureSvg(SCENES[id].who, SCENES[id].rim))
    }
  })
  test('every place, both boards and the way out of each place have one', () => {
    for (const id of [...Object.keys(PLACES), ...Object.keys(STORY)]) {
      expect(SIDES[sceneInto(id)]).toBeDefined()
      expect(sceneInto(id)).not.toBe(START[0]) // (the one for a place without its own)
    }
    for (const id in PLACES) expect(START).toContain(sceneOutOf(id))
    expect(sceneInto('lovisa')).toBe('lovisa')
    expect(START).toContain(sceneInto('main'))
  })
  test('Lovisa is not fetched at the start', () => {
    expect(START).not.toContain('lovisa')
    expect(html).not.toMatch(/entry\/lovisa|'lovisa'/)
  })
})

describe('the start', () => {
  test('the page has the same scenes as the game, with the same sides', () => {
    const [, list] = html.match(/const scenes = (\[\[.*\]\])/)
    expect(JSON.parse(list.replaceAll("'", '"'))).toEqual(START.map(id => [id, SIDES[id]]))
    expect(html.indexOf('const scenes')).toBeLessThan(html.indexOf('src="/src/main.js"'))
  })
  test('each scene has an equal share of the round, one after the other', () => {
    const [round, step] = css.match(/animation:entryslide (\d+)s linear calc\(var\(--i\) \* (\d+)s\) infinite/).slice(1).map(Number)
    expect(round).toBe(step * START.length)
    // (it starts to go as the next one comes)
    expect(css).toMatch(new RegExp(`@keyframes entryslide\\{0%\\{opacity:0\\}[^}]*\\}${100 / START.length}%\\{opacity:1\\}`))
  })
  test('only moves what the compositor can while the map blocks the page', () => {
    const frames = [...css.matchAll(/@keyframes \w+\{((?:[^{}]*\{[^}]*\})+)\}/g)]
    expect(frames).toHaveLength(5)
    for (const [, body] of frames) for (const [, prop] of body.matchAll(/[{;]([a-z-]+):/g)) expect(['transform', 'opacity']).toContain(prop)
  })
  test('stands still on the first scene for those who want less motion', () => {
    const still = css.slice(css.indexOf('prefers-reduced-motion'))
    expect(still).toMatch(/\.slide:first-child\{opacity:1\}/)
  })
})

test('the characters are drawn without a broken number', () => {
  for (const name in FIGURES) expect(figureSvg(name, '#ffffff')).not.toMatch(/NaN|undefined|Infinity/)
})
