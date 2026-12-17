// WebGPU / TSL sky dome (night snowstorm -> morning rose sky), winter stars, and dense wind-driven blizzard snowfall
// that catches the BMW's headlights and pulsing amber car-alarm lights. Built purely with Three.js TSL nodes.
import * as THREE from 'three/webgpu'
import {
  uniform, renderGroup, Fn, float, vec2, vec3, vec4, sin, cos, dot, pow, exp,
  max, clamp, mix, smoothstep, fract, length, abs, step, uv, positionGeometry,
  positionView, instancedBufferAttribute, varying,
} from 'three/tsl'
import { rng, smooth, lerp } from '../world/geo.js'

const U = v => uniform(v).setGroup(renderGroup)
const C = hex => new THREE.Color(hex)

// Dawn palette keyed by sun altitude (degrees), inspired by cinematics/intro/gfx/sky.js
// [altDeg, zenith, horizonAway, sunwardHorizon, sunGlow, cloudLit, cloudDark]
const SKY_KEYS = [
  [-16, C(0x02040b), C(0x060b1c), C(0x0a1026), C(0x000000), C(0x0d1428), C(0x050812)],
  [-9,  C(0x0b1438), C(0x282658), C(0x4c2b5e), C(0x2a1438), C(0x46325e), C(0x161834)],
  [-4.5, C(0x223272), C(0x886296), C(0xe47494), C(0xc2486c), C(0xeb92a8), C(0x3f2e58)],
  [-1.0, C(0x39589e), C(0xc894b8), C(0xff9b8a), C(0xff7252), C(0xffc2b2), C(0x6d5074)],
  [2.5,  C(0x4872b8), C(0xdcc0ce), C(0xffc694), C(0xffae74), C(0xffe0c8), C(0x8a7692)],
]

const _tmp = new THREE.Color()
export function sampleSkyPalette(altDeg, out = null) {
  let i = 0
  while (i < SKY_KEYS.length - 2 && altDeg > SKY_KEYS[i + 1][0]) i++
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1]
  const k = Math.max(0, Math.min(1, (altDeg - a[0]) / (b[0] - a[0])))
  const res = out ?? {
    zenith: new THREE.Color(), horizon: new THREE.Color(), sunward: new THREE.Color(),
    glow: new THREE.Color(), cloudLit: new THREE.Color(), cloudDark: new THREE.Color(),
  }
  res.zenith.copy(a[1]).lerp(b[1], k)
  res.horizon.copy(a[2]).lerp(b[2], k)
  res.sunward.copy(a[3]).lerp(b[3], k)
  res.glow.copy(a[4]).lerp(b[4], k)
  res.cloudLit.copy(a[5]).lerp(b[5], k)
  res.cloudDark.copy(a[6]).lerp(b[6], k)
  return res
}

// Smooth trig-wave cloud field in TSL (fast, procedural, compiles identically to WGSL & GLSL)
function cloudNoise(p) {
  const w1 = sin(p.x.mul(1.7).add(cos(p.y.mul(1.3)))).mul(cos(p.y.mul(1.9).sub(sin(p.x.mul(1.1)))))
  const w2 = sin(p.x.mul(3.9).add(p.y.mul(2.4)).add(1.4)).mul(cos(p.y.mul(4.1).sub(p.x.mul(2.7))))
  const w3 = sin(p.x.mul(8.2).sub(p.y.mul(6.7)).add(2.8)).mul(cos(p.x.mul(6.1).add(p.y.mul(7.3))))
  return w1.mul(.52).add(w2.mul(.31)).add(w3.mul(.17)).mul(.5).add(.5)
}

export function buildIntroSky() {
  const uSun = U(new THREE.Vector3(1, -.25, .14).normalize())
  const uZenith = U(new THREE.Color(0x02040b))
  const uHorizon = U(new THREE.Color(0x060b1c))
  const uSunward = U(new THREE.Color(0x0a1026))
  const uGlow = U(new THREE.Color(0x000000))
  const uCloudLit = U(new THREE.Color(0x0d1428))
  const uCloudDark = U(new THREE.Color(0x050812))
  const uStorm = U(1)
  const uTime = U(0)

  const dir = varying(positionGeometry).normalize()
  const y = max(float(0), dir.y)
  const horizDir = vec3(dir.x, 0, dir.z).normalize()
  const sunHoriz = vec3(uSun.x, 0, uSun.z).normalize()
  const toward = pow(max(float(0), dot(horizDir, sunHoriz)), float(2.2))

  // Rose-gold dawn horizon gradient blending into deep indigo/blue zenith
  const hor = mix(uHorizon, uSunward, toward)
  const grad = pow(clamp(y, 0, 1), float(.46))
  const skyCol = mix(hor, uZenith, grad)

  // Solar glow halo & rising winter sun disc
  const cs = max(float(0), dot(dir, uSun))
  const halo = pow(cs, float(8)).mul(.55).add(pow(cs, float(64)).mul(1.1))
  const sunDisc = pow(cs, float(1800)).mul(12).mul(smoothstep(-.02, .02, uSun.y))
  const horizonBand = exp(y.mul(-16)).mul(.45)
  const clearSky = mix(skyCol.add(uGlow.mul(halo.add(sunDisc))), hor.mul(1.06), horizonBand)

  // Procedural sky clouds: dense overcast deck during blizzard -> delicate rose-tinted morning streaks
  const skyUV = dir.xz.div(y.add(.16)).mul(1.4).add(vec2(uTime.mul(.028), uTime.mul(.012)))
  const n = cloudNoise(skyUV)
  const fairCov = smoothstep(.46, .78, n).mul(.72)
  const stormCov = mix(float(.65), float(.96), smoothstep(.2, .8, n))
  const cov = mix(fairCov, stormCov, uStorm).mul(smoothstep(.0, .1, dir.y))
  const cloudShade = mix(uCloudDark, uCloudLit, smoothstep(.28, .75, n).mul(mix(.45, 1.0, toward)))
  const withClouds = mix(clearSky, cloudShade, cov)

  // Ground hem fades cleanly into horizon fog colour
  const finalCol = mix(uHorizon, withClouds, smoothstep(-.03, .02, dir.y))

  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false })
  mat.colorNode = finalCol

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 24), mat)
  dome.frustumCulled = false
  dome.renderOrder = -20

  // Subtle winter stars overhead (instanced Sprite + PointsNodeMaterial, visible once clouds thin before bright dawn)
  const STAR_N = 450
  const r = rng(901)
  const sPos = new Float32Array(STAR_N * 3)
  const sMag = new Float32Array(STAR_N)
  for (let i = 0; i < STAR_N; i++) {
    const u = r(), v = r()
    const theta = u * Math.PI * 2
    const phi = Math.acos(.12 + v * .88) // upper sky only
    sPos[i * 3] = Math.sin(phi) * Math.cos(theta)
    sPos[i * 3 + 1] = Math.cos(phi)
    sPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta)
    sMag[i] = .4 + Math.pow(r(), 2) * 1.4
  }
  const sPosAttr = new THREE.InstancedBufferAttribute(sPos, 3)
  const sMagAttr = new THREE.InstancedBufferAttribute(sMag, 1)
  const uStarVis = U(0), uStarScale = U(500)
  const starMat = new THREE.PointsNodeMaterial({
    transparent: true, depthWrite: false, fog: false, sizeAttenuation: false, blending: THREE.AdditiveBlending,
  })
  starMat.positionNode = instancedBufferAttribute(sPosAttr).mul(uStarScale)
  starMat.sizeNode = instancedBufferAttribute(sMagAttr).mul(2.1)
  const sd = length(uv().sub(.5))
  starMat.colorNode = vec3(.86, .92, 1.0)
  starMat.opacityNode = uStarVis.mul(float(1).sub(smoothstep(.15, .5, sd))).mul(.85)
  const stars = new THREE.Sprite(starMat)
  stars.count = STAR_N
  stars.frustumCulled = false
  stars.renderOrder = -19

  const group = new THREE.Group()
  group.add(dome, stars)

  const pal = sampleSkyPalette(-16)
  const hemiCol = new THREE.Color(), groundCol = new THREE.Color(), fogCol = new THREE.Color(), sunCol = new THREE.Color()

  function update({ atmo, t, camera, hemi, sun, fog }) {
    const altRad = atmo.sunAltDeg * Math.PI / 180
    // Rising morning sun sits slightly right of the eastbound (+x) highway so it greets the driver dead ahead!
    const az = .13
    uSun.value.set(Math.cos(altRad) * Math.cos(az), Math.sin(altRad), Math.cos(altRad) * Math.sin(az)).normalize()
    sampleSkyPalette(atmo.sunAltDeg, pal)

    // Heavy blizzard storm darkens & cools the sky slightly before parting
    const stormDim = lerp(1, .52, atmo.storm)
    uZenith.value.copy(pal.zenith).multiplyScalar(stormDim)
    uHorizon.value.copy(pal.horizon).multiplyScalar(lerp(1, .68, atmo.storm))
    uSunward.value.copy(pal.sunward).lerp(uHorizon.value, atmo.storm * .75)
    uGlow.value.copy(pal.glow).multiplyScalar(1 - atmo.storm * .85)
    uCloudLit.value.copy(pal.cloudLit).multiplyScalar(lerp(1, .65, atmo.storm))
    uCloudDark.value.copy(pal.cloudDark).multiplyScalar(lerp(1, .75, atmo.storm))
    uStorm.value = atmo.storm
    uTime.value = t

    // Stars peek briefly as storm clears during deep twilight, then fade into morning rose
    const starFade = (1 - atmo.storm) * smooth(1, .1, atmo.dawn) * smooth(-1, -6, atmo.sunAltDeg)
    uStarVis.value = Math.max(0, starFade)
    stars.visible = uStarVis.value > .01

    const radius = Math.min(2600, camera.far * .85)
    dome.position.copy(camera.position)
    dome.scale.setScalar(radius)
    stars.position.copy(camera.position)
    uStarScale.value = radius * .92

    // Synchronize scene lighting & fog to the sky!
    // In the pitch-dark forest snowstorm, keep just enough cold blue-grey night ambient (~0.18) so close snow & trees
    // loom as eerie dark silhouettes right around the player while everything past ~14 units disappears in the storm!
    const dayK = smooth(-6, 2.2, atmo.sunAltDeg)
    hemiCol.copy(uZenith.value).lerp(uHorizon.value, .65).lerp(_tmp.set(0x3a4d78), atmo.night * .55)
    groundCol.copy(uHorizon.value).lerp(_tmp.set(0xd8c8d8), dayK * .55).lerp(_tmp.set(0x1b2436), atmo.night * .65)
    hemi.color.copy(hemiCol)
    hemi.groundColor.copy(groundCol)
    hemi.intensity = lerp(.24, 1.45, dayK)

    // Directional light: subtle cold moon-rim during night storm -> warm rose-gold winter sunrise ahead on highway!
    const sunOn = atmo.sunAltDeg > -4.5
    if (sunOn) {
      sunCol.copy(pal.sunward).lerp(_tmp.set(0xffe6cc), smooth(-1, 2.2, atmo.sunAltDeg) * .55)
      sun.color.copy(sunCol)
      sun.intensity = 2.4 * smooth(-4.5, 2.0, atmo.sunAltDeg) * (1 - atmo.storm * .65)
      sun.position.copy(camera.position).addScaledVector(uSun.value, 180)
    } else {
      sun.color.setHex(0x6d84b8)
      sun.intensity = .22
      sun.position.set(camera.position.x - 40, camera.position.y + 80, camera.position.z - 55)
    }
    sun.target.position.copy(camera.position)

    // Fog colour matches horizon closely so silhouettes melt seamlessly into the blizzard & morning mist
    fogCol.copy(uHorizon.value).lerp(uSunward.value, .35 * (1 - atmo.storm)).lerp(_tmp.set(0x0c1322), atmo.night * atmo.storm * .55)
    fog.color.copy(fogCol)
    fog.density = atmo.fogDensity
    return { hemiCol, fogCol, dayK }
  }

  return { group, dome, stars, update }
}

// ---------- Dense wind-driven blizzard snowstorm (instanced Sprite + PointsNodeMaterial, WebGPU & WebGL 2) ----------
export function buildIntroSnow(count = 10000) {
  const r = rng(4242)
  const seed = new Float32Array(count * 4)
  for (let i = 0; i < count * 4; i++) seed[i] = r()
  const seedAttr = new THREE.InstancedBufferAttribute(seed, 4)
  const aSeed = instancedBufferAttribute(seedAttr)

  const BOX = new THREE.Vector3(46, 22, 46)
  const uTime = uniform(0)
  const uAmount = uniform(1)
  const uWind = uniform(new THREE.Vector3(-8.5, -2.6, 5.2))
  const uCam = uniform(new THREE.Vector3())
  const uBox = uniform(BOX)
  const uPx = uniform(900)
  const uAmb = uniform(new THREE.Color(0x283652))
  // BMW headlight & alarm glow uniforms so snowflakes blaze in the beams & flash orange around the parked car!
  const uHL0 = uniform(new THREE.Vector3())
  const uHL1 = uniform(new THREE.Vector3())
  const uHLDir = uniform(new THREE.Vector3(1, 0, 0))
  const uHLOn = uniform(0)
  const uAlarmPos = uniform(new THREE.Vector3())
  const uAlarmGlow = uniform(0)
  // Car cabin exclusion (keeps snow outside the BMW cockpit!)
  const uCarInv = uniform(new THREE.Matrix4())
  const uCarMask = uniform(0)

  const mat = new THREE.PointsNodeMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    sizeAttenuation: false,
  })
  mat.userData.noSnow = true

  // World-wrapped blowing snow position
  const worldPos = Fn(() => {
    const gust = float(.75).add(aSeed.w.mul(.55))
    const p = aSeed.xyz.mul(uBox).add(uWind.mul(uTime.mul(gust))).toVar()
    // Turbulent blizzard swirl
    p.x.addAssign(sin(uTime.mul(float(2.2).add(aSeed.x.mul(2.5))).add(aSeed.z.mul(28))).mul(.45))
    p.z.addAssign(cos(uTime.mul(float(1.9).add(aSeed.z.mul(2.5))).add(aSeed.x.mul(28))).mul(.45))
    p.y.addAssign(sin(uTime.mul(1.6).add(aSeed.y.mul(20))).mul(.25))
    const half = uBox.mul(.5)
    const rel = fract(p.sub(uCam).add(half).div(uBox)).mul(uBox).sub(half)
    return uCam.add(rel)
  })()

  mat.positionNode = worldPos

  // Cabin exclusion + storm thinning
  const localCar = uCarInv.mul(vec4(worldPos, 1)).xyz
  const inCabin = step(abs(localCar.x), 2.3).mul(step(abs(localCar.y.sub(.75)), .82)).mul(step(abs(localCar.z), .96)).mul(uCarMask)
  const active = step(aSeed.w, uAmount).mul(float(1).sub(inCabin))

  const negZ = max(float(.35), positionView.z.negate())
  const flakeWorldSize = float(.022).add(aSeed.y.mul(.028))
  mat.sizeNode = clamp(flakeWorldSize.mul(uPx).div(negZ), 1.4, 7.5).mul(active)

  // Illuminate snow flakes caught in the BMW's twin headlights and pulsing orange alarm lights!
  const beamLit = (hl) => {
    const v = worldPos.sub(hl)
    const d = max(float(.4), length(v))
    const c = dot(v.div(d), uHLDir)
    return smoothstep(.78, .96, c).mul(float(16).div(float(1).add(d.mul(d).mul(.045)))).mul(step(.5, d))
  }
  const hlBoost = beamLit(uHL0).add(beamLit(uHL1)).mul(uHLOn)
  const ad = worldPos.sub(uAlarmPos)
  const alarmBoost = float(6.5).div(float(1).add(dot(ad, ad).mul(.055))).mul(uAlarmGlow)

  const distFade = smoothstep(float(23), float(9), length(worldPos.sub(uCam))).mul(smoothstep(.25, .85, negZ))
  const vCol = varying(uAmb.add(vec3(1.0, .96, .88).mul(hlBoost)).add(vec3(1.0, .48, .08).mul(alarmBoost)))
  const vA = varying(active.mul(distFade).mul(clamp(float(.55).add(uAmount.mul(.4)), 0, .92)))

  const d = length(uv().sub(.5))
  mat.colorNode = vCol
  mat.opacityNode = vA.mul(float(1).sub(smoothstep(.16, .5, d)))

  const sprite = new THREE.Sprite(mat)
  sprite.count = count
  sprite.frustumCulled = false
  sprite.renderOrder = 6

  const uniforms = {
    uTime, uAmount, uWind, uCam, uPx, uAmb,
    uHL0, uHL1, uHLDir, uHLOn, uAlarmPos, uAlarmGlow, uCarInv, uCarMask,
  }

  function update({ dt, t, atmo, camera, px, carModel, carOn, alarmPos, alarmGlow, insideCar }) {
    void dt
    uTime.value = t
    uAmount.value = atmo.snow
    sprite.visible = atmo.snow > .003
    if (!sprite.visible) return

    // Strong gusty blizzard wind whipping sideways -> calm gently falling snow as the storm clears
    const gust = 1 + .28 * Math.sin(t * .7) + .16 * Math.sin(t * 1.9 + 1.2)
    const w = atmo.wind
    uWind.value.set(-9.5 * w * gust, -2.1 - 1.6 * w, 6.2 * w * gust)
    uCam.value.copy(camera.position)
    uPx.value = px

    // Ambient snowflake colour transitions from dark storm-blue to warm morning rose!
    uAmb.value.setRGB(
      lerp(.20, 1.0, atmo.dawn),
      lerp(.25, .86, atmo.dawn),
      lerp(.35, .88, atmo.dawn),
    )

    uAlarmPos.value.copy(alarmPos)
    uAlarmGlow.value = alarmGlow

    if (carModel) {
      uCarInv.value.copy(carModel.matrixWorld).invert()
      uCarMask.value = insideCar ? 1 : 0
      uHLOn.value = carOn ? Math.max(.2, atmo.night) : 0
      if (carOn) {
        const e = carModel.matrixWorld.elements
        // Car nose (+x) in world space
        const fx = e[0], fy = e[1], fz = e[2]
        const fl = Math.hypot(fx, fy, fz) || 1
        uHLDir.value.set(fx / fl, fy / fl - .04, fz / fl).normalize()
        const rx = e[8], ry = e[9], rz = e[10]
        const px0 = e[12] + fx * 2.4, py0 = e[13] + .72, pz0 = e[14] + fz * 2.4
        uHL0.value.set(px0 - rx * .72, py0 - ry * .72, pz0 - rz * .72)
        uHL1.value.set(px0 + rx * .72, py0 + ry * .72, pz0 + rz * .72)
      }
    }
  }

  return { mesh: sprite, uniforms, update }
}
