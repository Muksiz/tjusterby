import { test, expect } from 'bun:test'
import { loadFilm, filmName } from '../lib/film.js'
import { assess, reviewPlan } from '../lib/review.js'

const example = await loadFilm('example')

test('a second film supplies its own timing, subjects and output name', () => {
  expect(reviewPlan(example, 'render-film')).toMatchObject({ name: 'example', fps: 24, from: 0, to: 48 })
  expect(reviewPlan(example, 'preview-film', 'return')).toMatchObject({ from: 12, to: 24 })
  expect(reviewPlan(example, 'inspect', 'turn', { every: .5 }).frames.map(f => f.t)).toEqual([0, .5])
  expect(reviewPlan(example, 'storyboard').frames.map(f => f.t)).toEqual([0, .5, 1, 1.5])
  expect(reviewPlan(example, 'inspect-model', 'block').frames[0].t).toBe(0)
  expect(() => reviewPlan(example, 'inspect-model', 'driver')).toThrow()
  expect(() => reviewPlan(example, 'inspect', 'interior')).toThrow()
})

test('film selection accepts one folder name', () => {
  expect(filmName('short-02')).toBe('short-02')
  for (const name of ['', '../example', 'nested/film', 'example?x', 'example#x'])
    expect(() => filmName(name)).toThrow()
})

test('invalid plans fail before starting a renderer', () => {
  for (const every of [0, -1, '.001', 'bad', Infinity])
    expect(() => reviewPlan(example, 'inspect', 'all', { every })).toThrow()
  expect(() => reviewPlan(example, 'inspect', 'constructor', {})).toThrow()
  expect(() => reviewPlan(example, 'inspect-model', 'block', { time: example.duration })).toThrow()
  expect(() => reviewPlan(example, 'preview-film', 'turn', { width: 641 })).toThrow()
  expect(() => reviewPlan(example, 'preview-film', 'turn', { fps: 0 })).toThrow()
})

test('review flags extremes and repeated colour frames, ignoring alpha and intentional black fades', () => {
  const black = [0, 0, 0, 255], white = [255, 255, 255, 255], red = [255, 0, 0, 0]
  expect(assess(black, null, 0).flags).toEqual([])
  expect(assess(black, black, 0).flags).toEqual([])
  expect(assess(black, null).flags).toEqual(['dark'])
  expect(assess(white, black)).toEqual({ brightness: 255, delta: 255, flags: ['bright'] })
  expect(assess(red, [255, 0, 0, 255]).flags).toEqual(['static'])
  expect(assess(red, black).flags).toEqual([])
})
