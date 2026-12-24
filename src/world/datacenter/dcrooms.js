// The data center under the gravel pits: which rooms there are, how they join, and the lifts between its levels
// (docs/story-mode.md, "Fråga mig vad som helst"). Levels lie under each other round a shaft: y 0, -12, -36, -72, -104; the
// last room is nowhere. No DOM, no three.js.
export const LEVELS = [0, -12, -36, -72, -104]
const [L0, L1, L2, L3, L4] = LEVELS
// box: [x0, x1, z0, z1]; y: its floor; h: up to its ceiling; tall: how many layers of light it needs; maze: { cols, rows, seed, loops } of 3 m (pitch) cells
export const ROOMS = {
  entre: { name: 'Entrén', box: [-16, 16, 74, 94], y: L0, h: 5, plan: 0 },
  hall: { name: 'Serverhallen', box: [-36, 36, 18, 72], y: L0, h: 4.4, plan: 0, maze: { seed: 7, loops: .16, movers: 7 } },
  gang: { name: 'Gång 13', box: [-43, -40, -58, 68], y: L0, h: 2.9, plan: 0 },
  drift: { name: 'Driftrummet', box: [-66, -45, -50, -30], y: L0, h: 5, plan: 0 },
  schakt: { name: 'Schaktet', box: [-15, 15, -15, 15], y: L4, h: 116, tall: 64, plan: null },
  kontor: { name: 'Kontoret', box: [-62, -18, -14, 14], y: L1, h: 3, plan: 1 },
  vant: { name: 'Väntrummet', box: [18, 60, -13, 13], y: L1, h: 4.2, plan: 1 },
  arkiv: { name: 'Arkivet', box: [-14, 14, -90, -18], y: L1, h: 9, plan: 1 },
  papper: { name: 'Papperslabyrinten', box: [-52, -16, -52, -16], y: L1, h: 4, plan: 1, maze: { seed: 21, loops: .12 } },
  trapp1: { name: 'Trappan', box: [-4, 4, 18, 26], y: L1, h: 3.4, plan: 1 },
  skog: { name: 'Kabelskogen', box: [-78, -18, -30, 30], y: L2, h: 16, plan: 2 },
  falt: { name: 'Serveråkern', box: [18, 90, -36, 36], y: L2, h: 18, plan: 2, maze: { seed: 33, loops: .14, pitch: 4 } },
  sjo: { name: 'Kylsjön', box: [-34, 34, -90, -18], y: L2, h: 9, plan: 2 },
  krymp: { name: 'Krympgången', box: [-2, 2, 18, 54], y: L2, h: 3.2, plan: 2 },
  ror: { name: 'Rörlabyrinten', box: [36, 81, -83, -38], y: L2, h: 5, plan: 2, maze: { seed: 45, loops: .12 } },
  kulvert: { name: 'Kulverten', box: [-60, -36, -62, -32], y: L2, h: 3, plan: 2, maze: { seed: 52, loops: .1 } },
  kated: { name: 'Fläktkatedralen', box: [-16, 16, -98, -18], y: L3, h: 28, tall: 26, plan: 3 },
  by: { name: 'Tjusterby, ur minnet', box: [18, 98, -38, 38], y: L3, h: 20, plan: 3 },
  olad: { name: 'Den oladdade salen', box: [-78, -18, -30, 30], y: L3, h: 14, plan: 3 },
  kontor2: { name: 'Kontoret', box: [-14, 14, 18, 62], y: L3, h: 3, plan: 3 },
  hack: { name: 'Häcklabyrinten', box: [18, 54, -76, -40], y: L3, h: 9, plan: 3, maze: { seed: 61, loops: .1 } },
  gem: { name: 'Gemet', box: [-82, -18, -32, 32], y: L4, h: 20, plan: 4 },
  kret: { name: 'Fel skala', box: [18, 98, -40, 40], y: L4, h: 24, tall: 20, plan: 4 },
  rod: { name: 'Röda korridoren', box: [-3, 3, -60, -18], y: L4, h: 3.4, plan: 4 },
  glas: { name: 'Glaslabyrinten', box: [6, 42, -78, -42], y: L4, h: 4, plan: 4, maze: { seed: 74, loops: .1 } },
  trapp4: { name: 'Trappan', box: [-4, 4, 18, 26], y: L4, h: 3.4, plan: 4 },
  vit: { name: 'Vita rummet', box: [-60, 60, -60, 60], y: -170, h: 40, plan: 5 },
}
for (const id in ROOMS) ROOMS[id].id = id
export const PITCH = 3
export const roomGrid = r => { const p = r.maze.pitch ?? PITCH; return { p, cols: Math.round((r.box[1] - r.box[0]) / p), rows: Math.round((r.box[3] - r.box[2]) / p) } }

// the ways between them, through the thickness of the walls: a, b, box [x0, x1, z0, z1], y, h, axis
const w = (a, b, x0, x1, z0, z1, y, h, axis) => ({ a, b, box: [x0, x1, z0, z1], y, h, axis })
export const WAYS = [
  w('entre', 'hall', -11.6, -9.4, 72, 74, L0, 2.5, 'z'), w('hall', 'schakt', .4, 2.6, 15, 18, L0, 2.5, 'z'), w('hall', 'gang', -40, -36, 63.4, 65.6, L0, 2.4, 'x'), w('gang', 'drift', -45, -43, -41, -39, L0, 2.3, 'x'),
  w('kontor', 'schakt', -18, -15, -1.2, 1.2, L1, 2.4, 'x'), w('schakt', 'vant', 15, 18, -1.2, 1.2, L1, 2.6, 'x'), w('arkiv', 'schakt', -1.4, 1.4, -18, -15, L1, 3, 'z'), w('schakt', 'trapp1', -1.1, 1.1, 15, 18, L1, 2.4, 'z'),
  w('papper', 'arkiv', -16, -14, -30.6, -28.4, L1, 2.4, 'x'), w('papper', 'kontor', -39.6, -37.4, -16, -14, L1, 2.4, 'z'),
  w('skog', 'schakt', -18, -15, -1.6, 1.6, L2, 3.4, 'x'), w('schakt', 'falt', 15, 18, .8, 3.2, L2, 2.8, 'x'), w('sjo', 'schakt', -1.4, 1.4, -18, -15, L2, 2.8, 'z'), w('schakt', 'krymp', -1.1, 1.1, 15, 18, L2, 2.4, 'z'),
  w('sjo', 'ror', 34, 36, -64.6, -62.4, L2, 2.4, 'x'), w('ror', 'falt', 63, 65, -38, -36, L2, 2.6, 'z'), w('kulvert', 'skog', -53.6, -51.4, -32, -30, L2, 2.3, 'z'), w('kulvert', 'sjo', -36, -34, -52.6, -50.4, L2, 2.3, 'x'),
  w('kated', 'schakt', -2, 2, -18, -15, L3, 4.5, 'z'), w('schakt', 'by', 15, 18, -1.6, 1.6, L3, 3, 'x'), w('olad', 'schakt', -18, -15, -1.6, 1.6, L3, 3, 'x'), w('schakt', 'kontor2', -1.1, 1.1, 15, 18, L3, 2.4, 'z'),
  w('kated', 'hack', 16, 18, -60.6, -58.4, L3, 2.6, 'x'), w('hack', 'by', 42.4, 44.6, -40, -38, L3, 2.5, 'z'),
  w('gem', 'schakt', -18, -15, -1.6, 1.6, L4, 3, 'x'), w('schakt', 'kret', 15, 18, -1.6, 1.6, L4, 3, 'x'), w('rod', 'schakt', -1.4, 1.4, -18, -15, L4, 2.6, 'z'), w('schakt', 'trapp4', -1.1, 1.1, 15, 18, L4, 2.4, 'z'),
  w('rod', 'glas', 3, 6, -53.6, -51.4, L4, 2.3, 'x'), w('glas', 'kret', 27.4, 29.6, -42, -40, L4, 2.5, 'z'),
]
// a room's openings for its shell: which side, where along it, how wide and high, how far over its floor
export function doorsOf(id) {
  const [x0, x1, z0, z1] = ROOMS[id].box, out = []
  for (const q of WAYS) {
    if (q.a !== id && q.b !== id) continue
    const [a, b, c, d] = q.box, side = q.axis === 'z' ? (Math.abs(d - z0) < .1 ? 'n' : Math.abs(c - z1) < .1 ? 's' : null) : Math.abs(b - x0) < .1 ? 'w' : Math.abs(a - x1) < .1 ? 'e' : null
    if (!side) throw new Error(`${q.a}-${q.b} doesn't touch ${id}`)
    out.push({ side, at: q.axis === 'z' ? (a + b) / 2 : (c + d) / 2, w: q.axis === 'z' ? b - a : d - c, h: q.h, y: q.y - ROOMS[id].y, to: q.a === id ? q.b : q.a })
  }
  for (const l of LIFTS) for (const s of l.stops) if (s.room === id && !s.free) { const side = { 0: 'n', 1: 'w', 2: 's', 3: 'e' }[Math.round(s.ry / (Math.PI / 2)) & 3]; out.push({ side, at: side === 'n' || side === 's' ? s.x : s.z, w: CAR.door, h: CAR.dh, y: s.y - ROOMS[id].y, lift: l.id }) }
  return out
}

// ---------- the lifts ----------
// a car: 2.2 m square inside, its door towards ry (0: +z), its middle at (x, y, z); the wall it opens in is CAR.r + CAR.gap from there
export const CAR = { r: 1.1, h: 2.4, door: 1.3, dh: 2.15, gap: .3 }
const car = (room, x, y, z, ry, label, more) => ({ room, x, y, z, ry, label, ...more })
// ride: seconds between the doors; turn: how the ride feels
export const LIFTS = [
  { id: 'A', ride: 7, stops: [car('schakt', 9, L0, -16.4, 0, '0'), car('schakt', 9, L1, -16.4, 0, '−1')] },
  { id: 'B', ride: 8, stops: [car('arkiv', 0, L1, -91.4, 0, '−1'), car('sjo', 0, L2, -91.4, 0, '−2')] },
  // (it turns over on the way)
  { id: 'C', ride: 9, turn: 'over', stops: [car('krymp', 0, L2, 55.4, Math.PI, '−2'), car('kontor2', 0, L3, 63.4, Math.PI, '−3')] },
  { id: 'D', ride: 8, stops: [car('kated', 0, L3, -99.4, 0, '−3'), car('rod', 0, L4, -61.4, 0, '−4')] },
  // (down the heart of the shaft, for longer than there is a shaft)
  { id: 'E', ride: 13, turn: 'deep', stops: [car('schakt', 0, L4, 1.9, 0, '−4', { free: true }), car('vit', 0, -170, -8, 0, '−∞', { free: true })] },
  // (it goes sideways, and comes to where it left from)
  { id: 'X', ride: 8, turn: 'side', stops: [car('vant', 61.4, L1, 0, -Math.PI / 2, '¿')] },
]
// a car's id as a room, at stop n
export const carId = (l, n) => `hiss ${l.id}${n}`

// ---------- a maze ----------
// A maze of cols × rows cells: every cell can be reached. loops: the share of its walls taken down again, so that there is
// more than one way. Returns the walls left: { x: across the z axis, between (i, j) and (i, j + 1), z: between (i, j) and (i + 1, j) }
export function carve(cols, rows, rnd, loops = 0) {
  const X = new Uint8Array(cols * rows).fill(1), Z = new Uint8Array(cols * rows).fill(1), seen = new Uint8Array(cols * rows), stack = [[Math.floor(rnd() * cols), Math.floor(rnd() * rows)]]
  seen[stack[0][1] * cols + stack[0][0]] = 1
  while (stack.length) {
    const [i, j] = stack.at(-1), go = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => i + a >= 0 && i + a < cols && j + b >= 0 && j + b < rows && !seen[(j + b) * cols + i + a])
    if (!go.length) { stack.pop(); continue }
    const [a, b] = go[Math.floor(rnd() * go.length)]
    if (a) Z[j * cols + Math.min(i, i + a)] = 0; else X[Math.min(j, j + b) * cols + i] = 0
    seen[(j + b) * cols + i + a] = 1; stack.push([i + a, j + b])
  }
  const x = [], z = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (j < rows - 1) { if (X[j * cols + i] && rnd() < loops) X[j * cols + i] = 0; if (X[j * cols + i]) x.push([i, j]) } if (i < cols - 1) { if (Z[j * cols + i] && rnd() < loops) Z[j * cols + i] = 0; if (Z[j * cols + i]) z.push([i, j]) } }
  return { cols, rows, X, Z, x, z }
}
// how many cells can be reached with these walls
export function reached({ cols, rows, X, Z }) {
  const seen = new Uint8Array(cols * rows), q = [0]; seen[0] = 1
  for (let n = 0; n < q.length; n++) { const c = q[n], i = c % cols, j = (c - i) / cols; for (const [ok, t] of [[i < cols - 1 && !Z[c], c + 1], [i > 0 && !Z[c - 1], c - 1], [j < rows - 1 && !X[c], c + cols], [j > 0 && !X[c - cols], c - cols]]) if (ok && !seen[t]) { seen[t] = 1; q.push(t) } }
  return q.length
}
// Walls that slide: each stands in one of two neighbouring places on its line. Chosen so that the maze is whole with both
// places shut, which makes it whole wherever they stand. Takes them out of the maze's own walls
export function pickMovers(maze, n, rnd, keep = () => false) {
  const { cols, rows, X } = maze, out = [], used = new Set()
  for (let tries = 0; tries < 4000 && out.length < n; tries++) {
    const i = Math.floor(rnd() * (cols - 1)), j = Math.floor(rnd() * (rows - 1)), a = j * cols + i, b = a + 1
    if (X[a] === X[b] || used.has(a) || used.has(b) || keep(i, j)) continue
    const was = [X[a], X[b]]; X[a] = X[b] = 1
    if (reached(maze) < cols * rows) { [X[a], X[b]] = was; continue }
    for (const c of [a - 1, a, b, b + 1]) used.add(c)
    out.push({ i, j, at: was[0] ? 0 : 1 })
  }
  for (const m of out) { const a = m.j * cols + m.i; X[a] = X[a + 1] = 0 }
  maze.x = []; for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols; i++) if (X[j * cols + i]) maze.x.push([i, j])
  return out
}
