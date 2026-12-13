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
//   for as long as nothing waits on the other phase (no one to switch for).
// With the last-car rule (markGreen, greenStep below) the queue on the green phase is what is still to go of the cars
// let go this green: it turns amber as the last of them leaves the junction
export const MIN_GREEN = 6, MAX_GREEN = [45, 40], CLEARED = 0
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

// The streets in a light's through phase (phase 0): the through street, and where it ends at the junction, the street
// that carries straight on from it (on the map a road can change its name at a light: Helsingforsvägen
// going on as Nya Borgåvägen; run apart, the traffic going straight on would wait with the side road's). arms: the ways
// out of the junction, { id, a: their direction in radians }; straight: how far off straight on (radians) still counts
export const STRAIGHT = 45 * Math.PI / 180
export function mainStreets(arms, thru, straight = STRAIGHT) {
  const main = new Set([thru]), own = arms.filter(a => a.id === thru)
  if (own.length !== 1) return main
  let best = null, bd = straight
  for (const a of arms) {
    if (a.id === thru) continue
    // (how far from opposite it points)
    const off = Math.abs(Math.PI - Math.abs(((a.a - own[0].a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI))
    if (off < bd) { bd = off; best = a.id }
  }
  if (best != null) main.add(best)
  return main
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

// Lights close together along a path (lights.js onPath: [{ light, s }], light.stop its box's half size): the next
// light from X the way dir goes, and how much room the stretch between the two boxes leaves ({ X, room }), or null
export function nextLight(Xs, X, dir) {
  let best = null, bd = Infinity
  for (const Y of Xs) { const d = (Y.s - X.s) * dir; if (Y !== X && d > 0 && d < bd) { bd = d; best = Y } }
  return best ? { X: best, room: bd - X.light.stop - best.light.stop } : null
}
// May something len long go through the light X on green, the way dir goes? Not when the next light is so close that
// it can't stand clear of X's box while that one is red (next: nextLight; red: is the next red or amber for it): it
// would be left standing in X's box, where it holds up X's all-red and the other way (K8 and K7 on r0 in Borgå)
export const linkClear = (next, len, red) => !next || next.room > len + LINK_SPARE || !red
export const LINK_SPARE = 2
// A short stretch from the last light (room between the boxes less than this many lengths of the vehicle): a truck or
// bus waits at the car's stop line there, not further back (vehicles.js LIGHT_BACK), so it leaves the box behind clear
export const SHORT_LINK = 1.6

// One light of a group on one clock (lights.js: K8, K7 and K5 on r0 in Borgå), its other road's phase skipped when
// nobody waits there: as the group's through-road green ends (wasG0: it was green a moment ago, g0: is it now), a light
// with no one on its own other road (side: how many wait or come up there) keeps its through road green until the
// group's through road is green again, rather than turn it red for an empty side road while the group serves another
// light's. One who comes up to it meanwhile waits for the next cycle. Returns whether it skips now.
// rival: the queue on the other road of a light of the group so close on the through road (closer than RIVAL_R) that
// what it lets out on to the through road fills the stretch between them in a moment (r9 at K8, for K7). With a
// smaller queue than that one this light skips too, so its through road takes what the rival lets out rather than
// stop it in the rival's box; its own queue grows until it is the bigger one, and then it has its turn
export const RIVAL_R = 40
export function skipSide(skip, wasG0, g0, side, rival = 0) {
  if (g0) return false
  if (wasG0) return side <= 0 || side < rival
  return skip
}
// a phase's state at a light that skips its other road (skipSide): the through road green, the other red
export const skippedState = ph => ph === 0 ? 'g' : 'r'

// ----- the last car -----
// As a phase turns green each of its ways in has its queue (queueOn: from the stop line back, each within QUEUE_GAP of the
// one before), and the last of each queue is marked: those cars go (fate go), and the green lasts until every one of
// them has left the junction (greenStep's count, the phase's want: stepSignal ends the green at 0). One who comes up
// behind meanwhile: with more than LAST_LEFT still to go it is marked the new last of its way and goes too, at most
// LAST_EXT times a way each green; otherwise it takes the light as turning amber and stops (fate stop, lights.stop),
// and waits for the next green. With nobody waiting on the other road nobody is stopped: the green just stays.
// ways: [{ way, x, z, stop }] (each way in of the phase, at the light it leads to: x, z its middle, stop its box);
// vs: the vehicles ({ x, z, hx, hz, ref? }: ref, or the object itself, is who it is)
export const QUEUE_HEAD = 15, QUEUE_GAP = 12, LAST_LEFT = 3, LAST_EXT = 2
const who = v => v.ref ?? v
// how far back from the stop line a vehicle on the way in is (along its pieces), or null: not on it, heading in
export function wayPos(way, v, lat = 4.5) {
  let back = 0
  for (const q of way) {
    const dx = v.x - q.x, dz = v.z - q.z, along = -(dx * q.tx + dz * q.tz), side = Math.abs(dx * q.tz - dz * q.tx)
    if (along > -1 && along < q.len && side < lat && v.hx * q.tx + v.hz * q.tz > .6) return back + Math.max(0, along)
    back += q.len
  }
  return null
}
// the queue on a way in, nearest the stop line first: [{ v, d }]
export function queueOn(way, vs) {
  const on = []
  for (const v of vs) { const d = wayPos(way, v); if (d != null) on.push({ v, d }) }
  on.sort((a, b) => a.d - b.d)
  const out = []
  for (const o of on) { if (out.length ? o.d - out.at(-1).d > QUEUE_GAP : o.d > QUEUE_HEAD) break; out.push(o) }
  return out
}
// a new green for phase ph: its ways' queues go, the last of each marked
export function markGreen(ph, ways, vs) {
  const G = { ph, fate: new Map(), ext: ways.map(() => 0), last: ways.map(() => null) }
  ways.forEach((w, i) => { for (const { v } of queueOn(w.way, vs)) { G.fate.set(who(v), { go: true, w: i }); G.last[i] = who(v) } })
  return G
}
// on a frame of the green: who has left the junction (off its way in and out of the box), who comes up and whether it
// goes, and how many still go (the phase's want). other: the traffic waiting on the other road
// (at: who is where this frame, refilled each call: not kept past it)
const _at = new Map()
export function greenStep(G, ways, vs, other) {
  const at = _at
  at.clear()
  for (const v of vs) at.set(who(v), v)
  let left = 0
  for (const [id, f] of G.fate) {
    if (!f.go) continue
    const v = at.get(id), w = ways[f.w]
    if (!v || !w || (wayPos(w.way, v) == null && Math.hypot(v.x - w.x, v.z - w.z) > w.stop)) { G.fate.delete(id); continue }
    left++
  }
  if (other <= 0) for (const [id, f] of G.fate) if (!f.go) G.fate.delete(id)
  ways.forEach((w, i) => {
    const on = []
    for (const v of vs) { if (G.fate.has(who(v))) continue; const d = wayPos(w.way, v); if (d != null) on.push({ v, d }) }
    on.sort((a, b) => a.d - b.d)
    for (const { v } of on) {
      const go = other <= 0 || (left > LAST_LEFT && G.ext[i] < LAST_EXT)
      if (go && other > 0) { G.ext[i]++; G.last[i] = who(v) }
      G.fate.set(who(v), { go, w: i })
      if (go) left++
    }
  })
  return left
}
// is v told to stop at a green (it came up too late: greenStep)?
export const toldStop = (G, ph, v) => !!G && G.ph === ph && G.fate.get(v)?.go === false

// A bend too tight for two big vehicles to meet in: a long body cuts across the middle of the road there, by its sag
// (how far the middle of a chord BEND_H either side of it falls from the way: BEND_SAG or more), into the other lane.
// bendsOf(P): the stretches of path P ([s0, s1], cached as P.bends) where a body over it sags so much, each widened by
// BEND_H either side (a body overlaps it before its middle gets there), two close together as one
export const BEND_H = 4.9, BEND_SAG = .35, BEND_LOOK = 26
const _b0 = [0, 0, 0], _b1 = [0, 0, 0], _b2 = [0, 0, 0], _bt = [0, 0]
export function bendsOf(P) {
  if (P.bends) return P.bends
  P.bends = []
  let s0 = null
  for (let s = BEND_H; s <= P.len - BEND_H; s += 1) {
    P.at(s - BEND_H, _b0); P.at(s, _b1); P.at(s + BEND_H, _b2)
    const cx = _b2[0] - _b0[0], cz = _b2[2] - _b0[2], cl = Math.hypot(cx, cz) || 1
    const tight = Math.abs((_b1[0] - _b0[0]) * cz - (_b1[2] - _b0[2]) * cx) / cl > BEND_SAG
    if (tight && s0 == null) s0 = s
    if (!tight && s0 != null) { P.bends.push([Math.max(0, s0 - BEND_H), Math.min(P.len, s - 1 + BEND_H)]); s0 = null }
  }
  if (s0 != null) P.bends.push([Math.max(0, s0 - BEND_H), P.len])
  for (let i = P.bends.length - 1; i > 0; i--) if (P.bends[i][0] - P.bends[i - 1][1] < 6) { P.bends[i - 1][1] = P.bends[i][1]; P.bends.splice(i, 1) }
  return P.bends
}
// Does a big vehicle (self) at s along P, heading dir (half: its half length), wait for a bend ahead? Within BEND_LOOK of
// its front, while another big one (movers: { x, z, hx, hz, half, hw, ref }) comes the other way along P's road and is
// in the bend, or is nearer to it on the far side than this one is on its own. Not one on this side of it (beside or
// behind it), nor one held up by this one (its heldBy, back down the line), nor one that itself waits for a bend and
// ranks after this one (rank: a number for each, so two waiting never hold each other). A path that starts in the
// bend: from its start. Returns { d: how far its front is from the bend, by: the one it waits for } or null
export function bendWait(P, s, dir, half, movers, self, rank) {
  for (const [b0, b1] of bendsOf(P)) {
    const near = dir > 0 ? b0 : b1, far = dir > 0 ? b1 : b0, start = dir > 0 ? near < 1 && s < 1 : near > P.len - 1 && s > P.len - 1
    const d = start ? 0 : (near - s) * dir - half
    if (d < -.5 || d > BEND_LOOK) continue
    const i0 = P.index(Math.max(0, Math.min(near, far + dir * BEND_LOOK))), i1 = P.index(Math.min(P.len, Math.max(near, far + dir * BEND_LOOK)))
    for (const m of movers) {
      if (m.ref === self || m.hw < 1 || m.ref?.stuck) continue
      let bi = -1, bd = 3.2
      for (let i = i0; i <= i1; i++) { const e = Math.hypot(P.x[i] - m.x, P.z[i] - m.z); if (e < bd) { bd = e; bi = i } }
      if (bi < 0) continue
      const sm = P.s[bi], t = P.dir(sm, 3, _bt)
      if ((m.hx * t[0] + m.hz * t[1]) * dir > -.3) continue
      if ((sm - near) * dir < -m.half) continue
      if (m.ref?.why === 'bend' && rank(m.ref) > rank(self)) continue
      { let u = m.ref?.heldBy, k = 0; while (u && u !== self && k++ < 6) u = u.heldBy; if (u === self) continue }
      const past = (sm - far) * dir
      if (past <= 0 || past - m.half < d) return { d, by: m.ref ?? null }
    }
  }
  return null
}
