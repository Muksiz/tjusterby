// The words at the bottom right while driving (src/tycoon/speedo.js): only seen from outside, and only what is wanted there
import { expect, test } from 'bun:test'
import { speedo } from '../src/tycoon/speedo.js'
import { createBox } from '../src/world/m5drive.js'

const box = (kind, more) => Object.assign(createBox(() => .5, kind), more)

test('nothing from inside, in any car, nor when nobody drives', () => {
  for (const kind of ['m5', 'supra']) expect(speedo(50, box(kind), true)).toBeNull()
  expect(speedo(null, null, false)).toBeNull()
})
test('from outside: speed, gear and stability control, without the turbo or the kind of gearbox', () => {
  expect(speedo(-7.6, box('supra', { gear: 1, boost: .9 }), false)).toEqual({ speed: '8', gear: 'D1', systems: 'VSC på' })
  expect(speedo(3, box('m5', { gear: -1, dsc: 1 }), false)).toEqual({ speed: '3', gear: 'R', systems: 'DSC av' })
  expect(speedo(90, box('supra', { gear: 3, manual: true, rpm: 4480, boost: .9 }), false)).toEqual({ speed: '90', gear: 'M3 · 4500 varv/min', systems: 'VSC på' })
})
test('the cruise control tells its speed while it is on', () => {
  expect(speedo(80, box('supra', { gear: 6, cruise: 80 }), false).systems).toBe('Farthållare 80 · VSC på')
})
