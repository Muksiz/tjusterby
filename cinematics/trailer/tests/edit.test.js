import { expect, test } from 'bun:test'
import film, { edit, pulse } from '../film.js'

test('every frame belongs to one named shot with an interior storyboard sample', () => {
  expect(Object.keys(film.shots)).toHaveLength(edit.length)
  expect(edit[0].start).toBe(0)
  for (const [i, { name, start, end }] of edit.entries()) {
    expect(film.shots[name]).toEqual([start, end])
    expect(end).toBe(edit[i + 1]?.start ?? film.duration)
    expect(film.beats[i][0]).toBeGreaterThan(start)
    expect(film.beats[i][0]).toBeLessThan(end)
    expect(end - start).toBeLessThan(7)
  }
  expect(film.fade(0)).toBe(0)
  expect(film.fade(film.duration)).toBe(0)
})

test('cuts follow the recording within one frame, including the offbeat at the council table', () => {
  expect(film.shots.bridge[0]).toBe(53.89)
  expect(film.shots.summer[0]).toBe(119.01)
  for (const { start } of edit.slice(2)) {
    const eighths = (start - 14.23) / (pulse / 2)
    expect(Math.abs(eighths - Math.round(eighths)) * pulse / 2).toBeLessThan(1 / film.fps)
  }
})
