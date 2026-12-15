// The high-detail set's streaming in the game (assets-hd/manager.js), headless: nothing is done while the camera is up
// on the map, cells near it are built a few milliseconds a frame, the swap's dial rises only when they are all there,
// they are freed when the camera has gone, and the old materials take part in the swap.
import './canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { readFileSync } from 'node:fs'
import * as THREE from 'three/webgpu'
import { createHd, CELL, ACTIVE, FAR, KEEP } from '../src/assets-hd/manager.js'
import { swapUniforms } from '../src/assets-hd/swap.js'
import { standardMat } from '../src/world/material.js'
import { carGeo } from '../src/assets/vehicles/car.js'
import { MODELS } from '../src/assets/vehicles/models.js'
import { MAT } from '../src/world/kit.js'

// the swap's uniforms are shared module state: put them back so later test files see the defaults
const saved = {}
beforeAll(() => { for (const k of ['near', 'far', 'blend']) saved[k] = swapUniforms[k].value; saved.focus = swapUniforms.focus.value.clone() })
afterAll(() => { for (const k of ['near', 'far', 'blend']) swapUniforms[k].value = saved[k]; swapUniforms.focus.value.copy(saved.focus) })

const raw = JSON.parse(readFileSync(new URL('../src/assets-hd/area/suburb.json', import.meta.url), 'utf8'))
const { x0, z0, n } = raw.grid
const height = (x, z) => raw.ground[Math.min(n - 1, Math.max(0, Math.round(z - z0))) * n + Math.min(n - 1, Math.max(0, Math.round(x - x0)))]
const centre = [(raw.box[0] + raw.box[2]) / 2, (raw.box[1] + raw.box[3]) / 2]

function setup(canPlant) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 1000)
  // an old set to hand over: one house mesh in the game's own material
  const oldMat = standardMat({ color: 0xaa8866 }), old = new THREE.Group(), blockMat = standardMat({ color: 0xffffff })
  const oldMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), oldMat), blocks = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), blockMat)
  blocks.name = 'blocks-solid'; old.add(oldMesh, blocks)
  const plantCalls = []
  const hd = createHd({
    scene, camera, ground: height,
    houses: () => raw.houses.map(h => ({ ...h })),
    roads: () => roadsOnce ??= raw.roads.map(r => ({ ...r })),
    plant: (ci, cj) => { plantCalls.push([ci, cj]); return raw.trees.filter(t => Math.floor(t.x / 128) === ci && Math.floor(t.z / 128) === cj).map(t => ({ ...t })) },
    roadD: () => 50, canPlant,
    oldRoots: () => [old],
    enabled: () => true,
  })
  let roadsOnce
  return { scene, camera, hd, oldMat, blockMat, plantCalls }
}
const run = (hd, frames, dt = .016) => { for (let i = 0; i < frames; i++) hd.frame(dt) }

describe('the high-detail set streams in round the camera', () => {
  test('up on the map nothing is built, drawn or swapped', () => {
    const { camera, hd, oldMat, plantCalls } = setup()
    camera.position.set(centre[0], height(...centre) + ACTIVE + 60, centre[1])
    run(hd, 30)
    expect(hd.cells.size).toBe(0); expect(hd.group.visible).toBe(false); expect(hd.dial).toBe(0)
    expect(plantCalls.length).toBe(0)
    expect(oldMat.fx.swap).toBeUndefined()
  })

  test('coming down: the nearest cells are built first, over frames; the dial rises only when all inside the swap radius are built', () => {
    const { camera, hd, oldMat, blockMat } = setup()
    camera.position.set(centre[0], height(...centre) + 3, centre[1])
    hd.frame(.016)
    // (one frame builds a little, not everything: the budget)
    const first = [...hd.cells.values()].filter(c => c.done).length, total = hd.cells.size
    expect(total).toBeGreaterThan(4)
    expect(first).toBeLessThan(total)
    expect(hd.dial).toBe(0)
    let frames = 1
    while (hd.dial < 1 && frames < 4000) { hd.frame(.016); frames++ }
    expect(hd.dial).toBe(1)
    // (and it stays up: it once fell a step whenever it had just reached the top)
    for (let i = 0; i < 30; i++) { hd.frame(.05); expect(hd.dial).toBe(1) }
    // every cell within the swap radius is there when the dial is up
    const cam = camera.position
    for (const c of hd.cells.values()) {
      const dx = Math.max(c.i * CELL - cam.x, 0, cam.x - (c.i + 1) * CELL), dz = Math.max(c.j * CELL - cam.z, 0, cam.z - (c.j + 1) * CELL)
      if (Math.hypot(dx, dz) < FAR) expect(c.done).toBe(true)
    }
    expect(hd.group.visible).toBe(true)
    // the old houses, blocks and trees take part
    expect(oldMat.fx.swap).toBeDefined(); expect(blockMat.fx.swap).toBeDefined()
    expect(swapUniforms.blend.value).toBe(1)
  })

  test('what is built is the area round the camera: houses, road pieces, trees, ground cover', () => {
    const { camera, hd } = setup()
    camera.position.set(centre[0], height(...centre) + 3, centre[1])
    let f = 0; while (hd.dial < 1 && f++ < 4000) hd.frame(.016)
    const names = new Set(); let tris = 0
    hd.group.traverse(o => { if (o.name) names.add(o.name.split(':')[0]); if (o.isMesh && !o.isInstancedMesh) tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 })
    for (const k of ['hd houses', 'hd road', 'hd trees', 'hd cover']) expect(names.has(k)).toBe(true)
    expect(tris).toBeGreaterThan(20000)
  })

  test('a flight away: the dial drops at once (the old set stays), far cells are freed, and a long time up frees everything', () => {
    const { camera, hd } = setup()
    camera.position.set(centre[0], height(...centre) + 3, centre[1])
    let f = 0; while (hd.dial < 1 && f++ < 4000) hd.frame(.016)
    // (carried 300 units away at the same height: the cells there are not built, so the dial falls)
    camera.position.x += 300
    hd.frame(.016)
    expect(hd.dial).toBeLessThan(1)
    const cam = camera.position
    for (const c of hd.cells.values()) {
      const dx = Math.max(c.i * CELL - cam.x, 0, cam.x - (c.i + 1) * CELL), dz = Math.max(c.j * CELL - cam.z, 0, cam.z - (c.j + 1) * CELL)
      expect(Math.hypot(dx, dz)).toBeLessThanOrEqual(KEEP)
    }
    // up on the map for a long time
    camera.position.y += ACTIVE + 100
    run(hd, 2000, .05)
    expect(hd.cells.size).toBe(0); expect(hd.group.visible).toBe(false)
  })

  test('a street is built piece by piece, each piece once', () => {
    const { camera, hd } = setup()
    camera.position.set(centre[0], height(...centre) + 3, centre[1])
    let f = 0; while (hd.dial < 1 && f++ < 4000) hd.frame(.016)
    // (no cell is built twice: a cell's group is attached once)
    const seen = new Set()
    for (const c of hd.cells.values()) { expect(seen.has(c.group)).toBe(false); seen.add(c.group) }
  })

  test('the cars: each instanced mesh of the old car gets a twin of the new car on its matrices and colours; the old car dissolves with its own material', () => {
    const { scene, camera, hd } = setup()
    const shared = standardMat({ vertexColors: true }), road = new THREE.InstancedMesh(carGeo, shared, 6), other = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shared, 2)
    for (let i = 0; i < 6; i++) road.setColorAt(i, new THREE.Color(0xc8312a))
    scene.add(road, other)
    camera.position.set(centre[0], height(...centre) + 3, centre[1])
    run(hd, 5)
    const twins = scene.children.filter(c => c.name === 'hd cars')
    expect(twins.length).toBe(2)
    const [paint, rest] = twins
    expect(paint.instanceMatrix).toBe(road.instanceMatrix); expect(rest.instanceMatrix).toBe(road.instanceMatrix)
    expect(paint.instanceColor).toBe(road.instanceColor); expect(rest.instanceColor).toBeNull()
    expect(paint.count).toBe(6)
    // the old car has a material of its own that dissolves; what else used the shared one does not
    expect(road.material).not.toBe(shared); expect(road.material.fx.swap).toBeDefined(); expect(shared.fx.swap).toBeUndefined()
    expect(twins.every(t => t.visible)).toBe(true)
    // each mesh is twinned once, however often the scene is looked through
    run(hd, 400, .05)
    expect(scene.children.filter(c => c.name === 'hd cars').length).toBe(2)
    // up on the map the twins are put away
    camera.position.y += ACTIVE + 100
    run(hd, 100, .05)
    expect(twins.every(t => !t.visible)).toBe(true)
  })

  test('the single vehicles: a twin in the group of each old part (vehicle, trailer, tipper), the old bodies dissolve on copies, the paint follows the old one', () => {
    const { scene, camera, hd } = setup()
    const bus = MODELS.buss(), tanker = MODELS.lastbil(0), tipper = MODELS.dumper(2), plain = MODELS.traktor()
    scene.add(bus, tanker, tipper, plain)
    const sharedBefore = MAT.vcShiny
    camera.position.set(centre[0], height(...centre) + 3, centre[1])
    run(hd, 5)
    const mine = g => g.children.filter(c => c.name.startsWith('hd '))
    expect(mine(bus).length).toBeGreaterThan(1)
    expect(mine(tanker).length).toBeGreaterThan(0); expect(mine(tanker.userData.trailer).length).toBeGreaterThan(0)
    expect(mine(tipper).length).toBeGreaterThan(0); expect(mine(tipper.userData.bed).length).toBeGreaterThan(0)
    expect(mine(plain).length).toBe(0)
    // the old bodies have their own dissolving material; the shared one is untouched
    for (const g of [bus, tanker, tanker.userData.trailer, tipper, tipper.userData.bed]) {
      const body = g.children.find(c => c.isMesh && !c.name.startsWith('hd ') && c.material.fx?.swap)
      expect(body).toBeDefined(); expect(body.material).not.toBe(sharedBefore)
    }
    expect(sharedBefore.fx.swap).toBeUndefined()
    // the tipper's new paint is its own colour, and red when it plays for Jokerit
    const col = tipper.userData.hdPaint.material.color.getHex()
    expect(mine(tipper).some(m => m.material.color.getHex() === col)).toBe(true)
    const badge = mine(tipper.userData.bed).map(m => m.geometry)
    tipper.userData.setSponsor(true)
    expect(mine(tipper.userData.bed).some(m => !badge.includes(m.geometry))).toBe(true)
    expect(mine(tipper).some(m => m.material.color.getHex() === 0xa8231d)).toBe(true)
    // each vehicle is twinned once, and put away up on the map
    const nBus = mine(bus).length, nTanker = mine(tanker).length
    run(hd, 400, .05)
    expect(mine(bus).length).toBe(nBus); expect(mine(tanker).length).toBe(nTanker)
    camera.position.y += ACTIVE + 100
    run(hd, 100, .05)
    expect(mine(tanker).every(t => !t.visible)).toBe(true)
  })
})

test('streamed cells respect the terrain exclusion for all ground cover', () => {
  const { camera, hd } = setup(() => false)
  camera.position.set(centre[0], height(...centre) + 2, centre[1])
  run(hd, 100)
  expect(hd.group.children.length).toBeGreaterThan(0)
  for (const cell of hd.group.children) expect(cell.userData.drawables.cover.children).toHaveLength(0)
})
