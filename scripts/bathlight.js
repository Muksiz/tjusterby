// Bake the simhall's light into public/bath/light.bin (issue #427): paths traced from every probe of world/bath/bathlight.js
// through the halls as they are built, in colour: how much of the open sky's light comes there and from where, and of the
// lamps'. Run again when walls, windows, lamps, pools or big furniture move.
//   bun scripts/bathlight.js [rays a probe, 96]
import './lib/canvas-stub.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { deflateSync } from 'node:zlib'
import { tracer, tree } from './lib/lighttrace.js'
import { LAMPS, LIGHT_BYTES, LIGHT_COUNT, LIGHT_ROOMS, LIGHT_TOP, packLight, probeIndex, probeSpot } from '../src/world/bath/bathlight.js'
import { ROOMS, ROOM_IDS, ROTUNDA, portalsOf, roomAt } from '../src/world/bath/bathplan.js'

const N = 14 // sky: r g b, x y z amount; the same for the lamps
async function geometry() {
  const { Mesher } = await import('../src/assets/bath/kit.js'), { buildShell } = await import('../src/assets/bath/shell.js'), { buildFittings } = await import('../src/assets/bath/fittings.js')
  const { furnish } = await import('../src/assets/bath/furniture.js'), { plantUp } = await import('../src/assets/bath/tropic.js')
  const tris = [], data = []
  for (const id of ROOM_IDS) {
    const m = new Mesher(id)
    buildShell(m, id); buildFittings(m, id); furnish(m, id, true); plantUp(m, id, true)
    for (const [k, L] of Object.entries(m.lists)) {
      if (k === 'glow' || k === 'glass') continue
      const leaf = k === 'leaf' || k === 'card' ? 1 : 0, P = L.pos, C = L.col
      for (let i = 0; i < P.length / 3; i += 3) {
        const o = i * 3, ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], uz = P[o + 5] - P[o + 2], wx = P[o + 6] - P[o], wy = P[o + 7] - P[o + 1], wz = P[o + 8] - P[o + 2]
        // (what is smaller than a hand's breadth matters to nobody's shade, but to the time it takes)
        // (a card is half air)
        if (k === 'card' && i % 6 > 2) continue
        if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) < (leaf ? 6e-3 : 2e-3)) continue
        for (let q = 0; q < 9; q++) tris.push(P[o + q])
        // (a mirror gives back what it gets, whatever its colour)
        for (let q = 0; q < 3; q++) data.push(Math.min(.84, Math.max(.03, C[o + q])))
        data.push(leaf)
      }
    }
  }
  return { tris: new Float32Array(tris), data, stride: 4 }
}
// (over the dome's tiles it is another place, whose light must not seep in)
const outOfDome = (id, x, y, z) => { if (id !== 'dom' || y < ROOMS.dom.h) return false; const D = ROTUNDA, up = Math.min(1, Math.max(0, (y - D.top) / (D.crown - D.top))) * Math.sin(Math.acos(D.eye / D.r)); return Math.hypot(x - D.x, z - D.z) > D.r * Math.sqrt(1 - up * up) - .12 }
const near = Object.fromEntries(ROOM_IDS.map(id => { const ids = new Set([id, ...portalsOf(id).map(p => p.a === id ? p.b : p.a)]); return [id, LAMPS.filter(l => ids.has(l.room))] }))

function bake(scene, rays, id, from, to, out, free) {
  const { cast, hit, info } = tracer(scene), { n } = LIGHT_ROOMS[id]
  let s = 0
  const rnd = () => { s = Math.imul(s, 1664525) + 1013904223 >>> 0; return s / 4294967296 }
  const dirs = Array.from({ length: rays }, (_, i) => { const y = 1 - (i + .5) / rays * 2, q = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * q, y, Math.sin(a) * q] })
  // what one lamp gives a point: unblocked, falling off with the distance
  const reach = (l, x, y, z, nx, ny, nz) => {
    const r = l.r, px = l.x + (rnd() - .5) * (l.w ?? r), py = l.y + (rnd() - .5) * r * .4, pz = l.z + (rnd() - .5) * (l.d ?? r), dx = px - x, dy = py - y, dz = pz - z, d = Math.hypot(dx, dy, dz) || 1e-3
    if (d > 34) return null
    const c = nx === null ? 1 : (dx * nx + dy * ny + dz * nz) / d
    if (c <= 0 || d > r + .12 && cast(x, y, z, dx / d, dy / d, dz / d, d - r - .1, true)) return null
    return [l.k * c / (d * d + .3), dx / d, dy / d, dz / d]
  }
  for (let k = from; k < to; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    const at = probeIndex(id, i, j, k), [X, Y, Z] = probeSpot(id, i, j, k), sum = new Float64Array(N), sky = [0, 0, 0], lit = [0, 0, 0]
    let backs = 0, close = 0
    s = at * 7919 + 17
    for (const [d0, d1, d2] of dirs) {
      let x = X, y = Y, z = Z, dx = d0, dy = d1, dz = d2, w0 = 1, w1 = 1, w2 = 1
      sky.fill(0); lit.fill(0)
      for (let bounce = 0; bounce < 6; bounce++) {
        if (!cast(x, y, z, dx, dy, dz, 260, false)) { const v = dy > 0 ? 1 : .32; sky[0] += w0 * v; sky[1] += w1 * v; sky[2] += w2 * v * (dy > 0 ? 1 : .7); break }
        if (!bounce && hit.t < .2) close++
        const o = hit.i * 4, leaf = info[o + 3] === 1
        if (hit.back && !leaf) { if (!bounce && hit.t < .8) backs++; if (!bounce) break }
        let { nx, ny, nz } = hit
        x += dx * hit.t; y += dy * hit.t; z += dz * hit.t
        if (leaf && rnd() < .45) { nx = -nx; ny = -ny; nz = -nz }
        x += nx * .003; y += ny * .003; z += nz * .003
        w0 *= info[o]; w1 *= info[o + 1]; w2 *= info[o + 2]
        const L = near[roomAt(x, z, y)?.id ?? id], l = L[Math.floor(rnd() * L.length)], g = l && reach(l, x, y, z, nx, ny, nz)
        if (g) { const v = Math.min(7, g[0] * L.length); lit[0] += v * w0 * l.c[0]; lit[1] += v * w1 * l.c[1]; lit[2] += v * w2 * l.c[2] }
        if (bounce > 1) { const live = Math.min(.95, Math.max(w0, w1, w2) * 1.3); if (rnd() > live) break; w0 /= live; w1 /= live; w2 /= live }
        const q = Math.sqrt(rnd()), f = rnd() * Math.PI * 2, h = Math.sqrt(1 - q * q)
        let tx = Math.abs(nx) > .7 ? 0 : 1, ty = 1 - tx, tz = 0
        const dot = tx * nx + ty * ny; tx -= nx * dot; ty -= ny * dot; tz -= nz * dot
        const m = Math.hypot(tx, ty, tz); tx /= m; ty /= m; tz /= m
        const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx, c = Math.cos(f) * q, e = Math.sin(f) * q
        dx = tx * c + bx * e + nx * h; dy = ty * c + by * e + ny * h; dz = tz * c + bz * e + nz * h
      }
      for (const [o, v] of [[0, sky], [7, lit]]) { const a = (v[0] + v[1] + v[2]) / 3; for (let q = 0; q < 3; q++) sum[o + q] += v[q]; sum[o + 3] += a * d0; sum[o + 4] += a * d1; sum[o + 5] += a * d2; sum[o + 6] += a }
    }
    for (let q = 0; q < N; q++) sum[q] /= rays
    // the lamps straight on the probe
    for (const l of near[id]) for (let q = 0; q < 3; q++) { const g = reach(l, X, Y, Z, null); if (!g) continue; const v = Math.min(4, g[0]) / 12, a = v * (l.c[0] + l.c[1] + l.c[2]) / 3; for (let c = 0; c < 3; c++) sum[7 + c] += v * l.c[c]; sum[10] += a * g[1]; sum[11] += a * g[2]; sum[12] += a * g[3]; sum[13] += a }
    out.set(sum, at * N)
    free[at] = !outOfDome(id, X, Y, Z) && backs / rays < .12 && close / rays < .5 ? 1 : 0
  }
}

if (!Bun.isMainThread) {
  self.onmessage = ({ data }) => { bake(data.scene, data.rays, data.id, data.from, data.to, data.out, data.free); postMessage(0) }
} else {
  const t0 = performance.now(), rays = Number(process.argv[2]) || 96, scene = tree(await geometry())
  console.log(`${scene.info.length / 4} triangles, tree in ${Math.round(performance.now() - t0)} ms, ${LIGHT_COUNT} places`)
  const out = new Float32Array(new SharedArrayBuffer(LIGHT_COUNT * N * 4)), free = new Uint8Array(new SharedArrayBuffer(LIGHT_COUNT))
  const jobs = ROOM_IDS.flatMap(id => Array.from({ length: LIGHT_ROOMS[id].n[2] }, (_, k) => ({ id, from: k, to: k + 1 }))), total = jobs.length
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - (availableParallelism() > 6 ? 3 : 0)) }, () => new Promise((done, fail) => {
    const w = new Worker(import.meta.url), go = () => { const j = jobs.pop(); if (jobs.length % 60 === 0) console.log(`${total - jobs.length}/${total}  ${((performance.now() - t0) / 1000).toFixed(0)} s`); if (!j) { w.terminate(); done() } else w.postMessage({ scene, rays, ...j, out, free }) }
    w.onmessage = go; w.onerror = fail
    go()
  })))
  const raw = new Uint8Array(LIGHT_COUNT * LIGHT_BYTES), byte = v => Math.max(0, Math.min(255, Math.round(v)))
  let dark = 0
  for (const id of ROOM_IDS) {
    const { n } = LIGHT_ROOMS[id], all = n[0] * n[1] * n[2], at = Int32Array.from({ length: all }, (_, q) => probeIndex(id, q % n[0], Math.floor(q / n[0]) % n[1], Math.floor(q / n[0] / n[1]))), step = [1, n[0], n[0] * n[1]]
    let a = Float32Array.from({ length: all * N }, (_, q) => out[at[Math.floor(q / N)] * N + q % N]), ok = Uint8Array.from(at, i => free[i])
    const sides = q => { const p = [q % n[0], Math.floor(q / n[0]) % n[1], Math.floor(q / n[0] / n[1])], o = []; for (let k = 0; k < 3; k++) for (const d of [-1, 1]) if (p[k] + d >= 0 && p[k] + d < n[k]) o.push(q + d * step[k]); return o }
    const was0 = ok
    // what lies in walls and furniture takes its free neighbours' light, some rounds out; then the grain is smoothed among the free
    for (let round = 0; round < 9; round++) { const was = Uint8Array.from(ok); for (let q = 0; q < all; q++) if (!was[q]) { const o = sides(q).filter(i => was[i]); if (o.length) { for (let c = 0; c < N; c++) a[q * N + c] = o.reduce((v, i) => v + a[i * N + c], 0) / o.length; ok = ok === was0 ? Uint8Array.from(ok) : ok; ok[q] = 1 } } }
    dark += all - ok.reduce((v, i) => v + i, 0)
    for (let pass = 0; pass < 2; pass++) { const b = new Float32Array(a); for (let q = 0; q < all; q++) if (was0[q]) { const o = sides(q).filter(i => was0[i]); for (let c = 0; c < N; c++) b[q * N + c] = (a[q * N + c] * 2.5 + o.reduce((v, i) => v + a[i * N + c], 0)) / (2.5 + o.length) } a = b }
    let sky = 0, lamps = 0
    for (let q = 0; q < all; q++) {
      const w = at[q] * LIGHT_BYTES
      for (const [o, top, c, d] of [[0, LIGHT_TOP.sky, 0, 6], [7, LIGHT_TOP.lamps, 3, 9]]) {
        const m = a[q * N + o + 6]
        for (let k = 0; k < 3; k++) { raw[w + c + k] = byte(Math.sqrt(Math.min(1, a[q * N + o + k] / top)) * 127.5) * 2; raw[w + d + k] = byte(((m > 1e-5 ? a[q * N + o + 3 + k] / m * 2 / 1.7 : 0) * .5 + .5) * 42.5) * 6 }
        if (o) lamps += m; else sky += m
      }
    }
    console.log(`${id.padEnd(9)} ${ROOMS[id].name.padEnd(26)} sky ${(sky / all).toFixed(3)}  lamps ${(lamps / all).toFixed(3)}  free ${(was0.reduce((v, i) => v + i, 0) / all * 100).toFixed(0)}%`)
  }
  const file = deflateSync(packLight(raw), { level: 9 })
  mkdirSync(new URL('../public/bath/', import.meta.url), { recursive: true })
  writeFileSync(new URL('../public/bath/light.bin', import.meta.url), file)
  console.log(`${(file.length / 1024).toFixed(0)} KiB, ${dark} places left dark, ${((performance.now() - t0) / 1000).toFixed(0)} s`)
  process.exit(0)
}
