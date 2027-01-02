// Day and night on the map (issue #140): where the sun and the moon are at a time of day, and the lights, sky and
// stars that go with them. sunAt and moonAt have no three.js, for the tests.
import { atmosphere, MOON_RADIUS } from './atmosphere.js'
import { fireballLight } from './nightevents.js'
import { setMirror } from './skymirror.js'
import * as THREE from 'three/webgpu'
import { instancedBufferAttribute, texture, varying, materialOpacity, uniform, renderGroup, float, vec3, positionGeometry, smoothstep } from 'three/tsl'
import { clamp, smooth, lerp, rng } from './geo.js'

// tod: 0..1 round the clock (world/daytime.js: .34 midday, .85 midnight); dusk is at .7 in every season.
// Returns the direction to the sun (a unit vector, never quite under the horizon, so the shadows stay sane), how high
// it is (sinE), how much it lights (up), how much night it is and how much dusk (both 0..1).
export function sunAt(tod) {
  const day = tod < .7, sa = day ? tod / .7 * Math.PI : Math.PI + (tod - .7) / .3 * Math.PI
  const sinE = day ? Math.sin(sa) * .82 + .1 : Math.sin(sa) * .5 + .1
  const e = Math.asin(clamp(sinE, -1, 1)), ce = Math.cos(Math.max(e, .1))
  const x = Math.cos(sa) * ce, y = Math.max(Math.sin(e), .12), z = Math.abs(Math.sin(sa)) * ce * .9 + .25, l = Math.hypot(x, y, z)
  const night = 1 - smooth(-.245, .095, sinE)
  return { dir: [x / l, y / l, z / l], sinE, up: smooth(-.04, .16, sinE), night, dusk: (1 - Math.abs(smooth(-.1, .3, sinE) * 2 - 1)) * (1 - night * .6) }
}
// how much dusk there is (0..1): the sun low and not yet night
const twilightOf = s => (1 - smooth(.08, .46, s.sinE)) * (1 - s.night)
// the light outdoors at a time of day, with no sky to draw: the sun's direction, the night and the dusk (0..1), as
// apply() works them out (index.js: a first-person place, places.js, lit by the hour outside)
export function daylight(tod) {
  const s = sunAt(tod)
  return { dir: s.dir, night: s.night, twilight: twilightOf(s) }
}

// The direction to the moon, a full one: it rises in the east as the sun sets in the west, stands highest in the south at
// midnight and sets in the west at dawn. Low in the sky like the drawn sun, so the map's camera can see it: its sine of
// elevation goes from MOON_LOW at the horizon to MOON_LOW + MOON_RISE at midnight. By day it stays at the horizon,
// where it isn't drawn.
export const MOON_LOW = .045, MOON_RISE = .085
export function moonAt(tod) {
  const t = clamp((tod - .7) / .3, 0, 1), a = t * Math.PI
  const x = Math.cos(a), z = Math.sin(a) * .9 + .25, y = MOON_LOW + Math.sin(a) * MOON_RISE
  const k = Math.sqrt(1 - y * y) / Math.hypot(x, z)
  return [x * k, y, z * k]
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
function starTrails(pos, col, angle, exposure, shown) {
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
  mat.colorNode = varying(col.mul(col).mul(age.mul(-.65).add(1)).mul(smoothstep(-150, 900, p.y)).mul(shown(pos, angle.sub(age.mul(exposure)))))
  mat.userData.noSnow = true
  const lines = new THREE.LineSegments(geo, mat)
  lines.frustumCulled = false
  lines.visible = false
  return lines
}

// what the environment (RoomEnvironment) lights from above and from below, over one of intensity 1
const FILL = { sky: 0xffffff, ground: 0xb0aca4, k: 3.6 }

// air: the look of the open sky (atmosphere.js) where it isn't the map's own.
// nightFill: whether low quality gets a light of its own at night and in the twilight, `fill`, for the environment's (off there), without which
// whatever the moon doesn't reach is black.
// scene: the map's; lights: { hemi, sun } as index.js made them; bg: the scene's background colour (also the fog's)
const fair = { rain: 0, cloud: 0, flash: 0 }
export function buildSky(scene, _renderer, { hemi, sun, bg, quality = 'high', clouds = new THREE.Texture(), deck = new THREE.Texture(), moonMap = new THREE.Texture(), air = {}, nightFill = false }) {
  clouds.wrapS = deck.wrapS = THREE.RepeatWrapping
  const dome = atmosphere(clouds, deck, moonMap, bg, air)
  scene.add(dome.mesh)
  let isLow = quality === 'low'
  const moon = new THREE.DirectionalLight(0x8fb0ff, 0)
  scene.add(moon, moon.target)
  const fill = nightFill ? new THREE.HemisphereLight(FILL.sky, FILL.ground, 0) : null
  if (fill) { fill.visible = isLow; scene.add(fill) }
  const C_DAY = new THREE.Color(0x9dcbee), C_NIGHT = new THREE.Color(0x2b364e)
  const C_DUSK = new THREE.Color(0xe77868), C_DEEP = new THREE.Color(0x03050a)
  const MOONLIGHT = new THREE.Color(0x8fb0ff), BLOODLIGHT = new THREE.Color(0xff1c1a)
  // where the drawn moon is, for the water's glint and to hide the stars behind it
  const moonGlow = new THREE.Color(), moonDir = new THREE.Vector3(0, 0, 1)
  const sunCol = new THREE.Color(), tmp = new THREE.Color(), tint = new THREE.Color()
  // stars: a dome of points that travels with the camera, so they sit at infinity; they fade in with the night
  const angle = uniform(0).setGroup(renderGroup), exposure = uniform(0).setGroup(renderGroup)
  // 0 for a star behind the moon's disc, else 1
  const moonAway = uniform(moonDir).setGroup(renderGroup), moonShown = uniform(0).setGroup(renderGroup)
  const behindMoon = (pos, turn) => float(1).sub(smoothstep(1 - MOON_RADIUS * MOON_RADIUS * .6, 1 - MOON_RADIUS * MOON_RADIUS * .4,
    starAt(pos, turn).normalize().dot(moonAway)).mul(moonShown))
  const { stars, trails, starTex } = (() => {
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
    mat.opacityNode = texSample.a.mul(materialOpacity).mul(varying(behindMoon(position, angle)))
    mat.userData.noSnow = true
    const pts = new THREE.Sprite(mat)
    pts.count = isLow ? 400 : 1600
    pts.userData.posAttr = posAttr
    pts.frustumCulled = false; pts.visible = false
    scene.add(pts)
    const trails = starTrails(position, color, angle, exposure, behindMoon)
    pts.add(trails)
    return { stars: pts, trails, starTex }
  })()
  return {
    moon, fill, stars, dome: dome.mesh, disc: dome.sun, glow: dome.glow,
    // the light the particles take (smoke and the like darken at night)
    tint,
    // These shader textures belong to the sky, independent of the supplied panoramas.
    disposeTextures() { starTex.dispose(); dome.aurora.noise.dispose() },
    setQuality(q) {
      isLow = q === 'low'
      if (fill) fill.visible = isLow
      stars.count = isLow ? 400 : 1600
    },
    // tod: the time of day; deep: 0..1 how much darker than an ordinary night (Kreppelby's cruise); winter: 0..1 the
    // snow's fade; blood, aurora, meteors: 0..1 the rare nights (nightevents.js); auroraFace: the way the northern lights are ([x, z]; north without); auroraLight: 0..1 how much of their green falls on the land; at: the point looked at (THREE.Vector3), the camera's position, and night-lit materials (lit: [material, by day, by night]; windows: the houses' walls, house.js windowMats, as they are now)
    // ([material, by day, at night]). Returns the sun's direction and the night, and what the water glints: the direction
    // and the colour of the sun's disc, or by night the moon's.
    apply(tod, { lapse = null, far = Infinity, deep = 0, blood = 0, aurora = 0, auroraFace = null, auroraLight = 1, meteors = 0, winter = 0, autumn = 0, spring = 0, weather = fair, clock = 0, at, eye, lit = [], windows = [] }) {
      const s = sunAt(tod), night = s.night, dn = deep * night
      const dawn = s.dir[0] > 0, low = 1 - smooth(.08, .46, s.sinE), cloud = weather.cloud
      const twilight = twilightOf(s)
      const dim = smooth(.1, .75, night), red = blood * dim
      // The northern lights breathe slowly; the shower's fireball lights the map as it burns.
      const curtains = aurora * dim * (1 - cloud), green = curtains * auroraLight, shooting = meteors * smooth(.5, .9, night)
      const flash = shooting * (1 - cloud) * fireballLight(clock), breath = .92 + .08 * Math.sin(clock * .11)
      sunCol.set(0xfff3e2).lerp(tmp.set(0xfffcf8), spring).lerp(tmp.set(0xffd796), autumn * .68).lerp(tmp.set(dawn ? 0xffc48a : 0xff8648), low)
      sun.color.copy(sunCol)
      sun.intensity = 3.1 * s.up * (1 - cloud * .91) * (1 - twilight * .48)
      // The moonlight comes from the drawn moon's side, from higher up.
      const m = moonAt(tod)
      moonDir.set(...m)
      moon.color.copy(MOONLIGHT).lerp(BLOODLIGHT, red)
      moon.intensity = lerp(.7, 1.5, red) * night * (1 - .85 * dn) * (1 - cloud * .5) * (1 - .35 * green)
      moon.position.set(at.x + m[0] * 650, at.y + 650, at.z + m[2] * 650); moon.target.position.copy(at)
      hemi.color.set(0xcfe6ff).lerp(tmp.set(dawn ? 0xcacffe : 0xc297d7), low).lerp(tmp.set(0xb4c5dc), cloud).lerp(tmp.set(0x33457a), night)
      hemi.groundColor.set(0x5d6b3a).lerp(tmp.set(0x668555), spring).lerp(tmp.set(0x98603b), autumn).lerp(tmp.set(0xa9b4bf), winter).lerp(tmp.set(0x0e1622), night)
      hemi.color.lerp(tmp.set(0xe02c30), red); hemi.groundColor.lerp(tmp.set(0x600c10), red)
      hemi.color.lerp(tmp.set(0x14e8a0), green * .9 * breath).lerp(tmp.set(0xffc890), flash * .5); hemi.groundColor.lerp(tmp.set(0x0c3a34), green * .7)
      // (on low quality IBL is disabled, so boost hemisphere slightly to keep shaded faces readable)
      hemi.intensity = lerp(.95, .45, night) * (1 + red + .12 * green * breath + .45 * flash) * (1 - .8 * dn) * (isLow ? 1.15 : 1) * (1 - twilight * .32)
      const indirect = (1 - .85 * dn) * (1 - twilight * .66) * (1 - cloud * .52) * (1 - red * .7) * (1 - green * .6)
      scene.environmentIntensity = isLow ? 0 : lerp(.5, .14, night) * indirect
      // (in the twilight too, or dusk and dawn would be darker than midnight; ** .6: no lighter moment on the way from night to day; the day is as it was)
      if (fill) fill.intensity = lerp(.5, .14, night ** .6) * indirect * (night + twilight) * FILL.k
      bg.copy(C_DAY)
      bg.lerp(dawn ? tmp.set(0xf5b3b0) : C_DUSK, low * .9)
      // A band of blue hour between the warm horizon and the first stars.
      bg.lerp(tmp.set(dawn ? 0x608ac5 : 0x654e9f), smooth(0, .8, night))
      bg.lerp(tmp.set(0x8095ad), cloud)
      bg.lerp(C_NIGHT, night).lerp(C_DEEP, dn * .85).lerp(tmp.set(0x5c1512), red * .95).lerp(tmp.set(0x0c3f44), green * .45)
      dome.mesh.visible = !!eye
      if (eye) dome.apply(s, at, eye, far, weather, winter, autumn, clock, dn, red)
      if (scene.fog) scene.fog.color.copy(bg)
      setMirror({ ...dome.look(), sun: s.dir, up: Math.max(0, s.sinE), day: (1 - night) * (1 - deep), cloud, rain: weather.rain, land: hemi.groundColor, moon: night * (1 - cloud) })
      // The moon comes up as the sky darkens.
      const moonUp = smooth(.25, .85, night)
      moonShown.value = moonUp * (1 - cloud)
      dome.setMoon(m, moonUp, red)
      dome.aurora.set(curtains, clock, auroraFace)
      dome.meteors.set(shooting, clock)
      stars.material.opacity = smooth(.3, 1, night) * (1 - cloud)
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
      for (const m of windows) m.emissiveIntensity = 1.15 * night
      tint.setRGB(1, 1, 1).lerp(tmp.setRGB(.32, .38, .55), night).lerp(tmp.setRGB(.16, .19, .3), dn).lerp(tmp.setRGB(.5, .14, .1), red).lerp(tmp.setRGB(.24, .55, .48), green * .6)
      // The sun's glint is gone by the time the moon's begins.
      const byMoon = night > .5
      moonGlow.set(0x9db8e8).lerp(tmp.set(0xff3a1c), red).multiplyScalar(2.2 * smooth(.5, .9, night))
      return { dir: s.dir, night, twilight, disc: byMoon ? moonDir : dome.sun, glow: byMoon ? moonGlow : dome.glow }
    },
  }
}
