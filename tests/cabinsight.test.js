// What is drawn in the cabin on Emsalö: every room one can look into from another is in its `sees`
// (src/world/cabin/cabinplan.js), so no wall comes and goes as one walks and turns. Rays through the real walls
// (src/assets/cabin/architecture.js) find what can be seen; the furniture is left out, as it only hides.
import { expect, test } from 'bun:test'
import '../scripts/lib/canvas-stub.js'
import { Builder } from '../src/assets/cabin/kit.js'
import { buildCabinShell } from '../src/assets/cabin/architecture.js'
import { ROOMS, ceilingAt, onStair, roomAt } from '../src/world/cabin/cabinplan.js'
import { WALKER, createEnv } from '../src/world/cabin/cabinwalk.js'
import { tracer, tree } from '../scripts/lib/lighttrace.js'

// the walls as triangles, each with its room's number, and whether it is thin and seen from both sides
function shell() {
  const B = new Builder(), tris = [], data = [], names = []
  buildCabinShell(B)
  for (const { room, list, geo } of B.finish()) {
    if (list === 'glass') continue
    if (!names.includes(room)) names.push(room)
    const P = geo.attributes.position.array, I = geo.index.array
    for (let i = 0; i < I.length; i += 3) {
      for (let k = 0; k < 3; k++) { const j = I[i + k] * 3; tris.push(P[j], P[j + 1], P[j + 2]) }
      data.push(names.indexOf(room), +(list === 'leaf' || list === 'shade'))
    }
  }
  return { names, trace: tracer(tree({ tris: new Float32Array(tris), data, stride: 2 })) }
}

test('a room that can be looked into from where one stands is drawn', () => {
  const { names, trace } = shell(), env = createEnv(), p = { x: 0, z: 0 }, missing = {}, seen = {}
  for (const [id, room] of Object.entries(ROOMS)) {
    const [x0, x1, z0, z1] = room.box
    for (let i = 0; i < 2500; i++) {
      // (somewhere in the room where the walker fits, the eyes anywhere from a crouch to a tall jump)
      const x = x0 + Math.random() * (x1 - x0), z = z0 + Math.random() * (z1 - z0), up = onStair(x, z), y = env.floorAt(x, z, up && id === 'hall' ? 2.2 : room.y)
      if (roomAt(x, z, y) !== id || y > room.y + (up ? 2.3 : 1.3)) continue
      p.x = x; p.z = z; (room.y > 2 ? env.upper : env.ground).push(x, z, WALKER.r - .02, p, y + .1)
      if (Math.hypot(p.x - x, p.z - z) > .001) continue
      for (let k = 0; k < 16; k++) {
        const o = [x, Math.min(y + .9 + Math.random() * .9, ceilingAt(x, z, y) - .07), z], dy = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, q = Math.sqrt(1 - dy * dy), d = [Math.cos(a) * q, dy, Math.sin(a) * q]
        // through the backs of walls, which aren't drawn, to the first face turned this way
        for (let n = 0; n < 12 && trace.cast(...o, ...d, 60, false); n++) {
          const { t, i: hit, back } = trace.hit, to = names[trace.info[hit * 2]]
          if (back && !trace.info[hit * 2 + 1]) { for (let j = 0; j < 3; j++) o[j] += d[j] * (t + 1e-4); continue }
          if (to !== id && to !== 'ute') { (seen[id] ??= new Set()).add(to); if (!room.sees.includes(to)) missing[`${id} -> ${to}`] = (missing[`${id} -> ${to}`] ?? 0) + 1 }
          break
        }
      }
    }
  }
  expect(missing).toEqual({})
  // (the rays do go through the doors)
  for (const id of ['stuga', 'kok', 'hall']) expect(seen[id].size).toBeGreaterThan(1)
})
