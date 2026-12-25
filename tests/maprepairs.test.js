import '../scripts/lib/canvas-stub.js'
import { afterAll, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
import { nearestOn, segsAt, streets, TYPES } from '../src/world/roadgraph.js'
import { nodeTriangles } from '../src/world/roadgeom.js'
import { roadLand } from '../src/world/roadland.js'
import { buildLights } from '../src/world/lights.js'
import { bridges, createRoadLayer, samplesOf } from '../src/world/roadmesh.js'
import { laneCells } from '../src/world/roadsnow.js'
import { planner } from '../src/world/ways.js'
import { station } from '../src/world/sites.js'
import { SITES, oldAt } from '../src/world/land.js'
import { SIGNS } from '../src/world/data.js'
import { placeSigns } from '../src/world/props.js'
import { houseList } from '../src/world/board.js'
import { asphaltSet, addFills } from '../src/world/onasphalt.js'
import houses from '../public/map/main/houses.json'

const { N, L } = mainMap()
afterAll(restoreMap)

test('Box, a crossing of four, has a surface on each side of its main road, not overlapping, and four lights at deck height', () => {
  const sh = L.net.shapes.n21, n = N.nodes.n21
  expect(segsAt(N, n.id).length).toBe(4)
  // (a mouth on either side of the road through it: neither's asphalt on the other's)
  expect(sh.fills.length).toBe(2)
  const sets = sh.fills.map(f => { const set = asphaltSet(); addFills(set, { fills: [f] }); return set })
  sh.fills.forEach((f, i) => { for (const [x, z] of [f.c, ...f.pts]) expect(sets[1 - i].at(x, z)).toBe(false) })
  // (and each a fan with no fold to speak of: a corner's tip, seen from its middle, may turn back a hair)
  for (const { c, pts } of sh.fills) {
    const area = pts.map((a, i) => { const b = pts[(i + 1) % pts.length]; return (a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]) })
    const back = area.filter(v => v < 0).reduce((t, v) => t - v, 0), whole = area.reduce((t, v) => t + Math.abs(v), 0)
    expect(back / whole).toBeLessThan(.04)
  }
  const group = new THREE.Group()
  buildLights(L, group)
  // (the posts: the instances of the housings' mesh, the one that casts a shadow: lights.js postMeshes)
  const housing = group.children.find(m => m.isInstancedMesh && m.castShadow), m4 = new THREE.Matrix4()
  const posts = Array.from({ length: housing.count }, (_, i) => new THREE.Vector3().setFromMatrixPosition(housing.getMatrixAt(i, m4)))
    .filter(p => Math.hypot(p.x - n.x, p.z - n.z) < Math.max(...Object.values(sh.trims)) + 2)
  expect(posts.length).toBe(4)
  for (const p of posts) {
    expect(p.y).toBeGreaterThan(n.y - 1.6)
    for (const s of segsAt(N, n.id)) expect(nearestOn(s.pts, [p.x, p.z]).d).toBeGreaterThan(TYPES[s.type].w / 2)
  }
})

test('gravel blends at both paved ends and keeps its crown in the middle', () => {
  const nodes = {}, segs = {}
  for (let i = 0; i < 4; i++) {
    nodes[i] = { id: String(i), x: i * 30, z: 0, y: 2, kind: i === 0 || i === 3 ? 'end' : 'plain' }
    if (i) segs[i] = { id: String(i), street: 'test', type: i === 2 ? 'grus' : 'vag', a: String(i - 1), b: String(i), pts: [[i * 30 - 30, 0, 2], [i * 30, 0, 2]] }
  }
  const net = { nodes, segs }, land = roadLand(net, streets(net), { natural: () => 1.85, water: () => false })
  const layer = createRoadLayer(land, new THREE.Group(), laneCells())
  const { gravelShare, position } = layer.segGroup('2').children[0].geometry.attributes
  for (const i of [0, position.count - 1]) {
    expect(gravelShare.getX(i)).toBe(0)
    expect(position.getY(i)).toBeCloseTo(1.98)
    expect(Math.abs(position.getZ(i))).toBeCloseTo(TYPES.grus.w / 2)
  }
  expect(gravelShare.array.some(v => v > 0 && v < 1)).toBe(true)
  expect(gravelShare.array.some(v => v === 1)).toBe(true)
})

test('Sköldvik roads reach Hamnvägen from both sides of the former gaps', () => {
  const { way } = planner(L.net.graph)
  for (const id of ['Pekemavägen', 'Svartbäcksvägen']) {
    expect(way({ id, s: 2 }, { id: 'Hamnvägen', s: 3 })).toBeTruthy()
  }
  for (const id of ['n29', 'n119', 'n121', 'n122', 'n100']) expect(segsAt(N, id).length).toBeGreaterThan(1)
})

test('the Drägsby ramp reaches the junction and keeps its motorway lane', () => {
  // (the ramp leaving the E18 by Drägsby, as mapedits.json lays it: to the end of Tjusterby's bridge, its merge node by the motorway there)
  const ramp = Object.values(N.segs).find(s => s.type === 'ramp' && Math.hypot(s.pts[0][0] - 1215.4, s.pts[0][1] - 564.1) < 10)
  expect(ramp?.pts[0][3]).toBeDefined()
  const end = N.nodes[ramp.b]
  // (forked: from its own half of the bridge, beside the node)
  const [ex, ez, ey] = ramp.pts.at(-1)
  expect(Math.hypot(ex - end.x, ez - end.z)).toBeLessThan(1.8)
  expect(ey).toBeCloseTo(end.y, 1)
  expect(segsAt(N, end.id).filter(s => s !== ramp).map(s => s.type).sort()).toEqual(['ramp', 'vag'])
  const shape = L.net.shapes[end.id]
  // The inside bend used to cut through the hill at the ramp mouth. (The ground as drawn: kept under what the road layer
  // lays, roadfloor.js)
  const { floor } = createRoadLayer(L, new THREE.Group())
  for (const [a, b, c] of nodeTriangles(shape)) {
    const [x, z, y] = a.map((v, i) => (v + b[i] + c[i]) / 3)
    if (z < end.z) expect(y - .02).toBeGreaterThan(Math.min(L.height(x, z), floor.at(x, z, .5)))
  }
})

test('a grass verge separates Hornhattulavägen and the E18', () => {
  const road = N.segs.s348, motorway = N.segs.s398
  const gap = Math.min(...road.pts.map(p => nearestOn(motorway.pts, p).d)) - (TYPES[road.type].w + TYPES[motorway.type].w) / 2
  expect(gap).toBeGreaterThan(1.5)
})

test('the Kullo panel clears the houses at the actual junction', () => {
  const env = { at: oldAt, roadD: L.roadD, railD: L.railD, houses: houseList(houses) }
  const signs = placeSigns(SIGNS, L.roads, env)
  expect(signs.length).toBe(SIGNS.length)
  const s = signs.find(q => q.text === 'Kullo')
  expect(Math.hypot(s.x - 485, s.z - 1106)).toBeLessThan(35)
  expect(Math.min(...env.houses.map(h => Math.hypot(s.x - h.x, s.z - h.z) - Math.hypot(h.w, h.d) / 2))).toBeGreaterThan(4)
})

test('rail piers support the track over water and leave a crossing road clear', () => {
  const g = new THREE.Group(), line = Array.from({ length: 41 }, (_, i) => [i * 1.5, 0])
  const roadD = x => Math.max(0, Math.abs(x - 24) - 3)
  bridges({ ...L, height: () => -2, isWater: () => true, railD: () => 0, roadD }, samplesOf(line, () => 8), 5.2, g)
  const piers = g.children.find(o => o.isInstancedMesh)
  expect(piers?.count).toBeGreaterThan(2)
  const m = new THREE.Matrix4()
  for (let i = 0; i < piers.count; i++) {
    piers.getMatrixAt(i, m)
    expect(roadD(m.elements[12])).toBeGreaterThanOrEqual(2)
    expect(m.elements[13] + m.elements[5]).toBeCloseTo(6.7)
  }
})

test('both stations support both platform ends and the building down to the hillside', () => {
  const rail = { S: samplesOf(L.railLine, L.railY) }
  for (const site of [SITES.station, SITES.borgaSt]) {
    const { group } = station(L, rail, site, 'Test', 0xffffff)
    const pos = group.children[0].geometry.attributes.position
    for (const x of [-26, 26, 0]) for (const z of x ? [-5.7, 5.7] : [13.5]) {
      const p = group.localToWorld(new THREE.Vector3(x, 0, z))
      let bottom = 0
      for (let i = 0; i < pos.count; i++) {
        if (Math.abs(pos.getX(i) - x) <= (x ? 2 : 8.3) && Math.abs(pos.getZ(i) - z) < (x ? 1.5 : 4.1)) bottom = Math.min(bottom, pos.getY(i))
      }
      expect(p.y + bottom).toBeLessThanOrEqual(L.height(p.x, p.z))
    }
  }
})

test('Svinövägen crosses the inlet without doubling back or folding the parapets', () => {
  const seg = N.segs.s370
  expect(seg.street).toBe('Svinövägen')
  const pts = seg.pts
  expect(pts.length).toBeGreaterThan(60)
  let water = 0
  for (let i = 1; i < pts.length; i++) {
    const [x, z, y] = pts[i], [px, pz, py] = pts[i - 1]
    // one curve, southwards all the way
    expect(z).toBeGreaterThan(pz)
    expect(Math.abs(y - py)).toBeLessThan(.3)
    expect(y - L.height(x, z)).toBeGreaterThan(0)
    if (L.height(x, z) < -1.5) { water++; expect(y - L.height(x, z)).toBeGreaterThan(1.4) }
    if (i > 1) {
      const [ax, az] = pts[i - 2]
      expect(Math.abs(Math.atan2(x - px, z - pz) - Math.atan2(px - ax, pz - az))).toBeLessThan(.15)
    }
    // clear of Strandgatan once it has left it
    if (i > 15) for (const [qx, qz] of N.segs.s329.pts) expect(Math.hypot(qx - x, qz - z)).toBeGreaterThan(6)
  }
  expect(water).toBeGreaterThan(10)
})
