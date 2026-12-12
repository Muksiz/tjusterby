// Snow on the roads in winter (winter.js roadSnowify draws it on the paved roads' materials): it builds up while it
// snows and the ploughs (vehicles.js, the dump trucks with their winter gear) clear it where they pass.
// The board in N x N cells (about 2.3 units across on the main board): each keeps the level the snow stood at when
// it was last ploughed (base); the snow on it is how far the level has risen since (depth, 0..1: 1 fully white). So nothing has to be stepped cell by cell
// as it snows: only `level` rises (grow), and a plough sets the cells it passes to the level (less what it leaves).
// No DOM or three.js here; winter.js puts `base` in a texture (as half floats) and `level` in a uniform.
export const N = 512
// how fast the level rises: a little all winter (drift), more in a shower (fall: 1 at its heaviest), per second
export const DRIFT = 1 / 600, SHOWER = 1 / 45
// what a plough leaves behind (a thin layer), and how wide it clears round where it is (units)
export const LEFT = .12, CLEAR_R = 3.4
// at the start of winter the roads lie under this much
export const START = .85
// the level is brought back down by RENORM once it passes it, so the half floats keep their precision
const RENORM = 6

export function roadSnowField(board) {
  const x0 = board.x0, z0 = board.z0, w = N, h = N
  // (cell i's middle at x0 + i * cx, the last on the board's far edge)
  const cx = (board.x1 - board.x0) / (N - 1), cz = (board.z1 - board.z0) / (N - 1)
  const base = new Float32Array(w * h)
  const F = {
    w, h, x0, z0, cx, cz, board: { ...board }, base, level: START,
    // the rows changed since the last take() (for the texture's upload): [lo, hi] or null
    dirty: null,
    // start the winter over: the roads under START everywhere
    reset() { base.fill(0); F.level = START; F.dirty = [0, h - 1] },
    // the snow rising: dt seconds at fall (0..1)
    grow(dt, fall) {
      F.level += dt * (DRIFT + SHOWER * fall)
      if (F.level > RENORM) {
        // (every cell keeps its depth, at most 1: the level and the bases come down together)
        const d = RENORM / 2, lo = F.level - 1
        for (let i = 0; i < base.length; i++) base[i] = Math.max(base[i], lo) - d
        F.level -= d; F.dirty = [0, h - 1]
      }
    },
    // the depth at world x, z (0..1)
    depthAt(x, z) {
      const i = Math.round((x - x0) / cx), j = Math.round((z - z0) / cz)
      if (i < 0 || j < 0 || i >= w || j >= h) return 0
      return Math.min(1, Math.max(0, F.level - base[j * w + i]))
    },
    // a plough at x, z: everything within r down to LEFT
    plough(x, z, r = CLEAR_R) {
      const i0 = Math.max(0, Math.floor((x - r - x0) / cx)), i1 = Math.min(w - 1, Math.ceil((x + r - x0) / cx))
      const j0 = Math.max(0, Math.floor((z - r - z0) / cz)), j1 = Math.min(h - 1, Math.ceil((z + r - z0) / cz))
      const to = F.level - LEFT
      let hit = false
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = x0 + i * cx - x, dz = z0 + j * cz - z
        if (dx * dx + dz * dz > r * r) continue
        const k = j * w + i
        if (base[k] < to) { base[k] = to; hit = true }
      }
      if (hit) F.dirty = F.dirty ? [Math.min(F.dirty[0], j0), Math.max(F.dirty[1], j1)] : [j0, j1]
      return hit
    },
    // the changed rows, cleared: [lo, hi] or null
    take() { const d = F.dirty; F.dirty = null; return d },
  }
  return F
}
