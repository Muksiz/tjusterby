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

test('wheel tracks are darker and smoother than the loose gravel on the crown', () => {
  function sample(u) {
    let light = 0, slope = 0, snow = 0
    for (let y = 0; y < height; y++) {
      const i = 4 * (y * width + Math.round(width * u))
      snow += color[i + 3]
      light += color[i + 1]
      slope += 255 - normal[i + 2]
    }
    return { snow: snow / height, light: light / height, slope: slope / height }
  }
  const crown = sample(.5)
  expect(sample(.02).snow).toBeGreaterThan(crown.snow)
  for (const u of [.24, .76]) {
    const track = sample(u)
    expect(track.snow).toBeLessThan(crown.snow / 2)
    expect(track.light).toBeLessThan(crown.light - 15)
    expect(track.slope).toBeGreaterThan(0)
    expect(track.slope).toBeLessThan(crown.slope)
  }
})
