import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { roadBeds, groundAt, ROAD_UP } from '../src/world/ground.js'
import { groundOf } from '../src/world/roadland.js'
import { chunkLod, CHUNK, TERRAIN_SUPER } from '../src/world/lod.js'
import { createTerrain, chunkGeometry, regionGeometry, groundGrain } from '../src/world/terrain.js'
import { MAPS } from '../src/world/scale.js'
import { buildSky } from '../src/world/sky.js'
import { DAY_T, NIGHT_T, starLapse } from '../src/world/daytime.js'

const P = (x, z, y, w = 5) => Object.assign([x, z], { y, w })

// Helper: verify that group.children partitions the entire board's base chunks with ZERO overlap and ZERO holes
function checkCoverage(terrain, rect) {
  const ci0 = Math.floor(rect.x0 / CHUNK), cj0 = Math.floor(rect.z0 / CHUNK)
  const ci1 = Math.ceil(rect.x1 / CHUNK) - 1, cj1 = Math.ceil(rect.z1 / CHUNK) - 1
  const SUPER = Math.round(TERRAIN_SUPER / CHUNK)
  const covered = new Map()
  const add = (ci, cj) => {
    const k = ci + ',' + cj
    covered.set(k, (covered.get(k) ?? 0) + 1)
  }
  for (const m of terrain.group.children) {
    if (m.name.startsWith('super ')) {
      const s = terrain.supers.get(m.name.slice(6))
      expect(s).toBeDefined()
      expect(s.split).toBe(false)
      for (let cj = s.b0; cj <= s.b1; cj++)
        for (let ci = s.a0; ci <= s.a1; ci++) add(ci, cj)
    } else if (m.name.startsWith('chunk ')) {
      const [ci, cj] = m.name.slice(6).split(',').map(Number)
      const s = terrain.supers.get(Math.floor(ci / SUPER) + ',' + Math.floor(cj / SUPER))
      expect(s.split).toBe(true)
      add(ci, cj)
    } else {
      throw new Error('Unexpected mesh in terrain.group: ' + m.name)
    }
  }
  for (let cj = cj0; cj <= cj1; cj++) {
    for (let ci = ci0; ci <= ci1; ci++) {
      expect(covered.get(ci + ',' + cj)).toBe(1)
    }
  }
}

describe('zero-allocation roadBeds hot paths (heightAt & distAt)', () => {
  test('matches groundAt(nat, all) and near on a single sloped road', () => {
    const streets = [{ w: 6, line: [P(0, 0, 2, 6), P(40, 10, 4.5, 6), P(90, 10, 1.2, 5)] }]
    const beds = roadBeds(streets, 12)
    for (let z = -20; z <= 30; z += 1.7) {
      for (let x = -15; x <= 105; x += 3.3) {
        for (const nat of [-1, 1.5, 3, 6]) {
          const refH = groundAt(nat, beds.all(x, z))
          expect(beds.heightAt(nat, x, z)).toBeCloseTo(refH, 10)
        }
        const b = beds.near(x, z)
        const refD = b ? Math.max(0, b.d - b.w / 2) : 99
        expect(beds.distAt(x, z)).toBeCloseTo(refD, 10)
      }
    }
  })

  test('matches groundAt(nat, all) and near across parallel and crossing roads at different heights', () => {
    const streets = [
      // wide motorway at y = 5
      { w: 11, line: [P(0, 0, 5, 11), P(120, 0, 5, 11)] },
      // parallel slip road lower down at y = 3.4
      { w: 5, line: [P(0, 7, 3.4, 5), P(120, 7, 3.4, 5)] },
      // crossing street rising across both
      { w: 7, line: [P(60, -25, 2.0, 7), P(60, 0, 4.2, 7), P(60, 25, 1.5, 7)] },
      // zero-length degenerate segment edge case
      { w: 4, line: [P(20, 20, 3, 4), P(20, 20, 3, 4)] },
    ]
    const beds = roadBeds(streets, 12)
    for (let z = -30; z <= 35; z += 1.3) {
      for (let x = -10; x <= 130; x += 4.1) {
        const nat = 2.8 + Math.sin(x * .07) * 1.5
        const refH = groundAt(nat, beds.all(x, z))
        expect(beds.heightAt(nat, x, z)).toBeCloseTo(refH, 10)
        const b = beds.near(x, z)
        const refD = b ? Math.max(0, b.d - b.w / 2) : 99
        expect(beds.distAt(x, z)).toBeCloseTo(refD, 10)
      }
    }
  })

  test('matches reference under bridges and through groundOf', () => {
    const natural = (x, z) => (z >= 10 && z < 16 ? -1 : 1)
    const streets = [
      { w: 5, line: [P(0, 4, 2), P(100, 4, 2)] },
      // bridge deck well above FILL over natural ground
      { w: 6, line: [P(50, -10, 2), P(50, 6, 2.5), P(50, 8, 8), P(50, 18, 8), P(50, 20, 2.5), P(50, 35, 2)] },
    ]
    const beds = roadBeds(streets, 12, natural)
    const all = roadBeds(streets, 12)
    const G = groundOf(streets, { natural, wet: (x, z) => (z >= 10 && z < 16 ? 1 : 0) })
    for (let z = -15; z <= 40; z += 1.5) {
      for (let x = 25; x <= 75; x += 2.5) {
        const nat = natural(x, z)
        expect(beds.heightAt(nat, x, z)).toBeCloseTo(groundAt(nat, beds.all(x, z)), 10)
        const b = all.near(x, z)
        expect(all.distAt(x, z)).toBeCloseTo(b ? Math.max(0, b.d - b.w / 2) : 99, 10)
        expect(G.roadD(x, z)).toBeCloseTo(all.distAt(x, z), 10)
      }
    }
    // River bed stays open under bridge deck & banks via wetness; standalone bridge deck is skipped completely by beds
    expect(G.height(50, 13)).toBeCloseTo(-1, 6)
    const deckOnly = roadBeds([{ w: 6, line: [P(0, 0, 9, 6), P(100, 0, 9, 6)] }], 12, () => 1)
    expect(deckOnly.heightAt(1, 50, 0)).toBe(1)
    expect(roadBeds([{ w: 6, line: [P(0, 0, 9, 6), P(100, 0, 9, 6)] }], 12).distAt(50, 0)).toBe(0)
    // Bridge deck still counted in distAt / roadD
    expect(G.roadD(50, 13)).toBe(0)
    // On ground road: just under surface
    expect(G.height(20, 4)).toBeCloseTo(2 - ROAD_UP, 6)
  })
})

test('between two level beds at different heights the ground runs smooth, each level by itself', () => {
  const bed = (x0, x1, y) => ({ line: [P(x0, 0, y + ROAD_UP, 6), P(x1, 0, y + ROAD_UP, 6)], w: 6, disc: true })
  for (const nat of [2, 3.5, 5]) {
    const beds = roadBeds([bed(0, 20, 2), bed(36, 50, 4.5)]), h = x => beds.heightAt(nat, x, 0)
    expect(h(10)).toBeCloseTo(2, 6); expect(h(40)).toBeCloseTo(4.5, 6)
    for (let x = -30; x < 80; x += .1) expect(Math.abs(h(x + .1) - h(x))).toBeLessThan(.12)
  }
})

describe('terrain LOD (High vs Low and TERRAIN_SUPER)', () => {
  test('High returns 0.5 close up and transitions 0.5 -> 1 -> 2 -> 4 -> 8', () => {
    const cam = { x: 64, y: 50, z: 64 }
    expect(chunkLod(0, 0, cam, false)).toBe(.5)
    expect(chunkLod(1, 0, cam, false)).toBe(1)
    expect(chunkLod(2, 0, cam, false)).toBe(2)
    expect(chunkLod(5, 0, cam, false)).toBe(4)
    expect(chunkLod(10, 0, cam, false)).toBe(8)
  })

  test('Low never returns < 2 and is always >= High at every distance', () => {
    for (const y of [0, 10, 50, 200, 600, 1500]) {
      const cam = { x: 64, y, z: 64 }
      for (let ci = 0; ci <= 20; ci++) {
        const qLow = chunkLod(ci, 0, cam, true)
        const qHigh = chunkLod(ci, 0, cam, false)
        expect(qLow).toBeGreaterThanOrEqual(2)
        expect(qLow).toBeGreaterThanOrEqual(qHigh)
      }
    }
    // Specific Low thresholds: d < 160 ? 2 : d < 450 ? 4 : 8
    expect(chunkLod(0, 0, { x: 64, y: 50, z: 64 }, true)).toBe(2)
    expect(chunkLod(2, 0, { x: 64, y: 50, z: 64 }, true)).toBe(4)
    expect(chunkLod(5, 0, { x: 64, y: 50, z: 64 }, true)).toBe(8)
  })
})

test('a chunk\'s hanging edges face out, where a gap to its neighbour is seen from', () => {
  const made = x0 => chunkGeometry(0, 0, 8, () => 3, { x0, z0: x0, x1: 512, z1: 512 }, { x0: 0, z0: 0, w: 512, h: 512 }), g = made(-512), p = g.attributes.position, I = g.index
  const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()); let seen = 0
  for (let k = 0; k < I.count; k += 3) {
    [a, b, c].forEach((v, i) => v.fromBufferAttribute(p, I.getX(k + i)))
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); if (Math.abs(n.y) > .5) continue
    seen++; expect(n.dot(a.clone().add(b).add(c).divideScalar(3).sub(new THREE.Vector3(CHUNK / 2, 3, CHUNK / 2)))).toBeGreaterThan(0)
  }
  expect(seen).toBeGreaterThan(50)
  // (none along the board's rim, where it would show through its frame: a corner chunk has two edges of four)
  const rim = made(0), q = rim.attributes.position, J = rim.index; let drawn = 0
  for (let k = 0; k < J.count; k += 3) { const [a, b, c] = [0, 1, 2].map(i => J.getX(k + i)); if (a !== b && b !== c && Math.min(q.getY(a), q.getY(b), q.getY(c)) < 2) drawn++ }
  expect(drawn).toBe(seen / 2)
})

describe('pre-allocated TypedArrays in regionGeometry / chunkGeometry', () => {
  const rect = MAPS.main
  const tex = { image: {}, x0: rect.x0, z0: rect.z0, w: rect.x1 - rect.x0, h: rect.z1 - rect.z0 }
  const yAt = (x, z) => Math.sin(x * .01) * 4 + Math.cos(z * .01) * 3

  test('uses Uint16Array for <= 65535 vertices and Uint32Array for q=0.5 (> 65535 vertices)', () => {
    for (const q of [8, 4, 2, 1]) {
      const g = chunkGeometry(2, 2, q, yAt, rect, tex)
      expect(g.attributes.position.array).toBeInstanceOf(Float32Array)
      expect(g.attributes.normal.array).toBeInstanceOf(Float32Array)
      expect(g.attributes.uv.array).toBeInstanceOf(Float32Array)
      expect(g.index.array).toBeInstanceOf(Uint16Array)
      const n = CHUNK / q + 1
      expect(g.attributes.position.count).toBe(n * n + 4 * n)
      expect(g.index.count).toBe(((n - 1) * (n - 1) + 4 * (n - 1)) * 6)
      g.dispose()
    }
    const gFine = chunkGeometry(2, 2, .5, yAt, rect, tex)
    expect(gFine.attributes.position.count).toBe(257 * 257 + 4 * 257)
    expect(gFine.index.array).toBeInstanceOf(Uint32Array)
    gFine.dispose()
  })

  test('clamps vertices to [rect.x0, rect.x1] x [rect.z0, rect.z1] even for edge super-chunks with negative x0/z0', () => {
    const g = regionGeometry(-256, -256, 256, 256, 8, yAt, rect, tex)
    const pos = g.attributes.position.array
    for (let i = 0; i < pos.length; i += 3) {
      expect(pos[i]).toBeGreaterThanOrEqual(rect.x0 - 1e-4)
      expect(pos[i]).toBeLessThanOrEqual(rect.x1 + 1e-4)
      expect(pos[i + 2]).toBeGreaterThanOrEqual(rect.z0 - 1e-4)
      expect(pos[i + 2]).toBeLessThanOrEqual(rect.z1 + 1e-4)
    }
    g.dispose()
  })
})

test('terrain grain repeats across chunks and averages to neutral at a distance', () => {
  const tile = groundGrain()
  expect(groundGrain()).toBe(tile)
  expect(tile.wrapS).toBe(THREE.RepeatWrapping)
  expect(tile.wrapT).toBe(THREE.RepeatWrapping)
  expect(tile.generateMipmaps).toBe(true)
  expect(tile.minFilter).toBe(THREE.LinearMipmapLinearFilter)
  const { data, width, height } = tile.image
  expect(data.length).toBe(width * height)
  const mean = data.reduce((sum, v) => sum + v, 0) / data.length
  expect(Math.abs(mean - 127.5)).toBeLessThan(1)
  expect(data.some(v => v < 32)).toBe(true)
  expect(data.some(v => v > 224)).toBe(true)
})

describe('createTerrain super-chunks, live LOD, refresh and setQuality', () => {
  const rect = MAPS.main
  const tex = { image: {}, x0: rect.x0, z0: rect.z0, w: rect.x1 - rect.x0, h: rect.z1 - rect.z0 }

  test('starts with ~48 coarse super-chunks instead of 594 base chunks, covering the whole board', () => {
    const scene = new THREE.Scene()
    const terrain = createTerrain(scene, { rect, tex, yAt: () => 2, low: false })
    expect(terrain.group.children.length).toBe(48)
    expect(terrain.group.children.length).toBeLessThan(60)
    expect(terrain.texture.anisotropy).toBe(8)
    expect(terrain.uDetail.value).toBe(1)
    checkCoverage(terrain, rect)
  })

  test('moving camera close splits only nearby super-chunks without ever overlapping parent and child', () => {
    const scene = new THREE.Scene()
    const terrain = createTerrain(scene, { rect, tex, yAt: (x, z) => (x + z) * .001, low: true })
    expect(terrain.texture.anisotropy).toBe(1)
    expect(terrain.uDetail.value).toBe(0)

    // Zoomed out: stays at 48 super-chunks
    const camFar = { x: 1500, y: 2000, z: 1200 }
    expect(terrain.update(camFar)).toBe(0)
    expect(terrain.group.children.length).toBe(48)
    expect(terrain.uCam.value.x).toBe(1500)
    expect(terrain.uCam.value.y).toBe(2000)
    checkCoverage(terrain, rect)

    // Zoom in close on Low: splits only nearby super-chunks, and coverage invariant holds on EVERY frame!
    const camNear = { x: 1200, y: 50, z: 900 }
    let steps = 0
    while (true) {
      const rem = terrain.update(camNear)
      checkCoverage(terrain, rect)
      steps++
      if (rem === 0) break
      expect(steps).toBeLessThan(500)
    }
    expect(terrain.group.children.length).toBeGreaterThan(48)
    expect(terrain.group.children.length).toBeLessThan(250) // far below 594!

    // Small camera move (< 12 units) still updates uCam uniform live
    terrain.update({ x: 1203, y: 52, z: 901 })
    expect(terrain.uCam.value.x).toBe(1203)
    expect(terrain.uCam.value.y).toBe(52)

    // Pull back far: all split super-chunks collapse cleanly back to 48!
    expect(terrain.update(camFar)).toBe(0)
    expect(terrain.group.children.length).toBe(48)
    checkCoverage(terrain, rect)
  })

  test('refresh() updates both unsplit super-chunks and split fine chunks (and dirty super-chunks on unsplit)', () => {
    let bump = 0
    const yAt = (x, z) => (x >= 520 && x <= 620 && z >= 520 && z <= 620 ? 1 + bump : 1)
    const scene = new THREE.Scene()
    const terrain = createTerrain(scene, { rect, tex, yAt, low: true })

    // Helper: max Y among all vertices in group.children inside [520, 620] x [520, 620]
    const maxYInBox = () => {
      let best = -Infinity
      for (const m of terrain.group.children) {
        const pos = m.geometry.attributes.position.array
        for (let i = 0; i < pos.length; i += 3) {
          if (pos[i] >= 520 && pos[i] <= 620 && pos[i + 2] >= 520 && pos[i + 2] <= 620 && pos[i + 1] > best) best = pos[i + 1]
        }
      }
      return best
    }

    // 1. Refresh while super-chunk is unsplit (coarse)
    expect(maxYInBox()).toBeCloseTo(1, 4)
    bump = 5
    terrain.refresh(520, 520, 620, 620)
    expect(maxYInBox()).toBeCloseTo(6, 4)

    // 2. Zoom in so super-chunk splits into fine children
    const camNear = { x: 570, y: 50, z: 570 }
    while (terrain.update(camNear) > 0) {}
    checkCoverage(terrain, rect)
    expect(maxYInBox()).toBeCloseTo(6, 4)

    // 3. Refresh while split -> fine child meshes update immediately
    bump = -3
    terrain.refresh(520, 520, 620, 620)
    expect(maxYInBox()).toBeCloseTo(-2, 4)

    // 4. Zoom back out -> super-chunk unsplits and rebuilds its dirty geometry with bump = -3!
    terrain.update({ x: 570, y: 2000, z: 570 })
    expect(terrain.group.children.length).toBe(48)
    expect(maxYInBox()).toBeCloseTo(-2, 4)
  })

  test('setQuality(true/false) switches uDetail, anisotropy, and chunk LOD live', () => {
    const scene = new THREE.Scene()
    const terrain = createTerrain(scene, { rect, tex, yAt: () => 2, low: false })
    const cam = { x: 1200, y: 50, z: 900 }
    while (terrain.update(cam) > 0) {}
    const highMeshes = terrain.group.children.length
    const centerChunk = terrain.chunks.get(Math.floor(cam.x / CHUNK) + ',' + Math.floor(cam.z / CHUNK))
    expect(centerChunk.q).toBe(.5)
    expect(terrain.uDetail.value).toBe(1)
    expect(terrain.texture.anisotropy).toBe(8)

    // Switch live to Low quality
    terrain.setQuality(true)
    expect(terrain.uDetail.value).toBe(0)
    expect(terrain.texture.anisotropy).toBe(1)
    while (terrain.update(cam) > 0) {}
    checkCoverage(terrain, rect)
    expect(terrain.group.children.length).toBeLessThan(highMeshes)
    expect(terrain.chunks.get(Math.floor(cam.x / CHUNK) + ',' + Math.floor(cam.z / CHUNK)).q).toBe(2)

    // Switch live back to High quality
    terrain.setQuality(false)
    expect(terrain.uDetail.value).toBe(1)
    expect(terrain.texture.anisotropy).toBe(8)
    while (terrain.update(cam) > 0) {}
    checkCoverage(terrain, rect)
    expect(terrain.group.children.length).toBe(highMeshes)
    expect(terrain.chunks.get(Math.floor(cam.x / CHUNK) + ',' + Math.floor(cam.z / CHUNK)).q).toBe(.5)
  })
})

describe('sky live quality support', () => {
  test('generates 1600 stars with drawRange 1600/400, disables IBL on low with hemi boost, and updates live via setQuality', () => {
    const prevDoc = globalThis.document
    globalThis.document = {
      createElement: () => ({
        width: 0, height: 0,
        getContext: () => ({
          createRadialGradient: () => ({ addColorStop() {} }),
          fillRect() {},
        }),
      }),
    }
    try {
      const scene = new THREE.Scene()
      let pr = 2
      const renderer = { getPixelRatio: () => pr }
      const hemi = new THREE.HemisphereLight()
      const sun = new THREE.DirectionalLight()
      const bg = new THREE.Color()
      const at = new THREE.Vector3(), eye = new THREE.Vector3()

      const sky = buildSky(scene, renderer, { hemi, sun, bg, quality: 'high' })
      expect(sky.stars.isSprite).toBe(true)
      expect(sky.stars.material.isPointsNodeMaterial).toBe(true)
      expect(sky.stars.userData.posAttr.count).toBe(1600)
      expect(sky.stars.count).toBe(1600)
      expect(sky.stars.material.size).toBeCloseTo(3.2, 5)

      sky.apply(DAY_T, { at, eye })
      expect(bg.getHex()).toBe(0x9dcbee)
      const highEnv = scene.environmentIntensity
      const highHemi = hemi.intensity
      expect(highEnv).toBeGreaterThan(.4)

      // Sweep a full day including midnight and the clock wrap. A hard cut in
      // any of the lights, horizon or solar halo is visible at this cadence.
      let previous, jump = 0, continuous = true
      for (let i = 0; i <= 6000; i++) {
        sky.apply((i % 6000) / 6000, { at, eye })
        const sample = [...bg.toArray(), ...sky.glow.toArray(), sun.intensity, hemi.intensity, sky.stars.material.opacity]
        if (previous) sample.forEach((v, j) => { jump = Math.max(jump, Math.abs(v - previous[j])) })
        previous = sample
        continuous &&= sky.dome.visible
      }
      expect(continuous).toBe(true)
      expect(jump).toBeLessThan(.04)

      const trails = sky.stars.children[0]
      const dusk = { at, eye, far: 9500, lapse: starLapse(DAY_T, .78, 'night') }
      sky.apply(.78, dusk)
      expect(trails.visible).toBe(true)
      expect(trails.geometry.instanceCount).toBe(1600)
      expect(trails.material.opacity).toBeGreaterThan(0)
      expect(sky.stars.scale.x * 15000).toBeLessThan(dusk.far)
      sky.apply(.78, { at, eye })
      expect(trails.visible).toBe(false)
      expect(sky.stars.visible).toBe(true)

      // Switch to Low quality live
      pr = 1
      sky.setQuality('low')
      expect(sky.stars.count).toBe(400)
      sky.apply(.78, dusk)
      expect(trails.geometry.instanceCount).toBe(400)
      expect(sky.stars.material.size).toBeCloseTo(3.2, 5)

      sky.apply(DAY_T, { at, eye })
      expect(scene.environmentIntensity).toBe(0)
      expect(hemi.intensity).toBeCloseTo(highHemi * 1.15, 5)

      // Switch back to High quality live
      pr = 2
      sky.setQuality('high')
      expect(sky.stars.count).toBe(1600)
      expect(sky.stars.material.size).toBeCloseTo(3.2, 5)
      sky.apply(NIGHT_T, { at, eye })
      expect(bg.getHex()).toBe(0x2b364e)
      expect(scene.environmentIntensity).toBeGreaterThan(.1)
    } finally {
      globalThis.document = prevDoc
    }
  })
})
