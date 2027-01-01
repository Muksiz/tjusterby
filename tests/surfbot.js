// Plays the trial stretch (src/story/surfrun.js) as a person could: turning the mouse at `rate` radians a second at most, with
// A, D, W, S and Space. On every tile it looks a few jumps ahead and takes the best first one; on a ramp it holds into it.
import { MOVE, inAir, onGround } from '../src/story/airmove.js'
import { FEEL } from '../src/story/surfrun.js'
import { ramps, track } from '../src/world/bath/surfcourse.js'

const DT = 1 / 120, { sin, cos, atan2, hypot, abs, min, max } = Math
const wrap = a => atan2(sin(a), cos(a)), green = p => p.kind === '+' || p.kind === 'start'
const over = (p, x, z, m) => { const dx = x - p.x, dz = z - p.z, c = cos(p.yaw), s = sin(p.yaw); return abs(c * dx - s * dz) <= p.w / 2 + m && abs(s * dx + c * dz) <= p.d / 2 + m }
const KEYS = [-1, 1].flatMap(s => [20, 40, 60, 200].flatMap(turn => [0, .35, .7, 1].map(k => ({ s, turn, k })))).concat([0, 45].map(back => ({ s: 0, turn: 200, k: 0, back })))
const FORWARD = [-1, 1].flatMap(d => [0, .25, .5, .75, 1].map(k => ({ s: 0, d, turn: 200, k }))).concat([0, 30, 50].map(back => ({ s: 0, turn: 200, k: 0, back })))
// what is held and how far the mouse goes on tick n of a jump
function hold(o, n, rate) {
  if (o.back !== undefined && n >= o.back) return { f: -1, s: 0, turn: 0 }
  if (o.s) { const s = n < o.turn ? o.s : -o.s; return { f: 0, s, turn: -s * rate * o.k * DT } }
  return { f: 1, s: 0, turn: (o.d ?? 0) * MOVE.steer * o.k * DT }
}
// from a tile with this speed: the best first jump towards the green tile `goal`, { ride, o }: how long to run first, and what to hold
function think(me, v, from, goal, { rate, strafe, width = 40, depth = 7 }) {
  let list = [{ x: me.x, z: me.z, y: me.y, vx: v.x, vz: v.z, i: from, t: 0, first: null }], best = null
  const left = s => s.t + hypot(track[goal].x - s.x, track[goal].z - s.z) / max(6, hypot(s.vx, s.vz))
  for (let hop = 0; hop < depth && list.length; hop++) {
    const out = []
    for (const a of list) for (const ride of a.first || !green(track[a.i]) ? [0, 14, 28] : [0, 10, 20, 30, 45, 60]) {
      const g = { x: a.vx, z: a.vz }; let x0 = a.x, z0 = a.z, ok = true
      for (let n = 0; n < ride && ok; n++) { if (n * DT > FEEL.clean) onGround(g, atan2(-g.x, -g.z), 1, 0, DT); x0 += g.x * DT; z0 += g.z * DT; ok = over(track[a.i], x0, z0, 0) }
      if (!ok) continue
      for (const o of strafe ? KEYS : FORWARD) {
        const w = { ...g }; let x = x0, z = z0, y = a.y, vy = MOVE.jump, yaw = atan2(-w.x, -w.z), land = -1, n = 0
        for (; n < 150 && y > .2 && land < 0; n++) {
          const h = hold(o, n, rate), was = y
          yaw += h.turn; vy -= MOVE.gravity * DT; inAir(w, yaw, h.f, h.s, DT)
          x += w.x * DT; y += vy * DT; z += w.z * DT
          if (vy < 0) for (let j = a.i + 1; j <= min(goal, a.i + 5); j++) if (was >= track[j].y && y <= track[j].y && over(track[j], x, z, -.2)) { land = j; break }
        }
        if (land < 0) continue
        const s = { x, z, y: track[land].y, vx: w.x, vz: w.z, i: land, t: a.t + (n + ride) * DT, first: a.first ?? { ride, o } }
        if (land !== goal) out.push(s)
        else if (!best || left(s) < left(best)) best = s
      }
    }
    if (best) break
    out.sort((p, q) => left(p) - left(q))
    if (!out.length) break // (a dead end: as far as it goes)
    const each = {}; list = out.filter(s => (each[s.i] = (each[s.i] ?? 0) + 1) <= width / 4).slice(0, width)
  }
  return (best ?? list[0])?.first ?? null
}

// Steps the run until it is over, `until` says so, or `time` has passed. Returns what happened on the way, by event
export function play(run, me, env, { rate = 2.5, strafe = true, time = 120, until = () => false, onStep } = {}) {
  const seen = {}
  let plan = null, n = 0, was = null
  for (let i = 0; i < time / DT && !run.cleared && !until(run); i++) {
    const v = run.velocity, speed = hypot(v.x, v.z), way = speed > 1 ? atan2(-v.x, -v.z) : me.yaw, { on } = run, p = on === null ? null : track[on]
    let input = { f: 1, s: 0, jump: false }
    const turn = to => { me.yaw += max(-rate * DT, min(rate * DT, wrap(to - me.yaw))) }
    const up = track.findIndex(p => p.kind === '^'), ramp = run.at >= up && ramps.find(r => me.x < r.pts.at(-1).x + .5)
    if (on !== was) { plan = null; n = 0; was = on }
    if (p && green(p)) { // to the front of it, and off
      const q = track[on + 1], to = atan2(me.x - q.x, me.z - q.z), ahead = -sin(p.yaw) * (me.x - p.x) - cos(p.yaw) * (me.z - p.z)
      me.yaw = speed > 7 ? way : to
      if (speed > 7 && run.at < up) plan ??= think(me, v, on, track.findIndex((q, j) => j > on && (q.kind === '+' || q.kind === '^')), { rate, strafe })
      input.jump = plan ? n++ >= plan.ride : ahead > p.d / 2 - .4
      if (input.jump) { plan ??= { leave: true }; was = null; n = 0 }
    } else if (ramp) surf(ramp)
    else {
      if (p) {
        const goal = track.findIndex((q, j) => j > on && (q.kind === '+' || q.kind === 'finish' || q.kind === '^'))
        plan ??= think(me, v, on, goal, { rate, strafe }) ?? { ride: 0, o: { s: 0, turn: 200, k: 0 } }
        me.yaw = way
        input.jump = n++ >= plan.ride
        if (input.jump) { was = null; n = 0 }
      } else {
        // (just off a green tile: the jump is thought out from the speed it gave)
        if (!plan?.o && run.at < up) { const goal = track.findIndex((q, j) => j > run.at && (q.kind === '+' || q.kind === 'finish' || q.kind === '^')), c = track[run.at]; plan = think({ ...me, y: c.y }, v, run.at, goal, { rate, strafe }) ?? { o: { s: 0, turn: 200, k: 0 } }; n = 0 }
        const h = plan?.o ? hold(plan.o, n++, rate) : { f: 1, s: 0, turn: 0 }
        me.yaw += h.turn; input = { f: h.f, s: h.s, jump: false }
      }
    }
    const e = run.tick(DT, input, env)
    if (e) seen[e] = (seen[e] ?? 0) + 1
    onStep?.(e, input)
    function surf(r) {
      let k = 0; for (let j = 0; j < r.pts.length; j++) if (hypot(r.pts[j].x - me.x, r.pts[j].z - me.z) < hypot(r.pts[k].x - me.x, r.pts[k].z - me.z)) k = j
      const a = r.pts[k], b = r.pts[min(k + 6, r.pts.length - 1)], side = ramps.indexOf(r) % 2 ? -1 : 1
      const low = abs(-(me.x - a.x) * a.tz + (me.z - a.z) * a.tx) - 1.5
      if (run.ride) { if (strafe) input = { f: 0, s: low > -.5 ? -side : 0, jump: false }; turn(atan2(-b.tx, -b.tz) + side * max(-.1, min(.35, low * .25))) }
      else { const c = r.pts[min(k + 3, r.pts.length - 1)]; turn(atan2(me.x - (c.x - c.tz * 1.5 * side), me.z - (c.z + c.tx * 1.5 * side))) }
    }
  }
  return seen
}
