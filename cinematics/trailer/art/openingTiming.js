// The real BMW M5 drivetrain (src/world/m5drive.js) driven through the `nightrun` pull, for its picture and sound.
import { createBox, boxStep } from '../../../src/world/m5drive.js'
import { rng } from '../../intro/lib/rand.js'

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, k) => a + (b - a) * k
const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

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
