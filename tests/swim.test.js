// Sista simmaren (docs/story-mode.md): the morning swim played from the entrance into the dream, and every room's game won
// by a player who has nothing but the keys and the eyes, walking and swimming on the hall's own floors (world/bath/bathplan.js).
import { afterAll, describe, expect, test } from 'bun:test'
import { BATHER, ROOMS, ROOM_IDS, SPAWN, SPIRAL, SPOTS, UP, createBather, depthIn, POOL, floorAt, nearestSpot, roomAt, stepBather, wayOut } from '../src/world/bath/bathplan.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { CLOCK, DRAINS, LEDGE, LENGTHS, SHUTTERS, createSwim, freshSwim, playerOf, swimGoal } from '../src/story/swim.js'
import { CHOIR, COIL, COLD, POSTS, GAMES, HATCH, HOOPS, LANE_Z, NICHES, PRINTS, WRONG, gameOf } from '../src/story/swimgames.js'
import { MISSIONS, freshStory, missionsOf, restoreStory } from '../src/story/state.js'
import { START, TRAVEL, createOuting } from '../src/story/drive.js'
import { bathDoor, bathEntryAt } from '../src/world/bathentry.js'
import { regionAt } from '../src/story/regions.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
import { mulberry } from './swimrnd.js'

const LANE = -45.1875, env = createBathEnv(), DT = 1 / 30, { PI } = Math

// the page round the mission, without the page (swimworld.js does the same with the real eyes)
function play(kept = freshSwim(), seed = 7) {
  const g = { kept, me: createBather(), input: { f: 0, s: 0 }, eyes: { x: 0, y: 0, z: 0 }, p: {}, said: [], cards: [], sounds: [], rides: [], voids: 0, asked: null, sitting: null, moved: null }
  const swim = g.swim = createSwim(kept, {
    say: text => g.said.push(text), tell: text => g.said.push(text), sound: (...a) => g.sounds.push(a), card: text => g.cards.push(text), ask: (q, answers, then) => { g.asked = { q, answers, reply: then } }, warp: at => { g.moved = at },
    lift: dy => { g.me.y += dy }, ride: (points, then) => { g.rides.push(points); g.over = then }, void: () => { g.voids++ }, rnd: mulberry(seed),
  })
  const see = () => { g.eyes.x = g.me.x; g.eyes.y = g.me.y + BATHER.eye + g.me.lift; g.eyes.z = g.me.z }
  const settle = () => { if (!g.moved) return; const q = g.moved; g.moved = null; g.warped = q; const f = floorAt(q.x, q.z, q.y); Object.assign(g.me, { x: q.x, z: q.z, y: Number.isFinite(f) ? f : q.y, yaw: q.yaw ?? g.me.yaw, pitch: 0, dive: 0, vy: 0, swim: false, under: false, wade: 0, pool: null }); if (q.wet) stepBather(g.me, {}, 1, env); see() }
  g.step = (input = {}, n = 1) => {
    for (let i = 0; i < n; i++) {
      const { me } = g; g.input = { f: 0, s: 0, ...input }
      if (swim.flying) { playerOf(g.p, me, g.input, g.eyes, 'hall', null, DT); swim.drive(DT, g.p, g.eyes) } else if (!g.sitting) { const x = me.x, z = me.z; stepBather(me, g.input, DT, env); if (swim.blocked(me.x, me.z, me.y)) { me.x = x; me.z = z } see() }
      const room = roomAt(me.x, me.z, me.y + .6)?.id ?? g.room; g.room = room
      if (!swim.flying) playerOf(g.p, me, g.input, g.eyes, room, g.sitting, DT)
      swim.tick(DT, g.p); settle()
    }
    return g
  }
  g.wait = s => g.step({}, Math.round(s / DT))
  g.put = (x, y, z) => { const f = floorAt(x, z, y); expect(Number.isFinite(f)).toBe(true); Object.assign(g.me, { x, z, y: f, dive: 0, vy: 0, swim: false, pool: null }); g.step({}, 6); return g }
  g.look = (x, y, z) => { const { me, eyes: e } = g; me.yaw = Math.atan2(e.x - x, e.z - z); me.pitch = Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)); return g }
  // straight there, as the keys go; whether one got there
  g.to = (x, z, { run = false, r = .35, secs = 60, until = null, dive = false, ...more } = {}) => {
    for (let t = 0; t < secs; t += DT) { if (until?.()) return true; if (Math.hypot(x - g.me.x, z - g.me.z) < r) return !until; g.me.yaw = Math.atan2(g.me.x - x, g.me.z - z); g.step({ f: 1, run, crouch: dive && g.me.dive < .8, ...more }) }
    return !!until?.()
  }
  // (up over a pool's side, as E does)
  g.out = () => { const o = wayOut(g.me); if (o) { Object.assign(g.me, { x: o.x, z: o.z, y: o.y, swim: false }); g.step() } }
  g.use = () => { const s = swim.spot(g.p); if (s) { s.use(); return s.label } const h = nearestSpot(g.me); if (!h) return null; if (!swim.takes(h)) swim.used(h); return h.label ?? h.kind }
  g.game = id => { const o = swim.games.get(id); expect(o).toBeDefined(); return o }
  g.won = id => kept.cleared.includes(id)
  return g
}
const inRooms = seed => play({ ...freshSwim(), begun: true, step: 'fritt', dives: 5 }, seed)
const stand = s => s.y + .1

describe('the morning swim', () => {
  test('from the locker into the dream', () => {
    const g = play(), { swim, kept } = g
    swim.begin(); g.step()
    expect(swimGoal(swim.M)).toContain('Byt om')
    const locker = SPOTS.find(s => s.kind === 'locker'), shower = SPOTS.find(s => s.kind === 'shower')
    g.put(locker.x, ROOMS[locker.room].y, locker.z); g.use(); expect(kept.step).toBe('dusch')
    g.put(shower.x, ROOMS[shower.room].y, shower.z); g.use(); expect(kept.step).toBe('langder')
    // four lengths, swum
    g.put(-3.2, 0, LANE)
    for (let i = 0; i < 6 && kept.step === 'langder'; i++) expect(g.to(i % 2 ? -4 : 46, LANE, { run: true, until: () => kept.laps > i || kept.step !== 'langder' })).toBe(true)
    expect(kept.laps).toBe(LENGTHS); expect(kept.step).toBe('klocka')
    // the clock: it takes a look
    g.look(CLOCK.x, CLOCK.y, CLOCK.z).wait(1.2)
    expect(kept.step).toBe('dyk')
    // down in one pool, up in the next
    for (let i = 0; i < 5; i++) {
      const d = DRAINS[i]; expect(g.me.pool.id).toBe(d.pool)
      g.wait(2); g.warped = null
      expect(g.to(d.x, d.z, { dive: true, r: .6 })).toBe(true)
      for (let k = 0; k < 90 && !g.warped; k++) g.step({ crouch: true })
      expect(g.warped).not.toBeNull(); expect(g.me.pool.id).toBe(DRAINS[i + 1].pool)
    }
    expect(kept.step).toBe('fritt'); expect(g.said.filter(t => /sista simmaren/i.test(t)).length).toBeGreaterThanOrEqual(3)
  })
  // (up at the high pool one goes out into the air, and comes down where one likes)
  test('swimming in the air over the great hall, into a pool and onto the floor', () => {
    for (const [x, z, pool] of [[20, LANE, 'tavling'], [-8, -46, undefined]]) {
      const g = inRooms(); g.put(LEDGE.x, LEDGE.y, LEDGE.z); expect(g.use()).toContain('Simma ut'); g.warped = null
      g.wait(3); expect(g.swim.flying).toBe(true); expect(g.eyes.y).toBeGreaterThan(9)
      for (let k = 0; k < 40 / DT && g.swim.flying; k++) g.look(x, 0, z).step({ f: 1, run: true })
      expect(g.swim.flying).toBe(false); g.wait(.5)
      expect(g.me.pool?.id).toBe(pool); expect(g.room).toBe('hall'); expect(g.kept.step).toBe('fritt')
    }
  })
  test('the doors to the dream are shut until the clock has been looked at', () => {
    const doors = kept => SHUTTERS.map(q => { const g = play(kept()), X = q.at === 'x', mid = (q.lo + q.hi) / 2, hall = q.low === 'hall' ? -1 : 1, x = X ? mid + hall * 2 : q.c, z = X ? q.c : mid + hall * 2; g.put(x, 0, z); g.to(X ? mid - hall * 1.5 : x, X ? z : mid - hall * 1.5, { secs: 4 }); return X ? (g.me.x - mid) * hall < 0 : (g.me.z - mid) * hall < 0 })
    expect(doors(freshSwim).some(Boolean)).toBe(false)
    expect(doors(() => ({ ...freshSwim(), step: 'fritt' })).every(Boolean)).toBe(true)
  })
  test('come back another time the swim goes on where it was', () => {
    const g = play({ ...freshSwim(), begun: true, step: 'langder', laps: 2 }); g.swim.begin(); expect(swimGoal(g.swim.M)).toContain('2 av 4')
    const h = play({ ...freshSwim(), begun: true, step: 'fritt', cleared: ['kapp'] }); h.swim.begin(); expect(h.kept.step).toBe('fritt'); expect(h.kept.cleared).toEqual(['kapp'])
  })
  test('the lights lie on their pools’ floors, deep enough to dive to', () => {
    for (const d of DRAINS) expect(depthIn(POOL[d.pool], d.x, d.z)).toBeGreaterThan(.95)
  })
})

describe('the way there', () => {
  afterAll(restoreMap)
  test('by car from home to the hall’s doors on the real map, and out in front of them again', () => {
    mainMap()
    const o = createOuting({ job: false, swim: true }), [x, z] = bathDoor(), at = MISSIONS.simmaren.at
    expect(o.target).toEqual({ x, z })
    expect(o.placeAt(x, z)).toEqual({ id: 'simmaren', near: true, enter: true }); expect(o.placeAt(x + 60, z)).toBeNull(); expect(o.placeAt(START.hem.x, START.hem.z)?.id).not.toBe('simmaren')
    expect(bathEntryAt(START.simhall.x, START.simhall.z).enter).toBe(false); expect(Math.hypot(START.simhall.x - x, START.simhall.z - z)).toBeLessThan(10)
    // (the pin on the story's map, which knows nothing of the map's files)
    expect(Math.hypot(at[0] - x, at[1] - z)).toBeLessThan(12); expect(regionAt(...at).id).toBe('borga')
    // (out from it again the doors are still open, but nothing leads there)
    const back = createOuting({ job: false, swim: true, swum: true })
    expect(back.target).toBeNull(); expect(back.placeAt(x, z)?.id).toBe('simmaren')
    // (straight there from the map, once its mission can be completed: the car waits by the hall, clear of its walls and its doors)
    const car = TRAVEL.swim.parked(), far = Math.hypot(car.x - x, car.z - z)
    expect(TRAVEL.swim.id).toBe('simmaren'); expect(far).toBeGreaterThan(6); expect(far).toBeLessThan(20); expect(bathEntryAt(car.x, car.z).enter).toBe(false)
    // the errand of the first mission is another
    expect(createOuting({ job: false }).placeAt(x, z)?.id).not.toBe('simmaren')
  })
})

describe('the save', () => {
  test('it opens once the first mission is done, and an older save gets it fresh', () => {
    const S = freshStory(); expect(missionsOf(S).map(m => m.id)).not.toContain('simmaren')
    S.missions.naste.done = S.missions.naste.slept = true; expect(missionsOf(S).map(m => m.id)).toContain('simmaren'); expect(MISSIONS.simmaren.title).toBe('Sista simmaren')
    const old = JSON.parse(JSON.stringify(S)); delete old.missions.simmaren
    expect(restoreStory(old).missions.simmaren.step).toBe('byt')
  })
  test('what was done is kept, and nonsense is not', () => {
    const S = freshStory(); Object.assign(S.missions.simmaren, { begun: true, step: 'fritt', cleared: ['kapp', 'kapp', 'finns inte'], games: { kapp: { best: 15 } } })
    const m = restoreStory(JSON.parse(JSON.stringify(S))).missions.simmaren
    expect(m.step).toBe('fritt'); expect(m.cleared).toEqual(['kapp']); expect(m.games.kapp.best).toBe(15)
    S.missions.simmaren.step = 'finns inte'; expect(restoreStory(JSON.parse(JSON.stringify(S))).missions.simmaren.step).toBe('byt')
  })
})

// how each is won
const WIN = {
  kapp(g) { g.kept.games.kapp = { best: 22 }; g.put(-5.3, 0, LANE_Z); expect(g.use()).toContain('Tävla'); g.wait(2.5); g.to(-4.6, LANE_Z + 1.35); g.to(-3, LANE_Z + 1.3); g.to(46, LANE_Z + 1.3, { run: true, until: () => g.won('kapp') }) },
  hittegods(g) { for (const q of g.game('hittegods').things) { g.put(q.x, 0, q.z); g.wait(.2) } g.put(5, UP, 16.4); g.use() },
  kafe(g) { g.put(33.6, UP, 19.6); for (let i = 0; i < 5; i++) { expect(g.use()).toContain('Hämta'); g.wait(2) } expect(g.cards.length).toBe(5) },
  gang(g) { for (let i = 0; i < 2; i++) { g.put(-8, UP, 25.75); g.to(-48, 25.75, { run: true }); g.wait(3) } g.to(-8, 25.75, { run: true, until: () => g.won('gang') }) },
  knack(g) { for (let i = 0; i < 3; i++) { const { target: t } = g.game('knack'); g.put(t.x + t.e * .55, UP, t.z); expect(g.game('knack').status()).toContain('precis'); g.use() } },
  memory(g) { const o = g.game('memory'); for (let v = 0; v < 4; v++) for (const c of o.cards.filter(q => q.v === v)) { g.put(c.x + c.e * .6, UP, c.z); g.use() } },
  orgel(g) { const o = g.game('orgel'), X = [-20.2, -18.6, -17]; for (let i = 0; i < 40 && !g.won('orgel'); i++) { while (!o.listening) g.step(); for (const k of o.song) { const s = SPOTS.filter(q => q.kind === 'shower' && q.room === 'dDusch').sort((a, b) => Math.abs(a.x - X[k]) - Math.abs(b.x - X[k]))[0]; g.put(s.x, UP, s.z); g.use() } } },
  lagom(g) { const o = g.game('lagom'); g.put(-37.9, UP, 1.6); for (let i = 0; i < 3; i++) { while (Math.abs(o.heat() - 37) > 3) g.step(); g.use(); g.wait(.5) } },
  bastu(g) { const s = SPOTS.find(q => q.kind === 'loyly' && q.room === 'dBastu'); g.put(s.x, UP, s.z); for (let i = 0; i < 3; i++) { g.use(); expect(g.asked.answers.length).toBeGreaterThan(1); g.asked.reply(1) } expect(g.kept.tint).toBe(1) },
  still(g) { g.sitting = SPOTS.find(q => q.room === 'hBastu' && q.id.startsWith('hbastu')).id; g.wait(27) },
  flytt(g) { const o = g.game('flytt'); for (let i = 0; i < 3; i++) { while (!o.status().includes('Vilken')) g.step(); const q = o.things[o.moved]; g.look(q.x, q.y + .15, q.z).step(); expect(g.use()).toContain('ankan') } },
  andas(g) { expect(SPOTS.some(s => s.id === 'hanga')).toBe(true); g.sitting = 'hanga'; for (let i = 0; i < 30 / DT; i++) g.step({ jump: i * DT % 7 < 3.5 }) },
  stjarnor(g) { g.put(-69, 0, -45); for (const s of g.game('stjarnor').things.filter(q => q.k === 'star')) g.look(s.x, s.y, s.z).wait(.6) },
  solen(g) { g.to(-63.4, -89, { until: () => g.me.y < -.9 }); for (const z of [-74, -90]) { g.to(-63.4, z, { until: () => g.won('solen') }); if (g.won('solen')) break } },
  arstider(g) { g.put(-41, 0, -77); for (let i = 0; i < 6 && !g.won('arstider'); i++) g.to(i % 2 ? -42 : -16, -77, { run: true, secs: 25, until: () => g.p.pool === 'vinter' && (i % 2 ? g.me.x < -39.6 : g.me.x > -18.4) }) },
  // (she keeps the pillar between: run round it)
  kurra(g) { const o = g.game('kurra'); for (let k = 0; k < 1200 && !g.won('kurra'); k++) { const q = o.things[0], [x, z] = POSTS.toSorted((a, b) => Math.hypot(a[0] - q.x, a[1] - q.z) - Math.hypot(b[0] - q.x, b[1] - q.z))[0], a = Math.atan2(g.me.z - z, g.me.x - x), far = Math.hypot(g.me.z - z, g.me.x - x) > 2.4; g.to(...(far ? [q.x, q.z] : [x + Math.cos(a + .7) * 1.5, z + Math.sin(a + .7) * 1.5]), { run: true, secs: .1 }); if (k % 60 === 59) g.out() } },
  lutning(g) { for (const x of NICHES) { g.put(x, 0, 15); g.to(x, 17) } },
  grodor(g) { for (let k = 0; k < 40 && !g.won('grodor'); k++) { const q = g.game('grodor').things.find(f => !f.off); const side = Math.abs(q.x - 64.5) > 9; g.put(q.x, 0, q.z + (side ? 1.5 : 0)); if (!side) g.put(q.x + 1.5, 0, q.z); g.to(q.x, q.z, { crouch: true, secs: 3, r: .9 }) } },
  bubblor(g) { for (let k = 0; k < 200 && !g.won('bubblor'); k++) { const q = g.game('bubblor').things.toSorted((a, b) => Math.hypot(a.x - g.me.x, a.z - g.me.z) - Math.hypot(b.x - g.me.x, b.z - g.me.z))[0], x = q.x; g.to(x, q.z, { run: true, secs: 4, until: () => q.x !== x }) } },
  // twice round for nothing, then backwards
  trappan(g) {
    const climb = (back, enough) => { const { me } = g; for (let t = 0; t < 40 && !g.won('trappan') && !enough?.(); t += DT) { const a = Math.atan2(me.z - SPIRAL.z, me.x - SPIRAL.x), b = a + .3 * Math.sign(SPIRAL.turn), x = SPIRAL.x + Math.cos(b) * 2.3, z = SPIRAL.z + Math.sin(b) * 2.3; me.yaw = Math.atan2(me.x - x, me.z - z) + (back ? PI : 0); g.step({ f: back ? -1 : 1 }) } }
    const a = SPIRAL.a0 + .3; g.put(SPIRAL.x + Math.cos(a) * 2.3, 0, SPIRAL.z + Math.sin(a) * 2.3)
    climb(false, () => g.said.length); expect(g.won('trappan')).toBe(false); climb(true)
  },
  fyren(g) { const o = g.game('fyren'); g.put(71.4, 5.6, -29); for (let i = 0; i < 3; i++) { let seen = 0, lit = 0; while (o.phase !== 'answer') { g.step(); if (o.things[0].on && !lit) seen++; lit = o.things[0].on } expect(seen).toBe(o.want); for (let k = o.want; k > 0; k--) { expect(g.use()).toContain('Blinka'); g.wait(.3) } g.wait(1.8) } },
  koren(g) { const o = g.game('koren'), order = o.pitch.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); for (const [, i] of order) { g.put(CHOIR[i][0], 0, CHOIR[i][2]); g.put(75, 0, 21); } },
  aket(g) { for (let i = 0; i < 5; i++) { g.put(85.6, 7.6, 6.7); expect(nearestSpot(g.me)?.kind).toBe('slide'); g.use(); g.over(); g.step() } const long = g.rides.map(r => r.length); expect(long.toSorted((a, b) => a - b)).toEqual(long); expect(long[4]).toBeGreaterThan(long[0] * 2) },
  lyktor(g) { const o = g.game('lyktor'), S = [...o.lit()]; for (let m = 0; m < 32; m++) { const on = [...S]; for (let i = 0; i < 5; i++) if (m >> i & 1) for (const k of [i, (i + 1) % 5, (i + 4) % 5]) on[k] = !on[k]; if (!on.every(Boolean)) continue; for (let i = 0; i < 5; i++) if (m >> i & 1) { const s = o.spots[i]; reach(g, s); g.use() } break } },
  valen(g) { g.put(-18, 0, 12.6); g.step({ crouch: true }, 60); expect(g.me.under).toBe(true); g.wait(20) },
  litet(g) {
    const o = g.game('litet'); g.put(-1.5, 0, 17.5); g.to(-1.5, 23.6); expect(o.size).toBeLessThan(.45)
    for (const k of o.things.slice(1)) { g.put(k.x, 2, k.z); g.step() } g.put(2.75, 2, 26); expect(g.use()).toContain('Knacka')
  },
  neon(g) { g.put(20, 0, 14); const o = g.game('neon'); for (let i = 0; i < 30 && !g.won('neon'); i++) { const q = o.at; g.to(q.x, q.z, { run: true, secs: 9, until: () => o.at !== q || g.won('neon') }) } },
  stirra(g) { g.look(20, 1.5, 27.2).wait(16) },
  karta(g) { g.to(WRONG.x, WRONG.z, { secs: 1 }); g.put(WRONG.x, 0, WRONG.z); expect(g.voids).toBe(1) },
  sjon(g) { g.put(HATCH.x, 0, HATCH.z); g.step({ crouch: true }, 30 * 11); expect(g.me.pool.id).toBe('moln') },
  fotspar(g) { g.put(-98.75, 0, 4.2); for (const q of PRINTS) g.to(q.x, q.z, { r: .3 }) },
  kanalen(g) { g.put(1.5, 0, -87.3); g.step({ crouch: true }, 50); for (const h of HOOPS) g.to(h.x, h.z, { run: true, dive: true }); g.to(45.5, -87.3, { run: true, dive: true, secs: 15, until: () => g.won('kanalen') }) },
  strommen(g) { g.put(86.5, 0, -51.2); for (let t = 0; t < 180 && !g.won('strommen'); t++) g.wait(1) },
  flytljus(g) { const o = g.game('flytljus'); for (let k = 0; k < 14 && !g.won('flytljus'); k++) { const b = o.things.find(q => q.k === 'lantern' && !q.lit), s = o.spots.toSorted((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z))[0]; if (!s.off()) { reach(g, s); expect(g.use()).toContain('eld') } else g.wait(5); g.to(b.x, b.z, { run: true, secs: 15, r: 1.4 }) } },
  kallt(g) { const [a, b, c] = COLD; g.put(a[1], 0, a[2]); for (const q of [b, c]) { for (let i = 0; i < 20 && g.me.pool; i++) g.to(q[1], q[2], { secs: .3 }); g.to(q[1], q[2], { secs: 9, until: () => g.p.pool === q[0] && g.me.wade > .5 }) } },
}
// to where a spot can be used from: the nearest standing place round it
function reach(g, s) {
  for (const r of [0, .5, .9, 1.3]) for (let i = 0; i < 8; i++) { const x = s.x + Math.cos(i * PI / 4) * r, z = s.z + Math.sin(i * PI / 4) * r, f = floorAt(x, z, stand(s)); if (Number.isFinite(f) && Math.abs(f - s.y) < 1 && free(x, z, f)) { g.put(x, stand(s), z); if (g.swim.spot(g.p)?.id === s.id) return g } }
  throw new Error(`${s.id} can't be reached`)
}
const free = (x, z, y) => { const q = {}; env.push(x, z, BATHER.r, q, y); return Math.hypot(q.x - x, q.z - z) < .05 }

describe('something to do in every room', () => {
  test('there is a game in each', () => { expect(ROOM_IDS.filter(id => !GAMES.some(g => g.room === id))).toEqual([]); expect(new Set(GAMES.map(g => g.id)).size).toBe(GAMES.length); expect(Object.keys(WIN).sort()).toEqual(GAMES.map(g => g.id).sort()) })
  test('where E is pressed one can stand', () => {
    const g = inRooms(), bad = []
    for (const q of GAMES) { const o = spotIn(g, q.room) && g.swim.games.get(q.id); for (const s of o.spots ?? []) if (!s.aim && !(s.off?.())) { try { reach(g, s) } catch { bad.push(`${q.id} ${s.id}`) } } }
    expect(bad).toEqual([])
  })
  for (const { id, room, name } of GAMES) test(`${name} (${ROOMS[room].name}) can be won`, () => {
    const g = inRooms(); spotIn(g, room); WIN[id](g)
    if (!g.won(id)) console.log(id, g.swim.games.get(id)?.status?.(), g.said, [g.me.x, g.me.y, g.me.z].map(v => +v.toFixed(2)))
    expect(g.won(id)).toBe(true)
  }, 20000)
  test('none is won by standing about', () => {
    for (const { id, room } of GAMES) { const g = inRooms(); spotIn(g, room); if (ROOMS[room].name !== 'Strömmen') g.wait(6); expect([id, g.won(id)]).toEqual([id, false]) }
  })
  test('going back down the stair one is not held for ever', () => { expect(COIL).toBeGreaterThan(2.1); expect(gameOf('trappan').room).toBe('spiral') })
  test('all of them stamped: the pass is full', () => {
    const g = play({ ...freshSwim(), step: 'fritt', cleared: GAMES.map(q => q.id).filter(id => id !== 'gang') }); spotIn(g, 'gang'); WIN.gang(g)
    expect(g.kept.cleared.length).toBe(GAMES.length); expect(g.said.some(t => t.includes('fullt'))).toBe(true)
  })
})
// a place in a room to begin from: on its floor, in the water if that is all there is
function spotIn(g, id) {
  const r = ROOMS[id], [a, b, c, d] = r.box
  if (id === 'aula') return g.put(SPAWN.x, UP, SPAWN.z - 2)
  for (let n = 0; n < 400; n++) { const x = a + (b - a) * ((n * .618 + .5) % 1), z = c + (d - c) * ((n * .414 + .5) % 1), y = id === 'lykta' ? 5.6 : r.y, f = floorAt(x, z, y); if (Number.isFinite(f) && Math.abs(f - y) < 2.4 && roomAt(x, z, f + .6)?.id === id && free(x, z, f)) { g.put(x, y, z); if (g.room === id && g.swim.room === id) return g } }
  throw new Error(`nowhere in ${id}`)
}
