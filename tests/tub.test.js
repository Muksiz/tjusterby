// The shortcut down from the flare's tower (src/world/oil/oiltub.js, src/story/side.js createTub): that the drum gets down,
// what the valves take, and that nothing stands where it swings
import '../scripts/lib/canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import { buildPlan, lift } from '../src/world/oil/oilplan.js'
import { onRoad, storyGround } from '../src/world/oil/oilground.js'
import { TRUCK, createTrucks } from '../src/world/oil/oiltrucks.js'
import { rng } from '../src/world/geo.js'
import { BUMPS, HEAP, HEAP_LAMP, TUB, TUB_START, rideCurve } from '../src/world/oil/oiltub.js'
import { createTub, freshSide, restoreSide, sideOf } from '../src/story/side.js'

const c = rideCurve(), DT = 1 / 60
// a ride from top to bottom: lean(S) is the player's hands; seen(S) is called every step
function ride({ lean = () => 0, dt = DT, seen = () => {} } = {}) {
  const said = [], S = createTub((what, a, b) => said.push([what, a, b])); S.start(); let t = 0
  while (S.on && t < 200) { t += dt; S.step(dt, lean(S)); seen(S) }
  return { S, said, n: what => said.filter(q => q[0] === what).length }
}
// somebody who looks a second ahead: past a single valve on the nearer side, between two
const careful = S => {
  const next = BUMPS.filter(b => b.s > S.s - .5 && b.s - S.s < Math.max(5, S.v * 1.25)), two = next.filter(b => b.s === next[0].s); if (!two.length) return 0
  const a = two[0].a, want = two.length > 1 ? (a + two[1].a) / 2 : Math.abs(a - .44 - S.a) < Math.abs(a + .44 - S.a) ? a - .44 : a + .44, e = want - S.a - S.w * .3
  return Math.abs(e) > .05 ? Math.sign(e) : 0
}

describe('the ride', () => {
  test('down in any case, and off the end into the heap', () => {
    for (const lean of [() => 0, () => 1, () => -1, S => Math.sin(S.t * 3), careful]) {
      const { S, n } = ride({ lean }); expect(S.on).toBe(false); expect(n('framme')).toBe(1); expect(n('slut')).toBe(1); expect(S.t).toBeLessThan(90)
      expect(Math.hypot(S.air.x - HEAP.x, S.air.z - HEAP.z)).toBeLessThan(HEAP.r)
    }
  })
  test('no way down without a knock by doing nothing or by holding one side; by looking ahead there is', () => {
    for (const lean of [() => 0, () => 1, () => -1, () => .5, () => -.5]) expect(ride({ lean }).S.hits).toBeGreaterThan(3)
    const { S } = ride({ lean: careful }); expect(S.hits).toBe(0); expect(S.t).toBeLessThan(35); expect(S.t).toBeGreaterThan(18)
  })
  test('each valve is either hit or passed, once', () => {
    for (const lean of [() => 0, careful]) { const { S, n } = ride({ lean }); expect(n('small')).toBe(S.hits); expect(n('small') + n('forbi')).toBeGreaterThanOrEqual(new Set(BUMPS.map(b => b.s)).size); expect(n('small') + n('forbi')).toBeLessThanOrEqual(BUMPS.length) }
  })
  test('the rider\'s eyes never go through a wheel, hit or not', () => {
    let was = TUB_START, least = 9; const seen = S => { for (const b of BUMPS) if (was - TUB.back < b.s - .5 && S.s - TUB.back >= b.s - .5) least = Math.min(least, Math.hypot(Math.sin(S.a) * TUB.eye - Math.sin(b.a) * TUB.wheel, Math.cos(S.a) * TUB.eye - Math.cos(b.a) * TUB.wheel)); was = S.s }
    for (const lean of [() => 0, () => 1, () => -1, () => .5, () => -.5, S => Math.sin(S.t * 2), careful]) { was = TUB_START; ride({ lean, seen }) }
    expect(least).toBeGreaterThan(.3)
  })
  test('faster all the way by itself, and slower only for a valve or in the end', () => {
    let was = 0, hits = 0; const lost = [], seen = S => { if (S.air || !S.on) return; if (S.v < was) lost.push([S.hits > hits, S.v / was]); was = S.v; hits = S.hits }
    const clean = ride({ lean: careful, seen }); expect(lost).toEqual([]); expect(was).toBeGreaterThan(22)
    was = 0; const knocked = ride({ seen }); expect(lost.length).toBe(knocked.S.hits); expect(lost.every(([hit, k]) => hit && k > .5 && k < .8)).toBe(true); expect(knocked.S.t).toBeGreaterThan(clean.S.t + 8)
  })
  test('about the same at any frame rate', () => { const t = [1 / 30, 1 / 60, 1 / 144].map(dt => ride({ dt }).S.t); expect(Math.max(...t) - Math.min(...t)).toBeLessThan(4) })
  test('the empty drum goes up again, and not while somebody sits in it', () => {
    const S = createTub(() => {}); expect(S.home).toBe(true); S.start(); S.step(1, 0); const s = S.s; expect(S.back(1)).toBe(false); expect(S.s).toBe(s)
    while (S.on) S.step(.1, 0); let t = 0; while (!S.back(.1) && t < 90) t += .1; expect(t).toBeGreaterThan(5); expect(t).toBeLessThan(40); expect(S.s).toBe(TUB_START)
  })
  test('a best time on the old pipe is not compared with, but its tick is kept', () => {
    const K = restoreSide({ slide: 28, clean: true }); expect(K.ride).toBe(0); const q = sideOf(K).find(a => a.id === 'genvagen'); expect(q.done).toBe(true); expect(q.text).not.toContain('Bästa tid')
    expect(sideOf(freshSide()).find(a => a.id === 'genvagen').met).toBe(false); expect(sideOf(restoreSide({ ride: 61 })).find(a => a.id === 'genvagen').text).toContain('1:01,0')
  })
})

// how wide and how high each kind of tree is at size 1 (assets/oil/plants.js)
const TREES = { spruce: [3.2, 14.5], pine: [2.7, 15], birch: [3.2, 12.8], linden: [3.6, 10], snag: [1.2, 8.5] }
describe('the way', () => {
  storyGround(true); afterAll(() => storyGround(false))
  const { site } = buildPlan({ story: true }), o = {}
  test('no jumps in it, and always downhill', () => { const a = {}, b = {}; for (let s = 0; s < c.l - 1; s += 1) { c.at(s, a); c.at(s + 1, b); expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeLessThan(1.1); expect(b.y).toBeLessThan(a.y) } })
  // (the drum, swung as far as it goes to either side: its corners and its middle)
  test('nothing stands where the drum swings, but the gallery it hangs by', () => {
    // (a tree's trunk is solid far higher than it reaches: trees are the next test's)
    const met = new Set(), trunks = new Set(site.plants.filter(p => TREES[p.kind]).map(p => `${p.x} ${p.z}`))
    for (let s = 8; s < c.l - 1; s += .8) {
      c.at(s, o); const h = Math.hypot(o.tx, o.tz), rx = -o.tz / h, rz = o.tx / h, by = site.solids.filter(q => !q.slick && !trunks.has(`${q.x} ${q.z}`) && (q.ax === undefined ? Math.abs(q.x - o.x) < (q.r ?? q.hw) + 4 && Math.abs(q.z - o.z) < (q.r ?? q.hd) + 4 : Math.hypot((q.ax + q.bx) / 2 - o.x, (q.az + q.bz) / 2 - o.z) < 8) && q.y1 > o.y - 3)
      for (const a of [-1.1, -.55, 0, .55, 1.1]) for (const [d, e] of [[TUB.rim, -TUB.half], [TUB.rim, TUB.half], [TUB.floor, 0], [TUB.eye, 0]]) {
        const u = Math.sin(a) * d + Math.cos(a) * e, y = o.y - Math.cos(a) * d + Math.sin(a) * e, x = o.x + rx * u, z = o.z + rz * u
        for (const q of by) { if (y > q.y1 || y < q.y0) continue; const hit = q.ax !== undefined ? false : q.r ? Math.hypot(q.x - x, q.z - z) < q.r + .1 : Math.abs(q.x - x) < q.hw + .1 && Math.abs(q.z - z) < q.hd + .1; if (hit) met.add(`${Math.round(s)} m: ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`) }
      }
    }
    // (the heap is where one is going)
    expect([...met].filter(m => !m.endsWith(`${HEAP.x.toFixed(1)}, ${HEAP.z.toFixed(1)}`))).toEqual([])
  })
  test('no tree reaches in where the drum swings', () => {
    const met = [], trees = site.plants.filter(p => TREES[p.kind]); expect(trees.length).toBeGreaterThan(500)
    for (let s = 0; s < c.l; s += 1) { c.at(s, o); const low = o.y - TUB.floor - .3; for (const p of trees) if (p.y + TREES[p.kind][1] * p.s > low && Math.hypot(p.x - o.x, p.z - o.z) < TREES[p.kind][0] * p.s + TUB.floor * .9 + .4) met.push(`${s} m: ${p.kind}`) }
    expect(met).toEqual([])
  })
  test('its posts are out of the tankers\' way, and none stands in a road, nor the heap\'s lamp', () => {
    const T = createTrucks({ rnd: rng(3) }).routes, met = [], posts = []
    for (let s = 0; s < c.l; s += .25) { c.at(s, o); const h = Math.hypot(o.tx, o.tz), x = o.x + o.tz / h * TUB.post, z = o.z - o.tx / h * TUB.post; const q = site.solids.find(q => q.r === .2 && Math.hypot(q.x - x, q.z - z) < .15 && Math.abs(q.y1 - o.y - 1.2) < .4); if (q && !posts.includes(q)) posts.push(q) }
    expect(posts.length).toBeGreaterThan(12)
    for (const r of [...T.bays, ...T.lots]) for (const [x, z] of r.p) for (const q of posts) if (Math.hypot(q.x - x, q.z - z) < TRUCK.half + .5) met.push(`${q.x.toFixed(1)}, ${q.z.toFixed(1)}`)
    for (const q of [...posts, HEAP_LAMP]) if (onRoad(q.x, q.z, .3)) met.push(`road: ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`)
    expect([...new Set(met)]).toEqual([]); for (const q of posts) expect(q.y0 - lift(q.x, q.z)).toBeLessThan(6)
  })
})
