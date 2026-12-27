// Snow on the roads in winter, lane by lane (winter.js roadSnowify draws it on the paved roads' materials): it builds
// up while it snows, and a plough (vehicles.js, the dump trucks with their winter gear) clears the lane it drives in,
// the lane's width, along the stretch it drove; the other lane waits for the way back, or another truck.
// Each segment of road (roadmesh.js, as it draws it: addSeg) has a row of cells along it, CL units long, one row for
// each lane (left and right of its middle, as it runs); each junction and roundabout (addNode) one cell of its own.
// The road meshes carry their cell (the vertex attribute `snowCell`: the cell along, as a float, base + .5 + s / CL,
// and where across the road, 0..1; on a junction its cell + 1 and 2; between two cells' middles the depth is blended) and the shader looks up the depth in a texture of the cells (W texels wide, each lane
// on a row of its own: texel(index, lane)).
// Each cell keeps the level the snow stood at when it was last ploughed (base); the snow on it is how far the level has
// risen since (depth, 0..1: 1 fully white). So nothing has to be stepped cell by cell as it snows: only `level` rises
// (grow). winter.js sends the depths as bytes (encode), with the level they were taken at, and the shader adds the
// rise since: the texture is sent again only when a plough has cleared something, and now and then to take in the rise.
// No DOM or three.js here.
export const CL = 2, W = 512, ROWS = 512
// how many cells there is room for (each with two lanes): W * ROWS / 2
export const CAP = W * ROWS / 2
// how fast the level rises: a little all winter (drift), more in a shower (fall: 1 at its heaviest), per second. A
// ploughed lane shows white again after about 15 s of the heaviest shower and is under after about 2 min; between
// showers it starts to show after about 2 min
export const DRIFT = 1 / 3000, SHOWER = 1 / 240
// what a plough leaves behind (a thin layer)
export const LEFT = .12
// at the start of winter the roads lie under this much
export const START = .85
// the level is brought back down by RENORM once it passes it, so the floats keep their precision
const RENORM = 6
// the spatial hash's squares (units)
const HASH = 16
// how far from a plough's height a road's surface may be and still be its own (a bridge's deck is further over it)
export const Y_NEAR = 2.5

// where cell i of lane l lies in the texture (as the shader finds it)
export const texel = (i, l) => (2 * Math.floor(i / W) + l) * W + i % W

// The cells: one set for the board (the road layer registers its segments and junctions as it draws them; a redrawn
// one gets new cells)
const cellsOf = S => Math.ceil(S[S.length - 1].s / CL) + 2
export function laneCells() {
  let used = 0
  // (cells given back, [first, how many]: taken again before new ones)
  let spare = []
  const take = n => {
    const i = spare.findIndex(f => f[1] >= n)
    if (i >= 0) { const f = spare[i], at = f[0]; f[0] += n; f[1] -= n; if (!f[1]) spare.splice(i, 1); return at }
    if (used + n > CAP) return null
    used += n
    return used - n
  }
  const give = (at, n) => {
    spare.push([at, n]); spare.sort((a, b) => a[0] - b[0])
    spare = spare.reduce((out, f) => { const l = out.at(-1); if (l && l[0] + l[1] === f[0]) l[1] += f[1]; else out.push(f); return out }, [])
  }
  // (a road drawn again, or gone: its old cells given back, and no plough finds its old line)
  const forget = (map, id) => {
    const e = map.get(id)
    if (!e) return
    map.delete(id); give(e.base, e.n)
    for (const k of e.keys) { const a = hash.get(k), left = a.filter(h => h.e !== e && h.node !== e); if (left.length) hash.set(k, left); else hash.delete(k) }
  }
  const segs = new Map(), nodes = new Map(), hash = new Map()
  const put = (x, z, e) => { const k = Math.floor(x / HASH) + ',' + Math.floor(z / HASH); let a = hash.get(k); if (!a) hash.set(k, a = []); if (!a.includes(e)) a.push(e); (e.e ?? e.node).keys.add(k) }
  const near = (x, z) => {
    const out = [], i = Math.floor(x / HASH), j = Math.floor(z / HASH)
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const a = hash.get((i + di) + ',' + (j + dj)); if (a) out.push(...a) }
    return out
  }
  const C = {
    get used() { return used },
    // a segment's samples S ([{ x, z, s, rx, rz }]: rx, rz the way to its right) and half width: its first cell
    addSeg(sid, S, half) {
      const n = cellsOf(S)
      forget(segs, sid)
      const base = take(n)
      if (base == null) return null
      const e = { sid, base, n, keys: new Set(), half, S: S.map(p => ({ x: p.x, y: p.y, z: p.z, s: p.s, rx: p.rx, rz: p.rz })) }
      segs.set(sid, e)
      // (each piece in the squares along it)
      for (let k = 0; k < e.S.length - 1; k++) {
        const a = e.S[k], b = e.S[k + 1], m = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (HASH / 2)))
        const h = { e, k }
        for (let t = 0; t <= m; t++) put(a.x + (b.x - a.x) * t / m, a.z + (b.z - a.z) * t / m, h)
      }
      return e.base
    },
    // a junction or roundabout at x, z, r across (y: its surface's height, if known): its cell
    addNode(nid, x, z, r, y) {
      forget(nodes, nid)
      const base = take(1)
      if (base == null) return null
      const e = { nid, base, n: 1, keys: new Set(), x, z, r, y }, h = { node: e }
      nodes.set(nid, e)
      for (let dx = -r; dx <= r + HASH / 2; dx += HASH / 2) for (let dz = -r; dz <= r + HASH / 2; dz += HASH / 2) put(x + Math.min(dx, r), z + Math.min(dz, r), h)
      return e.base
    },
    dropSeg(sid) { forget(segs, sid) },
    dropNode(nid) { forget(nodes, nid) },
    // cells for roads no plough drives on (Lovisa's, the E18's between the boards: their coordinates and their ids are
    // others' here too), which at() never finds: { addSeg, addNode, dropSeg, dropNode, free() } (free: all of them given back)
    apart() {
      const own = new Map()
      const drop = id => { const e = own.get(id); if (e) { own.delete(id); give(...e) } }
      const put = (id, n) => { drop(id); const at = take(n); if (at != null) own.set(id, [at, n]); return at }
      return {
        addSeg: (sid, S) => put('s' + sid, cellsOf(S)), addNode: nid => put('n' + nid, 1),
        dropSeg: sid => drop('s' + sid), dropNode: nid => drop('n' + nid),
        free() { for (const id of own.keys()) drop(id) },
      }
    },
    seg: sid => segs.get(sid),
    node: nid => nodes.get(nid),
    // what is at world x, z: { cell, lane } on a segment's lane (cell: along, a float), { cell, node: true } on a
    // junction, or null. (A junction first: the segments' ends run into it)
    at(x, z) { const f = C.both(x, z); return f.node ?? f.seg },
    // both what at() picks from: the junction x, z is in (node) and the nearest segment's lane (seg), either null. A
    // plough clears both: a road runs on into a junction's reach, and past a T junction's on the main road.
    // y: the height there (a plough's), so a road on a bridge over it, or under it, is not taken for its own (within
    // Y_NEAR of it; with no y, any)
    both(x, z, y = null) {
      let node = null, seg = null, bd = Infinity
      for (const h of near(x, z)) {
        if (h.node) {
          if (!node && Math.hypot(x - h.node.x, z - h.node.z) <= h.node.r && (y == null || h.node.y == null || Math.abs(h.node.y - y) < Y_NEAR)) node = { cell: h.node.base, node: true }
          continue
        }
        const { e, k } = h, a = e.S[k], b = e.S[k + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1
        const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2)), px = a.x + dx * u, pz = a.z + dz * u
        const d = Math.hypot(x - px, z - pz)
        if (d > e.half + .5 || d >= bd) continue
        if (y != null && a.y != null && Math.abs(a.y + (b.y - a.y) * u - y) > Y_NEAR) continue
        const s = a.s + (b.s - a.s) * u, rx = a.rx + (b.rx - a.rx) * u, rz = a.rz + (b.rz - a.rz) * u
        bd = d; seg = { cell: e.base + .5 + s / CL, lane: (x - px) * rx + (z - pz) * rz > 0 ? 1 : 0 }
      }
      return { node, seg }
    },
  }
  return C
}

// the board's cells (roadmesh.js fills them as it draws; the field below reads them)
export const CELLS = laneCells()

export function roadSnowField(cells = CELLS) {
  const base = new Float32Array(W * ROWS)
  const F = {
    cells, base, level: START, encLevel: START, w: W, h: ROWS,
    // the texture's rows changed since the last take(): [lo, hi] or null
    dirty: null,
    // start the winter over: the roads under START everywhere
    reset() { base.fill(0); F.level = START; F.dirty = [0, ROWS - 1] },
    // the snow rising: dt seconds at fall (0..1)
    grow(dt, fall) {
      F.level += dt * (DRIFT + SHOWER * fall)
      if (F.level > RENORM) {
        // (every cell keeps its depth, at most 1: the level and the bases come down together)
        const d = RENORM / 2, lo = F.level - 1
        for (let i = 0; i < base.length; i++) base[i] = Math.max(base[i], lo) - d
        F.level -= d; F.encLevel -= d; F.dirty = [0, ROWS - 1]
      }
    },
    depthOf(t) { return Math.min(1, Math.max(0, F.level - base[t])) },
    // the depth at world x, z (0..1; off the roads 0): the cell there, as the shader shows it in the cell's middle
    // (y: on the road at that height, where one crosses over another)
    depthAt(x, z, y = null) {
      const f = cells.both(x, z, y), c = f.node ?? f.seg
      if (!c) return 0
      return F.depthOf(c.node ? texel(c.cell, 0) : texel(Math.max(0, Math.round(c.cell - .5)), c.lane))
    },
    // clear the texel t down to LEFT
    clear(t) {
      const to = F.level - LEFT
      if (base[t] >= to) return false
      base[t] = to
      const row = Math.floor(t / W)
      F.dirty = F.dirty ? [Math.min(F.dirty[0], row), Math.max(F.dirty[1], row)] : [row, row]
      return true
    },
    // a plough along its lane from a to b (the lane's middle there, world x and z): every cell of that lane it passed
    // over, and the junctions it went through, down to LEFT (the lane its whole width)
    // (ay, by: the heights there, so it clears its own road, not one on a bridge over it)
    ploughLane(ax, az, bx, bz, ay = null, by = ay) {
      const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / (CL / 2)))
      let hit = false
      for (let k = 0; k <= n; k++) {
        const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, { node, seg: c } = cells.both(x, z, ay == null ? null : ay + (by - ay) * k / n)
        if (node) hit = F.clear(texel(node.cell, 0)) || hit
        if (!c) continue
        // (cell i's depth stands at s = (i - base) CL along: the two either side of where the blade is)
        const i = Math.floor(c.cell - .5)
        for (const j of [i, i + 1]) if (j >= 0) hit = F.clear(texel(j, c.lane)) || hit
      }
      return hit
    },
    // the depths of texture rows lo..hi as bytes (0..255) into out, taken at encLevel: every row, at the level now
    encode(out, lo = 0, hi = ROWS - 1) {
      if (lo === 0 && hi === ROWS - 1) F.encLevel = F.level
      const at = F.encLevel
      for (let i = lo * W; i < (hi + 1) * W; i++) { const d = at - base[i]; out[i] = d <= 0 ? 0 : d >= 1 ? 255 : Math.round(d * 255) }
    },
    // the changed rows, cleared: [lo, hi] or null
    take() { const d = F.dirty; F.dirty = null; return d },
  }
  return F
}
