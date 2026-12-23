// One tile across the crowned road, four times as long. Both axes wrap because junctions use world UVs.
import { lerp, rng, smooth } from './geo.js'

function noise(r, nx, ny) {
  const values = Float32Array.from({ length: nx * ny }, () => r.range(-1, 1))
  return (u, v) => {
    const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y)
    const a = i % nx, b = (i + 1) % nx, t = smooth(0, 1, x - i)
    const top = j % ny * nx, bottom = (j + 1) % ny * nx
    return lerp(lerp(values[top + a], values[top + b], t), lerp(values[bottom + a], values[bottom + b], t), smooth(0, 1, y - j))
  }
}

export function gravelTile() {
  const width = 256, height = 1024, size = width * height
  const color = new Uint8ClampedArray(size * 4), normal = new Uint8ClampedArray(size * 4), relief = new Float32Array(size)
  const r = rng(44), earth = noise(r, 4, 16), wear = noise(r, 13, 52), grit = noise(r, 82, 328)
  for (let y = 0; y < height; y++) {
    const v = y / height
    for (let x = 0; x < width; x++) {
      const u = x / width, i = y * width + x
      const soil = earth(u, v), patch = wear(u, v), grain = grit(u, v), dust = r.range(-1, 1)
      // (even all over: no wheel tracks, which could not follow each way a junction splits)
      const tone = 10 * soil + 5 * patch + 11 * grain + 10 * dust
      color[4 * i] = 168 + tone
      color[4 * i + 1] = 144 + tone
      color[4 * i + 2] = 113 + tone
      // Opaque material: store snow coverage in alpha.
      color[4 * i + 3] = 255 * (.62 + .13 * soil + .09 * grain + .06 * patch)
      relief[i] = .36 * grain + .13 * dust + .3 * patch
    }
  }

  // Rounded chips with a shallow contact shadow, pressed into the earth.
  for (let k = 0; k < 5200; k++) {
    const cx = r() * width, cy = r() * height, rx = r.range(.65, 2.3), ry = rx * r.range(.65, 1.35)
    const stone = r.range(100, 218)
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
      if (d > 2.25) continue
      const i = ((y + height) % height) * width + (x + width) % width
      const depth = smooth(-3, 0, relief[i]), chip = depth * (1 - smooth(.35, 1.25, d))
      const shade = depth * 20 * (1 - smooth(1, 2.25, d))
      for (let c = 0; c < 3; c++) color[i * 4 + c] = lerp(color[i * 4 + c] - shade, stone - c * 12, chip)
      relief[i] += chip * .8
    }
  }

  // Tangent-space normals from wrapped central differences, including the last row of the tile.
  for (let i = 0; i < size; i++) {
    const x = i % width
    const dx = (relief[x ? i - 1 : i + width - 1] - relief[x === width - 1 ? i - width + 1 : i + 1]) / 2
    const dy = (relief[(i + size - width) % size] - relief[(i + width) % size]) / 2
    const scale = 127.5 / Math.sqrt(1 + dx * dx + dy * dy)
    normal[4 * i] = 127.5 + dx * scale
    normal[4 * i + 1] = 127.5 + dy * scale
    normal[4 * i + 2] = 127.5 + scale
    normal[4 * i + 3] = 255
  }
  return { width, height, color: new Uint8Array(color.buffer), normal: new Uint8Array(normal.buffer) }
}
