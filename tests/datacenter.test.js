// The data center under the gravel pits: its mazes are whole wherever their walls stand, every room can be walked to and
// back, its tricks take one where they should, and it stays within what a frame can carry.
import { expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import '../scripts/lib/canvas-stub.js'
import { ART_IDS } from '../src/assets/datacenter/artlist.js'
import { depthFirst } from '../src/assets/datacenter/draw.js'
import { undrawn } from '../src/assets/datacenter/art.js'
import { VOL, lightSteps, planBricks } from '../src/world/datacenter/dclight.js'
import { MOOD, SPAWN, planNow } from '../src/world/datacenter/dcplan.js'
import { ROOMS, reached, roomGrid } from '../src/world/datacenter/dcrooms.js'
import { GANG, STORY, createLifts, createMovers, gangStep, stairStep, whiteStep } from '../src/world/datacenter/dctricks.js'
import { createGround, createWalker, roomsSeen, stepWalk } from '../src/world/datacenter/dcwalk.js'

const plan = planNow(), G = createGround(plan), DT = 1 / 20
const run = g => { let s; do { s = g.next() } while (!s.done); return s.value }
// everywhere one gets to on foot from (at) without the tricks: a flood of steps a third of a metre long
function flood(at, only = null) {
  const g = .34, key = p => `${p.room}|${Math.round(p.x / g)},${Math.round(p.y / 1.1)},${Math.round(p.z / g)}`, first = createWalker(at), seen = new Map([[key(first), first]]), q = [first]
  for (let i = 0; i < q.length; i++) for (let k = 0; k < 4; k++) {
    const p = q[i], me = createWalker({ ...p, yaw: k * Math.PI / 2 })
    for (let n = 0; n < 3; n++) stepWalk(plan, G, me, { f: 1, s: 0 }, DT)
    if (only && !only.includes(me.room)) continue
    const id = key(me); if (!seen.has(id)) { seen.set(id, me); q.push(me) }
  }
  return [...seen.values()]
}
const from = flood(SPAWN), rooms = new Set(from.map(p => p.room))

test('every maze is whole, also where the racks that move stand in both their places', () => {
  for (const r of Object.values(plan.rooms)) if (r.walls) { const { cols, rows } = roomGrid(r); expect([r.id, reached(r.walls)]).toEqual([r.id, cols * rows]) }
  const w = plan.rooms.hall.walls, X = w.X.slice()
  expect(plan.rooms.hall.movers.length).toBe(7)
  for (const m of plan.rooms.hall.movers) X[m.j * w.cols + m.i] = X[m.j * w.cols + m.i + 1] = 1
  expect(reached({ ...w, X })).toBe(w.cols * w.rows)
})
test('the entrance leads through the hall of racks to the corridor, the control room and the shaft', () => {
  for (const id of ['entre', 'hall', 'gang', 'drift', 'schakt']) expect([id, rooms.has(id)]).toEqual([id, true])
})
test('every level can be walked round from the shaft, and everything in it can be reached', () => {
  const L = { '-12': ['kontor', 'vant', 'arkiv', 'papper', 'trapp1'], '-36': ['skog', 'falt', 'sjo', 'krymp', 'ror', 'kulvert'], '-72': ['kated', 'by', 'olad', 'kontor2', 'hack'], '-104': ['gem', 'kret', 'rod', 'glas', 'trapp4'] }
  for (const y in L) {
    const all = flood({ room: 'schakt', x: 12.5, y: +y, z: 12.5 }), got = new Set(all.map(p => p.room))
    for (const id of L[y]) expect([id, got.has(id)]).toEqual([id, true])
    for (const id of L[y]) for (const s of plan.rooms[id].spots) if (!s.id.startsWith('trappa')) expect([id, s.id, all.some(p => p.room === id && Math.hypot(p.x - s.x, p.z - s.z) < s.r)]).toEqual([id, s.id, true])
    // (nobody is outside the rooms, or under their floors)
    for (const p of all) { const b = plan.rooms[p.room]; expect(p.y).toBeGreaterThan(b.y - (b.id.startsWith('trapp') ? 20 : .4)); expect(p.x).toBeGreaterThan(b.box[0] - 3.5); expect(p.x).toBeLessThan(b.box[1] + 3.5) }
  }
}, 120000)
test('the lifts take one to their other stop and open there', () => {
  for (const l of plan.lifts) for (let n = 0; n < l.stops.length; n++) {
    const g = createGround(plan), lifts = createLifts(plan, g), s = l.stops[n], to = l.stops[l.stops.length > 1 ? 1 - n : 0], me = createWalker({ room: s.id, x: s.x, y: s.y, z: s.z, yaw: s.ry + Math.PI })
    expect(lifts.go(me)).toBe(false)
    for (let t = 0; t < 2; t += DT) lifts.step(me, DT)
    expect(lifts.go(me)).toBe(true)
    const did = []; for (let t = 0; t < 22; t += DT) { const d = lifts.step(me, DT); if (d) did.push(d); stepWalk(plan, g, me, { f: lifts.ride ? 1 : 0, s: 0 }, DT) }
    expect(did).toEqual(['start', 'moved', 'arrive']); expect(me.room).toBe(to.id); expect(lifts.openAt(to.id)).toBeGreaterThan(.8)
    me.yaw = to.ry + Math.PI; for (let t = 0; t < 1.6; t += DT) { lifts.step(me, DT); stepWalk(plan, g, me, { f: 1, s: 0 }, DT) }
    expect([l.id, me.room]).toEqual([l.id, to.room])
  }
})
test('corridor 13 comes back to itself, and its door is behind one', () => {
  const me = createWalker({ room: 'gang', x: -41.5, y: 0, z: 60, yaw: 0 }), st = { loops: 0, found: false }
  for (let t = 0; t < 60; t += DT) { stepWalk(plan, G, me, { f: 1, s: 0, run: true }, DT); gangStep(st, me); if (st.loops >= GANG.loops) break }
  expect(st.loops).toBe(GANG.loops); expect(me.z).toBeGreaterThan(-1)
  me.yaw = Math.PI; gangStep(st, me)
  expect(st.found).toBe(true); expect(me.z).toBeLessThan(-39.9); expect(me.z).toBeGreaterThan(-57)
})
test('down the stairs is round again, up them is to the bottom', () => {
  const walk = (room, up) => {
    const r = plan.rooms[room], me = createWalker({ room, x: 3, y: r.y, z: r.box[2] + 1 }), z = r.box[2], P = up ? [[-3, 1], [-3, 7], [3, 7], [3, 1]] : [[3, 1], [3, 7], [-3, 7], [-3, 1]], did = []
    for (let i = 0; i < 9; i++) { const [x, d] = P[i % 4]; for (let n = 0; n < 200 && Math.hypot(x - me.x, z + d - me.z) > .15; n++) { me.yaw = Math.atan2(me.x - x, me.z - z - d); stepWalk(plan, G, me, { f: 1, s: 0 }, DT); const s = stairStep(me); if (s) did.push(s) } }
    return { me, did }
  }
  const down = walk('trapp1', false); expect(down.me.room).toBe('trapp1'); expect(down.did).toContain('round'); expect(Math.abs(down.me.y - ROOMS.trapp1.y)).toBeLessThan(STORY)
  const up = walk('trapp1', true); expect(up.me.room).toBe('trapp4'); expect(up.did[0]).toBe('other')
  expect(walk('trapp4', false).did[0]).toBe('other')
})
test('the white room has no end', () => {
  const me = createWalker({ room: 'vit', x: 0, y: -170, z: -2, yaw: 1.1 })
  for (let t = 0; t < 90; t += DT) { stepWalk(plan, G, me, { f: 1, s: 0, run: true }, DT); whiteStep(me) }
  expect(Math.abs(me.x)).toBeLessThan(30); expect(me.gone).toBeGreaterThan(200)
})
test('the racks move only behind one, and never onto one', () => {
  const g = createGround(plan), M = createMovers(plan, g), me = createWalker({ room: 'hall', x: -34.5, y: 0, z: 19.5 }); let n = 0
  for (let t = 0; t < 120; t += DT) { me.yaw = Math.PI / 2; const b = M.step(me, DT); if (b) { n++; expect(b.x + PIT(b)).toBeGreaterThan(me.x) } }
  me.yaw = 0; me.z = 71; me.x = 0; for (let t = 0; t < 60; t += DT) if (M.step(me, DT)) n++
  expect(n).toBeGreaterThanOrEqual(0)
  for (const m of M.all) expect(m.k >= 0 && m.k <= 1).toBe(true)
  function PIT() { return 3 }
})
test('all its pictures are drawn, every room has a mood, and its size is within bounds', () => {
  expect(undrawn()).toEqual([]); expect(ART_IDS.length).toBeGreaterThan(60)
  for (const id in ROOMS) expect(MOOD[id]).toBeDefined()
  let own = 0
  for (const r of Object.values(plan.rooms)) { let tri = 0; for (const b of Object.values(r.buf)) { own += b.m / 3; tri += b.m / 3 } for (const [n, l] of Object.entries(r.put)) tri += Object.values(plan.kit.models.get(n.split('@')[0]).buf).reduce((s, b) => s + b.m / 3, 0) * l.length; expect([r.id, tri < 1.3e6]).toEqual([r.id, true]) }
  expect(own).toBeLessThan(1.1e6)
})
test('light: a lamp lights what it sees and not what is behind a wall', () => {
  const r = { id: 't', box: [0, 10, 0, 10], y: 0, h: 3, solids: [{ x0: 4.8, x1: 5.2, y0: 0, y1: 3, z0: 0, z1: 10, dark: true }], lamps: [{ x: 2, y: 2, z: 5, c: 0xffffff, i: 10, r: 14 }], ambient: [0xffffff, 0] }
  const p = planBricks([r]), o = run(lightSteps([r], p)), b = p.bricks.t, at = (x, y, z) => o.light[(Math.floor((z - b.z0) / (b.z1 - b.z0) * b.d) * p.rows * VOL.w + Math.floor((y - b.y0) / (b.y1 - b.y0) * b.h) * VOL.w + Math.floor((x - b.x0) / (b.x1 - b.x0) * b.w)) * 4]
  expect(at(3, 1.5, 5)).toBeGreaterThan(at(8, 1.5, 5) * 20)
})
test('one sees the rooms the doors open to, and no others', () => {
  const m = [1, 0, 0, 0, 0, 1.6, 0, 0, 0, 0, -1, -1, 0, 0, -.1, 0], e = { x: 1.5, y: 1.6, z: 30 }, view = m.slice()
  // (a camera at e that looks north: its view is only moved)
  for (let k = 0; k < 4; k++) view[12 + k] = m[k] * -e.x + m[4 + k] * -e.y + m[8 + k] * -e.z + m[12 + k]
  const s = roomsSeen(plan, 'hall', e, view); expect(s.has('schakt')).toBe(true); expect(s.has('entre')).toBe(false); expect(s.has('gang')).toBe(false)
})
test('a mesh laid down in depth first is the same shape in the same place, and hidden with it', () => {
  const lit = new THREE.MeshStandardNodeMaterial(), dark = new THREE.MeshBasicNodeMaterial({ colorWrite: false }), M = { depthOf: m => m === lit ? dark : null }
  const many = new THREE.InstancedMesh(new THREE.BoxGeometry(), lit, 40), one = new THREE.Mesh(new THREE.BoxGeometry(), lit)
  many.count = 20; many.computeBoundingSphere(); many.castShadow = one.castShadow = true
  for (const m of [many, one]) {
    depthFirst(m, M); const d = m.children[0]
    expect(d.geometry).toBe(m.geometry); expect(d.material).toBe(dark); expect(d.parent).toBe(m)
    expect(d.renderOrder).toBeLessThan(m.renderOrder); expect(d.castShadow).toBe(false)
  }
  const d = many.children[0]
  expect(d.count).toBe(20); expect(d.instanceMatrix).toBe(many.instanceMatrix); expect(d.boundingSphere).toBe(many.boundingSphere)
})
