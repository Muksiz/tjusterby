// Woods far off (assets/oil/land.js farWoods) in sixths of the horizon, so that those behind one's back aren't drawn
import * as THREE from 'three/webgpu'
import { farWoods } from '../oil/land.js'

const SECTORS = 6
export function buildWoods(air, trees, yAt, r, group, { mid = [0, 0], name = 'far-woods' } = {}) {
  const parts = Array.from({ length: SECTORS }, () => [])
  for (const t of trees) parts[Math.floor((Math.atan2(t.z - mid[1], t.x - mid[0]) / 6.28319 + 1) * SECTORS) % SECTORS].push(t)
  for (const T of parts) {
    if (!T.length) continue
    farWoods(air, T, yAt, r, group)
    const q = group.children.at(-1), box = new THREE.Box3(), at = new THREE.Vector3()
    for (const t of T) box.expandByPoint(at.set(t.x, yAt(t.x, t.z) + 8, t.z))
    q.geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); q.geometry.boundingSphere.radius += 14; q.frustumCulled = true; q.name = name
  }
}
