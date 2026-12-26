// Sköldvik's refinery from the inside (oilplan.js, oilwalk.js, oiltrucks.js, oillight.js): the way in and out, that every
// floor laid can be climbed to and nobody gets out, off the edge or aboard Eagle S, that the bridges join what they were
// drawn between, that the houses' rooms and the forest's trail can be walked, that the woods stand where the map has them, and that Näste's trucks keep coming.
import { SHEDS, shedAt, shedDoor, shedOf } from '../src/world/oil/oilsheds.js'
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { BOX, DECK, FLARE_AT, GATE_AT, HOUSES, LOTS, PARK, PARK_LAMPS, PARK_SIGN, ROAD_RECTS, SEA, SHIP_AT, SPAWN, X, Z, buildPlan, fromHarbour, ground, houseRect, inWild, indoorsAt, inside, lift, mapX, mapZ, onRoad, whereAt, wooded } from '../src/world/oil/oilplan.js'
import { BODY, CLIMB, climbWay, createClimber, createEnv, grab, stepClimber } from '../src/world/oil/oilwalk.js'
import { CONTROL, storyGround } from '../src/world/oil/oilground.js'
import { LINKS, unitAt } from '../src/world/oil/oillinks.js'
import { LAAVU, TRAIL } from '../src/world/oil/oilforest.js'
import { RAIL_AT, cageBars, createSite } from '../src/world/oil/oilkit.js'
import { fireEngine, letterEngine } from '../src/assets/oil/fireengine.js'
import { createLand } from '../src/assets/oil/land.js'
import { reach } from '../src/world/oil/oilreach.js'
import { PARKED, TRUCK, createTrucks, meetings } from '../src/world/oil/oiltrucks.js'
import { HIDES, VALVES } from '../src/world/oil/oilside.js'
import { LAMPS, lightSteps, reachOf } from '../src/world/oil/oillight.js'
import { oilDoor, oilEntryAt, oilExitPose } from '../src/world/oilentry.js'
import { FLARES, GATE, MASTS, STACKS, TANKS, UNITS } from '../src/world/refineryplan.js'

let plan, env
beforeAll(() => { plan = buildPlan(); env = createEnv(plan.site, ground) })
afterAll(() => { plan = env = null })
const lcg = s => () => (s = s * 16807 % 2147483647) / 2147483647
const walk = (me, input, secs, dt = 1 / 30) => { let ev = null; for (let t = 0; t < secs; t += dt) ev = stepClimber(me, input, dt, env) ?? ev; return ev }

describe('the fire engine (assets/oil/fireengine.js)', () => {
  test('stands on its wheels, its nose to +z, inside what one bumps into but for its mirrors and rear step', () => {
    const { main, solids } = fireEngine(), lo = [9, 9, 9], hi = [-9, -9, -9]
    for (let i = 0; i < main.n * 3; i++) { const v = main.pos[i]; expect(Number.isFinite(v)).toBe(true); lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v) }
    expect(Math.abs(lo[1])).toBeLessThan(.03)
    expect(hi[1]).toBeLessThan(4)
    expect(hi[0]).toBeLessThan(1.6); expect(-lo[0]).toBeLessThan(1.6)
    expect(solids).toHaveLength(1)
    expect(hi[2] - (solids[0].z + solids[0].hd)).toBeLessThan(.3)
  })
  test('each of the two in the station has its own number on it', () => {
    const s = createSite(); s.chunk('x')
    letterEngine(s, 0, 0, 0, 'SK 11')
    expect(s.signs.filter(q => q.text === 'SK 11')).toHaveLength(3)
    expect(s.signs.some(q => q.text === 'BRANDKÅR')).toBe(true)
  })
})

describe('the way in and out', () => {
  test('the main gate takes the player in, on foot', () => {
    const [x, z] = oilDoor()
    expect(oilEntryAt(x, z)).toEqual({ near: true, enter: true })
    expect(oilEntryAt(x - 10, z)).toEqual({ near: true, enter: false })
    expect(oilEntryAt(x - 40, z).near).toBe(false)
  })
  test('one comes out before the gate, not in it, facing away', () => {
    const p = oilExitPose()
    expect(oilEntryAt(p.x, p.z).enter).toBe(false)
    expect(p.x).toBeLessThan(GATE.x)
    expect(-Math.sin(p.yaw)).toBeLessThan(-.9)
    const [x, z] = oilDoor()
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(20)
  })
  test('one starts on the ground inside, free to walk on', () => {
    const me = createClimber(SPAWN)
    walk(me, { f: 1 }, 3)
    expect(Math.hypot(me.x - SPAWN.x, me.z - SPAWN.z)).toBeGreaterThan(8)
    expect(inside(me.x, me.z)).toBe(true)
  })
  test('out through the gate is the only way past the fence', () => {
    const out = createClimber({ ...SPAWN, yaw: Math.PI / 2 })
    walk(out, { f: 1 }, 6)
    expect(out.x).toBeLessThan(GATE_AT.x - 5)
    const r = lcg(5)
    for (let i = 0; i < 24; i++) {
      // run at the fence from somewhere inside, all round
      const a = i / 24 * Math.PI * 2, me = createClimber({ x: r() * 40 - 20 - 88, z: r() * 60 - 40, y: 0, yaw: a })
      for (let k = 0; k < 40; k++) { walk(me, { f: 1, run: true }, 1); if (k % 5 === 4) me.yaw += (r() - .5) * 1.4; if (me.x < GATE_AT.x - 4) break }
      if (me.x < GATE_AT.x - 4 && Math.abs(me.z - GATE_AT.z) < 40) continue
      expect(inside(me.x, me.z) || me.x > X(970)).toBe(true)
      expect(me.y).toBeGreaterThan(DECK - .1)
    }
  }, 60000)
})

describe('climbing', () => {
  test('every floor over the ground, and every ladder, can be reached', () => {
    const { met } = reach(env), { site } = plan
    const lost = site.decks.filter(d => d.y - lift(d.x ?? (d.x0 + d.x1) / 2, d.z ?? (d.z0 + d.z1) / 2) > .5 && !met.decks.has(d))
    expect(site.decks.length).toBeGreaterThan(600)
    expect(lost.map(d => whereAt(d.x ?? d.x0, d.z ?? d.z0, d.y))).toEqual([])
    expect(site.ladders.filter(l => !met.ladders.has(l))).toEqual([])
    // the tops: every stack's and flare's galleries, the tall columns
    const tops = [...met.decks].map(d => d.y).sort((a, b) => b - a)
    expect(tops[0]).toBeGreaterThan(60)
    for (const f of FLARE_AT) expect([...met.decks].some(d => d.y > 55 && Math.hypot((d.x ?? (d.x0 + d.x1) / 2) - f.x, (d.z ?? (d.z0 + d.z1) / 2) - f.z) < 8)).toBe(true)
  }, 60000)
  test('no landing, bridge or walkway ends in the air without a railing', () => {
    const p = { x: 0, z: 0 }, stood = (site, e, x, z, y) => site.ladders.some(l => Math.abs(l.y0 - y) < .7 && Math.hypot(x - l.x, z - l.z) < 1.6 || Math.abs(l.y1 - y) < .7 && Math.min(Math.hypot(x - l.x, z - l.z), Math.hypot(x - l.tx, z - l.tz)) < 1.6)
    // can one be at the edge (x, z) of a floor at y, (nx, nz) the way out over it, and only fall from there
    const open = (site, e, x, z, nx, nz, y) => {
      if (!(Math.abs(e.floorAt(x - nx * .25, z - nz * .25, y) - y) < .3)) return false
      for (const o of [.05, .15, .3, .45]) { const h = e.floorAt(x + nx * o, z + nz * o, y); if (h === -Infinity || y - h < 1.2) return false }
      if (e.railed(x - nx * .25, z - nz * .25, x + nx * .45, z + nz * .45, y) || stood(site, e, x, z, y)) return false
      const free = (u, v, r) => { e.push(u, v, y, p, r); return Math.hypot(p.x - u, p.z - v) < .01 }
      if (!free(x + nx * .1, z + nz * .1, .15) || !free(x + nx * .3, z + nz * .3, .25)) return false
      // (the control building's slabs go on outside its panes, where nobody comes)
      if ([4.75, 9.35].some(h => Math.abs(y - h) < .01) && Math.max(Math.abs(x - CONTROL.x), Math.abs(z - CONTROL.z)) > 13.6) return false
      return true
    }
    for (const how of [{}, { story: true }]) {
      storyGround(!!how.story)
      try {
        const { site } = how.story ? buildPlan(how) : plan, e = how.story ? createEnv(site, ground) : env, bad = []
        const side = (ax, az, ay, bx, bz, by, nx, nz) => {
          const l = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(l / .1))
          for (let i = 0, run = 0; i < n; i++) { const t = (i + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t; run = open(site, e, x, z, nx, nz, y) ? run + l / n : 0; if (run > .7) { bad.push([x, y, z].map(v => +v.toFixed(1)).join(' ')); break } }
        }
        for (const d of site.decks) if (!d.r1 && d !== site.cage) for (const [ax, az, bx, bz, nx, nz] of [[d.x0, d.z0, d.x1, d.z0, 0, -1], [d.x0, d.z1, d.x1, d.z1, 0, 1], [d.x0, d.z0, d.x0, d.z1, -1, 0], [d.x1, d.z0, d.x1, d.z1, 1, 0]]) side(ax, az, d.y, bx, bz, d.y, nx, nz)
        // (floors over a slope, and the jetty's, are ramps)
        for (const r of site.ramps) {
          const l = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), dx = (r.x1 - r.x0) / l, dz = (r.z1 - r.z0) / l, w = r.w / 2
          if (Math.abs(r.y1 - r.y0) / l > .3) continue
          for (const s of [-1, 1]) side(r.x0 - dz * w * s, r.z0 + dx * w * s, r.y0, r.x1 - dz * w * s, r.z1 + dx * w * s, r.y1, -dz * s, dx * s)
          for (const [x, z, y, s] of [[r.x0, r.z0, r.y0, -1], [r.x1, r.z1, r.y1, 1]]) side(x - dz * w, z + dx * w, y, x + dz * w, z - dx * w, y, dx * s, dz * s)
        }
        expect(bad).toEqual([])
      } finally { storyGround(false) }
    }
  })
  const tall = () => plan.site.ladders.find(q => q.y0 - ground(q.x, q.z) < .3 && q.y1 - q.y0 > 5)
  const atFoot = (l, pitch = 0) => createClimber({ x: l.x, z: l.z, y: l.y0, yaw: Math.atan2(-l.fx, -l.fz), pitch })
  test('a whole ladder up and down again with forward alone, looking where one goes', () => {
    const l = tall(), me = atFoot(l, .7), secs = (l.y1 - l.y0) / BODY.climb + 1
    grab(me, { ladder: l, end: 'foot' }); expect(walk(me, { f: 1 }, secs)).toBeTruthy()
    expect(me.on).toBe(null); expect(me.y).toBeCloseTo(l.y1, 1)
    // (from the top the eyes are turned down it, so forward doesn't take one straight off again)
    me.pitch = 0; grab(me, env.ladderAt(me.x, me.z, me.y)); walk(me, {}, .5); expect(climbWay(me.pitch)).toBeLessThan(-.7)
    walk(me, { f: 1 }, secs * 1.5); expect(me.on).toBe(null); expect(me.y).toBeLessThan(l.y0 + .6)
  })
  test('the way one looks, as in Half-Life: back is the other way, level is slow, Shift faster', () => {
    const l = tall(), pace = (pitch, input) => { const me = atFoot(l, pitch); me.on = l; me.y = (l.y0 + l.y1) / 2; const y = me.y; for (let t = 0; t < 6; t++) stepClimber(me, input, 1 / 60, env); return (me.y - y) * 10 }
    for (const run of [false, true]) {
      const full = run ? BODY.dash : BODY.climb
      for (const [pitch, f, v] of [[.8, 1, 1], [.8, -1, -1], [-.8, 1, -1], [-.8, -1, 1], [0, 1, CLIMB.slow], [0, -1, -CLIMB.slow], [-.3, 1, -CLIMB.slow], [.8, 0, 0]]) expect([pitch, f, pace(pitch, { f, run })]).toEqual([pitch, f, expect.closeTo(v * full, 5)])
    }
  })
  test('walking into a ladder takes hold of it, but not looking down: down at its foot one stays off it', () => {
    const l = tall(), into = pitch => { const me = atFoot(l, pitch); me.x -= l.fx * .3; me.z -= l.fz * .3; let on = 0; for (let t = 0; t < 1; t += 1 / 30) { stepClimber(me, { f: 1 }, 1 / 30, env); if (me.on) on++ } return on }
    expect(into(-.05)).toBeGreaterThan(20); expect(into(-.7)).toBe(0)
    const me = atFoot(l, -.7); grab(me, { ladder: l, end: 'foot' }); walk(me, {}, .5); expect(climbWay(me.pitch)).toBeGreaterThan(0)
  })
  test('a safety cage hangs together: every hoop on both side rails, every upright on the hoops, room for the climber', () => {
    for (const [y0, y1] of [[0, 5.1], [.03, 24], [12, 30.5]]) {
      const bars = cageBars(y0, y1), hoops = bars.filter(([a, e]) => a[1] === e[1]), ups = bars.filter(([a, e]) => a[1] !== e[1]), ys = [...new Set(hoops.map(([a]) => a[1]))]
      for (const y of ys) {
        const ring = hoops.filter(([a]) => a[1] === y)
        expect(ring[0][0]).toEqual([0, y, RAIL_AT]); expect(ring.at(-1)[1]).toEqual([0, y, -RAIL_AT])
        for (let i = 1; i < ring.length; i++) expect(ring[i][0]).toEqual(ring[i - 1][1])
      }
      const joints = new Set(hoops.flat().filter(Array.isArray).map(String))
      for (const [a, e] of ups) expect([joints.has(String(a)), joints.has(String(e))]).toEqual([true, true])
      for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeLessThanOrEqual(1.2 + 1e-9)
      expect(ys[0] - y0).toBeCloseTo(2.3); expect(ys.at(-1) - y1).toBeCloseTo(1.07)
      // (the body, .42 behind the rungs, is well inside)
      for (const [a, e] of hoops) if (a[0] > .05 && e[0] > .05) expect(Math.hypot((a[0] + e[0]) / 2 - .42, (a[2] + e[2]) / 2)).toBeGreaterThan(BODY.r)
    }
  })
  test('a ledge without stairs stops the walker', () => {
    const d = plan.site.decks.find(q => !q.r1 && q.y > 12 && q.x1 - q.x0 > 12 && q.z1 - q.z0 > 12)
    for (let i = 0; i < 8; i++) { const me = createClimber({ x: (d.x0 + d.x1) / 2, z: (d.z0 + d.z1) / 2 + 1.5, y: d.y, yaw: i * .785 }); for (let t = 0; t < 8; t += 1 / 30) { const y = me.y; stepClimber(me, { f: 1, run: true }, 1 / 30, env); expect(y - me.y).toBeLessThan(BODY.drop) } }
  })
  test('the control room is up its stairs, with its desk, its button and its coffee', () => {
    const { met } = reach(env), id = k => plan.site.spots.find(s => s.id === k)
    for (const k of ['seat', 'flare', 'coffee', 'model', 'ship']) expect(id(k)).toBeTruthy()
    expect([...met.decks].some(d => Math.abs(d.y - id('seat').y) < .1 && id('seat').x > d.x0 && id('seat').x < d.x1 && id('seat').z > d.z0 && id('seat').z < d.z1)).toBe(true)
    expect(whereAt(id('seat').x, id('seat').z, id('seat').y)).toBe('Kontrollrummet')
  }, 30000)
})

describe('the lie of the land', () => {
  test('climbs from the shore to the north, every pad level, the truckers\' roads flat', () => {
    const at = UNITS.map(u => { const { x, z, q, L, D } = unitAt(u), w = (q & 1 ? D : L) / 2, d = (q & 1 ? L : D) / 2, h = [[-w, -d], [w, -d], [w, d], [-w, d], [0, 0]].map(([a, b]) => lift(x + a, z + b)); expect(Math.max(...h) - Math.min(...h)).toBeLessThan(.02); return h[4] })
    expect(Math.max(...at) - Math.min(...at)).toBeGreaterThan(8)
    for (const h of Object.values(HOUSES)) { const [x0, z0, x1, z1] = houseRect(h), l = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(p => lift(...p)); expect(Math.max(...l) - Math.min(...l)).toBeLessThan(.02) }
    for (const t of createTrucks({ rnd: lcg(1) }).list) for (const [x, z] of t.route.p) if (inside(x, z)) expect(Math.abs(ground(x, z))).toBeLessThan(.05)
  })
  test('the road to the harbour plant is clear under the rack and the tanks\' pipes, as high as a van', () => {
    const x = X(951.8), o = {}
    for (let z = Z(1552); z > Z(1505); z -= 1) for (const e of [-3, 0, 3]) for (const y of [.5, 1.2]) { env.push(x + e, z, lift(x + e, z) + y, o); expect([x + e, z, o.x, o.z]).toEqual([x + e, z, x + e, z]) }
  })
  test('no road is steeper than one can drive', () => {
    let worst = 0
    for (const [x0, z0, x1, z1] of ROAD_RECTS) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lx = x1 - x0 > z1 - z0, l = lx ? x1 - x0 : z1 - z0; for (let d = 0; d < l - 8; d += 4) { const p = lx ? [x0 + d, cz] : [cx, z0 + d], q = lx ? [x0 + d + 8, cz] : [cx, z0 + d + 8]; worst = Math.max(worst, Math.abs(lift(...p) - lift(...q)) / 8) } }
    expect(worst).toBeLessThan(.22)
  })
})

describe('bridges, houses and the trail', () => {
  test('every bridge is come to at both its ends, and walked from one to the other', () => {
    const { at } = reach(env)
    expect(LINKS.filter(l => !l.tank).length).toBeGreaterThan(9)
    expect(LINKS.filter(l => l.tank).length).toBeGreaterThan(5)
    for (const { pts, y, y1 = y } of LINKS) {
      const a = pts[0], b = pts.at(-1), ha = lift(...a) + y, hb = lift(...b) + y1
      expect(at(a[0], a[1], ha) && at(b[0], b[1], hb)).toBe(true)
      // (walked, corner to corner)
      const me = createClimber({ x: a[0], z: a[1], y: ha })
      for (const [x, z] of pts.slice(1)) for (let k = 0; k < 900 && Math.hypot(x - me.x, z - me.z) > .3; k++) { me.yaw = Math.atan2(me.x - x, me.z - z); stepClimber(me, { f: 1 }, 1 / 30, env) }
      expect(Math.hypot(b[0] - me.x, b[1] - me.z)).toBeLessThan(.5)
      expect(Math.abs(me.y - hb)).toBeLessThan(.6)
    }
  }, 60000)
  test('every room\'s spots are walked to from the front door, and from the control room over the glass bridges', () => {
    const { site } = plan
    for (const [k, h] of Object.entries(HOUSES)) {
      const area = houseRect(h, 6), door = { office: 0, canteen: 2, hall: -10, lab: 1 }[k], from = [h.x + h.w / 2 + 3, ground(h.x + h.w / 2 + 3, h.z + door), h.z + door], { at } = reach(env, { from, area })
      const spots = site.spots.filter(s => s.x > area[0] && s.x < area[2] && s.z > area[1] && s.z < area[3])
      expect(spots.length).toBeGreaterThan(2)
      expect(spots.filter(s => !at(s.x, s.z, s.y)).map(s => s.id)).toEqual([])
    }
    const c = site.spots.find(s => s.id === 'coffee'), { at } = reach(env, { from: [c.x, c.y, c.z], area: [-210, 40, -168, 222] })
    for (const id of ['director', 'piano', 'lecture']) { const s = site.spots.find(q => q.id === id); expect(at(s.x, s.z, s.y)).toBe(true) }
  }, 60000)
  test('the working houses are open: every spot in them is walked to from outside their front door', () => {
    expect(SHEDS.map(q => q.name)).toEqual(['Verkstaden', 'Brandstationen', 'Ställverket', 'Utrustningsförrådet', 'Smedjan', 'Norra kontrollen', 'Södra kontrollen', 'Ställverk 2'])
    for (const q of SHEDS) {
      const [x, z] = shedAt(q, shedDoor(q), q.d / 2 + 1.6), area = [q.x - q.w / 2 - 4, q.z - q.d / 2 - 4, q.x + q.w / 2 + 4, q.z + q.d / 2 + 4], { at } = reach(env, { from: [x, ground(x, z), z], area })
      const spots = plan.site.spots.filter(s => shedOf(s.x, s.z) === q)
      expect(spots.length).toBeGreaterThan(0)
      expect(spots.filter(s => !at(s.x, s.z, s.y)).map(s => s.id)).toEqual([])
      const y = lift(q.x, q.z); expect(whereAt(q.x, q.z, y + .2)).toBe(q.name); expect(indoorsAt(q.x, q.z, y + .2)).toBe(true); expect(indoorsAt(q.x, q.z, y + 20)).toBe(false)
    }
    const g = plan.site.spots.find(s => s.id === 'guard'), { at } = reach(env, { from: [g.x - 6, g.y, g.z], area: [g.x - 12, g.z - 8, g.x + 12, g.z + 8] }); expect(at(g.x, g.z, g.y)).toBe(true); expect(indoorsAt(g.x, g.z, g.y)).toBe(true)
  }, 60000)
  test('one is indoors in them, and not beside them or on their roofs', () => {
    for (const h of Object.values(HOUSES)) { const y = lift(h.x, h.z); expect(indoorsAt(h.x, h.z, y + .2)).toBe(true); expect(indoorsAt(h.x, h.z, y + 30)).toBe(false); expect(indoorsAt(h.x + h.w, h.z, y)).toBe(false) }
  })
  test('the trail through the deep forest is clear from end to end, to the lean-to and its fire', () => {
    const [x, z] = TRAIL[0][0], { at } = reach(env, { from: [x, ground(x, z), z], area: [-214, 270, 14, 441] })
    for (const p of TRAIL) for (const [a, b] of p) expect([a, b, at(a, b, ground(a, b))]).toEqual([a, b, true])
    expect(at(LAAVU.x, LAAVU.z - 3, ground(LAAVU.x, LAAVU.z - 3))).toBe(true)
    for (const s of plan.site.spots.filter(q => inWild(q.x, q.z))) expect([s.id, at(s.x, s.z, s.y)]).toEqual([s.id, true])
  }, 60000)
  test('the lindens along the roads stand clear of the trucks', () => {
    const trees = plan.site.plants.filter(p => p.kind === 'linden')
    expect(trees.length).toBeGreaterThan(40)
    for (const t of createTrucks({ rnd: lcg(1) }).list) for (const [x, z] of t.route.p) for (const p of trees) if (Math.hypot(p.x - x, p.z - z) < 2.2) throw new Error(`a linden in the road at ${p.x},${p.z}`)
  })
})

describe('Eagle S', () => {
  test('lies at the jetty, and nothing on her can be stood on', () => {
    const [x, z] = fromHarbour(SHIP_AT.x, SHIP_AT.z)
    expect(plan.ship.chunks.get('ship').main.n).toBeGreaterThan(5000)
    for (let u = -100; u <= 100; u += 4) for (const w of [-12, -6, 0, 6, 12]) { const [px, pz] = fromHarbour(SHIP_AT.x + u, SHIP_AT.z + w); for (const y of [DECK, 0, 6, 12]) expect(env.floorAt(px, pz, y)).toBeLessThan(SEA) }
    expect(Math.hypot(x - X(1009), z - Z(1546))).toBeLessThan(80)
  })
  test('the jetty is walked out to, and its railings hold', () => {
    const [x, z] = fromHarbour(-30, 0), r = lcg(9)
    for (let i = 0; i < 16; i++) { const me = createClimber({ x, z, y: DECK, yaw: i * .39 }); for (let k = 0; k < 14; k++) { walk(me, { f: 1, run: true }, 1); me.yaw += (r() - .5) * 2 } expect(me.y).toBeGreaterThan(DECK - .1) }
  })
})

describe('the layout is the map\'s', () => {
  test('units, tanks and stacks stand where the map has them', () => {
    const { site } = plan, by = (x, z, r) => site.solids.some(o => o.ax === undefined && Math.hypot(o.x - x, o.z - z) < r)
    for (const u of UNITS) expect(by(X(u.x), Z(u.z), u.w * 2.4)).toBe(true)
    for (const t of TANKS) expect(by(X(t.x), Z(t.z), 1)).toBe(true)
    for (const [x, z] of [...STACKS, ...FLARES]) expect(by(X(x), Z(z), 4)).toBe(true)
    expect(mapX(X(800))).toBeCloseTo(800); expect(mapZ(Z(1500))).toBeCloseTo(1500)
  })
  test('there is forest on the hills, none on the asphalt, and the old corner is overgrown', () => {
    const trees = plan.site.plants.filter(p => /spruce|pine|birch/.test(p.kind))
    expect(trees.length).toBeGreaterThan(1500)
    expect(trees.filter(p => wooded(p.x, p.z)).length).toBeGreaterThan(1200)
    for (const p of trees) expect(p.x > PARK[0] && p.x < PARK[2] && p.z > PARK[1] && p.z < PARK[3]).toBe(false)
    const old = plan.site.plants.filter(p => inWild(p.x, p.z))
    for (const k of ['ivy', 'fern', 'grass', 'fireweed', 'birch', 'hang', 'spruce', 'pine', 'moss', 'berry', 'rock', 'log', 'stump', 'snag', 'reed']) expect(old.some(p => p.kind === k)).toBe(true)
    // (none of it is lit, but for a mast by the fence, a fire and somebody's lanterns)
    expect(plan.site.lamps.filter(l => !/red|warm|ember/.test(l.kind) && inWild(l.x, l.z)).length).toBeLessThan(12)
  })
  test('faces are wound the way their normals point', () => {
    for (const s of [plan.site, plan.harbour, plan.ship]) for (const c of s.chunks.values()) for (const k of ['main', 'fine', 'grate']) {
      const { pos: P, nrm: N, idx, m, n } = c[k]
      let bad = 0
      for (let i = 0; i < m; i += 3) { const [a, b, e] = [idx[i], idx[i + 1], idx[i + 2]], u = [0, 1, 2].map(q => P[b * 3 + q] - P[a * 3 + q]), v = [0, 1, 2].map(q => P[e * 3 + q] - P[a * 3 + q]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if ([a, b, e].reduce((t, w) => t + f[0] * N[w * 4] + f[1] * N[w * 4 + 1] + f[2] * N[w * 4 + 2], 0) < -1e-3) bad++ }
      expect(bad).toBe(0)
      for (let i = 0; i < n * 3; i += 97) expect(Number.isFinite(P[i])).toBe(true)
    }
  }, 60000)
})

describe('Näste\'s trucks', () => {
  // (a body of a tanker's: its middle, the way it points, half its length and its width, from above)
  const box = (x, z, h, along, half, wide = TRUCK.half) => ({ x: x + Math.cos(h) * along, z: z - Math.sin(h) * along, c: Math.cos(h), s: -Math.sin(h), half, wide })
  const apart = (p, q) => [[p.c, p.s], [-p.s, p.c], [q.c, q.s], [-q.s, q.c]].some(([x, z]) => {
    const reach = b => b.half * Math.abs(b.c * x + b.s * z) + b.wide * Math.abs(b.c * z - b.s * x)
    return Math.abs((p.x - q.x) * x + (p.z - q.z) * z) > reach(p) + reach(q)
  })
  const bodies = t => [box(t.x, t.z, t.h, 6, 3.4), box(t.tx, t.tz, t.th, 5, 7.2)]
  test('come and go for twenty minutes without a jam, waiting for the barrier', () => {
    const T = createTrucks({ rnd: lcg(77) }), trips = T.list.map(() => 0)
    let stuck = 0, early = 0
    for (let i = 0; i < 20 * 60 * 20; i++) {
      const was = T.list.map(t => t.out); T.update(1 / 20)
      T.list.forEach((t, k) => { if (t.out && !was[k]) trips[k]++; stuck = Math.max(stuck, t.stuck); if (!t.out) t.route.bars.forEach((s, b) => { if (s !== null && Math.abs(s - t.s - 9.4) < .4 && T.bars[b] < .5) early++ }) })
    }
    for (const n of trips) expect(n).toBeGreaterThan(1)
    expect(stuck).toBeLessThan(40)
    expect(early).toBe(0)
  }, 60000)
  test('load at the bays, rest in the park, and never drive through one another', () => {
    const T = createTrucks({ rnd: lcg(3) }), seen = new Set()
    let least = 99
    for (let i = 0; i < 12 * 60 * 20; i++) {
      T.update(1 / 20)
      const on = T.list.filter(t => !t.out)
      for (const t of on) if (t.loading) seen.add(t.bay ? 'bay' : 'lot')
      if (i % 10 === 0) for (const a of on) for (const b of on) if (a.id < b.id) least = Math.min(least, Math.hypot(a.x + Math.cos(a.h) * 6 - b.x - Math.cos(b.h) * 6, a.z - Math.sin(a.h) * 6 - b.z + Math.sin(b.h) * 6))
    }
    expect([...seen].sort()).toEqual(['bay', 'lot'])
    expect(least).toBeGreaterThan(2.4)
    expect(PARKED.length).toBeLessThan(LOTS.length)
  }, 60000)
  test('come to every place in the park and leave it clear of the tankers that stand there and of every post', () => {
    const still = [...PARK_LAMPS, ...PARK_SIGN.map(p => [p.x, p.z])].map(([x, z]) => ({ ...box(x, z, 0, 0, .2, .2), name: `post ${x} ${z}` }))
    for (const i of PARKED) { const l = LOTS[i], m = (l.z0 + l.z1) / 2; still.push({ ...box(l.x, m, -Math.PI / 2, 6, 3.4), name: `lot ${i}` }, { ...box(l.x, m, -Math.PI / 2, -3.4, 6), name: `lot ${i}` }) }
    const T = createTrucks({ rnd: lcg(5), count: 6 }), { lots } = T.routes, been = new Set(), met = new Set(), shared = new Set()
    for (let i = 0; i < 150 * 60 * 10; i++) {
      T.update(.1)
      const on = T.list.filter(t => !t.out).map(t => ({ t, lot: lots.indexOf(t.route) })).filter(q => q.lot >= 0)
      for (const { t, lot } of on) {
        if (t.loading) been.add(lot)
        for (const o of on) if (o.t !== t && (o.lot - lot) % (LOTS.length / 2) === 0) shared.add(`${lot} and ${o.lot}`)
        if (i % 3 || t.x < PARK[0] - 12 || t.z < 0) continue
        const parts = bodies(t)
        for (const q of still) if (parts.some(p => !apart(p, q))) met.add(`${lot} through ${q.name}`)
      }
    }
    expect([...met]).toEqual([]); expect([...shared]).toEqual([])
    expect(been.size).toBe(LOTS.length - PARKED.length)
  }, 60000)
  test('go one at a time where their ways meet, and none waits for long', () => {
    const met = new Set()
    let longest = 0, trips = 0
    for (const seed of [1, 2, 3, 4]) {
      const T = createTrucks({ rnd: lcg(seed) }), still = T.list.map(() => 0)
      for (let i = 0; i < 90 * 60 * 10; i++) {
        const was = T.list.map(t => t.out); T.update(.1)
        T.list.forEach((t, k) => { if (t.out && !was[k]) trips++; still[k] = t.out || t.loading || t.v > .05 ? 0 : still[k] + .1; longest = Math.max(longest, still[k]) })
        if (i % 3) continue
        const on = T.list.filter(t => !t.out)
        for (const a of on) for (const b of on) if (a.id < b.id && Math.hypot(a.x - b.x, a.z - b.z) < 34 && bodies(a).some(p => bodies(b).some(q => !apart(p, q)))) met.add(`${seed}: ${a.id} and ${b.id} by ${Math.round(a.x)}, ${Math.round(a.z)}`)
      }
    }
    expect([...met]).toEqual([])
    expect(longest).toBeLessThan(40); expect(trips).toBeGreaterThan(300)
  }, 60000)
  test('wait for no tanker that somebody stands before, where their ways meet', () => {
    const T = createTrucks({ rnd: lcg(1) }), R = T.routes, [a, b] = T.list
    for (const t of T.list) { t.out = true; t.wait = 1e9 }
    // (one on its way out of a bay, one on its way in across it, held up just before the place)
    const [m] = meetings(R.bays[5], R.lots[5])
    const put = (t, r, s) => { t.route = r; t.s = s; t.v = 0; t.dwell = -1; t.out = false; t.loading = false }
    put(a, R.bays[5], m.a - 30); put(b, R.lots[5], m.b - 14); b.dwell = 0
    const [x, z] = R.lots[5].p[Math.round((b.s + TRUCK.front + 3) * 2)]
    for (let i = 0; i < 400; i++) T.update(.1, { x, z, y: 0 })
    expect(b.s).toBeLessThan(m.b); expect(a.s).toBeGreaterThan(m.a1)
  })
  test('stop for somebody in their way, and nobody walks through them', () => {
    const T = createTrucks({ rnd: lcg(8) }), t = T.list[2], p = { x: 0, z: 0 }
    const [x, z] = t.route.p[Math.round((t.s + 26) * 2)], you = { x, z, y: 0 }
    for (let i = 0; i < 400; i++) T.update(1 / 20, you)
    expect(t.v).toBe(0)
    expect(T.push(you.x, you.z, 0, BODY.r, p)).toBe(false)
    expect(T.push(t.x + Math.cos(t.h) * 6, t.z - Math.sin(t.h) * 6, 0, BODY.r, p)).toBe(true)
    expect(T.push(t.x + Math.cos(t.h) * 6, t.z - Math.sin(t.h) * 6, 8, BODY.r, p)).toBe(false)
  })
})

describe('the light', () => {
  test('is brightest by a lamp, from the lamp, and ends where the lamp reaches no more', () => {
    const lamp = { x: 50, y: 10, z: 50, kind: 'sodium', k: 1 }, it = lightSteps([lamp], { x0: 0, x1: 120, y0: 0, y1: 30, z0: 0, z1: 120 }, [3, 3])
    let s = it.next(); while (!s.done) s = it.next()
    const { w, h, light, way } = s.value, cell = (x, y, z) => (Math.floor(z / 3) * h + Math.floor(y / 3)) * w + Math.floor(x / 3)
    const near = cell(50, 6, 50), off = cell(68, 6, 50)
    expect(light[near * 4]).toBeGreaterThan(light[off * 4] * 5)
    expect(light[off * 4]).toBeGreaterThan(light[off * 4 + 2]) // orange
    expect(way[off * 4]).toBeLessThan(80) // it comes from -x
    expect(light[cell(50 + Math.min(66, reachOf(lamp) + 6), 6, 50) * 4]).toBe(0)
  })
  test('no ball of light hangs free in the air: each lamp that shows is held by something', () => {
    const S = buildPlan({ story: true }), free = []
    for (const [name, s] of Object.entries(S)) {
      // the triangles by the 2 m cell they reach into, but for the lamps' own fittings
      const C = 2, id = (x, y, z) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512, cells = new Map(), tri = new THREE.Triangle(), p = new THREE.Vector3(), q = new THREE.Vector3()
      const shown = s.lamps.filter(l => !l.unseen && l.kind !== 'ember'), wanted = new Set()
      for (const l of shown) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) wanted.add(id(Math.floor(l.x / C) + i, Math.floor(l.y / C) + j, Math.floor(l.z / C) + k))
      for (const c of s.chunks.values()) for (const b of [c.main, c.fine, c.grate]) for (let i = 0; i < b.m; i += 3) {
        const v = [0, 1, 2].map(k => { const o = b.idx[i + k] * 3; return [b.pos[o], b.pos[o + 1], b.pos[o + 2]] })
        const lo = [0, 1, 2].map(a => Math.floor(Math.min(v[0][a], v[1][a], v[2][a]) / C)), hi = [0, 1, 2].map(a => Math.floor(Math.max(v[0][a], v[1][a], v[2][a]) / C))
        for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const key = id(x, y, z); if (wanted.has(key)) (cells.get(key) ?? cells.set(key, []).get(key)).push(v) }
      }
      for (const l of shown) {
        let near = 9
        p.set(l.x, l.y, l.z)
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const v of cells.get(id(Math.floor(l.x / C) + i, Math.floor(l.y / C) + j, Math.floor(l.z / C) + k)) ?? []) {
          if (v.every(w => Math.abs(w[0] - l.x) < .2 && Math.abs(w[2] - l.z) < .2 && w[1] > l.y && w[1] < l.y + .2)) continue // (its own fitting)
          tri.a.set(...v[0]); tri.b.set(...v[1]); tri.c.set(...v[2]); near = Math.min(near, tri.closestPointToPoint(p, q).distanceTo(p))
        }
        if (near > .45) free.push([name, l.kind, l.x.toFixed(1), l.y.toFixed(1), l.z.toFixed(1), near.toFixed(2)])
      }
    }
    expect(free).toEqual([])
  }, 60000)
  test('no lamp is white or green, but the green side light of Eagle S', () => {
    const S = buildPlan({ story: true })
    for (const [name, s] of Object.entries(S)) {
      const odd = s.lamps.filter(l => { const [r, g, b] = LAMPS[l.kind].c; return b > r * .6 || g > r })
      expect(odd.length).toBe(name === 'ship' ? 1 : 0)
    }
  })
  test('the flare\'s valves and what the cat lies on stand in the ground on every side', () => {
    const { site } = buildPlan({ story: true })
    for (const [things, chunk, w, d] of [[VALVES, 'valves', 2.6, 1.6], [HIDES, 'cat', 1.5, 1]]) for (const o of things) for (const e of [-1, 1]) for (const q of [-1, 1]) {
      const x = o.x + e * w / 2, z = o.z + q * d / 2, { pos, n } = site.chunks.get(chunk).main
      let low = Infinity
      for (let i = 0; i < n; i++) if (Math.abs(pos[i * 3] - x) < .01 && Math.abs(pos[i * 3 + 2] - z) < .01) low = Math.min(low, pos[i * 3 + 1])
      expect(low).toBeLessThan(ground(x, z) - .05)
    }
  })
  test('a sign with something to say leaves out whose refinery it is', () => {
    const texts = Object.values(buildPlan({ story: true })).flatMap(s => s.signs.map(q => q.text))
    expect(texts).toContain('LASTNING'); expect(texts.filter(t => /NÄSTE/.test(t) && t !== 'NÄSTE')).toEqual([])
  })
  test('no lamp post stands in a road, among the truck park\'s ways or in a tanker\'s', () => {
    const { bays, lots } = createTrucks({ rnd: lcg(1) }).routes, bad = []
    // (the tankers' ways, and half their width and a bit)
    for (const [x, z] of [...PARK_LAMPS, ...MASTS.map(([x, z]) => [X(x), Z(z)])]) {
      if (onRoad(x, z, .6)) bad.push(['road', x, z])
      if ([...bays, ...lots].some(r => r.p.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.4))) bad.push(['tankers', x, z])
    }
    expect(bad).toEqual([])
  })
  test('every lamp stands inside the site or on its jetty', () => {
    for (const l of plan.site.lamps) { expect(LAMPS[l.kind]).toBeTruthy(); expect(l.x).toBeGreaterThan(BOX.x0 - 30); expect(l.x).toBeLessThan(BOX.x1 + 120); expect(Number.isFinite(l.y)).toBe(true) }
    expect(plan.site.lamps.length).toBeGreaterThan(1200)
  })
})

describe('the land round the fence (assets/oil/land.js)', () => {
  // a map whose sea lies east of the site, with a pool by the fence and a creek in from the sea
  const at = (x, z, [x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1, POOL = [262, -96, 284, -80], CREEK = [190, 106, 300, 122]
  const land = () => createLand({ height: (mx, mz) => { const x = X(mx), z = Z(mz); return x > 300 || at(x, z, POOL) || at(x, z, CREEK) ? 0 : 6 }, G: { x0: -5000, z0: -5000, w: 10000, h: 10000 }, idx: [] })
  test('has no pits where the map has a pool or a creek', () => {
    const l = land()
    for (const [x0, z0, x1, z1] of [POOL, [190, 106, 280, 122]]) for (let x = x0; x <= x1; x += 4) for (let z = z0; z <= z1; z += 4) expect(l.y(x, z)).toBeGreaterThan(-3)
  })
  test('and the open sea is where it was', () => {
    const l = land()
    for (let z = -400; z < 400; z += 20) expect(l.y(330, z)).toBeLessThan(SEA)
  })
})
