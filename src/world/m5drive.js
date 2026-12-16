// The M5's drivetrain (G90): the 8-speed automatic and how hard it pulls, in real units. No DOM, no three.js.
// Figures it is fitted to (tests/m5drive.test.js): 0–100 km/h in 3.5 s, 0–200 in 10.9 s, top speed 305 km/h (limited,
// with the M Driver's Package).
export const RATIOS = [5.0, 3.2, 2.143, 1.72, 1.313, 1.0, .823, .64]
export const M5 = {
  top: 305, final: 3.15, wheel: 2.32, idle: 750, redline: 7200, shiftUp: 7000, kickdown: 6300, downIdle: 1600,
  downBrake: 2800, launch: 3200, shiftTime: .12, settle: .3,
  // mass with a driver (kg), power at the wheels (W), the most the tyres take from a standstill (m/s²),
  // rolling resistance (N) and air drag (N per (m/s)²)
  mass: 2510, power: 455e3, grip: 9, roll: 250, drag: .44,
}

export const rpmAt = (kmh, gear) => Math.abs(kmh) / 3.6 / M5.wheel * RATIOS[Math.max(1, gear) - 1] * M5.final * 60

// full throttle's acceleration (m/s²) at kmh
export function pull(kmh) {
  if (kmh >= M5.top) return 0
  const v = Math.abs(kmh) / 3.6
  return Math.min(M5.grip, M5.power / (M5.mass * Math.max(v, 1))) - (M5.roll + M5.drag * v * v) / M5.mass
}

// gear: -1 reverse, else 1..8; age: s since the last change; shifts: how many so far; up: whether the last was up
export const createBox = () => ({ gear: 1, age: 1, shifts: 0, up: true, rpm: M5.idle })

// one frame of the gearbox at kmh (below 0 backing), with throttle f (1 gas, -1 brake, 0 neither)
export function boxStep(box, kmh, f, dt) {
  box.age += dt
  const back = kmh < -.5 || (f < 0 && kmh <= .5)
  if (back) box.gear = -1
  else if (box.gear < 0) box.gear = 1
  else if (box.age >= M5.settle) {
    const g = box.gear, rpm = rpmAt(kmh, g)
    let next = g
    if (f > 0 && rpm >= M5.shiftUp && g < RATIOS.length) next = g + 1
    else if (g > 1) {
      // (with the gas down it takes the lower gear as soon as that one is well short of the red line)
      if (f > 0 ? rpmAt(kmh, g - 1) < M5.kickdown : rpm < (f < 0 ? M5.downBrake : M5.downIdle) && rpmAt(kmh, g - 1) < M5.kickdown) next = g - 1
    }
    if (next !== g) { box.up = next > g; box.gear = next; box.age = 0; box.shifts++ }
  }
  // (below the speed where the gear would turn it faster, the clutch slips: idle, or the launch's revs with the gas down)
  const throttle = box.gear < 0 ? f < 0 : f > 0
  box.rpm = Math.min(M5.redline, Math.max(rpmAt(kmh, box.gear), throttle ? M5.launch : M5.idle))
  return box
}
