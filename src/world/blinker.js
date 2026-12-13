// Where a vehicle on a path shows its indicators (no DOM or three.js: tested in tests/blinker.test.js).
// turnsOf(P) finds the turns along a path (P: { n, x, z, s, ids? }): where its heading swings by more than MIN within
// WIN units, the turn's extent and its side (1 right, -1 left; model +z is the right, so a right turn is a positive
// cross product of the heading before and after). A roundabout ('ring' pieces) is no turn of its own: the way round it
// curves all the time, so it gets the right indicator only on the way out of it, as a driver does.
// blinkSide(turns, s, dir) is the side to show at s driving dir: from LEAD units before a turn to just past it.

const WIN = 12, MIN = .9, LEAD = 22, PAST = 2

const headingAt = (P, i) => {
  const a = Math.max(0, i - 1), b = Math.min(P.n - 1, i + 1)
  return Math.atan2(P.z[b] - P.z[a], P.x[b] - P.x[a])
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))

// Onto the motorway and off it (P.ids, or a car's tour's P.tag, 'e18' along it; it meets the rest only by its ramps): left
// from MERGE_LEAD before the ramp joins it to just past, right from EXIT_LEAD before it leaves it, each only the way it
// is driven that way ([a, b, side, dir]).
export const MERGE_LEAD = 40, EXIT_LEAD = 70
export function turnsOf(P, { win = WIN, min = MIN } = {}) {
  const ids = P.ids ?? P.tag
  const n = P.n, ring = i => ids?.[i] === 'ring', hd = Array.from({ length: n }, (_, i) => headingAt(P, i))
  // the index win/2 behind and ahead of each point
  const back = new Int32Array(n), fwd = new Int32Array(n)
  for (let i = 0, j = 0; i < n; i++) { while (P.s[i] - P.s[j] > win / 2) j++; back[i] = j }
  for (let i = n - 1, j = n - 1; i >= 0; i--) { while (P.s[j] - P.s[i] > win / 2) j--; fwd[i] = j }
  const turns = []
  let cur = null
  for (let i = 0; i < n; i++) {
    const d = wrap(hd[fwd[i]] - hd[back[i]])
    const hit = Math.abs(d) > min && !ring(back[i]) && !ring(fwd[i]) && !ring(i)
    if (hit) {
      if (cur) { cur.b = P.s[fwd[i]]; cur.d = wrap(hd[fwd[i]] - hd[cur.i0]) }
      else cur = { a: P.s[back[i]], b: P.s[fwd[i]], i0: back[i], d }
    } else if (cur) { turns.push(cur); cur = null }
  }
  if (cur) turns.push(cur)
  // (the side: of the whole swing, from the start of the turn to its end; atan2 here is of (dz, dx), so with +z to the
  // right a right turn swings the heading up)
  const out = turns.filter(t => Math.abs(t.d) > min).map(t => [t.a, t.b, Math.sign(t.d)])
  // out of a roundabout: right, round the last bit of the ring and onto the road
  for (let i = 1; i < n; i++) {
    if (ring(i - 1) && !ring(i)) out.push([P.s[i] - 8, P.s[i] + 1, 1, 1])
    if (!ring(i - 1) && ring(i)) out.push([P.s[i - 1] - 1, P.s[i - 1] + 8, 1, -1])
    const e0 = ids?.[i - 1] === 'e18', e1 = ids?.[i] === 'e18'
    // (on at i going along the path, off there going back along it; and the other way round)
    if (!e0 && e1) out.push([P.s[i] - MERGE_LEAD, P.s[i] + 4, -1, 1], [P.s[i] - 4, P.s[i] + EXIT_LEAD, 1, -1])
    if (e0 && !e1) out.push([P.s[i] - EXIT_LEAD, P.s[i] + 4, 1, 1], [P.s[i] - 4, P.s[i] + MERGE_LEAD, -1, -1])
  }
  return out
}

// the side to show at s, driving dir (1 along the path, -1 back along it): a turn's range is its extent, from LEAD
// before it (in the direction of travel) to PAST after; a ring's exit ([a, b, 1, dir]) only one way
export function blinkSide(turns, s, dir) {
  for (const [a, b, side, only] of turns) {
    if (only != null) { if (only === dir && s >= a && s <= b) return side; continue }
    if (dir > 0 ? s >= a - LEAD && s <= b + PAST : s >= a - PAST && s <= b + LEAD) return dir > 0 ? side : -side
  }
  return 0
}

const CACHE = new WeakMap()
// the turns of P, worked out once
export const turnsCached = P => { let t = CACHE.get(P); if (!t) CACHE.set(P, t = turnsOf(P)); return t }
