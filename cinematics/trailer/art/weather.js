import {
  T,
  V,
  PI,
  sin,
  cos,
  rng,
  put,
  node,
  instances,
  light,
  range,
  slab,
  surfaceMat,
  finish,
  mist,
  motes,
} from './workshop.js'
import { buildSky, buildStars, palette } from '../../intro/gfx/sky.js'
import { spruceGeometry, birchGeometry } from '../../intro/gfx/forest.js'
import { Water } from 'three/addons/objects/Water.js'
import { Reflector } from 'three/addons/objects/Reflector.js'

const skySettings = {
  // Apparent altitude, sun direction in frame, light elevation, fog, cloud cover
  morning: [4, -0.54, 0.28, 0.009, 0.49],
  clear: [22, 0.47, 0.77, 0.004, 0.58],
  amber: [1, 0.34, 0.2, 0.006, 0.42],
  dusk: [-2, -0.44, 0.15, 0.008, 0.42],
  rain: [-5, 0.7, 0.41, 0.035, 0.92],
  fog: [6, -0.85, 0.64, 0.088, 0.91],
  winter: [3, -0.67, 0.31, 0.024, 0.72],
  blue: [-7, 0.1, 0.33, 0.017, 0.32],
  dark: [-12, -0.45, 0.31, 0.02, 0.2],
  room: [8, 0.4, 0.6, 0.018, 0.55],
}
const spruces = [1, 4, 8].map((i) => spruceGeometry(1, i))
const needle = finish(0xffffff, 0.91, 0, { vertexColors: true })
const field = surfaceMat(0x838348, 'earth', 23, 0.92, 0.16)
const snow = surfaceMat(0xe4edfc, 'powder', 18, 0.97, 0.061)
const sand = surfaceMat(0xb79262, 'sand', 23, 0.95, 0.036)
const timber = birchGeometry(4)
const normal = (() => {
  const side = 512,
    a = new Uint8Array(side * side * 4)
  for (let row = 0; row < side; row++)
    for (let col = 0; col < side; col++) {
      const x = (col * 2 * PI) / side,
        y = (row * 2 * PI) / side
      const w = sin(21 * x + 9 * y + 1.4 * cos(11 * x)) + cos(39 * x + 17 * y + 2 * sin(7 * y))
      const z = cos(17 * y - 4 * x + 1.8 * cos(7 * x)) + sin(45 * y + 2 * x + 2 * cos(5 * y)) + cos(62 * y - 11 * x)
      a.set([128 + w * 13, 128 + z * 13, 250, 255], 4 * (row * side + col))
    }
  const texture = new T.DataTexture(a, side, side)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
})()

function woods(world, rand, distance, winter) {
  const band = node(world, 0, 0, -distance)
  for (const shape of spruces) {
    instances(band, shape, needle, 310, (o) => {
      const x = rand() * 530 - 265,
        height = 6 + rand() * 12
      o.position.set(x, -1 + 1.5 * sin(x * 0.047), -rand() * 51)
      o.scale.setScalar(height)
      o.rotation.y = rand() * 6.28
      return winter ? new T.Color(0.94, 0.97, 1) : new T.Color(0.18 + rand() * 0.16, 0.37 + rand() * 0.34, 0.24)
    })
  }
}
export function birch(p, x, z, h = 8, winter = false) {
  const crown = node(p, x, 0, z)
  const bark = put(crown, new T.Mesh(timber, needle))
  bark.scale.setScalar(h)
  bark.castShadow = true
  if (winter) return
  const rand = rng(141)
  instances(crown, new T.IcosahedronGeometry(1, 1), finish(0x87964e, 0.99), 720, (o) => {
    const a = rand() * 6.28,
      b = rand(),
      r = (0.087 + 0.163 * rand()) * Math.sqrt(1 - b)
    o.position.set(h * r * cos(a), h * (0.48 + b * 0.64), h * r * sin(a))
    o.scale.set(h * 0.042, h * 0.031, h * 0.044).multiplyScalar(0.34 + rand())
    o.rotation.set(rand() * 6, rand() * 6, rand() * 6)
    return new T.Color(0.25 + 0.55 * b, 0.35 + 0.6 * b, 0.28)
  })
}
function meadow(p, rand) {
  const blade = new T.PlaneGeometry(1, 1, 1, 4)
  const pos = blade.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) + 0.5
    pos.setXYZ(i, pos.getX(i) * (1 - y * 0.96), y, 0.32 * y * y)
  }
  blade.computeVertexNormals()
  instances(p, blade, finish(0xecc160, 0.8, 0, { side: T.DoubleSide }), 90000, (o) => {
    const x = rand() * 38 - 19,
      z = rand() * 29 - 19
    o.position.set(x, -0.018, z)
    o.rotation.y = 0.72 + rand() * 2.2 + sin(x * 0.6 - z)
    o.scale.set(0.008 + 0.018 * rand(), 0.08 + 0.22 * rand() + 0.085 * cos(x * 0.28 + z * 0.55), 0.28)
    return new T.Color(0.31 + rand() * 0.63, 0.5 + 0.44 * rand(), 0.33)
  })
}
export function sceneFor(id) {
  const scene = new T.Scene(),
    sky = buildSky(),
    rand = rng(100 + id.charCodeAt(1))
  const world = node(scene),
    tick = []
  const env = { id, scene, world, tick, sky }
  env.set = (look, land = 'none', span = 12, shore = 102) => {
    const [height, az, y, haze, cloud] = skySettings[look],
      colors = palette(height)
    const night = height < -4,
      inside = land === 'inside',
      win = look === 'winter'
    const U = sky.uniforms,
      sun = V(az, y, -1).normalize()
    U.uSun.value.copy(sun)
    U.uClouds.value = cloud
    U.uCrisp.value = height > 10 ? 0.68 : 0.05
    U.uOvercast.value.copy(colors.horizon).lerp(colors.zenith, 0.45)
    U.uZenith.value.copy(colors.zenith).multiplyScalar(0.76)
    U.uSunward.value.copy(colors.sunward)
    U.uHorizon.value.copy(colors.horizon)
    U.uGlow.value.copy(colors.glow).multiplyScalar(height > 8 ? 0.57 : 0.42)
    U.uDark.value = night ? 0.9 : 0
    U.uExposure.value = 0.78
    scene.add(sky.mesh)
    scene.fog = new T.FogExp2(colors.horizon.clone().lerp(colors.zenith, 0.35), haze)
    if (night && !inside) {
      const stars = buildStars()
      stars.uniforms.uVis.value = look === 'dark' ? 0.92 : 0.36
      scene.add(stars.mesh)
      tick.push((t) => {
        stars.uniforms.uLST.value = t * 0.00037
      })
    }
    const key = new T.DirectionalLight(
      night ? 0xa9bbff : height > 6 ? 0xffeed9 : 0xffb875,
      inside ? 0.36 : night ? 0.63 : look === 'fog' ? 0.78 : 3.37,
    )
    key.castShadow = !inside
    key.position.copy(sun).multiplyScalar(118)
    key.shadow.mapSize.set(3072, 3072)
    Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 264 })
    key.shadow.bias = -0.00014
    key.shadow.normalBias = Math.min(0.034, span * 0.00062)
    scene.add(key, key.target)
    scene.add(new T.HemisphereLight(0xb4cdf8, night ? 0x37253c : 0xe6a16c, inside ? 0.39 : night ? 0.44 : 1.04))
    const bounce = put(
      scene,
      new T.DirectionalLight(night ? 0x7d9de2 : 0xffdfb2, inside ? 0.15 : night ? 0.31 : 0.89),
      -8,
      6,
      9,
    )
    bounce.target = key.target
    env.key = key
    if (!inside && land !== 'none') {
      woods(world, rand, shore, win)
      if (land === 'sea') {
        const sea = new Water(new T.PlaneGeometry(720, 720), {
          textureWidth: 1024,
          textureHeight: 512,
          waterNormals: normal,
          distortionScale: 2.2,
          waterColor: 0x154457,
          sunColor: height < 5 ? 0xff994a : 0xdfecff,
          sunDirection: sun,
          fog: true,
        })
        sea.rotation.x = -PI / 2
        sea.material.uniforms.size.value = 4
        world.add(sea)
        tick.push((t) => {
          sea.material.uniforms.time.value = t * 0.38
        })
      } else {
        slab(world, win ? snow : land === 'beach' ? sand : field, 0, -0.51, 0, 600, 1, 540)
        if (land === 'grass') meadow(world, rand)
      }
    }
    tick.push((t, cam) => {
      sky.mesh.position.copy(cam.position)
      U.uCloudT.value = 0.012 * t
    })
    return world
  }
  return env
}
export function wet(p, y = 0) {
  const mirror = new Reflector(new T.PlaneGeometry(122, 128), {
    color: 0x696475,
    textureWidth: 1024,
    textureHeight: 512,
  })
  mirror.rotation.x = -PI / 2
  put(p, mirror, 0, y, 0)
  const rand = rng(11)
  const m = finish(0x524e4b, 0.19, 0.15, { transparent: true, opacity: 0.66 })
  instances(p, new T.BoxGeometry(), m, 9600, (o, i) => {
    const row = Math.floor(i / 80)
    o.position.set(((i % 80) + 0.5 * (row % 2) - 40) * 0.232, y + 0.001, -0.164 * (row - 40))
    o.scale.set(0.223, 0.009 + rand() * 0.013, 0.155)
    o.rotation.y = 0.057 * (rand() - 0.5)
    return new T.Color().setScalar(0.42 + 0.64 * rand())
  })
}
export function vapor(env, xyz, r = 1, c = 0xffeed7, density = 0.1) {
  const clouds = range(22, () => mist(env.world, c, ...xyz, r, r, density))
  env.tick.push((t) =>
    clouds.forEach((v, i) => {
      const a = (i / 22 + t * 0.44) % 1
      v.position.set(
        xyz[0] + r * (0.34 * a * a + 0.11 * sin(i * 3 + t) * a),
        xyz[1] + a * r,
        xyz[2] + r * 0.07 * cos(i * 13),
      )
      v.scale.setScalar((0.19 + 0.57 * a) * r)
      v.material.opacity = density * (1 - a)
    }),
  )
}
export function fire(env, x, y, z, r) {
  const lamp = light(env.world, 0xff6a14, 2, x, y + 0.51 * r, z)
  const glow = mist(env.world, 0xff7722, x, y + 0.52 * r, z, 1.8 * r, 2 * r, 0.44)
  glow.material.blending = T.AdditiveBlending
  const flames = motes(env.world, new T.Color(6, 1.34, 0.116), 0.19 * r, 1260, (i, t) => {
    const a = (t * 1.35 + 0.61803 * i) % 1
    return [
      x + r * (0.255 * (1 - a) * sin(i) + 0.08 * a * sin(a * 8 - t * 5)),
      y + r * a * (0.85 + 0.22 * sin(i * 5) + 0.1 * cos(t * 9)),
      z + r * 0.16 * cos(i * 3),
    ]
  })
  env.tick.push((t) => {
    flames(t)
    lamp.intensity = r * r * (4.9 + cos(t * 27) + 0.56 * sin(17 * t))
  })
}
