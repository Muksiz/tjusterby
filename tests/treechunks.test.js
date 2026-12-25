// Merged tree-chunks and 3-tier LOD for the map (issue #171): geometry budgets, shader composition with
// snowify, deterministic packing, hierarchical super-chunk splitting without holes or double-draw, shadows,
// live quality switching, and area refresh.
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import {
  crownGeos, lod1CrownGeos, lod2CrownGeos, trunkGeo, chunkTreeMat, crownMat, wind, updateBreeze, FLEX_HEIGHT, BIRCH, LEAVES,
} from '../src/assets/nature/tree.js'
import { CHUNK, SUPER, SUPER_CELLS, superRange, treeChunkLod, packTreeChunk } from '../src/world/treechunks.js'
import { rng } from '../src/world/geo.js'
import { CROWN } from '../src/world/forest.js'
import { createForest } from '../src/world/scenery.js'
import { snowifyScene } from '../src/world/winter.js'

const triCount = g => (g.index ? g.index.count : g.attributes.position.count) / 3

// Deterministic synthetic chunk planter: grid of trees covering 128x128 with all 3 species
function mockTrees(ci, cj, step = 16) {
  const out = []
  let k = 0
  for (let dz = 8; dz < CHUNK; dz += step) {
    for (let dx = 8; dx < CHUNK; dx += step) {
      const x = ci * CHUNK + dx + ((k * 13) % 7) * .3
      const z = cj * CHUNK + dz + ((k * 29) % 7) * .3
      out.push({ x, z, kind: k % 3, s: .85 + (k % 5) * .1, a: (k * 1.1) % 6.28 })
      k++
    }
  }
  return out
}

// Check that no super-chunk and any of its 16 base children are visible at the same time
function assertNoDoubleDraw(group) {
  const visibleSupers = new Set()
  const visibleChildren = []
  for (const m of group.children) {
    if (!m.visible) continue
    if (m.userData.super) {
      const [, coord] = m.name.split(' ')
      visibleSupers.add(coord)
    } else if (m.name.startsWith('forest ')) {
      const [, coord] = m.name.split(' ')
      const [ci, cj] = coord.split(',').map(Number)
      visibleChildren.push([ci, cj])
    }
  }
  for (const [ci, cj] of visibleChildren) {
    const sk = Math.floor(ci / SUPER_CELLS) + ',' + Math.floor(cj / SUPER_CELLS)
    expect(visibleSupers.has(sk)).toBe(false)
  }
}

describe('tree assets and LOD geometries', () => {
  test('layered crowns stay within the road clearance and near geometry budget', () => {
    const crowns = crownGeos()
    for (const [kind, g] of crowns.entries()) {
      const p = g.attributes.position
      let reach = 0
      for (let i = 0; i < p.count; i++) reach = Math.max(reach, Math.hypot(p.getX(i), p.getZ(i)))
      expect(reach).toBeLessThanOrEqual(CROWN[kind] + 1e-5)
      expect(triCount(g)).toBeGreaterThan(40)
      // (a spruce's boughs are closed underneath)
      expect(triCount(g)).toBeLessThanOrEqual(kind === 0 ? 86 : 64)
    }
    expect(triCount(trunkGeo(false))).toBe(10)
    expect(triCount(trunkGeo())).toBe(16)
  })

  test('a spruce hangs together from below: no sky through its boughs, and its trunk goes up into them', () => {
    const r = rng(7)
    for (const s of [.75, 1, 1.3]) for (let k = 0; k < 12; k++) {
      const geo = packTreeChunk([{ x: k * 3.1, z: k * 7.7, kind: 0, s, a: k }], () => 0)
      // (single-sided, as it is drawn: what faces away is not seen)
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()), both = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
      const ray = new THREE.Raycaster(), from = new THREE.Vector3(), to = new THREE.Vector3()
      for (let i = 0; i < 150; i++) {
        const a = r() * 6.28, d = r.range(1, 9), b = r() * 6.28, q = r() * 2.7 * s
        // (close to the trunk from under the boughs, never from inside them)
        from.set(k * 3.1 + Math.cos(a) * d, d < 3.6 ? .3 : 1.35, k * 7.7 + Math.sin(a) * d)
        to.set(k * 3.1 + Math.cos(b) * q, r.range(1, 9) * s, k * 7.7 + Math.sin(b) * q).sub(from).normalize()
        ray.set(from, to)
        const first = ray.intersectObject(both)[0]
        if (first) expect(ray.intersectObject(mesh)[0]?.distance).toBeCloseTo(first.distance, 4)
      }
      // straight up along the trunk's side: the boughs, before its open top
      const { position: p, color } = geo.attributes
      let top = 0
      for (let i = 0; i < p.count; i++) if (color.getX(i) > color.getY(i)) top = Math.max(top, p.getY(i))
      ray.set(from.set(k * 3.1 + .35 * s, .1, k * 7.7), to.set(0, 1, 0))
      expect(ray.intersectObject(mesh)[0].point.y).toBeLessThan(top)
    }
  })

  test('shaded leaves stay on the correct side of the seasonal birch mask at every distance', () => {
    expect(crownMat().vertexColors).toBe(true)
    for (const tier of [crownGeos(), lod1CrownGeos(), lod2CrownGeos()]) {
      for (const [kind, g] of tier.entries()) {
        const light = g.attributes.color.array
        const lo = Math.min(...light), hi = Math.max(...light)
        expect(hi - lo).toBeGreaterThan(.1)
        for (const hex of LEAVES[kind]) {
          const c = new THREE.Color(hex)
          if (kind === BIRCH) {
            expect(c.r * lo).toBeGreaterThan(.15)
            expect((c.g - c.r) * lo).toBeGreaterThan(.11)
          } else expect(c.r * hi).toBeLessThan(.13)
        }
      }
    }
  })

  test('a slow seasonal breeze fades to rest in winter and when disabled', () => {
    const summer = updateBreeze(1, 0, 0, true).clone()
    const autumn = updateBreeze(1, 1, 0, true).clone()
    expect(autumn.length()).toBeGreaterThan(summer.length())
    expect(updateBreeze(1, 1, .5, true).length()).toBeCloseTo(autumn.length() / 2)
    let previous = autumn
    for (let i = 1; i <= 200; i++) {
      const b = updateBreeze(1 + i / 10, 1, 0, true)
      expect(Math.max(Math.abs(b.x), Math.abs(b.y))).toBeLessThanOrEqual(.015 * FLEX_HEIGHT)
      expect(b.distanceTo(previous)).toBeLessThan(.022)
      previous = b.clone()
    }
    expect(previous.distanceTo(autumn)).toBeGreaterThan(.01)
    expect(updateBreeze(1, 1, 1, true).length()).toBe(0)
    expect(updateBreeze(1, 1, 0, false).length()).toBe(0)
  })

  test('some trees stay sheltered and each moving crown blends the same waves from base to tip', () => {
    let still = 0
    const trees = mockTrees(0, 0)
    for (const tree of trees) {
      const sw = packTreeChunk([tree], () => 0).attributes.aSway
      let blend
      for (let i = 0; i < sw.count; i++) {
        const weight = sw.getX(i) + sw.getY(i)
        if (!weight) continue
        expect(weight).toBeLessThanOrEqual(1)
        blend ??= sw.getX(i) / weight
        expect(Math.abs(sw.getX(i) - weight * blend)).toBeLessThan(.001)
      }
      if (blend == null) still++
    }
    expect(still).toBeGreaterThan(0)
    expect(still).toBeLessThan(trees.length)
  })

  test('packing preserves the shading and turns rooted forks with the crown', () => {
    for (let kind = 0; kind < 3; kind++) {
      const at = a => packTreeChunk([{ x: 0, z: 0, s: 1, kind, a }], () => 0).attributes
      const { position: p, color, aSway } = at(0), turned = at(Math.PI / 2).position
      const greens = new Set()
      let forks = 0
      for (let i = 0; i < p.count; i++) {
        expect(turned.getX(i)).toBeCloseTo(p.getZ(i), 5)
        expect(turned.getZ(i)).toBeCloseTo(-p.getX(i), 5)
        if (color.getY(i) > color.getX(i)) greens.add(color.getY(i))
        else {
          expect(aSway.getX(i)).toBe(0)
          expect(aSway.getY(i)).toBe(0)
          if (Math.hypot(p.getX(i), p.getZ(i)) > .5) forks++
        }
      }
      expect(greens.size).toBeGreaterThan(2)
      // (a spruce's are inside its crown, and left out)
      expect(forks).toBe(kind ? 2 : 0)
    }
  })

  test('LOD 1 and LOD 2 crown geometries shrink progressively across all three species', () => {
    const l0 = crownGeos(), l1 = lod1CrownGeos(), l2 = lod2CrownGeos()
    expect(l1.length).toBe(3)
    expect(l2.length).toBe(3)
    for (let k = 0; k < 3; k++) {
      expect(triCount(l1[k])).toBeLessThanOrEqual(8)
      expect(triCount(l2[k])).toBe(4)
      expect(triCount(l1[k])).toBeLessThan(triCount(l0[k]))
      expect(triCount(l2[k])).toBeLessThan(triCount(l1[k]))
    }
  })

  test('chunkTreeMat supports live sway toggling and composes cleanly with snowify', () => {
    const near = chunkTreeMat({ sway: true })
    const far = chunkTreeMat({ sway: false })
    expect(near.userData.uSway.value).toBe(1)
    expect(far.userData.uSway.value).toBe(0)
    expect(near.customProgramCacheKey()).not.toBe(far.customProgramCacheKey())

    const sc = new THREE.Scene()
    sc.add(new THREE.Mesh(new THREE.BufferGeometry(), [near, far]))
    snowifyScene(sc)
    expect(near.customProgramCacheKey()).toContain('snow2')
    expect(far.customProgramCacheKey()).toContain('snow2')
    expect(near.customProgramCacheKey()).not.toBe(far.customProgramCacheKey())

    expect(near.fx.sway?.key).toBe('treechunk-sway')
    expect(typeof near.fx.sway?.pre).toBe('function')
    expect(near.fx.snow?.key).toBe('snow2')
    expect(wind.isUniformNode).toBe(true)

    expect(far.fx.sway?.key).toBe('treechunk')
    expect(far.fx.sway?.pre).toBeUndefined()
    expect(far.fx.snow?.key).toBe('snow2')
  })
})

describe('treeChunkLod and superRange', () => {
  test('LOD progresses 0 -> 1 -> 2 with distance, sooner on low quality, and respects camera dist cutoff', () => {
    const target = { x: 64, z: 64 }
    // High quality, close camera (dist < 950)
    expect(treeChunkLod(0, 0, target, 300, false)).toBe(0) // d = 0 <= 420
    expect(treeChunkLod(3, 0, target, 300, false)).toBe(0) // d = 384 <= 420
    expect(treeChunkLod(4, 0, target, 300, false)).toBe(1) // d = 512 <= 960
    expect(treeChunkLod(7, 0, target, 300, false)).toBe(1) // d = 896 <= 960
    expect(treeChunkLod(8, 0, target, 300, false)).toBe(2) // d = 1024 > 960
    // High quality zoomed far out (dist >= 950): no LOD 0
    expect(treeChunkLod(0, 0, target, 1000, false)).toBe(1)
    expect(treeChunkLod(8, 0, target, 1000, false)).toBe(2)

    // Low quality, close camera (dist < 500)
    expect(treeChunkLod(0, 0, target, 300, true)).toBe(0) // d = 0 <= 220
    expect(treeChunkLod(1, 0, target, 300, true)).toBe(0) // d = 128 <= 220
    expect(treeChunkLod(2, 0, target, 300, true)).toBe(1) // d = 256 <= 580
    expect(treeChunkLod(4, 0, target, 300, true)).toBe(1) // d = 512 <= 580
    expect(treeChunkLod(5, 0, target, 300, true)).toBe(2) // d = 640 > 580
    // Low quality zoomed out (dist >= 500): no LOD 0
    expect(treeChunkLod(0, 0, target, 550, true)).toBe(1)
  })

  test('superRange covers positive, negative and exact-aligned rectangles', () => {
    expect(superRange({ x0: 0, z0: 0, x1: SUPER, z1: SUPER })).toEqual({ si0: 0, sj0: 0, si1: 0, sj1: 0 })
    expect(superRange({ x0: -227, z0: -227, x1: 3182, z1: 2500 })).toEqual({ si0: -1, sj0: -1, si1: 6, sj1: 4 })
  })
})

describe('packTreeChunk', () => {
  const trees = mockTrees(1, 2, 10) // ~169 trees across all 3 species
  const yAt = (x, z) => 10 + Math.sin(x * .01) * 3 + Math.cos(z * .01) * 2

  test('packs valid attributes, unit normals, normalized Uint8 colors, tight bounds and huge tri reduction across LODs', () => {
    const g0 = packTreeChunk(trees, yAt, 0)
    const g1 = packTreeChunk(trees, yAt, 1)
    const g2 = packTreeChunk(trees, yAt, 2)
    expect(g0 && g1 && g2).toBeTruthy()

    for (const [lod, g] of [[0, g0], [1, g1], [2, g2]]) {
      const pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color, idx = g.index
      expect(pos.array).toBeInstanceOf(Float32Array)
      expect(nor.array).toBeInstanceOf(Float32Array)
      expect(col.array).toBeInstanceOf(Uint8Array)
      expect(col.normalized).toBe(true)
      expect(idx.array).toBeInstanceOf(Uint16Array)

      // Every index in range
      for (let i = 0; i < idx.count; i++) {
        expect(idx.getX(i)).toBeGreaterThanOrEqual(0)
        expect(idx.getX(i)).toBeLessThan(pos.count)
      }
      // Every normal finite and unit-length
      for (let i = 0; i < nor.count; i++) {
        const l = Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i))
        expect(l).toBeCloseTo(1, 3)
      }
      // Tight boundingBox and boundingSphere match vertex extrema
      expect(g.boundingBox).toBeTruthy()
      expect(g.boundingSphere).toBeTruthy()
      expect(g.boundingSphere.radius).toBeGreaterThan(0)
      let minY = Infinity, maxY = -Infinity
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
        expect(x).toBeGreaterThanOrEqual(g.boundingBox.min.x - 1e-4)
        expect(x).toBeLessThanOrEqual(g.boundingBox.max.x + 1e-4)
        expect(z).toBeGreaterThanOrEqual(g.boundingBox.min.z - 1e-4)
        expect(z).toBeLessThanOrEqual(g.boundingBox.max.z + 1e-4)
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
      expect(g.boundingBox.min.y).toBeCloseTo(minY, 4)
      expect(g.boundingBox.max.y).toBeCloseTo(maxY, 4)
      expect(g.userData.lod).toBe(lod)
    }

    // LOD 0 includes aSway (positive on upper crowns, 0 on trunks); LOD 1/2 omit unused aSway
    const sw = g0.attributes.aSway
    expect(sw).toBeTruthy()
    expect(sw.array).toBeInstanceOf(Uint16Array)
    expect(sw.normalized).toBe(true)
    let posSway = 0, zeroSway = 0
    for (let i = 0; i < sw.count; i++) {
      if (sw.getX(i) > 0) posSway++
      else if (sw.getX(i) === 0) zeroSway++
    }
    expect(posSway).toBeGreaterThan(0)
    expect(zeroSway).toBeGreaterThan(0)
    expect(g1.attributes.aSway).toBeUndefined()
    expect(g2.attributes.aSway).toBeUndefined()

    // Massive triangle reduction LOD 0 -> LOD 1 -> LOD 2
    const t0 = triCount(g0), t1 = triCount(g1), t2 = triCount(g2)
    expect(t1).toBeLessThan(t0 * .22)
    expect(t2).toBeLessThan(t1 * .45)
    expect(t2).toBeLessThan(t0 * .08)
    expect(g0.userData.trees).toBe(trees.length)
    expect(g1.userData.trees).toBeLessThan(g0.userData.trees)
    expect(g2.userData.trees).toBeLessThan(g1.userData.trees)
  })

  test('returns null on empty input and is deterministic across calls and super-chunk aggregation', () => {
    expect(packTreeChunk([], yAt, 0)).toBeNull()
    expect(packTreeChunk([], yAt, 2)).toBeNull()

    const a = packTreeChunk(trees, yAt, 0)
    const b = packTreeChunk(trees, yAt, 0)
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array))
    expect(Array.from(a.attributes.color.array)).toEqual(Array.from(b.attributes.color.array))
    expect(Array.from(a.index.array)).toEqual(Array.from(b.index.array))

    // Stride reduces tree count further
    const thinned = packTreeChunk(trees, yAt, 0, { stride: 2, scaleBoost: 1.15 })
    expect(thinned.userData.trees).toBeLessThan(a.userData.trees * .7)

    // Spatial hash keeps LOD 2 selection identical whether packed alone or concatenated in a super-chunk
    const c1 = mockTrees(0, 0, 16), c2 = mockTrees(1, 0, 16)
    const g1 = packTreeChunk(c1, yAt, 2), g2 = packTreeChunk(c2, yAt, 2)
    const gBoth = packTreeChunk([...c1, ...c2], yAt, 2)
    expect(gBoth.userData.trees).toBe(g1.userData.trees + g2.userData.trees)
  })
})

describe('createForest', () => {
  const rect = { x0: 0, z0: 0, x1: SUPER * 3, z1: SUPER * 3 } // 3x3 = 9 super-chunks (1536x1536)
  const yAt = () => 5

  test('pre-builds whole-map LOD 2 super-chunks, patches materials for snow, and upgrades without double-draw', () => {
    const scene = new THREE.Scene()
    let plantCalls = 0
    const plant = (ci, cj) => { plantCalls++; return mockTrees(ci, cj, 32) }
    const forest = createForest(scene, { yAt, plant, rect, low: false })

    // Both materials discovered by snowifyScene immediately before first update()
    snowifyScene(scene)
    expect(forest.materials.length).toBe(2)
    for (const m of forest.materials) {
      expect(m.userData.snow).toBe(true)
    }

    // 9 pre-built super-chunks visible right away, none casting shadows, all frustum-culled
    const initialSupers = forest.group.children.filter(m => m.visible && m.userData.super)
    expect(initialSupers.length).toBe(9)
    expect(forest.count).toBeGreaterThan(0)
    for (const m of initialSupers) {
      expect(m.castShadow).toBe(false)
      expect(m.receiveShadow).toBe(true)
      expect(m.frustumCulled).toBe(true)
    }

    // Upgrade around centre over frames, asserting zero double-draw on every frame
    const target = { x: SUPER * 1.5, z: SUPER * 1.5 }
    const cam = new THREE.PerspectiveCamera(36, 16 / 9, .5, 10000)
    cam.position.set(target.x, 220, target.z + 280)
    cam.lookAt(target.x, 5, target.z)
    cam.updateMatrixWorld()

    let guard = 0
    while (forest.update(target, 320, cam) > 0 && guard++ < 100) {
      assertNoDoubleDraw(forest.group)
      expect(forest.count).toBeGreaterThan(0)
    }
    assertNoDoubleDraw(forest.group)

    // Verify LOD 0 chunks exist near target and ONLY LOD 0 chunks cast shadows on High
    const visMeshes = forest.group.children.filter(m => m.visible)
    const lod0 = visMeshes.filter(m => m.userData.lod === 0)
    const lod1 = visMeshes.filter(m => m.userData.lod === 1)
    const lod2 = visMeshes.filter(m => m.userData.lod === 2)
    expect(lod0.length).toBeGreaterThan(0)
    expect(lod1.length).toBeGreaterThan(0)
    for (const m of lod0) {
      expect(m.castShadow).toBe(true)
      expect(m.receiveShadow).toBe(true)
      expect(m.material).toBe(forest.materials[0])
    }
    for (const m of [...lod1, ...lod2]) {
      expect(m.castShadow).toBe(false)
      expect(m.material).toBe(forest.materials[1])
    }

    // Panning slightly over cached area causes zero additional plant calls
    const beforePan = plantCalls
    forest.update({ x: target.x + 10, z: target.z }, 320, cam)
    expect(plantCalls).toBe(beforePan)
  })

  test('low quality restores every near chunk when returning after long jumps', () => {
    // Visit the forest, market and globe, then return across a 512-unit boundary.
    // Evicting a cached child while its siblings load leaves the whole block at LOD 2.
    const board = { x0: -227, z0: -227, x1: 3182, z1: 2500 }
    const plant = (ci, cj) => mockTrees(ci, cj, 32)
    const forest = createForest(new THREE.Scene(), { yAt, plant, rect: board, low: true })
    for (const [x, z] of [[2460, 1059], [1806, 324], [2044, 1963], [2570, 967]]) {
      const target = { x, z }
      while (forest.update(target, 60) > 0) {}
      const near = new Set(forest.group.children.filter(m => m.visible && m.userData.lod === 0).map(m => m.name))
      for (let ci = 0; ci < 25; ci++) for (let cj = 0; cj < 20; cj++) {
        if (treeChunkLod(ci, cj, target, 60, true) === 0) expect(near.has('forest ' + ci + ',' + cj)).toBe(true)
      }
      assertNoDoubleDraw(forest.group)
    }
  })

  test('setQuality toggles sway uniform, shadows and LOD 0 range live', () => {
    const scene = new THREE.Scene()
    const plant = (ci, cj) => mockTrees(ci, cj, 32)
    const forest = createForest(scene, { yAt, plant, rect, low: false })
    const target = { x: SUPER * 1.5, z: SUPER * 1.5 }

    while (forest.update(target, 300) > 0) {}
    const highLod0 = forest.group.children.filter(m => m.visible && m.userData.lod === 0)
    expect(highLod0.length).toBeGreaterThan(0)
    expect(forest.materials[0].userData.uSway.value).toBe(1)
    expect(highLod0.every(m => m.castShadow)).toBe(true)

    // Switch to Low live
    forest.setQuality(true)
    expect(forest.materials[0].userData.uSway.value).toBe(0)
    for (const m of forest.group.children) if (m.visible) {
      expect(m.castShadow).toBe(false)
      expect(m.receiveShadow).toBe(false)
    }
    while (forest.update(target, 300) > 0) assertNoDoubleDraw(forest.group)
    const lowLod0 = forest.group.children.filter(m => m.visible && m.userData.lod === 0)
    expect(lowLod0.length).toBeGreaterThan(0)
    expect(lowLod0.length).toBeLessThan(highLod0.length)
    for (const m of forest.group.children) if (m.visible) {
      expect(m.castShadow).toBe(false)
      expect(m.receiveShadow).toBe(false)
    }

    // Switch back to High live
    forest.setQuality(false)
    expect(forest.materials[0].userData.uSway.value).toBe(1)
    while (forest.update(target, 300) > 0) assertNoDoubleDraw(forest.group)
    const backLod0 = forest.group.children.filter(m => m.visible && m.userData.lod === 0)
    expect(backLod0.length).toBe(highLod0.length)
    expect(backLod0.every(m => m.castShadow && m.receiveShadow)).toBe(true)
  })

  test('refresh rebuilds affected chunks and super-chunks cleanly when trees change', () => {
    const scene = new THREE.Scene()
    let cleared = false
    const plant = (ci, cj) => {
      const list = mockTrees(ci, cj, 32)
      return cleared ? list.filter(t => t.x < 512 || t.x > 1024 || t.z < 512 || t.z > 1024) : list
    }
    const forest = createForest(scene, { yAt, plant, rect, low: false })
    const target = { x: 768, z: 768 }
    while (forest.update(target, 300) > 0) {}
    const before = forest.count

    cleared = true
    forest.refresh(512, 512, 1023, 1023)
    assertNoDoubleDraw(forest.group)
    while (forest.update(target, 300) > 0) assertNoDoubleDraw(forest.group)
    expect(forest.count).toBeLessThan(before)
  })

  test('works cleanly when rect is omitted', () => {
    const scene = new THREE.Scene()
    const plant = (ci, cj) => (ci >= 0 && ci < 6 && cj >= 0 && cj < 6 ? mockTrees(ci, cj, 32) : [])
    const forest = createForest(scene, { yAt, plant, low: false })
    const target = { x: 320, z: 320 }
    let steps = 0
    while (forest.update(target, 300) > 0 && steps++ < 120) assertNoDoubleDraw(forest.group)
    expect(forest.count).toBeGreaterThan(0)
    assertNoDoubleDraw(forest.group)
  })
})
