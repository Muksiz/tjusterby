import { describe, expect, test } from 'bun:test'
import { debugOn, debugLines } from '../src/debug.js'

describe('debug mode', () => {
  test('is on only in developer mode with the switch on', () => {
    expect(debugOn(true, { debug: true })).toBe(true)
    expect(debugOn(false, { debug: true })).toBe(false)
    expect(debugOn(true, { debug: false })).toBe(false)
    expect(debugOn(true, {})).toBe(false)
    expect(debugOn(true, null)).toBe(false)
  })

  test('the readout lists the frame rate, the cars and the fleets on the road', () => {
    const lines = debugLines({ fps: 58, cars: 31, fleets: { Lastbilar: { n: 4, held: 1 }, Bussar: { n: 2, held: 0 }, Dumprar: { n: 0, held: 0 } } })
    expect(lines).toEqual(['58 fps', 'Bilar: 31', 'Lastbilar: 4 (1 står)', 'Bussar: 2'])
  })

  test('the readout copes with no snapshot or missing parts', () => {
    expect(debugLines(null)).toEqual([])
    expect(debugLines({})).toEqual(['0 fps', 'Bilar: 0'])
  })
})
