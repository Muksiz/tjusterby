// The simhall endurance run. Bathworld supplies input, pontoons draws the same centres,
// banks and rope as the runner uses here. Coordinates are metres at the runner's feet.
import { sections, track, INTERVAL, HALF_WIDTH, HEAD, SCALE } from '../world/bath/courses.js'
import { moves, surface, swingHeight } from '../world/bath/obstacles.js'
import { BATHER, ROOMS } from '../world/bath/bathplan.js'
import { EVENING_T, NIGHT_T } from '../world/daytime.js'
import { createPace } from './parkourpace.js'
import { eur } from '../tycoon/euro.js'

const { min, max, abs, sin, cos, hypot, sqrt, ceil } = Math
const clamp = (x, a, b) => min(b, max(a, x))
const validTime = t => Number.isFinite(t) && t > 0
const time = t => t.toFixed(2).replace('.', ',') + ' s'
const hints = { '^': 'Håll Glid på svikten och släpp vid full laddning', '~': 'Blå flottar rör sig i sidled', '!': 'Rött sjunker – hoppa direkt', '+': 'Grönt sparar din plats', '|': 'Sikta mitt på bommen' }
const step = 1 / 120
const riding = new Set(['surf', 'current', 'ice', 'rail', 'wall', 'slide', 'rope'])
const sounds = { surf: 'stroke', current: 'wade', skim: 'skip', ice: 'skate', rail: 'grind', wall: 'step', kick: 'kick', slide: 'skate', rope: 'swing', vault: 'step' }

// pay(fresh): the run is completed, with a new record or not: what it pays in euros (state.js payRun)
export function createParkour(record, save, reduce = false, pay = () => 0) {
  const pads = track.map(p => ({ ...p, cx: p.x, cz: p.z, top: p.y }))
  const sinking = pads.filter(p => p.kind === '!' || p.kind === '^')
  const pace = createPace(record), hit = {}
  let me, at, checkpoint, elapsed, misses, wait, cleared, running, fresh
  let vx, vz, vy, chain, boost, rest, air, sunk, pending, gravity, speed
  let buffer, held, edge, pull, charge, ride, progress, lateral, drift, flow, carried, wallTime
  let duck, roll, dip, lens, praise, praiseUntil, streak, longest, sliding, wasDown, slideWindow, kickPush, launch
  let beat, gained, burst, previousBest, won
  function restart() {
    checkpoint = elapsed = misses = pending = longest = won = 0
    previousBest = record.best
    running = cleared = fresh = false
    pace.reset()
    reset()
  }
  function reset() {
    at = checkpoint
    vx = vz = vy = chain = rest = sunk = wait = 0
    flow = buffer = edge = pull = charge = progress = lateral = drift = carried = wallTime = 0
    roll = dip = duck = lens = praiseUntil = streak = beat = gained = burst = 0
    air = held = sliding = wasDown = false
    slideWindow = kickPush = launch = 0
    ride = null
    boost = min(5, checkpoint)
    for (const q of sinking) q.top = q.y
    const p = pads[at]
    if (me) {
      me.x = p.x; me.z = p.z; me.y = p.y; me.yaw = p.yaw; me.pitch = -.4
      me.legs.up = false
    }
  }
  function finish() {
    cleared = true
    vx = vz = 0
    fresh = !validTime(record.best) || elapsed < record.best
    if (fresh) { record.best = elapsed; record.pace = pace.keep() }
    record.done = true
    record.run = null
    won = pay(fresh)
    save()
  }
  function on(p, extra = 0) {
    const dx = me.x - p.cx, dz = me.z - p.cz, c = cos(p.yaw), s = sin(p.yaw)
    return abs(c * dx - s * dz) <= p.w / 2 + .12 + extra && abs(s * dx + c * dz) <= p.d / 2 + .12 + extra
  }
  function miss() { misses++; wait = .28; vx = vz = 0; ride = null; return 'splash' }
  function reward(text, amount) {
    flow = min(1, flow + amount)
    praise = text; praiseUntil = elapsed + .84; gained = .24
  }
  function clearChain() {
    chain = streak = flow = 0
    boost = at === checkpoint ? min(5, at) : 0
  }
  function land(p, q, caught = false) {
    const impact = -vy
    if (impact > 6) dip = min(.16, (impact - 6) * .026)
    if (p.y > q.y + .32) flow = min(1, flow + min(.24, (p.y - q.y) * .14))
    if (ride === 'wall') wallTime = .15
    if (p.move === 'skim' || p.move === 'current' || p.move === 'surf') burst = .26
    // A held jump chains reliably. A fresh press just before a clean landing earns a faster takeoff.
    beat = buffer > 0 && !caught && on(q, -.18) && !ride ? .11 : 0
    if (beat) reward('Perfekt tajming!', .14)
    if (!caught && on(q, -min(.38, q.w * .2))) {
      streak++
      flow = min(1, flow + .05)
      if (streak % 10 === 0) reward(streak + ' mitt i prick!', .2)
    } else {
      streak = 0
      flow *= .82
    }
    me.y = q.banked && ride === 'surf' ? surface(p, q, 1, lateral) : q.y; me.legs.up = air = false
    ride = null
    rest = sunk = edge = charge = 0
    p.top = p.y
    at++
    if (caught) clearChain()
    else longest = max(longest, ++chain)
    if (q.kind === '+') {
      checkpoint = at
      pace.gate(at / INTERVAL, elapsed)
      pace.sample(me, elapsed)
      record.run = keep()
      save()
      return 'gate'
    }
    if (q.kind === 'finish') { finish(); return 'key' }
    if (caught) return 'step'
    return beat ? 'perfect' : sounds[p.move] ?? (streak && streak % 10 === 0 ? 'gate' : 'wetstep')
  }
  // Between the jambs the new open passage replaces the old floor plan's exterior walls.
  function blocked(r, env) {
    const box = ROOMS[r.room].box
    const x = me.x / SCALE - r.dx, z = me.z / SCALE - r.dz, y = me.y / SCALE + r.y
    const head = y + (BATHER.eye - (sliding ? .68 : 0)) / SCALE, radius = .19 / SCALE
    if (x <= box[0] + radius || x >= box[1] - radius) {
      const door = x <= box[0] + radius ? r.entry : r.exit
      return door === null || abs(z - door) + radius > HALF_WIDTH || head > r.y + HEAD
    }
    if (x <= box[0] + .38 || x >= box[1] - .38 || !env.grid.push(x, z, radius, hit, y + .04, head)) return false
    // Graze the side of a post without losing the run. Never push through a head-on hit.
    const dx = hit.x - x, dz = hit.z - z, depth = hypot(dx, dz)
    if (depth > .045 || dx * vx + dz * vz < -.7 * depth * hypot(vx, vz)) return true
    me.x += dx * SCALE; me.z += dz * SCALE
    return false
  }
  function animate() {
    for (let i = at; i <= min(at + 12, pads.length - 1); i++) {
      const q = pads[i]
      if (q.kind !== '~') continue
      const d = sin(elapsed * 1.65 + q.x) * q.w * .38
      const x = q.x + d * cos(q.yaw), z = q.z - d * sin(q.yaw)
      if (i === at && !air) { me.x += x - q.cx; me.z += z - q.cz }
      q.cx = x; q.cz = z
    }
  }
  // Choose an arc once at takeoff. Extra momentum shortens the time across the gap.
  // Keep the player's direction and air braking independent of the vertical motion.
  function jump(p, q, power, crouch, release = false) {
    const spring = p.kind === '^', kick = p.move === 'kick', skim = p.move === 'skim'
    const timed = buffer > 0 && (air || chain > 0 || wallTime > 0)
    const sweet = charge > .12 && charge < .27
    const boostSlide = crouch && !spring && slideWindow > 0 && hypot(vx, vz) > 3
    if (sweet) reward('Perfekt svikt!', .55)
    else if (timed && (kick || skim || release)) reward(kick ? 'Väggspark!' : skim ? 'Perfekt studs!' : 'Perfekt släpp!', .36)
    else if (boostSlide) reward('Glidhopp', .1)
    const length = release ? max(.55, p.distance - progress) : p.distance
    const forward = (p.cx - me.x) * -sin(p.yaw) + (p.cz - me.z) * -cos(p.yaw)
    const reach = clamp(p.distance + forward, length * .55, length * 1.25)
    const extra = max(0, hypot(vx, vz) - 7) * .027 + carried
    const skill = sweet ? .53 : timed && (skim || release || kick) ? .24 : boostSlide ? .18 : 0
    const scale = power + min(.29, extra) + max(beat, skill) + (skim ? .18 : 0)
    const duration = ceil(clamp((.32 + length * .085) / scale, .23, spring ? .85 : .62) / step) * step
    const rise = release ? .36 + (ride === 'surf' ? .42 * abs(lateral) : 0) : spring ? 1.85 + (sweet ? .85 : charge) : kick ? 1.22 : skim ? .47 :
      p.move === 'vault' ? 1.05 : clamp(length * .23, .72, .87) + min(.5, carried)
    gravity = 8 * rise / (duration * duration)
    vy = (4 * rise + q.y - me.y) / duration
    speed = reach / duration
    // Push away from the tiles for the first part of the jump, then let air steering take over.
    kickPush = kick || ride === 'wall' ? -p.side * 4.2 : 0
    launch = .14
    if (boostSlide) slideWindow = 0
    beat = 0
    air = me.legs.up = true
    carried = buffer = edge = wallTime = charge = 0
    ride = null
  }
  function mount(p) {
    const c = cos(p.yaw), s = sin(p.yaw)
    ride = p.move
    if (!p.banked) {
      progress = max(0, (p.cx - me.x) * s + (p.cz - me.z) * c)
      lateral = (me.x - p.cx) * c - (me.z - p.cz) * s
    } else progress = 0
    drift = clamp(vx * c - vz * s, -2, 2)
    speed = clamp(-vx * s - vz * c + beat * 14, 6.8, 13)
    beat = 0
    buffer = 0
    me.legs.up = air = true
  }
  function traverse(p, q, input, along, across, released, env) {
    const t = progress / p.distance, rope = ride === 'rope', surf = ride === 'surf'
    sliding = ride === 'slide'
    // On the return half of a swing, let go to launch. A held jump releases at the far end.
    if (rope && released && t < .32) return miss()
    if (t > .28 && t < .86 && ((rope && released) || (buffer && !sliding && !rope))) {
      if (rope) buffer = .12
      jump(p, q, 1 + flow * .2, input.slide, true)
      return 'kick'
    }
    if (rope && t >= .64) {
      jump(p, q, 1 + flow * .2, false, true)
      return 'swing'
    }
    const rail = ride === 'rail', ice = ride === 'ice', current = ride === 'current'
    const limit = rail ? .68 : ride === 'wall' ? .85 : surf ? 1.46 : 1.1
    const sideways = drift * drift
    const traction = ice ? .024 : rail || rope ? .13 : .068
    const slope = (p.y - q.y) / p.distance
    const drive = current ? 12 : input.slide && sliding ? 12 : surf || ice ? 9.5 : 8.6
    speed += ((drive + flow * 2) * clamp(along + .13, 0, 1) - speed) * (ice ? .013 : .036)
    speed = clamp(speed + step * (slope * 23 + (rope ? 18 * (1 - 2*t) : 0)), 0, 15)
    drift += (across * 8 - drift) * traction
    if (current) drift += sin(progress * 1.4 + at) * .035
    if (surf) drift -= lateral * .12
    lateral += drift * step
    progress = min(p.distance, progress + speed * step)
    if (abs(lateral) > limit || speed < 1.2) return miss()
    const u = progress / p.distance, c = cos(p.yaw), s = sin(p.yaw)
    const y = surface(p, q, u, lateral)
    const height = rope ? y + swingHeight(p, u) : ride === 'wall' ? y + .25 * sin(Math.PI * u) : y
    // Exchange height with forward speed when crossing the banks of the flume.
    if (surf) {
      const bankDrop = me.y - height - slope * speed * step
      speed = sqrt(clamp(speed * speed + sideways - drift * drift + 36 * bankDrop, 4, 225))
    }
    vx = -s * speed + c * drift; vz = -c * speed - s * drift
    vy = (height - me.y) / step
    const ax = surf ? p.bankX + (q.bankX - p.bankX) * u : c
    const az = surf ? p.bankZ + (q.bankZ - p.bankZ) * u : -s
    me.x = p.cx - s * progress + ax * lateral
    me.z = p.cz - c * progress + az * lateral
    me.y = height
    if (blocked(p.section, env)) return miss()
    if (u === 1) {
      if (surf || ice || current) carried = clamp((speed - 8) * .068, 0, .45)
      if (!q.banked && !on(q, .14)) return miss()
      if (sliding && input.slide) reward('Under bommen!', .14)
      return land(p, q)
    }
  }
  function move(input, env) {
    if (cleared) return
    const { f, s } = input, len = hypot(f, s)
    if (!running && !len && !input.jump && !buffer) return
    running = true; elapsed += step
    if (wait > 0) { if ((wait -= step) <= 0) reset(); return }
    const p = pads[at], q = pads[at+1]
    if (!reduce) animate()
    if (input.slide && !wasDown) slideWindow = .28
    else slideWindow = max(0, slideWindow - step)
    wasDown = !!input.slide
    const released = held && !input.jump
    if (!held && input.jump) buffer = .12
    held = input.jump
    const want = held || buffer > 0
    buffer = max(0, buffer - step)
    wallTime = max(0, wallTime - step)
    if (pull > 0) {
      // Only award the gate (including the finish) once both feet reach it.
      const t = min(1, step / pull)
      me.x += (q.cx - me.x) * t; me.z += (q.cz - me.z) * t
      me.y += (q.y - me.y) * t
      pull = max(0, pull - step)
      if (!pull) return land(p, q, true)
      return
    }
    const c = cos(me.yaw), b = sin(me.yaw)
    const dx = (s * c - f * b) / (len || 1), dz = (-f * c - s * b) / (len || 1)
    const along = -dx * sin(p.yaw) - dz * cos(p.yaw)
    const across = dx * cos(p.yaw) - dz * sin(p.yaw)
    const power = 1 + min(chain + boost, 5) * .04 + flow * .13
    if (!air) {
      rest += step
      if (rest > .17 && !charge) clearChain()
      sliding = !!input.slide && !!len
      if (p.kind === '!') {
        sunk += step
        if (!reduce) me.y = p.top = p.y - .2 * (sunk / .62) ** 2
        if (sunk > .62) return miss()
      }
      if (p.kind === '^' && input.slide && charge < .32) {
        charge += step
        me.y = p.top = p.y - (reduce ? 0 : .18 * sin(charge * 8))
        return
      }
      if (p.move === 'skim' && p.y < .1 && (rest > .12 || (want && hypot(vx, vz) < 3.2))) return miss()
      if (riding.has(p.move)) {
        // Give the player a moment to turn into a new surface at a sharp bend.
        if (along > .45 && (want || input.slide || p.move !== 'rope' && p.move !== 'wall')) mount(p)
        else if (want && rest <= .11) return
      } else if (want || charge || p.move === 'vault' && along > .65) {
        jump(p, q, power, sliding)
        if (p.kind === '^') return 'spring'
      }
    }
    if (ride) return traverse(p, q, input, along, across, released, env)
    const target = air ? speed : sliding ? 9 : 6.35
    // A quick change of heading just after landing should be enough for a hairpin.
    const steer = !air ? sliding ? .1 : .36 : !len ? .08 : launch > 0 && along > .82 ? .26 : .19
    vx += (dx * target - vx) * steer
    vz += (dz * target - vz) * steer
    if (air && launch > 0) {
      launch -= step
      vx += kickPush * cos(p.yaw) * steer
      vz -= kickPush * sin(p.yaw) * steer
      kickPush *= .94
    }
    me.x += vx * step; me.z += vz * step
    const prev = me.y
    if (air) { me.y += (vy - gravity * step / 2) * step; vy -= gravity * step }
    if (blocked(p.section, env)) return miss()
    if (!air) {
      if (on(p)) edge = 0
      else if ((edge += step) > (p.move === 'kick' ? .15 : .1)) return miss()
      return
    }
    if (vy < 0) {
      if (prev >= q.y && me.y <= q.y) {
        if (on(q)) return land(p, q)
        // Catch a near miss going towards the lip. Pulling up takes time and breaks flow.
        if (q.y >= .1 && !q.banked && on(q, .36) && want && along > .25) {
          pull = .26
          clearChain()
          me.y = q.y - .32
          vx = vy = vz = 0
          return 'step'
        }
      }
      if (prev >= p.y && me.y <= p.y && on(p)) {
        me.y = p.y; me.legs.up = air = false; rest = 0; clearChain()
      } else if (me.y < min(p.y, q.y) - .24) return miss()
    }
  }
  function keep() { return { version: 1, checkpoint, elapsed, misses, cleared, longest, pace: pace.keep() } }
  restart()
  return {
    attach(player) { me = player; reset(); if (record.run) this.back(record.run) },
    tick(dt, input, env) {
      pending += min(.25, dt)
      let event
      while (pending >= step) {
        pending -= step
        burst = max(0, burst - step)
        gained = max(0, gained - step)
        event = move(input, env) || event
        if (!cleared && running) pace.sample(me, elapsed)
        const v = hypot(vx, vz)
        duck += ((sliding ? .67 : 0) - duck) * .24
        dip *= .88
        roll += ((ride === 'wall' ? pads[at].side * .104 : ride === 'surf' ? lateral * .065 : 0) - roll) * .09
        lens += (clamp((v - 5) * 1.24, 0, 10) - lens) * .046
      }
      return event
    },
    tap() { buffer = .12 },
    restart() { restart(); record.run = null; save() },
    sections,
    get pads() { return pads }, get at() { return at },
    get section() { return pads[at].section },
    get index() { return this.section.index },
    get cleared() { return cleared }, get chain() { return chain }, get elapsed() { return elapsed },
    get speed() { return hypot(vx, vz) },
    get roll() { return reduce ? 0 : roll },
    get lens() { return reduce ? 0 : lens },
    get lower() { return reduce ? 0 : duck + dip },
    get ride() { return ride },
    get reduced() { return reduce },
    get spray() { return reduce || wait ? 0 : max(burst / .26, ride === 'surf' || ride === 'current' ? .7 : 0) },
    get feet() { return me },
    get reward() { return elapsed < praiseUntil ? praise : '' },
    get flash() { return reduce ? 0 : gained / .24 },
    get swing() { return ride === 'rope' ? progress / pads[at].distance : null },
    get ghost() { return !reduce && !cleared && pace.ghost.visible ? pace.ghost : null },
    get split() { return pace.split(elapsed) },
    get moving() {
      if (!running || cleared || reduce) return false
      if (pads[at].kind === '!' || charge || ride === 'rope') return true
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
      return time(elapsed) + (cleared ? '   ·   Längsta svit ' + longest : '   ·   ' + Math.round(this.speed * 3.6) + ' km/h   ·   ' + chain + ' i rad')
    },
    get progress() { return at / (pads.length - 1) },
    get flow() { return flow },
    get comparison() {
      const diff = this.split
      if (cleared && validTime(previousBest)) {
        const gain = previousBest - elapsed
        return gain > 0 ? '−' + time(gain) : '+' + time(-gain)
      }
      if (!cleared && diff !== null) return (diff <= 0 ? 'Före ' : 'Efter ') + time(abs(diff))
      return record.best ? 'Bäst ' + time(record.best) : at + '/' + (pads.length - 1)
    },
    get hint() {
      if (cleared) return (fresh ? 'Nytt rekord!' : 'I mål!') + '   ·   ' + misses + ' missar' + (won ? '   ·   +' + eur(won) : '')
      if (wait > 0) return 'Försök igen!'
      if (pull > 0) return 'Grepp!'
      if (!at) return 'Håll W och mellanslag för att kedjehoppa'
      if (charge > 0) return charge < .12 ? 'Ladda…' : 'Släpp!'
      const p = pads[at], q = pads[at+1], move = moves[p.move ?? q.move]
      if (p.kind === '^' || q.kind === '^') return hints['^']
      if (move) return move[0] + ' · ' + move[2]
      if (at < 5) return 'Tryck på hopp strax före landning för extra fart'
      if (at === 9) return 'Grönt sparar din plats · Guld visar ditt flyt'
      return hints[p.kind] ?? hints[q.kind] ?? 'Följ pilarna till mål'
    },
    keep,
    back(k) {
      if (k?.version !== 1 || (k.checkpoint && !validTime(k.elapsed)) || !Number.isInteger(k.checkpoint) || (k.checkpoint !== 0 && pads[k.checkpoint]?.kind !== '+')) return
      restart()
      checkpoint = k.checkpoint
      if (validTime(k.elapsed)) elapsed = k.elapsed
      if (Number.isSafeInteger(k.misses) && k.misses > 0) misses = k.misses
      if (Number.isSafeInteger(k.longest) && k.longest > 0 && k.longest < track.length) longest = k.longest
      pace.reset(k.pace, elapsed)
      reset()
      if (k.cleared && validTime(record.best)) {
        cleared = true; at = pads.length - 1
        const p = pads[at]
        me.x = p.x; me.y = p.y; me.z = p.z; me.yaw = p.yaw
      }
    },
  }
}
