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
  const r = rng(44), earth = noise(r, 7, 24), wear = noise(r, 40, 16), grit = noise(r, 82, 328)
  for (let y = 0; y < height; y++) {
    const v = y / height, drift = .018 * earth(0, v)
    for (let x = 0; x < width; x++) {
      const u = x / width, i = y * width + x
      const soil = earth(u, v), streak = wear(u, v), grain = grit(u, v), dust = r.range(-1, 1)
      // The grooves in the mesh are 1.35 units either side of centre on a 5.2-unit strip.
      const d = Math.abs(Math.abs(u - .5 - drift) - .26) + .014 * streak + .008 * grain
      const rut = 1 - smooth(.025, .112, d), shoulder = smooth(.37, .49, Math.abs(u - .5))
      const mud = rut * smooth(.32, .82, soil + .16 * streak + .07 * grain)
      const loose = 1 - .55 * rut
      const tone = 10 * soil + 6 * streak + loose * (11 * grain + 10 * dust) - 25 * rut - 24 * shoulder - 35 * mud
      color[4 * i] = 173 + tone
      color[4 * i + 1] = 149 + tone - 3 * rut
      color[4 * i + 2] = 116 + tone + 6 * rut
      // Opaque material: store snow coverage in alpha. Tyres clear the ruts, loose snow gathers at the edges.
      const snow = .72 + .19 * shoulder - .57 * rut + .13 * soil + .09 * grain + .06 * streak
      color[4 * i + 3] = 255 * snow
      relief[i] = loose * (.36 * grain + .13 * dust) + .35 * streak - 2 * rut - 2.8 * mud - 2 * shoulder
    }
  }

  // Rounded chips with a shallow contact shadow, pressed flatter in the wheel paths.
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
