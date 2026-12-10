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

// Room past a light (vehicles.js roomPast, and the cars at a lit junction): does something at (m.x, m.z), heading (m.hx,
// m.hz), take the room at the point (x, z) on the way out, for one going (fx, fz) there? A truck or bus (m.half long and
// m.hw wide either side of its middle) where its body covers the point; a car (r: how near counts) standing there. Only
// what goes the same way or across counts: one coming the other way is in the other lane, however close the two lanes
// run in the junction's mouth (two buses facing each other across a junction would otherwise each wait for the other)
export const ONCOMING = -.5
export function moverTakes(x, z, fx, fz, m) {
  if (m.hx * fx + m.hz * fz < ONCOMING) return false
  const dx = x - m.x, dz = z - m.z
  return Math.abs(dx * m.hx + dz * m.hz) < m.half + .5 && Math.abs(dx * m.hz - dz * m.hx) < m.hw + .3
}
export const carTakes = (x, z, fx, fz, c, r) => c.hx * fx + c.hz * fz >= ONCOMING && Math.abs(c.x - x) < r && Math.abs(c.z - z) < r

// Two of the player's vehicles each held up by the other (a.heldBy is b, b.heldBy is a), coming towards each other (dot:
// how far their headings agree, below MEET_DOT): they are meeting, each in its own lane, and only the corners of their
// long boxes swing across the middle of a bend (vehicles.js pathClear then looks only at the other's middle line)
export const MEET_DOT = -.3
export const oncomingMutual = (a, b, dot) => !!a && !!b && a !== b && dot < MEET_DOT && a.heldBy === b && b.heldBy === a
