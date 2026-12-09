// A gull: a body and two wings (gull.L, gull.R, flapped by turning them about x), facing +x. Where it flies is
// world/nature.js (buildGulls).
import * as THREE from 'three'

// one wing and one material shared by every gull
let shared = null
export function gull() {
  if (!shared) {
    const wing = new THREE.BufferGeometry()
    wing.setAttribute('position', new THREE.Float32BufferAttribute([.5, 0, 0, -.5, 0, 0, -.4, 0, 3], 3))
    wing.computeVertexNormals()
    shared = { wing, mat: new THREE.MeshStandardMaterial({ color: 0xf5f5f2, side: THREE.DoubleSide, roughness: .8 }) }
  }
  const { wing, mat } = shared, g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.35, 1.4, 2, 6).rotateZ(Math.PI / 2), mat)
  const L = new THREE.Mesh(wing, mat), R = new THREE.Mesh(wing, mat)
  R.scale.z = -1
  g.add(body, L, R)
  g.scale.setScalar(1.1)
  return Object.assign(g, { L, R })
}
