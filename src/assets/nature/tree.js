// The tree: the crowns of the three kinds (spruce, pine, birch), their trunks and leaf colours, and the wind that sways
// them. Only the model: where the trees stand and how they are drawn is world/nature.js (instanced) and
// world/scenery.js (merged chunk meshes with three LOD tiers).
import * as THREE from 'three/webgpu'
import { uniform, renderGroup, If, attribute, max, sin, cos, positionLocal, positionGeometry } from 'three/tsl'
import { standardMat } from '../../world/material.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// kinds by index: 0 spruce, 1 pine, 2 birch
export const SPRUCE = 0, PINE = 1, BIRCH = 2

// open-ended cone (no bottom cap) standing on y = 0
const openCone = (r, h, seg) => new THREE.ConeGeometry(r, h, seg, 1, true).translate(0, h / 2, 0)

// each kind's crown, its base at the ground (the trunk below it is drawn apart: trunkGeo)
export const crownGeos = () => [
  mergeGeometries([openCone(2.7, 4.6, 7).translate(0, 1.1, 0), openCone(2.1, 3.9, 7).translate(0, 3.2, 0), openCone(1.35, 3.2, 7).translate(0, 5.3, 0)]),
  mergeGeometries([new THREE.IcosahedronGeometry(2.3, 0).scale(1, .62, 1).translate(0, 6.6, 0), new THREE.IcosahedronGeometry(1.6, 0).scale(1, .6, 1).translate(.9, 7.6, .4)]),
  new THREE.IcosahedronGeometry(2.2, 0).scale(1, 1.3, 1).translate(0, 5, 0),
]
// mid-distance crowns (LOD 1: 5–8 tris each, no trunks)
export const lod1CrownGeos = () => [
  openCone(2.7, 7.5, 5).translate(0, 1.0, 0),
  new THREE.OctahedronGeometry(2.5, 0).scale(1, .8, 1).translate(0, 6.8, 0),
  new THREE.OctahedronGeometry(2.3, 0).scale(1, 1.35, 1).translate(0, 5, 0),
]
// far crowns (LOD 2: 4-sided open pyramids, 4 tris each, no trunks)
export const lod2CrownGeos = () => [
  openCone(2.9, 8.2, 4).translate(0, .4, 0),
  openCone(2.7, 7.4, 4).translate(0, 1.0, 0),
  openCone(2.5, 7.6, 4).translate(0, .8, 0),
]
// the leaf colours a crown of each kind is given one of
export const LEAVES = [[0x2c5a34, 0x24502d, 0x356a3c, 0x2f6038], [0x3b6b3a, 0x46773f, 0x355f33], [0x7fae4f, 0x8fbb5a, 0x6f9f45, 0x9cc062]]
// a unit trunk (radius 1 at its foot, height 1, open-ended 5-sided), scaled per tree by TRUNK_R and TRUNK_H; its colour per kind
export const trunkGeo = () => new THREE.CylinderGeometry(.7, 1, 1, 5, 1, true).translate(0, .5, 0)
export const TRUNK_H = [1.6, 6.2, 3.8], TRUNK_R = [.36, .3, .24]
export const BARK = [0x5b4330, 0x8a5a3a, 0xe8e6de]

// the wind's clock (advanced by the world each frame), and a crown material that sways with it: instanced crowns
// lean a little, more the higher up, each tree in its own phase
export const wind = uniform(0).setGroup(renderGroup)
export function swaying(mat) {
  mat.fx.sway = {
    key: 'tree-inst-sway',
    post(builder) {
      if (!builder.object?.isInstancedMesh) return
      const ph = positionLocal.x.mul(0.071).add(positionLocal.z.mul(0.053))
      const k = max(positionGeometry.y.sub(1.2), 0.0)
      positionLocal.x.addAssign(sin(wind.mul(1.3).add(ph)).mul(0.05).mul(k))
      positionLocal.z.addAssign(cos(wind.mul(1.05).add(ph.mul(1.3))).mul(0.035).mul(k))
    },
  }
  return mat
}
export const crownMat = () => swaying(standardMat({ roughness: .9, flatShading: true }))

// Material for merged non-instanced tree-chunk meshes (world/treechunks.js): vertex colours, flat shading, and
// optional wind sway driven by a per-vertex vec2 aSway (x: height weight, 0 on trunks; y: phase) gated by uSway
// (stored at mat.userData.uSway so quality switches can toggle sway live).
export function chunkTreeMat({ sway = true } = {}) {
  const mat = standardMat({ vertexColors: true, roughness: .92, flatShading: true })
  const uSway = uniform(sway ? 1 : 0).setGroup(renderGroup)
  mat.userData.uSway = uSway
  if (!sway) {
    mat.fx.sway = { key: 'treechunk' }
    return mat
  }
  mat.fx.sway = {
    key: 'treechunk-sway',
    pre() {
      const aSway = attribute('aSway', 'vec2')
      If(uSway.greaterThan(0.5).and(aSway.x.greaterThan(0.0)), () => {
        positionLocal.x.addAssign(sin(wind.mul(1.3).add(aSway.y)).mul(0.05).mul(aSway.x))
        positionLocal.z.addAssign(cos(wind.mul(1.05).add(aSway.y.mul(1.3))).mul(0.035).mul(aSway.x))
      })
    },
  }
  return mat
}

// how far each kind's crown reaches from its trunk, at scale 1 (to keep buildings out from under them)
export const CROWN_R = [2.7, 2.6, 2.3]
