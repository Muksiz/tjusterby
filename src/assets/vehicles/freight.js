// The freight train: a diesel locomotive and a tank wagon.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl } from '../../world/kit.js'
import { lamps, vehicle } from './parts.js'
import { addBeams } from './lights.js'

// Neste's freight: a dark diesel loco and tank wagons
const freightLocoGeo = merge([
  part(box(12.6, 3.2, 3.1), 0x2b3a2f, { y: .75 }), part(box(4, 1.2, 3.12), 0x24313a, { x: 4.2, y: 2.4 }),
  part(box(12.62, .45, 3.12), 0xe4b45c, { y: 1.2 }), part(box(2.4, .7, 2.6), 0x333333, { x: 4.4, y: .1 }), part(box(2.4, .7, 2.6), 0x333333, { x: -4.4, y: .1 }),
])
const tankGeo = merge([
  part(box(12.4, .5, 2.6), 0x333333, { y: .55 }),
  part(new THREE.CylinderGeometry(1.45, 1.45, 11.6, 14).rotateZ(Math.PI / 2), 0x3b4a52, { y: 2.45 }),
  part(new THREE.CylinderGeometry(1.47, 1.47, 1.2, 14).rotateZ(Math.PI / 2), 0xe4b45c, { y: 2.45 }),
  part(cyl(.5, .5, .5, 8), 0x2a2f33, { y: 3.9 }),
  part(box(2.4, .7, 2.6), 0x333333, { x: 4.4, y: .1 }), part(box(2.4, .7, 2.6), 0x333333, { x: -4.4, y: .1 }),
])
export const freight = loco => { const g = vehicle(loco ? freightLocoGeo : tankGeo, loco ? lamps(6.35, -6.35, 1, 1.1) : null, true); if (loco) addBeams(g, 6.35, 1, 1.1, true); return g }

export { freightLocoGeo, tankGeo }
