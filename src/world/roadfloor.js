// The ground kept under the roads as they are drawn. The terrain (terrain.js) is a grid of points q apart (half a unit
// close by, up to 8 far off: lod.js), a flat triangle between them, so between its points it can rise through a road
// the ground under it was shaped for (roadland.js) wherever the land beside the road is higher: in a cutting, on a
// hillside, round a junction's corners. Here every road surface the road layer draws (roadmesh.js: the carriageway,
// its shoulders and verges, gravel, cobbles, a junction's and a roundabout's asphalt) is kept on a grid of unit cells,
// each with the lowest height of the surface over it, and a terrain point is lowered to UNDER under every cell within
// q of it (each way: the square its triangles lie in). A triangle's height is a mix of its corners', each under every
// surface the triangle reaches, so the ground as drawn lies under every road at every detail, whatever the land does.
// The same triangles also say how high the surface is as drawn at a point (top): what the player's wheels stand on
// (walk.js createSurface), a gravel road's humps and crown included. The small roads keep theirs in one too (lanemesh.js).
// No DOM, no three.js.

export const UNDER = .1           // how far the drawn ground lies at least under a road's surface
const T = 32                      // a tile's side in cells (unit cells), kept only where a road is
const UP = .3                     // a triangle counts if its normal is at least this much up or down (no walls)
const CELL = 4, SIDE = T / CELL      // a tile's triangles are kept in cells this wide, this many a side
const tileKey = (ti, tj) => (ti + 32768) * 65536 + (tj + 32768)

// The triangles of a geometry's positions (pos: x, y, z each; idx: three a triangle, or null for one after another), the
// matrix e (a column-major 4 x 4 one, as three.js keeps it) applied when given, onto the unit cells under them: put(i, j,
// y) for each cell the triangle lies over, y no higher than its lowest over the cell. Row by row of cells: the
// triangle's reach across the row, and in each cell its plane's lowest at the cell's corners or a corner of its own in
// it (the lowest of a flat piece is at a corner of it: one of the triangle's, or on the cell's edges), never under the
// triangle's own lowest.
const P = new Float64Array(9)
export function floorCells(pos, idx, e, put) {
  const n = idx ? idx.length : pos.length / 3
  for (let t = 0; t + 2 < n; t += 3) {
    for (let k = 0; k < 3; k++) {
      const v = (idx ? idx[t + k] : t + k) * 3, x = pos[v], y = pos[v + 1], z = pos[v + 2]
      if (e) { P[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] }
      else { P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z }
    }
    const ux = P[3] - P[0], uy = P[4] - P[1], uz = P[5] - P[2], vx = P[6] - P[0], vy = P[7] - P[1], vz = P[8] - P[2]
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz)
    if (!nl || Math.abs(ny) < UP * nl) continue
    // (the plane: y = y0 + gx (x - x0) + gz (z - z0))
    const gx = -nx / ny, gz = -nz / ny, X0 = P[0], Y0 = P[1], Z0 = P[2]
    const lo = Math.min(P[1], P[4], P[7])
    const z0 = Math.min(P[2], P[5], P[8]), z1 = Math.max(P[2], P[5], P[8])
    for (let j = Math.floor(z0), je = Math.floor(z1); j <= je; j++) {
      const za = j < z0 ? z0 : j, zb = j + 1 > z1 ? z1 : j + 1
      let xa = Infinity, xb = -Infinity
      for (let k = 0; k < 3; k++) {
        const px = P[k * 3], pz = P[k * 3 + 2], qx = P[(k + 1) % 3 * 3], qz = P[(k + 1) % 3 * 3 + 2]
        if (pz >= za && pz <= zb) { if (px < xa) xa = px; if (px > xb) xb = px }
        if (pz !== qz) for (let m = 0; m < 2; m++) {
          const zz = m ? zb : za, f = (zz - pz) / (qz - pz)
          if (f < 0 || f > 1) continue
          const xx = px + (qx - px) * f
          if (xx < xa) xa = xx; if (xx > xb) xb = xx
        }
      }
      if (xa > xb) continue
      for (let i = Math.floor(xa), ie = Math.floor(xb); i <= ie; i++) {
        // (the plane's lowest at the cell's corners, its own corners in the cell)
        const c00 = Y0 + gx * (i - X0) + gz * (j - Z0)
        let y = Math.min(c00, c00 + gx, c00 + gz, c00 + gx + gz)
        for (let k = 0; k < 3; k++) {
          const px = P[k * 3], pz = P[k * 3 + 2]
          if (px >= i && px <= i + 1 && pz >= j && pz <= j + 1 && P[k * 3 + 1] < y) y = P[k * 3 + 1]
        }
        put(i, j, y < lo ? lo : y)
      }
    }
  }
}

// The floor: set(id, parts) lays a drawn piece's surfaces ([{ pos, idx, e }], as floorCells takes them; again for the same
// id replaces them; kept by reference, to lay again when a piece beside it goes), remove(id) takes them away, at(x, z,
// r): the lowest a terrain point there may lie with its triangles reaching r out each way (Infinity where no road is
// near). A piece is laid on its cells only once a point near it is asked for: the terrain asks round the camera first.
export function createRoadFloor() {
  // (tiles: T x T cells' lowest heights; pieces: each one's parts, the tiles its box reaches and whether it is laid;
  // users: a tile's pieces; owed: how many of a tile's pieces are not laid yet)
  const tiles = new Map(), pieces = new Map(), users = new Map(), owed = new Map()
  // (tris: a tile's triangles by cell, for top(); made the first time it is asked about, gone when a piece on it changes)
  const tris = new Map()
  let cur = null, curKey = -1, only = null
  const put = (i, j, y) => {
    const ti = Math.floor(i / T), tj = Math.floor(j / T), k = tileKey(ti, tj)
    if (k !== curKey) {
      if (only && !only.has(k)) return
      curKey = k; cur = tiles.get(k)
      if (!cur) { cur = new Float32Array(T * T).fill(Infinity); tiles.set(k, cur) }
    }
    const c = (j - tj * T) * T + (i - ti * T)
    if (y < cur[c]) cur[c] = y
  }
  const lay = (p, within = null) => {
    only = within; curKey = -1
    for (const { pos, idx, e } of p.parts) floorCells(pos, idx, e, put)
    only = null; curKey = -1
    if (within) return
    p.laid = true
    for (const k of p.tiles) { const n = owed.get(k) - 1; if (n) owed.set(k, n); else owed.delete(k) }
  }
  // (a tile's pieces laid that are not yet)
  const settle = k => { for (const p of users.get(k)) if (!p.laid) lay(p) }
  function remove(id) {
    const p = pieces.get(id)
    if (!p) return
    pieces.delete(id)
    // (the tiles it touched made again from the pieces still on them that are laid)
    const again = new Set()
    for (const k of p.tiles) {
      tiles.delete(k); tris.delete(k)
      if (!p.laid) { const n = owed.get(k) - 1; if (n) owed.set(k, n); else owed.delete(k) }
      const u = users.get(k)
      u.delete(p)
      if (u.size) { for (const q of u) if (q.laid) again.add(q) } else users.delete(k)
    }
    for (const q of again) lay(q, p.tiles)
  }
  function set(id, parts) {
    remove(id)
    // (the tiles its box reaches)
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
    for (const { pos, e } of parts) for (let v = 0; v < pos.length; v += 3) {
      let x = pos[v], z = pos[v + 2]
      if (e) { const y = pos[v + 1]; x = e[0] * pos[v] + e[4] * y + e[8] * pos[v + 2] + e[12]; z = e[2] * pos[v] + e[6] * y + e[10] * pos[v + 2] + e[14] }
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z
    }
    if (x0 > x1) return
    const p = { parts, tiles: new Set(), laid: false }
    for (let tj = Math.floor(Math.floor(z0) / T); tj <= Math.floor(Math.floor(z1) / T); tj++)
      for (let ti = Math.floor(Math.floor(x0) / T); ti <= Math.floor(Math.floor(x1) / T); ti++) {
        const k = tileKey(ti, tj)
        p.tiles.add(k); tris.delete(k)
        let u = users.get(k)
        if (!u) users.set(k, u = new Set())
        u.add(p)
        owed.set(k, (owed.get(k) ?? 0) + 1)
      }
    pieces.set(id, p)
  }
  function at(x, z, r = 0) {
    let best = Infinity
    const i0 = Math.floor(x - r), i1 = Math.floor(x + r), j0 = Math.floor(z - r), j1 = Math.floor(z + r)
    for (let tj = Math.floor(j0 / T), tj1 = Math.floor(j1 / T); tj <= tj1; tj++) for (let ti = Math.floor(i0 / T), ti1 = Math.floor(i1 / T); ti <= ti1; ti++) {
      const k = tileKey(ti, tj)
      if (owed.has(k)) settle(k)
      const t = tiles.get(k)
      if (!t) continue
      const a = Math.max(i0, ti * T) - ti * T, b = Math.min(i1, ti * T + T - 1) - ti * T
      const c0 = Math.max(j0, tj * T) - tj * T, c1 = Math.min(j1, tj * T + T - 1) - tj * T
      for (let j = c0; j <= c1; j++) for (let i = a, o = j * T; i <= b; i++) if (t[o + i] < best) best = t[o + i]
    }
    return best - UNDER
  }
  // a tile's triangles, each in the cells its box touches: its corner c, the two weights' slopes from there, the heights
  function gather(k, ti, tj) {
    const cells = Array.from({ length: SIDE * SIDE }, () => null), X = ti * T, Z = tj * T
    for (const p of users.get(k)) for (const { pos, idx, e } of p.parts) {
      const n = idx ? idx.length : pos.length / 3
      for (let t = 0; t + 2 < n; t += 3) {
        for (let m = 0; m < 3; m++) {
          const v = (idx ? idx[t + m] : t + m) * 3, x = pos[v], y = pos[v + 1], z = pos[v + 2]
          if (e) { P[m * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[m * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[m * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] }
          else { P[m * 3] = x; P[m * 3 + 1] = y; P[m * 3 + 2] = z }
        }
        const i0 = Math.max(0, Math.floor((Math.min(P[0], P[3], P[6]) - X) / CELL)), i1 = Math.min(SIDE - 1, Math.floor((Math.max(P[0], P[3], P[6]) - X) / CELL))
        const j0 = Math.max(0, Math.floor((Math.min(P[2], P[5], P[8]) - Z) / CELL)), j1 = Math.min(SIDE - 1, Math.floor((Math.max(P[2], P[5], P[8]) - Z) / CELL))
        if (i0 > i1 || j0 > j1) continue
        // (a wall's triangles have next to no area seen from above)
        const ux = P[3] - P[0], uy = P[4] - P[1], uz = P[5] - P[2], vx = P[6] - P[0], vy = P[7] - P[1], vz = P[8] - P[2]
        const ny = uz * vx - ux * vz
        if (!ny || Math.abs(ny) < UP * Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx)) continue
        const t3 = { x: P[0], y: P[1], z: P[2], ux: -vz / ny, uz: vx / ny, vx: uz / ny, vz: -ux / ny, a: uy, b: vy }
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (cells[j * SIDE + i] ??= []).push(t3)
      }
    }
    tris.set(k, cells)
    return cells
  }
  // the highest surface drawn at (x, z) that is no higher than max, or -Infinity where there is none
  function top(x, z, max = Infinity) {
    const ti = Math.floor(x / T), tj = Math.floor(z / T), k = tileKey(ti, tj)
    if (!users.has(k)) return -Infinity
    const list = (tris.get(k) ?? gather(k, ti, tj))[Math.floor((z - tj * T) / CELL) * SIDE + Math.floor((x - ti * T) / CELL)]
    let best = -Infinity
    if (list) for (let i = 0; i < list.length; i++) {
      const t = list[i], px = x - t.x, pz = z - t.z, u = px * t.ux + pz * t.uz, v = px * t.vx + pz * t.vz
      if (u < -1e-5 || v < -1e-5 || u + v > 1 + 1e-5) continue
      const y = t.y + u * t.a + v * t.b
      if (y <= max && y > best) best = y
    }
    return best
  }
  return { set, remove, at, top, has: id => pieces.has(id), get size() { return pieces.size }, get tiles() { return tiles.size } }
}
