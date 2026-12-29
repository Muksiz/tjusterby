// A thing built once out of many parts and stood out many times: its parts melt together, one mesh to each material.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { T, node, instances } from '../../trailer/art/workshop.js'

export function mould(build) {
  const g = node(new T.Scene()), kinds = new Map()
  build(g)
  g.updateMatrixWorld(true)
  g.traverse((o) => {
    if (!o.isMesh) return
    const part = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld)
    for (const name of Object.keys(part.attributes)) if (!['position', 'normal', 'uv'].includes(name) && !(name === 'color' && o.material.vertexColors)) part.deleteAttribute(name)
    kinds.set(o.material, [...(kinds.get(o.material) ?? []), part])
  })
  const parts = [...kinds].map(([m, list]) => [m, mergeGeometries(list)])
  // place(o, i) sets each one's position, rotation and scale. Returns a function that places them all again.
  return (p, count, place) => {
    const all = parts.map(([m, geometry]) => instances(p, geometry, m, count, (o, i) => (place(o, i), undefined)))
    for (const mesh of all) mesh.frustumCulled = false
    const o = new T.Object3D()
    return (again) => {
      for (let i = 0; i < count; i++) {
        o.rotation.set(0, 0, 0)
        o.scale.setScalar(1)
        again(o, i)
        o.updateMatrix()
        for (const mesh of all) mesh.setMatrixAt(i, o.matrix)
      }
      for (const mesh of all) mesh.instanceMatrix.needsUpdate = true
    }
  }
}
