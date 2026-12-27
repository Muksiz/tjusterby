// Bensa the cat in the first mission (docs/story-mode.md): she sits where the bridge leaves warehouse 5's roof and lets nobody past before
// both pictures are taken. Then she takes the player's camera and runs, down the stairs and on the ground, hides in one of a row of
// barrels and ends up on some crates, hungry. Nobody catches her; a herring sandwich from the canteen's kitchen, given to her, does
// it. Then the player has the camera back and takes her along to the main gate, on foot, by bicycle or in a van, and the film
// about her is shown. The rules, kept in the mission's own state (naste.js: bensa); bensaworld.js draws them,
// world/oil/oilbensa.js is the place. No DOM, no three.js (tests/bensa.test.js).
import { BARRELS, BED, CRATES, OWNER, SANDWICH, floorAt, homeward, legs } from '../world/oil/oilbensa.js'
import { GUARDED, THEFT, barred } from '../world/oil/oilstory.js'
import { PATIENCE } from './side.js'

const { hypot, abs, min, max, atan2, sin, cos, exp, PI } = Math

// flykt: she has the camera and is on her way to the barrels; fat: hides in one of them; macka: on her way to the crates, or up on them,
// hungry; mat: the player has the sandwich; famnen: in the player's arms, who has the camera back; hemma: with her owner, for good.
// null: not run off yet
export const BENSA = ['flykt', 'fat', 'macka', 'mat', 'famnen', 'hemma']
// (what the states were called while she ran along a pipe and up on a tank)
const WERE = { ror: 'flykt', tank: 'macka' }
export const keptBensa = k => BENSA.includes(k) ? k : WERE[k] ?? null
export const isHome = M => M.bensa === 'hemma'
// both pictures are taken, or one is past where they were needed
export const hasPhotos = M => !!(M.bensa || M.cult || M.end || M.done || M.photos.fat && M.photos.skepp)
// is she on the bridge; and may she run off with the camera
export const sits = M => !M.bensa && !M.done && !M.cult && !M.end
export const comes = M => sits(M) && hasPhotos(M)
export const hasCamera = M => !!M.done || !['flykt', 'fat', 'macka', 'mat'].includes(M.bensa)
export const HUSSE = 'Rolf'
export const BENSA_LINES = {
  vakt: ['Bensa', 'Mjau. (Det betyder: nej.)'],
  stold: ['', 'Katten tog kameran'],
  hungrig: ['Bensa', 'Mjau. (Det betyder: sill.)'],
  kamera: ['', 'Du har kameran tillbaka'],
  famnen: ['Bensa', 'Mjau. (Det betyder: till huvudporten, tack. Du bär.)'],
  hemma: [HUSSE, 'Bensa! Hon har kommit hem! Tack, tack, tack.'],
  tack: [HUSSE, 'Hon tar allt som luktar spännande. Stod det Eagle S på bilderna? Då förstår jag.'],
}
// what to do now, as Dagbok says it
export const BENSA_GOALS = {
  null: 'Ta dig ner från taket, över gångbron på norra sidan',
  flykt: 'Ta tillbaka kameran från katten. Följ henne', fat: 'Ta tillbaka kameran från katten. Hon gömde sig i ett av tomfaten',
  macka: 'Katten sitter på några lådor och är hungrig. Hämta en sillmacka i matsalens kök', mat: 'Ge sillmackan till katten på lådorna',
  famnen: 'Ta med dig Bensa till huvudporten',
}
export const bensaGoal = M => BENSA_GOALS[M.bensa]
// A body at o moved back off the bridge she sits on, true if it was: from: where it was before. Whoever comes from the other side gets by
export const guards = (M, o, y, r, from) => sits(M) && !hasPhotos(M) && y > THEFT.y - 1 && from.z > GUARDED.z - r && barred(o, GUARDED, 0, GUARDED.l, GUARDED.half, r, -1)

// ---------- on the run ----------
// (m, m/s) TAKES: how near she takes the camera; NEAR: how near one comes before she runs on; RUN: how fast; AIR: in a leap
export const TAKES = 2.9, NEAR = 6.5, RUN = 8.8, AIR = 10
// how much slower than she could, with nobody near behind her: she wants to be followed
const LAG = 22, TROT = 4.4
// points: one of oilbensa.js legs(). R.how: 'stand', 'run' or 'leap'; a: which way she faces (0 is +x, as her model does); time: how long she has run, at full speed
export function createRun(points) {
  let i = 0, part = 0, held = !!points[0].stop
  const R = { x: points[0].x, y: points[0].y, z: points[0].z, a: 0, how: 'stand', time: 0, get there() { return i >= points.length - 1 }, get stopped() { return held } }
  // gap: how far off the player is, up and down too
  R.step = (dt, gap) => {
    if (held && gap < NEAR) held = false
    if (held || R.there) { R.how = 'stand'; return }
    let left = dt
    while (left > 1e-6 && !R.there && !held) {
      const a = points[i], b = points[i + 1], leap = !!b.leap, l = max(.01, hypot(b.x - a.x, b.y - a.y, b.z - a.z)), v = leap ? AIR : gap > LAG ? TROT : RUN
      const go = min(left, (1 - part) * l / v)
      part += go * v / l; left -= go; R.time += go * (leap ? .4 : v / RUN)
      if (part > 1 - 1e-6) part = 1
      R.x = a.x + (b.x - a.x) * part; R.z = a.z + (b.z - a.z) * part; R.y = a.y + (b.y - a.y) * part + (leap ? b.leap * 4 * part * (1 - part) : 0)
      R.how = leap ? 'leap' : 'run'; if (hypot(b.x - a.x, b.z - a.z) > .02) R.a = atan2(-(b.z - a.z), b.x - a.x)
      if (part === 1) { i++; part = 0; held = !!b.stop }
    }
    if (held || R.there) R.how = 'stand'
  }
  return R
}

// ---------- the whole of it ----------
// SHY: how long her tail stays down after a wrong barrel; EATS: how long she eats; HOP: and is in the air, into the player's arms; GIVES: how near they
// have to be then; ASKS: how long after that she says where to; GLAD: how long the owner talks before the film (s)
export const SHY = 2.4, EATS = 3.6, HOP = .5, GIVES = 4.5, ASKS = 3.2, GLAD = 7.5
const HOME = { x: BED.x, z: BED.z, y: BED.y + .1 }
// M: the mission's kept state. films: films.js's. on(what): told as it happens: 'stold', 'vidare' (she runs on), 'fel' (a wrong barrel, its number after it),
// 'gomd', 'hittad', 'hungrig', 'ater', 'hopp' (into the player's arms), 'kamera' (they have it back), 'famnen' (she says where to), 'hemma', 'tack', 'slut' (after the film, whether it was shown)
export function createBensa(M, films, on = () => {}, rnd = Math.random) {
  const ways = legs(), last = k => ways[k].at(-1), pick = () => min(BARRELS.length - 1, rnd() * BARRELS.length | 0)
  let run = null, glad = -1, asked = false, playing = false, shy = 0, meal = null, t = 0, asks = -1, thanked = false, hop = null
  // cat: where she is and what she does: 'tvattar', 'sitter', 'springer', 'gomd', 'ater', 'buren', 'sover'
  const B = {
    cat: { x: THEFT.x, y: THEFT.y, z: THEFT.z, a: 0, how: 'tvattar', time: 0 }, barrel: pick(), fallen: [], get playing() { return playing }, get busy() { return playing || glad >= 0 },
    // where the sandwich is: 'bord' (in the kitchen), 'hand' in the player's, 'katt' before her, 'slut' eaten
    get food() { return meal === 'ater' ? 'katt' : meal ? 'slut' : M.bensa === 'mat' ? 'hand' : M.bensa === 'famnen' || M.bensa === 'hemma' ? 'slut' : 'bord' },
    get running() { return !!run }, get tail() { return M.bensa === 'fat' && !run && shy <= 0 },
  }
  const cat = B.cat, set = (p, how, a = cat.a) => { cat.x = p.x; cat.y = p.y; cat.z = p.z; cat.how = how; cat.a = a }
  const goTo = (k, from = null) => { M.bensa = k; run = createRun(from ? [from, ...ways[k].slice(1)] : ways[k]) }
  // gone on with (the page loaded again, or another visit): at the foot of the stairs, or where that stretch ends
  const settle = () => {
    if (M.bensa === 'flykt') { run = createRun(ways.flykt.slice(ways.flykt.findIndex(p => p.foot))); set(run, 'sitter', PI) } else if (M.bensa === 'fat') set(BARRELS[B.barrel], 'gomd')
    else if (M.bensa === 'macka' || M.bensa === 'mat') set(last('macka'), 'sitter', PI); else if (M.bensa === 'famnen') cat.how = 'buren'; else if (M.bensa === 'hemma') set(HOME, 'sover', .4); else set(THEFT, 'tvattar', -PI / 2)
  }
  settle()
  const face = (me, dt) => { const to = atan2(-(me.z - cat.z), me.x - cat.x) - cat.a; cat.a += atan2(sin(to), cos(to)) * min(1, dt * 3) }
  // she eats up on her crate, and then jumps to whoever gave it to her, once they are near
  function eat(dt, me, gap) {
    if (meal === 'ater') { if ((t += dt) > EATS) { meal = 'mett'; cat.how = 'sitter' } return }
    if (meal === 'mett') { face(me, dt); if (gap < GIVES) { meal = 'hopp'; t = 0; hop = { x: cat.x, y: cat.y, z: cat.z }; cat.how = 'springer'; on('hopp') } return }
    t += dt; const k = min(1, t / HOP); cat.time += dt
    cat.x = hop.x + (me.x - hop.x) * k; cat.z = hop.z + (me.z - hop.z) * k; cat.y = hop.y + (me.y + 1.1 - hop.y) * k + sin(k * PI) * .35
    if (k >= 1) { meal = null; M.bensa = 'famnen'; cat.how = 'buren'; asks = 0; on('kamera') }
  }
  function film(dt) {
    if (playing) return
    glad += dt
    if (glad > GLAD * .5 && !thanked) { thanked = true; on('tack') }
    if (glad < GLAD) return
    const state = films.state('bensa'), over = shown => { playing = false; glad = -1; asked = false; on('slut', shown) }
    if (state === 'hamtas' && glad < GLAD + PATIENCE) return
    if (state !== 'finns') { films.drop(); return over(false) }
    playing = true
    Promise.resolve().then(() => films.play('bensa')).then(() => over(true), () => over(false))
  }
  // me: the player's feet; free: on foot, with nothing else in their hands or ears
  B.step = (dt, me, { free = true } = {}) => {
    if (glad >= 0) film(dt)
    if (M.bensa === 'hemma') return
    shy = max(0, shy - dt)
    if (M.bensa === 'famnen') { if (asks >= 0 && (asks += dt) > ASKS) { asks = -1; on('famnen') } const d = hypot(me.x - OWNER.x, me.z - OWNER.z); if (d < 60 && !asked) { asked = true; films.state('bensa') } else if (d > 130 && asked) { asked = false; films.drop() } return }
    const gap = hypot(me.x - cat.x, me.z - cat.z), level = abs(me.y - cat.y) < 2
    if (!M.bensa) { if (comes(M) && free && level && gap < TAKES) { goTo('flykt'); on('stold') } else if (gap < 9 && level) face(me, dt); return }
    if (run) {
      // (whoever has gone ahead to where she is going is caught up with: Dagbok's way there leads past her)
      const end = last(M.bensa), held = run.stopped; run.step(dt, hypot(me.x - end.x, me.z - end.z) < NEAR ? 0 : hypot(gap, me.y - cat.y))
      if (held && !run.stopped) on('vidare')
      Object.assign(cat, { x: run.x, y: run.y, z: run.z, time: run.time, how: run.how === 'stand' ? 'sitter' : 'springer' })
      if (run.how === 'stand') face(me, dt); else cat.a = run.a
      if (!run.there) return
      run = null
      if (M.bensa === 'flykt') { M.bensa = 'fat'; set(BARRELS[B.barrel], 'gomd'); on('gomd') } else on('hungrig')
      return
    }
    if (meal) eat(dt, me, gap); else if (M.bensa === 'macka' || M.bensa === 'mat') face(me, dt)
  }
  // the player looks into a barrel: she is off if it was hers, else it falls over
  B.look = i => {
    if (M.bensa !== 'fat' || run || B.fallen.includes(i)) return false
    if (i === B.barrel) { goTo('macka', { x: BARRELS[i].x, z: BARRELS[i].z, y: floorAt(BARRELS[i].x, BARRELS[i].z) + .5 }); on('hittad'); B.fallen.push(i); return true }
    B.fallen.push(i); shy = SHY; on('fel', i)
    return true
  }
  // the sandwich off its plate in the kitchen, and to her
  B.take = () => { if (M.bensa !== 'macka' || run) return false; M.bensa = 'mat'; return true }
  B.feed = () => { if (M.bensa !== 'mat' || meal) return false; meal = 'ater'; t = 0; cat.how = 'ater'; on('ater'); return true }
  B.give = () => { if (M.bensa !== 'famnen') return false; M.bensa = 'hemma'; set(HOME, 'sover', .4); glad = 0; films.state('bensa'); on('hemma'); return true }
  return B
}

// ---------- the way there ----------
// where the player goes next: { x, z, y (or null: whatever is stood on there), r, up }, and what the place is called
export function bensaAt(M) {
  const flat = ({ x, z }, r, place) => ({ goal: { x, z, y: null, r }, place })
  if (M.bensa === 'flykt' || M.bensa === 'fat') return flat({ x: BARRELS[3].x, z: BARRELS[3].z - 2 }, 1.2, 'Tomfaten')
  if (M.bensa === 'macka') return { goal: { x: SANDWICH.x, z: SANDWICH.z + 1.1, y: SANDWICH.floor, r: .5 }, place: 'Matsalen' }
  if (M.bensa === 'mat') return flat({ x: CRATES.x - 2, z: CRATES.z }, .7, 'Lådorna')
  if (M.bensa === 'famnen') return flat({ x: OWNER.x + 1.6, z: OWNER.z }, 1.2, 'Huvudporten')
  return { goal: { x: THEFT.x, z: THEFT.z + 2.2, y: THEFT.y, r: .8 }, place: 'Lager 5' }
}

// ---------- at the wheel ----------
// carried into a van she wants to drive: now and then she hangs on to the wheel and pulls it to one side, for a second or two,
// until the player has steered against it long enough: homewards, unless it goes that way already. Never so hard that the player's own hands don't win
// (from: the least speed, m/s; tires: how much sooner she lets go when steered against)
export const PAWS = { from: 3, pull: [.45, .7], hold: [1.1, 2.1], rest: [1, 3.2], tires: 1.6 }
export function createPaws(rnd = Math.random) {
  const some = ([a, b]) => a + rnd() * (b - a)
  let wait = 2, left = 0, to = 0, pull = 0
  const P = {
    // true in the frame she takes hold
    grabbed: false, get pull() { return pull },
    rest() { wait = 2; left = to = pull = 0; P.grabbed = false },
    // v: the van's speed; s: what the player steers by, right over 0; way: which way is home (wants), 0 for either. Returns the same of hers as s
    step(dt, v, s = 0, way = 0) {
      P.grabbed = false
      // (standing still, or nearly, there is nothing to it)
      if (abs(v) < PAWS.from) { to = left = 0; wait = max(wait, 1) }
      else if (left > 0) { if ((left -= dt * (s * to < 0 ? PAWS.tires : 1)) <= 0) { to = 0; wait = some(PAWS.rest) } }
      else if ((wait -= dt) <= 0) { to = (way || (rnd() < .5 ? -1 : 1)) * some(PAWS.pull); left = some(PAWS.hold); P.grabbed = true }
      pull += (to - pull) * (1 - exp(-dt * 5))
      return pull
    },
  }
  return P
}
// which way she wants to turn a van at (x, z), headed h: -1 left, 1 right, or 0 when it goes her way already
export function wants(x, z, h) {
  const to = homeward(x, z), dx = to.x - x, dz = to.z - z, l = hypot(dx, dz) || 1, side = (dx * sin(h) + dz * cos(h)) / l, ahead = (dx * cos(h) - dz * sin(h)) / l
  return ahead > .97 ? 0 : side < 0 ? -1 : 1
}
