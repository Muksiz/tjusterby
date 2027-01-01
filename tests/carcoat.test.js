// The cars' windows, tyres and rims (src/world/carcoat.js) and the railway's ballast (src/world/ballast.js)
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { DARK, PANE, glazed } from '../src/world/carcoat.js'
import { ballast } from '../src/world/ballast.js'
import { box, merge, part } from '../src/world/kit.js'
import { CARS, WINDOWS } from '../src/assets/vehicles/car.js'
import { rest as bus } from '../src/assets/vehicles/bus10.js'
import '../src/assets/vehicles/bus.js'

// the heights [lowest, highest] of the middles of the triangles painted hex, or null
const span = (geo, hex) => {
  const { position: p, color: a } = geo.attributes, c = new THREE.Color(hex), ys = []
  for (let i = 0; i < p.count; i += 3) if (Math.abs(a.getX(i) - c.r) + Math.abs(a.getY(i) - c.g) + Math.abs(a.getZ(i) - c.b) < 1e-4) ys.push((p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3)
  return ys.length ? [Math.min(...ys), Math.max(...ys)] : null
}

describe('car windows', () => {
  test('glazed takes the dark between two heights, and no other colour', () => {
    const at = (y, c) => part(box(1, .2, 1), c, { y }), g = glazed(merge([at(0, DARK), at(2, DARK), at(2, 0xff0000), at(5, DARK)]), 1, 4)
    expect(span(g, PANE)[0]).toBeGreaterThan(1); expect(span(g, PANE)[1]).toBeLessThan(4)
    expect(span(g, DARK)[0]).toBeLessThan(1); expect(span(g, DARK)[1]).toBeGreaterThan(4)
    expect(span(g, 0xff0000)).not.toBeNull()
  })
  test('every road car has windows of glass and tyres of rubber, driving and parked', () => {
    for (const { rest, parked } of Object.values(CARS)) for (const g of [rest, parked]) {
      expect(span(g, PANE)[0]).toBeGreaterThanOrEqual(WINDOWS)
      // (the tyres reach the ground)
      expect(span(g, DARK)[0]).toBeLessThan(.1); expect(span(g, DARK)[1]).toBeLessThan(WINDOWS)
    }
  })
  test("the bus's too, and what stands on its roof isn't glass", () => {
    expect(span(bus, PANE)[1]).toBeLessThan(3.05)
    expect(span(bus, DARK)[0]).toBeLessThan(.1); expect(span(bus, DARK)[1]).toBeGreaterThan(3.05)
  })
})

describe('the ballast', () => {
  const n = 128, { tone, relief } = ballast(n)
  test('repeats without a seam: across its edge it changes no more than inside', () => {
    const step = (x0, x1) => { let s = 0; for (let y = 0; y < n; y++) s += Math.abs(tone[(y * n + x0) * 4 + 3] - tone[(y * n + x1) * 4 + 3]); return s / n }
    let inside = 0
    for (let x = 1; x < n; x++) inside = Math.max(inside, step(x - 1, x))
    expect(step(n - 1, 0)).toBeLessThanOrEqual(inside)
  })
  test('has stones with gaps between them, and normals that lean every way alike', () => {
    let low = 0, high = 0, u = 0, v = 0
    for (let i = 0; i < n * n; i++) { const h = tone[i * 4 + 3]; if (h < 40) low++; if (h > 110) high++; u += relief[i * 4] - 127.5; v += relief[i * 4 + 1] - 127.5 }
    expect(low / n / n).toBeGreaterThan(.03); expect(high / n / n).toBeGreaterThan(.3)
    expect(Math.abs(u / n / n)).toBeLessThan(4); expect(Math.abs(v / n / n)).toBeLessThan(4)
  })
})
