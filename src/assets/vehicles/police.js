// The police's van, a "Maija": white and blue with POLIS on its sides, drawn in Tinkercad (scripts/model-import.js,
// polis.js). Its light bar: a blue lamp at either end (userData.blue), flashing in turn (blueLights), and white ones
// between them, lit steadily.
import * as THREE from 'three/webgpu'
import { MAT } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { vehicle } from './parts.js'
import { addBeams, BLINK_OFF } from './lights.js'
import { splitTris } from './shape.js'
import { rest, front, rear, drl, blink } from './polis.js'

const BLUE_OFF = standardMat({ color: 0x2a6bff, emissive: 0x2a6bff, emissiveIntensity: .2 }), BLUE_ON = standardMat({ color: 0x2a6bff, emissive: 0x2a6bff, emissiveIntensity: 3 })
BLUE_OFF.userData.noSnow = BLUE_ON.userData.noSnow = true
// (the blue lamps are the only things over the roof this far out)
const ROOF = 2.02
let split = null

export function policeVan() {
  split ??= splitTris(rest, (x, y, z) => y > ROOF && Math.abs(z) > .4 ? z > 0 ? 'right' : 'left' : 'body')
  const g = vehicle(split.body, { front, rear }, true)
  front.computeBoundingBox()
  const bb = front.boundingBox
  addBeams(g, bb.max.x - .1, bb.max.z - .3, (bb.min.y + bb.max.y) / 2, true)
  g.add(new THREE.Mesh(drl, MAT.drl), new THREE.Mesh(blink, BLINK_OFF))
  g.userData.blue = [split.left, split.right].map(geo => new THREE.Mesh(geo, BLUE_OFF))
  g.add(...g.userData.blue)
  return g
}
// its blue lamps at time t: one, then the other, about twice a second (still: both lit, for reduced motion)
export function blueLights(g, t, still = false) {
  const left = Math.sin(t * 12) > 0
  g.userData.blue.forEach((m, i) => { m.material = still || (i === 0) === left ? BLUE_ON : BLUE_OFF })
}
