// The refinery's equipment from close by (the models are world/oil/oilparts.js, where they stand oilkit.js S.part): each kind
// is one instanced mesh, and all of them share one material (air.js placed). Only those near the eye and before it are in it.
import * as THREE from 'three/webgpu'
import { partModel, reachOf } from '../../world/oil/oilparts.js'
import { bufGeometry } from './geometry.js'

// the squares they are sorted in (m), and how far the eye goes or turns before they are laid out anew
const CELL = 12, STEP = .7, TURN = .995
// createModel's two buffers as one
const whole = ({ main, fine }) => {
  if (!fine.n) return bufGeometry(main)
  const g = bufGeometry(main), f = bufGeometry(fine), join = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o }
  for (const k of ['position', 'nrm', 'col', 'aux']) { const a = g.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(join(a.array, f.attributes[k].array), a.itemSize, a.normalized)) }
  g.setIndex([...g.index.array, ...Array.from(f.index.array, i => i + main.n)]); g.computeBoundingSphere()
  return g
}

// sets: [[parts, matrix or null]...]: each site's own, and where its frame stands in the world
export function buildParts(air, sets) {
  const group = new THREE.Group(), cells = new Map(), kinds = new Map(), v = new THREE.Vector3(), look = new THREE.Vector3(), saw = new THREE.Vector3(), M = new THREE.Matrix4()
  let n = 0, most = 0
  for (const [parts, frame] of sets) for (const { name, m } of parts) {
    let k = kinds.get(name); if (!k) { kinds.set(name, k = { name, n: 0, reach: reachOf(name), mesh: null, data: null, count: 0, ball: null }); most = Math.max(most, k.reach) }
    M.set(m[0], m[3], m[6], m[9], m[1], m[4], m[7], m[10], m[2], m[5], m[8], m[11], 0, 0, 0, 1); if (frame) M.premultiply(frame)
    const e = M.elements, q = { k, m: [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]], x: e[12], y: e[13], z: e[14], r: -1 }, id = `${Math.floor(q.x / CELL)},${Math.floor(q.z / CELL)}`
    if (!cells.has(id)) cells.set(id, []); cells.get(id).push(q); k.n++; n++
  }
  for (const k of kinds.values()) {
    const g = whole(partModel(k.name)), b = new THREE.InstancedInterleavedBuffer(k.data = new Float32Array(k.n * 12), 12), geo = new THREE.InstancedBufferGeometry(); b.setUsage(THREE.DynamicDrawUsage)
    for (const a in g.attributes) geo.setAttribute(a, g.attributes[a]); geo.setIndex(g.index); k.ball = g.boundingSphere
    for (const [i, a] of ['iX', 'iY', 'iZ', 'iAt'].entries()) geo.setAttribute(a, new THREE.InterleavedBufferAttribute(b, 3, i * 3))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity); geo.instanceCount = 0; k.buffer = b
    k.mesh = new THREE.Mesh(geo, air.placed); k.mesh.name = k.name; k.mesh.frustumCulled = false; k.mesh.matrixAutoUpdate = false; k.mesh.visible = false; group.add(k.mesh)
  }
  // each one's middle and how big it is, where it stands (its square in the grid is that of the point it was set down at)
  for (const list of cells.values()) for (const q of list) { const { m, k } = q, { center: c, radius } = k.ball, l = i => Math.hypot(m[i], m[i + 1], m[i + 2]); for (const [i, a] of ['x', 'y', 'z'].entries()) q[a] = m[i] * c.x + m[i + 3] * c.y + m[i + 6] * c.z + m[i + 9]; q.r = radius * Math.max(l(0), l(3), l(6)) }
  const was = { x: Infinity, y: 0, z: 0, half: 0, far: 1 }
  return {
    group, count: n,
    // once a frame. off: nothing of it is to be seen now; far: how much of its reach it has (weak machines have less)
    update(camera, off = false, far = 1) {
      if (!(group.visible = !off)) return
      const eye = v.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(look)
      const t = Math.tan(camera.fov * Math.PI / 360), half = Math.min(1.5, Math.atan(t * Math.hypot(1, camera.aspect)) + .12)
      if (Math.hypot(eye.x - was.x, eye.y - was.y, eye.z - was.z) < STEP && look.dot(saw) > TURN && half === was.half && far === was.far) return
      was.x = eye.x; was.y = eye.y; was.z = eye.z; was.half = half; was.far = far; saw.copy(look)
      // (a longer lens reaches further)
      const zoom = far * Math.max(1, Math.tan(Math.PI * 33 / 180) / t), R = most * zoom + CELL / 2, cs = Math.cos(half), sn = Math.sin(half)
      for (const k of kinds.values()) k.count = 0
      for (let i = Math.floor((eye.x - R) / CELL); i <= (eye.x + R) / CELL; i++) for (let j = Math.floor((eye.z - R) / CELL); j <= (eye.z + R) / CELL; j++) {
        const list = cells.get(`${i},${j}`); if (!list) continue
        for (const q of list) {
          const k = q.k, reach = k.reach * zoom
          const dx = q.x - eye.x, dy = q.y - eye.y, dz = q.z - eye.z, d = Math.hypot(dx, dy, dz); if (d - q.r > reach) continue
          const on = dx * look.x + dy * look.y + dz * look.z, aside = Math.sqrt(Math.max(0, d * d - on * on)); if (aside * cs - on * sn > q.r + STEP) continue
          k.data.set(q.m, k.count++ * 12)
        }
      }
      for (const k of kinds.values()) { k.mesh.visible = k.count > 0; k.mesh.geometry.instanceCount = k.count; if (k.count) { k.buffer.clearUpdateRanges(); k.buffer.addUpdateRange(0, k.count * 12); k.buffer.needsUpdate = true } }
    },
    // (the material is the refinery's)
    dispose() { for (const k of kinds.values()) k.mesh.geometry.dispose() },
  }
}
