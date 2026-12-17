// Three signature Tjusterby Tycoon landmark & rare-night scenes:
// - `radiogupi`: Radio Gupi's red-and-white broadcast mast on Teleberget rising above the flooded bay of Hammars.
// - `fishladder`: Strömsbergs kraftverk by Borgå å with silver salmon leaping up the stepped fish ladder in golden mist.
// - `aurora`: Northern lights (emerald & violet curtains) reflected over Tjusterby bay with the parked BMW M5.
import {
  T,
  V,
  PI,
  tau,
  sin,
  cos,
  rng,
  range,
  node,
  form,
  slab,
  drum,
  oval,
  rod,
  light,
  lit,
  finish,
  surfaceMat,
  instances,
  mist,
  motes,
  type,
  shot,
  mix,
  E,
} from '../art/workshop.js'
import { ripples } from '../art/weather.js'
import { birch, pine, spruceGeometry, conifer } from '../art/trees.js'
import { granite } from '../art/village.js'
import { buildGameM5 } from '../art/m5.js'
import { radialGlowTex, highwaySigns } from '../art/introProps.js'
import { NIGHTRUN_DUR, nightRunTelemetry } from '../art/openingTiming.js'

// ---------- 1. Radio Gupi on Teleberget (island above flooded Hammars) ----------
function radiogupi(env) {
  const p = env.set('blue', 'none', 36)
  env.far = 650
  env.noDOF = true
  env.bloom = 0.09
  env.ambient = 0.24

  // Moody twilight blue-violet sky over flooded Hammars.
  const U = env.sky.uniforms
  U.uZenith.value.setHex(0x0b152c)
  U.uHorizon.value.setHex(0x3a4262)
  U.uSunward.value.setHex(0x6e4b58)
  U.uOvercast.value.setHex(0x28324a)
  U.uGlow.value.setHex(0x7c4850).multiplyScalar(0.18)
  U.uClouds.value = 0.62
  env.scene.fog.color.setHex(0x1f283e)
  env.scene.fog.density = 0.0085
  env.key.color.setHex(0x9fb4df)
  env.key.intensity = 1.05

  // Flooded bay surrounding Teleberget.
  ripples(env, p, new T.PlaneGeometry(680, 680), 0, 0, 0, {
    color: 0x0e1d2e,
    sun: 0xc26e72,
    size: 4.5,
    distortion: 1.8,
  })

  // Craggy rocky granite archipelago island of Teleberget jutting out above the flooded bay.
  const rockMat = surfaceMat(0x525760, 'stone', 10, 0.88, 0.03)
  const mossMat = finish(0x283828, 0.94)
  const island = node(p, 0, 0, -24)
  oval(island, rockMat, 0, 0.6, 0, 22, 4.2, 18)
  oval(island, rockMat, -6.5, 2.2, -1.2, 13, 4.5, 11)
  oval(island, rockMat, 6.2, 2.0, -0.5, 12, 4.3, 10.5)
  oval(island, rockMat, 0.5, 3.6, -1.0, 10, 4.2, 9.2)
  oval(island, mossMat, 0, 6.9, -1.0, 9.5, 1.1, 8.5)
  for (const [gx, gz, gw, gh, gs] of [
    [-14, 9, 4.6, 2.2, 1],
    [-6, 12.5, 3.8, 1.9, 5],
    [4, 12, 4.2, 2.1, 7],
    [13, 8.5, 4.4, 2.0, 3],
    [-17, 1, 5.0, 2.5, 2],
    [16, -2, 4.8, 2.4, 4],
    [-9, 6.5, 3.6, 2.8, 8],
    [8.5, 6.0, 3.4, 2.6, 9],
  ]) {
    granite(island, gx, gz, gw, gh, gs)
  }

  // Coastal pines & spruces clinging to Teleberget's rocky flanks.
  const spruces = [1, 4].map((s) => spruceGeometry(s))
  const rand = rng(314)
  for (const [tx, ty, tz, h] of [
    [-9.5, 4.0, 2.5, 9.5],
    [-6.2, 5.2, 4.8, 8.2],
    [8.8, 3.6, 3.2, 10.2],
    [6.5, 5.0, -4.5, 9.0],
    [-8.2, 4.6, -5.2, 10.5],
    [-12.5, 2.4, -1.0, 8.8],
    [11.5, 2.2, -0.5, 9.2],
  ]) {
    pine(island, tx, tz, h).position.y = ty
  }
  instances(island, spruces[0], conifer, 24, (o) => {
    const a = rand() * tau,
      r = 7.5 + rand() * 8.5
    o.position.set(r * cos(a), 1.4 + 2.8 * (1 - r / 18), r * sin(a) * 0.82)
    o.scale.setScalar(5.5 + rand() * 5.5)
    o.rotation.y = rand() * tau
    return new T.Color(0.55, 0.68, 0.6)
  })

  // Faint submerged roof ridges peeking out of the flooded water of Hammars in the middle distance!
  const roofDark = finish(0x3a2c29, 0.85)
  for (const [rx, rz, ry] of [
    [-34, -4, 0.2],
    [32, -12, -0.4],
    [-22, 12, 0.6],
  ]) {
    const g = node(p, rx, 0.12, rz)
    g.rotation.y = ry
    slab(g, roofDark, 0, 0.25, 0, 6.2, 0.55, 4.2, 0.05)
    slab(g, finish(0x5e4a44, 0.85), 1.6, 0.75, 0.4, 0.55, 0.9, 0.55)
  }

  // Exact game Radio Gupi lattice mast (30 m tall, 3 tapering legs painted in 8 red & white bands,
  // horizontal & diagonal steel cross-bracing, 3 microwave dishes, top red whip, concrete footing, 2 pulsing beacons!).
  const mastBaseY = 7.7
  const mast = node(island, 0, mastBaseY, -1.2)
  const RED = finish(0xd43a2a, 0.48, 0.22)
  const WHITE = finish(0xf0eee6, 0.52, 0.16)
  const STEEL = finish(0x889098, 0.42, 0.72)
  const DISH = finish(0xe9e7df, 0.36, 0.25)
  const CONC = finish(0x9a9890, 0.9)

  slab(mast, CONC, 0, 0.25, 0, 6.2, 0.8, 6.2, 0.08)
  const H = 30,
    N = 8,
    step = H / N
  const legAt = (i, y) => {
    const r = mix(2.55, 0.68, y / H),
      a = (i * tau) / 3 + 0.4
    return [cos(a) * r, y + 0.45, sin(a) * r]
  }
  for (let k = 0; k < N; k++) {
    const y0 = k * step,
      y1 = y0 + step
    const mat = k % 2 ? WHITE : RED
    for (let i = 0; i < 3; i++) {
      const a0 = legAt(i, y0),
        a1 = legAt(i, y1)
      const b1 = legAt((i + 1) % 3, y1)
      rod(mast, mat, 0.15, a0, a1)
      rod(mast, STEEL, 0.065, a1, b1)
      rod(mast, STEEL, 0.048, a0, b1)
    }
  }
  // Red whip spire at top & 3 staggered white microwave dishes + guy wires anchoring to the rock!
  rod(mast, RED, 0.1, [0, H + 0.4, 0], [0, H + 6.4, 0])
  for (const [dy, da] of [
    [17, 0.4],
    [22, 2.5],
    [12, 4.4],
  ]) {
    const r = mix(2.55, 0.68, dy / H) + 0.42
    const dish = node(mast, cos(da) * r, dy, sin(da) * r)
    dish.rotation.y = -da
    drum(dish, DISH, 0, 0, 0, 1.05, 0.32, 'x')
    drum(dish, STEEL, 0.22, 0, 0, 0.12, 0.45, 'x')
  }
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + 0.4
    rod(mast, STEEL, 0.022, legAt(i, 21), [cos(a) * 11, -1.8, sin(a) * 11])
    rod(mast, STEEL, 0.022, legAt(i, 11), [cos(a) * 8.5, -1.1, sin(a) * 8.5])
  }

  // Two pulsing crimson aviation obstruction lights (mid-mast and spire tip) + volumetric glow sprites + point lights!
  const beaconMat = lit(0xff2014, 0)
  const redGlowTex = radialGlowTex([
    [0, 'rgba(255,140,110,1)'],
    [0.25, 'rgba(255,36,20,0.85)'],
    [0.65, 'rgba(220,12,8,0.22)'],
    [1, 'rgba(180,0,0,0)'],
  ])
  const beaconSprites = []
  const beaconLights = []
  for (const by of [H + 6.5, H * 0.52]) {
    oval(mast, beaconMat, 0, by, 0, 0.34)
    const sm = new T.SpriteMaterial({
      map: redGlowTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const sp = new T.Sprite(sm)
    sp.position.set(0, by, 0)
    sp.scale.set(by > 30 ? 6.5 : 4.2, by > 30 ? 6.5 : 4.2, 1)
    mast.add(sp)
    beaconSprites.push(sm)
    const pl = light(mast, 0xff2818, 0, 0, by, 0)
    pl.distance = 36
    beaconLights.push(pl)
  }

  // Radio Gupi transmitter hut nestled on the rocky ledge below the mast with glowing sign & warm studio window!
  const hut = node(island, -3.2, 6.4, 5.2)
  hut.rotation.y = 0.24
  slab(hut, finish(0x2c343e, 0.78), 0, 1.3, 0, 4.8, 2.6, 3.4, 0.05)
  slab(hut, finish(0x1f242c, 0.65, 0.35), 0, 2.72, 0, 5.2, 0.22, 3.8, 0.04)
  slab(hut, lit(0xffcb82, 1.8), -1.1, 1.45, 1.72, 1.25, 0.9, 0.04)
  light(hut, 0xffbe70, 5.5, -1.1, 1.5, 2.3)
  // Crisp backlit "RADIO GUPI" sign above the hut!
  slab(hut, finish(0x161b22, 0.5), 0, 3.35, 1.65, 4.1, 0.95, 0.14, 0.03)
  const sign = type(hut, 'RADIO GUPI', 3.9, 0.78, 0, 3.35, 1.74, '#f8efe0', '#b82c22')
  sign.material.emissiveMap = sign.material.map
  sign.material.emissive.set(0xffffff)
  sign.material.emissiveIntensity = 1.2
  // Power cable running up wooden poles from the hut to the mast
  rod(island, finish(0x181a1e, 0.8), 0.03, [-3.2, 9.2, 3.8], [-1.2, 10.6, 1.0])

  // Drifting sea-fog banks wrapping around Teleberget's rocky shore.
  const fogBanks = range(14, (i) => {
    const a = (i / 14) * tau
    return mist(island, 0x7e90b4, 15 * cos(a), 1.4 + 1.2 * sin(i * 3), 13 * sin(a), 14, 4.5, 0.18)
  })

  return (cam, u, t, beat) => {
    // Peak on the kick and snare of the half-time section.
    const blink = 0.12 + 0.88 * (0.5 + 0.5 * cos(PI * beat)) ** 3
    beaconMat.color.set(0xff2014).multiplyScalar(blink * 6)
    for (const sm of beaconSprites) sm.opacity = blink * 0.92
    for (let i = 0; i < beaconLights.length; i++) beaconLights[i].intensity = blink * (i === 0 ? 48 : 26)
    fogBanks.forEach((m, i) => {
      m.position.x = 15 * cos((i / 14) * tau) - 0.48 * cos(t * 0.4 + i)
    })

    // Let the station ID read for two beats before pulling out to the island.
    if (u < 0.2) {
      shot(cam, [-2.4 + 5 * u, 9.1, -9.5], [-2.8, 9.6, -17.1], 29)
      return
    }
    const k = E(u, 0.2, 1)
    shot(
      cam,
      [mix(-15, 9.5, k), mix(3.6, 18.5, k), mix(21, 9, k)],
      [mix(-1.2, 0, k), mix(12, 31.5, k), -24],
      mix(45, 42, k),
    )
  }
}

// ---------- 2. Strömsberg Fish Ladder (Borgå å in Saxby — golden backlit leaping salmon!) ----------
function fishladder(env) {
  const p = env.set('amber', 'none', 32)
  env.far = 420
  env.noDOF = true
  env.bloom = 0.09
  env.ambient = 0.46

  // Warm golden-amber Nordic morning sun slanting across Borgå å & water spray.
  const U = env.sky.uniforms
  U.uSun.value.set(-0.55, 0.2, -0.82).normalize()
  U.uZenith.value.setHex(0x3a64a2)
  U.uHorizon.value.setHex(0xdfb89c)
  U.uSunward.value.setHex(0xffc98e)
  U.uGlow.value.setHex(0xffaa62).multiplyScalar(0.32)
  U.uClouds.value = 0.36
  env.scene.fog.color.setHex(0xdcbba2)
  env.scene.fog.density = 0.0055
  env.key.color.setHex(0xffd29e)
  env.key.intensity = 3.1
  env.key.position.set(-55, 26, -75)

  // Borgå å river channel below the weir.
  ripples(env, p, new T.PlaneGeometry(340, 340), 0, 0, 0, {
    color: 0x163d4a,
    sun: 0xffc882,
    size: 5.5,
    distortion: 2.4,
  })

  // Lush east & west granite/grass riverbanks framing Strömsberg.
  const grass = finish(0x4c6232, 0.94)
  const stone = surfaceMat(0x88867e, 'stone', 6, 0.88, 0.03)
  const timber = finish(0x634832, 0.88)
  const foamMat = finish(0xeef6fc, 0.72, 0.04, { transparent: true, opacity: 0.78 })
  const poolWater = finish(0x3f88a8, 0.14, 0.16, { transparent: true, opacity: 0.86 })

  // East bank (where Strömsbergs kraftverk stands) & stepped dam wall.
  slab(p, grass, 24, 1.1, -10, 42, 2.8, 70)
  slab(p, grass, -34, 0.9, -22, 42, 2.4, 74)
  slab(p, stone, 4.2, 1.3, -12, 3.6, 3.2, 42)
  for (const [gx, gz, gw, gs] of [
    [-12.8, 4.6, 2.2, 2],
    [-14.5, -2.5, 2.6, 5],
    [1.8, 5.2, 1.9, 3],
    [3.5, -2, 2.4, 6],
    [-17, 4, 3.0, 1],
  ]) {
    granite(p, gx, gz, gw, 1.2, gs)
  }

  // Exact game Strömsbergs kraftverk (red-brick power station with dark gable roof, chimney & "STRÖMSBERG" sign!).
  const station = node(p, 11.5, 2.5, -13)
  station.rotation.y = -0.22
  const brick = surfaceMat(0x9b4834, 'stucco', 4, 0.88, 0.02)
  const roofMat = finish(0x3c4146, 0.65, 0.25)
  const winGlass = lit(0xffe0a8, 0.55)
  const mullion = finish(0x2a2d32, 0.7)
  slab(station, brick, 0, 3.5, 0, 12.2, 7.0, 8.2, 0.06)
  const gableGeo = new T.ConeGeometry(6.8, 3.4, 4).rotateY(PI / 4)
  gableGeo.scale(1.42, 1, 0.96)
  form(station, gableGeo, roofMat, 0, 8.6, 0)
  slab(station, finish(0x7c3a2a, 0.9), 4.6, 7.5, -2.6, 1.3, 11.5, 1.3, 0.04)
  for (const wx of [-3.4, 0, 3.4]) {
    slab(station, finish(0xebe6da, 0.7), wx, 2.7, 4.12, 1.56, 2.5, 0.14)
    slab(station, winGlass, wx, 2.7, 4.16, 1.36, 2.3, 0.12)
    slab(station, mullion, wx, 2.7, 4.23, 1.38, 0.08, 0.04)
    slab(station, mullion, wx, 2.7, 4.23, 0.08, 2.32, 0.04)
  }
  const stSign = type(station, 'STRÖMSBERG', 7.2, 1.25, 0, 5.4, 4.18, '#7a2f2a', '#fbf8ef')
  stSign.castShadow = false

  // Stepped 6-pool granite & timber fish ladder descending from the powerhouse weir down to Borgå å!
  const steps = []
  for (let i = 0; i < 6; i++) {
    const sx = 2.6 - i * 2.15
    const sy = 2.35 - i * 0.36
    const sz = -4.2 + i * 0.48
    steps.push([sx, sy, sz])
    // Concrete pool walls + weathered timber weir boards + glistening pool surface + white cascading spillover!
    slab(p, stone, sx, sy - 0.55, sz, 2.35, 1.15, 3.5, 0.04)
    slab(p, timber, sx - 1.12, sy + 0.04, sz, 0.14, 0.32, 3.1, 0.02)
    slab(p, poolWater, sx, sy + 0.02, sz, 2.05, 0.14, 2.9)
    // Frothy white water sheet spilling over the weir edge into the pool below!
    const fall = slab(p, foamMat, sx - 1.18, sy - 0.14, sz, 0.22, 0.42, 2.65, 0.06)
    fall.rotation.z = 0.28
    oval(p, foamMat, sx - 1.38, sy - 0.32, sz, 0.42, 0.1, 1.25)
  }

  // Sunlit Finnish birches & spruces lining the riverbanks.
  for (const [bx, by, bz, h] of [
    [16, 2.4, -2, 10.5],
    [19, 2.4, -9, 11.5],
    [8, 2.4, -22, 10.0],
    [-16, 2.0, -9, 9.8],
    [-20, 2.0, -18, 11.2],
    [-14, 2.0, -24, 10.4],
  ]) {
    birch(p, bx, bz, h).position.y = by
  }
  const spruces = [1, 8].map((s) => spruceGeometry(s))
  const rand = rng(912)
  instances(p, spruces[0], conifer, 45, (o) => {
    const side = rand() > 0.45 ? 1 : -1
    o.position.set(side * (16 + rand() * 34), 2.0, -34 + rand() * 32)
    o.scale.setScalar(8 + rand() * 8)
    o.rotation.y = rand() * tau
    return new T.Color(0.68, 0.78, 0.65)
  })

  // Sculpted gleaming silver Atlantic salmon leaping gracefully up the fish ladder!
  const silver = new T.MeshPhysicalMaterial({
    color: 0xc8d8e6,
    roughness: 0.16,
    metalness: 0.72,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  })
  const belly = finish(0xeef4f8, 0.22, 0.45)
  const finMat = finish(0x788e9e, 0.45, 0.25)

  function makeSalmon() {
    const fish = node(p)
    // Streamlined fusiform body + pale belly + dorsal fin + forked tail fin
    oval(fish, silver, 0, 0, 0, 0.44, 0.115, 0.072)
    oval(fish, belly, 0.02, -0.04, 0, 0.34, 0.07, 0.055)
    const dorsal = slab(fish, finMat, -0.04, 0.11, 0, 0.14, 0.09, 0.014, 0.004)
    dorsal.rotation.z = 0.35
    const tail = node(fish, -0.4, 0, 0)
    const upper = slab(tail, finMat, -0.08, 0.05, 0, 0.16, 0.07, 0.012, 0.003)
    upper.rotation.z = -0.45
    const lower = slab(tail, finMat, -0.08, -0.05, 0, 0.16, 0.07, 0.012, 0.003)
    lower.rotation.z = 0.45
    return { fish, tail }
  }

  // 7 salmon jumping staggered arcs from step to step!
  const jumpers = range(7, (i) => ({
    ...makeSalmon(),
    stepIdx: (i % 5) + 1,
    phaseOff: i * 0.29,
    speed: 0.48 + (i % 3) * 0.07,
    zOff: ((i % 3) - 1) * 0.58,
    arcH: 1.05 + (i % 3) * 0.28,
  }))

  // Golden sunlit water spray motes rising off the weir cascades!
  const spray = motes(p, new T.Color(1.4, 1.32, 1.18), 0.042, 420, (i, t) => {
    const st = steps[i % 6]
    const a = (t * 0.85 + 0.61803 * i) % 1
    return [
      st[0] - 1.25 - 0.55 * a + 0.18 * sin(i * 5 + t * 3),
      st[1] - 0.25 + 1.15 * a * (1 - 0.45 * a),
      st[2] + ((((i * 0.371) % 1) - 0.5) * 2.5),
    ]
  })
  const weirMist = range(6, (i) => mist(p, 0xffe8cc, steps[i][0] - 1.3, steps[i][1] + 0.25, steps[i][2], 3.4, 1.8, 0.16))

  return (cam, u, t) => {
    spray(t)
    weirMist.forEach((m, i) => {
      m.position.y = steps[i][1] + 0.25 + 0.12 * sin(t * 1.3 + i)
    })

    // Animate each salmon leaping cleanly upstream from lower pool to upper pool!
    for (const j of jumpers) {
      const cyc = (t * j.speed + j.phaseOff) % 1.45
      const active = cyc < 0.78
      j.fish.visible = active
      if (!active) continue
      const k = cyc / 0.78
      const from = steps[j.stepIdx]
      const to = steps[j.stepIdx - 1]
      const x = mix(from[0] - 0.4, to[0] - 0.2, k)
      const z = mix(from[2], to[2], k) + j.zOff
      const yBase = mix(from[1], to[1], k)
      const y = yBase + 4 * j.arcH * k * (1 - k)
      const dy = (to[1] - from[1]) + 4 * j.arcH * (1 - 2 * k)
      const dx = to[0] - from[0] + 0.2
      j.fish.position.set(x, y, z)
      j.fish.rotation.set(0, -0.18, Math.atan2(dy, dx))
      j.tail.rotation.y = 0.42 * sin(t * 28 + j.phaseOff * 10)
    }

    // Smooth cinematic dolly-pan along the sparkling stepped weir toward Strömsbergs kraftverk!
    const k = E(u, 0, 1)
    shot(
      cam,
      [mix(-12.5, -5.8, k), mix(1.55, 3.85, k), mix(6.8, 7.6, k)],
      [mix(-1.2, 4.5, k), mix(1.4, 3.4, k), mix(-3.6, -7.8, k)],
      mix(40, 35, k),
    )
  }
}

// ---------- 3. Northern Lights over Tjusterby Bay (exact game aurora curtains + parked BMW M5!) ----------
function aurora(env) {
  const p = env.set('dark', 'none', 28)
  env.far = 900
  env.noDOF = true
  env.bloom = 0.09
  env.ambient = 0.2

  // Deep crystal-clear starry Arctic night sky tinted subtly emerald near the northern horizon.
  const U = env.sky.uniforms
  U.uZenith.value.setHex(0x02060f)
  U.uHorizon.value.setHex(0x0a1c22)
  U.uSunward.value.setHex(0x0f2d2a)
  U.uOvercast.value.setHex(0x07121c)
  U.uGlow.value.setScalar(0)
  U.uClouds.value = 0.06
  U.uDark.value = 1
  U.uExposure.value = 0.92
  env.scene.fog.color.setHex(0x07141b)
  env.scene.fog.density = 0.0028

  // Cold emerald-tinted moonlight & directional aurora rim light across the bay and BMW M5!
  env.key.color.setHex(0x74e8a4)
  env.key.intensity = 0.85
  env.key.position.set(-12, 34, -80)
  for (const ch of env.scene.children) {
    if (ch.isHemisphereLight) {
      ch.color.setHex(0x30825c)
      ch.groundColor.setHex(0x0a141c)
      ch.intensity = 0.52
    } else if (ch.isDirectionalLight && ch !== env.key) {
      ch.color.setHex(0x523678)
      ch.intensity = 0.25
    }
  }

  // Glassy dark Tjusterby bay water reflecting the emerald aurora curtains & M5 lights!
  const bay = ripples(env, p, new T.PlaneGeometry(820, 820), 0, 0, -140, {
    color: 0x06161b,
    sun: 0x42d482,
    size: 3.4,
    distortion: 1.15,
  })
  bay.material.uniforms.sunDirection.value = V(0, 0.28, -0.96).normalize()

  // WebGL GLSL port of the game's volumetric Northern Lights dome (src/world/nightfx.js):
  // three undulating curtains of oxygen green (#29d961 / #6cf28c) rising into magenta-violet (#681e5c)!
  const auroraUniforms = { uTime: { value: 0 } }
  const auroraMat = new T.ShaderMaterial({
    uniforms: auroraUniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.BackSide,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      uniform float uTime;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      vec3 curtain(vec3 d, float baseH, float sway, float rays, float spd, float seed) {
        float az = atan(d.x, -d.z) / 6.2831853;
        float roundA = az * 6.2831853;
        float wave = sin(roundA * 2.0 + uTime * spd * 0.45 + seed * 17.0) * 0.32
          + sin(roundA * 5.0 - uTime * spd * 0.62 + seed * 41.0) * 0.16
          + (noise(vec2(az * 6.0 - uTime * spd * 0.09, seed * 7.3)) - 0.5) * 0.36;
        float x = d.y - (wave * sway + baseH);
        float profile = smoothstep(-0.012, 0.022, x) * exp(-max(x, 0.0) * 11.5);
        float u = az * rays + wave * 1.25 + x * 0.5;
        float fine = noise(vec2(u * 4.2 + uTime * spd * 0.12, seed * 11.7)) * 0.65
          + noise(vec2(u * 12.5 - uTime * spd * 0.18, seed * 19.1)) * 0.35;
        float patchMask = smoothstep(0.24, 0.74, noise(vec2(az * 5.0 - uTime * spd * 0.07, seed * 3.1)));
        float bright = profile * (smoothstep(0.18, 0.82, fine) * 0.85 + 0.32) * patchMask;
        vec3 green = mix(vec3(0.14, 0.88, 0.42), vec3(0.46, 0.98, 0.62), exp(-pow(x - 0.018, 2.0) * 2800.0));
        vec3 col = mix(green, vec3(0.48, 0.12, 0.46), smoothstep(0.055, 0.22, x));
        return col * bright;
      }

      void main() {
        vec3 d = normalize(vDir);
        if (d.y < 0.002) discard;
        float north = smoothstep(-0.4, 0.85, -d.z) * 0.85 + 0.15;
        vec3 c = curtain(d, 0.06, 0.075, 5.5, 1.0, 0.13) * 1.15
               + curtain(d, 0.12, 0.09, 4.0, -0.75, 0.47) * 0.68
               + curtain(d, 0.035, 0.055, 7.5, 0.55, 0.81) * 0.48;
        vec3 haze = vec3(0.02, 0.14, 0.08) * exp(-d.y * 9.5);
        vec3 outCol = (c + haze) * north * smoothstep(0.004, 0.04, d.y);
        gl_FragColor = vec4(outCol, 1.0);
      }
    `,
  })
  const auroraDome = new T.Mesh(new T.SphereGeometry(520, 96, 32, 0, tau, 0, PI * 0.52), auroraMat)
  auroraDome.frustumCulled = false
  auroraDome.renderOrder = -6
  p.add(auroraDome)

  // Mirror reflection curtain glow hovering subtly on the far dark horizon water!
  const waterGlowTex = radialGlowTex([
    [0, 'rgba(74,232,144,0.42)'],
    [0.4, 'rgba(42,165,112,0.18)'],
    [0.75, 'rgba(90,38,108,0.06)'],
    [1, 'rgba(0,0,0,0)'],
  ])
  for (const [gx, gz, sx] of [
    [-28, -95, 72],
    [18, -110, 86],
    [0, -70, 52],
  ]) {
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: waterGlowTex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    sp.position.set(gx, 0.4, gz)
    sp.scale.set(sx, 7.5, 1)
    p.add(sp)
  }

  // Rugged flat-topped granite lookout promontory & silhouetted pine shore across the bay.
  const shoreRock = surfaceMat(0x3a4048, 'stone', 8, 0.88, 0.03)
  const gravelPad = finish(0x262c30, 0.9)
  oval(p, shoreRock, -0.8, -0.45, 5.4, 14.5, 1.2, 9.2)
  slab(p, gravelPad, -0.6, 0.42, 4.8, 12.5, 0.56, 6.8, 0.18)
  granite(p, -9.8, 2.8, 3.2, 1.4, 2)
  granite(p, 8.2, 4.2, 2.8, 1.2, 5)
  granite(p, -5.8, -0.4, 1.6, 0.65, 7)

  // Distant dark spruce-lined peninsula on the far side of Tjusterby bay!
  const spruces = [1, 4].map((s) => spruceGeometry(s))
  const rand = rng(604)
  instances(p, spruces[0], conifer, 95, (o) => {
    const x = -190 + rand() * 380
    o.position.set(x, -0.5, -145 - rand() * 30)
    o.scale.setScalar(9 + rand() * 11)
    o.rotation.y = rand() * tau
    return new T.Color(0.18, 0.28, 0.24)
  })
  pine(p, -10.5, 6.2, 11).position.y = 0.4
  pine(p, 9.5, 8.5, 10.5).position.y = 0.4

  // Exact game metallic green BMW M5 (G90) parked proudly on the rocky promontory facing the northern lights!
  const m5 = buildGameM5(p)
  m5.car.position.set(-0.6, 0.72, 4.6)
  m5.car.rotation.y = 1.92
  m5.setLights({ alarm: 0, unlock: 0.78 })
  const tailGlow = light(m5.car, 0xff2818, 8, -3.0, 0.85, 0)
  tailGlow.distance = 12
  const auroraFill = light(p, 0x58f29e, 4.8, -0.6, 5.2, 1.5)
  auroraFill.distance = 22

  return (cam, u, t) => {
    auroraUniforms.uTime.value = t
    auroraDome.position.copy(cam.position)
    auroraFill.intensity = 4.2 + 1.4 * sin(t * 1.7)

    // Slow, reverent crane orbit starting with the full sculpted BMW M5 & rising into the rippling aurora sky!
    const k = E(u, 0, 1)
    shot(
      cam,
      [mix(-2.6, 4.2, k), mix(1.65, 3.35, k), mix(10.8, 11.4, k)],
      [mix(-0.6, -1.2, k), mix(2.8, 9.2, k), mix(-14, -46, k)],
      mix(42, 48, k),
    )
  }
}

// ---------- 4. High-Speed Summer Night Highway Run (third-person BMW M5 G90 tearing down the E18 at 220+ km/h!) ----------
function nightrun(env) {
  const p = env.set('dark', 'none', 32)
  env.far = 900
  env.noDOF = true
  env.bloom = 0.09
  env.ambient = 0.24

  // Authentic Finnish summer night sky: deep indigo overhead with a pale cobalt-violet northern horizon glow!
  const U = env.sky.uniforms
  U.uZenith.value.setHex(0x04091a)
  U.uHorizon.value.setHex(0x162442)
  U.uSunward.value.setHex(0x28365c)
  U.uOvercast.value.setHex(0x0c1528)
  U.uGlow.value.setScalar(0)
  U.uClouds.value = 0.24
  U.uDark.value = 0.85
  U.uExposure.value = 0.88
  env.scene.fog.color.setHex(0x0c1426)
  env.scene.fog.density = 0.0042

  env.key.color.setHex(0x88a8df)
  env.key.intensity = 0.62
  env.key.position.set(120, 48, -90)
  for (const ch of env.scene.children) {
    if (ch.isHemisphereLight) {
      ch.color.setHex(0x2a406e)
      ch.groundColor.setHex(0x10141c)
      ch.intensity = 0.48
    } else if (ch.isDirectionalLight && ch !== env.key) {
      ch.intensity = 0.18
      ch.color.setHex(0x526898)
    }
  }

  // 760-metre divided 4-lane Finnish summer E18 motorway heading east (+X)!
  const LEN = 780
  const asph = finish(0x22262e, 0.46, 0.12)
  const grass = finish(0x1c2c1b, 0.94)
  const dashMat = finish(0xd8dde4, 0.65)
  const railMat = finish(0x8c96a0, 0.42, 0.72)

  // Eastbound & westbound carriageways + grassy central median + summer roadside verges.
  slab(p, grass, LEN * 0.45, -0.22, 0, LEN + 160, 0.4, 150)
  slab(p, asph, LEN * 0.45, 0, 0, LEN + 120, 0.06, 9.6)
  slab(p, asph, LEN * 0.45, 0, -13.5, LEN + 120, 0.06, 9.6)
  // Crisp dashed center lines & solid edge lines rushing past!
  instances(p, new T.BoxGeometry(3.2, 0.012, 0.14), dashMat, 82, (o, i) => {
    o.position.set(-20 + i * 9.5, 0.036, 0)
  })
  instances(p, new T.BoxGeometry(3.2, 0.012, 0.14), dashMat, 82, (o, i) => {
    o.position.set(-20 + i * 9.5, 0.036, -13.5)
  })
  for (const z of [-4.45, 4.45, -9.05, -17.95]) slab(p, dashMat, LEN * 0.45, 0.035, z, LEN + 100, 0.01, 0.14)

  // Steel W-beam guardrails along both sides of the motorway & median.
  for (const z of [5.4, -5.6, -8.0]) {
    slab(p, railMat, LEN * 0.45, 0.58, z, LEN + 100, 0.28, 0.08)
    instances(p, new T.BoxGeometry(0.1, 0.74, 0.1), railMat, 140, (o, i) => {
      o.position.set(-20 + i * 5.6, 0.34, z)
    })
  }

  // Tall Nordic amber-orange sodium motorway streetlights stretching into the night!
  const poleMat = finish(0x525a64, 0.45, 0.72)
  const lampHeadMat = lit(0xffb85e, 4.5)
  const lampGlowTex = radialGlowTex([
    [0, 'rgba(255,220,150,0.95)'],
    [0.3, 'rgba(255,152,58,0.52)'],
    [1, 'rgba(255,110,20,0)'],
  ])
  const lampSpriteMat = new T.SpriteMaterial({
    map: lampGlowTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const lampXs = []
  for (let x = 0; x <= 740; x += 34) lampXs.push(x)
  instances(p, new T.CylinderGeometry(0.08, 0.12, 9.6, 8), poleMat, lampXs.length, (o, i) => {
    o.position.set(lampXs[i], 4.8, -6.8)
  })
  for (const s of [-1, 1]) {
    instances(p, new T.BoxGeometry(0.12, 0.1, 2.5), poleMat, lampXs.length, (o, i) => {
      o.position.set(lampXs[i], 9.45, -6.8 + s * 1.25)
    })
    instances(p, new T.BoxGeometry(0.55, 0.12, 0.26), lampHeadMat, lampXs.length, (o, i) => {
      o.position.set(lampXs[i], 9.35, -6.8 + s * 2.45)
    })
  }
  for (const lx of lampXs) {
    const sp = new T.Sprite(lampSpriteMat)
    sp.position.set(lx, 9.25, -4.35)
    sp.scale.set(4.2, 4.2, 1)
    p.add(sp)
  }

  // Green reflective Finnish motorway signs whipping past in the summer night!
  highwaySigns(p, [
    { kind: 'highway', text: 'Borgå', dist: '25 km', route: 'E18', arrow: 'up', x: 165, y: 0, z: 6.4, heading: 0 },
    { kind: 'speed', value: 120, x: 295, y: 0, z: 6.2, heading: 0 },
  ])

  // Dense dark summer Finnish spruce & birch forest flanking the motorway!
  const spruces = [1, 4, 8].map((s) => spruceGeometry(s))
  const rand = rng(4190)
  for (let k = 0; k < 2; k++) {
    instances(p, spruces[k], conifer, 240, (o) => {
      const side = rand() > 0.46 ? 1 : -1
      const z = side > 0 ? 11 + rand() * 34 : -24 - rand() * 34
      o.position.set(-20 + rand() * 780, -0.4, z)
      o.scale.setScalar(10 + rand() * 11)
      o.rotation.y = rand() * tau
      return new T.Color(0.24, 0.34, 0.25)
    })
  }

  // Exact game metallic green BMW M5 (G90) flying east along the right lane!
  const m5Rig = node(p)
  const m5 = buildGameM5(m5Rig)
  m5.setLights({ alarm: 0, unlock: 1.0 })

  // Twin bright laser headlights + whisper-soft summer air beam glow & crimson tail reflection light attached to the M5!
  const beamMat = new T.MeshBasicMaterial({
    color: 0xe6f2ff,
    transparent: true,
    opacity: 0.014,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  for (const sz of [-0.72, 0.72]) {
    const sp = new T.SpotLight(0xf4f8ff, 210, 160, 0.56, 0.52, 1.15)
    sp.position.set(2.45, 0.75, sz)
    sp.target.position.set(42, -0.5, sz * 1.4)
    m5Rig.add(sp, sp.target)

    const coneGeo = new T.ConeGeometry(4.4, 30, 20, 1, true)
    coneGeo.translate(0, -15, 0)
    coneGeo.rotateZ(PI / 2)
    const cone = new T.Mesh(coneGeo, beamMat)
    cone.position.set(2.55, 0.74, sz)
    cone.rotation.z = -0.025
    m5Rig.add(cone)
  }
  const tailGlow = light(m5Rig, 0xff2016, 16, -2.9, 0.72, 0)
  tailGlow.distance = 14

  // Two pooled overhead sodium streetlights that leapfrog smoothly to the nearest lamps above the M5,
  // creating unmistakable rhythmic sweeps of warm orange light over the clearcoat green bonnet & roof!
  const sweepLights = [light(p, 0xffb252, 95, 0, 9.1, -3.5), light(p, 0xffb252, 95, 34, 9.1, -3.5)]
  for (const sl of sweepLights) sl.distance = 44

  return (cam, u, t) => {
    const tL = u * NIGHTRUN_DUR
    const tel = nightRunTelemetry(tL)
    const x = 18 + tel.s
    const z = 1.95 // Fast right-hand motorway lane

    m5Rig.position.set(x, 0.04 + 0.012 * sin(t * 24), z)
    m5.spin(tel.s)

    // Brief vivid blue-orange quad exhaust backfire flash right on the loaded upshift bang!
    const bangFlash = tel.box.bangs > 0 && tel.box.bangAge < 0.24 ? Math.max(0, 1 - tel.box.bangAge / 0.24) ** 1.4 : 0
    m5.setBackfire(bangFlash)

    // Leapfrog the two warm overhead sodium streetlights onto the closest actual lampposts!
    const nearestIdx = Math.floor(x / 34)
    sweepLights[0].position.x = nearestIdx * 34
    sweepLights[1].position.x = (nearestIdx + 1) * 34

    // Punch in on the first upshift, then pick up the tracking shot again.
    if (u >= 0.2 && u < 0.3) {
      shot(cam, [x - 3.8, 0.46, z + 1.36], [x - 2.45, 0.41, z + 0.35], 37)
      return
    }
    // Dynamic third-person cinema tracking camera:
    // Sweeps low from an aggressive rear-three-quarter chase beside the quad exhausts -> around the flank ->
    // to a dramatic front-three-quarter rolling shot as overhead amber lamps streak over the green M5!
    const k = E(u, 0, 1)
    const shake = 0.018 * sin(t * 31) + 0.01 * cos(t * 47)
    const camOffX = mix(-5.4, 6.2, k)
    const camOffY = mix(0.92, 1.24, k) + shake
    const camOffZ = mix(2.55, 4.35, sin(PI * k * 0.9) * 0.65 + 0.35)
    shot(cam, [x + camOffX, camOffY, z + camOffZ], [x + mix(1.4, -0.3, k), 0.78, z - 0.1], mix(44, 38, k), -0.025 * sin(PI * k))
  }
}

const scenes = { radiogupi, fishladder, aurora, nightrun }
export const landmarks = (env, id) => scenes[id]?.(env)
