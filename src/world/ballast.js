// The railway's ballast: crushed stones, a picture of them with their heights and their normals, and the material they
// make, deep as the eye nears it (parallax.js). Laid over the world from above, so it needs no uv. Used by infra.js.
import * as THREE from 'three/webgpu'
import { cameraPosition, cameraViewMatrix, dFdx, dFdy, float, mix, normalWorldGeometry, positionWorld, smoothstep, texture, vec3, vec4 } from 'three/tsl'
import { rng, smooth } from './geo.js'
import { standardMat } from './material.js'
import { parallax, parallaxOn } from './parallax.js'

const SPAN = 2.6, CELLS = 26, DEPTH = .06 // units the picture covers, stones across it, units from the highest to the bottom

// { n, tone: rgb (sRGB) and a the height, relief: rg the normal's x and y }. It repeats each way
export function ballast(n = 384, seed = 12) {
  const r = rng(seed), size = n * n, tone = new Uint8Array(size * 4), relief = new Uint8Array(size * 4), height = new Float32Array(size)
  // (each stone: where it lies, how high, how its top slants, its grey)
  const stones = Array.from({ length: CELLS * CELLS }, () => ({ x: r.range(.1, .9), y: r.range(.1, .9), high: r.range(.45, 1), lx: r.range(-.45, .45), ly: r.range(-.45, .45), light: r.range(-26, 24), warm: r.range(-4, 8) }))
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const u = (x + .5) / n * CELLS, v = (y + .5) / n * CELLS, cu = Math.floor(u), cv = Math.floor(v)
    let a = 9, b = 9, s = null, dx = 0, dy = 0
    for (let q = cv - 1; q <= cv + 1; q++) for (let p = cu - 1; p <= cu + 1; p++) {
      const t = stones[(q + CELLS) % CELLS * CELLS + (p + CELLS) % CELLS], ex = u - p - t.x, ey = v - q - t.y, d = ex * ex + ey * ey
      if (d < a) { b = a; a = d; s = t; dx = ex; dy = ey } else if (d < b) b = d
    }
    const top = smooth(.02, .3, Math.sqrt(b) - Math.sqrt(a)), grain = r.range(-1, 1)
    height[i] = Math.max(0, Math.min(1, top * (s.high + s.lx * dx + s.ly * dy) + grain * .015))
    const shade = .55 + .45 * smooth(0, .5, height[i])
    for (const [c, base] of [140, 135, 126].entries()) tone[i * 4 + c] = Math.max(0, Math.min(255, (base + s.light + s.warm * (1 - c) + grain * 9) * shade))
    tone[i * 4 + 3] = Math.round(height[i] * 255)
  }
  const k = DEPTH / (2 * SPAN / n)
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const dx = (height[y * n + (x + n - 1) % n] - height[y * n + (x + 1) % n]) * k, dy = (height[(y + n - 1) % n * n + x] - height[(y + 1) % n * n + x]) * k, l = 127.5 / Math.hypot(dx, dy, 1)
    relief.set([127.5 + dx * l, 127.5 + dy * l, 0, 255], i * 4)
  }
  return { n, tone, relief }
}

let pictures = null
function maps() {
  if (pictures) return pictures
  const { n, tone, relief } = ballast(), made = (data, space) => Object.assign(new THREE.DataTexture(data, n, n), {
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4, colorSpace: space, needsUpdate: true })
  return pictures = { tone: made(tone, THREE.SRGBColorSpace), relief: made(relief, THREE.NoColorSpace) }
}

// color: what tints the stones
export function ballastMaterial(color = 0xffffff) {
  const m = standardMat({ roughness: 1 }), { tone, relief } = maps(), q = positionWorld.xz.div(SPAN).toVar(), gx = dFdx(q).toVar(), gy = dFdy(q).toVar()
  const at = parallax(q, { gx, gy, depth: float(DEPTH), near: 9, far: 18, height: w => texture(tone, w).grad(gx, gy).a }).toVar(), tint = new THREE.Color(color)
  // (lighter and darker stretches, so that the repeats don't show)
  const patch = texture(tone, q.mul(.087)).level(3).r.sub(.25).mul(.7).add(1)
  m.colorNode = vec4(texture(tone, at).grad(gx, gy).rgb.mul(patch).mul(vec3(tint.r, tint.g, tint.b)), 1)
  const xy = texture(relief, at).grad(gx, gy).rg.mul(2).sub(1), near = smoothstep(20, 50, positionWorld.distance(cameraPosition)).oneMinus().mul(parallaxOn)
  m.normalNode = mix(normalWorldGeometry, normalWorldGeometry.add(vec3(xy.x, 0, xy.y)), near).normalize().transformDirection(cameraViewMatrix)
  return m
}
