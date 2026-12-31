// The simhall endurance run. bathworld.js supplies the bather and input, assets/bath/pontoons.js
// uses the very same moving centres. Coordinates here are metres at the runner's feet.
import { sections, track, INTERVAL, HALF_WIDTH, HEAD, SCALE } from '../world/bath/courses.js'
import { BATHER, ROOMS } from '../world/bath/bathplan.js'
import { EVENING_T, NIGHT_T } from '../world/daytime.js'

const { min, max, abs, sin, cos, hypot } = Math
const validTime = t => Number.isFinite(t) && t > 0
const time = t => t.toFixed(2).replace('.', ',') + ' s'
const hints = { '^': 'Orange ger ett långt hopp', '~': 'Blå flottar rör sig i sidled', '!': 'Rött sjunker – hoppa direkt', '+': 'Grönt sparar din plats', '|': 'Sikta mitt på bommen' }
const step = 1 / 120
export function createParkour(record, save, reduce = false) {
  const pads = track.map(p => ({ ...p, cx: p.x, cz: p.z, top: p.y }))
  const sinking = pads.filter(p => p.kind === '!')
  let me, at, checkpoint, elapsed, misses, wait, cleared, running, fresh
  let vx, vz, vy, chain, boost, rest, air, sunk, pending
  const hit = {}
  function restart() {
    checkpoint = elapsed = misses = pending = 0
    running = cleared = fresh = false
    reset()
  }
  function reset() {
    at = checkpoint
    vx = vz = vy = chain = rest = sunk = wait = 0
    // A restart on a green float needs the speed that carried the player there.
    boost = min(5, checkpoint)
    for (const q of sinking) q.top = q.y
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
    fresh = !validTime(record.best) || elapsed < record.best
    if (fresh) record.best = elapsed
    record.done = true
    record.run = null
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
    const p = pads[at], next = pads[at + 1], stride = p.stride
    if (!reduce) for (let i = at; i <= min(at + 12, pads.length - 1); i++) {
      const q = pads[i]
      if (q.kind !== '~') continue
      const d = sin(elapsed * 1.65 + q.x) * q.w * .38
      const x = q.x + d * cos(q.yaw), z = q.z - d * sin(q.yaw)
      if (q === p && !air) { me.x += x - q.cx; me.z += z - q.cz }
      q.cx = x; q.cz = z
    }
    // Shorten the arc with the chain bonus so holding forward still covers one gap.
    const bonus = 1 + min(chain + boost, 5) * .04
    const straight = p.straight
    const duration = min(.62, .32 + stride * .085) / (straight ? bonus : 1)
    const rise = max(.72, min(.82, stride * .23)), gravity = 8 * rise / (duration * duration)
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
    const flight = straight ? duration * (1 + Math.sqrt(max(0, 1 - (next.y - p.y) / rise))) / 2 : duration
    const speed = straight ? stride / (Math.ceil(flight / step) * step) : stride / duration * bonus * (p.kind === '^' && air ? 1.13 : 1)
    const c = cos(me.yaw), b = sin(me.yaw), scale = len ? speed / len : 0
    const steer = !air ? .36 : !len ? .08 : .19
    vx += ((s * c - f * b) * scale - vx) * steer
    vz += ((-f * c - s * b) * scale - vz) * steer
    me.x += vx * step; me.z += vz * step
    const prev = me.y
    if (air) { me.y += (vy - gravity * step / 2) * step; vy -= gravity * step }
    // Between the jambs the new open passage replaces the old floor plan's exterior walls.
    const r = p.section, box = ROOMS[r.room].box
    const x = me.x / SCALE - r.dx, z = me.z / SCALE - r.dz, y = me.y / SCALE + r.y
    const head = y + BATHER.eye / SCALE, radius = .19 / SCALE
    if (x <= box[0] + radius || x >= box[1] - radius) {
      const door = x <= box[0] + radius ? r.entry : r.exit
      if (door === null || abs(z - door) + radius > HALF_WIDTH || head > r.y + HEAD) return miss()
    } else if (x > box[0] + .38 && x < box[1] - .38 && env.grid.push(x, z, radius, hit, y + .04, head)) return miss()
    if (!air) return on(p) ? null : miss()
    if (vy < 0) {
      if (prev >= next.y && me.y <= next.y && on(next)) {
        me.y = next.y; me.legs.up = air = false; rest = sunk = 0; chain++; at++
        if (next.kind === '+') {
          checkpoint = at
          record.run = keep()
          save()
        }
        if (next.kind === 'finish') finish()
        return next.kind === 'finish' ? 'key' : 'wetstep'
      }
      if (prev >= p.y && me.y <= p.y && on(p)) {
        me.y = p.y; me.legs.up = air = false; chain = rest = 0
      } else if (me.y < min(p.y, next.y) - .24) return miss()
    }
  }
  function keep() { return { version: 1, checkpoint, elapsed, misses, cleared } }
  restart()
  return {
    attach(player) { me = player; reset(); if (record.run) this.back(record.run) },
    tick(dt, input, env) {
      pending += min(.25, dt)
      let event
      while (pending >= step) { pending -= step; event = move(input, env) || event }
      return event
    },
    restart() { restart(); record.run = null; save() },
    get pads() { return pads }, get at() { return at },
    get section() { return pads[at].section },
    get index() { return this.section.index },
    get cleared() { return cleared }, get chain() { return chain }, get elapsed() { return elapsed },
    get moving() {
      if (!running || cleared || reduce) return false
      if (pads[at].kind === '!') return true
      for (let i = at; i <= min(at + 12, pads.length - 1); i++) if (pads[i].kind === '~') return true
      return false
    },
    get space() { return this.index >= sections.length - 5 },
    get tod() { return this.space ? NIGHT_T : this.index >= 20 ? EVENING_T : null },
    get bearing() {
      if (!me || cleared) return 0
      const t = pads[at + 1]
      return me.yaw - Math.atan2(me.x - t.cx, me.z - t.cz)
    },
    get action() { return cleared ? 'Lämna simhallen' : null },
    get goal() { return `Rum ${this.index + 1}/${sections.length} · ${ROOMS[this.section.room].name} · Kontrollpunkt ${Math.floor(checkpoint / INTERVAL)}` },
    get score() {
      return `${time(elapsed)}   ·   ${at}/${pads.length - 1} hopp   ·   ${chain} i rad` + (record.best ? '   ·   Bäst ' + time(record.best) : '')
    },
    get hint() {
      if (cleared) return (fresh ? 'Nytt rekord!' : 'I mål!') + '   ·   ' + misses + ' missar'
      if (wait > 0) return 'Försök igen!'
      if (!at) return 'Håll W och mellanslag för att kedjehoppa'
      return hints[pads[at].kind] ?? hints[pads[at + 1].kind] ?? 'Följ pilarna till mål'
    },
    keep,
    back(k) {
      if (k?.version !== 1 || (k.checkpoint && !validTime(k.elapsed)) || !Number.isInteger(k.checkpoint) || (k.checkpoint !== 0 && pads[k.checkpoint]?.kind !== '+')) return
      restart()
      checkpoint = k.checkpoint
      if (validTime(k.elapsed)) elapsed = k.elapsed
      if (Number.isSafeInteger(k.misses) && k.misses > 0) misses = k.misses
      reset()
      if (k.cleared && validTime(record.best)) {
        cleared = true; at = pads.length - 1
        const p = pads[at]
        me.x = p.x; me.y = p.y; me.z = p.z; me.yaw = p.yaw
      }
    },
  }
}
