// The background cars away from where the camera looks look round themselves THINK_HZ times a second (vehicles.js
// setFocus, updateCars), and between their looks drive on no faster than lets them stop short of where they last saw
// their way end. Stepped at 120 frames a second over the main map (scripts/lib/mainmap.js), a queue let go at a lit junction
// keeps its gaps and gets through as well as when every car looks every frame, and no more cars end up in each other.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, afterAll } from 'bun:test'
import { mainMap, mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

const DT = 1 / 120, SECS = 18

// a queue of 12 up a side road to a lit junction, all the map's traffic round it, stepped SECS seconds; far: the focus
// far off the board, so every car looks 30 times a second (else none: every car every frame)
function run(far) {
  // (the same cars in the same places both times)
  let seed = 7; const random = Math.random
  Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  try { return drive(mainBoard({ on: mainMap() }).vehicles, far) } finally { Math.random = random }
}
function drive(V, far) {
  const l = V.lightsList().find(x => x.side.length && x.main.length)
  const ids = V.debugQueue(l.side[0], l.main[0], 12)
  V.setFocus(-1e5, -1e5, far ? 1 : 0)
  let minGap = Infinity, close = 0, looks = 0
  const q = ids.map(i => V.cars[i])
  for (let i = 0; i < SECS / DT; i++) {
    V.update(i * DT, DT, false, 0)
    // (the queue's gaps, nose to tail along the road, while both are still short of the junction)
    for (let k = 1; k < q.length; k++) {
      const a = q[k - 1], b = q[k]
      if (a.qNode && b.qNode && a.P && b.P && a.v + b.v > 0) minGap = Math.min(minGap, Math.hypot(a.x - b.x, a.z - b.z))
    }
    // (any two cars on the road one in the other: going the same way, on the same level, under a car's width apart)
    if (i % 12 === 0) {
      const on = V.cars.filter(c => c.P && !(c.wait > 0) && (c.on || c.fade > .5) && !(c.ghost > 0))
      for (let a = 0; a < on.length; a++) for (let b = a + 1; b < on.length; b++) {
        const A = on[a], C = on[b]
        if (Math.abs(A.x - C.x) < 1.2 && Math.abs(A.z - C.z) < 1.2 && Math.abs(A.y - C.y) < 1 && A.hx * C.hx + A.hz * C.hz > .8) close++
      }
      looks += on.filter(c => c.think).length
    }
  }
  const left = V.debugQueueLeft(ids)
  return { minGap, close, left, n: ids.length, looks }
}

describe('cars away from the focus look round themselves 30 times a second', () => {
  afterAll(() => restoreMap())
  const every = run(false), thirty = run(true)

  test('fewer looks: about a quarter as many at 120 frames a second', () => {
    expect(thirty.looks).toBeLessThan(every.looks * .4)
  })

  test('the queue keeps its gaps', () => {
    expect(every.n).toBeGreaterThan(5)
    expect(thirty.minGap).toBeGreaterThan(every.minGap - .6)
  })

  test('and gets through as well', () => {
    expect(thirty.left).toBeLessThanOrEqual(every.left + 1)
  })

  test('no more cars end up in each other', () => {
    expect(thirty.close).toBeLessThanOrEqual(every.close + 2)
  })
})
