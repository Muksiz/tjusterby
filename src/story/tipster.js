// The whistleblower and what comes of meeting them (docs/story-mode.md): they wait at the top of the south-west tower, lead the
// player down to the changing room, and there the player takes workwear off a hook, sits down beside them and watches the
// safety film. Until it is over the door is shut; after it they are gone. In that workwear the night guard opens warehouse
// 5; without it he only shakes his head. The rules, kept in the mission's own state (naste.js: tip, open); tipworld.js
// draws them, world/oil/oilsafety.js is the place. No DOM, no three.js (tests/tipster.test.js).
import { CLOTHES, DOOR, HIS, SEAT, inRoom } from '../world/oil/oilsafety.js'
import { PATIENCE } from './side.js'

const { hypot, abs, min, max, atan2, sin, cos } = Math

// torn: waits up in the tower; vag: leads the way; inne: is in the changing room, its door open; rum: the player too, and the
// door is shut; klader: with the workwear on; sedd: the film is over, they are gone and the door is open, for good
export const TIP = ['torn', 'vag', 'inne', 'rum', 'klader', 'sedd']
const WHO = 'Visselblåsaren'
export const TIP_LINES = {
  hej: [WHO, 'Du kom. Bra. Följ med ner, och gå som om du är trött.'],
  vag: [WHO, 'Eagle S lastas från lager 5. Dit kommer ingen in utan arbetskläder.'],
  rum: [WHO, 'Kläderna hänger där. Ta dem, så ser du ut som alla andra.'],
  klader: [WHO, 'Som gjord för dig. Sätt dig, så tittar vi på något roligt.'],
  loggbok: [WHO, 'Allt står i loggboken i kontrollrummet. Men dit kommer du inte in utan nyckel.'],
}
// what to do now, as Dagbok says it
export const TIP_GOALS = {
  torn: 'Träffa visselblåsaren högst upp i tornet i sydväst', vag: 'Följ visselblåsaren', inne: 'Gå in till visselblåsaren i omklädningen', rum: 'Ta arbetskläderna från kroken', klader: 'Sätt dig i soffan bredvid visselblåsaren',
}
export const met = M => M.tip === 'sedd'

// ---------- on the way ----------
// WAIT: farther ahead of the player than this they stop and look round, till the player is within NEAR; WALK, RUN: how fast,
// the latter when the player is ahead of them; DOWN: on a ladder (all in metres and seconds)
export const WAIT = 13, NEAR = 8, WALK = 3.1, RUN = 6, DOWN = 5.5
// points: the way (world/footway.js waySteps): { x, y, z, jump: come to by a ladder }. near: begun at the point nearest there
export function createGuide(points, near = null) {
  let i = 0, left = 0
  // (long: a stretch of the way as it is gone, over to a ladder and then along it)
  const d3 = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z), long = (a, b) => b.jump ? hypot(a.x - b.x, a.z - b.z) + abs(a.y - b.y) : d3(a, b), end = points.at(-1)
  if (near) { let best = Infinity; points.forEach((p, k) => { const d = d3(p, near); if (d < best) { best = d; i = k } }) }
  // how: 'stand', 'walk' or 'climb'; v: how fast; gone: how far in all (what the legs go by); yaw: which way they face (0 is
  // +z); at: how much of the way is behind them, 0..1
  const all = points.reduce((n, p, k) => n + (k ? long(points[k - 1], p) : 0), 0)
  let done = 0; for (let k = 1; k <= i; k++) done += long(points[k - 1], points[k])
  const G = { x: points[i].x, y: points[i].y, z: points[i].z, yaw: 0, how: 'stand', v: 0, gone: 0, waits: false, get at() { return all ? done / all : 1 }, get there() { return i >= points.length - 1 } }
  const turn = (to, k) => { const d = atan2(sin(to - G.yaw), cos(to - G.yaw)); G.yaw += d * min(1, k) }
  G.look = (at, dt) => turn(atan2(at.x - G.x, at.z - G.z), dt * 5)
  // dt seconds on; me: the player's feet
  G.step = (dt, me) => {
    const gap = d3(G, me), ahead = d3(me, end) < d3(G, end) - 1.5
    // (never on a ladder)
    if (G.how !== 'climb') G.waits = !ahead && gap > (G.waits ? NEAR : WAIT)
    if (G.there || G.waits) { G.how = 'stand'; G.v = 0; G.look(me, dt); return }
    left = dt
    while (left > 1e-6 && !G.there) {
      const p = points[i + 1], climb = !!p.jump
      // (first over to the rungs, then down them)
      const flat = hypot(p.x - G.x, p.z - G.z), tall = p.y - G.y, v = climb ? DOWN : ahead ? RUN : WALK
      G.how = climb && flat < .05 ? 'climb' : 'walk'; G.v = v
      const l = G.how === 'climb' ? abs(tall) : climb ? flat : d3(G, p), go = min(l, v * left)
      if (flat > .02) turn(atan2(p.x - G.x, p.z - G.z), left * 7)
      if (l > 1e-6) {
        const k = go / l
        if (G.how === 'climb') G.y += tall * k; else { G.x += (p.x - G.x) * k; G.z += (p.z - G.z) * k; if (!climb) G.y += tall * k }
      }
      G.gone += go; done += go; left -= max(go / v, 1e-5)
      if (go >= l - 1e-6 && (!climb || G.how === 'climb')) { i++; if (climb) G.how = 'walk' }
    }
  }
  return G
}

// ---------- the player and the whistleblower ----------
// HELLO: how near they speak to the player; SETTLE: how long after one sat down the film
// begins (what they say about the logbook comes first); OPENS: how near the door they are as it opens
export const HELLO = 4.5, SETTLE = 5, OPENS = 2.6
// M: the mission's kept state. on(what): told as it happens: a key of TIP_LINES, 'last' (the door shuts), 'slut' (it is over).
// films: films.js's. The film is shown when it is there; one that is missing, or doesn't come, is passed without a word
export function createTipster(M, films, on = () => {}) {
  let guide = null, sat = false, playing = false, t = 0, told = false
  const to = tip => { M.tip = tip; if (TIP_LINES[tip]) on(tip) }
  function over(shown) { playing = sat = false; if (M.tip !== 'klader') return; M.tip = 'sedd'; on('slut', shown) }
  return {
    get guide() { return guide }, get sat() { return sat }, get playing() { return playing },
    // the way down, once it is found
    set way(points) { guide = createGuide(points) },
    // gone on with half way: from the point nearest the player
    resume(points, me) { guide = createGuide(points, me) },
    // whether the changing room's door is shut, and with it who is in there
    get shut() { return !met(M) && M.tip !== 'inne' && !(M.tip === 'vag' && !!guide && hypot(guide.x - DOOR.x, guide.z - DOOR.z) < OPENS) },
    // up: how high the player's feet are over the floor of the changing room's yard; talking: somebody speaks
    step(dt, me, { up = 0, free = true, talking = false } = {}) {
      if (met(M) || playing) return
      const inside = inRoom(me.x, me.z, up)
      if (M.tip === 'torn') {
        if (guide && free && hypot(me.x - guide.x, me.y - guide.y, me.z - guide.z) < HELLO) { M.tip = 'vag'; t = 0; on('hej') } else if (guide) guide.look(me, dt)
      } else if (M.tip === 'vag') {
        if (!guide || (t += dt) < 2.2) return
        guide.step(dt, me)
        if (!told && guide.at > .72 && !talking) { told = true; on('vag') }
        if (guide.there) { M.tip = 'inne'; on('framme') }
      } else if (M.tip === 'inne') { if (inside) { on('last'); to('rum') } }
      // (not in there after all: the page was loaded again, or it is another visit)
      else if (!inside && !sat) M.tip = 'inne'
      else if (sat) {
        if ((t += dt) < SETTLE) return
        const state = films.state('sakerhet')
        if (state === 'hamtas' && t < SETTLE + PATIENCE) return
        if (state !== 'finns') { films.drop(); return over(false) }
        playing = true
        Promise.resolve().then(() => films.play('sakerhet')).catch(() => {}).then(() => over(true))
      }
    },
    // the clothes taken; and down on the sofa. True if it could be done now
    dress() { if (M.tip !== 'rum') return false; to('klader'); return true },
    sit() { if (M.tip !== 'klader' || sat) return false; sat = true; t = 0; films.state('sakerhet'); on('loggbok'); return true },
  }
}
// what one presses E at in the changing room, and when it is there
export const TIP_SPOTS = [
  { id: 'arbetsklader', at: CLOTHES, dz: .75, r: 1.5, label: 'Ta kläderna', tip: 'rum' },
  { id: 'filmsoffa', at: SEAT, dz: 0, r: 2, label: 'Sätt dig', tip: 'klader' },
]
// where they stand till the player has the clothes on, and which way
export const STANDS = { x: HIS.x - .95, z: HIS.z + .25, yaw: 1.9 }

// ---------- the night guard ----------
// how long each thing he does takes (s): shakes his head; looks one up and down, yawns, presses the button
export const DOES = { nej: 1.9, ser: 1.5, gaspar: 1.7, trycker: .9 }, SEES = 6.5, FORGETS = 10
// on('oppnar'): the doors open
export function createGuard(M, on = () => {}) {
  const G = {
    // what he does, and how far he has come with it, 0..1
    does: null, k: 0,
    // d: how near the player is to him or the doors
    step(dt, d) {
      if (d > FORGETS) said = false
      if (G.does) {
        G.k += dt / DOES[G.does]
        if (G.k < 1) return
        G.k = 0
        if (G.does === 'trycker') { M.open = true; on('oppnar') }
        G.does = { ser: 'gaspar', gaspar: 'trycker' }[G.does] ?? null
        return
      }
      if (M.open || d > SEES || said) return
      said = true; G.does = met(M) ? 'ser' : 'nej'; G.k = 0
    },
  }
  let said = false
  return G
}
