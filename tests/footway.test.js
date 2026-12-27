// The way on foot that the footsteps show (src/world/footway.js), over the refinery's and the simhall's own walkers' rules
// (src/world/oil/oilway.js, src/world/bath/bathway.js): there is one to everything there is to do, and it can be walked
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { activitiesOf } from '../src/story/activities.js'
import { atFilm } from '../src/story/side.js'
import { freshStory } from '../src/story/state.js'
import { TIP } from '../src/story/tipster.js'
import { GAMES } from '../src/story/swimgames.js'
import { EDGE, goalsOf } from '../src/story/wayfind.js'
import { SPAWN as DOOR, createBather, stepBather } from '../src/world/bath/bathplan.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { bathWalk } from '../src/world/bath/bathway.js'
import { STRIDE, printsOn, turnedTo, waySteps } from '../src/world/footway.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { SHIP_AT, buildPlan, fromHarbour } from '../src/world/oil/oilplan.js'
import { FILMS_AT, LIFT } from '../src/world/oil/oilside.js'
import { DOORWAY, HOLE_SPAWN, STORE, barred, shipShot } from '../src/world/oil/oilstory.js'
import { createClimber, createEnv, stepClimber } from '../src/world/oil/oilwalk.js'
import { oilWalk } from '../src/world/oil/oilway.js'

const { hypot, atan2, abs, max, min } = Math
const find = (walk, from, goals, more) => { const it = waySteps(walk, from, goals, more); let s; do s = it.next(); while (!s.done); return s.value }
const reached = (p, goals) => goals.some(g => hypot(p.x - g.x, p.z - g.z) < g.r + .6)
// walked by the walker itself, each stretch from corner to corner (what a ladder is for is taken as climbed): how far off it ever ends
function off(points, make, step) {
  let me = make(points[0]), worst = 0
  for (let i = 1; i < points.length; i++) {
    const p = points[i]
    if (p.jump) { me = make(p); continue }
    let best = Infinity
    for (let n = 0; n < 1500 && best > .12; n++) { me.yaw = atan2(me.x - p.x, me.z - p.z); step(me, { f: min(1, max(.08, hypot(me.x - p.x, me.z - p.z) * 3)) }); best = min(best, hypot(me.x - p.x, me.z - p.z) + max(0, abs(me.y - p.y) - .9)) }
    worst = max(worst, best); me = make(p)
  }
  return worst
}
// a floor with a wall across it at x 0, open where |z - 10| < 1
const flat = (open = true) => ({ rise: .5, step(a, x, z, o) { if (abs(x) < .3 && !(open && abs(z - 10) < 1) || abs(x) > 20 || abs(z) > 20) return false; o.x = x; o.y = 0; o.z = z; o.wet = false; return true }, at(x, z, y, o) { return this.step(null, x, z, o) } })
const goal = [{ x: 5, z: 0, y: null, r: .6 }], here = { x: -5, y: 0, z: 0 }

describe('a way', () => {
  test('goes round by the opening, and as near as it gets when there is none', () => {
    const w = find(flat(), here, goal); expect(w.there).toBe(true); expect(reached(w.points.at(-1), goal)).toBe(true)
    expect(w.points.some(p => p.z > 8.9 && p.z < 11.1)).toBe(true); expect(w.points.length).toBeLessThan(8)
    const shut = find(flat(false), here, goal); expect(shut.there).toBe(false); expect(shut.points.at(-1).x).toBeLessThan(0)
  })
  test('the feet take turns, a stride apart, the way it goes', () => {
    const walk = flat(), prints = printsOn(walk, [{ x: -5, y: 0, z: 0 }, { x: -5, y: 0, z: 8 }])
    expect(prints.length).toBe(9)
    prints.forEach((p, i) => { expect(p.left).toBe(i % 2 === 1); expect(p.yaw).toBeCloseTo(0); if (i) expect(p.z - prints[i - 1].z).toBeCloseTo(STRIDE) })
    expect(prints[1].x).toBeGreaterThan(prints[0].x) // (towards +z, left is +x)
  })
  test('it begins where one looks, and turns to where it leads', () => {
    const walk = flat(), prints = printsOn(walk, [{ ...here }, { x: -5, y: 0, z: 9 }])
    expect(turnedTo(walk, here, prints, .2)).toMatchObject({ lead: 0 })
    for (const gaze of [Math.PI, 2, -2]) {
      const { prints: all, lead } = turnedTo(walk, here, prints, gaze), a = p => atan2(p.x - here.x, p.z - here.z)
      expect(lead).toBeGreaterThan(4); expect(abs(Math.sin(a(all[0]) - gaze))).toBeLessThan(.12)
      for (let i = 1; i < all.length; i++) { expect(all[i].left).toBe(!all[i - 1].left); expect(hypot(all[i].x - all[i - 1].x, all[i].z - all[i - 1].z)).toBeLessThan(STRIDE * 1.8) }
    }
    // (none in the wall)
    const by = { x: -1, y: 0, z: 0 }, close = turnedTo(walk, by, printsOn(walk, [by, { x: -9, y: 0, z: 0 }]), Math.PI / 2)
    expect(close.prints.every(p => p.x < 0)).toBe(true)
  })
})

describe('the refinery', () => {
  const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround), walk = oilWalk(env)
  const from = { x: HOLE_SPAWN.x, z: HOLE_SPAWN.z, y: cultGround(HOLE_SPAWN.x, HOLE_SPAWN.z) }
  const S = freshStory(), M = S.missions.naste
  const goals = id => goalsOf('raffinaderi', S, activitiesOf('raffinaderi', S).find(a => a.id === id), site)
  test('there is a way to everything to do there', () => {
    for (const { id } of activitiesOf('raffinaderi', S)) { const g = goals(id), w = find(walk, from, g); expect([id, g.length > 0, w.there, reached(w.points.at(-1), g)]).toEqual([id, true, true, true]) }
  }, 60000)
  test('and to each step of the mission, on foot', () => {
    const walked = (g, start = from, by = walk) => { const w = find(by, start, g); expect(w.there).toBe(true); expect(off(w.points, createClimber, (me, input) => stepClimber(me, input, 1 / 30, env))).toBeLessThan(.6); return w.points }
    // (up to the whistleblower, to the changing room and what is in it, to the guard, and in)
    for (const tip of TIP) { M.tip = tip; walked(goals('naste')) }
    M.open = true; walked(goals('naste'))
    M.step = 'lager'; walked(goals('naste'))
    M.step = 'tak'; const up = walked(goals('naste')).at(-1); expect(up.y).toBeCloseTo(STORE.h, 0)
    // (she is seen from there)
    const [sx, sz] = fromHarbour(SHIP_AT.x, SHIP_AT.z); expect(shipShot({ x: EDGE.x, y: STORE.h + 1.66, z: EDGE.z, yaw: atan2(EDGE.x - sx, EDGE.z - sz), pitch: -.1 })).toBe('good')
    M.photos.skepp = 'x'; walked(goals('naste')); M.end = 'kna'; walked(goals('naste'), { x: up.x, y: up.y, z: up.z })
  }, 60000)
  test('from each film of Arkivet 1975 to the next, up and down again, and to where it begins', () => {
    // (the floor over the staircase is gone by the last)
    const T = freshStory(), K = T.missions.naste.side, lid = site.under.lid.y
    T.missions.naste.end = 'kna'; site.under.lid.y = -99
    let at = from
    FILMS_AT.forEach((f, n) => {
      const g = goalsOf('raffinaderi', T, activitiesOf('raffinaderi', T).find(a => a.id === 'arkivet'), site), w = find(walk, at, g)
      expect([n, w.there, atFilm(f, w.points.at(-1))]).toEqual([n, true, true])
      // (looking down, or who walks past a ladder's foot goes up it again)
      expect([n, off(w.points, p => createClimber({ ...p, pitch: -.6 }), (me, input) => stepClimber(me, input, 1 / 30, env)) < .6]).toEqual([n, true])
      at = w.points.at(-1); K.films.push(f.n)
    })
    site.under.lid.y = lid
  }, 120000)
  test('up and down the ladders that stand on a slab, higher than their foot is told to be', () => {
    const slabs = site.ladders.filter(l => abs(env.floorAt(l.x, l.z, l.y0) - l.y0) > .05); expect(slabs.length).toBeGreaterThan(0)
    for (const l of slabs) {
      const top = { x: l.tx, y: l.y1, z: l.tz }
      expect([l.x, l.z, find(walk, from, [{ ...top, r: 1 }]).there, find(walk, top, [{ x: from.x, z: from.z, y: null, r: 2 }]).there]).toEqual([l.x, l.z, true, true])
    }
  }, 60000)
  // (the way round leads over the distillation unit's column and the roof, past the warehouse's corner)
  test('not through what the story keeps shut, and by the lift for whoever has the card', () => {
    const shut = oilWalk(env, { shut: (o, y, r) => y < STORE.door.h && barred(o, DOORWAY, -.3, .2, STORE.door.w / 2, r) })
    const inside = [{ x: STORE.x0 + 6.5, z: STORE.door.z, y: null, r: .8 }], through = w => w.points.some((p, i) => i && abs(p.z - STORE.door.z) < STORE.door.w / 2 && (w.points[i - 1].x - STORE.x0) * (p.x - STORE.x0) < 0)
    expect(through(find(walk, from, inside))).toBe(true); expect(through(find(shut, from, inside))).toBe(false)
    M.side.card = true
    const lift = oilWalk(env, { lift: () => ({ ...LIFT, y0: site.cage.y0, y1: site.cage.y1 }) }), top = goalsOf('raffinaderi', S, { id: 'genvagen', kind: 'game', at: LIFT }, site)
    const w = find(lift, { x: LIFT.x, y: site.cage.y0, z: LIFT.z }, top); expect(w.there).toBe(true); expect(w.points.some(p => p.jump && abs(p.y - site.cage.y1) < .1)).toBe(true)
  }, 60000)
})

describe('the simhall', () => {
  const env = createBathEnv(), walk = bathWalk(env), from = { x: DOOR.x, y: DOOR.y ?? 0, z: DOOR.z }
  const S = freshStory(), M = S.missions.simmaren
  test('there is a way to every step and every game', () => {
    const go = id => { const a = activitiesOf('simmaren', S).find(q => q.id === id), g = goalsOf('simmaren', S, a), w = find(walk, from, g); expect([M.step, id, g.length > 0, w.there]).toEqual([M.step, id, true, true]); return w.points }
    for (const step of ['byt', 'dusch', 'langder', 'klocka', 'dyk']) { M.step = step; go('simmaren') }
    M.step = 'fritt'; for (const g of GAMES) go(g.id)
    const top = go('aket').at(-1); expect(top.y).toBeGreaterThan(6)
  }, 90000)
  test('it can be walked and swum', () => {
    M.step = 'dyk'; M.dives = 0
    const a = activitiesOf('simmaren', S)[0], w = find(walk, from, goalsOf('simmaren', S, a))
    expect(off(w.points, p => createBather({ x: p.x, y: p.y, z: p.z, yaw: 0, pitch: 0 }), (me, input) => stepBather(me, input, 1 / 30, env))).toBeLessThan(1.5)
  }, 60000)
  test('a shut door is gone round, or not passed', () => {
    const [lo, hi] = [from.z - 3, from.z - 1], closed = bathWalk(env, { blocked: (x, z) => z > lo && z < hi })
    M.step = 'langder'; const w = find(closed, from, goalsOf('simmaren', S, activitiesOf('simmaren', S)[0]))
    expect(w.there).toBe(false); expect(w.points.every(p => p.z >= hi - .01)).toBe(true)
  }, 60000)
})
