// Jumping in the data center (src/world/datacenter/dcwalk.js): what a jump takes, what a crouch-jump takes, over the
// railings down the shaft and back up, never over a maze's walls or out of a room, and nobody stuck between things
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { createKit } from '../src/world/datacenter/dckit.js'
import { ROOMS } from '../src/world/datacenter/dcrooms.js'
import { planNow } from '../src/world/datacenter/dcplan.js'
import { round } from '../src/assets/datacenter/things.js'
import { createGround, createWalker, feet, stepWalk } from '../src/world/datacenter/dcwalk.js'
import { rng } from '../src/world/geo.js'

const DT = 1 / 60
// one jump in a direction (tuck: a crouch-jump) from where somebody stands, down on their feet again
function leap(plan, G, at, yaw, { jump = true, tuck = true, run = true, secs = 8, dt = DT, f = 1, hold = Infinity } = {}) {
  const me = createWalker({ ...at, yaw }); let top = 0, fell = 0
  for (let t = 0; t < secs; t += dt) {
    stepWalk(plan, G, me, { f: t < hold ? f : 0, s: 0, run, jump: jump && t < .05, crouch: tuck && t > .08 && (me.legs.up || t < .2) }, dt)
    top = Math.max(top, feet(me) - at.y); fell = Math.max(fell, me.landed)
    if (t > .3 && !me.legs.up && (jump || t > 1)) break
  }
  // (and at rest)
  for (let t = 0; t < .4; t += dt) stepWalk(plan, G, me, { f: 0, s: 0 }, dt)
  return { me, top, fell }
}
// a hall of its own with what fn puts in it, h high
function place(fn, h = 20) {
  const K = createKit(); K.room('t', { box: [-30, 30, -30, 30], y: 0, h }); K.floor(-30, 30, -30, 30, 0); fn(K)
  const plan = { rooms: K.rooms, links: {} }; return [plan, createGround(plan)]
}
const at = (x, y, z) => ({ room: 't', x, y, z })

describe('what a jump takes', () => {
  test('a table with a jump, what is chest high only with a crouch-jump, a rack with neither', () => {
    for (const [h, plain, tucked] of [[.47, true, true], [.74, true, true], [.9, true, true], [1.15, false, true], [1.45, false, true], [2.2, false, false]]) {
      const [p, G] = place(K => K.wall(-2, 2, -4, -1.2, 0, h))
      expect([h, leap(p, G, at(0, 0, 0), 0, { jump: false, run: false }).me.y]).toEqual([h, 0])
      for (const [tuck, up] of [[false, plain], [true, tucked]]) for (const dt of [1 / 30, 1 / 60, 1 / 144]) expect([h, tuck, dt, leap(p, G, at(0, 0, 0), 0, { tuck, run: false, dt }).me.y]).toEqual([h, tuck, dt, up ? h : 0])
    }
  })
  test('a low railing: over it with a crouch-jump only', () => {
    const [p, G] = place(K => K.wall(-9, 9, -1.3, -1.15, 0, 1.6, false, { top: 1.08 }))
    for (const [o, over] of [[{ jump: false }, false], [{ tuck: false }, false], [{}, true]]) expect(leap(p, G, at(0, 0, 0), 0, o).me.z < -1.3).toBe(over)
  })
  test('nobody stands on a plant or comes over what is shut, whatever they jump from', () => {
    const [p, G] = place(K => { K.step(-1, 1, -3, -2, 0, .4, { slick: true }); K.shut(() => K.wall(-9, 9, 8, 8.8, 0, 1)); K.wall(-1, 1, 4, 7.2, 0, 1.4) })
    const { me } = leap(p, G, at(0, 0, -.8), 0, { run: false }); expect(me.y).toBe(0); expect(me.z > -2 || me.z < -3).toBe(true)
    expect(leap(p, G, at(0, 1.4, 6.8), Math.PI).me.z).toBeLessThan(8)
  })
  test('off what one stands on one walks, and falls to the floor', () => {
    const [p, G] = place(K => K.wall(-1, 1, -1, 1, 0, 1.4)), { me, fell } = leap(p, G, at(0, 1.4, 0), 0, { jump: false, tuck: false })
    expect(me.y).toBe(0); expect(me.z).toBeLessThan(-1); expect(fell).toBeCloseTo(1.4, 1)
  })
  test('a thing that stands askew, or lies round, is stood on where it is seen', () => {
    const [, G] = place(K => { K.at(0, 0, 0, Math.PI / 4, () => K.step(-2, 2, -.3, .3, 0, 1)); K.step(9.4, 10.6, -.6, .6, 0, 1.2, { along: 'z', fall: round(.6) }); K.post(20, 0, 1, 0, .5) })
    expect(G.stand('t', 1.2, -1.2, 2)).toBe(1); expect(G.stand('t', 1.2, 1.2, 2)).toBe(0)
    expect(G.stand('t', 10, 0, 2)).toBeCloseTo(1.2, 5); expect(G.stand('t', 10.4, 0, 2)).toBeCloseTo(.6 + Math.sqrt(.36 - .16), 1)
    expect(G.stand('t', 20.9, 0, 2)).toBe(.5); expect(G.stand('t', 20.9, .9, 2)).toBe(0)
  })
  test('the ceiling stops the jump', () => {
    const [p, G] = place(() => {}, 2.3), { me, top } = leap(p, G, at(0, 0, 0), 0, { f: 0 }); expect(top).toBeLessThan(1.25); expect(me).toMatchObject({ x: 0, y: 0, z: 0 })
  })
})

describe('the data center', () => {
  const plan = planNow(), G = createGround(plan), r = rng(11)
  // where one gets to in a room, on the floor or up on things, by jumping about in it from its doors and from what is read there
  function roam(id, leaps, each) {
    const R = plan.rooms[id], pool = []
    for (const [x, z] of [...plan.links[id].map(l => [(l.box[0] + l.box[1]) / 2, (l.box[2] + l.box[3]) / 2]), ...R.spots.map(s => [s.x, s.z])]) {
      const p = createWalker({ room: id, x: Math.max(R.box[0] + .6, Math.min(R.box[1] - .6, x)), z: Math.max(R.box[2] + .6, Math.min(R.box[3] - .6, z)), y: R.y }); p.y = G.floor(id, p.x, p.z, R.y, 2)
      let inside = p.y === -Infinity; G.each(id, p.x, p.z, s => { if (s.top > p.y + .3 && s.y0 < p.y + 1.7 && p.x > s.x0 - .27 && p.x < s.x1 + .27 && p.z > s.z0 - .27 && p.z < s.z1 + .27) inside = true })
      if (!inside) pool.push(p)
    }
    for (let k = 0; k < leaps; k++) {
      const p = pool[Math.floor((r() < .5 ? r() : 1 - r() * r()) * pool.length)], yaw = r() * 6.283, { me } = leap(plan, G, p, yaw, { dt: 1 / 30, run: r() < .7, tuck: r() < .8 })
      each(me, p, yaw); if (me.room === id) pool.push(me)
    }
  }
  const PLACES = Object.keys(ROOMS).filter(id => !/schakt|trapp|vit/.test(id))

  test('the office: a chair and a desk with a jump, over a partition from the desk', () => {
    const model = n => plan.kit.models.get(n).solids, tops = n => model(n).filter(s => !s.o.ghost).map(s => s.o.top ?? s.a[5])
    expect(tops('desk')).toEqual([.74]); expect(tops('office chair')).toEqual([.52]); expect(tops('pew')).toEqual([.47, .92]); expect(tops('partition')).toEqual([1.58])
  })
  test('over any gallery\'s railing one falls to the bottom of the shaft unhurt, and jumps back up over the lowest', () => {
    for (const y of [0, -12, -36, -72, -104]) {
      for (const o of [{ jump: false }, { tuck: false }]) expect(leap(plan, G, { room: 'schakt', x: 6, y, z: 11 }, 0, o).me.y).toBe(y)
      const { me, fell } = leap(plan, G, { room: 'schakt', x: 6, y, z: 11 }, 0, { hold: .5 }); expect(me).toMatchObject({ room: 'schakt', y: -104.3 }); expect(fell).toBeGreaterThan(104 + y)
      me.x = 6; me.z = 9; const up = leap(plan, G, { ...me }, Math.PI).me; expect([y, up.y]).toEqual([y, -104]); expect(up.z).toBeGreaterThan(10)
    }
  })
  test('nobody gets up on a maze\'s walls or out of a room, however they jump about', () => {
    let high = 0
    for (const id of PLACES) {
      const near = [id, ...plan.links[id].map(l => l.to)], b = plan.rooms[id].box
      roam(id, 160, (me, p) => {
        const say = why => { throw new Error(`${why}: ${id} at ${me.x}, ${me.y}, ${me.z} from ${p.x}, ${p.y}, ${p.z}`) }
        if (!near.includes(me.room) || me.y < plan.rooms[me.room].y - .5) say('fallen out')
        if (me.y > G.floor(me.room, me.x, me.z, me.y) + .3) high++
        G.each(me.room, me.x, me.z, s => { if (s.top === Infinity && !s.at && me.x > s.x0 && me.x < s.x1 && me.z > s.z0 && me.z < s.z1 && me.y >= s.y0) say('in a wall') })
        if (me.room === id && !plan.links[id].some(l => me.x > l.box[0] - .5 && me.x < l.box[1] + .5 && me.z > l.box[2] - .5 && me.z < l.box[3] + .5) && !(me.x > b[0] && me.x < b[1] && me.z > b[2] && me.z < b[3])) say('outside')
      })
    }
    expect(high).toBeGreaterThan(120)
  }, 60000)
  test('wherever somebody comes down, they get away again', () => {
    let n = 0
    for (const id of PLACES) roam(id, 60, p => {
      if (p.room !== id) return
      const seen = new Set(), q = [p]; let free = false
      while (q.length && !free) { const b = q.shift(); for (let i = 0; i < 8 && !free; i++) { const { me: m } = leap(plan, G, b, i * Math.PI / 4 + .1, { dt: 1 / 20 }), key = `${Math.round(m.x * 2)},${Math.round(m.y * 2)},${Math.round(m.z * 2)}`; free = m.room !== id || Math.hypot(m.x - p.x, m.z - p.z) > 5 || seen.size > 80; if (!seen.has(key)) { seen.add(key); q.push(m) } } }
      if (!free) throw new Error(`stuck in ${id} at ${p.x}, ${p.y}, ${p.z}`)
      n++
    })
    expect(n).toBeGreaterThan(800)
  }, 60000)
})
