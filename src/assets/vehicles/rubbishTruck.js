// Lovisa's rubbish truck (sopbil): drawn in Tinkercad (sopbil.js: scripts/model-import.js --work-low), a pale grey
// compactor body with the wheelie bin on its sides, and work lamps on its roof and its corners, front and back, lit with its
// headlights. Its orange lamps sorted as the Skaanja's (tanker.js sortAmber): the low ones at its ends
// the indicators, the rest marker lamps, always lit. While it unloads at Valkom a heap of rubbish lies behind it
// (userData.hose, shown then). Only Lovisa has rubbish trucks: lovisa.js registers it (MODELS.sopbil) when that board is
// built, so the main game never loads it.
import { part, merge, box, MAT, mesh } from '../../world/kit.js'
import { vehicle } from './parts.js'
import { addBeams } from './lights.js'
import { sortAmber, shadowBox, lampsOf } from './tanker.js'
import { makeShadowProxy, boxRay } from './proxy.js'
import * as M from './sopbil.js'

const AMBER = sortAmber(M.blink, M.rest, M.rear)
M.rest.computeBoundingBox()
const BB = M.rest.boundingBox, SHADOW = shadowBox(M.rest)
// the beams from its headlights, the frontmost of its white lamps (not the work lamps on its roof and at its corners,
// lit with them: scripts/model-import.js --work-low), the right one (the left mirrors it)
const BEAM = (() => {
  const p = M.front.attributes.position, v = []
  for (let i = 0; i < p.count; i++) v.push([p.getX(i), p.getY(i), p.getZ(i)])
  const x = Math.max(...v.map(q => q[0])), F = v.filter(q => q[0] > x - .3)
  return { x: x - .05, y: F.reduce((a, q) => a + q[1], 0) / F.length, z: Math.max(...F.map(q => Math.abs(q[2]))) - .15 }
})()
// the heap it leaves behind its back while it unloads
const heapGeo = merge([part(box(1.4, .5, 1.8), 0x6b6a5e, { x: BB.min.x - .9, y: .25 }), part(box(.8, .35, 1.1), 0x5d5c52, { x: BB.min.x - 1.4, y: .55 })])

export const sopbil = () => {
  const g = vehicle(M.rest, { front: M.front, rear: M.rear }), body = g.children[0]
  body.castShadow = false
  g.add(makeShadowProxy(SHADOW))
  if (!globalThis.__ASSET_TRACE) body.raycast = boxRay(M.rest)
  addBeams(g, BEAM.x, BEAM.z, BEAM.y)
  g.userData.markers = lampsOf(g, AMBER)
  const heap = mesh(heapGeo, MAT.vc); heap.visible = false; g.add(heap)
  g.userData.hose = heap
  // (its axles: articulate steers it by them)
  g.userData.axles = M.AXLES
  return g
}
