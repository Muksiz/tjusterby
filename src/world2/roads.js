// The realistic-scale map's roads (issue #89): each tile's roads as three meshes, the asphalt, the painted lines and
// the embankments and bridge sides, from src/map/roadshape.js.
import * as THREE from 'three'
import { tileRoads } from '../map/roadshape.js'

function geometry({ pos, col, idx }) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col.map(v => Math.pow(v, 2.2)), 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function buildRoads(map) {
  const shared = m => { m.userData.shared = true; m.userData.noSnow = true; return m }
  const surface = shared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  const marks = shared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
  const banks = shared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }))
  return {
    build(ctx) {
      const around = []
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (dx || dz) around.push(map.get(ctx.ix + dx, ctx.iz + dz))
      const R = tileRoads(ctx.data, around, ctx.groundAt)
      ctx.roads = R
      for (const [name, mat, part, cast] of [['roads', surface, R.surface, false], ['road lines', marks, R.marks, false], ['road banks', banks, R.banks, true]]) {
        if (!part.idx.length) continue
        const m = new THREE.Mesh(geometry(part), mat)
        m.name = name; m.receiveShadow = true; m.castShadow = cast
        ctx.group.add(m)
      }
    },
  }
}
