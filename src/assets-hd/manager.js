// The high-detail set in the game (src/assets-hd/README.md): streams it in round the camera and swaps it with the old
// assets as the view comes down from the map, with no pop. Nothing runs or is built while the camera is high above the
// ground (the map): the work starts when it comes within ACTIVE of it, and stops, and frees the memory, a while after
// it leaves.
//
//   cells    the world is cut into CELL squares; the ones near the camera are built, nearest first, a few milliseconds a
//            frame (a generator a cell: its houses, its pieces of road, its trees, its ground cover), and freed when
//            the camera has gone far from them. One mesh a material a cell.
//   swap     the old houses and the forest's trees hand over to the new ones by distance from the camera (swap.js):
//            every pixel belongs to exactly one set. The old surfaces that the new ones only lie on top of (the roads)
//            stay drawn: the new road is a skin over the old one that dissolves in by the same rule.
//   blend    the swap's dial rises only when every cell inside the swap radius is built, so a pixel is never given up
//            by the old set before the new one is there to take it; it falls back to 0 when the camera moves faster
//            than the cells come (a flight), and the old set simply stays.
//
// createHd(o): o = { scene, camera, ground(x, z), houses() (the records the old houses are drawn from), roads()
// ([{ type, w, pts: [[x, z, y]] }]), plant(ci, cj, CHUNK) (the forest's trees of a 128-unit chunk), roadD(x, z), oldRoots()
// (the old groups whose materials take part), snowify(group) (winter's treatment of new materials), enabled(), stream (the
// frame's shared streaming time: world/stream.js; optional) }
import * as THREE from 'three/webgpu'
import { hdMaterials } from './materials.js'
import { buildNewSteps } from './area.js'
import { hasModel } from './building.js'
import { roadPieces } from './road.js'
import { trafficCar } from './car.js'
import { carGeo } from '../assets/vehicles/car.js'
import { MAT } from '../world/kit.js'
import { VEHICLES } from './vehicles.js'
import { swapUniforms, takePart } from './swap.js'
import { createCost } from '../world/stream.js'

export const CELL = 64
// the camera's height above the ground under which the set starts to be prepared, the swap's radii, how far round the
// camera cells are built and how far they are kept
export const ACTIVE = 150, NEAR = 24, FAR = 60, BUILD = FAR + CELL * .75, KEEP = BUILD + CELL * 1.25
const BUDGET_MS = 3, IDLE_FREE_S = 20, TREE_CHUNK = 128

const key = (i, j) => i + ',' + j
const cellOf = v => Math.floor(v / CELL)

export function createHd(o) {
  const group = new THREE.Group(); group.name = 'hd'; group.visible = false
  o.scene.add(group)
  const cells = new Map()              // key → { i, j, group, gen, done }
  let index = null, roadsSeen = null   // houses and road pieces by cell
  let M = null, swapped = false, dial = 0, idle = 0, work = null, scanT = 1e9, carModel = null
  const cars = []                      // [{ old, twins }]: each instanced mesh of the old car, and the new cars drawn with it
  const seenCars = new WeakSet()
  const vehicleModels = new Map()      // userData.hdKind → Map(material → geometry), built on first sight and shared by every vehicle of the kind
  const treeCache = new Map()          // forest chunk → its trees (a small LRU)
  const camCell = new THREE.Vector2()
  // (what a cell's step is expected to take)
  const stepCost = createCost(2)

  // ---------- what is where ----------
  function indexAll() {
    const roads = o.roads()
    if (index && roadsSeen === roads) return index
    for (const c of cells.values()) drop(c)
    cells.clear(); roadsSeen = roads
    const houses = new Map(), grid = new Map(), signs = new Map(), add = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v) }
    for (const h of o.houses()) if (hasModel(h)) add(houses, key(cellOf(h.x), cellOf(h.z)), h)
    for (const sg of o.signs?.() ?? []) add(signs, key(cellOf(sg.x), cellOf(sg.z)), sg)
    // roads: each by the cells its raw points touch (a cheap grid; the smoothed samples are only made for the cells wanted)
    roads.forEach((r, n) => { const seen = new Set(); for (const p of r.pts) { const k = key(cellOf(p[0]), cellOf(p[1])); if (!seen.has(k)) { seen.add(k); add(grid, k, n) } } })
    return index = { houses, roads: grid, list: roads, signs }
  }
  const treesOf = (ci, cj) => {
    const k = key(ci, cj)
    let t = treeCache.get(k)
    if (t) { treeCache.delete(k); treeCache.set(k, t); return t }
    t = o.plant(ci, cj); treeCache.set(k, t)
    if (treeCache.size > 12) treeCache.delete(treeCache.keys().next().value)
    return t
  }

  // ---------- building a cell (a generator: it yields between its parts so a frame can stop in the middle) ----------
  function* build(c) {
    const ix = index, x0 = c.i * CELL, z0 = c.j * CELL, x1 = x0 + CELL, z1 = z0 + CELL
    const ground = o.ground
    const near = k => { const out = []; for (let i = c.i - 1; i <= c.i + 1; i++) for (let j = c.j - 1; j <= c.j + 1; j++) out.push(...(ix.houses.get(key(i, j)) ?? [])); return k ? out.filter(k) : out }
    const mine = ix.houses.get(key(c.i, c.j)) ?? []
    yield
    // its pieces of road
    const roads = [], seen = new Set()
    for (let i = c.i - 1; i <= c.i + 1; i++) for (let j = c.j - 1; j <= c.j + 1; j++) for (const n of ix.roads.get(key(i, j)) ?? []) if (!seen.has(n)) {
      seen.add(n)
      const r = ix.list[n]
      for (const p of roadPieces(r)) if (p.x >= x0 && p.x < x1 && p.z >= z0 && p.z < z1) roads.push({ ...r, i0: p.i0, i1: p.i1 })
    }
    yield
    // its trees: the forest's own, from the chunks that cover it
    const trees = []
    for (let ci = Math.floor(x0 / TREE_CHUNK); ci <= Math.floor((x1 - .001) / TREE_CHUNK); ci++) for (let cj = Math.floor(z0 / TREE_CHUNK); cj <= Math.floor((z1 - .001) / TREE_CHUNK); cj++)
      for (const t of treesOf(ci, cj)) if (t.x >= x0 && t.x < x1 && t.z >= z0 && t.z < z1) trees.push({ ...t, y: ground(t.x, t.z) })
    yield
    const around = near()
    const data = {
      box: [x0, z0, x1, z1], houses: mine.map(h => ({ ...h, kind: h.kind ?? 'garage', y: h.y ?? ground(h.x, h.z) })), roads, trees, height: ground, roadD: o.roadD, canPlant: o.canPlant, signs: ix.signs.get(key(c.i, c.j)) ?? [], face: o.face,
      inHouse: (x, z, r = 0) => around.some(h => { const cs = Math.cos(h.a), sn = Math.sin(h.a), dx = x - h.x, dz = z - h.z, u = dx * cs - dz * sn, v = dx * sn + dz * cs; return Math.abs(u) < h.w / 2 + r && Math.abs(v) < h.d / 2 + r }),
    }
    const g = yield* buildNewSteps(data, { density: .5, seed: c.i * 7919 + c.j * 104729 })
    yield
    c.group = g; group.add(g)
    o.snowify?.(g)
    c.done = true
  }
  function drop(c) {
    if (c.group) {
      group.remove(c.group)
      // (the models and materials are shared; what the cell made for itself is its houses' and roads' meshes and the instance buffers)
      c.group.traverse(m => { if (m.isMesh && !m.userData.shared) { m.geometry?.dispose?.(); m.dispose?.() } })
    }
    c.gen = null
  }

  const hide = () => { group.visible = false; for (const c of cars) for (const t of c.twins) t.visible = false }

  // ---------- each frame ----------
  const _p = new THREE.Vector3()
  function frame(dt) {
    if (o.enabled && !o.enabled()) { if (group.visible) clear(); return }
    const cam = o.camera.position, alt = cam.y - o.ground(cam.x, cam.z)
    if (alt > ACTIVE) {
      // (up on the map: nothing is drawn or done; after a while the cells are freed)
      if (group.visible || cells.size) { idle += dt; dial = Math.max(0, dial - dt * 2); swapUniforms.blend.value = dial; if (dial === 0) hide(); if (idle > IDLE_FREE_S) clear() }
      return
    }
    idle = 0
    if (!M) { M = hdMaterials() }
    indexAll()  // (before any cell: a changed road network drops the cells made from the old one)
    if (!swapped) { swapOld(); swapped = true }
    group.visible = true
    scanT += dt
    if (scanT > 3) { scanT = 0; scanCars() }
    for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; if (!c.old.parent) { cars.splice(i, 1); continue } for (const t of c.twins) t.visible = true }
    camCell.set(cellOf(cam.x), cellOf(cam.z))
    swapUniforms.focus.value.copy(cam); swapUniforms.near.value = NEAR; swapUniforms.far.value = FAR
    // the cells wanted, nearest first, and the ones kept
    const want = [], R = Math.ceil(BUILD / CELL) + 1
    for (let i = camCell.x - R; i <= camCell.x + R; i++) for (let j = camCell.y - R; j <= camCell.y + R; j++) {
      const d = rectDist(cam.x, cam.z, i, j)
      if (d < BUILD) want.push({ i, j, d })
    }
    want.sort((a, b) => a.d - b.d)
    for (const [k, c] of cells) if (rectDist(cam.x, cam.z, c.i, c.j) > KEEP) { drop(c); cells.delete(k) }
    // the cells' work, a few milliseconds a frame: a step (a house, a road, ...) started only when what it is expected
    // to take fits in the frame's streaming time (o.stream: world/stream.js), else within BUDGET_MS
    const t0 = performance.now()
    let ready = true, full = false
    for (const w of want) {
      const k = key(w.i, w.j)
      let c = cells.get(k)
      if (!c) cells.set(k, c = { i: w.i, j: w.j, group: null, gen: null, done: false })
      if (c.done) continue
      if (w.d < FAR + 8) ready = false
      if (full) continue
      c.gen ??= build(c)
      work = c
      while (!c.done) {
        if (o.stream ? !o.stream.can('hd', stepCost.ms) : performance.now() - t0 >= BUDGET_MS) { full = true; break }
        const ts = performance.now(), end = c.gen.next().done, took = performance.now() - ts
        stepCost.took(took); o.stream?.spend('hd', took)
        if (end) break
      }
    }
    work = null
    // the dial: up when everything the swap reaches is there, down at once when not
    const target = ready ? 1 : 0
    dial = target ? Math.min(1, dial + dt * 1.4) : Math.max(0, dial - dt * 3)
    swapUniforms.blend.value = dial
  }
  const rectDist = (x, z, i, j) => { const dx = Math.max(i * CELL - x, 0, x - (i + 1) * CELL), dz = Math.max(j * CELL - z, 0, z - (j + 1) * CELL); return Math.hypot(dx, dz) }

  // the cars: every instanced mesh of the old car (the traffic, the parked ones) gets a twin, the new car drawn at the same
  // places, sharing the old one's matrices and colours (no work per car per frame), the two swapped by the dissolve
  function scanCars() {
    o.scene.traverse(m => {
      if (m.userData.hdKind && !seenCars.has(m) && VEHICLES[m.userData.hdKind]) { seenCars.add(m); twinVehicle(m); return }
      if (!m.isInstancedMesh || m.geometry !== carGeo || seenCars.has(m) || !m.parent) return
      seenCars.add(m)
      if (!carModel) { carModel = trafficCar(M); takePart(M.carPaint, 'hd'); takePart(M.carRest, 'hd') }
      // (its own copy of the old material: the others that use it have no new model and must not dissolve)
      m.material = m.material.clone(); takePart(m.material, 'old')
      const twins = [[carModel.paint, M.carPaint, true], [carModel.rest, M.carRest, false]].map(([geo, mat, tint]) => {
        const t = new THREE.InstancedMesh(geo, mat, m.count)
        t.instanceMatrix = m.instanceMatrix
        if (tint) t.instanceColor = m.instanceColor
        t.position.copy(m.position); t.quaternion.copy(m.quaternion); t.scale.copy(m.scale)
        t.frustumCulled = m.frustumCulled; t.castShadow = false; t.receiveShadow = true; t.raycast = () => {}
        t.userData.dynamic = m.userData.dynamic; t.name = 'hd cars'
        m.parent.add(t); return t
      })
      cars.push({ old: m, twins })
    })
  }

  // a single vehicle (a bus, a lorry: a group with userData.hdKind, VEHICLES): its twin is meshes under the same groups (the
  // vehicle's, its trailer's, its tipper's), so it moves, tips and fades with them; the old bodies' material becomes its own
  // copy that dissolves (their lamps, beams and displays stay the old ones, which the new bodies leave uncovered). The paint
  // follows the old paint mesh's colour: one copy of the paint material a colour.
  const tints = new Map()
  const tint = c => { let m = tints.get(c); if (!m) { m = M.carPaint.clone(); m.color.set(c); takePart(m, 'hd'); tints.set(c, m) } return m }
  const JOKERIT_RED = 0xa8231d
  function modelFor(kind, jokerit) {
    const key = jokerit ? 'dumper-jokerit' : kind
    let model = vehicleModels.get(key)
    if (!model) {
      model = VEHICLES[kind](M, jokerit); vehicleModels.set(key, model)
      for (const part of Object.values(model)) for (const mat of part.keys()) takePart(mat, 'hd')
    }
    return model
  }
  function twinVehicle(g) {
    const kind = g.userData.hdKind, model = modelFor(kind, g.userData.jokerit)
    const old = g.userData.hdPaint, colour = () => g.userData.jokerit ? JOKERIT_RED : old?.material.color.getHex() ?? 0xffffff
    const twins = [], parts = []
    for (const [name, host] of [['root', g], ['trailer', g.userData.trailer], ['bed', g.userData.bed]]) {
      if (!model[name] || !host) continue
      for (const body of host.children) if (body.isMesh && body.material === MAT.vcShiny && !body.userData.revLamp) { body.material = body.material.clone(); takePart(body.material, 'old') }
      for (const [mat, geo] of model[name]) {
        const t = new THREE.Mesh(geo, mat === M.carPaint ? tint(colour()) : mat)
        t.castShadow = false; t.receiveShadow = true; t.raycast = () => {}; t.name = 'hd ' + kind; t.userData.noSnow = true
        if (g.userData.setSponsor) parts.push({ t, name, mat })
        host.add(t); twins.push(t)
      }
    }
    if (old) takePart(old.material, 'old')
    // (a dump truck that changes club: Jokerit's cab is red, the other clubs' take the truck's own colour)
    const sponsor = g.userData.setSponsor
    if (sponsor) g.userData.setSponsor = j => {
      sponsor(j)
      const next = modelFor(kind, j)
      for (const { t, name, mat } of parts) {
        t.geometry = next[name].get(mat)
        if (mat === M.carPaint) t.material = tint(colour())
      }
    }
    cars.push({ old: g, twins })
  }

  // the old assets that hand over: the houses' and the forest's materials (each once)
  function swapOld() {
    const seen = new Set()
    for (const root of o.oldRoots()) root?.traverse(m => {
      if (!m.isMesh || m.userData.noHd) return
      for (const mat of [].concat(m.material)) if (!seen.has(mat)) { seen.add(mat); takePart(mat, 'old') }
    })
  }
  function clear() {
    for (const c of cells.values()) drop(c)
    cells.clear(); hide(); dial = 0; swapUniforms.blend.value = 0; idle = 0
  }
  function dispose() { clear(); o.scene.remove(group) }
  return { frame, dispose, group, cells, get dial() { return dial }, get busy() { return !!work }, clear }
}
