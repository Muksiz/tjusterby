// Player car drivetrains: the BMW M5 (G90) plug-in hybrid V8 and Toyota GR Supra (A90) 3.0L turbo inline-6,
// in real units. No DOM, no three.js.
// M5 figures (tests/m5drive.test.js): 0–100 km/h in 3.5 s, 0–200 in 10.9 s, top speed 305 km/h (M Driver's Package).
// GR Supra 3.0 figures: 0–100 km/h in ~3.9 s (launch), 0–200 in ~14.6 s, top speed 250 km/h (factory limiter).
export const RATIOS = [5.0, 3.2, 2.143, 1.72, 1.313, 1.0, .823, .64]
export const SUPRA_RATIOS = [4.714, 3.143, 2.106, 1.667, 1.285, 1.0, .839, .667]
export const MODES = ['Comfort', 'Sport', 'Sport Plus']
export const DSC = ['DSC ON', 'M Dynamic', 'DSC OFF']
export const SUPRA_MODES = ['Normal', 'Sport']
export const SUPRA_DSC = ['VSC ON', 'TRK', 'VSC OFF']

const SHIFT = [.164, .148, .134, .124, .116, .11, .106]
const SUPRA_SHIFT = [.142, .128, .118, .11, .104, .098, .094]

export const M5 = {
  id: 'm5', hybrid: true, ratios: RATIOS, shiftTimes: SHIFT, modes: MODES, dscModes: DSC, defaultMode: 1,
  top: 305, final: 3.15, wheel: 2.32, idle: 750, redline: 7200, shiftUp: 7000, kickdown: 6300, downIdle: 1600,
  downBrake: 2800, launch: 3200, settle: .3, overrun: 1.5,
  // mass with a driver (kg), power at the wheels (W), the most the tyres take from a standstill (m/s²),
  // rolling resistance (N) and air drag (N per (m/s)²)
  mass: 2510, power: 449e3, grip: 8.52, roll: 250, drag: .44,
}

export const SUPRA = {
  id: 'supra', hybrid: false, ratios: SUPRA_RATIOS, shiftTimes: SUPRA_SHIFT, modes: SUPRA_MODES, dscModes: SUPRA_DSC, defaultMode: 1,
  top: 250, final: 3.55, wheel: 2.12, idle: 800, redline: 8200, shiftUp: 7900, kickdown: 7100, downIdle: 1750,
  downBrake: 3300, launch: 3600, settle: .24, overrun: 1.65,
  mass: 1570, power: 222e3, grip: 8.02, roll: 175, drag: .38,
}

export const DRIVETRAINS = { m5: M5, supra: SUPRA }
export const drivetrain = id => (typeof id === 'string' ? DRIVETRAINS[id] : id) ?? M5

export const rpmAt = (kmh, gear, spec = M5) => {
  const S = drivetrain(spec)
  return Math.abs(kmh) / 3.6 / S.wheel * S.ratios[Math.max(1, gear) - 1] * S.final * 60
}

// Tractive effort scales with the pedal. Drag and rolling resistance do not.
export function pull(kmh, pedal = 1, spec = M5) {
  const S = drivetrain(spec)
  if (kmh >= S.top && pedal >= .999) return 0
  const v = Math.abs(kmh) / 3.6
  return pedal * Math.min(S.grip, S.power / (S.mass * Math.max(v, 1))) - (S.roll + S.drag * v * v) / S.mass
}

const unit = x => Math.min(1, Math.max(0, x))
export function driveKey(b, code, repeat = false) {
  const S = drivetrain(b.spec)
  switch (code) {
    case 'KeyV': if (!repeat) b.mode = (b.mode + 1) % S.modes.length; break
    case 'KeyT': if (!repeat) b.dsc = (b.dsc + 1) % S.dscModes.length; break
    case 'KeyG': if (!repeat) b.creep = !b.creep; break
    case 'KeyM': if (!repeat) { b.manual = !b.manual; b.paddle = 0 } break
    case 'KeyZ':
    case 'KeyX':
      if (!repeat && b.gear > 0) { b.manual = true; b.paddle = code === 'KeyX' ? 1 : -1 }
      break
    default: return false
  }
  return true
}

export const createBox = (rnd = Math.random, spec = 'm5') => {
  const S = drivetrain(spec)
  return {
    spec: S.id, mode: S.defaultMode, dsc: 0, creep: false, manual: false, paddle: 0, kick: 0, corner: 0,
    charge: S.hybrid ? .8 : 0, electric: false, boost: 0, bov: 0, motor: 0, regen: 0, cut: 0, shiftKick: 0,
    gear: 1, age: 1, rpm: S.idle, pedal: 0, load: 0, drive: 0, launch: false,
    duration: 0, fromRpm: S.idle, down: false, shiftLoad: 0, torque: 1, blip: 0,
    heat: .25, history: 0, gas: false, overrun: 0, wait: 0, cluster: 0, fuel: 0,
    bangs: 0, bangAge: 1, intensity: 0, thump: false, rnd,
  }
}

function bang(box, intensity, thump) {
  box.bangs++
  box.bangAge = 0
  box.intensity = intensity
  box.thump = thump
}

function exhaust(b, S, gas, kmh, dt) {
  // Retain the previous pull for a moment. A dab of throttle leaves little
  // fuel in the pipes. Heat builds faster under load and cools slowly.
  const load = b.electric ? 0 : b.load * (1 - b.cut)
  b.heat += (.14 + .86 * load - b.heat) * (1 - Math.exp(-dt / (load > .5 ? 13 : 60)))
  // Turbo blow-off / flutter on lift-off from boost (pure turbo ICE)
  if (!S.hybrid && b.gas && !gas && b.boost > .35 && b.rpm > 2300) {
    b.bov = Math.max(b.bov, Math.min(1, b.boost * (b.rpm / S.redline) * 1.15))
  } else {
    b.bov = Math.max(0, b.bov - dt * 2.6)
  }
  const modeExhaust = S.hybrid ? 1 : (b.mode === 1 ? 1.15 : .35)
  const minRpm = S.hybrid ? 2500 : 2300
  if (!b.electric && b.gas && !gas && kmh > 15 && b.rpm > minRpm) {
    b.fuel = b.history * (.18 + .82 * b.heat) * unit((b.rpm - (minRpm - 300)) / 3600) * modeExhaust
    if (b.rnd() < .9 * Math.sqrt(Math.min(1, b.fuel))) {
      b.overrun = S.overrun * (.3 + .7 * Math.min(1, b.fuel))
      b.wait = .06 + .16 * b.rnd()
      b.cluster = 0
    }
  }
  b.history += (load - b.history) * (1 - Math.exp(-dt * 3))
  b.gas = gas
  if (b.electric || gas || b.rpm < 1800 || kmh < 10) b.overrun = 0
  if (b.overrun <= 0) return
  b.overrun = Math.max(0, b.overrun - dt)
  b.wait -= dt
  if (b.wait > 0 || b.overrun <= 0) return
  const small = b.cluster > 0
  if (small) b.cluster--
  else if (b.rnd() < (S.hybrid ? .34 : .42)) b.cluster = 1 + Math.floor(2 * b.rnd())
  const strength = (.18 + .72 * Math.min(1, b.fuel)) * (.55 + .45 * b.rnd()) * (.4 + .6 * b.overrun / S.overrun)
  bang(b, strength * (small ? .45 : 1), false)
  b.wait = b.cluster ? .045 + .04 * b.rnd() : .15 + .32 * b.rnd()
}

function shift(b, S, next) {
  const lower = Math.min(next, b.gear)
  b.down = next < b.gear
  b.shiftLoad = b.pedal
  const modeScale = S.hybrid ? (1.39 - .2 * b.mode) : (1.28 - .28 * b.mode)
  b.duration = S.shiftTimes[lower - 1] * modeScale + (b.down ? .052 : 0) + .09 * (1 - b.pedal)
  b.fromRpm = b.rpm
  b.gear = next
  b.age = 0
  if (!b.electric && !b.down && b.pedal > .72 && (S.hybrid || b.mode === 1 || b.pedal > .88)) {
    bang(b, b.pedal * (.77 + .23 * b.rnd()) * (S.hybrid || b.mode === 1 ? 1 : .55), true)
  }
  if (!S.hybrid && !b.down && b.boost > .45) b.bov = Math.max(b.bov, b.boost * .75)
}

// f is signed pedal demand. Holding the handbrake and full throttle at
// rest preloads the clutch. A normal start never uses launch RPM.
export function boxStep(b, kmh, f, dt, handbrake = false, wheelSlipKmh = 0) {
  const S = drivetrain(b.spec)
  b.age += dt
  b.bangAge += dt
  const back = kmh < -.5 || (f < 0 && kmh <= .5)
  const demand = unit(back ? -f : f)
  const staging = handbrake && kmh >= 0 && kmh < .5 && demand > .9
  // Rate-limit the first part of a keyboard start, easing into full power.
  const slow = !back && !staging && demand > .5 ? unit(1 - kmh / 40) : 0
  const rise = S.hybrid
    ? (b.mode === 0 ? .7 : b.mode === 1 ? 1.65 : 3.2)
    : (b.mode === 0 ? 1.15 : 2.55)
  const step = (demand - b.pedal) * (1 - Math.exp(-dt / (demand > b.pedal ? .145 : .06)))
  b.pedal += Math.min(step, dt * (rise + (1 - slow) ** 2 * 6))
  b.kick = demand > .76 ? b.kick + dt : 0
  // Hysteresis keeps the M5's V8 running after a hard pull until the next stop; pure ICE cars stay ICE.
  if (!S.hybrid || staging || b.manual || b.mode === 2 || demand > .42 || kmh > 55 || b.charge < .05) b.electric = false
  else if (kmh >= 0 && kmh < 2 && demand > 0 && b.charge > .08) b.electric = true
  const paddle = b.paddle
  b.paddle = 0
  if (staging && b.rpm > S.launch - 80) b.launch = true
  if (demand < .9 || back || kmh > 29) b.launch = false
  if (back || b.gear < 0 || kmh < .5) {
    b.gear = back ? -1 : 1
    b.duration = 0
  } else if (b.age >= Math.max(S.settle, b.duration)) {
    const g = b.gear, rpm = rpmAt(kmh, g, S)
    const base = S.hybrid ? (1450 + 800 * b.mode) : (1550 + 1000 * b.mode)
    const up = base + (S.shiftUp - base) * Math.max(demand, b.pedal)
    const down = f < 0 ? S.downBrake : demand > .76 ? S.idle : S.downIdle
    const lower = rpmAt(kmh, g - 1, S)
    if (b.manual && !b.launch) {
      if (paddle > 0 && g < S.ratios.length && rpmAt(kmh, g + 1, S) >= S.idle) shift(b, S, g + 1)
      else if (paddle < 0 && g > 1 && lower < S.redline - 150) shift(b, S, g - 1)
    } else if (b.corner < .62 || rpm >= S.shiftUp || rpm < S.idle) {
      const kickWait = S.hybrid ? (.32 - .09 * b.mode) : (.28 - .11 * b.mode)
      if (demand && rpm >= up && g < S.ratios.length) shift(b, S, g + 1)
      else if (g > 1 && (rpm < down || b.kick > kickWait) &&
        lower < (demand ? up * .9 : S.kickdown)) shift(b, S, g - 1)
    }
  }

  const phase = b.duration ? unit(b.age / b.duration) : 1
  const pulse = phase < 1 ? Math.sin(Math.PI * phase) : 0
  b.torque = 1 - pulse ** 3 * (.17 + .65 * b.shiftLoad)
  b.blip = b.down ? pulse * (S.hybrid ? .52 : .6) : 0
  b.shiftKick = !b.down && b.shiftLoad > .72 ? pulse ** 3 * b.shiftLoad : 0
  // Boost builds under throttle; M5 pairs its V8 with immediate electric torque fill,
  // while the Supra delivers pure turbocharged inline-6 punch.
  const boostTarget = b.electric ? 0 : b.pedal
  const boostTau = S.hybrid ? .22 : (boostTarget > b.boost ? .25 : .15)
  b.boost += (boostTarget - b.boost) * (1 - Math.exp(-dt / boostTau))
  const rpm = rpmAt(kmh, b.gear, S)
  const lug = b.gear > 1 ? .7 * unit(1 - rpm / (S.hybrid ? 3000 : 2600)) : 0
  if (S.hybrid) {
    const assist = unit((b.charge - .02) / .03)
    const motorShare = b.electric ? 1 : .22
    b.motor = handbrake || !demand ? 0 : b.pedal * motorShare * assist
    const engine = b.electric ? 0 : .78 * b.pedal * (.72 + .28 * b.boost)
    b.drive = handbrake || !demand ? 0 : engine * b.torque * (1 - lug) + b.motor
  } else {
    b.motor = 0
    const engine = b.pedal * (.66 + .34 * b.boost)
    b.drive = handbrake || !demand ? 0 : engine * b.torque * (1 - lug)
  }
  if (b.manual && !back && rpm >= S.redline) b.drive = b.motor = 0
  b.load = unit(b.pedal * b.torque + b.blip)
  const floor = staging || b.launch ? S.launch : S.idle + b.pedal * (back ? 650 : 1050)
  // A spinning driven axle flares engine revs without ordering a shift.
  const coupled = Math.max(floor, rpm + rpmAt(wheelSlipKmh * .55, b.gear, S))
  if (b.duration && b.age - dt < b.duration) {
    const blend = phase * phase * (3 - 2 * phase)
    b.rpm = b.fromRpm + (coupled - b.fromRpm) * blend + b.blip * (S.hybrid ? 480 : 560)
  } else {
    const tau = staging ? .17 : kmh < 14 ? .11 : .04
    b.rpm += (coupled - b.rpm) * (1 - Math.exp(-dt / tau))
  }
  b.rpm = Math.max(S.idle, Math.min(S.redline, b.rpm))
  if (b.rpm < S.idle + .5) b.rpm = S.idle
  exhaust(b, S, !b.electric && !back && demand > 0, kmh, dt)
  return b
}
