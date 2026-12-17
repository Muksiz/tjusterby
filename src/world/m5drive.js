// The M5's drivetrain (G90): the 8-speed automatic and how hard it pulls, in real units. No DOM, no three.js.
// Figures it is fitted to (tests/m5drive.test.js): 0–100 km/h in 3.5 s, 0–200 in 10.9 s, top speed 305 km/h (limited,
// with the M Driver's Package).
export const RATIOS = [5.0, 3.2, 2.143, 1.72, 1.313, 1.0, .823, .64]
export const M5 = {
  top: 305, final: 3.15, wheel: 2.32, idle: 750, redline: 7200, shiftUp: 7000, kickdown: 6300, downIdle: 1600,
  downBrake: 2800, launch: 3200, settle: .3, overrun: 1.5,
  // mass with a driver (kg), power at the wheels (W), the most the tyres take from a standstill (m/s²),
  // rolling resistance (N) and air drag (N per (m/s)²)
  mass: 2510, power: 449e3, grip: 8.52, roll: 250, drag: .44,
}

export const rpmAt = (kmh, gear) => Math.abs(kmh) / 3.6 / M5.wheel * RATIOS[Math.max(1, gear) - 1] * M5.final * 60

// Tractive effort scales with the pedal. Drag and rolling resistance do not.
export function pull(kmh, pedal = 1) {
  if (kmh >= M5.top && pedal >= .999) return 0
  const v = Math.abs(kmh) / 3.6
  return pedal * Math.min(M5.grip, M5.power / (M5.mass * Math.max(v, 1))) - (M5.roll + M5.drag * v * v) / M5.mass
}

// Ratios engage at the start of a shift. Clutch torque and engine speed
// then converge over the shift, keeping the road speed continuous.
const SHIFT = [.164, .148, .134, .124, .116, .11, .106]
const unit = x => Math.min(1, Math.max(0, x))
// Separate driver settings. The default is Sport with stability control.
export const MODES = ['Comfort', 'Sport', 'Sport Plus']
export const DSC = ['DSC ON', 'M Dynamic', 'DSC OFF']
export function driveKey(b, code, repeat = false) {
  switch (code) {
    case 'KeyV': if (!repeat) b.mode = (b.mode + 1) % MODES.length; break
    case 'KeyT': if (!repeat) b.dsc = (b.dsc + 1) % DSC.length; break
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

export const createBox = (rnd = Math.random) => ({
  mode: 1, dsc: 0, creep: false, manual: false, paddle: 0, kick: 0, corner: 0,
  charge: .8, electric: false, boost: 0, motor: 0, regen: 0, cut: 0, shiftKick: 0,
  gear: 1, age: 1, rpm: M5.idle, pedal: 0, load: 0, drive: 0, launch: false,
  duration: 0, fromRpm: M5.idle, down: false, shiftLoad: 0, torque: 1, blip: 0,
  heat: .25, history: 0, gas: false, overrun: 0, wait: 0, cluster: 0, fuel: 0,
  bangs: 0, bangAge: 1, intensity: 0, thump: false, rnd,
})

function bang(box, intensity, thump) {
  box.bangs++
  box.bangAge = 0
  box.intensity = intensity
  box.thump = thump
}

function exhaust(b, gas, kmh, dt) {
  // Retain the previous pull for a moment. A dab of throttle leaves little
  // fuel in the pipes. Heat builds faster under load and cools slowly.
  const load = b.electric ? 0 : b.load * (1 - b.cut)
  b.heat += (.14 + .86 * load - b.heat) * (1 - Math.exp(-dt / (load > .5 ? 13 : 60)))
  if (!b.electric && b.gas && !gas && kmh > 15 && b.rpm > 2500) {
    b.fuel = b.history * (.18 + .82 * b.heat) * unit((b.rpm - 2200) / 3600)
    if (b.rnd() < .9 * Math.sqrt(b.fuel)) {
      b.overrun = M5.overrun * (.3 + .7 * b.fuel)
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
  else if (b.rnd() < .34) b.cluster = 1 + Math.floor(2 * b.rnd())
  const strength = (.18 + .72 * b.fuel) * (.55 + .45 * b.rnd()) * (.4 + .6 * b.overrun / M5.overrun)
  bang(b, strength * (small ? .45 : 1), false)
  b.wait = b.cluster ? .045 + .04 * b.rnd() : .15 + .32 * b.rnd()
}

function shift(b, next) {
  const lower = Math.min(next, b.gear)
  b.down = next < b.gear
  b.shiftLoad = b.pedal
  b.duration = SHIFT[lower - 1] * (1.39 - .2 * b.mode) + (b.down ? .052 : 0) + .09 * (1 - b.pedal)
  b.fromRpm = b.rpm
  b.gear = next
  b.age = 0
  if (!b.electric && !b.down && b.pedal > .72) bang(b, b.pedal * (.77 + .23 * b.rnd()), true)
}

// f is signed pedal demand. Holding the handbrake and full throttle at
// rest preloads the clutch. A normal start never uses launch RPM.
export function boxStep(b, kmh, f, dt, handbrake = false, wheelSlipKmh = 0) {
  b.age += dt
  b.bangAge += dt
  const back = kmh < -.5 || (f < 0 && kmh <= .5)
  const demand = unit(back ? -f : f)
  const staging = handbrake && kmh >= 0 && kmh < .5 && demand > .9
  // Rate-limit the first part of a keyboard start, easing into full power.
  const slow = !back && !staging && demand > .5 ? unit(1 - kmh / 40) : 0
  const rise = b.mode === 0 ? .7 : b.mode === 1 ? 1.65 : 3.2
  const step = (demand - b.pedal) * (1 - Math.exp(-dt / (demand > b.pedal ? .145 : .06)))
  b.pedal += Math.min(step, dt * (rise + (1 - slow) ** 2 * 6))
  b.kick = demand > .76 ? b.kick + dt : 0
  // Hysteresis keeps the V8 running after a hard pull until the next stop.
  if (staging || b.manual || b.mode === 2 || demand > .42 || kmh > 55 || b.charge < .05) b.electric = false
  else if (kmh >= 0 && kmh < 2 && demand > 0 && b.charge > .08) b.electric = true
  const paddle = b.paddle
  b.paddle = 0
  if (staging && b.rpm > M5.launch - 80) b.launch = true
  if (demand < .9 || back || kmh > 29) b.launch = false
  if (back || b.gear < 0 || kmh < .5) {
    b.gear = back ? -1 : 1
    b.duration = 0
  } else if (b.age >= Math.max(M5.settle, b.duration)) {
    const g = b.gear, rpm = rpmAt(kmh, g)
    const base = 1450 + 800 * b.mode
    const up = base + (M5.shiftUp - base) * Math.max(demand, b.pedal)
    const down = f < 0 ? M5.downBrake : demand > .76 ? M5.idle : M5.downIdle
    const lower = rpmAt(kmh, g - 1)
    if (b.manual && !b.launch) {
      if (paddle > 0 && g < RATIOS.length && rpmAt(kmh, g + 1) >= M5.idle) shift(b, g + 1)
      else if (paddle < 0 && g > 1 && lower < M5.redline - 150) shift(b, g - 1)
    } else if (b.corner < .62 || rpm >= M5.shiftUp || rpm < M5.idle) {
      if (demand && rpm >= up && g < RATIOS.length) shift(b, g + 1)
      else if (g > 1 && (rpm < down || b.kick > .32 - .09 * b.mode) &&
        lower < (demand ? up * .9 : M5.kickdown)) shift(b, g - 1)
    }
  }

  const phase = b.duration ? unit(b.age / b.duration) : 1
  const pulse = phase < 1 ? Math.sin(Math.PI * phase) : 0
  b.torque = 1 - pulse ** 3 * (.17 + .65 * b.shiftLoad)
  b.blip = b.down ? pulse * .52 : 0
  b.shiftKick = !b.down && b.shiftLoad > .72 ? pulse ** 3 * b.shiftLoad : 0
  // Motor torque is immediate and stays available through clutch changes.
  // Combined output is already included in the fitted full-power curve.
  const assist = unit((b.charge - .02) / .03)
  b.boost += ((b.electric ? 0 : b.pedal) - b.boost) * (1 - Math.exp(-dt / .22))
  const motorShare = b.electric ? 1 : .22
  b.motor = handbrake || !demand ? 0 : b.pedal * motorShare * assist
  const engine = b.electric ? 0 : .78 * b.pedal * (.72 + .28 * b.boost)
  // Lugging in a tall gear costs wheel torque. Keep the motor available.
  const rpm = rpmAt(kmh, b.gear)
  const lug = b.gear > 1 ? .7 * unit(1 - rpm / 3000) : 0
  b.drive = handbrake || !demand ? 0 : engine * b.torque * (1 - lug) + b.motor
  if (b.manual && !back && rpm >= M5.redline) b.drive = b.motor = 0
  b.load = unit(b.pedal * b.torque + b.blip)
  const floor = staging || b.launch ? M5.launch : M5.idle + b.pedal * (back ? 650 : 1050)
  // A spinning driven axle flares engine revs without ordering a shift.
  const coupled = Math.max(floor, rpm + rpmAt(wheelSlipKmh * .55, b.gear))
  if (b.duration && b.age - dt < b.duration) {
    const blend = phase * phase * (3 - 2 * phase)
    b.rpm = b.fromRpm + (coupled - b.fromRpm) * blend + b.blip * 480
  } else {
    const tau = staging ? .17 : kmh < 14 ? .11 : .04
    b.rpm += (coupled - b.rpm) * (1 - Math.exp(-dt / tau))
  }
  b.rpm = Math.max(M5.idle, Math.min(M5.redline, b.rpm))
  if (b.rpm < M5.idle + .5) b.rpm = M5.idle
  exhaust(b, !b.electric && !back && demand > 0, kmh, dt)
  return b
}
