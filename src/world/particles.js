// Soft billboard particles for smoke, steam, dust and sparkles: one instanced draw call for all of them.
import * as THREE from 'three/webgpu'
import {
  uniform, instancedBufferAttribute, select, float, dot, max,
  uv, positionView, varying,
} from 'three/tsl'

// the wind the particles drift on ([x, z] per second; the flare's flame leans with it, towns.js)
export const WIND = [1.2, -.4]

export function buildParticles(scene, maxCount = 1400) {
  const pos = new Float32Array(maxCount * 3), col = new Float32Array(maxCount * 3), size = new Float32Array(maxCount), alpha = new Float32Array(maxCount)
  const vel = new Float32Array(maxCount * 3), age = new Float32Array(maxCount).fill(1e9), life = new Float32Array(maxCount).fill(1), s0 = new Float32Array(maxCount), grow = new Float32Array(maxCount), a0 = new Float32Array(maxCount), glow = new Uint8Array(maxCount)
  const posAttr = new THREE.InstancedBufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)
  const colAttr = new THREE.InstancedBufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage)
  const sizeAttr = new THREE.InstancedBufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage)
  const alphaAttr = new THREE.InstancedBufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage)

  const uScale = uniform(600), uLight = uniform(new THREE.Color(1, 1, 1))
  const aPos = instancedBufferAttribute(posAttr)
  const aCol = instancedBufferAttribute(colAttr)
  const aSize = instancedBufferAttribute(sizeAttr)
  const aAlpha = instancedBufferAttribute(alphaAttr)

  const mat = new THREE.PointsNodeMaterial({
    transparent: true, depthWrite: false, sizeAttenuation: false,
  })
  mat.positionNode = aPos
  mat.sizeNode = aSize.mul(uScale).div(max(float(1.0), positionView.z.negate()))
  const vCol = varying(aCol)
  const vAlpha = varying(aAlpha)
  const d = uv().sub(0.5)
  const r = dot(d, d).mul(4.0)
  mat.colorNode = select(vCol.r.greaterThan(1.5), vCol.sub(1.0), vCol.mul(uLight))
  mat.opacityNode = (() => {
    const oneMinusR = float(1.0).sub(r)
    return vAlpha.mul(oneMinusR).mul(oneMinusR)
  })()
  mat.maskNode = r.lessThanEqual(1.0)
  mat.userData.noSnow = true

  const points = new THREE.Sprite(mat)
  points.count = maxCount
  points.userData.attributes = { position: posAttr, color: colAttr, size: sizeAttr, alpha: alphaAttr }
  points.frustumCulled = false
  points.renderOrder = 3
  points.userData.roams = true // (rest.js)
  scene.add(points)

  let next = 0, spawned = false, rateScale = 1
  const c = new THREE.Color()
  function spawn(x, y, z, { size: sz = 3, grow: gr = 6, life: lf = 3, color = 0xffffff, rise = 3, drift = 1, spread = .6, alpha: al = .75, vx = 0, vy = 0, vz = 0, bright = false } = {}) {
    const i = next; next = (next + 1) % maxCount
    pos[i * 3] = x + (Math.random() - .5) * spread; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z + (Math.random() - .5) * spread
    vel[i * 3] = vx + (Math.random() - .5) * drift; vel[i * 3 + 1] = vy + rise * (.7 + Math.random() * .6); vel[i * 3 + 2] = vz + (Math.random() - .5) * drift
    c.set(color)
    col[i * 3] = c.r + (bright ? 1.6 : 0); col[i * 3 + 1] = c.g + (bright ? 1.6 : 0); col[i * 3 + 2] = c.b + (bright ? 1.6 : 0)
    glow[i] = bright ? 1 : 0
    age[i] = 0; life[i] = lf * (.8 + Math.random() * .4); s0[i] = sz; grow[i] = gr; a0[i] = al
    spawned = true
  }
  const emitters = []
  let [windX, windZ] = WIND
  return {
    puff: spawn,
    add(e) { e.acc = 0; e.on = e.on ?? true; emitters.push(e); return e },
    remove(e) { const k = emitters.indexOf(e); if (k >= 0) emitters.splice(k, 1) },
    burst(x, y, z, n, opts = {}) {
      for (let k = 0; k < n; k++) {
        const a = Math.random() * 6.283, sp = opts.speed ?? 6
        spawn(x, y, z, { ...opts, vx: Math.cos(a) * sp * Math.random(), vz: Math.sin(a) * sp * Math.random(), spread: opts.spread ?? 3 })
      }
    },
    setScale(v) { uScale.value = v },
    setLight(color) { uLight.value.copy(color) },
    setQuality(q) { rateScale = q === 'low' ? .45 : 1 },
    update(dt, still) {
      if (!still) for (const e of emitters) {
        if (!e.on) continue
        e.acc += dt * e.rate * rateScale
        while (e.acc >= 1) { e.acc--; spawn(e.x, e.y, e.z, e) }
      }
      const colorDirty = spawned
      spawned = false
      let dirty = colorDirty
      for (let i = 0; i < maxCount; i++) {
        if (age[i] > life[i]) { if (alpha[i]) { alpha[i] = 0; dirty = true } continue }
        dirty = true
        age[i] += dt
        const t = age[i] / life[i]
        vel[i * 3] += (windX - vel[i * 3]) * dt * .3; vel[i * 3 + 2] += (windZ - vel[i * 3 + 2]) * dt * .3
        vel[i * 3 + 1] *= 1 - dt * .4
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt
        size[i] = s0[i] + grow[i] * t
        alpha[i] = a0[i] * Math.min(1, t * 6) * (1 - t) * (glow[i] ? 1 : 1)
      }
      if (dirty) {
        posAttr.needsUpdate = sizeAttr.needsUpdate = alphaAttr.needsUpdate = true
        if (colorDirty) colAttr.needsUpdate = true
      }
    },
    wind(x, z) { windX = x; windZ = z },
  }
}
