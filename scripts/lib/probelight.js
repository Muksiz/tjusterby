// Bakes the light round the probes of a first-person place (homelight.js, cabinlight.js; the simhall's bathlight.js has a
// way of its own): paths traced from every probe through the place's geometry, one amount and direction for the open sky's
// light, one for the lamps', and an amount for the fires'. This file is its own worker.
import { mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { deflateSync } from 'node:zlib'
import { tracer, tree } from './lighttrace.js'
import { LIGHT_BYTES, LIGHT_TOP, packLight, probeAt } from '../../src/world/home/homelight.js'

// what a triangle's second number is when light comes through it
export const LEAF = 1

// amounts for the probes of rows [from, to) into out: floats, 9 a probe (sky x y z amount, lamps the same, fires), and whether each is free
function bake({ scene, rays, from, to, out, free, grid, size: [NX, NY], lamps, fires, nearest }) {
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
  // light leaving a point struck: one lamp and one fire tried. `nearest`: the nearer the likelier, else the lot in turn
  const odds = new Float64Array(lamps.length)
  const pick = (list, x, y, z) => {
    if (!nearest) return [list[Math.floor(rnd() * list.length)], list.length]
    let sum = 0
    for (let i = 0; i < list.length; i++) { const l = list[i], d = (l[0] - x) ** 2 + (l[1] - y) ** 2 + (l[2] - z) ** 2; odds[i] = d < 81 ? l[3] / (d + .3) : 0; sum += odds[i] }
    if (!sum) return null
    let q = rnd() * sum
    for (let i = 0; i < list.length; i++) if (odds[i] && (q -= odds[i]) <= 0) return [list[i], sum / odds[i]]
    return null
  }
  const lit = (x, y, z, nx, ny, nz, res, w) => {
    for (const [o, list, top] of [[1, lamps, 6], [2, fires, 4]]) { const p = pick(list, x, y, z), l = p && reach(p[0], x, y, z, nx, ny, nz); if (l) res[o] += Math.min(top, l[0] * p[1]) * w }
  }
  for (let iz = from; iz < to; iz++) for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < NX; ix++) {
    const id = iz * NY * NX + iy * NX + ix, X = probeAt(grid.x, ix), Y = probeAt(grid.y, iy), Z = probeAt(grid.z, iz), sum = new Float64Array(9)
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
    // the lamps straight on the probe (`nearest`: close to one its light has no side: what is behind it would else be dark)
    for (const lamp of lamps) for (let j = 0, near = nearest ? Math.min(1, Math.hypot(lamp[0] - X, lamp[1] - Y, lamp[2] - Z) / .8) ** 2 : 1; j < 4; j++) { const l = reach(lamp, X, Y, Z, null); if (l) { const v = Math.min(3, l[0]) / 16, k = near * v; sum[4] += l[1] * k; sum[5] += l[2] * k; sum[6] += l[3] * k; sum[7] += v } }
    for (const fire of fires) for (let j = 0; j < 4; j++) { const l = reach(fire, X, Y, Z, null); if (l) sum[8] += Math.min(3, l[0]) / 16 }
    out.set(sum, id * 9)
    // (not in a wall, nor in the hollow between a lining and its wall)
    free[id] = backs / rays < .12 && close / rays < .62 ? 1 : 0
  }
}

if (!Bun.isMainThread) self.onmessage = ({ data }) => { bake(data); postMessage(data.from) }

// geometry: { tris, data: [albedo, LEAF or 0] a triangle, stride: 2 }; grid, size: the probes (homelight.js LIGHT_GRID);
// lamps, fires: [x, y, z, strength, radius]; to: the file under public/. Gives the amounts (nine a probe)
export async function bakeProbes({ geometry, grid, size, lamps, fires, nearest = false, rays, to }) {
  const t0 = performance.now(), scene = tree(geometry), [NX, NY, NZ] = size, count = NX * NY * NZ
  console.log(`${scene.info.length / 2} triangles, tree in ${Math.round(performance.now() - t0)} ms`)
  const out = new Float32Array(new SharedArrayBuffer(count * 36)), free = new Uint8Array(new SharedArrayBuffer(count))
  let next = 0
  // (leave the machine a few threads to live on)
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 4) }, () => new Promise((done, fail) => {
    const w = new Worker(import.meta.url), go = () => { if (next >= NZ) { w.terminate(); done() } else { const from = next++; w.postMessage({ scene, rays, from, to: from + 1, out, free, grid, size, lamps, fires, nearest }) } }
    w.onmessage = go; w.onerror = fail
    go()
  })))
  // Probes inside walls and furniture take their free neighbours' light, a few rounds out
  const ok = Uint8Array.from(free), step = [1, NX, NX * NY]
  let left = 0
  for (let round = 0; round < 6; round++) {
    const was = Uint8Array.from(ok)
    left = 0
    for (let i = 0; i < count; i++) if (!was[i]) {
      const at = [i % NX, Math.floor(i / NX) % NY, Math.floor(i / NX / NY)], sum = new Float64Array(9)
      let n = 0
      for (let k = 0; k < 3; k++) for (const d of [-1, 1]) { const j = i + d * step[k]; if (at[k] + d < 0 || at[k] + d >= size[k] || !was[j]) continue; n++; for (let c = 0; c < 9; c++) sum[c] += out[j * 9 + c] }
      if (n) { for (let c = 0; c < 9; c++) out[i * 9 + c] = sum[c] / n; ok[i] = 1 } else left++
    }
  }
  // smooth the grain a little, among the free ones only, twice over
  let soft = out
  for (let pass = 0; pass < 2; pass++) {
  const from = soft
  soft = new Float32Array(from)
  for (let i = 0; i < count; i++) {
    const at = [i % NX, Math.floor(i / NX) % NY, Math.floor(i / NX / NY)]
    if (!free[i]) continue
    let n = 2
    for (let c = 0; c < 9; c++) soft[i * 9 + c] *= 2
    for (let k = 0; k < 3; k++) for (const d of [-1, 1]) { const j = i + d * step[k]; if (at[k] + d < 0 || at[k] + d >= size[k] || !free[j]) continue; n++; for (let c = 0; c < 9; c++) soft[i * 9 + c] += from[j * 9 + c] }
    for (let c = 0; c < 9; c++) soft[i * 9 + c] /= n
  }
  }
  const raw = new Uint8Array(count * LIGHT_BYTES), byte = (v, top) => Math.max(0, Math.min(top, Math.round(v)))
  for (let i = 0; i < count; i++) {
    for (const [o, top] of [[0, LIGHT_TOP.sky], [4, LIGHT_TOP.lamps]]) {
      const m = soft[i * 9 + o + 3]
      // (irradiance = amount + 2 · first moment · n, which the shader has as amount · (1 + 1.7 · dir · n))
      for (let k = 0; k < 3; k++) raw[i * 9 + o + k] = byte(((m > 1e-5 ? soft[i * 9 + o + k] / m * 2 / 1.7 : 0) * .5 + .5) * 42.5, 42) * 6 // (coarse steps: a third off the file, and smoothed between the probes)
      raw[i * 9 + o + 3] = byte(Math.sqrt(Math.min(1, m / top)) * 127.5, 127) * 2
    }
    raw[i * 9 + 8] = byte(Math.sqrt(Math.min(1, soft[i * 9 + 8] / LIGHT_TOP.fire)) * 127.5, 127) * 2
  }
  const file = deflateSync(packLight(raw, count), { level: 9 }), at = new URL(`../../public/${to}`, import.meta.url)
  mkdirSync(new URL('.', at), { recursive: true })
  writeFileSync(at, file)
  console.log(`${(file.length / 1024).toFixed(0)} KiB, ${left} probes left dark, ${((performance.now() - t0) / 1000).toFixed(0)} s`)
  return soft
}
