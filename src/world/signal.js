// The traffic lights' cycle (lights.js draws them, vehicles.js keeps to them), with no three.js so it can be tested.
// One cycle per junction in two phases: the through road (phase 0, both ways), then the other road (phase 1), each
// green, amber, then red all round. The all-red before a green is held while the junction box still has someone in it
// (busy), up to HOLD_MAX seconds, so nothing that came in late is still crossing when the other way gets green
export const GREEN = [15, 12], AMBER = 3, ALLRED = 1.5, HOLD_MAX = 20
export const CYCLE = GREEN[0] + GREEN[1] + 2 * (AMBER + ALLRED)
// where each all-red ends (the next green starts): before phase 1, and at the end of the cycle before phase 0
const ENDS = [GREEN[0] + AMBER + ALLRED, CYCLE]

// 'g', 'y' or 'r' for phase ph at tau seconds into the cycle
export function phaseState(tau, ph) {
  tau = ((tau % CYCLE) + CYCLE) % CYCLE
  const u = tau - (ph ? ENDS[0] : 0)
  return u >= 0 && u < GREEN[ph] ? 'g' : u >= GREEN[ph] && u < GREEN[ph] + AMBER ? 'y' : 'r'
}

// a new signal, off seconds into its cycle
export const newSignal = (off = 0) => ({ tau: ((off % CYCLE) + CYCLE) % CYCLE, held: 0 })

// on by dt; busy: is anyone in the junction box now. Holds at the end of an all-red while busy (held: for how long)
export function stepSignal(sig, dt, busy) {
  let tau = sig.tau + dt
  let hold = false
  if (busy && sig.held < HOLD_MAX) for (const e of ENDS) {
    if (sig.tau < e && tau >= e) { tau = e - 1e-6; hold = true; break }
  }
  sig.held = hold ? sig.held + dt : 0
  sig.tau = tau >= CYCLE ? tau - CYCLE : tau
  return sig
}
