// Snow on the roads in winter (roadsnow.js): it lies on them from the start of winter, builds up while it snows,
// and a plough takes it down to a thin layer where it passes; the rest of the board keeps its snow.
import { test, expect, describe } from 'bun:test'
import { roadSnowField, START, LEFT, CLEAR_R, DRIFT, SHOWER } from '../src/world/roadsnow.js'

const BOARD = { x0: -80, x1: 1120, z0: -80, z1: 880 }

describe('snow on the roads', () => {
  test('the roads start the winter under snow, and it builds up faster in a shower', () => {
    const F = roadSnowField(BOARD); F.reset()
    expect(F.depthAt(500, 400)).toBeCloseTo(START, 5)
    const G = roadSnowField(BOARD); G.reset(); G.level = 0; F.level = 0; F.reset(); F.level = 0
    F.grow(10, 0); G.grow(10, 1)
    expect(F.depthAt(500, 400)).toBeCloseTo(10 * DRIFT, 6)
    expect(G.depthAt(500, 400)).toBeCloseTo(10 * (DRIFT + SHOWER), 6)
  })
  test('a plough clears round where it is, down to a thin layer, and only there', () => {
    const F = roadSnowField(BOARD); F.reset(); F.take()
    expect(F.plough(500, 400)).toBe(true)
    expect(F.depthAt(500, 400)).toBeCloseTo(LEFT, 5)
    expect(F.depthAt(500 + CLEAR_R * .6, 400)).toBeCloseTo(LEFT, 5)
    expect(F.depthAt(500 + CLEAR_R + 4, 400)).toBeCloseTo(START, 5)
    // (the texture's rows to send: those it passed over)
    const rows = F.take()
    expect(rows[0]).toBeLessThanOrEqual(Math.round((400 - BOARD.z0) / F.cz))
    expect(rows[1]).toBeGreaterThanOrEqual(Math.round((400 - BOARD.z0) / F.cz))
    expect(F.take()).toBe(null)
    // (ploughed again at once: nothing more to clear)
    expect(F.plough(500, 400)).toBe(false)
    // and it snows on the ploughed road again
    F.grow(60, 1)
    expect(F.depthAt(500, 400)).toBeGreaterThan(LEFT + .5)
  })
  test('a long winter: the depths hold, at most full, once the level is brought back down', () => {
    const F = roadSnowField(BOARD); F.reset()
    for (let i = 0; i < 400; i++) { F.grow(1, 1); if (i === 300) F.plough(100, 100) }
    expect(F.level).toBeLessThan(7)
    expect(F.depthAt(500, 400)).toBe(1)
    const d = F.depthAt(100, 100)
    expect(d).toBeGreaterThan(LEFT)
    expect(d).toBeCloseTo(Math.min(1, LEFT + 99 * (DRIFT + SHOWER)), 4)
  })
  test('off the board: none', () => {
    const F = roadSnowField(BOARD); F.reset()
    expect(F.depthAt(-500, 0)).toBe(0)
    expect(F.plough(-500, 0)).toBe(false)
  })
})
