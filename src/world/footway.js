// The way on foot from one place to another inside a level: over its own walker's rules, so through doors, up stairs and
// ladders, over bridges and, if it has to, through water. What the footsteps the player asks for with T follow
// (story/footsteps.js); each level says how one walks in it (oil/oilway.js, bath/bathway.js). No DOM, no three.js
// (tests/footway.test.js).
//
// walk: { step(a, x, z, o, spot): from a ({ x, y, z }) to (x, z), a short way off: false, or true with where one ends up in o
//         ({ x, y, z, wet }). spot: a number for that place, for what it finds out of it to be kept until begin() (kept below)
//         links(a, add): ways that aren't walked (a ladder, up out of a pool): add(x, y, z, cost),
//         at(x, z, y, o): the floor there at about that height (null: the lowest), as step's; without it the way is looked
//         for from the player's end only,
//         rise: what one gets up in a step }
// begin(): a new search
// goals: [{ x, z, y (null: whatever height), r (how near will do), up (how far off in height will do) }]: the nearest of them

const { hypot, max, min, abs, round, floor, ceil, SQRT2 } = Math
export const GRID = .5
// WEIGHT: how much the search trusts the bee line: the more, the quicker, and the less surely the shortest; MOST: how many
// places it looks at before it makes do with the nearest it has come; WET: how much longer a way through water counts as;
// SLACK: how far things in the way may push one off the grid; SIDEWAYS: how far on the way to the next;
// BESIDE: the grid lies a little beside the even metres, where walls and posts have their middles
const WEIGHT = 2, MOST = 260000, WET = 3, SLACK = .3, SIDEWAYS = .2, BESIDE = .07
const PARTS = [.38, .62, 1], BOTH = [5, 9, 6, 10], SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
const key = (i, j, y) => ((i + 4096) * 8192 + j + 4096) * 256 + round(y) + 100

// one end's search: places in N, by where on the grid they are in seen, the next to look at first in heap; far(n): how far
// it is at least from n to the other end; back: the ways are walked towards where it began
function createSearch(walk, far, back = false) {
  const N = [], F = [], heap = [], seen = new Map(), o = { x: 0, y: 0, z: 0, wet: false }
  const put = i => { let k = heap.push(i) - 1; while (k) { const p = k - 1 >> 1; if (F[heap[k]] >= F[heap[p]]) break; [heap[k], heap[p]] = [heap[p], heap[k]]; k = p } }
  function pop() {
    const top = heap[0], last = heap.pop()
    if (!heap.length) return top
    heap[0] = last
    for (let k = 0; ;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && F[heap[c + 1]] < F[heap[c]]) c++; if (F[heap[c]] >= F[heap[k]]) break; [heap[k], heap[c]] = [heap[c], heap[k]]; k = c }
    return top
  }
  function add(x, y, z, g, by, jump, wet, i = round((x - BESIDE) / GRID), j = round((z - BESIDE) / GRID)) {
    const k = key(i, j, y), had = seen.get(k)
    if (had !== undefined && (N[had].done || N[had].g <= g + 1e-6)) return
    const n = { x, y, z, i, j, k, g, by, jump, wet, done: false, d: 0 }
    n.d = far(n); N.push(n); F.push(g + n.d * WEIGHT); seen.set(k, N.length - 1); put(N.length - 1)
  }
  // can one really get from a to b? In short steps, as nothing thin may be between them that each was pushed clear of on
  // its own side (a fence), nor anything that is only stepped over from the higher of them (a stair's rail)
  const was = { x: 0, y: 0, z: 0 }, mid = { x: 0, y: 0, z: 0, wet: false }
  function through(a, b, corner) {
    if (!corner && hypot(b.x - a.x, b.z - a.z) < GRID + .02 && abs(b.y - a.y) < .1) return true
    was.x = a.x; was.y = a.y; was.z = a.z
    for (const u of PARTS) {
      const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u
      if (!walk.step(was, x, z, mid) || hypot(mid.x - x, mid.z - z) > (u < 1 ? SIDEWAYS : .06)) return false
      was.x = mid.x; was.y = mid.y; was.z = mid.z
    }
    return abs(was.y - b.y) < .1
  }
  return {
    N, seen, add, best: 0,
    get dry() { return !heap.length },
    // the next place looked at: its number, or -1
    next() {
      const at = pop(), n = N[at]
      if (n.done) return -1
      n.done = true
      if (n.d < N[this.best].d) this.best = at
      // (open: the sides with nothing at all in the way; past a corner between two such there is nothing thin to look for)
      let open = 0
      for (let s = 0; s < 8; s++) {
        const [di, dj] = SIDES[s], i = n.i + di, j = n.j + dj, x = i * GRID + BESIDE, z = j * GRID + BESIDE
        if (!walk.step(n, x, z, o, (i + 4096) * 8192 + j + 4096)) continue
        const aside = hypot(o.x - x, o.z - z), flat = aside < .01 && abs(o.y - n.y) < .1
        if (aside > SLACK || back && abs(o.y - n.y) > walk.rise) continue
        if (s < 4 && flat) open |= 1 << s
        const corner = s > 3 && !(flat && (open & BOTH[s - 4]) === BOTH[s - 4])
        if (!(back ? through(o, n, corner) : through(n, o, corner))) continue
        add(o.x, o.y, o.z, n.g + hypot(o.x - n.x, o.z - n.z, o.y - n.y) * (o.wet ? WET : 1), at, false, o.wet, n.i + di, n.j + dj)
      }
      walk.links?.(n, (x, y, z, cost) => add(x, y, z, n.g + cost, at, true, false))
      return at
    },
    // from where it began to N[k]
    line(k) { const out = []; for (; k >= 0; k = N[k].by) out.push(N[k]); return out.reverse() },
  }
}

// a bit of the way at a time (yields between them): returns { points: [{ x, y, z, wet, jump: come to by a link }], there:
// whether it leads all the way, looked: at how many places }. Looked for from both ends at once: a room high up in a house
// has one way out and a thousand ways past
export function* waySteps(walk, from, goals, { most = MOST } = {}) {
  const high = (n, g) => g.y === null || g.y === undefined ? 0 : max(0, abs(n.y - g.y) - (g.up ?? 1.2))
  const off = n => { let d = Infinity; for (const g of goals) d = min(d, max(0, hypot(n.x - g.x, n.z - g.z) - g.r) + high(n, g) * 1.6); return d }
  const A = createSearch(walk, off)
  let B = walk.at ? createSearch(walk, n => hypot(n.x - from.x, n.z - from.z) + abs(n.y - from.y) * 1.6, true) : null
  A.add(from.x, from.y, from.z, 0, -1, false, !!from.wet)
  walk.begin?.()
  const o = { x: 0, y: 0, z: 0, wet: false }
  if (B) for (const g of goals) for (let i = ceil((g.x - g.r - BESIDE) / GRID); i * GRID + BESIDE <= g.x + g.r; i++) for (let j = ceil((g.z - g.r - BESIDE) / GRID); j * GRID + BESIDE <= g.z + g.r; j++) {
    const x = i * GRID + BESIDE, z = j * GRID + BESIDE, d = hypot(x - g.x, z - g.z)
    if (d <= g.r && walk.at(x, z, g.y ?? null, o) && hypot(o.x - x, o.z - z) < SLACK && !high(o, g)) B.add(o.x, o.y, o.z, d, -1, false, o.wet, i, j)
  }
  // (nowhere to stand on the grid within the goal: from this end alone)
  if (B?.dry) B = null
  let line = null, looked = 0
  while (!line && !A.dry && looked < most && !(B && B.dry)) {
    const a = A.next()
    if (a >= 0) { looked++; const n = A.N[a], b = B?.seen.get(n.k); if (n.d <= 0) line = A.line(a); else if (b !== undefined && same(n, B.N[b])) line = meet(A, a, B, b) }
    if (!line && B) { const b = B.next(); if (b >= 0) { looked++; const m = A.seen.get(B.N[b].k); if (m !== undefined && same(A.N[m], B.N[b])) line = meet(A, m, B, b) } }
    if (looked % 64 < 2) yield
  }
  const there = !!line
  return { points: yield* straighten(walk, line ?? A.line(A.best)), there, looked }
}
// (a place on the grid may be on either side of a fence)
const same = (a, b) => hypot(a.x - b.x, a.z - b.z) < .1 && abs(a.y - b.y) < .3
// (what is come to by a link from one end is left by it from the other)
function meet(A, a, B, b) {
  const back = B.line(b).reverse()
  return [...A.line(a), ...back.slice(1).map((n, i) => ({ x: n.x, y: n.y, z: n.z, wet: n.wet, jump: back[i].jump }))]
}

// can one walk straight from a to b? every(o): called for each short step of it
const REACH = GRID * SQRT2 / 2
function straight(walk, a, b, every = null) {
  const l = hypot(b.x - a.x, b.z - a.z), n = max(1, ceil(l / REACH)), at = { x: a.x, y: a.y, z: a.z }, o = { x: 0, y: 0, z: 0, wet: false }
  for (let k = 1; k <= n; k++) {
    const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n
    if (!walk.step(at, x, z, o) || hypot(o.x - x, o.z - z) > .06) return false
    if (o.wet && !a.wet && !b.wet) return false
    at.x = o.x; at.y = o.y; at.z = o.z
    every?.(o)
  }
  return abs(at.y - b.y) < .6
}
// the corners of the grid's zigzag cut
const AHEAD = 48
function* straighten(walk, line) {
  const out = [line[0]]
  for (let i = 0; i < line.length - 1;) {
    let to = i + 1
    if (!line[to].jump) {
      let end = i + 1
      while (end < line.length - 1 && end - i < AHEAD && !line[end + 1].jump) end++
      // (as far as can be seen, found by halves)
      for (let lo = i + 1, hi = end; lo <= hi;) { const mid = lo + hi >> 1; if (mid === i + 1 || straight(walk, line[i], line[mid])) { to = mid; lo = mid + 1 } else hi = mid - 1; yield }
    }
    out.push(line[to]); i = to
  }
  return out
}

// ---------- the footsteps on it ----------
// a stride, and how far from the middle of the way each foot comes down
export const STRIDE = .78, ASIDE = .13
// where the feet come down along points: [{ x, y, z, yaw (the way it goes: atan2(dx, dz)), left, wet, gap: come to by a ladder or the like }]. most: no more
// stretches once there are that many
export function printsOn(walk, points, first = 1.1, most = Infinity) {
  const out = []
  let to = first, gap = false, left = false
  for (let i = 1; i < points.length && out.length < most; i++) {
    const a = points[i - 1], b = points[i], l = hypot(b.x - a.x, b.z - a.z)
    if (b.jump) { to = STRIDE / 2; gap = true; continue }
    if (l < 1e-6) continue
    const ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, yaw = Math.atan2(ux, uz), track = [{ x: a.x, y: a.y, z: a.z, wet: a.wet }]
    straight(walk, a, b, o => track.push({ ...o }))
    for (; to <= l; to += STRIDE) {
      const u = min(track.length - 1, to / l * ceil(l / REACH)), p = track[floor(u)], e = left ? 1 : -1
      // (each foot on the floor it is over: stairs)
      const o = { x: 0, y: p.y, z: 0, wet: p.wet }, x = a.x + ux * to, z = a.z + uz * to, fx = x + uz * ASIDE * e, fz = z - ux * ASIDE * e
      if (!walk.step(p, fx, fz, o)) o.y = p.y
      out.push({ x: fx, y: o.wet && walk.level ? walk.level(fx, fz, o.y) : o.y, z: fz, yaw, left, wet: !!o.wet, gap }); gap = false; left = !left
    }
    to -= l
  }
  return out
}

// How the way begins for whoever looks somewhere else (gaze: the way they look, as yaw above): footsteps from where they
// look, at the edge of what is seen of the floor, round them to where the way leads off. Returns { prints, lead: how many of
// them are that turn }
const ROUND = [3, 2.2, 1.4], ASKEW = .6
export function turnedTo(walk, me, prints, gaze) {
  const first = prints[0]
  if (!first || first.gap) return { prints, lead: 0 }
  let k = 0
  while (k + 1 < prints.length && !prints[k + 1].gap && hypot(prints[k].x - me.x, prints[k].z - me.z) < ROUND[0]) k++
  if (hypot(prints[k].x - me.x, prints[k].z - me.z) < ROUND[0] && k + 1 === prints.length) k = 0
  const turn = Math.atan2(prints[k].x - me.x, prints[k].z - me.z) - gaze, by = Math.atan2(Math.sin(turn), Math.cos(turn))
  if (abs(by) < ASKEW) return { prints, lead: 0 }
  const n = round(abs(by) * ROUND[0] / STRIDE), out = []
  for (let i = 0; i < n; i++) {
    const a = gaze + by * i / n, from = { x: me.x, y: me.y, z: me.z, wet: !!me.wet }
    for (const r of ROUND) {
      const o = { x: me.x + Math.sin(a) * r, y: me.y, z: me.z + Math.cos(a) * r, wet: false }
      if (!straight(walk, from, o, q => { o.y = q.y; o.wet = q.wet })) continue
      out.push({ x: o.x, y: o.wet && walk.level ? walk.level(o.x, o.z, o.y) : o.y, z: o.z, yaw: a + Math.sign(by) * Math.PI / 2, left: false, wet: o.wet, gap: false })
      break
    }
  }
  // (the feet take turns up to the first one of the way, and stand a little apart)
  out.forEach((p, i) => { p.left = (out.length - i) % 2 === 1 ? !prints[k].left : prints[k].left; const e = p.left ? 1 : -1; p.x += Math.cos(p.yaw) * ASIDE * e; p.z -= Math.sin(p.yaw) * ASIDE * e })
  return { prints: [...out, ...prints.slice(k)], lead: out.length }
}

// what find(x, z, y, p) ({ x, z, h, .. } into p) finds out of a place, kept for whoever comes there from another side: most
// of the time a search takes goes to it. Returned: kept(x, z, y, spot), and clear()
export function keep(find, make) {
  const all = new Map(), loose = make()
  return {
    clear: () => all.clear(),
    at(x, z, y, spot) {
      if (spot === undefined) { find(x, z, y, loose); return loose }
      let p = all.get(spot)
      if (p && p.from === y) return p
      if (!p) { p = make(); all.set(spot, p) }
      p.from = y; find(x, z, y, p)
      return p
    },
  }
}
