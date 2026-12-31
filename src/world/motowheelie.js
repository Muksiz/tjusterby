// Motorcycle wheelie on Shift (BMW S1000RR): holding Shift while rolling or accelerating pops the front wheel cleanly
// up to a lively balance point and holds it smoothly until Shift is released, brakes are applied, or speed drops off.
// Used by world/firstperson.js, drawn by assets/vehicles/s1000rr.js (q.up: front pitch angle in radians).
// No DOM, no three.js (tests/s1000rr.test.js).
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// target: steady balance-point angle (~39 deg), max: hard-throttle surge cap (~47 deg),
// from: minimum forward speed (world units/s) to initiate without gas, gasFrom: with gas held, keep: to hold it up.
export const MOTO_WHEELIE = { target: .68, max: .82, from: 1.0, gasFrom: .15, keep: .45 }

// One frame of motorcycle wheelie dynamics.
// q: car state (uses q.up, q.upV, q.v, q.accel, q.wheelieT).
// held: Shift pressed; braking: S or Space braking; gas: 0..1 forward throttle; dt: seconds;
// out: { land } (front wheel touchdown speed > 0 on the frame it hits the tarmac).
export function stepMotoWheelie(q, held, braking, gas, dt, out, shifting = false) {
  out.land = 0
  if (!(dt > 0)) return
  const speed = q.v
  const canStart = speed > MOTO_WHEELIE.from || (gas > .2 && speed > MOTO_WHEELIE.gasFrom)
  const pull = held && !braking && !q.crashed && (q.up > .02 ? speed > MOTO_WHEELIE.keep : canStart)
  if (!pull && q.up <= 0) {
    q.up = q.upV = 0
    q.wheelieT = 0
    return
  }
  if (pull) {
    q.wheelieT = (q.wheelieT || 0) + dt
    // High-speed aero downforce gently lowers the nose above ~180 km/h (37 units/s) for a realistic superbike stance.
    const aero = 1 - .26 * clamp((speed - 36) / 28, 0, 1)
    const surge = clamp(gas, 0, 1) * .10 + clamp((q.accel || 0) / 10, 0, 1) * .06
    const sway = q.up > .35 ? Math.sin(q.wheelieT * 3.2) * .022 : 0
    // Brief realistic pitch dip during a quickshifter ignition cut mid-wheelie, then surges right back up
    const shiftDip = shifting ? -.055 : 0
    const goal = clamp((MOTO_WHEELIE.target + surge) * aero + sway + shiftDip, .36, MOTO_WHEELIE.max)
    // Snappy initial torque pop off the tarmac, smoothly damped into the balance point without looping out.
    const err = goal - q.up
    const popGain = 3.8 + (2.6 + clamp(gas, 0, 1) * 1.1) * Math.exp(-3.4 * q.up)
    const want = err > 0 ? Math.min(3.0, err * popGain) : err * (shifting ? 4.2 : 2.8)
    q.upV += (want - q.upV) * (1 - Math.exp(-dt * 12))
    q.up = clamp(q.up + q.upV * dt, 0, MOTO_WHEELIE.max)
  } else {
    q.wheelieT = 0
    // Gravity brings the nose back down; rear/front braking pulls it down faster.
    const g = braking ? 6.8 : 3.9
    q.upV = Math.max(-4.5, q.upV - g * dt)
    q.up += q.upV * dt
    if (q.up <= 0) {
      if (q.upV < -.05) out.land = -q.upV
      q.up = q.upV = 0
    }
  }
}
