// The trial run of the simhall's parkour with real momentum (developer mode: devtools.js): bunnyhopping over tiles that give way,
// surf ramps and shortcuts, on the stretch in world/bath/surfcourse.js. How the body moves is in airmove.js. It answers to what
// bathworld.js, pontoons.js and the HUD ask of parkour.js, and stands in for it. Metres at the runner's feet, in steps of 1/120 s.
import { HALF_WIDTH, HEAD, SCALE, PASSAGE } from '../world/bath/courses.js'
import { RAMP, SPRING, face, ramps, sections, track } from '../world/bath/surfcourse.js'
import { ROOMS, floorAt } from '../world/bath/bathplan.js'
import { MOVE, along, inAir, onGround } from './airmove.js'
import { createPace, readPace } from './parkourpace.js'

const { min, max, abs, sin, cos, hypot, floor } = Math
const clamp = (x, a, b) => min(b, max(a, x))
const time = t => t.toFixed(2).replace('.', ',') + ' s', kmh = v => Math.round(v * 3.6)
const valid = t => Number.isFinite(t) && t > 0
const step = 1 / 120
// late: how long after an edge a jump still counts; early: how long before landing; lip: a landing this much too low is lifted
// up; clean: how long on a tile without losing speed; back: how long a fallen tile is away
export const FEEL = { late: .1, early: .12, lip: .38, clean: .05, back: 2.5, wait: .25 }
// the time for each medal, seconds, slowest last
export const MEDALS = [['Guld', 32], ['Silver', 38], ['Brons', 48]]
const medalOf = t => MEDALS.find(([, s]) => t <= s)?.[0] ?? null
// the best run, kept apart from the story's saves
export const SURF_SAVE = 'tjusterby-surf-dev'
export const surfRecord = k => ({ best: valid(k?.best) ? k.best : null, pace: readPace(k?.pace) })
const green = p => p.kind === '+' || p.kind === 'start', safe = p => green(p) || p.kind === 'finish'

export function createSurfRun(record, save, reduce = false) {
  const pads = track.map(p => ({ ...p, cx: p.x, cz: p.z, top: p.y, used: 0, fall: 0, gone: 0 }))
  const gates = pads.flatMap((p, i) => safe(p) ? [i] : []), pace = createPace(record), v = { x: 0, y: 0, z: 0 }, f = {}, hit = {}, flat = {}
  let me, at, checkpoint, on, elapsed, pending, misses, wait, running, cleared, fresh, previous, buffer, coast, rest, ride, entered, sprayed
  let chain, longest, best, told, praise, praiseUntil, gained, roll, dip, lens, missed, skipped, strafed
  const speedOf = () => hypot(v.x, v.z)
  function restart() {
    checkpoint = elapsed = misses = pending = longest = best = 0
    running = cleared = fresh = false
    previous = record.best
    pace.reset()
    place()
  }
  function place() {
    at = on = checkpoint
    v.x = v.y = v.z = 0
    buffer = coast = rest = wait = entered = sprayed = chain = told = praiseUntil = gained = roll = dip = lens = skipped = strafed = 0
    ride = null; missed = false
    for (const p of pads) mend(p)
    const p = pads[at]
    if (me) Object.assign(me, { x: p.x - sin(p.yaw) * -p.d * .3, z: p.z + cos(p.yaw) * p.d * .3, y: p.y, yaw: p.yaw, pitch: -.2 })
    if (me) me.legs.up = false
  }
  function mend(p) { p.top = p.y; p.used = p.fall = p.gone = 0 }
  const miss = () => { misses++; wait = FEEL.wait; v.x = v.y = v.z = 0; ride = on = null; me.legs.up = true; return 'splash' }
  function reward(text) { praise = text; praiseUntil = elapsed + 1; gained = .24 }
  const next = i => { let k = i + 1; while (k < pads.length - 1 && pads[k].kind === '*') k++; return min(k, pads.length - 1) }
  const over = (p, more = .15) => {
    const dx = me.x - p.x, dz = me.z - p.z, c = cos(p.yaw), s = sin(p.yaw)
    return abs(c * dx - s * dz) <= p.w / 2 + more && abs(s * dx + c * dz) <= p.d / 2 + more
  }
  const sectionAt = x => { let i = 0; while (i < sections.length - 1 && x >= (ROOMS[sections[i].room].box[1] + sections[i].dx + PASSAGE) * SCALE) i++; return sections[i] }

  function land(i) {
    const p = pads[i], gate = gates.find(g => g > checkpoint)
    let short = false
    if (v.y < -9) dip = min(.16, (-v.y - 9) * .02)
    me.y = p.y; v.y = 0; me.legs.up = false
    on = i; rest = 0; ride = null
    if (i > gate) { missed = true; return 'step' }
    if (i > at) {
      // (what was jumped over, but for the small ones of a shortcut, which nobody has to take)
      for (let k = at + 1; k < i; k++) if (pads[k].kind !== '*') { skipped++; short = true }
      if (short) reward('Genväg!')
      at = i
    }
    longest = max(longest, ++chain)
    if (i === gate) {
      checkpoint = i
      pace.gate(gates.indexOf(i), elapsed); pace.sample(me, elapsed)
      if (p.kind === 'finish') { finish(); return 'key' }
      return 'gate'
    }
    if (p.kind === '^') {
      v.y = SPRING; on = null; me.legs.up = true
      const s = speedOf(), k = max(s, 8.5) / (s || 1)
      if (s) { v.x *= k; v.z *= k }
      return 'spring'
    }
    return short || chain % 5 === 0 ? 'perfect' : 'wetstep'
  }
  function finish() {
    cleared = true; v.x = v.z = 0
    fresh = !valid(record.best) || elapsed < record.best
    if (fresh) { record.best = elapsed; record.pace = pace.keep() }
    save()
  }
  function jump() {
    const p = pads[on], s = speedOf()
    // a green tile sends one off where one looks, at least as fast as the rooms after it ask for
    if (green(p)) {
      const want = max(s, p.push), way = s > 3 ? Math.atan2(-v.x, -v.z) : me.yaw
      v.x = -sin(way) * want; v.z = -cos(way) * want
    }
    v.y = MOVE.jump; on = null; buffer = coast = 0
    me.legs.up = true
    strafed = 0
  }
  // ---------- what is in the way ----------
  const r = .25, half = HALF_WIDTH * SCALE - r
  const stop = (axis, to) => { me[axis] = to; v[axis] = 0 }
  // into the doorway round z in the wall at x: a near miss slips round its jamb instead of stopping dead. way: out through it
  function door(z, x, way) {
    const d = me.z - z
    if (me.y > HEAD * SCALE - 1.7 || abs(d) > half + .8) stop('x', x - way * r)
    else if (abs(d) > half) { me.z = z + Math.sign(d) * half; if (v.z * d > 0) v.z = 0 }
  }
  function walls(s, env) {
    const box = ROOMS[s.room].box, west = (box[0] + s.dx) * SCALE, east = (box[1] + s.dx) * SCALE, north = (box[2] + s.dz) * SCALE, south = (box[3] + s.dz) * SCALE
    if (me.x > east) { // in the passage
      const z = (s.exit + s.dz) * SCALE
      if (abs(me.z - z) > half) { me.z = z + clamp(me.z - z, -half, half); v.z = 0 }
      if (me.y > HEAD * SCALE - 1.8) { me.y = HEAD * SCALE - 1.8; v.y = min(0, v.y) }
      return
    }
    if (me.z < north + r) stop('z', north + r); else if (me.z > south - r) stop('z', south - r)
    if (me.x < west + r) { if (s.entry === null) stop('x', west + r); else door((s.entry + s.dz) * SCALE, west, -1) }
    if (me.x > east - r) { if (s.exit === null) stop('x', east - r); else door((s.exit + s.dz) * SCALE, east, 1) }
    // columns, in the room's own metres (the furniture is lower than the tiles). In the great hall the ramps run over them
    if (s.room === 'hall' && me.y > 3) return
    const x = me.x / SCALE - s.dx, z = me.z / SCALE - s.dz, y = me.y / SCALE + s.y
    // (the walls themselves are done above: the plan's own have their doors in other places)
    if (x < box[0] + .4 || x > box[1] - .4 || z < box[2] + .4 || z > box[3] - .4) return
    if (!env.grid.push(x, z, r / SCALE, hit, max(y + .04, s.y + .85), y + .9)) return
    const nx = hit.x - x, nz = hit.z - z, l = hypot(nx, nz)
    if (!l) return
    me.x += nx * SCALE; me.z += nz * SCALE
    along(v, nx / l, 0, nz / l)
  }
  // Onto a ramp's face, or along it: what of the speed runs into it is turned along it
  function surf() {
    for (const r of ramps) {
      if (!face(r, me.x, me.z, f) || me.y > f.y || me.y < f.y - RAMP.thick) continue
      const first = ride !== r, deep = (f.y - me.y) * f.ny
      me.x += f.nx * deep; me.y += f.ny * deep; me.z += f.nz * deep
      along(v, f.nx, f.ny, f.nz)
      if (first) { entered = speedOf(); chain++; longest = max(longest, chain) }
      ride = r; coast = 0; sprayed = .2
      roll += (f.side * .07 - roll) * .05
      return first
    }
    return false
  }
  function move(input, env) {
    if (cleared) return
    if (!running && !input.f && !input.s && !input.jump && !buffer) return
    running = true; elapsed += step
    if (wait > 0) { if ((wait -= step) <= 0) place(); return }
    buffer = max(0, buffer - step); sprayed = max(0, sprayed - step)
    for (const p of pads) {
      if (p.gone) { if ((p.gone -= step) <= 0) mend(p) }
      else if (p.fall) { p.fall += step; p.top = p.y - (reduce ? 0 : 10 * p.fall ** 2); if (p.fall > .6) { p.gone = FEEL.back; p.fall = 0 } }
      else if (p.used && (p.used += step) > p.section.hold) { p.fall = step; if (pads[on] === p) { on = null; me.legs.up = true; coast = 0 } }
    }
    const want = input.jump || buffer > 0
    let event
    if (on !== null) {
      const p = pads[on]
      if (!safe(p) && !p.used) p.used = step
      if (want) jump()
      else {
        // (the first moment after a landing costs nothing: a jump just late is still a clean one)
        if ((rest += step) > FEEL.clean) { onGround(v, me.yaw, input.f, input.s, step); if (rest > .3) chain = 0 }
        if (!over(p)) { on = null; coast = FEEL.late; v.y = 0; me.legs.up = true }
      }
    } else if (coast > 0) {
      coast -= step
      if (want) { const y = me.y; on = at; jump(); me.y = y }
    }
    const was = me.y, speed = speedOf()
    if (on === null) {
      v.y -= MOVE.gravity * step
      inAir(v, me.yaw, input.f, input.s, step, !!ride)
      if (!ride && input.s) strafed += speedOf() - speed
    }
    me.x += v.x * step; me.z += v.z * step; me.y += v.y * step
    const s = sectionAt(me.x)
    walls(s, env)
    if (on !== null) return
    const last = ride, first = surf()
    if (first) event = 'stroke'
    else if (last && (!ride || !onRamp())) {
      ride = null
      const won = speedOf() - entered
      if (won > 3) { reward('Ren surf! +' + kmh(won) + ' km/h'); event = 'swing' }
    }
    if (v.y <= 0) for (let i = max(0, at - 4); i < min(pads.length, at + 16); i++) {
      const p = pads[i]
      if (p.fall || p.gone || me.y > p.y || was < p.y - FEEL.lip || !over(p)) continue
      // (under its top, but just: lifted up over the lip)
      if (strafed > 1.3 && !p.kind.startsWith('^')) { reward('Strafe! +' + kmh(strafed) + ' km/h') }
      return land(i)
    }
    // the water, the deck, and the terraces of the great hall (not in the passage: its floor is its own)
    const x = me.x / SCALE - s.dx, y = me.y / SCALE + s.y, inside = x < ROOMS[s.room].box[1] - .3
    if (me.y < .1 || inside && y < floorAt(x, me.z / SCALE - s.dz, y + .3) - .05) return miss()
    const top = kmh(speedOf())
    best = max(best, top)
    if (top >= told + 10 && top >= 30) { told = floor(top / 10) * 10; reward(told + ' km/h!'); return event ?? 'perfect' }
    return event
  }
  // still on the face last surfed, or a hair over it
  const onRamp = () => face(ride, me.x, me.z, flat) && me.y < flat.y + .12 && me.y > flat.y - RAMP.thick
  restart()
  return {
    ramps, sections,
    attach(player) { me = player; place() },
    tick(dt, input, env) {
      pending += min(.25, dt)
      let event
      while (pending >= step) {
        pending -= step
        gained = max(0, gained - step)
        event = move(input, env) || event
        if (!cleared && running) pace.sample(me, elapsed)
        dip *= .9
        if (!ride) roll += ((on === null ? -input.s * .018 : 0) - roll) * .05
        lens += (clamp((speedOf() - 6.5) * 1.15, 0, 17) - lens) * .04
      }
      return event
    },
    tap() { buffer = FEEL.early },
    restart,
    get pads() { return pads }, get at() { return at }, get next() { return next(at) },
    get section() { return me ? sectionAt(me.x) : sections[0] },
    // which room stands on its own site: the next one from half way through the passage
    get frame() { const s = this.section, end = (ROOMS[s.room].box[1] + s.dx + PASSAGE / 2) * SCALE; return s.exit !== null && me?.x > end ? sections[s.index + 1] : s },
    get index() { return this.section.index },
    get cleared() { return cleared }, get chain() { return chain }, get elapsed() { return elapsed }, get misses() { return misses }, get skipped() { return skipped },
    get speed() { return speedOf() }, get velocity() { return v }, get on() { return on },
    get roll() { return reduce ? 0 : roll }, get lens() { return reduce ? 0 : lens }, get lower() { return reduce ? 0 : dip },
    get ride() { return ride ? 'surf' : null }, get reduced() { return reduce },
    get spray() { return reduce || wait ? 0 : ride ? .8 : sprayed },
    get feet() { return me },
    get reward() { return elapsed < praiseUntil ? praise : '' }, get flash() { return reduce ? 0 : gained / .24 },
    get swing() { return null },
    get ghost() { return !reduce && !cleared && pace.ghost.visible ? pace.ghost : null },
    get split() { return pace.split(elapsed) },
    get moving() { return running && !cleared && pads.some(p => p.used || p.fall || p.gone) },
    space: false, tod: null, keys: 'A/D + mus Strafa · R Omstart · X Ut',
    get bearing() {
      if (!me || cleared) return 0
      const t = ride ? ride.pts.at(-1) : pads[next(at)], a = ride || t.kind !== 'finish' ? t : aim()
      return me.yaw - Math.atan2(me.x - a.x, me.z - a.z)
    },
    get action() { return cleared ? 'Lämna simhallen' : null },
    get goal() { return `Ny parkour · ${ROOMS[this.section.room].name}` },
    get score() {
      const speed = kmh(speedOf()) + ' km/h'
      if (cleared) return [time(elapsed), medalOf(elapsed), 'Toppfart ' + best + ' km/h'].filter(Boolean).join('   ·   ')
      return [time(elapsed), speed, chain + ' i rad'].join('   ·   ')
    },
    get progress() { return at / (pads.length - 1) },
    get flow() { return clamp(speedOf() / 20, 0, 1) },
    get comparison() {
      const d = this.split
      if (cleared && valid(previous)) { const k = previous - elapsed; return (k > 0 ? '−' : '+') + time(abs(k)) }
      if (!cleared && d !== null) return (d <= 0 ? 'Före ' : 'Efter ') + time(abs(d))
      return valid(record.best) ? 'Bäst ' + time(record.best) : MEDALS[0][0] + ' ' + time(MEDALS[0][1])
    },
    get hint() {
      if (cleared) { const k = MEDALS.findLastIndex(([, t]) => t < elapsed), up = MEDALS[k]; return (fresh ? 'Nytt rekord!' : 'I mål!') + '   ·   ' + misses + ' missar' + (up ? '   ·   ' + up[0] + ' ' + time(up[1]) : '') }
      if (wait > 0) return 'Försök igen!'
      if (missed) return 'Du missade en grön platta'
      if (this.section.room === 'hall') return at >= 0 && pads[at].section.room === 'hall' ? 'Surfa · Håll A eller D in mot rampen och titta längs den' : 'Orange kastar upp dig mot rampen'
      if (!at) return 'Håll mellanslag · W styr, men ger ingen fart'
      if (this.section.room === 'kanal') return 'Plattorna ligger allt längre isär: strafa för mer fart'
      return 'Strafa: håll A och vrid musen åt vänster, sedan D åt höger'
    },
    keep: () => ({ version: 2, checkpoint, elapsed, misses }),
    // on from a green tile, after the page has been loaded again
    back(k) {
      if (k?.version !== 2 || !gates.includes(k.checkpoint) || pads[k.checkpoint].kind === 'finish' || !valid(k.elapsed)) return
      restart()
      checkpoint = k.checkpoint; elapsed = k.elapsed; misses = Number.isSafeInteger(k.misses) && k.misses > 0 ? k.misses : 0
      pace.reset(null, elapsed)
      place()
    },
  }
  // over the ramps the arrow points at the next ridge ahead, and then at the finish
  function aim() { for (const r of ramps) if (r.pts[0].x > me.x + 2) return r.pts[0]; return pads.at(-1) }
}
