// Headless tests for Sköldvik refinery's plan (src/world/refineryplan.js, issue #29), in its own frame: everything
// stands on the refinery's ground, clear of each other, and the pipe racks run between the parts they join. Where it
// lies on the main map (clear of the shore, the roads and the houses) is in worldrefinery.test.js.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { SITES } from '../src/world/land.js'
import { inPoly } from '../src/world/geo.js'
import {
  FENCE, GATE, GUARD, BAR_NEAR, ARM, TERMINAL, BAYS, BAY_X, CANOPY, PARKING, BUNDS, CRUDE, PRODUCT, TANKS, SPHERES, BULLETS, UNITS, STACKS, RACKS, RACK_W, ROADS,
  BUILDINGS, CONTROL, CONTROL_FLOORS, FLOOR_H, rackRuns, loopOf, rackPipes, footprints, workerSpots, tankFloor, workersOut, flareLook, flareTurn, FLARES, FLARE_BURN, FLARE_DARK, FLARE_FADE, FLARE_BASE,
  fenceRuns, inFence, unitHut, barStep, bundFloor, STAFF, STAFF_LOT, MAST_H,
} from '../src/world/refineryplan.js'
import { workers, worker, WORKER_H, WORKER_SCALE, POSES } from '../src/assets/people/worker.js'
import { MAT, merge, mesh } from '../src/world/kit.js'
import { SIGN_W, flareFlame, flareStack, FLARE_H, FLAME_LAYERS, tankFarm, sphereSet as spheres, stack as stackModel, PROCESS_PIPES, TRACK_Y, TRACK_Z, TRACK_X, HEATER, rack, processUnits, COLUMNS, pipeRack, floatTank, coneTank, sphereSet, bunds, steelFrame, stack, lightMast } from '../src/assets/buildings/refinery.js'
import { unitParts, buildingParts, terminalModel, jettyModel, WINDOW_TILT, bulletParts, SHIP_SIDE } from '../src/assets/buildings/refinerysite.js'
import { hangingFlag } from '../src/assets/buildings/flag.js'
import { gateModel, yardModel } from '../src/assets/buildings/refinerygate.js'

const onGround = (x, z) => inPoly(x, z, FENCE)
// points round a footprint's edge
const edge = f => {
  const P = []
  for (let k = 0; k < 48; k++) {
    if (f.rect) { const [x0, z0, x1, z1] = f.rect, t = (k % 12) / 12, s = k / 12 | 0; P.push(s === 0 ? [x0 + t * (x1 - x0), z0] : s === 1 ? [x1, z0 + t * (z1 - z0)] : s === 2 ? [x1 - t * (x1 - x0), z1] : [x0, z1 - t * (z1 - z0)]) }
    else P.push([f.x + Math.cos(k / 48 * 2 * Math.PI) * f.r, f.z + Math.sin(k / 48 * 2 * Math.PI) * f.r])
  }
  return P
}
// how far a point is outside a footprint (negative inside)
const away = (f, x, z) => {
  if (!f.rect) return Math.hypot(x - f.x, z - f.z) - f.r
  const [x0, z0, x1, z1] = f.rect, dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1)
  return dx || dz ? Math.hypot(dx, dz) : -Math.min(x - x0, x1 - x, z - z0, z1 - z)
}
// how far a point is from the site's roads' edges (negative on one)
const offRoad = (x, z) => Math.min(...ROADS.flatMap(r => r.pts.slice(1).map((b, i) => {
  const a = r.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) - r.w / 2
})))
const F = footprints()
const boxOf = o => new THREE.Box3().setFromObject(o)

describe('Sköldvik refinery plan', () => {
  test('a big site: many tanks in bunds by the shore, many process units in lines, reaching far south', () => {
    const zs = FENCE.map(p => p[1]), xs = FENCE.map(p => p[0])
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(300)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(180)
    expect(TANKS.length).toBeGreaterThanOrEqual(30)
    expect(CRUDE.length).toBeGreaterThanOrEqual(6)
    expect(UNITS.length).toBeGreaterThanOrEqual(14)
    // (crude tanks the biggest, every tank lower than it is wide)
    expect(Math.min(...CRUDE.map(t => t.r))).toBeGreaterThan(Math.max(...PRODUCT.map(t => t.r)) - .01)
    for (const t of TANKS) expect(t.h).toBeLessThan(2.5 * t.r)
    // (the process units stand in rows: few distinct x's in the north line, few z's in the south)
    const north = UNITS.filter(u => u.z < 1540), south = UNITS.filter(u => u.z > 1540)
    expect(new Set(north.map(u => u.x)).size).toBe(2)
    expect(new Set(south.map(u => u.z)).size).toBe(2)
    // (every tank in its bund)
    for (const t of TANKS) { const [x0, z0, x1, z1] = BUNDS[t.bund].rect; expect(t.x - t.r).toBeGreaterThan(x0); expect(t.x + t.r).toBeLessThan(x1); expect(t.z - t.r).toBeGreaterThan(z0); expect(t.z + t.r).toBeLessThan(z1) }
  })

  test('everything stands inside the fence, and off the site\'s roads', () => {
    for (const f of F) for (const [x, z] of edge(f)) {
      if (!onGround(x, z)) throw new Error(`${f.kind} at ${x.toFixed(1)},${z.toFixed(1)} is outside the fence`)
      if (f.kind !== 'guard' && offRoad(x, z) < 0) throw new Error(`${f.kind} ${f.name ?? f.i ?? ''} at ${x.toFixed(1)},${z.toFixed(1)} stands on a road`)
    }
    for (const r of ROADS) for (const [x, z] of r.pts) expect(inFence(x, z) || x === GATE.x).toBe(true)
  })

  test('nothing stands on anything else', () => {
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j]
      const deep = Math.max(...edge(b).map(([x, z]) => -away(a, x, z)), ...edge(a).map(([x, z]) => -away(b, x, z)))
      if (deep > 0) throw new Error(`${a.kind} ${a.name ?? a.i ?? ''} and ${b.kind} ${b.name ?? b.i ?? ''} overlap by ${deep.toFixed(2)}`)
    }
    // the tanks keep apart in their bunds
    for (let i = 0; i < TANKS.length; i++) for (let j = i + 1; j < TANKS.length; j++) {
      const a = TANKS[i], b = TANKS[j]
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r + 2.5)
    }
  })

  test('the fence goes all the way round, but for the gate\'s gap on the west', () => {
    const runs = fenceRuns(), len = runs.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)
    let all = 0
    for (let i = 0; i < FENCE.length; i++) { const a = FENCE[i], b = FENCE[(i + 1) % FENCE.length]; all += Math.hypot(b[0] - a[0], b[1] - a[1]) }
    expect(all - len).toBeCloseTo(GATE.z1 - GATE.z0, 3)
    // (the gap: on the west edge, x GATE.x, both lanes and the guard house in it)
    for (const [a, b] of runs) if (a[0] === GATE.x && b[0] === GATE.x) for (const z of [a[1], b[1]]) expect(z <= GATE.z0 + 1e-9 || z >= GATE.z1 - 1e-9).toBe(true)
    expect(GATE.z - GATE.lane - 1.8).toBeGreaterThan(GATE.z0); expect(GATE.z + GATE.lane + 1.8).toBeLessThan(GATE.z1)
    expect(Math.abs(GUARD.z - GATE.z)).toBeLessThan(.01); expect(GUARD.d).toBeLessThan(2 * GATE.lane - 3)
    // (a barrier on each lane, its arm across it)
    expect(GATE.bar.in).toBeGreaterThan(GATE.x); expect(GATE.bar.out).toBeGreaterThan(GATE.x)
    expect(ARM).toBeGreaterThan(GATE.lane)
  })

  test('the truck terminal: six bays under the canopy, parking beside it, all inside the fence', () => {
    expect(BAYS.length).toBe(6)
    const [x0, z0, x1, z1] = TERMINAL.rect
    for (const z of BAYS) { expect(z).toBeGreaterThan(CANOPY[1]); expect(z).toBeLessThan(CANOPY[3]); expect(BAY_X).toBeGreaterThan(CANOPY[0]); expect(BAY_X).toBeLessThan(CANOPY[2]) }
    for (let i = 1; i < BAYS.length; i++) expect(BAYS[i] - BAYS[i - 1]).toBeGreaterThan(5)
    for (const [a, b, c, d] of [TERMINAL.rect, CANOPY, ...PARKING]) for (const [x, z] of [[a, b], [c, b], [c, d], [a, d]]) expect(inFence(x, z)).toBe(true)
    expect(PARKING.length).toBeGreaterThanOrEqual(4)
    for (const f of F) for (const [x, z] of edge(f)) if (x > x0 && x < x1 && z > z0 && z < z1) throw new Error(`${f.kind} stands on the terminal's apron`)
  })

  test('the buildings: a three-storey control house, a canteen, halls, a workshop, a fire station, a lab and the units\' own small houses', () => {
    expect(CONTROL.kind).toBe('control')
    expect(CONTROL.h).toBeCloseTo(CONTROL_FLOORS * FLOOR_H, 6)
    expect(CONTROL_FLOORS).toBe(3)
    for (const k of ['canteen', 'hall', 'workshop', 'fire', 'lab', 'office', 'substation', 'hut']) expect(BUILDINGS.some(b => b.kind === k)).toBe(true)
    // every unit has its small control house just outside it
    for (const u of UNITS) {
      const h = unitHut(u), d = Math.max(Math.abs(h.x - u.x) - u.w / 2, Math.abs(h.z - u.z) - u.d / 2)
      expect(d).toBeLessThan(4)
    }
  })

  test('the staff car park stays outside the fence, by the gate', () => {
    const [cx, cz] = STAFF, [x0, z0, x1, z1] = STAFF_LOT
    for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) expect(inFence(x, z)).toBe(false)
    expect(Math.hypot(cx - GATE.x, cz - GATE.z)).toBeLessThan(40)
  })

  test('the big sign stands off the staff car park and clear of the plant and the fence', () => {
    const [sx, sz] = SITES.refSign, a = SITES.refSignA, ux = Math.cos(a), uz = -Math.sin(a)
    const lot = { rect: STAFF_LOT }
    for (let t = -SIGN_W / 2; t <= SIGN_W / 2; t += .5) {
      const x = sx + t * ux, z = sz + t * uz
      expect(away(lot, x, z)).toBeGreaterThan(1)
      expect(inFence(x, z)).toBe(false)
      for (const f of F) expect(away(f, x, z)).toBeGreaterThan(1)
    }
  })

  test('the pipe racks run at right angles inside the fence, through nothing, and end at what they join', () => {
    for (const rack of RACKS) {
      const runs = rackRuns(rack.path)
      for (const r of runs) {
        expect(r.from[0] === r.to[0] || r.from[1] === r.to[1]).toBe(true)
        for (let s = 0; s <= r.len; s += 1) {
          const t = s / r.len, x = r.from[0] + (r.to[0] - r.from[0]) * t, z = r.from[1] + (r.to[1] - r.from[1]) * t
          if (!onGround(x, z)) throw new Error(`a rack at ${x.toFixed(1)},${z.toFixed(1)} is outside the fence`)
          if (s < 2.5 || r.len - s < 2.5) continue
          for (const f of F) if (f.kind !== 'mast' && away(f, x, z) < RACK_W / 2 - .2) throw new Error(`a rack at ${x.toFixed(1)},${z.toFixed(1)} runs through the ${f.kind}`)
        }
      }
      const loop = loopOf(rack)
      if (loop) for (const [x, z] of loop.corners) {
        expect(onGround(x, z)).toBe(true)
        for (const f of F) expect(away(f, x, z)).toBeGreaterThan(.5)
      }
    }
  })

  test('the barriers lift quickly and fall slowly, within 0 and 1', () => {
    let a = 0
    for (let k = 0; k < 10; k++) a = barStep(a, true, .1)
    expect(a).toBe(1)
    const b = barStep(1, false, .5)
    expect(b).toBeGreaterThan(0); expect(b).toBeLessThan(1)
    expect(barStep(0, false, 1)).toBe(0)
    expect(BAR_NEAR).toBeGreaterThan(8)
  })
})

describe('refinery site models', () => {
  test('the control house: three floors, the top two glazed all round, the panes leaning out at the top', () => {
    const { body, glass, sign } = buildingParts(CONTROL)
    const b = boxOf(mesh(merge(body))), g = boxOf(mesh(merge(glass)))
    expect(b.max.y).toBeGreaterThan(CONTROL_FLOORS * FLOOR_H)
    // (the glazing: up from the first floor to the roof, reaching out past the walls as it leans)
    const top = glass.filter(q => { q.computeBoundingBox(); return q.boundingBox.min.y > FLOOR_H })
    expect(top.length).toBeGreaterThanOrEqual(8)
    for (const q of top) { const w = q.boundingBox; expect(w.max.y - w.min.y).toBeGreaterThan(2.5) }
    expect(g.max.x).toBeGreaterThan(CONTROL.w / 2 + .5); expect(g.max.z).toBeGreaterThan(CONTROL.d / 2 + .5)
    expect(WINDOW_TILT).toBeGreaterThan(.15); expect(WINDOW_TILT).toBeLessThan(.5)
    // a pane on the +z side: its top further out than its foot
    const pz = top.filter(q => q.boundingBox.min.z > 0).map(q => q.getAttribute('position'))
    expect(pz.length).toBeGreaterThan(0)
    for (const pos of pz) {
      let lo = null, hi = null
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), z = pos.getZ(i); if (!lo || y < lo[0]) lo = [y, z]; if (!hi || y > hi[0]) hi = [y, z] }
      expect(hi[1]).toBeGreaterThan(lo[1] + .5)
    }
    expect(sign[0]).toBe('KONTROLLRUM')
  })

  test('every unit kind, hut and building builds, within its footprint (and the units no taller than 45)', () => {
    for (const u of UNITS) {
      const b = boxOf(mesh(merge(unitParts(u))))
      const k = u.kind === 'cdu' ? 1.15 : 1
      expect(b.max.x - b.min.x).toBeLessThan((Math.abs(Math.cos(u.a)) > .5 ? u.w : u.d) * k + 1.2)
      expect(b.max.z - b.min.z).toBeLessThan((Math.abs(Math.cos(u.a)) > .5 ? u.d : u.w) * k + 1.2)
      expect(b.max.y).toBeLessThan(45)
    }
    for (const bd of [...BUILDINGS, ...UNITS.map(unitHut)]) {
      const p = buildingParts(bd)
      expect(p.body.length).toBeGreaterThan(3)
      const b = boxOf(mesh(merge(p.body)))
      expect(b.min.y).toBeGreaterThan(-.6)
    }
    expect(boxOf(mesh(merge(bulletParts(BULLETS.map(b => ({ ...b, y: 0 })))))).max.y).toBeGreaterThan(2)
  })

  test('the flags before the gate hang limp along their poles and barely stir', () => {
    const w = 2.43, h = 1.485, { cloth, wave } = hangingFlag(w, h, MAT.vc), P = cloth.geometry.attributes.position, uv = cloth.geometry.attributes.uv
    const first = P.array.slice(); let most = 0
    for (let t = 0; t < 60; t += .7) {
      wave(t)
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(uv.getX(i) * w, (1 - uv.getY(i)) * h)
        // (clear of the pole, hanging, and no longer from its corner than the cloth is)
        expect(x).toBeGreaterThan(.09); expect(-y).toBeGreaterThan(r * .9 - 1e-6); expect(Math.hypot(x - .1, y, z)).toBeCloseTo(r, 4)
        most = Math.max(most, Math.hypot(x - first[i * 3], y - first[i * 3 + 1], z - first[i * 3 + 2]))
      }
    }
    expect(most).toBeGreaterThan(.05); expect(most).toBeLessThan(.6)
    const yard = yardModel(0), flags = yard.children.filter(c => c.name === 'flag'), was = flags.map(f => f.geometry.attributes.position.array.slice())
    expect(flags).toHaveLength(3); yard.userData.wave(9); flags.forEach((f, i) => expect(f.geometry.attributes.position.array).not.toEqual(was[i]))
  })

  test('the gate, the terminal and the jetty build, with their moving parts', () => {
    const gate = gateModel(0)
    expect(gate.arms).toHaveLength(2)
    for (const a of gate.arms) expect(Math.abs(a.z - GATE.z)).toBeCloseTo(GATE.lane, 6)
    // (pressed from above or from the road, between its posts too, it is the gate that is hit)
    gate.group.updateMatrixWorld(true)
    const hits = (from, to) => new THREE.Raycaster(new THREE.Vector3(...from), new THREE.Vector3(...to).sub(new THREE.Vector3(...from)).normalize()).intersectObject(gate.group, true).length > 0
    expect(hits([GATE.x + 1, 80, GATE.z0 + 1], [GATE.x + 1, 0, GATE.z0 + 1])).toBe(true)
    expect(hits([GATE.x - 30, 3, GATE.z + GATE.lane], [GATE.x, 3, GATE.z + GATE.lane])).toBe(true)
    expect(hits([GATE.x - 8, 80, GATE.z], [GATE.x - 8, 0, GATE.z])).toBe(false)
    const term = terminalModel(0)
    expect(term.arms).toHaveLength(BAYS.length)
    for (const a of term.arms) { expect(a.up.visible).toBe(true); expect(a.down.visible).toBe(false) }
    const jetty = jettyModel()
    expect(jetty.arms.on.visible).toBe(true)
    // (the arms reach out to the ship's side when on, stay over the platform when off)
    expect(boxOf(jetty.arms.on).max.z).toBeGreaterThan(SHIP_SIDE)
    expect(boxOf(jetty.arms.off).max.z).toBeLessThan(SHIP_SIDE)
  })
})

// the pipes: every bend a right angle, no two pipes running into each other, and no end left in the air
const segs = pts => pts.slice(1).map((b, i) => [pts[i], b])
const square = pts => segs(pts).every(([a, b]) => [0, 1, 2].filter(k => Math.abs(a[k] - b[k]) > 1e-6).length === 1)
const samples = pts => segs(pts).flatMap(([a, b]) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .2); return Array.from({ length: n + 1 }, (_, i) => a.map((v, k) => v + (b[k] - v) * i / n)) })
// do two pipes run into each other (anywhere but where one meets the other: within `meet` of an end of either)
function clash(P, Q, meet = 0) {
  const ends = [P.pts[0], P.pts.at(-1), Q.pts[0], Q.pts.at(-1)], near = s => ends.some(e => Math.hypot(s[0] - e[0], s[1] - e[1], s[2] - e[2]) < meet)
  const qs = samples(Q.pts)
  for (const a of samples(P.pts)) if (!near(a)) for (const b of qs) if (!near(b) && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < P.r + Q.r - .02) return a
  return null
}

describe('refinery pipes', () => {
  test('each rack\'s pipes are one pipe each, round its corners and its loop, and go down into the ground at both ends', () => {
    for (const { path, loop } of RACKS) {
      const P = rackPipes(path, { loop, drop: true })
      for (const p of P) {
        expect(square(p.pts)).toBe(true)
        expect(p.pts[0][1]).toBeLessThan(0); expect(p.pts.at(-1)[1]).toBeLessThan(0)
      }
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) expect(clash(P[i], P[j])).toBe(null)
    }
  })
  test('the expansion loop bends out and back on the same pipe', () => {
    const P = rackPipes([[0, 0], [30, 0], [30, 20]], { loop: true })
    for (const p of P.filter(p => p.up)) expect(Math.max(...p.pts.map(q => q[2]))).toBeGreaterThan(5)
    for (const p of P.filter(p => !p.up)) expect(p.pts.length).toBe(3)
  })
  test('the process unit\'s pipes all end in a column, the heater, the run along the ground or the ground', () => {
    const inColumn = ([x, y, z]) => COLUMNS.some(([cx, cz, h, r]) => Math.hypot(x - cx, z - cz) < r - .2 && y < h)
    const [hx, hz, hw, hd, hh] = HEATER, inHeater = ([x, y, z]) => Math.abs(x - hx) < hw / 2 && Math.abs(z - hz) < hd / 2 && y <= hh + .01
    const onTrack = ([x, y, z]) => Math.abs(y - TRACK_Y) < 1e-6 && TRACK_Z.includes(z) && Math.abs(x) < TRACK_X
    for (const p of PROCESS_PIPES) {
      expect(square(p.pts)).toBe(true)
      for (const e of [p.pts[0], p.pts.at(-1)]) if (!(e[1] < 0 || inColumn(e) || inHeater(e) || onTrack(e))) throw new Error(`a pipe ends in the air at ${e}`)
    }
    // and none runs through another (but where it joins the run along the ground)
    for (let i = 0; i < PROCESS_PIPES.length; i++) for (let j = i + 1; j < PROCESS_PIPES.length; j++) {
      const hit = clash(PROCESS_PIPES[i], PROCESS_PIPES[j], 1.2)
      if (hit) throw new Error(`pipes ${i} and ${j} run into each other at ${hit.map(v => v.toFixed(1))}`)
    }
  })
})

describe('refinery models', () => {
  test('the tanks, spheres, bunds, frames, stacks and masts build at the origin', () => {
    const f = floatTank(), c = coneTank()
    for (const m of [f, c]) { const b = boxOf(m); expect(b.min.y).toBeGreaterThan(-.01); expect(b.max.y).toBeCloseTo(1, 0) }
    expect(boxOf(sphereSet([{ x: 0, z: 0, r: 4, y: 0 }])).max.y).toBeCloseTo(4 * 2 + 2.2, 0)
    const bd = boxOf(bunds([{ rect: [-12.5, -12.5, 12.5, 12.5], y: 0 }]))
    expect(bd.max.x - bd.min.x).toBeCloseTo(25.5, 0)
    expect(boxOf(steelFrame(10, 8, [6, 12])).max.y).toBeCloseTo(12.3, 0)
    expect(boxOf(stack(40)).max.y).toBeCloseTo(40, 0)
    expect(boxOf(lightMast()).max.y).toBeGreaterThan(MAST_H)
  })
  test('the process unit stays within its footprint, and its tallest column is its top', () => {
    const b = boxOf(processUnits())
    expect(b.max.y).toBeCloseTo(Math.max(...COLUMNS.map(c => c[2])), 0)
    expect(b.min.x).toBeGreaterThan(-22.5); expect(b.max.x).toBeLessThan(24.5)
    expect(b.min.z).toBeGreaterThan(-13.5); expect(b.max.z).toBeLessThan(16.5)
  })
  test('a pipe rack is its length, and its loop bends out to one side', () => {
    const straight = boxOf(pipeRack(40)), looped = boxOf(pipeRack(40, { loop: true }))
    expect(straight.max.x - straight.min.x).toBeCloseTo(40, 0)
    expect(looped.max.z).toBeGreaterThan(straight.max.z + 4)
    expect(looped.min.z).toBeCloseTo(straight.min.z, 1)
  })
})

// the plant's models where towns.js stands them, on flat ground (y 0), every face seen from both sides (so a ray from
// inside a solid hits it)
function plantScene() {
  const flat = () => 0, scene = new THREE.Group()
  const parts = []
  for (const u of UNITS) parts.push(...unitParts(u).map(q => q.translate(u.x, .1, u.z)))
  for (const bd of [...BUILDINGS, ...UNITS.map(unitHut)]) parts.push(...buildingParts(bd).body.map(q => q.rotateY(bd.a ?? 0).translate(bd.x, 0, bd.z)))
  scene.add(mesh(merge(parts)))
  scene.add(tankFarm(TANKS.map(t => ({ ...t, ...tankFloor(t, flat) }))), bunds(BUNDS.map(b => ({ rect: b.rect, ...bundFloor(b.rect, flat) }))), spheres(SPHERES.map(s => ({ ...s, y: 0 }))))
  for (const [x, z, h] of STACKS) { const m = stackModel(h); m.position.set(x, 0, z); scene.add(m) }
  for (const { path, loop } of RACKS) scene.add(rack(path, { loop, drop: true }))
  scene.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide } })
  scene.updateMatrixWorld(true)
  return scene
}

describe('the refinery\'s workers', () => {
  const scene = plantScene(), spots = workerSpots(() => 0), ray = new THREE.Raycaster()
  const hit = (from, dir, far) => { ray.set(new THREE.Vector3(...from), new THREE.Vector3(...dir).normalize()); ray.far = far; return ray.intersectObject(scene, true)[0] ?? null }

  test('a dozen or more, in every pose, some of them up on the plant', () => {
    expect(spots.length).toBeGreaterThanOrEqual(12)
    for (const p of POSES) expect(spots.some(s => s.pose === p)).toBe(true)
    expect(spots.filter(s => s.y > 5).length).toBeGreaterThanOrEqual(5)
    expect(spots.some(s => s.y > 20)).toBe(true)
  })

  test('each stands on something: the ground, a deck, a roof or a platform (or holds on to a ladder)', () => {
    spots.forEach((s, i) => {
      const under = hit([s.x, s.y + 1, s.z], [0, -1, 0], 3)
      if (s.pose === 'climb') {
        // (on a ladder: something just in front of them to hold on to)
        const f = hit([s.x, s.y + 1, s.z], [Math.sin(s.a), 0, Math.cos(s.a)], 1)
        if (!f) throw new Error(`worker ${i} climbs nothing`)
        return
      }
      const d = under ? under.distance - 1 : Infinity
      // (on a surface right under their feet, or on the bare ground: y 0 here, nothing under them)
      const onSurface = Math.abs(d) <= .12, onBare = Math.abs(s.y) < 1e-9 && d > .3
      if (!onSurface && !onBare) throw new Error(`worker ${i} (${s.on}) stands ${d.toFixed(2)} over what is under them`)
    })
  })

  test('none stands inside anything', () => {
    spots.forEach((s, i) => {
      // (probes out to the body's width, at the shins, the waist and the chest: scaled with the model)
      for (const y of [.17, .45, .72].map(f => f * WORKER_H)) for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2, h = hit([s.x, s.y + y, s.z], [Math.cos(a), 0, Math.sin(a)], .2 * WORKER_SCALE)
        if (h) throw new Error(`worker ${i} (${s.on}) is inside something at ${y} up`)
      }
      // and nothing over their head
      const up = hit([s.x, s.y + .1, s.z], [0, 1, 0], WORKER_H - .1)
      if (up && s.pose !== 'climb') throw new Error(`worker ${i} has something through their head ${up.distance.toFixed(2)} up`)
    })
  })

  test('the ground workers stand on the refinery\'s ground', () => {
    const ground = (x, z) => .01 * x - .02 * z
    for (const s of workerSpots(ground).filter(s => s.on === 'ground')) {
      expect(onGround(s.x, s.z)).toBe(true)
      expect(s.y).toBeCloseTo(ground(s.x, s.z), 5)
    }
  })

  test('they work by day only', () => {
    expect(workersOut(0)).toBe(true)
    expect(workersOut(.3)).toBe(true)
    expect(workersOut(.7)).toBe(false)
    expect(workersOut(1)).toBe(false)
  })

  test('the worker model: WORKER_H tall, feet on the ground, and many of them one mesh', () => {
    for (const p of POSES) {
      const b = boxOf(worker(1, p))
      expect(b.min.y).toBeGreaterThan(-.05)
      if (p !== 'reach' && p !== 'climb') expect(b.max.y).toBeCloseTo(WORKER_H, 0)
    }
    const m = workers(spots)
    expect(m.isMesh).toBe(true)
    expect(boxOf(m).max.y).toBeGreaterThan(20)
  })
})

describe('the flare', () => {
  const W = [1.2, -.4]
  test('by day it doesn\'t burn at all: only smoke rises from it', () => {
    for (const night of [0, .1, .3]) for (const t of [0, 1.7, 33]) {
      const F = flareLook(night, t, W)
      expect(F.flame).toBe(0); expect(F.glow).toBe(0); expect(F.sparks).toBe(0)
      expect(F.smoke).toBeGreaterThan(1)
    }
  })
  test('after dark it burns, glows and throws sparks, with less smoke; it lights up through the dusk', () => {
    const day = flareLook(0, 5, W), F = flareLook(1, 5, W)
    expect(F.flame).toBe(1); expect(F.glow).toBeGreaterThan(.8); expect(F.sparks).toBeGreaterThan(0)
    expect(F.smoke).toBeLessThan(day.smoke); expect(F.smoke).toBeGreaterThan(0)
    let last = -1
    for (let n = 0; n <= 1.0001; n += .05) { const f = flareLook(n, 5, W).flame; expect(f).toBeGreaterThanOrEqual(last); last = f }
  })
  test('the flares burn in turn, a darkness between them, and nothing burns when the turn passes on', () => {
    const turn = FLARE_BURN + FLARE_DARK, seen = new Set()
    expect(FLARES).toHaveLength(2)
    let last = flareTurn(0), dark = 0
    for (let t = 0; t < turn * 4; t += .1) {
      const q = flareTurn(t)
      expect(q.lit).toBeGreaterThanOrEqual(0); expect(q.lit).toBeLessThanOrEqual(1)
      if (q.i !== last.i) { expect(last.lit).toBe(0); expect(q.lit).toBeLessThan(.01) }
      expect(Math.abs(q.lit - last.lit)).toBeLessThan(.05)
      if (q.lit === 1) seen.add(q.i)
      if (q.lit === 0) dark += .1
      last = q
    }
    expect(seen.size).toBe(FLARES.length)
    expect(Math.abs(dark / 4 - FLARE_DARK)).toBeLessThan(.5)
    for (const k of [0, 1, 2, 3]) expect(flareTurn(k * turn + FLARE_FADE + 1)).toEqual({ i: k % 2, lit: 1 })
    // (out of its turn it only smokes, as by day)
    const F = flareLook(1, 5, W, 0)
    expect(F.flame).toBe(0); expect(F.glow).toBe(0); expect(F.sparks).toBe(0); expect(F.smoke).toBeGreaterThan(1)
  })
  test('it flickers within bounds, never the same twice in a row, and leans downwind', () => {
    const fl = []
    for (let t = 0; t < 30; t += .37) {
      const F = flareLook(1, t, W)
      expect(F.flick).toBeGreaterThan(.8); expect(F.flick).toBeLessThan(1.2)
      expect(F.lean[0] * W[0] + F.lean[1] * W[1]).toBeGreaterThan(0)
      fl.push(F.flick)
    }
    expect(new Set(fl.map(v => v.toFixed(4))).size).toBe(fl.length)
  })
  test('the flame: nested layers, the core the shortest; hidden when it doesn\'t burn, its layers lit when it does', () => {
    for (let k = 1; k < FLAME_LAYERS.length; k++) { expect(FLAME_LAYERS[k].h).toBeLessThan(FLAME_LAYERS[k - 1].h); expect(FLAME_LAYERS[k].r).toBeLessThan(FLAME_LAYERS[k - 1].r) }
    const f = flareFlame()
    f.update({ ...flareLook(0, 2, W), t: 2 })
    expect(f.group.visible).toBe(false)
    f.update({ ...flareLook(1, 2, W), t: 2 })
    expect(f.group.visible).toBe(true)
    const shaded = f.group.children.filter(o => o.isMesh)
    expect(shaded.length).toBe(FLAME_LAYERS.length)
    for (const m of shaded) { expect(m.material.userData.uniforms.uAlpha.value).toBeGreaterThan(0); expect(m.material.userData.uniforms.uTime.value).toBe(2) }
  })
  test('the stack stands in its derrick, FLARE_H tall, with warning lights', () => {
    const s = flareStack(), b = boxOf(s)
    expect(b.max.y).toBeCloseTo(FLARE_H, 0)
    expect(Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z)).toBeLessThan(FLARE_BASE + .3)
    expect(s.children.some(m => m.material === MAT.red)).toBe(true)
  })
})

describe('the units\' pipes and the site at night', () => {
  test('every unit has its tangle of pipes, its lamps, and its tall vessels a red light on top', () => {
    for (const u of UNITS) {
      const p = unitParts(u)
      if (p.pipes.length < 8) throw new Error(`the ${u.kind} unit at ${u.x},${u.z} has only ${p.pipes.length} pipes`)
      expect(p.lamps.length).toBeGreaterThanOrEqual(4)
    }
    expect(UNITS.some(u => unitParts(u).red.length > 0)).toBe(true)
  })
})
