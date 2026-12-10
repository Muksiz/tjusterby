// Any road can be bulldozed, the ones the game's own vehicles need too (roadgraph.js bulldoze): their routes still run
// the street as it was whole (streetNet: cut, street), and the vehicles are not drawn over the gap (gaps, gapAt;
// vehicles.js hideOnGaps). The boards build and the vehicles drive with every such road gone.
import './canvas-stub.js'
import { test, expect, describe } from 'bun:test'
import * as THREE from 'three'
import { MAIN, buildLand } from '../src/world/land.js'
import { LOVISA } from '../src/data-lovisa.js'
import { cloneNet, applyAction, streetNet, setRoadActions, keptStreets, segMid, lenOf, nearestOn, pointAt } from '../src/world/roadgraph.js'
import { roadEnv, applyLive } from '../src/world/roadtool.js'
import { buildRoads, buildRail } from '../src/world/infra.js'
import { buildVehicles } from '../src/world/vehicles.js'

setRoadActions({})
const L = buildLand(MAIN), env = roadEnv(L)
const fresh = () => cloneNet(L.net.N)
const segsOf = (N, id) => Object.values(N.segs).filter(s => s.street === id)
// a board with its roads and vehicles, the vehicles bought (as main.js's world state would set them)
function board(M) {
  const L = buildLand(M), scene = new THREE.Scene()
  const infra = buildRoads(L, scene), rail = buildRail(L, scene)
  // (the particles: every call does nothing)
  const emit = new Proxy({}, { get: () => () => ({ set() {} }) })
  const vehicles = buildVehicles(L, scene, infra, rail, emit, new Proxy({}, { get: () => () => {} }))
  vehicles.trucks?.set(4); vehicles.buses?.set(2); vehicles.dumpers?.set(3); vehicles.tractors?.set(2)
  return { L, scene, infra, vehicles }
}
const ROADS = o => !['tag', 'flyg'].includes(o.userData.kind)
// run the vehicles for a while: no error, and none drawn over a gap
function drive(B, frames = 400) {
  let hidden = 0
  for (let i = 0; i < frames; i++) {
    B.vehicles.update(i * .1, .1, false, null, 0)
    for (const o of B.vehicles.all) {
      if (!ROADS(o)) continue
      if (o.userData.gapHid) hidden++
      if (o.visible) expect(B.L.net.gapAt(o.position.x, o.position.z)).toBe(false)
    }
  }
  return hidden
}
// every segment of the streets the vehicles need, ramps first (a ramp must go before the motorway beside it)
const allKept = (N, M) => {
  const kept = keptStreets(M)
  return Object.values(N.segs).filter(s => kept.has(s.street)).sort((a, b) => (b.type === 'ramp') - (a.type === 'ramp')).map(s => ({ op: 'bulldoze', at: segMid(N, s.id) }))
}

describe('bulldozing the roads the vehicles need', () => {
  test('a segment of a kept road can be bulldozed; the street is then cut, and kept whole for the routes', () => {
    const N = fresh(), r6 = segsOf(N, 'r6'), seg = r6[Math.floor(r6.length / 2)], whole = streetNet(N).street('r6')
    expect(seg.keep).toBe(true)
    const mid = segMid(N, seg.id)
    const c = applyAction(N, { op: 'bulldoze', at: mid }, env)
    expect(c.removed).toEqual([seg.id])
    const net = streetNet(N)
    expect(net.cut.has('r6')).toBe(true)
    // the whole street, as it was, for what lays itself out on it
    expect(Math.abs(lenOf(net.street('r6').line) - lenOf(whole.line))).toBeLessThan(.5)
    expect(net.street('r6').ghost).toBe(true)
    // the traffic only drives what is left
    expect(net.graph.roads.r6.len).toBeLessThan(whole.len - 1)
    // a gap where the segment was, none on what is left
    expect(net.gaps.length).toBeGreaterThan(0)
    expect(net.gapAt(mid[0], mid[1])).toBe(true)
    const left = net.roads.find(r => r.id === 'r6').line
    expect(net.gapAt(left[1][0], left[1][1])).toBe(false)
    for (const g of net.gaps) expect(nearestOn(seg.pts, g).d).toBeLessThan(.5)
    // and the lookups by id work on the whole of it
    expect(Number.isFinite(net.yOn('r6', mid[0], mid[1]))).toBe(true)
  })
  test('a whole street can go: lookups by its id still work, on the street as it was', () => {
    const N = fresh()
    for (const s of segsOf(N, 'r9')) applyAction(N, { op: 'bulldoze', at: segMid(N, s.id) }, env)
    const net = streetNet(N)
    expect(net.roads.find(r => r.id === 'r9')).toBeUndefined()
    expect(net.graph.roads.r9).toBeUndefined()
    expect(net.cut.has('r9')).toBe(true)
    const p = net.street('r9').line[3]
    expect(Number.isFinite(net.yOn('r9', p[0], p[1]))).toBe(true)
    expect(Number.isFinite(net.surfaceY('r9', p[0], p[1]))).toBe(true)
  })
  test('a road built where one was closes the gap', () => {
    // (a straight stretch of a kept road, away from its bus stops and sites: one the tool can build again)
    const N = fresh(), { blocked, ...free } = env
    void blocked
    const seg = Object.values(N.segs).find(s => s.keep && s.type === 'vag' && lenOf(s.pts) > 30 && nearestOn([s.pts[0], s.pts.at(-1)], s.pts[Math.floor(s.pts.length / 2)]).d < .5)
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
    const r6 = streetNet(N).roads.find(r => r.id === 'r6'), m = r6.line[Math.floor(r6.line.length / 2)]
    applyAction(N, { op: 'build', type: 'vag', a: [m[0], m[1]], b: [m[0] + 40, m[1] + 25] }, env)
    expect(streetNet(N).cut.size).toBe(0)
  })
})

describe('the boards with the vehicles\' roads gone', () => {
  for (const M of [MAIN, LOVISA]) {
    test(`${M.id}: built with every kept road bulldozed, the vehicles drive and are hidden over the gaps`, () => {
      const N = cloneNet(buildLand(M).net.N), acts = allKept(N, M)
      setRoadActions({ [M.id]: acts })
      const B = board(M)
      setRoadActions({})
      expect(B.L.net.cut.size).toBeGreaterThanOrEqual(M === MAIN ? 20 : 3)
      expect(B.L.net.gaps.length).toBeGreaterThan(50)
      const hidden = drive(B, 600)
      if (M === MAIN) expect(hidden).toBeGreaterThan(0)
    }, 60000)
  }
  test('main: bulldozed live under the traffic, the cars there go and the vehicles keep driving', () => {
    const B = board(MAIN)
    drive(B, 100)
    for (const id of ['r6', 'r2', 'r10']) {
      const s = segsOf(B.L.net.N, id)[1]
      if (s) applyLive(B, { op: 'bulldoze', at: segMid(B.L.net.N, s.id) })
    }
    expect(B.L.net.cut.size).toBeGreaterThan(0)
    drive(B, 300)
    // the background cars are only on roads that are there
    for (const c of B.vehicles.cars) if (c.visible && c.userData.kind !== 'tag') expect(B.L.net.gapAt(c.position.x, c.position.z)).toBe(false)
  }, 60000)

  test('main: Hax truck keeps moving through a bulldozed gap and reappears past it', () => {
    const N = fresh(), seg = segsOf(N, 'r12')[0]
    setRoadActions({ main: [{ op: 'bulldoze', at: segMid(N, seg.id) }] })
    const B = board(MAIN)
    setRoadActions({})
    const origNow = performance.now
    let now = 10000
    performance.now = () => now
    try {
      const before = B.vehicles.all.length
      B.vehicles.hax.go(10)
      const hxObj = B.vehicles.all[before]
      let sawHidden = false, movedWhileHidden = false, sawReappear = false, lastX = null, lastZ = null
      for (let i = 0; i <= 105; i++) {
        now = 10000 + i * 100
        B.vehicles.update(i * .1, .1, false, null, 0)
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
    const B = board(MAIN)
    // split r11 in the middle so bulldozing one half leaves part of the cruise on a gap and part on intact road
    const r11 = B.L.net.roads.find(r => r.id === 'r11'), mi = Math.floor(r11.line.length / 2)
    const mid = r11.line[mi], nxt = r11.line[mi + 1]
    const dx = nxt[0] - mid[0], dz = nxt[1] - mid[1], dl = Math.hypot(dx, dz)
    applyLive(B, { op: 'build', type: 'vag', a: [mid[0], mid[1]], b: [mid[0] + dz / dl * 35, mid[1] - dx / dl * 35] })
    const seg = segsOf(B.L.net.N, 'r11')[0]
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
      B.vehicles.update(0, .1, false, null, 0)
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
        B.vehicles.update(step * .5, .1, false, null, 0)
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
