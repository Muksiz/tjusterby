// Soft billboard particles for smoke, steam, dust and sparkles: one draw call for all of them.
import * as THREE from 'three'

// the wind the particles drift on ([x, z] per second; the flare's flame leans with it, towns.js)
export const WIND = [1.2, -.4]

export function buildParticles(scene, max = 1400) {
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 3), size = new Float32Array(max), alpha = new Float32Array(max)
  const vel = new Float32Array(max * 3), age = new Float32Array(max).fill(1e9), life = new Float32Array(max).fill(1), s0 = new Float32Array(max), grow = new Float32Array(max), a0 = new Float32Array(max), glow = new Uint8Array(max)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage))
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage))
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage))
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 600 }, uLight: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `
      attribute float size; attribute float alpha; attribute vec3 color;
      varying float vA; varying vec3 vC;
      uniform float uScale;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = size * uScale / max(1.0, -mv.z);
        vA = alpha; vC = color;
      }`,
    fragmentShader: `
      varying float vA; varying vec3 vC;
      uniform vec3 uLight;
      void main() {
        vec2 d = gl_PointCoord - .5;
        float r = dot(d, d) * 4.0;
        if (r > 1.0) discard;
        float a = vA * (1.0 - r) * (1.0 - r);
        vec3 c = vC.r > 1.5 ? vC - 1.0 : vC * uLight;
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  })
  const points = new THREE.Points(geo, mat)
  points.frustumCulled = false
  points.renderOrder = 3
  scene.add(points)

  let next = 0, spawned = false, rateScale = 1
  const c = new THREE.Color()
  function spawn(x, y, z, { size: sz = 3, grow: gr = 6, life: lf = 3, color = 0xffffff, rise = 3, drift = 1, spread = .6, alpha: al = .75, vx = 0, vy = 0, vz = 0, bright = false } = {}) {
    const i = next; next = (next + 1) % max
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
    setScale(v) { mat.uniforms.uScale.value = v },
    setLight(color) { mat.uniforms.uLight.value.copy(color) },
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
      for (let i = 0; i < max; i++) {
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
        geo.attributes.position.needsUpdate = geo.attributes.size.needsUpdate = geo.attributes.alpha.needsUpdate = true
        if (colorDirty) geo.attributes.color.needsUpdate = true
      }
    },
    wind(x, z) { windX = x; windZ = z },
  }
}
