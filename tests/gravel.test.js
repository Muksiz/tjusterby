import { describe, expect, test } from 'bun:test'
import { gravelTile } from '../src/world/gravel.js'
import { gravelBed } from '../src/world/gravelmat.js'

const { width, height, color, normal } = gravelTile()

test('gravel repeats across road and junction UV boundaries without a jump', () => {
  for (const data of [color, normal]) {
    for (const [length, step, stride] of [[width, 1, width], [height, width, 1]]) {
      const delta = (a, b) => {
        let sum = 0
        for (let i = 0; i < width * height / length; i++) {
          const j = i * stride
          for (let c = 0; c < 4; c++) sum += Math.abs(data[4 * (j + a * step) + c] - data[4 * (j + b * step) + c])
        }
        return sum
      }
      const seam = delta(length - 1, 0)
      expect(seam).toBeLessThan(1.5 * (delta(0, 1) + delta(length - 2, length - 1)) / 2)
    }
  }
})

test('the same tone and snow all the way across: no wheel tracks, which would not follow both ways at a junction', () => {
  const column = (u, c) => { let s = 0; for (let y = 0; y < height; y++) s += color[4 * (y * width + Math.floor(width * u)) + c]; return s / height }
  for (const c of [0, 1, 2, 3]) {
    // (a sixteenth of the way across at a time, so that single stones even out)
    const bands = Array.from({ length: 16 }, (_, b) => { let s = 0; for (let k = 0; k < 8; k++) s += column((b + k / 8) / 16, c); return s / 8 })
    expect(Math.max(...bands) - Math.min(...bands)).toBeLessThan(16)
  }
})

describe('the stones close by (gravelmat.js)', () => {
  const n = 256, { tone, relief, mean } = gravelBed(n), high = (x, y) => tone[(y * n + x) * 4 + 3]
  test('repeat without a seam, both ways', () => {
    for (const at of [(i, j) => high(i, j), (i, j) => high(j, i)]) {
      const step = (a, b) => { let s = 0; for (let j = 0; j < n; j++) s += Math.abs(at(a, j) - at(b, j)); return s / n }
      let inside = 0
      for (let i = 1; i < n; i++) inside = Math.max(inside, step(i - 1, i))
      expect(step(n - 1, 0)).toBeLessThanOrEqual(inside)
    }
  })
  test('stand out of sand that shows between them, and lean no way in all', () => {
    let low = 0, tall = 0, u = 0, v = 0
    for (let i = 0; i < n * n; i++) { if (tone[i * 4 + 3] < 100) low++; if (tone[i * 4 + 3] > 130) tall++; u += relief[i * 4] - 127.5; v += relief[i * 4 + 1] - 127.5 }
    expect(low / n / n).toBeGreaterThan(.2); expect(tall / n / n).toBeGreaterThan(.1)
    expect(Math.abs(u / n / n)).toBeLessThan(2); expect(Math.abs(v / n / n)).toBeLessThan(2)
  })
  test('mean is their middle colour, which the road they lie on keeps', () => {
    const linear = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
    for (const c of [0, 1, 2]) { let s = 0; for (let i = c; i < tone.length; i += 4) s += linear(tone[i]); expect(mean[c]).toBeCloseTo(s / n / n, 5) }
  })
})
