// The refinery by day (src/world/oil/oilworld.js day:, src/assets/oil/day.js): no lamps lit outdoors, the flares smoke
// instead of burning, and what drives has its shadow with it. How it looks: scripts/look.js --in raffinaderi --time day.
import { json, make, near, run } from './resumeworlds.js'
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { FLARE_AT, indoorsAt } from '../src/world/oil/oilplan.js'

// (the trucks on their rounds the same each time)
let a, was = Math.random
beforeAll(async () => { let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; a = await make('../src/world/oil/oilworld.js', 'buildOilWorld', { day: true }) }, 180e3)
afterAll(() => { Math.random = was; a.dispose() })
const every = f => { const list = []; a.scene.traverse(o => { if (f(o)) list.push(o) }); return list }
const spots = m => { const b = m.geometry.attributes.iAt, out = []; for (let i = 0; i < b.count; i++) out.push([b.getX(i), b.getY(i), b.getZ(i), b.getW(i)]); return out }

test('nothing is lit outdoors but what burns, and the flares are smoke alone', () => {
  run(a)
  const smoke = every(o => o.name === 'flare smoke'); expect(smoke).toHaveLength(1)
  for (const f of FLARE_AT) expect(spots(smoke[0]).filter(p => Math.hypot(p[0] - f.x, p[2] - f.z) < 1).length).toBeGreaterThan(9)
  // (every other thing that is many small ones: no lamp, halo or flame has its place at a flare's mouth)
  const others = every(o => o.name !== 'flare smoke' && o.material?.blending === 2 && o.geometry.attributes.iAt); expect(others.length).toBeGreaterThan(1)
  for (const m of others) for (const [x, y, z] of spots(m)) expect(FLARE_AT.some(f => Math.hypot(x - f.x, y - f.y, z - f.z) < 12)).toBe(false)
  const lamps = others.find(m => m.name === 'lamps'); expect(lamps).toBeDefined()
  expect(spots(lamps).filter(([x, y, z]) => !indoorsAt(x, z, y - .5))).toEqual([])
})
test('a van has its shadow under it, where it is driven too', () => {
  const shade = every(o => o.name === 'vehicle shades')[0], van = a.rides.list.find(q => q.kind === 'van')
  const under = () => spots(shade).some(p => Math.hypot(p[0] - van.x, p[2] - van.z) < .01)
  a.look(van.x + 4, van.z, 0, 0); run(a); expect(under()).toBe(true)
  a.ride('van', 0, { x: van.x + 1.5, z: van.z, h: van.h }); run(a); expect(under()).toBe(true)
  const kept = json(a.keep()), was = a.state(); a.back(kept); run(a); near(a.state(), was)
})
test('a parked truck that is taken gets its shadow with it, tractor and trailer', () => {
  const shade = every(o => o.name === 'vehicle shades')[0], q = a.rides.list.find(q => q.kind === 'truck'), big = shade.geometry.attributes.iBig
  // (on its own line, from its nose to its trailer's tail: a truck on its round may pass beside it)
  const long = () => spots(shade).filter(([x, , z], i) => {
    const dx = x - q.x, dz = z - q.z, c = Math.cos(q.h), s = Math.sin(q.h), along = dx * c - dz * s
    return big.getX(i) > 5.3 && Math.abs(dx * s + dz * c) < 1.5 && along > -12 && along < 6
  }).length
  // (in its place it is in the picture of what stands: day.js drawShadows)
  a.look(q.x + 4, q.z + 4, 0, 0); run(a); expect(long()).toBe(0)
  a.ride('truck', 0); run(a); expect(long()).toBe(2)
})
