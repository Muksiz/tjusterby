// What there is to do in the refinery besides the first mission (docs/story-mode.md, Side missions): the rules of all
// eleven, and the list of them. What is kept lies in the mission's own state (naste.js, kept.side). Where
// things stand is world/oil/oilside.js; sideworld.js draws and plays them. No DOM, no three.js (tests/side.test.js).
import { BIRDS, FAULTS, FILMS_AT, LANE, RACE, SAUNA_THINGS, VALVES } from '../world/oil/oilside.js'
import { BUMPS, HEAP, JOINT, LEAN, PUSH, TUB, TUB_START, gather, rideCurve } from '../world/oil/oiltub.js'
import { hill, lift } from '../world/oil/oilground.js'

const { sin, cos, tan, abs, hypot, min, max, PI, exp, floor } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v

export const freshSide = () => ({
  films: [], reels: {}, coffee: null, card: false, note: false, turned: 0, dark: false, quenched: false, race: 0, ride: 0, clean: false, bowl: 0, tune: false, heard: false,
  cat: null, knocked: false, sauna: [], bathed: 0, vest: false, faults: [], diploma: false, birds: [],
})
export const COFFEE = ['fraga', 'kopp', 'klar'], CAT = ['efterlyst', 'spar1', 'spar2', 'hungrig', 'fisk', 'famnen', 'hemma']
const some = (list, all) => all.filter(id => Array.isArray(list) && list.includes(id)), num = v => Number.isFinite(+v) && +v > 0 ? +v : 0
// (which films are seen, by the numbers of their files (FILMS' n): as many as there are in a row from the first. An old save's
// films that are no more are dropped)
function filmsSeen(list) { const o = []; for (const { n } of FILMS) { if (!Array.isArray(list) || !list.includes(n)) break; o.push(n) } return o }
// a kept one made whole (docs: the boxes of papers the archive was before the films: an old save's are dropped)
export function restoreSide(o) {
  const f = freshSide(); if (!o || typeof o !== 'object') return f
  return {
    films: filmsSeen(o.films), reels: Object.fromEntries(Object.keys(REELS).filter(k => o.reels?.[k]).map(k => [k, true])), coffee: COFFEE.includes(o.coffee) ? o.coffee : null, card: !!o.card, note: !!o.note, turned: o.dark ? VALVES.length : 0, dark: !!o.dark, quenched: !!(o.quenched || o.dark), race: num(o.race), ride: num(o.ride), clean: !!o.clean, bowl: num(o.bowl),
    tune: !!o.tune, heard: !!o.heard, cat: CAT.includes(o.cat) ? o.cat : null, knocked: !!o.knocked, sauna: some(o.sauna, SAUNA_THINGS.map(d => d.id)), bathed: num(o.bathed), vest: !!o.vest, faults: some(o.faults, FAULTS.map(d => d.id)), diploma: !!o.diploma, birds: some(o.birds, BIRDS.map(d => d.id)),
  }
}
export const clock = t => { const c = Math.round(t * 10); return `${floor(c / 600)}:${String(floor(c / 10) % 60).padStart(2, '0')},${c % 10}` }

// ---------- the archive from 1975 ----------
// The films of Arkivet 1975 (cinematics/ARKIVET.md), one at each of FILMS_AT and always in order. n: its number, in its file's
// name and in the save; a film that is taken away leaves a gap. How many exist as
// videos is nobody's business here: a missing one counts as seen. file: under public/; year, title, text (of its paragraph in the
// red book; paw: signed by Bensa; loud: the line that is underlined twice): its page in the book at home (redbook.js); go: where
// it is, as Dagbok says it: the way there, never what waits
export const FILMS = [
  { n: 5, title: 'Gamla delen', year: '1972', text: ['§5. Gamla delen: stängd tills vidare.'], place: 'Krackern', go: 'Klättra upp i krackern i söder' },
  { n: 7, title: 'Bensas dag', year: 'Idag', text: ['§7.', 'Justerat.'], paw: true, place: 'Cistern T-109', go: 'Gå uppför trappan till taket på cistern T-109, längst norrut vid stranden' },
  { n: 8, title: 'Under raffinaderiet', year: '1966 till idag', text: ['§8. Pressansvarig: vald.'], place: 'Under kontrollbyggnaden', go: 'Gå ner under kontrollhuset och fram till ledaren' },
].map(f => ({ ...f, file: `films/arkivet-${f.n}.mp4` }))
const LAST = FILMS.length - 1
// The films that belong to the main mission, by name (films.js shows them like the rest). leaf: its page in the red book, before
// those of the archive
export const REELS = {
  // (in the changing room, with the whistleblower: tipster.js. cinematics/sakerhet/)
  sakerhet: { title: 'Säkerhetsfilmen', file: 'films/sakerhet.mp4', leaf: { year: '1963', text: ['§1. Säkerheten kommer först.', '§2. Säkerheten är ditt eget fel.'] } },
  // (as the doors of warehouse 5 slam: storefilm.js. cinematics/enskeri/)
  enskeri: { title: 'Näste städar', file: 'films/enskeri.mp4', leaf: { year: '1975', text: ['§3. Lasten kom tillbaka.', 'Pressansvarig: BEHÖVS.'], loud: 1 } },
  // (by the distillation unit, over the skybridge: unitfilm.js. cinematics/raffinering/)
  raffinering: { title: 'Så funkar ett raffinaderi', file: 'films/raffinering.mp4', leaf: { year: '1974', text: ['§4. Hetta upp. Låt svalna. Sälj.'] } },
}
// a film by its name or its number in FILMS, and the book's pages: which film each shows
export const filmOf = n => REELS[n] ?? FILMS[n]
export const PAGES = [...Object.keys(REELS).filter(k => REELS[k].leaf), ...FILMS.keys()]
// (the last film is under the control building, for those who belong there)
export const FILM_WAITS = 'Den sista filmen väntar under kontrollhuset. Gör klart huvuduppdraget och kom tillbaka', BOOK_AT_HOME = 'Den röda boken ligger på skrivbordet hemma'
// which film is next (FILMS.length: all are seen), whether it waits for the player to kneel first, and what Dagbok says of it
export const nextFilm = K => K.films.length
export const filmWaits = (K, knelt) => nextFilm(K) === LAST && !knelt
export const filmText = (K, knelt) => K.films.length > LAST ? BOOK_AT_HOME : filmWaits(K, knelt) ? FILM_WAITS : FILMS[nextFilm(K)].go
export const hasBook = K => K.films.length > LAST
// is somebody whose feet are at me there?
const AT = 1.2
export const atFilm = (f, me) => {
  const d = hypot(me.x - f.x, me.z - f.z)
  return d < f.r && abs(me.y - f.y) < AT || !!f.inner && d < f.inner.r && me.y > f.inner.y - AT && me.y < f.y + AT
}
// STAY: how long one has to have been there (s: a moment, no more); PATIENCE: how long a film that is still on its way from the server is waited for there,
// while the game goes on as if nothing; UP, NEAR: the next film is fetched once the player is so near, and so far up on the way (or down, or
// anywhere when it is on the ground); FAR: and let go of when they have gone so far off without having seen it
export const STAY = .25, PATIENCE = 6, UP = 3, NEAR = 45, FAR = 130
// is the player on the way up to it (down, for the last)?
export function onTheWay(f, me) {
  if (hypot(me.x - f.x, me.z - f.z) > NEAR) return false
  const floor = lift(f.x, f.z) + hill(f.x, f.z), high = f.y - floor
  return abs(high) < UP || (me.y - floor) * Math.sign(high) > UP
}
// K: kept.side. films: what shows them (films.js): { state(n): 'finns' (it can be shown), 'saknas' (it isn't there, or can't be shown) or 'hamtas'; asking has it
// fetched; play(n): a promise of its end, however that comes; drop(): not needed any more }. seen(n): one more is seen, for good
export function createArchive(K, films, seen = () => {}) {
  let there = 0, waited = 0, asked = false, away = false, playing = false
  function done(n) { playing = asked = away = false; there = waited = 0; if (n === nextFilm(K)) { K.films.push(FILMS[n].n); seen(n) } }
  return {
    get playing() { return playing },
    // me: the feet. free: on foot, and nothing else has the player's hands or ears; air: in the middle of a jump; knelt: one of the cult
    step(dt, me, { free = true, air = false, knelt = false } = {}) {
      const n = nextFilm(K), f = FILMS_AT[n]
      if (playing || !f) return
      if (filmWaits(K, knelt)) { away = false; there = 0; return }
      const here = atFilm(f, me)
      // (where the leader was knelt to: not before one has got up and gone from there)
      if (n === LAST && !away) { if (here || hypot(me.x - f.x, me.z - f.z) < f.r + 1) return; away = true }
      if (!asked && onTheWay(f, me)) { asked = true; films.state(n) } else if (asked && hypot(me.x - f.x, me.z - f.z) > FAR) { asked = false; films.drop() }
      if (!here || !free) { there = waited = 0; return }
      if ((there += dt) < STAY || air) return
      asked = true
      const state = films.state(n)
      if (state === 'hamtas' && (waited += dt) < PATIENCE) return
      if (state !== 'finns') { films.drop(); return done(n) }
      playing = true
      Promise.resolve().then(() => films.play(n)).catch(() => {}).then(() => done(n))
    },
  }
}

// ---------- the coffee ----------
// how full the cup is, 1 full: walking spills nothing, but running, jumping, ladders and a rough ride do
export function createCup() {
  let full = 0, bump = 0
  return {
    get full() { return full }, get warm() { return full > 0 },
    fill() { full = 1; bump = 0 }, drop() { full = 0 },
    // how: { run, land, climb, speed: of what is ridden, hit }; returns true when a good splash went
    step(dt, { run = false, land = false, climb = false, speed = 0, hit = 0 } = {}) {
      if (!full) return false
      const was = full
      full -= dt * ((run ? .034 : 0) + (climb ? .06 : 0) + max(0, speed - 9.8) * .008) + (land ? .1 : 0) + (hit ? min(.3, .06 + hit * .03) : 0)
      full = max(.02, full); bump += was - full
      if (bump > .09) { bump = 0; return true }
      return false
    },
  }
}
export const ENOUGH = .5

// ---------- the flare ----------
// one valve turned: 'ratt', 'fel' (the flare roars, and it starts over) or 'slut'
export function turnValve(K, id) {
  if (K.dark) { K.dark = false; K.turned = 0; return 'tand' }
  if (VALVES[K.turned].id !== id) { K.turned = 0; return 'fel' }
  return ++K.turned === VALVES.length ? (K.dark = K.quenched = true, 'slut') : 'ratt'
}

// ---------- Bensa at the wheel ----------
// carried into a van she wants to drive: now and then she hangs on to the wheel and pulls it to one side, for a second or two,
// until the player has steered against it long enough. Never so hard that the player's own hands don't win
// (from: the least speed, m/s; tires: how much sooner she lets go when steered against)
export const PAWS = { from: 3, pull: [.45, .7], hold: [1.1, 2.1], rest: [1, 3.2], tires: 1.6 }
export function createPaws(rnd = Math.random) {
  const some = ([a, b]) => a + rnd() * (b - a)
  let wait = 2, left = 0, to = 0, pull = 0
  const P = {
    // true in the frame she takes hold
    grabbed: false, get pull() { return pull },
    rest() { wait = 2; left = to = pull = 0; P.grabbed = false },
    // v: the van's speed; s: what the player steers by, right over 0. Returns the same of hers
    step(dt, v, s = 0) {
      P.grabbed = false
      // (standing still, or nearly, there is nothing to it)
      if (abs(v) < PAWS.from) { to = left = 0; wait = max(wait, 1) }
      else if (left > 0) { if ((left -= dt * (s * to < 0 ? PAWS.tires : 1)) <= 0) { to = 0; wait = some(PAWS.rest) } }
      else if ((wait -= dt) <= 0) { to = (rnd() < .5 ? -1 : 1) * some(PAWS.pull); left = some(PAWS.hold); P.grabbed = true }
      pull += (to - pull) * (1 - exp(-dt * 5))
      return pull
    },
  }
  return P
}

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
export const PIN_R = .17, BARREL = { r: .3, half: .34 }
const PINS = (() => { const o = []; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) o.push([LANE.pins + r * .78, (k - r / 2) * .86]); return o })()
// the lane: u along it, v across (+ to the right as one looks down it)
export function createBowling(on) {
  const pin = ([u, v]) => ({ u, v, u0: u, v0: v, du: 0, dv: 0, down: false, tip: 0, dir: 0 })
  const B = {
    phase: null, round: 0, throw: 0, points: 0, pins: PINS.map(pin), aim: 0, side: 0, power: 0, t: 0, barrel: { u: -.4, v: 0, du: 0, dv: 0, spin: 0, turn: 0, gone: false }, before: 0, rows: [],
    get up() { return B.pins.reduce((n, p) => n + (p.down ? 0 : 1), 0) },
    get playing() { return B.phase !== null },
    start() { B.round = 1; B.throw = 1; B.points = 0; B.rows = []; B.set(); B.ready() },
    set() { B.pins = PINS.map(pin) }, ready() { B.phase = 'sikta'; B.t = 0; Object.assign(B.barrel, { u: -.4, v: B.side, du: 0, dv: 0, spin: 0, turn: 0, gone: false }) },
    stop() { B.phase = null },
    // step across the ramp (side -1..1) and aim (rad off straight ahead)
    steer(dt, side, aim) { if (B.phase !== 'sikta') return; B.t += dt; B.side = clamp(B.side + side * dt * 1.5, -LANE.half + .55, LANE.half - .55); B.aim = clamp(aim, -.16, .16); B.power = .5 - .5 * cos(B.t * 2.3); B.barrel.v = B.side },
    roll() {
      if (B.phase !== 'sikta') return false
      const v = 6.5 + B.power * 7; B.phase = 'rullar'; B.t = 0; B.before = B.up
      // (a barrel never rolls quite straight: the harder thrown, the more its bung shows)
      B.barrel.du = v * cos(B.aim); B.barrel.dv = v * sin(B.aim); B.barrel.turn = (B.power - .62) * .5 - B.aim * .6; on('rulla', v)
      return true
    },
    step(dt) {
      if (B.phase === 'visar') { B.t += dt; if (B.t > 2.3) B.next(); return }
      if (B.phase !== 'rullar') return
      B.t += dt
      const b = B.barrel, n = Math.ceil(dt / .004), h = dt / n
      let hit = 0
      for (let i = 0; i < n; i++) {
        if (!b.gone) {
          b.dv += b.turn * h * 1.6; b.u += b.du * h; b.v += b.dv * h; b.spin += b.du / BARREL.r * h; b.du -= b.du * .035 * h
          if (abs(b.v) + BARREL.half * .8 > LANE.half + .12) { b.gone = true; b.dv = 0; b.v = Math.sign(b.v) * (LANE.half + .42); on('ranna') }
        } else b.u += b.du * h
        for (const p of B.pins) {
          if (!b.gone && !p.down) { const v = clamp(p.v, b.v - BARREL.half, b.v + BARREL.half), du = p.u - b.u, dv = p.v - v, d = hypot(du, dv); if (d < PIN_R + BARREL.r) { const nu = du / (d || 1), nv = d ? dv / d : 0, k = max(0, b.du * nu + b.dv * nv); p.down = true; p.dir = Math.atan2(nv, nu); p.du = nu * k * 1.05 + b.du * .25; p.dv = nv * k * 1.05 + (p.v - b.v) * 2.2; b.du *= .955; b.dv -= nv * .16; hit = max(hit, k) } }
          if (p.down && (p.du || p.dv)) {
            p.u += p.du * h; p.v += p.dv * h; const s = exp(-1.9 * h); p.du *= s; p.dv *= s; p.tip = min(1, p.tip + h * 5)
            for (const q of B.pins) if (!q.down) { const du = q.u - p.u, dv = q.v - p.v, d = hypot(du, dv), sp = hypot(p.du, p.dv); if (d < PIN_R * 2.75 && sp > 1) { q.down = true; q.dir = Math.atan2(dv, du); q.du = du / d * sp * .66; q.dv = dv / d * sp * .66; p.du *= .7; p.dv *= .7; hit = max(hit, sp * .6) } }
          }
        }
      }
      if (hit) on('kagla', hit)
      if (b.u > LANE.l - .3 && !b.stopped) { b.du = 0; b.stopped = true; on('vagg') }
      if (B.t > 1.2 && (b.du < .5 || B.t > 9) && B.pins.every(p => hypot(p.du, p.dv) < .5)) { b.stopped = false; B.phase = 'visar'; B.t = 0; const fell = B.before - B.up, all = B.up === 0, got = fell + (all ? B.throw === 1 ? 10 : 5 : 0); B.points += got; (B.rows[B.round - 1] ??= []).push(all ? B.throw === 1 ? 'X' : '/' : String(fell)); on('slag', fell, all ? B.throw === 1 ? 'strike' : 'sparr' : null) }
    },
    next() {
      if (B.throw === 1 && B.up) { B.throw = 2; return B.ready() }
      if (B.round >= ROUNDS) { B.phase = null; on('klar', B.points); return }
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

// ---------- pictures: birds and what is unsafe ----------
// does a picture from the eye (x, y, z, yaw, pitch, fov in degrees) show something `size` metres big at (at): 'bra', 'liten' (too
// far away for the zoom) or null
export function shows(eye, at, size, least = .05) {
  const dx = at.x - eye.x, dy = at.y - eye.y, dz = at.z - eye.z, d = hypot(dx, dy, dz) || 1, cp = cos(eye.pitch), f = (-sin(eye.yaw) * cp * dx + sin(eye.pitch) * dy - cos(eye.yaw) * cp * dz) / d, half = (eye.fov ?? 68) * PI / 360
  if (f < cos(half * .92)) return null
  return size / (2 * d * tan(half)) >= least ? 'bra' : d < 160 ? 'liten' : null
}
export const FAULT_SAYS = {
  slackare: ['Branddörren', 'Den hålls stängd av en brandsläckare. Släckaren hålls uppe av dörren.'], nodutgang: ['Nödutgången', 'Målad på väggen. Med handtag.'], grill: ['Grillen', 'Korv, öppen eld och en gasflaska. I den ordningen.'],
  studsmatta: ['Fallskyddet', 'En studsmatta. Den är godkänd för barn upp till tolv år.'], stege: ['Stegen', 'Står på en stol, som står på en vagn, som har hjul.'], badring: ['Badplatsen', 'En oljepöl med badring och anka.'],
  brodrost: ['Brödrosten', 'Står på gasledningen. Sladden ligger i en pöl.'], hangmatta: ['Hängmattan', 'Mellan två ventiler. Skylten säger att de stänger sig själva.'], dagar: ['Tavlan', 'Dagar utan olycka: 0. Rekordet: 1.'], domino: ['Rastplatsen', 'En stol, högst upp på nio fat.'],
}
export const BIRD_SAYS = {
  berguv: ['Berguv', 'Bubo bubo. Sitter i en belysningsmast och ser besviken ut.'], slaguggla: ['Slaguggla', 'Strix uralensis. Slår den som kommer för nära. Därav namnet.'], lappuggla: ['Lappuggla', 'Strix nebulosa. Skogens största huvud, nästan bara fjädrar.'],
  hornuggla: ['Hornuggla', 'Asio otus. Hornen är inte öron. Ingen vet vad de är till för.'], parluggla: ['Pärluggla', 'Aegolius funereus. Bor i en holk märkt ”El”.'], havsorn: ['Havsörn', 'Haliaeetus albicilla. Två ägg, ett bo och utsikt över hela industrin.'],
}

// ---------- the list of them ----------
// all eleven, each { id, met: whether the player has come across it, title, text: where to go next, done: completed once, for
// good: a game played to its end, however it went (the best score and the flare lit again change nothing) }. knelt: whether the
// player is one of the cult (naste.js metThem)
export function sideOf(K, knelt = false) {
  const o = [], add = (id, met, title, text, done) => o.push({ id, met: !!met, title, text, done: !!done })
  add('arkivet', K.films.length, 'Arkivet 1975', filmText(K, knelt), hasBook(K))
  add('kaffe', K.coffee, 'Nattskiftets kaffe', K.coffee === 'klar' ? 'Göran gav mig kortet till personalhissen vid facklan' : K.coffee === 'kopp' ? 'Bär koppen till Göran i Södra kontrollen. Spring inte' : 'Göran vill ha kaffe från automaten i kontrollhuset, längst i väster', K.coffee === 'klar')
  add('facklan', K.note, 'Släck facklan', K.dark ? 'Äntligen mörkt' : `Först den som sjunger, söder om kloten. Sen den som gråter, bakom aulan. Sist den som fryser, öster om lastbilarna${K.turned ? `. ${K.turned} av 3` : ''}`, K.quenched)
  add('loppet', K.race, 'Cykelloppet', `Bästa tid ${clock(K.race)}. Siv har ${clock(RIDERS[0].time)}`, K.race)
  add('genvagen', K.ride || K.clean, 'Genvägen ner', `${K.clean ? 'Hela vägen utan en smäll' : 'Kom ner utan att slå i en enda ventil'}${K.ride ? `. Bästa tid ${clock(K.ride)}` : ''}`, K.ride || K.clean)
  add('bowling', K.bowl, 'Nattskiftets bowling', `Bäst ${K.bowl} poäng. Siv har ${BOWLERS[0].points}`, K.bowl)
  add('cisternerna', K.heard || K.tune, 'Cisternerna', K.tune ? 'De kan den utantill nu' : 'Spela högtalarens melodi på de sex cisternerna', K.tune)
  add('bensa', K.cat, 'Bensa', { efterlyst: 'Följ tassavtrycken från matsalen', spar1: 'Hon sprang österut. Följ avtrycken', spar2: 'Hon sprang igen. Följ avtrycken, förbi kloten', hungrig: 'Hon vill ha något. Titta i matsalens kylrum', fisk: 'Ge henne gäddan', famnen: 'Kör hem henne till korgen vid matsalen. Försiktigt', hemma: 'Bensa ligger i sin korg' }[K.cat], K.cat === 'hemma')
  add('bastun', K.sauna.length || K.bathed || K.knocked, 'Cistern 35', K.bathed >= 3 ? 'Tre bad kastade. Ingen har sett något' : K.sauna.length === 3 ? 'Knacka på' : `De vill se handduk, skopa och vihta. ${K.sauna.length} av 3`, K.bathed >= 3)
  add('inspektoren', K.vest, 'Skyddsinspektören', K.diploma ? 'Diplomerad. Noll anmärkningar' : K.faults.length < FAULTS.length ? `${K.faults.length} av ${FAULTS.length} tokigheter fotograferade` : 'Lämna in rapporten i den röda lådan vid huvudkontoret', K.diploma)
  add('faglar', K.birds.length, 'Naturspalten', `${K.birds.length} av ${BIRDS.length} fåglar. Zooma, och smyg`, K.birds.length === BIRDS.length)
  return o
}
