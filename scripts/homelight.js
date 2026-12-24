// Bake the home's indirect light into public/home/light.bin (issue #425): paths traced from every probe of homelight.js
// through the rooms' and the garden's own geometry, one amount and direction for the open sky's light, one for the
// lamps', and an amount for the fires'. Run again when walls, windows, lamps or big furniture move.
//   bun scripts/homelight.js [rays a probe, 64]
import './lib/canvas-stub.js'
import { LEAF, bakeProbes } from './lib/probelight.js'
import { HOME_FIRES, HOME_LAMPS, LIGHT_GRID, LIGHT_SIZE, probeAt } from '../src/world/home/homelight.js'

// ---------- the scene as triangles for probelight.js ----------
async function geometry() {
  const { createSurfaces } = await import('../src/assets/home/surfaces.js')
  const S = createSurfaces({ size: 16 })
  const houses = [
    (await import('../src/assets/home/architecture.js')).buildHomeArchitecture(S).group,
    (await import('../src/assets/home/interior.js')).buildHomeInterior(S).group,
    (await import('../src/assets/home/backyard.js')).buildHomeBackyard(S, 0, true).group,
  ]
  const dog = o => !!o && (o.name === 'home-dog' || dog(o.parent))
  const tris = [], kind = [], albedo = [], v = Array.from({ length: 3 }, () => [0, 0, 0])
  for (const g of houses) {
    g.updateMatrixWorld(true)
    g.traverse(o => {
      const { position: P, color: C, finish } = o.geometry?.attributes ?? {}
      // (glass, lamps, flames and the grass let light by; what has no surface is one of those)
      if (!o.isMesh || !P || !finish || o.material.transparent || o.geometry.isInstancedBufferGeometry) return
      const at = o.geometry.index?.array ?? null
      if (o.material.emissive && o.material.emissive.getHex()) return
      if (/yard-(crops|blossom|litter|fruit|flowers)/.test(o.name) || dog(o)) return
      const m = o.matrixWorld.elements, leafy = /leaves|plants/.test(o.name) ? LEAF : 0
      for (let i = 0; i < (at?.length ?? P.count); i += 3) {
        const c0 = at ? at[i] : i
        for (let k = 0; k < 3; k++) { const j = at ? at[i + k] : i + k, x = P.getX(j), y = P.getY(j), z = P.getZ(j); v[k][0] = m[0] * x + m[4] * y + m[8] * z + m[12]; v[k][1] = m[1] * x + m[5] * y + m[9] * z + m[13]; v[k][2] = m[2] * x + m[6] * y + m[10] * z + m[14] }
        const [a, b, c] = v, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]
        // (what is smaller than a coin matters to nobody's shade, but to the time it takes)
        if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) < 1.5e-4) continue
        tris.push(...a, ...b, ...c); kind.push(leafy)
        albedo.push(Math.min(.82, C ? .25 * C.getX(c0) + .6 * C.getY(c0) + .15 * C.getZ(c0) : .4))
      }
    })
  }
  return { tris: new Float32Array(tris), data: albedo.flatMap((a, i) => [a, kind[i]]), stride: 2 }
}

const amounts = await bakeProbes({ geometry: await geometry(), grid: LIGHT_GRID, size: LIGHT_SIZE, lamps: HOME_LAMPS, fires: HOME_FIRES, rays: Number(process.argv[2]) || 64, to: 'home/light.bin' })
// how light it is in a few places
const say = (n, x, y, z) => { const f = (a, p) => { let best = 0; for (let i = 0; i < 200; i++) if (Math.abs(probeAt(LIGHT_GRID[a], Math.min(i, LIGHT_SIZE['xyz'.indexOf(a)] - 1)) - p) < Math.abs(probeAt(LIGHT_GRID[a], best) - p)) best = Math.min(i, LIGHT_SIZE['xyz'.indexOf(a)] - 1); return best }, i = (f('z', z) * LIGHT_SIZE[1] + f('y', y)) * LIGHT_SIZE[0] + f('x', x); console.log(n, 'sky', amounts[i * 9 + 3].toFixed(3), 'lamps', amounts[i * 9 + 7].toFixed(3), 'fire', amounts[i * 9 + 8].toFixed(3)) }
say('living', 2.5, 1.2, 3); say('kitchen', -2.8, 1.2, 1.5); say('bed', 2.4, 1.2, -3); say('bath', -2.5, 1.2, -2.6); say('sauna', -2.8, 1.5, -4.5); say('garage', 9, 1.2, 2); say('lawn', -8, 1, 0)
process.exit(0)
