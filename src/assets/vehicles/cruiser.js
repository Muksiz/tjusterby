// The raggare's yank: body, roof and the rest, its paint jobs, lamps and amber corners (drawn instanced on the cruise).
import * as THREE from 'three'
import { part, merge, box } from '../../world/kit.js'
import { paint, paint2, rest, front, rear } from './yank.js'

// Kreppelby's night cruise: long, low American cars, drawn in Tinkercad (yank.js, imported by
// scripts/model-import.js). Drawn instanced (vehicles.cruise), so the paint is in its own geometries: body and roof
// (white, tinted per car; this one has no roof of its own colour: cruiserRoof null) and the rest
const W = 0xffffff
const cruiserBody = paint, cruiserRoof = paint2, cruiserRest = rest
const CRUISER_PAINT = [[0xc8312a, 0xf4f4f2], [0x6cc0cc, 0xf4f4f2], [0xe8a8c4, 0xf4f4f2], [0x1d1f21, 0xc8312a], [0xf2d14a, 0x1d1f21],
  [0x3a7a5a, 0xf4f4f2], [0xf4f4f2, 0x2f6fb3], [0x7a2f5a, 0xf4f4f2], [0x2f4f8a, 0x9fd3ea], [0xe07a2a, 0xf4f4f2]]
const cruiserLamps = { front, rear }
// the amber flashers at the four corners, a part each (the glow sprites go where they are: AMBER_AT)
const AMBER = [
  part(box(.1, .12, .2), W, { x: 2.6, y: .7, z: .8 }),
  part(box(.1, .12, .2), W, { x: 2.6, y: .7, z: -.8 }),
  part(box(.1, .12, .2), W, { x: -2.63, y: .46, z: .82 }),
  part(box(.1, .12, .2), W, { x: -2.63, y: .46, z: -.82 }),
]
const centre = g => (g.computeBoundingBox(), g.boundingBox.getCenter(new THREE.Vector3()).toArray())
const AMBER_AT = AMBER.map(centre)
const cruiserAmber = merge(AMBER)
// where the headlights' beam starts and how far out the lamps are (the instanced cars' beam pair)
const CRUISER_BEAM = (() => { front.computeBoundingBox(); const b = front.boundingBox; return { front: b.max.x, z: Math.max(Math.abs(b.min.z), Math.abs(b.max.z)) * .75 } })()

export { W, cruiserBody, cruiserRoof, cruiserRest, CRUISER_PAINT, cruiserLamps, AMBER_AT, cruiserAmber, CRUISER_BEAM }
