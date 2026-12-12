// Day and night on the map (issue #140): where the sun is at a time of day, and the lights, sky, moon and
// stars that go with it. sunAt has no three.js, for the tests.
import * as THREE from 'three/webgpu'
import { instancedBufferAttribute, texture, varying, materialOpacity, uniform, renderGroup, vec3, positionGeometry, smoothstep } from 'three/tsl'
import { clamp, smooth, lerp, rng } from './geo.js'

// tod: 0..1 round the clock (world/daytime.js: .34 midday, .85 midnight); the sun is up for about 70 % of it.
// Returns the direction to the sun (a unit vector, never quite under the horizon, so the shadows stay sane), how high
// it is (sinE), how much it lights (up), how much night it is and how much dusk (both 0..1).
export function sunAt(tod) {
  const day = tod < .7, sa = day ? tod / .7 * Math.PI : Math.PI + (tod - .7) / .3 * Math.PI
  const sinE = day ? Math.sin(sa) * .82 + .1 : Math.sin(sa) * .5 + .1
  const e = Math.asin(clamp(sinE, -1, 1)), ce = Math.cos(Math.max(e, .1))
  const x = Math.cos(sa) * ce, y = Math.max(Math.sin(e), .12), z = Math.abs(Math.sin(sa)) * ce * .9 + .25, l = Math.hypot(x, y, z)
  const night = 1 - smooth(-.1, .08, sinE)
  return { dir: [x / l, y / l, z / l], sinE, up: smooth(-.04, .16, sinE), night, dusk: (1 - Math.abs(smooth(-.1, .3, sinE) * 2 - 1)) * (1 - night * .6) }
}

// The sky's colours by theme (main.js setTheme): by day, at night and at dusk
export const SKY = {
  green: [0xa9c4d6, 0x07140f, 0x6d5a52],
  light: [0xd8dbcf, 0x0b1519, 0x8a8f96],
  oled: [0x000000, 0x000000, 0x000000],
}

// The intro's celestial pole in map coordinates (north is -Z). Rotate westward around it.
const STAR_RADIUS = 15000
const lat = 60.4 * Math.PI / 180
const pole = vec3(0, Math.sin(lat), -Math.cos(lat))
function starAt(pos, angle) {
  const axis = pole.mul(pole.dot(pos))
  return axis.add(pos.sub(axis).mul(angle.cos())).add(pos.cross(pole).mul(angle.sin()))
}

// One short arc instanced over the same catalogue as the star sprites. Each vertex samples an earlier
// angle, fading towards the tail and where the arc dips below the horizon.
function starTrails(pos, col, angle, exposure) {
  const segments = 20, samples = []
  for (let i = 0; i < segments; i++) samples.push(i / segments, 0, 0, (i + 1) / segments, 0, 0)
  const geo = new THREE.InstancedBufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(samples, 3))
  const mat = new THREE.LineBasicNodeMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
  })
  const age = positionGeometry.x
  const p = starAt(pos, angle.sub(age.mul(exposure)))
  mat.positionNode = p
  mat.colorNode = varying(col.mul(col).mul(age.mul(-.65).add(1)).mul(smoothstep(-150, 900, p.y)))
  mat.userData.noSnow = mat.userData.noGem = true
  const lines = new THREE.LineSegments(geo, mat)
  lines.frustumCulled = false
  lines.visible = false
  return lines
}

// scene: the map's; lights: { hemi, sun } as index.js made them; bg: the scene's background colour (also the fog's)
export function buildSky(scene, _renderer, { hemi, sun, bg, quality = 'high' }) {
  let isLow = quality === 'low'
  const moon = new THREE.DirectionalLight(0x8fb0ff, 0)
  scene.add(moon, moon.target)
  const C_DAY = new THREE.Color(), C_NIGHT = new THREE.Color(), C_DUSK = new THREE.Color(), C_DEEP = new THREE.Color(0x03050a)
  const MOON_AT = new THREE.Vector3(-400, 700, 300)
  const sunCol = new THREE.Color(), tmp = new THREE.Color(), tint = new THREE.Color()
  // stars: a dome of points that travels with the camera, so they sit at infinity; they fade in with the night
  const angle = uniform(0).setGroup(renderGroup), exposure = uniform(0).setGroup(renderGroup)
  const { stars, trails } = (() => {
    const n = 1600, r = rng(77), R = STAR_RADIUS
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const y = r.range(-.04, 1), a = r() * Math.PI * 2, h = Math.sqrt(1 - y * y)
      pos.set([Math.cos(a) * h * R, y * R, Math.sin(a) * h * R], i * 3)
      const b = .25 + .75 * r() ** 3, w = r.range(-.08, .08)
      col.set([b * (1 + w), b, b * (1 - w)], i * 3)
    }
    const posAttr = new THREE.InstancedBufferAttribute(pos, 3)
    const colAttr = new THREE.InstancedBufferAttribute(col, 3)
    const cv = document.createElement('canvas'); cv.width = cv.height = 32
    const g = cv.getContext('2d'), grad = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    grad.addColorStop(0, '#fff'); grad.addColorStop(.35, 'rgba(255,255,255,.7)'); grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad; g.fillRect(0, 0, 32, 32)
    const starTex = new THREE.CanvasTexture(cv)
    const mat = new THREE.PointsNodeMaterial({
      size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false,
    })
    const texSample = texture(starTex)
    const position = instancedBufferAttribute(posAttr), color = instancedBufferAttribute(colAttr)
    mat.positionNode = starAt(position, angle)
    mat.colorNode = varying(color).mul(texSample.rgb)
    mat.opacityNode = texSample.a.mul(materialOpacity)
    mat.userData.noSnow = mat.userData.noGem = true
    const pts = new THREE.Sprite(mat)
    pts.count = isLow ? 400 : 1600
    pts.userData.posAttr = posAttr
    pts.frustumCulled = false; pts.visible = false
    scene.add(pts)
    const trails = starTrails(position, color, angle, exposure)
    pts.add(trails)
    return { stars: pts, trails }
  })()
  const sky = {
    moon, stars,
    // the light the particles take (smoke and the like darken at night)
    tint,
    setTheme(name) { const [d, n, k] = SKY[name] ?? SKY.green; C_DAY.set(d); C_NIGHT.set(n); C_DUSK.set(k) },
    setQuality(q) {
      isLow = q === 'low'
      stars.count = isLow ? 400 : 1600
    },
    // tod: the time of day; deep: 0..1 how much darker than an ordinary night (Kreppelby's cruise); winter: 0..1 the
    // snow's fade; at: the point looked at (THREE.Vector3), the camera's position, and night-lit materials
    // ([material, by day, at night]). Returns the sun's direction and the night.
    apply(tod, { lapse = null, far = Infinity, deep = 0, winter = 0, at, eye, lit = [] }) {
      const s = sunAt(tod), night = s.night, dn = deep * night
      sunCol.set(0xffa860).lerp(tmp.set(0xfff3e2), smooth(.08, .5, s.sinE))
      sun.color.copy(sunCol)
      sun.intensity = 3.1 * s.up
      moon.intensity = .7 * night * (1 - .85 * dn)
      moon.position.copy(at).add(MOON_AT); moon.target.position.copy(at)
      hemi.color.set(0xcfe6ff).lerp(tmp.set(0x33457a), night)
      hemi.groundColor.set(0x5d6b3a).lerp(tmp.set(0xa9b4bf), winter).lerp(tmp.set(0x0e1622), night)
      // (on low quality IBL is disabled, so boost hemisphere slightly to keep shaded faces readable)
      hemi.intensity = lerp(.95, .45, night) * (1 - .8 * dn) * (isLow ? 1.15 : 1)
      scene.environmentIntensity = isLow ? 0 : lerp(.5, .14, night) * (1 - .85 * dn)
      bg.copy(C_DAY).lerp(C_NIGHT, night).lerp(C_DUSK, s.dusk * .35).lerp(C_DEEP, dn * .85)
      if (scene.fog) scene.fog.color.copy(bg)
      stars.material.opacity = smooth(.3, 1, night)
      stars.visible = stars.material.opacity > .01
      angle.value = lapse?.angle ?? 0
      exposure.value = lapse?.trail ?? 0
      trails.visible = stars.visible && exposure.value > .001
      if (trails.visible) {
        trails.geometry.instanceCount = stars.count
        trails.material.opacity = .55 * stars.material.opacity * smooth(0, .08, exposure.value)
      }
      // Close views have a shorter far plane. Keep both the points and their arcs inside it.
      stars.scale.setScalar(Math.min(1, far * .98 / STAR_RADIUS))
      if (eye) stars.position.copy(eye)
      for (const [m, d, n] of lit) m.emissiveIntensity = lerp(d, n, night)
      tint.setRGB(1, 1, 1).lerp(tmp.setRGB(.32, .38, .55), night).lerp(tmp.setRGB(.16, .19, .3), dn)
      return { dir: s.dir, night }
    },
  }
  sky.setTheme('green')
  return sky
}
