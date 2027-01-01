// The small roads (public/map/main/lanes.json, written by scripts/worldmap/settle.js): the streets between Borgå's
// houses, the lanes and dirt tracks out to the houses in the country and their driveways. They are only looks: no car
// drives on them (the traffic's network is roads.json). Here: their kinds, a lookup of how far a point is from the
// nearest one, and their geometry. No DOM, no three.js: lanemesh.js draws them.

// each kind: its width (units) and which strip of the texture it takes (lanetex.js: 0 asphalt, 1 gravel, 2 cobbles).
// The file holds a kind by its place in this list
export const KINDS = [
  { name: 'gata', w: 3.4, tex: 0 }, // a street in town
  { name: 'kullersten', w: 3, tex: 2 }, // Old Porvoo's lanes
  { name: 'asfalt', w: 2.4, tex: 0 }, // a small road in the country
  { name: 'grus', w: 2.2, tex: 1 }, // a dirt road
  { name: 'infart', w: 1.5, tex: 1 }, // a dirt driveway
  { name: 'uppfart', w: 1.5, tex: 0 }, // a paved driveway
  { name: 'grand', w: 2.15, tex: 2 }, // narrow cobbled alley
  { name: 'smalgrand', w: 1.4, tex: 2 }, // the narrowest, between the houses in Old Borgå
  { name: 'bredgrus', w: 6, tex: 1 }, // a wide dirt drive for trucks
]
export const KIND = Object.fromEntries(KINDS.map((k, i) => [k.name, i]))
export const STRIPS = 3

// the file's lanes [[kind, [x, z, x, z, …]]] as [{ kind, w, pts: [[x, z]] }]
export const laneList = file => (file ?? []).map(([kind, f]) => {
  const pts = []
  for (let i = 0; i < f.length; i += 2) pts.push([f[i], f[i + 1]])
  return { kind, w: KINDS[kind].w, pts }
})

// a lookup: dist(x, z), how far (x, z) is from the nearest lane's edge (negative on it), or `far` when none is within
// REACH of it
const CELL = 8, REACH = 6
export function laneIndex(lanes, far = 99) {
  const cells = new Map(), key = (i, j) => i * 100003 + j
  for (const l of lanes) for (let k = 1; k < l.pts.length; k++) {
    const [ax, az] = l.pts[k - 1], [bx, bz] = l.pts[k], half = l.w / 2, m = half + REACH
    const seg = [ax, az, bx - ax, bz - az, half]
    for (let i = Math.floor((Math.min(ax, bx) - m) / CELL); i <= Math.floor((Math.max(ax, bx) + m) / CELL); i++) for (let j = Math.floor((Math.min(az, bz) - m) / CELL); j <= Math.floor((Math.max(az, bz) + m) / CELL); j++) {
      const c = cells.get(key(i, j))
      if (c) c.push(seg); else cells.set(key(i, j), [seg])
    }
  }
  return {
    dist(x, z) {
      const c = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))
      if (!c) return far
      let best = far
      for (let n = 0; n < c.length; n++) {
        const s = c[n], dx = s[2], dz = s[3], l2 = dx * dx + dz * dz
        const t = l2 ? Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)) : 0
        const d = Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) - s[4]
        if (d < best) best = d
      }
      return best < REACH ? best : far
    },
  }
}

// ---------- geometry ----------
export const SQUARE = 512 // the meshes' squares, units
const STEP = 1.2 // between a ribbon's cross-sections
const TUCK = .5
export const TILE = 12 // the texture's length along a lane
export const LIFT = .09

// which square each lane's pieces lie in: Map "i,j" -> [{ kind, pts }] (a lane cut where it leaves a square, the two
// halves sharing the point)
export function squaresOf(lanes, size = SQUARE) {
  const out = new Map()
  const at = (x, z) => Math.floor(x / size) + ',' + Math.floor(z / size)
  // (ends: whether each end is the lane's own, not a cut)
  const add = (k, kind, pts, ends) => { if (pts.length < 2) return; if (!out.has(k)) out.set(k, []); out.get(k).push({ kind, pts, ends }) }
  for (const { kind, pts } of lanes) {
    let run = [pts[0]], cur = null, first = true
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], k = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
      if (cur != null && k !== cur) { add(cur, kind, run, [first, false]); run = [a]; first = false }
      cur = k
      run.push(b)
    }
    if (cur != null) add(cur, kind, run, [first, true])
  }
  return out
}

// cross-sections every STEP or less along a line: [{ x, z, tx, tz, s }] (the line's own points kept)
function sections(pts) {
  const out = []
  let s = 0
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az)
    if (l < 1e-4) continue
    const tx = (bx - ax) / l, tz = (bz - az) / l, n = Math.ceil(l / STEP)
    // (at a corner the cross-section halves it)
    if (out.length) { const p = out[out.length - 1], mx = p.tx + tx, mz = p.tz + tz, m = Math.hypot(mx, mz) || 1; p.tx = mx / m; p.tz = mz / m }
    else out.push({ x: ax, z: az, tx, tz, s: 0 })
    for (let k = 1; k <= n; k++) out.push({ x: ax + tx * l * k / n, z: az + tz * l * k / n, tx, tz, s: s + l * k / n })
    s += l
  }
  return out
}

// The ribbons of one square's lanes over the ground height(x, z): { pos, uv, idx, lift } (idx: every quad, two
// triangles each; lift: how far over the ground each vertex lies, to lay it again; runs: each ribbon's { base, n, s }: its
// first vertex, how many across, and how far along it each cross-section lies. All normals are up: the ribbons lie
// on gentle ground and are lit as flat. tip: 0 at a dirt or asphalt lane's own end to 1 from TIP_FADE in, where it fades
// out. on(x, z), when given: whether a road is there; the lane widens towards one it meets, by FLARE_W either side over
// the last FLARE, so its mouth has no square corners)
export const FLARE = 3.5, FLARE_W = 1, TIP_FADE = 1.4
export function ribbons(list, height, on = null) {
  const pos = [], uv = [], idx = [], lifts = [], runs = [], tip = [], wide = []
  for (const { kind, pts, ends = [false, false] } of list) {
    const { w, tex } = KINDS[kind], S = sections(pts)
    if (S.length < 2) continue
    // (the middle vertex keeps a wide lane from cutting through a crown in the ground; a driveway needs none)
    const across = w > 2 ? [-.5, 0, .5] : [-.5, .5], n = across.length, base = pos.length / 3
    // (the wider lane lies a hair over the narrower, so where two cross they don't flicker)
    const lift = LIFT + w * .006
    const widen = on ? flares(S, on) : null, len = S[S.length - 1].s
    S.forEach((c, i) => { for (const o of across) {
      const ww = w + (widen ? widen[i] * 2 * w / 2.2 : 0), x = c.x - c.tz * o * ww, z = c.z + c.tx * o * ww
      pos.push(x, height(x, z) + lift, z)
      uv.push((tex + .5 + o * .97) / STRIPS, c.s / TILE)
      lifts.push(lift)
      wide.push(ww)
      tip.push(tex === 2 ? 1 : Math.min(1, ends[0] ? c.s / TIP_FADE : 1, ends[1] ? (len - c.s) / TIP_FADE : 1))
    } })
    runs.push({ base, n, s: S.map(c => c.s) })
    for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n - 1; j++) {
      const a = base + i * n + j, b = a + n
      idx.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }
  return { pos: new Float32Array(pos), uv: new Float32Array(uv), idx: new Uint32Array(idx), lift: new Float32Array(lifts), tip: new Float32Array(tip), wide: new Float32Array(wide), runs }
}
// how much wider each side a lane is at each of its cross-sections, for the roads it runs onto
function flares(S, on) {
  // (not for a bridge's deck: it is no wider than the lane)
  const at = S.map(c => !!on(c.x, c.z) && !on.deck?.(c.x, c.z)), out = new Float32Array(S.length)
  for (let i = 1; i < S.length; i++) {
    if (at[i] === at[i - 1]) continue
    // (where between the two the road's edge is)
    const [a, b] = at[i] ? [S[i - 1], S[i]] : [S[i], S[i - 1]]
    let lo = 0, hi = 1
    for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (on(a.x + (b.x - a.x) * m, a.z + (b.z - a.z) * m)) hi = m; else lo = m }
    const edge = a.s + (b.s - a.s) * hi
    S.forEach((c, k) => { const d = Math.abs(c.s - edge); if (d < FLARE) { const u = at[k] ? 1 : 1 - d / FLARE; out[k] = Math.max(out[k], FLARE_W * u * u) } })
  }
  return out
}

// The quads of idx (ribbons) not on a road of the game's (under: a flag a vertex, set where one is), written into out:
// a quad is left out where all of it is on one. Returns how many indices were written
export function offRoads(idx, under, out) {
  let n = 0
  for (let k = 0; k < idx.length; k += 6) {
    if (under[idx[k]] && under[idx[k + 1]] && under[idx[k + 2]] && under[idx[k + 4]]) continue
    for (let m = 0; m < 6; m++) out[n++] = idx[k + m]
  }
  return n
}

// How near each vertex is, along its lane, to a road with asphalt it ends on (paved(x, z)): 0 at the road's edge, 1 from
// FEATHER on, where the lane is all its own surface (lanemesh.js blends the asphalt out over it). Written into out;
// after toEdge, which puts the ends at the edge (pos).
export const FEATHER = 4
export function feather({ runs }, under, paved, pos, out) {
  out.fill(1)
  // (one on the road itself, beside a side of the lane still off it where it meets the road at a slant, is all asphalt)
  for (let v = 0; v < under.length; v++) if (under[v] && paved(pos[v * 3], pos[v * 3 + 2])) out[v] = 0
  for (const { base, n, s } of runs) for (let j = 0; j < n; j++) for (let i = 1; i < s.length; i++) {
    const a = base + (i - 1) * n + j, b = a + n
    if (under[a] === under[b]) continue
    const [on, off, dir] = under[a] ? [a, b, 1] : [b, a, -1], x = pos[on * 3], z = pos[on * 3 + 2]
    if (!paved(x, z)) continue
    out[on] = 0
    let d = 0, px = x, pz = z
    for (let v = off, k = under[a] ? i : i - 1; k >= 0 && k < s.length && !under[v]; k += dir, v += dir * n) {
      d += Math.hypot(pos[v * 3] - px, pos[v * 3 + 2] - pz); px = pos[v * 3]; pz = pos[v * 3 + 2]
      out[v] = Math.min(out[v], d / FEATHER)
      if (d >= FEATHER) break
    }
  }
}

// Ribbons ended at the asphalt's edge: a vertex on a road (under) next to one that is not, along the lane, is moved back
// to where the lane meets the road (on(x, z)). pos0, uv0: as ribbons made them; written into pos and uv (y left alone).
export function toEdge({ pos: pos0, uv: uv0, idx }, under, on, pos, uv) {
  const n = under.length, ends = Array.from({ length: n }, () => [])
  const link = (a, b) => { ends[a].push(b); ends[b].push(a) }
  for (let k = 0; k < idx.length; k += 6) { link(idx[k], idx[k + 2]); link(idx[k + 1], idx[k + 4]) }
  const moved = new Uint8Array(n)
  for (let v = 0; v < n; v++) {
    pos[v * 3] = pos0[v * 3]; pos[v * 3 + 2] = pos0[v * 3 + 2]; uv[v * 2] = uv0[v * 2]; uv[v * 2 + 1] = uv0[v * 2 + 1]
    if (!under[v]) continue
    const o = ends[v].find(e => !under[e])
    if (o === undefined) continue
    const at = t => [0, 2].map(c => pos0[o * 3 + c] + (pos0[v * 3 + c] - pos0[o * 3 + c]) * t)
    let lo = 0, hi = 1
    for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; if (on(...at(m))) hi = m; else lo = m }
    // (and a little in under the road, which is drawn over it: no gap at the edge)
    hi = Math.min(1, hi + TUCK / (Math.hypot(pos0[v * 3] - pos0[o * 3], pos0[v * 3 + 2] - pos0[o * 3 + 2]) || 1))
    const [x, z] = at(hi)
    pos[v * 3] = x; pos[v * 3 + 2] = z
    uv[v * 2 + 1] = uv0[o * 2 + 1] + (uv0[v * 2 + 1] - uv0[o * 2 + 1]) * hi
    moved[v] = 1
  }
  // (those further in, beside a lane's other side still off the road where it meets it at a slant: at the same place, or
  // a corner of the lane lay on the road)
  const at = []
  for (let v = 0; v < n; v++) if (moved[v]) at.push(v)
  for (let k = 0; k < at.length; k++) for (const v of ends[at[k]]) if (under[v] && !moved[v]) {
    const o = at[k]
    pos[v * 3] = pos[o * 3]; pos[v * 3 + 2] = pos[o * 3 + 2]; uv[v * 2 + 1] = uv[o * 2 + 1]
    moved[v] = 1
    at.push(v)
  }
}
