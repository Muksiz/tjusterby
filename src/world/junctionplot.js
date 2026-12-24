// The roads' shapes round a place drawn top-down as an SVG (a string): each segment's asphalt between its edge rows
// (roadgeom.js segShape) with its shoulder and verge beside it, the junctions' asphalt (their fills), their kerb corners
// with the shoulder outside them, and the gaps in the edge lines across their mouths; ids on the segments and the nodes,
// a grid every 10 units. A corner tighter than roadgeom.js TIGHT, or with a kink of over 30°, is drawn thick and
// magenta. tightCorners lists every such corner on the map. For scripts/junctionplot.js and the junction editor
// (src/devtools/junctionedit.js). No DOM, no three.js scene.
import { segShape, bends, TIGHT } from './roadgeom.js'
import { vergeWidth } from './roadsurface.js'

const KINK = 30
const bad = pts => { const { r, kink } = bends(pts); return r < TIGHT || kink > KINK }

// N, shapes: the network and its nodes' shapes (L.net); C: [x, z] the middle; R: how far out each way.
// opts: size (pixels), label(nid) → text after a node's id, pick: a node id drawn ringed. proj(x, z) → [px, py]: drawn
// through that instead (the game's camera: scripts/junctionshot.cjs lays it over a picture of the map), w × h pixels,
// with no background or grid
export function plotSvg(N, shapes, C, R, { size = 800, label = () => '', pick = null, proj = null, w = size, h = size } = {}) {
  const near = (x, z) => Math.abs(x - C[0]) < R * 1.5 && Math.abs(z - C[1]) < R * 1.5
  const S0 = size / (2 * R), at = proj ?? ((x, z) => [(x - C[0] + R) * S0, (z - C[1] + R) * S0])
  // (pixels a unit, near the middle)
  const S = proj ? Math.hypot(...[0, 1].map(k => proj(C[0] + 1, C[1])[k] - proj(C[0], C[1])[k])) : S0
  const xy = (x, z) => at(x, z).map(v => v.toFixed(1))
  const X = x => ((x - C[0] + R) * S0).toFixed(1), Z = z => ((z - C[1] + R) * S0).toFixed(1)
  const pts = P => P.map(p => xy(p[0], p[1]).join(',')).join(' ')
  const line = (P, attr) => `<polyline points="${pts(P)}" fill="none" ${attr}/>`
  const poly = (P, attr) => `<polygon points="${pts(P)}" ${attr}/>`
  const text = (x, z, t, attr = '') => { const [a, b] = xy(x, z); return `<text x="${a}" y="${b}" font-size="11" font-family="sans-serif" ${attr}>${t}</text>` }
  const circle = (x, z, r, attr) => { const [a, b] = xy(x, z); return `<circle cx="${a}" cy="${b}" r="${r.toFixed(1)}" ${attr}/>` }
  // (a band w out from a line, on the side away from `from`: a point, or a side's sign along the line)
  const band = (P, out, w) => poly([...P, ...P.map((p, i) => [p[0] + out(i)[0] * w, p[1] + out(i)[1] * w]).reverse()], 'fill="#6f7a4a" fill-opacity=".45" stroke="none"')
  const under = [], over = [], labels = []
  for (const [sid, seg] of Object.entries(N.segs)) {
    if (!seg.pts.some(p => near(p[0], p[1]))) continue
    const { S: Q } = segShape(N, sid, shapes), l = Q.map(q => [q.row[0][0], q.row[0][2]]), r = Q.map(q => [q.row[1][0], q.row[1][2]])
    const w = vergeWidth(seg.type)
    if (w) for (const [E, O] of [[l, r], [r, l]]) under.push(band(E, i => { const dx = E[i][0] - O[i][0], dz = E[i][1] - O[i][1], d = Math.hypot(dx, dz) || 1; return [dx / d, dz / d] }, w))
    under.push(poly([...l, ...[...r].reverse()], 'fill="#bbb" fill-opacity=".8" stroke="none"'))
    over.push(line(l, 'stroke="#33c" stroke-width="1"'), line(r, 'stroke="#3a3" stroke-width="1"'))
    const m = seg.pts[seg.pts.length >> 1]
    labels.push(text(m[0], m[1], `${sid} ${seg.type}`, 'fill="#22a"'))
  }
  for (const [nid, nd] of Object.entries(N.nodes)) {
    if (!near(nd.x, nd.z)) continue
    const sh = shapes[nid]
    for (const f of sh?.fills ?? []) under.push(poly(f.pts, 'fill="orange" fill-opacity=".45" stroke="#c80" stroke-width=".5"'))
    if (nd.ring) under.push(circle(nd.x, nd.z, nd.ring.ro * S, 'fill="orange" fill-opacity=".45"'), circle(nd.x, nd.z, nd.ring.ri * S, 'fill="#cde"'))
    for (const c of sh?.corners ?? []) {
      // (its shoulder: away from the fill's middle, as roadmesh.js drawNode lays it)
      const fc = sh.fills.find(f => f.pts.includes(c.pts[1]))?.c ?? [nd.x, nd.z], P = c.pts
      const nAt = k => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1; return [-tz / tl, tx / tl] }
      const km = P.length >> 1, nm = nAt(km), hand = (fc[0] - P[km][0]) * nm[0] + (fc[1] - P[km][1]) * nm[1] < 0 ? 1 : -1
      const w = Math.max(...[c.from, c.to].map(id => vergeWidth(N.segs[id]?.type)))
      if (w) under.push(band(P, k => { const n = nAt(k); return [n[0] * hand, n[1] * hand] }, w))
      const b = bad(P)
      over.push(line(P, `stroke="${b ? '#f0f' : 'red'}" stroke-width="${b ? 3 : 2}"`))
    }
    for (const g of sh?.gaps ?? []) over.push(line([g.a, g.b], 'stroke="#909" stroke-width="3" stroke-dasharray="3 3"'))
    over.push(circle(nd.x, nd.z, nid === pick ? 6 : 2.5, nid === pick ? 'fill="none" stroke="#e00" stroke-width="2"' : ''))
    labels.push(text(nd.x + .5, nd.z - .5, `${nid} ${label(nid)}`.trim()))
  }
  if (proj) return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${under.join('')}${over.join('')}${labels.join('')}</svg>`
  const grid = []
  for (let v = Math.ceil((C[0] - R) / 10) * 10; v <= C[0] + R; v += 10) grid.push(`<line x1="${X(v)}" y1="0" x2="${X(v)}" y2="${size}" stroke="#eee"/>`, text(v, C[1] + R - 1, v, 'fill="#999"'))
  for (let v = Math.ceil((C[1] - R) / 10) * 10; v <= C[1] + R; v += 10) grid.push(`<line x1="0" y1="${Z(v)}" x2="${size}" y2="${Z(v)}" stroke="#eee"/>`, text(C[0] - R + .3, v, v, 'fill="#999"'))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="#fff"/>${grid.join('')}${under.join('')}${over.join('')}${labels.join('')}</svg>`
}

// whether two polylines cross (not just touch at their ends)
function crosses(P, Q) {
  const s = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  for (let i = 1; i < P.length - 1; i++) for (let j = 1; j < Q.length - 1; j++) {
    const a = P[i - 1], b = P[i], c = Q[j - 1], d = Q[j]
    if (s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0) return true
  }
  return false
}
// every kerb corner on the map that is too tight (a radius under limit), has a sharp kink, or crosses another
// junction's: [{ nid, i (its index in the node's corners), c, r, kink, what }], worst first
export function tightCorners(N, shapes, limit = TIGHT) {
  const rows = [], all = Object.entries(shapes).flatMap(([nid, sh]) => (sh?.corners ?? []).map((c, i) => ({ nid, i, c })))
  for (const { nid, i, c } of all) {
    const { r, kink } = bends(c.pts)
    if (r < limit || kink > KINK) rows.push({ nid, i, c, r, kink, what: [r < limit ? `radie ${r.toFixed(2)}` : '', kink > KINK ? `knyck ${kink.toFixed(0)}°` : ''].filter(Boolean).join(', ') })
  }
  for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) {
    const A = all[a], B = all[b]
    if (A.nid === B.nid || Math.hypot(A.c.pts[0][0] - B.c.pts[0][0], A.c.pts[0][1] - B.c.pts[0][1]) > 40) continue
    if (crosses(A.c.pts, B.c.pts)) rows.push({ nid: A.nid, i: A.i, c: A.c, r: 0, kink: 180, what: `korsar ${B.nid}` })
  }
  return rows.sort((a, b) => a.r - b.r || b.kink - a.kink)
}
