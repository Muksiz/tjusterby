// Boat models: a sailboat (hull in a colour of its own, white sail) and a motorboat. Bows point along +x, the waterline
// at y = 0. Where they sail is world/nature.js (buildBoats).
import * as THREE from 'three'
import { part, merge, box, cyl, cone, mesh } from '../world/kit.js'

export function sailboat(color) {
  const g = merge([
    part(box(7, 1.3, 2.4), color, { y: -.3 }),
    part(cone(1.2, 2.4, 4), color, { x: 3.5, rz: -Math.PI / 2, y: .35, sz: .9 }),
    part(box(3, .8, 1.8), 0xf4f1ea, { x: -.6, y: 1 }),
    part(cyl(.1, .1, 11, 5), 0xdddddd, { x: .8, y: 1 }),
  ])
  const sail = new THREE.BufferGeometry()
  sail.setAttribute('position', new THREE.Float32BufferAttribute([.9, 1.8, 0, .9, 11.5, 0, -3, 1.8, 0, 1.1, 1.8, 0, 4.4, 1.6, 0, 1.1, 10.6, 0], 3))
  sail.computeVertexNormals()
  const grp = new THREE.Group()
  grp.add(mesh(g))
  const sm = new THREE.Mesh(sail, new THREE.MeshStandardMaterial({ color: 0xfbfaf4, side: THREE.DoubleSide, roughness: .8 }))
  sm.castShadow = true
  grp.add(sm)
  return grp
}

export function motorboat() {
  return mesh(merge([
    part(box(6, 1.2, 2.4), 0xf4f4f2, { y: -.4 }),
    part(cone(1.2, 2, 4), 0xf4f4f2, { x: 3, rz: -Math.PI / 2, y: .2 }),
    part(box(2.2, 1.1, 1.9), 0x2b5d8a, { x: -.4, y: .8 }),
    part(box(1.4, .7, 1.7), 0x9fd3ea, { x: .4, y: 1.1 }),
  ]))
}

// the hull colours a sailboat is painted in
export const HULLS = [0xf4f1ea, 0x2b5d8a, 0xc8312a, 0x1f3a2e]
