import { expect, test } from 'bun:test'
import film, { edit, pulse, cards } from '../film.js'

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
  expect(film.shots.bonfire[0]).toBe(125.79)
  for (const { start } of edit.slice(3)) {
    const eighths = (start - 14.23) / (pulse / 2)
    expect((Math.abs(eighths - Math.round(eighths)) * pulse) / 2).toBeLessThan(1 / film.fps)
  }
})

test('the only two cards fade separately during the first six seconds', () => {
  expect(cards).toEqual({ studio: 'Gupi Games Presents', title: 'Tjusterby Tycoon' })
  expect(film.shots.studio).toEqual([0, 3])
  expect(film.shots.title).toEqual([3, 6])
  expect(edit.slice(2).every((c) => !Object.hasOwn(cards, c.name))).toBe(true)
  for (const t of [0, 3, 6]) expect(film.fade(t)).toBe(0)
  for (const t of [1.5, 4.5]) expect(film.fade(t)).toBe(1)
  for (const t of [0.36, 2.64, 3.36, 5.64]) expect(film.fade(t)).toBeCloseTo(0.5)
})
