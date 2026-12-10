// The realistic-scale map's buildings (issue #89): each tile's footprints as one mesh, from src/map/buildshape.js.
import * as THREE from 'three'
import { tileBuildings } from '../map/buildshape.js'

export function buildBuildings() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, side: THREE.DoubleSide })
  mat.userData.shared = true
  return {
    build(ctx) {
      if (!ctx.data.buildings.length) return
      // (the colours are written as they should look: sRGB, made linear for the light here)
      const B = tileBuildings(ctx.data, ctx.groundAt)
      ctx.buildings = B.list
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3))
      g.setAttribute('color', new THREE.Float32BufferAttribute(B.col.map(v => Math.pow(v, 2.2)), 3))
      g.setIndex(B.idx)
      g.computeVertexNormals()
      const m = new THREE.Mesh(g, mat)
      m.name = 'buildings'; m.castShadow = m.receiveShadow = true
      ctx.group.add(m)
    },
  }
}
