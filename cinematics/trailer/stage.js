import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { buildSky, palette } from '../intro/gfx/sky.js'
import { spruceGeometry } from '../intro/gfx/forest.js'
import { rng } from '../intro/lib/rand.js'
import { add, box, grain } from './props.js'
import { landscape } from './landscape.js'
import { summer } from './summer.js'
import { interior } from './interior.js'

const { sin, cos, PI } = Math
const grass = grain('#748637', 2048)
grass.map.wrapS = grass.map.wrapT = T.RepeatWrapping
grass.map.repeat.set(28, 85)
const trees = spruceGeometry(1, 17)
const colors = trees.attributes.color
for (let i = 0; i < colors.count; i++) {
  const v = colors.getY(i)
  colors.setXYZ(i, 0.025 + 0.075 * v, 0.064 + 0.14 * v, 0.032 + 0.048 * v)
}

function ripples() {
  const size = 512,
    data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) * 2 * PI) / size,
      y = (Math.floor(i / size) * 2 * PI) / size
    const a = sin(17 * x + 37 * y + 2 * cos(7 * y)) + sin(32 * y - 6 * x + sin(11 * x))
    const b = cos(27 * x - 59 * y + sin(4 * y)) + sin(9 * x + 23 * y)
    data.set([128 + 16 * a, 128 + 22 * b, 250, 255], i * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
const normals = ripples()

export function stage(name) {
  const root = new T.Group()
  const is = (...names) => names.includes(name)
  const night = is('servers', 'street', 'envelope', 'lobster', 'sparklers', 'bonfire', 'garage')
  const gold = is('village', 'grill', 'kitchen', 'fishing', 'bridge', 'refinery', 'sauna', 'meadow')
  const sea = is('river', 'fishing', 'swim', 'bridge', 'refinery', 'train')
  const sky = buildSky(),
    U = sky.uniforms
  const p = palette(night ? -8 : gold ? 1 : 24)
  U.uSun.value.set(gold ? 0.23 : -1.5, night ? -0.14 : gold ? 0.133 : 1.75, -1).normalize()
  U.uZenith.value.copy(p.zenith)
  U.uHorizon.value.copy(p.horizon)
  U.uGlow.value.copy(p.glow).multiplyScalar(night ? 0.5 : gold ? 0.44 : 0.26)
  U.uExposure.value = gold ? 0.83 : 0.79
  U.uSunward.value.copy(p.sunward)
  U.uCrisp.value = gold ? 0.09 : 0.9
  U.uClouds.value = night ? 0.35 : gold ? 0.39 : 0.57
  U.uDark.value = +night
  const fog = new T.FogExp2(p.horizon, is('village', 'street') ? 0.023 : sea ? 0.008 : 0.012)
  const rand = rng(14)
  if (is('village', 'survey', 'meadow', 'cow', 'bonfire')) pasture(root, rand)
  let water
  if (sea) {
    water = new Water(new T.PlaneGeometry(390, 390), {
      textureWidth: 1024,
      textureHeight: 512,
      waterNormals: normals,
      waterColor: 0x12586b,
      sunDirection: U.uSun.value,
      sunColor: gold ? 0xffac60 : 0xfff8ee,
      distortionScale: 2.4,
      fog: true,
    })
    water.material.uniforms.size.value = 6
    water.rotation.x = -PI / 2
    root.add(water)
  } else box(root, grass, 0, -0.55, 0, 320, 1, 320, 0)
  const forest = new T.InstancedMesh(trees, new T.MeshStandardMaterial({ vertexColors: true }), 650)
  const tmp = new T.Object3D()
  for (let i = 0; i < forest.count; i++) {
    const h = 4 + rand() * 11
    tmp.scale.set(h * 0.82, h, h * 0.82)
    tmp.position.set(rand() * 170 - 85, -1, -(sea ? 63 : 28) - rand() * 25)
    tmp.rotation.y = rand() * 6.28
    tmp.updateMatrix()
    forest.setMatrixAt(i, tmp.matrix)
  }
  root.add(forest)
  const hemi = new T.HemisphereLight(night ? 0x8795d9 : 0xe2edff, 0xd18c60, night ? 0.56 : gold ? 1.06 : 1.41)
  const key = add(
    root,
    new T.DirectionalLight(night ? 0xa9baff : gold ? 0xffb36e : 0xffebce, night ? 0.52 : gold ? 3.6 : 2.7),
    -15,
    gold ? 10 : 21,
    gold ? -19 : 11,
  )
  key.castShadow = true
  // Project the shadow away from the visible sunset, with enough elevation for faces.
  if (gold && name !== 'bridge') key.position.set(6, 10, -26)
  const span = is('village', 'bridge', 'train', 'queue', 'refinery', 'river', 'meadow') ? 32 : 7
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.1, far: 90 })
  key.shadow.normalBias = 0.007
  key.shadow.bias = -0.00015
  root.add(hemi, key.target)
  const fill = add(root, new T.DirectionalLight(gold ? 0xffd5aa : 0xc0e2ff, night ? 0.19 : gold ? 1.07 : 0.65), 4, 4, 5)
  fill.target = key.target
  const animate = landscape(name, root) ?? summer(name, root) ?? interior(name, root)
  if (!animate) throw Error('Missing set ' + name)
  root.traverse((m) => {
    if (m.isMesh && m !== water && !m.material.transparent && !m.material.isMeshBasicMaterial) {
      m.castShadow = true
      m.receiveShadow = true
    }
  })
  root.add(sky.mesh)
  function pose(cam, u, t, beat) {
    U.uCloudT.value = 0.012 * t
    if (water) water.material.uniforms.time.value = t * 0.48
    animate(cam, u, t, beat)
    sky.mesh.position.copy(cam.position)
  }
  return { root, fog, pose, sky }
}

function pasture(root, rand) {
  const blade = new T.PlaneGeometry(0.04, 0.39, 1, 3)
  const points = blade.attributes.position
  for (let i = 0; i < points.count; i++) {
    const h = points.getY(i) + 0.195
    points.setXYZ(i, points.getX(i) * (1 - h * 2.52), h, h * h * 0.84)
  }
  blade.computeVertexNormals()
  const field = new T.InstancedMesh(blade, new T.MeshStandardMaterial({ side: T.DoubleSide }), 65000)
  const stem = new T.Object3D()
  for (let i = 0; i < field.count; i++) {
    stem.position.set(rand() * 34 - 17, -0.05, rand() * 22 - 14)
    stem.rotation.y = rand() * 2 * PI
    stem.scale.setScalar(0.32 + rand() * 0.63)
    stem.updateMatrix()
    field.setMatrixAt(i, stem.matrix)
    field.setColorAt(i, new T.Color(0x45621f).lerp(new T.Color(0xe5b957), rand() ** 3))
  }
  root.add(field)
}
