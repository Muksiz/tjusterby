// The realistic-scale map's roads as shapes (issue #89): a tile's road segments, with the neighbours' that meet
// them, become a small road network (the same nodes and segments as src/world/roadgraph.js), and roadgeom.js shapes
// its junctions; what comes out is plain arrays of triangles for the asphalt, the painted lines and the embankments.
// No DOM, no three.js.
import { tileOf } from './frame.js'
import { FLAG } from './tilefmt.js'
import { nodeShape, segShape, nodeTriangles } from '../world/roadgeom.js'

// how each class of road is built: its width in metres (a carriageway's, for a motorway), its surface and its lines
export const ROAD_SPEC = {
  motorway: { w: 11, surf: 'dark', edge: true, lane: true },
  trunk: { w: 9, surf: 'dark', edge: true, mid: true },
  primary: { w: 8, surf: 'dark', edge: true, mid: true },
  secondary: { w: 7.5, surf: 'asphalt', edge: true, mid: true },
  tertiary: { w: 6.5, surf: 'asphalt', mid: true },
  unclassified: { w: 5.5, surf: 'asphalt' },
  residential: { w: 5.5, surf: 'asphalt' },
  living_street: { w: 4.5, surf: 'asphalt' },
  pedestrian: { w: 5, surf: 'paved' },
  service: { w: 3.6, surf: 'light' },
  track: { w: 3, surf: 'gravel' },
}
// surfaces' colours [r, g, b] 0…1 (linear-ish greys; the material multiplies them in)
export const SURFACE = {
  dark: [.30, .31, .33], asphalt: [.36, .37, .38], light: [.44, .44, .44], paved: [.56, .53, .48], gravel: [.60, .54, .43], cobble: [.50, .47, .43],
  line: [.93, .93, .90], bank: [.42, .50, .30], deck: [.62, .62, .60],
}

// a road's width and surface from its class, flags and lanes
export function specOf(r) {
  const S = ROAD_SPEC[r.cls] || ROAD_SPEC.service, link = r.flags & FLAG.link
  let w = link ? Math.min(S.w, 6.5) : S.w
  if (r.flags & FLAG.driveway) w = 2.8
  if (r.flags & FLAG.aisle) w = 5
  // (lanes as mapped: 3.4 m each and a metre of shoulder, 3 on a motorway)
  if (r.lanes > 0 && !(r.flags & (FLAG.driveway | FLAG.aisle))) w = Math.max(link ? 4.5 : Math.min(w, 5.5), r.lanes * 3.4 + (r.cls === 'motorway' && !link ? 3 : 1))
  const surf = r.flags & FLAG.cobble ? 'cobble' : r.flags & FLAG.unpaved ? 'gravel' : S.surf
  const oneway = !!(r.flags & FLAG.oneway), paved = surf !== 'gravel' && surf !== 'cobble'
  return {
    w, surf, oneway,
    edge: !!S.edge && paved, mid: !!S.mid && paved && !oneway && !link,
    // a motorway's lane line: one fewer than its lanes (two lanes if not mapped)
    lanes: S.lane && !link ? Math.max(1, r.lanes || 2) : 0,
  }
}

// The network round a tile: its own segments and every neighbour's segment that shares a node with one of them.
// tile: the decoded tile; around: the decoded tiles beside it (any order, nulls allowed).
export function tileNet(tile, around = []) {
  const N = { nodes: {}, segs: {}, at: new Map(), own: [] }
  const mine = new Set()
  for (const r of tile.roads) { mine.add(r.a); mine.add(r.b) }
  const add = (r, id, own) => {
    if (r.flags & FLAG.tunnel || r.pts.length < 2) return
    const sp = specOf(r), a = 'n' + r.a, b = 'n' + r.b
    const seg = N.segs[id] = { id, type: 'vag', a, b, pts: r.pts, w: sp.w, spec: sp, road: r, own }
    for (const [n, p] of [[a, r.pts[0]], [b, r.pts[r.pts.length - 1]]]) {
      if (!N.nodes[n]) { N.nodes[n] = { id: n, x: p[0], z: p[1], y: p[2], kind: 'plain' }; N.at.set(n, []) }
      N.at.get(n).push(seg)
    }
    if (own) N.own.push(seg)
  }
  tile.roads.forEach((r, i) => add(r, `s${tile.ix}_${tile.iz}_${i}`, true))
  for (const t of around) if (t && t !== tile) t.roads.forEach((r, i) => { if (mine.has(r.a) || mine.has(r.b)) add(r, `s${t.ix}_${t.iz}_${i}`, false) })
  return N
}

// A growing list of triangles: positions [x, y, z] and a colour for each point.
function soup() {
  const pos = [], col = [], idx = []
  const pt = (x, y, z, c) => { pos.push(x, y, z); col.push(c[0], c[1], c[2]); return pos.length / 3 - 1 }
  return {
    pos, col, idx, pt,
    tri(a, b, c) { idx.push(a, b, c) },
    // a strip between two rows of points: left[i], right[i] as [x, y, z]
    strip(L, R, c) {
      let pl = -1, pr = -1
      for (let i = 0; i < L.length; i++) {
        const l = pt(L[i][0], L[i][1], L[i][2], c), r = pt(R[i][0], R[i][1], R[i][2], c)
        if (i) idx.push(pl, l, pr, pr, l, r)
        pl = l; pr = r
      }
    },
  }
}

const LINE_W = .14, LINE_UP = .03, EDGE_IN = .28, DASH = 3, GAP = 9
// a line along a segment's samples at `off` from its middle, from s = a to b
function line(out, S, off, a, b) {
  const L = [], R = []
  const put = q => {
    L.push([q.x + q.rx * (off - LINE_W / 2), q.y + LINE_UP, q.z + q.rz * (off - LINE_W / 2)])
    R.push([q.x + q.rx * (off + LINE_W / 2), q.y + LINE_UP, q.z + q.rz * (off + LINE_W / 2)])
  }
  const at = s => {
    let i = 0
    while (i < S.length - 2 && S[i + 1].s < s) i++
    const p = S[i], o = S[i + 1], t = o.s > p.s ? Math.max(0, Math.min(1, (s - p.s) / (o.s - p.s))) : 0
    return { x: p.x + (o.x - p.x) * t, y: p.y + (o.y - p.y) * t, z: p.z + (o.z - p.z) * t, rx: p.rx + (o.rx - p.rx) * t, rz: p.rz + (o.rz - p.rz) * t }
  }
  put(at(a))
  for (const p of S) if (p.s > a + .05 && p.s < b - .05) put(p)
  put(at(b))
  out.strip(L, R, SURFACE.line)
}

// A tile's roads as triangles. groundAt(x, z): the ground as drawn (for the embankments' feet; optional).
// Returns { surface, marks, banks: { pos, col, idx } (arrays), N, shapes }.
export function tileRoads(tile, around, groundAt = null) {
  const N = tileNet(tile, around), shapes = {}
  for (const seg of N.own) for (const nid of [seg.a, seg.b]) if (!shapes[nid]) shapes[nid] = nodeShape(N, nid)
  const surface = soup(), marks = soup(), banks = soup()
  const [tx, tz] = [tile.ix, tile.iz]
  for (const seg of N.own) {
    const { S, len } = segShape(N, seg.id, shapes), sp = seg.spec, c = SURFACE[sp.surf], h = seg.w / 2
    if (S.length < 2) continue
    surface.strip(S.map(p => p.row[0]), S.map(p => p.row[1]), c)
    if (sp.edge && len > 4) { line(marks, S, -(h - EDGE_IN), 0, len); line(marks, S, h - EDGE_IN, 0, len) }
    if (sp.mid && len > DASH) for (let s = GAP / 2; s + DASH <= len; s += DASH + GAP) line(marks, S, 0, s, s + DASH)
    if (sp.lanes > 1 && len > DASH) for (let k = 1; k < sp.lanes; k++) {
      const off = -h + 1.5 + (seg.w - 3) * k / sp.lanes
      for (let s = GAP / 2; s + DASH <= len; s += DASH + GAP) line(marks, S, off, s, s + DASH)
    }
    // where the road stands over the ground: a bridge's deck has sides, anything else an embankment down to the ground
    if (groundAt) {
      const bridge = seg.road.flags & FLAG.bridge
      for (const side of [0, 1]) {
        const top = [], bot = [], sg = side ? 1 : -1
        const flush = () => { if (top.length > 1) (side ? banks.strip(top, bot, bridge ? SURFACE.deck : SURFACE.bank) : banks.strip(bot, top, bridge ? SURFACE.deck : SURFACE.bank)); top.length = bot.length = 0 }
        for (const p of S) {
          const e = p.row[side], g = groundAt(e[0], e[2]), up = e[1] - g
          if (bridge) { top.push(e); bot.push([e[0], e[1] - 1.1, e[2]]); continue }
          if (up < .45) { flush(); continue }
          const out = up * 1.6, x = e[0] + p.rx * sg * out, z = e[2] + p.rz * sg * out
          top.push(e); bot.push([x, Math.min(groundAt(x, z), e[1]) - .15, z])
        }
        flush()
      }
    }
  }
  // the junctions' own asphalt: the nodes that lie in this tile
  for (const [nid, sh] of Object.entries(shapes)) {
    const nd = N.nodes[nid], [ix, iz] = tileOf(nd.x, nd.z)
    if (ix !== tx || iz !== tz || !sh.fills?.length) continue
    // (the widest road's surface)
    const widest = N.at.get(nid).reduce((a, b) => b.w > a.w ? b : a), c = SURFACE[widest.spec.surf]
    for (const [a, b, d] of nodeTriangles(sh)) surface.tri(surface.pt(a[0], a[2], a[1], c), surface.pt(b[0], b[2], b[1], c), surface.pt(d[0], d[2], d[1], c))
  }
  return { surface, marks, banks, N, shapes }
}
