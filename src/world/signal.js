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

// Actuated green (want: [phase 0, phase 1], how much traffic waits or comes up to each phase's stop lines now; left
// out, the cycle runs on the clock alone): a green lasts at least MIN_GREEN, then
// - ends early (gaps out) once nothing more comes on it while the other phase has traffic waiting;
// - is held past its time while its queue has more than CLEARED left in it, so the line clears (up to MAX_GREEN), and
//   for as long as nothing waits on the other phase (no one to switch for)
export const MIN_GREEN = 6, MAX_GREEN = [32, 26], CLEARED = 1
// the phase green at tau, or -1
const greenAt = tau => phaseState(tau, 0) === 'g' ? 0 : phaseState(tau, 1) === 'g' ? 1 : -1

// on by dt; busy: is anyone in the junction box now. Holds at the end of an all-red while busy (held: for how long).
// sig.gt: how long the phase now green has been green
export function stepSignal(sig, dt, busy, want) {
  const g = greenAt(sig.tau)
  sig.gt = g >= 0 && g === sig.gph ? (sig.gt ?? 0) + dt : g >= 0 ? dt : 0
  sig.gph = g
  if (want && g >= 0) {
    const start = g ? ENDS[0] : 0, end = start + GREEN[g], mine = want[g], other = want[1 - g]
    if (sig.gt >= MIN_GREEN && mine <= 0 && other > 0) { sig.tau = end; sig.held = 0; return sig }
    if (sig.tau + dt >= end && (other <= 0 || (mine > CLEARED && sig.gt < MAX_GREEN[g]))) { sig.tau = Math.max(sig.tau, end - 1e-3); sig.held = 0; return sig }
  }
  let tau = sig.tau + dt
  let hold = false
  if (busy && sig.held < HOLD_MAX) for (const e of ENDS) {
    if (sig.tau < e && tau >= e) { tau = e - 1e-6; hold = true; break }
  }
  sig.held = hold ? sig.held + dt : 0
  sig.tau = tau >= CYCLE ? tau - CYCLE : tau
  return sig
}

// how much traffic comes up to a way in, counted from the vehicles vs ({ x, z, hx, hz, w }: w how much one counts, a
// bus or truck more than a car). The way in is a list of pieces back along its road from the stop line (each { x, z,
// tx, tz, len }: its end nearer the junction, the direction traffic comes in, and its length back from there): a vehicle
// counts once, on any piece, within lat of its middle, heading in
export function approachLoad(way, vs, lat = 4.5) {
  let n = 0
  for (const v of vs) for (const q of way) {
    const dx = v.x - q.x, dz = v.z - q.z, along = -(dx * q.tx + dz * q.tz), side = Math.abs(dx * q.tz - dz * q.tx)
    if (along > -1 && along < q.len && side < lat && v.hx * q.tx + v.hz * q.tz > .6) { n += v.w ?? 1; break }
  }
  return n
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
