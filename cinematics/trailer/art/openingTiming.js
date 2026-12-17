// Pure timing and real BMW M5 drivetrain simulation (src/world/m5drive.js) shared between
// the opening visual scenes (`reels/opening.js`) and the soundtrack (`foley.js`, `sound.js`),
// so every breath, wolf howl, footstep, alarm flash, key pickup, door thud, starter crank,
// M5 upshift bang, RPM sweep, and dawn cue stays frame-accurate.
import { createBox, boxStep, M5 } from '../../../src/world/m5drive.js'
import { rng } from '../../intro/lib/rand.js'

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, k) => a + (b - a) * k
const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

export const AWAKEN_DUR = 27.5
export const NIGHTDRIVE_DUR = 22.0

// European dual-chirp BMW car anti-theft alarm waveform (1.65 Hz).
export function alarmPulse(t) {
  const cyc = (t * 1.65) % 1
  return cyc < 0.44 ? 1 : 0
}

// First-person trudging progress (0..1) from the wake-up clearing to the parked BMW M5.
export function walkProgress(tLocal) {
  if (tLocal < 14.8) return 0
  if (tLocal >= 25.0) return 1
  const u = (tLocal - 14.8) / 10.2
  return clamp(u + 0.008 * Math.sin(u * Math.PI * 14), 0, 1)
}

// Exhaled cold breath clouds & audio breaths: [startSec, durationSec, intensity, kind]
export const BREATH_EVENTS = [
  [0.8, 1.8, 0.95, 'groggy'],
  [3.0, 1.2, 0.8, 'shaky'],
  [4.55, 0.85, 1.0, 'panic'],
  [5.75, 0.75, 0.95, 'panic'],
  [7.0, 0.8, 0.9, 'panic'],
  [8.3, 0.9, 0.85, 'steady'],
  [11.8, 1.0, 0.85, 'effort'],
  [13.6, 0.9, 0.85, 'steady'],
  [15.4, 1.0, 0.95, 'trudge'],
  [17.1, 0.95, 1.0, 'trudge'],
  [18.8, 0.95, 1.0, 'trudge'],
  [20.5, 0.95, 1.0, 'trudge'],
  [22.2, 0.95, 1.0, 'trudge'],
  [23.9, 1.0, 0.95, 'trudge'],
]

// Precompute the exact BMW M5 gearbox trace over `nightdrive` at 50 Hz using `src/world/m5drive.js`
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
    const engineOn = tLocal >= 1.55
    const headlights = smooth(1.75, 2.25, tLocal)
    const driveT = Math.max(0, tLocal - 2.8)

    // Smooth cinema velocity: forest road (0->78 km/h) -> Borgå 70 km E18 ramp (78->114 km/h) -> highway cruise (136 km/h)
    const speedMs = 21.8 * smooth(0, 4.4, driveT) + 9.8 * smooth(4.8, 9.2, driveT) + 6.2 * smooth(9.2, 14.2, driveT)
    const speedKmh = speedMs * 3.6

    // Authentic throttle demand matching the acceleration phases (strong pull onto the E18 ramp -> smooth morning cruise!)
    let pedal = 0
    if (driveT > 0) {
      if (driveT < 4.5) pedal = 0.82 * smooth(0, 0.6, driveT)
      else if (driveT < 10.0) pedal = 0.92 // Spirited pull up the highway ramp!
      else if (driveT < 14.5) pedal = mix(0.84, 0.34, smooth(10.0, 14.5, driveT))
      else pedal = 0.24 // Calm morning highway cruise
    }

    if (engineOn) {
      boxStep(box, speedKmh, pedal, SIM_DT, false, driveT > 0 && driveT < 2.2 ? 4.5 * (1 - driveT / 2.2) : 0)
      // Cold-start RPM flare right after ignition catch (1.55 -> 2.7 s)
      if (driveT < 0.02) {
        const afterStart = tLocal - 1.55
        box.rpm = Math.max(box.rpm, M5.idle + 1350 * Math.exp(-afterStart * 2.4))
        box.load = Math.max(box.load, 0.38 * Math.exp(-afterStart * 2.8))
      }
      if (tLocal < 2.35) box.gear = 0 // Park before shifting to D1
    } else if (tLocal >= 0.85) {
      box.rpm = 380 + 180 * Math.sin((tLocal - 0.85) * 32)
      box.gear = 0
    } else {
      box.rpm = 0
      box.gear = 0
    }

    const clear = smooth(11.6, 19.8, tLocal)
    const storm = 1 - smooth(11.4, 18.4, tLocal)
    const snow = 1 - smooth(12.0, 19.4, tLocal) * 0.96
    const wind = mix(1, 0.14, smooth(11.6, 18.8, tLocal))
    const dawn = smooth(12.4, 20.6, tLocal)
    const sunAltDeg = mix(-16, 3.0, dawn)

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
