// Bake the light in and about the cabin on Emsalö into public/cabin/light.bin, as homelight.js does the home's: paths traced
// from every probe of cabinlight.js through the cabin's own geometry, one amount and direction for the open sky's light,
// one for the lamps', and an amount for the fires'. Run again when walls, windows, lamps or big furniture move.
//   bun scripts/cabinlight.js [rays a probe, 64]
import './lib/canvas-stub.js'
import { LEAF, bakeProbes } from './lib/probelight.js'
import { CABIN_GRID, CABIN_SIZE } from '../src/world/cabin/cabinlight.js'
import { FIRES, LAMPS, groundAt } from '../src/world/cabin/cabinplan.js'

// ---------- the cabin as triangles for probelight.js ----------
async function geometry() {
  const { Builder } = await import('../src/assets/cabin/kit.js'), { buildCabinShell } = await import('../src/assets/cabin/architecture.js'), { FURNISH } = await import('../src/assets/cabin/furnish.js')
  const B = new Builder(), tris = [], data = []
  buildCabinShell(B); for (const [, fn] of FURNISH) fn(B)
  for (const { list, geo } of B.finish()) {
    // (glass, lamps and their shades let light by)
    if (list === 'glass' || list === 'glow' || list === 'shade') continue
    const P = geo.attributes.position.array, C = geo.attributes.color, at = geo.index.array, leaf = list === 'leaf' ? LEAF : 0
    for (let i = 0; i < at.length; i += 3) {
      const a = at[i] * 3, b = at[i + 1] * 3, c = at[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2]
      // (what is smaller than a coin matters to nobody's shade, but to the time it takes)
      if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) < 1.5e-4) continue
      for (const j of [a, b, c]) tris.push(P[j], P[j + 1], P[j + 2])
      data.push(Math.min(.82, .25 * C.getX(at[i]) + .6 * C.getY(at[i]) + .15 * C.getZ(at[i])), leaf)
    }
  }
  // the ground, a square a metre
  for (let x = -40; x < 40; x++) for (let z = -50; z < 40; z++) { const p = (a, b) => [a, groundAt(a, b) - .02, b]; tris.push(...p(x, z), ...p(x, z + 1), ...p(x + 1, z), ...p(x + 1, z), ...p(x, z + 1), ...p(x + 1, z + 1)); data.push(.14, 0, .14, 0) }
  return { tris: new Float32Array(tris), data, stride: 2 }
}

await bakeProbes({ geometry: await geometry(), grid: CABIN_GRID, size: CABIN_SIZE, lamps: LAMPS, fires: FIRES, nearest: true, rays: Number(process.argv[2]) || 64, to: 'cabin/light.bin' })
process.exit(0)
