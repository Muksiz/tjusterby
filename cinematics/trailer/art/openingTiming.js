// Pure timing and real BMW M5 drivetrain simulation (src/world/m5drive.js) shared between
// the opening visual scenes (`reels/opening.js`) and the soundtrack (`foley.js`, `sound.js`),
// paced to match playing through the game's intro sequence (~54 s dark snowy forest + ~36 s drive to dawn).
import { createBox, boxStep, M5 } from '../../../src/world/m5drive.js'
import { rng } from '../../intro/lib/rand.js'

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, k) => a + (b - a) * k
const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

export const AWAKEN_DUR = 54.0
export const NIGHTDRIVE_DUR = 36.0

// European dual-chirp BMW car anti-theft alarm waveform (1.65 Hz).
export function alarmPulse(t) {
  const cyc = (t * 1.65) % 1
  return cyc < 0.44 ? 1 : 0
}

// First-person trudging progress (0..1) over 62 m from the wake-up clearing to the parked BMW M5 (24.5 -> 50.2 s),
// with a brief tense slowdown around 35.8-38.0 s when a closer wolf howl echoes from the dark trees to the right!
export function walkProgress(tLocal) {
  if (tLocal < 24.5) return 0
  if (tLocal >= 50.2) return 1
  const u = (tLocal - 24.5) / 25.7
  // Integrate subtle pause during the mid-forest howl glance (u ~ 0.43..0.52) so walking feels deeply human!
  const pause = 0.032 * smooth(0.42, 0.52, u) * (1 - smooth(0.56, 0.78, u))
  return clamp(u - pause + 0.005 * Math.sin(u * Math.PI * 34), 0, 1)
}

// Exhaled cold breath clouds & audio breaths across the 54 s forest sequence: [startSec, durationSec, intensity, kind]
export const BREATH_EVENTS = [
  [1.2, 2.2, 0.95, 'groggy'],
  [4.1, 1.5, 0.85, 'shaky'],
  [6.9, 0.9, 1.0, 'panic'],
  [8.2, 0.85, 0.95, 'panic'],
  [9.6, 0.85, 0.95, 'panic'],
  [11.2, 0.9, 0.9, 'panic'],
  [13.0, 1.0, 0.85, 'steady'],
  [16.1, 0.95, 0.8, 'steady'],
  [19.2, 1.0, 0.85, 'effort'],
  [22.0, 1.0, 0.85, 'steady'],
  [25.2, 1.0, 0.95, 'trudge'],
  [27.1, 1.0, 1.0, 'trudge'],
  [29.0, 1.0, 1.0, 'trudge'],
  [30.9, 1.0, 1.0, 'trudge'],
  [32.8, 1.0, 1.0, 'trudge'],
  [34.7, 0.95, 0.95, 'trudge'],
  [36.5, 0.85, 1.0, 'panic'], // startled breath during mid-forest wolf howl!
  [38.2, 0.95, 1.0, 'trudge'],
  [40.0, 0.95, 1.0, 'trudge'],
  [41.8, 0.95, 1.0, 'trudge'],
  [43.6, 0.95, 1.0, 'trudge'],
  [45.4, 0.95, 1.0, 'trudge'],
  [47.2, 0.95, 1.0, 'trudge'],
  [49.0, 1.0, 0.95, 'trudge'],
]

// Precompute the exact BMW M5 gearbox trace over `nightdrive` (36.0 s) at 50 Hz using `src/world/m5drive.js`
// so seeking to any frame in the renderer and stepping the offline `enginesound` audio graph match 1:1!
const SIM_DT = 0.02
const SIM_STEPS = Math.ceil(NIGHTDRIVE_DUR / SIM_DT) + 1

function buildDriveTrace() {
  const box = createBox(rng(505))
  box.mode = 1 // Sport mode: crisp V8 pulls & authentic loaded upshift pops!
  box.electric = false
  let s = 0
  const trace = []

  for (let i = 0; i < SIM_STEPS; i++) {
    const tLocal = i * SIM_DT
    const engineOn = tLocal >= 2.45
    const headlights = smooth(2.65, 3.2, tLocal)
    const driveT = Math.max(0, tLocal - 4.2)

    // Real-metre velocity profile across 36 s (~945 m total):
    // 4.2..15.2 s: snowy forest road (0 -> 78 km/h, ~215 m)
    // 15.2..22.0 s: Borgå 70 km E18 highway on-ramp (78 -> 114 km/h, ~185 m)
    // 22.0..36.0 s: divided E18 highway into morning sunrise (114 -> 138 km/h, ~545 m)
    const speedMs = 21.8 * smooth(0, 5.2, driveT) + 9.8 * smooth(10.4, 16.4, driveT) + 6.8 * smooth(17.2, 24.5, driveT)
    const speedKmh = speedMs * 3.6

    let pedal = 0
    if (driveT > 0) {
      if (driveT < 5.2) pedal = 0.82 * smooth(0, 0.7, driveT)
      else if (driveT < 10.4) pedal = 0.44 // Steady snowy forest road pace
      else if (driveT < 17.5) pedal = 0.92 // Spirited V8 pull up the E18 highway on-ramp!
      else if (driveT < 24.0) pedal = mix(0.84, 0.34, smooth(17.5, 24.0, driveT))
      else pedal = 0.24 // Calm rose-gold morning highway cruise
    }

    if (engineOn) {
      boxStep(box, speedKmh, pedal, SIM_DT, false, driveT > 0 && driveT < 2.4 ? 4.5 * (1 - driveT / 2.4) : 0)
      if (driveT < 0.02) {
        const afterStart = tLocal - 2.45
        box.rpm = Math.max(box.rpm, M5.idle + 1350 * Math.exp(-afterStart * 2.1))
        box.load = Math.max(box.load, 0.38 * Math.exp(-afterStart * 2.4))
      }
      if (tLocal < 3.45) box.gear = 0 // Park before shifting into D1
    } else if (tLocal >= 1.65) {
      box.rpm = 380 + 180 * Math.sin((tLocal - 1.65) * 32)
      box.gear = 0
    } else {
      box.rpm = 0
      box.gear = 0
    }

    // Blizzard gradually clears over 21.8 -> 33.2 s on the highway as the winter sunrise greets the driver!
    const clear = smooth(21.8, 33.2, tLocal)
    const storm = 1 - smooth(21.4, 31.4, tLocal)
    const snow = 1 - smooth(22.2, 32.6, tLocal) * 0.96
    const wind = mix(1, 0.14, smooth(21.6, 31.8, tLocal))
    const dawn = smooth(22.8, 34.4, tLocal)
    const sunAltDeg = mix(-16, 3.2, dawn)

    trace.push({
      tLocal,
      s,
      speedMs,
      speedKmh,
      engineOn,
      headlights,
      storm,
      snow,
      wind,
      dawn,
      sunAltDeg,
      clear,
      box: {
        mode: box.mode,
        dsc: box.dsc,
        manual: box.manual,
        electric: box.electric,
        charge: box.charge,
        gear: box.gear,
        rpm: box.rpm,
        pedal: box.pedal,
        load: box.load,
        boost: box.boost,
        motor: box.motor,
        regen: box.regen,
        cut: box.cut,
        drive: box.drive,
        launch: box.launch,
        shiftKick: box.shiftKick,
        bangs: box.bangs,
        intensity: box.intensity,
        thump: box.thump,
      },
    })
    s += speedMs * SIM_DT
  }
  return trace
}

export const DRIVE_TRACE = buildDriveTrace()

export function driveTelemetry(tLocal) {
  const idx = clamp(Math.floor(tLocal / SIM_DT), 0, DRIVE_TRACE.length - 1)
  return DRIVE_TRACE[idx]
}

// High-speed summer night highway pull (`nightrun`, 6.5 s) using the real BMW M5 Sport Plus drivetrain:
// pulls hard from 165 -> 244 km/h on a Finnish summer motorway with a loaded upshift bang & exhaust flash!
export const NIGHTRUN_DUR = 6.5

function buildNightRunTrace() {
  const box = createBox(rng(909))
  box.mode = 2 // Sport Plus: maximum V8 exhaust bark & sharp upshifts!
  box.electric = false
  box.gear = 4
  box.rpm = 5100
  box.heat = 0.85
  let s = 0
  const steps = Math.ceil(NIGHTRUN_DUR / SIM_DT) + 1
  const trace = []
  for (let i = 0; i < steps; i++) {
    const tLocal = i * SIM_DT
    const speedKmh = mix(166, 244, smooth(0, NIGHTRUN_DUR, tLocal))
    const speedMs = speedKmh / 3.6
    const pedal = tLocal > 5.8 ? 0.55 : 0.98
    boxStep(box, speedKmh, pedal, SIM_DT, false, 0)
    trace.push({
      tLocal,
      s,
      speedMs,
      speedKmh,
      engineOn: true,
      snow: 0,
      box: {
        mode: box.mode,
        dsc: box.dsc,
        manual: box.manual,
        electric: box.electric,
        charge: box.charge,
        gear: box.gear,
        rpm: box.rpm,
        pedal: box.pedal,
        load: box.load,
        boost: box.boost,
        motor: box.motor,
        regen: box.regen,
        cut: box.cut,
        drive: box.drive,
        launch: box.launch,
        shiftKick: box.shiftKick,
        bangs: box.bangs,
        bangAge: box.bangAge,
        intensity: box.intensity,
        thump: box.thump,
      },
    })
    s += speedMs * SIM_DT
  }
  return trace
}

export const NIGHTRUN_TRACE = buildNightRunTrace()

export function nightRunTelemetry(tLocal) {
  const idx = clamp(Math.floor(tLocal / SIM_DT), 0, NIGHTRUN_TRACE.length - 1)
  return NIGHTRUN_TRACE[idx]
}
