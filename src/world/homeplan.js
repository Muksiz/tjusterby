// Pure simulation and floorplan for the detailed player house & fenced backyard scene (1 unit = 1 metre).
// Holds exact room/yard dimensions, collision solids, walkable heights, interactive furniture (multi-person
// backyard porch swing, sunlit indoor hammock, sauna stove löyly, front exit gate), and the dog’s yard and indoor routines.
// No DOM, no three.js — directly unit-testable.
import { createLegs, legsStep, legsFloor, legsPace } from './legs.js'
import { solidGrid } from './walk.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// House & yard metric layout (1 unit = 1 metre)
// +Z faces front (Tjusterbyvägen), -Z faces fenced backyard, +X is right (separate open garage), -X is left (skylights)
export const HOME_LAYOUT = {
  house: { x0: -4.8, x1: 4.8, z0: -5.8, z1: 5.8, floorY: 0.22, kneeY: 1.45, ridgeY: 7.25 },
  frontDeck: { x0: -4.8, x1: 4.8, z0: 5.8, z1: 7.6, y: 0.22 },
  backDeck: { x0: -4.8, x1: 4.8, z0: -8.2, z1: -5.8, y: 0.22 },
  fence: { x0: -13.0, x1: 13.0, z0: -17.0, z1: 9.6, gateX0: -2.6, gateX1: -0.4, driveX0: 5.4 },
  garage: { x0: 6.4, x1: 12.0, z0: -1.2, z1: 6.0, h: 3.1, rise: 1.3 },
  greenhouse: { x0: -11.4, x1: -6.6, z0: -15.2, z1: -11.4, doorZ0: -13.9, doorZ1: -12.5 },
  swing: { x: 6.4, z: -12.8, ry: -0.35, pivotY: 2.38, chainL: 1.66, seatY: 0.56, width: 2.25 },
  hammock: { x: -0.35, z: 0.55, ry: 0.42, pivotY: 2.05, seatY: 0.72 },
  bed: { x: 2.6, z: -4.5, w: 1.95, d: 2.15 },
  painting: { x: 2.42, y: 2.13, z: -5.66, w: 1.66, h: 1.1 },
  sauna: { x0: -4.65, x1: -1.35, z0: -5.65, z1: -3.6, kiuas: { x: -4.05, z: -3.98 } },
  bathroom: { x0: -4.65, x1: -1.35, z0: -3.6, z1: -1.55 },
  beds: [
    { x: -2.0, z: -12.4, w: 2.6, d: 1.15 },
    { x: -2.0, z: -14.6, w: 2.6, d: 1.15 },
    { x: 1.8, z: -14.2, w: 2.2, d: 1.15 },
  ],
  trees: [
    { x: -9.8, z: -7.8, r: 0.35, s: 1.05 },
    { x: 10.2, z: -7.6, r: 0.35, s: 0.95 },
  ],
  flagpole: { x: 9.8, z: -14.2, h: 9.5 },
  dogBed: { x: 2.25, z: -2.35, h: .15 },
  bowl: { x: 1.83, z: -1.14 },
  exitZ: 10.6,
}

export const HOME_BOUNDS = { x0: -12.5, x1: 12.5, z0: -16.5, z1: 11.4 }

// Spawn just inside the front door looking across the sunlit living room, hammock, bed & Supra painting, and backyard
export const HOME_SPAWN = { x: -1.5, z: 4.35, y: 0.22, yaw: -0.18, pitch: -0.05 }

// First-person walker metrics in 1:1 metre scale
export const HOME_WALKER = { eye: 1.62, r: 0.26, speed: 3.4, run: 5.8 }

// Interactive hotspots inside the house & backyard
export const HOME_INTERACTABLES = [
  { id: 'swing', x: HOME_LAYOUT.swing.x, z: HOME_LAYOUT.swing.z, r: 2.4, label: 'Gunga i trädgårdsgungan' },
  { id: 'hammock', x: HOME_LAYOUT.hammock.x, z: HOME_LAYOUT.hammock.z, r: 1.85, label: 'Vila i hängmattan' },
  { id: 'sauna', x: HOME_LAYOUT.sauna.kiuas.x + 0.55, z: HOME_LAYOUT.sauna.kiuas.z - 0.1, r: 1.75, label: 'Kasta bad på bastuaggregatet' },
  { id: 'exit', x: -1.5, z: HOME_LAYOUT.fence.z1 + 0.35, r: 2.1, label: 'Gå ut till Tjusterby' },
]

// Floor / deck / ground height at (x, z) in metres (smooth step onto front & back decks and inside house)
export function homeFloorAt(x, z) {
  const { house, frontDeck, backDeck, garage } = HOME_LAYOUT
  if (x >= house.x0 - 0.05 && x <= house.x1 + 0.05 && z >= backDeck.z0 && z <= frontDeck.z1) return house.floorY
  // Smooth front steps (z = 7.6..8.3)
  if (x >= -2.9 && x <= 0.1 && z > frontDeck.z1 && z <= frontDeck.z1 + 0.7) {
    return house.floorY * (1 - (z - frontDeck.z1) / 0.7)
  }
  // Smooth back patio steps (z = -8.9..-8.2)
  if (x >= -1.8 && x <= 1.8 && z < backDeck.z0 && z >= backDeck.z0 - 0.7) {
    return house.floorY * (1 - (backDeck.z0 - z) / 0.7)
  }
  // Garage concrete slab
  if (x >= garage.x0 && x <= garage.x1 && z >= garage.z0 && z <= garage.z1) return 0.06
  return 0
}

// Solid collision boxes & circles for walk.js solidGrid: walls (leaving every doorway/gate open),
// major furniture, greenhouse walls (with open doorway), open garage walls (no front gate!), fence, and garden beds.
export function buildHomeSolids() {
  const { house, fence, garage, greenhouse, swing, bed, sauna, bathroom, beds, trees } = HOME_LAYOUT
  const list = []
  const rect = (x0, x1, z0, z1) => {
    const w = x1 - x0, d = z1 - z0
    if (w > 0.02 && d > 0.02) list.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w, d, a: 0 })
  }
  const t = 0.24 // exterior wall thickness

  // --- House exterior walls (with wide open front door x∈[-2.25,-0.75] and back double doors x∈[-1.15,1.15]) ---
  rect(house.x0, house.x0 + t, house.z0, house.z1) // left knee wall
  rect(house.x1 - t, house.x1, house.z0, house.z1) // right knee wall
  rect(house.x0, -2.25, house.z1 - t, house.z1) // front left
  rect(-0.75, house.x1, house.z1 - t, house.z1) // front right
  rect(house.x0, -1.15, house.z0, house.z0 + t) // back left
  rect(1.15, house.x1, house.z0, house.z0 + t) // back right

  // --- Bathroom & sauna interior partitions (open doorway into bathroom z∈[-2.75,-1.75], open sauna door x∈[-2.45,-1.45]) ---
  rect(bathroom.x1 - 0.14, bathroom.x1, sauna.z0, -2.75) // east wall (sauna + south part of bathroom)
  rect(bathroom.x1 - 0.14, bathroom.x1, -1.75, bathroom.z1) // east wall north of bathroom door
  rect(bathroom.x0, bathroom.x1, bathroom.z1 - 0.14, bathroom.z1) // north bathroom wall (behind fridge)
  rect(sauna.x0, -2.45, sauna.z1 - 0.12, sauna.z1) // glass wall between bathroom & sauna (door open at [-2.45, -1.45])

  // --- Major interior furniture ---
  // Kitchen counter run & retro fridge (left side)
  rect(-4.65, -3.55, -.4, 2.85)
  rect(-4.65, -3.35, -1.5, -.42) // the fridge stands out from the slope
  rect(-4.65, -3.95, 3.15, 4.4) // bookcase
  // Dining table (kept compact so you can walk all around it)
  rect(-2.55, -1.65, 0.8, 2.15)
  // Living room sofa, coffee table, TV console & wood stove
  rect(0.95, 1.85, 2.15, 4.45) // sofa
  rect(2.35, 3.05, 2.6, 3.85) // coffee table
  rect(3.72, 4.65, 1.9, 5.0) // TV console and records
  list.push({ x: 3.9, z: 0.35, r: 0.55 }) // wood stove
  // Wide comfy king bed & nightstands
  rect(bed.x - bed.w / 2, bed.x + bed.w / 2, bed.z - bed.d / 2, bed.z + bed.d / 2)
  rect(bed.x - bed.w / 2 - 0.4, bed.x - bed.w / 2, -5.55, -5.0)
  rect(bed.x + bed.w / 2, bed.x + bed.w / 2 + 0.55, -5.55, -4.9)
  // Bathroom fixtures & sauna benches/kiuas
  rect(-4.05, -3.05, -2.2, -1.65) // vanity
  rect(-2.55, -1.85, -2.2, -1.65) // toilet
  rect(sauna.x0, sauna.x1 - 0.14, -5.55, -4.55) // sauna benches
  list.push({ x: sauna.kiuas.x, z: sauna.kiuas.z, r: 0.42 }) // kiuas stove

  // --- Separate always-open garage (back, left, right walls — front z=6.0 is 100% open!) ---
  rect(garage.x0, garage.x1, garage.z0, garage.z0 + 0.25) // back wall
  rect(garage.x0, garage.x0 + 0.25, garage.z0, garage.z1) // left wall
  rect(garage.x1 - 0.25, garage.x1, garage.z0, garage.z1) // right wall
  rect(garage.x0 + 0.35, garage.x1 - 0.35, garage.z0 + 0.25, garage.z0 + 1.1) // workbench

  // --- Walk-in greenhouse (open doorway on +X wall at z∈[-13.9, -12.5]) ---
  rect(greenhouse.x0, greenhouse.x1, greenhouse.z0, greenhouse.z0 + 0.18) // back
  rect(greenhouse.x0, greenhouse.x1, greenhouse.z1 - 0.18, greenhouse.z1) // front
  rect(greenhouse.x0, greenhouse.x0 + 0.18, greenhouse.z0, greenhouse.z1) // left
  rect(greenhouse.x1 - 0.18, greenhouse.x1, greenhouse.z0, greenhouse.doorZ0) // right-back
  rect(greenhouse.x1 - 0.18, greenhouse.x1, greenhouse.doorZ1, greenhouse.z1) // right-front
  // Greenhouse side potting benches (wide central aisle remains walkable)
  rect(greenhouse.x0 + 0.22, greenhouse.x1 - 0.45, greenhouse.z0 + 0.2, greenhouse.z0 + 0.95)
  rect(greenhouse.x0 + 0.22, greenhouse.x1 - 0.45, greenhouse.z1 - 0.95, greenhouse.z1 - 0.2)

  // --- Perimeter wooden fence (with open front gate x∈[-2.6,-0.4] and open garage drive x>5.4) ---
  rect(fence.x0, fence.x1, fence.z0 - 0.2, fence.z0 + 0.2) // back fence
  rect(fence.x0 - 0.2, fence.x0 + 0.2, fence.z0, fence.z1) // left fence
  rect(fence.x1 - 0.2, fence.x1 + 0.2, fence.z0, garage.z0) // right fence up to garage
  rect(fence.x0, fence.gateX0, fence.z1 - 0.2, fence.z1 + 0.2) // front left
  rect(fence.gateX1, fence.driveX0, fence.z1 - 0.2, fence.z1 + 0.2) // front middle

  // --- Backyard swing A-frame end posts (leave the front seat approach open for sitting!) ---
  const sc = Math.cos(swing.ry), ss = Math.sin(swing.ry)
  for (const sx of [-1.45, 1.45]) {
    list.push({ x: swing.x + sx * sc, z: swing.z - sx * ss, r: 0.42 })
  }

  // --- Raised vegetable garden beds, apple tree trunks & flagpole base ---
  for (const b of beds) rect(b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2)
  for (const tr of trees) list.push({ x: tr.x, z: tr.z, r: tr.r })
  list.push({ x: HOME_LAYOUT.flagpole.x, z: HOME_LAYOUT.flagpole.z, r: 0.32 })

  return list
}

export function createHomeEnv() {
  return {
    solids: solidGrid(buildHomeSolids(), 6),
    bounds: HOME_BOUNDS,
    floorAt: homeFloorAt,
  }
}

// Find the closest available interactable within reach of (x, z)
export function nearestHomeInteractable(x, z) {
  let best = null, bestD = Infinity
  for (const it of HOME_INTERACTABLES) {
    const d = Math.hypot(x - it.x, z - it.z)
    if (d <= it.r && d < bestD) { best = it; bestD = d }
  }
  return best
}

// Step first-person walking inside the house & backyard (1:1 metre scale)
const _push = { x: 0, z: 0 }
// (me.lift: how far the eyes are off their standing height, jumping or crouched: legs.js)
export function stepHomeWalk(me, input, dt, env) {
  const legs = me.legs ??= createLegs(), y0 = me.y
  const spd = (input.run ? HOME_WALKER.run : HOME_WALKER.speed) * legsPace(legs)
  const f = input.f || 0, s = input.s || 0
  const len = Math.hypot(f, s)
  if (len > 1e-4) {
    const nf = f / len, ns = s / len
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw)
    const vx = (-sin * nf + cos * ns) * spd
    const vz = (-cos * nf - sin * ns) * spd
    const nx = clamp(me.x + vx * dt, env.bounds.x0 + HOME_WALKER.r, env.bounds.x1 - HOME_WALKER.r)
    const nz = clamp(me.z + vz * dt, env.bounds.z0 + HOME_WALKER.r, env.bounds.z1 - HOME_WALKER.r)
    env.solids.push(nx, nz, HOME_WALKER.r, _push)
    me.x = clamp(_push.x, env.bounds.x0 + HOME_WALKER.r, env.bounds.x1 - HOME_WALKER.r)
    me.z = clamp(_push.z, env.bounds.z0 + HOME_WALKER.r, env.bounds.z1 - HOME_WALKER.r)
  }
  const targetY = env.floorAt(me.x, me.z)
  if (legs.up) { me.y = targetY; legsFloor(legs, me.y - y0) } else me.y += (targetY - me.y) * Math.min(1, dt * 18)
  me.lift = legsStep(legs, input, dt)
  return me.z >= HOME_LAYOUT.exitZ
}

// ---------- Interactive multi-person backyard porch swing physics ----------
export function createSwingState() {
  return { angle: 0, vel: 0, seated: false, pumpCD: 0 }
}

// Damped pendulum with natural pumping from forward/back/space input while seated, or soft breeze while empty
export function stepSwing(sw, input, dt, clock = 0) {
  const gOverL = 9.81 / HOME_LAYOUT.swing.chainL // natural pendulum frequency^2
  if (sw.seated) {
    let torque = -gOverL * Math.sin(sw.angle) - 0.55 * sw.vel
    const pump = (input.f || 0) + (input.pump ? (sw.vel >= 0 ? 1 : -1) : 0)
    if (Math.abs(pump) > 0.05) {
      // Push naturally in the direction of input / swing rhythm
      torque += clamp(pump, -1, 1) * 3.8 * Math.cos(sw.angle)
    }
    sw.vel += torque * dt
    sw.angle = clamp(sw.angle + sw.vel * dt, -0.68, 0.68)
    if (Math.abs(sw.angle) >= 0.679) sw.vel *= -0.2
  } else {
    // Gentle breeze sway when unoccupied, settling smoothly from any prior swinging
    const target = Math.sin(clock * 1.4) * 0.045
    const torque = -gOverL * Math.sin(sw.angle - target) - 1.35 * sw.vel
    sw.vel += torque * dt
    sw.angle += sw.vel * dt
  }
  // Compute world eye position & seat position on the swinging bench
  const { x, z, ry, pivotY, chainL } = HOME_LAYOUT.swing
  const seatR = chainL - 0.08
  // Local swing displacement along bench's forward (+Z) and vertical (-Y)
  const lz = Math.sin(sw.angle) * seatR
  const ly = pivotY - Math.cos(sw.angle) * seatR
  const c = Math.cos(ry), s = Math.sin(ry)
  // Eye height ~0.82 m above the seat cushion, angled gently with the swing
  const eyeR = seatR - 0.82
  const ez = Math.sin(sw.angle) * eyeR
  const ey = pivotY - Math.cos(sw.angle) * eyeR
  return {
    angle: sw.angle,
    seat: { x: x + lz * s, y: ly, z: z + lz * c },
    eye: { x: x + ez * s, y: ey, z: z + ez * c },
  }
}

// ---------- Interactive indoor hammock (hängmatta) gentle sway ----------
export function createHammockState() {
  return { angle: 0, vel: 0, seated: false }
}

export function stepHammock(hm, input, dt, clock = 0) {
  const drive = hm.seated ? clamp((input.s || 0) + (input.f || 0) * 0.5, -1, 1) * 1.6 : 0
  const target = hm.seated ? 0 : Math.sin(clock * 1.1) * 0.03
  const accel = -4.5 * (hm.angle - target) - 1.2 * hm.vel + drive
  hm.vel += accel * dt
  hm.angle = clamp(hm.angle + hm.vel * dt, -0.26, 0.26)
  const { x, z, ry, seatY } = HOME_LAYOUT.hammock
  const sway = Math.sin(hm.angle) * 0.45
  return {
    angle: hm.angle,
    eye: { x: x + sway * Math.cos(ry), y: seatY + 0.42, z: z - sway * Math.sin(ry) },
  }
}

// ---------- Autonomous dog walks and indoor visits ----------
export const DOG_ZONE = { x0: -11.8, x1: 11.8, z0: -16.1, z1: -7.9 }

export function createDogState() {
  return {
    x: 1.5, z: -10.2, y: 0,
    yaw: 0.6,
    tx: -3.2, tz: -10.6,
    mode: 'trot',
    nextVisit: 16, destination: 'drink', route: null, stop: 0,
    rest: 0, lap: 0,
    timer: 3.5,
    phase: 0,
    tailPhase: 0,
    headPitch: 0,
    headYaw: 0,
    speed: 1.8,
  }
}

function pickDogTarget(solids, rnd) {
  for (let i = 0; i < 16; i++) {
    const x = DOG_ZONE.x0 + rnd() * (DOG_ZONE.x1 - DOG_ZONE.x0)
    const z = DOG_ZONE.z0 + rnd() * (DOG_ZONE.z1 - DOG_ZONE.z0)
    // Stay outside greenhouse interior & off the back patio steps
    const gh = HOME_LAYOUT.greenhouse
    if (x > gh.x0 - 0.5 && x < gh.x1 + 0.5 && z > gh.z0 - 0.5 && z < gh.z1 + 0.5) continue
    if (!solids || !solids.hit(x, z, 0.55)) return [x, z]
  }
  return [1.2, -10.4]
}

// Approach on the open strip below the beds. Wait until the dog can reach it
// without crossing a planter, then follow the middle of the steps and doorway.
const { dogBed, bowl } = HOME_LAYOUT
const patio = { x: 0, z: -9.65 }
const routes = {
  sleep: [patio, { x: 0, z: dogBed.z }, dogBed],
  drink: [patio, { x: 0, z: bowl.z }, { x: bowl.x - .52, z: bowl.z }],
}

function clearApproach(dog, solids) {
  if (!solids) return true
  const dx = patio.x - dog.x, dz = patio.z - dog.z
  const n = Math.ceil(Math.hypot(dx, dz) / .16)
  for (let i = 1; i <= n; i++) {
    if (solids.hit(dog.x + dx * i / n, dog.z + dz * i / n, .34)) return false
  }
  return true
}

function visit(dog, dt, rnd) {
  const waiting = dog.mode === 'sleep' || dog.mode === 'drink'
  if (waiting && dog.timer <= 0) {
    dog.mode = 'out'
    dog.stop--
  }
  const sleeping = dog.mode === 'sleep', drinking = dog.mode === 'drink'
  dog.rest = clamp(dog.rest + (sleeping ? dt : -dt) * 2, 0, 1)
  dog.lap = clamp(dog.lap + (drinking ? dt : -dt) * 3, 0, 1)
  const target = dog.route[dog.stop]
  const dx = target.x - dog.x, dz = target.z - dog.z, dist = Math.hypot(dx, dz)
  const walking = !waiting && dog.rest === 0 && dog.lap === 0 && dist > .001
  const desired = walking ? Math.atan2(dx, dz) : waiting ? Math.PI / 2 : dog.yaw
  const turn = Math.atan2(Math.sin(desired - dog.yaw), Math.cos(desired - dog.yaw))
  dog.yaw += clamp(turn, -dt * 6, dt * 6)
  dog.headYaw *= Math.max(0, 1 - dt * 6)
  dog.headPitch = dog.lap * (.99 + .09 * Math.sin(dog.timer * 11)) + dog.rest * .42
  dog.speed = walking && Math.abs(turn) < .55 ? 1.65 : 0
  if (walking) {
    const step = Math.min(dog.speed * dt, dist)
    dog.x += dx * step / dist
    dog.z += dz * step / dist
    dog.phase += step * 6.4
  } else if (!waiting && dist <= .001) {
    if (dog.mode === 'out') {
      if (--dog.stop < 0) {
        dog.route = null
        dog.nextVisit = 22 + rnd() * 24
        dog.destination = dog.destination === 'drink' ? 'sleep' : 'drink'
        dog.mode = 'glance'
        dog.timer = 1
      }
    } else if (dog.stop === dog.route.length - 1) {
      dog.mode = dog.destination
      dog.timer = visitDuration(dog.mode, rnd)
    } else dog.stop++
  }
  const onBed = clamp((dog.x - dogBed.x + .68) / .4, 0, 1)
  dog.y = homeFloorAt(dog.x, dog.z) + dogBed.h * onBed + .018 * dog.speed * Math.abs(Math.sin(dog.phase))
  return dog
}

function visitDuration(mode, rnd) {
  return mode === 'sleep' ? 12 + rnd() * 9 : 4 + rnd() * 2
}

const _dogPush = { x: 0, z: 0 }
export function stepDog(dog, dt, solids, playerPos = null, rnd = Math.random, night = 0) {
  // A time preset can skip dusk entirely. Start in bed even on the first frame
  // of a night visit, and leave by the normal route after sunrise.
  if (night >= .5) {
    dog.x = dogBed.x
    dog.z = dogBed.z
    dog.mode = dog.destination = 'sleep'
    dog.route = routes.sleep
    dog.stop = routes.sleep.length - 1
    dog.timer = .5
    dog.yaw = Math.PI / 2
    dog.rest = 1
    dog.lap = 0
    dog.headYaw = 0
    return visit(dog, dt, rnd)
  }
  // During a gradual sunset, leave time to walk inside before dark.
  if (night > .05) {
    if (dog.mode === 'sleep') dog.timer = 1
    if (!dog.route && dog.nextVisit > 1) {
      dog.destination = 'sleep'
      dog.nextVisit = 0
    }
  }
  dog.timer -= dt
  dog.tailPhase += dt * (dog.mode === 'run' || dog.mode === 'glance' ? 18 : 11)

  if (!dog.route && (dog.nextVisit -= dt) <= 0) {
    if (clearApproach(dog, solids)) {
      dog.mode = 'in'
      dog.route = routes[dog.destination]
      dog.stop = 0
    } else dog.nextVisit = 1
  }
  if (dog.route) return visit(dog, dt, rnd)

  if (dog.mode === 'sniff' || dog.mode === 'glance') {
    dog.speed += (0 - dog.speed) * Math.min(1, dt * 8)
    dog.headPitch += ((dog.mode === 'sniff' ? 0.52 : -0.18) - dog.headPitch) * Math.min(1, dt * 6)
    if (dog.mode === 'glance' && playerPos) {
      const want = Math.atan2(playerPos.x - dog.x, playerPos.z - dog.z)
      let da = want - dog.yaw
      while (da > Math.PI) da -= Math.PI * 2
      while (da < -Math.PI) da += Math.PI * 2
      dog.headYaw = clamp(da, -0.7, 0.7)
    } else {
      dog.headYaw *= Math.max(0, 1 - dt * 5)
    }
    if (dog.timer <= 0) {
      const [tx, tz] = pickDogTarget(solids, rnd)
      dog.tx = tx; dog.tz = tz
      dog.mode = rnd() < 0.38 ? 'run' : 'trot'
      dog.timer = 2.5 + rnd() * 4.5
    }
    dog.y = homeFloorAt(dog.x, dog.z)
    return dog
  }

  // Moving: trot or joyful sprint (zoomies!)
  const dx = dog.tx - dog.x, dz = dog.tz - dog.z, dist = Math.hypot(dx, dz)
  if (dist < 0.55 || dog.timer <= 0) {
    const nearPlayer = playerPos && Math.hypot(playerPos.x - dog.x, playerPos.z - dog.z) < 5.5
    if (nearPlayer && rnd() < 0.45) {
      dog.mode = 'glance'
      dog.timer = 1.0 + rnd() * 1.4
    } else if (rnd() < 0.42) {
      dog.mode = 'sniff'
      dog.timer = 0.8 + rnd() * 1.8
    } else {
      const [tx, tz] = pickDogTarget(solids, rnd)
      dog.tx = tx; dog.tz = tz
      dog.mode = rnd() < 0.42 ? 'run' : 'trot'
      dog.timer = 2.2 + rnd() * 4.5
    }
    return dog
  }

  const targetSpeed = dog.mode === 'run' ? 4.2 : 1.95
  dog.speed += (targetSpeed - dog.speed) * Math.min(1, dt * 5)
  const wantYaw = Math.atan2(dx, dz)
  let da = wantYaw - dog.yaw
  while (da > Math.PI) da -= Math.PI * 2
  while (da < -Math.PI) da += Math.PI * 2
  dog.yaw += da * Math.min(1, dt * (dog.mode === 'run' ? 7.5 : 5.5))
  dog.headPitch += (-0.04 - dog.headPitch) * Math.min(1, dt * 6)
  dog.headYaw += (clamp(da * 0.5, -0.45, 0.45) - dog.headYaw) * Math.min(1, dt * 6)

  const step = Math.min(dist, dog.speed * dt)
  let nx = clamp(dog.x + Math.sin(dog.yaw) * step, DOG_ZONE.x0, DOG_ZONE.x1)
  let nz = clamp(dog.z + Math.cos(dog.yaw) * step, DOG_ZONE.z0, DOG_ZONE.z1)
  if (solids) {
    const hit = solids.push(nx, nz, 0.36, _dogPush)
    nx = clamp(_dogPush.x, DOG_ZONE.x0, DOG_ZONE.x1)
    nz = clamp(_dogPush.z, DOG_ZONE.z0, DOG_ZONE.z1)
    if (hit > 0) {
      // Pick a fresh aimless waypoint when bumping an obstacle
      const [tx, tz] = pickDogTarget(solids, rnd)
      dog.tx = tx; dog.tz = tz
    }
  }
  dog.x = nx; dog.z = nz
  dog.phase += dt * dog.speed * (dog.mode === 'run' ? 4.4 : 5.2)
  dog.y = homeFloorAt(dog.x, dog.z) + Math.abs(Math.sin(dog.phase)) * (dog.mode === 'run' ? 0.14 : 0.05)
  return dog
}
