// The frame's time for streaming (issue #323): what is built round the camera as it moves (the close-up set's cells,
// the terrain's heights, the forest's chunks, the ground plants' tiles) shares one allowance a frame, rather than each
// taking its own: driving fast, all of them have work at once, and their budgets added up dropped frames. No DOM, no
// three.js (tests/stream.test.js).
//
// createStream({ ms }) → { begin(ms), can(id, cost), spend(id, ms), used, ms }
//   begin(ms)        at the start of each frame (index.js), with this frame's allowance (else as before)
//   can(id, cost)    whether a piece of work of about cost ms may start now: it fits in what is left of the frame's ms,
//                    or it is the first piece of the frame (something always moves on), or system id did none last frame
//                    and no other has taken that one extra piece this frame (no system is starved for long)
//   spend(id, ms)    what a piece took
// A system works in pieces, asking before each; with no stream given it keeps its own budget (the tests' default).
// (in first person: driving, every dropped frame shows; on the map, more, as the separate budgets were: the map loads
// as fast as it did)
export const STREAM_MS = 4, MAP_MS = 8

export function createStream({ ms = STREAM_MS } = {}) {
  let used = 0, extra = false, allow = ms
  // (the systems that did work this frame and last)
  let now = new Set(), before = new Set()
  return {
    get ms() { return allow },
    get used() { return used },
    begin(frameMs = allow) {
      allow = frameMs
      const t = before; before = now; now = t; now.clear()
      used = 0; extra = false
    },
    can(id, cost = 0) {
      if (used === 0 || used + cost <= allow) return true
      if (!extra && !before.has(id) && !now.has(id)) { extra = true; return true }
      return false
    },
    spend(id, t) { used += t; now.add(id) },
  }
}

// An estimate of a kind of piece's cost (ms): the larger of the last ones, slowly let down, so a slow piece is expected
// again for a while
export function createCost(start = 1) {
  let est = start
  return {
    get ms() { return est },
    took(t) { est = t > est ? t : est + (t - est) * .1 },
  }
}
