// Draw the sky dome after opaque geometry. Cloud radiance and coverage are baked by scripts/clouds.js, the moon's face by scripts/moon.js.
import { fairClouds } from './cloudswitch.js'
import * as THREE from 'three/webgpu'
import { uniform, renderGroup, positionGeometry, texture, uv, vec2, vec3, mix, smoothstep, max, pow, float, dot, exp, varying } from 'three/tsl'
import { smooth, rng } from './geo.js'
import { aurora, meteors, openSky } from './nightfx.js'

const U = value => uniform(value).setGroup(renderGroup)
const colour = () => U(new THREE.Color())

// The drawn moon's angular radius (radians): larger than the real one, like the sun's disc, to show its face.
export const MOON_RADIUS = .026

// A distant branch-to-branch discharge in the cloud deck, in dome coordinates.
// All tips stay above the horizon. No point light, ground strike or shadow pass.
function lightning() {
  const rand = rng(3297), vertices = []
  function branch(x, y, end, slope, forks) {
    const sign = Math.sign(end - x)
    while ((end - x) * sign > 0) {
      const px = x, py = y
      x += sign * rand.range(.001, .009)
      y = Math.max(.035, Math.min(.195, y + rand.range(-.008, .008) + slope * Math.abs(x - px)))
      vertices.push(px, py, -1, x, y, -1)
      if (forks && rand() < .12) branch(x, y, x + sign * rand.range(.02, .07), rand.range(-.94, .94), false)
    }
  }
  branch(-.17, .135, .17, -.15, true)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  const line = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
    transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xcadfff,
  }))
  line.frustumCulled = false
  line.visible = false
  return line
}

// The panoramas only cover the horizon. Before reaching their last row, blend
// to a stereographic view of a patch of the same layer. Its scale is uniform
// in both axes (4096 × 384 texels) and all longitudes meet at one texel overhead.
// lift: how high over the horizon (as dir.y) the layer begins
function cloudLayer(map, dir, u, wind, scale, explicitLevel = false, lift = 0) {
  const h = max(0, dir.y.sub(lift))
  const sky = dir.xz.mul(.38).div(h.add(1))
  const sample = coords => {
    const t = texture(map, coords)
    return explicitLevel ? t.level(0) : t
  }
  const band = sample(vec2(u.add(wind), h.mul(scale)))
  const overhead = sample(vec2(sky.x.mul(384 / 4096).add(.22).add(wind), sky.y.add(.59)))
  return mix(band, overhead, smoothstep(.14, .29, h))
}

// rise: how fast the pale horizon gives way to the blue above; zenith: that blue on a clear day. The map's camera sees
// only the lowest strip of the sky, a walker in the garden all of it. lift: how high over the horizon the fair-weather clouds begin.
export function atmosphere(map, deckMap, moonMap, bg, { rise = 13, zenith = 0x0d56a6, lift = 0 } = {}) {
  const horizon = U(bg), upper = colour(), sunward = colour(), glow = colour(), top = colour(), base = colour()
  const cumulus = U(1), sun = U(new THREE.Vector3()), storm = U(0), rainy = U(0), light = U(0), drift = U(0), flash = U(0), pulse = U(new THREE.Vector3())
  const dir = varying(positionGeometry).normalize()
  const h = max(0, dir.y)
  const facing = max(0, dot(dir, sun))
  const near = float(1).sub(facing)
  const air = mix(horizon, sunward, pow(facing, 7))
  const gradient = mix(air, upper, float(1).sub(exp(h.mul(-rise))))
  // The moon: its face laid on a disc round its direction, upright, with a soft halo. red turns it the copper of an
  // eclipse, darker towards one limb.
  const moon = U(new THREE.Vector3(0, 0, 1)), right = U(new THREE.Vector3(1, 0, 0)), above = U(new THREE.Vector3(0, 1, 0))
  const lit = U(0), red = U(0), halo2 = colour()
  const moonNear = float(1).sub(dot(dir, moon))
  const disk = vec2(dot(dir, right), dot(dir, above)).div(MOON_RADIUS)
  const cover = float(1).sub(smoothstep(.93, 1.04, moonNear.mul(2 / MOON_RADIUS ** 2))).mul(lit)
  const copper = mix(vec3(.2, .018, .006), vec3(1.05, .24, .07), smoothstep(-1.1, 1.1, disk.x.mul(.55).add(disk.y.mul(.83))))
  const face = texture(moonMap, disk.mul(.5).add(.5)).rgb.mul(mix(vec3(1.5, 1.45, 1.34), copper.mul(2.1), red))
  const moonHalo = exp(moonNear.mul(-1400)).mul(.2).add(exp(moonNear.mul(-90)).mul(.05)).mul(lit)
  const halo = exp(near.mul(-38)).mul(.24).add(exp(near.mul(-380)).mul(.38)).add(exp(near.mul(-2450)).mul(1.6))
  const disc = float(1).sub(smoothstep(.000095, .000125, near))
  const clear = mix(gradient.add(glow.mul(halo.add(disc.mul(8)))).add(halo2.mul(moonHalo)), face, cover)
  // Two wind speeds, with the smaller, further clouds moving more slowly.
  const fairLayer = (ray, u, explicitLevel) => cloudLayer(map, ray, u, drift.mul(.5), 3.43, explicitLevel, lift)
  const clouds = fairLayer(dir, uv().x)
  const deck = cloudLayer(deckMap, dir, uv().x, drift.add(.18), 2.92).r
  const depth = smoothstep(.015 + lift, .08 + lift, h)
  const shade = mix(base, top, pow(clouds.g, 1.65))
  const lining = glow.mul(halo).add(halo2.mul(moonHalo)).mul(clouds.g.mul(.72).add(.23))
  const fair = mix(clear, shade.add(lining), clouds.r.mul(depth).mul(cumulus))
  // A dry overcast is a soft, even grey; rain darkens it and deepens its relief.
  const grey = mix(vec3(.17, .21, .27), vec3(.45, .51, .58), deck)
  const heavy = mix(vec3(.045, .065, .1), vec3(.34, .4, .49), deck.mul(deck))
  const veil = mix(grey, heavy, rainy).mul(light).mul(mix(vec3(1), vec3(2.6, .4, .3), red))
  const flare = exp(dot(dir, pulse).sub(1).mul(36)).mul(flash).mul(deck.add(.18))
  const rain = mix(horizon, veil, smoothstep(0, .084, h)).add(vec3(.63, .76, 1).mul(flare))
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false })
  mat.colorNode = mix(horizon, mix(fair, rain, storm), smoothstep(-.013, .018, dir.y))
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 12, 0, Math.PI * 2, 0, Math.PI / 2 + .02), mat)
  mesh.name = 'sky'
  mesh.frustumCulled = false
  mesh.renderOrder = 100
  const bolt = lightning()
  mesh.add(bolt)
  const shown = openSky({ fairLayer, cumulus, storm, moon, lit, radius: MOON_RADIUS, lift })
  const lights = aurora(shown), shower = meteors(shown)
  mesh.add(lights.mesh, shower.mesh)
  const tmp = new THREE.Color()
  let lastStrike = -1
  function tint(u, clear, am, pm, dawn, low, day) {
    u.value.set(clear).lerp(tmp.set(dawn ? am : pm), low).multiplyScalar(day)
  }
  const UP = new THREE.Vector3(0, 1, 0)
  // at: the direction to the moon ([x, y, z]); up: 0..1 how far it has come out; blood: 0..1
  function setMoon(at, up, blood) {
    moon.value.set(...at)
    right.value.crossVectors(moon.value, UP).normalize()
    above.value.crossVectors(right.value, moon.value)
    lit.value = up
    red.value = blood
    halo2.value.set(0x9bb4e0).lerp(tmp.set(0xff3418), blood)
  }
  function apply(s, at, eye, far, weather, winter, autumn, clock, deep, blood = 0) {
    const dawn = s.dir[0] > 0, night = s.night
    const low = 1 - smooth(.06, .48, s.sinE)
    const day = (1 - night) * (1 - deep)
    tint(upper, zenith, 0x3e68ae, 0x361d64, dawn, low, day)
    upper.value.lerp(tmp.set(0x6888b3), winter * .42 * day).lerp(tmp.set(0x1d2133), night)
    tint(sunward, 0x96c6ef, 0xffb372, 0xff531e, dawn, low, day)
    tint(top, 0xfffef9, 0xffd5c6, 0xff8440, dawn, low, day)
    tint(base, 0x738aab, 0x846e94, 0x4c2456, dawn, low, day)
    tint(glow, 0xffedb5, 0xffbe78, 0xff711d, dawn, low, day)
    top.value.multiplyScalar(1.27)
    // Let the last warm light retreat to the horizon as the upper sky darkens.
    // Both halves of the night meet at the same colour, independent of azimuth.
    const blue = smooth(.18, .92, night)
    sunward.value.multiplyScalar(1.3).lerp(tmp.set(dawn ? 0x7b9dce : 0xb15681), blue).lerp(bg, night * night)
    top.value.lerp(tmp.set(dawn ? 0x839ac9 : 0x995686), blue)
    base.value.lerp(tmp.set(0x182950), blue)
    top.value.multiplyScalar(1 - night)
    base.value.multiplyScalar(1 - night)
    upper.value.lerp(tmp.set(0x1e0305), blood)
    sunward.value.lerp(bg, blood)
    // Compress elevation into the map camera's field of view, preserving solar azimuth.
    const altitude = (.145 - winter * .045 - autumn * .023) * s.sinE
    sun.value.set(s.dir[0], 0, s.dir[2]).normalize().setY(altitude).normalize()
    glow.value.multiplyScalar(smooth(-.065, .035, s.sinE))
    drift.value = (clock * .00068) % 2
    cumulus.value = weather.mode === 'clear' || !fairClouds.on ? 0 : weather.mode === 'partly' ? .98 : .98 * (1 - night)
    if (weather.mode === 'partly') {
      top.value.add(tmp.set(0x40567c).multiplyScalar(night))
      base.value.add(tmp.set(0x1d2b46).multiplyScalar(night))
      top.value.lerp(tmp.set(0x8a241c), blood)
      base.value.lerp(tmp.set(0x32080a), blood)
    }
    storm.value = weather.cloud
    rainy.value = weather.rain
    light.value = .043 + .957 * day
    flash.value = weather.flash
    bolt.visible = weather.flash > .02
    if (bolt.visible) {
      if (lastStrike !== weather.thunder) {
        lastStrike = weather.thunder
        bolt.rotation.y = Math.atan2(eye.x - at.x, eye.z - at.z) + .21 * Math.sin(lastStrike * 3.8)
        bolt.scale.x = lastStrike % 2 ? 1 : -1
        pulse.value.set(0, .11, -1).normalize().applyQuaternion(bolt.quaternion)
      }
      bolt.material.opacity = weather.flash * 1.6
    }
    mesh.position.copy(eye)
    mesh.scale.setScalar(Math.min(18000, far * .92))
  }
  // what the sky's colours are now, for what mirrors it (skymirror.js)
  const look = () => ({ horizon: bg, upper: upper.value, sunward: sunward.value, glow: glow.value, top: top.value, base: base.value, clouds: map, drift: drift.value, cumulus: cumulus.value })
  return { mesh, apply, look, setMoon, aurora: lights, meteors: shower, sun: sun.value, glow: glow.value }
}
