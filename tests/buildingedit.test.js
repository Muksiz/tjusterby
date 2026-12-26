import { expect, test } from 'bun:test'
import { NEW_HOUSES, applyBuildings, houseOf, newHouse, sizeOf } from '../src/world/buildingedit.js'

const town = () => ({
  houses: [{ x: 0, z: 0, w: 6, d: 5, h: 4, a: 0, rh: 2 }, { x: 20, z: 0, w: 6, d: 5, h: 4, a: 0, rh: -1 }],
  old: [{ x: 0, z: 1, w: 4, d: 3, h: 3, a: 1, old: true }],
  ones: [{ id: 'lundi', x: 50, z: 50, w: 20, d: 10, a: 0 }],
})

test('a building is moved, turned and sized, one edit after another', () => {
  const t = town()
  expect(applyBuildings(t, [{ at: [0, 0], to: [5, 5], a: 1 }, { at: [5, 5], a: 2, s: 2 }, { at: [0, 1], old: true, to: [1, 9] }, { id: 'lundi', a: .5, s: .5 }])).toEqual([])
  expect(t.houses[0]).toMatchObject({ x: 5, z: 5, a: 2, w: 12, d: 10, h: 8, rh: 4, from: [0, 0] })
  expect(t.old[0]).toMatchObject({ x: 1, z: 9 })
  expect(t.ones[0]).toMatchObject({ x: 50, z: 50, a: .5, w: 10, d: 5, k: .5 })
})

test('one is taken away, and an edit that finds nothing is given back', () => {
  const t = town(), lost = { at: [90, 90], gone: true }
  expect(applyBuildings(t, [{ at: [20, 0], gone: true }, { id: 'lundi', gone: true }, lost])).toEqual([lost])
  expect([t.houses.length, t.old.length, t.ones.length]).toEqual([1, 1, 0])
})

test('every new kind of house can be put down, sized and edited after', () => {
  for (const kind of Object.keys(NEW_HOUSES)) {
    const t = town(), e = newHouse(kind, [70, 70], .3, 1.5), [w, d] = sizeOf(kind), h = houseOf(e)
    expect(h.w).toBeCloseTo(w * 1.5); expect(h.d).toBeCloseTo(d * 1.5)
    for (const v of [h.h, h.wall, h.roof]) expect(Number.isFinite(v)).toBe(true)
    const old = NEW_HOUSES[kind].old && { old: true }
    expect(applyBuildings(t, [e, { at: [70, 70], ...old, to: [80, 80] }])).toEqual([])
    expect((old ? t.old : t.houses).at(-1)).toMatchObject({ x: 80, z: 80 })
  }
})
