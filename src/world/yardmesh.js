// Draws the hedges, fences, apple trees and sheds round the houses near the camera (yards.js says what stands where):
// one instanced mesh a kind of thing, no shadows cast. A yard is worked out the first time the camera comes near it, in
// the frame's streaming time, and its matrices are kept, so moving on only copies them.
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'
import { YARD_GEOS } from '../assets/nature/yard.js'
import { yardPlans, THINGS } from './yards.js'
import { createCost } from './stream.js'

// how far from the camera they are drawn, how far it moves before they are gathered again, and the most of one kind
// (more than 1000: see plants.js MIN_CAP)
export const YARD_REACH = { high: 170, low: 100 }
const MOVE = 12, CAP = 2400

// houses: those that may have a yard; all: whatever stands there (the garages too); free, juts: yards.js planYard's; yAt: the
// ground as drawn
export function createYards(scene, { houses, all = houses, free, juts, yAt, low = false, stream = null }) {
  const yards = yardPlans(houses, { all, free, juts }), plans = new Map(), cost = createCost(.3)
  const mat = standardMat({ vertexColors: true, roughness: .9, flatShading: true })
  const group = new THREE.Group()
  group.name = 'yards'
  group.matrixAutoUpdate = false
  const meshes = THINGS.map(name => {
    const m = new THREE.InstancedMesh(YARD_GEOS[name](), mat, CAP)
    m.name = `yard-${name}`
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    m.count = 0
    m.visible = false
    m.receiveShadow = true
    m.frustumCulled = false
    m.matrixAutoUpdate = false
    // (not the flood's to sink: a yard under water is planned away, refresh)
    m.userData.dynamic = true
    group.add(m)
    return m
  })
  scene.add(group)
  let reach = YARD_REACH[low ? 'low' : 'high'], stale = true, queue = []
  const last = new THREE.Vector3(Infinity, Infinity, Infinity), near = []
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)

  // a house's yard as matrices: one array a kind of thing, or null
  function plan(h) {
    const lists = THINGS.map(() => [])
    for (const [t, x, z, a, size] of yards.plan(h)) {
      // (a piece of edge is only stretched along itself)
      const whole = THINGS[t] === 'apple' || THINGS[t] === 'shed'
      _m.compose(_p.set(x, yAt(x, z), z), _q.setFromAxisAngle(UP, a), _s.set(size, whole ? size : 1, whole ? size : 1))
      lists[t].push(..._m.elements)
    }
    plans.set(h, lists.map(l => l.length ? Float32Array.from(l) : null))
  }
  function gather() {
    for (let t = 0; t < meshes.length; t++) {
      const mesh = meshes[t], to = mesh.instanceMatrix.array
      let n = 0
      for (let i = 0; i < near.length; i++) {
        const list = plans.get(near[i])?.[t]
        if (!list || n + list.length > CAP * 16) continue
        to.set(list, n)
        n += list.length
      }
      mesh.count = n / 16
      mesh.visible = n > 0
      if (!n) continue
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, n)
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  return {
    group, meshes, plans,
    // no hedge, fence, shed or trunk within pad of (x, z) (plants.js: the grass keeps off them)
    clear: yards.free,
    trunkSource: yards.trunkSource,
    // every frame: eye, the camera's place
    update(eye) {
      if (stale || eye.distanceToSquared(last) >= MOVE * MOVE) {
        stale = false
        last.copy(eye)
        // (from high up none are near: as far along the ground as is left of the reach)
        const up = eye.y - yAt(eye.x, eye.z), r = up < reach ? Math.sqrt(reach * reach - up * up) : 0
        if (r) yards.own.near(eye.x, eye.z, r, near); else near.length = 0
        queue.length = 0
        for (const h of near) if (!plans.has(h)) queue.push(h)
        gather()
      }
      if (!queue.length) return
      while (queue.length && (!stream || stream.can('yards', cost.ms))) {
        const t0 = performance.now()
        plan(queue.pop())
        const took = performance.now() - t0
        cost.took(took); stream?.spend('yards', took)
        if (!stream) break
      }
      // (shown when all are ready: one upload, not one a frame)
      if (!queue.length) gather()
    },
    // the houses moved, or others stand there (the same two lists, changed): the yards near them are left to refresh
    houses() {
      yards.houses()
      for (const h of plans.keys()) if (!yards.plans.has(h)) plans.delete(h)
      stale = true
    },
    // the ground or what stands on it changed in (x0, z0)-(x1, z1): those yards worked out again
    refresh(x0 = -Infinity, z0 = -Infinity, x1 = Infinity, z1 = Infinity) {
      const pad = 16
      for (const h of yards.plans.keys()) if (h.x > x0 - pad && h.x < x1 + pad && h.z > z0 - pad && h.z < z1 + pad) { yards.forget(h); plans.delete(h) }
      stale = true
    },
    setQuality(isLow) { reach = YARD_REACH[isLow ? 'low' : 'high']; stale = true },
  }
}
