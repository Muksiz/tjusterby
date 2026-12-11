// Headless tests for the issue #173 performance optimizations:
// waterSheet greedy 2D quad merging, road baking & InstancedMesh merging + quality toggle,
// gravel road mesh & shadow reduction, winter shader summer guard & live snow drawRange,
// particle idle upload skipping & quality rate scaling, tanker shadow proxies & AABB raycasting,
// and vehicle close-up detail LOD live toggling.
import './canvas-stub.js'
import { describe, test, expect, afterAll } from 'bun:test'
import { readFileSync, existsSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import * as THREE from 'three'
import { waterSheet, NONE } from '../src/simple/water.js'
import { bake, buildRoads } from '../src/simple/roads.js'
import { createRoadLayer } from '../src/world/roadmesh.js'
import { roadLand } from '../src/simple/land.js'
import { streets } from '../src/world/roadgraph.js'
import { BOARD, setBoard } from '../src/world/geo.js'
import { instanced, box } from '../src/world/kit.js'
import { snowify, buildWinter } from '../src/world/winter.js'
import { buildParticles } from '../src/world/particles.js'
import { lastbil } from '../src/assets/vehicles/tanker.js'
import { addDetail, setDetailLow, detailGeo } from '../src/assets/vehicles/detail.js'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const KEEP_BOARD = { ...BOARD }
afterAll(() => {
  setBoard(KEEP_BOARD)
  setDetailLow(false)
})

// total 2D xz area covered by triangles in a waterSheet result
function xzArea({ pos, idx }) {
  let area = 0
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3
    const ux = pos[b] - pos[a], uz = pos[b + 2] - pos[a + 2]
    const vx = pos[c] - pos[a], vz = pos[c + 2] - pos[a + 2]
    area += Math.abs(ux * vz - uz * vx) * .5
  }
  return area
}

describe('waterSheet greedy 2D quad merging', () => {
  test('reduces a 20×20 flat lake from 800 tris to 2 tris with exact height and bounds', () => {
    const L = new Int16Array(20 * 20).fill(500)
    const ws = waterSheet(L, 20, 20, 10, 20)
    expect(ws.idx.length).toBe(6)
    expect(ws.pos.length).toBe(12)
    expect(xzArea(ws)).toBeCloseTo(400, 6)
    const ys = new Map()
    for (let k = 0; k < ws.pos.length; k += 3) ys.set(ws.pos[k] + ',' + ws.pos[k + 2], ws.pos[k + 1])
    expect(ys.get('10,20')).toBeCloseTo(5, 6)
    expect(ys.get('30,20')).toBeCloseTo(5, 6)
    expect(ys.get('10,40')).toBeCloseTo(5, 6)
    expect(ys.get('30,40')).toBeCloseTo(5, 6)
  })

  test('preserves exact corner heights on steep sloped rivers and exact area on mixed water', () => {
    const L = new Int16Array(4).fill(NONE)
    L[0] = 100; L[1] = 200; L[2] = 300; L[3] = 400
    const ws = waterSheet(L, 4, 1, 0, 0)
    expect(ws.idx.length).toBe(24)
    expect(xzArea(ws)).toBeCloseTo(4, 6)
    const ys = new Map()
    for (let k = 0; k < ws.pos.length; k += 3) ys.set(ws.pos[k] + ',' + ws.pos[k + 2], ws.pos[k + 1])
    expect(ys.get('0,0')).toBeCloseTo(1, 6)
    expect(ys.get('1,0')).toBeCloseTo(1.5, 6)
    expect(ys.get('2,0')).toBeCloseTo(2.5, 6)
    expect(ys.get('3,0')).toBeCloseTo(3.5, 6)
    expect(ys.get('4,1')).toBeCloseTo(4, 6)

    // mixed flat lake + gently sloped river + NONE cutout: exact area partition
    const M = new Int16Array(12 * 10).fill(NONE)
    let waterPx = 0
    for (let j = 1; j < 9; j++) for (let i = 1; i < 11; i++) {
      if (i === 5 && j === 5) continue
      M[j * 12 + i] = i < 6 ? 300 : 300 - (i - 5)
      waterPx++
    }
    const mws = waterSheet(M, 12, 10, 0, 0)
    expect(xzArea(mws)).toBeCloseTo(waterPx, 6)
    expect(mws.idx.length / 3).toBeLessThan(waterPx)
  })

  const META = ROOT + 'public/map/simple-main/meta.json'
  test.skipIf(!existsSync(META))('drops real simple-main water.bin triangles by >85% (from 324K to <45K) with exact area', () => {
    const meta = JSON.parse(readFileSync(META, 'utf8'))
    const raw = readFileSync(ROOT + 'public/map/simple-main/' + meta.water.file)
    const buf = meta.water.deflated ? inflateSync(raw) : raw
    const levels = new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2)
    let waterPx = 0
    for (let i = 0; i < levels.length; i++) if (levels[i] !== NONE) waterPx++
    const naiveTris = waterPx * 2
    const ws = waterSheet(levels, meta.water.w, meta.water.h, meta.water.x0, meta.water.z0)
    const tris = ws.idx.length / 3
    expect(naiveTris).toBeGreaterThan(300000)
    expect(tris).toBeLessThan(45000)
    expect(1 - tris / naiveTris).toBeGreaterThan(.85)
    expect(xzArea(ws)).toBeCloseTo(waterPx, 3)
  })
})

describe('road baking, InstancedMesh merging and quality toggle', () => {
  test('bake merges InstancedMeshes of matching shape, material, shadow and detail per 512×512 square', () => {
    const root = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial({ roughness: 1 })
    const colors = [0x8f8a82, 0x77726b, 0xa7a196, 0x6b655d, 0x999288]
    // 5 separate pebble InstancedMeshes in square (0, 0)
    for (let k = 0; k < 5; k++) {
      const holder = new THREE.Group()
      holder.position.set(k * 10, 0, 5)
      const items = [0, 1, 2].map(i => ({ x: 20 + i * 2, y: 1, z: 30 + k * 4, sx: .3, sy: .2, sz: .3, color: colors[k] }))
      const im = instanced(new THREE.OctahedronGeometry(.55, 0), mat, items, { shadow: false })
      im.name = 'pebbles'
      im.userData.detail = 'pebbles'
      holder.add(im)
      root.add(holder)
    }
    // 1 pebble InstancedMesh in a different square (1, 0)
    const far = instanced(new THREE.OctahedronGeometry(.55, 0), mat, [{ x: 600, y: 1, z: 30, sx: .3, sy: .2, sz: .3, color: 0xffffff }], { shadow: false })
    far.name = 'pebbles'
    far.userData.detail = 'pebbles'
    root.add(far)

    const baked = bake(root)
    const instMeshes = baked.children.filter(c => c.isInstancedMesh)
    expect(instMeshes.length).toBe(2)

    const sq0 = instMeshes.find(m => m.userData.sq === '0,0')
    const sq1 = instMeshes.find(m => m.userData.sq === '1,0')
    expect(sq0).toBeDefined()
    expect(sq1).toBeDefined()
    expect(sq0.count).toBe(15)
    expect(sq1.count).toBe(1)
    expect(sq0.castShadow).toBe(false)
    expect(sq0.userData.detail).toBe('pebbles')
    expect(sq0.boundingSphere).not.toBeNull()

    // verify world matrix (including parent holder offset) & colors were preserved
    const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), col = new THREE.Color(), want = new THREE.Color()
    sq0.getMatrixAt(3, m4) // k=1, i=0 -> holder.x=10, item.x=20 => world x=30, z=5+34=39
    pos.setFromMatrixPosition(m4)
    expect(pos.x).toBeCloseTo(30, 5)
    expect(pos.z).toBeCloseTo(39, 5)
    sq0.getColorAt(3, col)
    want.set(colors[1])
    expect(col.r).toBeCloseTo(want.r, 4)
    expect(col.g).toBeCloseTo(want.g, 4)
    expect(col.b).toBeCloseTo(want.b, 4)
  })

  test('bake fills missing instanceColor with white when merging colored and uncolored meshes', () => {
    const root = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial()
    const a = instanced(box(1, 1, 1), mat, [{ x: 10, y: 0, z: 10, color: 0xff0000 }], { shadow: false })
    const b = instanced(box(1, 1, 1), mat, [{ x: 20, y: 0, z: 10 }], { shadow: false })
    root.add(a, b)
    const baked = bake(root)
    expect(baked.children.length).toBe(1)
    const im = baked.children[0]
    expect(im.count).toBe(2)
    const c0 = new THREE.Color(), c1 = new THREE.Color()
    im.getColorAt(0, c0); im.getColorAt(1, c1)
    expect(c0.r).toBeCloseTo(1, 4); expect(c0.g).toBeCloseTo(0, 4)
    expect(c1.r).toBeCloseTo(1, 4); expect(c1.g).toBeCloseTo(1, 4); expect(c1.b).toBeCloseTo(1, 4)
  })

  function miniNet() {
    setBoard({ x0: -200, z0: -200, x1: 400, z1: 400 })
    const pts = (x0, z0, x1, z1, n = 20) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, 2])
    return {
      nodes: {
        n0: { id: 'n0', x: 0, z: 0, y: 2, kind: 'end' },
        n1: { id: 'n1', x: 120, z: 0, y: 2, kind: 'end' },
        n2: { id: 'n2', x: 0, z: 80, y: 2, kind: 'end' },
        n3: { id: 'n3', x: 120, z: 80, y: 2, kind: 'end' },
      },
      segs: {
        sGrus: { id: 'sGrus', street: 'grus1', type: 'grus', a: 'n0', b: 'n1', pts: pts(0, 0, 120, 0, 30) },
        sE18: { id: 'sE18', street: 'e18', type: 'motorvag', a: 'n2', b: 'n3', pts: pts(0, 80, 120, 80, 30) },
      },
    }
  }

  test('gravel road surface and pebbles do not cast shadows and use simplified geometry', () => {
    const N = miniNet()
    const L = roadLand(N, streets(N), { natural: () => 2, water: () => false, wet: () => 0 })
    const parent = new THREE.Group()
    const layer = createRoadLayer(L, parent)
    const grusGroup = layer.segGroup('sGrus')
    expect(grusGroup).toBeDefined()

    const meshes = []
    grusGroup.traverse(o => { if (o.isMesh) meshes.push(o) })
    const pebbles = meshes.find(m => m.isInstancedMesh && m.userData.detail === 'pebbles')
    expect(pebbles).toBeDefined()
    expect(pebbles.name).toBe('pebbles')
    expect(pebbles.castShadow).toBe(false)
    expect(pebbles.geometry.type).toBe('OctahedronGeometry')
    const pebbleTris = (pebbles.geometry.index ? pebbles.geometry.index.count : pebbles.geometry.attributes.position.count) / 3
    expect(pebbleTris).toBe(8)

    // surface mesh (first non-instanced mesh in grus seg) casts no shadows and has much fewer tris than 0.5-step 11-pt extrusion
    const surface = meshes.find(m => !m.isInstancedMesh)
    expect(surface.castShadow).toBe(false)
    expect(surface.receiveShadow).toBe(true)
    const surfTris = (surface.geometry.index ? surface.geometry.index.count : surface.geometry.attributes.position.count) / 3
    // 120 units / 1.5 step = ~80 segments × 6 quads × 2 tris ≈ 960 tris (old: 120 / 0.5 × 10 × 2 = 4800 tris)
    expect(surfTris).toBeLessThan(1500)

    // E18 posts are tagged for quality toggling and do not cast shadows
    const e18Group = layer.segGroup('sE18')
    const posts = e18Group.children.find(m => m.isInstancedMesh && m.userData.detail === 'posts')
    expect(posts).toBeDefined()
    expect(posts.castShadow).toBe(false)
  })

  test('buildRoads setQuality(true/false) hides and shows pebbles & posts and persists across refresh', () => {
    const N = miniNet()
    const scene = new THREE.Scene()
    const roads = buildRoads(scene, N, { natural: () => 2, water: () => false, wet: () => 0 })
    const details = () => roads.group.children.filter(m => m.userData.detail === 'pebbles' || m.userData.detail === 'posts')
    const surfaces = () => roads.group.children.filter(m => !m.userData.detail)

    expect(details().length).toBeGreaterThanOrEqual(2)
    expect(details().every(m => m.visible)).toBe(true)

    roads.setQuality(true)
    expect(details().every(m => !m.visible)).toBe(true)
    expect(surfaces().every(m => m.visible)).toBe(true)

    // refresh while low quality is active preserves hidden state
    roads.refresh({ changed: ['sGrus'] })
    expect(details().length).toBeGreaterThanOrEqual(2)
    expect(details().every(m => !m.visible)).toBe(true)

    roads.setQuality(false)
    expect(details().every(m => m.visible)).toBe(true)
  })
})

describe('winter shader summer guard and live quality', () => {
  test('snowify fragment shader wraps snow work in uSnow > 0.001 || uSpot.z > 0.0 guard', () => {
    const mat = new THREE.MeshStandardMaterial({ color: 0x88aa66 })
    snowify(mat)
    const sh = {
      uniforms: {},
      vertexShader: '#include <common>\nvoid main() {\n#include <project_vertex>\n}',
      fragmentShader: '#include <common>\nvoid main() {\n#include <color_fragment>\n}',
    }
    mat.onBeforeCompile(sh)
    expect(sh.fragmentShader).toContain('if (uSnow > 0.001 || uSpot.z > 0.0)')
    expect(sh.uniforms.uSnow).toBeDefined()
    expect(sh.uniforms.uSpot).toBeDefined()
  })

  test('buildWinter allocates 5000 flakes and setQuality updates drawRange live', () => {
    const scene = new THREE.Scene()
    const water = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: 0x226688, transparent: true, opacity: .8 }))
    const w = buildWinter(scene, { water, boats: [], quality: 'high', reduce: false, spot: false })
    const flakes = scene.children.find(c => c.isPoints)
    expect(flakes).toBeDefined()
    expect(flakes.geometry.attributes.position.count).toBe(5000)
    expect(flakes.geometry.drawRange.count).toBe(5000)

    w.setQuality('low')
    expect(flakes.geometry.drawRange.count).toBe(1000)

    w.setQuality('high')
    expect(flakes.geometry.drawRange.count).toBe(5000)

    // starting on low quality initializes drawRange to 1000 while keeping 5000 capacity
    const scene2 = new THREE.Scene()
    const w2 = buildWinter(scene2, { water, boats: [], quality: 'low', reduce: false, spot: false })
    const flakes2 = scene2.children.find(c => c.isPoints)
    expect(flakes2.geometry.attributes.position.count).toBe(5000)
    expect(flakes2.geometry.drawRange.count).toBe(1000)
    w2.setQuality('high')
    expect(flakes2.geometry.drawRange.count).toBe(5000)
  })
})

describe('particles idle upload skip and quality rate scaling', () => {
  test('skips BufferAttribute needsUpdate on idle frames and updates when active or clearing', () => {
    const scene = new THREE.Scene()
    const p = buildParticles(scene, 64)
    const pts = scene.children.find(c => c.isPoints)
    const attrs = pts.geometry.attributes
    const vers = () => [attrs.position.version, attrs.size.version, attrs.alpha.version, attrs.color.version]

    // idle frames do not upload anything
    const v0 = vers()
    p.update(.016, false)
    p.update(.016, false)
    expect(vers()).toEqual(v0)

    // spawning a particle triggers upload on update
    p.puff(0, 1, 0, { life: .5 })
    p.update(.1, false)
    const vActive = vers()
    expect(vActive[0]).toBeGreaterThan(v0[0])
    expect(vActive[1]).toBeGreaterThan(v0[1])
    expect(vActive[2]).toBeGreaterThan(v0[2])
    expect(vActive[3]).toBeGreaterThan(v0[3])

    // advance past lifetime so particle dies, then next frame clears alpha to 0, then idle again
    p.update(2, true)
    p.update(.016, true) // clears alpha[i] -> 0 (uploads)
    const vCleared = vers()
    p.update(.016, true) // now completely idle: zero uploads
    p.update(.016, true)
    expect(vers()).toEqual(vCleared)
  })

  test('setQuality scales emitter spawn rate on low quality', () => {
    const run = quality => {
      const scene = new THREE.Scene()
      const p = buildParticles(scene, 64)
      p.setQuality(quality)
      p.add({ x: 0, y: 0, z: 0, rate: 20, life: 5 })
      p.update(1, false)
      const alpha = scene.children.find(c => c.isPoints).geometry.attributes.alpha.array
      let alive = 0
      for (let i = 0; i < alpha.length; i++) if (alpha[i] > 0) alive++
      return alive
    }
    const hi = run('high'), lo = run('low')
    expect(hi).toBe(20)
    expect(lo).toBe(9) // 20 * 0.45 = 9
  })
})

describe('tanker shadow proxies, fast AABB raycasting, and vehicle detail LOD toggle', () => {
  test('tanker uses lightweight shadow proxies and fast AABB raycast still hits cab and trailer', () => {
    const g = lastbil(0)
    g.position.set(100, 5, -40)
    g.rotation.y = .4
    g.updateMatrixWorld(true)

    let visShadowTris = 0, totalShadowTris = 0, proxyCount = 0
    g.traverse(o => {
      if (!o.isMesh) return
      const tris = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3
      if (o.castShadow) {
        totalShadowTris += tris
        if (o.visible) visShadowTris += tris
      }
      if (o.material?.colorWrite === false && o.material?.depthWrite === false) {
        proxyCount++
        expect(o.castShadow).toBe(true)
        expect(o.receiveShadow).toBe(false)
        expect(o.userData.noSnow).toBe(true)
        expect(o.userData.noGem).toBe(true)
      }
    })
    expect(proxyCount).toBe(2)
    expect(visShadowTris).toBe(24) // two 12-tri shadow boxes instead of 39,142 tris
    expect(totalShadowTris).toBeLessThan(100)

    // dense cab & trailer body meshes have castShadow disabled
    expect(g.children[0].castShadow).toBe(false)
    const trailerBody = g.userData.trailer.children.find(c => c.isMesh && !c.castShadow && c.material?.vertexColors)
    expect(trailerBody).toBeDefined()

    // raycast hitting cab center in world space
    const cabBox = new THREE.Box3().setFromObject(g.children[0])
    const cabCenter = cabBox.getCenter(new THREE.Vector3())
    const rc = new THREE.Raycaster()
    rc.set(cabCenter.clone().add(new THREE.Vector3(0, 30, 0)), new THREE.Vector3(0, -1, 0))
    const cabHits = rc.intersectObject(g, true)
    expect(cabHits.length).toBeGreaterThan(0)
    expect(cabHits[0].distance).toBeGreaterThan(20)
    expect(cabHits[0].distance).toBeLessThan(35)

    // raycast hitting trailer center in world space
    const trBox = new THREE.Box3().setFromObject(trailerBody)
    const trCenter = trBox.getCenter(new THREE.Vector3())
    rc.set(trCenter.clone().add(new THREE.Vector3(0, 30, 0)), new THREE.Vector3(0, -1, 0))
    const trHits = rc.intersectObject(g, true)
    expect(trHits.length).toBeGreaterThan(0)
    expect(trHits.some(h => h.object === trailerBody)).toBe(true)

    // raycast missing the tanker returns no hits
    rc.set(new THREE.Vector3(0, 30, 0), new THREE.Vector3(0, -1, 0))
    expect(rc.intersectObject(g, true).length).toBe(0)
  })

  test('setDetailLow toggles existing and newly created detail LODs live', () => {
    setDetailLow(false)
    const p1 = new THREE.Group(), p2 = new THREE.Group()
    const geo = detailGeo([box(1, 1, 1)])
    const lod1 = addDetail(p1, geo)
    expect(lod1.visible).toBe(true)

    setDetailLow(true)
    expect(lod1.visible).toBe(false)

    // LOD created while low quality is active starts hidden
    const lod2 = addDetail(p2, geo)
    expect(lod2.visible).toBe(false)

    setDetailLow(false)
    expect(lod1.visible).toBe(true)
    expect(lod2.visible).toBe(true)
  })
})

describe('low graphics quality UI glass disable', () => {
  test('style.css disables backdrop-filter and applies solid surfaces under html[data-quality=low]', () => {
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')
    expect(css).toMatch(/html\[data-quality=low\]\s+\.panel[^}]*backdrop-filter:\s*none/)
    expect(css).toMatch(/html\[data-quality=low\]\s+\.panel[^}]*background:\s*var\(--panel\)/)
    expect(css).toMatch(/html\[data-quality=low\]\s+\.tools[^}]*background:\s*var\(--glass-solid\)/)
  })
})
