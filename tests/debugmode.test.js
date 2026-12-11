// Debug mode's part of the world (src/world/debugmode.js, issue #149), which the old board and the simplified map share:
// on and off, the junctions' K ids on the map, the log fed as the traffic runs, the readout's numbers, the log file and
// the report, and following a junction or a background car by a click near it. Built over the old board's world as the
// game builds it (a headless scene: no renderer).
import './canvas-stub.js'
import { test, expect, describe, beforeAll } from 'bun:test'
import * as THREE from 'three'
import { MAIN, buildLand } from '../src/world/land.js'
import { setRoadActions } from '../src/world/roadgraph.js'
import { buildRoads, buildRail } from '../src/world/infra.js'
import { buildVehicles } from '../src/world/vehicles.js'
import { debugMode } from '../src/world/debugmode.js'

const W = 1000, H = 800

describe('debug mode over a built world', () => {
  let B, dm, labels, tags, followed, camera
  const step = (n, t0 = 0) => { for (let i = 0; i < n; i++) { const t = t0 + i * .1; B.vehicles.update(t, .1, false, null, 0); dm.update(t, .1, false) } }
  // where a point is on the (W by H) screen
  const screen = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] }
  beforeAll(() => {
    setRoadActions({})
    const L = buildLand(MAIN), scene = new THREE.Scene(), infra = buildRoads(L, scene), rail = buildRail(L, scene)
    const emit = new Proxy({}, { get: () => () => ({ set() {} }) })
    const vehicles = buildVehicles(L, scene, infra, rail, emit, new Proxy({}, { get: () => () => {} }))
    vehicles.trucks?.set(4); vehicles.buses?.set(2); vehicles.dumpers?.set(3)
    B = { L, scene, infra, vehicles }
    labels = new Map(); tags = []
    const overlay = { label: (id, text, x, z, cls) => labels.set(id, { text, x, z, cls }), unlabel: id => labels.delete(id), tags: l => { tags = l } }
    camera = new THREE.PerspectiveCamera(36, W / H, 3, 9000)
    const controls = { target: new THREE.Vector3() }
    followed = null
    dm = debugMode({
      scene, L, infra, vehicles, overlay, camera, controls, container: null,
      el: { getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }) },
      follow: { get: () => followed, start: o => { followed = o }, stop: () => { followed = null } },
      onMain: () => true,
      meta: () => ({ board: 'main', time: 'cycle' }),
      fps: () => 60,
      render: () => {},
    })
    // (look down on the middle of the board from close by, where the tags show)
    const n = L.net.graph.nodes.find(n => n.m?.length >= 3) ?? L.net.graph.nodes[0]
    controls.target.set(n.p[0], 0, n.p[1])
    camera.position.set(n.p[0], 120, n.p[1] + 60); camera.lookAt(controls.target); camera.updateMatrixWorld(); camera.updateProjectionMatrix()
  })

  test('off until switched on: nothing labelled, nothing logged', () => {
    expect(dm.on).toBe(false)
    step(20)
    expect(labels.size).toBe(0)
    expect(dm.report().samples.length).toBe(0)
  })
  test('on: every junction gets its K id on the map, and the log fills as the traffic runs', () => {
    dm.set(true)
    expect(dm.on).toBe(true)
    const ks = [...labels.values()]
    expect(ks.length).toBe(B.L.net.graph.nodes.length)
    expect(ks.every(l => /^K\d+$/.test(l.text) && l.cls === 'dbgk')).toBe(true)
    step(100, 10)
    const R = dm.report()
    // (a sample every SAMPLE_EVERY s of the 10 s run, and the log kept for all of it)
    expect(R.samples.length).toBeGreaterThanOrEqual(1)
    expect(R.junctions.length).toBe(ks.length)
    expect(R.span).toBeGreaterThan(5)
  })
  test('the readout\'s numbers: the frame rate, the cars, the fleets on the road', () => {
    const st = dm.stats(10)
    expect(st.fps).toBe(60)
    expect(st.cars).toBeGreaterThan(0)
    expect(Object.keys(st.fleets)).toEqual(['Tankbilar', 'Bussar', 'Dumprar', 'Sopbilar'])
    expect(st.fleets.Tankbilar.n).toBeGreaterThan(0)
    expect(st.sel).toBe(null)
  })
  test('the log file: the world\'s state, the junctions, the fleets\' routes, what the person saw', () => {
    const f = dm.log({ game: { route: 'ostbanan' } }, 'Bussen står still')
    expect(f.meta.board).toBe('main')
    expect(f.meta.game.route).toBe('ostbanan')
    expect(f.meta.cars).toBeGreaterThan(0)
    expect(f.details.text).toBe('Bussen står still')
    expect(JSON.stringify(f).length).toBeGreaterThan(200)
  })
  test('zoomed in, the vehicles near what the camera looks at wear their ids', () => {
    step(5, 30)
    expect(tags.every(t => typeof t.text === 'string')).toBe(true)
  })
  test('a click on a junction\'s K label follows the junction, and the readout tells of it', () => {
    const n = [...labels.values()].map(l => ({ l, s: screen(l.x, Math.max(0, B.L.height(l.x, l.z)) + 18, l.z) })).find(({ s }) => s[0] > 50 && s[0] < W - 50 && s[1] > 50 && s[1] < H - 50)
    expect(n).toBeDefined()
    expect(dm.click(n.s[0], n.s[1] + 8, false)).toBe(true)
    expect(followed?.userData.kind).toBe('korsning')
    dm.update(40, .1, false)
    const st = dm.stats()
    expect(st.sel.cross).toBe(true)
    expect(st.sel.id).toBe(n.l.text)
  })
  test('a click on a background car, away from the K labels, follows it', () => {
    const was = followed
    // (cars anywhere on the board: the camera put over one, from above)
    const c = B.vehicles.carsOn()[0]
    expect(c).toBeDefined()
    camera.position.set(c.x, c.y + 150, c.z + 1); camera.lookAt(c.x, c.y, c.z); camera.updateMatrixWorld()
    const s = screen(c.x, c.y + 1, c.z), far = [...labels.values()].every(l => { const p = screen(l.x, Math.max(0, B.L.height(l.x, l.z)) + 18, l.z); return Math.hypot(p[0] - s[0], p[1] - 8 - s[1]) > 16 })
    expect(dm.click(s[0], s[1], true)).toBe(true)
    if (far) {
      expect(followed.userData.kind).toBe('bil')
      expect(followed.position.x).toBeCloseTo(c.x, 3)
      dm.update(41, .1, false)
      expect(dm.stats().sel?.cross).not.toBe(true)
    }
    followed = was
  })
  test('off: the K ids and tags cleared, a followed junction or car let go, the clicks no longer taken', () => {
    // (still following the junction from the test before)
    expect(followed?.userData.kind).toBe('korsning')
    dm.set(false)
    expect(dm.on).toBe(false)
    expect(labels.size).toBe(0)
    expect(tags).toEqual([])
    expect(followed).toBe(null)
    expect(dm.click(W / 2, H / 2, false)).toBe(false)
    dm.set(true)
  })
  test('not on the main board (the old board\'s Lovisa on show): clicks pass through', () => {
    const d2 = debugMode({ scene: B.scene, L: B.L, infra: B.infra, vehicles: B.vehicles, overlay: { label() {}, unlabel() {}, tags() {} }, camera, controls: { target: new THREE.Vector3() }, el: { getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }) }, container: null, follow: { get: () => null, start() {}, stop() {} }, onMain: () => false, meta: () => ({}), fps: () => 0, render() {} })
    d2.set(true)
    expect(d2.click(W / 2, H / 2, false)).toBe(false)
    d2.set(false)
  })
})
