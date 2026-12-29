// The settings (src/prefs.js): the defaults, the player's own choices, and what the reset gives back.
import { expect, test } from 'bun:test'
import { DEFAULTS, PREFS, prefsOf } from '../src/prefs.js'
import { eraseAll } from '../src/story/state.js'

const START = { quality: 'high', dynamicRes: true, storyFps: 'on', renderer: 'webgpu', autoFollow: true, clouds: true, carView: 'inside', vol: { master: 100 } }

test('with nothing chosen it is Hög, the fps counter on and WebGPU', () => {
  for (const kept of [null, undefined, {}, 'x']) expect(prefsOf(kept)).toEqual(START)
  expect(prefsOf({ quality: 'medium', renderer: '', storyFps: null, dynamicRes: 'on', carView: 'above' })).toEqual(START)
})

test('what the player chose is kept, and what else is stored with it', () => {
  const chosen = { quality: 'low', dynamicRes: false, storyFps: 'off', renderer: 'webgl', autoFollow: false, clouds: false, carView: 'outside', vol: { master: 0 }, homeArt: { bed: 'x' } }
  expect(prefsOf(chosen)).toEqual(chosen)
  expect(DEFAULTS.quality).toBe('high')
})

test('a volume that is no volume is not taken', () => {
  expect([NaN, null, 'x', 400, -3].map(master => prefsOf({ vol: { master } }).vol.master)).toEqual([100, 100, 100, 100, 0])
})

test('the reset gives every setting its default back', () => {
  const kept = new Map([[PREFS, JSON.stringify({ quality: 'low', dynamicRes: false, storyFps: 'off', renderer: 'webgl', autoFollow: false, clouds: false, carView: 'outside', vol: { master: 5 }, debug: true })]])
  eraseAll({ get length() { return kept.size }, key: i => [...kept.keys()][i] ?? null, removeItem: k => kept.delete(k) })
  expect(prefsOf(JSON.parse(kept.get(PREFS) ?? 'null'))).toEqual(START)
})
