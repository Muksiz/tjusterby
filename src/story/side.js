// What there is to do in the refinery besides the first mission (docs/story-mode.md, Minigames): the rules of the first
// ones (the bowling has its own: bowling.js), and the list of them all. What is kept lies in the mission's own state (naste.js, kept.side). Where
// things stand is world/oil/oilside.js; sideworld.js draws and plays them. No DOM, no three.js (tests/side.test.js).
import { RACE } from '../world/oil/oilside.js'
import { BUMPS, HEAP, JOINT, LEAN, PUSH, TUB, TUB_START, gather, rideCurve } from '../world/oil/oiltub.js'
import { hill, lift } from '../world/oil/oilground.js'
import { BOWLERS } from './bowling.js'
import { POOL_SCORES } from './pool.js'
import { BACKERS, FORK_TIMES } from './sidegames.js'

const { sin, cos, abs, hypot, min, max, floor } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v

export const freshSide = () => ({
  race: 0, ride: 0, clean: false, bowl: 0, tune: false, heard: false,
  back: 0, pool: 0, fork: 0,
})
const num = v => Number.isFinite(+v) && +v > 0 ? +v : 0
// a kept one made whole (what an old save has of side missions that are no more is dropped: the films of Arkivet 1975 and the boxes of papers before them, the coffee, the flare's valves, the birds, the sauna in cistern 35, the safety violations)
export function restoreSide(o) {
  const f = freshSide(); if (!o || typeof o !== 'object') return f
  return {
    race: num(o.race), ride: num(o.ride), clean: !!o.clean, bowl: num(o.bowl),
    tune: !!o.tune, heard: !!o.heard,
    back: num(o.back), pool: num(o.pool), fork: num(o.fork),
  }
}
export const clock = t => { const c = Math.round(t * 10); return `${floor(c / 600)}:${String(floor(c / 10) % 60).padStart(2, '0')},${c % 10}` }

// ---------- the films ----------
// The films of the main mission, by name (films.js shows them). How many exist as videos is nobody's business here: a missing
// one is passed without a word. file: under public/; leaf: its page in the red book at home (redbook.js): year, text (paw: signed
// by Bensa). Each is shown by a camcorder at its place (camcorders.js), but the last, which plays by itself
export const REELS = {
  // (in the changing room. cinematics/safety-film/)
  sakerhet: { title: 'Säkerhetsfilmen', file: 'films/safety-film.mp4', leaf: { year: '1963', text: ['§1. Säkerheten kommer först.'] } },
  // (in warehouse 5. cinematics/enskeri-newsreel/)
  enskeri: { title: 'Näste städar', file: 'films/enskeri-newsreel.mp4', leaf: { year: '1975', text: ['§3. Lasten kom tillbaka.'] } },
  // (by the distillation unit, over the skybridge. cinematics/how-a-refinery-works/)
  raffinering: { title: 'Så funkar ett raffinaderi', file: 'films/how-a-refinery-works.mp4', leaf: { year: '1974', text: ['§4. Hetta upp. Låt svalna.'] } },
  // (in the main gate's house, with the cat's owner. cinematics/bensas-day/)
  bensa: { title: 'Bensas dag', file: 'films/bensas-day.mp4', leaf: { year: 'Idag', text: ['§7.'], paw: true } },
  // (in the old office. cinematics/time-lapse/)
  tidsresan: { title: 'Gamla delen', file: 'films/time-lapse.mp4', leaf: { year: '1963 till idag', text: ['§5. Gamla delen: stängd tills vidare.'] } },
  // (on one's knees before the leader, once one is welcome: cult.js. It begins in the view one has there, and is faded into: fade, ms. cinematics/under-the-refinery/)
  under: { title: 'Under raffinaderiet', file: 'films/under-the-refinery.mp4', fade: 1000, leaf: { year: '1974 till i dag', text: ['§8. Tjusterby.', 'Yrke: journalist.'] } },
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
  let at = -1, t = 0, off = 0, cancelled = false
  const R = {
    get on() { return at >= 0 }, get time() { return t }, get next() { return at < 0 ? null : at % RACE.length }, get left() { return at < 0 ? 0 : RACE.length + 1 - at },
    stop(why = 'av') { if (at < 0) return; cancelled = true; at = -1; on(why) },
    // me: where the player is; bike: on one; v: its speed
    step(dt, me, bike, v) {
      const near = g => hypot(me.x - g.x, me.z - g.z) < g.r
      if (at < 0) {
        if (!bike || !near(RACE[0])) cancelled = false
        else if (!cancelled && v > 1.2) { at = 1; t = off = 0; on('start') }
        return
      }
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

// ---------- the tanks that ring ----------
export const NOTES = [261.63, 293.66, 329.63, 349.23, 392, 440]
// Blinka lilla stjärna, as the loudspeaker plays it: which tank
export const TUNE = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0], HALF = 7
export function createDrums(on) {
  let k = 0
  return {
    get at() { return k },
    reset() { k = 0 },
    // a tank struck: wrong, and one is back at the beginning of the line
    hit(i) {
      if (TUNE[k] === i) { k++; if (k === TUNE.length) { k = 0; on('spelad') } else on('ton', k); return true }
      const back = k >= HALF ? HALF : 0; k = back; if (TUNE[k] === i) k++; on('fel', k); return false
    },
  }
}

// ---------- the list of them ----------
// all seven, each { id, met: whether the player has come across it, title, text: where to go next, done: completed once, for
// good: a game played to its end, however it went (the best score changes nothing) }
export function sideOf(K) {
  const o = [], add = (id, met, title, text, done) => o.push({ id, met: !!met, title, text, done: !!done })
  add('loppet', K.race, 'Cykelloppet', `Bästa tid ${clock(K.race)}. Siv har ${clock(RIDERS[0].time)}`, K.race)
  add('genvagen', K.ride || K.clean, 'Genvägen ner', `${K.clean ? 'Hela vägen utan en smäll' : 'Kom ner utan att slå i en enda ventil'}${K.ride ? `. Bästa tid ${clock(K.ride)}` : ''}`, K.ride || K.clean)
  add('bowling', K.bowl, 'Nattskiftets bowling', `Bäst ${K.bowl} poäng. Siv har ${BOWLERS[0].points}`, K.bowl)
  add('cisternerna', K.heard || K.tune, 'Cisternerna', K.tune ? '' : 'Spela högtalarens melodi på de sex cisternerna', K.tune)
  add('backprov', K.back, 'Backprovet', `Bästa tid ${clock(K.back)}. Siv har ${clock(BACKERS[0].time)}`, K.back)
  add('biljard', K.pool, 'Lunchbiljard', `Bäst ${K.pool} slag. Siv har ${POOL_SCORES[0].shots}`, K.pool)
  add('truckprov', K.fork, 'Truckkörkortet', `Bästa tid ${clock(K.fork)}. Siv har ${clock(FORK_TIMES[0].time)}`, K.fork)
  return o
}
