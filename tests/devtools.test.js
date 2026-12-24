// Developer mode's tools in the pause menu (src/story/devtools.js)
import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { TELEPORTS, TOOLS, devQuery } from '../src/story/devtools.js'
import { PLACES } from '../src/story/places.js'

test('every place can be gone to, once', () => {
  expect(TELEPORTS.map(t => t.id).sort()).toEqual(Object.keys(PLACES).sort())
})

test('turning developer mode on and off changes only that in the address', () => {
  expect(devQuery('', true)).toBe('?dev')
  expect(devQuery('?dev', false)).toBe('')
  expect(devQuery('?dev', true)).toBe('?dev')
  expect(devQuery('?dev&place=emsalo', false)).toBe('')
  expect(devQuery('?webgl=1', true)).toBe('?dev&webgl=1')
  expect(devQuery('?dev&webgl=1', false)).toBe('?webgl=1')
})

test('the tools stay in developer mode, and the editor is there', () => {
  for (const t of TOOLS) if (t.href.includes('?')) expect(new URLSearchParams(t.href.split('?')[1]).has('dev'), t.id).toBe(true)
  expect(existsSync(join(import.meta.dir, '..', TOOLS.find(t => t.id === 'editor').href))).toBe(true)
})
