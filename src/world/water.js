// The map's lakes and rivers drawn (issue #136): one sheet of water over every pixel the import gave a level
// (water.bin: the water and a pixel round it, Int16 hundredths of a unit, -32768 where there is none), each corner at
// the mean level of the pixels round it, so a river steps down its valley as the elevation model has it.
import * as THREE from 'three/webgpu'
import { finish } from './slices.js'
import { waterShader, waterNormals, DEPTH_MAX } from './watershader.js'

export const NONE = -32768

// the sheet's points and triangles: { pos: [x, y, z, …], idx: [...] } (no three.js in it). Flat water pixels (every
// non-NONE pixel in their 3×3 neighbourhood at the same level, so all four corners sit at that exact level) are
// greedily merged into maximal axis-aligned rectangles with zero error; gently sloping river patches whose grid
// corners stay within TOL centi-units (0.01 world units) of a single triangulated quad are likewise merged into
// planar quads, while steep steps keep single 1×1 quads with exact averaged corners.
const TOL = 1, MAX_STEP = 5, MAX_SLOPE_SPAN = 32
export function waterSheet(...sheet) { return finish(sheetSteps(...sheet)) }
function* sheetSteps(levels, w, h, x0, z0, overSea = false) {
  const corner = new Map(), pos = [], idx = []
  const cornerH = (i, j) => {
    let s = 0, n = 0
    if (j > 0) {
      const r = (j - 1) * w
      if (i > 0) { const l = levels[r + i - 1]; if (l !== NONE) { s += l; n++ } }
      if (i < w) { const l = levels[r + i]; if (l !== NONE) { s += l; n++ } }
    }
    if (j < h) {
      const r = j * w
      if (i > 0) { const l = levels[r + i - 1]; if (l !== NONE) { s += l; n++ } }
      if (i < w) { const l = levels[r + i]; if (l !== NONE) { s += l; n++ } }
    }
    return s / n
  }
  const at = (i, j) => {
    const key = j * (w + 1) + i
    let v = corner.get(key)
    if (v !== undefined) return v
    v = pos.length / 3
    pos.push(x0 + i, cornerH(i, j) / 100, z0 + j)
    corner.set(key, v)
    return v
  }
  const flat = new Uint8Array(w * h)
  for (let j = 0; j < h; j++) {
    if (j % 16 === 15) yield
    const j0 = j > 0 ? j - 1 : 0, j1 = j + 1 < h ? j + 1 : h - 1
    const row = j * w
    for (let i = 0; i < w; i++) {
      const k = row + i, v = levels[k]
      if (v === NONE) continue
      const i0 = i > 0 ? i - 1 : 0, i1 = i + 1 < w ? i + 1 : w - 1
      let ok = 1
      for (let b = j0; b <= j1 && ok; b++) {
        const brow = b * w
        for (let a = i0; a <= i1; a++) {
          const l = levels[brow + a]
          if (l !== NONE && l !== v) { ok = 0; break }
        }
      }
      flat[k] = ok
    }
  }
  const rectOk = (i0, j0, rw, rh) => {
    const a = cornerH(i0, j0), b = cornerH(i0 + rw, j0), c = cornerH(i0, j0 + rh), d = cornerH(i0 + rw, j0 + rh)
    if (Math.abs((a + d) - (b + c)) > TOL * 2 + 1e-6) return false
    for (let dz = 0; dz <= rh; dz++) {
      const tz = dz / rh
      for (let dx = 0; dx <= rw; dx++) {
        const tx = dx / rw
        const ey = tx + tz <= 1
          ? a + (b - a) * tx + (c - a) * tz
          : d + (c - d) * (1 - tx) + (b - d) * (1 - tz)
        if (Math.abs(cornerH(i0 + dx, j0 + dz) - ey) > TOL + 1e-6) return false
      }
    }
    return true
  }
  const done = new Uint8Array(w * h)
  for (let j = 0; j < h; j++) {
    if (j % 8 === 7) yield
    const row = j * w
    for (let i = 0; i < w; i++) {
      const k = row + i, v = levels[k]
      if (v === NONE || done[k]) continue
      let rw = 1, rh = 1
      if (flat[k]) {
        while (i + rw < w) {
          const k2 = row + i + rw
          if (!flat[k2] || done[k2] || levels[k2] !== v) break
          rw++
        }
        outerFlat: while (j + rh < h) {
          const r2 = (j + rh) * w + i
          for (let dx = 0; dx < rw; dx++) {
            const k2 = r2 + dx
            if (!flat[k2] || done[k2] || levels[k2] !== v) break outerFlat
          }
          rh++
        }
      } else {
        while (i + rw < w && rw < MAX_SLOPE_SPAN) {
          const k2 = row + i + rw, v2 = levels[k2]
          if (v2 === NONE || done[k2] || Math.abs(v2 - levels[k2 - 1]) > MAX_STEP) break
          if (!rectOk(i, j, rw + 1, 1)) break
          rw++
        }
        outerSlope: while (j + rh < h && rh < MAX_SLOPE_SPAN) {
          const r2 = (j + rh) * w + i, rPrev = r2 - w
          for (let dx = 0; dx < rw; dx++) {
            const k2 = r2 + dx, v2 = levels[k2]
            if (v2 === NONE || done[k2] || Math.abs(v2 - levels[rPrev + dx]) > MAX_STEP) break outerSlope
            if (dx > 0 && Math.abs(v2 - levels[k2 - 1]) > MAX_STEP) break outerSlope
          }
          if (!rectOk(i, j, rw, rh + 1)) break
          rh++
        }
      }
      for (let dz = 0; dz < rh; dz++) {
        const r2 = (j + dz) * w + i
        for (let dx = 0; dx < rw; dx++) done[r2 + dx] = 1
      }
      // At the mouth of Borgå å the river levels reach zero. Drawing a
      // second translucent surface there leaves dark rectangular patches.
      // Let the sea cover quads within the sheet's one-centi-unit tolerance.
      if (overSea && v <= TOL && cornerH(i, j) <= TOL && cornerH(i + rw, j) <= TOL &&
          cornerH(i, j + rh) <= TOL && cornerH(i + rw, j + rh) <= TOL) continue
      const a = at(i, j), b = at(i + rw, j), c = at(i, j + rh), d = at(i + rw, j + rh)
      idx.push(a, c, b, b, c, d)
    }
  }
  return { pos, idx }
}

// uvRect: the board, for the ripples' texture coordinates to run on from the sea's (its plane's, terrain.js)
export function buildWater(...water) { return finish(waterSteps(...water)) }
// (the same some rows at a time: slices.js)
export function* waterSteps(scene, levels, { w, h, x0, z0 }, material, uvRect = null) {
  const { pos, idx } = yield* sheetSteps(levels, w, h, x0, z0, true), g = new THREE.BufferGeometry()
  yield
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  if (uvRect) {
    const R = uvRect, uv = new Float32Array(pos.length / 3 * 2)
    for (let i = 0, k = 0; i < pos.length; i += 3, k += 2) { uv[k] = (pos[i] - R.x0) / (R.x1 - R.x0); uv[k + 1] = (R.z1 - pos[i + 2]) / (R.z1 - R.z0) }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  }
  g.setIndex(idx)
  yield
  g.computeVertexNormals()
  yield
  const m = new THREE.Mesh(g, material)
  m.name = 'lakes and rivers'
  m.receiveShadow = true
  scene.add(m)
  return m
}

// The water's depth over the board (rect), a byte a texel `step` units apart, 0 to DEPTH_MAX units (as the old board's
// depth map, watershader.js): depthAt(x, z) how deep the water stands there (0 or less on land). box: [x0, z0, x1, z1],
// only that part (into data, as made before). Returns { data, nx, nz }. No three.js.
export function depthGrid(rect, depthAt, opts) { return finish(depthSteps(rect, depthAt, opts)) }
function* depthSteps(rect, depthAt, { step = 2, data = null, box = null } = {}) {
  const nx = Math.round((rect.x1 - rect.x0) / step) + 1, nz = Math.round((rect.z1 - rect.z0) / step) + 1
  data ??= new Uint8Array(nx * nz)
  const [bx0, bz0, bx1, bz1] = box ?? [-Infinity, -Infinity, Infinity, Infinity]
  const i0 = Math.max(0, Math.floor((bx0 - rect.x0) / step)), i1 = Math.min(nx - 1, Math.ceil((bx1 - rect.x0) / step))
  const j0 = Math.max(0, Math.floor((bz0 - rect.z0) / step)), j1 = Math.min(nz - 1, Math.ceil((bz1 - rect.z0) / step))
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const d = depthAt(rect.x0 + i * step, rect.z0 + j * step)
      data[j * nx + i] = d > 0 ? Math.round(Math.min(1, d / DEPTH_MAX) * 255) : 0
    }
    yield
  }
  return { data, nx, nz, step }
}

// The water's look on the sea and lakes (watershader.js waterShader: colour by depth, foam along the
// shore, ripples, the sky reflected; and uIce, which winter.js fades it to ice with). material: the sea's (terrain.js),
// which the lakes and rivers share; rect: the board; depthAt as depthGrid's. Returns { refresh(x0, z0, x1, z1): the
// depth there again (the ground moved: Hammars' flood), update(t): the ripples moved on, dispose() }.
export function dressWater(material, rect, depthAt, opts) { return finish(dressWaterSteps(material, rect, depthAt, opts)) }
// (the same a row at a time: slices.js)
export function* dressWaterSteps(material, rect, depthAt, { step = 2 } = {}) {
  const grid = yield* depthSteps(rect, depthAt, { step })
  const tex = new THREE.DataTexture(grid.data, grid.nx, grid.nz, THREE.RedFormat, THREE.UnsignedByteType)
  tex.magFilter = tex.minFilter = THREE.LinearFilter
  tex.unpackAlignment = 1
  tex.needsUpdate = true
  const W = rect.x1 - rect.x0, D = rect.z1 - rect.z0
  const wn = waterNormals()
  // (a ripple tile a little bigger than the board's, 64: seen from further off on this map, they would be noise)
  wn.repeat.set(W / 110, D / 110)
  Object.assign(material, { normalMap: wn, normalScale: new THREE.Vector2(.3, .3), envMapIntensity: 1.2, roughness: .1, opacity: .87 })
  waterShader(material, tex, grid.nx, grid.nz, { x0: rect.x0, z0: rect.z0, w: (grid.nx - 1) * step, d: (grid.nz - 1) * step })
  material.needsUpdate = true
  return {
    // (the depth map and the ripples, for the lights' streaks: waterlights.js)
    depth: { tex, nx: grid.nx, nz: grid.nz, frame: { x0: rect.x0, z0: rect.z0, w: (grid.nx - 1) * step, d: (grid.nz - 1) * step } },
    ripples: wn,
    refresh(x0, z0, x1, z1) { depthGrid(rect, depthAt, { step, data: grid.data, box: [x0, z0, x1, z1] }); tex.needsUpdate = true },
    update(t) { wn.offset.set(t * .006, t * .0035) },
    // the board gone for good (the shader holds the depth map: nothing that looks through the materials finds it)
    dispose() { tex.dispose() },
  }
}
