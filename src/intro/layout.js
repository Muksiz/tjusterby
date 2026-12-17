// Pure, DOM- and three-free layout for the standalone playable intro sequence.
// Scale matches src/world/walk.js (1 world unit ≈ 1.35 m, CAR_SIZE = 0.9, KMH = 4.86).
// Exports the road spline, elevation, cliffs, wake-up clearing, Whack Daniel's bottle,
// BMW keys, parked M5 pose, highway signs, weather/dawn progression, trees/boulders,
// collision solids, and walk.js-compatible surface sampling.
import { rng, smooth, lerp } from '../world/geo.js'
import { solidGrid } from '../world/walk.js'

// ---------- deterministic 1D/2D value noise (pure, no deps) ----------
const hash1 = (n, s) => {
  const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453123
  return x - Math.floor(x)
}
const hash2 = (x, z, s) => {
  const h = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453123
  return h - Math.floor(h)
}
export function noise1(x, seed = 1) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f)
  return (hash1(i, seed) * (1 - u) + hash1(i + 1, seed) * u) * 2 - 1
}
export function noise2(x, z, seed = 1) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed)
  const c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed)
  return (a + (b - a) * ux + (c - a + (a - b - c + d) * ux) * uz) * 2 - 1
}
export function fbm2(x, z, oct = 3, seed = 1) {
  let v = 0, a = .5, norm = 0
  for (let i = 0; i < oct; i++) {
    v += a * noise2(x, z, seed + i * 17)
    norm += a
    x *= 2.03; z *= 2.03; a *= .5
  }
  return v / norm
}

// ---------- road centerline spline ----------
// Forest road (winding) -> highway on-ramp -> pretty straight highway heading east (+x) into dawn.
const ROAD_POINTS = [
  [-170, 140],
  [-130, 118],
  [-78, 92],
  [-16, 108],
  [48, 128],
  [116, 104],
  [174, 74],   // ramp approach (~s = 365, Borgå 70 km sign)
  [234, 42],   // ramp curve
  [304, 15],   // ramp merge
  [380, 4],    // onto highway (~s = 580)
  [490, 0],
  [700, -5],
  [950, 5],
  [1210, 12],
  [1480, 3],
  [1750, -7],
  [2020, -3],
  [2290, 2],
  [2560, 0],
]

function catmull(p0, p1, p2, p3, u) {
  const u2 = u * u, u3 = u2 * u
  const f = (a, b, c, d) => .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3)
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]
}

// Key arc-length milestones along the route
export const MILESTONES = {
  blockadeS: 12,
  carS: 44,
  rampStartS: 365,
  rampSignS: 350,
  highwayStartS: 575,
  highwaySignS: 595,
  stormClearStartS: 760,
  stormClearEndS: 1700,
  endTriggerS: 2040,
}

// Road elevation y(s): gentle forest rolling, subtle climb up the ramp onto the motorway, gentle highway swells
export function roadY(s) {
  const forest = .55 * Math.sin(s * .018 + .5) + .35 * Math.sin(s * .041)
  const rampClimb = 3.4 * smooth(MILESTONES.rampStartS, MILESTONES.highwayStartS, s)
  const highwaySwell = (1.6 * Math.sin((s - 500) * .0055) + .7 * Math.sin((s - 500) * .013 + 1.2)) * smooth(500, 680, s)
  return 1.2 + forest * (1 - smooth(420, 580, s)) + rampClimb + highwaySwell
}

// Half-width of the player's driving carriageway at arc length s
export function roadHalfWidth(s) {
  return lerp(3.8, 4.7, smooth(MILESTONES.rampStartS, MILESTONES.highwayStartS, s))
}

// Extra oncoming motorway carriageway on the left side (positive side) once on the highway:
// returns { active: 0..1, inner: side where median ends, outer: outer edge of oncoming lanes }
export function oncomingSpan(s) {
  const active = smooth(MILESTONES.highwayStartS - 55, MILESTONES.highwayStartS + 15, s)
  return { active, inner: 6.4, outer: 15.2 }
}

// Cliff zones along the highway (inspired by cinematics/intro/gfx/terrain.js):
// [startS, endS, peakHeight]
export const RIGHT_CLIFFS = [
  [600, 840, 13.5],
  [1020, 1290, 16.5],
  [1490, 1790, 14.5],
  [1970, 2280, 13.0],
]
export const LEFT_CLIFFS = [
  [680, 930, 14.5],
  [1150, 1430, 15.5],
  [1630, 1920, 13.5],
  [2080, 2360, 12.5],
]

function cliffZoneH(s, zones, seed) {
  let h = 0
  for (let i = 0; i < zones.length; i++) {
    const [a, b, peak] = zones[i]
    if (s <= a || s >= b) continue
    const rampIn = smooth(a, a + 45, s)
    const rampOut = 1 - smooth(b - 45, b, s)
    const ridge = peak * (.78 + .22 * noise1(s / 38, seed + i * 7) + .12 * noise1(s / 14, seed + i * 11))
    h = Math.max(h, rampIn * rampOut * ridge)
  }
  return h
}

export const rightCliffH = s => cliffZoneH(s, RIGHT_CLIFFS, 3)
export const leftCliffH = s => cliffZoneH(s, LEFT_CLIFFS, 9)

// Build the resampled spline road (same structure as cinematics/intro/lib/road.js, with right-handed left normal)
export function buildIntroRoad(step = 1) {
  const raw = [[...ROAD_POINTS[0]]]
  for (let i = 0; i < ROAD_POINTS.length - 1; i++) {
    const p0 = ROAD_POINTS[Math.max(0, i - 1)], p1 = ROAD_POINTS[i]
    const p2 = ROAD_POINTS[i + 1], p3 = ROAD_POINTS[Math.min(ROAD_POINTS.length - 1, i + 2)]
    for (let k = 1; k <= 48; k++) raw.push(catmull(p0, p1, p2, p3, k / 48))
  }
  const cum = [0]
  for (let i = 1; i < raw.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]))
  }
  const length = cum[cum.length - 1]
  const n = Math.floor(length / step) + 1
  const xs = new Float64Array(n), zs = new Float64Array(n)
  for (let i = 0, j = 0; i < n; i++) {
    const s = i * step
    while (j < cum.length - 2 && cum[j + 1] < s) j++
    const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1)
    xs[i] = raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f
    zs[i] = raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f
  }
  const tx = new Float64Array(n), tz = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2)
    const dx = xs[b] - xs[a], dz = zs[b] - zs[a], l = Math.hypot(dx, dz) || 1
    tx[i] = dx / l; tz[i] = dz / l
  }

  const idx = s => Math.min(n - 1.0001, Math.max(0, s / step))
  const lin = (arr, s) => { const f = idx(s), i = Math.floor(f), t = f - i; return arr[i] + (arr[i + 1] - arr[i]) * t }

  function at(s) {
    const x = lin(xs, s), z = lin(zs, s)
    let hx = lin(tx, s), hz = lin(tz, s)
    const l = Math.hypot(hx, hz) || 1
    hx /= l; hz /= l
    // Left normal in right-handed (x, y up, z): up × fwd = (hz, -hx)
    const lx = hz, lz = -hx
    const heading = Math.atan2(-hz, hx) // walk.js car heading: nose = (cos h, -sin h)
    return { x, z, y: roadY(s), hx, hz, lx, lz, heading, s }
  }

  function point(s, side = 0, lift = 0) {
    const p = at(s)
    return { x: p.x + p.lx * side, y: p.y + lift, z: p.z + p.lz * side, p }
  }

  // Nearest point on spline with optional index hint (fast for terrain & per-frame queries)
  const COARSE = Math.max(1, Math.round(8 / step))
  function nearest(x, z, hint = -1) {
    let bi = 0, bd = Infinity
    const lo = hint >= 0 ? Math.max(0, hint - 120) : 0
    const hi = hint >= 0 ? Math.min(n, hint + 120) : n
    for (let i = lo; i < hi; i += COARSE) {
      const dx = xs[i] - x, dz = zs[i] - z, d = dx * dx + dz * dz
      if (d < bd) { bd = d; bi = i }
    }
    const r0 = Math.max(0, bi - COARSE), r1 = Math.min(n - 1, bi + COARSE)
    for (let i = r0; i <= r1; i++) {
      const dx = xs[i] - x, dz = zs[i] - z, d = dx * dx + dz * dz
      if (d < bd) { bd = d; bi = i }
    }
    // Sub-step linear refinement between neighbours
    let s = bi * step
    if (bi > 0 && bi < n - 1) {
      const dx = x - xs[bi], dz = z - zs[bi]
      const proj = dx * tx[bi] + dz * tz[bi]
      s = Math.max(0, Math.min(length, s + Math.max(-step, Math.min(step, proj))))
    }
    const p = at(s)
    const side = (x - p.x) * p.lx + (z - p.z) * p.lz
    return { s, side, i: bi, dist: Math.abs(side), p }
  }

  return { length, step, n, xs, zs, tx, tz, at, point, nearest }
}

// Weather & morning rose sky progression along the highway (pure function of arc length s)
// Returns { storm: 1..0, snow: 1..0, wind: 1..0.12, dawn: 0..1, fogDensity, sunAltDeg, night }
export function introAtmosphere(s) {
  const clear = smooth(MILESTONES.stormClearStartS, MILESTONES.stormClearEndS, s)
  const storm = 1 - smooth(MILESTONES.stormClearStartS, MILESTONES.stormClearEndS - 180, s)
  const snow = 1 - smooth(MILESTONES.stormClearStartS + 60, MILESTONES.stormClearEndS - 80, s)
  const wind = lerp(1, .12, smooth(MILESTONES.stormClearStartS, MILESTONES.stormClearEndS - 100, s))
  // Dawn starts blooming as the blizzard thins and peaks into a full morning rose sky
  const dawn = smooth(MILESTONES.stormClearStartS + 140, MILESTONES.stormClearEndS + 80, s)
  // Sun climbs from deep night (-16°) through rose-lavender twilight (-5°) to glowing rose dawn (+2.2°)
  const sunAltDeg = lerp(-16, 2.2, dawn)
  // Night darkness (1 = pitch dark forest blizzard, 0 = bright morning rose light)
  const night = 1 - smooth(.15, .88, dawn)
  // Visibility in forest blizzard is very tight (~12–16 units); opens to crisp winter morning on the highway!
  const onHighway = smooth(MILESTONES.rampStartS, MILESTONES.highwayStartS + 80, s)
  const blizzardFog = lerp(.058, .036, onHighway)
  const morningFog = .0024
  const fogDensity = lerp(blizzardFog, morningFog, smooth(.05, .95, clear))
  return { storm, snow, wind, dawn, sunAltDeg, night, fogDensity, clear }
}

// Complete intro world descriptor (cached per call)
export function createIntroLayout() {
  const road = buildIntroRoad(1)

  // Ground height at any world (x, z), blending smoothly between road bed, ditches, snowbanks, cliffs & forest floor
  function groundAt(x, z, nr = null) {
    const hit = nr ?? road.nearest(x, z)
    const { s, side } = hit
    const ry = roadY(s)
    const hw = roadHalfWidth(s)
    const onc = oncomingSpan(s)

    // Driving carriageway + slight crown
    if (side >= -hw && side <= hw) {
      const crown = .04 * (1 - (side / hw) ** 2)
      return ry + crown
    }
    // Oncoming motorway carriageway (left side of highway)
    if (onc.active > .05 && side >= onc.inner && side <= onc.outer) {
      const mid = (onc.inner + onc.outer) * .5, ohw = (onc.outer - onc.inner) * .5
      const crown = .04 * (1 - ((side - mid) / ohw) ** 2)
      return lerp(ry + .25, ry + crown, onc.active)
    }
    // Central median between highway carriageways: low snow ridge
    if (onc.active > .05 && side > hw && side < onc.inner) {
      const u = (side - hw) / (onc.inner - hw)
      const ridge = .38 * Math.sin(Math.PI * u) * onc.active
      return ry + ridge
    }

    // Distance past the road edge on either side
    const rightSide = side < -hw
    const edgeD = rightSide
      ? -side - hw
      : (onc.active > .05 ? Math.max(0, side - lerp(hw, onc.outer, onc.active)) : side - hw)

    // Snowbank beside road shoulder -> shallow ditch -> rising natural forest floor
    let bank = 0
    if (edgeD < 1.1) bank = lerp(0, .36, edgeD / 1.1)
    else if (edgeD < 2.8) bank = lerp(.36, -.32, (edgeD - 1.1) / 1.7)
    else if (edgeD < 5.5) bank = lerp(-.32, .12, (edgeD - 2.8) / 2.7)
    else bank = .12

    // Forest floor gentle snowdrift undulations
    const drift = (.48 * fbm2(x / 18, z / 18, 3, 5) + .22 * noise2(x / 6, z / 6, 8)) * smooth(2.5, 11, edgeD)

    // Granite cliff rise along the highway cliff zones
    const ch = rightSide ? rightCliffH(s) : leftCliffH(s)
    let cliffRise = 0
    if (ch > .05 && edgeD > 2.4) {
      // Steep faceted rock face rising from edgeD=2.8 to edgeD=6.2, then undulating plateau behind
      const faceK = smooth(2.6, 6.4, edgeD)
      const plateauNoise = (.9 * fbm2(x / 22, z / 22, 3, 19) + 1.8 * smooth(8, 55, edgeD)) * smooth(5.5, 12, edgeD)
      cliffRise = ch * faceK + plateauNoise * smooth(0, 3, ch)
    }

    return ry + bank + drift + cliffRise
  }

  // Parked BMW M5 on the right shoulder of the forest road (s = 44, side = -1.6)
  const carPt = road.point(MILESTONES.carS, -1.55)
  const carHeading = carPt.p.heading - .07 // slightly angled onto shoulder
  const car = {
    x: carPt.x,
    z: carPt.z,
    y: roadY(MILESTONES.carS),
    h: carHeading,
    s: MILESTONES.carS,
  }

  // Wake-up clearing: ~44 units deep into the thick snowy forest on the left of the road!
  const wakePt = road.point(MILESTONES.carS - 8, 44)
  const wakeY = groundAt(wakePt.x, wakePt.z)
  // Face slightly away from the road/car so the player wakes up disoriented in the dark forest,
  // looking roughly north-west into dense snow-laden spruces, with bottle & keys right at their feet!
  const toCarAngle = Math.atan2(-(car.x - wakePt.x), -(car.z - wakePt.z))
  const wakeYaw = toCarAngle + 1.15 // ~66° off from the car so they truly follow the sound by ear!
  const wakeFwdX = -Math.sin(wakeYaw), wakeFwdZ = -Math.cos(wakeYaw)
  const wakeRightX = Math.cos(wakeYaw), wakeRightZ = -Math.sin(wakeYaw)

  const wake = {
    x: wakePt.x,
    z: wakePt.z,
    y: wakeY,
    yaw: wakeYaw,
    toCarYaw: toCarAngle,
    distToCar: Math.hypot(car.x - wakePt.x, car.z - wakePt.z),
  }

  // Empty Whack Daniel's bottle & BMW car keys lying in the snow right at the player's feet!
  const bx = wake.x + wakeFwdX * 1.05 - wakeRightX * .42
  const bz = wake.z + wakeFwdZ * 1.05 - wakeRightZ * .42
  const bottle = {
    x: bx,
    z: bz,
    y: groundAt(bx, bz),
    rotY: wakeYaw + .72,
  }

  const kx = wake.x + wakeFwdX * .92 + wakeRightX * .36
  const kz = wake.z + wakeFwdZ * .92 + wakeRightZ * .36
  const keys = {
    x: kx,
    z: kz,
    y: groundAt(kx, kz),
    rotY: wakeYaw - .45,
  }

  // Roadblock behind the parked car (snowdrift + fallen pine across s = 12)
  const blockPt = road.point(MILESTONES.blockadeS, 0)
  const blockade = {
    x: blockPt.x,
    z: blockPt.z,
    y: roadY(MILESTONES.blockadeS),
    heading: blockPt.p.heading,
  }

  // Highway & roadside signs
  const rampSignPt = road.point(MILESTONES.rampSignS, -5.0)
  const hwySignPt = road.point(MILESTONES.highwaySignS, -6.2)
  const speed80Pt = road.point(160, -4.5)
  const speed100Pt = road.point(655, -5.8)
  const elkSignPt = road.point(910, -5.8)
  const signs = [
    { kind: 'highway', text: 'Borgå', dist: '70 km', route: 'E18', arrow: 'ramp', x: rampSignPt.x, z: rampSignPt.z, y: roadY(MILESTONES.rampSignS), heading: rampSignPt.p.heading },
    { kind: 'highway', text: 'Borgå', dist: '70 km', route: 'E18', arrow: 'up', x: hwySignPt.x, z: hwySignPt.z, y: roadY(MILESTONES.highwaySignS), heading: hwySignPt.p.heading },
    { kind: 'speed', value: 80, x: speed80Pt.x, z: speed80Pt.z, y: roadY(160), heading: speed80Pt.p.heading },
    { kind: 'speed', value: 100, x: speed100Pt.x, z: speed100Pt.z, y: roadY(655), heading: speed100Pt.p.heading },
    { kind: 'elk', x: elkSignPt.x, z: elkSignPt.z, y: roadY(910), heading: elkSignPt.p.heading },
  ]

  // ---------- deterministic forest, boulders, fallen logs, stumps, plough stakes ----------
  const rand = rng(202612)
  const trees = []   // { x, y, z, kind: 'spruce'|'pine'|'birch'|'sapling', h, r, rot, solid }
  const rocks = []   // { x, y, z, s, sq, rot, shade, solid }
  const logs = []    // { x, y, z, len, rad, rot }
  const stumps = []  // { x, y, z, rad, h }
  const stakes = []  // { x, y, z, side } (orange Finnish snow-plough stakes)

  // Keep a small natural clearing around wake-up spot and subtle navigable winding path gaps toward the BMW
  const nearWake = (x, z) => Math.hypot(x - wake.x, z - wake.z) < 3.4
  const nearCar = (x, z) => Math.hypot(x - car.x, z - car.z) < 6.5
  const nearSign = (x, z) => signs.some(sg => Math.hypot(x - sg.x, z - sg.z) < 5.5)

  // 1. Dense, thick Finnish forest surrounding the wake-up clearing and path to the BMW
  const FX0 = wake.x - 62, FX1 = car.x + 56
  const FZ0 = Math.min(wake.z, car.z) - 58, FZ1 = Math.max(wake.z, car.z) + 58
  for (let gx = FX0; gx <= FX1; gx += 4.3) {
    for (let gz = FZ0; gz <= FZ1; gz += 4.3) {
      const x = gx + rand.range(-1.7, 1.7)
      const z = gz + rand.range(-1.7, 1.7)
      if (nearWake(x, z) || nearCar(x, z) || nearSign(x, z)) continue
      const nr = road.nearest(x, z)
      const hw = roadHalfWidth(nr.s)
      if (nr.side > -hw - 2.6 && nr.side < hw + 2.6) continue
      const y = groundAt(x, z, nr)
      const roll = rand()
      let kind = 'spruce', h = rand.range(9.5, 16.5), r = rand.range(2.2, 3.4)
      if (roll < .16) { kind = 'pine'; h = rand.range(12, 18.5); r = rand.range(2.4, 3.5) }
      else if (roll < .25) { kind = 'birch'; h = rand.range(8.5, 13.5); r = rand.range(1.7, 2.5) }
      else if (roll < .40) { kind = 'sapling'; h = rand.range(2.4, 5.2); r = rand.range(1.0, 1.8) }
      trees.push({ x, y, z, kind, h, r, rot: rand() * Math.PI * 2, solid: kind !== 'sapling', trunkR: kind === 'sapling' ? 0 : .42 })
    }
  }

  // Forest floor details around wake-up & walk zone: granite boulders, fallen snow logs, stumps
  for (let i = 0; i < 65; i++) {
    const x = rand.range(FX0 + 8, FX1 - 8)
    const z = rand.range(FZ0 + 8, FZ1 - 8)
    if (nearWake(x, z) || nearCar(x, z)) continue
    const nr = road.nearest(x, z)
    if (Math.abs(nr.side) < roadHalfWidth(nr.s) + 3.2) continue
    const y = groundAt(x, z, nr)
    const s = rand.range(.65, 1.95)
    rocks.push({ x, y, z, s, sq: rand.range(.48, .78), rot: rand() * 6.28, shade: Math.floor(rand() * 4), solid: s > 1.0 })
  }
  for (let i = 0; i < 24; i++) {
    const x = rand.range(wake.x - 36, car.x + 24)
    const z = rand.range(Math.min(wake.z, car.z) - 34, Math.max(wake.z, car.z) + 34)
    if (Math.hypot(x - wake.x, z - wake.z) < 4.5 || nearCar(x, z)) continue
    const nr = road.nearest(x, z)
    if (Math.abs(nr.side) < roadHalfWidth(nr.s) + 4) continue
    logs.push({ x, y: groundAt(x, z, nr), z, len: rand.range(3.2, 6.5), rad: rand.range(.18, .32), rot: rand() * Math.PI })
  }
  for (let i = 0; i < 20; i++) {
    const x = rand.range(wake.x - 34, car.x + 22)
    const z = rand.range(Math.min(wake.z, car.z) - 32, Math.max(wake.z, car.z) + 32)
    if (nearWake(x, z) || nearCar(x, z)) continue
    const nr = road.nearest(x, z)
    if (Math.abs(nr.side) < roadHalfWidth(nr.s) + 3.5) continue
    stumps.push({ x, y: groundAt(x, z, nr), z, rad: rand.range(.22, .38), h: rand.range(.38, .72) })
  }

  // 2. Thick forest lining the entire forest road, ramp, and highway (including cliff plateaus!)
  for (let s = 15; s < road.length - 15; s += 5.2) {
    const p = road.at(s)
    const hw = roadHalfWidth(s)
    const onc = oncomingSpan(s)
    const onHighway = s >= MILESTONES.highwayStartS - 30

    for (const dir of [-1, 1]) {
      const baseOff = dir < 0 ? hw : lerp(hw, onc.outer, onc.active)
      const cliffH = dir < 0 ? rightCliffH(s) : leftCliffH(s)
      // On cliff stretches, trees start back on the upper granite plateau (edgeD >= 8.5);
      // otherwise thick forest marches right up to the snowy ditch (edgeD >= 3.2)!
      const startD = cliffH > 1.2 ? 9.2 : (onHighway ? 4.2 : 3.4)
      const rows = onHighway ? 5 : 4
      for (let row = 0; row < rows; row++) {
        const edgeD = startD + row * rand.range(4.8, 7.6) + rand.range(-.8, 1.8)
        const side = dir * (baseOff + edgeD)
        const jS = s + rand.range(-2.2, 2.2)
        const pt = road.point(Math.max(0, Math.min(road.length, jS)), side)
        // Avoid duplicating inside the already-dense wake-up forest box
        if (pt.x > FX0 && pt.x < FX1 && pt.z > FZ0 && pt.z < FZ1) continue
        if (nearSign(pt.x, pt.z)) continue
        const y = groundAt(pt.x, pt.z)
        const roll = rand()
        // Pines love the cliff lips, spruces form the dense wall behind
        const onCliffLip = cliffH > 2 && row === 0
        let kind = 'spruce', h = rand.range(11, 19), r = rand.range(2.4, 3.6)
        if (onCliffLip && roll < .48) { kind = 'pine'; h = rand.range(13, 20); r = rand.range(2.6, 3.8) }
        else if (roll < .2) { kind = 'pine'; h = rand.range(12, 19); r = rand.range(2.5, 3.6) }
        else if (!onHighway && roll < .3) { kind = 'birch'; h = rand.range(9, 14); r = rand.range(1.8, 2.6) }
        trees.push({ x: pt.x, y, z: pt.z, kind, h, r, rot: rand() * Math.PI * 2, solid: row === 0 && !onHighway, trunkR: .42 })
      }
      // Occasional roadside granite boulders along forest road & open highway verges
      if (cliffH < 1 && rand() < .24) {
        const bSide = dir * (baseOff + rand.range(4.2, 9.5))
        const bp = road.point(s + rand.range(-2, 2), bSide)
        if (!nearSign(bp.x, bp.z) && !(bp.x > FX0 && bp.x < FX1 && bp.z > FZ0 && bp.z < FZ1)) {
          rocks.push({ x: bp.x, y: groundAt(bp.x, bp.z), z: bp.z, s: rand.range(.9, 2.3), sq: rand.range(.45, .75), rot: rand() * 6.28, shade: Math.floor(rand() * 4), solid: false })
        }
      }
    }
    // Unused local guard: keep `p` referenced cleanly
    void p
  }

  // 3. Finnish orange snow-plough stakes (aurauskeppi) lining the snowy forest road & ramp
  for (let s = 24; s < MILESTONES.highwayStartS + 20; s += 22) {
    const hw = roadHalfWidth(s)
    for (const dir of [-1, 1]) {
      // Skip right behind/beside the parked car so stakes don't clip the M5
      if (dir < 0 && Math.abs(s - MILESTONES.carS) < 10) continue
      const pt = road.point(s, dir * (hw + .7))
      stakes.push({ x: pt.x, y: roadY(s) + .12, z: pt.z, side: dir })
    }
  }
  // Sparse highway delineator stakes along the motorway outer right edge
  for (let s = MILESTONES.highwayStartS + 40; s < road.length - 40; s += 42) {
    const hw = roadHalfWidth(s)
    const pt = road.point(s, -(hw + .95))
    stakes.push({ x: pt.x, y: roadY(s) + .14, z: pt.z, side: -1 })
  }

  // ---------- collision solids for walk.js solidGrid ----------
  const solidList = []
  // Solid tree trunks & boulders in the walkable forest area
  for (const t of trees) if (t.solid && t.trunkR > 0) solidList.push({ x: t.x, z: t.z, r: t.trunkR })
  for (const rk of rocks) if (rk.solid) solidList.push({ x: rk.x, z: rk.z, r: rk.s * .72 })

  // Roadblock barrier behind the parked BMW at s = 12 so the player drives forward
  solidList.push({ x: blockade.x, z: blockade.z, w: 1.8, d: 10.5, a: blockade.heading })

  // Smooth boundary guide walls along the road/ramp/highway shoulders so the M5 never gets lost off-world
  // (Leaving the wake-up forest open on the left side of s = 18..90 so the walker can walk freely from forest onto road!)
  const SEG_STEP = 14
  for (let s = 16; s < road.length - 20; s += SEG_STEP) {
    const p = road.at(s + SEG_STEP * .5)
    const hw = roadHalfWidth(s)
    const a = p.heading // box w along heading (+x local -> cos a, -sin a), wait: walk.js uses (cos a, sin a) for local x
    // Check walk.js solidGrid box orientation:
    // walk.js line 140: c = Math.cos(a), s = Math.sin(a)
    // Let's align oriented boxes with three.js Y rotation `a = Math.atan2(p.lx, p.lz)`?
    // Even simpler: in walk.js, box turned `a` has local +x = (cos a, -sin a), local +z = (sin a, cos a).
    // That matches car heading `p.heading` where nose is (cos h, -sin h)!
    const onHwy = s >= MILESTONES.rampStartS
    const rightOff = onHwy ? hw + 1.75 : hw + 2.9
    const rightWall = road.point(s + SEG_STEP * .5, -rightOff)
    solidList.push({ x: rightWall.x, z: rightWall.z, w: SEG_STEP + 1.5, d: 1.4, a })

    // Left boundary: keep open between s = 16 and s = 105 so player walks freely out of the forest to the BMW!
    if (s >= 105) {
      const leftOff = s >= MILESTONES.highwayStartS - 20 ? hw + 1.65 : hw + 2.9
      const leftWall = road.point(s + SEG_STEP * .5, leftOff)
      solidList.push({ x: leftWall.x, z: leftWall.z, w: SEG_STEP + 1.5, d: 1.4, a })
    }
  }

  // Outer perimeter fence around the wake-up forest so walker cannot wander off the terrain grid
  const perimPts = [
    { x: FX0 + 4, z: (FZ0 + FZ1) * .5, w: 2, d: FZ1 - FZ0, a: 0 },
    { x: (FX0 + FX1) * .5, z: FZ0 + 4, w: FX1 - FX0, d: 2, a: 0 },
    { x: (FX0 + FX1) * .5, z: FZ1 - 4, w: FX1 - FX0, d: 2, a: 0 },
  ]
  for (const b of perimPts) solidList.push(b)

  const solids = solidGrid(solidList, 16)

  // walk.js-compatible surface object (tracks last nearest index for O(1) lookups!)
  let hint = -1
  const surface = {
    ground: (x, z) => groundAt(x, z),
    at(x, z, _top = Infinity, contact = null) {
      const nr = road.nearest(x, z, hint)
      hint = nr.i
      const hw = roadHalfWidth(nr.s)
      const onc = oncomingSpan(nr.s)
      const onDrive = nr.side >= -hw - .4 && nr.side <= hw + .4
      const onOther = onc.active > .1 && nr.side >= onc.inner - .3 && nr.side <= onc.outer + .3
      if (contact) {
        if (onDrive || onOther) contact.surface = nr.s < MILESTONES.rampStartS ? 'gravel' : 'asphalt'
        else contact.surface = 'ground'
      }
      return groundAt(x, z, nr)
    },
    deck: () => false,
  }

  const bounds = { x0: FX0 - 20, x1: 2580, z0: Math.min(FZ0, -140), z1: Math.max(FZ1, 220) }

  return {
    road,
    groundAt,
    roadY,
    roadHalfWidth,
    oncomingSpan,
    rightCliffH,
    leftCliffH,
    wake,
    bottle,
    keys,
    car,
    blockade,
    signs,
    trees,
    rocks,
    logs,
    stumps,
    stakes,
    solids,
    surface,
    bounds,
    forestBox: { x0: FX0, x1: FX1, z0: FZ0, z1: FZ1 },
  }
}
