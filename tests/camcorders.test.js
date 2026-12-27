// The first mission's films at their camcorders (src/story/camcorders.js, src/world/oil/oilcams.js): in any order, by night and by
// day, and nothing to press where a film is missing; and that the player gets up to each of them as the refinery is built
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { GONE, SOON, createCamcorders } from '../src/story/camcorders.js'
import { PATIENCE, REELS } from '../src/story/side.js'
import { waySteps } from '../src/world/footway.js'
import { BY_OWNER, GATE_HOUSE, OWNER } from '../src/world/oil/oilbensa.js'
import { CAM, cams } from '../src/world/oil/oilcams.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { lift } from '../src/world/oil/oilground.js'
import { buildPlan, indoorsAt, whereAt } from '../src/world/oil/oilplan.js'
import { STORE, inStore } from '../src/world/oil/oilstory.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { oilWalk } from '../src/world/oil/oilway.js'

const { hypot, abs } = Math, soon = () => new Promise(r => setTimeout(r, 0))
const at = film => { const c = cams().find(c => c.film === film); return { x: c.x + .8, y: 0, z: c.z } }, far = { x: -999, y: 0, z: -999 }
function rig(states = {}) {
  const log = []; let end = null
  const C = createCamcorders({ state(n) { if (log.at(-1) !== `? ${n}`) log.push(`? ${n}`); return states[n] ?? 'finns' }, play: n => { log.push(n); return new Promise((yes, no) => { end = { yes, no } }) }, drop() { log.push('slapp') } })
  return { C, log, states, go(me, secs = .1, free = true) { for (let t = 0; t < secs - 1e-6; t += .05) C.step(.05, me, free) }, over: async how => { end[how](new Error('mitt i')); await soon() }, get shown() { return log.filter(l => REELS[l]) } }
}

describe('the camcorders', () => {
  test('one for each film but the one that plays by itself', () => { expect(cams().map(c => c.film).sort()).toEqual(Object.keys(REELS).filter(n => n !== 'under').sort()) })
  test('E shows the film of the one by the player, in any order and again, however it ends; and nothing shows by itself', async () => {
    const r = rig()
    for (const [film, how] of [['tidsresan', 'yes'], ['bensa', 'no'], ['sakerhet', 'yes'], ['raffinering', 'yes'], ['enskeri', 'no'], ['enskeri', 'yes']]) {
      const n = r.shown.length; r.go(at(film), 30); await soon(); expect([film, r.C.off(film), r.C.busy, r.shown.length]).toEqual([film, false, false, n])
      expect(r.C.watch(film)).toBe(true); r.go(at(film)); await soon(); expect([r.C.busy, r.shown.at(-1), r.C.off(film), r.C.watch(film)]).toEqual([true, film, true, false]); await r.over(how); expect(r.C.busy).toBe(false)
    }
    expect(r.shown.length).toBe(6)
  })
  test('a missing film is asked for by nothing, and one that never comes is given up', async () => {
    const r = rig({ bensa: 'saknas', enskeri: 'hamtas' }); r.go(at('bensa')); expect([r.C.off('bensa'), r.C.watch('bensa')]).toEqual([true, false])
    r.go(at('enskeri')); expect(r.C.watch('enskeri')).toBe(true); r.go(at('enskeri'), PATIENCE - .5); expect(r.C.busy).toBe(true); r.go(at('enskeri'), 1); expect(r.C.busy).toBe(false); await soon(); expect(r.shown).toEqual([])
    expect(createCamcorders(null).off('bensa')).toBe(true)
  })
  test('each is fetched as one comes near and let go of far off, and leaves the player to the last film', () => {
    const r = rig(), c = cams()[0], away = d => ({ x: c.x - d, y: 0, z: c.z }); r.go(far); expect(r.log).toEqual([]); r.go(away(SOON - 1)); expect(r.log).toEqual([`? ${c.film}`]); r.go(away(GONE + 1), 2); expect(r.log.at(-1)).toBe('slapp'); expect(r.log.length).toBe(2)
    r.go(away(1), .1, false); expect(r.log.length).toBe(2); expect(r.C.off(c.film)).toBe(true)
  })
})

describe('as the refinery is built', () => {
  const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround), walk = oilWalk(env), o = {}
  const find = (from, goal) => { const it = waySteps(walk, from, [goal]); let s; do s = it.next(); while (!s.done); return s.value }
  // (as high as the plan has them: with the ground's lift for those that stand on it)
  const spots = site.spots.filter(s => s.id === 'film')
  test('each stands on a floor, blocks it and is walked up to from the one before it', () => {
    let from = { x: GATE_HOUSE.x + 12, z: GATE_HOUSE.z, y: cultGround(GATE_HOUSE.x + 12, GATE_HOUSE.z) }
    for (const { film, x, z, q } of cams()) {
      const s = spots.find(q => q.film === film); expect([film, hypot(s.x - x, s.z - z) < .01]).toEqual([film, true]); expect([film, abs(env.floorAt(x + (q === 1 ? .6 : -.6), z, s.y + .3) - s.y) < .2]).toEqual([film, true])
      env.push(x + (q === 1 ? .1 : -.1), z, s.y, o, .26); expect([film, hypot(o.x - x, o.z - z) > .2]).toEqual([film, true])
      const w = find(from, { x, z, y: s.y, r: s.r - .3 }), e = w.points.at(-1); expect([film, w.there]).toEqual([film, true]); expect(hypot(e.x - x, e.z - z)).toBeLessThan(s.r); from = e
    }
  }, 60000)
  test('each is where its film belongs: Bensa\'s in the gate\'s house, with its guard', () => {
    const where = n => { const s = spots.find(q => q.film === n); return whereAt(s.x, s.z, s.y) }, e = spots.find(q => q.film === 'enskeri')
    expect(where('tidsresan')).toBe('Gamla kontoret'); expect(inStore(e.x, e.z, e.y)).toBe(true); expect(abs(e.z - STORE.door.z) - CAM.r).toBeGreaterThan(STORE.door.w / 2)
    const b = spots.find(q => q.film === 'bensa'); expect(where('bensa')).toBe(whereAt(OWNER.x, OWNER.z, OWNER.y)); expect([b, OWNER].map(p => indoorsAt(p.x, p.z, p.y))).toEqual([true, true])
    expect(find({ x: GATE_HOUSE.x + 12, z: GATE_HOUSE.z, y: lift(GATE_HOUSE.x + 12, GATE_HOUSE.z) }, { ...BY_OWNER, y: null, r: .4 }).there).toBe(true)
  })
})
