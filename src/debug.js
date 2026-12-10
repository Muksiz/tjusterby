// Debug mode (Felsökningsläge): a switch in the settings that exists only in developer mode. It shows what is
// happening under the hood: the vehicles' collision boxes on the map and a small readout in the corner (debugLines).
// No DOM or three.js here, so it can be tested; main.js draws the readout and world/index.js the map's part.

// debug mode is on when the player switched it on (prefs.debug) and the game runs in developer mode
export const debugOn = (dev, prefs) => Boolean(dev && prefs?.debug)

// the readout's lines from a snapshot of the world (world.debugStats()):
// { fps, cars, fleets: { [Swedish name]: { n, held } } }. A fleet's held count is how many of it are slowed or stopped
// for a while (more than HELD s); fleets with none on the road are left out
export const HELD = 10
export function debugLines(st) {
  if (!st) return []
  const lines = [`${st.fps ?? 0} fps`, `Bilar: ${st.cars ?? 0}`]
  for (const [name, f] of Object.entries(st.fleets ?? {})) {
    if (!f?.n) continue
    lines.push(`${name}: ${f.n}${f.held ? ` (${f.held} står)` : ''}`)
  }
  return lines
}
