// Pure timing and real BMW M5 drivetrain simulation (src/world/m5drive.js) shared between
// the opening visual scenes (`reels/opening.js`) and the soundtrack (`foley.js`, `sound.js`),
// paced to match the game's dark snowy forest intro (50 s) and the `nightrun` pull.
import { createBox, boxStep } from '../../../src/world/m5drive.js'
import { rng } from '../../intro/lib/rand.js'

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, k) => a + (b - a) * k
const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

export const AWAKEN_DUR = 50

// The antiderivative keeps the particles and the mist moving continuously
// when a gust arrives, even when rendering individual frames out of order.
export const gust = (t) => 1 + 0.34 * Math.sin(t * 0.72) + 0.2 * Math.sin(t * 1.9 + 1.1)
export const windTravel = (t) => t - (0.34 / 0.72) * Math.cos(t * 0.72) - (0.2 / 1.9) * Math.cos(t * 1.9 + 1.1)

// European dual-chirp BMW car anti-theft alarm waveform (1.65 Hz).
export function alarmPulse(t) {
  const cyc = (t * 1.65) % 1
  return cyc < 0.44 ? 1 : 0
}

// First-person trudging progress (0..1) over 62 m from the wake-up clearing to the parked BMW M5 (24.5 -> 50 s),
// with a brief tense slowdown around 35.8-38.0 s when a closer wolf howl echoes from the dark trees to the right!
export function walkProgress(tLocal) {
  if (tLocal < 24.5) return 0
  if (tLocal >= AWAKEN_DUR) return 1
  const u = (tLocal - 24.5) / (AWAKEN_DUR - 24.5)
  // Integrate subtle pause during the mid-forest howl glance (u ~ 0.43..0.52) so walking feels deeply human!
  const pause = 0.032 * smooth(0.42, 0.52, u) * (1 - smooth(0.56, 0.78, u))
  return clamp(u - pause + 0.005 * Math.sin(u * Math.PI * 34), 0, 1)
}

// Exhaled cold breath clouds & audio breaths in the forest: [startSec, durationSec, intensity, kind]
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

const SIM_DT = 0.02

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
