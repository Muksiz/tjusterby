// The player's cars press down what grows where they stand (plants.js, crops.js), so no grass or grain comes up through
// the floor, into the driver's view. Each car is a rectangle and the plane of its floor in a few uniforms; the plants'
// vertex shader puts whatever is inside the rectangle and over the plane down on it. Nothing is written per plant.
import * as THREE from 'three/webgpu'
import { uniform, renderGroup, positionLocal, float, abs, min, mix, smoothstep, dot, vec2 } from 'three/tsl'

// a car's rectangle in the map's units, wide enough for any of the cars (mid: how far ahead of its origin the middle is);
// soft: what stands this near it leans away; floor: how far over the wheels' foot the plants may reach. A bicycle presses
// only what is under it (BIKE: the same, as shares of a car's)
export const PRESS = { mid: .2, half: 2.55, side: 1, soft: .4, floor: .12 }
const BIKE = { half: .3, side: .16 }
const NOWHERE = 1e6

// at: x, z of the rectangle's middle, and its unit heading; plane: the floor's height there, and its slope along x and z
const slots = [0, 1].map(() => ({
  at: uniform(new THREE.Vector4(0, 0, 1, 0)).setGroup(renderGroup),
  plane: uniform(new THREE.Vector4(NOWHERE, 0, 0, 0)).setGroup(renderGroup),
  // (its half length and half width)
  size: uniform(new THREE.Vector2(PRESS.half, PRESS.side)).setGroup(renderGroup),
}))
export const pressedSlots = slots

const _nose = new THREE.Vector3(), _up = new THREE.Vector3()
// every frame, once the cars stand where they are drawn: models, the cars' (null for one not made yet); scene, the
// plants'. A car in another scene or not shown presses nothing
export function pressPlants(models, scene) {
  for (let i = 0; i < slots.length; i++) {
    const m = models[i], { at, plane, size } = slots[i], bike = m?.userData.ride === 'bike' || m?.userData.moto
    _up.set(0, 1, 0)
    if (m) _up.applyQuaternion(m.quaternion)
    // (one on its side or its roof has no floor to press with)
    if (!m || !m.visible || m.parent !== scene || _up.y < .5) { plane.value.set(NOWHERE, 0, 0, 0); continue }
    _nose.set(1, 0, 0).applyQuaternion(m.quaternion)
    const l = Math.hypot(_nose.x, _nose.z), p = m.position, sx = -_up.x / _up.y, sz = -_up.z / _up.y
    const dx = _nose.x * PRESS.mid, dz = _nose.z * PRESS.mid
    size.value.set(PRESS.half * (bike ? BIKE.half : 1), PRESS.side * (bike ? BIKE.side : 1))
    at.value.set(p.x + dx, p.z + dz, _nose.x / l, _nose.z / l)
    plane.value.set(p.y + PRESS.floor + sx * dx + sz * dz, sx, sz, 0)
  }
}

// in a plant material's post(), last of all: positionLocal is where the vertex stands on the map
export function pressedDown() {
  for (const { at, plane, size } of slots) {
    const d = positionLocal.xz.sub(at.xy).toVar()
    const along = abs(dot(d, at.zw)).sub(size.x), across = abs(dot(d, vec2(at.w.negate(), at.z))).sub(size.y)
    const inside = smoothstep(float(0), float(PRESS.soft), along.max(across)).oneMinus()
    const floor = plane.x.add(dot(d, plane.yz))
    positionLocal.y.assign(mix(positionLocal.y, min(positionLocal.y, floor), inside))
  }
}
