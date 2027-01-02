// The yards seen from afar: the hedges, fences, apple trees and sheds of every house (yards.js) in a few triangles each,
// merged into one still mesh a square of the map, so they are there as far off as the houses are. Near the camera
// yardmesh.js draws them in detail instead, and has them left out here: a house's triangles lie together in its square's
// index, and only that piece of it is written again.
import * as THREE from 'three/webgpu'
import { YARD_FAR_GEOS } from '../assets/nature/yard.js'
import { THINGS } from './yards.js'

// a square's side; how far from the camera they are drawn: there a hedge is less than a pixel high
export const FAR_CHUNK = 512, FAR_REACH = { high: 1600, low: 1000 }
// (more pieces of an index than this waiting to be sent are made one)
const MAX_RANGES = 64

// the models with shared corners: { pos, col, idx }
let models = null
const modelsOf = () => models ??= THINGS.map(name => {
  const g = YARD_FAR_GEOS[name](), p = g.attributes.position.array, c = g.attributes.color.array
  const seen = new Map(), pos = [], col = [], idx = []
  for (let i = 0; i < p.length; i += 3) {
    const k = [p[i], p[i + 1], p[i + 2], c[i], c[i + 1], c[i + 2]].map(v => v.toFixed(4)).join()
    let n = seen.get(k)
    if (n === undefined) {
      seen.set(k, n = pos.length / 3)
      pos.push(p[i], p[i + 1], p[i + 2])
      col.push(...[c[i], c[i + 1], c[i + 2]].map(v => Math.round(v * 255)))
    }
    idx.push(n)
  }
  return { pos: Float32Array.from(pos), col: Uint8Array.from(col), idx: Uint16Array.from(idx) }
})

// a house's triangles written from place `at` of the index, its corners from `v` on
function writeIndex(to, at, v, lists) {
  for (let t = 0; t < lists.length; t++) {
    if (!lists[t]) continue
    const { pos, idx } = modelsOf()[t]
    for (let n = lists[t].length / 16; n > 0; n--, v += pos.length / 3) for (let i = 0; i < idx.length; i++) to[at++] = v + idx[i]
  }
}

// yards: [house, lists], lists the matrices of each kind of thing (null: none), as yardmesh.js keeps them.
// Returns { geo, parts: house → { at, count, v, lists } }, or null if nothing stands there
export function packYards(yards) {
  const M = modelsOf(), parts = new Map()
  let verts = 0, count = 0
  for (const [h, lists] of yards) {
    const part = { at: count, count: 0, v: verts, lists }
    lists.forEach((l, t) => { if (l) { const n = l.length / 16; verts += n * M[t].pos.length / 3; part.count += n * M[t].idx.length } })
    if (part.count) { parts.set(h, part); count += part.count }
  }
  if (!count) return null
  const pos = new Float32Array(verts * 3), col = new Uint8Array(verts * 3), idx = new Uint32Array(count)
  let o = 0
  for (const { at, v, lists } of parts.values()) {
    writeIndex(idx, at, v, lists)
    for (let t = 0; t < lists.length; t++) {
      const l = lists[t], m = M[t]
      if (!l) continue
      for (let e = 0; e < l.length; e += 16) {
        col.set(m.col, o)
        for (let i = 0; i < m.pos.length; i += 3, o += 3) {
          const x = m.pos[i], y = m.pos[i + 1], z = m.pos[i + 2]
          for (let k = 0; k < 3; k++) pos[o + k] = l[e + k] * x + l[e + 4 + k] * y + l[e + 8 + k] * z + l[e + 12 + k]
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true))
  geo.setIndex(new THREE.BufferAttribute(idx, 1))
  geo.computeBoundingSphere()
  return { geo, parts }
}

// group: what the meshes go in; houses: those that may have a yard (the list may change: houses()); planOf(h): its lists
export function createFarYards(group, { houses, mat, planOf, low = false }) {
  const chunks = new Map(), dirty = new Set(), near = new Set()
  let reach = FAR_REACH[low ? 'low' : 'high']
  const keyOf = h => Math.floor(h.x / FAR_CHUNK) + ',' + Math.floor(h.z / FAR_CHUNK), homeOf = new Map()

  function sort() {
    const all = Map.groupBy(houses, keyOf)
    for (const [k, c] of chunks) if (!all.has(k)) { c.houses = []; dirty.add(c) }
    homeOf.clear()
    for (const [k, list] of all) {
      let c = chunks.get(k)
      if (!c) { const [i, j] = k.split(',').map(Number); chunks.set(k, c = { x: (i + .5) * FAR_CHUNK, z: (j + .5) * FAR_CHUNK, houses: [], mesh: null, parts: new Map() }) }
      if (c.houses.length !== list.length || list.some((h, i) => c.houses[i] !== h)) { c.houses = list; dirty.add(c) }
      for (const h of list) homeOf.set(h, c)
    }
  }
  sort()

  // a house's piece of the index written again: its triangles, or none
  function write(h) {
    const c = homeOf.get(h), part = c?.parts.get(h)
    if (!part) return
    const index = c.mesh.geometry.index
    if (near.has(h)) index.array.fill(0, part.at, part.at + part.count)
    else writeIndex(index.array, part.at, part.v, part.lists)
    index.addUpdateRange(part.at, part.count)
    // (a square out of sight is sent nothing, and they pile up)
    if (index.updateRanges.length > MAX_RANGES) {
      let from = Infinity, to = 0
      for (const { start, count } of index.updateRanges) { from = Math.min(from, start); to = Math.max(to, start + count) }
      index.clearUpdateRanges(); index.addUpdateRange(from, to - from)
    }
    index.needsUpdate = true
  }
  const from = new THREE.Vector3()
  const show = c => { if (c.mesh) c.mesh.visible = Math.hypot(c.x - from.x, c.z - from.z, from.y) < reach + FAR_CHUNK * .7 }
  function build(c) {
    dirty.delete(c)
    const made = packYards(c.houses.map(h => [h, planOf(h)]))
    if (c.mesh) { group.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null }
    c.parts = made?.parts ?? new Map()
    if (!made) return
    for (const [h, part] of c.parts) if (near.has(h)) made.geo.index.array.fill(0, part.at, part.at + part.count)
    const m = c.mesh = new THREE.Mesh(made.geo, mat)
    m.name = 'yards-far'
    m.receiveShadow = true
    m.matrixAutoUpdate = false
    m.raycast = () => {}
    group.add(m)
    show(c)
  }
  return {
    chunks, dirty, build,
    // the square to build next: the nearest to the eye
    next(eye) {
      let best = null, d = Infinity
      for (const c of dirty) { const e = (c.x - eye.x) ** 2 + (c.z - eye.z) ** 2; if (e < d) { d = e; best = c } }
      return best
    },
    // the houses drawn in detail now (a Set): left out here, and those no longer so put back
    detailed(now) {
      const changed = []
      for (const h of near) if (!now.has(h)) { near.delete(h); changed.push(h) }
      for (const h of now) if (!near.has(h)) { near.add(h); changed.push(h) }
      for (const h of changed) write(h)
    },
    // the squares within reach of the eye
    look(eye) { from.copy(eye); for (const c of chunks.values()) show(c) },
    // h's yard is another, or the list of houses is
    changed(h) { const c = homeOf.get(h); if (c) dirty.add(c) },
    houses: sort,
    setQuality(isLow) { reach = FAR_REACH[isLow ? 'low' : 'high'] },
  }
}
