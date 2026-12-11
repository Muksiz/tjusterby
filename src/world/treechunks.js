// Merged tree-chunk geometry and 3-tier LOD rules for the map (issue #171).
// No DOM dependency: pure math + Three.js BufferGeometry packing so tests and benchmarks run headlessly.
import * as THREE from 'three/webgpu'
import { CHUNK } from './lod.js'
import { crownGeos, lod1CrownGeos, lod2CrownGeos, trunkGeo, LEAVES, BARK, TRUNK_H, TRUNK_R } from '../assets/nature/tree.js'

export { CHUNK }
export const SUPER_CELLS = 4
export const SUPER = CHUNK * SUPER_CELLS // 512 units: 4x4 base chunks per LOD 2 super-chunk

// Distance thresholds (units from camera target to chunk centre) and camera-distance cutoff for LOD 0
export const LOD_THRESH = {
  high: { r0: 420, r1: 960, dMax: 950, shadowR: 420 },
  low: { r0: 220, r1: 580, dMax: 500, shadowR: 0 },
}

// Per-LOD default density (fraction of trees kept) and crown horizontal scale boost so thinned tiers stay full
export const LOD_DEFAULTS = [
  { keep: 1, scaleBoost: 1 },
  { keep: .65, scaleBoost: 1.12 },
  { keep: .35, scaleBoost: 1.28 },
]

// Super-chunk index bounds covering rect { x0, z0, x1, z1 }
export function superRange(rect) {
  return {
    si0: Math.floor(rect.x0 / SUPER),
    sj0: Math.floor(rect.z0 / SUPER),
    si1: Math.ceil(rect.x1 / SUPER) - 1,
    sj1: Math.ceil(rect.z1 / SUPER) - 1,
  }
}

// Desired LOD (0 = full, 1 = mid, 2 = far) for base chunk (ci, cj) given camera target and camera distance
export function treeChunkLod(ci, cj, target, dist, low = false) {
  const { r0, r1, dMax } = low ? LOD_THRESH.low : LOD_THRESH.high
  const d = Math.hypot((ci + .5) * CHUNK - target.x, (cj + .5) * CHUNK - target.z)
  if (d <= r0 && dist < dMax) return 0
  if (d <= r1) return 1
  return 2
}

// Deterministic spatial hash from tree coordinates: keeps thinning, height jitter and leaf colour identical whether
// a tree is packed inside a 512x512 super-chunk or its 128x128 child chunk (and nests LOD 2 subset inside LOD 1/0).
function treeHash(x, z) {
  let h = (Math.imul(Math.round(x * 16), 374761393) ^ Math.imul(Math.round(z * 16), 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}

// Weld duplicate vertices in a template geometry (and drop unused vertices) so merged chunks use minimal vertices
// and fit cleanly in Uint16 index buffers. Averaged outward normals stay unit-length for flatShading and gem.js.
function weldTemplate(geo) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, idx = geo.index
  const map = new Map(), pOut = [], nOut = [], iOut = []
  const add = vi => {
    const x = pos.getX(vi), y = pos.getY(vi), z = pos.getZ(vi)
    const k = Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4)
    let id = map.get(k)
    if (id === undefined) {
      id = pOut.length / 3
      map.set(k, id)
      pOut.push(x, y, z)
      nOut.push(0, 0, 0)
    }
    nOut[id * 3] += nor.getX(vi)
    nOut[id * 3 + 1] += nor.getY(vi)
    nOut[id * 3 + 2] += nor.getZ(vi)
    return id
  }
  const count = idx ? idx.count : pos.count
  for (let i = 0; i < count; i++) iOut.push(add(idx ? idx.getX(i) : i))
  for (let i = 0; i < nOut.length; i += 3) {
    const l = Math.hypot(nOut[i], nOut[i + 1], nOut[i + 2]) || 1
    nOut[i] /= l; nOut[i + 1] /= l; nOut[i + 2] /= l
  }
  return {
    pos: new Float32Array(pOut),
    nor: new Float32Array(nOut),
    idx: new Uint16Array(iOut),
    vCount: pOut.length / 3,
    iCount: iOut.length,
  }
}

// Precompute linear 0..255 vertex-colour triples (matching Three.js ColorManagement linear working space)
const _c = new THREE.Color()
const toRgb8 = hex => {
  _c.setHex(hex)
  return [Math.round(_c.r * 255), Math.round(_c.g * 255), Math.round(_c.b * 255)]
}
const LEAF_RGB = LEAVES.map(pal => pal.map(toRgb8))
const BARK_RGB = BARK.map(toRgb8)

// Lazily built welded templates per LOD tier + shared unit trunk
let _templates = null
function templates() {
  if (!_templates) {
    _templates = {
      crowns: [
        crownGeos().map(weldTemplate),
        lod1CrownGeos().map(weldTemplate),
        lod2CrownGeos().map(weldTemplate),
      ],
      trunk: weldTemplate(trunkGeo()),
    }
  }
  return _templates
}

// Pack trees [{ x, z, kind, s, a }] + sampled ground heights into a transferable Float64Array (stride 6: x, y, z, kind, s, a).
// Float64 keeps x/z hashes and transforms bit-identical between main thread and Web Worker.
export function prepareTreeInput(trees, yAt) {
  const n = trees.length
  if (!n) return null
  const out = new Float64Array(n * 6)
  for (let i = 0; i < n; i++) {
    const t = trees[i], o = i * 6
    out[o] = t.x
    out[o + 1] = yAt(t.x, t.z)
    out[o + 2] = t.z
    out[o + 3] = t.kind
    out[o + 4] = t.s
    out[o + 5] = t.a
  }
  return out
}

// Pure TypedArray builder for a tree chunk from packed input (runs in chunkworker.js or on the main thread).
// Returns null if no trees are selected, else { pos, nor, col, sway, idx, min, max, trees, lod }.
export function packTreeBuffers(packed, lod = 0, { stride = 1, scaleBoost = null } = {}) {
  const n = packed ? packed.length / 6 : 0
  if (!n) return null
  const tier = lod <= 0 ? 0 : lod === 1 ? 1 : 2
  const def = LOD_DEFAULTS[tier]
  const keep = Math.min(1, def.keep / Math.max(1e-6, stride))
  const boost = scaleBoost ?? def.scaleBoost
  const vBoost = 1 + (boost - 1) * .45
  const withTrunks = tier === 0
  const { crowns, trunk } = templates()
  const crownTier = crowns[tier]

  // Pass 1: deterministic selection and exact vertex/index counts for single-shot TypedArray allocation
  const selIdx = new Int32Array(n)
  const selHash = new Uint32Array(n)
  let selCount = 0, vTotal = 0, iTotal = 0
  for (let i = 0; i < n; i++) {
    const o = i * 6
    const h = treeHash(packed[o], packed[o + 2])
    if (keep < 1 && (h & 0xffff) / 65536 >= keep) continue
    const ct = crownTier[packed[o + 3]]
    selIdx[selCount] = i
    selHash[selCount] = h
    selCount++
    vTotal += ct.vCount
    iTotal += ct.iCount
    if (withTrunks) { vTotal += trunk.vCount; iTotal += trunk.iCount }
  }
  if (!selCount) return null

  const pos = new Float32Array(vTotal * 3)
  const nor = new Float32Array(vTotal * 3)
  const col = new Uint8Array(vTotal * 3)
  const sway = tier === 0 ? new Float32Array(vTotal * 2) : null
  const idx = vTotal > 65535 ? new Uint32Array(iTotal) : new Uint16Array(iTotal)

  let vOff = 0, iOff = 0
  let minX = Infinity, minY = Infinity, minZ = Infinity
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity

  // Pass 2: transform crowns (and trunks at LOD 0) directly into pre-allocated TypedArrays
  for (let s = 0; s < selCount; s++) {
    const o = selIdx[s] * 6, h = selHash[s]
    const tx = packed[o], y = packed[o + 1], tz = packed[o + 2]
    const kind = packed[o + 3], ts = packed[o + 4], ta = packed[o + 5]
    const sx = ts * boost
    const syBase = ts * (.85 + ((h >>> 16) & 0xff) / 255 * .34)
    const sy = syBase * vBoost
    const ca = Math.cos(ta), sa = Math.sin(ta)
    const pal = LEAF_RGB[kind]
    const rgb = pal[(h >>> 24) % pal.length]
    const cr = rgb[0], cg = rgb[1], cb = rgb[2]
    const ph = tx * .071 + tz * .053

    // Crown vertices
    const ct = crownTier[kind], cp = ct.pos, cn = ct.nor, ci = ct.idx
    const baseV = vOff
    for (let v = 0; v < ct.vCount; v++) {
      const v3 = v * 3
      const px = cp[v3], py = cp[v3 + 1], pz = cp[v3 + 2]
      const rx = px * sx, rz = pz * sx
      const wx = tx + rx * ca + rz * sa
      const wy = y - .2 + py * sy
      const wz = tz - rx * sa + rz * ca

      const o3 = vOff * 3
      pos[o3] = wx; pos[o3 + 1] = wy; pos[o3 + 2] = wz
      if (wx < minX) minX = wx; if (wx > maxX) maxX = wx
      if (wy < minY) minY = wy; if (wy > maxY) maxY = wy
      if (wz < minZ) minZ = wz; if (wz > maxZ) maxZ = wz

      // Inverse-transpose normal transform for non-uniform scale (sx, sy, sx) + Y rotation
      const tnx = cn[v3] * sy, tny = cn[v3 + 1] * sx, tnz = cn[v3 + 2] * sy
      const invL = 1 / (Math.hypot(tnx, tny, tnz) || 1)
      const unx = tnx * invL, unz = tnz * invL
      nor[o3] = unx * ca + unz * sa
      nor[o3 + 1] = tny * invL
      nor[o3 + 2] = -unx * sa + unz * ca

      col[o3] = cr; col[o3 + 1] = cg; col[o3 + 2] = cb
      if (sway) {
        const o2 = vOff * 2
        sway[o2] = py > 1.2 ? (py - 1.2) * ts : 0
        sway[o2 + 1] = ph
      }
      vOff++
    }
    for (let k = 0; k < ct.iCount; k++) idx[iOff++] = baseV + ci[k]

    // Trunk vertices (LOD 0 only; aSway stays 0 so trunks stay rooted)
    if (withTrunks) {
      const tp = trunk.pos, tn = trunk.nor, ti = trunk.idx
      const brgb = BARK_RGB[kind], br = brgb[0], bg = brgb[1], bb = brgb[2]
      const trx = TRUNK_R[kind] * ts, try_ = TRUNK_H[kind] * syBase + .3
      const tBaseV = vOff
      for (let v = 0; v < trunk.vCount; v++) {
        const v3 = v * 3
        const wx = tx + tp[v3] * trx
        const wy = y - .3 + tp[v3 + 1] * try_
        const wz = tz + tp[v3 + 2] * trx
        const o3 = vOff * 3
        pos[o3] = wx; pos[o3 + 1] = wy; pos[o3 + 2] = wz
        if (wx < minX) minX = wx; if (wx > maxX) maxX = wx
        if (wy < minY) minY = wy; if (wy > maxY) maxY = wy
        if (wz < minZ) minZ = wz; if (wz > maxZ) maxZ = wz
        nor[o3] = tn[v3]; nor[o3 + 1] = tn[v3 + 1]; nor[o3 + 2] = tn[v3 + 2]
        col[o3] = br; col[o3 + 1] = bg; col[o3 + 2] = bb
        // sway[vOff*2], sway[vOff*2+1] are already 0 in zero-initialized Float32Array
        vOff++
      }
      for (let k = 0; k < trunk.iCount; k++) idx[iOff++] = tBaseV + ti[k]
    }
  }

  return { pos, nor, col, sway, idx, min: [minX, minY, minZ], max: [maxX, maxY, maxZ], trees: selCount, lod: tier }
}

export function treeGeoFromBuffers(buf) {
  if (!buf) return null
  const { pos, nor, col, sway, idx, min, max, trees, lod } = buf
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true))
  if (sway) geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 2))
  geo.setIndex(new THREE.BufferAttribute(idx, 1))
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(min[0], min[1], min[2]), new THREE.Vector3(max[0], max[1], max[2]))
  geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere())
  geo.userData.trees = trees
  geo.userData.lod = lod
  return geo
}

// Pack a list of trees [{ x, z, kind, s, a }] into a single merged BufferGeometry for the given LOD (0, 1 or 2).
// Returns null if no trees are selected. Sets tight boundingBox/boundingSphere and geo.userData.trees.
export function packTreeChunk(trees, yAt, lod = 0, opts = {}) {
  const packed = prepareTreeInput(trees, yAt)
  if (!packed) return null
  return treeGeoFromBuffers(packTreeBuffers(packed, lod, opts))
}
