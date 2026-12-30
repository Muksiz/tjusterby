// How the simple map's roads and roofs look, for both that show it: the whole map (mapview.js) and the piece of it in the car
// (gps.js). Canvas paths are only built when the maps draw.
import { CHURCH_SCALE, churchSize } from '../world/oldstreets.js'
import { BAYS, BUILDINGS, BUNDS, CANOPY, COOLERS, FENCE, GATE, RACKS, ROADS as SITE_ROADS, SPHERES, TANKS, TERMINAL, UNITS, YARD } from '../world/refineryplan.js'

// a kind of road, its edge and its middle, and from how close (px a unit) it is drawn, in the order they lie on each other
export const ROADS = [['grus', '#7b6a4a', '#dccaa0', .48], ['road', '#5d6358', '#f6f1e2', .22], ['ramp', '#8a5b1f', '#f3c069', .4], ['e18', '#7a4a16', '#f0a93c', 0]]
export const kindOf = r => r.kind === 'e18' || r.kind === 'ramp' ? r.kind : r.w < 6 ? 'grus' : 'road'
export const laneColor = gravel => gravel ? '#dbc49d' : '#deded2'
export const WATER = '#1b5265'
// a road is never drawn thinner than so many px
export const leastOf = kind => kind === 'e18' ? 4 : kind === 'road' ? 1.9 : 1.4
// a house's corners, from its middle, size and turn
export function cornersOf(x, z, w, d, a) {
  const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + u * c + v * s, z - u * s + v * c]
  return [q(-w / 2, -d / 2), q(w / 2, -d / 2), q(w / 2, d / 2), q(-w / 2, d / 2)]
}
export const roofColor = c => '#' + c.toString(16).padStart(6, '0')

// Broken centre lines on the main roads, the solid divider on the E18.
export function roadMarkings(g, stroke) {
  g.strokeStyle = '#b3aa96'; g.lineWidth = .46; g.setLineDash([3, 4])
  stroke('road')
  g.setLineDash([]); g.strokeStyle = '#fff0bd'; g.lineWidth = .9
  stroke('e18')
}

// The old town is built separately from the ordinary plots on both boards.
export function townRoofs(old, church, scale = CHURCH_SCALE) {
  if (!church) return old
  const [x, z, a] = church
  return [...old, { x, z, a, ...churchSize(scale), roof: 0x342f2b }]
}

// The industrial site has its own roads and buildings outside the street network.
// Make the paths once for the pause map and reuse them across GPS tiles.
let works
export function drawRefinery(g) {
  if (!works) {
    const fence = new Path2D(), pads = new Path2D(), roofs = new Path2D(), tanks = new Path2D(), pipes = new Path2D()
    const line = (p, pts) => pts.forEach(([x, z], i) => i ? p.lineTo(x, z) : p.moveTo(x, z))
    line(fence, FENCE); fence.closePath()
    const rect = (path, [x, z, u, v]) => path.rect(x, z, u - x, v - z)
    for (const bund of BUNDS) rect(pads, bund.rect)
    for (const yard of YARD) rect(pads, yard)
    rect(pads, TERMINAL.rect)
    rect(roofs, CANOPY)
    for (const z of BAYS) line(pipes, [[TERMINAL.in, z], [TERMINAL.out, z]])
    for (const { x, z, w, d, a } of [...BUILDINGS, ...UNITS, ...COOLERS]) {
      line(roofs, cornersOf(x, z, w, d, a ?? 0)); roofs.closePath()
    }
    for (const { x, z, r } of [...TANKS, ...SPHERES]) {
      tanks.moveTo(x + r, z); tanks.arc(x, z, r, 0, Math.PI * 2)
    }
    for (const rack of RACKS) line(pipes, rack.path)
    const roads = SITE_ROADS.map(({ w, pts }) => { const p = new Path2D(); line(p, pts); return { w, p } })
    const entry = new Path2D()
    line(entry, [GATE.end, [GATE.x, GATE.z]])
    roads.push({ w: 8, p: entry })
    works = { fence, pads, roofs, tanks, pipes, roads }
  }
  const { fence, pads, roofs, tanks, pipes, roads } = works
  g.fillStyle = '#aaa999'; g.fill(fence)
  g.strokeStyle = '#595e56'; g.lineWidth = 1; g.stroke(fence)
  g.fillStyle = '#878b79'; g.fill(pads)
  g.strokeStyle = '#e2dfce'
  for (const { w, p } of roads) { g.lineWidth = w; g.stroke(p) }
  g.strokeStyle = '#665d49'; g.lineWidth = 1.5; g.stroke(pipes)
  g.strokeStyle = '#495458'; g.lineWidth = .7
  g.fillStyle = '#78838b'; g.fill(roofs); g.stroke(roofs)
  g.fillStyle = '#e7e5d9'; g.fill(tanks); g.stroke(tanks)
}
