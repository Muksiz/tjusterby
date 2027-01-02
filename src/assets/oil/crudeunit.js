// The small distillation unit by the bridge (world/oil/oilcrude.js) as a model on its own, round the column's foot: for the film
// that explains it. The game draws the same shapes as parts of the refinery (world/oil/oilworld.js).
import * as THREE from 'three/webgpu'
import { crudeUnit } from '../../world/oil/oilcrude.js'
import { createSite } from '../../world/oil/oilkit.js'
import { partModel } from '../../world/oil/oilparts.js'
import { bufGeometry } from './geometry.js'

// material: what it is all drawn with (position, nrm, col and aux: geometry.js bufGeometry), grate: the walkways' gratings, which want
// holes in them; ground: with its paving, number plates and board. A group with one mesh for each part (column, furnace...), named after
// it. userData.site has what isn't shapes: signs, lamps, fires, steams, panes and screens, each in the unit's own metres.
export function buildCrudeUnit(material, { grate = material, ground = false } = {}) {
  const s = createSite(), g = new THREE.Group(); crudeUnit(s, { ground })
  // (what the game draws only from near, parts.js, is part of the model here)
  s.chunk('crudeparts'); for (const { name, m } of s.parts) s.place(partModel(name), m[9], m[10], m[11], m.slice(0, 3), m.slice(3, 6), m.slice(6, 9))
  for (const [name, c] of s.chunks) for (const k of ['main', 'fine', 'grate']) if (c[k]?.m) { const m = new THREE.Mesh(bufGeometry(c[k]), k === 'grate' ? grate : material); m.name = k === 'main' ? name : `${name}-${k}`; g.add(m) }
  g.userData.site = s
  return g
}
