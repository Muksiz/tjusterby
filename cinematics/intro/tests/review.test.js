import { test, expect } from 'bun:test'
import { T, FLASH_AT, FPS } from '../lib/timeline.js'
import { loadFilm } from '../../lib/film.js'
import { audioInput, reviewPlan as plan } from '../../lib/review.js'

const intro = await loadFilm()
const { shots } = intro
const reviewPlan = (...args) => plan(intro, ...args)

test('storyboard covers both sides of the cuts and the brief flash', () => {
  const times = reviewPlan('storyboard', undefined, {}).frames.map(f => f.t)
  for (const cut of [T.shotB, T.shotC]) {
    expect(times).toContain(cut - 1 / FPS)
    expect(times).toContain(cut)
  }
  expect(times).toContain(FLASH_AT)
  expect(times).toContain(T.tap)
  expect(times).toEqual([...times].sort((a, b) => a - b))
  expect(times.at(-1)).toBeLessThan(T.end)
})

test('inspection includes the first instant and excludes the next shot', () => {
  expect(() => reviewPlan('inspect', 'all', { every: .01 })).toThrow()
  for (const [name, [start, end]] of Object.entries(shots)) {
    const { frames } = reviewPlan('inspect', name, { every: '.25' })
    expect(frames[0].t).toBe(start)
    expect(frames.at(-1).t).toBeLessThan(end)
    expect(frames.length).toBe(Math.ceil((end - start) * 4))
  }
  const plan = reviewPlan('inspect-model', 'driver', { time: '0' })
  expect(plan.frames.every(f => f.t === 0)).toBe(true)
  expect(new Set(plan.frames.map(f => f.label)).size).toBe(6)
})

test('adjacent previews partition the film on the selected frame grid', () => {
  for (const fps of [1, 12, 24, 30]) {
    let next = 0
    for (const name of ['road', 'interior', 'departure', 'lapse']) {
      const plan = reviewPlan('preview-film', name, { fps })
      expect(plan.from).toBe(next)
      expect(plan.from / fps).toBeGreaterThanOrEqual(shots[name][0])
      expect((plan.to - 1) / fps).toBeLessThan(shots[name][1])
      next = plan.to
    }
    expect(next).toBe(reviewPlan('render-film', undefined, { fps }).to)
  }
})

test('clip audio seeks to the first actual video frame and trims the audio input only', () => {
  const { from, to, fps } = reviewPlan('preview-film', 'interior', { fps: 4 })
  expect(audioInput('sound.wav', from, to - from, fps))
    .toEqual(['-ss', '9.5', '-t', '12.5', '-i', 'sound.wav'])
})
