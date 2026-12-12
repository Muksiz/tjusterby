import { test, expect } from 'bun:test'
import { T, FLASH_AT, FPS } from '../lib/timeline.js'
import { audioInput, assess, reviewPlan, shots } from '../lib/review.js'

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

test('invalid plans fail before starting a renderer', () => {
  for (const every of [0, -1, '.01', 'bad', Infinity])
    expect(() => reviewPlan('inspect', 'all', { every })).toThrow()
  expect(() => reviewPlan('inspect', 'constructor', {})).toThrow()
  expect(() => reviewPlan('inspect-model', 'driver', { time: T.end })).toThrow()
  expect(() => reviewPlan('preview-film', 'road', { width: 641 })).toThrow()
  expect(() => reviewPlan('preview-film', 'road', { fps: 0 })).toThrow()
})

test('review flags extremes and repeated colour frames, ignoring alpha and intentional black fades', () => {
  const black = [0, 0, 0, 255], white = [255, 255, 255, 255], red = [255, 0, 0, 0]
  expect(assess(black, null, 0).flags).toEqual([])
  expect(assess(black, black, T.end - .1).flags).toEqual([])
  expect(assess(black, null, 4).flags).toEqual(['dark'])
  expect(assess(white, black, 4)).toEqual({ brightness: 255, delta: 255, flags: ['bright'] })
  expect(assess(red, [255, 0, 0, 255], 4).flags).toEqual(['static'])
  expect(assess(red, black, 4).flags).toEqual([])
})

test('clip audio seeks to the first actual video frame and trims the audio input only', () => {
  const { from, to, fps } = reviewPlan('preview-film', 'interior', { fps: 4 })
  expect(audioInput('sound.wav', from, to - from, fps))
    .toEqual(['-ss', '9.5', '-t', '12.5', '-i', 'sound.wav'])
})
