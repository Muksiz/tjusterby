// What shines on the map mirrors the sky over it: its colours from the horizon up, the glow round the sun, the clouds (in
// glass and car paint) and the ground below, as the hour, the weather and the season have them (sky.js sets them every
// frame). Worked out in the shader from a few colours, so it follows the sky at no cost: no picture of it is ever taken.
// material.js puts it in place of a picture's mirrored light, in the scenes that ask for it (mirrorSky) and on the
// materials that carry their own (userData.mirrorsSky: the player's vehicles, which also stand in the garage at home).
import * as THREE from 'three/webgpu'
import {
  If, atan, cameraWorldMatrix, exp, float, materialEnvIntensity, max, mix, normalView, normalWorld, pow, positionViewDirection, renderGroup, roughness, smoothstep, texture, uniform, vec2,
} from 'three/tsl'

const U = v => uniform(v).setGroup(renderGroup), hue = c => U(new THREE.Color(c))
// (a clear summer's day until a sky says otherwise: the asset editor and the pictures of models have none)
export const mirrored = {
  horizon: hue(0x9dcbee), upper: hue(0x2a66b0), sunward: hue(0xa9d2f2), glow: hue(0xffedb5), ground: hue(0x5d6b3a), deck: hue(0x8b97a5), top: hue(0xfffef9), base: hue(0x738aab),
  sun: U(new THREE.Vector3(.5, .7, .5).normalize()), cloud: U(0), fair: U(0), drift: U(0),
}
const EMPTY = new THREE.DataTexture(new Uint8Array(4), 1, 1)
// (read the way the real one is: the shader is written for the one it is first made with)
Object.assign(EMPTY, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, needsUpdate: true })
const fairMap = texture(EMPTY)

// the sky's colours now (atmosphere.js's own, after its apply). up: how high the sun stands, 0..1; day: 1..0, its light
const tmp = new THREE.Color()
export function setMirror({ horizon, upper, sunward, glow, top, base, clouds, drift, cumulus, sun, up, day, cloud, rain, land, moon = 0 }) {
  const M = mirrored
  M.horizon.value.copy(horizon)
  // (the map's own zenith is deep, for a camera that sees only the lowest strip of the sky: the whole of it is paler)
  M.upper.value.copy(upper).lerp(horizon, .22)
  M.sunward.value.copy(sunward)
  M.glow.value.copy(glow).multiplyScalar(1 - cloud)
  M.top.value.copy(top); M.base.value.copy(base)
  M.deck.value.setRGB(.42, .47, .54).lerp(tmp.setRGB(.2, .24, .31), rain).multiplyScalar(.03 + .97 * day)
  // (the land, lit by the sun and the sky)
  M.ground.value.copy(land).multiplyScalar(day * (.5 + 1.1 * up * (1 - cloud * .7)) + .05 + .1 * moon)
  M.sun.value.set(...sun).normalize()
  M.cloud.value = cloud; M.fair.value = cumulus * (1 - cloud); M.drift.value = drift
  if (clouds && fairMap.value !== clouds) fairMap.value = clouds
}

// What lies in the direction dir (the world's), mirrored in something so rough (0..1). clouds: with the clouds' shapes,
// for what is smooth enough to show them
function skyIn(dir, rough, clouds) {
  const { horizon, upper, sunward, glow, ground, deck, top, base, sun, cloud, fair, drift } = mirrored
  const y = dir.y, wide = rough.mul(rough).mul(.9).add(.02), near = max(dir.dot(sun), 0)
  const air = mix(horizon, sunward, pow(near, 7))
  let sky = mix(air, upper, exp(max(y, 0).add(wide.mul(.35)).mul(-3.2)).oneMinus())
  // (the sun's own disc is the light's to draw; this is the bright air round it)
  sky = sky.add(glow.mul(pow(near, mix(float(90), float(5), rough))).mul(mix(float(.5), float(.1), rough)))
  if (clouds) {
    // (atmosphere.js cloudLayer's strip of them, stretched up the sky)
    const h = max(y, 0), t = texture(fairMap, vec2(atan(dir.z, dir.x.negate()).div(Math.PI * 2).add(drift.mul(.5)), h.mul(.9).min(.95))).level(rough.mul(5).add(1))
    sky = mix(sky, mix(base, top, t.g), t.r.mul(smoothstep(.02, .12, h)).mul(smoothstep(.6, 1, h).oneMinus()).mul(fair))
  }
  sky = mix(sky, deck, cloud.mul(.92))
  return mix(ground, sky, smoothstep(wide.negate(), wide, y))
}

// The light of a surface's surroundings: what it mirrors, and (from the scene's picture, as before) what falls on it from
// all round. own: a material that carries it along, with the sky's light on it too
class SkyMirror extends THREE.LightingNode {
  static get type() { return 'SkyMirror' }
  constructor({ around = null, smooth = false, own = null }) { super(); this.around = around; this.smooth = smooth; this.own = own }
  setup(builder) {
    const { radiance, irradiance } = builder.context
    const way = positionViewDirection.negate().reflect(normalView), dir = roughness.pow(4).mix(way, normalView).normalize().transformDirection(cameraWorldMatrix)
    if (this.own != null) {
      const k = float(this.own), up = normalWorld.y.mul(.5).add(.5)
      radiance.addAssign(skyIn(dir, roughness, true).mul(k))
      // (never less than the starlit nights of the rest of the map, or a car would be a black hole in them)
      irradiance.addAssign(max(mix(mirrored.ground, mix(mix(mirrored.horizon, mirrored.upper, .55), mirrored.deck, mirrored.cloud), up), .085).mul(k.mul(Math.PI * .8)))
      return
    }
    if (this.smooth) radiance.addAssign(skyIn(dir, roughness, true).mul(.85))
    // (Låg has no light from all round: environmentIntensity 0)
    If(materialEnvIntensity.greaterThan(0), () => {
      if (!this.smooth) radiance.addAssign(skyIn(dir, roughness, false).mul(.7))
      irradiance.addAssign(this.around.context({ getUV: () => normalWorld, getTextureLevel: () => float(1) }).mul(materialEnvIntensity.mul(Math.PI)))
    })
  }
}

// a scene whose things mirror the sky: its picture of the light all round (a PMREM node) marked for it
export function mirrorSky(scene, around) { around.mirrorsSky = true; scene.environmentNode = around }

// m's light from its surroundings (material.js setupEnvironment), or null where that isn't the sky's
export function skyMirror(m, builder) {
  if (m.userData.mirrorsSky) return new SkyMirror({ own: materialShine })
  const around = builder.environmentNode
  if (!around?.mirrorsSky || m.envMap || m.envNode) return null
  return new SkyMirror({ around, smooth: !m.roughnessNode && m.roughness < .36 })
}
// (how much of it a material of its own mirrors: userData.mirrorsSky, read each time it is drawn)
const materialShine = uniform(1).onObjectUpdate(({ material }) => material.userData.mirrorsSky || 1)
