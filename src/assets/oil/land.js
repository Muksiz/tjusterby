// The ground the refinery stands on and all that is seen from up on it: one sheet, fine on the site and coarser the
// farther off, with the map's own hills, shores, roads, houses and trees round it at the site's scale. What is far is
// little more than its colour, its lamps and the haze: a lit window or a street lamp is a point that never gets smaller
// than a pixel or so (glows.js). The sea lies under it, with the lamps' long reflections.
import * as THREE from 'three/webgpu'
import { Discard, Fn, If, attribute, cameraPosition, exp, float, floor, fract, mix, normalize, positionGeometry, positionWorld, select, sin, smoothstep, texture, varying, vec2, vec3, vec4 } from 'three/tsl'
import { BOX, GRID_N, S, SEA, CELL, gridX, gridZ, ground, inWild, inside, lift, pave, wildness, wooded, mapX, mapZ, X, Z, onRoad } from '../../world/oil/oilplan.js'
import { clamp, rng, smooth } from '../../world/geo.js'
import { KIND, KINDS } from '../../world/paint.js'
import { CHUNK } from '../../world/treechunks.js'
import { many } from './geometry.js'
import { turned } from './air.js'

// PAD: how high the site lies on the map (refinery.js levelRefinery's refH)
export const PAD = 5.112, REACH = 3400
// how wide water by the site has to be to count as the sea, in cells of the ground's sheet (CELL metres)
const OPEN = 8
const toY = h => (h - PAD) * S
const LEAFY = [.022, .034, .014], FIELD = [.1, .1, .045], WILD = [.05, .062, .024], HARD = [.07, .066, .058], ROCK = [.13, .125, .115], MOSS = [.075, .112, .03]
const colourOf = kind => { const k = KINDS[kind] ?? 'meadow'; return /forest|wood|scrub|orchard/.test(k) ? LEAFY : k.startsWith('farm') ? FIELD : /industr|quarry|retail|commerc|parking|rail|resid|town|yard/.test(k) ? HARD : /beach|shore|rock/.test(k) ? ROCK : WILD }
const axis = (a, b, step, reach) => { const out = [], n = Math.round((b - a) / step); for (let i = 0; i <= n; i++) out.push(a + (b - a) * i / n); let s = step, v = b; const far = []; while (v < b + reach) { s *= 1.075; v += s; far.push(v - b) } return [...far.map(d => a - d).reverse(), ...out, ...far.map(d => b + d)] }

// map: index.js's surroundings (none in a test: flat land)
export function createLand(map) {
  const xs = axis(gridX(0), gridX(GRID_N[0] - 1), CELL, REACH), zs = axis(gridZ(0), gridZ(GRID_N[1] - 1), CELL, REACH), nx = xs.length, nz = zs.length, ys = new Float32Array(nx * nz)
  const G = map?.G, bx = v => G ? clamp(v, G.x0 + 2, G.x0 + G.w - 3) : v, bz = v => G ? clamp(v, G.z0 + 2, G.z0 + G.h - 3) : v
  const mapY = (x, z) => map ? toY(map.height(bx(mapX(x)), bz(mapZ(z)))) : 0
  const outOf = (x, z) => Math.hypot(Math.max(BOX.x0 - x, 0, x - BOX.x1), Math.max(BOX.z0 - z, 0, z - BOX.z1))
  // the site's own ground, easing into the map's within a few metres of the fence
  const eased = (x, z, m) => { const k = smooth(2, 26, outOf(x, z)); return m * k + lift(x, z) * (1 - k) }, wet = m => m < SEA + .6
  const exact = (x, z) => { if (inside(x, z)) return ground(x, z); const m = mapY(x, z); return wet(m) ? m : eased(x, z, m) }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) ys[j * nx + i] = exact(xs[i], zs[j])
  // (a pool, a ditch or a narrow creek of the map's would be a pit in the levelled ground round the fence, so by the site the
  // sea is only what is wide enough to hold a square of OPEN cells: the rest is eased over like the land beside it)
  const w1 = nx + 1, sum = new Int32Array(w1 * (nz + 1)), open = new Uint8Array(nx * nz)
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) sum[(j + 1) * w1 + i + 1] = sum[(j + 1) * w1 + i] + sum[j * w1 + i + 1] - sum[j * w1 + i] + (wet(ys[j * nx + i]) ? 1 : 0)
  for (let j = 0; j + OPEN <= nz; j++) for (let i = 0; i + OPEN <= nx; i++) if (sum[(j + OPEN) * w1 + i + OPEN] - sum[j * w1 + i + OPEN] - sum[(j + OPEN) * w1 + i] + sum[j * w1 + i] === OPEN * OPEN) for (let q = 0; q < OPEN; q++) open.fill(1, (j + q) * nx + i, (j + q) * nx + i + OPEN)
  for (let j = 0, o = 0; j < nz; j++) for (let i = 0; i < nx; i++, o++) if (!open[o] && wet(ys[o]) && outOf(xs[i], zs[j]) < 26 && !inside(xs[i], zs[j])) ys[o] = eased(xs[i], zs[j], mapY(xs[i], zs[j]))
  const find = (a, v) => { let l = 0, h = a.length - 2; while (l < h) { const m = l + h + 1 >> 1; if (a[m] <= v) l = m; else h = m - 1 } return l }
  // the sheet's own height, as drawn: what stands on it stands on this
  const y = (x, z) => { const i = find(xs, x), j = find(zs, z), u = clamp((x - xs[i]) / (xs[i + 1] - xs[i]), 0, 1), v = clamp((z - zs[j]) / (zs[j + 1] - zs[j]), 0, 1), a = ys[j * nx + i], b = ys[j * nx + i + 1], c = ys[(j + 1) * nx + i], d = ys[(j + 1) * nx + i + 1]; return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v) }
  const kindAt = (x, z) => { if (!G) return 0; const i = Math.floor(mapX(x) - G.x0), j = Math.floor(mapZ(z) - G.z0); return i < 0 || j < 0 || i >= G.w || j >= G.h ? -1 : map.idx[j * G.w + i] }
  return { xs, zs, ys, nx, nz, y, kindAt, exact }
}
export const isForest = kind => colourOf(kind) === LEAFY

// hole: [x0, z0, x1, z1] left out of it (a staircase down), or null
export function buildGround(air, land, site, group, hole = null) {
  const { xs, zs, ys, nx, nz, kindAt } = land, { noise, shade, veil, u } = air
  // what stands on it darkens it, a metre a pixel: soot and shadow round feet and under floors
  const W = 512, H = 1024, sx = (BOX.x1 - BOX.x0 + 8) / W, sz = (BOX.z1 - BOX.z0 + 8) / H, dark = new Float32Array(W * H), mark = (x0, x1, z0, z1, k) => { for (let j = Math.max(0, (z0 - BOX.z0 + 4) / sz | 0); j <= Math.min(H - 1, (z1 - BOX.z0 + 4) / sz | 0); j++) for (let i = Math.max(0, (x0 - BOX.x0 + 4) / sx | 0); i <= Math.min(W - 1, (x1 - BOX.x0 + 4) / sx | 0); i++) dark[j * W + i] = Math.max(dark[j * W + i], k) }
  for (const o of site.solids) if (o.ax === undefined && o.y0 - land.y(o.x, o.z) < 1.5) { const w = o.r ?? o.hw, d = o.r ?? o.hd; if (w > .2) mark(o.x - w - .4, o.x + w + .4, o.z - d - .4, o.z + d + .4, .85) }
  for (const d of site.decks) { const up = d.y - land.y(d.x ?? (d.x0 + d.x1) / 2, d.z ?? (d.z0 + d.z1) / 2); if (up > 2 && up < 14) if (d.r1) mark(d.x - d.r1, d.x + d.r1, d.z - d.r1, d.z + d.r1, .35); else mark(d.x0, d.x1, d.z0, d.z1, .4) }
  for (let pass = 0; pass < 2; pass++) for (const step of [1, W]) { const src = dark.slice(); for (let i = step * 2; i < dark.length - step * 2; i++) dark[i] = (src[i - step * 2] + src[i - step] + src[i] + src[i + step] + src[i + step * 2]) / 5; }
  const soot = new THREE.DataTexture(Uint8Array.from(dark, v => 255 - v * 200), W, H, THREE.RedFormat); soot.minFilter = soot.magFilter = THREE.LinearFilter; soot.needsUpdate = true

  const pos = new Float32Array(nx * nz * 3), nrm = new Int8Array(nx * nz * 4), col = new Uint8Array(nx * nz * 4), lay = new Float32Array(nx * nz * 2)
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const o = j * nx + i, x = xs[i], z = zs[j], y = ys[o], l = ys[o - (i ? 1 : 0)], r = ys[o + (i < nx - 1 ? 1 : 0)], n = ys[o - (j ? nx : 0)], f = ys[o + (j < nz - 1 ? nx : 0)], ax = -(r - l) / (xs[Math.min(nx - 1, i + 1)] - xs[Math.max(0, i - 1)]), az = -(f - n) / (zs[Math.min(nz - 1, j + 1)] - zs[Math.max(0, j - 1)]), m = Math.hypot(ax, 1, az)
    pos[o * 3] = x; pos[o * 3 + 1] = y; pos[o * 3 + 2] = z; nrm[o * 4] = ax / m * 127; nrm[o * 4 + 1] = 127 / m; nrm[o * 4 + 2] = az / m * 127
    const here = inside(x, z), k = here ? -1 : kindAt(x, z), c = here ? inWild(x, z) ? MOSS : wooded(x, z) ? LEAFY : WILD : k < 0 ? WILD : k === KIND.sea || k === KIND.water ? ROCK : colourOf(k)
    for (let q = 0; q < 3; q++) col[o * 4 + q] = Math.sqrt(c[q]) * 255
    lay[o * 2] = here || (x > BOX.x0 - 24 && x < BOX.x1 && onRoad(x, z)) ? clamp(Math.max(pave(x, z), here ? wildness(x, z) : -9), -9, 9) : 9
    // (far woods are raised to their tops: laid by the trees' own thickness)
    const away = Math.hypot(x, z); if (!here && c === LEAFY && away > 900) pos[o * 3 + 1] += 9 + 5 * Math.sin(x * .07) * Math.sin(z * .061)
    lay[o * 2 + 1] = c === LEAFY ? 1 : 0
  }
  const A = { position: new THREE.BufferAttribute(pos, 3), nrm: new THREE.BufferAttribute(nrm, 4, true), col: new THREE.BufferAttribute(col, 4, true), lay: new THREE.BufferAttribute(lay, 2) }
  const m = air.material()
  m.colorNode = Fn(() => {
    const p = positionWorld, l = varying(attribute('lay', 'vec2')), base = varying(attribute('col', 'vec4')).rgb
    If(p.y.lessThan(SEA - .35), () => { Discard() })
    if (hole) If(p.x.greaterThan(hole[0]).and(p.x.lessThan(hole[2])).and(p.z.greaterThan(hole[1])).and(p.z.lessThan(hole[3])), () => { Discard() })
    const n0 = normalize(varying(attribute('nrm', 'vec4')).xyz), a = texture(noise, p.xz.mul(.021)), b = texture(noise, p.xz.mul(.17)), c = texture(noise, p.xz.mul(1.3)), near = smoothstep(90, 12, p.distance(cameraPosition))
    const edge = l.x.add(b.x.sub(.5).mul(1.5)), hard = smoothstep(.35, -.05, edge), kerb = smoothstep(1.7, .3, edge).mul(hard.oneMinus())
    const dirt = texture(soot, p.xz.sub(vec2(BOX.x0 - 4, BOX.z0 - 4)).div(vec2(BOX.x1 - BOX.x0 + 8, BOX.z1 - BOX.z0 + 8))).r
    const on = select(p.x.greaterThan(BOX.x0).and(p.x.lessThan(BOX.x1)).and(p.z.greaterThan(BOX.z0)).and(p.z.lessThan(BOX.z1)), dirt, 1)
    // the asphalt: patched, stained and cracked, and still wet in its hollows
    const crack = smoothstep(.035, .0, b.y.sub(.5).abs()).mul(smoothstep(.45, .7, a.x)).mul(near), tar = vec3(.044, .045, .049).mul(a.x.mul(.8).add(.55)).mul(c.z.mul(.5).mul(near).add(1).sub(near.mul(.25))).mul(crack.mul(.6).oneMinus())
    const green = base.mul(base).mul(b.x.mul(.9).add(.5)).mul(c.x.mul(.5).add(.75)), soil = vec3(.085, .07, .05).mul(b.x.add(.5))
    const wet = smoothstep(.47, .66, a.x.mul(.55).add(a.w.mul(.45))).mul(hard).mul(u.wet)
    const snow = u.winter.mul(smoothstep(.25, .55, a.w.mul(.7).add(texture(noise, p.xz.mul(.0083)).x.mul(.5)).add(b.x.mul(.18)).add(hard.mul(-.5)).add(.2))), lean = vec3(b.y.sub(.5), 0, b.x.sub(.5)).mul(wet.oneMinus()).mul(.35).mul(near)
    const n = normalize(n0.add(lean).add(vec3(c.x.sub(.5), 0, c.y.sub(.5)).mul(wet.mul(.035).mul(near))))
    const albedo = mix(mix(mix(green, soil, kerb), tar, hard).mul(wet.mul(.45).oneMinus()), vec3(.62, .66, .72), snow).mul(on)
    return vec4(veil(shade({ p, n, albedo, gloss: mix(float(.08), float(.92), wet).mul(snow.oneMinus()), trace: wet.mul(.9).add(hard.mul(.09)).mul(snow.oneMinus()).mul(on) }), p), 1)
  })()
  // (in tiles, so what is behind one isn't drawn)
  const T = 5, cx = Array.from({ length: T + 1 }, (_, i) => Math.round(i * (nx - 1) / T)), cz = Array.from({ length: T + 1 }, (_, i) => Math.round(i * (nz - 1) / T))
  for (let a = 0; a < T; a++) for (let b = 0; b < T; b++) {
    const idx = []
    for (let j = cz[b]; j < cz[b + 1]; j++) for (let i = cx[a]; i < cx[a + 1]; i++) { const o = j * nx + i; if (Math.max(ys[o], ys[o + 1], ys[o + nx], ys[o + nx + 1]) < SEA - .4) continue; idx.push(o, o + nx, o + 1, o + 1, o + nx, o + nx + 1) }
    if (!idx.length) continue
    const g = new THREE.BufferGeometry()
    for (const k in A) g.setAttribute(k, A[k])
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
    const x0 = xs[cx[a]], x1 = xs[cx[a + 1]], z0 = zs[cz[b]], z1 = zs[cz[b + 1]]; g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, 40, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0) / 2 + 90)
    const q = new THREE.Mesh(g, m); q.matrixAutoUpdate = false; group.add(q)
  }

  // ----- the sea -----
  const w = air.material(); w.transparent = true; w.depthWrite = false
  w.colorNode = Fn(() => {
    const p = positionWorld, t = u.time, v = p.sub(cameraPosition), l = v.length(), calm = exp(l.mul(-1 / 260))
    const a = texture(noise, p.xz.mul(.016).add(vec2(t.mul(.004), t.mul(.0023)))), b = texture(noise, p.xz.mul(.071).sub(vec2(t.mul(.011), t.mul(-.006))))
    const n = normalize(vec3(a.x.sub(.5).mul(.12).add(b.x.sub(.5).mul(.2)).mul(calm.mul(.8).add(.2)), 1, a.y.sub(.5).mul(.12).add(b.w.sub(.5).mul(.2)).mul(calm.mul(.8).add(.2))))
    const ice = smoothstep(.35, .6, a.w.add(u.winter.mul(.5)).sub(.3)).mul(u.winter)
    const c = shade({ p, n, albedo: mix(vec3(.006, .011, .013), vec3(.42, .47, .53), ice), gloss: float(.93).mul(ice.mul(.8).oneMinus()), trace: ice.mul(.9).oneMinus() })
    return vec4(veil(c, p), 1)
  })()
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(REACH * 2.6, REACH * 2.6, 1, 1).rotateX(-Math.PI / 2).translate(0, SEA, 0), w)
  sea.renderOrder = 1; sea.frustumCulled = false; group.add(sea)
  return { dispose() { soot.dispose() } }
}

// ---------- what is seen beyond the fence ----------
// roads as ribbons with their lamps' pools on them, houses with a few windows lit, and the woods. Returns the lights for
// glows.js and the roads the cars drive
export function buildVista(air, land, map, group, { low = false } = {}) {
  const lights = [], streets = [], posts = [], r = rng(313), { shade, veil, noise } = air
  if (!map) return { lights, streets, dispose() {} }
  const near = (x, z, m) => Math.abs(x) < m && Math.abs(z) < m, outside = (x, z, m = 0) => x < BOX.x0 - m || x > BOX.x1 + m || z < BOX.z0 - m || z > BOX.z1 + m
  // ----- roads -----
  const pos = [], nrm = [], way = [], idx = []
  for (const road of map.roads) {
    if (!road.line.some(p => near(X(p[0]), Z(p[1]), 2600))) continue
    const line = [], w = road.w * S * .5
    let s = 0, lampAt = r() * 30, last = null
    for (const [mx, mz] of road.line) { const x = X(mx), z = Z(mz); if (last && Math.hypot(x - last[0], z - last[1]) < 5) continue; last = [x, z]; line.push(last) }
    let prev = -1
    line.forEach(([x, z], i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l
      if (i) s += Math.hypot(x - line[i - 1][0], z - line[i - 1][1])
      if (!near(x, z, 2700) || !outside(x, z, -1)) { prev = -1; return }
      const o = pos.length / 3, away = Math.hypot(x, z)
      for (const e of [-1, 1]) { const px = x - uz * w * e, pz = z + ux * w * e; pos.push(px, land.y(px, pz) + .12 + away * .0011, pz); nrm.push(0, 127, 0, 0); way.push(s, e * w) }
      if (prev >= 0) idx.push(prev, prev + 1, o, o, prev + 1, o + 1)
      prev = o
      if (road.w >= 6 && s > lampAt && away < 2400) { lampAt = s + 42; const k = r() < .5 ? 1 : -1, px = x - uz * w * 1.15 * k, pz = z + ux * w * 1.15 * k, y = land.y(px, pz); lights.push({ x: px, y: y + 8.4, z: pz, c: [1, .52, .16], s: 1, k: 1.1 }); if (away < POSTS) posts.push(px, y, pz) }
    })
    if (road.w >= 7) { const part = line.filter(([x, z]) => near(x, z, 2300) && outside(x, z, 6)); if (part.length > 12) streets.push({ line: part, w }) }
  }
  if (idx.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('nrm', new THREE.BufferAttribute(new Int8Array(nrm), 4, true)); g.setAttribute('way', new THREE.BufferAttribute(new Float32Array(way), 2)); g.setIndex(idx)
    const m = air.material(THREE.DoubleSide)
    m.colorNode = Fn(() => {
      const p = positionWorld, q = varying(attribute('way', 'vec2')), a = texture(noise, p.xz.mul(.05)), dash = smoothstep(.16, .08, q.y.abs()).mul(select(fract(q.x.div(9)).lessThan(.35), 1, 0))
      const lampPool = exp(fract(q.x.div(42)).sub(.5).mul(42).pow(2).mul(-.012)), c = mix(vec3(.055).mul(a.x.add(.5)), vec3(.5), dash)
      return vec4(veil(shade({ p, n: vec3(0, 1, 0), albedo: c, gloss: float(.3) }).add(c.mul(vec3(1, .52, .16)).mul(lampPool).mul(air.day ? 0 : 1.1)), p), 1)
    })()
    const q = new THREE.Mesh(g, m); q.matrixAutoUpdate = false; group.add(q)
  }
  streetPosts(air, posts, group)
  // ----- houses: one shape, stretched; their windows drawn on in the shader -----
  const H = [], house = (h, w, d, tall, rise, walls, roof) => {
    const x = X(h.x), z = Z(h.z)
    if (!near(x, z, 2500) || !outside(x, z, 4)) return
    H.push({ x, z, y: land.y(x, z), a: h.a ?? 0, w: w * S, d: d * S, h: tall * S, r: rise * S, walls, roof })
  }
  for (const h of map.houses) if (!h.playerHome) house(h, h.w, h.d, h.h, h.rh > 0 ? h.rh : h.d * .4, h.wall ?? 0xb5a58c, h.roof ?? 0x4a3a33)
  for (const h of map.garages) house(h, h.w ?? 4, h.d ?? 5, h.h ?? 2.4, 1, h.wall ?? 0x8c5a48, h.roof ?? 0x3f3a38)
  farHouses(air, H, lights, r, group)
  // ----- the woods: every tree of the map's round the site, as two rough cones or a crown -----
  const T = [], cap = low ? 9000 : 26000, R1 = low ? 700 : 1150
  for (let ci = Math.floor(mapX(-R1) / CHUNK); ci <= Math.floor(mapX(R1) / CHUNK); ci++) for (let cj = Math.floor(mapZ(-R1) / CHUNK); cj <= Math.floor(mapZ(R1) / CHUNK); cj++) for (const t of map.plant(ci, cj)) { const x = X(t.x), z = Z(t.z), d = Math.hypot(x, z); if (d < R1 && outside(x, z, 5) && land.y(x, z) > SEA + .5) T.push({ x, z, kind: t.kind, s: t.s, a: t.a, d }) }
  T.sort((a, b) => a.d - b.d); T.length = Math.min(T.length, cap)
  farWoods(air, T, land.y, r, group)
  // the towers and lights of the towns far off over the edge of the map
  for (let k = 0; k < (low ? 160 : 420); k++) { const a = r() * 6.283, d = r.range(1500, 3300), x = Math.cos(a) * d, z = Math.sin(a) * d, y = land.y(x, z), kd = land.kindAt(x, z); if (y < SEA + 1 || isForest(kd)) continue; lights.push({ x, y: y + r.range(4, 11), z, c: r() < .7 ? [1, .6, .25] : [.85, .92, 1], s: .8, k: .7 }) }
  // (two masts with their red lamps, as every horizon here has)
  for (const [x, z, h] of [[-1500, -1200, 150], [900, -1900, 120], [-1900, 700, 110]]) { const y = Math.max(land.y(x, z), 0); for (let k = 1; k < 4; k++) lights.push({ x, y: y + h * k / 3, z, c: [1, .05, .02], s: 1.6, k: 1.6, blink: k === 3 ? .4 : 0 }) }
  return { lights, streets, houses: H.length, trees: T.length, dispose() {} }
}

// The posts under the street lamps out there (at: x, y, z of each foot), as far off as one can tell that there is one
const POSTS = 1200
function streetPosts(air, at, group) {
  if (!at.length) return
  const shape = new THREE.CylinderGeometry(.09, .15, 9, 5, 1, true).translate(0, 3.9, 0), m = air.material(), foot = attribute('iAt', 'vec3')
  const w = positionGeometry.add(foot), p = varying(w), n = varying(attribute('normal', 'vec3'))
  m.positionNode = w
  m.colorNode = Fn(() => vec4(air.veil(air.shade({ p, n: normalize(n), albedo: vec3(.07, .075, .08) }), p), 1))()
  const q = new THREE.Mesh(many(shape, at.length / 3, { iAt: [new Float32Array(at), 3] }), m); q.name = 'street posts'; q.frustumCulled = false; q.matrixAutoUpdate = false; group.add(q)
}

// A lamp on the front or the back wall of a far house (H's, below), turned with it as `turned` turns its walls
export function wallLamp(h, r) {
  const u = r.range(-.45, .45) * h.w, y = h.y + Math.min(r.range(2, 4), h.h * .85), v = (r() < .5 ? -1 : 1) * (h.d / 2 + .1), c = Math.cos(h.a), s = Math.sin(h.a)
  return { x: h.x + u * c + v * s, y, z: h.z + v * c - u * s, c: r() < .85 ? [1, .72, .38] : [.75, .88, 1], s: .5, k: .55 }
}

// Houses far off: H: [{ x, y, z, a, w, d, h, r (the roof's rise), walls, roof }]; lights: gets a lamp by most of them.
// (air: createAir's, or the cabin's daylight, whose `lit` says how much their windows shine and `paint` how bright they are)
export function farHouses(air, H, lights, r, group) {
  if (!H.length) return
  const { shade, veil } = air
  // (y 0..1 the walls, 1..2 the roof)
  const P = [], N = [], I = [], f = (n, ...c) => { const o = P.length / 3; for (const v of c) { P.push(...v); N.push(n[0] * 127, n[1] * 127, n[2] * 127, 0) } for (let k = 2; k < c.length; k++) I.push(o, o + k - 1, o + k) }
  f([0, 0, 1], [-.5, 0, .5], [.5, 0, .5], [.5, 1, .5], [-.5, 1, .5]); f([0, 0, -1], [.5, 0, -.5], [-.5, 0, -.5], [-.5, 1, -.5], [.5, 1, -.5])
  f([1, 0, 0], [.5, 0, .5], [.5, 0, -.5], [.5, 1, -.5], [.5, 2, 0], [.5, 1, .5]); f([-1, 0, 0], [-.5, 0, -.5], [-.5, 0, .5], [-.5, 1, .5], [-.5, 2, 0], [-.5, 1, -.5])
  f([0, .8, .6], [-.54, .95, .55], [.54, .95, .55], [.54, 2, 0], [-.54, 2, 0]); f([0, .8, -.6], [.54, .95, -.55], [-.54, .95, -.55], [-.54, 2, 0], [.54, 2, 0])
  const shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); shape.setAttribute('nrm', new THREE.BufferAttribute(new Int8Array(N), 4, true)); shape.setIndex(I)
  const at = new Float32Array(H.length * 4), big = new Float32Array(H.length * 4), wc = new Float32Array(H.length * 3), rc = new Float32Array(H.length * 3), c = new THREE.Color()
  H.forEach((h, i) => { at.set([h.x, h.y - .5, h.z, h.a], i * 4); big.set([h.w, h.h + .5, h.d, h.r], i * 4); c.setHex(h.walls).toArray(wc, i * 3); c.setHex(h.roof).toArray(rc, i * 3); if (r() < .75) lights.push(wallLamp(h, r)) })
  const m = air.material(), iAt = attribute('iAt', 'vec4'), iBig = attribute('iBig', 'vec4'), P0 = positionGeometry
  const loc = vec3(P0.x.mul(iBig.x), select(P0.y.greaterThan(1), iBig.y.add(P0.y.sub(1).mul(iBig.w)), P0.y.mul(iBig.y)), P0.z.mul(iBig.z))
  m.positionNode = turned(loc, iAt.w).add(iAt.xyz)
  const n = normalize(varying(turned(attribute('nrm', 'vec4').xyz, iAt.w))), p = varying(turned(loc, iAt.w).add(iAt.xyz)), lo = varying(loc), ln = varying(attribute('nrm', 'vec4').xyz), hi = varying(iBig.y), roof = varying(select(P0.y.greaterThan(.9).and(attribute('nrm', 'vec4').y.greaterThan(.3)), 1, 0)), seed = varying(fract(iAt.x.mul(.137).add(iAt.z.mul(.071)))), A1 = varying(attribute('iWall', 'vec3')), B1 = varying(attribute('iRoof', 'vec3'))
  m.colorNode = Fn(() => {
    const along = select(ln.x.abs().greaterThan(.5), lo.z, lo.x), g = vec2(along.div(2.7), lo.y.sub(.9).div(2.9)), f2 = fract(g), cell = floor(g), on = fract(sin(cell.x.mul(12.9).add(cell.y.mul(78.2)).add(seed.mul(631)).add(ln.x.mul(7)).add(ln.z.mul(3))).mul(43758.5))
    const pane = select(f2.x.sub(.5).abs().lessThan(.2).and(f2.y.sub(.45).abs().lessThan(.26)).and(lo.y.lessThan(hi)).and(roof.lessThan(.5)), 1, 0), lit = pane.mul(select(on.greaterThan(.66), 1, 0))
    const c = shade({ p, n, albedo: mix(A1, B1, roof).mul(air.paint ?? .26).mul(mix(float(1), float(.12), pane)), gloss: float(.2) }).add(mix(vec3(1.5, .92, .42), vec3(.7, .85, 1.1), select(on.greaterThan(.96), 1, 0)).mul(lit).mul(.8).mul(air.lit ?? 1))
    return vec4(veil(c, p), 1)
  })()
  const q = new THREE.Mesh(many(shape, H.length, { iAt: [at, 4], iBig: [big, 4], iWall: [wc, 3], iRoof: [rc, 3] }), m); q.frustumCulled = false; q.matrixAutoUpdate = false; group.add(q)
}
// Trees far off: T: [{ x, z, kind (1: a pine, 2: a birch), s, a }], y(x, z): the ground; air.crown: the birches' colour, air.needles: the others'
export function farWoods(air, T, y, r, group) {
  if (!T.length) return
  const { shade, veil, noise } = air
  const cone = [], ring = (y, rad, n, o = 0) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283 + o) * rad, y, Math.sin(i / n * 6.283 + o) * rad]), tri = (a, b, c) => cone.push(...a, ...b, ...c)
  for (const [y0, y1, r0] of [[.08, .55, .24], [.32, .8, .17], [.6, 1, .1]]) { const b = ring(y0, r0, 6, y0 * 9); for (let i = 0; i < 6; i++) tri(b[i], [0, y1, 0], b[(i + 1) % 6]) }
  const shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cone), 3)); shape.computeVertexNormals()
  const at = new Float32Array(T.length * 4), siz = new Float32Array(T.length * 4)
  T.forEach((t, i) => { const h = (t.kind === 2 ? 11 : 14.5) * t.s, w = t.kind === 2 ? 1.5 : t.kind === 1 ? 1.15 : 1; at.set([t.x, y(t.x, t.z) - .3, t.z, t.a], i * 4); siz.set([h * w * 1.05, h, t.kind, r()], i * 4) })
  const m = air.material(THREE.DoubleSide), a = attribute('iAt', 'vec4'), z = attribute('iSiz', 'vec4'), P0 = positionGeometry
  // (a birch: its cone swollen into a crown)
  const fat = select(z.z.greaterThan(1.5), sin(P0.y.mul(3.0)).mul(1.25).add(.3), 1), w1 = turned(vec3(P0.x.mul(z.x).mul(fat), P0.y.mul(z.y), P0.z.mul(z.x).mul(fat)), a.w).add(a.xyz)
  m.positionNode = w1
  const p = varying(w1), hgt = varying(P0.y), kind = varying(z.z), v = varying(z.w), n = varying(turned(attribute('normal', 'vec3'), a.w))
  m.colorNode = Fn(() => {
    const t = texture(noise, vec2(p.x.add(p.z).mul(.12), p.y.mul(.16))), near1 = smoothstep(260, 60, p.distance(cameraPosition))
    If(t.x.add(hgt.mul(.08)).lessThan(near1.mul(.42)), () => { Discard() })
    const c = mix(air.needles ?? vec3(.016, .03, .016), air.crown ?? vec3(.05, .062, .02), select(kind.greaterThan(1.5), 1, 0)).mul(t.z.mul(.9).add(.4)).mul(hgt.mul(.8).add(.45)).mul(v.mul(.5).add(.75))
    return vec4(veil(shade({ p, n: normalize(n.add(vec3(0, .35, 0))), albedo: mix(c, vec3(.4, .44, .5), air.u.winter.mul(smoothstep(.45, .75, t.w.add(hgt.mul(.2)))).mul(air.laden ?? 1)), wrap: .5, thin: .12 }), p), 1)
  })()
  const q = new THREE.Mesh(many(shape, T.length, { iAt: [at, 4], iSiz: [siz, 4] }), m); q.frustumCulled = false; q.matrixAutoUpdate = false; group.add(q)
}
