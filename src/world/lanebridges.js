// Small bridges: over the motorway a small road (lanes.js) goes on a slim concrete one, and where it crosses a stream on planks with a wooden railing, its
// ground left as it is under it (settle.js, which finds the spans, lanespans.js, and lays the road's bed up to their ends).
import * as THREE from 'three/webgpu'
import { box, part, merge, mesh } from './kit.js'
import { clamp, lerp } from './geo.js'
import { bar, asphaltMaps, mats } from './roadmesh.js'
import { asphaltTone, UV } from './roadsurface.js'
import { LIFT } from './lanes.js'
import { standardMat } from './material.js'

// how much higher a bridge's middle is, and its deck's edge outside the road's
const CROWN = .35, EDGE = .25
let PAINTED = null, RAILS = null
const WOOD = 0x8a6b4a, BEAM = 0x6d5238

// The slim one over the motorway: the deck's thickness, its kerb, the railing's height; its columns, how thick and how far
// apart; under this much air its deck stands on the bank, its sides down into it
const THICK = .42, KERB = .16, RAILING = .85, COLUMN = .55, APART = 11, SOLID = 1.5
const STEEL = 0x5d6a70

// lanes: the board's, those with bridges carrying them (l.spans: [{ pts: [[x, z]], y0, y1 }], or one over the motorway [{ pts, ys }], settle.js). height(x, z): the ground;
// fast(x, z): the motorway's height or null. Returns { group, deckY(x, z): the height of the deck there or null, sync(): built again from the lanes as they are now }
export function createLaneBridges(lanes, { height, fast = () => null }) {
  const group = new THREE.Group()
  group.name = 'lane bridges'
  let all = []
  const topOf = (b, s) => lerp(b.y0, b.y1, s / b.len) + Math.sin(Math.PI * clamp(s / b.len, 0, 1)) * (b.old ? 1.1 : CROWN)
  let tar = null
  // a slim concrete bridge over the motorway: its road, a kerb and a light steel railing each side, columns clear of the
  // motorway, and at each end the bank it comes down on
  function slim(b) {
    const half = b.w / 2, out = new THREE.Group(), R = b.pts.map(([x, z], i) => {
      const p = b.pts[Math.max(0, i - 1)], q = b.pts[Math.min(b.pts.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      return { x, z, y: b.ys[i] + LIFT, s: b.S[i], rx: -(q[1] - p[1]) / l, rz: (q[0] - p[0]) / l }
    })
    const air = R.map(p => Math.min(...[-half, 0, half].map(o => p.y - THICK - height(p.x + p.rx * o, p.z + p.rz * o))))
    // (its kerbs and railings only where it stands clear of the ground)
    const up = air.findIndex(d => d > -.1), H = up < 0 ? [] : R.slice(Math.max(0, up - 1), air.findLastIndex(d => d > -.1) + 2)
    const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; out.add(o) }
    // the road itself
    const pos = [], uv = [], idx = [], tone = [], [r, g, bl] = asphaltTone()
    R.forEach((p, i) => { for (const o of [-half, half]) { const x = p.x + p.rx * o, z = p.z + p.rz * o; pos.push(x, p.y, z); uv.push(x * UV, z * UV); tone.push(r, g, bl) } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k) } })
    const top = new THREE.BufferGeometry()
    for (const [name, a, n] of [['position', pos, 3], ['uv', uv, 2], ['color', tone, 3]]) top.setAttribute(name, new THREE.Float32BufferAttribute(a, n))
    top.setIndex(idx); top.computeVertexNormals()
    add(top, tar ??= standardMat({ ...asphaltMaps(), vertexColors: true, roughness: .92, side: THREE.DoubleSide }))
    const concrete = mats().bridge
    add(bar(R, -half, half, -.04, -THICK), concrete)
    for (const side of [-1, 1]) { const o = side * (half + .1); if (H.length > 1) add(bar(H, o - .1, o + .1, KERB, -THICK - .08), concrete) }
    // the bank ends: the deck's sides on down into the ground where there is little air under it
    const a = air.findIndex(d => d > SOLID), z = air.findLastIndex(d => d > SOLID)
    for (const E of a < 0 ? [R] : [R.slice(0, a + 1), R.slice(z)]) if (E.length > 1) add(bar(E, -half - .14, half + .14, -THICK + .02, -THICK - SOLID - 1), concrete)
    // the railing
    if (H.length > 1) {
      const s0 = H[0].s, len = H.at(-1).s - s0, steel = [], n = Math.max(2, Math.round(len / 1.6))
      const at = s => { let k = 1; while (k < H.length - 1 && H[k].s < s) k++; const t = (s - H[k - 1].s) / (H[k].s - H[k - 1].s || 1); return Object.fromEntries(['x', 'y', 'z', 'rx', 'rz'].map(v => [v, lerp(H[k - 1][v], H[k][v], t)])) }
      for (let i = 0; i <= n; i++) for (const o of [-half - .1, half + .1]) { const p = at(s0 + len * i / n); steel.push(part(box(.07, RAILING, .07), STEEL, { x: p.x + p.rx * o, y: p.y + KERB - .02, z: p.z + p.rz * o })) }
      add(merge(steel), PAINTED ??= standardMat({ vertexColors: true, roughness: .5, metalness: .3 }))
      for (const o of [-half - .1, half + .1]) for (const h of [RAILING + KERB - .06, RAILING * .5 + KERB]) add(bar(H, o - .04, o + .04, h + .07, h), RAILS ??= standardMat({ color: STEEL, roughness: .5, metalness: .3 }))
    }
    // and the columns
    const clear = p => [-half, 0, half].every(o => [0, 1.3, -1.3].every(d => fast(p.x + p.rx * o + p.rz * d, p.z + p.rz * o - p.rx * d) == null))
    const cols = []
    let last = -99
    const stand = i => { const p = R[i]; if (air[i] < SOLID || !clear(p) || cols.some(c => Math.abs(c - p.s) < APART * .6)) return false; cols.push(p.s); const gnd = height(p.x, p.z) - 1; for (const o of [-half * .55, half * .55]) out.add(mesh(part(box(COLUMN, p.y - THICK - gnd, COLUMN), 0x9a9c98, { x: p.x + p.rx * o, y: gnd, z: p.z + p.rz * o, ry: Math.atan2(p.rx, p.rz) }))); return true }
    // (first the two nearest the motorway, then one every APART)
    const f = R.map(p => fast(p.x, p.z) != null)
    for (let i = f.indexOf(true); i >= 0; i--) if (stand(i)) break
    for (let i = f.lastIndexOf(true); i >= 0 && i < R.length; i++) if (stand(i)) break
    R.forEach((p, i) => { if (p.s - last > APART && stand(i)) last = p.s })
    return out
  }
  // Gamla bron in Borgå: as the plank bridges, but bigger: a wider deck on heavy beams, tarred timber piers in stone caissons,
  // cross-braced railings
  function oldBridge(b) {
    const parts = [], n = Math.round(b.len / .42), half = b.w / 2 + .35, TAR = 0x5a4029, STONE = 0x8d877c
    const at = s => { let k = 1; while (k < b.S.length - 1 && b.S[k] < s) k++; const t = (s - b.S[k - 1]) / (b.S[k] - b.S[k - 1] || 1), p = b.pts[k - 1], q = b.pts[k], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { x: lerp(p[0], q[0], t), z: lerp(p[1], q[1], t), y: topOf(b, s), rx: -(q[1] - p[1]) / l, rz: (q[0] - p[0]) / l, a: Math.atan2(q[0] - p[0], q[1] - p[1]) } }
    const put = (w, h, l, color, p, o, y, rx = 0) => parts.push(part(box(w, h, l), color, { x: p.x + p.rx * o, y: p.y + y, z: p.z + p.rz * o, ry: p.a, rx }))
    for (let i = 0; i <= n; i++) put(half * 2, .14, b.len / n * .88, [WOOD, 0x93734f, 0x81623f][i % 3], at(b.len * i / n), 0, 0)
    const m = Math.round(b.len / 1.9), step = b.len / m
    for (let i = 0; i <= m; i++) for (const o of [-half, half]) {
      const p = at(step * i); put(.2, 1.25, .2, TAR, p, o, -.1); put(.3, .1, .3, WOOD, p, o, 1.14)
      if (i < m) { const q = at(step * (i + .5)); put(.13, .13, step * 1.04, WOOD, q, o, 1); put(.1, .1, step * 1.04, WOOD, q, o, .3); put(.34, .5, step * 1.04, TAR, q, o * .93, -.52)
        const l = Math.hypot(step, .7), t = Math.atan2(.7, step); for (const s of [-1, 1]) { const g = box(.07, .08, l).translate(0, -.04, 0).rotateX(s * t); parts.push(part(g, WOOD, { x: q.x + q.rx * o, y: q.y + .68, z: q.z + q.rz * o, ry: q.a })) } }
    }
    const piers = Math.max(2, Math.round(b.len / 7))
    for (let i = 1; i < piers; i++) { const p = at(b.len * i / piers); put(half * 2 + .3, .4, .5, TAR, p, 0, -.95); for (const o of [-half * .8, 0, half * .8]) put(.42, 5, .42, TAR, p, o, -5.9); put(half * 2 + .9, 6, 1.7, STONE, { ...p, y: 0 }, 0, -5.35) }
    for (const s of [0, b.len]) put(half * 2 + .7, 4, 1.5, STONE, at(s), 0, -4.1)
    const g = mesh(merge(parts)); g.castShadow = g.receiveShadow = true
    return g
  }
  function build(b) {
    if (b.ys) return slim(b)
    if (b.old) return oldBridge(b)
    const parts = [], n = Math.max(2, Math.round(b.len / .5)), half = b.w / 2 + EDGE
    const at = s => { let k = 1; while (k < b.S.length - 1 && b.S[k] < s) k++; const t = (s - b.S[k - 1]) / (b.S[k] - b.S[k - 1] || 1), p = b.pts[k - 1], q = b.pts[k], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { x: lerp(p[0], q[0], t), z: lerp(p[1], q[1], t), a: Math.atan2(q[0] - p[0], q[1] - p[1]), rx: -(q[1] - p[1]) / l, rz: (q[0] - p[0]) / l, y: topOf(b, s) } }
    // (y: over the deck, o: to the right; a bar of length l along the road)
    const put = (w, h, l, color, p, o, y) => parts.push(part(box(w, h, l), color, { x: p.x + p.rx * o, y: p.y + y, z: p.z + p.rz * o, ry: p.a }))
    for (let i = 0; i <= n; i++) {
      const p = at(b.len * i / n)
      put(half * 2, .12, b.len / n * .86, i % 2 ? WOOD : 0x93734f, p, 0, 0)
      if (i % 4 === 0 || i === n) for (const o of [-half, half]) put(.14, .85, .14, BEAM, p, o, -.1)
      if (i < n) { const m = at(b.len * (i + .5) / n); for (const o of [-half, half]) { put(.1, .1, b.len / n * 1.08, WOOD, m, o, .68); put(.07, .08, b.len / n * 1.08, WOOD, m, o, .36); put(.2, .3, b.len / n * 1.08, BEAM, m, o * .8, -.44) } }
    }
    const m = mesh(merge(parts))
    m.castShadow = m.receiveShadow = true
    return m
  }
  function sync() {
    while (group.children.length) { const m = group.children[0]; group.remove(m); m.traverse(o => o.geometry?.dispose()) }
    all = lanes.flatMap(l => (l.spans ?? []).map(sp => {
      const S = [0]
      sp.pts.forEach((p, i) => { if (i) S.push(S[i - 1] + Math.hypot(p[0] - sp.pts[i - 1][0], p[1] - sp.pts[i - 1][1])) })
      return { ...sp, S, len: S[S.length - 1], w: l.w, old: l.old }
    }))
    for (const b of all) group.add(build(b))
  }
  function deckY(x, z) {
    for (const b of all) {
      const [p0] = b.pts
      if (Math.abs(x - p0[0]) > b.len + 4 || Math.abs(z - p0[1]) > b.len + 4) continue
      for (let i = 1; i < b.pts.length; i++) {
        const [ax, az] = b.pts[i - 1], dx = b.pts[i][0] - ax, dz = b.pts[i][1] - az, l2 = dx * dx + dz * dz || 1, t = ((x - ax) * dx + (z - az) * dz) / l2, t0 = clamp(t, 0, 1)
        // (not on past either end of it)
        if ((t < 0 && i === 1) || (t > 1 && i === b.pts.length - 1) || Math.hypot(x - ax - dx * t0, z - az - dz * t0) > b.w / 2 + (b.ys ? 1.6 : .3)) continue
        // (the road's own strip dips in under the planks)
        const s = lerp(b.S[i - 1], b.S[i], t0)
        if (b.ys) return lerp(b.ys[i - 1], b.ys[i], t0) - .3 * clamp(Math.min(s, b.len - s) / 2, 0, 1)
        return topOf(b, s) - .1 - .3 * clamp(Math.min(s, b.len - s) / 2, 0, 1)
      }
    }
    return null
  }
  sync()
  return { group, deckY, sync }
}
