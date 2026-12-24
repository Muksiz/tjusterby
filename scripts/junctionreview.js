// Scores every junction on the main map by its shape, for docs/intersection-review.md: how many ways meet there, the
// sharpest angle between two of them, the steepest of them in the first 12 units out, how far the nearest other junction
// is, how far it stands over the natural ground (a bridge's ramp that starts at it lifts it: see
// docs/intersection-review.md), and whether it has traffic lights. Prints a markdown table of the ones with a problem, worst first, with the debug
// mode's names (K-numbers, debuglog.js nameNodes) and the network's node ids (nNN, as scripts/trafficbench.cjs reports).
//   bun scripts/junctionreview.js [all]
import { mainMap } from './lib/mainmap.js'
import { nameNodes } from '../src/devtools/debuglog.js'

const M = mainMap(), L = M.L, G = L.net.graph
const roads = new Map(L.roads.map(r => [r.id, r]))
const lit = new Set(L.map.lights.map(([a, b]) => [a, b].sort().join('|')))
const named = nameNodes(G.nodes)

// a road's line with how far along each point is
const cum = new Map()
const along = r => {
  if (!cum.has(r.id)) { const s = [0]; for (let i = 1; i < r.line.length; i++) s.push(s[i - 1] + Math.hypot(r.line[i][0] - r.line[i - 1][0], r.line[i][1] - r.line[i - 1][1])); cum.set(r.id, s) }
  return cum.get(r.id)
}
// the point (x, z, y) a distance s along road r
const at = (r, s) => {
  const S = along(r), l = r.line
  s = Math.max(0, Math.min(S[S.length - 1], s))
  let i = 1
  while (i < l.length - 1 && S[i] < s) i++
  const k = (s - S[i - 1]) / ((S[i] - S[i - 1]) || 1), a = l[i - 1], b = l[i]
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * k]
}
// (not the motorway's merge lanes, node.side: a ramp runs in beside its lane there, which is no fault)
const junctions = named.filter(n => !n.node.ring && !n.node.side && n.node.m.reduce((a, m) => a + (m.end == null ? 2 : 1), 0) >= 3)
const out = []
for (const J of junctions) {
  const N = J.node, arms = []
  for (const m of N.m) {
    const r = roads.get(m.id)
    if (!r) continue
    const len = along(r).at(-1), here = at(r, m.s)
    // (each way out of the junction along the road: both, where it runs through)
    for (const dir of m.end == null ? [1, -1] : [m.s < len / 2 ? 1 : -1]) {
      const p8 = at(r, m.s + dir * 8), p12 = at(r, m.s + dir * 12), run = Math.min(12, dir > 0 ? len - m.s : m.s)
      arms.push({ road: m.id, a: Math.atan2(p8[1] - here[1], p8[0] - here[0]), grade: run > 3 ? Math.abs(p12[2] - here[2]) / run : 0, kind: r.kind })
    }
  }
  if (arms.length < 3) continue
  let minAng = Math.PI
  for (let i = 0; i < arms.length; i++) for (let j = i + 1; j < arms.length; j++) minAng = Math.min(minAng, Math.abs(Math.atan2(Math.sin(arms[i].a - arms[j].a), Math.cos(arms[i].a - arms[j].a))))
  let near = Infinity
  for (const K of junctions) if (K !== J) near = Math.min(near, Math.hypot(K.node.p[0] - N.p[0], K.node.p[1] - N.p[1]))
  const grade = Math.max(...arms.map(a => a.grade))
  const raw = M.N.nodes[N.nid], lift = raw ? raw.y - M.natural(raw.x, raw.z) : 0
  const lights = [...new Set(N.m.map(m => m.id))].some((a, i, all) => all.some(b => b !== a && lit.has([a, b].sort().join('|'))))
  // (what is wrong with it, and how bad: each worth points)
  const flags = []
  if (arms.length >= 5) flags.push(`${arms.length} ways in`)
  if (minAng < Math.PI / 6) flags.push(`ways ${Math.round(minAng * 180 / Math.PI)}° apart`)
  else if (minAng < Math.PI / 4.5) flags.push(`ways ${Math.round(minAng * 180 / Math.PI)}° apart (acute)`)
  if (grade > .12) flags.push(`${Math.round(grade * 100)} % grade on a way in`)
  if (near < 25) flags.push(`next junction ${Math.round(near)} away`)
  if (lift > 2.5) flags.push(`${lift.toFixed(1)} over the ground`)
  const score = (arms.length >= 5 ? 2 : 0) + (minAng < Math.PI / 6 ? 3 : minAng < Math.PI / 4.5 ? 1 : 0) + (grade > .2 ? 3 : grade > .12 ? 1.5 : 0) + (near < 15 ? 3 : near < 25 ? 1.5 : 0) + (lift > 4 ? 2 : lift > 2.5 ? 1 : 0)
  out.push({ id: J.id, nid: N.nid, name: J.name, x: J.x, z: J.z, arms: arms.length, minAng, grade, near, lights, lift, flags, score })
}
out.sort((a, b) => b.score - a.score)
const all = process.argv[2] === 'all'
console.log('| K | node | junction | at (x, z) | ways | sharpest angle | steepest way in | next junction | over ground | lights | problems |')
console.log('|---|---|---|---|---|---|---|---|---|---|---|')
for (const o of out) {
  if (!all && !o.flags.length) continue
  console.log(`| ${o.id} | ${o.nid ?? ''} | ${o.name} | ${o.x}, ${o.z} | ${o.arms} | ${Math.round(o.minAng * 180 / Math.PI)}° | ${Math.round(o.grade * 100)} % | ${Math.round(o.near)} | ${o.lift.toFixed(1)} | ${o.lights ? 'yes' : ''} | ${o.flags.join('; ')} |`)
}
console.error(`${out.length} junctions, ${out.filter(o => o.flags.length).length} flagged`)
