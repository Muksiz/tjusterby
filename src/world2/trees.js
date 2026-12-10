// The realistic-scale map's trees (issue #89): each tile's trees as three instanced meshes (spruce, pine, birch), their
// places from src/map/treeplace.js. Far tiles draw only the first part of their trees.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { tileTrees, treeShare, TREE_KINDS } from '../map/treeplace.js'

// a tree one unit tall standing on the origin: a trunk and a crown, coloured by vertex
function treeGeometry(kind) {
  const paint = (g, hex) => {
    const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(a, 3))
    return g
  }
  const parts = []
  if (kind === 0) { // spruce: a dark cone almost to the ground
    parts.push(paint(new THREE.CylinderGeometry(.025, .035, .16, 4, 1, true).translate(0, .08, 0), 0x4a3a2c))
    parts.push(paint(new THREE.ConeGeometry(.17, .9, 6, 1, true).translate(0, .55, 0), 0x2f5234))
  } else if (kind === 1) { // pine: a long bare trunk and a rounded crown at the top
    parts.push(paint(new THREE.CylinderGeometry(.02, .03, .66, 4, 1, true).translate(0, .33, 0), 0x8a5a3c))
    parts.push(paint(new THREE.IcosahedronGeometry(.2, 0).scale(1, .75, 1).translate(0, .8, 0), 0x3f6a3c))
  } else { // birch: a pale trunk and a light, tall crown
    parts.push(paint(new THREE.CylinderGeometry(.018, .026, .45, 4, 1, true).translate(0, .225, 0), 0xd8d4c8))
    parts.push(paint(new THREE.IcosahedronGeometry(.26, 0).scale(.85, 1.25, .85).translate(0, .68, 0), 0x6f9a45))
  }
  const g = mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p))
  g.computeVertexNormals()
  g.userData.shared = true
  return g
}

export function buildTrees({ low = false } = {}) {
  const geos = [0, 1, 2].map(treeGeometry)
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: true })
  mat.userData.shared = true
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  return {
    build(ctx) {
      const T = tileTrees(ctx.data)
      ctx.trees = []
      if (!T.n) return
      const counts = new Array(TREE_KINDS).fill(0)
      for (let i = 0; i < T.n; i++) counts[T.data[i * 4 + 3]]++
      const meshes = counts.map((n, k) => {
        if (!n) return null
        const m = new THREE.InstancedMesh(geos[k], mat, n)
        m.name = 'trees ' + k; m.castShadow = true; m.receiveShadow = false; m.userData.full = n; m.count = 0
        return m
      })
      for (let i = 0; i < T.n; i++) {
        const x = T.data[i * 4], z = T.data[i * 4 + 1], h = T.data[i * 4 + 2], k = T.data[i * 4 + 3], m = meshes[k]
        p.set(x, ctx.groundAt(x, z) - .1, z); q.setFromAxisAngle(up, (x * 7.3 + z * 3.1) % 6.283); s.set(h * (.9 + ((x * 13.7) % 1) * .3), h, h * (.9 + ((z * 11.3) % 1) * .3))
        m.setMatrixAt(m.count++, m4.compose(p, q, s))
      }
      for (const m of meshes) if (m) {
        m.instanceMatrix.needsUpdate = true
        // (a tile's trees are all inside it: one sphere for the lot, so three.js need not measure every tree)
        m.boundingSphere = new THREE.Sphere(new THREE.Vector3(ctx.ix * 1000 + 500, 20, ctx.iz * 1000 + 500), 780)
        ctx.group.add(m); ctx.trees.push(m)
      }
    },
    // call every frame or so: thin the far tiles' trees
    update(ctx, x, z) {
      if (!ctx.trees?.length) return
      const f = treeShare(Math.hypot(ctx.ix * 1000 + 500 - x, ctx.iz * 1000 + 500 - z), low)
      for (const m of ctx.trees) m.count = Math.ceil(m.userData.full * f)
    },
  }
}
