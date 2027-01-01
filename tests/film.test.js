// The intro film's drive (cinematics/game-intro/film/route.js) on the real map: the 745 from Hindhår along Kungsvägen, right onto
// Tjusterbyvägen, right onto Storkärrsvägen and into the farm's drive, its speeds, gears and shots.
import '../scripts/lib/canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import { TJ_SIGN, streetPath, filmRoute, drive, gearbox, filmShots, routeAt, sNear, timeAt, wheelTracks, halfBumps, slipAt, slideAt, limiterAt, introShots, LEGS, SPEED, GEARS, RPM, BREAK_SHORT, HOLD, MAX_STEER } from '../cinematics/game-intro/film/route.js'
import { HOMESTEAD } from '../src/world/homestead.js'
import { limiterWaves } from '../cinematics/game-intro/film/diesel.js'
import { scrapeSamples } from '../cinematics/game-intro/film/scrape.js'
import { rng } from '../src/world/geo.js'
import video from '../cinematics/game-intro/film.js'
import { DRIVE_IN, MUSIC } from '../cinematics/game-intro/film/edit.js'
import { TITLE_CARDS, TITLE_ENDS, TITLE_TOTAL, titleFrame } from '../cinematics/game-intro/film/titles.js'
import { CURTAINS, LENGTH, POINTS, foldedLine } from '../cinematics/game-intro/film/aurora.js'
import { readFileSync } from 'node:fs'
import { ROOT } from '../scripts/lib/mainmap.js'
import { INTRO_RECT } from '../cinematics/game-intro/film/rect.js'
import { tuck, TRACK, RADIUS, HALF_TYRE, WING } from '../cinematics/game-intro/film/car745.js'
import { TYPES, nearestOn } from '../src/world/roadgraph.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)

describe('the film', () => {
  // (on the roads it was filmed on, its own map: the farm's drive there is a small gravel road on the main map now)
  const M = mainMap(), FILM = JSON.parse(readFileSync(ROOT + 'cinematics/game-intro/map/roads.json', 'utf8')), R = filmRoute(FILM), D = drive(R), G = gearbox(D), shots = filmShots(R, D)
  test('the route runs the legs in order, on the roads, and ends on the farm drive short of the lot', () => {
    expect(R).toBeTruthy()
    let last = -1
    for (const leg of LEGS) {
      const s = sNear(R, leg.to), p = routeAt(R, s)
      // (a junction is passed on the inside of its rounded corner)
      expect(Math.hypot(p.x - leg.to[0], p.z - leg.to[1])).toBeLessThan(12)
      expect(s).toBeGreaterThan(last)
      last = s
    }
    // (every point on a road: no shortcut across the fields, the corners only rounded)
    const roads = Object.values(FILM.segs)
    for (let s = 0; s <= R.len; s += 4) { const p = routeAt(R, s); expect(Math.min(...roads.map(q => nearestOn(q.pts, [p.x, p.z]).d - TYPES[q.type].w / 2))).toBeLessThan(2.5) }
    const end = routeAt(R, R.len), [x0, x1, z0] = HOMESTEAD.lot
    expect(end.z).toBeLessThan(z0)
    expect(end.x > x0 && end.x < x1).toBe(true)
  })
  test("a street's way runs on from piece to piece, never back over itself", () => {
    const p = streetPath(FILM, LEGS[0].street, LEGS[0].from, LEGS[0].to)
    for (let i = 1; i < p.length; i++) expect(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])).toBeLessThan(8)
    const len = p.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0)
    expect(len).toBeLessThan(Math.hypot(LEGS[0].to[0] - LEGS[0].from[0], LEGS[0].to[1] - LEGS[0].from[1]) * 1.4)
  })
  test('it sets off from rest and stops at the end, slower through the turns and on the gravel', () => {
    expect(D.v[0]).toBe(0); expect(D.v[D.v.length - 1]).toBeLessThan(.3)
    expect(Math.max(...D.v)).toBeLessThanOrEqual(SPEED.road + 1e-6)
    for (const leg of LEGS.slice(0, 2)) expect(D.at(timeAt(D, sNear(R, leg.to))).v).toBeLessThan(8)
    for (let i = 0; i < D.t.length; i++) if (routeAt(R, D.s[i]).gravel) expect(D.v[i]).toBeLessThanOrEqual(SPEED.gravel + 1e-6)
    // (the arc length only grows)
    for (let i = 1; i < D.s.length; i++) expect(D.s[i]).toBeGreaterThanOrEqual(D.s[i - 1])
  })
  test('the gearbox shifts up as it speeds up and down for the turns, the revs in range', () => {
    expect(G.shifts.some(s => s.to > s.from)).toBe(true)
    expect(G.shifts.some(s => s.to < s.from)).toBe(true)
    for (const s of G.shifts) { expect(Math.abs(s.to - s.from)).toBe(1); expect(s.to).toBeGreaterThanOrEqual(1); expect(s.to).toBeLessThanOrEqual(GEARS.length) }
    for (let t = 0; t < D.dur; t += .5) { const r = G.rpm(t); expect(r).toBeGreaterThan(RPM.idle * .6); expect(r).toBeLessThanOrEqual(RPM.top + 1) }
    // (the revs follow the engine, not the road: each upshift drops them, though the car keeps going faster)
    for (const sh of G.shifts.filter(s => s.to > s.from)) expect(G.rpm(sh.t - .05) - G.rpm(sh.t + RPM.shift + .05)).toBeGreaterThan(500)
    // (and it cruises in top gear well under the top revs)
    expect(G.rpm(D.t[D.v.indexOf(Math.max(...D.v))])).toBeLessThan(RPM.up + 100)
  })
  test("the turn onto Tjusterbyvägen: Tjusterby's small sign in the corner, the car between it and the camera, then the sign alone a while", () => {
    const S = shots.find(s => s.name === 'turn1'), [, x, z] = TJ_SIGN
    expect(S.sign).toBeTruthy()
    // (the sign in the grass, clear of both roads)
    expect(M.L.roadD(x, z)).toBeGreaterThan(1.6)
    // (the car passes between the camera and the sign: it crosses the line from one to the other)
    const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    let crosses = false
    for (let t = S.time[0]; t < S.time[0] + S.sign.gone; t += .1) {
      const p = routeAt(R, D.at(t).s), q = routeAt(R, D.at(t + .1).s)
      if (Math.sign(cross([S.cam[0], S.cam[2]], [x, z], [p.x, p.z])) !== Math.sign(cross([S.cam[0], S.cam[2]], [x, z], [q.x, q.z]))) crosses = true
    }
    expect(crosses).toBe(true)
    // (it stays on the sign a while once the car is gone, and the camera never moves: no zoom)
    expect(S.time[1] - S.time[0] - S.sign.gone).toBeGreaterThan(1.5)
    expect(S.sign.zoom).toBeUndefined()
    // (the camera itself on the verge, off the road)
    expect(M.L.roadD(S.cam[0], S.cam[2])).toBeGreaterThan(0)
  })
  test('the shots: in order through the drive, about a minute in all, the last holding on the car after the breakdown', () => {
    expect(shots.map(s => s.name)).toEqual(['hindhar', 'kungsvagen', 'turn1', 'turn2', 'farm'])
    // (the first holds still, looking back up the road the car comes along, and cuts away as the car reaches it)
    const H = shots[0], end = routeAt(R, D.at(H.time[1]).s), start = routeAt(R, D.at(H.time[0]).s)
    expect(H.look).toBeTruthy()
    expect(Math.hypot(H.look.x - H.cam[0], H.look.z - H.cam[2])).toBeLessThan(Math.hypot(start.x - H.cam[0], start.z - H.cam[2]))
    expect(Math.hypot(end.x - H.cam[0], end.z - H.cam[2])).toBeGreaterThan(2.5)
    expect(Math.hypot(end.x - H.cam[0], end.z - H.cam[2])).toBeLessThan(6)
    for (let i = 0; i < shots.length; i++) {
      const [a, b] = shots[i].time
      expect(b - a).toBeGreaterThan(4)
      if (i) expect(a).toBeGreaterThanOrEqual(shots[i - 1].time[1] - .5)
      expect(!!shots[i].cam !== !!shots[i].chase).toBe(true)
    }
    const total = shots.reduce((t, s) => t + s.time[1] - s.time[0], 0)
    expect(total).toBeGreaterThan(35); expect(total).toBeLessThan(75)
    const last = shots[shots.length - 1], tBreak = timeAt(D, R.len - BREAK_SHORT)
    expect(tBreak).toBeGreaterThan(last.time[0]); expect(last.time[1]).toBeCloseTo(D.dur + HOLD)
    // (each turn is in its shot)
    expect(timeAt(D, sNear(R, LEGS[0].to))).toBeGreaterThan(shots[2].time[0]); expect(timeAt(D, sNear(R, LEGS[0].to))).toBeLessThan(shots[2].time[1])
    expect(timeAt(D, sNear(R, LEGS[1].to))).toBeGreaterThan(shots[3].time[0]); expect(timeAt(D, sNear(R, LEGS[1].to))).toBeLessThan(shots[3].time[1])
    // (it fades in on the car already going)
    expect(D.at(shots[0].time[0]).v).toBeGreaterThan(8)
    // (the fixed cameras over open ground or a road, never under it)
    for (const s of shots) if (s.cam) expect(s.cam[1]).toBeGreaterThan(M.L.height(s.cam[0], s.cam[2]) + 1)
  })
  test('the sharp turn onto Tjusterbyvägen is cut through the middle of the junction, and the one onto Storkärrsvägen taken tight, by their via points', () => {
    const turn = LEGS[1].turn, J = LEGS[0].to
    // (and the turn onto Storkärrsvägen, tight round its inside corner: both through their via points)
    for (const v of [...turn.via, ...LEGS[2].turn.via]) {
      const p = routeAt(R, sNear(R, v))
      expect(Math.hypot(p.x - v[0], p.z - v[1])).toBeLessThan(.6)
    }
    // (nowhere near where the two roads' middle lines meet, and still the corner's whole turn)
    let closest = Infinity
    for (const p of R.pts) closest = Math.min(closest, Math.hypot(p.x - J[0], p.z - J[1]))
    expect(closest).toBeGreaterThan(5)
    const a = routeAt(R, sNear(R, R.cuts[0].from) - 5), b = routeAt(R, sNear(R, turn.via[1]) + 20)
    expect(a.hx * b.hx + a.hz * b.hz).toBeLessThan(-.2)
  })
  test("the wheels: the rear axle trails the front a wheelbase behind, cutting inside the corners, the steering within a car's lock", () => {
    const T = wheelTracks(R, 2.67)
    let inside = 0
    for (const w of T.at) {
      expect(Math.hypot(w.fx - w.rx, w.fz - w.rz)).toBeCloseTo(2.67, 2)
      expect(Math.abs(w.steer)).toBeLessThanOrEqual(MAX_STEER + 1e-9)
    }
    // (in the turn onto Storkärrsvägen, not slid, the rear axle is off the line, to the inside: the right, for a right turn)
    const s = sNear(R, LEGS[2].turn.via[2]), w = T.at[Math.round(s / T.ds)], p = routeAt(R, s - 2.67)
    inside = (w.rx - p.x) * -p.hz + (w.rz - p.z) * p.hx
    expect(inside).toBeGreaterThan(.2)
    // (turning right: the front wheels to the right of the car)
    expect(w.steer).toBeLessThan(-.2)
    // (on a straight, straight)
    const st = T.at[Math.round(100 / T.ds)]
    expect(Math.abs(st.steer)).toBeLessThan(.05)
  })
  test("half bumps: a surface's ripples at half their size, its slope kept", () => {
    const ds = .25, h = Array.from({ length: 200 }, (_, i) => i * .01 + (i % 8 < 4 ? .1 : -.1)), out = halfBumps(h, ds, 1)
    for (let i = 20; i < 180; i++) {
      const avg = h.slice(i - 4, i + 5).reduce((t, v) => t + v, 0) / 9
      expect(Math.abs(out[i] - avg)).toBeCloseTo(Math.abs(h[i] - avg) / 2, 6)
    }
    const flat = halfBumps([1, 1, 1, 1, 1], ds)
    expect(flat.every(v => v === 1)).toBe(true)
  })
  test('the scrape: a clunk at once, then grit for as long as it lasts, fading out', () => {
    const rate = 22050, { data } = scrapeSamples(rate, .5, rng(3)), n = data.length
    expect(n).toBe(Math.floor(rate * .5))
    let peak = 0
    for (const v of data) { expect(Number.isFinite(v)).toBe(true); peak = Math.max(peak, Math.abs(v)) }
    expect(peak).toBeCloseTo(.9, 5)
    const rms = (a, b) => Math.sqrt(data.slice(a, b).reduce((t, v) => t + v * v, 0) / (b - a))
    const head = rms(0, rate * .05), mid = rms(rate * .2, rate * .3), tail = rms(n - rate * .02, n)
    expect(head).toBeGreaterThan(mid)
    expect(mid).toBeGreaterThan(.05)
    expect(tail).toBeLessThan(mid / 2)
  })
  test("the opening is cut from the turn on the map: in before the slide, out on the sign alone, then the reel without gaps", () => {
    const I = introShots(R, D), len = I[0].time[1] - I[0].time[0]
    expect(I.map(s => s.name)).toEqual(['turn1'])
    // (DRIVE_IN is trimmed off its start, the music ends it: what is left lies within the shot)
    expect(video.shots.turn1).toEqual([0, MUSIC])
    expect(DRIVE_IN + MUSIC).toBeLessThanOrEqual(len)
    expect(timeAt(D, slideAt(R)) - I[0].time[0]).toBeGreaterThan(DRIVE_IN + .5)
    // (the car is gone when the sign is said to be alone, and a while before the cut)
    const gone = I[0].sign.gone - DRIVE_IN
    expect(video.beats.find(b => b[1] === 'The sign alone')[0]).toBeGreaterThan(gone)
    expect(MUSIC - gone).toBeGreaterThan(1)
    const { turn1, ...reel } = video.shots
    let end = turn1[1]
    for (const [start, stop] of Object.values(reel)) {
      expect(start).toBe(end)
      expect(stop).toBeGreaterThan(end)
      end = stop
    }
    expect(end).toBe(video.duration)
    // (it goes on into the game, so its last picture is not faded)
    expect(video.fade(video.duration)).toBe(1)
  })
  test('the northern lights: each curtain an even line, whole and in the sky before the camera all through the film', () => {
    const out = new Float32Array(POINTS * 4)
    for (const c of CURTAINS) for (const t of [0, 3, 6]) {
      foldedLine(c, t, out)
      let ahead = 0
      for (let i = 0; i < POINTS; i++) {
        const [x, z, nx, nz] = out.subarray(i * 4, i * 4 + 4)
        expect(Math.abs(Math.hypot(nx, nz) - 1)).toBeLessThan(1e-5)
        if (i) expect(Math.abs(Math.hypot(x - out[i * 4 - 4], z - out[i * 4 - 3]) - LENGTH / (POINTS - 1))).toBeLessThan(1e-4)
        if (z > .3 && Math.abs(x / z) < .58) ahead++
      }
      expect(ahead).toBeGreaterThan(POINTS / 4)
    }
    // (calm: no curtain jumps from one frame to the next)
    const next = new Float32Array(POINTS * 4)
    for (const c of CURTAINS) { foldedLine(c, 2, out); foldedLine(c, 2 + 1 / 60, next); expect(Math.max(...out.map((v, i) => Math.abs(v - next[i])))).toBeLessThan(.02) }
  })
  test('the sharp turn is slid: the tail out through it, the front wheels on opposite lock, a flick back, and straight again', () => {
    const T = wheelTracks(R, 2.67), c = R.cuts[0], at = s => T.at[Math.round(s / T.ds)], mid = at(c.s0 + (c.s1 - c.s0) * .7)
    // (a right turn: the nose to the right of the way it goes, the wheels turned left)
    expect(mid.slip).toBeGreaterThan(.4)
    expect(mid.steer).toBeGreaterThan(.3)
    const p = routeAt(R, mid.s)
    expect(Math.asin(p.hx * mid.hz - p.hz * mid.hx)).toBeCloseTo(mid.slip, 1)
    expect(Math.min(...T.at.map(w => w.slip))).toBeLessThan(-.04)
    for (const s of [c.s0 - 20, c.s1 + 40]) expect(slipAt(R, s).slip).toBe(0)
    // (no jerk: the car never turns more than a few degrees from one sample to the next)
    for (let i = 1; i < T.at.length; i++) expect(Math.abs(T.at[i].slip - T.at[i - 1].slip)).toBeLessThan(.05)
    // (faster than the other corners' grip would let it)
    expect(D.at(timeAt(D, c.s0 + 8)).v).toBeGreaterThan(5)
  })
  test("the film's own small map (cinematics/game-intro/map/, scripts/intromap.js) has the same drive as the main one, with room round it", () => {
    const N = JSON.parse(readFileSync(ROOT + 'cinematics/game-intro/map/roads.json', 'utf8')), I = filmRoute(N)
    expect(I).toBeTruthy()
    expect(Math.abs(I.len - R.len)).toBeLessThan(.1)
    // (bun scripts/intromap.js bakes it again when the main map has changed)
    for (let s = 0; s <= R.len; s += 10) {
      const a = routeAt(R, s), b = routeAt(I, s)
      expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(.15)
    }
    const { x0, z0, x1, z1 } = INTRO_RECT
    for (const p of R.pts) expect(Math.min(p.x - x0, x1 - p.x, p.z - z0, z1 - p.z)).toBeGreaterThan(150)
    // (every street's ends are there)
    for (const g of Object.values(N.segs)) { expect(N.nodes[g.a]).toBeTruthy(); expect(N.nodes[g.b]).toBeTruthy() }
  })
  test('the front wheels keep inside the wings however they are steered, and stand where they are when straight', () => {
    expect(tuck(0)).toBe(0)
    for (let a = -MAX_STEER; a <= MAX_STEER; a += .05) {
      const out = TRACK - tuck(a) + HALF_TYRE * Math.cos(a) + RADIUS * Math.abs(Math.sin(a))
      expect(out).toBeLessThanOrEqual(WING + 1e-9)
      expect(tuck(a)).toBeLessThan(.25)
    }
  })
  test('the slide is started where the clutch is kicked: nothing before it, then the tail coming round in one swing', () => {
    const kick = slideAt(R), t = timeAt(D, kick)
    expect(Math.abs(slipAt(R, D.at(t - .1).s).slip)).toBeLessThan(.03)
    expect(slipAt(R, D.at(t + .4).s).slip).toBeGreaterThan(.08)
    // (one smooth swing: the car's turning speeds up to one peak and slows down again, without a stop on the way)
    const T = wheelTracks(R, 2.67), yaw = t => { const w = T.at[Math.round(D.at(t).s / T.ds)]; return Math.atan2(w.hz, w.hx) }, rate = []
    for (let u = t + .1; u < t + 2.6; u += .1) rate.push(((yaw(u + .15) - yaw(u - .15) + 9.4248) % 6.2832 - 3.1416) / .3)
    const top = rate.indexOf(Math.max(...rate))
    expect(rate[top]).toBeLessThan(1.7)
    for (let i = 1; i < rate.length; i++) expect((rate[i] - rate[i - 1]) * (i <= top ? 1 : -1)).toBeGreaterThan(-.12)
  })
  test('out of the corner the tail stays out down the straight, the engine on its limiter, before it all settles', () => {
    const c = R.cuts[0], q = limiterAt(R), on = timeAt(D, q.to) - timeAt(D, q.at)
    expect(on).toBeGreaterThan(.6)
    expect(on).toBeLessThan(1.6)
    for (let s = q.at + 3; s < q.to; s++) expect(slipAt(R, s).slip).toBeGreaterThan(.2)
    // (straight there: the road hardly turns)
    const a = routeAt(R, q.at + 3), b = routeAt(R, q.to + 6)
    expect(a.hx * b.hx + a.hz * b.hz).toBeGreaterThan(.98)
    expect(slipAt(R, c.s1 + 34).slip).toBe(0)
    const { cut, sag } = limiterWaves(8000)
    for (const w of [cut, sag]) { expect(Math.max(...w)).toBeLessThanOrEqual(0); expect(Math.min(...w)).toBeGreaterThanOrEqual(-1) }
    // (eleven cuts in the second, and a pop as each ends)
    let cuts = 0
    for (let i = 1; i < cut.length; i++) if (cut[i] < -.4 && cut[i - 1] >= -.4) cuts++
    expect(cuts).toBe(11)
    const { pop } = limiterWaves(8000)
    expect(Math.max(...pop.map(Math.abs))).toBeGreaterThan(.5)
    expect(Math.max(...pop.map(Math.abs))).toBeLessThan(1.6)
  })
})

describe('trailer title sequence timing', () => {
  test('matches cinematics/trailer cards ("Gupi Games Presents" -> "Tjusterby Tycoon") and fades to black', () => {
    expect(TITLE_CARDS).toEqual(['Gupi Games Presents', 'Tjusterby Tycoon'])
    expect(TITLE_ENDS[0]).toBeCloseTo(3.625, 3)
    expect(TITLE_ENDS[1]).toBeCloseTo(8.7083, 3)

    // Starts at 0 opacity on black
    expect(titleFrame(0).text).toBe('Gupi Games Presents')
    expect(titleFrame(0).opacity).toBe(0)

    // Full opacity in middle of first card
    const mid1 = titleFrame(1.8)
    expect(mid1.text).toBe('Gupi Games Presents')
    expect(mid1.opacity).toBeCloseTo(1, 5)

    // Fades to 0 at boundary between cards
    expect(titleFrame(TITLE_ENDS[0] - .001).opacity).toBeLessThan(.01)
    expect(titleFrame(TITLE_ENDS[0] + .001).text).toBe('Tjusterby Tycoon')
    expect(titleFrame(TITLE_ENDS[0] + .001).opacity).toBeLessThan(.01)

    // Full opacity in middle of second card
    const mid2 = titleFrame(6.0)
    expect(mid2.text).toBe('Tjusterby Tycoon')
    expect(mid2.opacity).toBeCloseTo(1, 5)

    // Brief pure black hold after second card fades out
    const hold = titleFrame(TITLE_ENDS[1] + .2)
    expect(hold.active).toBe(true)
    expect(hold.opacity).toBe(0)
    expect(hold.text).toBe('')

    // Ends after TITLE_TOTAL
    expect(titleFrame(TITLE_TOTAL + .05).active).toBe(false)
  })
})
