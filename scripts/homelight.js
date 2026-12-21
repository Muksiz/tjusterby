// Bake the home's indirect light into public/home/light.bin (issue #425): paths traced from every probe of homelight.js
// through the rooms' and the garden's own geometry, one amount and direction for the open sky's light, one for the
// lamps', and an amount for the fires'. Run again when walls, windows, lamps or big furniture move.
//   bun scripts/homelight.js [rays a probe, 64]
import '../tests/canvas-stub.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { deflateSync } from 'node:zlib'
import { HOME_FIRES, HOME_LAMPS, LIGHT_BYTES, LIGHT_COUNT, LIGHT_GRID, LIGHT_SIZE, LIGHT_TOP, packLight, probeAt } from '../src/world/homelight.js'

const main = Bun.isMainThread, LEAF = 1
const [NX, NY, NZ] = LIGHT_SIZE

// ---------- the scene as triangles in a tree of boxes ----------
async function geometry() {
  const { createSurfaces } = await import('../src/assets/home/surfaces.js')
  const S = createSurfaces({ size: 16 })
  const houses = [
    (await import('../src/assets/home/architecture.js')).buildHomeArchitecture(S).group,
    (await import('../src/assets/home/interior.js')).buildHomeInterior(S).group,
    (await import('../src/assets/home/backyard.js')).buildHomeBackyard(S, 0, true).group,
  ]
  const dog = o => !!o && (o.name === 'home-dog' || dog(o.parent))
  const tris = [], kind = [], albedo = [], v = Array.from({ length: 3 }, () => [0, 0, 0])
  for (const g of houses) {
    g.updateMatrixWorld(true)
    g.traverse(o => {
      const { position: P, color: C, finish } = o.geometry?.attributes ?? {}
      // (glass, lamps, flames and the grass let light by; what has no surface is one of those)
      if (!o.isMesh || !P || !finish || o.material.transparent || o.geometry.isInstancedBufferGeometry) return
      const at = o.geometry.index?.array ?? null
      if (o.material.emissive && o.material.emissive.getHex()) return
      if (/yard-(crops|blossom|litter|fruit|flowers)/.test(o.name) || dog(o)) return
      const m = o.matrixWorld.elements, leafy = /leaves|plants/.test(o.name) ? LEAF : 0
      for (let i = 0; i < (at?.length ?? P.count); i += 3) {
        const c0 = at ? at[i] : i
        for (let k = 0; k < 3; k++) { const j = at ? at[i + k] : i + k, x = P.getX(j), y = P.getY(j), z = P.getZ(j); v[k][0] = m[0] * x + m[4] * y + m[8] * z + m[12]; v[k][1] = m[1] * x + m[5] * y + m[9] * z + m[13]; v[k][2] = m[2] * x + m[6] * y + m[10] * z + m[14] }
        const [a, b, c] = v, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]
        // (what is smaller than a coin matters to nobody's shade, but to the time it takes)
        if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) < 1.5e-4) continue
        tris.push(...a, ...b, ...c); kind.push(leafy)
        albedo.push(Math.min(.82, C ? .25 * C.getX(c0) + .6 * C.getY(c0) + .15 * C.getZ(c0) : .4))
      }
    })
  }
  return { tris: new Float32Array(tris), kind, albedo }
}
function tree({ tris, kind, albedo }) {
  const n = kind.length, order = new Uint32Array(n).map((_, i) => i), mid = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) mid[i * 3 + k] = (tris[i * 9 + k] + tris[i * 9 + 3 + k] + tris[i * 9 + 6 + k]) / 3
  const box = [], node = [] // node: [first or left child, count (0 inside)]
  const BINS = 12
  const build = (from, to) => {
    const at = node.length / 2
    node.push(0, 0)
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]
    for (let i = from; i < to; i++) { const t = order[i]; for (let k = 0; k < 3; k++) { for (let j = 0; j < 9; j += 3) { const p = tris[t * 9 + j + k]; if (p < lo[k]) lo[k] = p; if (p > hi[k]) hi[k] = p } const c = mid[t * 3 + k]; if (c < cl[k]) cl[k] = c; if (c > ch[k]) ch[k] = c } }
    box.push(...lo, ...hi)
    if (to - from <= 4) { node[at * 2] = from; node[at * 2 + 1] = to - from; return at }
    let best = Infinity, axis = 0, cut = 0
    for (let k = 0; k < 3; k++) {
      const s = ch[k] - cl[k]
      if (s < 1e-5) continue
      const bins = Array.from({ length: BINS }, () => [0, 1e9, 1e9, 1e9, -1e9, -1e9, -1e9])
      for (let i = from; i < to; i++) { const t = order[i], b = bins[Math.min(BINS - 1, Math.floor((mid[t * 3 + k] - cl[k]) / s * BINS))]; b[0]++; for (let j = 0; j < 9; j++) { const p = tris[t * 9 + j], q = j % 3; if (p < b[1 + q]) b[1 + q] = p; if (p > b[4 + q]) b[4 + q] = p } }
      const sweep = dir => { const out = [], a = [0, 1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < BINS - 1; i++) { const b = bins[dir > 0 ? i : BINS - 1 - i]; a[0] += b[0]; for (let q = 1; q < 4; q++) { a[q] = Math.min(a[q], b[q]); a[q + 3] = Math.max(a[q + 3], b[q + 3]) } const x = a[4] - a[1], y = a[5] - a[2], z = a[6] - a[3]; out.push(a[0] ? a[0] * (x * y + y * z + z * x) : 0) } return out }
      const L = sweep(1), R = sweep(-1)
      for (let i = 0; i < BINS - 1; i++) { const cost = L[i] + R[BINS - 2 - i]; if (cost < best) { best = cost; axis = k; cut = cl[k] + s * (i + 1) / BINS } }
    }
    let i = from, j = to - 1
    while (i <= j) { if (mid[order[i] * 3 + axis] < cut) i++; else { const t = order[i]; order[i] = order[j]; order[j--] = t } }
    if (i === from || i === to) i = from + to >> 1
    build(from, i)
    node[at * 2] = build(i, to)
    return at
  }
  build(0, n)
  const share = (T, from) => { const b = new T(new SharedArrayBuffer(from.length * T.BYTES_PER_ELEMENT)); b.set(from); return b }
  const T = new Float32Array(n * 9), info = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) { T.set(tris.subarray(order[i] * 9, order[i] * 9 + 9), i * 9); info[i * 2] = albedo[order[i]]; info[i * 2 + 1] = kind[order[i]] }
  return { tris: share(Float32Array, T), info: share(Float32Array, info), box: share(Float32Array, box), node: share(Uint32Array, node) }
}

// ---------- tracing ----------
function tracer({ tris, info, box, node }) {
  const stack = new Uint32Array(128), hit = { t: 0, i: -1, back: false, nx: 0, ny: 0, nz: 0 }
  function cast(ox, oy, oz, dx, dy, dz, far, any) {
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9)
    let sp = 0, best = far, found = -1
    stack[sp++] = 0
    while (sp) {
      const n = stack[--sp], b = n * 6
      const x0 = (box[b] - ox) * ix, x1 = (box[b + 3] - ox) * ix, y0 = (box[b + 1] - oy) * iy, y1 = (box[b + 4] - oy) * iy, z0 = (box[b + 2] - oz) * iz, z1 = (box[b + 5] - oz) * iz
      const near = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), out = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1))
      if (out < 0 || near > out || near > best) continue
      const count = node[n * 2 + 1], first = node[n * 2]
      if (!count) { stack[sp++] = first; stack[sp++] = n + 1; continue }
      for (let i = first; i < first + count; i++) {
        const o = i * 9, ax = tris[o], ay = tris[o + 1], az = tris[o + 2], ex = tris[o + 3] - ax, ey = tris[o + 4] - ay, ez = tris[o + 5] - az, fx = tris[o + 6] - ax, fy = tris[o + 7] - ay, fz = tris[o + 8] - az
        const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz
        if (Math.abs(det) < 1e-12) continue
        const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv
        if (u < 0 || u > 1) continue
        const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, v = (dx * qx + dy * qy + dz * qz) * inv
        if (v < 0 || u + v > 1) continue
        const t = (fx * qx + fy * qy + fz * qz) * inv
        if (t > 1e-4 && t < best) { best = t; found = i; hit.back = det < 0; if (any) return true }
      }
    }
    hit.i = found; hit.t = best
    if (found >= 0) {
      const o = found * 9, ex = tris[o + 3] - tris[o], ey = tris[o + 4] - tris[o + 1], ez = tris[o + 5] - tris[o + 2], fx = tris[o + 6] - tris[o], fy = tris[o + 7] - tris[o + 1], fz = tris[o + 8] - tris[o + 2]
      let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx
      const l = Math.hypot(nx, ny, nz) * (hit.back ? -1 : 1)
      nx /= l; ny /= l; nz /= l
      hit.nx = nx; hit.ny = ny; hit.nz = nz
    }
    return found >= 0
  }
  return { cast, hit, info }
}
// amounts for the probes of rows [from, to) into raw: floats, 9 a probe (sky x y z amount, lamps the same, fires), and whether each is free
function bake(scene, rays, from, to, out, free) {
  const { cast, hit, info } = tracer(scene)
  let s = 0
  const rnd = () => { s = Math.imul(s, 1664525) + 1013904223 >>> 0; return s / 4294967296 }
  const dirs = Array.from({ length: rays }, (_, i) => { const y = 1 - (i + .5) / rays * 2, q = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * q, y, Math.sin(a) * q] })
  // what one lamp gives a point: unblocked, falling off with the distance
  const reach = ([lx, ly, lz, k, r], x, y, z, nx, ny, nz) => {
    const px = lx + (rnd() - .5) * r, py = ly + (rnd() - .5) * r, pz = lz + (rnd() - .5) * r, dx = px - x, dy = py - y, dz = pz - z, d = Math.hypot(dx, dy, dz) || 1e-3
    if (d > 9) return null
    const c = nx === null ? 1 : (dx * nx + dy * ny + dz * nz) / d
    // (it begins a hand from the lamp, past its own shade)
    if (c <= 0 || d > r + .04 && cast(x, y, z, dx / d, dy / d, dz / d, d - r - .03, true)) return null
    return [k * c / (d * d + .12), dx / d, dy / d, dz / d]
  }
  // light leaving a point struck: one lamp and one fire tried, the lot in turn
  const lit = (x, y, z, nx, ny, nz, res, w) => {
    const l = reach(HOME_LAMPS[Math.floor(rnd() * HOME_LAMPS.length)], x, y, z, nx, ny, nz), f = reach(HOME_FIRES[Math.floor(rnd() * HOME_FIRES.length)], x, y, z, nx, ny, nz)
    if (l) res[1] += Math.min(6, l[0] * HOME_LAMPS.length) * w
    if (f) res[2] += Math.min(4, f[0] * HOME_FIRES.length) * w
  }
  for (let iz = from; iz < to; iz++) for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < NX; ix++) {
    const id = iz * NY * NX + iy * NX + ix, X = probeAt(LIGHT_GRID.x, ix), Y = probeAt(LIGHT_GRID.y, iy), Z = probeAt(LIGHT_GRID.z, iz), sum = new Float64Array(9)
    let backs = 0, close = 0
    s = id * 7919 + 17
    for (const [d0, d1, d2] of dirs) {
      let x = X, y = Y, z = Z, dx = d0, dy = d1, dz = d2, w = 1
      const res = [0, 0, 0]
      for (let bounce = 0; bounce < 4; bounce++) {
        if (!cast(x, y, z, dx, dy, dz, 90, false)) { res[0] += w * (dy > 0 ? 1 : .3); break }
        if (!bounce && hit.t < .3) close++
        const a = info[hit.i * 2], leaf = info[hit.i * 2 + 1] === LEAF
        if (!bounce && hit.back && !leaf) { if (hit.t < .6) backs++ }
        let { nx, ny, nz } = hit
        x += dx * hit.t; y += dy * hit.t; z += dz * hit.t
        if (leaf && rnd() < .45) { nx = -nx; ny = -ny; nz = -nz } // through the leaf
        x += nx * .002; y += ny * .002; z += nz * .002
        w *= leaf ? .55 : a
        lit(x, y, z, nx, ny, nz, res, w)
        // on, more often straight out than aslant
        const q = Math.sqrt(rnd()), f = rnd() * Math.PI * 2, h = Math.sqrt(1 - q * q)
        let tx = Math.abs(nx) > .7 ? 0 : 1, ty = 1 - tx, tz = 0
        const dot = tx * nx + ty * ny; tx -= nx * dot; ty -= ny * dot; tz -= nz * dot
        const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l
        const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx, c = Math.cos(f) * q, e = Math.sin(f) * q
        dx = tx * c + bx * e + nx * h; dy = ty * c + by * e + ny * h; dz = tz * c + bz * e + nz * h
      }
      for (const [o, v] of [[0, res[0]], [4, res[1]]]) { sum[o] += v * d0; sum[o + 1] += v * d1; sum[o + 2] += v * d2; sum[o + 3] += v }
      sum[8] += res[2]
    }
    for (let i = 0; i < 9; i++) sum[i] /= rays
    // the lamps straight on the probe
    for (const lamp of HOME_LAMPS) for (let j = 0; j < 4; j++) { const l = reach(lamp, X, Y, Z, null); if (l) { const v = Math.min(3, l[0]) / 16; sum[4] += l[1] * v; sum[5] += l[2] * v; sum[6] += l[3] * v; sum[7] += v } }
    for (const fire of HOME_FIRES) for (let j = 0; j < 4; j++) { const l = reach(fire, X, Y, Z, null); if (l) sum[8] += Math.min(3, l[0]) / 16 }
    out.set(sum, id * 9)
    // (not in a wall, nor in the hollow between a lining and its wall)
    free[id] = backs / rays < .12 && close / rays < .62 ? 1 : 0
  }
}

if (!main) {
  self.onmessage = ({ data }) => { bake(data.scene, data.rays, data.from, data.to, data.out, data.free); postMessage(data.from) }
} else {
  const t0 = performance.now(), rays = Number(process.argv[2]) || 64, scene = tree(await geometry())
  console.log(`${scene.info.length / 2} triangles, tree in ${Math.round(performance.now() - t0)} ms`)
  const out = new Float32Array(new SharedArrayBuffer(LIGHT_COUNT * 36)), free = new Uint8Array(new SharedArrayBuffer(LIGHT_COUNT))
  let next = 0
  // (leave the machine a few threads to live on)
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 4) }, () => new Promise((done, fail) => {
    const w = new Worker(import.meta.url), go = () => { if (next >= NZ) { w.terminate(); done() } else { const from = next++; w.postMessage({ scene, rays, from, to: from + 1, out, free }) } }
    w.onmessage = go; w.onerror = fail
    go()
  })))
  // Probes inside walls and furniture take their free neighbours' light, a few rounds out
  const ok = Uint8Array.from(free), step = [1, NX, NX * NY]
  let left = 0
  for (let round = 0; round < 6; round++) {
    const was = Uint8Array.from(ok)
    left = 0
    for (let i = 0; i < LIGHT_COUNT; i++) if (!was[i]) {
      const at = [i % NX, Math.floor(i / NX) % NY, Math.floor(i / NX / NY)], sum = new Float64Array(9)
      let n = 0
      for (let k = 0; k < 3; k++) for (const d of [-1, 1]) { const j = i + d * step[k]; if (at[k] + d < 0 || at[k] + d >= LIGHT_SIZE[k] || !was[j]) continue; n++; for (let c = 0; c < 9; c++) sum[c] += out[j * 9 + c] }
      if (n) { for (let c = 0; c < 9; c++) out[i * 9 + c] = sum[c] / n; ok[i] = 1 } else left++
    }
  }
  // smooth the grain a little, among the free ones only, twice over
  let soft = out
  for (let pass = 0; pass < 2; pass++) {
  const from = soft
  soft = new Float32Array(from)
  for (let i = 0; i < LIGHT_COUNT; i++) {
    const at = [i % NX, Math.floor(i / NX) % NY, Math.floor(i / NX / NY)]
    if (!free[i]) continue
    let n = 2
    for (let c = 0; c < 9; c++) soft[i * 9 + c] *= 2
    for (let k = 0; k < 3; k++) for (const d of [-1, 1]) { const j = i + d * step[k]; if (at[k] + d < 0 || at[k] + d >= LIGHT_SIZE[k] || !free[j]) continue; n++; for (let c = 0; c < 9; c++) soft[i * 9 + c] += from[j * 9 + c] }
    for (let c = 0; c < 9; c++) soft[i * 9 + c] /= n
  }
  }
  const raw = new Uint8Array(LIGHT_COUNT * LIGHT_BYTES), byte = v => Math.max(0, Math.min(255, Math.round(v)))
  for (let i = 0; i < LIGHT_COUNT; i++) {
    for (const [o, top] of [[0, LIGHT_TOP.sky], [4, LIGHT_TOP.lamps]]) {
      const m = soft[i * 9 + o + 3]
      // (irradiance = amount + 2 · first moment · n, which the shader has as amount · (1 + 1.7 · dir · n))
      for (let k = 0; k < 3; k++) raw[i * 9 + o + k] = byte(((m > 1e-5 ? soft[i * 9 + o + k] / m * 2 / 1.7 : 0) * .5 + .5) * 42.5) * 6 // (coarse steps: a third off the file, and smoothed between the probes)
      raw[i * 9 + o + 3] = byte(Math.sqrt(Math.min(1, m / top)) * 127.5) * 2
    }
    raw[i * 9 + 8] = byte(Math.sqrt(Math.min(1, soft[i * 9 + 8] / LIGHT_TOP.fire)) * 127.5) * 2
  }
  const file = deflateSync(packLight(raw), { level: 9 })
  mkdirSync(new URL('../public/home/', import.meta.url), { recursive: true })
  writeFileSync(new URL('../public/home/light.bin', import.meta.url), file)
  const say = (n, x, y, z) => { const f = (a, p) => { let best = 0; for (let i = 0; i < 200; i++) if (Math.abs(probeAt(LIGHT_GRID[a], Math.min(i, LIGHT_SIZE['xyz'.indexOf(a)] - 1)) - p) < Math.abs(probeAt(LIGHT_GRID[a], best) - p)) best = Math.min(i, LIGHT_SIZE['xyz'.indexOf(a)] - 1); return best }, i = (f('z', z) * NY + f('y', y)) * NX + f('x', x); console.log(n, 'sky', soft[i * 9 + 3].toFixed(3), 'lamps', soft[i * 9 + 7].toFixed(3), 'fire', soft[i * 9 + 8].toFixed(3)) }
  say('living', 2.5, 1.2, 3); say('kitchen', -2.8, 1.2, 1.5); say('bed', 2.4, 1.2, -3); say('bath', -2.5, 1.2, -2.6); say('sauna', -2.8, 1.5, -4.5); say('garage', 9, 1.2, 2); say('lawn', -8, 1, 0)
  console.log(`${(file.length / 1024).toFixed(0)} KiB, ${left} probes left dark, ${((performance.now() - t0) / 1000).toFixed(0)} s`)
  process.exit(0)
}
