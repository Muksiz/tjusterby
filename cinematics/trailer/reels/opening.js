// Movie-grade first-person opening sequence for the trailer:
// `awaken` (54 s): Waking up in the dark snowy Finnish forest during a howling blizzard beside an empty
//    "Whack Daniel's" bottle & BMW keys -> distant wolf howl & panicked look-around -> picking up the keys ->
//    hearing the distant pulsing car alarm & seeing amber flashes through the dark spruces -> ploughing through
//    deep snowdrifts -> unlocking & climbing into the BMW M5.
import { T, V, PI, tau, sin, cos, rng, node, form, drum, oval, finish, lit, instances, E } from '../art/workshop.js'
import { buildHand } from '../../intro/gfx/hand.js'
import { whiskeyBottle, carKeys, snowSpruceGeometry } from '../art/introProps.js'
import { buildGameM5 } from '../art/m5.js'
import { buildBlizzard, buildColdBreath, buildSpindrift } from '../art/blizzard.js'
import { AWAKEN_DUR, alarmPulse, walkProgress, BREATH_EVENTS } from '../art/openingTiming.js'

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, k) => a + (b - a) * k
const smooth = (a, b, x) => E(x, a, b)

// Deterministic 2D value noise for sculpted snowdrifts & granite cliff faces.
function hash2(x, z, s = 1) {
  const h = sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453123
  return h - Math.floor(h)
}
function noise2(x, z, s = 1) {
  const ix = Math.floor(x),
    iz = Math.floor(z),
    fx = x - ix,
    fz = z - iz
  const ux = fx * fx * (3 - 2 * fx),
    uz = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz, s),
    b = hash2(ix + 1, iz, s)
  const c = hash2(ix, iz + 1, s),
    d = hash2(ix + 1, iz + 1, s)
  return (a + (b - a) * ux + (c - a + (a - b - c + d) * ux) * uz) * 2 - 1
}
function fbm2(x, z, seed = 1) {
  return (0.55 * noise2(x, z, seed) + 0.3 * noise2(x * 2.03, z * 2.03, seed + 17) + 0.15 * noise2(x * 4.1, z * 4.1, seed + 31))
}

function breathPhaseAt(tLocal) {
  for (const [s, d, amp] of BREATH_EVENTS) {
    if (tLocal >= s && tLocal <= s + d) return { phase: (tLocal - s) / d, amp }
  }
  return { phase: 0, amp: 0 }
}

// ---------- SCENE 1: `awaken` (Dark snowy forest horror-trailer opening, 100% first person) ----------
function awaken(env) {
  const p = env.set('dark', 'none', 18)
  env.far = 260
  env.bloom = 0.09
  env.ambient = 0.14

  // Movie-grade cold moonlit horror blizzard lighting: eerie steel-blue snow silhouettes, never pitch-black mud!
  const U = env.sky.uniforms
  U.uClouds.value = 0.94
  U.uOvercast.value.setHex(0x13203b)
  U.uZenith.value.setHex(0x060b18)
  U.uHorizon.value.setHex(0x0f1a30)
  U.uSunward.value.setHex(0x192a4a)
  U.uGlow.value.setHex(0x000000)
  U.uDark.value = 1
  U.uExposure.value = 0.82

  // Tight eerie blue-black storm fog so snow-crusted spruces loom dramatically out of the blizzard!
  env.scene.fog = new T.FogExp2(0x0d172a, 0.039)
  env.ambient = 0.28

  // Crisp cold moonlight key + deep blue ambient sky/ground bounce.
  env.key.color.setHex(0x9ec0f8)
  env.key.intensity = 1.38
  env.key.position.set(-22, 34, 18)
  env.key.castShadow = true
  env.key.shadow.mapSize.set(2048, 2048)
  for (const ch of env.scene.children) {
    if (ch.isHemisphereLight) {
      ch.color.setHex(0x4a6ca6)
      ch.groundColor.setHex(0x1a2640)
      ch.intensity = 0.78
    } else if (ch.isDirectionalLight && ch !== env.key) {
      ch.intensity = 0.34
      ch.color.setHex(0x6c8ec8)
    }
  }

  // Dedicated cold moonlit macro fill over the Whack Daniel's bottle & BMW keys so they read like an IMAX close-up!
  const groundRim = new T.PointLight(0xaad0ff, 2.8, 7.5, 1.5)
  groundRim.position.set(-0.35, 1.45, -0.35)
  p.add(groundRim)

  // Sculpted high-resolution snowy forest floor terrain (180×180 grid covering the full 62 m trek to the BMW M5!).
  const CAR_X = 11.5,
    CAR_Z = -61.0
  const snowHeight = (x, z) => {
    const roadDist = Math.abs(z - (CAR_Z - 0.6))
    const flatRoad = 1 - smooth(2.5, 7.5, roadDist)
    const clearing = 1 - smooth(1.6, 5.5, Math.hypot(x, z))
    const drift = (0.48 * fbm2(x * 0.09, z * 0.09, 5) + 0.16 * noise2(x * 0.35, z * 0.35, 19)) * (1 - flatRoad * 0.92) * (1 - clearing * 0.65)
    // Subtle snowbank ridge right before stepping onto the snowy forest road!
    const bank = 0.28 * Math.exp(-((roadDist - 4.4) ** 2) / 2.2)
    return drift + bank
  }

  const groundGeo = new T.PlaneGeometry(180, 180, 160, 160)
  groundGeo.rotateX(-PI / 2)
  const gPos = groundGeo.attributes.position
  const gCol = new Float32Array(gPos.count * 3)
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i),
      z = gPos.getZ(i) - 30
    gPos.setZ(i, z)
    gPos.setY(i, snowHeight(x, z))
    const rd = Math.abs(z - (CAR_Z - 0.6))
    const onRoad = 1 - smooth(2.6, 4.2, rd)
    const rut = Math.exp(-((Math.abs(z - (CAR_Z - 0.6)) - 0.9) ** 2) / 0.18) * onRoad
    const v = 0.78 + 0.16 * noise2(x * 0.4, z * 0.4, 33) - 0.18 * onRoad - 0.12 * rut
    gCol[i * 3] = v * 0.88
    gCol[i * 3 + 1] = v * 0.93
    gCol[i * 3 + 2] = v * 1.0
  }
  groundGeo.setAttribute('color', new T.BufferAttribute(gCol, 3))
  groundGeo.computeVertexNormals()
  const snowMat = finish(0xe2ecfa, 0.91, 0.02, { vertexColors: true })
  const terrain = form(p, groundGeo, snowMat)
  terrain.castShadow = false
  terrain.receiveShadow = true

  // Winding 62-metre path from wake-up clearing (0, 0) through the dense dark forest to the BMW M5 driver door.
  const walkPos = (w) => {
    const x = mix(0, CAR_X - 0.85, w) + 2.6 * sin(w * PI * 2.1) * (1 - w * 0.6)
    const z = mix(0, CAR_Z + 1.65, w)
    return [x, snowHeight(x, z), z]
  }

  // Dense, claustrophobic Finnish snowy spruce forest (3 distinct high-detail snow-laden spruce geometries).
  const spruceShapes = [1, 4, 9].map((s) => snowSpruceGeometry(s))
  const spruceMat = finish(0xffffff, 0.86, 0.02, { vertexColors: true, side: T.DoubleSide })
  const rand = rng(9041)
  const treeSpots = []
  for (let gx = -48; gx <= 62; gx += 3.5) {
    for (let gz = -86; gz <= 26; gz += 3.5) {
      const x = gx + (rand() - 0.5) * 2.5
      const z = gz + (rand() - 0.5) * 2.5
      // Keep wake-up clearing, winding walk corridor, and forest road clear of overhanging boughs!
      if (Math.hypot(x, z) < 6.8) continue
      if (Math.abs(z - (CAR_Z - 0.6)) < 7.2) continue
      if (Math.hypot(x - CAR_X, z - CAR_Z) < 7.8) continue
      let tooCloseToPath = false
      for (let k = 0; k <= 44; k++) {
        const [px, , pz] = walkPos(k / 44)
        if (Math.hypot(x - px, z - pz) < 4.75) {
          tooCloseToPath = true
          break
        }
      }
      if (tooCloseToPath) continue
      treeSpots.push({ x, y: snowHeight(x, z) - 0.2, z, h: 9.5 + rand() * 8.5, rot: rand() * tau, kind: Math.floor(rand() * 3) })
    }
  }
  for (let k = 0; k < 3; k++) {
    const sub = treeSpots.filter((t) => t.kind === k)
    if (!sub.length) continue
    const im = instances(p, spruceShapes[k], spruceMat, sub.length, (o, i) => {
      const t = sub[i]
      o.position.set(t.x, t.y, t.z)
      o.scale.setScalar(t.h)
      o.rotation.y = t.rot
      const tone = 0.72 + 0.35 * ((i * 0.618) % 1)
      return new T.Color(tone * 0.88, tone * 0.94, tone)
    })
    im.castShadow = true
    im.receiveShadow = true
  }

  // Snow-covered fallen logs, frosty granite boulders, and orange Finnish snow-plough stakes along the forest road!
  const barkMat = finish(0x2e231c, 0.94)
  const capMat = finish(0xd8e6f6, 0.9)
  const boulderMat = finish(0x3a404c, 0.9)
  for (let i = 0; i < 28; i++) {
    const lx = -22 + rand() * 54,
      lz = -58 + rand() * 64
    if (Math.hypot(lx, lz) < 6.5 || Math.abs(lz - (CAR_Z - 0.6)) < 6.5) continue
    const log = node(p, lx, snowHeight(lx, lz) + 0.14, lz)
    log.rotation.y = rand() * PI
    const len = 2.8 + rand() * 3.4
    drum(log, barkMat, 0, 0, 0, 0.22, len, 'x')
    oval(log, capMat, 0, 0.16, 0, len * 0.46, 0.11, 0.2)
  }
  for (let i = 0; i < 36; i++) {
    const bx = -26 + rand() * 62,
      bz = -68 + rand() * 80
    if (Math.hypot(bx, bz) < 5.5 || Math.abs(bz - (CAR_Z - 0.6)) < 5.8) continue
    const r = 0.5 + rand() * 0.95
    oval(p, boulderMat, bx, snowHeight(bx, bz) + r * 0.22, bz, r, r * 0.62, r * 0.85)
    oval(p, capMat, bx, snowHeight(bx, bz) + r * 0.55, bz, r * 0.82, r * 0.22, r * 0.68)
  }
  // Orange Finnish snow-plough stakes lining the snowy road beside the parked BMW!
  const stakeWood = finish(0x7c6048, 0.85)
  const stakeOrange = finish(0xf05a1a, 0.65)
  const stakeReflect = lit(0xdceaff, 1.3)
  for (let sx = -24; sx <= 34; sx += 9) {
    for (const side of [-4.4, 4.4]) {
      const sz = CAR_Z - 0.6 + side
      const sy = snowHeight(sx, sz)
      drum(p, stakeWood, sx, sy + 0.55, sz, 0.028, 1.3)
      drum(p, stakeOrange, sx, sy + 1.25, sz, 0.032, 0.34)
      drum(p, stakeReflect, sx, sy + 1.15, sz, 0.036, 0.1)
    }
  }

  // Hero close-up props in the snow right at the waking guy's feet:
  // Empty "Whack Daniel's" whiskey bottle & BMW M-series car keys centered cleanly in frame!
  const BOTTLE_X = -0.22,
    BOTTLE_Z = -0.84
  const bottle = whiskeyBottle(p)
  bottle.position.set(BOTTLE_X, snowHeight(BOTTLE_X, BOTTLE_Z) + 0.01, BOTTLE_Z)
  bottle.rotation.y = 0.42

  const KEYS_X = 0.16,
    KEYS_Z = -0.76
  const keysY = snowHeight(KEYS_X, KEYS_Z) + 0.015
  const keys = carKeys(p)
  keys.root.position.set(KEYS_X, keysY, KEYS_Z)
  keys.root.rotation.y = -0.38

  // Exact game BMW M5 (G90) waiting on the snowy forest road shoulder!
  const m5 = buildGameM5(p)
  const carGroundY = snowHeight(CAR_X, CAR_Z)
  m5.car.position.set(CAR_X, carGroundY, CAR_Z)
  m5.car.rotation.y = 0.14 // Angled slightly onto the right shoulder, facing east (+X)

  // Articulated first-person gloved right hand & winter sleeve (for picking up keys & clicking unlock!).
  const gloveMat = finish(0x1a1d24, 0.66, 0.08)
  const sleeveMat = finish(0x232934, 0.92, 0.02)
  const reachArm = node(p)
  const { hand: reachHand } = buildHand(gloveMat, 1, 'grip')
  reachHand.traverse((o) => {
    if (o.isMesh && o.name === 'nail') o.material = gloveMat
  })
  reachHand.scale.setScalar(1.05)
  reachArm.add(reachHand)
  const forearm = node(reachArm, -0.22, -0.02, 0.02)
  drum(forearm, sleeveMat, 0, 0, 0, 0.056, 0.42, 'x')
  reachArm.visible = false

  // Keys copy held inside the gloved hand once picked up!
  const heldKeys = carKeys(reachHand)
  heldKeys.root.position.set(0.05, -0.03, 0.01)
  heldKeys.root.rotation.set(0.3, 0.6, 1.2)
  heldKeys.root.visible = false

  // 28,000-particle GPU blizzard + swirling spindrift + visible cold breath!
  const blizzard = buildBlizzard(28000)
  p.add(blizzard.mesh)
  const spindrift = buildSpindrift(p, 46, 40)
  const breath = buildColdBreath(env.scene)

  // Eyelid wake-up & door-slam fade envelope across the 54 s forest sequence.
  env.fade = (u) => {
    const tL = u * AWAKEN_DUR
    const wake1 = smooth(0.0, 1.85, tL) * 0.56
    const blinkDip = 1 - 0.55 * sin(PI * smooth(1.85, 2.85, tL))
    const wake2 = smooth(2.55, 4.25, tL)
    const open = clamp(Math.max(wake1 * blinkDip, wake2), 0, 1)
    const doorClose = 1 - smooth(53.15, 53.95, tL)
    return open * doorClose
  }

  const fwd = new T.Vector3()
  const right = new T.Vector3()
  const up = new T.Vector3()

  return (cam, u, t) => {
    const tL = u * AWAKEN_DUR
    const w = walkProgress(tL)

    // 1. First-person body position & handheld stride gait across 62 metres of deep snow.
    const [wx, wy, wz] = walkPos(w)
    const wakeRise = smooth(0.6, 5.2, tL)
    const keyCrouch = sin(PI * smooth(14.5, 20.4, tL)) * 0.72
    const midPause = 1 - 0.65 * smooth(35.8, 36.4, tL) * (1 - smooth(37.6, 38.4, tL))
    const strideCycle = Math.max(0, tL - 24.5) * 1.38 * tau
    const walking = smooth(24.5, 25.3, tL) * (1 - smooth(49.5, 50.3, tL)) * midPause
    const strideBob = walking * (0.075 * Math.abs(sin(strideCycle * 0.5)) - 0.035)
    const strideSway = walking * 0.065 * sin(strideCycle * 0.5)
    const shiver = (1 - smooth(25.0, 34.0, tL)) * 0.008 * sin(t * 21)

    // Final step into the driver's door (51.4 -> 53.4 s)
    const enterK = smooth(51.4, 53.3, tL)
    const eyeH = mix(0.28, 1.62, wakeRise) - keyCrouch - 0.34 * enterK + strideBob
    const camX = mix(wx + strideSway, CAR_X - 0.25, enterK)
    const camZ = mix(wz, CAR_Z - 0.35, enterK)
    const camY = wy + eyeH + shiver

    // 2. First-person head yaw, pitch & roll (slow groggy wake -> wolf howl panic -> keys -> alarm -> 62 m trudge -> door).
    const baseCarYaw = Math.atan2(-(CAR_X - camX), -(CAR_Z - camZ))
    let yaw = 0.08
    let pitch = mix(-0.34, -0.64, smooth(0.8, 4.6, tL))
    let roll = (1 - wakeRise) * 0.42 * cos(smooth(0, 4.8, tL) * PI * 0.55)

    // Panicked look-around right after the distant wolf howl at 6.2 s!
    const lookL = smooth(6.4, 7.45, tL) - smooth(7.85, 8.65, tL)
    const lookR = smooth(8.15, 9.15, tL) - smooth(9.65, 10.45, tL)
    const lookBack = smooth(9.95, 11.15, tL) - smooth(12.25, 13.75, tL)
    yaw += 1.24 * lookL - 1.34 * lookR - 2.52 * lookBack
    pitch += 0.64 * smooth(6.35, 7.25, tL) * (1 - smooth(13.2, 14.5, tL)) + 0.09 * sin(tL * 5.0) * (lookL + lookR + lookBack)
    roll += (0.09 * lookL - 0.1 * lookR - 0.08 * lookBack) + walking * 0.032 * sin(strideCycle * 0.5)

    // Focus down intently on the Whack Daniel's bottle & BMW keys while reaching to pick them up (14.5 -> 20.4 s).
    const keyFocus = smooth(14.1, 15.2, tL) * (1 - smooth(19.6, 20.6, tL))
    yaw = mix(yaw, -0.06, keyFocus)
    pitch = mix(pitch, -0.82, keyFocus)

    // Head snaps sharply toward the pulsing BMW car alarm in the distance (21.2 -> 24.0 s), then tracks the car!
    const trackCar = smooth(21.2, 24.0, tL)
    const trudgePitch = -0.07 + 0.03 * sin(strideCycle) - 0.07 * smooth(47.0, 50.2, tL)
    // Mid-forest terrified glance right when the closer 3rd wolf howl hits at 35.6 s!
    const midGlanceR = smooth(35.85, 36.55, tL) - smooth(37.35, 38.3, tL)
    yaw = mix(yaw, baseCarYaw - 1.15 * midGlanceR + 0.06 * sin(tL * 1.2) * walking, trackCar)
    pitch = mix(pitch, trudgePitch + 0.12 * midGlanceR, trackCar)

    // Turn smoothly into the cabin seat as entering the driver's door (51.4 -> 53.8 s).
    yaw = mix(yaw, -PI / 2 + 0.14, enterK)
    pitch = mix(pitch, -0.08, enterK)

    const br = breathPhaseAt(tL)
    pitch += 0.012 * sin(t * 2.4) + 0.018 * sin(PI * br.phase) * br.amp

    cam.position.set(camX, camY, camZ)
    cam.rotation.order = 'YXZ'
    cam.rotation.set(pitch, yaw, roll)
    cam.fov = mix(46, 54, wakeRise) - 5 * keyFocus
    cam.updateProjectionMatrix()

    const wakeBlur = (1 - smooth(0.6, 4.0, tL)) * 0.013
    env.blur = wakeBlur > 0.001 ? wakeBlur : undefined
    cam.userData.focus = keyFocus > 0.25 ? 0.85 : 18

    // 3. Key fob pickup animation & gloved right hand!
    const picked = tL >= 17.6
    keys.root.visible = !picked
    const fobBlink = 0.35 + 0.65 * (0.5 + 0.5 * sin(t * 5.2))
    keys.ledMat.emissiveIntensity = 1.6 + 2.8 * fobBlink
    keys.glintMat.opacity = 0.25 + 0.45 * fobBlink

    const reachPick = smooth(15.8, 17.6, tL) * (1 - smooth(17.6, 19.4, tL))
    const reachUnlock = smooth(50.0, 50.65, tL) * (1 - smooth(50.9, 51.6, tL))
    if (reachPick > 0.01) {
      reachArm.visible = true
      heldKeys.root.visible = picked
      const p0 = V(camX + 0.36, camY - 0.26, camZ - 0.18)
      const p1 = V(KEYS_X + 0.02, keysY + 0.06, KEYS_Z + 0.06)
      const k = smooth(0, 1, reachPick)
      reachArm.position.lerpVectors(p0, p1, k)
      reachArm.rotation.set(0.25, 1.35, -0.55 - 0.45 * k)
    } else if (reachUnlock > 0.01) {
      reachArm.visible = true
      heldKeys.root.visible = true
      cam.getWorldDirection(fwd)
      right.set(1, 0, 0).applyQuaternion(cam.quaternion)
      up.set(0, 1, 0).applyQuaternion(cam.quaternion)
      reachArm.position
        .copy(cam.position)
        .addScaledVector(fwd, 0.44)
        .addScaledVector(right, 0.16 - 0.05 * reachUnlock)
        .addScaledVector(up, -0.24 + 0.12 * reachUnlock)
      reachArm.quaternion.copy(cam.quaternion)
      reachArm.rotateY(-PI / 2 + 0.35)
    } else {
      reachArm.visible = false
    }

    // 4. Pulsing BMW car thief alarm & amber hazard lights (20.8 -> 50.6 s), then crisp unlock welcome lights!
    const alarmActive = tL >= 20.8 && tL < 50.6
    const unlockChirp = tL >= 50.6 && tL < 51.1 ? ((tL - 50.6) % 0.22 < 0.1 ? 1 : 0) : 0
    const alarmGlow = alarmActive ? alarmPulse(tL - 20.8) : unlockChirp
    const unlockGlow = smooth(50.6, 51.35, tL)
    m5.setLights({ alarm: alarmGlow, unlock: unlockGlow })

    // Keep shadow camera centered around the walker so close spruces & bottle cast razor-sharp storm shadows.
    env.key.target.position.set(camX, wy, camZ - 6)
    env.key.position.set(camX - 18, wy + 28, camZ + 12)

    // 5. Update blizzard snowfall (illuminated by the pulsing orange car alarm!), spindrift & cold breath!
    const BU = blizzard.uniforms
    BU.uTime.value = t
    BU.uAmount.value = 0.92
    const gust = 1 + 0.26 * sin(t * 0.72) + 0.15 * sin(t * 1.9 + 1.1)
    BU.uWind.value.set(-9.2 * gust, -2.5, 5.4 * gust)
    BU.uAmb.value.setRGB(0.36, 0.46, 0.64)
    BU.uCarMask.value = 0
    BU.uHLOn.value = 0
    BU.uNearFade.value = 0.9
    BU.uAlarmPos.value.set(CAR_X, carGroundY + 1.1, CAR_Z)
    BU.uAlarmGlow.value = alarmGlow * 1.25

    spindrift.update(camX, wy, camZ, t, 1, 0x6f84a8)
    breath.update(cam, t, br.phase, br.amp)
  }
}

const scenes = { awaken }
export const opening = (env, id) => scenes[id]?.(env)
