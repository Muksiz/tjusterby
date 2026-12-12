// The low-loader trailer that carries the excavator.
import * as THREE from 'three/webgpu'
import { part, merge, box, MAT } from '../../world/kit.js'
import { wheels, lamps, vehicle } from './parts.js'
import { sideMarkers } from './lights.js'
import { hubs, addDetail, detailGeo } from './detail.js'

const lowboyDetail = detailGeo(hubs([-2.6, -3.7], 1, .42, .5))

// Box Schakt's low-loader (the dump trucks tow it to a building site with an excavator on it: vehicles.dumpers' kit): a
// low deck (its top at LOWBOY_DECK) between a gooseneck at the front, which rides on the truck, and two axles and the
// ramps at the back. Its middle is the origin, the gooseneck's tip LOWBOY_NOSE in front of it
export const LOWBOY_DECK = .95, LOWBOY_NOSE = 6.2
const lowboyGeo = merge([
  part(box(8.4, .35, 2.6), 0x3a3d40, { x: -.6, y: .6 }), part(box(8.4, .1, 2.5), 0x6b5a44, { x: -.6, y: .85 }),
  part(box(2.8, .5, 2.4), 0xf2b630, { x: 4.7, y: 1.55 }), part(box(1.2, 1.1, 2.4), 0xf2b630, { x: 3.4, y: 1.2, rz: .6 }),
  ...[1, -1].map(sd => part(box(8.4, .3, .12), 0xf2b630, { x: -.6, y: .62, z: sd * 1.32 })),
  ...[.7, -.7].map(z => part(box(1.8, .12, .8), 0x5d6468, { x: -5.6, y: .45, z, rz: -.42 })),
  ...wheels([-2.6, -3.7], 1, .42, .5),
])
const lowboyLamps = lamps(0, -4.85, 1, .75).rear
export const lowboy = () => {
  const g = vehicle(lowboyGeo); g.add(new THREE.Mesh(lowboyLamps, MAT.red))
  addDetail(g, lowboyDetail)
  sideMarkers(g, [[g, [[2.5, .62], [-.5, .62], [-4.6, .62]], 1.4], [g, [[5.5, 1.55]], 1.22]])
  return g
}
