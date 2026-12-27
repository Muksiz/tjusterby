// The map's trees and houses drawn (issue #136, #171): the game's own models (src/assets/nature/tree.js,
// src/assets/buildings/house.js). Trees are merged into chunk meshes across 3 LOD tiers with pre-built 512x512
// whole-map LOD 2 super-chunks so the entire map is forested with zero pan stalls; houses all at once.
import { dropMesh } from './unload.js'
import * as THREE from 'three/webgpu'
import { chunkTreeMat } from '../assets/nature/tree.js'
import { houseMats, bodyGeo, bodyMats, roofGeo, roofMat, chimneyGeo, chimneyMat, porchGeo, gableTrimGeo, forgetWindows } from '../assets/buildings/house.js'
import { garageGeos, hallGeos, homeModel, homeMats } from '../assets/buildings/homes.js'
import { HOME_STYLES } from '../assets/buildings/homeStyles.js'
import { buildBlockGroup } from '../assets/buildings/block.js'
import { instanced } from './kit.js'
import { hasSmoker, balconyOf } from './balconies.js'
import { hasFire } from './chimneys.js'
import { standardMat } from './material.js'
import { rockGeo, rockMat, ROCK } from '../assets/nature/rock.js'
import { rectAt } from './stands.js'
import { finish } from './slices.js'
import { createCost } from './stream.js'
import { CHUNK, SUPER, SUPER_CELLS, LOD_THRESH, superRange, treeChunkLod, packTreeChunk, prepareTreeInput, treeGeoFromBuffers } from './treechunks.js'

const TREE_CACHE_MAX = 200
// Detailed crowns and forked trunks roughly double the bytes per near tree. Keep fewer inactive near chunks.
const GEO_CACHE_CAPS = { high: [80, 260, 260], low: [40, 140, 140] }
const BUILD_BUDGET_MS = 2.5

const _proj = new THREE.Matrix4(), _frustum = new THREE.Frustum(), _box = new THREE.Box3()
function makeFrustum(camera) {
  if (!camera?.projectionMatrix || !camera?.matrixWorldInverse) return null
  _proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  _frustum.setFromProjectionMatrix(_proj, camera.coordinateSystem, camera.reversedDepth)
  return _frustum
}

// (reach: without a rect, how far round the camera it grows)
export function createForest(scene, opts) { return finish(forestSteps(scene, opts)) }
// (the same a square at a time: slices.js)
export function* forestSteps(scene, { yAt, plant, rect = null, low = false, worker = null, stream = null, reach = 1500, unseen = null }) {
  // (unseen(x0, z0, x1, z1): all black now, unseen.js. No detail there)
  const lodAt = (ci, cj, ...o) => unseen?.(ci * CHUNK, cj * CHUNK, (ci + 1) * CHUNK, (cj + 1) * CHUNK) ? 2 : treeChunkLod(ci, cj, ...o)
  // (with stream, the frame's streaming time shared with the rest: world/stream.js; what a job is expected to take)
  const jobCost = createCost(1)
  let isLow = !!low
  const group = new THREE.Group()
  group.name = 'forest'
  const nearMat = chunkTreeMat({ sway: true })
  const farMat = chunkTreeMat({ sway: false })
  nearMat.userData.uSway.value = isLow ? 0 : 1
  // Hidden anchor so snowifyScene discovers both shared materials at startup before LOD 0 chunks exist
  const matAnchor = new THREE.Mesh(new THREE.BufferGeometry(), [nearMat, farMat])
  matAnchor.name = 'forest-materials'
  matAnchor.visible = false
  matAnchor.userData.dynamic = true
  group.add(matAnchor)
  scene.add(group)

  const bounds = rect ? superRange(rect) : null
  const inBounds = (ci, cj) => !rect || ((ci + 1) * CHUNK > rect.x0 && ci * CHUNK < rect.x1 && (cj + 1) * CHUNK > rect.z0 && cj * CHUNK < rect.z1)

  // LRU cache of recent base-chunk tree arrays (avoids holding all ~171k tree objects permanently)
  const treeCache = new Map()
  let version = 0
  function treesOf(ci, cj) {
    const ck = ci + ',' + cj
    if (treeCache.has(ck)) {
      const v = treeCache.get(ck)
      treeCache.delete(ck); treeCache.set(ck, v)
      return v
    }
    const v = plant(ci, cj)
    treeCache.set(ck, v)
    if (treeCache.size > TREE_CACHE_MAX) treeCache.delete(treeCache.keys().next().value)
    return v
  }

  // Per-LOD LRU geometry caches for 128x128 base chunks: ck -> { geo, trees }
  const geoCaches = [new Map(), new Map(), new Map()]
  // Currently attached base-chunk meshes: ck -> { mesh, lod, ci, cj, sk }
  const activeChunks = new Map()
  // 512x512 super-chunks: sk -> { si, sj, superMesh, split, wantSplit, built }
  const superChunks = new Map()
  const inflight = new Map() // "lod:ci,cj" or "super:si,sj" -> { jobId, gen }
  const MAX_INFLIGHT = 4
  let refreshGen = 0

  function cancelInflight() {
    refreshGen++
    for (const e of inflight.values()) worker?.cancel(e.jobId)
    inflight.clear()
  }

  function touchGeo(lod, ck) {
    const cache = geoCaches[lod], e = cache.get(ck)
    if (!e) return null
    cache.delete(ck); cache.set(ck, e)
    return e
  }

  function evictGeoCache(lod) {
    const cache = geoCaches[lod], cap = (isLow ? GEO_CACHE_CAPS.low : GEO_CACHE_CAPS.high)[lod]
    if (cache.size <= cap) return
    for (const [ck, e] of cache) {
      if (cache.size <= cap) break
      const active = activeChunks.get(ck)
      if (active && active.lod === lod) continue
      e.geo?.dispose()
      cache.delete(ck)
    }
  }

  function buildChildGeo(ci, cj, lod) {
    const ck = ci + ',' + cj
    const existing = touchGeo(lod, ck)
    if (existing) return existing
    const trees = treesOf(ci, cj)
    const opts = lod === 0 && isLow ? { stride: 1.35, scaleBoost: 1.12 } : undefined
    const geo = packTreeChunk(trees, yAt, lod, opts)
    const entry = { geo, trees: geo ? geo.userData.trees : 0 }
    geoCaches[lod].set(ck, entry)
    evictGeoCache(lod)
    return entry
  }

  function attachSuperGeo(si, sj, geo) {
    if (!geo) return null
    const mesh = new THREE.Mesh(geo, farMat)
    mesh.castShadow = false
    mesh.receiveShadow = !isLow
    mesh.frustumCulled = true
    mesh.userData.trees = geo.userData.trees
    mesh.userData.lod = 2
    mesh.userData.super = true
    mesh.name = 'forest-s ' + si + ',' + sj
    group.add(mesh)
    return mesh
  }

  // (lists: a super-chunk's squares as they were last planted, kept once it is planted again, refresh)
  function gatherSuperTrees(si, sj, lists = null) {
    const all = []
    for (let dj = 0; dj < SUPER_CELLS; dj++) for (let di = 0; di < SUPER_CELLS; di++) {
      const ci = si * SUPER_CELLS + di, cj = sj * SUPER_CELLS + dj
      if (!inBounds(ci, cj)) continue
      const ck = ci + ',' + cj
      const list = treeCache.get(ck) ?? lists?.get(ck) ?? plant(ci, cj)
      lists?.set(ck, list)
      for (let i = 0; i < list.length; i++) all.push(list[i])
    }
    return all
  }

  function buildSuperMesh(si, sj, lists) {
    return attachSuperGeo(si, sj, packTreeChunk(gatherSuperTrees(si, sj, lists), yAt, 2))
  }

  // Pre-build whole-map 512x512 LOD 2 super-chunks when board rect is provided
  if (bounds) {
    for (let sj = bounds.sj0; sj <= bounds.sj1; sj++) for (let si = bounds.si0; si <= bounds.si1; si++) {
      const sk = si + ',' + sj
      superChunks.set(sk, { si, sj, superMesh: buildSuperMesh(si, sj), split: false, wantSplit: false, built: true })
      yield
    }
  }

  function applyChild(ci, cj, sk, lod, entry, target) {
    const ck = ci + ',' + cj
    const active = activeChunks.get(ck)
    if (!entry.geo) {
      if (active) { dropMesh(active.mesh); activeChunks.delete(ck) }
      return
    }
    const d = Math.hypot((ci + .5) * CHUNK - target.x, (cj + .5) * CHUNK - target.z)
    const cast = !isLow && lod === 0 && d < LOD_THRESH.high.shadowR
    const recv = !isLow
    const mat = lod === 0 ? nearMat : farMat
    if (active) {
      active.mesh.geometry = entry.geo
      active.mesh.material = mat
      active.mesh.castShadow = cast
      active.mesh.receiveShadow = recv
      active.mesh.visible = true
      active.mesh.userData.trees = entry.trees
      active.mesh.userData.lod = lod
      active.lod = lod
    } else {
      const m = new THREE.Mesh(entry.geo, mat)
      m.castShadow = cast
      m.receiveShadow = recv
      m.frustumCulled = true
      m.userData.trees = entry.trees
      m.userData.lod = lod
      m.name = 'forest ' + ck
      group.add(m)
      activeChunks.set(ck, { mesh: m, lod, ci, cj, sk })
    }
  }

  function unsplitSuper(sc) {
    if (sc.split) {
      for (let dj = 0; dj < SUPER_CELLS; dj++) for (let di = 0; di < SUPER_CELLS; di++) {
        const ck = (sc.si * SUPER_CELLS + di) + ',' + (sc.sj * SUPER_CELLS + dj)
        const ch = activeChunks.get(ck)
        if (ch) { dropMesh(ch.mesh); activeChunks.delete(ck) }
      }
      sc.split = false
    }
    if (sc.superMesh) sc.superMesh.visible = true
  }

  function trySplitSuper(sc, target, dist) {
    const ready = []
    const sk = sc.si + ',' + sc.sj
    for (let dj = 0; dj < SUPER_CELLS; dj++) for (let di = 0; di < SUPER_CELLS; di++) {
      const ci = sc.si * SUPER_CELLS + di, cj = sc.sj * SUPER_CELLS + dj
      if (!inBounds(ci, cj)) continue
      const want = lodAt(ci, cj, target, dist, isLow)
      const ck = ci + ',' + cj
      const entry = geoCaches[want].get(ck)
      if (!entry) return false
      ready.push([ci, cj, ck, want, entry])
    }
    if (sc.superMesh) sc.superMesh.visible = false
    for (const [ci, cj, ck, want, entry] of ready) {
      touchGeo(want, ck)
      applyChild(ci, cj, sk, want, entry, target)
    }
    sc.split = true
    return true
  }

  let last = null, dirty = true, queue = []

  function replan(target, dist, camera) {
    const frustum = makeFrustum(camera)
    const r1 = (isLow ? LOD_THRESH.low : LOD_THRESH.high).r1
    const shadowR = LOD_THRESH.high.shadowR
    const nextQueue = []

    // Without a fixed rect, lazily discover super-chunks in a generous window around target
    if (!bounds) {
      const winR = Math.max(reach, dist * 1.6)
      const si0 = Math.floor((target.x - winR) / SUPER), si1 = Math.floor((target.x + winR) / SUPER)
      const sj0 = Math.floor((target.z - winR) / SUPER), sj1 = Math.floor((target.z + winR) / SUPER)
      for (let sj = sj0; sj <= sj1; sj++) for (let si = si0; si <= si1; si++) {
        const sk = si + ',' + sj
        if (!superChunks.has(sk)) superChunks.set(sk, { si, sj, superMesh: null, split: false, wantSplit: false, built: false })
      }
      for (const [sk, sc] of superChunks) {
        const far = sc.si < si0 - 1 || sc.si > si1 + 1 || sc.sj < sj0 - 1 || sc.sj > sj1 + 1
        if (far) {
          sc.wantSplit = false
          unsplitSuper(sc)
          if (sc.superMesh) {
            dropMesh(sc.superMesh)
            sc.superMesh.geometry.dispose()
            sc.superMesh = null
          }
          superChunks.delete(sk)
        }
      }
    }

    for (const [sk, sc] of superChunks) {
      const sx0 = sc.si * SUPER, sz0 = sc.sj * SUPER
      const sxC = sx0 + SUPER * .5, szC = sz0 + SUPER * .5
      const superDist = Math.hypot(sxC - target.x, szC - target.z)
      // Nearest corner distance to super-chunk AABB for O(1) rejection of far super-chunks
      const ndx = Math.max(sx0 - target.x, 0, target.x - sx0 - SUPER)
      const ndz = Math.max(sz0 - target.z, 0, target.z - sz0 - SUPER)
      const nearD = Math.hypot(ndx, ndz)

      let inView = 0
      if (frustum) {
        _box.min.set(sx0, -40, sz0); _box.max.set(sx0 + SUPER, 120, sz0 + SUPER)
        inView = frustum.intersectsBox(_box) ? 0 : 1
      }

      if (!sc.built) {
        nextQueue.push({ type: 'super', si: sc.si, sj: sc.sj, sk, inView, superDist, lod: -1, childDist: superDist })
      }

      // Check whether any base child of this super-chunk wants LOD 0 or LOD 1
      let wantSplit = false
      if (nearD <= r1 + CHUNK) {
        for (let dj = 0; dj < SUPER_CELLS && !wantSplit; dj++) for (let di = 0; di < SUPER_CELLS; di++) {
          const ci = sc.si * SUPER_CELLS + di, cj = sc.sj * SUPER_CELLS + dj
          if (!inBounds(ci, cj)) continue
          if (lodAt(ci, cj, target, dist, isLow) < 2) { wantSplit = true; break }
        }
      }
      sc.wantSplit = wantSplit

      if (!wantSplit) {
        unsplitSuper(sc)
        continue
      }

      if (!sc.split) {
        // Only flip once all 16 children are ready in cache; keep superMesh visible until then
        if (trySplitSuper(sc, target, dist)) continue
        for (let dj = 0; dj < SUPER_CELLS; dj++) for (let di = 0; di < SUPER_CELLS; di++) {
          const ci = sc.si * SUPER_CELLS + di, cj = sc.sj * SUPER_CELLS + dj
          if (!inBounds(ci, cj)) continue
          const want = lodAt(ci, cj, target, dist, isLow)
          const ck = ci + ',' + cj
          // Keep cached siblings recent until all children are ready to replace the distant mesh.
          if (touchGeo(want, ck)) continue
          const childDist = Math.hypot((ci + .5) * CHUNK - target.x, (cj + .5) * CHUNK - target.z)
          nextQueue.push({ type: 'child', ci, cj, sk, lod: want, inView, superDist, childDist })
        }
      } else {
        // Already split: update cached children immediately, keep previous LOD visible for missing ones
        for (let dj = 0; dj < SUPER_CELLS; dj++) for (let di = 0; di < SUPER_CELLS; di++) {
          const ci = sc.si * SUPER_CELLS + di, cj = sc.sj * SUPER_CELLS + dj
          if (!inBounds(ci, cj)) continue
          const want = lodAt(ci, cj, target, dist, isLow)
          const ck = ci + ',' + cj
          const active = activeChunks.get(ck)
          const childDist = Math.hypot((ci + .5) * CHUNK - target.x, (cj + .5) * CHUNK - target.z)
          if (active && active.lod === want) {
            touchGeo(want, ck)
            active.mesh.castShadow = !isLow && want === 0 && childDist < shadowR
            continue
          }
          const entry = touchGeo(want, ck)
          if (entry) {
            applyChild(ci, cj, sk, want, entry, target)
          } else {
            nextQueue.push({ type: 'child', ci, cj, sk, lod: want, inView, superDist, childDist })
          }
        }
      }
    }

    nextQueue.sort((a, b) => a.inView - b.inView || a.superDist - b.superDist || a.lod - b.lod || a.childDist - b.childDist)
    queue = nextQueue
  }

  return {
    group,
    materials: [nearMat, farMat],
    crowns: [],
    trunks: null,
    // the trees themselves, for what bumps into them (trunks.js)
    size: CHUNK, treesOf,
    get version() { return version },
    get count() {
      let n = 0
      for (const m of group.children) if (m.visible && m.userData.trees) n += m.userData.trees
      return n
    },
    // the ground in (x0, z0)-(x1, z1) has changed (yAt or plant give other answers there): its chunks rebuilt
    refresh(x0, z0, x1, z1) {
      cancelInflight()
      version++
      const ci0 = Math.floor(x0 / CHUNK), ci1 = Math.floor(x1 / CHUNK)
      const cj0 = Math.floor(z0 / CHUNK), cj1 = Math.floor(z1 / CHUNK)
      for (let cj = cj0; cj <= cj1; cj++) for (let ci = ci0; ci <= ci1; ci++) {
        const ck = ci + ',' + cj
        treeCache.delete(ck)
        superChunks.get(Math.floor(ci / SUPER_CELLS) + ',' + Math.floor(cj / SUPER_CELLS))?.lists?.delete(ck)
        const ch = activeChunks.get(ck)
        if (ch) { dropMesh(ch.mesh); activeChunks.delete(ck) }
        for (let l = 0; l < 3; l++) {
          const e = geoCaches[l].get(ck)
          if (e) { e.geo?.dispose(); geoCaches[l].delete(ck) }
        }
      }
      const si0 = Math.floor(x0 / SUPER), si1 = Math.floor(x1 / SUPER)
      const sj0 = Math.floor(z0 / SUPER), sj1 = Math.floor(z1 / SUPER)
      for (let sj = sj0; sj <= sj1; sj++) for (let si = si0; si <= si1; si++) {
        const sc = superChunks.get(si + ',' + sj)
        if (!sc) continue
        unsplitSuper(sc)
        if (sc.superMesh) {
          dropMesh(sc.superMesh)
          sc.superMesh.geometry.dispose()
          sc.superMesh = null
        }
        sc.superMesh = buildSuperMesh(si, sj, sc.lists ??= new Map())
        sc.built = true
      }
      queue = []
      last = null
      dirty = true
    },
    // all of it let go; the next update plants it again
    clear() {
      cancelInflight()
      version++
      for (const sc of superChunks.values()) {
        unsplitSuper(sc)
        if (sc.superMesh) { dropMesh(sc.superMesh); sc.superMesh.geometry.dispose(); sc.superMesh = null }
        sc.built = false; sc.lists = undefined
      }
      if (!bounds) superChunks.clear()
      for (const cache of geoCaches) { for (const e of cache.values()) e.geo?.dispose(); cache.clear() }
      treeCache.clear()
      queue = []
      last = null
      dirty = true
    },
    // switch between high and low quality live (updates sway uniform, shadows, LOD 0 density)
    setQuality(lowNext) {
      const next = !!lowNext
      if (next === isLow) return
      isLow = next
      cancelInflight()
      nearMat.userData.uSway.value = isLow ? 0 : 1
      for (const sc of superChunks.values()) {
        if (sc.superMesh) sc.superMesh.receiveShadow = !isLow
        if (!sc.split) continue
        let hasLod0 = false
        for (let dj = 0; dj < SUPER_CELLS && !hasLod0; dj++) for (let di = 0; di < SUPER_CELLS; di++) {
          const ch = activeChunks.get((sc.si * SUPER_CELLS + di) + ',' + (sc.sj * SUPER_CELLS + dj))
          if (ch?.lod === 0) { hasLod0 = true; break }
        }
        if (hasLod0) unsplitSuper(sc)
      }
      for (const ch of activeChunks.values()) {
        ch.mesh.receiveShadow = !isLow
        if (isLow) ch.mesh.castShadow = false
      }
      for (const e of geoCaches[0].values()) e.geo?.dispose()
      geoCaches[0].clear()
      evictGeoCache(1)
      evictGeoCache(2)
      queue = []
      last = null
      dirty = true
    },
    // what is black has changed: all of it is looked at again
    relook() { dirty = true },
    // target: the point looked at, dist: camera distance from it, camera: optional camera for frustum priority
    update(target, dist, camera = null) {
      const cut = (isLow ? LOD_THRESH.low : LOD_THRESH.high).dMax
      const zoomCrossed = last == null || (dist < cut) !== (last.dist < cut)
      const moved = last == null || Math.hypot(target.x - last.x, target.z - last.z) >= 24
      if (dirty || moved || zoomCrossed) {
        const tp = performance.now()
        replan(target, dist, camera)
        stream?.spend('forest', performance.now() - tp)
        last = { x: target.x, z: target.z, dist }
        dirty = false
      }
      if (!queue.length) return inflight.size

      const t0 = performance.now()
      const pendingSplit = new Set()
      let built = 0, mark = t0
      // (room for another job: within BUILD_BUDGET_MS, at least one a frame; or, sharing the frame's streaming time, the
      // time since the last look counted to it and the next job expected to fit)
      const room = () => {
        if (!stream) return built === 0 || performance.now() - t0 < BUILD_BUDGET_MS
        const n = performance.now()
        if (n > mark) { stream.spend('forest', n - mark); jobCost.took(n - mark); mark = n }
        return stream.can('forest', jobCost.ms)
      }
      if (!worker) {
        while (queue.length && room()) {
          const job = queue.shift()
          const sc = superChunks.get(job.sk)
          if (!sc) continue
          if (job.type === 'super') {
            if (!sc.built) {
              sc.superMesh = buildSuperMesh(job.si, job.sj)
              if (sc.superMesh && sc.split) sc.superMesh.visible = false
              sc.built = true
              built++
            }
            continue
          }
          if (!sc.wantSplit) continue
          const want = lodAt(job.ci, job.cj, last, last.dist, isLow)
          if (want !== job.lod) continue
          const entry = buildChildGeo(job.ci, job.cj, want)
          built++
          if (sc.split) {
            applyChild(job.ci, job.cj, job.sk, want, entry, last)
          } else {
            pendingSplit.add(sc)
          }
        }
        for (const sc of pendingSplit) {
          if (!sc.split && sc.wantSplit) trySplitSuper(sc, last, last.dist)
        }
        stream?.spend('forest', performance.now() - mark)
        return queue.length
      }

      while (queue.length && room()) {
        const job = queue[0]
        const sc = superChunks.get(job.sk)
        if (!sc) { queue.shift(); continue }
        if (job.type === 'super') {
          if (sc.built) { queue.shift(); continue }
          const ik = 'super:' + job.sk
          if (inflight.has(ik)) { queue.shift(); continue }
          if (inflight.size >= MAX_INFLIGHT) break
          queue.shift()
          const packed = prepareTreeInput(gatherSuperTrees(job.si, job.sj), yAt)
          if (!packed) { sc.superMesh = null; sc.built = true; built++; continue }
          const gen = refreshGen
          let done = false
          const jobId = worker.submit(
            { type: 'trees', packed, lod: 2, opts: {} },
            [packed.buffer],
            (buf, err) => {
              done = true
              inflight.delete(ik)
              if (gen !== refreshGen || !superChunks.has(job.sk) || sc.built) return
              if (err) {
                sc.superMesh = buildSuperMesh(job.si, job.sj)
              } else {
                sc.superMesh = attachSuperGeo(job.si, job.sj, treeGeoFromBuffers(buf))
              }
              if (sc.superMesh && sc.split) sc.superMesh.visible = false
              sc.built = true
            },
          )
          if (jobId) {
            if (!done) inflight.set(ik, { jobId, gen })
            built++
          } else {
            sc.superMesh = buildSuperMesh(job.si, job.sj)
            if (sc.superMesh && sc.split) sc.superMesh.visible = false
            sc.built = true
            built++
          }
          continue
        }
        if (!sc.wantSplit) { queue.shift(); continue }
        const want = lodAt(job.ci, job.cj, last, last.dist, isLow)
        if (want !== job.lod) { queue.shift(); continue }
        const ck = job.ci + ',' + job.cj
        const cached = touchGeo(want, ck)
        if (cached) {
          queue.shift()
          if (sc.split) applyChild(job.ci, job.cj, job.sk, want, cached, last)
          else pendingSplit.add(sc)
          continue
        }
        const ik = want + ':' + ck
        if (inflight.has(ik)) { queue.shift(); continue }
        if (inflight.size >= MAX_INFLIGHT) break
        queue.shift()
        const packed = prepareTreeInput(treesOf(job.ci, job.cj), yAt)
        if (!packed) {
          const entry = { geo: null, trees: 0 }
          geoCaches[want].set(ck, entry)
          evictGeoCache(want)
          built++
          if (sc.split) applyChild(job.ci, job.cj, job.sk, want, entry, last)
          else pendingSplit.add(sc)
          continue
        }
        const opts = want === 0 && isLow ? { stride: 1.35, scaleBoost: 1.12 } : {}
        const gen = refreshGen
        let done = false
        const jobId = worker.submit(
          { type: 'trees', packed, lod: want, opts },
          [packed.buffer],
          (buf, err) => {
            done = true
            inflight.delete(ik)
            if (gen !== refreshGen) return
            let entry
            if (err) {
              entry = buildChildGeo(job.ci, job.cj, want)
            } else {
              const geo = treeGeoFromBuffers(buf)
              entry = { geo, trees: geo ? geo.userData.trees : 0 }
              if (geoCaches[want].has(ck)) geo?.dispose()
              else {
                geoCaches[want].set(ck, entry)
                evictGeoCache(want)
              }
              entry = geoCaches[want].get(ck)
            }
            if (sc.wantSplit && last && lodAt(job.ci, job.cj, last, last.dist, isLow) === want) {
              if (sc.split) applyChild(job.ci, job.cj, job.sk, want, entry, last)
              else trySplitSuper(sc, last, last.dist)
            }
          },
        )
        if (jobId) {
          if (!done) inflight.set(ik, { jobId, gen })
          built++
        } else {
          const entry = buildChildGeo(job.ci, job.cj, want)
          built++
          if (sc.split) applyChild(job.ci, job.cj, job.sk, want, entry, last)
          else pendingSplit.add(sc)
        }
      }
      for (const sc of pendingSplit) {
        if (!sc.split && sc.wantSplit) trySplitSuper(sc, last, last.dist)
      }
      stream?.spend('forest', performance.now() - mark)
      return queue.length + inflight.size
    },
  }
}

// The houses ([{ kind, x, z, w, d, h, a, wall, roof, rh }], the import's houses.json): bodies by kind of wall, gable
// roofs on those with a roof colour, a chimney on some. Apartment and commercial blocks (kind === 'block') are built
// with full 3D architectural detail (src/assets/buildings/block.js) and merged into a handful of static meshes.
// kept: an object the same for every time these houses are built again (the map editor): what of the last ones is used
// on, their materials and the blocks as long as none has changed
export function buildHouses(scene, houses, yAt, garages = [], kept = {}) {
  const { walls, flatRoof } = kept.mats ??= houseMats(), unit = bodyGeo(), home = bodyGeo(true), g = new THREE.Group()
  g.name = 'houses'
  for (const h of houses) h.y = yAt(h.x, h.z)
  // (a house with a style of its own has its own model, buildHomes; the rest are drawn by kind)
  // (each plain house's body: its instanced mesh and index, which the porches follow when the flood sinks it)
  const bodyOf = new Map()
  const plain = houses.filter(h => !h.style), homeDetails = buildHomes(g, houses.filter(h => h.style), garages, g.smokers = [], g.balconies = [])
  for (const [k, mat] of Object.entries(walls)) {
    const items = plain.filter(h => h.kind === k)
    if (!items.length) { forgetWindows(new Set([mat].flat())); continue }
    if (k === 'block') {
      forgetWindows(new Set([mat].flat())) // (they have materials of their own)
      const as = JSON.stringify(items.map(h => [h.x, h.y, h.z, h.a]))
      const blocks = kept.as === as ? kept.blocks : buildBlockGroup(items)
      Object.assign(kept, { as, blocks })
      g.add(blocks)
      const all = Map.groupBy(blocks.userData.balconies, b => b.of)
      for (const [h, list] of all) if (hasSmoker(h)) {
        const b = list[balconyOf(h, list.length)]
        g.balconies.push({ at: () => [b.x, b.y, b.z, b.ry] })
      }
    }
    else {
      const body = instanced(k === 'house' || k === 'red' ? home : unit, bodyMats(mat, flatRoof), items.map(h => ({ x: h.x, y: h.y - 1.4, z: h.z, ry: h.a, sx: h.w, sy: h.h + 1.4, sz: h.d, color: h.wall })))
      body.name = `houses-${k}`
      items.forEach((h, i) => bodyOf.set(h, [body, i]))
      g.add(body)
    }
  }
  const roofed = plain.filter(h => h.roof >= 0)
  const roofMesh = instanced(roofGeo(), kept.roof ??= roofMat(), roofed.map(h => ({ x: h.x, y: h.y + h.h, z: h.z, ry: h.a, sx: h.w, sy: h.rh > 0 ? h.rh : h.d * .55, sz: h.d, color: h.roof })))
  roofMesh.name = 'house-roofs'
  g.add(roofMesh)
  const ch = roofed.filter((h, i) => h.kind !== 'barn' && i % 3 === 0)
  const stacks = instanced(chimneyGeo(), kept.chimney ??= chimneyMat(), ch.map(h => {
    const c = Math.cos(h.a), s = Math.sin(h.a), u = h.w * .25, v = h.d * .18
    return { x: h.x + u * c + v * s, y: h.y + h.h + .14, z: h.z - u * s + v * c, ry: h.a, sx: .63, sy: (h.rh > 0 ? h.rh : h.d * .55) * .9 + .42, sz: .63 }
  }))
  stacks.name = 'house-stacks'
  g.add(stacks)
  ch.forEach((h, i) => { if (hasFire(h)) g.smokers.push(smoker(stacks, i, [0, 1, 0])) })
  const homes = roofed.filter(h => (h.kind === 'house' || h.kind === 'red') && !(h.rh > 0))
  const porches = houseDetails(g, homes, bodyOf, kept)
  // (what stands out from a styled house's walls, for its yard to keep off: yards.js)
  g.juts = h => (homeDetails.juts.get(h.style) ?? []).map(({ rect: [x0, x1, z0, z1], way }) => {
    const { w, d } = HOME_STYLES[h.style], u = h.w / w, v = h.d / d
    return Object.assign(rectAt(h.x, h.z, h.a, [x0 * u, x1 * u, z0 * v, z1 * v]), { way })
  })
  g.updateDetails = eye => { porches(eye); homeDetails(eye) }
  scene.add(g)
  return g
}

// The styled houses (assets/buildings/homes.js): per style, one batch of painted buildings and one of night windows.
// The close-up trim is a batch of the houses near the camera only, copying their walls' matrices (so it
// sinks with them in the flood). Also draws the garages beside some of them (world/garages.js). Fills `smokers` with
// the chimneys that smoke in winter, and `balconies` with where someone smokes at night. Returns the trim's refresh, updateDetails(eye).
function buildHomes(group, houses, garages, smokers, balconies) {
  const mats = homeMats(), near = [], juts = new Map()
  // (the shut ones and the open ones, with their cars, are two models)
  // (the farmhouse's hall, homestead.js: a model of its own, at its own size)
  for (const hall of garages.filter(g => g.hall)) {
    for (const [p, geo] of Object.entries(hallGeos(hall))) {
      const mesh = instanced(geo, mats[p], [{ x: hall.x, y: hall.y, z: hall.z, ry: hall.a, color: hall[p] }])
      mesh.name = `hall-${p}`
      if (p === 'lit') mesh.castShadow = false
      group.add(mesh)
    }
  }
  for (const open of [false, true]) {
    const some = garages.filter(g => !g.hall && !!g.open === open)
    if (!some.length) continue
    for (const [p, geo] of Object.entries(garageGeos(some[0], open))) {
      const mesh = instanced(geo, mats[p === 'car' ? 'wall' : p], some.map(g => ({ x: g.x, y: g.y, z: g.z, ry: g.a, color: g[p] })))
      mesh.name = `garages-${open ? 'open-' : ''}${p}`
      if (p === 'lit') mesh.castShadow = false
      group.add(mesh)
    }
  }
  for (const [name, items] of Map.groupBy(houses, h => h.style)) {
    const spec = HOME_STYLES[name]
    const geos = homeModel(name, items)
    juts.set(name, geos.juts)
    const places = items.map(h => ({ x: h.x, y: h.y, z: h.z, ry: h.a, sx: h.w / spec.w, sy: h.h / spec.h, sz: h.d / spec.d }))
    const body = instanced(geos.body, mats.body, places)
    const windows = instanced(geos.lit, mats.lit, places, { shadow: false })
    body.name = `homes-${name}-wall`
    windows.name = `homes-${name}-lit`
    group.add(body, windows)
    const { balconies: spots, flues } = geos
    if (spots.length) items.forEach((h, i) => { if (hasSmoker(h)) balconies.push(balcony(body, i, spots[balconyOf(h, spots.length)])) })
    if (flues.length) items.forEach((h, i) => { if (hasFire(h)) smokers.push(smoker(body, i, flues[0])) })
    const trim = new THREE.InstancedMesh(geos.trim, mats.trim, items.length)
    trim.name = `homes-${name}-trim`
    trim.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    trim.count = 0
    trim.visible = false
    trim.receiveShadow = true
    trim.frustumCulled = false
    trim.userData.dynamic = true
    group.add(trim)
    near.push({ items, body, trim, version: -1 })
  }
  const last = new THREE.Vector3(Infinity, Infinity, Infinity), p = new THREE.Vector3(), m = new THREE.Matrix4()
  return Object.assign(eye => {
    const moved = eye.distanceToSquared(last) >= 12 ** 2
    if (moved) last.copy(eye)
    for (const s of near) {
      if (!moved && s.body.instanceMatrix.version === s.version) continue
      s.version = s.body.instanceMatrix.version
      let n = 0
      for (let i = 0; i < s.items.length; i++) {
        const h = s.items[i]
        if (last.distanceToSquared(p.set(h.x, h.y, h.z)) > 240 ** 2) continue
        s.body.getMatrixAt(i, m)
        if (m.elements[0] === 0 && m.elements[1] === 0 && m.elements[2] === 0) continue
        s.trim.setMatrixAt(n++, m)
      }
      s.trim.count = n
      s.trim.visible = n > 0
      if (n) {
        s.trim.instanceMatrix.clearUpdateRanges()
        s.trim.instanceMatrix.addUpdateRange(0, n * 16)
        s.trim.instanceMatrix.needsUpdate = true
      }
    }
  }, { juts })
}

// a chimney top that smokes: `local` on instance i of the mesh, where the instance stands now. One that has sunk (the
// flood lowers the instances) smokes no more
function smoker(mesh, i, local) {
  const m = new THREE.Matrix4(), p = new THREE.Vector3()
  const top = () => { mesh.getMatrixAt(i, m); return p.set(...local).applyMatrix4(m) }
  const dry = top().y
  return { at: () => top().y > dry - .5 ? p.toArray() : null }
}

// someone's place on a balcony of instance i of the mesh, where the instance stands now: none once it has sunk
function balcony(mesh, i, spot) {
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), ahead = new THREE.Vector3()
  const stand = () => {
    mesh.getMatrixAt(i, m)
    ahead.set(Math.sin(spot.ry), 0, Math.cos(spot.ry)).transformDirection(m)
    return p.set(spot.x, spot.y, spot.z).applyMatrix4(m)
  }
  const dry = stand().y
  return { at: () => stand().y > dry - .5 ? [p.x, p.y, p.z, Math.atan2(ahead.x, ahead.z)] : null }
}

// Skip the close-up trim at map scale. Two nearby instance lists share
// one material and refresh only after the camera has moved a few house lengths, or when a house's body moves (bodyOf:
// house -> [its instanced body, index]: the flood sinks it, and its porch and gable trim go down with it, gone once it
// is under)
function houseDetails(group, homes, bodyOf = new Map(), kept = {}) {
  const mat = kept.detail ??= standardMat({ vertexColors: true, roughness: .85 })
  function batch(geo) {
    const mesh = new THREE.InstancedMesh(geo, mat, homes.length)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.count = 0
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    group.add(mesh)
    return mesh
  }
  const walls = batch(porchGeo()), roofs = batch(gableTrimGeo())
  walls.name = 'house-porches'; roofs.name = 'house-gable-trim'
  const last = new THREE.Vector3(Infinity, Infinity, Infinity), o = new THREE.Object3D(), bm = new THREE.Matrix4(), bp = new THREE.Vector3()
  const bodies = [...new Set([...bodyOf.values()].map(([m]) => m))], seen = new Map(bodies.map(m => [m, m.instanceMatrix.version]))
  return eye => {
    // (a body moved: the flood)
    let sank = false
    for (const m of bodies) if (seen.get(m) !== m.instanceMatrix.version) { seen.set(m, m.instanceMatrix.version); sank = true }
    if (!sank && eye.distanceToSquared(last) < 12 ** 2) return
    if (eye.distanceToSquared(last) >= 12 ** 2) last.copy(eye)
    let n = 0
    for (const h of homes) {
      // (how far its body has sunk; none drawn once it is gone)
      let dy = 0
      const b = bodyOf.get(h)
      if (b) { b[0].getMatrixAt(b[1], bm); if (bm.elements[0] === 0 && bm.elements[1] === 0 && bm.elements[2] === 0) continue; dy = bp.setFromMatrixPosition(bm).y - (h.y - 1.4) }
      o.position.set(h.x, h.y + h.h + dy, h.z)
      if (last.distanceToSquared(o.position) > 240 ** 2) continue
      o.rotation.y = h.a
      o.scale.set(h.w, h.h + 1.4, h.d)
      o.updateMatrix()
      walls.setMatrixAt(n, o.matrix)
      o.scale.y = h.d * .55
      o.updateMatrix()
      roofs.setMatrixAt(n, o.matrix)
      n++
    }
    for (const mesh of [walls, roofs]) {
      mesh.count = n
      mesh.visible = n > 0
      if (n) {
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0, n * 16)
        mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
}

// The boulders (props.js planRocks: [{ x, z, s, a, sq, c }]) as the board draws them (world/nature.js): one instanced
// mesh, each rock half sunk into the ground at yAt
export function buildRocks(scene, rocks, yAt) {
  const m = new THREE.InstancedMesh(rockGeo(), rockMat(), Math.max(1, rocks.length)), o = new THREE.Object3D(), c = new THREE.Color()
  m.count = rocks.length
  rocks.forEach((k, i) => {
    o.position.set(k.x, yAt(k.x, k.z) + k.s * .2, k.z)
    o.rotation.set(k.a, k.a * 1.7, 0)
    o.scale.set(k.s, k.s * k.sq, k.s * 1.1)
    o.updateMatrix()
    m.setMatrixAt(i, o.matrix)
    m.setColorAt(i, c.setHex(ROCK[k.c % ROCK.length]))
  })
  m.castShadow = m.receiveShadow = true
  m.name = 'rocks'
  scene.add(m)
  return m
}
