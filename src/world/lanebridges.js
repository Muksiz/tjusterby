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
  const topOf = (b, s) => lerp(b.y0, b.y1, s / b.len) + Math.sin(Math.PI * clamp(s / b.len, 0, 1)) * (b.old ? .5 : CROWN)
  let tar = null
  // a slim concrete bridge over the motorway: its road, a kerb and a light steel railing each side, columns clear of the
  // motorway, and at each end the bank it comes down on
  function slim(b) {
    const half = b.w / 2, out = new THREE.Group(), R = b.pts.map(([x, z], i) => {
      const p = b.pts[Math.max(0, i - 1)], q = b.pts[Math.min(b.pts.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      return { x, z, y: b.tops[i] + LIFT, s: b.S[i], rx: -(q[1] - p[1]) / l, rz: (q[0] - p[0]) / l }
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
  // Gamla bron in Borgå, as it stands (built 1954 on the old stones, the town's own history of it): a nearly level timber
  // deck on light grey-green steel girders, in two spans over one stone pier in midstream, a wedge up against the ice on its
  // upstream side, stone abutments with the old stone posts at the ends; a raised footway along the north side; the railing
  // of timber, posts close together, a broad rail on top and two thin ones set on edge under it
  function oldBridge(b) {
    const parts = [], half = b.w / 2 + .45, STEEL = 0xa7b3a4, RAIL = 0xb4beb0, STONE = [0x8d877c, 0x9a9488, 0x7f7a70], PLANK = [0x8a7a63, 0x7d6e59, 0x948469, 0x857660]
    const at = s => { let k = 1; while (k < b.S.length - 1 && b.S[k] < s) k++; const t = (s - b.S[k - 1]) / (b.S[k] - b.S[k - 1] || 1), p = b.pts[k - 1], q = b.pts[k], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { x: lerp(p[0], q[0], t), z: lerp(p[1], q[1], t), y: topOf(b, s), rx: -(q[1] - p[1]) / l, rz: (q[0] - p[0]) / l, a: Math.atan2(q[0] - p[0], q[1] - p[1]) } }
    const put = (w, h, l, color, p, o, y, more = {}) => parts.push(part(box(w, h, l), color, { x: p.x + p.rx * o, y: p.y + y, z: p.z + p.rz * o, ry: p.a, ...more }))
    // (which side is upstream, north)
    const up = at(b.len / 2).rz < 0 ? 1 : -1, WALK = .95
    // the deck, plank by plank across, and the footway's boards along the upstream side on their kerb
    const n = Math.round(b.len / .36)
    for (let i = 0; i <= n; i++) put(half * 2, .12, b.len / n * .9, PLANK[(i * 7 + (i >> 2)) % 4], at(b.len * i / n), 0, -.02)
    const m = Math.max(4, Math.round(b.len / 1.45)), step = b.len / m
    for (let i = 0; i < m; i++) {
      const q = at(step * (i + .5))
      for (let k = 0; k < 3; k++) put(WALK / 3 - .03, .1, step * 1.02, [0xa08c6c, 0x968363, 0xa89474][(k + i) % 3], q, up * (half - .12 - WALK * (k + .5) / 3), .22)
      put(.12, .24, step * 1.03, 0x6f6150, q, up * (half - .1 - WALK), .08)
      // the girders: an I each side and one in the middle, cross-members between
      for (const o of [-half * .82, 0, half * .82]) { put(.34, .07, step * 1.03, STEEL, q, o, -.16); put(.09, .62, step * 1.03, STEEL, q, o, -.76); put(.34, .07, step * 1.03, STEEL, q, o, -.82) }
      if (i % 2 === 0) put(half * 1.64, .3, .1, STEEL, q, 0, -.6)
      // the railing's rails
      for (const o of [-half, half]) {
        put(.3, .13, step * 1.04, RAIL, q, o, 1.18)
        for (const y of [.42, .8]) { const g = box(.11, .11, step * 1.04).translate(0, -.055, 0).rotateZ(Math.PI / 4); parts.push(part(g, RAIL, { x: q.x + q.rx * o, y: q.y + y + .08, z: q.z + q.rz * o, ry: q.a })) }
      }
    }
    for (let i = 0; i <= m; i++) for (const o of [-half, half]) { const p = at(step * i); put(.17, 1.5, .17, RAIL, p, o, -.3); if (i % 2 === 0 && i && i < m) put(.1, .1, .5, RAIL, p, o + Math.sign(o) * .22, .1) }
    // stonework in courses of split blocks: size w across and l along at p, from y0 up to y1 (over the water's bed)
    const stones = (p, w, l, y0, y1, batter = .06) => {
      const H = .5, rows = Math.ceil((y1 - y0) / H)
      for (let r = 0; r < rows; r++) { const out = (rows - 1 - r) * batter, W = w + out * 2, c = Math.round(W / 1.05); for (let k = 0; k < c; k++) parts.push(part(box(W / c - .04, H - .03, l + out * 2 - ((k + r) % 3) * .05), STONE[(k * 2 + r) % 3], { x: p.x + p.rx * (-W / 2 + W * (k + .5) / c + (r % 2 ? .1 : -.1)), y: y0 + r * H, z: p.z + p.rz * (-W / 2 + W * (k + .5) / c + (r % 2 ? .1 : -.1)), ry: p.a })) }
    }
    const mid = at(b.len / 2), low = Math.min(-1.6, mid.y - 5)
    stones(mid, half * 2 + .5, 1.5, low, mid.y - .95)
    put(half * 2 + .7, .22, 1.8, 0xb1aca0, mid, 0, -1.02)
    // (the ice breaker: a wedge out from the pier upstream, sloping up to it)
    {
      const g = new THREE.BufferGeometry(), W = .95, len = 2.7, h = Math.max(1, mid.y - 1.6 - low), v = [[-W, 0, 0], [W, 0, 0], [0, 0, len], [-W, h, 0], [W, h, 0], [0, h * .45, len]], f = [[0, 1, 2], [3, 5, 4], [0, 5, 3], [0, 2, 5], [1, 5, 2], [1, 4, 5]]
      g.setAttribute('position', new THREE.Float32BufferAttribute(f.flatMap(t => t.flatMap(i => v[i])), 3)); g.computeVertexNormals()
      const o = up * (half + .2); parts.push(part(g, 0x857f74, { x: mid.x + mid.rx * o, y: low, z: mid.z + mid.rz * o, ry: Math.atan2(mid.rx * up, mid.rz * up) }))
    }
    // Gamla stan's end: a threshold of big granite slabs, then a few rows of setts on to the quay's own stones, level with
    // the deck at one end and with those at the other, over the ground everywhere
    const landing = (p, d) => {
      const LONG = 2.3, SLAB = .62, ROW = .42, W = half + .12, dir = [Math.sin(p.a) * d, Math.cos(p.a) * d], SETT = [0x8a8074, 0x7b7166, 0x968b7d, 0x82786c]
      const spot = (s, v) => [p.x + dir[0] * s + p.rx * v, p.z + dir[1] * s + p.rz * v]
      const top = (s, v) => { const g = height(...spot(s, v)) + .1, t = Math.min(1, s / LONG); return Math.max(g, lerp(p.y + .05, g, t * t * (3 - 2 * t))) }
      const lay = (w, l, s, v, color, drop = 0) => { const [x, z] = spot(s, v), y = top(s, v) - drop; parts.push(part(box(w, 1.1, l), color, { x, y: y - 1.1, z, ry: p.a })) }
      for (let k = 0; k < 4; k++) lay(W / 2 - .04, SLAB, SLAB / 2 + .06, W * (-.75 + k * .5), [0xa29c90, 0xaea89b, 0x9b958a, 0xa8a296][k])
      for (let r = 0; SLAB + .1 + r * ROW < LONG; r++) {
        const s = SLAB + .1 + (r + .5) * ROW, c = Math.round(W * 2 / .6), off = r % 2 ? .5 : 0
        lay(W * 2, ROW + .02, s, 0, 0x5f5a50, .06)
        for (let k = 0; k < c; k++) { const v = -W + W * 2 * (k + .25 + off / 2) / c + .1; lay(W * 2 / c - .05, ROW - .05, s, Math.min(W - .25, v), SETT[(k * 3 + r * 5) % 4], ((k * 5 + r * 3) % 4) * .008) }
      }
      for (const o of [-half, half]) { put(.56, 1.95, .56, 0x9a9488, p, o * 1.06, -.6); put(.7, .17, .7, 0xaaa498, p, o * 1.06, 1.35) }
    }
    // the abutments, and the stone posts at the bridge's ends
    for (const s of [0, b.len]) {
      const p = at(s); const east = p.x > mid.x
      stones(p, half * 2 + (east ? .3 : .9), 1.6, Math.min(-1.2, p.y - 3.4), p.y - (east ? 1.1 : .62), .03)
      // (Gamla stan's end, the eastern one: landing)
      if (east) { landing(p, s ? 1 : -1); continue }
      // (and a stone sill from the deck's end out to the road's stones)
      for (let i = 0, d = s ? 1 : -1; i < 4; i++) for (let k = 0; k < 4; k++) parts.push(part(box(half * .5 - .04, .5, .72), STONE[(i + k) % 3], { x: p.x + Math.sin(p.a) * d * (.35 + i * .74) + p.rx * half * (-.75 + k * .5), y: p.y - .5 - i * .05, z: p.z + Math.cos(p.a) * d * (.35 + i * .74) + p.rz * half * (-.75 + k * .5), ry: p.a }))
      for (const o of [-half, half]) { put(.5, 1.55, .5, 0x9a9488, p, o * 1.04, -.2); put(.4, .16, .4, 0xaaa498, p, o * 1.04, 1.35) }
    }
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
      // (Gamla bron's ends no lower than the bank they lie on)
      const P = sp.pts, over = (p, q, y) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, u = [(p[0] - q[0]) / d, (p[1] - q[1]) / d]; let top = y; for (const o of [-.6, .4, 1.4]) for (const v of [-1.5, 0, 1.5]) top = Math.max(top, height(p[0] + u[0] * o - u[1] * v, p[1] + u[1] * o + u[0] * v) + .12); return top }
      const ends = l.old && !sp.ys ? { y0: over(P[0], P[1], sp.y0), y1: over(P.at(-1), P.at(-2), sp.y1) } : {}
      const half = l.w / 2
      // (a slim one's deck, never under the ground as drawn, where it comes down to it)
      const tops = sp.ys?.map((y, i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [-(q[1] - p[1]) / d * half, (q[0] - p[0]) / d * half]; return Math.max(y, ...[-1, 0, 1].map(o => height(P[i][0] + n[0] * o, P[i][1] + n[1] * o) - .03)) })
      return { ...sp, ...ends, tops, S, len: S[S.length - 1], w: l.w, old: l.old }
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
        if (b.ys) return lerp(b.tops[i - 1], b.tops[i], t0)
        return topOf(b, s) - .1 - .3 * clamp(Math.min(s, b.len - s) / 2, 0, 1)
      }
    }
    return null
  }
  // whether (x, z) is on the deck of a slim one: its own asphalt, which the lane ends at (a little in on it)
  function onDeck(x, z) {
    for (const b of all) {
      if (!b.ys || Math.abs(x - b.pts[0][0]) > b.len + 4 || Math.abs(z - b.pts[0][1]) > b.len + 4) continue
      let d = Infinity, s = 0
      for (let i = 1; i < b.pts.length; i++) {
        const [ax, az] = b.pts[i - 1], dx = b.pts[i][0] - ax, dz = b.pts[i][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), e = Math.hypot(x - ax - dx * t, z - az - dz * t)
        if (e < d) { d = e; s = lerp(b.S[i - 1], b.S[i], t) }
      }
      if (d < b.w / 2 + 1.6 && s > .35 && s < b.len - .35) return true
    }
    return false
  }
  sync()
  return { group, deckY, onDeck, sync }
}
