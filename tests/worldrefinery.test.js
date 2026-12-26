// Headless tests for the Sköldvik oil refinery on the main map (src/world/refinery.js + places.js): the fenced site on
// land, Hamnvägen ending at its gate (no car drives in), no houses in or near it, the ground levelled under it, the
// trees and the road tool kept off it, the entrance sign, and buildRefinery's day / night lifecycle with the gate's
// barriers lifting and the terminal's arms coming down for the Näste trucks.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { mainMap, mainSea, mainTown, mainRoutes, pictureKinds } from '../scripts/lib/mainmap.js'
import { houseGrid } from '../src/world/forest.js'
import { streets } from '../src/world/roadgraph.js'
import { planRefinery, levelRefinery, closeRefineryRoad, clipLanes, signAngle, REF_PAD, REF_BLEND } from '../src/world/refinery.js'
import { laneList } from '../src/world/lanes.js'
import { readFileSync } from 'node:fs'
import { buildRefinery } from '../src/world/places.js'
import { SIGN_W } from '../src/assets/buildings/refinery.js'
import { FLARE_BURN, FLARE_DARK, WORKERS, GATE, HOUSE_CLEAR, BAYS, BAY_X, SHORE_FENCES, STAFF_CARS, YARD, fenceRuns, footprints } from '../src/world/refineryplan.js'
import { hillAt } from '../src/world/refinerygreen.js'
import { MAPS } from '../src/world/scale.js'
import { KIND } from '../src/world/paint.js'
import { DEEP, WALKER, solidGrid } from '../src/world/walk.js'

const M = mainSea(mainMap()), { L, N, places } = M
const plan = planRefinery()
const lev = levelRefinery(M.natural, plan)
const refSign = places.game.refSign
const refSignA = signAngle(refSign, streets(N))
const ptsOf = f => f.rect
  ? (() => { const [x0, z0, x1, z1] = f.rect; return [[(x0 + x1) / 2, (z0 + z1) / 2], [x0, z0], [x1, z0], [x1, z1], [x0, z1], [(x0 + x1) / 2, z0], [x1, (z0 + z1) / 2], [(x0 + x1) / 2, z1], [x0, (z0 + z1) / 2]] })()
  : [[f.x, f.z], ...Array.from({ length: 8 }, (_, k) => [f.x + Math.cos(k * Math.PI / 4) * f.r, f.z + Math.sin(k * Math.PI / 4) * f.r])]

describe('Sköldvik refinery on main', () => {
  test('everything stands on land, off the map\'s roads; the fence on land too but for its harbour corner', () => {
    // (a pool the map has inside the fence is filled in: only the sea counts there)
    const { G, idx } = pictureKinds(M.meta), bySea = (x, z) => { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (idx[Math.floor(z + j - G.z0) * G.w + Math.floor(x + i - G.x0)] === KIND.sea) return true; return false }
    for (const f of plan.footprints()) for (const [x, z] of ptsOf(f)) {
      if (L.sdf(x, z) < 3 && (!plan.inFence(x, z) || bySea(x, z))) throw new Error(`${f.kind} at ${x.toFixed(0)},${z.toFixed(0)} is by the water`)
      if (f.kind !== 'staff' && L.roadD(x, z) < 3) throw new Error(`${f.kind} at ${x.toFixed(0)},${z.toFixed(0)} is on a road`)
    }
    for (const [a, b] of fenceRuns()) for (let t = 0; t <= 1; t += .1) {
      const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t
      expect(L.sdf(x, z)).toBeGreaterThan(-3)
    }
  })

  test('Hamnvägen ends at the gate: no road of the map\'s inside the fence', () => {
    for (const s of Object.values(N.segs)) for (const [x, z] of s.pts) if (plan.inFence(x, z)) throw new Error(`${s.street ?? s.id} runs inside the fence at ${x.toFixed(0)},${z.toFixed(0)}`)
    // (and the road still comes up to the gate)
    const near = Math.min(...Object.values(N.segs).flatMap(s => s.pts.map(([x, z]) => Math.hypot(x - GATE.end[0], z - GATE.end[1]))))
    expect(near).toBeLessThan(2)
    // closing it twice changes nothing
    const n = Object.keys(N.segs).length
    closeRefineryRoad(N)
    expect(Object.keys(N.segs).length).toBe(n)
  })

  test('the end of Hamnvägen comes down to the level of the forecourt it runs out on, with no step on the way', () => {
    // (on a copy with the road still whole)
    const y = lev.refH + .12, net = structuredClone(M.base)
    closeRefineryRoad(net, y)
    const s = Object.values(net.segs).find(q => q.street === 'Hamnvägen' && [q.pts[0], q.pts.at(-1)].some(p => Math.hypot(p[0] - GATE.end[0], p[1] - GATE.end[1]) < 2))
    const P = Math.hypot(s.pts[0][0] - GATE.end[0], s.pts[0][1] - GATE.end[1]) < 2 ? s.pts : [...s.pts].reverse()
    expect(P[0][2]).toBeCloseTo(y, 6)
    for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d > .05) expect(Math.abs(P[i][2] - P[i - 1][2]) / d).toBeLessThan(.16) }
  })

  test('what is paved before the gate is level, off the road and the fence, and its cars stand in their bays', () => {
    for (const [x0, z0, x1, z1] of YARD) for (let x = x0; x <= x1; x += .5) for (let z = z0; z <= z1; z += .5) {
      expect(lev.height(x, z)).toBeCloseTo(lev.refH, 6)
      expect(plan.onYard(x, z)).toBe(true)
      if (x < GATE.x) expect(plan.inFence(x, z)).toBe(false)
      expect(L.roadD(x, z)).toBeGreaterThan(-.2)
    }
    for (const c of STAFF_CARS) expect(plan.onYard(c.x, c.z, -1.5)).toBe(true)
    expect(plan.onYard(748, 1545)).toBe(false)
  })

  test('nobody walks along the shore to the ship: the fences run out into deep water on both sides of the jetty', () => {
    // every place a walker reaches from (x, z), in steps of STEP, on the ground as levelled
    const STEP = .5, [X0, Z0, X1, Z1] = [860, 1330, 1000, 1770], W = (X1 - X0) / STEP
    const reach = (solids, x, z) => {
      const S = solidGrid(solids), seen = new Uint8Array(W * (Z1 - Z0) / STEP), at = (i, j) => j * W + i, todo = [[(x - X0) / STEP, (z - Z0) / STEP]]
      while (todo.length) {
        const [i, j] = todo.pop(), px = X0 + i * STEP, pz = Z0 + j * STEP
        if (i < 0 || j < 0 || i >= W || pz >= Z1 || seen[at(i, j)]) continue
        if (lev.height(px, pz) < -DEEP || plan.inFence(px, pz) || S.hit(px, pz, WALKER.r)) continue
        seen[at(i, j)] = 1
        todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1])
      }
      return (qx, qz) => !!seen[at(Math.round((qx - X0) / STEP), Math.round((qz - Z0) / STEP))]
    }
    const ends = SHORE_FENCES.flat()
    const all = plan.solids(), open = all.filter(s => !ends.some(([, z]) => s.z === z))
    // (from the south to the cape by the ship's bow, from the north to the jetty's foot)
    for (const [x, z, qx, qz] of [[935, 1696, 960, 1588], [940, 1362, 975, 1470]]) {
      const shut = reach(all, x, z), was = reach(open, x, z)
      expect(shut(x, z)).toBe(true)
      expect(was(qx, qz)).toBe(true)
      for (const [px, pz] of [[960, 1588], [975, 1470], [940, 1640]]) expect(shut(px, pz)).toBe(false)
    }
  })

  test('no lane or dirt track runs across the site; those outside it are kept', () => {
    const raw = laneList(JSON.parse(readFileSync(M.meta && new URL('../public/map/main/' + M.meta.lanes, import.meta.url), 'utf8')))
    const inside = l => l.pts.some(([x, z]) => plan.inFence(x, z))
    expect(raw.some(inside)).toBe(true)
    const clipped = clipLanes(raw, plan)
    expect(clipped.some(inside)).toBe(false)
    const far = l => l.pts.every(([x, z]) => plan.distToPlant(x, z) > 10)
    expect(clipped.filter(far).length).toBe(raw.filter(far).length)
    for (const l of clipped) expect(l.pts.length).toBeGreaterThan(1)
  })

  test('no house in the site or within HOUSE_CLEAR of its fence', () => {
    const town = mainTown(M)
    expect(town.houses.length).toBeGreaterThan(100)
    for (const h of town.houses) {
      const d = plan.distToPlant(h.x, h.z) - Math.max(h.w ?? 0, h.d ?? 0) / 2
      if (d < HOUSE_CLEAR) throw new Error(`a house at ${h.x.toFixed(0)},${h.z.toFixed(0)} is ${d.toFixed(1)} from the refinery`)
    }
  })

  test('levelRefinery flattens the site under all that stands there, with its green hills between, and leaves the far ground and the sea alone', () => {
    expect(lev.refH).toBeGreaterThanOrEqual(2)
    for (const f of plan.footprints()) if (f.kind !== 'staff') for (const [x, z] of ptsOf(f)) expect(Math.abs(lev.height(x, z) - lev.refH)).toBeLessThan(1e-6)
    for (const [x0, z0, x1, z1] of [plan.box]) for (let x = x0; x <= x1; x += 9) for (let z = z0; z <= z1; z += 9) if (plan.inFence(x, z)) expect(lev.height(x, z)).toBeCloseTo(lev.refH + hillAt(x, z), 6)
    const [x0, , , z1] = plan.box
    for (const [x, z] of [[x0 - REF_PAD - REF_BLEND - 20, z1 + 40], [500, 500]]) expect(lev.height(x, z)).toBe(M.natural(x, z))
    // (never raised out of the sea outside the fence)
    for (let x = 960; x < 1010; x += 4) for (let z = 1400; z < 1700; z += 4) if (!plan.inFence(x, z) && M.natural(x, z) <= 0) expect(lev.height(x, z)).toBeLessThanOrEqual(0)
  })

  test('the workers all stand on the map, the ground ones on the pad', () => {
    const spots = plan.workers(lev.height)
    expect(spots).toHaveLength(WORKERS.length)
    for (const s of spots) {
      expect(s.x).toBeGreaterThan(MAPS.main.x0); expect(s.x).toBeLessThan(MAPS.main.x1)
      expect(s.y).toBeGreaterThanOrEqual(lev.refH - 1e-6)
      if (s.on === 'ground') { expect(plan.inFence(s.x, s.z)).toBe(true); expect(Math.abs(s.y - lev.refH)).toBeLessThan(1e-6) }
    }
  })

  test('the entrance sign stands on land, clear of the roads, its posts behind it', () => {
    const ux = Math.cos(refSignA), uz = -Math.sin(refSignA)
    for (let u = -SIGN_W / 2; u <= SIGN_W / 2; u += 1) {
      const x = refSign[0] + u * ux, z = refSign[1] + u * uz
      expect(L.sdf(x, z)).toBeGreaterThan(0)
      expect(L.roadD(x, z)).toBeGreaterThan(3)
      expect(plan.inFence(x, z)).toBe(false)
    }
    const px = refSign[0] + Math.sin(refSignA) * -.35, pz = refSign[1] + Math.cos(refSignA) * -.35
    expect(L.roadD(px, pz)).toBeGreaterThan(L.roadD(refSign[0], refSign[1]))
  })

  test('clearances keep trees and the road tool off the whole site, but not off the road to the gate', () => {
    const hg = houseGrid(plan.clearances(refSign, refSignA))
    for (const t of plan.tanks) expect(hg.free(t.x, t.z, 0)).toBe(false)
    for (const u of plan.units) expect(hg.free(u.x, u.z, 0)).toBe(false)
    for (const b of plan.buildings) expect(hg.free(b.x, b.z, 0)).toBe(false)
    const [x0, z0, x1, z1] = plan.box
    for (let x = x0; x <= x1; x += 5) for (let z = z0; z <= z1; z += 5) if (plan.inFence(x, z)) expect(hg.free(x, z, 0)).toBe(false)
    expect(hg.free(plan.staff[0], plan.staff[1], 0)).toBe(false)
    expect(hg.free(500, 500, 0)).toBe(true)
  })

  test('first person: the fence and the gate stop the walker; everything standing is solid', () => {
    const solids = plan.solids()
    const hit = (x, z) => solids.some(s => s.r ? Math.hypot(x - s.x, z - s.z) < s.r : (() => { const c = Math.cos(s.a), sn = Math.sin(s.a), dx = x - s.x, dz = z - s.z, u = dx * c - dz * sn, v = dx * sn + dz * c; return Math.abs(u) <= s.w / 2 && Math.abs(v) <= s.d / 2 })())
    // (a walker going in from the west across the fence, or through the gate, is stopped)
    for (const z of [1450, 1500, GATE.z - GATE.lane, GATE.z + GATE.lane, 1650]) {
      let stopped = false
      for (let x = GATE.x - 6; x < GATE.x + 8; x += .1) if (hit(x, z)) { stopped = true; break }
      expect(stopped).toBe(true)
    }
    for (const t of plan.tanks) expect(hit(t.x, t.z)).toBe(true)
  })
})

describe('Näste\'s tankers', () => {
  const routes = mainRoutes(M)
  const away = (f, x, z) => { if (!f.rect) return Math.hypot(x - f.x, z - f.z) - f.r; const [x0, z0, x1, z1] = f.rect; return Math.max(x0 - x, x - x1, z0 - z, z - z1) }
  test('a way out from each bay through the gate\'s out lane to the board\'s edge, and back in by its in lane', () => {
    expect(routes.naste).toHaveLength(BAYS.length)
    expect(routes.nasteHem).toHaveLength(BAYS.length)
    const F = footprints()
    const check = (P, bz, out) => {
      // (it starts, or ends, at its bay)
      const [x, z] = out ? [P.x[0], P.z[0]] : [P.x[P.n - 1], P.z[P.n - 1]]
      expect(Math.hypot(x - BAY_X, z - bz)).toBeLessThan(1)
      // (it crosses the fence's line at the gate, in its own lane, and runs through nothing standing on the site)
      const lane = GATE.z + (out ? -1 : 1) * GATE.lane
      let crossed = 0
      for (let i = 1; i < P.n; i++) {
        if ((P.x[i - 1] - GATE.x) * (P.x[i] - GATE.x) <= 0 && Math.abs(P.z[i] - GATE.z) < 15) { crossed++; expect(Math.abs(P.z[i] - lane)).toBeLessThan(1) }
        if (plan.inFence(P.x[i], P.z[i])) for (const f of F) if (away(f, P.x[i], P.z[i]) < -.3) throw new Error(`a Näste truck drives through the ${f.kind} ${f.name ?? ''} at ${P.x[i].toFixed(1)},${P.z[i].toFixed(1)}`)
      }
      expect(crossed).toBe(1)
      expect(out ? P.edgeOut : P.edgeIn).toBe(true)
    }
    routes.naste.forEach((P, i) => check(P, BAYS[i], true))
    routes.nasteHem.forEach((P, i) => check(P, BAYS[i], false))
  })
})

describe('buildRefinery', () => {
  const scene = new THREE.Scene(), emitters = []
  const emit = { add: cfg => { const e = { on: true, ...cfg }; emitters.push(e); return e } }
  const ref = buildRefinery(scene, plan, lev.height, emit, { sign: { at: refSign, a: refSignA } })

  test('builds all of it in a few meshes, with its emitters', () => {
    expect(ref.group.name).toBe('refinery')
    expect(scene.children).toContain(ref.group)
    let meshes = 0
    ref.group.traverse(o => { if (o.isMesh) meshes++ })
    // (the parked cars before the gate are eight of them)
    expect(meshes).toBeLessThan(90)
    // (each flare's smoke and sparks, the stack, the crude unit's heater, the cooling tower's steam)
    expect(emitters).toHaveLength(7)
    expect(ref.smokes).toHaveLength(3)
    expect(ref.flares).toHaveLength(2)
    // (one light for both)
    const lights = []
    ref.group.traverse(o => { if (o.isLight) lights.push(o) })
    expect(lights).toEqual([ref.glow])
  })

  test('day and night: the workers, the flare and its glow, frozen under reduced motion', () => {
    ref.update(10, 0, false)
    expect(ref.crew.visible).toBe(true)
    for (const f of ref.flares) {
      expect(f.fire.group.visible).toBe(false)
      expect(f.smoke.on).toBe(true)
      expect(f.sparks.on).toBe(false)
    }
    expect(ref.glow.intensity).toBe(0)
    expect(ref.burning.flame).toBe(0)
    expect(ref.pools.visible).toBe(false)
    ref.update(10.1, 1, false)
    // (the pools of light under the lamps come on)
    expect(ref.pools.visible).toBe(true)
    expect(ref.pools.material.opacity).toBeGreaterThan(.1)
    expect(ref.crew.visible).toBe(false)
    // (the flares in turn, the light at the one that burns, the same one light all along)
    const turn = FLARE_BURN + FLARE_DARK
    for (const [k, i] of [[0, 0], [1, 1], [2, 0]]) {
      ref.update(k * turn + 60, 1, false)
      ref.flares.forEach((f, j) => { expect(f.fire.group.visible).toBe(j === i); expect(f.sparks.on).toBe(j === i); expect(f.smoke.on).toBe(true) })
      expect(ref.glow.intensity).toBeGreaterThan(0)
      expect([ref.glow.position.x, ref.glow.position.z]).toEqual(plan.flares[i])
      expect(ref.burning).toEqual({ i, flame: 1 })
      // (between two turns: dark)
      ref.update(k * turn + FLARE_BURN + FLARE_DARK / 2, 1, false)
      for (const f of ref.flares) expect(f.fire.group.visible).toBe(false)
      expect(ref.glow.intensity).toBe(0)
      expect(ref.glow.visible).toBe(true)
    }
    // (reduced motion: the first burns, still, whatever the time)
    ref.update(5, 1, true)
    const g1 = ref.glow.intensity
    expect(g1).toBeGreaterThan(0)
    ref.update(turn + 50, 1, true)
    expect(ref.glow.intensity).toBe(g1)
    expect(ref.flares.map(f => f.fire.group.visible)).toEqual([true, false])
  })

  test('a truck at the gate lifts its lane\'s barrier, and one at a bay brings its loading arm down', () => {
    const [inArm, outArm] = ref.gate.arms
    const truck = new THREE.Object3D()
    truck.position.set(inArm.x - 6, 0, inArm.z)
    let t = 100
    for (let k = 0; k < 20; k++) ref.update(t += .05, 0, false, [truck])
    expect(inArm.pivot.rotation.z).toBeGreaterThan(1.3)
    expect(outArm.pivot.rotation.z).toBeLessThan(.01)
    // (it goes on; the barrier comes down again)
    truck.position.set(BAY_X, 0, BAYS[2])
    for (let k = 0; k < 60; k++) ref.update(t += .05, 0, false, [truck])
    expect(inArm.pivot.rotation.z).toBeLessThan(.01)
    ref.terminal.arms.forEach((a, i) => { expect(a.down.visible).toBe(i === 2); expect(a.up.visible).toBe(i !== 2) })
    // (no trucks: all stowed)
    ref.update(t += .05, 0, false, [])
    for (const a of ref.terminal.arms) expect(a.down.visible).toBe(false)
  })
})
