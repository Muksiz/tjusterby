// The trailer's dream vocabulary: a moon that is too large and a door that leads somewhere else.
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
  bath: [0x6aa5ae, 0xc3ded2, 0xe9e3c8, 0xd9c08a, 0xb6d2c6, 0.008, 0.5],
  sunny: [0x44709f, 0xb9cbd6, 0xd9d6c8, 0xe0cda8, 0xb4c3cb, 0.0042, 0.56],
  pale: [0x7590a8, 0xc5ccd0, 0xd6d2c6, 0xcfc0a4, 0xc0c8cb, 0.006, 0.66],
  golden: [0x53708f, 0xc9b495, 0xdcb27c, 0xc98a4c, 0xb9a68c, 0.0055, 0.5],
  rose: [0x4a5c7c, 0xa8959c, 0xcf9f86, 0xb9735a, 0x95898f, 0.0055, 0.5],
  late: [0x273754, 0x7b7388, 0xc08a72, 0xa35f48, 0x66657a, 0.005, 0.42],
  dusk: [0x232c48, 0x6d6179, 0xb07a6a, 0x8f4f42, 0x57556b, 0.01, 0.4],
}
export function mood(env, name, density) {
  const [zenith, horizon, sunward, glow, fog, haze, cloud] = moods[name]
  const U = env.sky.uniforms
  U.uZenith.value.set(zenith)
  U.uHorizon.value.set(horizon)
  U.uSunward.value.set(sunward)
  U.uGlow.value.set(glow).multiplyScalar(0.16)
  U.uOvercast.value.set(horizon).lerp(new T.Color(0xffffff), 0.22)
  U.uClouds.value = cloud
  env.scene.fog.color.set(fog)
  env.scene.fog.density = density ?? haze
  return env
}

// ---- the moon

// A floor that mirrors the room under a thin coat of its own.
export function gloss(p, x, y, z, w, d, skin, color = 0x8a8a8a) {
  const mirror = new Reflector(new T.PlaneGeometry(w, d), { color, textureWidth: 1024, textureHeight: 576 })
  mirror.rotation.x = -PI / 2
  put(p, mirror, x, y, z)
  skin.transparent = true
  skin.depthWrite = false
  const top = form(p, new T.PlaneGeometry(w, d), skin, x, y + 0.002, z)
  top.rotation.x = -PI / 2
  top.receiveShadow = true
  return top
}

// NASA's Lunar Reconnaissance Orbiter colour map, near side in the middle.
const lunar = new T.Texture()
lunar.colorSpace = T.SRGBColorSpace
lunar.anisotropy = 8
export async function loadMoon() {
  lunar.image = await new T.ImageLoader().loadAsync(new URL('./moon.jpg', import.meta.url).href)
  lunar.needsUpdate = true
}
// The game's own map of Tjusterby at night, photographed in the game itself (see README.md).
const chart = new T.Texture()
chart.colorSpace = T.SRGBColorSpace
chart.anisotropy = 8
export async function loadMap() {
  chart.image = await new T.ImageLoader().loadAsync(new URL('./tjusterby.jpg', import.meta.url).href)
  chart.needsUpdate = true
}
// Fills the frame in front of everything. `show(cam, opacity, push)`: a push of 0.1 comes a tenth closer.
export function mapPlate(p) {
  const m = new T.MeshBasicMaterial({ map: chart, transparent: true, depthTest: false, depthWrite: false, fog: false })
  m.color.setScalar(1.02)
  const plate = form(p, new T.PlaneGeometry(16 / 9, 1), m)
  plate.renderOrder = 1000
  plate.castShadow = plate.receiveShadow = plate.frustumCulled = false
  return (cam, opacity, push) => {
    plate.visible = opacity > 0
    m.opacity = opacity
    plate.quaternion.copy(cam.quaternion)
    plate.position.set(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position)
    plate.scale.setScalar(2 * Math.tan((cam.fov * PI) / 360) * (1 + push))
  }
}
// `veil` is the air in front of it: the foot of the disc sinks into the colour of the sky.
export function moon(p, x, y, z, r, color = 0xe9e2d4, veil = 0.2, air = 0xb0a8aa) {
  const m = node(p, x, y, z)
  const face = new T.ShaderMaterial({
    uniforms: {
      map: { value: lunar },
      tint: { value: new T.Color(color) },
      air: { value: new T.Color(air) },
      veil: { value: veil },
    },
    vertexShader:
      'varying vec2 q;varying vec3 n;void main(){q=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform vec3 tint,air;uniform float veil;varying vec2 q;varying vec3 n;
 void main(){
  vec3 c=texture2D(map,q).rgb;
  c=pow(c,vec3(1.18))*1.75*tint*(.86+.14*smoothstep(0.,.35,n.z));
  gl_FragColor=vec4(mix(c,air,veil*(1.-.55*(n.y*.5+.5))),1.);
 }`,
  })
  const globe = form(m, new T.SphereGeometry(r, 128, 96), face)
  globe.rotation.set(0.1, -PI / 2, 0)
  globe.castShadow = globe.receiveShadow = false
  return { root: m, globe, face }
}

// ---- the door

const doorPaint = [0x8a7350, 0xd8d2c4, 0x5d6f78, 0x7c4a36, 0x63705c, 0xe4dfd2, 0x4b5560]
export const threshold = (color, gain = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(gain), side: T.DoubleSide })
export function door(p, x, y, z, { paint = 0, beyond = 0xffe2b0, gain = 2.4, lamp = 3, veil = 0.06 } = {}) {
  const root = node(p, x, y, z)
  const coat = finish(doorPaint[paint % doorPaint.length], 0.38)
  for (const s of [-1, 1]) {
    slab(root, cream, 0.56 * s, 1.08, 0, 0.13, 2.28, 0.21, 0.012)
    slab(root, cream, 0.56 * s, 0.1, 0.02, 0.17, 0.2, 0.25, 0.012)
  }
  slab(root, cream, 0, 2.2, 0, 1.31, 0.15, 0.23, 0.012)
  slab(root, cream, 0, 2.3, 0, 1.42, 0.06, 0.3, 0.012)
  slab(root, 0xa08a6c, 0, 0.012, 0, 1.06, 0.034, 0.31)
  const glow = form(root, new T.PlaneGeometry(0.99, 2.12), threshold(beyond, Math.min(gain, 1.15)), 0, 1.07, -0.03)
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
  // letter slot, keyhole, kick plate, number and a ring knocker
  for (const side of [-1, 1]) {
    slab(leaf, brass, 0.492, 0.79, side * 0.032, 0.27, 0.075, 0.012, 0.004)
    slab(leaf, black, 0.492, 0.79, side * 0.04, 0.2, 0.014, 0.004)
    slab(leaf, brass, 0.886, 0.87, side * 0.032, 0.035, 0.075, 0.012, 0.004)
    drum(leaf, black, 0.886, 0.875, side * 0.04, 0.007, 0.004, 'z')
    slab(leaf, brass, 0.492, 0.11, side * 0.029, 0.9, 0.12, 0.006)
    oval(leaf, brass, 0.492, 1.78, side * 0.05, 0.028)
    form(leaf, new T.TorusGeometry(0.06, 0.009, 8, 24), brass, 0.492, 1.72, side * 0.052)
    for (const x of [0.06, 0.924]) for (const y of [0.1, 2.02]) oval(leaf, brass, x, y, side * 0.028, 0.012, 0.012, 0.006)
  }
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

// A test card: grey grid, circle, bars and a tone scale.
const card = bitmap(384, 288, (g, w, h) => {
  g.fillStyle = '#7f858a'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = '#c9cdd0'
  g.lineWidth = 2
  for (let i = 0; i <= 16; i++) g.strokeRect((i * w) / 16, -2, w / 16, h + 4)
  for (let i = 0; i <= 12; i++) g.strokeRect(-2, (i * h) / 12, w + 4, h / 12)
  g.save()
  g.beginPath()
  g.arc(w / 2, h / 2, 126, 0, tau)
  g.clip()
  g.fillStyle = '#16181a'
  g.fillRect(0, 0, w, h)
  for (const [i, c] of ['#b9b48a', '#8fa9b0', '#7f9a78', '#a08aa0', '#a0695c', '#5d6c94'].entries()) {
    g.fillStyle = c
    g.fillRect(66 + i * 42, 66, 42, 72)
  }
  for (let i = 0; i < 6; i++) {
    g.fillStyle = 'rgb(' + [i * 48, i * 48, i * 48].join() + ')'
    g.fillRect(66 + i * 42, 178, 42, 44)
  }
  g.fillStyle = '#e9e6dc'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '600 24px Inter'
  g.fillText('TJUSTERBY', w / 2, 159)
  g.restore()
})
export function television(p, x, y, z, size = 1) {
  const tv = node(p, x, y, z)
  tv.scale.setScalar(size)
  const wood = finish([0x5d3d28, 0x33302c, 0x77583a, 0x8a8578][Math.abs(Math.round(x * 7 + z * 3)) % 4], 0.4)
  slab(tv, wood, 0, 0.36, 0, 0.82, 0.62, 0.48, 0.04)
  slab(tv, black, -0.07, 0.37, 0.236, 0.62, 0.51, 0.03, 0.03)
  const map = card.clone()
  const glass = new T.MeshBasicMaterial({ map, color: new T.Color(0.8, 0.8, 0.8) })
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
  light(tv, 0xc9d6dc, 0.35, -0.07, 0.4, 0.7)
  return {
    root: tv,
    play(t) {
      const roll = Math.max(0, sin(t * 0.7)) ** 40
      glass.color.setScalar(0.8 - 0.25 * roll + 0.02 * sin(t * 31))
    },
  }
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

// One ray floret, from the disc to its tip.
const ray = surface(4, 12, (u, v) => {
  const w = 0.1 * sin(PI * Math.min(1, 0.12 + v * 0.88)) ** 0.7
  return [0.5 + 0.68 * v, (u - 0.5) * 2 * w, 0.05 * v * v + 0.05 * (u - 0.5) ** 2]
})
export function sunflower(p, x, z, h = 3, r = 0.6) {
  const f = node(p, x, 0, z)
  tube(
    f,
    0x4d6a2c,
    0.02 + r * 0.05,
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
    const leaf = oval(f, 0x4f6e2e, s * r * 0.75 + 0.05 * h, y * h, 0, r * 0.72, 0.03, r * 0.3)
    leaf.rotation.z = s * 0.45
  }
  const head = node(f, 0, h, 0.06 * h)
  const gold = finish(0xd9a021, 0.8, 0, { side: T.DoubleSide })
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 22; i++) {
      const a = ((i + k * 0.5) * tau) / 22
      const petal = form(head, ray, gold, 0, 0, -0.03 * k)
      petal.scale.set(r * (0.94 + 0.12 * sin(i * 5 + k)), r, r)
      petal.rotation.set(0.1 * sin(i * 3), 0.16 * cos(i * 7) - 0.1, a)
    }
  oval(head, 0x2e1d12, 0, 0, 0.03, r * 0.56, r * 0.56, r * 0.16)
  instances(head, new T.SphereGeometry(r * 0.032, 8, 6), 0x5d4020, 110, (o, i) => {
    const q = r * 0.05 * Math.sqrt(i)
    o.position.set(
      q * cos(i * 2.4),
      q * sin(i * 2.4),
      0.03 + r * 0.16 * Math.sqrt(Math.max(0, 1 - (q / (r * 0.56)) ** 2)),
    )
  })
  return { root: f, head }
}
