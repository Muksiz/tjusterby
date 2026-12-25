// The tree: the crowns of the three kinds (spruce, pine, birch), their trunks and leaf colours, and the wind that sways
// them. Only the model: where the trees stand and how they are drawn is world/nature.js (instanced) and
// world/scenery.js (merged chunk meshes with three LOD tiers).
import * as THREE from 'three/webgpu'
import { uniform, renderGroup, If, attribute, max, dot, mix, instanceIndex, positionLocal, positionGeometry } from 'three/tsl'
import { standardMat } from '../../world/material.js'
import { TRUNK_R } from '../../world/forest.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// kinds by index: 0 spruce, 1 pine, 2 birch
export const PINE = 1, BIRCH = 2 // (0: a spruce)

// open-ended cone (no bottom cap) standing on y = 0
const openCone = (r, h, seg) => new THREE.ConeGeometry(r, h, seg, 1, true).translate(0, h / 2, 0)

// Stagger the whorls so the lower boughs show between the drooping tips above. Each is closed underneath, on its own rim:
// whoever stands below sees the boughs' dark undersides, not the sky through them with the far tips afloat in it.
function whorl(r, y, h, tips, turn) {
  const g = openCone(r, h, tips * 2), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > h / 2) continue
    const k = Math.round(g.attributes.uv.getX(i) * tips * 2) % (tips * 2)
    const w = k % 2 ? .72 : .96 + .04 * Math.cos(k * 4 + turn)
    p.setXYZ(i, p.getX(i) * w, k % 2 ? h * .21 : h * .04 * Math.sin(k + turn), p.getZ(i) * w)
  }
  // (the normals first: the rim keeps the boughs' own)
  g.computeVertexNormals()
  const idx = [...g.index.array], n = tips * 2, rim = k => n + 1 + k % n
  for (let k = 0; k < n; k += 2) {
    idx.push(rim(k), rim(k + n - 1), rim(k + 1)) // a tip, up to the notches on either side of it
    if (k && k < n - 2) idx.push(rim(1), rim(k + 3), rim(k + 1)) // and the flat between the notches
  }
  g.setIndex(idx)
  return g.rotateY(turn).translate(0, y, 0)
}

// Shade the lower boughs and sunlit tips in the template. The airport multiplies these by instance colour,
// the forest bakes them into its existing colour bytes. Keep even the darkest birch inside seasons.js's range.
function shade(g, base, gain) {
  const p = g.attributes.position, col = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const light = base + gain * p.getY(i)
    col.fill(light, 3 * i, 3 * i + 3)
  }
  return g.setAttribute('color', new THREE.BufferAttribute(col, 3))
}

function shadeCrown(g, kind) {
  if (kind === BIRCH) return shade(g, .96, .03)
  if (kind === PINE) return shade(g, .46, .087)
  return shade(g, .65, .068)
}

const cluster = (x, y, z, r, h, turn, small = false) => {
  const g = small ? new THREE.OctahedronGeometry(1) : new THREE.IcosahedronGeometry(1)
  return g.rotateZ(.24).scale(r, h, r).rotateY(turn).translate(x, y, z)
}

// Pine has a high, flat fan of needles. Birch has a taller central leader and hanging side sprays.
export const crownGeos = () => [
  mergeGeometries([
    whorl(2.7, 1, 3.4, 6, 0), whorl(2.34, 2.32, 3.3, 5, .47),
    whorl(1.95, 3.61, 3.1, 5, 1), whorl(1.5, 4.93, 2.85, 4, .18), whorl(1, 6.18, 2.32, 4, .86),
  ]),
  mergeGeometries([
    cluster(0, 6.42, 0, 1.83, 1.22, .45), cluster(.34, 7.59, -.22, 1.52, .97, 1.2),
    cluster(-1.22, 6.96, -.4, 1.01, .81, .1, true), cluster(.96, 6.53, 1, .91, .78, 1.5, true),
    cluster(.73, 6.07, -1.05, 1, .72, .64, true),
  ]),
  mergeGeometries([
    cluster(0, 4.55, 0, 1.86, 2.34, .15), cluster(-.23, 6.35, .18, 1.41, 1.85, .91),
    cluster(1.16, 5.13, .32, .98, 1.85, .4, true), cluster(-.84, 4.36, .86, .98, 1.78, 1.7, true),
    cluster(-.5, 4.94, -1.03, 1, 1.87, .1, true),
  ]),
].map(shadeCrown)

// Mid-distance crowns: keep a stepped spruce and the two different broad silhouettes without trunks.
export const lod1CrownGeos = () => [
  mergeGeometries([openCone(2.7, 5.3, 4).translate(0, 1, 0), openCone(1.8, 4.4, 4).rotateY(.7).translate(0, 4.1, 0)]),
  cluster(0, 6.8, 0, 2.5, 2, .5, true),
  cluster(0, 5, 0, 2.3, 3.1, .2, true),
].map(shadeCrown)
// far crowns (LOD 2: 4-sided open pyramids, 4 tris each, no trunks)
export const lod2CrownGeos = () => [
  openCone(2.9, 8.2, 4).translate(0, .4, 0),
  openCone(2.7, 7.4, 4).translate(0, 1.0, 0),
  openCone(2.5, 7.6, 4).translate(0, .8, 0),
].map(shadeCrown)
// the leaf colours a crown of each kind is given one of
export const LEAVES = [[0x2c5a34, 0x24502d, 0x356a3c, 0x2f6038], [0x3b6b3a, 0x46773f, 0x355f33], [0x7fae4f, 0x8fbb5a, 0x6f9f45, 0x9cc062]]
// a unit trunk (radius 1 at its foot, height 1, open-ended 5-sided), scaled per tree by TRUNK_R and TRUNK_H; its colour per
// kind. forks: the two boughs, which nobody sees on a spruce (inside its crown)
export function trunkGeo(forks = true) {
  // Shape the forks at a typical height of 16 trunk radii, then normalise the whole trunk for instancing.
  const stem = new THREE.CylinderGeometry(.56, 1, 16, 5, 1, true).translate(0, 8, 0)
  const fork = (y, turn) => openCone(.55, 5.2, 3).rotateZ(-.72).rotateY(turn).translate(0, y, 0)
  return shade(mergeGeometries(forks ? [stem, fork(10.3, .7), fork(11.9, 3.2)] : [stem]).scale(1, 1 / 16, 1), .48, .52)
}
// (a spruce's goes up through the underside of its lowest boughs, its forks above that)
export const TRUNK_H = [2.6, 6.2, 3.8]
export { TRUNK_R }
export const BARK = [0x5b4330, 0x8a5a3a, 0xe8e6de]

// Grass keeps its own clock. Tree crowns blend two slow waves shared by both boards.
// Weights are scaled to 12 units of flexible height so they fit in normalized shorts.
export const wind = uniform(0).setGroup(renderGroup)
export const FLEX_HEIGHT = 12
export const breeze = uniform(new THREE.Vector2()).setGroup(renderGroup)
export function updateBreeze(t, autumn, winter, enabled) {
  const b = breeze.value
  if (!enabled || winter >= 1) return b.set(0, 0)
  const strength = (.009 + .006 * autumn) * (1 - winter) * FLEX_HEIGHT
  return b.set(Math.sin(t * .69) * strength, Math.sin(t * .93 + .8) * strength)
}

function lean(amount) {
  const d = amount.toVar()
  positionLocal.x.addAssign(d)
  positionLocal.z.addAssign(d.mul(.45))
}

export function swaying(mat) {
  mat.fx.sway = {
    key: 'tree-inst-sway',
    post(builder) {
      if (!builder.object?.isInstancedMesh) return
      // Airport trees share a model. Give each instance a stable blend across its whole crown.
      const blend = instanceIndex.toFloat().mul(.618).fract()
      const k = max(positionGeometry.y.sub(1.2), 0).mul(1 / FLEX_HEIGHT)
      lean(mix(breeze.x, breeze.y, blend).mul(k))
    },
  }
  return mat
}
export const crownMat = () => swaying(standardMat({ vertexColors: true, roughness: .9, flatShading: true }))

// Material for merged non-instanced tree-chunk meshes (world/treechunks.js): vertex colours, flat shading, and
// optional wind sway driven by a per-vertex vec2 aSway (wave weights, both zero on trunks) gated by uSway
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
      If(uSway.greaterThan(.5), () => lean(dot(aSway, breeze)))
    },
  }
  return mat
}

