// The tractor: drawn in Tinkercad (traktor.js: scripts/model-import.js --work), red, with headlights in its bonnet and work
// lamps on the front of its cab's roof, both lit as headlights (warm, as an older machine's), tail lights on its rear
// fenders. Its orange indicators are drawn unlit: tractors don't signal here. The beams from the bonnet's headlights.
import { merge } from '../../world/kit.js'
import { vehicle } from './parts.js'
import { addBeams } from './lights.js'
import { shadowBox } from './tanker.js'
import { makeShadowProxy, boxRay } from './proxy.js'
import * as M from './traktor.js'

const body = merge([M.rest, M.blink].filter(Boolean))
const SHADOW = shadowBox(M.rest)
// the beams: from the frontmost of its white lamps (the bonnet's, not the roof's), the right one (the left mirrors it)
const BEAM = (() => {
  const p = M.front.attributes.position, v = []
  for (let i = 0; i < p.count; i++) v.push([p.getX(i), p.getY(i), p.getZ(i)])
  const x = Math.max(...v.map(q => q[0])), F = v.filter(q => q[0] > x - .3)
  return { x: x - .05, y: F.reduce((a, q) => a + q[1], 0) / F.length, z: Math.max(...F.map(q => Math.abs(q[2]))) - .1 }
})()

export const traktor = () => {
  const g = vehicle(body, { front: M.front, rear: M.rear }, true), b = g.children[0]
  b.castShadow = false
  g.add(makeShadowProxy(SHADOW))
  if (!globalThis.__ASSET_TRACE) b.raycast = boxRay(M.rest)
  addBeams(g, BEAM.x, BEAM.z, BEAM.y, true)
  // (its axles: articulate steers it by them)
  g.userData.axles = M.AXLES
  return g
}
