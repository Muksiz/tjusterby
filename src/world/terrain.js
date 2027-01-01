// The map's ground (issue #136): the board in square chunks, each a mesh as fine as its distance from the
// camera needs (a half-unit between points close by, eight far off — merged into 4x4 super-chunks where every child is
// coarse), cut and filled to the roads (ground.js), with the import's ground picture on it; and the sea, one sheet at
// y = 0.
import * as THREE from 'three/webgpu'
import {
  uniform, renderGroup, Fn, If, float, vec2, vec3, vec4, sin, dot, mod, floor, fract,
  mix, smoothstep, distance, uv, texture, positionWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix, dFdx, dFdy,
} from 'three/tsl'
import { standardMat } from './material.js'
import { parallaxOn } from './parallax.js'
import { snowUniforms } from './winter.js'
import { chunkLod, CHUNK, TERRAIN_SUPER } from './lod.js'
import { rng } from './geo.js'
import { createCost } from './stream.js'
import { finish } from './slices.js'

// reusable height-sample scratch buffer so chunk builds do not churn temporary TypedArrays
let scratchH = new Float32Array(0)

// sample (nx + 2) x (nz + 2) heights for a rectangular terrain region (one point beyond each edge so seam normals match).
// Writes into `out` when large enough, otherwise allocates a new exact-sized Float32Array (ready to transfer to a worker).
// Only rows j0 to j1 - 1 (of nz + 2) when given: a big region sampled a few rows a frame (createTerrain's update).
// yAt(x, z, q) is told the points' spacing: the ground as drawn kept under the roads that far round (roadfloor.js).
export const regionRows = (d, q) => Math.round(d / q) + 3
export function sampleRegionHeights(x0, z0, w, d, q, yAt, rect, out = null, j0 = 0, j1 = Infinity) {
  const nx = Math.round(w / q) + 1, nz = Math.round(d / q) + 1
  const mx = nx + 2, mz = nz + 2, mCount = mx * mz
  const H = out && out.length >= mCount ? out : new Float32Array(mCount)
  const rx0 = rect.x0, rx1 = rect.x1, rz0 = rect.z0, rz1 = rect.z1
  for (let j = Math.max(0, j0), je = Math.min(mz, j1); j < je; j++) {
    const rawZ = z0 + (j - 1) * q
    const cz = rawZ < rz0 ? rz0 : rawZ > rz1 ? rz1 : rawZ
    const rowOff = j * mx
    for (let i = 0; i < mx; i++) {
      const rawX = x0 + (i - 1) * q
      const cx = rawX < rx0 ? rx0 : rawX > rx1 ? rx1 : rawX
      H[rowOff + i] = yAt(cx, cz, q)
    }
  }
  return H
}

// pure TypedArray builder for a terrain region from pre-sampled heights H (no DOM, no three.js — runs in chunkworker.js too)
export function buildRegionBuffers(x0, z0, w, d, q, H, rect, tex) {
  const nx = Math.round(w / q) + 1, nz = Math.round(d / q) + 1
  const mx = nx + 2
  const gridV = nx * nz
  const totalV = gridV + 2 * (nx + nz)
  const gridI = (nx - 1) * (nz - 1) * 6
  const totalI = gridI + (2 * (nx - 1) + 2 * (nz - 1)) * 6

  const pos = new Float32Array(totalV * 3)
  const uv = new Float32Array(totalV * 2)
  const nor = new Float32Array(totalV * 3)
  const idx = totalV <= 65535 ? new Uint16Array(totalI) : new Uint32Array(totalI)

  const rx0 = rect.x0, rx1 = rect.x1, rz0 = rect.z0, rz1 = rect.z1
  const invW = 1 / tex.w, invH = 1 / tex.h, q2 = 2 * q, q2sq = q2 * q2
  let p3 = 0, u2 = 0
  for (let j = 0; j < nz; j++) {
    const rawZ = z0 + j * q
    const z = rawZ < rz0 ? rz0 : rawZ > rz1 ? rz1 : rawZ
    const v = 1 - (z - tex.z0) * invH
    const hRow = (j + 1) * mx + 1
    for (let i = 0; i < nx; i++) {
      const rawX = x0 + i * q
      const x = rawX < rx0 ? rx0 : rawX > rx1 ? rx1 : rawX
      const k = hRow + i
      pos[p3] = x; pos[p3 + 1] = H[k]; pos[p3 + 2] = z
      uv[u2++] = (x - tex.x0) * invW; uv[u2++] = v
      const nxv = H[k - 1] - H[k + 1], nzv = H[k - mx] - H[k + mx]
      const invL = 1 / Math.sqrt(nxv * nxv + q2sq + nzv * nzv)
      nor[p3] = nxv * invL; nor[p3 + 1] = q2 * invL; nor[p3 + 2] = nzv * invL
      p3 += 3
    }
  }

  // Split each quad along its flatter diagonal so shorelines and slopes align with elevation contours in every
  // direction instead of producing sawtooth steps perpendicular to a fixed diagonal.
  let ii = 0
  for (let j = 0; j < nz - 1; j++) {
    const r0 = j * nx, r1 = r0 + nx
    const h0 = (j + 1) * mx + 1, h1 = h0 + mx
    for (let i = 0; i < nx - 1; i++) {
      const a = r0 + i, b = r1 + i
      const d0 = H[h0 + i] - H[h1 + i + 1]
      const d1 = H[h0 + i + 1] - H[h1 + i]
      if ((d0 < 0 ? -d0 : d0) < (d1 < 0 ? -d1 : d1)) {
        idx[ii++] = a; idx[ii++] = b; idx[ii++] = b + 1
        idx[ii++] = a; idx[ii++] = b + 1; idx[ii++] = a + 1
      } else {
        idx[ii++] = a; idx[ii++] = b; idx[ii++] = a + 1
        idx[ii++] = a + 1; idx[ii++] = b; idx[ii++] = b + 1
      }
    }
  }

  // the skirt: each edge's points again, lower, written straight into the pre-allocated buffers
  const drop = 1.5 + q
  let vi = gridV
  const addEdge = (start, step, count, rim) => {
    const o = vi
    for (let m = 0; m < count; m++) {
      const k = start + m * step, k3 = k * 3, v3 = vi * 3
      pos[v3] = pos[k3]; pos[v3 + 1] = pos[k3 + 1] - drop; pos[v3 + 2] = pos[k3 + 2]
      nor[v3] = nor[k3]; nor[v3 + 1] = nor[k3 + 1]; nor[v3 + 2] = nor[k3 + 2]
      uv[vi * 2] = uv[k * 2]; uv[vi * 2 + 1] = uv[k * 2 + 1]
      vi++
    }
    for (let m = 0; m < count - 1; m++) {
      const a = start + m * step, b = a + step, c = o + m
      // (facing out: a gap is seen from the neighbour's side; none along the board's rim, where its frame stands: frame.js)
      if (rim) { idx.fill(a, ii, ii + 6); ii += 6; continue }
      idx[ii++] = a; idx[ii++] = b; idx[ii++] = c
      idx[ii++] = b; idx[ii++] = c + 1; idx[ii++] = c
    }
  }
  addEdge(0, 1, nx, z0 <= rz0)
  addEdge(nz * nx - 1, -1, nx, z0 + (nz - 1) * q >= rz1)
  addEdge((nz - 1) * nx, -nx, nz, x0 <= rx0)
  addEdge(nx - 1, nx, nz, x0 + (nx - 1) * q >= rx1)

  return { pos, uv, nor, idx }
}

// The height at (x, z) of the ground as drawn with points q apart: the flat triangle there, its square split as above
export function drawnHeight(x, z, q, yAt) {
  const i = Math.floor(x / q), j = Math.floor(z / q), u = x / q - i, v = z / q - j
  const a = yAt(i * q, j * q, q), b = yAt(i * q, (j + 1) * q, q), a1 = yAt((i + 1) * q, j * q, q), b1 = yAt((i + 1) * q, (j + 1) * q, q)
  if (Math.abs(a - b1) < Math.abs(a1 - b)) return v > u ? a + (b1 - b) * u + (b - a) * v : a + (a1 - a) * u + (b1 - a1) * v
  return u + v < 1 ? a + (a1 - a) * u + (b - a) * v : b1 + (b - b1) * (1 - u) + (a1 - b1) * (1 - v)
}

export function regionGeoFromBuffers({ pos, uv, nor, idx }) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  return g
}

// the mesh of a rectangular terrain region [x0, x0 + w] x [z0, z0 + d] (clamped to rect) with points `q` units apart,
// and a skirt round its edge that hangs down so no gap shows against a coarser neighbour. Pre-allocates exact-sized
// TypedArrays directly (Uint16Array when vertex count <= 65535, else Uint32Array).
export function regionGeometry(x0, z0, w, d, q, yAt, rect, tex) {
  const nx = Math.round(w / q) + 1, nz = Math.round(d / q) + 1
  const mCount = (nx + 2) * (nz + 2)
  if (scratchH.length < mCount) scratchH = new Float32Array(mCount)
  const H = sampleRegionHeights(x0, z0, w, d, q, yAt, rect, scratchH)
  return regionGeoFromBuffers(buildRegionBuffers(x0, z0, w, d, q, H, rect, tex))
}

export function chunkGeometry(ci, cj, q, yAt, rect, tex) {
  return regionGeometry(ci * CHUNK, cj * CHUNK, CHUNK, CHUNK, q, yAt, rect, tex)
}

// One channel shared by both boards. Mipmaps average the flecks back to neutral as they get smaller than a pixel.
let grainTile
export function groundGrain() {
  if (grainTile) return grainTile
  const size = 256, r = rng(283)
  const data = new Uint8Array(size * size)
  for (let i = 0; i < data.length; i++) data[i] = r() * 256
  const t = new THREE.DataTexture(data, size, size, THREE.RedFormat)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  grainTile = t
  return t
}

// Wider patches and irregular edges fade with distance and are skipped on low quality.
const terrainHash = Fn(([p]) => fract(sin(dot(mod(p, 289.0), vec2(127.1, 311.7))).mul(43758.5453)))
const terrainNoise = Fn(([p]) => {
  const i = floor(p), f = fract(p)
  const u = f.mul(f).mul(float(3.0).sub(f.mul(2.0)))
  return mix(
    mix(terrainHash(i), terrainHash(i.add(vec2(1.0, 0.0))), u.x),
    mix(terrainHash(i.add(vec2(0.0, 1.0))), terrainHash(i.add(vec2(1.0, 1.0))), u.x),
    u.y
  )
})

// (at: the point the grit and the patches are fixed to: the world, or a moved group's own frame, trip.js, with uCam in it too)
const GRIT = .25
export function detailed(mat, mapTex, tex, uDetail, uCam, at = positionWorld) {
  const grain = groundGrain()
  const mapPx = uniform(new THREE.Vector2(1 / tex.w, -1 / tex.h)).setGroup(renderGroup)
  mat.fx.terrain = { key: at === positionWorld ? 'terrain-detail' : 'terrain-detail-own' }
  // the grit casts light and shade near the eye (the slope of its picture, taken a texel to either side), not on Låg nor
  // under the snow. (A moved group's own frame is turned from the world: none there)
  if (at === positionWorld) mat.fx.terrain.normal = () => {
    const p = positionWorld.xz.mul(1 / 16).toVar(), gx = dFdx(p).toVar(), gy = dFdy(p).toVar(), n = normalWorldGeometry.toVar()
    const near = smoothstep(7, 32, distance(positionWorld, cameraPosition)).oneMinus().mul(parallaxOn).mul(snowUniforms.uSnow.oneMinus()).toVar()
    If(near.greaterThan(.01), () => {
      const look = d => texture(grain, p.add(d)).grad(gx, gy).r, g = look(vec2(0)).toVar(), e = 1 / 256
      n.addAssign(vec3(g.sub(look(vec2(e, 0))), 0, g.sub(look(vec2(0, e)))).mul(near.mul(GRIT)))
    })
    return n.normalize().transformDirection(cameraViewMatrix)
  }
  mat.colorNode = Fn(() => {
    const uvOff = vec2(0.0).toVar()
    const shade = float(1.0).toVar()
    If(uDetail.greaterThan(0.5), () => {
      const dFade = float(1.0).sub(smoothstep(220.0, 750.0, distance(at.xz, uCam.xz)))
      If(dFade.greaterThan(0.01), () => {
        const p = at.xz
        const wob = vec2(terrainNoise(p.mul(0.9)).sub(0.5), terrainNoise(p.mul(0.9).add(17.3)).sub(0.5)).mul(1.1)
          .add(vec2(terrainNoise(p.mul(2.3)).sub(0.5), terrainNoise(p.mul(2.3).add(5.7)).sub(0.5)).mul(0.25))
        uvOff.assign(wob.mul(mapPx).mul(dFade))
        const patches = terrainNoise(p.mul(.43)).mul(.07).add(terrainNoise(p.mul(.09)).mul(.09))
        shade.assign(mix(1, patches.add(.91), dFade))
      })
    })
    // Two scales in world space keep fine grit and looser clumps fixed across chunk edges and LOD changes.
    const fine = texture(grain, at.xz.mul(1 / 16)).r
    const coarse = texture(grain, at.zx.mul(1 / 73)).r
    shade.addAssign(fine.sub(.5).mul(.32).add(coarse.sub(.5).mul(.18)))
    const sampled = texture(mapTex, uv().add(uvOff))
    return vec4(sampled.rgb.mul(shade), sampled.a)
  })()
  return mat
}

// mat: something lying on the ground made to look like it (the dirt roads' banks, roadmesh.js): the ground's picture and grit
// where it stands in the world. mapTex, tex: the terrain's texture and what it covers
export function groundLike(mat, mapTex, tex) {
  const grain = groundGrain(), p = positionWorld
  mat.color.set(0xffffff)
  mat.colorNode = Fn(() => {
    const shade = float(1).add(texture(grain, p.xz.mul(1 / 16)).r.sub(.5).mul(.32)).add(texture(grain, p.zx.mul(1 / 73)).r.sub(.5).mul(.18))
    return vec4(texture(mapTex, vec2(p.x.sub(tex.x0).div(tex.w), float(1).sub(p.z.sub(tex.z0).div(tex.h)))).rgb.mul(shade), 1)
  })()
  mat.needsUpdate = true
}

// rect: the board; tex: { image, x0, z0, w, h } the ground picture; yAt(x, z, q): the ground as drawn, with points q apart
export function createTerrain(scene, opts) { return finish(terrainSteps(scene, opts)) }
// (the same a coarse square at a time: slices.js)
export function* terrainSteps(scene, { rect, tex, yAt, low = false, worker = null, stream = null, unseen = null }) {
  let isLow = !!low
  // (unseen(x0, z0, x1, z1): all black now, unseen.js. No detail there)
  const lodAt = (ci, cj, cam, low) => unseen?.(ci * CHUNK, cj * CHUNK, (ci + 1) * CHUNK, (cj + 1) * CHUNK) ? 8 : chunkLod(ci, cj, cam, low)
  const rectBox = { x0: rect.x0, x1: rect.x1, z0: rect.z0, z1: rect.z1 }
  const texBox = { x0: tex.x0, z0: tex.z0, w: tex.w, h: tex.h }
  const t = new THREE.Texture(tex.image)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = isLow ? 1 : 8
  t.needsUpdate = true
  const uDetail = uniform(isLow ? 0 : 1).setGroup(renderGroup)
  const uCam = uniform(new THREE.Vector3()).setGroup(renderGroup)
  const mat = detailed(standardMat({ map: t, roughness: .96, metalness: 0 }), t, tex, uDetail, uCam)
  const group = new THREE.Group()
  group.name = 'ground'
  scene.add(group)

  const ci0 = Math.floor(rect.x0 / CHUNK), cj0 = Math.floor(rect.z0 / CHUNK)
  const ci1 = Math.ceil(rect.x1 / CHUNK) - 1, cj1 = Math.ceil(rect.z1 / CHUNK) - 1
  const SUPER = Math.round(TERRAIN_SUPER / CHUNK)
  const si0 = Math.floor(ci0 / SUPER), sj0 = Math.floor(cj0 / SUPER)
  const si1 = Math.floor(ci1 / SUPER), sj1 = Math.floor(cj1 / SUPER)

  const chunks = new Map() // "ci,cj" -> { mesh, q }
  const geoms = new Map() // "ci,cj:q" -> geometry (kept for going back)
  const supers = new Map() // "si,sj" -> { key, si, sj, a0, a1, b0, b1, mesh, split, wantSplit, dirty }
  const inflight = new Map() // "ci,cj:q" -> { jobId, gen }
  const MAX_INFLIGHT = 4
  // (the main thread's time a frame for sampling heights to send to the worker, ms; a fine chunk's take about 8 ms in
  // all, so one is spread over several frames rather than dropping one: at speed on the motorway a new one is needed
  // every second or so)
  const SAMPLE_MS = 2
  // (with stream, the frame's streaming time shared with the rest: world/stream.js; what 8 rows are expected to take)
  const rowCost = createCost(.3)
  let refreshGen = 0
  let queue = []
  // (the chunk whose heights are being sampled: { ci, cj, q, s, gk, H, row, rows, gen })
  let sampling = null

  const cancelInflight = () => {
    refreshGen++
    sampling = null
    for (const e of inflight.values()) worker?.cancel(e.jobId)
    inflight.clear()
  }

  const geometryOf = (ci, cj, q) => {
    const k = ci + ',' + cj + ':' + q
    if (!geoms.has(k)) geoms.set(k, chunkGeometry(ci, cj, q, yAt, rect, tex))
    return geoms.get(k)
  }
  const superGeometry = s => regionGeometry(
    s.a0 * CHUNK, s.b0 * CHUNK,
    (s.a1 - s.a0 + 1) * CHUNK, (s.b1 - s.b0 + 1) * CHUNK,
    8, yAt, rect, tex,
  )
  function rebuildSuper(s) {
    const g = superGeometry(s), old = s.mesh.geometry
    s.mesh.geometry = g
    old.dispose()
    s.dirty = false
  }
  function childrenReady(s) {
    for (let cj = s.b0; cj <= s.b1; cj++)
      for (let ci = s.a0; ci <= s.a1; ci++)
        if (!chunks.has(ci + ',' + cj)) return false
    return true
  }
  function splitSuper(s) {
    if (s.split) return
    group.remove(s.mesh)
    for (let cj = s.b0; cj <= s.b1; cj++)
      for (let ci = s.a0; ci <= s.a1; ci++)
        group.add(chunks.get(ci + ',' + cj).mesh)
    s.split = true
  }
  function unsplitSuper(s) {
    if (!s.split) return
    for (let cj = s.b0; cj <= s.b1; cj++)
      for (let ci = s.a0; ci <= s.a1; ci++) {
        const c = chunks.get(ci + ',' + cj)
        if (c) group.remove(c.mesh)
      }
    if (s.dirty) rebuildSuper(s)
    group.add(s.mesh)
    s.split = false
  }
  function showChild(ci, cj, q, s) {
    const k = ci + ',' + cj, c = chunks.get(k)
    if (!c || c.q !== q) {
      const g = geometryOf(ci, cj, q)
      if (c) {
        c.mesh.geometry = g
        c.q = q
      } else {
        const m = new THREE.Mesh(g, mat)
        m.receiveShadow = true
        m.name = 'chunk ' + k
        chunks.set(k, { mesh: m, q })
        if (s.split) group.add(m)
      }
    }
    if (!s.split && s.wantSplit && childrenReady(s)) splitSuper(s)
  }

  // the first view: coarse 4x4 super-chunks across the board
  for (let sj = sj0; sj <= sj1; sj++) for (let si = si0; si <= si1; si++) {
    const a0 = Math.max(ci0, si * SUPER), a1 = Math.min(ci1, si * SUPER + SUPER - 1)
    const b0 = Math.max(cj0, sj * SUPER), b1 = Math.min(cj1, sj * SUPER + SUPER - 1)
    const key = si + ',' + sj
    const s = { key, si, sj, a0, a1, b0, b1, mesh: null, split: false, wantSplit: false, dirty: false }
    const m = new THREE.Mesh(superGeometry(s), mat)
    m.receiveShadow = true
    m.name = 'super ' + key
    s.mesh = m
    group.add(m)
    supers.set(key, s)
    yield
  }

  // the sampled heights of a chunk to the worker, its geometry shown when back (if still wanted)
  function submit({ ci, cj, q, s, gk, H: heights, gen }) {
    let done = false
    const jobId = worker.submit(
      { type: 'terrain', x0: ci * CHUNK, z0: cj * CHUNK, w: CHUNK, d: CHUNK, q, rect: rectBox, tex: texBox, heights },
      [heights.buffer],
      (buf, err) => {
        done = true
        inflight.delete(gk)
        if (gen !== refreshGen) return
        if (err || !buf) {
          if (s.wantSplit && (!last || lodAt(ci, cj, last, isLow) === q)) showChild(ci, cj, q, s)
          return
        }
        const g = regionGeoFromBuffers(buf)
        if (geoms.has(gk)) g.dispose()
        else geoms.set(gk, g)
        if (s.wantSplit && (!last || lodAt(ci, cj, last, isLow) === q)) showChild(ci, cj, q, s)
      },
    )
    if (jobId) { if (!done) inflight.set(gk, { jobId, gen }) }
    else showChild(ci, cj, q, s)
  }

  // the sea
  const water = new THREE.Mesh(new THREE.PlaneGeometry(rect.x1 - rect.x0, rect.z1 - rect.z0).rotateX(-Math.PI / 2).translate((rect.x0 + rect.x1) / 2, 0, (rect.z0 + rect.z1) / 2),
    standardMat({ color: 0x2c86a0, roughness: .12, metalness: .05, transparent: true, opacity: .8 }))
  water.name = 'sea'
  water.receiveShadow = true
  scene.add(water)

  let last = null
  return {
    group, water, chunks, supers, texture: t, material: mat, uDetail, uCam,
    // the ground as drawn close by, for the player's wheels (chunkLod's finest)
    drawnAt: (x, z) => drawnHeight(x, z, isLow ? 2 : .5, yAt),
    setQuality(lowArg) {
      isLow = typeof lowArg === 'string' ? lowArg === 'low' : !!lowArg
      uDetail.value = isLow ? 0 : 1
      t.anisotropy = isLow ? 1 : 8
      t.needsUpdate = true
      cancelInflight()
      last = null
    },
    // the ground in (x0, z0)-(x1, z1) has changed (yAt gives other heights there: Hammars' flood, road tool): its
    // base chunks and super-chunks made again
    refresh(...box) { finish(this.refreshSteps([box])) },
    // (several such boxes [x0, z0, x1, z1] at once, each square made once however many lie in it, a piece at a time: slices.js)
    * refreshSteps(boxes) {
      cancelInflight()
      const old = [], touched = new Set()
      for (const [x0, z0, x1, z1] of boxes) {
        const a0 = Math.max(ci0, Math.floor(x0 / CHUNK)), a1 = Math.min(ci1, Math.floor(x1 / CHUNK))
        const b0 = Math.max(cj0, Math.floor(z0 / CHUNK)), b1 = Math.min(cj1, Math.floor(z1 / CHUNK))
        for (let cj = b0; cj <= b1; cj++) for (let ci = a0; ci <= a1; ci++) {
          const k = ci + ',' + cj, prefix = k + ':'
          for (const [gk, g] of geoms) if (gk.startsWith(prefix)) { old.push(g); geoms.delete(gk) }
          const s = supers.get(Math.floor(ci / SUPER) + ',' + Math.floor(cj / SUPER))
          if (s) touched.add(s)
          const c = chunks.get(k)
          if (c) {
            if (s?.split) c.mesh.geometry = geometryOf(ci, cj, c.q)
            else chunks.delete(k)
          }
        }
      }
      for (const s of touched) {
        if (s.split) s.dirty = true
        else { rebuildSuper(s); yield }
      }
      for (const g of old) g.dispose()
      if (queue.length || worker) last = null
    },
    // call every frame with the camera's place: super-chunks stay coarse when all children want q = 8, and split
    // into fine base chunks within a per-frame time budget when closer
    // the board gone for good: what is kept for going back and not in the scene (unload.js frees what is)
    dispose() {
      cancelInflight()
      for (const g of geoms.values()) g.dispose()
      for (const s of supers.values()) s.mesh.geometry.dispose()
      geoms.clear(); chunks.clear(); supers.clear(); queue = []
    },
    // what is black has changed: all of it is looked at again
    relook() { last = null },
    update(cam) {
      uCam.value.set(cam.x, cam.y, cam.z)
      if (!last || Math.hypot(cam.x - last.x, cam.y - last.y, cam.z - last.z) > 12) {
        last = { x: cam.x, y: cam.y, z: cam.z }
        queue = []
        for (const s of supers.values()) {
          let needSplit = false
          for (let cj = s.b0; cj <= s.b1 && !needSplit; cj++)
            for (let ci = s.a0; ci <= s.a1; ci++)
              if (lodAt(ci, cj, cam, isLow) < 8) { needSplit = true; break }
          s.wantSplit = needSplit
          if (!needSplit) {
            if (s.split) unsplitSuper(s)
            continue
          }
          const sx0 = s.a0 * CHUNK, sz0 = s.b0 * CHUNK, sx1 = (s.a1 + 1) * CHUNK, sz1 = (s.b1 + 1) * CHUNK
          const sBoxDist = Math.hypot(Math.max(sx0 - cam.x, 0, cam.x - sx1), Math.max(sz0 - cam.z, 0, cam.z - sz1))
          const sd = Math.hypot((sx0 + sx1) * .5 - cam.x, (sz0 + sz1) * .5 - cam.z)
          for (let cj = s.b0; cj <= s.b1; cj++) for (let ci = s.a0; ci <= s.a1; ci++) {
            const q = lodAt(ci, cj, cam, isLow), c = chunks.get(ci + ',' + cj)
            if (!c || c.q !== q) {
              const d = Math.hypot((ci + .5) * CHUNK - cam.x, (cj + .5) * CHUNK - cam.z)
              queue.push({ ci, cj, q, s, prio: s.split ? d : sBoxDist, sd, d })
            }
          }
          if (!s.split && childrenReady(s)) splitSuper(s)
        }
        queue.sort((a, b) => (a.prio - b.prio) || (a.sd - b.sd) || (a.d - b.d))
        // (geometries far from use are let go)
        if (geoms.size > 300) {
          for (const s of supers.values()) {
            if (s.split || s.wantSplit) continue
            for (let cj = s.b0; cj <= s.b1; cj++)
              for (let ci = s.a0; ci <= s.a1; ci++)
                chunks.delete(ci + ',' + cj)
          }
          for (const [k, g] of geoms) {
            const [cc, q] = k.split(':')
            if (chunks.get(cc)?.q !== +q) { g.dispose(); geoms.delete(k) }
          }
        }
      }
      const t0 = performance.now()
      if (!worker) {
        for (let n = 0; n < 4 && queue.length; n++) {
          if (n > 0 && performance.now() - t0 > 2.5) break
          const { ci, cj, q, s } = queue.shift()
          showChild(ci, cj, q, s)
        }
        return queue.length
      }
      // (the heights sampled here a few rows at a time, within SAMPLE_MS; the geometry built in the worker)
      while (true) {
        if (sampling) {
          const S = sampling
          // (passed by before it was done: no longer wanted at this detail)
          if (!S.s.wantSplit || (last && lodAt(S.ci, S.cj, last, isLow) !== S.q)) { sampling = null; continue }
          while (S.row < S.rows) {
            if (stream ? !stream.can('terrain', rowCost.ms) : performance.now() - t0 > SAMPLE_MS) break
            const ts = performance.now(), j1 = Math.min(S.rows, S.row + 8)
            sampleRegionHeights(S.ci * CHUNK, S.cj * CHUNK, CHUNK, CHUNK, S.q, yAt, rectBox, S.H, S.row, j1)
            S.row = j1
            const took = performance.now() - ts
            rowCost.took(took); stream?.spend('terrain', took)
          }
          if (S.row < S.rows) break
          sampling = null
          submit(S)
          continue
        }
        // (nothing it could start: not asking for time, which another could use)
        if (inflight.size >= MAX_INFLIGHT && queue.length) { const { ci, cj, q } = queue[0], gk = ci + ',' + cj + ':' + q; if (!geoms.has(gk) && !inflight.has(gk)) break }
        if (!queue.length || (stream ? !stream.can('terrain', rowCost.ms) : performance.now() - t0 > SAMPLE_MS)) break
        const job = queue[0]
        const { ci, cj, q, s } = job
        const gk = ci + ',' + cj + ':' + q
        if (geoms.has(gk)) {
          queue.shift()
          showChild(ci, cj, q, s)
          continue
        }
        if (inflight.has(gk)) {
          queue.shift()
          continue
        }
        queue.shift()
        const rows = regionRows(CHUNK, q)
        sampling = { ci, cj, q, s, gk, H: new Float32Array(rows * rows), row: 0, rows, gen: refreshGen }
      }
      return queue.length + inflight.size + (sampling ? 1 : 0)
    },
  }
}
