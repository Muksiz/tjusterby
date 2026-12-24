// The main map in squares, for going through it bit by bit (Kartgenomgång, src/devtools/mapcheck.js): each square with its
// name (a column letter and a row number, A1 in the north-west), where it lies and how much road there is in it.
// No DOM or three.js.
export const CHUNK = 250
// (less road than this in a square is only a corner cut: nothing to check there)
const MIN_ROAD = 15

// rect: the board's { x0, z0, x1, z1 }; N: the road network (roadgraph.js). Every square, row by row from the north,
// each second row from the east so that one follows the other on the map: { id, col, row, x0, z0, x1, z1, x, z (its
// middle), road (units of road in it), check (whether there is road enough to check) }
export function mapChunks(rect, N, size = CHUNK) {
  const cols = Math.ceil((rect.x1 - rect.x0) / size), rows = Math.ceil((rect.z1 - rect.z0) / size), road = new Float64Array(cols * rows)
  for (const seg of Object.values(N.segs)) {
    for (let i = 1; i < seg.pts.length; i++) {
      const a = seg.pts[i - 1], b = seg.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 5))
      for (let k = 0; k < n; k++) {
        const t = (k + .5) / n, c = Math.floor((a[0] + (b[0] - a[0]) * t - rect.x0) / size), r = Math.floor((a[1] + (b[1] - a[1]) * t - rect.z0) / size)
        if (c >= 0 && r >= 0 && c < cols && r < rows) road[r * cols + c] += l / n
      }
    }
  }
  const out = []
  for (let row = 0; row < rows; row++) for (let k = 0; k < cols; k++) {
    const col = row % 2 ? cols - 1 - k : k, x0 = rect.x0 + col * size, z0 = rect.z0 + row * size, len = road[row * cols + col]
    out.push({ id: String.fromCharCode(65 + col) + (row + 1), col, row, x0, z0, x1: x0 + size, z1: z0 + size, x: x0 + size / 2, z: z0 + size / 2, road: len, check: len >= MIN_ROAD })
  }
  return out
}
// the square (x, z) lies in, or null
export const chunkAt = (chunks, x, z) => chunks.find(c => x >= c.x0 && x < c.x1 && z >= c.z0 && z < c.z1) ?? null
// the next square to check from id on, round the map, skipping those in done; null when none is left
export function nextChunk(chunks, id, done = {}) {
  const i = chunks.findIndex(c => c.id === id), n = chunks.length
  for (let k = 1; k <= n; k++) { const c = chunks[(i + k + n) % n]; if (c.check && !done[c.id]) return c }
  return null
}
