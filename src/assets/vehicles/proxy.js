import * as THREE from 'three/webgpu'

// Shared by the high-poly Tinkercad vehicles (tanker.js, dumpTruck.js): lightweight box shadow proxies (inset slightly so they never expand the tanker's bounding box) and AABB raycasting
// so the high-poly Tinkercad meshes neither submit ~39K triangles to the shadow map nor brute-force raycast on hover
const SHADOW_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
SHADOW_MAT.userData.noSnow = true
SHADOW_MAT.userData.noGem = true
export function shadowBox(geo) {
  if (!geo.boundingBox) geo.computeBoundingBox()
  const { min, max } = geo.boundingBox, inset = .05
  const bg = new THREE.BoxGeometry(Math.max(.1, max.x - min.x - inset * 2), Math.max(.1, max.y - min.y - inset * 2), Math.max(.1, max.z - min.z - inset * 2))
  bg.translate((min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2)
  return bg
}
export const makeShadowProxy = bg => {
  const m = new THREE.Mesh(bg, SHADOW_MAT)
  m.castShadow = true; m.receiveShadow = false
  m.raycast = () => {}
  m.userData.noSnow = true; m.userData.noGem = true
  return m
}
const _inv = new THREE.Matrix4(), _ray = new THREE.Ray(), _pt = new THREE.Vector3()
export function boxRay(geo) {
  if (!geo.boundingBox) geo.computeBoundingBox()
  const bb = geo.boundingBox
  return function raycast(raycaster, intersects) {
    if (this.material === undefined || this.matrixWorld.determinant() === 0) return
    _inv.copy(this.matrixWorld).invert()
    _ray.copy(raycaster.ray).applyMatrix4(_inv)
    if (!_ray.intersectBox(bb, _pt)) return
    const pt = _pt.clone().applyMatrix4(this.matrixWorld)
    const distance = raycaster.ray.origin.distanceTo(pt)
    if (distance < raycaster.near || distance > raycaster.far) return
    intersects.push({ distance, point: pt, object: this })
  }
}
