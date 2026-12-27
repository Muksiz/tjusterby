// The intro film's 745 (cinematics/game-intro/film/scene.js) with wheels that turn: the raggare's Volvo (raggare.js, volvo.js), its four
// wheels taken out of the body (they are merged into it) and put back each on a pivot of its own, at its hub, so the
// front pair can steer and all four roll. Also where its wheels are (AXLES, TRACK) for setting it on the road.
import * as THREE from 'three/webgpu'
import { part, merge } from '../../../src/world/kit.js'
import { shape } from '../../../src/assets/vehicles/shape.js'
import S from '../../../src/assets/vehicles/volvo.shapes.js'
import { AXLES, rest } from '../../../src/assets/vehicles/volvo.js'

// the axles (x: front, rear), the wheels' distance from the middle (z) and their radius (the hub's height)
export const [FRONT, REAR] = AXLES
export const WHEELBASE = FRONT - REAR, TRACK = .745, RADIUS = .323
// each wheel: its tyre and hub shapes (volvo.js), axle and side (-1 left, 1 right)
const WHEELS = [
  { tyre: S.body2, hub: S.body3, x: FRONT, side: -1 },
  { tyre: S.body4, hub: S.body5, x: FRONT, side: 1 },
  { tyre: S.body10, hub: S.body11, x: REAR, side: -1 },
  { tyre: S.body12, hub: S.body13, x: REAR, side: 1 },
]
const TYRE = 0x2b2e31, HUB = 0xa7adb1
// the front wheels' negative camber (radians: their tops leaning in), half a tyre's width, and how far out from the
// car's middle the front wings reach
export const CAMBER = .12, HALF_TYRE = .148, WING = .915
// how far in a front wheel is drawn when steered: its tyre's leading or trailing edge, swung out, kept inside the wing
export const tuck = steer => Math.max(0, TRACK + HALF_TYRE * Math.cos(steer) + RADIUS * Math.abs(Math.sin(steer)) - WING)

// the body without its wheels: every triangle with all three corners in a wheel's box left out (cut: how many)
export function bodyWithoutWheels(geo, boxes) {
  const p = geo.attributes.position, keep = [], inBox = (i) => boxes.some(b => b.containsPoint(new THREE.Vector3().fromBufferAttribute(p, i)))
  let cut = 0
  for (let t = 0; t < p.count / 3; t++) {
    if (inBox(t * 3) && inBox(t * 3 + 1) && inBox(t * 3 + 2)) { cut++; continue }
    keep.push(t)
  }
  const out = new THREE.BufferGeometry()
  for (const [k, a] of Object.entries(geo.attributes)) {
    const arr = new a.array.constructor(keep.length * 3 * a.itemSize)
    keep.forEach((t, j) => arr.set(a.array.subarray(t * 3 * a.itemSize, (t + 1) * 3 * a.itemSize), j * 3 * a.itemSize))
    out.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize))
  }
  return { geo: out, cut }
}

// The car (raggCar('volvo')) given wheels of its own: returns { wheels: [pivot, …] (front left, front right, rear
// left, rear right), set(steer, roll) } (steer: the front wheels' angle, radians to the left; roll: how far the car has
// gone, for the wheels' turn)
export function wheelsOf(car) {
  const body = car.children.find(o => o.isMesh && o.geometry === rest)
  if (!body) return null
  const geos = WHEELS.map(w => merge([part(shape(w.tyre), TYRE), part(shape(w.hub), HUB)]))
  const boxes = geos.map((g, i) => {
    g.computeBoundingBox()
    const w = WHEELS[i]
    return g.boundingBox.clone().translate(new THREE.Vector3(w.x, RADIUS, w.side * TRACK)).expandByScalar(.003)
  })
  body.geometry = bodyWithoutWheels(rest, boxes).geo
  const wheels = WHEELS.map((w, i) => {
    const pivot = new THREE.Group(), m = new THREE.Mesh(geos[i], body.material)
    m.castShadow = body.castShadow; m.receiveShadow = body.receiveShadow
    pivot.position.set(w.x, RADIUS, w.side * TRACK); pivot.rotation.order = 'YXZ'
    if (i < 2) pivot.rotation.x = -CAMBER * w.side
    pivot.add(m); car.add(pivot)
    return pivot
  })
  return {
    wheels,
    // (rear: how far the rear wheels have turned, when they are locked or spinning)
    set(steer, roll, rear = roll) {
      for (let i = 0; i < 4; i++) {
        if (i < 2) { wheels[i].rotation.y = steer; wheels[i].position.z = WHEELS[i].side * (TRACK - tuck(steer)) }
        // (rolling forwards: the top of the wheel going forwards)
        wheels[i].rotation.z = -(i < 2 ? roll : rear) / RADIUS
      }
    },
  }
}
