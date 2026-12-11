// The simplified map's roads (issue #136): the import's road network (public/map/simple-<board>/roads.json) is the
// game's own (src/world/roadgraph.js), drawn by the game's own road layer (roadmesh.js) on a land made for this map.
// Drawn, each segment and node's meshes are merged by material into a few meshes per area of the board, as the board
// has far more roads than the old one.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { streets } from '../world/roadgraph.js'
import { createRoadLayer } from '../world/roadmesh.js'
import { roadLand } from './land.js'

const AREA = 384 // the merged meshes' squares, units

// the square of the board (AREA a side) a mesh's middle lies in, in world space: kept on it
function squareOf(o) {
  if (o.userData.sq != null) return o.userData.sq
  let c
  if (o.isInstancedMesh) { o.computeBoundingSphere(); c = o.boundingSphere.center.clone() }
  else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); c = o.geometry.boundingBox.getCenter(new THREE.Vector3()) }
  c.applyMatrix4(o.matrixWorld)
  return (o.userData.sq = Math.floor(c.x / AREA) + ',' + Math.floor(c.z / AREA))
}

// each mesh's geometry in world space and without an index, merged with the others of its material and attributes in
// its square of the board; instanced meshes copied as they are (the group itself is left whole: the road tool redraws
// it, roads.refresh). only: the squares to bake (a Set), or all. Each mesh out is marked with its square (userData.sq)
export function bake(group, only = null) {
  const parts = new Map(), keep = []
  group.updateMatrixWorld(true)
  group.traverse(o => {
    if (!o.isMesh || !o.visible) return
    // (a hidden group: none of it)
    for (let p = o.parent; p && p !== group; p = p.parent) if (!p.visible) return
    const sq = squareOf(o)
    if (only && !only.has(sq)) return
    if (o.isInstancedMesh) { keep.push(o); return }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(o.matrixWorld)
    if (!g.attributes.normal) g.computeVertexNormals()
    const names = Object.keys(g.attributes).sort().join(',')
    for (const n of Object.keys(g.morphAttributes)) delete g.morphAttributes[n]
    const k = o.material.uuid + '|' + names + '|' + sq + '|' + (o.castShadow ? 1 : 0)
    if (!parts.has(k)) parts.set(k, { mat: o.material, cast: o.castShadow, sq, list: [] })
    parts.get(k).list.push(g)
  })
  const out = new THREE.Group()
  out.name = 'roads'
  for (const { mat, cast, sq, list } of parts.values()) {
    const g = mergeGeometries(list)
    for (const q of list) q.dispose()
    if (!g) continue
    const m = new THREE.Mesh(g, mat)
    m.receiveShadow = true; m.castShadow = cast; m.userData.sq = sq
    out.add(m)
  }
  for (const m of keep) {
    const c = m.clone()
    m.matrixWorld.decompose(c.position, c.quaternion, c.scale)
    c.userData = { sq: m.userData.sq, copy: true }
    out.add(c)
  }
  return out
}

// N: the network; ground: { at(x, z) natural ground }, water(x, z). Returns { L, group, refresh(change) }: refresh
// redraws what a change to the network touched (roadgraph.js's change: the road layer's own update) and bakes the
// squares it lies in again
export function buildRoads(scene, N, { natural, water, wet }) {
  const list = streets(N)
  const L = roadLand(N, list, { natural, water, wet })
  // (the road layer itself is kept, out of the scene, for the road tool to change)
  const tmp = new THREE.Group()
  const layer = createRoadLayer(L, tmp)
  const group = bake(tmp)
  scene.add(group)
  function refresh(change) {
    const before = new Map()
    tmp.traverse(o => { if (o.isMesh) before.set(o, squareOf(o)) })
    layer.update(change)
    tmp.updateMatrixWorld(true)
    const sqs = new Set(), after = new Set()
    tmp.traverse(o => { if (!o.isMesh) return; after.add(o); if (!before.has(o)) sqs.add(squareOf(o)) })
    for (const [o, sq] of before) if (!after.has(o)) sqs.add(sq)
    if (!sqs.size) return
    for (const m of [...group.children]) if (sqs.has(m.userData.sq)) { group.remove(m); if (!m.userData.copy) m.geometry.dispose() }
    for (const m of [...bake(tmp, sqs).children]) group.add(m)
  }
  return { L, group, layer, refresh }
}
