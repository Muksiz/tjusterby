// Pooled 3D crash debris (painted body shards, twisted bumper/trim strips, engine chunks, and shattered glass):
// one InstancedMesh draw call, built lazily on first impact, hidden when idle, zero GC per frame.
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'

const MAX = 96
const PALETTES = {
  m5: [0x087663, 0x087663, 0x0b0e12, 0x151a21, 0x22262e, 0xc3ccd6, 0xdbe9f4],
  avant: [0x1f5c46, 0x1f5c46, 0x0b0e12, 0x151a21, 0x22262b, 0xc4ccd2, 0xe8902c, 0xdbe9f4],
  passat: [0x8d98a3, 0x8d98a3, 0x0b0e12, 0x151a21, 0x22262b, 0xdde4ea, 0xdbe9f4],
  supra: [0x72c5f4, 0x72c5f4, 0x0b0e12, 0x151a21, 0x22262e, 0xc8d2dc, 0xdbe9f4],
  s1000rr: [0xf0f3f6, 0xf0f3f6, 0x1664c0, 0xd9232a, 0x1a1e24, 0xc99c38, 0xb4bcc4],
  van: [0xe6eaec, 0xe6eaec, 0x008b74, 0x1d2328, 0xe88c24, 0xc3ccd6, 0xdbe9f4],
  truck: [0x007f6a, 0x007f6a, 0xdde3e6, 0x1a2024, 0x2d343a, 0xe88c24, 0xdbe9f4],
}
const GRAVITY = 16

export function createDebris(scene) {
  const geo = new THREE.BoxGeometry(.38, .06, .26)
  const mat = standardMat({ roughness: .32, metalness: .58 })
  mat.userData.noSnow = true
  const mesh = new THREE.InstancedMesh(geo, mat, MAX)
  mesh.castShadow = false
  mesh.receiveShadow = false
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.userData.dynamic = true
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0)
  for (let i = 0; i < MAX; i++) {
    mesh.setMatrixAt(i, ZERO)
    mesh.setColorAt(i, new THREE.Color(PALETTES.m5[i % PALETTES.m5.length]))
  }
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  scene.add(mesh)

  const items = Array.from({ length: MAX }, () => ({
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0,
    sx: 1, sy: 1, sz: 1, life: 0, age: 1e9,
  }))
  const dummy = new THREE.Object3D()
  const col = new THREE.Color()
  let next = 0, alive = 0

  function burst(x, y, z, nx, nz, count, speed = 9, kind = 'm5') {
    const colors = PALETTES[kind] ?? PALETTES.m5
    for (let k = 0; k < count; k++) {
      const idx = next
      const p = items[idx]
      next = (next + 1) % MAX
      const a = Math.atan2(-nz, nx) + (Math.random() - .5) * 2.8
      const sp = speed * (.35 + Math.random() * 1.15)
      p.x = x + (Math.random() - .5) * 1.25
      p.y = y + .18 + Math.random() * .85
      p.z = z + (Math.random() - .5) * 1.25
      p.vx = Math.cos(a) * sp
      p.vz = -Math.sin(a) * sp
      p.vy = 3.2 + Math.random() * (4.8 + speed * .58)
      p.rx = Math.random() * 6.28
      p.ry = Math.random() * 6.28
      p.rz = Math.random() * 6.28
      p.wx = (Math.random() - .5) * 22
      p.wy = (Math.random() - .5) * 22
      p.wz = (Math.random() - .5) * 22
      // Varied wreckage shapes: twisted bumper bars, torn body panels, heavy chunks, and sharp glass shards
      const shape = k % 4
      if (shape === 0) {
        // Long twisted bumper / trim bar
        p.sx = 1.4 + Math.random() * 1.4; p.sy = .7 + Math.random() * .7; p.sz = .35 + Math.random() * .35
      } else if (shape === 1) {
        // Bent sheet-metal hood / fender panel
        p.sx = .9 + Math.random() * 1.1; p.sy = .45 + Math.random() * .55; p.sz = .85 + Math.random() * 1.05
      } else if (shape === 2) {
        // Chunky mechanical / trim fragment
        p.sx = .55 + Math.random() * .65; p.sy = 1.2 + Math.random() * 1.4; p.sz = .55 + Math.random() * .65
      } else {
        // Glinting headlight / windscreen glass shard
        p.sx = .35 + Math.random() * .45; p.sy = .35 + Math.random() * .35; p.sz = .35 + Math.random() * .45
      }
      p.age = 0
      p.life = 3.2 + Math.random() * 2.8
      col.setHex(shape === 3 ? 0xdbe9f4 : colors[(idx + k) % colors.length])
      mesh.setColorAt(idx, col)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.visible = true
    alive = MAX
  }

  function update(dt, groundY) {
    if (!alive || !(dt > 0)) return
    let active = 0
    for (let i = 0; i < MAX; i++) {
      const p = items[i]
      if (p.age >= p.life) {
        mesh.setMatrixAt(i, ZERO)
        continue
      }
      p.age += dt
      if (p.age >= p.life) {
        mesh.setMatrixAt(i, ZERO)
        continue
      }
      active++
      p.vy -= GRAVITY * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      const floor = groundY(p.x, p.z) + .05
      if (p.y < floor) {
        p.y = floor
        if (Math.abs(p.vy) > .8) {
          p.vy = -p.vy * .38
          p.vx *= .62; p.vz *= .62
          p.wx *= .6; p.wy *= .6; p.wz *= .6
        } else {
          p.vy = 0
          const drag = Math.exp(-dt * 8)
          p.vx *= drag; p.vz *= drag
          p.wx *= drag; p.wy *= drag; p.wz *= drag
        }
      }
      p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt
      const fade = p.age > p.life - .5 ? Math.max(0, (p.life - p.age) / .5) : 1
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(p.rx, p.ry, p.rz)
      dummy.scale.set(p.sx * fade, p.sy * fade, p.sz * fade)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    alive = active
    if (!active) mesh.visible = false
  }

  function clear() {
    for (let i = 0; i < MAX; i++) { items[i].age = 1e9; mesh.setMatrixAt(i, ZERO) }
    mesh.instanceMatrix.needsUpdate = true
    mesh.visible = false
    alive = 0
  }

  return { burst, update, clear }
}
