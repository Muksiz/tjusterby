// The roads' ends at the board's edge (roadgraph.js openEdge, roadmesh.js drawSeg): a road whose last piece ends there is
// drawn straight on past the frame; one that goes on from a node marked 'edge' into another piece is not, or the two
// decks lie over each other at an angle (the E18 by Kreppelby, where a short piece runs on to the frame).
import { test, expect } from 'bun:test'
import { readFileSync } from 'node:fs'
import { openEdge, degree } from '../src/world/roadgraph.js'

const N = JSON.parse(readFileSync(new URL('../public/map/main/roads.json', import.meta.url)))

test('the E18 by Kreppelby is drawn past the frame only at its last piece', () => {
  const e18 = Object.values(N.segs).filter(s => s.type === 'motorvag')
  // (the node both pieces share there, marked 'edge', and the piece on past it to the frame)
  const shared = Object.values(N.nodes).filter(n => n.kind === 'edge' && degree(N, n.id) > 1)
  expect(shared.length).toBeGreaterThan(0)
  for (const n of shared) for (const s of Object.values(N.segs)) {
    if (s.a === n.id) expect(openEdge(N, s.id, 0)).toBe(false)
    if (s.b === n.id) expect(openEdge(N, s.id, 1)).toBe(false)
  }
  // (each of the E18's ends at the frame still runs on past it)
  const open = e18.flatMap(s => [0, 1].filter(e => openEdge(N, s.id, e)))
  expect(open.length).toBe(2)
})

test('every other road ending at the edge still runs on past it', () => {
  for (const s of Object.values(N.segs)) for (const e of [0, 1]) {
    const n = N.nodes[e ? s.b : s.a]
    if (n.kind === 'edge') expect(openEdge(N, s.id, e)).toBe(degree(N, n.id) === 1)
  }
})
