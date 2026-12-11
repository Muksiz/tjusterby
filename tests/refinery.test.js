// Headless tests for Sköldvik refinery's plan (src/world/refineryplan.js, issue #29): everything stands on the
// refinery's ground, clear of the shore, the road and each other, and the pipe racks run between the parts they join.
import './canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { buildLand, SITES, MAIN } from '../src/world/land.js'
import { REF } from '../src/data.js'
import { inPoly } from '../src/world/geo.js'
import { NESTE_STAFF, NESTE_LOT } from '../src/world/sites.js'
import { REF_YARD, CRUDE, PRODUCT, TANKS, SPHERES, STACKS, RACKS, RACK_W, MASTS, bundOf, rackRuns, loopOf, rackPipes, footprints, CONTROL, PROCESS, workerSpots, tankFloor, workersOut, flareLook, FLARE_BASE } from '../src/world/refineryplan.js'
import { workers, worker, WORKER_H, WORKER_SCALE, POSES } from '../src/assets/people/worker.js'
import { MAT } from '../src/world/kit.js'
import { SIGN_W, flareFlame, flareStack, FLARE_H, FLAME_LAYERS, controlRoom, tankFarm, bunds as bundModel, sphereSet as spheres, stack as stackModel, PROCESS_PIPES, TRACK_Y, TRACK_Z, TRACK_X, HEATER, rack, processUnits, COLUMNS, pipeRack, floatTank, coneTank, sphereSet, bunds, steelFrame, stack, lightMast } from '../src/assets/buildings/refinery.js'

const L = buildLand()
const onGround = (x, z) => inPoly(x, z, REF) || inPoly(x, z, REF_YARD)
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
const F = footprints()
const boxOf = o => new THREE.Box3().setFromObject(o)

describe('Sköldvik refinery plan', () => {
  test('a few big tanks, not a field of small ones', () => {
    expect(TANKS.length).toBeLessThanOrEqual(10)
    for (const t of CRUDE) expect(t.r).toBeGreaterThanOrEqual(9)
    expect(Math.min(...CRUDE.map(t => t.r))).toBeGreaterThan(Math.max(...PRODUCT.map(t => t.r)) - .01)
    for (const t of CRUDE) expect(t.h).toBeLessThan(t.r)
    expect(SPHERES.length).toBeGreaterThanOrEqual(3)
  })

  test('everything stands on the refinery\'s ground, clear of the shore and the road', () => {
    for (const f of F) for (const [x, z] of edge(f)) {
      if (!onGround(x, z)) throw new Error(`${f.kind} at ${x.toFixed(1)},${z.toFixed(1)} is off the refinery's ground`)
      if (L.sdf(x, z) < 2.5) throw new Error(`${f.kind} at ${x.toFixed(1)},${z.toFixed(1)} is at the shore`)
      if (L.roadD(x, z) < 4) throw new Error(`${f.kind} at ${x.toFixed(1)},${z.toFixed(1)} is on the road`)
    }
  })

  test('nothing stands on anything else (bunds may share a wall)', () => {
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j]
      const allow = a.kind === 'bund' && b.kind === 'bund' ? 1 : 0
      const deep = Math.max(...edge(b).map(([x, z]) => -away(a, x, z)), ...edge(a).map(([x, z]) => -away(b, x, z)))
      if (deep > allow) throw new Error(`${a.kind} and ${b.kind} overlap by ${deep.toFixed(2)}`)
    }
    // the tanks keep well apart even where their bunds touch
    for (let i = 0; i < TANKS.length; i++) for (let j = i + 1; j < TANKS.length; j++) {
      const a = TANKS[i], b = TANKS[j]
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r + 4)
    }
  })

  test('the staff car park stays clear, the control building beside it with its door towards it', () => {
    for (const f of F) if (f.kind !== 'flare' && f.kind !== 'mast' && f.kind !== 'control')
      expect(Math.min(...edge(f).map(([x, z]) => Math.hypot(x - NESTE_STAFF[0], z - NESTE_STAFF[1])))).toBeGreaterThan(16)
    const [cx, cz] = NESTE_STAFF, [lx0, lx1, lz0, lz1] = NESTE_LOT, lot = { rect: [cx + lx0, cz + lz0, cx + lx1, cz + lz1] }
    const ctl = F.find(f => f.kind === 'control')
    const gap = Math.min(...edge(ctl).map(([x, z]) => away(lot, x, z)))
    expect(gap).toBeGreaterThan(1.5); expect(gap).toBeLessThan(6)
    // (the door's side, +z turned by CONTROL.a, faces the car park)
    const fx = Math.sin(CONTROL.a), fz = Math.cos(CONTROL.a)
    expect(fx * (cx - CONTROL.x) + fz * (cz - CONTROL.z)).toBeGreaterThan(0)
  })

  test('the big sign stands on land by the road, off the staff car park and clear of the plant', () => {
    // the sign's face, end to end (a plane along its local x, turned refSignA)
    const [sx, sz] = SITES.refSign, a = SITES.refSignA, ux = Math.cos(a), uz = -Math.sin(a)
    const [cx, cz] = NESTE_STAFF, [lx0, lx1, lz0, lz1] = NESTE_LOT, lot = { rect: [cx + lx0, cz + lz0, cx + lx1, cz + lz1] }
    for (let t = -SIGN_W / 2; t <= SIGN_W / 2; t += .5) {
      const x = sx + t * ux, z = sz + t * uz
      expect(away(lot, x, z)).toBeGreaterThan(1)
      for (const f of F) expect(away(f, x, z)).toBeGreaterThan(1)
      expect(L.sdf(x, z)).toBeGreaterThan(3)
      expect(L.roadD(x, z)).toBeGreaterThan(3)
    }
    expect(L.roadD(sx, sz)).toBeLessThan(16)
  })

  test('the pipe racks run at right angles on the ground, through nothing, and end at what they join', () => {
    for (const rack of RACKS) {
      const runs = rackRuns(rack.path)
      for (const r of runs) {
        expect(r.from[0] === r.to[0] || r.from[1] === r.to[1]).toBe(true)
        for (let s = 0; s <= r.len; s += 1) {
          const t = s / r.len, x = r.from[0] + (r.to[0] - r.from[0]) * t, z = r.from[1] + (r.to[1] - r.from[1]) * t
          if (!onGround(x, z) || L.sdf(x, z) < 1.5) throw new Error(`a rack at ${x.toFixed(1)},${z.toFixed(1)} is off the ground`)
          // (its two ends meet what it joins)
          const end = Math.min(s, r.len - s) < 2.5 && (r.from === rack.path[0] && s < 2.5 || r.to === rack.path.at(-1) && r.len - s < 2.5)
          if (end) continue
          for (const f of F) if (f.kind !== 'mast' && away(f, x, z) < RACK_W / 2 - .2) throw new Error(`a rack at ${x.toFixed(1)},${z.toFixed(1)} runs through the ${f.kind}`)
        }
      }
      const loop = loopOf(rack)
      if (loop) for (const [x, z] of loop.corners) {
        expect(onGround(x, z)).toBe(true)
        for (const f of F) expect(away(f, x, z)).toBeGreaterThan(.5)
      }
      // both ends meet something: the process unit, a bund, the flare, a sphere's row or the pier
      for (const [x, z] of [rack.path[0], rack.path.at(-1)]) {
        const near = Math.min(...F.filter(f => f.kind !== 'mast').map(f => away(f, x, z)), Math.hypot(x - 346, z - 548))
        expect(near).toBeLessThan(6)
      }
    }
  })

  test('the yard is paved and built up with the rest of the refinery', () => {
    expect(MAIN.built.polys).toContain(REF_YARD)
    expect(MAIN.paved.some(([P]) => P === REF_YARD)).toBe(true)
    expect(L.builtUp(320, 570)).toBe(true)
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
    const bd = boxOf(bunds([{ x: 0, z: 0, r: 10, y: 0, ground: [0, 0] }]))
    expect(bd.max.x - bd.min.x).toBeCloseTo(2 * (10 + 2.5) + .6, 0)
    expect(boxOf(steelFrame(10, 8, [6, 12])).max.y).toBeCloseTo(12.3, 0)
    expect(boxOf(stack(40)).max.y).toBeCloseTo(40, 0)
    expect(boxOf(lightMast()).max.y).toBeGreaterThan(20)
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
  const pm = processUnits(); pm.position.set(...[PROCESS[0], 0, PROCESS[1]]); scene.add(pm)
  const tanks = [...CRUDE.map(t => ({ ...t, roof: 'float' })), ...PRODUCT.map(t => ({ ...t, roof: 'cone' }))].map(t => ({ ...t, ...tankFloor(t, flat) }))
  scene.add(tankFarm(tanks), bundModel(tanks), spheres(SPHERES.map(s => ({ ...s, y: 0 }))))
  for (const [x, z, h] of STACKS) { const m = stackModel(h); m.position.set(x, 0, z); scene.add(m) }
  for (const { path, loop } of RACKS) scene.add(rack(path, { loop, drop: true }))
  const c = controlRoom(CONTROL.d, CONTROL.w); c.position.set(CONTROL.x, 0, CONTROL.z); c.rotation.y = CONTROL.a; scene.add(c)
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
    expect(spots.some(s => s.y > 30)).toBe(true)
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
    for (const s of workerSpots(L.height).filter(s => s.on === 'ground')) {
      expect(onGround(s.x, s.z)).toBe(true)
      expect(L.roadD(s.x, s.z)).toBeGreaterThan(1)
      expect(s.y).toBeCloseTo(L.height(s.x, s.z), 5)
    }
  })

  test('they work by day only, and not at all once the refinery is shut', () => {
    expect(workersOut(0)).toBe(true)
    expect(workersOut(.3)).toBe(true)
    expect(workersOut(.7)).toBe(false)
    expect(workersOut(1)).toBe(false)
    expect(workersOut(0, true)).toBe(false)
  })

  test('the worker model: WORKER_H tall, feet on the ground, and many of them one mesh', () => {
    for (const p of POSES) {
      const b = boxOf(worker(1, p))
      expect(b.min.y).toBeGreaterThan(-.05)
      if (p !== 'reach' && p !== 'climb') expect(b.max.y).toBeCloseTo(WORKER_H, 0)
    }
    const m = workers(spots)
    expect(m.isMesh).toBe(true)
    expect(boxOf(m).max.y).toBeGreaterThan(30)
  })
})

describe('the flare', () => {
  const W = [1.2, -.4]
  test('by day it doesn\'t burn at all: only smoke rises from it', () => {
    for (const night of [0, .1, .3]) for (const t of [0, 1.7, 33]) {
      const F = flareLook(night, t, false, W)
      expect(F.flame).toBe(0); expect(F.glow).toBe(0); expect(F.sparks).toBe(0)
      expect(F.smoke).toBeGreaterThan(1)
    }
  })
  test('after dark it burns, glows and throws sparks, with less smoke; it lights up through the dusk', () => {
    const day = flareLook(0, 5, false, W), F = flareLook(1, 5, false, W)
    expect(F.flame).toBe(1); expect(F.glow).toBeGreaterThan(.8); expect(F.sparks).toBeGreaterThan(0)
    expect(F.smoke).toBeLessThan(day.smoke); expect(F.smoke).toBeGreaterThan(0)
    let last = -1
    for (let n = 0; n <= 1.0001; n += .05) { const f = flareLook(n, 5, false, W).flame; expect(f).toBeGreaterThanOrEqual(last); last = f }
  })
  test('it flickers within bounds, never the same twice in a row, and leans downwind', () => {
    const fl = []
    for (let t = 0; t < 30; t += .37) {
      const F = flareLook(1, t, false, W)
      expect(F.flick).toBeGreaterThan(.8); expect(F.flick).toBeLessThan(1.2)
      expect(F.lean[0] * W[0] + F.lean[1] * W[1]).toBeGreaterThan(0)
      fl.push(F.flick)
    }
    expect(new Set(fl.map(v => v.toFixed(4))).size).toBe(fl.length)
  })
  test('shut down, nothing burns, glows or smokes', () => {
    for (const night of [0, 1]) expect(flareLook(night, 3, true, W)).toEqual({ flame: 0, flick: 0, lean: [0, 0], glow: 0, smoke: 0, sparks: 0 })
  })
  test('the flame: nested layers, the core the shortest; hidden when it doesn\'t burn, its layers lit when it does', () => {
    for (let k = 1; k < FLAME_LAYERS.length; k++) { expect(FLAME_LAYERS[k].h).toBeLessThan(FLAME_LAYERS[k - 1].h); expect(FLAME_LAYERS[k].r).toBeLessThan(FLAME_LAYERS[k - 1].r) }
    const f = flareFlame()
    f.update({ ...flareLook(0, 2, false, W), t: 2 })
    expect(f.group.visible).toBe(false)
    f.update({ ...flareLook(1, 2, false, W), t: 2 })
    expect(f.group.visible).toBe(true)
    const shaded = f.group.children.filter(o => o.isMesh)
    expect(shaded.length).toBe(FLAME_LAYERS.length)
    for (const m of shaded) { expect(m.material.uniforms.uAlpha.value).toBeGreaterThan(0); expect(m.material.uniforms.uTime.value).toBe(2) }
  })
  test('the stack stands in its derrick, FLARE_H tall, with warning lights', () => {
    const s = flareStack(), b = boxOf(s)
    expect(b.max.y).toBeCloseTo(FLARE_H, 0)
    expect(Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z)).toBeLessThan(FLARE_BASE + .3)
    expect(s.children.some(m => m.material === MAT.red)).toBe(true)
  })
})
