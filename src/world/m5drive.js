// Player car drivetrains: the BMW M5 (G90) plug-in hybrid V8 (fixed Sport Plus), Toyota GR Supra (A90)
// 3.0L turbo inline-6 (fixed Sport), Audi A4 Avant 2.8 quattro (B5) and BMW S1000RR (K67) 999cc inline-4 superbike,
// in real units. 8-speed (6-speed on the S1000RR, 5-speed on the Avant) automatic/manual (R toggles, starts automatic),
// with Q/E cruise control (−/+) in automatic, Q/E paddle/quickshifter down/up in manual, and DSC/VSC/DTC on V.
// Näste's van and bicycle (VAN, BIKE), which the player can bring home from the refinery, go through the same gearbox: a slow
// diesel in five gears, and somebody's legs (direct: no gears and no revs, only a power). Neither has launch control (launch: 0),
// cruise control, a manual mode, or anything that pops in its exhaust (plain).
// No DOM, no three.js.
// M5 figures (tests/m5drive.test.js): 0–100 km/h in ~3.1 s with launch control (3.8 s without), 0–200 in ~10.4 s, top speed 380 km/h (just into 8th).
// Avant 2.8 quattro figures: 0–100 km/h in ~7.8 s, top speed 232 km/h.
// GR Supra 3.0 figures: 0–100 km/h in ~3.6 s with launch control (4.4 s without), 0–200 in ~13.3 s, top speed 340 km/h.
// BMW S1000RR figures (tests/s1000rr.test.js): 0–100 km/h in ~3.0 s, 0–200 in ~7.4 s, top speed 310 km/h, 14,600 rpm redline.
export const RATIOS = [5.0, 3.2, 2.143, 1.72, 1.313, 1.0, .823, .64]
export const SUPRA_RATIOS = [4.714, 3.143, 2.106, 1.667, 1.285, 1.0, .839, .667]
export const S1000RR_RATIOS = [2.6, 2.0, 1.667, 1.444, 1.304, 1.208]
export const DSC = ['DSC ON', 'DSC OFF']
export const SUPRA_DSC = ['VSC ON', 'VSC OFF']
export const PASSAT_DSC = ['ESC ON', 'ESC OFF']
export const S1000RR_DSC = ['DTC ON', 'DTC OFF']

const SHIFT = [.164, .148, .134, .124, .116, .11, .106]
const SUPRA_SHIFT = [.142, .128, .118, .11, .104, .098, .094]
const S1000RR_SHIFT = [.092, .085, .080, .076, .074]

export const M5 = {
  id: 'm5', hybrid: true, ratios: RATIOS, shiftTimes: SHIFT,
  shiftScale: .99, rise: 3.2, shiftBase: 3050, kickWait: .14, exhaustGain: 1,
  top: 380, final: 3.15, wheel: 2.32, idle: 750, redline: 7200, shiftUp: 7000, kickdown: 6300, downIdle: 1600,
  downBrake: 2800, launch: 3200, settle: .3, overrun: 2.1,
  // Torque/power curve anchors (RPM): off-boost ramp -> flat torque plateau -> peak power -> slight top-end taper
  spoolEnd: 2400, minTorque: .40, plateauEnd: 4750, powerPeak: 5450, taperStart: 6650, rpmBase: 4950, motorBase: 4900,
  // mass with a driver (kg), power at the wheels (W), the most the tyres take from a standstill (m/s²),
  // rolling resistance (N) and air drag (N per (m/s)²)
  mass: 2510, power: 446e3, grip: 8.52, roll: 250, drag: .33,
}

export const SUPRA = {
  id: 'supra', hybrid: false, ratios: SUPRA_RATIOS, shiftTimes: SUPRA_SHIFT,
  shiftScale: 1, rise: 2.55, shiftBase: 2550, kickWait: .17, exhaustGain: 1.15,
  top: 340, final: 3.15, wheel: 2.12, idle: 750, redline: 7000, shiftUp: 6750, kickdown: 6000, downIdle: 1550,
  downBrake: 2800, launch: 3200, settle: .24, overrun: 2.3,
  spoolEnd: 2300, minTorque: .35, plateauEnd: 4650, powerPeak: 5350, taperStart: 6450, rpmBase: 4900, motorBase: 0,
  mass: 1570, power: 218e3, grip: 8.02, roll: 175, drag: .23,
}

// The Avant (B5 A4 2.8 V6 quattro): 193 horsepower without a turbo, five gears changed by hand's pace, and no stability
// control at all (esp: false). Its gears closer than the real one's, for roads as short as these. slipShift: it changes gear by how
// fast the wheels turn, spinning or not; in a slide on the gas it stays where the engine pulls (SLIDE), and takes a lower gear for it.
// 0–100 km/h in about 7.5 s, top speed 232
// In a slide with slipShift, of the revs it changes up at: how far they go before it does, what the next gear must still give, and
// below what it changes down, if the gear under that would turn no faster than most; stay: how long after one it still does (s)
const SLIDE = { up: .98, after: .56, low: .56, most: .9, stay: 1.4 }
export const AVANT = {
  id: 'avant', esp: false, slipShift: true, hybrid: false, ratios: [3.6, 2.25, 1.6, 1.17, .8], shiftTimes: [.24, .22, .21, .2],
  shiftScale: 1, rise: 2.6, shiftBase: 2300, kickWait: .24, exhaustGain: .4,
  top: 232, final: 3.889, wheel: 1.985, idle: 780, redline: 6600, shiftUp: 6400, kickdown: 5200, downIdle: 1500,
  downBrake: 2300, launch: 4200, settle: .4, overrun: 1,
  spoolEnd: 2600, minTorque: .72, plateauEnd: 4600, powerPeak: 5900, taperStart: 6250, rpmBase: 5300, motorBase: 0,
  mass: 1590, power: 121e3, grip: 7.7, roll: 205, drag: .35,
}

// The Passat (B8 1.4 TSI 4Motion): 150 horsepower, a small turbo and a quick six-speed automatic.
// 0–100 km/h in about 9 s, top speed 215
export const PASSAT = {
  id: 'passat', hybrid: false, ratios: [3.5, 2.15, 1.45, 1.05, .82, .67], shiftTimes: [.2, .18, .17, .16, .15],
  shiftScale: 1, rise: 2.5, shiftBase: 2100, kickWait: .24, exhaustGain: .2,
  top: 215, final: 4.1, wheel: 2.07, idle: 780, redline: 6200, shiftUp: 5900, kickdown: 4900, downIdle: 1400,
  downBrake: 2100, launch: 2800, settle: .4, overrun: 1,
  spoolEnd: 1900, minTorque: .55, plateauEnd: 3700, powerPeak: 5000, taperStart: 5800, rpmBase: 4600, motorBase: 0,
  mass: 1610, power: 98e3, grip: 7.5, roll: 210, drag: .36,
}

// 0–100 km/h in about 14 s, top speed 150
export const VAN = {
  id: 'van', plain: true, hybrid: false, ratios: [4.2, 2.34, 1.5, 1.05, .8], shiftTimes: [.46, .42, .38, .36],
  shiftScale: 1, rise: 2.4, shiftBase: 1900, kickWait: .3, exhaustGain: 0,
  top: 150, final: 4.05, wheel: 2.23, idle: 830, redline: 4060, shiftUp: 3700, kickdown: 3200, downIdle: 1250,
  downBrake: 1700, launch: 0, settle: .5, overrun: 0,
  spoolEnd: 1700, minTorque: .55, plateauEnd: 2700, powerPeak: 3300, taperStart: 3700, rpmBase: 2900, motorBase: 0,
  mass: 2300, power: 98e3, grip: 5.2, roll: 260, drag: .62,
}
// as fast as at the refinery (oil/oildrive.js KINDS.bike)
export const BIKE = {
  id: 'bike', plain: true, direct: true, hybrid: false, ratios: [1], shiftTimes: [], shiftScale: 1, rise: 6, shiftBase: 0, kickWait: 9, exhaustGain: 0,
  top: 38, final: 1, wheel: 2.17, idle: 0, redline: 1e4, shiftUp: 1e4, kickdown: 0, downIdle: 0,
  downBrake: 0, launch: 0, settle: 1, overrun: 0,
  spoolEnd: 1000, minTorque: 1, plateauEnd: 9e3, powerPeak: 1e4, taperStart: 1e4, rpmBase: 1e4, motorBase: 0,
  mass: 95, power: 800, grip: 3.2, roll: 5, drag: .35,
}

// Näste's truck, its tank full: 0–80 km/h in about 30 s. Few revs, many gears, and nothing pulls while they are changed
export const TRUCK = {
  id: 'truck', plain: true, hybrid: false, ratios: [11.3, 7.9, 5.6, 4.05, 2.95, 2.15, 1.55, 1.12, .85], shiftTimes: [.6, .6, .55, .55, .5, .5, .5, .5],
  shiftScale: 1, rise: 1.6, shiftBase: 1100, kickWait: .3, exhaustGain: 0,
  top: 90, final: 3.1, wheel: 3.1, idle: 600, redline: 1950, shiftUp: 1650, kickdown: 1150, downIdle: 800,
  downBrake: 950, launch: 0, settle: .8, overrun: 0,
  spoolEnd: 950, minTorque: .7, plateauEnd: 1350, powerPeak: 1650, taperStart: 1800, rpmBase: 1500, motorBase: 0,
  mass: 32000, power: 330e3, grip: 2.1, roll: 1700, drag: 3.2,
}

// BMW S1000RR (K67): 999cc ShiftCam inline-4 (210 hp, 14,600 rpm redline), 6-speed close-ratio quickshifter,
// primary 1.652 x final 46/17 = 4.47, 190/55 ZR17 rear tyre (1.98 m). 0-100 in ~3.0 s, 0-200 in ~7.4 s, top speed 310 km/h.
export const S1000RR = {
  id: 's1000rr', moto: true, hybrid: false, ratios: S1000RR_RATIOS, shiftTimes: S1000RR_SHIFT,
  shiftScale: 1, rise: 4.5, shiftBase: 5500, kickWait: .12, exhaustGain: 1.25,
  top: 310, final: 4.47, wheel: 1.98, idle: 1300, redline: 14600, shiftUp: 14100, kickdown: 11500, downIdle: 3200,
  downBrake: 5500, launch: 7500, settle: .18, overrun: 1.9,
  spoolEnd: 5500, minTorque: .52, plateauEnd: 10500, powerPeak: 13200, taperStart: 14200, rpmBase: 11200, motorBase: 0,
  mass: 277, power: 142e3, grip: 9.8, roll: 55, drag: .21,
  stall1: 4200, stall2: 3100, minExhaustRpm: 4500, overrunMinRpm: 3500, downPopRpm: 7200,
  bounceDrop: 420, blipRpm: 950, idleRise: 1800,
}

export const DRIVETRAINS = { m5: M5, supra: SUPRA, avant: AVANT, passat: PASSAT, s1000rr: S1000RR, van: VAN, bike: BIKE, truck: TRUCK }
export const drivetrain = id => (typeof id === 'string' ? DRIVETRAINS[id] : id) ?? M5

export const rpmAt = (kmh, gear, spec = M5) => {
  const S = drivetrain(spec)
  return Math.abs(kmh) / 3.6 / S.wheel * S.ratios[Math.max(1, gear) - 1] * S.final * 60
}

const unit = x => Math.min(1, Math.max(0, x))

// Normalized ICE torque curve (1.0 across the mid-range plateau, tapering above plateauEnd so
// power = torque * rpm / rpmBase climbs to 1.0 across [powerPeak, taperStart] and eases gently to redline).
function iceTorque(rpm, S) {
  if (rpm <= S.spoolEnd) {
    const u = unit((rpm - S.idle) / (S.spoolEnd - S.idle))
    return S.minTorque + (1 - S.minTorque) * u * u * (3 - 2 * u)
  }
  if (rpm <= S.plateauEnd) return 1
  const lowP = S.plateauEnd / S.rpmBase
  const p = rpm <= S.powerPeak
    ? lowP + (1 - lowP) * unit((rpm - S.plateauEnd) / (S.powerPeak - S.plateauEnd))
    : rpm <= S.taperStart ? 1
    : 1 - .06 * unit((rpm - S.taperStart) / (S.redline - S.taperStart))
  return p * S.rpmBase / rpm
}

// Gearbox-integrated electric motor (M5): constant torque from 0 RPM to motorBase, constant power above.
const motorTorque = (rpm, S) => rpm <= S.motorBase ? 1 : S.motorBase / rpm

// Effective engine speed including torque-converter / clutch slip at standing starts (1st and 2nd).
const converterRpm = (rpm, gear, S) => Math.max(rpm, gear === 1 ? (S.stall1 ?? 2400) : gear === 2 ? (S.stall2 ?? 1700) : S.idle)

// Full-throttle tractive acceleration (m/s²) available in a forward gear at road speed kmh (capped by tyre grip).
export function gearTractive(kmh, gear, spec = M5) {
  const S = drivetrain(spec)
  const v = Math.abs(kmh) / 3.6
  if (!(gear > 0) || S.direct) return Math.min(S.grip, S.power / (S.mass * Math.max(v, 1)))
  const g = Math.min(S.ratios.length, Math.max(1, gear))
  const ratio = S.ratios[g - 1]
  const rpm = rpmAt(kmh, g, S)
  const effRpm = converterRpm(rpm, g, S)
  const stall2 = S.stall2 ?? 1700
  const convSlip = g === 2 && rpm < stall2 ? .70 + .30 * (rpm / stall2) : 1
  const scale = (S.power / S.mass) * (60 * S.final / S.wheel) * ratio * convSlip
  const iceW = iceTorque(effRpm, S) / S.rpmBase
  const aWheel = S.hybrid
    ? scale * (.78 * iceW + .22 * motorTorque(effRpm, S) / S.motorBase)
    : scale * iceW
  return Math.min(S.grip, aWheel)
}

// Tractive effort scales with the pedal. Drag and rolling resistance do not.
export function pull(kmh, pedal = 1, spec = M5, gear = 0) {
  const S = drivetrain(spec)
  if (kmh >= S.top && pedal >= .999) return 0
  const v = Math.abs(kmh) / 3.6
  return pedal * gearTractive(kmh, gear, S) - (S.roll + S.drag * v * v) / S.mass
}

export const CRUISE_MIN = 10
export const CRUISE_STEP = 10

export function cancelCruise(b) {
  b.cruise = 0
  b.cruiseI = 0
}

// One press of Q/E: a step down or up to the next 10 km/h (holding the key does nothing more)
function cruiseTap(b, dir) {
  const S = drivetrain(b.spec)
  if (b.manual || b.kmh < -.5) return
  if (b.cruise <= 0) {
    const cur = Math.max(0, b.kmh)
    const next = dir > 0
      ? Math.max(CRUISE_MIN, Math.ceil((cur - .5) / CRUISE_STEP) * CRUISE_STEP)
      : Math.floor((cur + .5) / CRUISE_STEP) * CRUISE_STEP
    if (next >= CRUISE_MIN) {
      b.cruise = Math.min(S.top, next)
      b.cruiseI = 0
    }
  } else {
    const next = b.cruise + dir * CRUISE_STEP
    if (next < CRUISE_MIN) {
      b.cruise = 0
      b.cruiseI = 0
    } else {
      b.cruise = Math.min(S.top, next)
    }
  }
}

// (a plain one has its lamps on E, its horn or bell on Q, as at the refinery: b.lights; b.honks counts them)
export function driveKey(b, code, repeat = false) {
  if (drivetrain(b.spec).plain) {
    if (code === 'KeyE') { if (!repeat) b.lights = !b.lights; return true }
    if (code === 'KeyQ') { if (!repeat) b.honks++; return true }
    return false
  }
  if (code === 'KeyV' && drivetrain(b.spec).esp !== false) {
    if (!repeat) b.dsc = b.dsc ? 0 : 1
    return true
  }
  if (code === 'KeyR') {
    if (!repeat) {
      b.manual = !b.manual
      b.shiftReq = 0
      if (b.manual) cancelCruise(b)
    }
    return true
  }
  if (code === 'KeyQ' || code === 'KeyE') {
    if (repeat) return true
    const dir = code === 'KeyE' ? 1 : -1
    if (b.manual) b.shiftReq = dir
    else cruiseTap(b, dir)
    return true
  }
  return false
}

export function cruisePedal(b, kmh, dt) {
  if (b.manual || !(b.cruise > 0)) return 0
  const S = drivetrain(b.spec)
  const target = Math.min(S.top, b.cruise)
  const err = target - kmh
  if (err <= -1.5) {
    b.cruiseI *= Math.exp(-dt * 2)
    return 0
  }
  const vm = Math.max(1, target / 3.6)
  const maxTractive = gearTractive(kmh, b.gear > 0 ? b.gear : 0, S)
  const resist = (S.roll + S.drag * vm * vm) / S.mass
  const eq = resist / Math.max(.01, maxTractive)
  const ff = eq / (S.hybrid ? .78 : .7)
  if (Math.abs(err) < 15) b.cruiseI = Math.max(-.25, Math.min(.4, b.cruiseI + err * dt * .06))
  else b.cruiseI *= Math.exp(-dt * 2)
  const cap = target >= S.top - 15 || err > 25 ? 1 : .8
  return Math.max(0, Math.min(cap, ff + err * .045 + b.cruiseI))
}

export const createBox = (rnd = Math.random, spec = 'm5') => {
  const S = drivetrain(spec)
  return {
    spec: S.id, dsc: S.esp === false ? 1 : 0, manual: false, shiftReq: 0, kmh: 0,
    cruise: 0, cruiseI: 0,
    kick: 0, corner: 0,
    charge: S.hybrid ? .8 : 0, boost: 0, motor: 0, regen: 0, cut: 0, shiftKick: 0,
    gear: 1, age: 1, rpm: S.idle, pedal: 0, load: 0, drive: 0, steadyDrive: 0, launch: false,
    duration: 0, fromRpm: S.idle, down: false, shiftLoad: 0, torque: 1, blip: 0,
    heat: .25, history: 0, gas: false, overrun: 0, wait: 0, cluster: 0, fuel: 0,
    limT: 0, limPopWait: 0, clutch: false, dump: 0,
    bangs: 0, bangAge: 1, intensity: 0, thump: false, rnd,
    lights: false, honks: 0,
  }
}

function bang(box, intensity, thump) {
  if (drivetrain(box.spec).plain) return
  box.bangs++
  box.bangAge = 0
  box.intensity = intensity
  box.thump = thump
}

function exhaust(b, S, gas, kmh, dt) {
  // Retain the previous pull for a moment. A dab of throttle leaves little
  // fuel in the pipes. Heat builds faster under load and cools slowly.
  const load = b.load * (1 - b.cut)
  b.heat += (.14 + .86 * load - b.heat) * (1 - Math.exp(-dt / (load > .5 ? 9 : 60)))
  const minRpm = S.minExhaustRpm ?? (S.hybrid ? 2500 : 2300)
  const rpmSpan = S.moto ? 7200 : 3600
  if (b.gas && !gas && kmh > 15 && b.rpm > minRpm) {
    b.fuel = b.history * (.18 + .82 * b.heat) * unit((b.rpm - (minRpm - 300)) / rpmSpan) * S.exhaustGain
    if (b.rnd() < .9 * Math.sqrt(Math.min(1, b.fuel))) {
      b.overrun = S.overrun * (.35 + .65 * Math.min(1, b.fuel))
      b.wait = .05 + .13 * b.rnd()
      b.cluster = 0
    }
  }
  b.history += (load - b.history) * (1 - Math.exp(-dt * 3))
  b.gas = gas
  if (gas || b.rpm < (S.overrunMinRpm ?? 1800) || kmh < 10) b.overrun = 0
  if (b.overrun <= 0) return
  b.overrun = Math.max(0, b.overrun - dt)
  b.wait -= dt
  if (b.wait > 0 || b.overrun <= 0) return
  const small = b.cluster > 0
  if (small) b.cluster--
  else if (b.rnd() < (S.hybrid ? .52 : .60)) b.cluster = 1 + Math.floor(3 * b.rnd())
  const strength = (.22 + .74 * Math.min(1, b.fuel)) * (.58 + .42 * b.rnd()) * (.42 + .58 * b.overrun / S.overrun)
  bang(b, strength * (small ? .5 : 1), false)
  b.wait = b.cluster ? .038 + .035 * b.rnd() : .11 + .22 * b.rnd()
}

function shift(b, S, next) {
  const lower = Math.min(next, b.gear)
  b.down = next < b.gear
  b.shiftLoad = b.pedal
  b.duration = S.shiftTimes[lower - 1] * S.shiftScale + (b.down ? .052 : 0) + .09 * (1 - b.pedal)
  b.fromRpm = b.rpm
  b.gear = next
  b.age = 0
  if (!b.down && b.pedal > (S.moto ? .52 : .62)) {
    bang(b, b.pedal * (.77 + .23 * b.rnd()), true)
  } else if (b.down && b.heat > .42 && b.kmh > 20) {
    const nextRpm = rpmAt(b.kmh, next, S)
    const downPop = S.downPopRpm ?? 3900
    if (nextRpm > downPop) {
      const heatK = unit((b.heat - .3) / .7)
      const rpmK = unit((nextRpm - (downPop - 300)) / (S.moto ? 5600 : 2800))
      bang(b, (.45 + .50 * b.rnd()) * (.45 + .55 * heatK) * (.55 + .45 * rpmK) * S.exhaustGain, false)
      if (!b.gas) {
        b.fuel = Math.max(b.fuel, (.48 + .42 * heatK) * rpmK * S.exhaustGain)
        b.overrun = Math.max(b.overrun, (.55 + .55 * b.rnd()) * S.overrun * .5)
        b.wait = .07 + .12 * b.rnd()
      }
    }
  }
}

// f is signed pedal demand. Holding the handbrake and full throttle at
// rest preloads the clutch. A normal start never uses launch RPM.
export function boxStep(b, kmh, f, dt, handbrake = false, wheelSlipKmh = 0, eager = false) {
  const S = drivetrain(b.spec)
  b.kmh = kmh
  b.age += dt
  b.bangAge += dt
  const back = kmh < -.5 || (f < 0 && kmh <= .5)
  const demand = unit(back ? -f : f)
  const staging = S.launch > 0 && handbrake && kmh >= 0 && kmh < .5 && demand > .9 && b.gear === 1
  // Rate-limit the first part of a keyboard start, easing into full power.
  // (eager: the wheels spin already, in a slide or a burnout: the whole of the pedal at once)
  // The clutch (b.clutch, held down by whoever drives): nothing reaches the wheels and the engine turns as it likes. Let up with the
  // engine faster than the gearbox, all it has turned itself up to goes into the wheels at once: b.dump, 0 to 1, a moment long
  const open = b.clutch && !S.direct, road = rpmAt(kmh, b.gear || 1, S)
  if (b.wasOpen && !open) b.dump = Math.max(b.dump, unit((b.rpm - Math.max(road, S.idle * 1.3)) / (S.redline * .32)) * (back ? 0 : 1))
  else b.dump = open || b.dump < .02 ? 0 : b.dump * Math.exp(-dt / .38)
  b.wasOpen = open
  const slow = !back && !staging && !eager && !open && demand > .5 ? unit(1 - kmh / 40) : 0
  const was = b.rpm
  const step = (demand - b.pedal) * (1 - Math.exp(-dt / (demand > b.pedal ? .145 : .06)))
  b.pedal += Math.min(step, dt * (S.rise + (1 - slow) ** 2 * 6))
  b.kick = demand > .76 ? b.kick + dt : 0
  if (staging && b.rpm > S.launch - 80) b.launch = true
  if (demand < .9 || back || kmh > 29) b.launch = false
  if (back || b.gear < 0 || kmh < .5) {
    if (back) {
      b.gear = -1
      b.duration = 0
      b.shiftReq = 0
    } else if (b.manual && b.gear > 0) {
      // ZF 8HP manual standstill: defaults to M1, permits M2 start (snow/ice), blocks M3–M8.
      if (b.gear > 2) b.gear = 1
      const req = b.shiftReq
      b.shiftReq = 0
      if (req > 0 && b.gear === 1) { b.gear = 2; b.age = 0; b.duration = 0 }
      else if (req < 0 && b.gear === 2) { b.gear = 1; b.age = 0; b.duration = 0 }
      b.duration = 0
    } else {
      b.gear = 1
      b.duration = 0
      b.shiftReq = 0
    }
  } else if (b.manual) {
    const g = b.gear, rpm = rpmAt(kmh, g, S)
    const req = b.shiftReq
    b.shiftReq = 0
    if (req > 0) {
      if (g < S.ratios.length && (g === 1 || rpmAt(kmh, g + 1, S) >= S.idle * 1.1)) shift(b, S, g + 1)
    } else if (req < 0) {
      if (g > 1 && rpmAt(kmh, g - 1, S) <= S.redline * .98) shift(b, S, g - 1)
    } else if (g > 1 && rpm < S.idle * .92 && b.age >= Math.max(S.settle, b.duration) && !(g === 2 && demand > 0)) {
      shift(b, S, g - 1)
    }
  } else if (!open && b.age >= Math.max(S.settle, b.duration)) {
    const spun = S.slipShift ? wheelSlipKmh : 0
    b.slipAge = spun > 5 ? 0 : (b.slipAge ?? 9) + dt
    const g = b.gear, rpm = rpmAt(kmh + spun, g, S)
    const up = (spun > 5 ? .92 : 1) * (S.shiftBase + (S.shiftUp - S.shiftBase) * Math.max(demand, b.pedal))
    const down = f < 0 ? S.downBrake : demand > .76 ? S.idle : S.downIdle
    const lower = rpmAt(kmh, g - 1, S)
    // (and a moment after, as it swings from one side to the other)
    b.slideAge = eager && spun > 5 ? 0 : (b.slideAge ?? 9) + dt
    if (S.slipShift && b.slideAge < SLIDE.stay && demand > .4) {
      if (rpm >= S.shiftUp * SLIDE.up && g < S.ratios.length && rpmAt(kmh + spun, g + 1, S) > S.shiftUp * SLIDE.after) shift(b, S, g + 1)
      else if (g > 1 && b.age > .45 && rpm < S.shiftUp * SLIDE.low && rpmAt(kmh + spun, g - 1, S) < S.shiftUp * SLIDE.most) shift(b, S, g - 1)
    } else if (b.corner < .62 || rpm >= S.shiftUp || rpm < S.idle) {
      if (demand && rpm >= up && g < S.ratios.length) shift(b, S, g + 1)
      else if (g > 1 && (rpm < down || b.kick > S.kickWait && !(b.slipAge < 1.2)) &&
        lower < (demand ? up * .9 : S.kickdown)) shift(b, S, g - 1)
    }
  }

  const phase = b.duration ? unit(b.age / b.duration) : 1
  const pulse = phase < 1 ? Math.sin(Math.PI * phase) : 0
  b.torque = 1 - pulse ** 3 * (.17 + .65 * b.shiftLoad)
  b.blip = b.down ? pulse * (S.hybrid ? .52 : .6) : 0
  b.shiftKick = !b.down && b.shiftLoad > .72 ? pulse ** 3 * b.shiftLoad : 0
  // Boost builds under throttle and scales with exhaust flow (RPM): slow off-boost when lugging,
  // crisp in the powerband. M5 pairs its V8 with gearbox-integrated electric torque fill.
  const rpm = rpmAt(kmh, b.gear, S)
  const effRpm = b.gear > 0 ? converterRpm(rpm, b.gear, S) : Math.max(rpm, S.idle)
  const spoolU = b.gear > 0 ? unit((effRpm - 900) / (S.spoolEnd - 900)) : 1
  const boostCap = .30 + .70 * spoolU
  const spoolRate = .40 + .60 * spoolU
  const boostTarget = b.pedal * boostCap
  const boostTau = boostTarget > b.boost ? (S.hybrid ? .22 : .25) / spoolRate : (S.hybrid ? .22 : .15)
  b.boost += (boostTarget - b.boost) * (1 - Math.exp(-dt / boostTau))
  // Gear/RPM torque curve relative to peak envelope (1.0 when the selected gear puts full power down).
  const v = Math.abs(kmh) / 3.6
  const ideal = Math.min(S.grip, S.power / (S.mass * Math.max(v, 1)))
  const gearEff = b.gear > 0 ? gearTractive(kmh, b.gear, S) / Math.max(.01, ideal) : 1
  // Rev limiter cuts forward tractive drive at redline (mainly reached in manual mode),
  // adding a fuel-cut RPM/load bounce and occasional hot exhaust pop when pinned in manual.
  const onLimiter = b.manual && b.gear > 0 && !handbrake && demand > .25 && rpm >= S.redline - 90
  let limWave = 0
  if (onLimiter) {
    b.limT += dt
    b.limPopWait = Math.max(0, b.limPopWait - dt)
    limWave = Math.sin(b.limT * (S.hybrid ? 88 : 98))
    if (rpm >= S.redline - 55 && b.heat > .42 && b.limPopWait <= 0 && limWave < -.72) {
      b.limPopWait = .16 + .22 * b.rnd()
      if (b.rnd() < .58) bang(b, (.55 + .45 * b.rnd()) * S.exhaustGain, false)
    }
  } else {
    b.limT = 0
    b.limPopWait = Math.max(0, b.limPopWait - dt)
  }
  const off = handbrake || open
  const limiter = b.gear > 0 ? unit((S.redline - rpm) / 80) : 1
  if (S.hybrid) {
    const iceW = .78 * iceTorque(effRpm, S) / S.rpmBase
    const motW = .22 * motorTorque(effRpm, S) / S.motorBase
    const totW = Math.max(1e-6, iceW + motW)
    const iceShare = iceW / totW, motShare = motW / totW
    const assist = unit((b.charge - .02) / .03)
    const motor = b.pedal * motShare * assist * gearEff * limiter
    const engine = b.pedal * iceShare * (.72 + .28 * b.boost) * gearEff * limiter
    b.motor = off || !demand ? 0 : motor
    b.drive = off || !demand ? 0 : engine * b.torque + motor
    b.steadyDrive = off || !demand ? 0 : engine + motor
  } else {
    b.motor = 0
    const engine = b.pedal * (.66 + .34 * b.boost) * gearEff * limiter
    b.drive = off || !demand ? 0 : engine * b.torque
    b.steadyDrive = off || !demand ? 0 : engine
  }
  const limLoad = onLimiter ? (.3 + .65 * (.5 + .5 * limWave)) : 1
  b.load = unit(b.pedal * b.torque * limLoad + b.blip)
  const floor = staging || b.launch ? S.launch : S.idle + b.pedal * (back ? 650 : b.gear === 2 ? (S.idleRise ? S.idleRise * .8 : 850) : (S.idleRise ?? 1050))
  // A spinning driven axle flares engine revs without ordering a shift; manual rev-limiter bounces revs cleanly.
  const bounceDrop = onLimiter ? (1 - (.5 + .5 * limWave)) * (S.bounceDrop ?? 220) : 0
  const coupled = S.direct ? rpm : Math.max(floor, Math.min(S.redline, rpm + rpmAt(wheelSlipKmh * (S.slipShift ? 1 : .55), b.gear, S)) - bounceDrop)
  if (b.duration && b.age - dt < b.duration) {
    const blend = phase * phase * (3 - 2 * phase)
    b.rpm = b.fromRpm + (coupled - b.fromRpm) * blend + b.blip * (S.blipRpm ?? (S.hybrid ? 480 : 560))
  } else {
    const tau = onLimiter ? .012 : staging ? .17 : kmh < 14 ? .11 : .04
    b.rpm += (coupled - b.rpm) * (1 - Math.exp(-dt / tau))
  }
  if (open) {
    // (freely up against its limiter, where the fuel is cut and it falls back a little; down slower than up)
    const free = S.idle + b.pedal * (S.redline * 1.06 - S.idle)
    b.rpm = was + (free - was) * (1 - Math.exp(-dt / (free > was ? .2 : .42)))
    if (b.rpm > S.redline - 40) b.rpm = S.redline - 380
    b.load = unit(b.pedal * .55 + b.blip)
  } else if (b.dump) b.rpm = was + (b.rpm - was) * (1 - Math.exp(-dt / .09))
  b.rpm = Math.max(S.idle, Math.min(S.redline, b.rpm))
  if (b.rpm < S.idle + .5) b.rpm = S.idle
  exhaust(b, S, !back && demand > 0, kmh, dt)
  return b
}
