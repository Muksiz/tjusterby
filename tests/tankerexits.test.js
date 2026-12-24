// Kullo åkeri's tankers that are not for Snigel each have a destination of their own off the board (fleet.js
// fleetRoutes exits): the first two by the street ends beside where the E18 leaves the board, the rest at other main
// roads' ends, and each one's way home starts where its way out ended. Over the main map (scripts/lib/mainmap.js).
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { LANE } from '../src/world/motorway.js'

describe('tanker exits', () => {
  let B, out, hem
  beforeAll(() => { B = mainBoard(); out = B.infra.routes.lastbil; hem = B.infra.routes.lastbilHem })
  afterAll(() => restoreMap())
  const endOf = Q => [Q.x[Q.n - 1], Q.z[Q.n - 1]], startOf = Q => [Q.x[0], Q.z[0]]
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

  test('every other one to Snigel, the rest each to an exit of its own', () => {
    const far = out.filter(Q => Q.edgeOut)
    expect(far.length).toBe(out.length >> 1)
    // (as many different ends as there are tankers going away, up to the exits there are: at least 4 on this map)
    const ends = []
    for (const Q of far) if (!ends.some(e => d(e, endOf(Q)) < 80)) ends.push(endOf(Q))
    expect(ends.length).toBeGreaterThanOrEqual(Math.min(far.length, 4))
  })

  test('the first two leave beside the E18', () => {
    const R = B.L.net.graph.roads
    const e18 = Object.values(R).filter(r => r.kind === 'e18').flatMap(r => r.ends.flatMap((e, k) => e === 'edge' ? [k ? r.line.at(-1) : r.line[0]] : []))
    const far = out.filter(Q => Q.edgeOut)
    for (const Q of far.slice(0, 2)) {
      expect(Q.dest).toContain('E18')
      expect(Math.min(...e18.map(p => d(p, endOf(Q))))).toBeLessThan(250)
    }
  })

  test('each way home starts where its way out ended, and ends at its bay', () => {
    out.forEach((Q, i) => {
      if (!Q.edgeOut) return
      const H = hem[i]
      expect(H.edgeIn).toBe(true); expect(H.dest).toBe(Q.dest)
      // (across the road from it: on the E18 each way's right lane is LANE out from the middle)
      expect(d(startOf(H), endOf(Q))).toBeLessThan(2 * LANE + 1)
      expect(d(endOf(H), startOf(Q))).toBeLessThan(6)
    })
  })
})
