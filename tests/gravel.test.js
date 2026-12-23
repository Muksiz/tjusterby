import { expect, test } from 'bun:test'
import { gravelTile } from '../src/world/gravel.js'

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
