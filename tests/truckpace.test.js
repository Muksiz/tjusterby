// Headless test that the player's trucks run smoothly (vehicles.js shuttle and bendCost, infra.js route): a truck
// followed by the camera keeps an even speed, with no step from one frame to the next where nothing holds it up (no
// staircase at a new speed limit, no crawl where a road's lane meets a roundabout's ring), and the speed it shows
// (userData.mv, the debug panel's km/h) reads true when the frames come unevenly. Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { KMH } from '../src/world/speeds.js'

afterAll(restoreMap)

describe('the trucks\' pace', () => {
  test('changes smoothly from frame to frame, however unevenly the frames come', () => {
    let seed = 7; const rnd = Math.random; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const B = mainBoard(), V = B.vehicles, T = V.trucks.list
    const prev = T.map(() => null)
    let t = 0, worst = 0, at = null, n = 0
    // (frames of 11 ms and 25 ms in turn, as a browser that can't keep up)
    for (let i = 0; i < 60 * 160; i++) {
      const dt = i % 2 ? .025 : .011
      t += dt
      V.update(t, dt, false, 0)
      T.forEach((v, k) => {
        const c = v.cur, kmh = v.obj.userData.mv / KMH
        // (driving on freely: not held, not passing, not at a path's ends where it pulls away and stops; and after the
        // first frames, where each is put down partway along its round)
        const free = t > 2 && c?.moving && !v.why && !(v.ghost > 0) && !(v.ov > .02) && c.turn == null && c.s > 8 && c.s < c.P.len - 8
        if (free && prev[k] != null) { n++; const d = Math.abs(kmh - prev[k]); if (d > worst) { worst = d; at = { k, t: +t.toFixed(2), from: prev[k].toFixed(1), to: kmh.toFixed(1) } } }
        prev[k] = free ? kmh : null
      })
    }
    Math.random = rnd
    expect(n).toBeGreaterThan(5000)
    expect(worst, JSON.stringify(at)).toBeLessThan(6)
  }, 120000)
})
