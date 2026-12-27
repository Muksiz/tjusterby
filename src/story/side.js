// What there is to do in the refinery besides the first mission (docs/story-mode.md, Side missions): the rules of all
// five, and the list of them. What is kept lies in the mission's own state (naste.js, kept.side). Where
// things stand is world/oil/oilside.js; sideworld.js draws and plays them. No DOM, no three.js (tests/side.test.js).
import { FAULTS } from '../world/oil/oilfaults.js'
import { LANE, RACE, SAUNA_THINGS } from '../world/oil/oilside.js'
import { BUMPS, HEAP, JOINT, LEAN, PUSH, TUB, TUB_START, gather, rideCurve } from '../world/oil/oiltub.js'
import { hill, lift } from '../world/oil/oilground.js'

const { sin, cos, tan, abs, hypot, min, max, PI, exp, floor } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v

export const freshSide = () => ({
  reels: {}, race: 0, ride: 0, clean: false, bowl: 0, tune: false, heard: false,
  knocked: false, sauna: [], bathed: 0, faults: [],
})
const some = (list, all) => all.filter(id => Array.isArray(list) && list.includes(id)), num = v => Number.isFinite(+v) && +v > 0 ? +v : 0
// a kept one made whole (what an old save has of side missions that are no more is dropped: the films of Arkivet 1975 and the boxes of papers before them, the coffee, the flare's valves, the birds)
export function restoreSide(o) {
  const f = freshSide(); if (!o || typeof o !== 'object') return f
  return {
    reels: Object.fromEntries(Object.keys(REELS).filter(k => o.reels?.[k]).map(k => [k, true])), race: num(o.race), ride: num(o.ride), clean: !!o.clean, bowl: num(o.bowl),
    tune: !!o.tune, heard: !!o.heard, knocked: !!o.knocked, sauna: some(o.sauna, SAUNA_THINGS.map(d => d.id)), bathed: num(o.bathed),
    // (whoever had the diploma of before, for ten of them, has them all)
    faults: some(o.diploma ? FAULTS.map(d => d.id) : o.faults, FAULTS.map(d => d.id)),
  }
}
export const clock = t => { const c = Math.round(t * 10); return `${floor(c / 600)}:${String(floor(c / 10) % 60).padStart(2, '0')},${c % 10}` }

// ---------- the films ----------
// The films of the main mission, by name (films.js shows them). How many exist as videos is nobody's business here: a missing
// one is passed without a word. file: under public/; leaf: its page in the red book at home (redbook.js): year, text (paw: signed
// by Bensa; loud: the line that is underlined twice). In the order they are seen
export const REELS = {
  // (in the changing room, with the whistleblower: tipster.js. cinematics/safety-film/)
  sakerhet: { title: 'Säkerhetsfilmen', file: 'films/safety-film.mp4', leaf: { year: '1963', text: ['§1. Säkerheten kommer först.', '§2. Säkerheten är ditt eget fel.'] } },
  // (as the doors of warehouse 5 slam: storefilm.js. cinematics/enskeri-newsreel/)
  enskeri: { title: 'Näste städar', file: 'films/enskeri-newsreel.mp4', leaf: { year: '1975', text: ['§3. Lasten kom tillbaka.', 'Pressansvarig: BEHÖVS.'], loud: 1 } },
  // (by the distillation unit, over the skybridge: unitfilm.js. cinematics/how-a-refinery-works/)
  raffinering: { title: 'Så funkar ett raffinaderi', file: 'films/how-a-refinery-works.mp4', leaf: { year: '1974', text: ['§4. Hetta upp. Låt svalna. Sälj.'] } },
  // (when the cat is home with her owner at the main gate: bensa.js. cinematics/bensas-day/)
  bensa: { title: 'Bensas dag', file: 'films/bensas-day.mp4', leaf: { year: 'Idag', text: ['§7.', 'Justerat.'], paw: true } },
  // (as the keys are taken off their hook in the old office: keys.js. cinematics/time-lapse/)
  tidsresan: { title: 'Gamla delen', file: 'films/time-lapse.mp4', leaf: { year: '1963 till idag', text: ['§5. Gamla delen: stängd tills vidare.'] } },
  // (on one's knees before the leader, once one is welcome: cult.js. cinematics/under-the-refinery/)
  under: { title: 'Under raffinaderiet', file: 'films/under-the-refinery.mp4', leaf: { year: '1974 till i dag', text: ['§8. Tjusterby.', 'Yrke: journalist.', 'Framtida befattning: magnat.'], loud: 2 } },
}
// a film by its name, and the book's pages: which film each shows
export const filmOf = n => REELS[n]
export const PAGES = Object.keys(REELS).filter(k => REELS[k].leaf)
// how long a film that is still on its way from the server is waited for, while the game goes on as if nothing (s)
export const PATIENCE = 6

// ---------- the bicycle race ----------
export const RIDERS = [{ name: 'Siv', time: 94 }, { name: 'Göran', time: 111.5 }, { name: 'Kaj', time: 146.2 }]
export const raceTable = best => [...RIDERS, ...(best ? [{ name: 'Du', time: best, you: true }] : [])].sort((a, b) => a.time - b.time)
// how far round Siv's lamp has come at t: { x, z } on the way, at the pace of the best time on the board
const LEGS = (() => { let l = 0; const d = RACE.map((g, i) => { const n = RACE[(i + 1) % RACE.length], q = { at: l, l: hypot(n.x - g.x, n.z - g.z), a: g, b: n }; l += q.l; return q }); return { d, l } })()
export function paceAt(t, time, o) { const s = clamp(t / time, 0, .99999) * LEGS.l; let k = 0; while (k < LEGS.d.length - 1 && LEGS.d[k + 1].at <= s) k++; const g = LEGS.d[k], f = (s - g.at) / g.l; o.x = g.a.x + (g.b.x - g.a.x) * f; o.z = g.a.z + (g.b.z - g.a.z) * f; return o }
export function createRace(on) {
  let at = -1, t = 0, off = 0
  const R = {
    get on() { return at >= 0 }, get time() { return t }, get next() { return at < 0 ? null : at % RACE.length }, get left() { return at < 0 ? 0 : RACE.length + 1 - at },
    stop(why = 'av') { if (at < 0) return; at = -1; on(why) },
    // me: where the player is; bike: on one; v: its speed
    step(dt, me, bike, v) {
      const near = g => hypot(me.x - g.x, me.z - g.z) < g.r
      if (at < 0) { if (bike && v > 1.2 && near(RACE[0])) { at = 1; t = off = 0; on('start') } return }
      t += dt; off = bike ? 0 : off + dt
      if (off > 5) return R.stop()
      if (t > 420) return R.stop('sent')
      if (near(RACE[at % RACE.length])) { if (at === RACE.length) { at = -1; on('mal', t) } else { at++; on('port', t) } }
    },
  }
  return R
}

// ---------- the shortcut down ----------
// the player sits in half a drum that hangs on rollers under a pipe: s how far along, v how fast, a how far out to the side
// it swings (0 straight down, + right), w how fast. After the pipe's end they fly on by themselves (S.air) into the heap.
// Nobody drives or brakes it: it gathers speed all the way, and a valve takes some of it
const KEPT = .65 // (of the speed, after a valve)
// (the drum meets a valve's wheel from so far before its middle is under the valve, till the rider is past it)
const FRONT = TUB.long / 2 + .55, PAST = .45
export function createTub(on) {
  let struck = -1
  const c = rideCurve(), o = {}, S = {
    on: false, boarding: false, s: TUB_START, v: 0, a: 0, w: 0, t: 0, hits: 0, shake: 0, near: 0, air: null, home: true, o,
    get k() { return S.s / c.l },
    start(board = false) { struck = -1; Object.assign(S, { on: true, boarding: !!board, s: TUB_START, v: board ? 0 : PUSH, a: 0, w: 0, t: 0, hits: 0, shake: 0, near: 0, air: null, home: false }); c.at(S.s, o) },
    // while climbing in at the top: rock the suspended drum under the rider's weight without launching down the pipe yet
    rock(dt, impulse = 0) {
      if (!S.boarding) return
      S.w += impulse
      for (let left = dt; left > 1e-5; left -= 1 / 60) {
        const h = min(left, 1 / 60)
        S.w += (-sin(S.a) * 9 - S.w * 2.8) * h; S.a += S.w * h
        if (abs(S.a) > 1.1) { S.a = 1.1 * Math.sign(S.a); S.w *= -.3 }
      }
    },
    launch() { if (!S.boarding) return; S.boarding = false; S.v = PUSH; S.t = 0 },
    // lean: -1 left .. 1 right
    step(dt, lean) {
      if (!S.on || S.boarding) return
      for (let left = dt; left > 1e-5 && S.on; left -= 1 / 60) {
        const h = min(left, 1 / 60); S.t += h; S.shake = max(0, S.shake - h * 1.8)
        if (S.air) { fly(h); continue }
        c.at(S.s, o); const was = S.s
        S.v += gather(-o.ty, S.v) * h
        // (it wants to hang straight down; the bends throw it out; leaning swings it)
        S.w += (-sin(S.a) * 9 - o.turn * S.v * S.v * LEAN * .92 * cos(S.a) + lean * 7.4 - S.w * 2.6) * h; S.a += S.w * h
        if (abs(S.a) > 1.1) { S.a = 1.1 * Math.sign(S.a); if (S.w * S.a > 0) { if (abs(S.w) > .8) { S.shake = max(S.shake, .4); on('stopp') } S.w *= -.3 } }
        S.s += S.v * h
        if (floor(S.s / JOINT) > floor(was / JOINT)) on('skarv')
        for (let k = S.near; k < BUMPS.length && BUMPS[k].s - FRONT <= S.s; k++) {
          const b = BUMPS[k], d = sin(S.a - b.a) * TUB.wheel, to = abs(b.a) > .7 ? -Math.sign(b.a) : d >= 0 ? 1 : -1 // (never out past one that hangs far out)
          if (abs(d) >= TUB.clear) continue
          // (knocked aside once, and then held off it till it is past)
          if (struck !== b.s) { struck = b.s; S.hits++; S.v *= KEPT; S.w = to * 4.6; S.shake = 1; on('small', b) } else { S.a += to * 4 * h; if (S.w * to < 0) S.w = 0 }
        }
        while (S.near < BUMPS.length && S.s > BUMPS[S.near].s + PAST) { if (struck !== BUMPS[S.near].s) on('forbi'); S.near++ }
        if (S.s >= c.l - 1.2) { S.s = c.l - 1.2; c.at(S.s, o); const d = TUB.eye, r = hypot(o.tx, o.tz); S.air = launch(o.x - o.tz / r * sin(S.a) * d, o.y - cos(S.a) * d, o.z + o.tx / r * sin(S.a) * d); S.shake = .7; on('slut') }
      }
    },
    // the empty drum goes back up by itself; true when it is there
    back(dt) { if (S.on || S.home) return S.home; S.v = 0; S.a *= 1 - min(1, dt * 1.5); S.air = null; S.s = max(TUB_START, S.s - dt * 17); c.at(S.s, o); return S.home = S.s === TUB_START },
  }
  // through the air into the sulphur: it stops them wherever they come down in it. drag: what slows those who come so fast
  // that they would fly past its middle
  const top = lift(HEAP.x, HEAP.z) + hill(HEAP.x, HEAP.z) + HEAP.h
  function launch(x, y, z) {
    const vy = 2.6, far = hypot(HEAP.x - x, HEAP.z - z), t = (vy + Math.sqrt(vy * vy + 19.6 * max(0, y - top))) / 9.8
    return { x, y, z, vx: o.tx * S.v, vy, vz: o.tz * S.v, drag: S.v * t > far ? S.v / far : 0 }
  }
  function fly(h) {
    const q = S.air, k = Math.exp(-q.drag * h); q.vy -= 9.8 * h; q.vx *= k; q.vz *= k; q.x += q.vx * h; q.y += q.vy * h; q.z += q.vz * h
    if (q.y < top + .1) { S.on = false; on('framme', S.t, S.hits) }
  }
  c.at(S.s, o)
  return S
}

// ---------- barrel bowling ----------
export const ROUNDS = 5, BOWLERS = [{ name: 'Siv', points: 78 }, { name: 'Göran', points: 54 }, { name: 'Kaj', points: 9 }]
export const bowlTable = best => [...BOWLERS, ...(best ? [{ name: 'Du', points: best, you: true }] : [])].sort((a, b) => b.points - a.points)
export const PIN_R = .17, BARREL = { r: .3, half: .34, start: -1.9 }
const GUTTER = LANE.half + .12 - BARREL.half * .8
const PINS = (() => { const o = []; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) o.push([LANE.pins + r * .78, (k - r / 2) * .86]); return o })()
// the lane: u along it, v across (+ to the right as one looks down it)
export function createBowling(on) {
  const tick = 1 / 300, drag = exp(-1.9 * tick)
  let pending = 0
  const pin = ([u, v]) => ({ u, v, u0: u, v0: v, du: 0, dv: 0, down: false, cleared: false, tip: 0, dir: 0 })
  const B = {
    phase: null, round: 0, throw: 0, points: 0, pins: PINS.map(pin), aim: 0, side: 0, power: 0, t: 0, barrel: { u: BARREL.start, v: 0, du: 0, dv: 0, spin: 0, gone: false }, before: 0, rows: [],
    get up() { let n = 0; for (const p of B.pins) if (!p.down) n++; return n },
    get playing() { return B.phase !== null },
    get guideEnd() {
      const slope = tan(B.aim)
      return slope ? min(LANE.pins, BARREL.start + (Math.sign(slope) * GUTTER - B.side) / slope) : LANE.pins
    },
    start() { B.side = B.aim = B.power = 0; B.round = 1; B.throw = 1; B.points = 0; B.rows = []; B.set(); B.ready() },
    set() { B.pins = PINS.map(pin) },
    ready() {
      B.phase = 'sikta'; B.t = B.power = 0
      Object.assign(B.barrel, { u: BARREL.start, v: B.side, du: 0, dv: 0, spin: 0, gone: false, stopped: false })
    },
    stop() { B.phase = null; B.set() },
    // step across the ramp (side -1..1) and aim (rad off straight ahead)
    steer(dt, side, aim) { if (B.phase !== 'sikta') return; B.t += dt; B.side = clamp(B.side + side * dt * 1.5, -LANE.half + .55, LANE.half - .55); B.aim = clamp(aim, -.16, .16); B.power = .5 - .5 * cos(B.t * 2.3); B.barrel.v = B.side },
    roll() {
      if (B.phase !== 'sikta') return false
      const v = 9 + B.power * 7; B.phase = 'rullar'; pending = B.t = 0; B.before = B.up
      // Power changes impact speed. Both components slow equally so the sight line holds until contact.
      B.barrel.du = v * cos(B.aim); B.barrel.dv = v * sin(B.aim); on('rulla', v)
      return true
    },
    step(dt) {
      if (B.phase === 'visar') { B.t += dt; if (B.t > 1.15) B.next(); return }
      if (B.phase !== 'rullar') return
      B.t += dt
      // The same contact geometry for a throw at 30, 60 or 144 fps.
      pending += dt
      const b = B.barrel, h = tick, n = floor(pending / h)
      pending -= n * h
      let hit = 0
      for (let i = 0; i < n; i++) {
        if (!b.stopped) {
          const travel = min(b.du * h, LANE.l - BARREL.r - b.u)
          b.u += travel; b.spin += travel / BARREL.r
          b.du *= 1 - .035 * h
          if (!b.gone) {
            b.v += b.dv * h; b.dv *= 1 - .035 * h
            if (abs(b.v) > GUTTER) { b.gone = true; b.dv = 0; on('ranna') }
          } else b.v += (Math.sign(b.v) * (LANE.half + .42) - b.v) * min(1, h * 13)
          if (b.u >= LANE.l - BARREL.r) { b.du = b.dv = 0; b.stopped = true; on('vagg') }
        }
        for (const p of B.pins) {
          if (p.cleared) continue
          if (!b.gone && !p.down) { const v = clamp(p.v, b.v - BARREL.half, b.v + BARREL.half), du = p.u - b.u, dv = p.v - v, d = hypot(du, dv); if (d < PIN_R + BARREL.r) { const nu = du / (d || 1), nv = d ? dv / d : 0, k = max(0, b.du * nu + b.dv * nv); p.down = true; p.dir = Math.atan2(nv, nu); p.du = nu * k * 1.05 + b.du * .25; p.dv = nv * k * 1.05 + (p.v - b.v) * 2.2; b.du *= .955; b.dv -= nv * .16; hit = max(hit, k) } }
          if (p.down && (p.du || p.dv)) {
            p.u += p.du * h; p.v += p.dv * h; p.du *= drag; p.dv *= drag; p.tip = min(1, p.tip + h * 5)
            if (p.u > LANE.l - .4) { p.u = LANE.l - .4; p.du *= -.28 }
            if (abs(p.v) > LANE.half + .57) { p.v = Math.sign(p.v) * (LANE.half + .57); p.dv *= -.24 }
            // A cone sliding slowly across the deck cannot knock down another one.
            let speed = hypot(p.du, p.dv)
            for (const q of B.pins) {
              if (speed <= 5.5) break
              if (q.down) continue
              const du = q.u - p.u, dv = q.v - p.v, d = hypot(du, dv)
              if (d >= PIN_R * 2.75) continue
              q.down = true; q.dir = Math.atan2(dv, du)
              q.du = du / (d || 1) * speed * .66; q.dv = dv / (d || 1) * speed * .66
              hit = max(hit, speed * .6); p.du *= .7; p.dv *= .7; speed *= .7
            }
          }
        }
      }
      if (hit) on('kagla', hit)
      if (b.stopped && B.pins.every(p => hypot(p.du, p.dv) < 1.35)) {
        B.phase = 'visar'; B.t = 0
        const left = B.up, fell = B.before - left, strike = !left && B.throw === 1
        B.points += fell + (strike ? 10 : left ? 0 : 5)
        const row = B.rows[B.round - 1] ??= []
        row.push(strike ? 'X' : left ? String(fell) : '/')
        on('slag', fell, strike ? 'strike' : left ? null : 'sparr')
      }
    },
    next() {
      if (B.throw === 1 && B.up) {
        for (const p of B.pins) p.cleared = p.down
        B.throw = 2
        return B.ready()
      }
      if (B.round >= ROUNDS) { B.stop(); on('klar', B.points); return }
      B.round++; B.throw = 1; B.set(); B.ready()
    },
  }
  return B
}

// ---------- the tanks that ring ----------
export const NOTES = [261.63, 293.66, 329.63, 349.23, 392, 440]
// Blinka lilla stjärna, as the loudspeaker plays it: which tank
export const TUNE = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0], HALF = 7
export function createDrums(on) {
  let k = 0
  return {
    get at() { return k },
    // a tank struck: wrong, and one is back at the beginning of the line
    hit(i) {
      if (TUNE[k] === i) { k++; if (k === TUNE.length) { k = 0; on('spelad') } else on('ton', k); return true }
      const back = k >= HALF ? HALF : 0; k = back; if (TUNE[k] === i) k++; on('fel', k); return false
    },
  }
}

// ---------- pictures: what is unsafe ----------
// does a picture from the eye (x, y, z, yaw, pitch, fov in degrees) show something `size` metres big at (at): 'bra', 'liten' (too
// far away for the zoom) or null
export function shows(eye, at, size, least = .05) {
  const dx = at.x - eye.x, dy = at.y - eye.y, dz = at.z - eye.z, d = hypot(dx, dy, dz) || 1, cp = cos(eye.pitch), f = (-sin(eye.yaw) * cp * dx + sin(eye.pitch) * dy - cos(eye.yaw) * cp * dz) / d, half = (eye.fov ?? 68) * PI / 360
  if (f < cos(half * .92)) return null
  return size / (2 * d * tan(half)) >= least ? 'bra' : d < 160 ? 'liten' : null
}
// ---------- the list of them ----------
// all five, each { id, met: whether the player has come across it, title, text: where to go next, done: completed once, for
// good: a game played to its end, however it went (the best score changes nothing) }
export function sideOf(K) {
  const o = [], add = (id, met, title, text, done) => o.push({ id, met: !!met, title, text, done: !!done })
  add('loppet', K.race, 'Cykelloppet', `Bästa tid ${clock(K.race)}. Siv har ${clock(RIDERS[0].time)}`, K.race)
  add('genvagen', K.ride || K.clean, 'Genvägen ner', `${K.clean ? 'Hela vägen utan en smäll' : 'Kom ner utan att slå i en enda ventil'}${K.ride ? `. Bästa tid ${clock(K.ride)}` : ''}`, K.ride || K.clean)
  add('bowling', K.bowl, 'Nattskiftets bowling', `Bäst ${K.bowl} poäng. Siv har ${BOWLERS[0].points}`, K.bowl)
  add('cisternerna', K.heard || K.tune, 'Cisternerna', K.tune ? 'De kan den utantill nu' : 'Spela högtalarens melodi på de sex cisternerna', K.tune)
  add('bastun', K.sauna.length || K.bathed || K.knocked, 'Cistern 35', K.bathed >= 3 ? 'Tre bad kastade. Ingen har sett något' : K.sauna.length === 3 ? 'Knacka på' : `De vill se handduk, skopa och vihta. ${K.sauna.length} av 3`, K.bathed >= 3)
  return o
}
