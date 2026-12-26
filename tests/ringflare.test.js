// Headless tests for the roundabouts' flared mouths (src/world/ringflare.js): each road into a ring opens round a kerb
// arc tangent to the road's edge and to the ring, with asphalt that doesn't cross itself and
// ground under it. Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test, afterAll } from 'bun:test'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
import { ringsOf } from '../src/world/roadland.js'
import { segsAt } from '../src/world/roadgraph.js'
import { nearOn } from '../src/world/ways.js'
import { ringMouths, FLARE_R, FLARE_REACH } from '../src/world/ringflare.js'
import { createRoadLayer } from '../src/world/roadmesh.js'
import * as THREE from 'three'

afterAll(restoreMap)

const cross = (a, b, c, d) => {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0
}

describe('ring mouths', () => {
  const M = mainMap(), L = M.L, N = L.net.N, rings = ringsOf(N)

  test('every roundabout is wider than the roads into it, and every road gets a flared mouth', () => {
    expect(rings.length).toBe(4)
    for (const nd of rings) {
      expect(nd.ring.ro - nd.ring.ri).toBeGreaterThanOrEqual(5.5)
      const ms = ringMouths(N, nd)
      expect(ms.length).toBe(segsAt(N, nd.id).length)
      for (const m of ms) {
        expect(nd.ring.ro - nd.ring.ri).toBeGreaterThan(m.hw * 2 - .01)
        expect(m.sides.length).toBe(2)
      }
    }
  })

  test('each kerb arc is tangent to the road\'s edge and to the ring', () => {
    for (const nd of rings) for (const m of ringMouths(N, nd)) for (const s of m.sides) {
      const C = [nd.x, nd.z], f = s.f
      // (its middle: R off the road's edge, R outside the ring)
      const off = (f[0] - C[0]) * s.n[0] + (f[1] - C[1]) * s.n[1]
      expect(Math.abs(off - (s.hs + FLARE_R))).toBeLessThan(1e-6)
      expect(Math.abs(Math.hypot(f[0] - C[0], f[1] - C[1]) - (nd.ring.ro + FLARE_R))).toBeLessThan(1e-6)
      // (it starts on the road's edge and ends on the ring)
      const p0 = s.arc[0], p1 = s.arc[s.arc.length - 1]
      expect(Math.abs((p0[0] - C[0]) * s.n[0] + (p0[1] - C[1]) * s.n[1] - s.hs)).toBeLessThan(1e-6)
      expect(Math.abs(Math.hypot(p1[0] - C[0], p1[1] - C[1]) - nd.ring.ro)).toBeLessThan(1e-6)
      // (and stays within the ground the ring levels)
      for (const p of s.arc) expect(Math.hypot(p[0] - C[0], p[1] - C[1])).toBeLessThan(nd.ring.ro + FLARE_REACH)
    }
  })

  test('each flare starts on the edge of its road as drawn, though the road doesn\'t point at the middle of the ring', () => {
    for (const nd of rings) for (const m of ringMouths(N, nd)) for (const s of m.sides) {
      const line = N.segs[m.id].pts, d = nearOn({ line, s: line.map((_, i) => i) }, s.arc[0][0], s.arc[0][1]).d
      expect(Math.abs(d - m.hw)).toBeLessThan(.3)
    }
  })

  test('its asphalt doesn\'t cross itself, and its heights run on without a step', () => {
    for (const nd of rings) for (const m of ringMouths(N, nd)) for (const s of m.sides) {
      const P = s.poly, n = P.length
      for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue
        expect(cross(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])).toBe(false)
      }
      for (let i = 1; i < s.arc.length; i++) expect(Math.abs(s.arc[i][2] - s.arc[i - 1][2])).toBeLessThan(.25)
    }
  })

  test('the ground lies under the flares, not over them', () => {
    for (const nd of rings) for (const m of ringMouths(N, nd)) for (const s of m.sides) for (const p of s.arc) {
      expect(L.height(p[0], p[1]) - p[2]).toBeLessThan(.15)
    }
  })

  test('each roundabout draws its flares in the ring\'s own meshes: one draw call for each material', () => {
    const layer = createRoadLayer(L, new THREE.Group())
    for (const nd of rings) {
      const shown = []
      layer.nodeGroup(nd.id).traverse(o => { if (o.isMesh && o.visible) shown.push(o) })
      // (asphalt, lip, paint, the roads' own edge lines painted out at the mouths, and the island; the paint
      // across a hidden road's mouth is a mesh of its own, hidden until the road is)
      expect(shown.length).toBe(5)
      expect(new Set(shown.map(o => o.material)).size).toBe(shown.length)
      // (the asphalt, roadmesh.js M.ringTop (over gravel and cobbles: -4), the one with the road's texture: the ring's 73 × 2 points, and the flares')
      const top = shown.filter(o => o.material.map && o.material.polygonOffsetFactor === -4)
      expect(top.length).toBe(1)
      expect(top[0].geometry.attributes.position.count).toBeGreaterThan(146 + 20 * ringMouths(N, nd).length)
    }
  })
})
