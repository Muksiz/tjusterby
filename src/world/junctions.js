// The map's traffic (issue #141), with no three.js, for the tests: where the traffic lights go. The map has hundreds
// of junctions, so this picks the ones where two big streets meet, the biggest first, and keeps them apart.

// how big a street is, by OpenStreetMap's class (the biggest of its pieces)
export const RANK = { trunk: 4, primary: 4, secondary: 3, tertiary: 2 }

// junctions that would get lights by the rule below but do without, [x, z] where the import has them (a junction moved
// since, junctiontune.js moveNode, keeps that in .from): K107 (Helsingforsvägen and the short road v1 off it) is too
// small for them, and a few units from K47; K105 (Helsingforsvägen leaving the E18's side) is a bend with a road off it
export const UNLIT = [[1098, 659], [972, 727]]

// G: the traffic graph (world/roadgraph.js net.graph); N: the network; roads: its streets ({ id, kind, segs }).
// Returns [[through street, other street]], as world/lights.js reads them: at most max junctions, none closer than
// apart to another, each where a street of rank 3 or more (secondary and up) meets another of rank 2 or more, at a
// junction with three ways in at least, off the motorway, and none of the unlit.
export function pickLights(G, N, roads, { max = 14, apart = 140, unlit = UNLIT } = {}) {
  const rank = {}, kind = {}
  for (const r of roads) {
    kind[r.id] = r.kind
    rank[r.id] = Math.max(0, ...r.segs.map(id => RANK[N.segs[id]?.cls] ?? 0))
  }
  const cand = []
  for (const n of G.nodes) {
    const at = N.nodes?.[n.nid]?.from ?? n.p
    if (n.ring || unlit.some(([x, z]) => Math.hypot(at[0] - x, at[1] - z) < 4)) continue
    // (a street that runs through the junction comes in from both sides)
    const ways = n.m.reduce((a, m) => a + (m.end == null ? 2 : 1), 0)
    const ids = [...new Set(n.m.map(m => m.id))]
    if (ways < 3 || ids.length < 2 || ids.some(id => kind[id] === 'e18' || kind[id] === 'ramp')) continue
    // the through street: the biggest, and of two as big the one that runs through
    const by = ids.map(id => ({ id, r: rank[id] ?? 0, thru: n.m.some(m => m.id === id && m.end == null) })).sort((a, b) => b.r - a.r || b.thru - a.thru)
    if (by[0].r < 3 || by[1].r < 2) continue
    cand.push({ n, p: n.p, pair: [by[0].id, by[1].id], score: by[0].r + by[1].r + (ways >= 4 ? .5 : 0) })
  }
  cand.sort((a, b) => b.score - a.score || a.p[0] - b.p[0] || a.p[1] - b.p[1])
  const out = [], at = [], seen = new Set()
  for (const c of cand) {
    if (out.length >= max) break
    const key = c.pair.join('|')
    // (world/lights.js finds the junction by its two streets, the first where they meet: it must be this one)
    const first = G.nodes.find(n => !n.ring && n.m.some(m => m.id === c.pair[0]) && n.m.some(m => m.id === c.pair[1]))
    if (first !== c.n || seen.has(key) || at.some(p => Math.hypot(p[0] - c.p[0], p[1] - c.p[1]) < apart)) continue
    seen.add(key); at.push(c.p); out.push(c.pair)
  }
  return out
}
