// The corridor of E18 as it is drawn (src/world/trip.js), headless: every piece builds, in small steps, with finite
// geometry that faces up, and the group moves between the boards.
import '../scripts/lib/canvas-stub.js'
import { test, expect, beforeAll, afterAll } from 'bun:test'
import * as THREE from 'three/webgpu'
import { createTrip, createTripSteps } from '../src/world/trip.js'
import { buildTrip, tripSteps, LEN, PICTURE, PICTURES, PAST, OFFSET, RIVER, along, across, roadY, landPiece, rockFace, sections } from '../src/world/e18trip.js'
import { BOARD, setBoard, rng } from '../src/world/geo.js'
import { roadBedSteps } from '../src/world/ground.js'
import { surfaceSteps } from '../src/world/walk.js'
import { MAPS } from '../src/world/scale.js'

let T, was
beforeAll(() => {
  was = { ...BOARD }; setBoard(MAPS.main)
  T = createTrip({ mainEdge: () => 7.5, rnd: rng(4) })
  for (let s = 0; s <= LEN; s += 500) for (let k = 0; k < 20000; k++) { if (T.work(s, 1) && T.ready(s, 300)) break }
}, 60000)
afterAll(() => setBoard(was))

test('every piece is built, a little at a time, and the board is left as it was', () => {
  expect(T.ready(LEN / 2, LEN)).toBe(true)
  expect(BOARD.x0).toBe(MAPS.main.x0); expect(BOARD.z1).toBe(MAPS.main.z1)
  let meshes = 0
  T.group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.visible) return
    meshes++
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.array.length; i += 7) if (!Number.isFinite(p.array[i])) throw new Error('not finite: ' + o.name)
  })
  expect(meshes).toBeGreaterThan(100)
})
// runs the steps through, counting them
const count = steps => { let n = 1, r = steps.next(); while (!r.done) { n++; r = steps.next() } return { n, value: r.value } }
test('the plan and the scene are set up in many small steps, with the same result as in one go', () => {
  const opts = { mainEdge: () => 7.5 }, { n, value: plan } = count(tripSteps(opts)), whole = buildTrip(opts)
  expect(n).toBeGreaterThan(120)
  expect(plan.N).toEqual(whole.N); expect(plan.houses).toEqual(whole.houses); expect(plan.signs).toEqual(whole.signs)
  for (let s = 100; s < LEN; s += 700) for (const u of [-60, -9, 0, 14, 60]) {
    const p = along(s), x = p.x - p.dz * u, z = p.z + p.dx * u
    expect(plan.ground(x, z)).toBe(whole.ground(x, z)); expect(plan.land.roadD(x, z)).toBe(whole.land.roadD(x, z))
  }
  // (and the scene's own on top of the plan's: the pictures, the forest, the cars, the surface driven on)
  const scene = count(createTripSteps({ ...opts, rnd: rng(4) }))
  expect(scene.n).toBeGreaterThan(n + 20)
  const p = along(6000)
  expect(scene.value.surface.at(p.x, p.z)).toBeCloseTo(T.surface.at(p.x, p.z), 6)
})
test('one long street is laid in steps too, not only one street at a time', () => {
  const line = Array.from({ length: 5001 }, (_, i) => Object.assign([i * 4, 0], { y: 5, w: 10 })), street = { line, w: 10 }
  expect(count(roadBedSteps([street])).n).toBeGreaterThan(40)
  expect(count(surfaceSteps({ ground: () => 0, roads: [street] })).n).toBeGreaterThan(20)
})
test('the ground has a picture for every stretch, each painted, and the next takes over where one ends', () => {
  const mats = new Set()
  T.group.traverse(o => { const t = o.material?.map; if (o.isMesh && t?.isDataTexture && t.image.width === 4096) mats.add(o.material) })
  expect(mats.size).toBe(PICTURES)
  for (const m of mats) { const d = m.map.image.data; let grey = 0; for (let i = 0; i < d.length; i += 4004) if (d[i] === 120 && d[i + 1] === 120 && d[i + 2] === 120) grey++; expect(grey).toBeLessThan(d.length / 4004 / 20) }
  const uvs = s => { const u = landPiece(s, s + 100, T.plan.ground).uv; return [u[0], u.at(-2)] }, wide = PICTURE + 2 * PAST
  expect(uvs(PICTURE - 100)[1]).toBeCloseTo((PICTURE + PAST) / wide, 5); expect(uvs(PICTURE)[0]).toBeCloseTo(PAST / wide, 5)
  expect(uvs(LEN + PAST - 100)[1]).toBeCloseTo(1, 5)
})
test('the land faces up and the rock faces the road', () => {
  const a = landPiece(3000, 3100, T.plan.ground)
  for (let i = 1; i < a.nor.length; i += 3) expect(a.nor[i]).toBeGreaterThan(0)
  const [i, j, k] = a.idx, v = n => new THREE.Vector3(a.pos[n * 3], a.pos[n * 3 + 1], a.pos[n * 3 + 2])
  expect(v(j).sub(v(i)).cross(v(k).sub(v(i))).y).toBeGreaterThan(0)
  for (const side of [-1, 1]) {
    const c = sections[side < 0 ? 0 : 1].find(c => c.kind === 'cliff'), s = (c.from + c.to) / 2, r = rockFace(s - 15, s + 15, side), p = along(s)
    let n = 0, towards = 0
    for (let t = 0; t < r.pos.length; t += 9) {
      const A = new THREE.Vector3(...r.pos.slice(t, t + 3)), B = new THREE.Vector3(...r.pos.slice(t + 3, t + 6)), C = new THREE.Vector3(...r.pos.slice(t + 6, t + 9))
      const N = B.clone().sub(A).cross(C.clone().sub(A)), out = (-p.dz * N.x + p.dx * N.z) * side
      n++; if (out < 0 || N.y > 0) towards++
    }
    expect(towards / n).toBeGreaterThan(.95)
  }
})
test('a sign shows its text only to approaching traffic and has a plain back', () => {
  T.group.updateMatrixWorld(true)
  const signs = T.group.getObjectsByProperty('name', 'signs').flatMap(g => g.children)
  expect(signs.length).toBe(T.plan.signs.length)
  for (const q of T.plan.signs) {
    const sign = signs.find(g => g.position.x === q.x && g.position.z === q.z)
    const centre = sign.position.clone().add(new THREE.Vector3(0, 4.4, 0))
    for (const way of [1, -1]) {
      const dir = new THREE.Vector3(q.dx * way, 0, q.dz * way)
      const ray = new THREE.Raycaster(centre.clone().addScaledVector(dir, -10), dir)
      const hits = ray.intersectObject(sign)
      expect(hits.length).toBeGreaterThan(0)
      expect(!!hits[0].object.material.map).toBe(way === 1)
      if (way < 0) expect(hits.some(h => h.object.material.map)).toBe(false)
    }
  }
})
test('the drawn bridge spans the water and every landmark has a solid footprint', () => {
  T.group.updateMatrixWorld(true)
  const water = T.group.getObjectByName('hydro').children[0]
  for (const s of [RIVER - 70, RIVER - 30, RIVER, RIVER + 30, RIVER + 70]) {
    const { x, z } = across(s, 5.3)
    const ray = new THREE.Raycaster(new THREE.Vector3(x, roadY(s) + 10, z), new THREE.Vector3(0, -1, 0))
    const hits = ray.intersectObject(T.group)
    expect(hits[0].point.y).toBeCloseTo(roadY(s), 1)
    if (Math.abs(s - RIVER) < 35) expect(hits.find(h => h.object === water).distance).toBeGreaterThan(15)
  }
  for (const site of T.plan.sights) {
    expect(T.group.getObjectsByProperty('name', site.kind).length).toBe(1)
    expect(T.solids.hit(site.x, site.z, .5)).toBe(true)
  }
})
test('hung on Lovisa, the same place is OFFSET away', () => {
  const p = along(6000), scene = new THREE.Scene()
  T.hang(scene, 'lovisa')
  const q = T.place(p.x - OFFSET[0], p.z - OFFSET[1])
  expect(q.s).toBeCloseTo(6000, 1); expect(q.u).toBeCloseTo(0, 1)
  scene.updateMatrixWorld(true)
  expect(T.group.getWorldPosition(new THREE.Vector3()).x).toBeCloseTo(-OFFSET[0], 3)
  T.hang(scene, 'main'); expect(T.place(p.x, p.z).s).toBeCloseTo(6000, 1)
})
test('a frame of it moves the cars and grows the forest', () => {
  const p = along(3000), eye = new THREE.Vector3(p.x, roadY(3000) + 2, p.z), target = eye.clone().add(new THREE.Vector3(8, 0, 0))
  const rotor = T.group.getObjectByName('wind').children[0], start = rotor.rotation.x
  for (let i = 0; i < 40; i++) T.update(1 / 30, { eye, target, dist: 8, night: 1, player: { s: 3000, u: 5.3, v: 20 } })
  expect(rotor.rotation.x).toBeGreaterThan(start)
  // (almost nobody at night, and more by day)
  const about = () => T.traffic.cars.filter(c => c.on).length, dark = about()
  expect(dark).toBeGreaterThan(0); expect(dark).toBeLessThanOrEqual(2)
  for (let i = 0; i < 40; i++) T.update(1 / 30, { eye, target, dist: 8, night: 0, player: { s: 3000, u: 5.3, v: 20 } })
  expect(about()).toBeGreaterThan(dark)
  expect(T.forest.count).toBeGreaterThan(100)
  expect(T.surface.at(p.x, p.z)).toBeCloseTo(roadY(3000), 1)
})
test('what is far behind is let go, all of it when the road is left, and it builds again', () => {
  const p = along(3000), eye = new THREE.Vector3(p.x, roadY(3000) + 2, p.z), view = { eye, target: eye, dist: 8, night: 0, player: null, ms: 50 }
  T.update(1 / 60, view)
  expect(T.ready(3000, 2000)).toBe(true); expect(T.built).toBeLessThan(16)
  let freed = 0
  T.group.traverse(o => o.geometry?.addEventListener('dispose', () => freed++))
  T.free()
  expect(T.built).toBe(0); expect(T.forest.count).toBe(0); expect(freed).toBeGreaterThan(100)
  for (let i = 0; i < 400 && !T.ready(3000, 300); i++) T.update(1 / 60, view)
  expect(T.ready(3000, 300)).toBe(true)
})
