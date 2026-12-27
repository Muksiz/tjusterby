// Bensa the cat in the first mission (docs/story-mode.md): she takes the film roll with the pictures of Eagle S out of the
// player's bag at the foot of the stairs, and leads them along a pipe, into a row of barrels and up on a tank. Nobody catches
// her; a herring sandwich does it. Then she goes home to her owner at the main gate, on foot, by bicycle or in a van, and the film
// about her is shown. The rules, kept in the mission's own state (naste.js: bensa); bensaworld.js draws them,
// world/oil/oilbensa.js is the place. No DOM, no three.js (tests/bensa.test.js).
import { BARRELS, BED, OWNER, PLATE_AT, RIM, TABLE, THEFT, floorAt, homeward, legs } from '../world/oil/oilbensa.js'
import { PATIENCE } from './side.js'

const { hypot, abs, min, max, atan2, sin, cos, exp } = Math

// ror: she has the roll, and is on her way along the pipe; fat: hides in one of the barrels; tank: up on the tank; macka: sits on the
// crates by the break spot, hungry; famnen: in the player's arms, who has the roll back; hemma: with her owner, for good.
// null: not met yet
export const BENSA = ['ror', 'fat', 'tank', 'macka', 'famnen', 'hemma']
export const isHome = M => M.bensa === 'hemma'
// may she be met: once there are pictures to take, and one is out of the warehouse
export const comes = M => !!M.photos.skepp && !M.done && !M.cult && !isHome(M)
export const HUSSE = 'Rolf'
export const BENSA_LINES = {
  stold: ['', 'Katten tog filmrullen med bilderna på Eagle S'],
  tank: ['Bensa', 'Mjau.'],
  hungrig: ['Bensa', 'Mjau. (Det betyder: sill.)'],
  rulle: ['', 'Du har filmrullen tillbaka'],
  famnen: ['Bensa', 'Prrr.'],
  hemma: [HUSSE, 'Bensa! Hon har kommit hem! Tack, tack, tack.'],
  tack: [HUSSE, 'Hon tar allt som luktar spännande. Stod det Eagle S på rullen? Då förstår jag.'],
}
// what to do now, as Dagbok says it
export const BENSA_GOALS = {
  null: 'Ta dig ner från taket, över gångbron på norra sidan',
  ror: 'Ta tillbaka bilderna från katten. Följ henne under rören', fat: 'Ta tillbaka bilderna från katten. Hon gömde sig i ett av tomfaten',
  tank: 'Ta tillbaka bilderna från katten. Hon sitter högst uppe på en cistern vid stranden', macka: 'Ta tillbaka bilderna från katten. Hon är hungrig, och nattskiftet har glömt en macka på rastplatsen',
  famnen: 'Ta hem Bensa till hennes husse vid huvudporten',
}
export const bensaGoal = M => BENSA_GOALS[M.bensa]

// ---------- on the run ----------
// (m, m/s) TAKES: how near she takes the roll; NEAR: how near one comes before she runs on; RUN: along the ground; PIPE: balancing; AIR: in a leap
export const TAKES = 2.9, NEAR = 6.5, RUN = 8.8, PIPE = 4.6, AIR = 10
// how much slower than she could, with nobody near behind her: she wants to be followed
const LAG = 22, TROT = 4.4
// points: one of oilbensa.js legs(). R.how: 'stand', 'run', 'pipe' or 'leap'; a: which way she faces (0 is +x, as her model does); time: how long she has run, at full speed
export function createRun(points) {
  let i = 0, part = 0, held = !!points[0].stop
  const R = { x: points[0].x, y: points[0].y, z: points[0].z, a: 0, how: 'stand', time: 0, get there() { return i >= points.length - 1 }, get stopped() { return held } }
  // gap: how far off the player is
  R.step = (dt, gap) => {
    if (held && gap < NEAR) held = false
    if (held || R.there) { R.how = 'stand'; return }
    let left = dt
    while (left > 1e-6 && !R.there && !held) {
      const a = points[i], b = points[i + 1], leap = !!b.leap, l = max(.01, hypot(b.x - a.x, b.y - a.y, b.z - a.z)), v = leap ? AIR : b.pipe && a.pipe ? PIPE : gap > LAG ? TROT : RUN
      const go = min(left, (1 - part) * l / v)
      part += go * v / l; left -= go; R.time += go * (leap ? .4 : v / RUN)
      if (part > 1 - 1e-6) part = 1
      R.x = a.x + (b.x - a.x) * part; R.z = a.z + (b.z - a.z) * part; R.y = a.y + (b.y - a.y) * (leap && b.y < a.y - 3 ? part * part : part) + (leap ? b.leap * 4 * part * (1 - part) : 0)
      R.how = leap ? 'leap' : b.pipe && a.pipe ? 'pipe' : 'run'; if (hypot(b.x - a.x, b.z - a.z) > .02) R.a = atan2(-(b.z - a.z), b.x - a.x)
      if (part === 1) { i++; part = 0; held = !!b.stop }
    }
    if (held || R.there) R.how = 'stand'
  }
  return R
}

// ---------- the whole of it ----------
// SHY: how long her tail stays down after a wrong barrel; CREEPS: how fast she comes to the sandwich (m/s); STILL: moving faster than this scares her;
// EATS, GLAD: how long she eats, and the owner talks before the film (s)
export const SHY = 2.4, CREEPS = 1.5, STILL = 1.6, EATS = 3.6, GLAD = 7.5
const HOME = { x: BED.x, z: BED.z, y: BED.y + .1 }
// M: the mission's kept state. films: films.js's. on(what): told as it happens: 'stold', 'vidare' (she runs on), 'fel' (a wrong barrel, its number after it),
// 'hittad', 'tank', 'hopp', 'hungrig', 'ater', 'rulle', 'famnen', 'hemma', 'tack', 'slut' (after the film, whether it was shown)
export function createBensa(M, films, on = () => {}, rnd = Math.random) {
  const ways = legs(), last = k => ways[k].at(-1), pick = () => min(BARRELS.length - 1, rnd() * BARRELS.length | 0)
  let run = null, moved = 0, glad = -1, asked = false, playing = false, shy = 0, meal = null, t = 0, was = null, thanked = false
  // cat: where she is and what she does: 'tvattar', 'sitter', 'springer', 'gomd', 'smyger', 'ater', 'buren', 'sover'
  const B = {
    cat: { x: THEFT.x, y: 0, z: THEFT.z, a: 0, how: 'tvattar', time: 0 }, barrel: pick(), fallen: [], get food() { return food }, get playing() { return playing }, get busy() { return playing || glad >= 0 },
    get running() { return !!run }, get tail() { return M.bensa === 'fat' && !run && shy <= 0 },
  }
  // (food: 'bord' on the table, 'hand' in the player's, 'mark' on the ground, 'slut' eaten)
  let food = 'bord'
  const cat = B.cat, set = (p, how, a = cat.a) => { cat.x = p.x; cat.y = p.y; cat.z = p.z; cat.how = how; cat.a = a }
  const goTo = (k, from = null) => { M.bensa = k; run = createRun(from ? [from, ...ways[k].slice(1)] : ways[k]); t = 0 }
  // gone on with (the page loaded again, or another visit): where that stretch ends; along the pipe from its first stop
  const settle = () => {
    if (M.bensa === 'ror') { run = createRun(ways.ror.slice(ways.ror.findIndex(p => p.stop))); set(run, 'sitter', Math.PI) } else if (M.bensa === 'fat') set(BARRELS[B.barrel], 'gomd')
    else if (M.bensa === 'tank') set(last('tank'), 'sitter', -1) ; else if (M.bensa === 'macka') set(last('macka'), 'sitter', Math.PI); else if (M.bensa === 'famnen') cat.how = 'buren'; else if (M.bensa === 'hemma') set(HOME, 'sover', .4); else set({ ...THEFT, y: floorAt(THEFT.x, THEFT.z) }, 'tvattar', .8)
  }
  settle()
  const face = (me, dt) => { const to = atan2(-(me.z - cat.z), me.x - cat.x) - cat.a; cat.a += atan2(sin(to), cos(to)) * min(1, dt * 3) }
  // to where she comes on foot, straight ahead. True when she is there
  const creep = (x, z, dt, near = .12) => {
    const dx = x - cat.x, dz = z - cat.z, l = hypot(dx, dz), g = floorAt(cat.x, cat.z)
    cat.y = max(g, cat.y - dt * 5)
    if (l <= near) return true
    const go = min(l, CREEPS * dt); cat.x += dx / l * go; cat.z += dz / l * go; cat.a = atan2(-dz, dx); cat.how = 'smyger'; cat.time += go / RUN * 1.6
    return false
  }
  function eat(dt, me, gap) {
    // (still: how fast the player goes, evened out)
    const still = moved < STILL || gap > 9
    if (meal === 'kommer') { if (!still) { cat.how = 'sitter'; face(me, dt); return } if (creep(PLATE_AT.x + .3, PLATE_AT.z, dt)) { meal = 'ater'; t = 0; cat.how = 'ater'; cat.a = Math.PI; on('ater') } } else if (meal === 'ater') { if ((t += dt) > EATS) { food = 'slut'; meal = 'mett'; on('rulle') } }
    // (and then to whoever gave it to her, up into their arms)
    else if (gap > 14) { cat.how = 'sitter'; face(me, dt) } else if (creep(me.x, me.z, dt, .8)) { meal = null; M.bensa = 'famnen'; cat.how = 'buren'; on('famnen') }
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
    if (was && dt > 0) moved += (min(12, hypot(me.x - was.x, me.z - was.z) / dt) - moved) * min(1, dt * 6)
    was ??= { x: 0, z: 0 }; was.x = me.x; was.z = me.z; shy = max(0, shy - dt)
    if (M.bensa === 'famnen') { const d = hypot(me.x - OWNER.x, me.z - OWNER.z); if (d < 60 && !asked) { asked = true; films.state('bensa') } else if (d > 130 && asked) { asked = false; films.drop() } return }
    const gap = hypot(me.x - cat.x, me.z - cat.z), level = abs(me.y - cat.y) < 2
    if (!M.bensa) { if (comes(M) && free && level && gap < TAKES) { goTo('ror'); on('stold') } else if (gap < 9) face(me, dt); return }
    if (run) {
      // (whoever has gone ahead to where she is going is caught up with: Dagbok's way there leads past her)
      const end = last(M.bensa), held = run.stopped; run.step(dt, hypot(me.x - end.x, me.z - end.z) < NEAR ? 0 : gap)
      if (held && !run.stopped) on('vidare')
      Object.assign(cat, { x: run.x, y: run.y, z: run.z, time: run.time, how: run.how === 'stand' ? 'sitter' : 'springer' })
      if (run.how === 'stand') face(me, dt); else cat.a = run.a
      if (!run.there) return
      if (M.bensa === 'ror') { if (gap < NEAR) { goTo('fat'); on('vidare') } return }
      run = null
      if (M.bensa === 'fat') { set(BARRELS[B.barrel], 'gomd'); on('gomd') } else on(M.bensa === 'tank' ? 'tank' : 'hungrig')
      return
    }
    // (up on the rim with her: down on the other side)
    if (M.bensa === 'tank') { face(me, dt); if (gap < NEAR && abs(me.y - RIM.y) < 1.2) { goTo('macka'); on('hopp') } }
    else if (M.bensa === 'macka') { if (meal) eat(dt, me, gap); else face(me, dt) }
  }
  // the player looks into a barrel: she is off if it was hers, else it falls over
  B.look = i => {
    if (M.bensa !== 'fat' || run || B.fallen.includes(i)) return false
    if (i === B.barrel) { goTo('tank', { x: BARRELS[i].x, z: BARRELS[i].z, y: floorAt(BARRELS[i].x, BARRELS[i].z) + .5 }); on('hittad'); B.fallen.push(i); return true }
    B.fallen.push(i); shy = SHY; on('fel', i)
    return true
  }
  B.take = () => { if (M.bensa !== 'macka' || run || food !== 'bord') return false; food = 'hand'; return true }
  B.put = () => { if (food !== 'hand') return false; food = 'mark'; meal = 'kommer'; return true }
  B.give = () => { if (M.bensa !== 'famnen') return false; M.bensa = 'hemma'; set(HOME, 'sover', .4); glad = 0; films.state('bensa'); on('hemma'); return true }
  return B
}

// ---------- the way there ----------
// where the player goes next: { x, z, y (or null: whatever is stood on there), r, up }, and what the place is called
export function bensaAt(M) {
  const flat = ({ x, z }, r, place) => ({ goal: { x, z, y: null, r }, place })
  if (M.bensa === 'ror') { const p = legs().ror.at(-1); return flat({ x: p.x + 1, z: p.z }, 2, 'Rörbryggan') }
  if (M.bensa === 'fat') return flat({ x: BARRELS[3].x, z: BARRELS[3].z - 2 }, 1.2, 'Tomfaten')
  if (M.bensa === 'tank') return { goal: { x: RIM.x, z: RIM.z, y: RIM.y, r: 1.6, up: .5 }, place: 'Cistern T-109' }
  if (M.bensa === 'macka') return flat({ x: TABLE.x, z: TABLE.z - 1.4 }, .5, 'Rastplats nord')
  if (M.bensa === 'famnen') return flat({ x: OWNER.x + 1.6, z: OWNER.z }, 1.2, 'Huvudporten')
  return flat(THEFT, 1.5, 'Gångbron')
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
