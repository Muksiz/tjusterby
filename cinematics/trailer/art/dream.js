// The trailer's dream vocabulary: a moon that is too large, a door that leads somewhere else, good weather.
// They return in unrelated scenes, sometimes in the background, so the film seems to remember itself.
import {
  T,
  PI,
  tau,
  sin,
  cos,
  rng,
  range,
  node,
  put,
  slab,
  oval,
  drum,
  form,
  tube,
  rod,
  light,
  lit,
  mist,
  finish,
  bitmap,
  instances,
  surface,
  brass,
  cream,
  steel,
  black,
} from './workshop.js'
import { Reflector } from 'three/addons/objects/Reflector.js'

// ---- skies

// Sky colours that no weather produces: zenith, horizon, toward the light, glow, fog, fog density, cloud cover.
export const moods = {
  bath: [0x5fb3c4, 0xcdf5e1, 0xfff3c4, 0xffe6a0, 0xc9efe0, 0.008, 0.5],
  dusk: [0x3c2a6a, 0xa8568f, 0xff8d8d, 0xd0486a, 0x8d4f88, 0.01, 0.4],
  sunny: [0x2f8fea, 0xb9e4ff, 0xfff2c8, 0xffe4a0, 0xcdebf8, 0.0042, 0.5],
  candy: [0x4c9df2, 0xffd0e2, 0xffe6bf, 0xffc7a8, 0xf6d8e8, 0.006, 0.52],
  mint: [0x45b7cf, 0xd2faea, 0xfff5c4, 0xffe9a0, 0xd2f5e8, 0.006, 0.5],
  peach: [0x5d95ea, 0xffcf9f, 0xffe09a, 0xffb060, 0xffd9b4, 0.0055, 0.5],
  rose: [0x6f78ea, 0xff9fc6, 0xffc796, 0xff9080, 0xf2a8cc, 0.0055, 0.44],
  party: [0x3550c4, 0xf58fb8, 0xffb86c, 0xff8a58, 0xb884c8, 0.005, 0.36],
}
export function mood(env, name, density) {
  const [zenith, horizon, sunward, glow, fog, haze, cloud] = moods[name]
  const U = env.sky.uniforms
  U.uZenith.value.set(zenith)
  U.uHorizon.value.set(horizon)
  U.uSunward.value.set(sunward)
  U.uGlow.value.set(glow).multiplyScalar(0.5)
  U.uOvercast.value.set(horizon).lerp(new T.Color(0xffffff), 0.35)
  U.uClouds.value = cloud
  env.scene.fog.color.set(fog)
  env.scene.fog.density = density ?? haze
  return env
}

// ---- the moon

const lunar = bitmap(1024, 1024, (g, w, h) => {
  const rand = rng(1969)
  g.fillStyle = '#f4ead8'
  g.fillRect(0, 0, w, h)
  // seas
  for (let i = 0; i < 26; i++) {
    const x = rand() * w,
      y = h * (0.2 + 0.6 * rand()),
      r = 40 + rand() * 120
    const shade = g.createRadialGradient(x, y, 0, x, y, r)
    shade.addColorStop(0, 'rgba(150,140,160,0.36)')
    shade.addColorStop(0.7, 'rgba(160,148,165,0.22)')
    shade.addColorStop(1, 'rgba(170,160,170,0)')
    g.fillStyle = shade
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  // craters with a lit lip
  for (let i = 0; i < 210; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = 2 + 17 * rand() ** 4
    g.fillStyle = 'rgba(140,128,140,0.3)'
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    g.fill()
    g.strokeStyle = 'rgba(255,252,240,0.55)'
    g.lineWidth = 1 + r * 0.09
    g.beginPath()
    g.arc(x, y, r, 0.6, 3.4)
    g.stroke()
  }
})
export function moon(p, x, y, z, r, color = 0xfff0dc, glow = 1) {
  const m = node(p, x, y, z)
  const face = new T.MeshBasicMaterial({ map: lunar, color: new T.Color(color).multiplyScalar(glow), fog: false })
  const globe = form(m, new T.SphereGeometry(r, 96, 64), face)
  globe.rotation.y = -0.6
  globe.castShadow = globe.receiveShadow = false
  for (const [k, a] of [
    [3.1, 0.34],
    [5.6, 0.16],
  ]) {
    const halo = mist(m, color, 0, 0, -r * 0.6, r * k, r * k, a * glow)
    halo.material.fog = false
    halo.material.blending = T.AdditiveBlending
  }
  return { root: m, globe, face }
}

// ---- the door

const doorPaint = [0xf7b92e, 0xff7f9e, 0x3fa9e0, 0xff8a3c, 0x58bf72, 0xfff4e0, 0x9a78e0]
export const threshold = (color, gain = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(gain), side: T.DoubleSide })
export function door(p, x, y, z, { paint = 0, beyond = 0xffe2b0, gain = 2.4, lamp = 5, veil = 0.3 } = {}) {
  const root = node(p, x, y, z)
  const coat = finish(doorPaint[paint % doorPaint.length], 0.38)
  for (const s of [-1, 1]) {
    slab(root, cream, 0.56 * s, 1.08, 0, 0.13, 2.28, 0.21, 0.012)
    slab(root, cream, 0.56 * s, 0.1, 0.02, 0.17, 0.2, 0.25, 0.012)
  }
  slab(root, cream, 0, 2.2, 0, 1.31, 0.15, 0.23, 0.012)
  slab(root, cream, 0, 2.3, 0, 1.42, 0.06, 0.3, 0.012)
  slab(root, 0xa08a6c, 0, 0.012, 0, 1.06, 0.034, 0.31)
  const glow = form(root, new T.PlaneGeometry(0.99, 2.12), threshold(beyond, gain), 0, 1.07, -0.03)
  const leaf = node(root, -0.492, 0.03, 0.035)
  slab(leaf, coat, 0.492, 1.06, 0, 0.976, 2.1, 0.05, 0.006)
  for (const [py, h] of [
    [0.46, 0.58],
    [1.42, 1.05],
  ])
    for (const s of [-1, 1])
      for (const side of [-1, 1]) {
        slab(leaf, coat, 0.492 + s * 0.222, py, side * 0.027, 0.33, h, 0.018, 0.006)
        slab(leaf, coat, 0.492 + s * 0.222, py, side * 0.037, 0.25, h - 0.09, 0.014, 0.005)
      }
  for (const side of [-1, 1]) {
    drum(leaf, brass, 0.886, 0.97, side * 0.045, 0.011, 0.05, 'z')
    oval(leaf, brass, 0.886, 0.97, side * 0.083, 0.031)
  }
  for (const hy of [0.28, 1.06, 1.84]) drum(leaf, brass, 0.004, hy, 0.02, 0.013, 0.12)
  const spill = light(root, beyond, 0, 0, 1.2, 0.9)
  const haze = mist(root, beyond, 0, 1.1, 0.2, 2.6, 3.3, 0)
  haze.material.blending = T.AdditiveBlending
  return {
    root,
    leaf,
    glow,
    open(k) {
      leaf.rotation.y = -1.92 * k
      spill.intensity = lamp * k
      haze.material.opacity = veil * k
    },
  }
}

// ---- the beach ball

// Height of a ball bouncing on the beat. Parabolas, no spring.
export const bounce = (beats, h) => {
  const f = ((beats % 1) + 1) % 1
  return 4 * h * f * (1 - f)
}

// ---- floors

export function checker(w, h, a = '#f3ece0', b = '#22202a', n = 2) {
  const map = bitmap(512, 512, (g) => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.fillStyle = (i + j) % 2 ? a : b
        g.fillRect((i * 512) / n, (j * 512) / n, 512 / n, 512 / n)
      }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(w / n, h / n)
  return map
}
export function chess(p, x, y, z, w, d, a, b, rough = 0.16) {
  const floor = form(p, new T.PlaneGeometry(w, d), finish(0xffffff, rough, 0.08, { map: checker(w, d, a, b) }), x, y, z)
  floor.rotation.x = -PI / 2
  return floor
}
const grout = {}
export function tiles(p, color, x, y, z, w, h, axis = 'z', size = 0.25) {
  // glazed squares with a pale joint; one canvas per colour
  const key = color
  grout[key] ??= bitmap(256, 256, (g) => {
    g.fillStyle = '#dfe9e4'
    g.fillRect(0, 0, 256, 256)
    const rand = rng(color & 255)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const c = new T.Color(color).multiplyScalar(0.9 + 0.16 * rand())
        g.fillStyle = '#' + c.getHexString()
        g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60)
      }
  })
  const map = grout[key].clone()
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(w / (4 * size), h / (4 * size))
  const wall = form(p, new T.PlaneGeometry(w, h), finish(0xffffff, 0.19, 0.04, { map, side: T.DoubleSide }), x, y, z)
  if (axis === 'x') wall.rotation.y = PI / 2
  if (axis === 'y') wall.rotation.x = -PI / 2
  return wall
}

// Still water indoors: a mirror under a tinted skin, with slow caustic lines crossing it.
export function still(p, x, y, z, w, d, tint = 0x58c9c4, opacity = 0.42) {
  const mirror = new Reflector(new T.PlaneGeometry(w, d), {
    color: 0xa9b8b6,
    textureWidth: 1024,
    textureHeight: 576,
  })
  mirror.rotation.x = -PI / 2
  put(p, mirror, x, y, z)
  const skin = form(
    p,
    new T.PlaneGeometry(w, d),
    finish(tint, 0.07, 0.12, { transparent: true, opacity, depthWrite: false }),
    x,
    y + 0.004,
    z,
  )
  skin.rotation.x = -PI / 2
  return skin
}

// ---- clouds

// A cloud you could sit on. Overlapping balls with a flat belly, lit by the scene.
const fluff = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x554a5c, emissiveIntensity: 0.55 })
const puff = new T.IcosahedronGeometry(1, 4)
export function cumulus(p, x, y, z, size = 1, seed = 1, n = 22) {
  const c = node(p, x, y, z)
  const rand = rng(seed * 77 + 5)
  c.scale.setScalar(size)
  instances(c, puff, fluff, n, (o) => {
    const a = rand() * 2 - 1
    const top = (1 - a * a) * 0.75
    o.position.set(a * 2.1, top * rand() * 0.85, (rand() - 0.5) * 1.2)
    const r = 0.34 + 0.52 * (1 - Math.abs(a)) * (0.5 + rand() * 0.5)
    o.scale.set(r * 1.16, r * (0.84 + 0.2 * rand()), r)
    o.rotation.y = rand() * 6
  })
  return c
}
// A floor of cloud to the horizon.
export function cloudSea(p, y, span, n, seed = 3, c = 0xffffff) {
  const rand = rng(seed)
  const solid = fluff.clone()
  solid.color.set(c)
  const deck = instances(p, puff, solid, n, (o) => {
    const x = (rand() - 0.5) * span,
      z = (rand() - 0.72) * span
    const r = 2.2 + 5.8 * rand() ** 2
    o.position.set(x, y - r * 0.62 - 0.4 * rand(), z)
    o.scale.set(r * (1.3 + 0.7 * rand()), r * 0.7, r * (1.1 + 0.5 * rand()))
    o.rotation.y = rand() * 6
  })
  deck.castShadow = false
  deck.frustumCulled = false
  return deck
}

// ---- small things that float

const wing = surface(12, 8, (u, v) => {
  const r = sin(PI * u) ** 0.6 * (0.6 + 0.4 * u)
  return [(v - 0.42) * r * 0.1, 0, u * 0.09]
})
const petals = [0xff9a2e, 0xffd93b, 0x58b8f5, 0xff7fb2, 0xfff3e0]
export function butterfly(p, i = 0) {
  const c = petals[i % petals.length]
  const m = node(p)
  oval(m, 0x6a5a50, 0, 0, 0, 0.026, 0.006, 0.006)
  const skin = finish(c, 0.9, 0, { side: T.DoubleSide, emissive: c, emissiveIntensity: 0.24 })
  const pair = [-1, 1].map((s) => {
    const w = node(m)
    w.scale.z = s
    form(w, wing, skin)
    return { w, s }
  })
  return {
    root: m,
    beat(t) {
      const a = 0.95 * sin(t * 17)
      for (const { w, s } of pair) w.rotation.x = -s * a
    },
  }
}

// ---- furniture for nobody

export function chair(p, x = 0, y = 0, z = 0, m = 0xe9dccb) {
  const c = node(p, x, y, z)
  const coat = typeof m === 'number' ? finish(m, 0.5) : m
  slab(c, coat, 0, 0.45, 0, 0.43, 0.035, 0.42, 0.013)
  for (const s of [-1, 1]) {
    rod(c, coat, 0.016, [s * 0.18, 0.44, 0.17], [s * 0.2, 0, 0.2])
    tube(
      c,
      coat,
      0.017,
      [s * 0.2, 0, -0.22],
      [s * 0.185, 0.45, -0.18],
      [s * 0.175, 0.72, -0.21],
      [s * 0.15, 0.96, -0.25],
    )
    rod(c, coat, 0.009, [s * 0.19, 0.2, 0.18], [s * 0.19, 0.2, -0.2])
  }
  tube(c, coat, 0.019, [-0.15, 0.95, -0.25], [-0.08, 1, -0.262], [0.08, 1, -0.262], [0.15, 0.95, -0.25])
  for (let i = -2; i <= 2; i++) rod(c, coat, 0.007, [i * 0.055, 0.46, -0.18], [i * 0.052, 0.985, -0.256])
  return c
}

const cartoon = bitmap(384, 288, (g, w, h) => {
  g.fillStyle = '#6cc8ff'
  g.fillRect(0, 0, w, h)
  for (const [i, c] of ['#ff5a5f', '#ff9f43', '#ffe14d', '#5fd47a', '#4aa8ff', '#a77bff'].entries()) {
    g.strokeStyle = c
    g.lineWidth = 13
    g.beginPath()
    g.arc(w * 0.5, h * 0.96, 205 - i * 13, PI, tau)
    g.stroke()
  }
  g.fillStyle = '#ffd52e'
  g.beginPath()
  g.arc(w * 0.5, h * 0.56, 58, 0, tau)
  g.fill()
  g.strokeStyle = g.fillStyle = '#6a3b10'
  g.lineWidth = 6
  g.beginPath()
  g.arc(w * 0.5, h * 0.57, 31, 0.35, PI - 0.35)
  g.stroke()
  for (const s of [-1, 1]) {
    g.beginPath()
    g.arc(w * 0.5 + s * 20, h * 0.51, 6, 0, tau)
    g.fill()
  }
  g.fillStyle = '#58c45c'
  g.beginPath()
  g.ellipse(w * 0.3, h * 1.06, 190, 70, 0, 0, tau)
  g.ellipse(w * 0.85, h * 1.08, 160, 76, 0, 0, tau)
  g.fill()
})
export function television(p, x, y, z, size = 1) {
  const tv = node(p, x, y, z)
  tv.scale.setScalar(size)
  const wood = finish([0xff7f6a, 0x49b6d6, 0xffc640, 0x7fce7a][Math.abs(Math.round(x * 7 + z * 3)) % 4], 0.35)
  slab(tv, wood, 0, 0.36, 0, 0.82, 0.62, 0.48, 0.04)
  slab(tv, black, -0.07, 0.37, 0.236, 0.62, 0.51, 0.03, 0.03)
  const map = cartoon.clone()
  const glass = new T.MeshBasicMaterial({ map, color: new T.Color(1.15, 1.15, 1.15) })
  const tube0 = surface(20, 16, (u, v) => {
    const a = u * 2 - 1,
      b = 1 - v * 2
    return [a * 0.27 * (1 - 0.04 * b * b), b * 0.21 * (1 - 0.05 * a * a), 0.034 * (1 - a * a) * (1 - b * b)]
  })
  form(tv, tube0, glass, -0.07, 0.37, 0.252)
  for (let i = 0; i < 2; i++) drum(tv, steel, 0.325, 0.52 - i * 0.12, 0.25, 0.032, 0.04, 'z')
  for (let i = 0; i < 6; i++) slab(tv, black, 0.325, 0.29 - i * 0.024, 0.243, 0.09, 0.008, 0.01)
  for (const s of [-1, 1]) {
    rod(tv, steel, 0.005, [0, 0.67, -0.05], [s * 0.3, 1.14, -0.1])
    rod(tv, wood, 0.016, [s * 0.32, 0.06, 0.15], [s * 0.38, -0.14, 0.2])
    rod(tv, wood, 0.016, [s * 0.32, 0.06, -0.15], [s * 0.38, -0.14, -0.2])
  }
  light(tv, 0xffe6b0, 0.9, -0.07, 0.4, 0.7)
  return {
    root: tv,
    play(t) {
      // The set hops on its legs; the sun on the screen rocks with it.
      tv.rotation.z = 0.07 * sin(t * 9.26)
      tv.position.y = y + 0.09 * Math.abs(sin(t * 4.63))
    },
  }
}

export function mushroom(p, x, z, h = 0.5, c = 0xcf3b31) {
  const m = node(p, x, 0, z)
  m.scale.setScalar(h)
  const stem = finish(0xf3ead6, 0.8)
  form(
    m,
    new T.LatheGeometry(
      [
        [0, 0],
        [0.17, 0.01],
        [0.14, 0.12],
        [0.1, 0.42],
        [0.11, 0.72],
      ].map(([r, y]) => new T.Vector2(r, y)),
      32,
    ),
    stem,
  )
  const cap = node(m, 0, 0.67, 0)
  form(
    cap,
    new T.LatheGeometry(
      range(18, (i) => {
        const a = (i / 17) * (PI / 2)
        return new T.Vector2(0.48 * sin(a), 0.34 * cos(a))
      }).reverse(),
      48,
    ),
    finish(c, 0.34, 0, { side: T.DoubleSide }),
  )
  form(cap, new T.ConeGeometry(0.47, 0.08, 48, 1, true), finish(0xeadcc0, 0.9, 0, { side: T.DoubleSide }), 0, 0.03, 0)
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      b = 0.16 + 0.078 * i
    oval(cap, cream, 0.48 * sin(b) * cos(a), 0.34 * cos(b), 0.48 * sin(b) * sin(a), 0.045, 0.019, 0.045).rotation.set(
      b * sin(a),
      0,
      -b * cos(a),
    )
  }
  return m
}

// A ladder of light on the water under the moon.
export function moonPath(p, z0, z1, width, c = 0xffe9c8, n = 130) {
  const rand = rng(88)
  const glints = range(n, (i) => {
    const k = i / n
    const g = slab(
      p,
      lit(c, 1.5),
      (rand() - 0.5) * width * (0.25 + k),
      0.012,
      z0 + (z1 - z0) * k,
      0.3 + rand() * width * 0.28,
      0.004,
      0.05 + 0.14 * k,
    )
    g.userData.phase = rand() * 6.28
    g.userData.w = g.scale.x
    return g
  })
  return (t) =>
    glints.forEach((g) => {
      g.scale.x = g.userData.w * (0.35 + 0.65 * Math.abs(sin(t * 1.4 + g.userData.phase)))
    })
}

export const ring = (n, r, place) =>
  range(n, (i) => {
    const a = (tau * i) / n
    return place(r * sin(a), r * cos(a), a, i)
  })

// ---- good weather and parties

const spectrum = [0xff4d55, 0xff9433, 0xffdf3d, 0x55d06d, 0x3fa8ff, 0x6a6cf5, 0xb06af0]
export function rainbow(p, x, y, z, r, opacity = 0.62) {
  const arc = node(p, x, y, z)
  spectrum.forEach((c, i) => {
    const m = new T.MeshBasicMaterial({ color: c, transparent: true, opacity, depthWrite: false, fog: false })
    const band = form(arc, new T.RingGeometry(r * (0.97 - i * 0.03), r * (1.001 - i * 0.03), 96, 1, 0, PI), m)
    band.castShadow = band.receiveShadow = false
  })
  return arc
}

const paper = [0xff5566, 0xffcc33, 0x3fb3f0, 0x5fd080, 0xc07cf0, 0xfff4e2]
// Falling paper in a box. It loops, so any time can be drawn directly.
export function confetti(p, [x, y, z], [w, h, d], n = 260, size = 1) {
  const flakes = paperMesh(p, n, size)
  const o = new T.Object3D()
  return (t, k = 1) => {
    flakes.visible = k > 0
    for (let i = 0; i < n; i++) {
      const a = (i * 0.61803) % 1,
        b = (i * 0.75488) % 1,
        c = (i * 0.56984) % 1
      const f = (a + t * (0.11 + 0.07 * b)) % 1
      o.position.set(x + (b - 0.5) * w + 0.1 * w * 0.2 * sin(t * 2 + i), y + h * (0.5 - f), z + (c - 0.5) * d)
      o.rotation.set(t * (2 + 3 * a) + i, i, t * (1 + 2 * b))
      o.scale.setScalar(k)
      o.updateMatrix()
      flakes.setMatrixAt(i, o.matrix)
    }
    flakes.instanceMatrix.needsUpdate = true
  }
}
function paperMesh(p, n, size) {
  const m = finish(0xffffff, 0.6, 0, { side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.12 })
  const mesh = instances(p, new T.PlaneGeometry(0.06 * size, 0.035 * size), m, n, (o, i) => {
    o.position.set(0, 0, 0)
    return new T.Color(paper[i % paper.length])
  })
  mesh.frustumCulled = false
  mesh.castShadow = false
  return mesh
}

export function bunting(p, a, b, n = 14, sag = 0.5, size = 0.3) {
  const at = (u) => [
    a[0] + (b[0] - a[0]) * u,
    a[1] + (b[1] - a[1]) * u - 4 * sag * u * (1 - u),
    a[2] + (b[2] - a[2]) * u,
  ]
  tube(p, cream, 0.007, ...range(13, (i) => at(i / 12)))
  const flag = new T.Shape()
  flag.moveTo(-0.45, 0)
  flag.lineTo(0.45, 0)
  flag.lineTo(0, -1)
  const g = new T.ShapeGeometry(flag)
  const turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0])
  return range(n, (i) => {
    const f = form(p, g, finish(paper[i % 5], 0.8, 0, { side: T.DoubleSide }), ...at((i + 0.5) / n))
    f.scale.setScalar(size)
    f.rotation.y = turn
    return f
  })
}

export function partyHat(p, x, y, z, size = 0.2, i = 0) {
  const h = node(p, x, y, z)
  h.scale.setScalar(size)
  form(h, new T.ConeGeometry(0.45, 1.1, 32), finish(paper[i % 5], 0.45), 0, 0.55, 0)
  for (let k = 0; k < 14; k++) {
    const v = 0.12 + 0.055 * k,
      a = k * 2.4
    oval(h, paper[(i + 1 + (k % 3)) % 6], 0.45 * (1 - v) * sin(a), v * 1.1, 0.45 * (1 - v) * cos(a), 0.06)
  }
  oval(h, cream, 0, 1.12, 0, 0.16)
  return h
}

export function sunflower(p, x, z, h = 3, r = 0.6) {
  const f = node(p, x, 0, z)
  tube(
    f,
    0x4f9a3c,
    0.035 + r * 0.05,
    [0, 0, 0],
    [0.09 * h, h * 0.4, 0],
    [0.02 * h, h * 0.8, 0.02 * h],
    [0, h, 0.06 * h],
  )
  for (const [y, s] of [
    [0.3, 1],
    [0.46, -1],
    [0.62, 1],
  ]) {
    const leaf = oval(f, 0x62b04a, s * r * 0.75 + 0.05 * h, y * h, 0, r * 0.72, 0.03, r * 0.3)
    leaf.rotation.z = s * 0.45
  }
  const head = node(f, 0, h, 0.06 * h)
  const gold = finish(0xffc41f, 0.6, 0, { emissive: 0xff9a00, emissiveIntensity: 0.12 })
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 18; i++) {
      const a = ((i + k * 0.5) * tau) / 18
      const petal = oval(head, gold, r * 0.82 * cos(a), r * 0.82 * sin(a), -0.03 * k, r * 0.36, r * 0.13, 0.025)
      petal.rotation.z = a
    }
  oval(head, 0x6b3f1d, 0, 0, 0.03, r * 0.56, r * 0.56, r * 0.16)
  instances(head, new T.SphereGeometry(r * 0.032, 8, 6), 0x9a6230, 110, (o, i) => {
    const q = r * 0.05 * Math.sqrt(i)
    o.position.set(
      q * cos(i * 2.4),
      q * sin(i * 2.4),
      0.03 + r * 0.16 * Math.sqrt(Math.max(0, 1 - (q / (r * 0.56)) ** 2)),
    )
  })
  return { root: f, head }
}

// A handful of butterflies round a point.
export function flutter(p, [x, y, z], spread, n = 7, size = 1) {
  const all = range(n, (i) => {
    const b = butterfly(p, i)
    b.root.scale.setScalar(size)
    return b
  })
  return (t) =>
    all.forEach(({ root, beat }, i) => {
      beat(t + i)
      const a = t * (0.8 + 0.05 * i) + i * 2.4
      const r = spread * (0.45 + 0.55 * ((i * 0.618) % 1))
      root.position.set(x + r * sin(a), y + spread * 0.35 * sin(t * 1.3 + i * 2), z + r * 0.7 * cos(a))
      root.rotation.y = a
    })
}
