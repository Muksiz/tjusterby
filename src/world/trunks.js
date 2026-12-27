// The trees' trunks as something to walk or drive into in first person (firstperson.js, on top of walk.js solidGrid), with no
// DOM or three.js. There are about 170 000 trees on the map, so they are never gathered in one list: a square of them is
// looked up when somebody first comes near it, from the trees already planted to be drawn (scenery.js treesOf), and a
// query then looks only at the few cells of 4 by 4 units that the body touches.
//
// - createTrunks(sources): hit(x, z, r) and push(x, z, r, o) as solidGrid's. A source is { size (its squares' side),
//   treesOf(ci, cj) (the trees of a square, all standing inside it: { x, z, and kind and s (forest.js), or r }),
//   version (another number when they have changed), stands(t) (optional: false once the tree is felled) }.
// - withTrunks(walls, trunks): the solids (solidGrid's) and the trunks as one.
import { TRUNK_R } from './forest.js'

// a trunk's radius at most: a big spruce's
export const TRUNK_MAX = .5
const CELL = 4
// so many squares a source keeps at hand
const KEEP = 64

export const trunkR = t => t.r ?? TRUNK_R[t.kind] * t.s

// one square's trees by cell: head, the first tree in each cell, and next, the one after each tree (-1: none)
function indexSquare(list, x0, z0, n) {
  const head = new Int16Array(n * n).fill(-1), next = new Int16Array(list.length)
  for (let i = 0; i < list.length; i++) {
    const c = Math.floor((list[i].z - z0) / CELL) * n + Math.floor((list[i].x - x0) / CELL)
    next[i] = head[c]; head[c] = i
  }
  return { list, head, next }
}

export function createTrunks(sources) {
  const kept = sources.map(src => ({ src, n: Math.ceil(src.size / CELL), version: src.version, squares: new Map() }))
  function square(k, ci, cj) {
    const key = ci * 131071 + cj
    let q = k.squares.get(key)
    if (q === undefined) {
      if (k.squares.size >= KEEP) k.squares.clear()
      const list = k.src.treesOf(ci, cj)
      q = list.length ? indexSquare(list, ci * k.src.size, cj * k.src.size, k.n) : null
      k.squares.set(key, q)
    }
    return q
  }
  // the first standing trunk the circle (x, z, r) is in, or null
  function touched(x, z, r) {
    const R = r + TRUNK_MAX
    for (let s = 0; s < kept.length; s++) {
      const k = kept[s], { src, n } = k, S = src.size
      if (k.version !== src.version) { k.squares.clear(); k.version = src.version }
      for (let ci = Math.floor((x - R) / S); ci <= Math.floor((x + R) / S); ci++) for (let cj = Math.floor((z - R) / S); cj <= Math.floor((z + R) / S); cj++) {
        const q = square(k, ci, cj)
        if (!q) continue
        const x0 = ci * S, z0 = cj * S
        const i0 = Math.max(0, Math.floor((x - R - x0) / CELL)), i1 = Math.min(n - 1, Math.floor((x + R - x0) / CELL))
        const j0 = Math.max(0, Math.floor((z - R - z0) / CELL)), j1 = Math.min(n - 1, Math.floor((z + R - z0) / CELL))
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let m = q.head[j * n + i]; m >= 0; m = q.next[m]) {
          const t = q.list[m], dx = x - t.x, dz = z - t.z, rr = trunkR(t) + r
          if (dx * dx + dz * dz < rr * rr && (!src.stands || src.stands(t))) return t
        }
      }
    }
    return null
  }
  return {
    hit: (x, z, r) => touched(x, z, r) !== null,
    // slides the circle out of the trunks it is in, one after the other: the place into o; returns how many it touched
    push(x, z, r, o) {
      let n = 0
      for (; n < 3; n++) {
        const t = touched(x, z, r)
        if (!t) break
        const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), rr = trunkR(t) + r + 1e-6
        if (d < 1e-9) x = t.x + rr
        else { x = t.x + dx / d * rr; z = t.z + dz / d * rr }
      }
      o.x = x; o.z = z
      return n
    },
  }
}

export function withTrunks(walls, trunks) {
  if (!trunks) return walls
  return {
    count: walls.count,
    push(x, z, r, o, feet, head) {
      const n = walls.push(x, z, r, o, feet, head), m = trunks.push(o.x, o.z, r, o)
      // (a trunk may have pushed it into a wall)
      return m ? n + m + walls.push(o.x, o.z, r, o, feet, head) : n
    },
    hit: (x, z, r, y) => walls.hit(x, z, r, y) || trunks.hit(x, z, r),
  }
}
