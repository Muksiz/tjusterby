// Headless tests for the process units' tangle of pipes (src/world/pipemaze.js, after the old 3D Pipes screensaver):
// right-angle runs on the grid, each from a vessel's skin to another's or into the ground, none through a vessel or
// another pipe, inside the unit; the same each time for a unit, and many of them in every unit of the refinery.
import { describe, expect, test } from 'bun:test'
import { pipeMaze, MAZE_G } from '../src/world/pipemaze.js'

const W = 28, D = 20
const VESSELS = [{ x: 5, z: 4, r: 1.5, h: 22 }, { x: 9, z: -3, r: 1.2, h: 18 }, { x: -4, z: -5, r: 2, h: 14 }, { x: -8, z: 4, r: 1.7, h: 13 }, { x: 0, z: 0, r: 2.4, h: 16, y0: 5 }]
const P = pipeMaze({ w: W, d: D, vessels: VESSELS, n: 30, seed: 4 })
// points every .1 along a pipe
const along = pts => pts.slice(1).flatMap((b, i) => {
  const a = pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .1)
  return Array.from({ length: n + 1 }, (_, k) => a.map((v, c) => v + (b[c] - v) * k / n))
})
const onSkin = ([x, y, z]) => VESSELS.some(v => Math.abs(Math.hypot(x - v.x, z - v.z) - v.r) < v.r * .06 + .02 && y > (v.y0 ?? 0) && y < v.h)

describe('the pipe maze', () => {
  test('many pipes, every bend a right angle, a joint kind and a colour each', () => {
    expect(P.length).toBeGreaterThanOrEqual(12)
    for (const p of P) {
      expect(p.pts.length).toBeGreaterThanOrEqual(3)
      for (let i = 1; i < p.pts.length; i++) {
        const a = p.pts[i - 1], b = p.pts[i]
        expect([0, 1, 2].filter(c => Math.abs(a[c] - b[c]) > 1e-6).length).toBe(1)
      }
      expect(p.r).toBeGreaterThan(.1); expect(p.r).toBeLessThan(MAZE_G / 3)
      expect(typeof p.ball).toBe('boolean')
    }
    // (some bends are balls, some elbows; several colours)
    expect(P.some(p => p.ball) && P.some(p => !p.ball)).toBe(true)
    expect(new Set(P.map(p => p.color)).size).toBeGreaterThan(3)
  })

  test('each starts on a vessel\'s skin and ends on another\'s or under the ground', () => {
    for (const p of P) {
      expect(onSkin(p.pts[0])).toBe(true)
      const e = p.pts.at(-1)
      expect(onSkin(e) || e[1] < 0).toBe(true)
    }
    expect(P.some(p => p.pts.at(-1)[1] < 0)).toBe(true)
    expect(P.some(p => onSkin(p.pts.at(-1)))).toBe(true)
  })

  test('none runs through a vessel, out of the unit, or into another pipe', () => {
    for (const p of P) for (const q of along(p.pts)) {
      expect(Math.abs(q[0])).toBeLessThan(W / 2); expect(Math.abs(q[2])).toBeLessThan(D / 2)
      expect(q[1]).toBeGreaterThan(-.5)
      for (const v of VESSELS) if (q[1] > (v.y0 ?? 0) && q[1] < v.h) expect(Math.hypot(q[0] - v.x, q[2] - v.z)).toBeGreaterThan(v.r * .95 - .01)
    }
    const S = P.map(p => along(p.pts))
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const gap = P[i].r + P[j].r
      for (const a of S[i]) for (const b of S[j]) if (Math.abs(a[0] - b[0]) < gap && Math.abs(a[1] - b[1]) < gap && Math.abs(a[2] - b[2]) < gap) {
        throw new Error(`pipes ${i} and ${j} touch at ${a.map(v => v.toFixed(2))}`)
      }
    }
  })

  test('the same for the same seed, another for another; nothing without vessels', () => {
    expect(pipeMaze({ w: W, d: D, vessels: VESSELS, n: 30, seed: 4 })).toEqual(P)
    expect(pipeMaze({ w: W, d: D, vessels: VESSELS, n: 30, seed: 5 })).not.toEqual(P)
    expect(pipeMaze({ w: W, d: D, vessels: [], n: 10 })).toEqual([])
  })
})
