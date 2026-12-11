// Borgå, Tjusterby, the villages, Sköldvik refinery, silage bales: where they stand and what they do. The models are in
// src/assets/buildings/ (house.js, cathedral.js, manor.js, kungsporten.js, refinery.js) and nature/bale.js.
import * as THREE from 'three'
import { BORGA, RIVER_DEFS, LABELS, HAMLETS } from '../data.js'
import { BOARD, rng, inPoly, lerp } from './geo.js'
import { box, MAT, instanced, lotMesh, place } from './kit.js'
import { windowMats, houseMats, bodyGeo, bodyMats, roofGeo, roofMat, chimneyGeo, chimneyMat } from '../assets/buildings/house.js'
import { cathedral } from '../assets/buildings/cathedral.js'
import { manor } from '../assets/buildings/manor.js'
import { kungsportenStores } from '../assets/buildings/kungsporten.js'
import { TANK_WHITES, processUnits, HEATER_STACK, rack as rackModel, tankFarm, bunds, sphereSet, stack, lightMast, controlRoom, flareStack, FLARE_H, flareFlame, pier as pierModel, refinerySign, signPosts } from '../assets/buildings/refinery.js'
import { CRUDE, PRODUCT, SPHERES, PROCESS, FLARE, STACKS, RACKS, MASTS, CONTROL, rackRuns, tankFloor, workerSpots, workersOut, flareLook } from './refineryplan.js'
import { baleGeo, baleMat } from '../assets/nature/bale.js'
import { CROWN_R } from '../assets/nature/tree.js'
import { SITES, TJ, ROAD_UP, KUNGS_LOT } from './land.js'
import { CAR_SIZE } from './vehicles.js'
import { carGeo } from '../assets/vehicles/car.js'
import { buildTanker } from './tanker.js'
import { workers as workerMesh } from '../assets/people/worker.js'
import { WIND } from './particles.js'

export { windowMats }

// Buildings collected as plain records, then drawn as a few instanced meshes
const FILLER = .7
// every building is reached by road: the edge of its footprint at most ROAD_REACH from a road's edge (a drive's length)
export const ROAD_REACH = 12
// (a spot tried further than PULL from every road is given up, not pulled in: Builder.roadside)
const PULL = 60
export class Builder {
  // trees: the board's trees ({ x, z, s }), planted before the buildings: no building stands where one grows
  constructor(L, trees = []) {
    this.L = L; this.list = []; this.occ = []
    // (where the houses stand: [x, z, radius]; a new road keeps off them, roadtool.js)
    L.houses = this.occ
    this.trees = new Map()
    for (const t of trees) { const k = `${Math.floor(t.x / 10)},${Math.floor(t.z / 10)}`; if (!this.trees.has(k)) this.trees.set(k, []); this.trees.get(k).push(t) }
  }
  // does a tree stand on the footprint, or its leaves reach over it? (its crown's radius by kind, as nature.js draws
  // them: spruce, pine, birch)
  treeOn(x, z, w, d, a = 0) {
    const c = Math.cos(a), s = Math.sin(a), reach = Math.hypot(w, d) / 2 + 3
    for (let i = Math.floor((x - reach) / 10); i <= Math.floor((x + reach) / 10); i++) for (let j = Math.floor((z - reach) / 10); j <= Math.floor((z + reach) / 10); j++) {
      for (const t of this.trees.get(`${i},${j}`) ?? []) {
        const dx = t.x - x, dz = t.z - z, u = dx * c - dz * s, v = dx * s + dz * c, rr = (CROWN_R[t.kind] ?? 2.7) * (t.s ?? 1)
        if (Math.abs(u) < w / 2 + rr && Math.abs(v) < d / 2 + rr) return true
      }
    }
    return false
  }
  free(x, z, rad) { return !this.occ.some(([ox, oz, or]) => Math.hypot(ox - x, oz - z) < (or + rad) * .9) }
  // the whole footprint, at most 3 units between the points tried, inside the board, on dry land, clear of the rivers, Östbanan and the
  // roads (a unit off their edge; a road bending past a long block's corner would slip between fewer points)
  dry(x, z, w, d, a = 0) {
    const c = Math.cos(a), s = Math.sin(a), L = this.L, nu = Math.max(2, Math.ceil(w / 3)), nv = Math.max(2, Math.ceil(d / 3))
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu - .5, v = j / nv - .5
      const px = x + u * w * c + v * d * s, pz = z - u * w * s + v * d * c // as rotation.y = a turns it
      if (px < BOARD.x0 + 3 || px > BOARD.x1 - 3 || pz < BOARD.z0 + 3 || pz > BOARD.z1 - 3 || L.isWater(px, pz) || L.sdf(px, pz) < 1.5 || L.riverD(px, pz) < 10 || L.height(px, pz) < .3 || L.railD(px, pz) < 6.5 || L.roadD(px, pz) < 1 || L.onHill(px, pz)) return false
    }
    return !this.treeOn(x, z, w, d, a)
  }
  // (and none on the map's hills: L.onHill, nor where a tree grows: treeOn)
  // is a road near enough to drive up to it? (land.js roadD: the distance off the nearest road's edge, at its middle)
  nearRoad(x, z, w, d) { return this.L.roadD(x, z) - Math.hypot(w, d) / 2 <= ROAD_REACH }
  // a spot to try for a building of radius rad: (x, z) if a road is near enough, else the same side of the nearest road
  // within reach of it (so the towns and farms still fill out, along their roads). u in [0, 1) picks how far back
  // (the roads' middles sampled every 2 units into 20-unit cells; none within PULL of it: (x, z), which add turns down)
  roadside(x, z, rad, u) {
    if (this.L.roadD(x, z) - rad <= ROAD_REACH * .8) return [x, z]
    if (!this.cells) {
      this.cells = new Map()
      for (const r of this.L.roads) for (let i = 1; i < r.line.length; i++) {
        const a = r.line[i - 1], b = r.line[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2))
        for (let k = 0; k < n; k++) {
          const p = [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), r.w / 2], key = `${Math.floor(p[0] / 20)},${Math.floor(p[1] / 20)}`
          if (!this.cells.has(key)) this.cells.set(key, [])
          this.cells.get(key).push(p)
        }
      }
    }
    let best = null
    const ci = Math.floor(x / 20), cj = Math.floor(z / 20), reach = Math.ceil(PULL / 20)
    for (let i = ci - reach; i <= ci + reach; i++) for (let j = cj - reach; j <= cj + reach; j++) {
      for (const p of this.cells.get(`${i},${j}`) ?? []) { const d = Math.hypot(p[0] - x, p[1] - z), e = d - p[2]; if (!best || e < best.e) best = { e, p, d } }
    }
    if (!best || best.e > PULL || best.d < 1e-6) return [x, z]
    const k = (best.p[2] + rad + 1.5 + u * (ROAD_REACH * .8 - 1.5)) / best.d
    return [best.p[0] + (x - best.p[0]) * k, best.p[1] + (z - best.p[1]) * k]
  }
  // returns null (and builds nothing) where the house would stand in the water, or out of reach of the roads
  // (nearRoad). The filler houses, blocks and barns are
  // built at FILLER of the size asked for (footprint, height and roof), on the spot asked for
  add(b) {
    b.w *= FILLER; b.d *= FILLER; b.h *= FILLER; if (b.rh !== undefined) b.rh *= FILLER
    if (!this.dry(b.x, b.z, b.w, b.d, b.a) || !this.nearRoad(b.x, b.z, b.w, b.d)) return null
    const g = this.L.height(b.x, b.z)
    b.y = g
    this.list.push(b)
    this.occ.push([b.x, b.z, Math.hypot(b.w, b.d) / 2])
    return b
  }
  build(scene) {
    const { walls, flatRoof } = houseMats(), unit = bodyGeo()
    for (const [k, mat] of Object.entries(walls)) {
      const items = this.list.filter(b => b.kind === k)
      if (!items.length) continue
      const im = instanced(unit, bodyMats(mat, flatRoof), items.map(b => ({
        x: b.x, y: b.y - 1.4, z: b.z, ry: b.a, sx: b.w, sy: b.h + 1.4, sz: b.d, color: b.wall ?? 0xffffff,
      })))
      scene.add(im)
    }
    const roofed = this.list.filter(b => b.roof !== undefined)
    const roofs = instanced(roofGeo(), roofMat(), roofed.map(b => ({
      x: b.x, y: b.y + b.h, z: b.z, ry: b.a, sx: b.w, sy: b.rh ?? b.d * .55, sz: b.d, color: b.roof,
    })))
    scene.add(roofs)
    // chimneys on some houses
    const ch = roofed.filter((b, i) => b.kind !== 'barn' && i % 3 === 0)
    scene.add(instanced(chimneyGeo(), chimneyMat(), ch.map(b => {
      const c = Math.cos(b.a), s = Math.sin(b.a), u = b.w * .25, v = b.d * .18
      return { x: b.x + u * c + v * s, y: b.y + b.h + .2 * FILLER, z: b.z - u * s + v * c, ry: b.a, sx: .9 * FILLER, sy: (b.rh ?? b.d * .55) * .9 + .6 * FILLER, sz: .9 * FILLER }
    })))
  }
}

// the cathedral and the manor (assets/buildings), set on the ground at their sites
function placeCathedral(L) {
  const [x, z] = SITES.cathedral, g = cathedral()
  g.position.set(x, L.height(x, z), z)
  g.rotation.y = .12
  return g
}
function placeManor(L) {
  const [x, z] = SITES.manor, m = manor()
  m.position.set(x, L.height(x, z), z)
  m.rotation.y = -.04
  return m
}

// Kungsporten: big-box stores (assets/buildings/kungsporten.js) and a car park facing the E18, with a pylon sign for the motorway
function kungsporten(L) {
  const [x, z] = SITES.kungsporten
  // the stores along the back (assets/buildings/kungsporten.js), Motonet's tyres standing on the car park
  const g = kungsportenStores({ ground: ROAD_UP })
  g.add(kungsportenLot())
  g.position.set(x, L.height(x, z), z)
  g.rotation.y = SITES.kungsA
  return g
}
// Kungsporten's car park in the site's frame (as KUNGS_LOT lays it out; the simplified map draws it too, with its stores
// drawn by places.js): its top up: how high its top is over the ground (as a road's surface), depth: how deep its slab
// goes, under uneven ground
export function kungsportenLot({ up = ROAD_UP, depth = 1.6 } = {}) {
  const r = rng(31), g = new THREE.Group()
  // the car park, ploughed in winter, with cars in two rows of bays sized for the road cars (carGeo, 4.2 by 1.9, at
  // full size): a back row by the stores and a front row by the road, an aisle between them where r14 comes in
  const clear = m => { m.userData.noSnow = true; return m }
  // (its top as high over the ground as a road's surface, land.js ROAD_UP: the way in (r14) meets its edge level)
  const lot = lotMesh(box(41, depth, 16.5), clear(new THREE.MeshStandardMaterial({ color: 0x55595c, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), { shadow: false })
  lot.position.set(-3, up - depth, 5.65)
  g.add(lot)
  const { BAY, DEEP, X0 } = KUNGS_LOT
  const stripes = [], cars = []
  // (KUNGS_LOT.rows: [row centre, bays, which way a car nosed in faces]; the free bays are kept for the road cars that
  // come to park, traffic.js, and the front row's meet bays for the raggare's meetups)
  for (const [ri, [row, n, nose]] of KUNGS_LOT.rows.entries()) for (let k = 0; k <= n; k++) {
    // a painted line between bays, and (once per row) one across their far end, away from the aisle
    stripes.push({ x: X0 + k * BAY, y: up + .03, z: row, sx: .2, sy: .06, sz: DEEP })
    if (k === 0) stripes.push({ x: X0 + n * BAY / 2, y: up + .03, z: row - nose * (DEEP / 2 - .1), sx: n * BAY + .2, sy: .06, sz: .2 })
    if (k === n || r() < .35 || (ri === 0 && KUNGS_LOT.free.includes(k)) || (ri === 1 && (KUNGS_LOT.meet.includes(k) || KUNGS_LOT.free.includes(100 + k)))) continue
    const color = r.pick([0xd8d8d4, 0x2b2f33, 0x9aa3a8, 0x8f1d1d, 0x2f4f7a, 0xf4f4f2, 0x3e5a3a])
    // the road cars' model at the road cars' size: most parked nose in, away from the aisle (ry π/2 turns its nose to -z)
    const ry = (r() < .75 ? nose : -nose) * Math.PI / 2 + r.range(-.06, .06)
    cars.push({ x: X0 + (k + .5) * BAY + r.range(-.15, .15), y: up, z: row + r.range(-.25, .25), ry, s: CAR_SIZE, color })
  }
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), clear(new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), stripes, { shadow: false }))
  g.add(instanced(carGeo, MAT.vcShiny, cars))
  return g
}

function refinery(L, scene, emit) {
  // the plan (refineryplan.js): a few big tanks, each on a level floor (its square's highest ground) in its bund
  const floorOf = t => tankFloor(t, L.height)
  const tanks = [...CRUDE.map(t => ({ ...t, roof: 'float', color: 0xe4e6e3 })), ...PRODUCT.map((t, i) => ({ ...t, roof: 'cone', color: TANK_WHITES[i % TANK_WHITES.length] }))]
    .map(t => ({ ...t, ...floorOf(t) }))
  scene.add(bunds(tanks), tankFarm(tanks))
  scene.add(sphereSet(SPHERES.map(s => ({ ...s, y: L.height(s.x, s.z) }))))
  // the process unit: columns in a red frame, the heater, pipes (assets/buildings/refinery.js)
  const [px, pz] = PROCESS, y0 = L.height(px, pz)
  const pm = processUnits()
  pm.position.set(px, y0, pz)
  scene.add(pm)
  // the pipe racks joining it all, out to the harbour
  // (each one mesh in the map's coordinates, at the highest ground along it: its legs reach down to the rest)
  for (const { path, loop } of RACKS) {
    let y = .5
    for (const run of rackRuns(path)) for (let t = 0; t <= 1; t += .1) y = Math.max(y, L.height(run.from[0] + (run.to[0] - run.from[0]) * t, run.from[1] + (run.to[1] - run.from[1]) * t))
    const m = rackModel(path, { loop, drop: true })
    m.position.y = y
    scene.add(m)
  }
  for (const [x, z] of MASTS) scene.add(place(lightMast(), L, x, z))
  // the control building by the gate, and the workers about the plant (some of them up on it)
  scene.add(place(controlRoom(CONTROL.d, CONTROL.w), L, CONTROL.x, CONTROL.z, CONTROL.a))
  const crew = workerMesh(workerSpots(L.height))
  scene.add(crew)
  // the flare by the gate, and the stacks
  const [fx, fz] = FLARE, fy = L.height(fx, fz)
  const flare = flareStack()
  flare.position.set(fx, fy, fz)
  scene.add(flare)
  // its flame burns after dark only (refineryplan.js flareLook): by day only smoke rises from its tip; at night a
  // thinner smoke above the flame, and sparks
  const fire = flareFlame()
  fire.group.position.set(fx, fy + FLARE_H - .4, fz)
  scene.add(fire.group)
  const glow = new THREE.PointLight(0xff8a2b, 0, 150, 1.5)
  glow.position.set(fx, fy + FLARE_H + 4, fz)
  scene.add(glow)
  const flareSmoke = emit.add({ x: fx, y: fy + FLARE_H + .3, z: fz, rate: 1.6, size: 3, grow: 16, life: 6, color: 0x8a8c8d, rise: 4.5, drift: 1.5, alpha: .7 })
  const sparks = emit.add({ x: fx, y: fy + FLARE_H + 2, z: fz, rate: 0, size: .5, grow: .1, life: 1.3, color: 0xffb24a, rise: 8, drift: 3, alpha: 1, bright: true })
  const smokes = []
  for (const [x, z, h] of STACKS) {
    const y = L.height(x, z)
    scene.add(place(stack(h), L, x, z))
    if (h === STACKS[0][2]) smokes.push(emit.add({ x, y: y + h + .5, z, rate: 2.2, size: 8, grow: 26, life: 7, color: 0xe8ebec, rise: 5, drift: 2.5 }))
  }
  const [hx, hz, hh] = HEATER_STACK
  smokes.push(emit.add({ x: px + hx, y: y0 + hh + .5, z: pz + hz, rate: .7, size: 4, grow: 14, life: 4, color: 0xf4f6f6, rise: 4, drift: 2 }))
  // harbour: the pier
  const pier = pierModel()
  pier.position.set(368, 1, 548)
  scene.add(pier)
  // the tanker at the pier (tanker.js): now and then it sails off the board, and later another one comes in
  const tanker = buildTanker(scene, emit)
  const signN = refinerySign()
  const [sgx, sgz] = SITES.refSign, sa = SITES.refSignA
  signN.position.set(sgx, L.height(sgx, sgz) + 4.5, sgz); signN.rotation.y = sa
  const post = signPosts()
  // the posts stand just behind the sign, so they don't poke through its face
  post.position.set(sgx + Math.sin(sa) * -.35, L.height(sgx, sgz), sgz + Math.cos(sa) * -.35); post.rotation.y = sa
  scene.add(signN, post)
  return {
    ship: tanker.ship, tanker,
    // off: the refinery has been turned into paperclips, nothing burns, smokes or sails; still: reduced motion
    // ice: how frozen the water is, for the lane the tanker breaks in it
    update(t, night, off = false, still = false, ice = 0) {
      crew.visible = workersOut(night, off)
      for (const s of smokes) s.on = !off
      tanker.update(t, off, still, ice)
      // the flare (still: its flame holds still)
      const F = flareLook(night, still ? 0 : t, off, WIND)
      fire.update({ ...F, t: still ? 0 : t })
      glow.intensity = 3200 * F.glow
      flareSmoke.on = F.smoke > 0; flareSmoke.rate = F.smoke
      flareSmoke.y = fy + FLARE_H + .3 + F.flame * 8
      sparks.on = F.sparks > 0; sparks.rate = F.sparks
    },
  }
}

export function buildTowns(L, scene, emit, trees = []) {
  const B = new Builder(L, trees), r = rng(19)
  const okLand = (x, z, pad = 0) => !L.isWater(x, z) && L.sdf(x, z) > 2 + pad && L.riverD(x, z) > 12 + pad && L.roadD(x, z) > 1.8 + pad && L.railD(x, z) > 8 + pad && !L.nearSite(x, z)
  // x of Borgå å at z, through the town (the river runs from the bay northwards)
  const RV = RIVER_DEFS[0].pts
  const riverX = z => { for (let i = 1; i < RV.length; i++) { const [a, b] = [RV[i - 1], RV[i]]; if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) } return RV.at(-1)[0] }

  // cathedral first so nothing is built on top of it
  B.occ.push([SITES.cathedral[0] - 6, SITES.cathedral[1] + 4, 22], [SITES.swim[0], SITES.swim[1], 14])
  // the bus stops' bays and shelters (land.js BUS_STOP), and any turning loop
  for (const lp of Object.values(L.loops ?? {})) B.occ.push([...lp.C, 13])
  for (const st of Object.values(L.stops ?? {})) for (const b of st.bays) {
    B.occ.push([...b.shelter, 6])
    for (const u of [-14, -7, 0, 7, 14]) { const p = st.at(u); B.occ.push([p[0] + st.r[0] * b.side * 6, p[1] + st.r[1] * b.side * 6, 5]) }
  }
  // Borgå old town: tight colourful wooden houses on the hill east of the river
  for (let i = 0; i < 400; i++) {
    const x = r.range(584, 650), z = r.range(48, 114)
    if (!okLand(x, z, -.5) || !inPoly(x, z, BORGA)) continue
    const w = r.range(6.5, 9), d = r.range(5, 6.5)
    if (!B.free(x, z, Math.hypot(w, d) / 2)) continue
    B.add({ kind: 'house', x, z, w, d, h: r.range(3.6, 4.6), a: r.pick([0, Math.PI / 2]) + r.range(-.12, .12), wall: r.pick([0xf1d36a, 0xd9573f, 0x7fa7c9, 0xe8b04f, 0xd96d4c, 0x9cc28f, 0xf4efe2, 0xe9a8a0]), roof: r.pick([0x5b3a30, 0x3f4446, 0x6e3326, 0x8c3b2a]) })
  }
  // the red shore storehouses
  for (let z = 48; z < 118; z += 8.4) {
    // the first dry spot east of the river, right on the bank
    let x = riverX(z) + 6
    while (x < riverX(z) + 40 && !B.dry(x, z, 6.4, 8.6)) x += 1
    if (!B.dry(x, z, 6.4, 8.6) || L.railD(x, z) < 8 || L.roadD(x, z) < 4 || L.nearSite(x, z)) continue
    B.add({ kind: 'red', x, z, w: 6.4, d: 8.6, h: 5.4, a: r.range(-.06, .06), wall: 0xffffff, roof: r.pick([0x4a4645, 0x5a3a32, 0x3f4446]), rh: 4.2 })
  }
  // modern Borgå: houses, apartment blocks, shops
  const bx = BORGA.map(p => p[0]), bz = BORGA.map(p => p[1])
  for (let i = 0; i < 6000 && B.list.length < 380; i++) {
    const [x, z] = B.roadside(r.range(Math.min(...bx), Math.max(...bx)), r.range(Math.min(...bz), Math.max(...bz)), 5, r())
    if (!inPoly(x, z, BORGA) || !okLand(x, z)) continue
    const centre = Math.hypot(x - 650, z - 125) < 45 || Math.hypot(x - 562, z - 122) < 32
    if (centre && r() < .6) {
      const w = r.range(14, 24), d = r.range(9, 12)
      if (!B.free(x, z, Math.hypot(w, d) / 2)) continue
      B.add({ kind: 'block', x, z, w, d, h: r.range(9, 15), a: r.range(-.3, .3) + r.pick([0, Math.PI / 2]), wall: r.pick([0xe9e4da, 0xd9d2c4, 0xcfd6da, 0xe6d3b8, 0xbfc7c9]) })
    } else {
      const w = r.range(7, 10), d = r.range(6, 7.5)
      if (!B.free(x, z, Math.hypot(w, d) / 2 + 1.5)) continue
      B.add({ kind: 'house', x, z, w, d, h: r.range(3.8, 5), a: r.range(-.4, .4), wall: r.pick([0xefe6d2, 0xe8d9b0, 0xf3f0ea, 0xd9c39a, 0xc7d3d8, 0xe9b98d, 0xb8c9a8]), roof: r.pick([0x6b6f73, 0x8a4b3c, 0x5d6468, 0x9a5a43]) })
    }
  }
  // Tjusterby: red farmhouses with white corners, barns
  for (const [x, z] of [[297, 181], [312, 205], [290, 198], [318, 224], [296, 222], [280, 236], [308, 166]]) {
    if (!B.free(x, z, 6)) continue
    B.add({ kind: 'red', x, z, w: 11, d: 7, h: 4.8, a: r.range(-.15, .15), wall: 0xffffff, roof: 0x2f2b2a })
  }
  B.occ.push([SITES.manor[0], SITES.manor[1], 11])
  // villages around the labels
  const villages = LABELS.filter(l => l[3] === 'v')
  for (const [, vx, vy] of villages) {
    let n = 0
    for (let i = 0; i < 150 && n < 7; i++) {
      const [x, z] = B.roadside(vx + r.range(-34, 34), vy + 14 + r.range(-24, 24), 6, r())
      if (!okLand(x, z, 1) || L.inField(x, z, 3) || L.builtUp(x, z)) continue
      const barn = r() < .3, w = barn ? r.range(12, 16) : r.range(8, 11), d = barn ? r.range(7, 9) : r.range(5.5, 7)
      if (!B.free(x, z, Math.hypot(w, d) / 2 + 2)) continue
      n++
      if (barn) B.add({ kind: 'barn', x, z, w, d, h: r.range(5, 6.5), a: r() * 3, wall: 0xffffff, roof: r.pick([0x3f4446, 0x5d6468, 0x7c7f80]), rh: d * .62 })
      else if (r() < .6) B.add({ kind: 'red', x, z, w, d, h: r.range(4, 5), a: r() * 3, wall: 0xffffff, roof: r.pick([0x2f2b2a, 0x3d2622]) })
      else B.add({ kind: 'house', x, z, w, d, h: r.range(4, 5), a: r() * 3, wall: r.pick([0xf1d36a, 0xf3f0ea, 0xe8d9b0, 0xb8c9a8]), roof: r.pick([0x3f4446, 0x8a4b3c]) })
    }
  }
  // a few farms along Borgnäsvägen towards Hindhår: a red house and a barn or two each
  for (const [hx, hz] of HAMLETS) {
    let n = 0
    for (let i = 0; i < 50 && n < 3; i++) {
      const [x, z] = B.roadside(hx + r.range(-16, 16), hz + r.range(-14, 14), 6, r())
      if (!okLand(x, z, 1) || L.inField(x, z, 3) || L.builtUp(x, z)) continue
      const barn = n > 0 && r() < .6, w = barn ? r.range(12, 15) : r.range(8, 10), d = barn ? r.range(7, 8.5) : r.range(5.5, 6.5)
      if (!B.free(x, z, Math.hypot(w, d) / 2 + 2)) continue
      n++
      if (barn) B.add({ kind: 'barn', x, z, w, d, h: r.range(5, 6.5), a: r() * 3, wall: 0xffffff, roof: r.pick([0x3f4446, 0x5d6468]), rh: d * .62 })
      else B.add({ kind: 'red', x, z, w, d, h: r.range(4, 4.8), a: r() * 3, wall: 0xffffff, roof: 0x2f2b2a })
    }
  }
  // lonely farms in the countryside
  for (let i = 0; i < 4000 && B.list.length < 600; i++) {
    const [x, z] = B.roadside(r.range(BOARD.x0 + 10, BOARD.x1 - 10), r.range(BOARD.z0 + 10, BOARD.z1 - 10), 5, r())
    if (!okLand(x, z, 2) || L.builtUp(x, z) || L.inField(x, z, 2) || !(L.inField(x, z, 16))) continue
    if (!B.free(x, z, 14)) continue
    const a = r() * 3
    B.add({ kind: 'red', x, z, w: 9, d: 6, h: 4.4, a, wall: 0xffffff, roof: 0x2f2b2a })
    const bx = x + Math.cos(a) * 11, bz = z - Math.sin(a) * 11
    if (okLand(bx, bz) && B.free(bx, bz, 7)) B.add({ kind: 'barn', x: bx, z: bz, w: 13, d: 8, h: 5.5, a: a + Math.PI / 2, wall: 0xffffff, roof: 0x5d6468, rh: 5 })
  }
  B.build(scene)
  scene.add(placeCathedral(L))
  scene.add(placeManor(L))
  const kungsObj = kungsporten(L)
  scene.add(kungsObj)
  const ref = refinery(L, scene, emit)
  return { ref, kungsObj, buildings: B.list }
}

// ---------- silage bales near Tjusterby: clickable ----------
// reach: how far from Tjusterby the fields with bales may be (the board's units; the simplified map's are smaller)
export function buildBales(L, scene, { reach = 170 } = {}) {
  const r = rng(8), spots = []
  const dist = f => Math.hypot(f.x - TJ[0], f.z - TJ[1])
  const near = L.fields.filter(f => dist(f) < reach).sort((a, b) => dist(a) - dist(b)).slice(0, 7)
  for (const f of near) {
    const n = r.int(3, 5), c = Math.cos(f.a), s = Math.sin(f.a)
    for (let k = 0; k < n; k++) {
      const u = r.range(-f.w / 2 + 4, f.w / 2 - 4), v = r.range(-f.d / 2 + 4, f.d / 2 - 4)
      const x = f.x + u * c - v * s, z = f.z + u * s + v * c
      if (spots.some(p => Math.hypot(p.x - x, p.z - z) < 4)) continue
      spots.push({ x, z, a: r() * 3, y: L.height(x, z) })
    }
  }
  const geo = baleGeo(), mat = baleMat()
  const im = new THREE.InstancedMesh(geo, mat, spots.length)
  im.castShadow = im.receiveShadow = true
  const o = new THREE.Object3D(), squash = new Float32Array(spots.length)
  const set = i => {
    const p = spots[i], k = squash[i]
    o.position.set(p.x, p.y + 1.45 * (1 - k * .25), p.z)
    o.rotation.set(0, p.a, 0)
    o.scale.set(1 + k * .25, 1 - k * .25, 1 + k * .15)
    o.updateMatrix()
    im.setMatrixAt(i, o.matrix)
  }
  spots.forEach((_, i) => set(i))
  im.name = 'bales'
  scene.add(im)
  return {
    mesh: im, spots,
    hit(i) { squash[i] = 1 },
    update(dt) {
      let any = false
      for (let i = 0; i < spots.length; i++) if (squash[i] > 0) { squash[i] = Math.max(0, squash[i] - dt * 6); set(i); any = true }
      if (any) im.instanceMatrix.needsUpdate = true
    },
  }
}
