// The rules of Lunchbiljard (story/pool.js): strokes, spin, pockets and the sight line.
import { describe, expect, test } from 'bun:test'
import { POOL_BALLS, POOL_SCORES, createPool, poolTable } from '../src/story/pool.js'
import { POOL_TABLE } from '../src/world/oil/oilside2.js'

const game = (on = () => {}) => { const G = createPool(on); G.start(); return G }
function shoot(G, { power = .6, fps = 60 } = {}) { G.press(); G.charge.power = power; G.shoot(); let t = 0; for (; t < 40 && G.phase === 'rullar'; t += 1 / fps) G.step(1 / fps); return t }
// only the white and one ball, where they are put, aimed at each other
function two(cue, ball, on) { const G = game(on); for (const b of G.balls.slice(2)) b.down = true; Object.assign(G.balls[0], cue); Object.assign(G.balls[1], ball); G.aim = Math.atan2(ball.z - cue.z, ball.x - cue.x); G.trace(); return G }

describe('the strokes', () => {
  test('the break spreads them, all stays on the table, it does not take long, and is the same at 30, 60 and 144 fps', () => {
    const ends = [30, 60, 144].map(fps => {
      const heard = [], G = game(w => heard.push(w))
      expect(G.balls.length).toBe(POOL_BALLS)
      G.steer(0, .02); expect(shoot(G, { power: 1, fps })).toBeLessThan(12)
      expect(heard).toContain('kula'); expect(heard).toContain('vall'); expect(G.phase).toBe('sikta')
      for (const b of G.balls) if (!b.down) { expect(Math.abs(b.x)).toBeLessThanOrEqual(POOL_TABLE.hx); expect(Math.abs(b.z)).toBeLessThanOrEqual(POOL_TABLE.hz) }
      return G.balls.map(b => b.down)
    })
    expect(ends[1]).toEqual(ends[0]); expect(ends[2]).toEqual(ends[0])
  })
  test('a stroke held longer goes further', () => {
    const far = power => { const G = game(); G.aim = Math.PI / 2; G.balls[0].z = -1; G.balls.slice(1).forEach(b => { b.down = true }); G.balls[1].down = false; G.balls[1].x = .5; G.balls[1].z = -1.1; shoot(G, { power }); return G.balls[0].z + 1 }
    expect(far(.05)).toBeGreaterThan(.02); expect(far(.3)).toBeGreaterThan(far(.1) * 1.5)
  })
  test('struck high the white runs on after a full hit, struck low it comes back', () => {
    const end = tip => { const G = two({ x: 0, z: .5 }, { x: .02, z: 0 }); G.steer(0, 0, tip); shoot(G, { power: .35 }); return G.balls[0].z }
    const plain = end(0), draw = end(-1), follow = end(1)
    expect(draw).toBeGreaterThan(plain + .08); expect(follow).toBeLessThan(plain - .08)
  })
  test('the ball goes where the sight line says', () => {
    for (const off of [-.05, -.02, .03, .06]) {
      const G = two({ x: 0, z: .58 }, { x: .1, z: -.2 }); G.steer(0, off)
      expect(G.guide.hit).toBe(true)
      const want = Math.atan2(G.guide.tz - G.guide.z, G.guide.tx - G.guide.x), b = G.balls[1]
      G.press(); G.charge.power = .8; G.shoot(); for (let k = 0; k < 2000 && !b.vx && !b.vz; k++) G.step(1 / 600)
      expect(Math.atan2(b.vz, b.vx)).toBeCloseTo(want, 3)
    }
  })
  test('the aim stays still while the cue is drawn back, and a dropped stroke costs nothing', () => {
    const G = game(), aim = G.aim
    G.press(); G.steer(.5, .3, 1); expect([G.aim, G.tip]).toEqual([aim, 0]); expect(G.power).toBeGreaterThan(.2)
    G.charge.drop(); G.letGo(); expect([G.shots, G.phase, G.power]).toEqual([0, 'sikta', 0])
  })
})

describe('the game', () => {
  test('the white in a pocket costs a stroke and comes back clear of the others', () => {
    const heard = [], G = game(w => heard.push(w)), [px, pz] = POOL_TABLE.pockets[1]
    Object.assign(G.balls[0], { x: px - .18, z: pz + .18 }); G.balls[1].x = 0; G.balls[1].z = .58
    G.aim = Math.atan2(-.18, .18); shoot(G)
    expect(heard).toContain('vit'); expect(G.shots).toBe(2); expect(G.phase).toBe('sikta')
    const w = G.balls[0]; expect(w.down).toBe(false)
    expect(Math.min(...G.balls.slice(1).map(b => Math.hypot(b.x - w.x, b.z - w.z)))).toBeGreaterThan(POOL_TABLE.r * 2)
  })
  test('the last ball down ends it with the strokes it took', () => {
    let done = 0
    const [px, pz] = POOL_TABLE.pockets[0], G = two({ x: px + .34, z: pz + .34 }, { x: px + .14, z: pz + .14 }, (w, n) => { if (w === 'klar') done = n })
    shoot(G, { power: .3 }); expect([G.playing, G.left, done]).toEqual([false, 0, 1])
  })
  test('after a stroke the cue points at a ball with a free way to a pocket', () => {
    const G = two({ x: .2, z: .6 }, { x: .4, z: -.9 }); G.balls[2].down = false; G.balls[2].x = -.57; G.balls[2].z = .6
    expect(G.suggest()).toBeCloseTo(Math.atan2(-1.5, .2), 5)
  })
  test('the board ranks the fewest strokes first', () => { expect(poolTable(POOL_SCORES[0].shots - 1)[0].you).toBe(true) })
})
