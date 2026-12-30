// The simhall time trials. bathworld.js supplies the bather and input, assets/bath/pontoons.js
// uses the very same moving centres. Coordinates here are metres at the runner's feet.
import { courses } from '../world/bath/courses.js'
import { ROOMS } from '../world/bath/bathplan.js'
import { EVENING_T, NIGHT_T } from '../world/daytime.js'

const { min, max, abs, sin, cos, hypot } = Math
const validTime = t => Number.isFinite(t) && t > 0
const time = t => t.toFixed(2).replace('.', ',') + ' s'
const hints = { '^': 'Orange ger ett långt hopp', '~': 'Blå flottar rör sig i sidled', '!': 'Rött sjunker – hoppa direkt', '+': 'Grönt sparar din plats', '|': 'Sikta mitt på bommen' }
const step = 1 / 120
export function createParkour(record, save, reduce = false) {
  const best = record.times ??= {}
  let index, course, pads, moving, me, at, checkpoint, elapsed, misses, wait, cleared, running, fresh
  let vx, vz, vy, chain, boost, rest, air, sunk, pending = 0
  let unlocked = courses.findIndex(c => !validTime(best[c.room]))
  if (unlocked < 0) unlocked = courses.length - 1
  function select(n) {
    index = n; course = courses[n]
    pads = course.pads.map(p => ({ ...p, cx: p.x, cz: p.z, top: p.y }))
    moving = reduce ? [] : pads.filter(p => p.kind === '~')
    checkpoint = elapsed = misses = pending = 0
    running = cleared = fresh = false
    reset()
  }
  function reset() {
    at = checkpoint
    vx = vz = vy = chain = rest = sunk = wait = 0
    // A restart on a green float needs the speed that carried the player there.
    boost = min(5, checkpoint)
    for (const q of pads) q.top = q.y
    air = false
    const p = pads[at]
    if (me) {
      me.x = p.x; me.z = p.z; me.y = p.y; me.yaw = p.yaw; me.pitch = -.48
      me.legs.up = false
    }
  }
  function finish() {
    cleared = true
    vx = vz = 0
    fresh = !validTime(best[course.room]) || elapsed < best[course.room]
    if (fresh) best[course.room] = elapsed
    unlocked = max(unlocked, min(index + 1, courses.length - 1))
    if (index === courses.length - 1) record.done = true
    save()
  }
  function on(p) {
    const dx = me.x - p.cx, dz = me.z - p.cz, c = cos(p.yaw), s = sin(p.yaw)
    return abs(c * dx - s * dz) <= p.w / 2 + .12 && abs(s * dx + c * dz) <= p.d / 2 + .12
  }
  function miss() { misses++; wait = .28; vx = vz = 0; return 'splash' }
  function move(input, env) {
    if (cleared) return
    const { f, s, jump } = input, len = hypot(f, s)
    if (!running && !len && !jump) return
    running = true; elapsed += step
    if (wait > 0) { if ((wait -= step) <= 0) reset(); return }
    const p = pads[at], next = pads[at + 1], stride = course.stride
    for (const q of moving) {
      const d = sin(elapsed * 1.65 + q.x) * q.w * .38
      const x = q.x + d * cos(q.yaw), z = q.z - d * sin(q.yaw)
      if (q === p && !air) { me.x += x - q.cx; me.z += z - q.cz }
      q.cx = x; q.cz = z
    }
    const duration = min(.62, .32 + stride * .085)
    const rise = min(.82, stride * .23), gravity = 8 * rise / (duration * duration)
    if (!air) {
      rest += step
      if (rest > .14) { chain = 0; boost = at === checkpoint ? min(5, at) : 0 }
      if (p.kind === '!') {
        sunk += step
        if (!reduce) me.y = p.top = p.y - .2 * (sunk / .62) ** 2
        if (sunk > .62) return miss()
      }
      if (jump) {
        air = true; me.legs.up = true
        vy = 4 * rise / duration * (p.kind === '^' ? 1.53 : 1)
      }
    }
    // A quick landing carries extra speed into the next hop. The air controls steer velocity,
    // leaving a little momentum when the player releases the keys or changes direction.
    const speed = stride / duration * (1 + min(chain + boost, 5) * .04) * (p.kind === '^' && air ? 1.13 : 1)
    const c = cos(me.yaw), b = sin(me.yaw), scale = len ? speed / len : 0
    const steer = !air ? .36 : !len ? .08 : .19
    vx += ((s * c - f * b) * scale - vx) * steer
    vz += ((-f * c - s * b) * scale - vz) * steer
    me.x += vx * step; me.z += vz * step
    const prev = me.y
    if (air) { me.y += (vy - gravity * step / 2) * step; vy -= gravity * step }
    if (env.grid.push(me.x, me.z, .19, me, me.y + .04, me.y + 1.62)) return miss()
    if (!air) return on(p) ? null : miss()
    if (vy < 0) {
      if (prev >= next.y && me.y <= next.y && on(next)) {
        me.y = next.y; me.legs.up = air = false; rest = sunk = 0; chain++; at++
        if (next.kind === '+') checkpoint = at
        if (next.kind === 'finish') finish()
        return next.kind === 'finish' ? 'key' : 'wetstep'
      }
      if (prev >= p.y && me.y <= p.y && on(p)) {
        me.y = p.y; me.legs.up = air = false; chain = rest = 0
      } else if (me.y < min(p.y, next.y) - .24) return miss()
    }
  }
  select(unlocked)
  return {
    attach(player) { me = player; reset() },
    tick(dt, input, env) {
      pending += min(.25, dt)
      let event
      while (pending >= step) { pending -= step; event = move(input, env) || event }
      return event
    },
    restart() { select(index) },
    choose(delta) { select(max(0, min(index + delta, unlocked))) },
    advance() { if (!cleared) return false; if (index === courses.length - 1) return true; select(index + 1); return false },
    get pads() { return pads }, get at() { return at }, get index() { return index }, get course() { return course },
    get cleared() { return cleared }, get chain() { return chain }, get elapsed() { return elapsed },
    get moving() { return running && !cleared && (moving.length > 0 || !reduce && pads[at].kind === '!') },
    get space() { return index >= courses.length - 5 },
    get tod() { return this.space ? NIGHT_T : index >= 20 ? EVENING_T : null },
    get bearing() {
      if (!me || cleared) return 0
      const t = pads[at + 1]
      return me.yaw - Math.atan2(me.x - t.cx, me.z - t.cz)
    },
    get action() { return cleared ? index === courses.length - 1 ? 'Lämna simhallen' : 'Nästa bana' : null },
    get goal() { return `Bana ${index + 1}/${courses.length} · ${ROOMS[course.room].name} · ${course.name}` },
    get score() {
      const pb = best[course.room]
      return `${time(elapsed)}   ·   ${at}/${pads.length - 1} hopp   ·   ${chain} i rad` + (pb ? '   ·   Bäst ' + time(pb) : '')
    },
    get hint() {
      if (cleared && index === courses.length - 1) return 'Alla banor klara! Sammanlagd rekordtid ' + time(courses.reduce((total, c) => total + best[c.room], 0))
      if (cleared) return (fresh ? 'Nytt rekord!' : 'I mål!') + '   ·   ' + misses + ' missar'
      if (wait > 0) return 'Försök igen!'
      if (!at && index < 2) return 'Håll W och mellanslag för att kedjehoppa'
      return hints[pads[at].kind] ?? hints[pads[at + 1].kind] ?? 'Följ pilarna till mål'
    },
    keep: () => ({ index, checkpoint, elapsed, misses, cleared }),
    back(k) {
      if (!Number.isInteger(k?.index) || k.index < 0 || k.index > unlocked) return
      select(k.index)
      if (Number.isInteger(k.checkpoint) && pads[k.checkpoint]?.kind === '+') checkpoint = k.checkpoint
      if (validTime(k.elapsed)) elapsed = k.elapsed
      if (Number.isSafeInteger(k.misses) && k.misses > 0) misses = k.misses
      if (k.cleared && validTime(best[course.room])) { cleared = true; checkpoint = pads.length - 1 }
      reset()
    },
  }
}
