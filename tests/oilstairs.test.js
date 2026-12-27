// The stairs inside the refinery's houses (oilstairs.js): steps as a real staircase has them, walked up from storey to storey, a
// railing along every flight and landing, and nothing of the rooms in their way.
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { CONTROL, HOUSES, lift } from '../src/world/oil/oilground.js'
import { buildPlan, ground } from '../src/world/oil/oilplan.js'
import { FLIGHT, RUN, WELL } from '../src/world/oil/oilstairs.js'
import { createClimber, createEnv, stepClimber } from '../src/world/oil/oilwalk.js'

const at = (h, z, w, floors, off, name) => ({ name, x: h.x + off, z: h.z + z, w, y: lift(h.x, h.z) + .15, floors }), side = h => -h.w / 2 + .5
const STAIRS = [at(HOUSES.office, -10, 3.4, 4, side(HOUSES.office), 'office'), at(HOUSES.canteen, -8.4, 3.4, 2, side(HOUSES.canteen), 'canteen'), at(HOUSES.lab, -8, 3.4, 2, side(HOUSES.lab), 'lab'), at(CONTROL, -10, 3.6, 3, -13.9, 'control')]
const AULA = { x: HOUSES.hall.x - 15, z: HOUSES.hall.z - 7, y: lift(HOUSES.hall.x, HOUSES.hall.z) + .15 }
const NORTH = 0, EAST = -Math.PI / 2, SOUTH = Math.PI, WEST = Math.PI / 2, DT = 1 / 30, H = 4.6
let plan, env
beforeAll(() => { plan = buildPlan(); env = createEnv(plan.site, ground) })
afterAll(() => { plan = env = null })
const go = (me, yaw, there) => { me.yaw = yaw; for (let t = 0; t < 8 && !there(); t += DT) stepClimber(me, { f: 1 }, DT, env); expect(there()).toBe(true) }
const held = (x, z, y, yaw) => { const me = createClimber({ x, z, y, yaw }); for (let t = 0; t < 2; t += DT) stepClimber(me, { f: 1, run: true }, DT, env); expect(Math.abs(me.y - y)).toBeLessThan(.3); expect(Math.hypot(me.x - x, me.z - z)).toBeLessThan(2) }

test('a step is as high and deep as one builds them', () => {
  const rise = H / 2 / FLIGHT.n
  expect(rise).toBeGreaterThan(.15); expect(rise).toBeLessThan(.18); expect(FLIGHT.going).toBeGreaterThanOrEqual(.28); expect(2 * rise + FLIGHT.going).toBeCloseTo(.63, 1)
})
test('every staircase is walked from the ground floor to the top one', () => {
  for (const s of STAIRS) {
    const me = createClimber({ x: s.x + .8, z: s.z + WELL + .6, y: s.y, yaw: 0 })
    for (let k = 1; k < s.floors; k++) {
      go(me, NORTH, () => me.z < s.z + 1); expect(me.y).toBeCloseTo(s.y + (k - .5) * H, 1)
      go(me, EAST, () => me.x > s.x + s.w - .9); go(me, SOUTH, () => me.z > s.z + WELL + .5); expect(me.y).toBeCloseTo(s.y + k * H, 1); go(me, WEST, () => me.x < s.x + .8)
    }
  }
  const me = createClimber({ x: AULA.x, z: AULA.z + 2 * RUN + FLIGHT.landing + .5, y: AULA.y, yaw: 0 }); go(me, NORTH, () => me.z < AULA.z - .6); expect(me.y).toBeCloseTo(AULA.y + H, 1)
})
test('nobody walks off the side of a flight or a landing', () => {
  for (const s of STAIRS) for (let k = 0; k < s.floors - 1; k++) {
    const y = s.y + k * H, mid = s.z + FLIGHT.landing + RUN / 2, a = s.x + .8, b = s.x + s.w - .8
    for (const yaw of [EAST, WEST]) { held(a, mid, y + H / 4, yaw); held(b, mid, y + H * 3 / 4, yaw) }
    for (const [x, yaw] of [[a, WEST], [a, NORTH], [b, NORTH], [b, EAST]]) held(x, s.z + .8, y + H / 2, yaw)
  }
  for (const yaw of [EAST, WEST]) for (const [z, y] of [[-RUN / 2, H * 3 / 4], [-RUN - 1, H / 2], [-RUN * 1.5 - 2, H / 4]]) held(AULA.x, AULA.z - z, AULA.y + y, yaw)
})
test('there is a railing on both sides of every flight', () => {
  const railed = (x, z, y) => plan.site.rails.some(r => { const t = (z - r.az) / (r.bz - r.az); return Math.abs(r.ax - x) < .1 && Math.abs(r.ax - r.bx) < .01 && t > 0 && t < 1 && Math.abs(r.a + (r.b - r.a) * t - y) < .05 })
  for (const s of STAIRS) for (let k = 0; k < s.floors - 1; k++) { const w = (s.w - .3) / 2, z = s.z + FLIGHT.landing + RUN / 2; for (const [x, y] of [[s.x, 1], [s.x + w, 1], [s.x + w + .3, 3], [s.x + s.w, 3]]) expect(railed(x, z, s.y + (k + y / 4) * H)).toBe(true) }
})
test('nothing of the rooms stands or hangs in a staircase', () => {
  for (const s of STAIRS) for (const [name, c] of plan.site.chunks) if (name !== s.name) for (const k of ['main', 'fine', 'grate']) {
    const { pos, n } = c[k]; let inIt = 0
    for (let i = 0; i < n * 3; i += 3) if (pos[i] > s.x && pos[i] < s.x + s.w && pos[i + 2] > s.z && pos[i + 2] < s.z + WELL && pos[i + 1] > s.y + .05 && pos[i + 1] < s.y + (s.floors - 1) * H + 1.1) inIt++
    expect([s.name, name, inIt]).toEqual([s.name, name, 0])
  }
})
