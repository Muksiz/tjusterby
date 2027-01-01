// The map's roads (issue #136): the import's road network (public/map/<board>/roads.json) is the
// game's own (src/world/roadgraph.js), drawn by the game's own road layer (roadmesh.js) on a land made for this map.
// Drawn, each segment and node's meshes are merged by material into a few meshes per area of the board, as the board
// has far more roads than the old one.
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { streets } from './roadgraph.js'
import { roadLayerSteps } from './roadmesh.js'
import { finish } from './slices.js'
import { roadLandSteps } from './roadland.js'
import { levelJunctions } from './junctiongrade.js'

const AREA = 512 // the merged meshes' squares, units

// the square of the board (AREA a side) a mesh's middle lies in, in world space: kept on it
function squareOf(o) {
  if (o.userData.sq != null) return o.userData.sq
  let c
  if (o.isInstancedMesh) { o.computeBoundingSphere(); c = o.boundingSphere.center.clone() }
  else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); c = o.geometry.boundingBox.getCenter(new THREE.Vector3()) }
  c.applyMatrix4(o.matrixWorld)
  return (o.userData.sq = Math.floor(c.x / AREA) + ',' + Math.floor(c.z / AREA))
}

// a key identifying two instanced meshes' shared shape: primitives with identical type, parameters and bounding box
// (e.g. translated box(1,1,1) vs raw BoxGeometry) merge into one; custom BufferGeometries merge when sharing the object
function geometryKey(g) {
  if (g.type === 'BufferGeometry' || !g.parameters) return 'uuid:' + g.uuid
  if (!g.boundingBox) g.computeBoundingBox()
  const { min, max } = g.boundingBox, r = v => Math.round(v * 1e4)
  const pos = g.attributes.position?.count ?? 0, idx = g.index?.count ?? 0
  const attrs = Object.keys(g.attributes).sort().join(',')
  return `${g.type}|${JSON.stringify(g.parameters)}|${pos}|${idx}|${attrs}|${r(min.x)},${r(min.y)},${r(min.z)}:${r(max.x)},${r(max.y)},${r(max.z)}`
}

const _mat4 = new THREE.Matrix4(), _instMat = new THREE.Matrix4(), _col = new THREE.Color(), _white = new THREE.Color(1, 1, 1)

// each mesh's geometry in world space and without an index, merged with the others of its material and attributes in
// its square of the board; instanced meshes of the same shape, material, shadow flags and detail tag merged into one
// InstancedMesh per square (the group itself is left whole: the road tool redraws it, roads.refresh). only: the squares
// to bake (a Set), or all. Each mesh out is marked with its square (userData.sq)
export function bake(group, only = null) { return finish(bakeSteps(group, only)) }
export function* bakeSteps(group, only = null) {
  const parts = new Map(), inst = new Map()
  group.updateMatrixWorld(true)
  const all = []
  group.traverse(o => { if (o.isMesh && o.visible) all.push(o) })
  let n = 0
  each: for (const o of all) {
    if (++n % 8 === 0) yield
    // (a hidden group: none of it)
    for (let p = o.parent; p && p !== group; p = p.parent) if (!p.visible) continue each
    if (o.isInstancedMesh && !o.count) continue
    if (!o.isInstancedMesh && (!o.geometry?.attributes?.position?.count || (o.geometry.index && !o.geometry.index.count))) continue
    const sq = squareOf(o)
    if (only && !only.has(sq)) continue
    if (o.isInstancedMesh) {
      const detail = o.userData.detail ?? ''
      const k = `${geometryKey(o.geometry)}|${o.material.uuid}|${sq}|${o.castShadow ? 1 : 0}|${o.receiveShadow ? 1 : 0}|${detail}`
      if (!inst.has(k)) inst.set(k, { geo: o.geometry, mat: o.material, cast: o.castShadow, receive: o.receiveShadow, sq, detail, name: o.name, list: [] })
      inst.get(k).list.push(o)
      continue
    }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(o.matrixWorld)
    if (!g.attributes.normal) g.computeVertexNormals()
    const names = Object.keys(g.attributes).sort().join(',')
    for (const n of Object.keys(g.morphAttributes)) delete g.morphAttributes[n]
    const k = o.material.uuid + '|' + names + '|' + sq + '|' + (o.castShadow ? 1 : 0)
    if (!parts.has(k)) parts.set(k, { mat: o.material, cast: o.castShadow, sq, list: [] })
    parts.get(k).list.push(g)
  }
  const out = new THREE.Group()
  out.name = 'roads'
  for (const { mat, cast, sq, list } of parts.values()) {
    yield
    const g = mergeGeometries(list)
    for (const q of list) q.dispose()
    if (!g || !g.attributes.position?.count) { g?.dispose(); continue }
    const m = new THREE.Mesh(g, mat)
    m.receiveShadow = true; m.castShadow = cast; m.userData.sq = sq
    out.add(m)
  }
  for (const { geo, mat, cast, receive, sq, detail, name, list } of inst.values()) {
    yield
    let total = 0
    for (const m of list) total += m.count
    if (!total) continue
    const hasColor = list.some(m => m.instanceColor != null)
    const im = new THREE.InstancedMesh(geo.clone(), mat, total)
    im.count = total
    let idx = 0
    for (const src of list) {
      for (let i = 0; i < src.count; i++) {
        src.getMatrixAt(i, _instMat)
        _mat4.multiplyMatrices(src.matrixWorld, _instMat)
        im.setMatrixAt(idx, _mat4)
        if (hasColor) {
          if (src.instanceColor) src.getColorAt(i, _col)
          else _col.copy(_white)
          im.setColorAt(idx, _col)
        }
        idx++
      }
    }
    im.instanceMatrix.needsUpdate = true
    if (im.instanceColor) im.instanceColor.needsUpdate = true
    im.castShadow = cast; im.receiveShadow = receive
    im.userData.sq = sq
    if (detail) im.userData.detail = detail
    if (name) im.name = name
    im.computeBoundingBox()
    im.computeBoundingSphere()
    out.add(im)
  }
  return out
}

// N: the network; ground: { at(x, z) natural ground }, water(x, z). Returns { L, group, layer, refresh(change),
// setQuality(low), setVisible(street, on), setBuilt(street, on), copyOf(streets) }: refresh redraws what a change to the network touched (roadgraph.js's change: the road layer's own
// update) and bakes the squares it lies in again; setQuality(low) hides pebbles and guardrail posts on low quality
export function buildRoads(scene, N, opts) { return finish(buildRoadsSteps(scene, N, opts)) }
// (the same a piece at a time: slices.js)
export function* buildRoadsSteps(scene, N, { natural, water, wet, low = false, cells, graded = null, laneD = null }) {
  // (every junction and roundabout levelled first, junctiongrade.js: the streets are read with its heights)
  levelJunctions(N)
  // (then what is done to the graded roads: the map editor's heights, mapedit.js lastRoads)
  graded?.()
  const list = streets(N)
  yield
  const L = yield* roadLandSteps(N, list, { natural, water, wet })
  // (how far (x, z) is from the small roads: the dirt roads' banks keep down where one meets them, roadmesh.js)
  if (laneD) L.laneD = laneD
  yield
  // (the road layer itself is kept, out of the scene, for the road tool to change)
  const tmp = new THREE.Group()
  const layer = yield* roadLayerSteps(L, tmp, cells)
  const group = yield* bakeSteps(tmp)
  let isLow = low === 'low' || (low !== 'high' && !!low)
  const applyQuality = m => {
    if (m.userData.detail === 'pebbles' || m.userData.detail === 'posts') m.visible = !isLow
  }
  for (const m of group.children) applyQuality(m)
  scene.add(group)
  function refresh(change) {
    const before = new Map()
    tmp.traverse(o => { if (o.isMesh) before.set(o, squareOf(o)) })
    layer.update(change)
    tmp.updateMatrixWorld(true)
    const sqs = new Set(), after = new Set()
    tmp.traverse(o => { if (!o.isMesh) return; after.add(o); if (!before.has(o)) sqs.add(squareOf(o)) })
    for (const [o, sq] of before) if (!after.has(o)) sqs.add(sq)
    rebake(sqs)
  }
  // the squares sqs baked again from the road layer as it is now
  function rebake(sqs) {
    if (!sqs.size) return
    for (const m of Array.from(group.children)) if (sqs.has(m.userData.sq)) {
      group.remove(m)
      m.geometry.dispose()
      if (m.isInstancedMesh) m.dispose()
    }
    for (const m of Array.from(bake(tmp, sqs).children)) { applyQuality(m); group.add(m) }
  }
  // a street shown or hidden (a road the game cuts off, cuts.js; Biltema's road before Biltema): the layer's meshes
  // of it, and the squares they lie in baked again (bake leaves out what is hidden)
  const cutAway = new Set()
  function setVisible(street, on) {
    const sqs = new Set(), nodes = layer.nodesOf(new Set([...cutAway, street])).map(layer.nodeGroup)
    if (on) cutAway.delete(street); else cutAway.add(street)
    for (const g of nodes) g.traverse(o => { if (o.isMesh) sqs.add(squareOf(o)) })
    for (const g of layer.meshesOf(street)) { if (g.visible === !!on) continue; g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh) sqs.add(squareOf(o)) }) }
    layer.setVisible(street, on)
    rebake(sqs)
  }
  // a street not built yet, or built: hidden or shown as by setVisible, and the streets it leaves drawn without its junctions or with them
  function setBuilt(street, on) {
    const segs = L.roads.find(r => r.id === street)?.segs ?? [], nodes = new Set()
    for (const sid of segs) { const s = N.segs[sid]; if (on) delete s.off; else s.off = true; nodes.add(s.a).add(s.b) }
    refresh({ nodes: [...nodes] })
    setVisible(street, on)
  }
  // a copy of some streets' meshes as they are drawn (and the junctions of only those), for something else to move
  // (Hammars' flood sinks it)
  function copyOf(names) {
    const g = new THREE.Group()
    tmp.updateMatrixWorld(true)
    for (const m of [...names.flatMap(s => layer.meshesOf(s)), ...layer.nodesOf(new Set(names)).map(layer.nodeGroup)]) { const c = m.clone(); m.matrixWorld.decompose(c.position, c.quaternion, c.scale); g.add(c) }
    return g
  }
  function setQuality(q) {
    isLow = q === 'low' || (q !== 'high' && !!q)
    for (const m of group.children) applyQuality(m)
  }
  return { L, group, layer, refresh, setQuality, setVisible, setBuilt, copyOf }
}
