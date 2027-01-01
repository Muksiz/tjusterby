// Headless tests for chunked terrain & tree Web Worker offloading (issue #205).
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { CHUNK } from '../src/world/lod.js'
import {
  createTerrain, chunkGeometry, sampleRegionHeights, regionGeoFromBuffers,
} from '../src/world/terrain.js'
import {
  packTreeChunk, prepareTreeInput, treeGeoFromBuffers, SUPER_CELLS,
} from '../src/world/treechunks.js'
import { createForest } from '../src/world/scenery.js'
import { handleChunkMessage } from '../src/world/chunkworker.js'
import { createChunkPool } from '../src/world/chunkpool.js'

// Controllable in-process fake Worker backed by the real handleChunkMessage dispatcher
function makeFakeWorkerFactory() {
  const workers = []
  const queue = []
  const createWorker = () => {
    const w = {
      onmessage: null,
      onerror: null,
      terminated: false,
      posted: 0,
      postMessage(msg, transfer) {
        w.posted++
        queue.push({ w, msg, transfer })
      },
      terminate() { w.terminated = true },
    }
    workers.push(w)
    return w
  }
  const flushOne = () => {
    const item = queue.shift()
    if (!item || item.w.terminated) return false
    const { reply } = handleChunkMessage(item.msg)
    item.w.onmessage?.({ data: reply })
    return true
  }
  const flushAll = () => {
    let n = 0
    while (queue.length) { if (flushOne()) n++ }
    return n
  }
  const failAll = () => {
    const seen = new Set()
    while (queue.length) {
      const { w } = queue.shift()
      if (!seen.has(w)) { seen.add(w); w.onerror?.(new Error('boom')) }
    }
  }
  return { workers, queue, createWorker, flushOne, flushAll, failAll }
}

function mockTrees(ci, cj, step = 32) {
  const out = []
  let k = 0
  for (let dz = 12; dz < CHUNK; dz += step) {
    for (let dx = 12; dx < CHUNK; dx += step) {
      out.push({ x: ci * CHUNK + dx + (k % 5) * .3, z: cj * CHUNK + dz + (k % 7) * .2, kind: k % 3, s: .9 + (k % 4) * .08, a: k * .7 })
      k++
    }
  }
  return out
}

describe('handleChunkMessage parity with synchronous builders', () => {
  test('terrain message produces bit-identical geometry and transferable buffers', () => {
    const rect = { x0: 0, x1: 1024, z0: 0, z1: 1024 }
    const tex = { x0: 0, z0: 0, w: 1024, h: 1024 }
    const yAt = (x, z) => Math.sin(x * .03) * 4 + Math.cos(z * .02) * 3

    for (const q of [8, 2, 1, .5]) {
      const ref = chunkGeometry(2, 3, q, yAt, rect, tex)
      const heights = sampleRegionHeights(2 * CHUNK, 3 * CHUNK, CHUNK, CHUNK, q, yAt, rect)
      const { reply, transfer } = handleChunkMessage({
        id: 7, type: 'terrain', x0: 2 * CHUNK, z0: 3 * CHUNK, w: CHUNK, d: CHUNK, q, rect, tex, heights,
      })
      expect(reply.id).toBe(7)
      expect(transfer.length).toBe(4)
      const got = regionGeoFromBuffers(reply.buf)
      expect(got.attributes.position.array).toEqual(ref.attributes.position.array)
      expect(got.attributes.uv.array).toEqual(ref.attributes.uv.array)
      expect(got.attributes.normal.array).toEqual(ref.attributes.normal.array)
      expect(got.index.array).toEqual(ref.index.array)
    }
  })

  test('tree message produces bit-identical geometry across LOD 0/1/2 and handles empty input', () => {
    const trees = mockTrees(1, 2, 16)
    const yAt = (x, z) => (x + z) * .01

    for (const lod of [0, 1, 2]) {
      const ref = packTreeChunk(trees, yAt, lod)
      const packed = prepareTreeInput(trees, yAt)
      const { reply, transfer } = handleChunkMessage({ id: 9, type: 'trees', packed, lod, opts: {} })
      expect(reply.id).toBe(9)
      expect(transfer.length).toBe(lod === 0 ? 5 : 4)
      const got = treeGeoFromBuffers(reply.buf)
      expect(got.attributes.position.array).toEqual(ref.attributes.position.array)
      expect(got.attributes.normal.array).toEqual(ref.attributes.normal.array)
      expect(got.attributes.color.array).toEqual(ref.attributes.color.array)
      expect(got.index.array).toEqual(ref.index.array)
      if (lod === 0) expect(got.attributes.aSway.array).toEqual(ref.attributes.aSway.array)
      else expect(got.attributes.aSway).toBeUndefined()
      expect(got.userData.trees).toBe(ref.userData.trees)
      expect(got.boundingBox.min.toArray()).toEqual(ref.boundingBox.min.toArray())
      expect(got.boundingBox.max.toArray()).toEqual(ref.boundingBox.max.toArray())
    }

    const empty = handleChunkMessage({ id: 10, type: 'trees', packed: new Float64Array(0), lod: 0, opts: {} })
    expect(empty.reply.buf).toBeNull()
    expect(empty.transfer).toEqual([])
  })
})

describe('createChunkPool', () => {
  test('balances work across workers, supports cancel, handles worker errors, and disposes cleanly', () => {
    const fake = makeFakeWorkerFactory()
    const pool = createChunkPool({ size: 2, createWorker: fake.createWorker })
    expect(pool.size).toBe(2)

    const rect = { x0: 0, x1: 512, z0: 0, z1: 512 }
    const tex = { x0: 0, z0: 0, w: 512, h: 512 }
    const h = () => sampleRegionHeights(0, 0, CHUNK, CHUNK, 8, () => 1, rect)

    const results = []
    const id1 = pool.submit({ type: 'terrain', x0: 0, z0: 0, w: CHUNK, d: CHUNK, q: 8, rect, tex, heights: h() }, [], (b, e) => results.push(['a', !!b, !!e]))
    const id2 = pool.submit({ type: 'terrain', x0: 0, z0: 0, w: CHUNK, d: CHUNK, q: 8, rect, tex, heights: h() }, [], (b, e) => results.push(['b', !!b, !!e]))
    expect(id1).toBeGreaterThan(0)
    expect(id2).toBeGreaterThan(id1)
    expect(fake.workers[0].posted).toBe(1)
    expect(fake.workers[1].posted).toBe(1)

    // Cancel first job before flush
    pool.cancel(id1)
    fake.flushAll()
    expect(results).toEqual([['b', true, false]])
    expect(pool.pending).toBe(0)

    // Worker error notifies callback without hanging
    let errSeen = null
    pool.submit({ type: 'terrain', x0: 0, z0: 0, w: CHUNK, d: CHUNK, q: 8, rect, tex, heights: h() }, [], (_b, e) => { errSeen = e })
    fake.failAll()
    expect(errSeen).toBeInstanceOf(Error)
    expect(pool.pending).toBe(0)

    pool.dispose()
    expect(fake.workers.every(w => w.terminated)).toBe(true)
    expect(pool.submit({ type: 'terrain' }, [], () => {})).toBe(0)
  })

  test('returns null when Worker construction fails', () => {
    const pool = createChunkPool({ size: 1, createWorker: () => { throw new Error('no workers') } })
    expect(pool).toBeNull()
  })
})

describe('createTerrain with Web Worker', () => {
  const rect = { x0: 0, x1: 512, z0: 0, z1: 512 }
  const tex = { image: {}, x0: 0, z0: 0, w: 512, h: 512 }

  test('many boxes refreshed at once: each square they touch is made once, with the new heights', () => {
    let h = 2
    const terrain = createTerrain(new THREE.Scene(), { rect: { x0: 0, x1: 1024, z0: 0, z1: 512 }, tex: { ...tex, w: 1024 }, yAt: () => h, low: true })
    const made = [...terrain.supers.values()], before = made.map(s => s.mesh.geometry)
    h = 9
    // (three boxes in the one square, none in the other)
    const steps = terrain.refreshSteps([[10, 10, 20, 20], [15, 15, 30, 30], [200, 200, 210, 210]])
    let n = 0
    while (!steps.next().done) n++
    expect(n).toBe(1)
    const changed = made.filter((s, i) => s.mesh.geometry !== before[i])
    expect(changed.length).toBe(1)
    expect(changed[0].mesh.geometry.attributes.position.getY(0)).toBeCloseTo(9, 4)
  })

  test('splits super-chunk asynchronously with zero holes and discards stale results on refresh', () => {
    // (the clock stopped: what an update gets done within its time budget must not depend on how busy the computer is)
    const realNow = performance.now
    performance.now = () => 0
    try {
      const fake = makeFakeWorkerFactory()
      const pool = createChunkPool({ size: 2, createWorker: fake.createWorker })
      let heightVal = 2
      const scene = new THREE.Scene()
      const terrain = createTerrain(scene, { rect, tex, yAt: () => heightVal, low: true, worker: pool })

      // Initially coarse super-chunk is visible
      expect(terrain.supers.get('0,0').split).toBe(false)

      // Move camera close: queues 16 child chunks, dispatches up to MAX_INFLIGHT (4)
      const cam = { x: 100, y: 40, z: 100 }
      let rem = terrain.update(cam)
      expect(rem).toBeGreaterThan(0)
      expect(fake.queue.length).toBeGreaterThan(0)
      expect(fake.queue.length).toBeLessThanOrEqual(4)

      // Repeated update while jobs are in flight does not duplicate work
      const qBefore = fake.queue.length
      terrain.update(cam)
      expect(fake.queue.length).toBe(qBefore)

      // Trigger refresh while jobs are in flight with new height: stale jobs must be ignored
      heightVal = 9
      terrain.refresh(0, 0, 512, 512)
      fake.flushAll() // flushes cancelled jobs from before refresh

      // Pump updates + worker flushes until super-chunk finishes splitting
      for (let step = 0; step < 20; step++) {
        rem = terrain.update(cam)
        if (!rem) break
        fake.flushAll()
      }
      expect(rem).toBe(0)
      expect(terrain.supers.get('0,0').split).toBe(true)
      expect(terrain.group.children.length).toBe(16)
      // Every built child must reflect the refreshed height (9), not the stale pre-refresh height (2)
      for (const m of terrain.group.children) {
        expect(m.geometry.attributes.position.getY(0)).toBeCloseTo(9, 4)
      }

      // Quality toggle cancels in-flight and rebuilds cleanly
      terrain.setQuality('high')
      for (let step = 0; step < 20; step++) {
        rem = terrain.update(cam)
        if (!rem) break
        fake.flushAll()
      }
      expect(rem).toBe(0)
      expect(terrain.supers.get('0,0').split).toBe(true)
      pool.dispose()
    } finally { performance.now = realNow }
  })

  test('a fine chunk\'s heights are sampled a few rows a frame, not all in one (no dropped frame at speed)', () => {
    // (each height costs 1 µs of a fake clock: a fine chunk's 67 000 take 67 ms in all)
    const realNow = performance.now
    let clock = 0
    performance.now = () => clock
    try {
      const fake = makeFakeWorkerFactory()
      const pool = createChunkPool({ size: 2, createWorker: fake.createWorker })
      const terrain = createTerrain(new THREE.Scene(), { rect, tex, yAt: (x, z) => { clock += .001; return (x + z) * .01 }, low: false, worker: pool })
      const cam = { x: 100, y: 1, z: 100 }
      let frames = 0, rem = 1, most = 0
      for (; frames < 2000 && rem; frames++) {
        const t = clock
        rem = terrain.update(cam)
        most = Math.max(most, clock - t)
        fake.flushAll()
      }
      expect(rem).toBe(0)
      // (a frame's sampling stops within the budget, give or take the rows it does at once)
      expect(most).toBeLessThan(2 + 8 * 259 * .001 + .1)
      expect(frames).toBeGreaterThan(30)
      // the chunks as the synchronous build makes them
      expect(terrain.supers.get('0,0').split).toBe(true)
      for (const m of terrain.group.children) {
        const [ci, cj] = m.name.slice(6).split(',').map(Number)
        expect(m.geometry.attributes.position.getY(0)).toBeCloseTo((ci * CHUNK + cj * CHUNK) * .01, 4)
      }
      pool.dispose()
    } finally { performance.now = realNow }
  })

  test('falls back to synchronous build if worker fails', () => {
    const fake = makeFakeWorkerFactory()
    const pool = createChunkPool({ size: 1, createWorker: fake.createWorker })
    const scene = new THREE.Scene()
    const terrain = createTerrain(scene, { rect, tex, yAt: () => 3, low: true, worker: pool })
    const cam = { x: 100, y: 40, z: 100 }
    for (let step = 0; step < 20; step++) {
      const rem = terrain.update(cam)
      if (!rem) break
      fake.failAll()
    }
    expect(terrain.supers.get('0,0').split).toBe(true)
    expect(terrain.group.children.length).toBe(16)
    pool.dispose()
  })
})

describe('createForest with Web Worker', () => {
  const rect = { x0: 0, x1: 512, z0: 0, z1: 512 }

  test('builds child LODs via worker, splits without double-draw, and ignores stale results on refresh/quality', () => {
    const fake = makeFakeWorkerFactory()
    const pool = createChunkPool({ size: 2, createWorker: fake.createWorker })
    let yOff = 1
    const scene = new THREE.Scene()
    const forest = createForest(scene, {
      rect, low: false, worker: pool,
      yAt: () => yOff,
      plant: (ci, cj) => (ci === 0 && cj === 0 ? [] : mockTrees(ci, cj, 48)),
    })

    const target = { x: 256, z: 256 }
    let rem = forest.update(target, 200)
    expect(rem).toBeGreaterThan(0)
    expect(fake.queue.length).toBeGreaterThan(0)
    expect(fake.queue.length).toBeLessThanOrEqual(4)

    // Refresh mid-flight with shifted ground height
    yOff = 12
    forest.refresh(0, 0, 512, 512)
    fake.flushAll()

    for (let step = 0; step < 20; step++) {
      rem = forest.update(target, 200)
      if (!rem) break
      fake.flushAll()
    }
    expect(rem).toBe(0)

    // Super-chunk hidden, 15 non-empty children visible (0,0 was empty), no double-draw
    const visibleSupers = forest.group.children.filter(m => m.visible && m.userData.super)
    const visibleChildren = forest.group.children.filter(m => m.visible && m.name.startsWith('forest '))
    expect(visibleSupers.length).toBe(0)
    expect(visibleChildren.length).toBe(SUPER_CELLS * SUPER_CELLS - 1)
    // Verify heights came from post-refresh yOff = 12 (not stale yOff = 1)
    for (const m of visibleChildren) {
      expect(m.geometry.boundingBox.min.y).toBeGreaterThan(10)
    }

    // Live quality switch rebuilds cleanly via worker
    forest.setQuality(true)
    for (let step = 0; step < 20; step++) {
      rem = forest.update(target, 200)
      if (!rem) break
      fake.flushAll()
    }
    expect(rem).toBe(0)
    expect(forest.count).toBeGreaterThan(0)
    pool.dispose()
  })

  test('falls back to synchronous build if worker errors', () => {
    const fake = makeFakeWorkerFactory()
    const pool = createChunkPool({ size: 1, createWorker: fake.createWorker })
    const scene = new THREE.Scene()
    const forest = createForest(scene, {
      rect, low: true, worker: pool,
      yAt: () => 2,
      plant: (ci, cj) => mockTrees(ci, cj, 64),
    })
    const target = { x: 256, z: 256 }
    for (let step = 0; step < 20; step++) {
      const rem = forest.update(target, 200)
      if (!rem) break
      fake.failAll()
    }
    const visibleChildren = forest.group.children.filter(m => m.visible && m.name.startsWith('forest '))
    expect(visibleChildren.length).toBe(16)
    pool.dispose()
  })
})
