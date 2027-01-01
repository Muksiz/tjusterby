// Personal-best splits and replay for parkour.js. Integer centimetres at 8 Hz in course
// coordinates, capped so a long idle visit can't exhaust the story's local storage.
const rate = 8, limit = 1800 * rate * 3
export function readPace(data) {
  if (!Array.isArray(data?.splits) || data.splits.length > 200 ||
      !data.splits.every(t => Number.isFinite(t) && t >= 0)) return null
  const path = data.path
  if (!Array.isArray(path) || path.length > limit || path.length % 3 ||
      !path.every(n => Number.isInteger(n) && Math.abs(n) < 1e6)) return null
  return { path: path.slice(), splits: data.splits.slice() }
}

export function createPace(record) {
  const ghost = { x: 0, y: 0, z: 0, visible: false }
  let path, splits, delta, until, best
  function reset(saved, elapsed) {
    const pace = readPace(saved)
    best = readPace(record.pace)
    path = pace?.path ?? []
    splits = pace?.splits ?? []
    if (path.length !== (Math.floor(elapsed * rate) + 1) * 3 && elapsed) path = null
    ghost.visible = false
    until = 0
  }
  function sample(me, elapsed) {
    const t = elapsed * rate, i = Math.floor(t) * 3
    if (i >= limit) path = null
    if (path && i >= path.length) path.push(Math.round(me.x * 100) || 0, Math.round(me.y * 100) || 0, Math.round(me.z * 100) || 0)
    const b = best?.path
    ghost.visible = false
    if (b && i + 5 < b.length) {
      const f = t % 1
      ghost.x = (b[i] + (b[i+3] - b[i]) * f) / 100
      ghost.y = (b[i+1] + (b[i+4] - b[i+1]) * f) / 100
      ghost.z = (b[i+2] + (b[i+5] - b[i+2]) * f) / 100
      const d = Math.hypot(me.x - ghost.x, me.z - ghost.z)
      ghost.visible = d > 1.5 && d < 65 && Math.hypot(b[i+3] - b[i], b[i+5] - b[i+2]) < 300
    }
  }
  function gate(index, elapsed) {
    while (splits.length < index) splits.push(0)
    splits[index] = elapsed
    delta = best?.splits[index] ? elapsed - best.splits[index] : null
    until = elapsed + 2.4
  }
  function keep() { return { path: path?.slice() ?? [], splits: splits.slice() } }
  return {
    ghost, reset, sample, gate, keep,
    split(t) { return t < until ? delta : null },
  }
}
