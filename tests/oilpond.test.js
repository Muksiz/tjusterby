// The pond of oil in the refinery's old corner (src/world/oil/oilground.js pondBed): one jumps or walks into it, wades and
// gets out again on every side; nothing on wheels gets in, and no way shown to the player leads through it
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { waySteps } from '../src/world/footway.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { createRides } from '../src/world/oil/oildrive.js'
import { OIL, POND, oilDeep, pondTop } from '../src/world/oil/oilground.js'
import { buildPlan, indoorsAt } from '../src/world/oil/oilplan.js'
import { BODY, createClimber, createEnv, stepClimber } from '../src/world/oil/oilwalk.js'
import { oilWalk } from '../src/world/oil/oilway.js'

const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround), DT = 1 / 60
const deep = me => oilDeep(me.x, me.z, me.y + me.legs.h)
function walk(me, input, secs, until = () => false) { let t = 0, least = Infinity; for (; t < secs && !until(); t += DT) { stepClimber(me, input, DT, env); least = Math.min(least, me.y + BODY.eye + me.lift + (me.smooth ?? 0)) } return { t, least } }
const middle = () => { const y = cultGround(POND.x, POND.z); return createClimber({ x: POND.x, z: POND.z, y }) }

describe('the pond of oil', () => {
  test('jumped into from the rim, down to the bed and no farther', () => {
    const top = pondTop(), me = createClimber({ x: POND.x, z: POND.z + POND.d / 2, y: top + .02, yaw: 0 })
    walk(me, { f: 1, jump: true }, .05); walk(me, { f: 1 }, 5, () => me.z < POND.z + 2)
    expect(me.z).toBeLessThan(POND.z + 2.1); walk(me, {}, 1)
    expect(me.legs.up).toBe(false); expect(deep(me)).toBeGreaterThan(.6); expect(me.y).toBeCloseTo(cultGround(me.x, me.z), 1)
  })
  test('the eyes stay over the oil, crouching and landing from a jump too', () => {
    const over = pondTop() - OIL
    for (const input of [{ crouch: true }, { jump: true }, { jump: true, crouch: true, f: 1 }]) expect(walk(middle(), input, 3).least).toBeGreaterThan(over + .05)
  })
  test('walked out of on every side, without a jump', () => {
    for (let k = 0; k < 16; k++) {
      const me = middle(); me.yaw = k / 16 * Math.PI * 2
      walk(me, { f: 1 }, 20, () => !oilDeep(me.x, me.z, -99)); expect([k, oilDeep(me.x, me.z, -99)]).toEqual([k, 0])
    }
  })
  test('wading is slow, and the pace is back on dry land', () => {
    const pace = me => { const { x, z } = me; walk(me, { f: 1 }, .5); return Math.hypot(me.x - x, me.z - z) / .5 }
    expect(pace(middle())).toBeLessThan(BODY.speed * .5)
    expect(pace(createClimber({ x: -156, z: 230, y: cultGround(-156, 230) }))).toBeGreaterThan(BODY.speed * .9)
  })
  test('no bicycle or van gets into it', () => {
    for (const kind of ['bike', 'van']) for (const [dx, dz, h] of [[0, 1, Math.PI / 2], [0, -1, -Math.PI / 2], [1, 0, Math.PI], [-1, 0, 0]]) {
      const rides = createRides({ env, indoors: indoorsAt }), q = rides.list.find(r => r.kind === kind)
      q.home = { x: POND.x + dx * (POND.w / 2 + 4), z: POND.z + dz * (POND.d / 2 + 4), h }; rides.park(q); rides.enter(q)
      for (let t = 0; t < 4; t += DT) { rides.drive({ f: 1, s: 0 }, DT); expect(oilDeep(q.x, q.z, -99)).toBe(0) }
    }
  })
  test('the footsteps go round it, but lead out of it', () => {
    const way = (from, to) => { const s = waySteps(oilWalk(env), { ...from, y: cultGround(from.x, from.z) }, [{ ...to, y: null, r: 1 }]); let r; do r = s.next(); while (!r.done); return r.value }
    const south = { x: POND.x, z: POND.z + POND.d / 2 + 2.5 }, north = { x: POND.x, z: POND.z - POND.d / 2 - 2.5 }
    const round = way(south, north); expect(round.there).toBe(true); expect(round.points.some(p => p.wet)).toBe(false)
    expect(way({ x: POND.x, z: POND.z }, north).there).toBe(true)
  })
})
