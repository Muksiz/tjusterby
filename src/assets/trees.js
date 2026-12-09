// Tree and boulder models: the crowns of the three kinds (spruce, pine, birch), their trunks and leaf colours, and the
// wind that sways them. Only the models: where the trees stand and how they are drawn (instanced) is world/nature.js.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cyl, cone } from '../world/kit.js'

// kinds by index: 0 spruce, 1 pine, 2 birch
export const SPRUCE = 0, PINE = 1, BIRCH = 2

// each kind's crown, its base at the ground (the trunk below it is drawn apart: trunkGeo)
export const crownGeos = () => [
  mergeGeometries([cone(2.7, 4.6, 8).translate(0, 1.1, 0), cone(2.1, 3.9, 8).translate(0, 3.2, 0), cone(1.35, 3.2, 8).translate(0, 5.3, 0)]),
  mergeGeometries([new THREE.IcosahedronGeometry(2.3, 0).scale(1, .62, 1).translate(0, 6.6, 0), new THREE.IcosahedronGeometry(1.6, 0).scale(1, .6, 1).translate(.9, 7.6, .4)]),
  new THREE.IcosahedronGeometry(2.2, 1).scale(1, 1.3, 1).translate(0, 5, 0),
]
// the leaf colours a crown of each kind is given one of
export const LEAVES = [[0x2c5a34, 0x24502d, 0x356a3c, 0x2f6038], [0x3b6b3a, 0x46773f, 0x355f33], [0x7fae4f, 0x8fbb5a, 0x6f9f45, 0x9cc062]]
// a unit trunk (radius 1 at its foot, height 1), scaled per tree by TRUNK_R and TRUNK_H; its colour per kind
export const trunkGeo = () => cyl(.7, 1, 1, 6)
export const TRUNK_H = [1.6, 6.2, 3.8], TRUNK_R = [.36, .3, .24]
export const BARK = [0x5b4330, 0x8a5a3a, 0xe8e6de]

// the wind's clock (advanced by the world each frame), and a crown material that sways with it: instanced crowns
// lean a little, more the higher up, each tree in its own phase
export const wind = { value: 0 }
export function swaying(mat) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = wind
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  float ph = instanceMatrix[3].x * .071 + instanceMatrix[3].z * .053;
  float k = max(position.y - 1.2, 0.0);
  transformed.x += sin(uTime * 1.3 + ph) * .05 * k;
  transformed.z += cos(uTime * 1.05 + ph * 1.3) * .035 * k;
#endif`)
  }
  return mat
}
export const crownMat = () => swaying(new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }))

// a boulder (unit size, squashed and turned per rock) and the greys it comes in
export const rockGeo = () => new THREE.DodecahedronGeometry(1, 0)
export const rockMat = () => new THREE.MeshStandardMaterial({ color: 0x8d8e89, roughness: .95, flatShading: true })
export const ROCK = [0x8d8e89, 0x9a9690, 0x7d7f7c, 0xa39c8f]

// how far each kind's crown reaches from its trunk, at scale 1 (to keep buildings out from under them)
export const CROWN_R = [2.7, 2.6, 2.3]
