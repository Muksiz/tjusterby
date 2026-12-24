// The player's Supra, parked in the garage at home, backed in: the car of the map (assets/vehicles/supra.js), its many
// parts made two meshes, the paint and the rest, in the home's own light. It stands still: no beams, flames or steering.
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { HOME_LAYOUT } from '../../world/homeplan.js'
import { supraCar } from '../vehicles/supra.js'

const RED = new THREE.Color(0x8a1018), CLEAR = new THREE.Color(0xd5dde4)

export function buildGarageCar(S) {
  const { x, y, z } = HOME_LAYOUT.supra, car = supraCar(), { exterior, materials, rear } = car.userData
  car.position.set(x, y, z); car.rotation.y = -Math.PI / 2; car.updateMatrixWorld(true)
  const paint = [], rest = []
  exterior.traverse(o => {
    if (!o.isMesh) return
    const from = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, g = new THREE.BufferGeometry()
    for (const k of ['position', 'normal', 'color']) g.setAttribute(k, from.attributes[k].clone())
    // (the lamps are out: coloured glass)
    if (!Object.values(materials).includes(o.material)) { const c = o.material === rear ? RED : CLEAR, a = g.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b) }
    (o.material === materials.paint ? paint : rest).push(g.applyMatrix4(o.matrixWorld))
  })
  const group = new THREE.Group(); group.name = 'home-supra'
  for (const [parts, roughness, metalness] of [[paint, .25, .15], [rest, .3, .2]]) {
    const m = new THREE.Mesh(mergeGeometries(parts), S.light(S.plain({ vertexColors: true, roughness, metalness }), true))
    m.castShadow = m.receiveShadow = true
    group.add(m)
  }
  return group
}
