// Movie-grade first-person opening sequence for the trailer:
// 1. `awaken` (27.5 s): Waking up in the dark snowy Finnish forest during a howling blizzard beside an empty
//    "Whack Daniel's" bottle & BMW keys -> distant wolf howl & panicked look-around -> picking up the keys ->
//    hearing the distant pulsing car alarm & seeing amber flashes through the dark spruces -> ploughing through
//    deep snowdrifts -> unlocking & climbing into the BMW M5.
// 2. `nightdrive` (22.0 s): Inside the high-detail BMW M5 cockpit -> pressing Start, V8 cold start & headlights ->
//    driving out along the snowy forest road -> climbing the "Borgå 70 km E18" highway ramp -> cruising east on
//    the divided motorway as the snowstorm breaks and a rose-gold winter morning greets the driver.
import { T, V, PI, tau, sin, cos, rng, node, form, drum, oval, finish, lit, instances, E } from '../art/workshop.js'
import { palette } from '../../intro/gfx/sky.js'
import { buildHand } from '../../intro/gfx/hand.js'
import { whiskeyBottle, carKeys, snowSpruceGeometry, highwaySigns } from '../art/introProps.js'
import { buildGameM5, buildGameM5Cockpit } from '../art/m5.js'
import { buildBlizzard, buildColdBreath, buildSpindrift } from '../art/blizzard.js'
import { AWAKEN_DUR, NIGHTDRIVE_DUR, alarmPulse, walkProgress, driveTelemetry, BREATH_EVENTS } from '../art/openingTiming.js'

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

  // Sculpted high-resolution snowy forest floor terrain (160×160 grid with deep snowdrifts & road embankment).
  const CAR_X = 6.5,
    CAR_Z = -34.0
  const snowHeight = (x, z) => {
    const roadDist = Math.abs(z - (CAR_Z - 0.6))
    const flatRoad = 1 - smooth(2.5, 7.5, roadDist)
    const clearing = 1 - smooth(1.6, 5.0, Math.hypot(x, z))
    const drift = (0.48 * fbm2(x * 0.09, z * 0.09, 5) + 0.16 * noise2(x * 0.35, z * 0.35, 19)) * (1 - flatRoad * 0.92) * (1 - clearing * 0.65)
    // Subtle snowbank ridge right before stepping onto the snowy forest road!
    const bank = 0.28 * Math.exp(-((roadDist - 4.4) ** 2) / 2.2)
    return drift + bank
  }

  const groundGeo = new T.PlaneGeometry(140, 140, 140, 140)
  groundGeo.rotateX(-PI / 2)
  const gPos = groundGeo.attributes.position
  const gCol = new Float32Array(gPos.count * 3)
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i),
      z = gPos.getZ(i) - 14
    gPos.setZ(i, z)
    gPos.setY(i, snowHeight(x, z))
    // Subtle blue-shadowed snow drifts vs snow-packed forest road wheel ruts near the BMW.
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

  // Winding path from wake-up clearing (0, 0) through the dense dark forest to the BMW M5 driver door.
  const walkPos = (w) => {
    // Gentle S-curve weaving past snowdrifts & dark spruce trunks straight to the BMW driver side (left of car)!
    const x = mix(0, CAR_X - 0.85, w) + 2.1 * sin(w * PI * 1.6) * (1 - w * 0.65)
    const z = mix(0, CAR_Z + 1.55, w)
    return [x, snowHeight(x, z), z]
  }

  // Dense, claustrophobic Finnish snowy spruce forest (3 distinct high-detail snow-laden spruce geometries).
  const spruceShapes = [1, 4, 9].map((s) => snowSpruceGeometry(s))
  const spruceMat = finish(0xffffff, 0.86, 0.02, { vertexColors: true, side: T.DoubleSide })
  const rand = rng(9041)
  const treeSpots = []
  for (let gx = -46; gx <= 52; gx += 3.3) {
    for (let gz = -58; gz <= 26; gz += 3.3) {
      const x = gx + (rand() - 0.5) * 2.5
      const z = gz + (rand() - 0.5) * 2.5
      // Keep wake-up clearing, winding walk corridor, and forest road clear of overhanging boughs!
      if (Math.hypot(x, z) < 6.8) continue
      if (Math.abs(z - (CAR_Z - 0.6)) < 7.2) continue
      if (Math.hypot(x - CAR_X, z - CAR_Z) < 7.8) continue
      let tooCloseToPath = false
      for (let k = 0; k <= 28; k++) {
        const [px, , pz] = walkPos(k / 28)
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
  for (let i = 0; i < 18; i++) {
    const a = rand() * tau,
      dist = 4.5 + rand() * 24
    const lx = dist * cos(a) + 2,
      lz = -12 + dist * sin(a)
    if (Math.abs(lz - (CAR_Z - 0.6)) < 5.5) continue
    const log = node(p, lx, snowHeight(lx, lz) + 0.14, lz)
    log.rotation.y = rand() * PI
    const len = 2.8 + rand() * 3.2
    drum(log, barkMat, 0, 0, 0, 0.22, len, 'x')
    oval(log, capMat, 0, 0.16, 0, len * 0.46, 0.11, 0.2)
  }
  for (let i = 0; i < 24; i++) {
    const bx = (rand() - 0.5) * 44,
      bz = -40 + rand() * 50
    if (Math.hypot(bx, bz) < 4 || Math.abs(bz - (CAR_Z - 0.6)) < 5.2) continue
    const r = 0.5 + rand() * 0.9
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

  // Eyelid wake-up & door-slam fade envelope.
  env.fade = (u) => {
    const tL = u * AWAKEN_DUR
    // Bleary blinking eyes opening in the dark blizzard (0 -> 0.58 -> 0.28 -> 1.0)
    const wake1 = smooth(0.0, 1.15, tL) * 0.58
    const blinkDip = 1 - 0.55 * sin(PI * smooth(1.15, 1.85, tL))
    const wake2 = smooth(1.6, 2.75, tL)
    const open = clamp(Math.max(wake1 * blinkDip, wake2), 0, 1)
    const doorClose = 1 - smooth(26.85, 27.45, tL)
    return open * doorClose
  }

  const fwd = new T.Vector3()
  const right = new T.Vector3()
  const up = new T.Vector3()

  return (cam, u, t) => {
    const tL = u * AWAKEN_DUR
    const w = walkProgress(tL)

    // 1. First-person body position & handheld stride gait.
    const [wx, wy, wz] = walkPos(w)
    // Wake-up rise from lying low on side in the snow -> kneeling/crouching -> standing -> crouch for keys -> stand -> trudge!
    const wakeRise = smooth(0.3, 3.2, tL)
    const keyCrouch = sin(PI * smooth(8.9, 12.6, tL)) * 0.72
    // Trudging through deep snow: rhythmic vertical bob + lateral weight shift!
    const strideCycle = Math.max(0, tL - 14.8) * 1.38 * tau
    const walking = smooth(14.8, 15.4, tL) * (1 - smooth(24.5, 25.1, tL))
    const strideBob = walking * (0.075 * Math.abs(sin(strideCycle * 0.5)) - 0.035)
    const strideSway = walking * 0.065 * sin(strideCycle * 0.5)
    const shiver = (1 - smooth(15.0, 22.0, tL)) * 0.008 * sin(t * 21)

    // Final step into the driver's door (25.7 -> 27.2 s)
    const enterK = smooth(25.75, 27.1, tL)
    const eyeH = mix(0.28, 1.62, wakeRise) - keyCrouch - 0.34 * enterK + strideBob
    const camX = mix(wx + strideSway, CAR_X - 0.25, enterK)
    const camZ = mix(wz, CAR_Z - 0.35, enterK)
    const camY = wy + eyeH + shiver

    // 2. First-person head yaw, pitch & roll (horror-trailer scared look-around -> keys -> car alarm -> trudge -> door).
    const baseCarYaw = Math.atan2(-(CAR_X - camX), -(CAR_Z - camZ))
    let yaw = 0.08 // Wakes facing north (-Z) toward bottle & keys
    let pitch = mix(-0.34, -0.62, smooth(0.5, 2.8, tL)) // Looks down at Whack Daniel's bottle & keys!
    let roll = (1 - wakeRise) * 0.42 * cos(smooth(0, 2.8, tL) * PI * 0.55)

    // Panicked look-around right after the distant wolf howl at 4.0 s!
    const lookL = smooth(4.15, 4.95, tL) - smooth(5.15, 5.75, tL)
    const lookR = smooth(5.35, 6.05, tL) - smooth(6.35, 6.95, tL)
    const lookBack = smooth(6.45, 7.25, tL) - smooth(7.75, 8.65, tL)
    yaw += 1.22 * lookL - 1.32 * lookR - 2.48 * lookBack
    pitch += 0.62 * smooth(4.1, 4.85, tL) * (1 - smooth(8.2, 9.1, tL)) + 0.09 * sin(tL * 5.2) * (lookL + lookR + lookBack)
    roll += (0.09 * lookL - 0.1 * lookR - 0.08 * lookBack) + walking * 0.032 * sin(strideCycle * 0.5)

    // Focus down intently on the Whack Daniel's bottle & BMW keys while reaching to pick them up (9.0 -> 12.6 s).
    const keyFocus = smooth(8.7, 9.5, tL) * (1 - smooth(12.2, 13.0, tL))
    yaw = mix(yaw, -0.06, keyFocus)
    pitch = mix(pitch, -0.82, keyFocus)

    // Head snaps sharply toward the pulsing BMW car alarm in the distance (13.3 -> 15.0 s), then tracks the car!
    const trackCar = smooth(13.3, 14.9, tL)
    const trudgePitch = -0.08 + 0.03 * sin(strideCycle) - 0.07 * smooth(22.5, 25.0, tL)
    yaw = mix(yaw, baseCarYaw + 0.06 * sin(tL * 1.4) * walking, trackCar)
    pitch = mix(pitch, trudgePitch, trackCar)

    // Turn smoothly into the cabin seat as entering the driver's door (25.75 -> 27.4 s).
    yaw = mix(yaw, -PI / 2 + 0.14, enterK)
    pitch = mix(pitch, -0.08, enterK)

    // Subtle human breathing & handheld tremor.
    const br = breathPhaseAt(tL)
    pitch += 0.012 * sin(t * 2.4) + 0.018 * sin(PI * br.phase) * br.amp

    cam.position.set(camX, camY, camZ)
    cam.rotation.order = 'YXZ'
    cam.rotation.set(pitch, yaw, roll)
    cam.fov = mix(46, 54, wakeRise) - 5 * keyFocus
    cam.updateProjectionMatrix()

    // Cinematic shallow DOF: bleary waking blur -> razor-crisp close-up on bottle & keys -> sharp dark forest.
    const wakeBlur = (1 - smooth(0.4, 2.5, tL)) * 0.013
    env.blur = wakeBlur > 0.001 ? wakeBlur : undefined
    cam.userData.focus = keyFocus > 0.25 ? 0.85 : 18

    // 3. Key fob pickup animation & gloved right hand!
    const picked = tL >= 11.1
    keys.root.visible = !picked
    const fobBlink = 0.35 + 0.65 * (0.5 + 0.5 * sin(t * 5.2))
    keys.ledMat.emissiveIntensity = 1.6 + 2.8 * fobBlink
    keys.glintMat.opacity = 0.25 + 0.45 * fobBlink

    const reachPick = smooth(9.65, 11.1, tL) * (1 - smooth(11.1, 12.55, tL))
    const reachUnlock = smooth(24.75, 25.35, tL) * (1 - smooth(25.55, 26.2, tL))
    if (reachPick > 0.01) {
      reachArm.visible = true
      heldKeys.root.visible = picked
      // Smooth arc from lower-right edge of frame straight down to grasp the keys beside the bottle, then lift back up!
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

    // 4. Pulsing BMW car thief alarm & amber hazard lights (13.0 -> 25.25 s), then crisp unlock welcome lights!
    const alarmActive = tL >= 13.0 && tL < 25.25
    const unlockChirp = tL >= 25.25 && tL < 25.75 ? ((tL - 25.25) % 0.22 < 0.1 ? 1 : 0) : 0
    const alarmGlow = alarmActive ? alarmPulse(tL - 13.0) : unlockChirp
    const unlockGlow = smooth(25.25, 25.9, tL)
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

// ---------- SCENE 2: `nightdrive` (First-person BMW M5 cockpit -> highway ramp -> storm clears into morning) ----------
function nightdrive(env) {
  const p = env.set('dark', 'none', 32)
  env.far = 1400
  env.bloom = 0.09
  env.ambient = 0.18
  env.noDOF = true // Crisp cockpit gauges AND crisp headlights/horizon simultaneously!

  // Build our real-metre-scale cinematic road spline:
  // 0..88 m winding snowy forest road -> 88..196 m sweeping Borgå 70 km E18 on-ramp -> 196..620 m divided E18 highway!
  const control = [
    [0, 0],
    [35, -3],
    [72, 6],
    [110, 18], // Ramp approach ("Borgå 70 km" E18 ramp sign at s=82)
    [152, 12], // Sweeping ramp curve
    [198, 2], // Merge onto E18 divided motorway
    [280, -2],
    [380, 3],
    [490, -2],
    [620, 0],
    [760, 2],
  ]
  const curve = new T.CatmullRomCurve3(control.map(([x, z]) => new T.Vector3(x, 0, z)))
  const totalLen = curve.getLength()
  const samples = 600
  const pts = curve.getSpacedPoints(samples)

  const roadY = (s) => 0.4 * sin(s * 0.04) * (1 - smooth(90, 185, s)) + 3.6 * smooth(88, 195, s) + 1.1 * sin((s - 195) * 0.015) * smooth(190, 250, s)
  const roadHW = (s) => mix(3.8, 4.7, smooth(88, 195, s))
  const oncoming = (s) => smooth(165, 205, s)

  // Dramatic Finnish granite rock cuts flanking the E18 motorway!
  const cliffZonesR = [
    [205, 315, 13.5],
    [375, 505, 15.5],
    [555, 680, 13.0],
  ]
  const cliffZonesL = [
    [235, 345, 14.0],
    [415, 545, 14.5],
  ]
  const cliffH = (s, zones) => {
    let h = 0
    for (const [a, b, pk] of zones) {
      if (s <= a || s >= b) continue
      const k = smooth(a, a + 24, s) * (1 - smooth(b - 24, b, s))
      h = Math.max(h, k * pk * (0.82 + 0.18 * sin(s * 0.19)))
    }
    return h
  }

  function roadAt(s) {
    const u = clamp(s / totalLen, 0, 0.999)
    const i = Math.min(samples - 1, Math.floor(u * samples))
    const f = u * samples - i
    const a = pts[i],
      b = pts[i + 1]
    const x = mix(a.x, b.x, f),
      z = mix(a.z, b.z, f)
    const dx = b.x - a.x,
      dz = b.z - a.z,
      l = Math.hypot(dx, dz) || 1
    const hx = dx / l,
      hz = dz / l
    const lx = hz,
      lz = -hx
    return { x, y: roadY(s), z, hx, hz, lx, lz, heading: Math.atan2(-hz, hx) }
  }
  const roadPt = (s, side = 0, lift = 0) => {
    const r = roadAt(s)
    return { x: r.x + r.lx * side, y: r.y + lift, z: r.z + r.lz * side, r }
  }

  // High-resolution ribbon terrain (asphalt road, snowbanks, median, oncoming motorway, steep snow-dusted granite cliffs).
  const S_STEPS = 220
  const LAT = [-48, -32, -18, -10.5, -6.5, -5.2, -4.6, -2.3, 0, 2.3, 4.6, 5.4, 6.4, 10.6, 15.0, 16.5, 22, 34, 52]
  const tPos = [],
    tCol = [],
    tIdx = []
  const cAsph = new T.Color(0x282d34),
    cSnowRoad = new T.Color(0x6e7b8c),
    cLine = new T.Color(0xd8dfe8)
  const cSnow = new T.Color(0xdce8f8),
    cGranite = new T.Color(0x4a4f59),
    tmp = new T.Color()

  for (let i = 0; i <= S_STEPS; i++) {
    const s = (i / S_STEPS) * (totalLen - 4)
    const r = roadAt(s)
    const hw = roadHW(s)
    const onc = oncoming(s)
    const cR = cliffH(s, cliffZonesR)
    const cL = cliffH(s, cliffZonesL)
    const snowOnAsph = 1 - smooth(210, 440, s) * 0.55

    for (let j = 0; j < LAT.length; j++) {
      const side = LAT[j]
      const x = r.x + r.lx * side
      const z = r.z + r.lz * side
      let y = r.y
      const onDrive = Math.abs(side) <= hw + 0.1
      const onOnc = onc > 0.1 && side >= 6.2 && side <= 15.2

      if (onDrive) {
        y += 0.03 * (1 - (side / hw) ** 2)
        const dash = Math.abs(side) < 0.2 && Math.floor(s / 6) % 2 === 0 && s > 180
        const edgeLine = Math.abs(Math.abs(side) - (hw - 0.15)) < 0.25 && s > 90
        tmp.copy(cAsph).lerp(cSnowRoad, snowOnAsph * (0.45 + 0.25 * Math.abs(side / hw)))
        if (dash || edgeLine) tmp.lerp(cLine, 0.72)
      } else if (onOnc) {
        tmp.copy(cAsph).lerp(cSnowRoad, snowOnAsph * 0.55)
      } else if (onc > 0.1 && side > hw && side < 6.2) {
        y += 0.35 * onc
        tmp.copy(cSnow)
      } else {
        const rightSide = side < 0
        const outer = rightSide ? -side - hw : side - mix(hw, 15.2, onc)
        const bank = outer < 1.2 ? mix(0, 0.36, outer / 1.2) : outer < 3 ? mix(0.36, -0.25, (outer - 1.2) / 1.8) : 0.1
        const drift = (0.55 * fbm2(x * 0.06, z * 0.06, 7) + 0.25 * noise2(x * 0.18, z * 0.18, 13)) * smooth(1.5, 8, outer)
        const ch = rightSide ? cR : cL
        const face = ch > 0.1 ? ch * smooth(1.4, 6.2, outer) : 0
        y += bank + drift + face
        const isRock = ch > 1.5 && outer > 1.6 && outer < 8.5
        if (isRock) {
          const ledge = 0.5 + 0.5 * noise2(x * 0.32, z * 0.32, 41)
          tmp.copy(cGranite).multiplyScalar(0.75 + 0.4 * ledge)
          if (ledge > 0.74) tmp.lerp(cSnow, 0.65)
        } else {
          tmp.copy(cSnow).multiplyScalar(0.88 + 0.12 * noise2(x * 0.15, z * 0.15, 29))
        }
      }
      tPos.push(x, y, z)
      tCol.push(tmp.r, tmp.g, tmp.b)
    }
  }
  const stride = LAT.length
  for (let i = 0; i < S_STEPS; i++) {
    for (let j = 0; j < stride - 1; j++) {
      const a = i * stride + j,
        b = (i + 1) * stride + j
      tIdx.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  const tGeo = new T.BufferGeometry()
  tGeo.setAttribute('position', new T.Float32BufferAttribute(tPos, 3))
  tGeo.setAttribute('color', new T.Float32BufferAttribute(tCol, 3))
  tGeo.setIndex(tIdx)
  tGeo.computeVertexNormals()
  const terrain = form(p, tGeo, finish(0xffffff, 0.84, 0.04, { vertexColors: true }))
  terrain.castShadow = false
  terrain.receiveShadow = true

  // Dense snow-laden Finnish spruce forest lining the entire forest road, ramp, and highway cliff plateaus!
  const spruceShapes = [1, 4, 9].map((s) => snowSpruceGeometry(s))
  const spruceMat = finish(0xffffff, 0.86, 0.02, { vertexColors: true, side: T.DoubleSide })
  const rand = rng(5521)
  const trees = []
  for (let s = 4; s < totalLen - 16; s += 4.2) {
    const hw = roadHW(s)
    const onc = oncoming(s)
    for (const dir of [-1, 1]) {
      const ch = dir < 0 ? cliffH(s, cliffZonesR) : cliffH(s, cliffZonesL)
      const baseOff = dir < 0 ? hw : mix(hw, 15.2, onc)
      const startOff = ch > 1.2 ? 8.2 : s > 190 ? 4.4 : 3.2
      for (let row = 0; row < 4; row++) {
        const edgeD = startOff + row * (4.4 + rand() * 3.8)
        const pt = roadPt(s + (rand() - 0.5) * 2.5, dir * (baseOff + edgeD))
        const hLift = ch > 1.2 ? ch : 0
        trees.push({
          x: pt.x,
          y: pt.y + hLift - 0.25,
          z: pt.z,
          h: 10.5 + rand() * 8.5,
          rot: rand() * tau,
          kind: Math.floor(rand() * 3),
        })
      }
    }
  }
  for (let k = 0; k < 3; k++) {
    const sub = trees.filter((t) => t.kind === k)
    if (!sub.length) continue
    const im = instances(p, spruceShapes[k], spruceMat, sub.length, (o, i) => {
      const t = sub[i]
      o.position.set(t.x, t.y, t.z)
      o.scale.setScalar(t.h)
      o.rotation.y = t.rot
      const v = 0.78 + 0.32 * ((i * 0.618) % 1)
      return new T.Color(v * 0.9, v * 0.95, v)
    })
    im.castShadow = true
    im.receiveShadow = true
  }

  // Finnish orange snow-plough stakes (aurauskeppi) with glowing retro-reflective collars along the forest road & ramp!
  const stakePos = []
  for (let s = 10; s < totalLen - 20; s += 11) {
    const hw = roadHW(s)
    for (const dir of [-1, 1]) {
      const pt = roadPt(s, dir * (hw + 0.85))
      stakePos.push(pt)
    }
  }
  const stakeWood = finish(0x886a4e, 0.85)
  const stakeOrange = finish(0xf05a1a, 0.62)
  const stakeReflect = lit(0xe6f2ff, 1.8)
  instances(p, new T.CylinderGeometry(0.028, 0.03, 1.45, 6), stakeWood, stakePos.length, (o, i) => {
    o.position.set(stakePos[i].x, stakePos[i].y + 0.55, stakePos[i].z)
  })
  instances(p, new T.CylinderGeometry(0.034, 0.032, 0.34, 6), stakeOrange, stakePos.length, (o, i) => {
    o.position.set(stakePos[i].x, stakePos[i].y + 1.24, stakePos[i].z)
  })
  instances(p, new T.CylinderGeometry(0.038, 0.038, 0.11, 6), stakeReflect, stakePos.length, (o, i) => {
    o.position.set(stakePos[i].x, stakePos[i].y + 1.14, stakePos[i].z)
  })

  // Steel W-beam highway guardrails along the ramp & divided motorway!
  const railMat = finish(0x9ca6b0, 0.42, 0.72)
  const addRail = (s0, s1, sideFn) => {
    const rPos = [],
      rIdx = []
    const steps = Math.floor((s1 - s0) / 3)
    for (let i = 0; i <= steps; i++) {
      const s = s0 + i * 3
      const pt = roadPt(s, sideFn(s))
      rPos.push(pt.x, pt.y + 0.44, pt.z, pt.x, pt.y + 0.74, pt.z)
      if (i > 0) {
        const a = (i - 1) * 2,
          b = i * 2
        rIdx.push(a, b, a + 1, b, b + 1, a + 1, a, a + 1, b, b, a + 1, b + 1)
      }
    }
    const rg = new T.BufferGeometry()
    rg.setAttribute('position', new T.Float32BufferAttribute(rPos, 3))
    rg.setIndex(rIdx)
    rg.computeVertexNormals()
    form(p, rg, railMat)
  }
  addRail(85, totalLen - 20, (s) => -(roadHW(s) + 0.9))
  addRail(175, totalLen - 20, (s) => roadHW(s) + 0.9)

  // Authentic Finnish motorway & winter speed signs: "Borgå 70 km E18" clearly readable in the headlights!
  const signAt = (s, side, extra) => {
    const pt = roadPt(s, side)
    return { x: pt.x, y: pt.y, z: pt.z, heading: pt.r.heading, ...extra }
  }
  highwaySigns(p, [
    signAt(44, -4.4, { kind: 'speed', value: 80 }),
    signAt(78, -4.4, { kind: 'highway', text: 'Borgå', dist: '70 km', route: 'E18', arrow: 'ramp' }),
    signAt(192, -5.2, { kind: 'highway', text: 'Borgå', dist: '70 km', route: 'E18', arrow: 'up' }),
    signAt(265, -5.2, { kind: 'speed', value: 100 }),
  ])

  // Exact game BMW M5 (G90) cockpit moving smoothly along the road!
  const carRig = node(p)
  const cockpit = buildGameM5Cockpit(carRig)

  // 30,000-particle headlight-illuminated blizzard snowstorm (excluded from inside the BMW M5 cabin!).
  const blizzard = buildBlizzard(30000)
  p.add(blizzard.mesh)
  const spindrift = buildSpindrift(p, 38, 44)

  // Find hemi & bounce lights created by env.set so we can smoothly transition them from blizzard night -> rose morning!
  const hemi = env.scene.children.find((c) => c.isHemisphereLight)
  const bounce = env.scene.children.find((c) => c.isDirectionalLight && c !== env.key)
  env.scene.fog = new T.FogExp2(0x060b16, 0.044)

  // Smooth cabin entry fade-in (from door close) and luminous morning exit fade-out into the summer trailer!
  env.fade = (u) => {
    const tL = u * NIGHTDRIVE_DUR
    return smooth(0.0, 0.45, tL) * (1 - smooth(20.8, 22.0, tL))
  }

  const eyeLocal = new T.Vector3()
  const lookLocal = new T.Vector3()
  const carInv = new T.Matrix4()
  const hlDir = new T.Vector3()
  const hl0 = new T.Vector3()
  const hl1 = new T.Vector3()
  const tmpCol = new T.Color()

  return (cam, u, t) => {
    const tL = u * NIGHTDRIVE_DUR
    const tel = driveTelemetry(tL)

    // 1. Place BMW M5 smoothly on the right lane of the forest road -> ramp -> divided E18 motorway.
    const laneSide = mix(-1.5, -1.9, smooth(85, 200, tel.s))
    const rNow = roadAt(tel.s)
    const rAhead = roadAt(Math.min(totalLen - 2, tel.s + 10))
    const x = rNow.x + rNow.lx * laneSide
    const z = rNow.z + rNow.lz * laneSide
    const y = rNow.y + 0.02

    // Subtle pitch from road slope + steering wheel turn angle from road curvature!
    const slope = Math.atan2(rAhead.y - rNow.y, 10)
    let dH = rAhead.heading - rNow.heading
    if (dH > PI) dH -= tau
    if (dH < -PI) dH += tau
    const steerAngle = clamp(dH * 5.2, -1.1, 1.1)

    carRig.position.set(x, y, z)
    carRig.rotation.order = 'YXZ'
    carRig.rotation.set(0, rNow.heading, slope)
    carRig.updateMatrixWorld(true)

    // 2. Update BMW M5 cockpit: Start button reach, OLED display, headlights, wipers, steering wheel!
    const startReach = smooth(0.45, 1.65, tL) * (1 - smooth(1.65, 2.25, tL))
    // Windshield wipers sweep briskly in the blizzard, slow down as snow thins, and park cleanly in morning!
    const wiperActive = smooth(1.9, 2.3, tL) * (1 - smooth(16.8, 17.8, tL))
    const wiperPhase = wiperActive * (0.5 - 0.5 * cos(Math.max(0, tL - 1.9) * 5.2))
    cockpit.update({
      steer: -steerAngle,
      on: smooth(1.45, 2.1, tL),
      headlights: tel.headlights * (1 - tel.dawn * 0.55),
      wiperPhase,
      speedKmh: tel.speedKmh,
      box: tel.box,
      snow: tel.snow,
      startReach,
      t,
    })

    // 3. First-person driver camera inside the M5 cabin!
    // Positioned so the M5 steering wheel, gloved driver hands, OLED Curved Display, A-pillars, and road all frame like a movie!
    const startGlance = sin(PI * smooth(0.35, 2.1, tL))
    const vib = (tel.engineOn ? 0.0022 : 0) + (tel.speedMs / 35) * 0.005
    eyeLocal.set(-0.4, 1.235 + vib * sin(t * 28), -0.36 + vib * 0.5 * cos(t * 21))
    lookLocal.set(
      14,
      1.1 - 2.1 * startGlance + 0.52 * smooth(15.5, 21.0, tL),
      -0.36 + 2.9 * startGlance - steerAngle * 1.4,
    )
    cam.position.copy(eyeLocal).applyMatrix4(carRig.matrixWorld)
    lookLocal.applyMatrix4(carRig.matrixWorld)
    cam.up.set(0, 1, 0)
    cam.lookAt(lookLocal)
    cam.fov = 60 + 4 * smooth(8, 18, tL)
    cam.updateProjectionMatrix()

    // 4. Dynamic sky, fog, and lighting transition: pitch-black blizzard night -> breathtaking rose-gold winter sunrise!
    const pal = palette(tel.sunAltDeg)
    const altRad = (tel.sunAltDeg * PI) / 180
    // Rising winter morning sun sits dead ahead east (+X) slightly right of the E18 highway!
    const sunDir = V(cos(altRad) * 0.992, sin(altRad), cos(altRad) * 0.125).normalize()
    const U = env.sky.uniforms
    U.uSun.value.copy(sunDir)
    U.uClouds.value = mix(0.38, 0.96, tel.storm)
    U.uCrisp.value = (1 - tel.storm) * 0.18
    U.uDark.value = 1 - tel.dawn
    U.uExposure.value = mix(0.58, 1.08, tel.dawn)
    U.uZenith.value.copy(pal.zenith).multiplyScalar(mix(1, 0.5, tel.storm))
    U.uHorizon.value.copy(pal.horizon).multiplyScalar(mix(1, 0.62, tel.storm))
    U.uSunward.value.copy(pal.sunward).lerp(U.uHorizon.value, tel.storm * 0.78)
    U.uGlow.value.copy(pal.glow).multiplyScalar(mix(1.15, 0.05, tel.storm))
    U.uOvercast.value.copy(U.uHorizon.value).lerp(U.uZenith.value, 0.45)

    // Fog lifts smoothly from tight blinding blizzard to crisp glowing winter morning!
    const blizzardFog = mix(0.044, 0.028, smooth(85, 200, tel.s))
    env.scene.fog.density = mix(blizzardFog, 0.0024, smooth(0.05, 0.95, tel.clear))
    env.scene.fog.color
      .copy(U.uHorizon.value)
      .lerp(U.uSunward.value, 0.42 * (1 - tel.storm))
      .lerp(tmpCol.setHex(0x070d1b), tel.storm * (1 - tel.dawn) * 0.6)

    // Synchronize directional sunrise light, hemisphere light, and environment intensity!
    const dayK = smooth(-5.5, 2.5, tel.sunAltDeg)
    env.scene.environmentIntensity = mix(0.16, 0.55, dayK)
    if (hemi) {
      hemi.color.copy(U.uHorizon.value).lerp(tmpCol.setHex(0xffd0c0), dayK * 0.35)
      hemi.groundColor.copy(tmpCol.setHex(0x141d30)).lerp(new T.Color(0xc2a8b8), dayK * 0.65)
      hemi.intensity = mix(0.24, 1.35, dayK)
    }
    env.key.color.copy(pal.sunward).lerp(tmpCol.setHex(0xffe0be), dayK * 0.5)
    env.key.intensity = mix(0.2, 2.9, dayK) * (1 - tel.storm * 0.65)
    env.key.position.copy(cam.position).addScaledVector(sunDir, 150)
    env.key.target.position.copy(cam.position)
    if (bounce) {
      bounce.color.setHex(dayK > 0.3 ? 0xffb998 : 0x5c78b0)
      bounce.intensity = mix(0.1, 0.72, dayK)
    }

    // 5. Update 30,000-particle snowstorm catching the BMW M5's headlights & thinning into morning!
    const BU = blizzard.uniforms
    BU.uTime.value = t
    BU.uAmount.value = tel.snow * 0.82
    const gust = 1 + 0.22 * sin(t * 0.8)
    BU.uWind.value.set(-8.5 * tel.wind * gust, -2.0 - 1.4 * tel.wind, 4.8 * tel.wind * gust)
    BU.uAmb.value.setRGB(mix(0.32, 1.0, tel.dawn), mix(0.38, 0.84, tel.dawn), mix(0.52, 0.88, tel.dawn))
    carInv.copy(carRig.matrixWorld).invert()
    BU.uCarInv.value.copy(carInv)
    BU.uCarMask.value = 1
    BU.uNearFade.value = 2.6
    BU.uHLOn.value = tel.headlights * Math.max(0.18, 1 - tel.dawn)
    BU.uAlarmGlow.value = 0

    hlDir.set(1, -0.04, 0).transformDirection(carRig.matrixWorld).normalize()
    hl0.set(2.45, 0.76, -0.72).applyMatrix4(carRig.matrixWorld)
    hl1.set(2.45, 0.76, 0.72).applyMatrix4(carRig.matrixWorld)
    BU.uHLDir.value.copy(hlDir)
    BU.uHL0.value.copy(hl0)
    BU.uHL1.value.copy(hl1)

    spindrift.update(x + rNow.hx * 16, y, z + rNow.hz * 16, t, tel.storm * 0.9, dayK > 0.4 ? 0xe0c4cc : 0x7a92b8)
  }
}

const scenes = { awaken, nightdrive }
export const opening = (env, id) => scenes[id]?.(env)
