// First person, from the keys in the snow to the last step beside the M5.
import { T, PI, tau, sin, cos, rng, node, form, drum, oval, finish, lit, instances, bitmap, E } from '../art/workshop.js'
import { buildPickup } from '../art/pickup.js'
import { whiskeyBottle, snowSpruceGeometry, spruceTips } from '../art/introProps.js'
import { buildGameM5 } from '../art/m5.js'
import { buildBlizzard, buildColdBreath, buildSpindrift } from '../art/blizzard.js'
import { forestTime, forestStart, unlockAt } from '../film.js'
import { alarmPulse, gust, windTravel, walkProgress, BREATH_EVENTS } from '../art/openingTiming.js'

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

  // Overcast blue-hour light leaves the car alarm as the only warm source.
  const U = env.sky.uniforms
  U.uClouds.value = 0.94
  U.uOvercast.value.setHex(0x13203b)
  U.uZenith.value.setHex(0x060b18)
  U.uHorizon.value.setHex(0x0f1a30)
  U.uSunward.value.setHex(0x192a4a)
  U.uGlow.value.setHex(0x000000)
  U.uDark.value = 1
  U.uExposure.value = 0.82

  // The moon is diffused by the blowing snow. Soft overcast shadows avoid
  // hard tree-edge cuts across the car while preserving snow relief.
  env.scene.fog = new T.FogExp2(0x3a5070, 0.054)
  env.ambient = 0.34
  env.key.color.setHex(0xbcd4ff)
  env.key.intensity = 0.78
  const shadow = env.key.shadow
  shadow.mapSize.set(4096, 4096)
  shadow.bias = -0.00004
  shadow.normalBias = 0.004
  shadow.radius = 5.5
  shadow.intensity = 0.42
  shadow.camera.near = 10
  shadow.camera.far = 75
  for (const ch of env.scene.children) {
    if (ch.isHemisphereLight) {
      ch.color.setHex(0x88a8d8)
      ch.groundColor.setHex(0x3d547c)
      ch.intensity = 0.92
    } else if (ch.isDirectionalLight && ch !== env.key) {
      ch.intensity = 0.46
      ch.color.setHex(0x82a6dc)
    }
  }

  // Soft fill for the glass and chrome in the clearing.
  const groundRim = new T.PointLight(0xc3deff, 1.45, 4.5, 1.65)
  groundRim.position.set(-0.35, 1.45, -0.35)
  p.add(groundRim)

  // One continuous snow surface, with centimetre spacing at the pickup
  // that falls away to metre spacing beyond the camera path.
  const CAR_X = 11.5, CAR_Z = -61
  const BOTTLE_X = -0.15, BOTTLE_Z = -0.55
  const KEYS_X = 0.16, KEYS_Z = -0.76
  const angle = 0.39
  function snowHeight(x, z) {
    const roadDist = Math.abs(z - (CAR_Z - 0.6))
    const flatRoad = 1 - smooth(2.5, 7.5, roadDist)
    const free = smooth(0.55, 3.8, Math.hypot(x, z + 0.78))
    const drift = 0.48 * fbm2(x * 0.09, z * 0.09, 5) + 0.16 * noise2(x * 0.35, z * 0.35, 19)
    const bank = 0.28 * Math.exp(-((roadDist - 4.4) ** 2) / 2.2)
    const ripple = 0.035 * fbm2(x * 1.1 + z * 0.65, z * 1.7, 45)
    return (drift * free + ripple * (0.25 + 0.75 * free)) * (1 - 0.92 * flatRoad) + bank
  }

  function axis(low, high) {
    const coords = []
    for (let x = low; x < high;) {
      coords.push(x)
      const dist = Math.abs(x)
      x += 0.01 + Math.min(0.95, 0.13 * Math.max(0, dist - 0.52), dist < 18 ? 0.29 : 0.59)
    }
    return coords
  }
  const xs = axis(-62, 70), zs = axis(-110, 53)
  const groundGeo = new T.PlaneGeometry(1, 1, xs.length - 1, zs.length - 1)
  const { position, uv } = groundGeo.attributes
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const x = xs[i % xs.length]
    const z = zs[Math.floor(i / xs.length)] - 0.78
    const rd = Math.abs(z - (CAR_Z - 0.6))
    const onRoad = 1 - smooth(2.6, 4.2, rd)
    const rut = Math.exp(-((rd - 0.9) ** 2) / 0.18) * onRoad
    let y = snowHeight(x, z) - 0.019 * rut
    let v = 0.9 + 0.12 * fbm2(x * 0.4, z * 0.4, 33) - 0.12 * onRoad - 0.14 * rut
    if (Math.abs(x) < 1.35 && Math.abs(z + 0.78) < 1.35) {
      // Press the props into the continuous snow surface.
      const along = (BOTTLE_X - x) * sin(angle) + (BOTTLE_Z - z) * cos(angle)
      const across = (x - BOTTLE_X) * cos(angle) - (z - BOTTLE_Z) * sin(angle)
      const bottle = Math.hypot(across, along - clamp(along, 0.02, 0.26))
      const keys = Math.hypot(x - KEYS_X, z - KEYS_Z)
      const lip = Math.exp(-(((bottle - 0.082) / 0.037) ** 2))
      const shadow = Math.exp(-((bottle / 0.087) ** 2))
      const grain = fbm2(x * 15, z * 22, 107)
      const close = 1 - smooth(0.45, 1.35, Math.hypot(x, z + 0.78))
      y += (0.008 * grain + lip * (0.015 + 0.015 * grain) - 0.006 * shadow) * close
      v *= 1 + (0.078 * grain - 0.58 * shadow - 0.26 * Math.exp(-((keys / 0.067) ** 2))) * close
    }
    if (onRoad) {
      // Diffuse tyre and underbody shadow in the pools of alarm light.
      const dx = x - CAR_X, dz = z - CAR_Z + 0.14 * dx
      v *= 1 - 0.72 * Math.exp(-((dx / 2.13) ** 4 + (dz / 1.06) ** 4))
    }
    position.setXYZ(i, x, y, z)
    uv.setXY(i, x * 0.56, z * 0.56)
    colors.setXYZ(i, v * 0.91, v * 0.96, v)
  }
  groundGeo.setAttribute('color', colors)
  groundGeo.computeVertexNormals()
  const powder = bitmap(768, 768, (ctx, w, h) => {
    const rand = rng(2417)
    const image = ctx.createImageData(w, h)
    for (let i = 0; i < image.data.length; i += 4) {
      const grain = 215 + 21 * (rand() - 0.5) + 16 * rand() ** 12
      image.data[i] = image.data[i + 1] = image.data[i + 2] = grain
      image.data[i + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
  })
  powder.wrapS = powder.wrapT = T.RepeatWrapping
  const snowMat = finish(0xf4f8ff, 0.91, 0.01, { vertexColors: true, map: powder, bumpMap: powder, bumpScale: 0.0019 })
  const terrain = form(p, groundGeo, snowMat)
  terrain.castShadow = false

  // Winding 62-metre path from wake-up clearing (0, 0) through the dense dark forest to the BMW M5 driver door.
  const walkPos = (w) => {
    const x = mix(0, CAR_X - 0.85, w) + 2.6 * sin(w * PI * 2.1) * (1 - w * 0.6)
    const z = mix(0, CAR_Z + 2.35, w)
    return [x, snowHeight(x, z), z]
  }

  // Detailed trees border the path. Group by depth so the camera and
  // shadow passes can both cull whole stretches of forest behind the walker.
  const spruceMat = finish(0xffffff, 0.93, 0, { vertexColors: true, side: T.DoubleSide, map: spruceTips(), alphaTest: 0.3 })
  const rand = rng(9041)
  const route = Array.from({ length: 64 }, (_, i) => walkPos(i / 63))
  const clearance = (x, z) => {
    let d = Infinity
    for (const [px, , pz] of route) d = Math.min(d, (px - x) ** 2 + (pz - z) ** 2)
    return Math.sqrt(d)
  }
  const groups = new Map()
  function plant(x, z, h, near) {
    const kind = Math.floor(rand() * 3) + (near ? 3 : 0)
    const id = Math.floor(z / 18) * 6 + kind
    if (!groups.has(id)) groups.set(id, { kind, trees: [] })
    groups.get(id).trees.push({ x, z, h, width: 0.78 + 0.35 * rand(), rot: rand() * tau, lean: 0.07 * (rand() - 0.5) })
  }
  for (let gx = -37; gx <= 49; gx += 3.4) {
    for (let gz = -92; gz <= 31; gz += 3.4) {
      const x = gx + (rand() - 0.5) * 2.86
      const z = gz + (rand() - 0.5) * 2.86
      const d = clearance(x, z)
      if (d < 4.65 || d > 36 || Math.hypot(x, z) < 5.7 || Math.abs(z - CAR_Z + 0.6) < 7.2) continue
      plant(x, z, 8.5 + rand() * 8.5, d < 11.5)
    }
  }
  // Young trees grow into the gaps, at the edges of the clearing and trail.
  for (let i = 0; i < 145; i++) {
    const [px, , pz] = route[Math.floor(rand() * route.length)]
    const x = px + (rand() - 0.5) * 13, z = pz + (rand() - 0.5) * 10
    const d = clearance(x, z)
    if (d < 2.1 || d > 6.7 || Math.hypot(x, z) < 3.3 || z < CAR_Z + 6.5) continue
    plant(x, z, 0.8 + rand() * Math.min(4.6, d), true)
  }
  const shapes = Array.from({ length: 6 }, (_, i) => snowSpruceGeometry(i + 1, i >= 3))
  for (const { kind, trees } of groups.values()) {
    const mesh = instances(p, shapes[kind], spruceMat, trees.length, (o, i) => {
      const t = trees[i]
      o.position.set(t.x, snowHeight(t.x, t.z) - 0.08, t.z)
      o.scale.set(t.h * t.width, t.h, t.h * t.width)
      o.rotation.set(0, t.rot, t.lean)
      return new T.Color().setScalar(0.72 + 0.35 * rand())
    })
    mesh.castShadow = kind >= 3
  }

  // Snow-covered fallen logs, frosty granite boulders, and orange Finnish snow-plough stakes along the forest road!
  const barkMat = finish(0x2e231c, 0.94)
  const capMat = finish(0xd8e6f6, 0.9)
  const boulderMat = finish(0x3a404c, 0.9)
  for (let i = 0; i < 28; i++) {
    const lx = -22 + rand() * 54,
      lz = -58 + rand() * 64
    if (clearance(lx, lz) < 3.75 || Math.hypot(lx, lz) < 6.5 || Math.abs(lz - (CAR_Z - 0.6)) < 6.5) continue
    const log = node(p, lx, snowHeight(lx, lz) + 0.14, lz)
    log.rotation.y = rand() * PI
    const len = 2.8 + rand() * 3.4
    drum(log, barkMat, 0, 0, 0, 0.22, len, 'x')
    oval(log, capMat, 0, 0.16, 0, len * 0.46, 0.11, 0.2)
  }
  for (let i = 0; i < 36; i++) {
    const bx = -26 + rand() * 62,
      bz = -68 + rand() * 80
    if (clearance(bx, bz) < 1.98 || Math.hypot(bx, bz) < 5.5 || Math.abs(bz - (CAR_Z - 0.6)) < 5.8) continue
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

  const bottle = whiskeyBottle(p)
  bottle.position.set(BOTTLE_X, snowHeight(BOTTLE_X, BOTTLE_Z) - 0.022, BOTTLE_Z)
  bottle.rotation.y = PI + angle

  const keysY = snowHeight(KEYS_X, KEYS_Z) - 0.004
  const pickup = buildPickup(p, KEYS_X, keysY, KEYS_Z)

  // Exact game BMW M5 (G90) waiting on the snowy forest road shoulder!
  const m5 = buildGameM5(p)
  const carGroundY = snowHeight(CAR_X, CAR_Z)
  m5.car.position.set(CAR_X, carGroundY, CAR_Z)
  m5.car.rotation.y = 0.14 // Angled slightly onto the right shoulder, facing east (+X)

  const blizzard = buildBlizzard()
  p.add(blizzard.mesh)
  const spindrift = buildSpindrift(p, 51, 35)
  const breath = buildColdBreath(env.scene)

  // Begin on the keys. Keep the snow on the continuous film clock.
  env.fade = (u) => smooth(0, 0.045, u)

  return (cam, _u, t) => {
    const tL = forestTime(t - forestStart)
    const w = walkProgress(tL)

    // 1. First-person body position & handheld stride gait across 62 metres of deep snow.
    const [wx, wy, wz] = walkPos(w)
    const wakeRise = smooth(0.6, 5.2, tL)
    const keyCrouch = sin(PI * smooth(14.5, 20.4, tL)) * 0.72
    const midPause = 1 - 0.65 * smooth(35.8, 36.4, tL) * (1 - smooth(37.6, 38.4, tL))
    const strideCycle = Math.max(0, tL - 24.5) * 1.38 * tau
    const walking = smooth(24.5, 25.3, tL) * (1 - smooth(49.5, 50.0, tL)) * midPause
    const strideBob = walking * (0.075 * Math.abs(sin(strideCycle * 0.5)) - 0.035)
    const strideSway = walking * 0.065 * sin(strideCycle * 0.5)
    const shiver = (1 - smooth(25.0, 34.0, tL)) * 0.008 * sin(t * 21)

    const eyeH = mix(0.28, 1.62, wakeRise) - keyCrouch + strideBob
    const camX = wx + strideSway
    const camZ = wz
    const camY = wy + eyeH + shiver

    // 2. First-person head yaw, pitch & roll (slow groggy wake -> wolf howl panic -> keys -> alarm -> 62 m trudge -> door).
    const baseCarYaw = Math.atan2(-(CAR_X - camX), -(CAR_Z - camZ))
    let yaw = 0.08
    let pitch = -Math.atan2(eyeH - 0.05, 0.8) + 0.08 * wakeRise
    let roll = (1 - wakeRise) * 0.42 * cos(smooth(0, 4.8, tL) * PI * 0.55)

    // Panicked look-around right after the distant wolf howl at 6.2 s!
    const lookL = smooth(6.4, 7.45, tL) - smooth(7.85, 8.65, tL)
    const lookR = smooth(8.15, 9.15, tL) - smooth(9.65, 10.45, tL)
    const lookBack = smooth(9.95, 11.15, tL) - smooth(12.25, 13.75, tL)
    yaw += 1.24 * lookL - 1.34 * lookR - 2.52 * lookBack
    pitch = mix(pitch, 0.07 + 0.09 * sin(tL * 5.0) * (lookL + lookR + lookBack), smooth(6.35, 7.25, tL) - smooth(13.2, 14.5, tL))
    roll += (0.09 * lookL - 0.1 * lookR - 0.08 * lookBack) + walking * 0.032 * sin(strideCycle * 0.5)

    // Focus down intently on the Whack Daniel's bottle & BMW keys while reaching to pick them up (14.5 -> 20.4 s).
    const keyFocus = smooth(14.1, 15.2, tL) * (1 - smooth(19.6, 20.6, tL))
    const followHand = smooth(17.54, 18.33, tL) - smooth(18.64, 19.8, tL)
    yaw = mix(yaw, -0.025 - 0.083 * followHand, keyFocus)
    pitch = mix(pitch, -Math.atan2(eyeH - 0.054, 0.764) + 0.16 * followHand, keyFocus)

    // Head snaps sharply toward the pulsing BMW car alarm in the distance (21.2 -> 24.0 s), then tracks the car!
    const trackCar = smooth(21.2, 24.0, tL)
    const trudgePitch = -0.07 + 0.03 * sin(strideCycle) - 0.23 * smooth(47, 50, tL)
    // Mid-forest terrified glance right when the closer 3rd wolf howl hits at 35.6 s!
    const midGlanceR = smooth(35.85, 36.55, tL) - smooth(37.35, 38.3, tL)
    yaw = mix(yaw, baseCarYaw - 1.15 * midGlanceR + 0.06 * sin(tL * 1.2) * walking, trackCar)
    pitch = mix(pitch, trudgePitch + 0.12 * midGlanceR, trackCar)

    const br = breathPhaseAt(tL)
    pitch += 0.012 * sin(t * 2.4) + 0.018 * sin(PI * br.phase) * br.amp

    cam.position.set(camX, camY, camZ)
    cam.rotation.order = 'YXZ'
    cam.rotation.set(pitch, yaw, roll)
    cam.fov = mix(46, 54, wakeRise) - 5 * keyFocus
    cam.updateProjectionMatrix()

    const wakeBlur = (1 - smooth(0.6, 4.0, tL)) * 0.013
    env.blur = wakeBlur
    // Transparent gusts in front of the lens should not pull focus.
    env.noDOF = wakeBlur <= 0.0005
    cam.userData.focus = tL < 6.35 || (tL > 14 && tL < 21.3) ? mix(Math.hypot(eyeH - 0.057, 0.76), 0.61, followHand) : 18

    pickup(cam, tL, t)

    const alarmGlow = tL >= 20.8 && t < unlockAt ? alarmPulse(tL - 20.8) : 0
    m5.setLights({ alarm: alarmGlow, unlock: smooth(unlockAt, unlockAt + 0.18, t) })

    const travel = smooth(20.3, 23.8, tL)
    const span = 4.5 + 9.5 * (1 - keyFocus)
    const sx = camX
    const sz = camZ - 0.8 - 5.2 * travel
    env.key.target.position.set(sx, wy, sz)
    // Shift light along the open forest road during the car approach so spruce cones don't slice across the M5.
    env.key.position.set(sx + mix(-18, 16, travel), wy + mix(28, 25, travel), sz + mix(18, 12, travel))
    if (shadow.camera.right !== span) {
      shadow.camera.left = shadow.camera.bottom = -span
      shadow.camera.right = shadow.camera.top = span
      shadow.camera.updateProjectionMatrix()
    }

    const wind = gust(t)
    const drift = windTravel(t)
    const BU = blizzard.uniforms
    BU.uTime.value = t
    BU.uDrift.value = drift
    BU.uGust.value = wind
    BU.uAlarmPos.value.set(CAR_X, carGroundY + 1.1, CAR_Z)
    BU.uAlarmGlow.value = alarmGlow
    env.scene.fog.density = 0.038 + 0.025 * wind
    spindrift.update(camX, wy, camZ, drift, wind, 0x9eb7d8)
    breath.update(cam, t, br.phase, br.amp)
  }
}

const scenes = { awaken }
export const opening = (env, id) => scenes[id]?.(env)
