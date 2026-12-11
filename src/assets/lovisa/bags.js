// A heap of rubbish bags.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { rng } from '../../world/geo.js'
import { instanced } from '../../world/kit.js'

// rubbish bags in a heap (count, around 0, 0), for the quay and the ship's deck
function bags(n, rad, seed, h = 3) {
  const r = rng(seed), items = []
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * rad, y = (1 - d / rad) * h * r.range(.5, 1)
    items.push({ x: Math.cos(a) * d, y, z: Math.sin(a) * d * .7, ry: r() * 3, s: r.range(.9, 1.5), color: r.pick([0x1d1f1e, 0x2b2d2c, 0x2e4a2f, 0x3a5d80, 0xd8d6cf, 0x5a4a3a, 0x1d1f1e]) })
  }
  return instanced(new THREE.IcosahedronGeometry(.75, 0), standardMat({ roughness: .5, metalness: .1 }), items)
}

// ---------- the town and the countryside ----------

export { bags }
