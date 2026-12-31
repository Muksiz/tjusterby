// Any road can be bulldozed, the ones the game's own vehicles need too (roadgraph.js bulldoze): their routes still run
// the street as it was whole (streetNet: cut, street), and the vehicles are not drawn over the gap (gaps, gapAt;
// vehicles.js hideOnGaps). The main map builds and the vehicles drive with every such road gone.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, afterAll } from 'bun:test'
import * as THREE from 'three'
import { cloneNet, applyAction, streetNet, segMid, lenOf, nearestOn, pointAt } from '../src/world/roadgraph.js'
import { roadEnv, applyLive } from '../src/world/roadtool.js'
import { mainMap, mainRoutes, mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)
const M = mainMap(), L = M.L, env = roadEnv(L)
const fresh = () => cloneNet(L.net.N)
const segsOf = (N, id) => Object.values(N.segs).filter(s => s.street === id)
// the streets the fleets' routes drive (trucks, buses, dump trucks), and of them the ones made of several segments
const routes = mainRoutes()
const used = new Set([routes.lastbil, routes.lastbilHem, routes.buss, routes.bussHem, ...Object.values(routes.dumpers)].flat()
  .flatMap(P => Array.from({ length: P.n }, (_, i) => P.ids[i])).filter(id => segsOf(L.net.N, id).length))
const long = [...used].filter(id => segsOf(L.net.N, id).length >= 3)
const ROADS = o => !['tag', 'flyg'].includes(o.userData.kind)
// run the vehicles for a while: no error, and none drawn over a gap
function drive(B, frames = 400) {
  let hidden = 0
  for (let i = 0; i < frames; i++) {
    B.vehicles.update(i * .1, .1, false, 0)
    for (const o of B.vehicles.all) {
      if (!ROADS(o)) continue
      if (o.userData.gapHid) hidden++
      if (o.visible) expect(B.L.net.gapAt(o.position.x, o.position.z)).toBe(false)
    }
  }
  return hidden
}
// every segment of the streets the vehicles need, ramps first (a ramp must go before the motorway beside it)
const allUsed = N => Object.values(N.segs).filter(s => used.has(s.street)).sort((a, b) => (b.type === 'ramp') - (a.type === 'ramp')).map(s => ({ op: 'bulldoze', at: segMid(N, s.id) }))

describe('bulldozing the roads the vehicles need', () => {
  test('a segment of a road the fleets drive can be bulldozed; the street is then cut, and kept whole for the routes', () => {
    const id = long[0], N = fresh(), segs = segsOf(N, id), whole = streetNet(N).street(id)
    // (the segment nearest the street's middle that no other road passes over: under a bridge the deck hides the gap)
    const clear = s => { const m = segMid(N, s.id); return Object.values(N.segs).every(o => o.street === id || nearestOn(o.pts, m).d > 10) }
    const seg = segs.map((s, i) => ({ s, k: Math.abs(i - segs.length / 2) })).sort((a, b) => a.k - b.k).map(o => o.s).find(clear)
    const mid = segMid(N, seg.id)
    const c = applyAction(N, { op: 'bulldoze', at: mid }, env)
    expect(c.removed).toEqual([seg.id])
    const net = streetNet(N)
    expect(net.cut.has(id)).toBe(true)
    // the whole street, as it was, for what lays itself out on it
    expect(Math.abs(lenOf(net.street(id).line) - lenOf(whole.line))).toBeLessThan(.5)
    expect(net.street(id).ghost).toBe(true)
    // the traffic only drives what is left
    expect(net.graph.roads[id].len).toBeLessThan(whole.len - 1)
    // a gap where the segment was, none on what is left
    expect(net.gaps.length).toBeGreaterThan(0)
    expect(net.gapAt(mid[0], mid[1])).toBe(true)
    const left = net.roads.find(r => r.id === id).line
    expect(net.gapAt(left[1][0], left[1][1])).toBe(false)
    for (const g of net.gaps) expect(nearestOn(seg.pts, g).d).toBeLessThan(.5)
    // and the lookups by id work on the whole of it
    expect(Number.isFinite(net.yOn(id, mid[0], mid[1]))).toBe(true)
  })
  test('a whole street can go: lookups by its id still work, on the street as it was', () => {
    const id = long[1], N = fresh()
    for (const s of segsOf(N, id)) applyAction(N, { op: 'bulldoze', at: segMid(N, s.id) }, env)
    const net = streetNet(N)
    expect(net.roads.find(r => r.id === id)).toBeUndefined()
    expect(net.graph.roads[id]).toBeUndefined()
    expect(net.cut.has(id)).toBe(true)
    const p = net.street(id).line[3]
    expect(Number.isFinite(net.yOn(id, p[0], p[1]))).toBe(true)
    expect(Number.isFinite(net.surfaceY(id, p[0], p[1]))).toBe(true)
  })
  test('a road built where one was closes the gap', () => {
    // (a straight stretch of a road the fleets drive: one the tool can build again)
    const N = fresh(), { blocked, ...free } = env
    void blocked
    const seg = Object.values(N.segs).find(s => used.has(s.street) && s.type === 'vag' && lenOf(s.pts) > 30 && nearestOn([s.pts[0], s.pts.at(-1)], s.pts[Math.floor(s.pts.length / 2)]).d < .5)
    expect(seg).toBeDefined()
    const P = seg.pts, a = P[0].slice(0, 2), b = P.at(-1).slice(0, 2), q = pointAt(P, lenOf(P) / 2)
    applyAction(N, { op: 'bulldoze', at: segMid(N, seg.id) }, env)
    expect(streetNet(N).gapAt(q[0], q[1])).toBe(true)
    const c = applyAction(N, { op: 'build', type: 'vag', a, b }, free)
    expect(c.segs.length).toBeGreaterThan(0)
    expect(streetNet(N).gapAt(q[0], q[1])).toBe(false)
  })
  test('untouched streets are not cut, and a road joining one keeps it whole', () => {
    const N = fresh()
    expect(streetNet(N).cut.size).toBe(0)
    const r = streetNet(N).roads.find(r => r.id === long[0]), m = r.line[Math.floor(r.line.length / 2)]
    applyAction(N, { op: 'build', type: 'vag', a: [m[0], m[1]], b: [m[0] + 40, m[1] + 25] }, env)
    expect(streetNet(N).cut.size).toBe(0)
  })
  test('a map street that starts in several pieces is not cut until one of its segments is bulldozed', () => {
    const N = fresh()
    const multi = Object.keys(N.whole).find(id => N.whole[id + '.2'])
    expect(multi).toBeDefined()
    expect(streetNet(N).cut.has(multi)).toBe(false)
    const seg = segsOf(N, multi)[0]
    applyAction(N, { op: 'bulldoze', at: segMid(N, seg.id) }, env)
    expect(streetNet(N).cut.has(multi)).toBe(true)
  })
})

describe('the main map with the vehicles\' roads gone', () => {
  // (one map for the two tests that bulldoze it live: not the shared one, which the tests above copy)
  let live
  const liveBoard = () => live ??= mainBoard()
  test('built with every road the fleets drive bulldozed, the vehicles drive and are hidden over the gaps', () => {
    const B = mainBoard({ actions: allUsed(fresh()) })
    expect(B.L.net.cut.size).toBeGreaterThanOrEqual(20)
    expect(B.L.net.gaps.length).toBeGreaterThan(50)
    expect(drive(B, 600)).toBeGreaterThan(0)
  }, 60000)
  test('main: bulldozed live under the traffic, the cars there go and the vehicles keep driving', () => {
    const B = liveBoard()
    drive(B, 100)
    for (const id of long.slice(0, 3)) {
      const s = segsOf(B.L.net.N, id)[1]
      if (s) applyLive(B, { op: 'bulldoze', at: segMid(B.L.net.N, s.id) })
    }
    expect(B.L.net.cut.size).toBeGreaterThan(0)
    drive(B, 300)
    // the background cars are only on roads that are there
    for (const c of B.vehicles.cars) if (c.visible && c.userData.kind !== 'tag') expect(B.L.net.gapAt(c.position.x, c.position.z)).toBe(false)
  }, 60000)

  test('main: Hax truck keeps moving through a bulldozed gap and reappears past it', () => {
    const N = fresh(), seg = segsOf(N, 'Haxvägen')[0]
    const B = mainBoard({ actions: [{ op: 'bulldoze', at: segMid(N, seg.id) }] })
    const origNow = performance.now
    let now = 10000
    performance.now = () => now
    try {
      const before = B.vehicles.all.length
      B.vehicles.hax.go(10)
      const hxObj = B.vehicles.all[before]
      let sawHidden = false, movedWhileHidden = false, sawReappear = false, lastX = null, lastZ = null
      // (there and back at a truck's own pace)
      for (let i = 0; i <= 2400 && B.vehicles.hax.runs.some(r => r.leg); i++) {
        now = 10000 + i * 250
        B.vehicles.update(i * .25, .25, false, 0)
        if (hxObj.userData.gapHid) {
          expect(hxObj.visible).toBe(false)
          if (sawHidden && (hxObj.position.x !== lastX || hxObj.position.z !== lastZ)) movedWhileHidden = true
          sawHidden = true
          lastX = hxObj.position.x; lastZ = hxObj.position.z
        } else if (sawHidden && hxObj.visible) {
          sawReappear = true
        }
      }
      expect(sawHidden).toBe(true)
      expect(movedWhileHidden).toBe(true)
      expect(sawReappear).toBe(true)
      expect(hxObj.visible).toBe(false)
      expect(hxObj.userData.gapHid).toBe(false)
    } finally {
      performance.now = origNow
    }
  })

  test('main: cruise cars over a bulldozed gap are hidden in their instanced meshes and reappear past it', () => {
    const B = liveBoard()
    // split the cruise's road in the middle so bulldozing one half leaves part of the cruise on a gap
    // and part on intact road
    const at = mainRoutes().cruise.at(100), kv = B.L.net.roads.map(r => ({ r, d: nearestOn(r.line, [at[0], at[2]]).d })).sort((a, b) => a.d - b.d)[0].r, mi = Math.floor(kv.line.length / 2)
    const mid = kv.line[mi], nxt = kv.line[mi + 1]
    const dx = nxt[0] - mid[0], dz = nxt[1] - mid[1], dl = Math.hypot(dx, dz)
    applyLive(B, { op: 'build', type: 'vag', a: [mid[0], mid[1]], b: [mid[0] + dz / dl * 35, mid[1] - dx / dl * 35] })
    const seg = segsOf(B.L.net.N, kv.name)[0]
    applyLive(B, { op: 'bulldoze', at: segMid(B.L.net.N, seg.id) })
    const origNow = performance.now
    let now = 20000
    performance.now = () => now
    try {
      const seen = new Set()
      B.scene.traverse(o => { if (o.isInstancedMesh) seen.add(o) })
      B.vehicles.cruise.go(60)
      const cruiseInsts = []
      B.scene.traverse(o => { if (o.isInstancedMesh && !seen.has(o)) cruiseInsts.push(o) })
      B.vehicles.update(0, .1, false, 0)
      const list = B.vehicles.cruise.list
      const onGap = [], offGap = []
      const m = new THREE.Matrix4()
      const scaleOf = mat => Math.hypot(mat.elements[0], mat.elements[1], mat.elements[2])
      const inst = cruiseInsts.find(o => o.count === list.length)
      expect(inst).toBeDefined()
      list.forEach((o, i) => {
        inst.getMatrixAt(i, m)
        if (B.L.net.gapAt(o.position.x, o.position.z)) {
          onGap.push(i)
          expect(o.visible).toBe(false)
          expect(scaleOf(m)).toBe(0)
        } else {
          offGap.push(i)
          expect(o.visible).toBe(true)
          expect(scaleOf(m)).toBeGreaterThan(0)
        }
      })
      expect(onGap.length).toBeGreaterThan(0)
      expect(offGap.length).toBeGreaterThan(0)
      // advance until one of the hidden cars leaves the gap and reappears
      let reappeared = false
      for (let step = 1; step <= 60 && !reappeared; step++) {
        now = 20000 + step * 500
        B.vehicles.update(step * .5, .1, false, 0)
        for (const i of onGap) {
          if (!B.L.net.gapAt(list[i].position.x, list[i].position.z)) {
            inst.getMatrixAt(i, m)
            expect(list[i].visible).toBe(true)
            expect(scaleOf(m)).toBeGreaterThan(0)
            reappeared = true
          }
        }
      }
      expect(reappeared).toBe(true)
    } finally {
      performance.now = origNow
    }
  })
})
