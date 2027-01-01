// The player's vehicle parked at home, on the gravel before the garage, its nose towards the road. The map's own model (assets/vehicles/), its many parts made two meshes, the paint and the rest, in the home's
// light; Näste's own (nasterides.js, loaded when one stands here) keep their parts. It stands still: no beams, flames or steering. When it is away (story/cars.js) it is hidden.
import * as THREE from 'three/webgpu'
import { attribute } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { HOME_LAYOUT } from '../../world/home/homeplan.js'
import { contactShadows } from './finish.js'
import { avantCar } from '../vehicles/avant.js'
import { playerCar } from '../vehicles/m5.js'
import { passatCar } from '../vehicles/passat.js'
import { s1000rrBike } from '../vehicles/s1000rr.js'
import { supraCar } from '../vehicles/supra.js'

const RED = new THREE.Color(0x8a1018), CLEAR = new THREE.Color(0xd5dde4)

const MODELS = { passat: passatCar, m5: playerCar, supra: supraCar, avant: avantCar, s1000rr: s1000rrBike }

// one of Näste's, in the home's light
async function buildParkedRide(S, kind, hue) {
  const { RIDES } = await import('../vehicles/nasterides.js')
  const { x, y, z, w, d, ahead = 0, size = 1 } = HOME_LAYOUT[kind], car = RIDES[kind](hue), u = car.userData, { paint, glass, stick } = u.materials
  const own = new Map([
    [paint, S.light(S.plain({ vertexColors: true, metalness: .05 }), true)],
    [glass, S.light(S.plain({ color: 0x0c1214, roughness: .06, transparent: true, opacity: .45, depthWrite: false }), true)],
    [stick, S.light(S.plain({ map: stick.map, alphaTest: .5, roughness: .45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), true)],
  ])
  own.get(paint).roughnessNode = attribute('look', 'vec2').x.oneMinus().mul(.75).add(.2)
  // (the truck is the map's tanker, in that one's materials: its colours are in its corners, but for the cab's paint)
  const like = m => { if (!own.has(m)) own.set(m, S.light(S.plain({ vertexColors: true, color: m.color.clone(), roughness: .4, metalness: .1 }), true)); return own.get(m) }
  for (const o of [...u.beam, ...u.flare]) o.removeFromParent()
  // (always seen near)
  car.traverse(o => { if (o.isLOD) { o.autoUpdate = false; o.levels[1].object.visible = false } if (own.has(o.material) || o.isMesh && o.material.vertexColors) o.material = like(o.material) })
  u.rear.emissiveIntensity = 0
  u.tilt({ lean: -.09, tip: 0, up: 0, dive: 0, sway: 0 }); u.roll?.(0, .3, false)
  car.position.set(x, y, z + ahead); car.rotation.y = -Math.PI / 2; car.scale.setScalar(size)
  const group = new THREE.Group(); group.name = 'home-' + kind
  if (u.repaint) group.userData.repaint = i => { u.repaint(i); u.painted.material = like(u.painted.material) }
  group.add(car, contactShadows([[x, y + .008, z, w * .67, d * .59, kind === 'bike' ? .35 : .75]]))
  return group
}

// kind: one of homeplan.js CARS; hue: a truck's colour (tanker.js tankerPaint; userData.repaint(i) changes it)
export async function buildParkedCar(S, kind, hue = 0) {
  if (!MODELS[kind]) return buildParkedRide(S, kind, hue)
  const { x, y, z, w, d } = HOME_LAYOUT[kind], car = MODELS[kind](), { exterior, materials, rear, reflective = [] } = car.userData
  car.userData.tilt?.({ lean: -.11, tip: 0, up: 0 })
  car.userData.roll?.(0, .26, false)
  car.position.set(x, y, z); car.rotation.y = -Math.PI / 2; car.updateMatrixWorld(true)
  const paint = [], rest = []
  exterior.traverse(o => {
    if (!o.isMesh || !o.visible) return
    const from = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, g = new THREE.BufferGeometry()
    for (const k of ['position', 'normal', 'color']) g.setAttribute(k, from.attributes[k].clone())
    // (the lamps are out: coloured glass)
    if (!Object.values(materials).includes(o.material) && !reflective.includes(o.material)) { const c = o.material === rear ? RED : CLEAR, a = g.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b) }
    (o.material === materials.paint ? paint : rest).push(g.applyMatrix4(o.matrixWorld))
  })
  const group = new THREE.Group(); group.name = 'home-' + kind
  for (const [parts, roughness, metalness] of [[paint, .25, .15], [rest, .3, .2]]) {
    const m = new THREE.Mesh(mergeGeometries(parts), S.light(S.plain({ vertexColors: true, roughness, metalness }), true))
    m.castShadow = m.receiveShadow = true
    group.add(m)
  }
  group.add(contactShadows([[x, y + .008, z, w * .67, d * .59, kind === 's1000rr' ? .48 : .75]]))
  return group
}

// The same car somewhere else: its middle at (x, y, z), its nose towards -z when ry is 0
export async function parkCarAt(S, kind, { x, y, z, ry = 0, paint = 0 }) {
  const car = await buildParkedCar(S, kind, paint), at = HOME_LAYOUT[kind], group = new THREE.Group()
  car.position.set(-at.x, -at.y, -at.z)
  group.name = car.name; group.position.set(x, y, z); group.rotation.y = ry + Math.PI
  return group.add(car)
}
