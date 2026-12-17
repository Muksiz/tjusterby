// Hand-made corrections to the map's road graph (roads.js), where OpenStreetMap's roads drawn at this scale come out
// wrong, plus shoreline nudging for riverbank roads after a river is widened. Applied before the network is written out
// (scripts/worldmap.js). No IO.
import { dist, lenOf, pointAt, cutAt, unit, resample, chaikin } from './geom.js'
import { K } from '../../src/world/scale.js'

// at: where two roads meet end to end; back: how far along each of them, from there, the line is drawn again
export const NUDGES = {
  // Golfvägen meets Kullo gårds väg, which doubled back on to Riksväg 7
  main: [{ at: [630.2, 1135.9], back: [24, 55] }],
}

// the two edges' stretches round each node replaced by one smooth curve (leaving each as it ran there), the node moved
// on to it
export function straighten(G, nudges = []) {
  for (const { at, back } of nudges) {
    const node = [...G.nodes.values()].find(n => Math.hypot(n.x - at[0], n.z - at[1]) < 3)
    const edges = node && [...G.edges.values()].filter(e => e.a === node.id || e.b === node.id)
    if (edges?.length !== 2) throw new Error(`no two roads meeting at ${at}: the map has changed, see nudge.js`)
    // (each edge from the node outwards; the longer reach goes to the edge running on towards the second of back)
    const ways = edges.map(e => ({ e, P: e.a === node.id ? e.pts : e.pts.slice().reverse() }))
    // (which is which: the one heading east is back[1]'s)
    ways.sort((u, v) => pointAt(u.P, 20)[0] - pointAt(v.P, 20)[0])
    const cuts = ways.map((w, i) => {
      const s = Math.min(back[i], lenOf(w.P) * .9), p = pointAt(w.P, s), q = pointAt(w.P, s + 3)
      return { p, s, dir: unit(p[0] - q[0], p[1] - q[1]), rest: cutAt(w.P, s)[1] }
    })
    const [A, B] = cuts, h = dist(A.p, B.p) / 3
    const c = [A.p, [A.p[0] + A.dir[0] * h, A.p[1] + A.dir[1] * h], [B.p[0] + B.dir[0] * h, B.p[1] + B.dir[1] * h], B.p]
    const bez = t => [0, 1].map(k => (1 - t) ** 3 * c[0][k] + 3 * (1 - t) ** 2 * t * c[1][k] + 3 * (1 - t) * t ** 2 * c[2][k] + t ** 3 * c[3][k])
    const n = Math.ceil((A.s + B.s) / 1.5), curve = Array.from({ length: n + 1 }, (_, i) => bez(i / n))
    // (the node where the first edge's share of the old length falls)
    const m = Math.round(n * A.s / (A.s + B.s))
    ;[node.x, node.z] = curve[m]
    const halves = [curve.slice(0, m + 1).reverse(), curve.slice(m)]
    ways.forEach((w, i) => {
      const P = [...halves[i], ...cuts[i].rest.slice(1)]
      w.e.pts = w.e.a === node.id ? P : P.reverse()
    })
  }
  return G
}

function segsCross(a, b, c, d) {
  if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < Math.min(a[0], b[0]) ||
      Math.max(a[1], b[1]) < Math.min(c[1], d[1]) || Math.max(c[1], d[1]) < Math.min(a[1], b[1])) return false
  const ccw = (p, q, r) => (r[1] - p[1]) * (q[0] - p[0]) - (q[1] - p[1]) * (r[0] - p[0])
  return ccw(a, b, c) * ccw(a, b, d) <= 0 && ccw(c, d, a) * ccw(c, d, b) <= 0
}

// Push riverbank roads and junctions out of a widened river (mask.water minus origWater) radially away from the river's
// centerline polylines (`lines`: lists of [x, z] points in metres), keeping `margin` units of dry ground between road
// center and water. True river crossings (edges intersecting the centerline or ending in origWater) are left alone so
// bridges keep their line. Returns { nodes, edges } counts nudged.
export function nudgeFromRiver(G, S, mask, origWater, lines, margin = 5) {
  if (!lines?.length) return { nodes: 0, edges: 0 }
  const { w, h, water } = mask
  const segs = []
  for (const pts of lines) {
    for (let i = 1; i < pts.length; i++) {
      const ax = pts[i - 1][0] / K, az = pts[i - 1][1] / K
      const bx = pts[i][0] / K, bz = pts[i][1] / K
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
      if (l2 > 0) segs.push([ax, az, bx, bz, dx, dz, l2])
    }
  }
  if (!segs.length) return { nodes: 0, edges: 0 }

  const cell = (x, z) => {
    const i = Math.floor(x - S.x0), j = Math.floor(z - S.z0)
    return i >= 0 && j >= 0 && i < w && j < h ? j * w + i : -1
  }
  const isWet = (x, z) => { const k = cell(x, z); return k >= 0 && water[k] === 1 }
  const isOrig = (x, z) => { const k = cell(x, z); return k >= 0 && origWater[k] === 1 }
  const isAdded = (x, z) => { const k = cell(x, z); return k >= 0 && water[k] === 1 && origWater[k] === 0 }

  const offsets = r => {
    const out = [], ri = Math.ceil(r), r2 = r * r
    for (let dz = -ri; dz <= ri; dz++) for (let dx = -ri; dx <= ri; dx++) if (dx * dx + dz * dz <= r2) out.push([dx, dz])
    return out
  }
  const clearOff = offsets(margin), addedOff = offsets(margin + 3)
  const isClear = (x, z, r = margin) => {
    if (r <= 0) return true
    if (r >= margin) return clearOff.every(([dx, dz]) => !isWet(x + dx, z + dz))
    const r2 = r * r
    return clearOff.every(([dx, dz]) => (dx * dx + dz * dz > r2) || !isWet(x + dx, z + dz))
  }
  const nearAdded = (x, z) => addedOff.some(([dx, dz]) => isAdded(x + dx, z + dz))

  const nearestCenter = (px, pz) => {
    let bestD2 = Infinity, qx = px, qz = pz
    for (const [ax, az, , , dx, dz, l2] of segs) {
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2))
      const cx = ax + dx * t, cz = az + dz * t, d2 = (px - cx) ** 2 + (pz - cz) ** 2
      if (d2 < bestD2) { bestD2 = d2; qx = cx; qz = cz }
    }
    const d = Math.sqrt(bestD2)
    return { qx, qz, d, ux: d > 1e-6 ? (px - qx) / d : 1, uz: d > 1e-6 ? (pz - qz) / d : 0 }
  }

  const pushOut = (px, pz, r = margin, maxPush = 40) => {
    const { ux, uz } = nearestCenter(px, pz)
    for (let s = .5; s <= maxPush; s += .5) {
      const nx = px + ux * s, nz = pz + uz * s
      if (nx <= S.x0 + 2 || nx >= S.x1 - 2 || nz <= S.z0 + 2 || nz >= S.z1 - 2) break
      if (isClear(nx, nz, r)) return [nx, nz]
    }
    return null
  }

  // 1. Nudge any non-bridge node that ended up inside the widened water
  const movedNodes = new Map()
  for (const n of G.nodes.values()) {
    if (n.kind === 'ring' || isOrig(n.x, n.z) || !isAdded(n.x, n.z)) continue
    if (n.x <= S.x0 + 2 || n.x >= S.x1 - 2 || n.z <= S.z0 + 2 || n.z >= S.z1 - 2) continue
    const to = pushOut(n.x, n.z)
    if (!to) continue
    movedNodes.set(n.id, [to[0] - n.x, to[1] - n.z])
    n.x = to[0]; n.z = to[1]
  }

  // Degree of each node so we preserve departure angles at unmoved junctions
  const deg = new Map()
  for (const e of G.edges.values()) { deg.set(e.a, (deg.get(e.a) || 0) + 1); deg.set(e.b, (deg.get(e.b) || 0) + 1) }

  const isBridgeEdge = e => {
    const na = G.nodes.get(e.a), nb = G.nodes.get(e.b)
    return isOrig(na.x, na.z) || isOrig(nb.x, nb.z) || e.pts.some((p, i) => i > 0 && segs.some(s => segsCross(e.pts[i - 1], p, [s[0], s[1]], [s[2], s[3]])))
  }

  // 2. Nudge riverbank edges (skipping bridges that cross the river centerline or end in origWater)
  let nudgedEdges = 0
  for (const e of G.edges.values()) {
    const na = G.nodes.get(e.a), nb = G.nodes.get(e.b)
    // Sync endpoints if either node moved
    const da = movedNodes.get(e.a), db = movedNodes.get(e.b)
    if (isBridgeEdge(e)) {
      if (da || db) {
        // Blend linearly across the whole bridge span so a moved bridgehead never folds back on itself
        const L = Math.max(1, lenOf(e.pts))
        const P = e.pts.map(p => [...p])
        let acc = 0
        for (let i = 0; i < P.length; i++) {
          if (i) acc += dist(e.pts[i - 1], e.pts[i])
          const t = acc / L
          if (da) { P[i][0] += da[0] * (1 - t); P[i][1] += da[1] * (1 - t) }
          if (db) { P[i][0] += db[0] * t; P[i][1] += db[1] * t }
        }
        P[0] = [na.x, na.z]
        P[P.length - 1] = [nb.x, nb.z]
        e.pts = P
      }
      continue
    }

    // Densify any segment near added water so long chords don't cut across river bends
    const dense = [da ? [na.x, na.z] : [...e.pts[0]]]
    for (let i = 1; i < e.pts.length; i++) {
      const a = dense[dense.length - 1]
      const b = i === e.pts.length - 1 && db ? [nb.x, nb.z] : e.pts[i]
      const d = dist(a, b)
      if (d > 4 && (nearAdded(a[0], a[1]) || nearAdded(b[0], b[1]) || nearAdded((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))) {
        const steps = Math.ceil(d / 3)
        for (let s = 1; s < steps; s++) dense.push([a[0] + (b[0] - a[0]) * (s / steps), a[1] + (b[1] - a[1]) * (s / steps)])
      }
      dense.push([...b])
    }

    // Taper shore clearance smoothly from 0 at unmoved multi-way junctions over 12 units so departure angles stay clean
    const cumA = new Float32Array(dense.length), cumB = new Float32Array(dense.length)
    for (let i = 1; i < dense.length; i++) cumA[i] = cumA[i - 1] + dist(dense[i - 1], dense[i])
    for (let i = dense.length - 2; i >= 0; i--) cumB[i] = cumB[i + 1] + dist(dense[i], dense[i + 1])
    const taperA = !da && (deg.get(e.a) || 0) >= 3 ? 12 : 0
    const taperB = !db && (deg.get(e.b) || 0) >= 3 ? 12 : 0
    const marginAt = i => {
      let f = 1
      if (taperA && cumA[i] < taperA) f = Math.min(f, cumA[i] / taperA)
      if (taperB && cumB[i] < taperB) f = Math.min(f, cumB[i] / taperB)
      return margin * f
    }

    const touched = new Uint8Array(dense.length)
    let any = Boolean(da || db)
    for (let i = 1; i < dense.length - 1; i++) {
      const [px, pz] = dense[i], r = marginAt(i)
      if (!isClear(px, pz, r) && nearAdded(px, pz)) {
        const to = pushOut(px, pz, r)
        if (to) { dense[i] = to; touched[i] = 1; any = true }
      }
    }
    if (!any) continue

    // Mark a ~30-unit transition zone on each side of nudged points for smooth fairing (no sharp kinks or pixel wiggles)
    const smooth = new Uint8Array(touched)
    if (da) smooth[0] = 1
    if (db) smooth[dense.length - 1] = 1
    for (let i = 0; i < dense.length; i++) {
      if (!touched[i] && !(i === 0 && da) && !(i === dense.length - 1 && db)) continue
      for (let j = i - 1, acc = 0; j > 0 && acc < 30; j--) { acc += dist(dense[j], dense[j + 1]); smooth[j] = 1 }
      for (let j = i + 1, acc = 0; j < dense.length - 1 && acc < 30; j++) { acc += dist(dense[j - 1], dense[j]); smooth[j] = 1 }
    }
    for (let pass = 0; pass < 20; pass++) {
      const next = dense.map(p => [...p])
      for (let i = 1; i < dense.length - 1; i++) {
        if (!smooth[i]) continue
        let nx = (dense[i - 1][0] + dense[i][0] * 2 + dense[i + 1][0]) / 4
        let nz = (dense[i - 1][1] + dense[i][1] * 2 + dense[i + 1][1]) / 4
        const r = marginAt(i)
        if (!isClear(nx, nz, r) && nearAdded(nx, nz)) {
          const to = pushOut(nx, nz, r)
          if (to) { nx = to[0]; nz = to[1] }
        }
        next[i] = [nx, nz]
      }
      for (let i = 1; i < dense.length - 1; i++) dense[i] = next[i]
    }
    e.pts = dense
    nudgedEdges++
  }

  // 3. Smooth moved degree-2 corner nodes across their two incident riverbank edges so they never form a hairpin
  for (const id of movedNodes.keys()) {
    if ((deg.get(id) || 0) !== 2) continue
    const n = G.nodes.get(id)
    const inc = [...G.edges.values()].filter(e => e.a === id || e.b === id)
    if (inc.length !== 2 || inc.some(isBridgeEdge)) continue
    const [e1, e2] = inc
    // Build one continuous polyline: e1 (ending at n) + e2 (starting at n)
    const p1 = (e1.b === id ? e1.pts : e1.pts.slice().reverse()).map(p => [...p])
    const p2 = (e2.a === id ? e2.pts : e2.pts.slice().reverse()).map(p => [...p])
    const mid = p1.length - 1
    const join = [...p1, ...p2.slice(1)]
    const win = new Uint8Array(join.length)
    win[mid] = 1
    for (let j = mid - 1, acc = 0; j > 0 && acc < 24; j--) { acc += dist(join[j], join[j + 1]); win[j] = 1 }
    for (let j = mid + 1, acc = 0; j < join.length - 1 && acc < 24; j++) { acc += dist(join[j - 1], join[j]); win[j] = 1 }
    for (let pass = 0; pass < 8; pass++) {
      const next = join.map(p => [...p])
      for (let i = 1; i < join.length - 1; i++) {
        if (!win[i]) continue
        let nx = (join[i - 1][0] + join[i][0] * 2 + join[i + 1][0]) / 4
        let nz = (join[i - 1][1] + join[i][1] * 2 + join[i + 1][1]) / 4
        if (!isClear(nx, nz) && nearAdded(nx, nz)) {
          const to = pushOut(nx, nz)
          if (to) { nx = to[0]; nz = to[1] }
        }
        next[i] = [nx, nz]
      }
      for (let i = 1; i < join.length - 1; i++) join[i] = next[i]
    }
    n.x = join[mid][0]; n.z = join[mid][1]
    const out1 = join.slice(0, mid + 1), out2 = join.slice(mid)
    e1.pts = e1.b === id ? out1 : out1.reverse()
    e2.pts = e2.a === id ? out2 : out2.reverse()
  }

  return { nodes: movedNodes.size, edges: nudgedEdges }
}

// Short links lost to road thinning around the industrial estate at Sköldvik. Follow the
// source tiles across the service section of Nestevägen, Råvägen and the unnamed bend
// to Pekemavägen. Append after numbering so existing segment IDs survive a rebuild.
export function connectSkoldvik(N) {
  const end = (x, z) => {
    const n = Object.values(N.nodes).find(p => p.kind === 'end' && Math.hypot(p.x - x, p.z - z) < 2)
    if (!n) throw new Error(`Sköldvik road end moved near ${x}, ${z}`)
    return n
  }
  const junction = end(586, 1597)
  const link = (a, b, street, via) => {
    const line = resample(chaikin([[a.x, a.z], ...via, [b.x, b.z]]), 1.5)
    const pts = line.map(([x, z], i) => {
      const t = i / (line.length - 1), y = a.y + (b.y - a.y) * t * t * (3 - 2 * t)
      return [x, z, y].map(v => +v.toFixed(3))
    })
    const id = 's' + ++N.seq.s
    a.kind = b.kind = 'plain'
    N.segs[id] = { id, type: 'vag', a: a.id, b: b.id, pts, street, base: true, cls: 'unclassified' }
  }
  link(end(638, 1522), end(618, 1549), 'Nestevägen', [[632, 1532], [625, 1541]])
  link(junction, end(635, 1625), 'Råvägen', [[605, 1605], [625, 1616], [632, 1621]])
  link(junction, end(539, 1583), 'Pekemavägen', [[568, 1595], [548, 1600], [543, 1596], [539, 1587]])
}

// The Drägsby ramp stops just short of Helsingforsvägen after the map's
// junctions are simplified. Bend the free end into the existing crossing.
export function joinDragsbyRamp(N) {
  const segs = Object.values(N.segs)
  const ramp = segs.find(s => s.type === 'ramp' && dist(s.pts.at(-1), [1097, 652]) < 2)
  const node = Object.values(N.nodes).find(n => Math.hypot(n.x - 1098, n.z - 659) < 1)
  if (!ramp || !node || segs.some(s => s !== ramp && (s.a === ramp.b || s.b === ramp.b))) throw new Error('Drägsby ramp has changed')
  const keep = ramp.pts.slice(0, -6), start = keep.at(-1)
  const curve = resample(chaikin([start.slice(0, 2), [1095.5, 652], [node.x, node.z]]), 1.5)
  // Dip with the hillside under the flared junction before meeting the crown.
  for (let i = 1; i < curve.length; i++) {
    const t = i / (curve.length - 1)
    keep.push([...curve[i], start[2] + (node.y - start[2]) * t - .55 * Math.sin(Math.PI * t ** 2) ** 2])
  }
  delete N.nodes[ramp.b]
  ramp.b = node.id
  ramp.pts = keep
}

// Leave a grass verge beside Hornhattulavägen (and Nya Borgåvägen near the western edge, and Hjortronstigen beside
// the Mörskomvägen ramp). The houses are on the local road's side by Hornhattula, so ease the motorway into the forest
// between its crossings.
export function separateHornhattula(N) {
  const ease = (p, cx, cz, R, dx, dz) => {
    const r = Math.hypot(p[0] - cx, p[1] - cz)
    if (r >= R) return
    const k = .5 + .5 * Math.cos(Math.PI * r / R)
    p[0] += dx * k
    p[1] += dz * k
  }
  for (const seg of Object.values(N.segs)) {
    if (seg.type === 'motorvag') for (const p of seg.pts) {
      ease(p, 1504, 237, 48, -3.8, -2.2)
      ease(p, 1495, 268, 70, -4.0, -2.3)
    }
    if (seg.street === 'Nya Borgåvägen') for (const p of seg.pts) ease(p, -190, 1521, 45, -1.8, -1.8)
    if (seg.street === 'Hjortronstigen') for (const p of seg.pts) ease(p, 1750, 35, 48, 2.0, 5.5)
  }
}

// Widening Borgå å left this bridge looping back and forth, and running along
// Strandgatan where it leaves it. Draw it as one curve from the junction to the
// south bank: off Strandgatan at a clear angle, over the inlet once, the deck
// easing back down to both banks.
export function straightenSvinoBridge(N) {
  const seg = Object.values(N.segs).find(s => s.street === 'Svinövägen' && s.bridge && dist(s.pts.at(-1), [1867, 604]) < 2)
  const after = seg && Object.values(N.segs).find(s => s !== seg && s.a === seg.b)
  if (!after) throw new Error('Svinövägen bridge has changed')
  const start = seg.pts[0], end = seg.pts.at(-1)
  // (arriving the way the road goes on)
  const on = after.pts[6], out = unit(on[0] - end[0], on[1] - end[1])
  const c = [start, [start[0] + 2.7, start[1] + 55], [end[0] - out[0] * 45, end[1] - out[1] * 45], end]
  const curve = Array.from({ length: 101 }, (_, i) => {
    const t = i / 100, u = 1 - t
    return [0, 1].map(k => u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k])
  })
  const line = resample(curve, 1.5)
  seg.pts = line.map(([x, z], i) => {
    const t = i / (line.length - 1)
    const rise = Math.min(1, t * 2.2, (1 - t) * 2.45)
    return [+x.toFixed(3), +z.toFixed(3), +(start[2] + (end[2] - start[2]) * t + 3.25 * rise).toFixed(3)]
  })
}
