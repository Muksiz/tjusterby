// Spatial acoustics and listener state for Sköldvik's refinery (first level, Välkommen till familjen).
// Pure math with no DOM, three.js or Web Audio (tested headlessly in tests/oilsound.test.js): turns the
// player's position, facing, altitude, interior room, nearby machinery, flares, cooling towers, harbour,
// moving tankers, vehicles, minigames and subterranean cult hall into a zero-allocation acoustic snapshot
// consumed every frame by src/audio/oilsound.js.
import { COOLERS, PUMPS, UNITS, VAPOUR } from '../refineryplan.js'
import { CRUDE, HEATER } from './oilcrude.js'
import { HALL } from './oilcult.js'
import { CONTROL, HOUSES, TWINS, X, Z, ground, houseRect, inR, inWild, lift, pave, storyIs, wooded } from './oilground.js'
import { inOffice } from './oilkeys.js'
import { FLARE_AT, HARBOUR, SHIP_AT, fromHarbour, indoorsAt, whereAt } from './oilplan.js'
import { inRoom } from './oilsafety.js'
import { LIFT } from './oilside.js'
import { inStore } from './oilstory.js'

const { hypot, max, min, cos, sin, abs } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// A level that falls off with distance never gets to nothing by itself, and a faint roar from every source at once is
// a drone under the whole refinery: what is below `floor` is silent, and the rest still reaches 1.
const reach = (level, floor) => max(0, (level - floor) / (1 - floor))

// World coordinates of the major static acoustic emitters (computed once at module load).
const UNIT_SOURCES = [
  ...UNITS.map(u => ({ x: X(u.x), z: Z(u.z), r: max(u.w, u.d) * 1.1 })),
  { x: TWINS.x, z: TWINS.z, r: 28 },
  { x: X(PUMPS.x), z: Z(PUMPS.z), r: 14 },
  { x: X(VAPOUR.x), z: Z(VAPOUR.z), r: 16 },
]
const COOLER_SOURCES = COOLERS.map(c => ({ x: X(c.x), z: Z(c.z), r: max(c.w, c.d) * 1.4 }))
const [SHIP_WX, SHIP_WZ] = fromHarbour(SHIP_AT.x, SHIP_AT.z)
const SHIP_SOURCE = { x: SHIP_WX, z: SHIP_WZ }
const HARBOUR_SOURCE = { x: HARBOUR.x, z: HARBOUR.z }
const BURNER_SOURCE = { x: CRUDE.x + HEATER.x, z: CRUDE.z }

// Right-handed Y-up convention used by oilworld.js: yaw = 0 looks along -z, so right is (+cos(yaw), -sin(yaw)).
// Returns stereo pan in [-1, 1] with a soft core radius so overhead/close sources never snap harshly.
export function panTo(ex, ez, rx, rz, sx, sz, soft = 4) {
  const dx = sx - ex, dz = sz - ez
  const d = hypot(dx, dz)
  if (d < 1e-4) return 0
  return clamp((dx * rx + dz * rz) / max(d, soft), -1, 1)
}

// 3D distance attenuation + stereo pan for one-shot spatial SFX.
export function spatialOf(ex, ey, ez, rx, rz, sx, sy, sz, ref = 10, maxDist = 180) {
  const dx = sx - ex, dy = sy - ey, dz = sz - ez
  const d = hypot(dx, dy, dz)
  if (d >= maxDist) return { gain: 0, pan: 0, dist: d }
  const roll = 1 / (1 + (d / ref) * (d / ref))
  const edge = d > maxDist * .75 ? clamp((maxDist - d) / (maxDist * .25), 0, 1) : 1
  return { gain: roll * edge, pan: panTo(ex, ez, rx, rz, sx, sz, 3), dist: d }
}

// Road surface under bicycle tyres ('asphalt' vs 'grass' off-road).
export function bikeSurfaceAt(x, z) {
  return wooded(x, z) || inWild(x, z) || pave(x, z) > .6 ? 'grass' : 'asphalt'
}

// Which kind of room a building position is in.
function roomKindAt(x, z, y, where) {
  if (storyIs() && inStore(x, z, y)) return 'warehouse'
  if (storyIs() && inOffice(x, z, y - lift(x, z))) return 'oldoffice'
  if (storyIs() && inRoom(x, z, y - lift(x, z))) return 'changing'
  if (where === 'Kontrollrummet' || where === 'Kontrollbyggnaden') return 'control'
  if (where === 'Ställverket') return 'switchgear'
  if (where === 'Verkstaden' || where === 'Smedjan') return 'workshop'
  if (where === 'Forskningslaboratoriet' || where === 'Forskarvåningen') return 'lab'
  if (where === 'Matsalen' || where === 'Lunchgalleriet') return 'canteen'
  if (where === 'Aulan') return 'hall'
  if (where === 'Vaktstugan') return 'guard'
  for (const k in HOUSES) if (inR(houseRect(HOUSES[k]), x, z)) return 'office'
  return 'shed'
}

// Create a reusable listener state evaluator for the refinery (zero per-frame heap allocations).
export function createOilListener({ steams = [], hasBurner = true, day = false } = {}) {
  const scape = {
    // Listener pose (used by one-shot spatial SFX too)
    eye: { x: 0, y: 0, z: 0, rx: 1, rz: 0 },
    // Acoustic space: 'outdoor' | 'high' | 'warehouse' | 'indoor' | 'oldoffice' | 'cab' | 'passage' | 'cult'
    space: 'outdoor',
    reverb: 'yard',
    occlusion: 0, // 0 = wide open air, 1 = deep indoor/underground muffle
    day: !!day,
    // Spatialized continuous sound layers
    plant: { level: 0, near: 0, pan: 0 }, // how near the process units are, for where the steel creaks; near: the pumps and fans of the nearest, silent a little way off
    air: { level: 0 }, // out in the open, down on the ground: a breeze that comes and goes
    flare: { level: 0, pan: 0, furnace: 0, surge: 0 },
    steam: { level: 0, pan: 0 },
    cooler: { level: 0, pan: 0 },
    sea: { level: 0, pan: 0, ship: 0 },
    forest: { level: 0, pan: 0, old: 0 },
    wind: { level: 0, high: 0 },
    rain: { level: 0, roof: 0, thunder: 0 },
    truck: { level: 0, pan: 0, speed: 0, braking: false, idling: false },
    room: { kind: 'none' }, // no tone of its own: only the control room's relays
    cult: { level: 0, pan: 0, abyss: 0, dark: false, kneeling: false, hush: 0, sworn: false, bow: 0, power: 1, under: false, passage: false },
    bike: { speed: 0, pedaling: false, surface: 'asphalt' },
    tub: { active: false, speed: 0, swing: 0, air: false },
    lift: { moving: false, dir: 0, level: 0, pan: 0, inside: false },
  }

  // Evaluate the full acoustic snapshot into `scape` and return it.
  // params:
  //   eye: { x, y, z }, yaw (or rx, rz right-vector),
  //   surge: flare surge 0..1, weather: { rain, thunder },
  //   trucks: trucks.list, ride: rides.on, outside: van chase camera, pedaling: bool,
  //   mission: nasteworld's mission (for cult, tub, lift),
  //   day: optional override
  function sample({ eye, yaw = 0, rx, rz, surge = 0, weather = null, trucks = null, ride = null, outside = false, pedaling = false, mission = null, day: dayNow } = {}) {
    const ex = eye.x, ey = eye.y, ez = eye.z
    const rightX = rx ?? cos(yaw), rightZ = rz ?? -sin(yaw)
    const isDay = dayNow ?? day
    scape.eye.x = ex; scape.eye.y = ey; scape.eye.z = ez; scape.eye.rx = rightX; scape.eye.rz = rightZ
    scape.day = !!isDay

    const footY = ey - 1.6
    const g = ground(ex, ez)
    const alt = max(0, ey - g)
    const inCab = !!ride && ride.kind !== 'bike' && !outside
    const cultState = mission?.cult ?? null
    const isUnder = !!mission?.under
    const inPassage = !isUnder && storyIs() && !!cultState?.open && ey < -.25 && abs(ex - CONTROL.x + 12) < 12 && ez > CONTROL.z - 14 && ez < HALL.z
    const inRoomFlag = !isUnder && !inPassage && indoorsAt(ex, ez, footY)
    const where = whereAt(ex, ez, footY)
    const inWh = storyIs() && inStore(ex, ez, footY)
    const inOldOff = storyIs() && inOffice(ex, ez, footY - lift(ex, ez))

    // ----- Acoustic space, reverb profile, and outdoor occlusion -----
    let space = 'outdoor', reverb = 'yard', occ = 0
    if (isUnder) {
      space = 'cult'; reverb = 'stone'; occ = 1
    } else if (inPassage) {
      space = 'passage'; reverb = 'stone'; occ = clamp((-.25 - ey) / 7, .55, .96)
    } else if (inWh) {
      space = 'warehouse'; reverb = 'metal'; occ = .68
    } else if (inOldOff) {
      space = 'oldoffice'; reverb = 'dry'; occ = .74
    } else if (inCab) {
      space = 'cab'; reverb = 'dry'; occ = .62
    } else if (inRoomFlag) {
      space = 'indoor'; reverb = where === 'Aulan' || where === 'Kontrollrummet' ? 'metal' : 'dry'; occ = .78
    } else if (alt > 12) {
      space = 'high'; reverb = 'yard'; occ = 0
    }
    scape.space = space
    scape.reverb = reverb
    scape.occlusion = occ

    const extGain = isUnder ? 0 : 1 - occ * .72

    // ----- 1. Process units & industrial plant -----
    let pSum = 0, pMax = 0, uBest = 0, uPan = 0
    for (let i = 0; i < UNIT_SOURCES.length; i++) {
      const u = UNIT_SOURCES[i]
      const d = max(0, hypot(u.x - ex, u.z - ez) - u.r)
      const w = 1 / (1 + (d / 48) * (d / 48))
      if (w > .02) {
        pSum += w
        if (w > pMax) pMax = w
      }
      const at = reach(1 / (1 + (d / 34) * (d / 34)), .17)
      if (at > uBest) { uBest = at; uPan = panTo(ex, ez, rightX, rightZ, u.x, u.z, 10) }
    }
    const oldZone = where === 'Gamla delen' || inWild(ex, ez)
    const plantBase = oldZone ? .12 : .24
    const plantRaw = clamp(plantBase + min(1, pMax * .85 + pSum * .18) * .76, 0, 1) * (1 - clamp((alt - 18) / 55, 0, .42))
    scape.plant.level = isUnder ? 0 : plantRaw * (inRoomFlag ? .28 : inCab ? .45 : inPassage ? (1 - occ) * .5 : 1)

    scape.plant.near = isUnder || inPassage ? 0 : uBest * extGain * (oldZone ? 0 : 1) * (1 - clamp((alt - 18) / 55, 0, .6))
    scape.plant.pan = uPan
    scape.air.level = isUnder || inPassage || inRoomFlag ? 0 : extGain

    // ----- 2. Flares & distillation furnace -----
    let fBest = 0, fPan = 0
    for (let i = 0; i < FLARE_AT.length; i++) {
      const f = FLARE_AT[i]
      const d = hypot(f.x - ex, f.z - ez, (f.y - ey) * .75)
      const lvl = reach(1 / (1 + (d / 62) * (d / 62)), .2) * (isDay ? .25 : 1)
      if (lvl > fBest) { fBest = lvl; fPan = panTo(ex, ez, rightX, rightZ, f.x, f.z, 8) }
    }
    let furnaceLvl = 0
    if (hasBurner && !isUnder && !inPassage) {
      const bd = hypot(BURNER_SOURCE.x - ex, BURNER_SOURCE.z - ez, (6 - ey) * .7)
      furnaceLvl = reach(1 / (1 + (bd / 16) * (bd / 16)), .1)
      if (furnaceLvl * .85 > fBest) fPan = panTo(ex, ez, rightX, rightZ, BURNER_SOURCE.x, BURNER_SOURCE.z, 4)
    }
    const flareTotal = clamp(max(fBest + surge * .7 * (isDay ? .55 : 1), furnaceLvl * .82), 0, 1.4)
    scape.flare.level = isUnder ? 0 : flareTotal * extGain
    scape.flare.pan = fPan
    scape.flare.furnace = isUnder ? 0 : furnaceLvl * extGain
    scape.flare.surge = isUnder ? 0 : surge * extGain

    // ----- 3. High-pressure steam vents -----
    let sBest = 0, sPan = 0
    if (!isUnder && !inPassage && !inRoomFlag) {
      for (let i = 0; i < steams.length; i++) {
        const s = steams[i]
        const dx = s.x - ex, dy = s.y - ey, dz = s.z - ez
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 < 625) {
          const lvl = 1 / (1 + d2 / 18)
          if (lvl > sBest) { sBest = lvl; sPan = panTo(ex, ez, rightX, rightZ, s.x, s.z, 3) }
        }
      }
    }
    scape.steam.level = sBest * (inCab ? .28 : 1)
    scape.steam.pan = sPan

    // ----- 4. Cooling towers (fan throb + water curtain) -----
    let cBest = 0, cPan = 0
    if (!isUnder && !inPassage) {
      for (let i = 0; i < COOLER_SOURCES.length; i++) {
        const c = COOLER_SOURCES[i]
        const d = max(0, hypot(c.x - ex, c.z - ez) - c.r)
        const lvl = reach(1 / (1 + (d / 34) * (d / 34)), .1)
        if (lvl > cBest) { cBest = lvl; cPan = panTo(ex, ez, rightX, rightZ, c.x, c.z, 8) }
      }
    }
    scape.cooler.level = cBest * extGain
    scape.cooler.pan = cPan

    // ----- 5. Baltic Sea & Eagle S moored at Kaj 1 -----
    const seaRaw = clamp((ex - 165) / 170, 0, 1)
    const shipDist = hypot(SHIP_SOURCE.x - ex, SHIP_SOURCE.z - ez)
    const shipLvl = reach(1 / (1 + (shipDist / 95) * (shipDist / 95)), .3)
    scape.sea.level = isUnder || inPassage ? 0 : max(seaRaw, shipLvl * .75) * (inRoomFlag ? .12 : inCab ? .35 : 1)
    scape.sea.pan = panTo(ex, ez, rightX, rightZ, HARBOUR_SOURCE.x + 80, HARBOUR_SOURCE.z, 12)
    scape.sea.ship = isUnder || inPassage ? 0 : shipLvl * (inRoomFlag ? .15 : inCab ? .4 : 1)

    // ----- 6. Nordic forest & abandoned old corner -----
    const forestRaw = oldZone ? .88 : wooded(ex, ez) ? .68 : 0
    scape.forest.level = isUnder || inPassage ? 0 : forestRaw * (inOldOff ? .3 : inRoomFlag ? .08 : inCab ? .22 : 1)
    scape.forest.pan = panTo(ex, ez, rightX, rightZ, -95, 420, 20)
    scape.forest.old = oldZone ? 1 : 0

    // ----- 7. Wind (only high up: none down on the ground) -----
    const highWind = isUnder || inPassage || inRoomFlag || inCab ? 0 : clamp((alt - 6) / 42, 0, 1)
    scape.wind.level = highWind
    scape.wind.high = highWind

    // ----- 8. Rain & thunder -----
    const rainAmt = weather?.rain ?? 0
    scape.rain.level = isUnder || inPassage ? 0 : rainAmt * (inRoomFlag ? .2 : inCab ? .35 : 1)
    scape.rain.roof = isUnder || inPassage ? 0 : rainAmt * (inWh ? .95 : inCab ? .72 : inRoomFlag ? .32 : 0)
    scape.rain.thunder = isUnder ? 0 : (weather?.thunder ?? 0)

    // ----- 9. Live moving tanker trucks -----
    let tBest = 0, tPan = 0, tSpeed = 0, tBrake = false, tIdle = false
    if (trucks && !isUnder && !inPassage) {
      for (let i = 0; i < trucks.length; i++) {
        const q = trucks[i]
        if (q.out) continue
        const d = hypot(q.x - ex, q.z - ez, (2 - ey) * .5)
        if (d > 110) continue
        const lvl = 1 / (1 + (d / 20) * (d / 20))
        if (lvl > tBest) {
          tBest = lvl
          tPan = panTo(ex, ez, rightX, rightZ, q.x, q.z, 3.5)
          tSpeed = clamp(abs(q.v) / 10, 0, 1)
          tBrake = !!q.brake && abs(q.v) > .2
          tIdle = abs(q.v) <= .25
        }
      }
    }
    scape.truck.level = tBest * extGain
    scape.truck.pan = tPan
    scape.truck.speed = tSpeed
    scape.truck.braking = tBrake
    scape.truck.idling = tIdle

    // ----- 10. Interior room -----
    scape.room.kind = inRoomFlag ? roomKindAt(ex, ez, footY, where) : 'none'

    // ----- 11. Subterranean cult hall & abyss -----
    const cOpen = !!cultState?.open
    const cDark = !!cultState?.dark
    const cKneel = !!cultState?.kneeling
    let cLvl = 0, cAbyss = 0
    if (cOpen && (isUnder || inPassage)) {
      const distHall = hypot(ex - HALL.x, ez - HALL.z)
      if (isUnder) {
        cLvl = cDark ? 0 : clamp(1.22 - distHall / 34, .28, 1)
        // Abyssal drone grows toward the giant glass windows behind the leader (+z side of HALL)
        const towardGlass = clamp((ez - (HALL.z - 5)) / 15, 0, 1)
        cAbyss = cDark ? .12 : clamp(.25 + towardGlass * .75, 0, 1) * (cultState?.power ?? 1)
      } else {
        // Echoing up the stone staircase & tunnel
        cLvl = cDark ? 0 : clamp(.08 + (1 - clamp(distHall / 44, 0, 1)) * .45, .06, .52)
        cAbyss = cDark ? 0 : cLvl * .25
      }
    }
    scape.cult.level = cLvl
    scape.cult.pan = cOpen && (isUnder || inPassage) ? panTo(ex, ez, rightX, rightZ, HALL.x, HALL.z + 2.5, 4) : 0
    scape.cult.abyss = cAbyss
    scape.cult.dark = cDark
    scape.cult.kneeling = cKneel
    scape.cult.hush = cultState?.speaking ? cultState.hush : 0
    scape.cult.sworn = !!cultState?.sworn
    scape.cult.bow = cultState?.bow ?? 0
    scape.cult.power = cultState?.power ?? 1
    scape.cult.under = isUnder
    scape.cult.passage = inPassage

    // ----- 12. Bicycle motion -----
    if (ride?.kind === 'bike') {
      scape.bike.speed = clamp(abs(ride.v) / 10.5, 0, 1)
      scape.bike.pedaling = !!pedaling
      scape.bike.surface = bikeSurfaceAt(ride.x, ride.z)
    } else {
      scape.bike.speed = 0
      scape.bike.pedaling = false
      scape.bike.surface = 'asphalt'
    }

    // ----- 13. Oil-drum shortcut (Genvägen ner) -----
    const tubState = mission?.tub ?? null
    if (tubState?.active) {
      scape.tub.active = true
      scape.tub.speed = clamp(tubState.v / 28, 0, 1.2)
      scape.tub.swing = clamp(abs(tubState.a) / .7, 0, 1)
      scape.tub.air = !!tubState.air
    } else {
      scape.tub.active = false
      scape.tub.speed = 0
      scape.tub.swing = 0
      scape.tub.air = false
    }

    // ----- 14. Tower hoist lift -----
    const liftState = mission?.liftState ?? null
    if (liftState?.moving && !isUnder && !inPassage) {
      const ld = hypot(LIFT.x - ex, LIFT.z - ez, (liftState.y - ey) * .8)
      scape.lift.moving = true
      scape.lift.dir = liftState.dir
      scape.lift.inside = ld < 2.2
      scape.lift.level = clamp(1 / (1 + (ld / 18) * (ld / 18)), 0, 1)
      scape.lift.pan = scape.lift.inside ? 0 : panTo(ex, ez, rightX, rightZ, LIFT.x, LIFT.z, 3)
    } else {
      scape.lift.moving = false
      scape.lift.dir = 0
      scape.lift.inside = false
      scape.lift.level = 0
      scape.lift.pan = 0
    }

    return scape
  }

  return { scape, sample }
}
