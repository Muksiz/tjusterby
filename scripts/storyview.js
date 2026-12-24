// Bakes what the story's page (index.html) shows of the main map into public/story/: the player's home and the refinery
// are first-person places that look out over the real board, and the computer has a map. The page must not build the whole
// board for that, so the game itself is asked (scripts/look.js eval, its own browser) for what it has drawn, and it is kept:
//   home.bin   the land, trees and houses round the player's house (src/story/view.js homeView)
//   land.bin   the whole board, coarse, with the trees round the refinery (landView), what sort each house is, the old town
//              and the cathedral (townView), and the computer's map's vectors
//   map.webp   the ground from above, a pixel a unit, for the computer's map and the ground far from the house and the simhall
// Run it again after the map has changed:   bun scripts/storyview.js
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pack } from '../src/story/pack.js'

const out = new URL('../public/story/', import.meta.url).pathname
const got = {}
const server = Bun.serve({
  port: 0, hostname: '127.0.0.1', maxRequestBodySize: 512 * 1024 * 1024,
  async fetch(req) {
    const cors = { 'access-control-allow-origin': '*' }
    if (req.method === 'POST') got[new URL(req.url).pathname.slice(1)] = new Uint8Array(await req.arrayBuffer())
    return new Response('ok', { headers: cors })
  },
})

// (runs in the game's page)
async function gather(W, to) {
  const { CHUNK } = await import('/src/world/treechunks.js'), { PLAYER_HOME } = await import('/src/world/playerhome.js')
  const { VIEW_RADIUS, nearHome } = await import('/src/world/home/homeview.js'), { KINDS } = await import('/src/world/lanes.js')
  const s = W.debug.surroundings(), home = PLAYER_HOME.house, { G, idx } = s, r2 = v => Math.round(v * 100) / 100
  const post = (name, body) => fetch(`${to}/${name}`, { method: 'POST', body: new Blob([body]) })
  const grid = (x0, z0, step, w, h) => { const a = new Int16Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = Math.round(Math.max(-300, s.height(x0 + i * step, z0 + j * step)) * 100); return a }
  const treesIn = (x0, z0, x1, z1, ok) => { const t = []; for (let i = Math.floor(x0 / CHUNK); i <= Math.floor(x1 / CHUNK); i++) for (let j = Math.floor(z0 / CHUNK); j <= Math.floor(z1 / CHUNK); j++) for (const q of s.plant(i, j)) if (ok(q)) t.push(q.x, q.z, q.kind, q.s, q.a); return new Float32Array(t) }
  const slim = (line, tol) => { // (points a straight line passes within tol of left out)
    const keep = new Uint8Array(line.length), cut = (a, b) => { let far = -1, d = tol; const [x0, z0] = line[a], dx = line[b][0] - x0, dz = line[b][1] - z0, l = Math.hypot(dx, dz) || 1e-9; for (let i = a + 1; i < b; i++) { const px = line[i][0] - x0, pz = line[i][1] - z0, q = Math.hypot(dx, dz) < 1e-6 ? Math.hypot(px, pz) : Math.abs(px * dz - pz * dx) / l; if (q > d) { d = q; far = i } } if (far > 0) { keep[far] = 1; cut(a, far); cut(far, b) } }
    keep[0] = keep[line.length - 1] = 1; cut(0, line.length - 1)
    return line.filter((_, i) => keep[i]).map(p => [r2(p[0]), r2(p[1])])
  }
  // ----- round the house -----
  const R = VIEW_RADIUS + 2, hx = home.x - R, hz = home.z - R, n = R * 2 + 1, gx = Math.floor(home.x - G.x0) - R, gz = Math.floor(home.z - G.z0) - R
  const kinds = new Uint8Array(n * n), rgb = new Uint8Array(n * n * 3), px = s.cv.getContext('2d').getImageData(gx, gz, n, n).data
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { kinds[j * n + i] = idx[(gz + j) * G.w + gx + i]; for (let q = 0; q < 3; q++) rgb[(j * n + i) * 3 + q] = px[(j * n + i) * 4 + q] }
  const M = 46, m = M * 4 + 1, free = new Uint8Array(m * m)
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) free[j * m + i] = s.free(home.x - M + i / 2, home.z - M + j / 2) ? 1 : 0
  const whole = h => Object.fromEntries(Object.entries(h).filter(([, v]) => ['number', 'string', 'boolean'].includes(typeof v)).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v]))
  const nearLine = l => l.some(p => nearHome(p[0], p[1], VIEW_RADIUS + 35))
  await post('home', JSON.stringify({
    meta: {
      height: { x0: hx, z0: hz, step: 1, w: n, h: n }, G: { x0: gx + G.x0, z0: gz + G.z0, w: n, h: n }, free: { x0: home.x - M, z0: home.z - M, step: .5, w: m },
      houses: s.houses.filter(h => !h.playerHome && nearHome(h.x, h.z)).map(whole), garages: s.garages.filter(h => nearHome(h.x, h.z)).map(whole),
      roads: s.roads.filter(r => nearLine(r.line)).map(r => ({ name: r.name, w: r.w, line: slim(r.line, .02) })), lanes: s.lanes.filter(l => nearLine(l.pts)).map(l => ({ w: l.w, kind: l.kind, pts: slim(l.pts, .02) })),
    },
  }))
  await post('home.height', grid(hx, hz, 1, n, n)); await post('home.kinds', kinds); await post('home.rgb', rgb); await post('home.free', free)
  await post('home.trees', treesIn(home.x - VIEW_RADIUS, home.z - VIEW_RADIUS, home.x + VIEW_RADIUS, home.z + VIEW_RADIUS, t => nearHome(t.x, t.z)))
  // ----- the board -----
  const K = 4, w = Math.ceil(G.w / K) + 1, h = Math.ceil(G.h / K) + 1, far = new Uint8Array(w * h)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) far[j * w + i] = idx[Math.min(G.h - 1, j * K) * G.w + Math.min(G.w - 1, i * K)]
  const box = b => [b.x, b.z, b.w ?? 4, b.d ?? 5, b.h ?? 2.4, b.rh ?? 0, b.a ?? 0].map(r2).concat(b.wall ?? 0, b.roof ?? 0)
  const roads = s.roads.map(r => ({ name: r.name, kind: r.kind, w: r2(r.w), line: slim(r.line, .12) })).filter(r => r.line.length > 1)
  const lanes = s.lanes.map(l => ({ w: r2(l.w), gravel: KINDS[l.kind].tex === 1 ? 1 : 0, line: slim(l.pts, .2) }))
  // (what sort each house is: an index into sorts)
  const names = new Map(), sort = h => { const k = JSON.stringify([h.kind ?? null, h.style ?? null]); if (!names.has(k)) names.set(k, names.size); return names.get(k) }
  const town = { sort: s.houses.filter(q => !q.playerHome).map(sort), old: s.oldTown.map(whole), church: s.church.map(r2) }
  await post('land', JSON.stringify({ meta: {
    height: { x0: G.x0, z0: G.z0, step: K, w, h }, G: { x0: G.x0, z0: G.z0, w: G.w, h: G.h }, kindStep: K,
    labels: W.debug.labels.map(([t, x, z, cls]) => [t, r2(x), r2(z), cls]), roads, lanes, houses: s.houses.filter(q => !q.playerHome).map(box), garages: s.garages.map(box),
    town: { ...town, sorts: [...names.keys()].map(k => JSON.parse(k)) },
  } }))
  await post('land.height', grid(G.x0, G.z0, K, w, h)); await post('land.kinds', far)
  // (the refinery draws at most 26,000 trees, the nearest: assets/oil/land.js)
  const all = treesIn(855 - 484, 1556 - 484, 855 + 484, 1556 + 484, t => Math.hypot(t.x - 855, t.z - 1556) < 482), order = Array.from({ length: all.length / 5 }, (_, i) => i).sort((a, b) => Math.hypot(all[a * 5] - 855, all[a * 5 + 1] - 1556) - Math.hypot(all[b * 5] - 855, all[b * 5 + 1] - 1556)).slice(0, 30000), near = new Float32Array(order.length * 5)
  order.forEach((k, i) => near.set(all.subarray(k * 5, k * 5 + 5), i * 5))
  await post('land.trees', near)
  // ----- the map: the painted ground, shaded by its slopes -----
  const cv = new OffscreenCanvas(G.w, G.h), ctx = cv.getContext('2d'), shade = new OffscreenCanvas(G.w >> 1, G.h >> 1), sc = shade.getContext('2d'), im = sc.createImageData(shade.width, shade.height)
  ctx.drawImage(s.cv, 0, 0)
  for (let j = 0; j < shade.height; j++) for (let i = 0; i < shade.width; i++) {
    const x = G.x0 + i * 2, z = G.z0 + j * 2, a = Math.max(0, s.height(x - 2, z)) - Math.max(0, s.height(x + 2, z)), b = Math.max(0, s.height(x, z - 2)) - Math.max(0, s.height(x, z + 2)), v = Math.max(-1, Math.min(1, -(a + b) * .22)), o = (j * shade.width + i) * 4
    im.data[o] = im.data[o + 1] = im.data[o + 2] = v > 0 ? 255 : 0; im.data[o + 3] = Math.abs(v) * 110
  }
  sc.putImageData(im, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(shade, 0, 0, G.w, G.h)
  await post('map', await (await cv.convertToBlob({ type: 'image/webp', quality: .84 })).arrayBuffer())
  return `${s.houses.length} houses, ${roads.length} roads, ${lanes.length} lanes`
}

const p = Bun.spawn(['bun', new URL('./look.js', import.meta.url).pathname, 'eval', `return (${gather})(W, 'http://127.0.0.1:${server.port}')`, '--in', 'map', '--board', 'main', '--time', 'day', '--season', 'summer', '--weather', 'clear'], { stdout: 'inherit', stderr: 'inherit' })
if (await p.exited) process.exit(1)
server.stop(true)
const need = n => { if (!got[n]) throw new Error(`${n} never came`); return got[n] }
const as = (T, n) => { const b = need(n); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }
const { meta: homeMeta } = JSON.parse(new TextDecoder().decode(need('home'))), { meta: landMeta } = JSON.parse(new TextDecoder().decode(need('land')))
mkdirSync(out, { recursive: true })
const write = (name, b) => { writeFileSync(out + name, b); console.log(`${name}  ${(b.length / 1024).toFixed(0)} kB`) }
write('home.bin', deflateSync(pack(homeMeta, { height: as(Int16Array, 'home.height'), kinds: need('home.kinds'), rgb: need('home.rgb'), free: need('home.free'), trees: as(Float32Array, 'home.trees') }), { level: 9 }))
write('land.bin', deflateSync(pack(landMeta, { height: as(Int16Array, 'land.height'), kinds: need('land.kinds'), trees: as(Float32Array, 'land.trees') }), { level: 9 }))
write('map.webp', need('map'))
