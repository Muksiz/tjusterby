// Gravel seen close by: stones of every size pressed into sand, a picture of them with their heights and normals, and the
// nodes that lay it over the world from above, deep as the eye nears it (parallax.js). Used over the dirt roads' own
// picture (roadmesh.js gravelMaterial), the small dirt roads and driveways (lanemesh.js) and the drive at home
// (assets/home/backyard.js); what they look like from farther off stays theirs.
import * as THREE from 'three/webgpu'
import { Fn, If, cameraPosition, cameraViewMatrix, dFdx, dFdy, float, mix, normalWorldGeometry, positionWorld, smoothstep, texture, vec2, vec3 } from 'three/tsl'
import { lerp, rng, smooth } from './geo.js'
import { parallax, parallaxOn } from './parallax.js'

export const SPAN = 1.8, DEPTH = .026 // units the picture covers, and from the highest stone to the bottom
const NEAR = 9, FAR = 24 // (units from the eye: all of it nearer than the one, nothing of it past the other)
const ROCK = [[150, 138, 120], [136, 128, 116], [162, 151, 133], [120, 112, 102], [148, 127, 104]], SAND = [150, 130, 102]

const linear = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 }

// { n, tone: rgb (sRGB) and a the height, relief: rg the normal's x and y, mean: its middle colour, linear }. It repeats
// each way
export function gravelBed(n = 512, seed = 71) {
  const r = rng(seed), size = n * n, tone = new Uint8Array(size * 4), relief = new Uint8Array(size * 4), height = new Float32Array(size), which = new Int16Array(size).fill(-1)
  const noise = cells => {
    const v = Float32Array.from({ length: cells * cells }, () => r())
    return (x, y) => {
      const a = x * cells, b = y * cells, i = Math.floor(a), j = Math.floor(b), s = smooth(0, 1, a - i), t = smooth(0, 1, b - j), at = (p, q) => v[(q % cells) * cells + p % cells]
      return lerp(lerp(at(i, j), at(i + 1, j), s), lerp(at(i, j + 1), at(i + 1, j + 1), s), t)
    }
  }
  const lie = noise(9), crumbs = noise(Math.round(n / 4)), grain = Float32Array.from({ length: size }, () => r.range(-1, 1))
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) height[i] = .12 + .2 * lie(x / n, y / n) + .12 * crumbs(x / n, y / n)
  // the stones, most of them small: each an oval with knocked-off sides, lying a little aslant, as deep in the sand as it fell
  const stones = Array.from({ length: 5200 }, () => {
    const big = (.0055 + .017 * r() ** 5) * n, turn = r() * Math.PI
    return { x: r() * n, y: r() * n, big, flat: r.range(.62, 1), c: Math.cos(turn), s: Math.sin(turn), top: r.range(.38, .58) + 17 * big / n, lx: r.range(-.16, .16), ly: r.range(-.16, .16),
      cuts: Array.from({ length: 5 }, (_, k) => { const a = (k + r.range(-.3, .3)) * Math.PI * 2 / 5; return [Math.cos(a), Math.sin(a), r.range(.74, .98)] }), rock: r.pick(ROCK), light: r.range(-16, 12) }
  })
  stones.forEach((s, id) => {
    const R = Math.ceil(s.big)
    for (let y = Math.floor(s.y) - R; y <= s.y + R; y++) for (let x = Math.floor(s.x) - R; x <= s.x + R; x++) {
      const dx = (x - s.x) / s.big, dy = (y - s.y) / s.big, a = dx * s.c + dy * s.s, b = (dy * s.c - dx * s.s) / s.flat
      let out = Math.hypot(a, b)
      for (const [p, q, d] of s.cuts) out = Math.max(out, (a * p + b * q) / d)
      if (out >= 1) continue
      const i = (y + n) % n * n + (x + n) % n, h = (s.top + s.lx * a + s.ly * b) * smooth(1, .45, out)
      if (h > height[i]) { height[i] = h; which[i] = id }
    }
  })
  const sum = [0, 0, 0]
  for (let i = 0; i < size; i++) {
    const s = stones[which[i]], h = Math.min(1, height[i]), [base, light] = s ? [s.rock, s.light] : [SAND, 0], shade = .62 + .38 * smooth(.1, .5, h)
    for (let c = 0; c < 3; c++) { const v = Math.max(0, Math.min(255, (base[c] + light + grain[i] * (s ? 7 : 13)) * shade)); tone[i * 4 + c] = v; sum[c] += linear(tone[i * 4 + c]) }
    tone[i * 4 + 3] = Math.round(h * 255)
  }
  const k = DEPTH / (2 * SPAN / n)
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const dx = (height[y * n + (x + n - 1) % n] - height[y * n + (x + 1) % n]) * k, dy = (height[(y + n - 1) % n * n + x] - height[(y + 1) % n * n + x]) * k, l = 127.5 / Math.hypot(dx, dy, 1)
    relief.set([127.5 + dx * l, 127.5 + dy * l, 0, 255], i * 4)
  }
  return { n, tone, relief, mean: sum.map(s => s / size) }
}

let pictures = null
function maps() {
  if (pictures) return pictures
  const { n, tone, relief, mean } = gravelBed(), made = (data, space) => Object.assign(new THREE.DataTexture(data, n, n), {
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2, colorSpace: space, needsUpdate: true })
  return pictures = { tone: made(tone, THREE.SRGBColorSpace), relief: made(relief, THREE.NoColorSpace), mean }
}

// { near: 0..1, how much of it shows; tint: what to multiply the surface's own middle colour by; normal: in the view's
// space }. on: 0..1, where the gravel lies; unit: how long a unit of the map is in the world it lies in
export function gravelNodes({ on = float(1), unit = 1 } = {}) {
  const { tone, relief, mean } = maps(), q = positionWorld.xz.div(SPAN * unit).toVar(), gx = dFdx(q).toVar(), gy = dFdy(q).toVar()
  const near = smoothstep(NEAR * unit, FAR * unit, positionWorld.distance(cameraPosition)).oneMinus().mul(parallaxOn).mul(on).toVar()
  // (the heights are read at one sharpness, which costs the march far less than a slanted read each step)
  const level = gx.length().max(gy.length()).mul(tone.image.width).max(1).log2().toVar()
  const at = parallax(q, { gx, gy, on, depth: float(DEPTH * unit), near: 5 * unit, far: 9 * unit, steps: 8, height: w => texture(tone, w).level(level).a }).toVar()
  // (no picture of the stones is read where none show: the asphalt lanes share the dirt ones' material)
  const look = (map, none, of) => Fn(() => { const out = none.toVar(); If(near.greaterThan(.004), () => { out.assign(of(texture(map, at).grad(gx, gy))) }); return out })()
  const xy = look(relief, vec2(0), t => t.rg.mul(2).sub(1))
  return {
    near, tint: look(tone, vec3(1), t => t.rgb.div(vec3(...mean))),
    normal: mix(normalWorldGeometry, normalWorldGeometry.add(vec3(xy.x, 0, xy.y)), near).normalize().transformDirection(cameraViewMatrix),
  }
}
