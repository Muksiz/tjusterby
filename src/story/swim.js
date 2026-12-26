// Sista simmaren (docs/story-mode.md): the second mission, an ordinary morning swim that stops being one. Its steps, the
// dives from pool to pool, the swim in the air over the great hall, and which of the rooms' games (swimgames.js) are on.
// No DOM, no three.js (tests/swim.test.js); swimworld.js draws it and puts it into world/bath/bathworld.js.
import { BATHER, PORTALS, ROOMS, WATER, floorAt, poolAt } from '../world/bath/bathplan.js'
import { STEP_OFF_TIME, stepOff } from '../world/bath/bathanim.js'
import { MORNING_T } from '../world/daytime.js'
import { GAMES, clamp, gaze, near } from './swimgames.js'

const { PI, sin, cos, hypot, atan2, max } = Math, EYES = BATHER.eye

// byt: open your locker; dusch; langder: four lengths; klocka: look what time it is; dyk: from pool to pool; fritt: the rooms, for
// as long as one likes. How the level ends is not decided yet: it is left open
export const STEPS = ['byt', 'dusch', 'langder', 'klocka', 'dyk', 'fritt']
export const freshSwim = () => ({ begun: false, step: 'byt', laps: 0, dives: 0, cleared: [], games: {}, tint: null, who: 0 })
export const LENGTHS = 4
export const GOALS = {
  byt: 'Byt om vid ditt skåp', dusch: 'Duscha innan du badar', langder: 'Simma fyra längder i stora bassängen', klocka: 'Titta på klockan på väggen',
  dyk: 'Dyk till ljuset på bassängens botten', fritt: 'Utforska simhallen',
}
// what to do now, from the mission's kept state M
export const swimGoal = M => M.step === 'langder' ? `${GOALS.langder} (${M.laps} av ${LENGTHS})` : GOALS[M.step]
// the clock over the race pool's far end. It has stopped at TIME
export const CLOCK = { x: 49.9, y: 7, z: -46.5, r: 1.5 }
export const TIME = '06.10'
// the lights on the pools' floors: down into one, up from the next. The first five are the way into the dream
export const DRAINS = [
  { pool: 'tavling', x: 21, z: -45.1875, y: -2 }, { pool: 'gron', x: 64.5, z: -54, y: -1.35 }, { pool: 'neon', x: 20, z: 14, y: -1.1 }, { pool: 'manet', x: 70, z: 12, y: -1.5 }, { pool: 'aero', x: 65, z: -76, y: -1.35 }, { pool: 'sjo', x: -107, z: -76.5, y: -1.38 },
]
const CALLS = [
  'God morgon. Kan den sista simmaren vänligen lämna vattnet.', 'Den sista simmaren ombeds lämna vattnet. Det är ingen brådska.', 'Vi upprepar: den sista simmaren. Det är bara en kvar.',
  'Den sista simmaren tittar just nu upp mot högtalaren.', 'Det är dig vi menar. Men stanna gärna.',
]
// (the sauna asks who swims when one rests)
const WHO = ['Luften bär. Du simmar själv, precis som du sa.', 'Luften bär. Det är vattnet som har lånat ut dig.', 'Luften bär. Någon annan får stå på golvet så länge.']
// the doors from the hall to the pool rooms: shut until 06.11
export const SHUTTERS = PORTALS.filter(p => p.a === 'hall' && p.y === 0 && !p.see)
const dreaming = step => step === 'dyk' || step === 'fritt'
export const shutAt = step => ['byt', 'dusch', 'langder', 'klocka'].includes(step)

// from the high pool's edge one swims out into the air
export const LEDGE = { x: -39.2, y: 9, z: -52 }

// what a frame tells of the player. me: the bather (bathplan.js); input: the keys; eyes; room: its id
export function playerOf(p, me, input, eyes, room, sitting, dt, settling = false) {
  const turned = Math.abs(atan2(sin(me.yaw - (p.yaw ?? me.yaw)), cos(me.yaw - (p.yaw ?? me.yaw)))) + Math.abs(me.pitch - (p.pitch ?? me.pitch)), c = cos(me.pitch)
  const was = p.x === undefined ? 0 : hypot(me.x - p.x, me.z - p.z)
  return Object.assign(p, {
    turn: dt ? turned / dt : 0, speed: dt ? Math.min(12, was / dt) : 0, x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, ex: eyes.x, ey: eyes.y, ez: eyes.z, dx: -sin(me.yaw) * c, dy: sin(me.pitch), dz: -cos(me.yaw) * c,
    f: input.f || 0, s: input.s || 0, run: !!input.run, jump: !!input.jump, crouch: !!input.crouch, swim: me.swim, under: me.under, wade: me.wade, dive: me.dive, pool: me.pool?.id ?? null, room, sitting, settling: !!settling,
  })
}
const REST = { roll: 0, eye: 1, mist: 0, dark: 0, night: 0, drift: 1, pace: 1, after: 0, hour: null, winter: null, breath: 0, frost: 0, white: 0, backFloat: 0 }

// kept: the mission's saved part. hooks: say(text) the loudspeakers, tell(text) what is seen or heard, sound(name, ...), card(text), ask(question, answers, then, never),
// warp({ x, y, z, yaw, wet }), lift(dy), ride(points, then), void(), onStep(step), onClear(game), rnd(), reduce
export function createSwim(kept, hooks) {
  const M = kept, fx = { ...REST }, on = new Map(), say = text => hooks.say?.(text), rnd = hooks.rnd ?? Math.random
  const stepPose = { active: false, dpitch: 0, roll: 0 }, stepOut = { x: 0, y: 0, z: 0, pitch: 0, roll: 0 }
  let t = 0, room = null, side = 0, look = 0, armed = true, calm = 0, stay = 0, fly = null
  const go = step => { M.step = step; hooks.onStep?.(step) }
  const drains = DRAINS.map(d => ({ k: 'drain', x: d.x, y: d.y + .04, z: d.z, c: 0xfff0b8, s: 1, on: 1 }))
  function open(g) {
    if (on.has(g.id)) return on.get(g.id)
    const w = {
      say, tell: text => hooks.tell?.(text), sound: (...a) => hooks.sound?.(...a), note: i => hooks.sound?.('swimNote', i), card: text => hooks.card?.(text), ask: (...a) => hooks.ask?.(...a), warp: at => hooks.warp?.(at), lift: dy => hooks.lift?.(dy),
      ride: (...a) => hooks.ride?.(...a), void: () => hooks.void?.(), rnd, fx, all: M, get kept() { return M.games[g.id] ??= {} }, get done() { return M.cleared.includes(g.id) },
      win() { if (M.cleared.includes(g.id)) return; M.cleared.push(g.id); hooks.sound?.('win'); hooks.onClear?.(g, M.cleared.length); if (M.cleared.length === GAMES.length) say('Badkortet är fullt. Den sista simmaren får stanna så länge hen vill.') },
    }
    const o = g.make(w); o.g = g; o.w = w; on.set(g.id, o)
    return o
  }
  const shut = g => { on.delete(g.id) }
  const games = () => [...on.values()]
  function enter(id) {
    room = id
    Object.assign(fx, REST, { pace: fx.pace })
    for (const o of games()) if (!o.g.far && o.g.room !== id) shut(o.g)
    if (M.step === 'fritt') for (const g of GAMES) if (g.far || g.room === id) open(g)
  }

  return {
    fx, M, stepPose,
    get step() { return M.step }, get flying() { return !!fly }, get games() { return on }, get room() { return room },
    get hour() { return fx.hour ?? (dreaming(M.step) ? .17 : MORNING_T + .045) },
    get dream() { return dreaming(M.step) },
    begin() {
      M.begun = true
    },
    // out in the air over the hall ({ x, y, z }, or null), and out there again (story/resume.js)
    keep: () => fly && { x: fly.x, y: fly.y, z: fly.z },
    back(at) { fly = at ? { x: at.x, y: at.y, z: at.z } : null; stepPose.active = false; stepPose.dpitch = 0; stepPose.roll = 0 },
    // the game told of on the screen: { name, how, status, done }. Of two in a room, the one nearer at hand
    task(p) {
      if (M.step !== 'fritt') return null
      let best = null, bd = 1e9
      for (const o of games()) if (o.g.room === room) { const at = o.spots?.[0] ?? o.things[0] ?? { x: 86, z: 14 }, d = hypot(p.x - at.x, p.z - at.z); if (d < bd) { bd = d; best = o } }
      return best && { id: best.g.id, name: best.g.name, how: best.g.how, status: best.status?.() ?? '', done: M.cleared.includes(best.g.id) }
    },
    // everything to be drawn now
    things(out = []) {
      out.length = 0
      if (dreaming(M.step)) for (const d of drains) out.push(d)
      for (const o of games()) for (const q of o.things) if (!q.off && !(o.g.far && q.room && q.room !== room)) out.push(q)
      return out
    },
    // what E does here, if it is the mission's
    spot(p) {
      if (M.step === 'fritt' && !fly && near(p, LEDGE.x, LEDGE.z, 3.6) && p.y > 7.5) return {
        id: 'ut', label: 'Simma ut',
        use() {
          if (hooks.reduce) {
            fly = { x: p.ex, y: p.ey, z: p.ez }
          } else {
            const fx = -sin(p.yaw), fz = -cos(p.yaw)
            let dx = fx > .55 ? fx : 1, dz = fx > .55 ? fz : 0
            const dl = hypot(dx, dz) || 1; dx /= dl; dz /= dl
            const dist = clamp(max(2.2, (-37 - p.ex) / dx), 2.2, 3.2)
            fly = {
              x: p.ex, y: p.ey, z: p.ez,
              step: { t: 0, from: { x: p.ex, y: p.ey, z: p.ez, pitch: p.pitch }, dir: { x: dx, z: dz, dist }, pitch: p.pitch },
            }
          }
          hooks.sound?.('float'); say(WHO[M.who] ?? WHO[0])
        },
      }
      let best = null, bs = 1e9
      for (const o of games()) for (const s of o.spots ?? []) {
        if (s.off?.() || Math.abs(s.y - p.y) > 1.9) continue
        const d = hypot(p.x - s.x, p.z - s.z); if (d > s.r) continue
        const score = s.aim ? 1 - gaze(p, s.h.x, s.h.y + .15, s.h.z) : d
        if (s.aim && score > .03) continue
        if (score < bs) { bs = score; best = s }
      }
      return best
    },
    // one of the hall's own spots about to be used: taken over by a game?
    takes(s) { for (const o of games()) if (o.g.room === s.room && o.takes?.(s)) return true; return false },
    used(s) {
      if (M.step === 'byt' && s.kind === 'locker') go('dusch'); else if (M.step === 'dusch' && s.kind === 'shower') go('langder')
      for (const o of games()) if (o.g.room === s.room) o.used?.(s)
    },
    // a door shut before 06.11: is (x, z) in it?
    blocked(x, z, y) { return shutAt(M.step) && y < 3 && SHUTTERS.some(({ box: b }) => x > b[0] - .45 && x < b[1] + .45 && z > b[2] - .45 && z < b[3] + .45) },
    tick(dt, p) {
      t += dt
      if (p.room && p.room !== room && !fly) enter(p.room)
      if (M.step === 'langder') {
        const end = p.pool !== 'tavling' ? 0 : p.x < -2.6 ? -1 : p.x > 44.6 ? 1 : 0
        if (end && end !== side) { if (side) { M.laps++; hooks.sound?.('drip'); if (M.laps >= LENGTHS) go('klocka'); else hooks.onStep?.(M.step) } side = end }
      } else if (M.step === 'klocka') {
        look = gaze(p, CLOCK.x, CLOCK.y, CLOCK.z) > .985 && p.room === 'hall' ? look + dt : 0
        if (look > .9) { hooks.sound?.('float'); go('dyk') }
      }
      if (M.step === 'dyk' || M.step === 'fritt') {
        calm = Math.max(0, calm - dt)
        if (!p.under) armed = calm === 0
        const i = DRAINS.findIndex(d => d.pool === p.pool && near(p, d.x, d.z, 1.7))
        if (armed && i >= 0 && p.under && p.dive > .55) {
          stay += dt; fx.dark = clamp(stay / .5, 0, 1)
          if (stay > .5) {
            const to = DRAINS[(i + 1) % DRAINS.length]
            armed = false; calm = 1.5; stay = 0; fx.dark = 0
            hooks.warp?.({ x: to.x + (to.pool === 'neon' ? 1.4 : 2.6), y: 0, z: to.z + 2, yaw: p.yaw, wet: true, deep: true }); hooks.sound?.('float')
            if (M.step === 'dyk') { say(CALLS[Math.min(M.dives, CALLS.length - 1)]); M.dives++; if (M.dives >= CALLS.length) go('fritt'); else hooks.onStep?.(M.step) }
          }
        } else if (stay) { stay = 0; fx.dark = 0 }
      }
      if (M.step === 'fritt' && room && !on.size) enter(room)
      if (M.step === 'fritt' && !fly) for (const o of games()) o.tick?.(dt, p)
    },
    // out in the air: swum as in water, only there is no surface. Down to the floor or a pool, one stands or swims there again.
    // at: the eyes, moved. Whether it did
    drive(dt, p, at) {
      if (!fly) { stepPose.active = false; stepPose.dpitch = 0; stepPose.roll = 0; return false }
      const b = ROOMS.hall.box
      if (fly.step) {
        const st = fly.step
        st.t += dt
        stepOff(st.t, st.from, st.dir, stepOut)
        fly.x = clamp(stepOut.x, b[0] + 1, b[1] - 1); fly.z = clamp(stepOut.z, b[2] + 1, b[3] - 1); fly.y = clamp(stepOut.y, .3, 13.5)
        stepPose.active = true; stepPose.dpitch = stepOut.pitch - st.pitch; stepPose.roll = stepOut.roll
        st.pitch = stepOut.pitch
        at.x = fly.x; at.y = fly.y; at.z = fly.z
        if (st.t >= STEP_OFF_TIME) { fly.step = null; stepPose.roll = 0 }
        return true
      }
      stepPose.active = false; stepPose.dpitch = 0; stepPose.roll = 0
      const v = (p.run ? 7 : 4) * dt, up = (p.jump ? 1 : 0) - (p.crouch ? 1 : 0)
      fly.x = clamp(fly.x + (p.dx * p.f - sin(p.yaw - PI / 2) * p.s) * v, b[0] + 1, b[1] - 1); fly.z = clamp(fly.z + (p.dz * p.f - cos(p.yaw - PI / 2) * p.s) * v, b[2] + 1, b[3] - 1); fly.y = clamp(fly.y + (p.dy * p.f + up * .8) * v + sin(t * 1.3) * dt * .08, .3, 13.5)
      const f = floorAt(fly.x, fly.z, max(0, fly.y - EYES))
      // (over a pool's edge or a rail there is nowhere to come down: a little further)
      if (Number.isFinite(f) && fly.y < max(f + EYES * .8, WATER + .5)) { hooks.sound?.(poolAt(fly.x, fly.z) ? 'splash' : 'drip'); hooks.warp?.({ x: fly.x, y: f, z: fly.z, yaw: p.yaw, wet: !!poolAt(fly.x, fly.z) }); fly = null; return true }
      at.x = fly.x; at.y = fly.y; at.z = fly.z
      return true
    },
  }
}
