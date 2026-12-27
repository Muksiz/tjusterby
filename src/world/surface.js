// The drawn surface along a strip of the map, for something that drives on what is drawn rather than on the road
// network's lines (the intro film's car, cinematics/game-intro/film/): every upward-facing triangle of a group's meshes (the roads', with
// their verges and lots) near the strip, in a grid of cells, and the height of the surface at a point. Built once,
// on demand, a slice at a time (a generator: it yields now and then, so it can be spread over frames), and not for
// every frame of the game.
import * as THREE from 'three/webgpu'

const CELL = 2, I = new THREE.Matrix4(), SLICE = 30000

// group: what to look in; near(x, z): whether a point is in the strip (cells outside it are left empty); skip(o): leave
// out an object and all under it (the traffic, the car itself). Returns (when done) at(x, z, y): the surface's height
// at (x, z) closest under y + .6 (so a bridge overhead or a roof is passed over), or null where there is none
export function* surfaceSteps(group, near, skip = () => false) {
  const cells = new Map(), key = (i, j) => i * 100003 + j
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), box = new THREE.Box3()
  // (the meshes to look through, then each a slice at a time)
  const meshes = []
  const visit = o => {
    if (!o.visible || skip(o)) return
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry?.attributes.position) meshes.push(o)
    for (const k of o.children) visit(k)
  }
  const add = function* (o) {
    const g = o.geometry, p = g.attributes.position, ix = g.index, M = o.matrixWorld
    o.updateWorldMatrix(true, false)
    if (!g.boundingBox) g.computeBoundingBox()
    box.copy(g.boundingBox).applyMatrix4(M)
    // (a mesh with no part of it in the strip skipped whole)
    let any = false
    for (let x = Math.floor(box.min.x / CELL); x <= Math.floor(box.max.x / CELL) && !any; x++)
      for (let z = Math.floor(box.min.z / CELL); z <= Math.floor(box.max.z / CELL) && !any; z++) any = near((x + .5) * CELL, (z + .5) * CELL)
    if (!any) return
    const n = ix ? ix.count : p.count, P = p.array, st = p.itemSize, ident = M.equals(I)
    // (corners read straight from the array, moved only if the mesh is; a triangle with no corner cell in the strip
    // dropped before anything else is worked out: most are)
    const at = p.isInterleavedBufferAttribute
      ? (i, v) => { v.fromBufferAttribute(p, i); if (!ident) v.applyMatrix4(M) }
      : (i, v) => { const o = i * st; v.set(P[o], P[o + 1], P[o + 2]); if (!ident) v.applyMatrix4(M) }
    for (let t = 0; t < n; t += 3) {
      if (t % SLICE === 0 && t) yield
      at(ix ? ix.getX(t) : t, a); at(ix ? ix.getX(t + 1) : t + 1, b); at(ix ? ix.getX(t + 2) : t + 2, c)
      const i0c = Math.floor(Math.min(a.x, b.x, c.x) / CELL), i1c = Math.floor(Math.max(a.x, b.x, c.x) / CELL)
      const j0c = Math.floor(Math.min(a.z, b.z, c.z) / CELL), j1c = Math.floor(Math.max(a.z, b.z, c.z) / CELL)
      if ((i1c - i0c + 1) * (j1c - j0c + 1) > 400) continue
      let hit = false
      for (let i = i0c; i <= i1c && !hit; i++) for (let j = j0c; j <= j1c && !hit; j++) hit = near((i + .5) * CELL, (j + .5) * CELL)
      if (!hit) continue
      // (facing up or down, not steep: a wall or a kerb's face is no surface)
      const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
      if (Math.abs(ny) < .6 * Math.hypot(nx, ny, nz)) continue
      const tri = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z]
      for (let i = i0c; i <= i1c; i++) for (let j = j0c; j <= j1c; j++) {
        if (!near((i + .5) * CELL, (j + .5) * CELL)) continue
        const k = key(i, j)
        let l = cells.get(k)
        if (!l) cells.set(k, l = [])
        l.push(tri)
      }
    }
  }
  visit(group)
  for (const o of meshes) { yield* add(o); yield }
  return (x, z, y) => {
    const l = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))
    if (!l) return null
    let best = null
    for (const t of l) {
      // (barycentric, in the xz plane)
      const d = (t[5] - t[8]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[2] - t[8])
      if (!d) continue
      const w0 = ((t[5] - t[8]) * (x - t[6]) + (t[6] - t[3]) * (z - t[8])) / d, w1 = ((t[8] - t[2]) * (x - t[6]) + (t[0] - t[6]) * (z - t[8])) / d, w2 = 1 - w0 - w1
      if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue
      const h = w0 * t[1] + w1 * t[4] + w2 * t[7]
      if (h <= y + .6 && (best === null || h > best)) best = h
    }
    return best
  }
}
