// The player's cars parked at home, their noses towards the road: the Supra in the garage and the BMW on the drive. The
// map's own models (assets/vehicles/), the many parts of each made two meshes, the paint and the rest, in the home's
// light. They stand still: no beams, flames or steering. One that is away (story/cars.js) is hidden.
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { HOME_LAYOUT } from '../../world/home/homeplan.js'
import { playerCar } from '../vehicles/m5.js'
import { contactShadows } from './finish.js'
import { supraCar } from '../vehicles/supra.js'

const RED = new THREE.Color(0x8a1018), CLEAR = new THREE.Color(0xd5dde4)

const MODELS = { supra: supraCar, m5: playerCar }

// kind: 'supra' or 'm5'
export function buildParkedCar(S, kind) {
  const { x, y, z, w, d } = HOME_LAYOUT[kind], car = MODELS[kind](), { exterior, materials, rear } = car.userData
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
  const group = new THREE.Group(); group.name = 'home-' + kind
  for (const [parts, roughness, metalness] of [[paint, .25, .15], [rest, .3, .2]]) {
    const m = new THREE.Mesh(mergeGeometries(parts), S.light(S.plain({ vertexColors: true, roughness, metalness }), true))
    m.castShadow = m.receiveShadow = true
    group.add(m)
  }
  group.add(contactShadows([[x, y + .008, z, w * .67, d * .59, .75]]))
  return group
}
