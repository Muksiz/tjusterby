// Roads, the E18, Östbanan (double track, built progressively), bridges, catenary, signs, routes.
import * as THREE from 'three'
import { AIR } from '../data.js'
import { rng, sampleCurve, clipToBoard, slicePolyline, meet, Path, dLine, lerp, smooth, clamp } from './geo.js'
import { part, merge, box, cyl, MAT, mesh, instanced, signMesh } from './kit.js'
import { SITES, DC_SPOTS } from './land.js'

// samples along a 2D line with heights and right vectors (a road's points carry their own height, p.y)
function samplesOf(line, yAt) {
  const out = []
  let s = 0
  for (let i = 0; i < line.length; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], p = line[i]
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1
    if (i) s += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])
    out.push({ x: p[0], z: p[1], y: p.y ?? yAt(p[0], p[1]), rx: -dz / l, rz: dx / l, s, edge: p.edge })
  }
  return out
}
// a road's rows: each sample's left and right edge [x, y, z], flat across at the sample's height, or the edges the
// road network laid down for it (p.edge: an arm's last row along the through road's edge, a merge lane's taper)
const rowsOf = (S, half) => S.map(p => p.edge ? p.edge.map(([x, z, y]) => [x, y, z]) : [[p.x - p.rx * half, p.y, p.z - p.rz * half], [p.x + p.rx * half, p.y, p.z + p.rz * half]])
// the road's surface between its rows
function ribbon(S, rows, vRepeat) {
  const pos = new Float32Array(S.length * 6), uv = new Float32Array(S.length * 4), idx = []
  rows.forEach(([l, r], i) => {
    pos.set(l, i * 6); pos.set(r, i * 6 + 3)
    uv.set([0, S[i].s / vRepeat, 1, S[i].s / vRepeat], i * 4)
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// ---------- painted lines ----------
// Ranges of arc length [[s0, s1], ...]: what is left of `on` once [a, b] is taken out, and dashes over [a, b]
const without = (on, a, b) => on.flatMap(([s0, s1]) => s1 <= a || s0 >= b ? [[s0, s1]] : [...(s0 < a ? [[s0, a]] : []), ...(s1 > b ? [[b, s1]] : [])])
const dashes = (a, b, len, gap) => { const out = []; for (let s = Math.ceil(a / (len + gap)) * (len + gap); s < b; s += len + gap) out.push([s, Math.min(b, s + len)]); return out }
// One mesh per colour: quads lying on the road. A line runs along the rows `inset` in from the left edge (side -1), the
// right edge (1) or on the middle (0), over the ranges given.
function painter(color) {
  const pos = [], idx = []
  const quadStrip = pts => {
    // pts: [[x, y, z, nx, nz, half], ...] along the line, with the sideways direction and half width at each
    for (let i = 0; i < pts.length; i++) {
      const [x, y, z, nx, nz, h] = pts[i], n = pos.length / 3
      pos.push(x - nx * h, y + .015, z - nz * h, x + nx * h, y + .015, z + nz * h)
      if (i) idx.push(n - 2, n - 1, n, n - 1, n + 1, n)
    }
  }
  return {
    along(S, rows, side, inset, wd, ranges) {
      const at = (i, f) => {
        const [l, r] = rows[i], ux = r[0] - l[0], uz = r[2] - l[2], w = Math.hypot(ux, uz) || 1, o = side < 0 ? inset : side > 0 ? w - inset : w / 2
        return [l[0] + ux / w * o, lerp(l[1], r[1], o / w), l[2] + uz / w * o, ux / w, uz / w]
      }
      const point = s => {
        let i = 0
        while (i < S.length - 2 && S[i + 1].s < s) i++
        const f = clamp((s - S[i].s) / ((S[i + 1].s - S[i].s) || 1), 0, 1), a = at(i, f), b = at(i + 1, f)
        return [0, 1, 2, 3, 4].map(k => lerp(a[k], b[k], f))
      }
      for (const [s0, s1] of ranges) {
        if (s1 - s0 < .05) continue
        const pts = [point(s0)]
        for (let i = 0; i < S.length; i++) if (S[i].s > s0 && S[i].s < s1) pts.push(at(i))
        pts.push(point(s1))
        quadStrip(pts.map(p => [...p.slice(0, 5), wd / 2]))
      }
    },
    // a line through given points [x, z, y]
    through(P, wd) {
      quadStrip(P.map((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
        return [p[0], p[2], p[1], -(b[1] - a[1]) / d, (b[0] - a[0]) / d, wd / 2]
      }))
    },
    mesh() {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      // drawn over the road it lies on (the normals may point down where a strip ran the other way: both sides lit alike)
      const m = new THREE.Mesh(g, clear(new THREE.MeshStandardMaterial({ color, roughness: .75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })))
      m.receiveShadow = true
      return m
    },
  }
}
// sweep a cross-section profile [[offsetRight, dy], ...] along the samples
function extrude(S, profile, vRepeat = 10) {
  const np = profile.length, ns = S.length
  const pos = new Float32Array(ns * np * 3), uv = new Float32Array(ns * np * 2)
  const pu = [0]
  for (let k = 1; k < np; k++) pu.push(pu[k - 1] + Math.hypot(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]))
  for (let i = 0; i < ns; i++) {
    const p = S[i]
    for (let k = 0; k < np; k++) {
      const [o, dy] = profile[k], j = i * np + k
      pos[j * 3] = p.x + p.rx * o; pos[j * 3 + 1] = p.y + dy; pos[j * 3 + 2] = p.z + p.rz * o
      uv[j * 2] = pu[k] / pu[np - 1]; uv[j * 2 + 1] = p.s / vRepeat
    }
  }
  const idx = []
  for (let i = 0; i < ns - 1; i++) for (let k = 0; k < np - 1; k++) {
    const a = i * np + k, b = a + 1, c = a + np, d = c + 1
    idx.push(a, b, c, b, d, c)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.userData.perSample = (np - 1) * 6
  return g
}

// asphalt; the E18's has its median and lane lines (plain: none)
function roadTexture(kind, plain = false) {
  const W = 128, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(kind === 'e18' ? 2 : 3)
  g.fillStyle = kind === 'e18' ? '#4d5054' : '#585a5c'; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r.range(.03, .09)})`; g.fillRect(r() * W, r() * H, 2, 2) }
  const line = (u, w, color, dash) => {
    g.fillStyle = color
    if (!dash) g.fillRect(u * W - w / 2, 0, w, H)
    else for (let y = 0; y < H; y += dash * 2) g.fillRect(u * W - w / 2, y, w, dash)
  }
  // the edge and centre lines are painted on separately (painter), so they can break where roads join; the E18 keeps
  // its median and lanes here
  if (kind === 'e18' && !plain) {
    g.fillStyle = '#6d7a5a'; g.fillRect(W * .47, 0, W * .06, H)
    line(.25, 2.5, '#f4f4ee', 64); line(.75, 2.5, '#f4f4ee', 64)
    line(.455, 2.5, '#f4f4ee'); line(.545, 2.5, '#f4f4ee')
    g.fillStyle = '#c9cdcf'; g.fillRect(W * .495, 0, W * .01, H)
  }
  const t = new THREE.CanvasTexture(cv)
  t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
function ballastTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128
  const g = cv.getContext('2d'), r = rng(12)
  g.fillStyle = '#8a8378'; g.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 1600; i++) { g.fillStyle = r.pick(['#6f695f', '#a19a8e', '#7d766b', '#5f5a52', '#b0a99c']); g.fillRect(r() * 128, r() * 128, r.range(1, 3), r.range(1, 3)) }
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ploughed: roads and rail take no snow in winter (see winter.js)
const clear = m => { m.userData.noSnow = true; return m }
const roadMat = kind => clear(new THREE.MeshStandardMaterial({ map: roadTexture(kind), roughness: .88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xb9b6ad, roughness: .8, side: THREE.DoubleSide })
// the asphalt where an arm meets the through road: drawn under both roads (it fills the rounded corners, and the seam)
const mouthMat = () => clear(new THREE.MeshStandardMaterial({ map: roadTexture('road', true), roughness: .88, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))

// does (x, z) lie beside one of the Kullo ramps?
const nearRamp = (L, x, z) => L.ramps.some(r => r.line.some(p => Math.abs(p[0] - x) < 9 && Math.hypot(p[0] - x, p[1] - z) < 9))
// would a road pier at sample p (as wide as the road) stand on Östbanan, or on another road that runs underneath?
function pierInTheWay(L, p, half, id) {
  return [-1, 0, 1].some(k => {
    const x = p.x + p.rx * half * .8 * k, z = p.z + p.rz * half * .8 * k
    return L.railD(x, z) < 6.5 || L.roads.some(r => r.id !== id && r.line.some(([px, pz]) => Math.abs(px - x) < 12 && Math.hypot(px - x, pz - z) < r.w / 2 + 2.5) &&
      L.roadY(x, z, r.id) < p.y - 1.3)
  })
}
// does another road than `id` run within `reach` of (x, z) at about height y, so it joins this one there?
function joins(L, x, z, y, id, reach) {
  return L.roads.some(r => r.id !== id && r.line.some(([px, pz]) => Math.abs(px - x) < reach + r.w / 2 && Math.hypot(px - x, pz - z) < reach + r.w / 2) &&
    Math.abs(L.roadY(x, z, r.id) - y) < 1.5)
}
// runs of samples in [a, b) where ok(k) holds: [[from, to], ...] with `to` exclusive
function runsOf(a, b, ok) {
  const out = []
  for (let k = a; k < b; k++) { if (!ok(k)) continue; let j = k; while (j < b && ok(j)) j++; out.push([k, j]); k = j }
  return out
}

// deck, parapets and piers wherever the line runs above the ground; id: a road's own id (none for Östbanan), so its
// piers keep off the other roads and the rail, and its parapets open where another road joins it
function bridges(L, S, half, group, id) {
  const up = S.map(p => p.y - L.height(p.x, p.z) > 1.4)
  let i = 0
  while (i < S.length) {
    if (!up[i]) { i++; continue }
    let j = i
    while (j < S.length && up[j]) j++
    // carry the deck 3 samples on into the bank, but not into a junction, where it would stick out as a square slab
    const inJunction = k => id && joins(L, S[k].x, S[k].z, S[k].y, id, half)
    let a = i, b = j
    while (a > 0 && i - a < 3 && !inJunction(a - 1)) a--
    while (b < S.length && b - j < 3 && !inJunction(b)) b++
    const run = S.slice(a, b)
    if (run.length > 2) {
      const slab = new THREE.Mesh(extrude(run, [[half + .6, -.15], [half + .6, -1.3], [-half - .6, -1.3], [-half - .6, -.15], [half + .6, -.15]]), bridgeMat)
      slab.castShadow = slab.receiveShadow = true
      group.add(slab)
      // a parapet each side, open where another road joins (at about the same height, or at a T junction), on the
      // E18 where a Kullo ramp runs alongside, and on a ramp on the side towards the E18
      const branches = id ? L.junctions.flatMap(J => J.branches.filter(b => b.id === id)) : []
      for (const side of [1, -1]) {
        const o = side * (half + .4)
        const at = p => [p.x + p.rx * o, p.z + p.rz * o]
        const open = run.map(p => !!id && (joins(L, ...at(p), p.y, id, 1) ||
          branches.some(b => b.side === side && Math.hypot(p.x - b.x, p.z - b.z) < b.w / 2 + 1.2) ||
          (id === 'e18' && nearRamp(L, ...at(p))) || (id.startsWith('ramp') && dLine(...at(p), L.e18Line) < 9)))
        for (const [k, j] of runsOf(0, run.length, k => !open[k])) {
          if (j - k < 2) continue
          const wall = new THREE.Mesh(extrude(run.slice(k, j), [[o + .2, 1.1], [o + .2, -.15], [o - .2, -.15], [o - .2, 1.1], [o + .2, 1.1]]), bridgeMat)
          wall.castShadow = wall.receiveShadow = true
          group.add(wall)
        }
      }
      const piers = []
      for (let k = 0; k < run.length; k += 8) {
        const p = run[k], g = L.height(p.x, p.z), hgt = p.y - 1.3 - g
        if (hgt < 2 || (id && pierInTheWay(L, p, half, id))) continue
        piers.push({ x: p.x, y: g - 1, z: p.z, ry: Math.atan2(p.rx, p.rz), sx: 1.6, sy: hgt + 1, sz: half * 2 * .8 })
      }
      if (piers.length) group.add(instanced(box(1, 1, 1), bridgeMat, piers))
    }
    i = j
  }
}

export function buildRoads(L, scene) {
  const group = new THREE.Group()
  const mats = { e18: roadMat('e18'), road: roadMat('road'), ramp: roadMat('ramp') }
  // the Hax road (r12) is gravel full of potholes until it is paved (p_haxvag, pave)
  const gravel = clear(new THREE.MeshStandardMaterial({ color: 0x9c8a6a, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  const haxMeshes = []
  const out = {}
  // the painted lines: white edge lines (the E18's wider), yellow centre dashes; the Hax road's only once it is paved
  const white = painter(0xefefe6), yellow = painter(0xe9c444), haxWhite = painter(0xefefe6), haxYellow = painter(0xe9c444)
  const breaks = L.net.breaks
  // where p lies along samples S: its arc length, and how far off the line it is
  const sOf = (S, [x, z]) => {
    let bs = 0, bd = 1e18
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1], dx = b.x - a.x, dz = b.z - a.z, ll = dx * dx + dz * dz
      const u = ll ? clamp(((x - a.x) * dx + (z - a.z) * dz) / ll, 0, 1) : 0, d = (x - a.x - u * dx) ** 2 + (z - a.z - u * dz) ** 2
      if (d < bd) { bd = d; bs = lerp(a.s, b.s, u) }
    }
    return { s: bs, d: Math.sqrt(bd) }
  }
  for (const r of L.roads) {
    const line = clipToBoard(r.line, .2)
    // drawn in pieces: a point marked .gap (a road crossing at a T junction) ends one
    const runs = [[]]
    for (const p of line) { runs[runs.length - 1].push(p); if (p.gap) runs.push([]) }
    let S = []
    for (const run of runs) {
      if (run.length < 2) continue
      S = samplesOf(run, (x, z) => L.roadY(x, z, r.id))
      const rows = rowsOf(S, r.w / 2), len = S[S.length - 1].s
      const m = new THREE.Mesh(ribbon(S, rows, r.kind === 'e18' ? 40 : 24), r.id === 'r12' ? gravel : mats[r.kind] || mats.road)
      if (r.id === 'r12') { m.userData.paved = mats.road; haxMeshes.push(m) }
      m.receiveShadow = true
      group.add(m)
      bridges(L, S, r.w / 2, group, r.id)
      // the lines, broken where the network says (junction mouths, merge lanes)
      const edge = { [-1]: [[0, len]], 1: [[0, len]] }, dashed = { [-1]: [], 1: [] }
      let centre = r.kind === 'road' ? dashes(0, len, 2.25, 2.25) : []
      for (const b of breaks) {
        if (b.id !== r.id) continue
        const A = sOf(S, b.from), B = sOf(S, b.to)
        // (loose: a mouth across the place where two roads meet end to end, each taking its own part of it)
        if (b.loose ? Math.min(A.d, B.d) > r.w : A.d > r.w * 1.5 || B.d > r.w * 1.5) continue
        const a = Math.min(A.s, B.s), c = Math.max(A.s, B.s)
        if (b.what === 'centre') { centre = without(centre, a, c); continue }
        const k = S.reduce((bi, p, i) => Math.hypot(p.x - b.ref[0], p.z - b.ref[1]) < Math.hypot(S[bi].x - b.ref[0], S[bi].z - b.ref[1]) ? i : bi, 0)
        const side = (b.ref[0] - S[k].x) * S[k].rx + (b.ref[1] - S[k].z) * S[k].rz > 0 ? 1 : -1
        edge[side] = without(edge[side], a, c)
        if (b.what === 'dash') dashed[side].push(...dashes(a, c, 1.5, 1.5))
      }
      const [wp, yp] = r.id === 'r12' ? [haxWhite, haxYellow] : [white, yellow]
      const inset = r.kind === 'e18' ? .44 : .3, wd = r.kind === 'e18' ? .26 : .16
      for (const side of [-1, 1]) wp.along(S, rows, side, inset, wd, [...edge[side], ...dashed[side]])
      yp.along(S, rows, 0, 0, .16, centre)
    }
    // guard rails along the motorway
    if (r.kind === 'e18') {
      const posts = [], railMat = new THREE.MeshStandardMaterial({ color: 0xc7cbcd, metalness: .6, roughness: .35, side: THREE.DoubleSide })
      for (const side of [-1, 1]) {
        const o = side * (r.w / 2 + .5)
        // no guard rail across a road that joins the motorway, nor where a Kullo ramp runs alongside and joins it
        const open = S.map(p => joins(L, p.x + p.rx * o, p.z + p.rz * o, p.y, r.id, 1.5) || nearRamp(L, p.x + p.rx * o, p.z + p.rz * o))
        for (let k = 0; k < S.length; k += 3) {
          const p = S[k]
          if (!open[k]) posts.push({ x: p.x + p.rx * o, y: p.y - .3, z: p.z + p.rz * o, sx: .2, sy: 1.3, sz: .2 })
        }
        for (const [k, j] of runsOf(0, S.length, k => !open[k])) {
          if (j - k > 1) group.add(new THREE.Mesh(extrude(S.slice(k, j), [[side * (r.w / 2 + .45), .7], [side * (r.w / 2 + .45), 1.05]], 10), railMat))
        }
      }
      group.add(instanced(box(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x9aa0a3, metalness: .5, roughness: .4 }), posts, { shadow: false }))
    }
    out[r.id] = line
  }
  // junction mouths: the asphalt in the rounded corners (a little under the roads that meet there), with the edge
  // lines painted round them
  const mm = mouthMat()
  for (const { b, fans, lines } of L.net.mouths) {
    const pos = [], uv = [], idx = []
    for (const F of fans) {
      const o = pos.length / 3
      for (const [x, z, y] of F) { pos.push(x, y - .02, z); uv.push(x / 5, z / 24) }
      for (let k = 1; k < F.length - 1; k++) idx.push(o, o + k, o + k + 1)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    // every triangle facing up
    for (let t = 0; t < idx.length; t += 3) {
      const [a, c, d] = [idx[t], idx[t + 1], idx[t + 2]].map(i => [pos[i * 3], pos[i * 3 + 2]])
      if ((c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]) > 0) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]]
    }
    // lit as the roads round it are (a fan this small twists a little between them: its own normals would show it)
    g.setIndex(idx); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
    const hax = b.arm === 'r12', m = new THREE.Mesh(g, hax ? gravel : mm)
    if (hax) { m.userData.paved = mm; haxMeshes.push(m) }
    m.receiveShadow = true
    group.add(m)
    for (const P of lines) (hax ? haxWhite : white).through(P, .16)
  }
  const haxLines = [haxWhite.mesh(), haxYellow.mesh()]
  for (const m of haxLines) m.visible = false
  group.add(white.mesh(), yellow.mesh(), ...haxLines)
  scene.add(group)

  // road signs
  const sign = (text, x, z, a, opts, w = 8, h = 4) => {
    const g = new THREE.Group()
    const s = signMesh(text, w, h, { w: 256, h: 128, double: true, ...opts })
    s.position.y = 4.4
    g.add(s, mesh(merge([part(box(.35, 4.4, .35), 0x777777, { x: -w / 2 + 1 }), part(box(.35, 4.4, .35), 0x777777, { x: w / 2 - 1 })])))
    g.position.set(x, L.height(x, z), z); g.rotation.y = a
    scene.add(g)
  }
  const shield = { bg: '#127a3e', fg: '#fff', font: '700 64px Rubik, sans-serif', border: '#fff' }
  const place = { bg: '#1d5fa8', fg: '#fff', font: '700 42px Rubik, sans-serif', border: '#fff' }
  for (const s of L.signs) {
    if (s.kind === 'e18') sign(s.text, s.x, s.z, s.a, shield, 6, 3.4)
    else sign(s.text, s.x, s.z, s.a, place)
  }

  // painted arrows on the Kullo ramps, so it reads which way each one goes (on-ramps up to the E18, off-ramps down)
  {
    const sh = new THREE.Shape([[-1.7, -.22], [.3, -.22], [.3, -.7], [1.7, 0], [.3, .7], [.3, .22], [-1.7, .22]].map(([a, b]) => new THREE.Vector2(a, b)))
    const arrow = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2)
    const mat = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .8, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })
    for (const r of L.ramps) for (const f of [.3, .62]) {
      const k = r.s.findIndex(v => v >= f * r.s[r.s.length - 1]), a = r.line[k - 1], b = r.line[k + 1]
      const d = r.on ? 1 : -1, m = new THREE.Mesh(arrow, mat)
      m.position.set(r.line[k][0], L.roadY(r.line[k][0], r.line[k][1], r.id) + .03, r.line[k][1])
      m.rotation.y = -Math.atan2((b[1] - a[1]) * d, (b[0] - a[0]) * d)
      m.receiveShadow = true
      group.add(m)
    }
  }

  // vehicle routes
  const routes = {}
  const track = (a, b) => {
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4))
    return Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)])
  }
  // a point `by` units short of `to`, coming from `from` (so a truck stops beside a building, not in it)
  const short = (from, to, by) => { const d = Math.hypot(to[0] - from[0], to[1] - from[1]); return [lerp(to[0], from[0], by / d), lerp(to[1], from[1], by / d)] }
  const route = (pieces) => {
    const pts = [], lane = [], ids = []
    // ln: the lane offset; from / to: a lane to ease in from at the piece's start, or out to at its end
    for (const [id, a, b, ln, from, to] of pieces) {
      // 'field': a straight haul track from a to b, off the roads (to a building site)
      const P = id === 'field' ? track(a, b) : a ? slicePolyline(out[id], a, b) : out[id], n = P.length
      P.forEach((p, i) => {
        let v = ln
        if (from != null) v = lerp(from, v, smooth(0, 14, i))
        if (to != null) v = lerp(to, v, smooth(0, 14, n - 1 - i))
        pts.push(p); lane.push(v); ids.push(id)
      })
    }
    // smooth lane changes at the joins, but not into or out of the E18: lanes there count from its middle, so
    // blending them with a ramp's would swing a truck across the carriageway
    const sm = lane.map((_, i) => {
      let s = 0, n = 0
      for (let k = -6; k <= 6; k++) { const v = lane[i + k]; if (v !== undefined && (ids[i + k] === ids[i] || (ids[i] !== 'e18' && ids[i + k] !== 'e18'))) { s += v; n++ } }
      return s / n
    })
    // each piece at its own road's height (the trucks climb the ramp onto the E18 viaduct at Kullo)
    const path = new Path(pts, null)
    for (let i = 0; i < pts.length; i++) path.y[i] = ids[i] === 'field' ? L.height(pts[i][0], pts[i][1]) + .1 : pts[i].y ?? L.roadY(pts[i][0], pts[i][1], ids[i])
    path.lane = sm
    path.laneAt = s => sm[path.index(s)]
    path.ids = ids
    return path
  }
  // background traffic on every road
  routes.cars = Object.keys(out).filter(id => !id.startsWith('ramp')).map(id => Object.assign(route([[id, null, null, id === 'e18' ? 1.5 : 1.3]]), { e18: id === 'e18', id: 'car-' + id }))
  // the rest only drives on the main map; L.map.routes, if a map has it, adds its own (from the route builder)
  if (L.map.id !== 'main') { Object.assign(routes, L.map.routes?.(route, out) ?? {}); return { routes, pave() {} } }
  // trucks: from the depot up the Sköldvik road and along the E18 past Borgå; buses: Tjusterby to Borgå on the old road
  const r1Jn = meet(out.r1, out.r0)
  // out by the on-ramp towards Borgå, home by the off-ramp for traffic from Borgå (under the viaduct to the depot)
  const R = Object.fromEntries(L.ramps.map(r => [r.id, r]))
  const RAMP_END = L.rampEnd // where a ramp's merge lane ends, out from the E18's middle
  // they leave the board where the E18 does, to the north-east, and come back on there (edgeOut / edgeIn: vehicles.js
  // shrinks them out of sight at the edge)
  const ne = out.e18[0]
  if (R.ramp1 && R.ramp3) {
    routes.lastbil = route([['r2', SITES.depot, R.ramp1.A, 1.3], ['ramp1', null, null, 0], ['e18', R.ramp1.B, ne, 4, RAMP_END]])
    routes.lastbilHem = route([['e18', ne, R.ramp3.B, 4, null, RAMP_END], ['ramp3', R.ramp3.B, R.ramp3.A, 0], ['r2', R.ramp3.A, SITES.depot, 1.3]])
    routes.lastbilHem.e18 = true
    routes.lastbilHem.edgeIn = true
  } else routes.lastbil = route([['r2', SITES.depot, meet(out.r2, out.e18), 1.3], ['e18', meet(out.r2, out.e18), ne, 4]])
  routes.lastbil.e18 = true
  routes.lastbil.edgeOut = true
  routes.buss = route([['r1', SITES.busA, r1Jn, 1.3], ['r0', r1Jn, SITES.busB, 1.3]])
  // dump trucks: out from Box Schakt along the old Helsingfors road (r0), each trip to one of these, and back
  const r0r2 = meet(out.r0, out.r2)
  // the point d units before p along road id, coming from `from` (they tip their load short of the bus stops)
  const before = (id, from, p, d) => {
    const P = out[id], near = q => P.reduce((bi, r, i) => Math.hypot(r[0] - q[0], r[1] - q[1]) < Math.hypot(P[bi][0] - q[0], P[bi][1] - q[1]) ? i : bi, 0)
    let i = near(p); const step = Math.sign(near(from) - i) || -1
    for (let k = 0; i + step >= 0 && i + step < P.length && k < d; i += step) k += Math.hypot(P[i + step][0] - P[i][0], P[i + step][1] - P[i][1])
    return P[i]
  }
  routes.dumpers = {
    borga: route([['r0', SITES.schakt, before('r0', SITES.schakt, SITES.busB, 30), 1.3]]),
    tjusterby: route([['r0', SITES.schakt, r1Jn, 1.3], ['r1', r1Jn, before('r1', r1Jn, SITES.busA, 30), 1.3]]),
    skoldvik: route([['r0', SITES.schakt, r0r2, 1.3], ['r2', r0r2, SITES.refSign, 1.3]]),
  }
  // and after a big project is bought, to its building site for a while (vehicles.dumpers.job)
  const toR1 = [['r0', SITES.schakt, r1Jn, 1.3]], r1r10 = meet(out.r1, out.r10)
  const airAt = (p, off = [176, 87]) => route([...toR1, ['r1', r1Jn, r1r10, 1.3], ['r10', r1r10, off, 1.3], ['field', off, short(off, p, 14), 0]])
  const tjC = route([['r0', SITES.schakt, SITES.dumpSite, 1.3]])
  const dc = DC_SPOTS[0], dcOff = [368, 139]
  routes.jobs = {
    p_ostbanan: route([['r0', SITES.schakt, [358, 241], 1.3]]),
    p_station: tjC, p_dubbel: tjC,
    p_air1: airAt([AIR.x, AIR.y]), p_air2: airAt([AIR.x, AIR.y]), p_air3: airAt([AIR.x, AIR.y - 58]), p_air4: airAt([AIR.x + 58, AIR.y - 64]),
    p_kylning: route([...toR1, ['r1', r1Jn, dcOff, 1.3], ['field', dcOff, short(dcOff, dc, 14), 0]]),
  }
  // the coffee break at Biltema: off Kungsvägen (r1) down its own road (r13) to the car park, along the lane in front of
  // the bays and nose in to one, facing the store (one path per bay, vehicles.dumpers; the bays are drawn in sites.js)
  const r1r13 = meet(out.r1, out.r13), bilIn = out.r13.at(-1), [bilX, bilZ] = SITES.biltema
  routes.coffee = Array.from({ length: 10 }, (_, i) => {
    const bx = bilX - 12.6 + i * 3.2
    return Object.assign(route([...toR1, ['r1', r1Jn, r1r13, 1.3], ['r13', r1r13, bilIn, 1.3], ['field', bilIn, [bx, bilZ + 15], 0], ['field', [bx, bilZ + 15], [bx, bilZ + 7], 0]]), { coffee: true })
  })
  // the gravel run to Hax: from the start of Mäntsälävägen (r6) up to the Hax road and along it into Hax
  const r6r12 = meet(out.r6, out.r12)
  routes.hax = route([['r6', out.r6[0], r6r12, 1.3], ['r12', r6r12, [364, 30], 1.3]])
  // Kreppelby's night cruise: a closed loop on Jackarbyvägen past the towers, out on the right-hand lane, round a wide
  // U-turn at each end and back on the other. Two laps one after the other, so a car anywhere on the first lap
  // (cruiseLap long) can be posed with room on both sides (see vehicles.cruise)
  {
    const base = slicePolyline(out.r11, [864, 135], [1066, -6]), lane = 1.3, ring = []
    const side = (P, sgn) => P.map((p, i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [p[0] - (b[1] - a[1]) / l * lane * sgn, p[1] + (b[0] - a[0]) / l * lane * sgn] // sgn 1: right of travel, as Path.side
    })
    const turn = (P) => {
      const c = P.at(-1), a = P.at(-2), l = Math.hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], n = [-d[1], d[0]]
      return Array.from({ length: 11 }, (_, k) => { const f = Math.PI * (k + .5) / 11; return [c[0] + n[0] * lane * Math.cos(f) + d[0] * 6 * Math.sin(f), c[1] + n[1] * lane * Math.cos(f) + d[1] * 6 * Math.sin(f)] })
    }
    const back = [...base].reverse()
    ring.push(...side(base, 1), ...turn(base), ...side(back, 1), ...turn(back))
    const P = new Path([...ring, ...ring, ring[0]], (x, z) => L.roadY(x, z, 'r11'))
    P.lap = P.s[ring.length]
    routes.cruise = P
  }
  return { routes, pave(on) { for (const m of haxMeshes) m.material = on ? m.userData.paved : gravel; for (const m of haxLines) m.visible = on } }
}

// ---------- Östbanan ----------
export function buildRail(L, scene) {
  const line = clipToBoard(sampleCurve(L.map.RAIL, 1.5), 0)
  const S = samplesOf(line, L.railY)
  const group = new THREE.Group()
  group.visible = false
  const parts = []
  const ballast = new THREE.Mesh(extrude(S, [[-5.6, -.6], [-4.3, 0], [4.3, 0], [5.6, -.6]], 8), clear(new THREE.MeshStandardMaterial({ map: ballastTexture(), roughness: 1 })))
  ballast.receiveShadow = true
  parts.push(ballast)
  const steel = clear(new THREE.MeshStandardMaterial({ color: 0x8a8f93, metalness: .8, roughness: .3 }))
  for (const t of [-2.4, 2.4]) for (const o of [-.8, .8]) {
    const m = new THREE.Mesh(extrude(S, [[t + o - .13, .2], [t + o - .13, .5], [t + o + .13, .5], [t + o + .13, .2]]), steel)
    parts.push(m)
  }
  parts.forEach(p => group.add(p))
  bridges(L, S, 5.2, group)
  // sleepers
  const sl = []
  for (let k = 0; k < S.length; k++) for (const t of [-2.4, 2.4]) {
    const p = S[k]
    sl.push({ x: p.x + p.rx * t, y: p.y + .02, z: p.z + p.rz * t, ry: -Math.atan2(p.rz, p.rx), sx: 2.6, sy: .22, sz: .55 })
  }
  const sleepers = instanced(box(1, 1, 1), clear(new THREE.MeshStandardMaterial({ color: 0x5b4a3c, roughness: 1 })), sl, { shadow: false })
  group.add(sleepers)
  // catenary masts with cantilevers over both tracks
  const mastGeo = merge([
    part(box(.4, 9, .4), 0x8d9396, { z: 6.4 }), part(box(.3, .3, 10.6), 0x8d9396, { y: 8.4, z: 1.2 }),
    part(box(.18, 1, .18), 0x5a5f62, { y: 7.6, z: -2.4 }), part(box(.18, 1, .18), 0x5a5f62, { y: 7.6, z: 2.4 }),
  ])
  const masts = [], mastIdx = []
  for (let k = 6; k < S.length; k += 17) {
    const p = S[k]
    // no mast on a road, under a bridge or in the way of one: the wires run on under the bridge on their own
    if ([-6.4, -3.2, 0, 3.2, 6.4].some(o => L.roadD(p.x + p.rx * o, p.z + p.rz * o) < 6)) continue
    masts.push({ x: p.x, y: p.y - .6, z: p.z, ry: -Math.atan2(-p.rx, p.rz) })
    mastIdx.push(k)
  }
  const mastMesh = instanced(mastGeo, MAT.vc, masts)
  group.add(mastMesh)
  const wires = []
  for (const t of [-2.4, 2.4]) {
    const g = new THREE.BufferGeometry().setFromPoints(S.map(p => new THREE.Vector3(p.x + p.rx * t, p.y + 7.15, p.z + p.rz * t)))
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x2a2d2f }))
    group.add(l); wires.push(l)
  }
  // tunnel portals at both board edges
  const portalGeo = merge([
    part(box(18, 11, 2.4), 0x8d8a82, { y: -1 }),
    part(box(4.6, 6.4, 2.6), 0x1b1a19, { x: -2.4, y: -.6 }), part(box(4.6, 6.4, 2.6), 0x1b1a19, { x: 2.4, y: -.6 }),
    part(box(19, 1, 3), 0x77736b, { y: 10 }),
  ])
  const portals = []
  for (const end of [0, 1]) {
    const k = end ? S.length - 1 - 11 : 11, p = S[k], e = S[end ? S.length - 1 : 0]
    const g = new THREE.Group()
    const face = mesh(portalGeo); face.rotation.y = Math.PI / 2
    const hillLen = Math.hypot(e.x - p.x, e.z - p.z) + 1
    const hill = mesh(merge([part(box(hillLen, 12, 20), 0x6f9a48, { x: (end ? 1 : -1) * hillLen / 2, y: -2 }), part(box(hillLen, 1, 21), 0x7aa552, { x: (end ? 1 : -1) * hillLen / 2, y: 9.6 })]))
    g.add(face, hill)
    g.position.set(p.x, p.y - .4, p.z)
    g.rotation.y = -Math.atan2(-p.rx, p.rz)
    portals.push(g)
    scene.add(g)
  }
  portals.forEach(p => { p.visible = false })
  // survey stakes before it is built
  const stakes = []
  for (let k = 0; k < S.length; k += 12) { const p = S[k]; stakes.push({ x: p.x, y: L.height(p.x, p.z), z: p.z }) }
  const stakeMesh = instanced(merge([part(box(.4, 2.6, .4), 0xf4f1ea), part(box(.45, .6, .45), 0xd63f2e, { y: 2.2 })]), MAT.vc, stakes, { shadow: false })
  stakeMesh.visible = false
  scene.add(stakeMesh)
  scene.add(group)

  const path = new Path(line, L.railY)
  const portalS = S[11].s
  let progress = 0
  const setProgress = p => {
    progress = p
    const n = Math.floor(p * (S.length - 1))
    for (const m of parts) m.geometry.setDrawRange(0, n * m.geometry.userData.perSample)
    sleepers.count = Math.min(sl.length, n * 2)
    mastMesh.count = mastIdx.filter(k => k <= n).length
    for (const w of wires) w.geometry.setDrawRange(0, n + 1)
    group.children.forEach(c => { if (!parts.includes(c) && c !== sleepers && c !== mastMesh && !wires.includes(c)) c.visible = p >= 1 })
    portals.forEach((g, i) => { g.visible = i === 0 ? p > .02 : p >= 1 })
  }
  return {
    path, portalS, S,
    plan(on) { stakeMesh.visible = on && progress === 0 },
    show(p) { group.visible = p > 0; setProgress(p); if (p > 0) stakeMesh.visible = false },
    frontAt(p) { return S[Math.floor(p * (S.length - 1))] },
  }
}

// ---------- an old single track (Lovisa's freight line to Lahti and the harbour): no wires, always there ----------
export function buildTrack(L, scene, line) {
  const S = samplesOf(line, L.railY)
  const group = new THREE.Group()
  const ballast = new THREE.Mesh(extrude(S, [[-3.2, -.6], [-2.2, 0], [2.2, 0], [3.2, -.6]], 8), clear(new THREE.MeshStandardMaterial({ map: ballastTexture(), roughness: 1, color: 0xb8ac98 })))
  ballast.receiveShadow = true
  group.add(ballast)
  const steel = clear(new THREE.MeshStandardMaterial({ color: 0x7a6f66, metalness: .6, roughness: .5 }))
  for (const o of [-.8, .8]) group.add(new THREE.Mesh(extrude(S, [[o - .13, .2], [o - .13, .5], [o + .13, .5], [o + .13, .2]]), steel))
  bridges(L, S, 3, group)
  const sl = S.map(p => ({ x: p.x, y: p.y + .02, z: p.z, ry: -Math.atan2(p.rz, p.rx), sx: 2.6, sy: .22, sz: .55 }))
  group.add(instanced(box(1, 1, 1), clear(new THREE.MeshStandardMaterial({ color: 0x4f4034, roughness: 1 })), sl, { shadow: false }))
  scene.add(group)
  return { path: new Path(line, L.railY), group }
}
