
// Things that appear as the game goes on: data centres, the airport, Tjusterby C, the depot,
// the hockey rink, the swimming hall, bus stops, protesters, sausage parties, envelopes, golden bales.
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'
import { AIR, KREPPELBY } from './data.js'
import { rng, clamp, smooth, lerp, dLine, BOARD } from './geo.js'
import { asphaltLook } from './roadsurface.js'
import { wornAsphalt } from './roadmesh.js'
import { TYPES } from './roadgraph.js'
import { hamari } from '../assets/buildings/hamari.js'
import { HAMARI_YAW, summerBoats } from './hamari.js'
import { part, merge, box, cyl, cone, gable, MAT, mesh, instanced, signMesh, signTexture, twoSided, lotMesh, asphaltLot } from './kit.js'
import { BAY, DC_SPOTS, SITES, SNOW_BACK, TJ, oldAt, fromRunway, DEPOT_LOT, depotAt, SCHAKT_YARD, SCHAKT_HEAPS, SCHAKT_MACHINES, schaktAt, SNIGEL_TANK, SNIGEL_PUMPS, SNIGEL_MEET, SNIGEL_YARD, HAX_GARAGE, snigelAt, BUS_ST, busStAt, ROAD_UP } from './land.js'
import { MODELS, BIG_SIZE, CAR_SIZE } from './vehicles.js'
import { pitLayout } from './fleet.js'
import { airliner } from '../assets/vehicles/airliner.js'
import { carParts } from '../assets/vehicles/car.js'

import { ledMat2, dataCentre } from '../assets/buildings/dataCentre.js'
import { runwayTexture } from '../assets/buildings/runway.js'
import { slab, glass, towerModel } from '../assets/buildings/tower.js'
import { snigelLogo } from '../assets/buildings/snigelLogo.js'
import { benkku } from '../assets/buildings/benkku.js'
import { gupiMast } from '../assets/buildings/gupiMast.js'
import { strom } from '../assets/buildings/strom.js'
import { rink } from '../assets/buildings/rink.js'
import { PITCH, pitch } from '../assets/buildings/pitch.js'
import { swimHall } from '../assets/buildings/swimHall.js'
import { busStop } from '../assets/buildings/busStop.js'
import { busTerminal, busCanopy, busBikeShelter } from '../assets/buildings/busStation.js'
import { crane } from '../assets/machines/crane.js'
import { excavatorStatic, excavatorLoader } from '../assets/vehicles/excavator.js'
import { headlights } from '../assets/vehicles/lights.js'
import { person } from '../assets/people/person.js'
import { policeVan, blueLights } from '../assets/vehicles/police.js'
import { envelope } from '../assets/people/envelope.js'

const easeOutBack = t => { const c = 1.7; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2 }

// a thing that rises out of the ground when built
function riser(obj, dur = 2.2) {
  obj.userData.rise = { t: 0, dur }
  obj.scale.set(1, .001, 1)
  return obj
}
function updateRisers(list, dt) {
  for (const o of list) {
    const r = o.userData.rise
    if (!r || r.t >= r.dur) continue
    r.t = Math.min(r.dur, r.t + dt)
    const k = r.t / r.dur
    o.scale.set(1, Math.max(.001, easeOutBack(k)), 1)
  }
}

// the excavators at the airport's earthworks, in runway coordinates (x along it, z across: the runway ±11 and its lights
// at ±11.5, the taxiway and apron north of it, -z): [x, z, turned, pose]
export const AIR_DIGGERS = [[-60, 21, .6, [-.3, 1.4, .6, .4]], [10, 22, 2.2, [.5, 1.1, 1.6, -.8]], [70, -30, -1, [.1, 1.9, 1.2, 0]]]
function airport(L) {
  const g = new THREE.Group()
  const len = AIR.len, y0 = L.airH
  g.position.set(AIR.x, y0, AIR.y)
  g.rotation.y = -AIR.a * Math.PI / 180
  const flat = (w, d, mat, x, z, y = .1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat)
    m.position.set(x, y, z); m.receiveShadow = true
    return m
  }
  // (the runway, the taxiways and the apron drawn over everything laid on the ground under them: the dump trucks' haul
  // roads and digs, infra.js dirtWorks at -2 and -3, gone anyway once the terminal stands)
  const concrete = standardMat({ color: 0xb9bab4, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  const asphalt = standardMat({ color: 0x55595c, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  const dirt = flat(len + 40, 112, standardMat({ color: 0x9c7b52, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }), 0, -28, .05)
  const runwayMat = standardMat({ map: runwayTexture(), roughness: .85, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })
  const runway = flat(len, 22, runwayMat, 0, 0, .16)
  const done = new THREE.Group()
  const lawn = flat(len + 24, 104, standardMat({ color: 0x9ec46e, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }), 0, -28, .06)
  const apron = new THREE.Group()
  apron.add(flat(150, 8, asphalt, -15, -24, .14), flat(8, 24, asphalt, -88, -12, .14), flat(8, 24, asphalt, 50, -12, .14))
  apron.add(flat(110, 18, concrete, 0, -40, .15))
  done.add(lawn, apron)
  // terminal
  const term = new THREE.Group()
  term.add(mesh(merge([
    part(box(92, 2, 16), 0x76797b, { y: 0 }),
    part(box(92, 7, 15), 0xeef1f3, { y: 2, z: -.5 }),
    part(box(94, .8, 17.6), 0xdfe3e6, { y: 9 }),
    part(box(92.2, 1, 15.2), 0x2f6fb3, { y: 7.6, z: -.5 }),
    part(box(8, 10, 8), 0xeef1f3, { x: -50, y: 0, z: -2 }),
    part(cyl(.6, .6, 5, 6), 0x9aa0a3, { x: -12, y: 0, z: 9.5 }), part(box(4, 3, 8), 0xdfe3e6, { x: -12, y: 4, z: 12 }),
    part(cyl(.6, .6, 5, 6), 0x9aa0a3, { x: 16, y: 0, z: 9.5 }), part(box(4, 3, 8), 0xdfe3e6, { x: 16, y: 4, z: 12 }),
  ])))
  const glass = new THREE.Mesh(new THREE.BoxGeometry(88, 4.6, .3).translate(0, 2.3, 0), MAT.glass)
  glass.position.set(0, 2.4, 7.1)
  term.add(glass)
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(56, 3.2), standardMat({ map: signTexture('HELSINGFORS–TJUSTERBY FLYGPLATS', { w: 1024, h: 64, bg: '#2f6fb3', fg: '#fff', font: '700 40px Rubik, sans-serif' }) }))
  sign.position.set(0, 8.1, 7.42)
  term.add(sign)
  term.position.set(2, 0, -58)
  done.add(term)
  // tower and hangar
  const tower = mesh(merge([
    part(cyl(1.8, 2.4, 24, 12), 0xe6e9eb), part(cyl(4.4, 3.4, 1.4, 12), 0xdfe3e6, { y: 24 }),
    part(cyl(4.2, 4.2, 3.6, 12), 0x5aa9d6, { y: 25.4 }), part(cyl(4.8, 4.6, 1, 12), 0xdfe3e6, { y: 29 }),
    part(cyl(.15, .15, 4, 4), 0x555555, { y: 30 }),
  ]))
  tower.position.set(58, 0, -64)
  done.add(tower)
  const hangar = mesh(merge([
    part(new THREE.CylinderGeometry(11, 11, 30, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), 0xb8c0c5, { y: 0 }),
    part(box(22, 10.5, .4), 0x8a949b, { z: 15 }),
  ]))
  hangar.position.set(-78, 0, -62); hangar.rotation.y = Math.PI / 2
  done.add(hangar)
  // parked planes at the gates
  // (standing on their wheels; their navigation lights on, nothing flashing: airliner.js)
  const parked = new THREE.Group()
  for (const [x, z] of [[-14, -38], [18, -38]]) {
    const p = airliner({ parked: true }); p.position.set(x, 0, z); p.rotation.y = Math.PI / 2; p.scale.setScalar(.85)
    parked.add(p)
  }
  done.add(parked)
  // runway edge lights and windsock
  const lights = []
  for (let u = -len / 2; u <= len / 2; u += 8) for (const v of [-11.5, 11.5]) lights.push({ x: u, y: .1, z: v })
  const lightMesh = instanced(box(.5, .4, .5), MAT.lamp, lights, { shadow: false })
  done.add(lightMesh)
  const sock = mesh(merge([part(cyl(.15, .15, 7, 5), 0xdddddd), part(cone(.8, 4, 8).rotateZ(-Math.PI / 2), 0xff7a2a, { y: 6.5, x: 0 })]))
  sock.position.set(60, 0, 18)
  done.add(sock)
  // construction kit
  const build = new THREE.Group()
  build.add(dirt)
  const cranes = []
  for (const [x, z] of [[30, -44], [-40, -66]]) {
    const c = crane(); c.position.set(x, 0, z); build.add(c); cranes.push(c)
  }
  // (each posed once, digging, reaching or with its bucket up, and baked: excavator.js excavatorStatic)
  // (south of where the runway goes, clear of it and its edge lights, and east of the apron: AIR_DIGGERS)
  for (const [x, z, a, p] of AIR_DIGGERS) { const e = excavatorStatic(...p); e.position.set(x, 0, z); e.rotation.y = a; e.scale.setScalar(BIG_SIZE); build.add(e) }
  g.add(build, runway, done)
  return {
    group: g, runway, done, build, term, cranes, sock,
    // the airport is built in stages; x runs from 0 (nothing) to 5 (open): 1 the earthworks, 2 the runway,
    // 3 the terminal, 4 the tower and hangar, 5 the first flight (lawn, parked planes, windsock, no more cranes)
    setLevel(x) {
      g.visible = x > 0
      build.visible = x > 0 && x < 5
      const k = clamp(x - 1, 0, 1)
      runway.visible = k > 0; runway.scale.x = Math.max(.001, k); runway.position.x = -len / 2 * (1 - k)
      lightMesh.visible = x >= 2
      apron.visible = x >= 2.4
      term.visible = x > 2; term.scale.y = Math.max(.001, smooth(0, 1, x - 2))
      tower.visible = hangar.visible = x > 3; tower.scale.y = hangar.scale.y = Math.max(.001, smooth(0, 1, x - 3))
      lawn.visible = parked.visible = sock.visible = x >= 5
    },
    // stage 0: nothing, 1: building (p: 0…1 of the whole thing), 2: open
    setStage(stage, p = 1) { this.setLevel(stage === 0 ? 0 : stage === 2 ? 5 : 5 * p) },
  }
}
// ---------- stations on Östbanan (Tjusterby C, Borgå) ----------
export function station(L, rail, site, name, wall) {
  // nearest point on the rail line
  let best = 0, bd = 1e9
  rail.S.forEach((p, i) => { const d = Math.hypot(p.x - site[0], p.z - site[1]); if (d < bd) { bd = d; best = i } })
  const p = rail.S[best], s = p.s
  const g = new THREE.Group()
  g.position.set(p.x, p.y - .55, p.z)
  // the building (local +z) goes on the side of the line the site is on
  const flip = (site[0] - p.x) * p.rx + (site[1] - p.z) * p.rz < 0 ? Math.PI : 0
  g.rotation.y = -Math.atan2(-p.rx, p.rz) + flip
  const parts = [
    part(box(56, 1.1, 3), 0xbdb8ac, { y: 0, z: 5.7 }), part(box(56, 1.1, 3), 0xbdb8ac, { y: 0, z: -5.7 }),
    part(box(56, .12, .35), 0xf2d64a, { y: 1.1, z: 4.4 }), part(box(56, .12, .35), 0xf2d64a, { y: 1.1, z: -4.4 }),
    // canopies
    ...[-1, 1].flatMap(sd => [part(box(30, .4, 3.6), 0x7a2f2a, { y: 4.6, z: sd * 5.9 }), ...[-12, -4, 4, 12].map(x => part(box(.3, 3.6, .3), 0x5d6468, { x, y: 1.1, z: sd * 6.2 }))]),
    // footbridge
    part(box(3, .6, 22), 0x9aa0a3, { x: 22, y: 8.4 }), part(box(3.2, 1.2, .2), 0x9aa0a3, { x: 22, y: 9, z: 11 }),
    part(box(3, 9, 3), 0xbdb8ac, { x: 22, y: 0, z: 9.8 }), part(box(3, 9, 3), 0xbdb8ac, { x: 22, y: 0, z: -9.8 }),
    // station building on the south side
    part(box(16, 5.5, 8), wall, { y: 0, z: 13.5 }),
    part(box(.5, 5.5, 8.2), 0xfbf8ef, { x: -8, y: 0, z: 13.5 }), part(box(.5, 5.5, 8.2), 0xfbf8ef, { x: 8, y: 0, z: 13.5 }),
    part(gable(16, 8, 3.6, .8), 0x7a2f2a, { y: 5.5, z: 13.5 }),
    part(box(3, 3, 3), wall, { y: 8, z: 13.5 }), part(cone(2.4, 3.2, 4), 0x7a2f2a, { y: 11, z: 13.5, ry: Math.PI / 4 }),
    ...[-5, -1.8, 1.8, 5].map(x => part(box(1.4, 2.2, .2), 0x3b4a55, { x, y: 1.6, z: 9.4 })),
    part(box(2, 3, .2), 0x6a5040, { x: 0, y: 0, z: 17.6 }),
  ]
  // The straight platforms overhang the sloping rail bank. Carry each end,
  // both stair towers and the station house down to the local terrain.
  const c = Math.cos(g.rotation.y), sn = Math.sin(g.rotation.y)
  const base = (x, z, w, d) => {
    let bottom = 0
    for (const u of [x - w / 2, x, x + w / 2]) for (const v of [z - d / 2, z, z + d / 2]) {
      const wx = p.x + c * u + sn * v, wz = p.z - sn * u + c * v
      bottom = Math.min(bottom, L.height(wx, wz) - g.position.y - .6)
    }
    if (bottom < 0) parts.push(part(box(w, -bottom + .04, d), 0x99958c, { x, y: bottom, z }))
  }
  for (const side of [-1, 1]) {
    for (let x = -26; x <= 26; x += 4) base(x, side * 5.7, 4, 2.8)
    base(22, side * 9.8, 2.95, 2.95)
  }
  base(0, 13.5, 16.4, 8.1)
  g.add(mesh(merge(parts)))
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20), standardMat({ map: signTexture('🕓', { w: 64, h: 64, bg: '#fff', font: '48px sans-serif' }) }))
  clock.position.set(0, 9.6, 11.95)
  const s1 = signMesh(name, 10, 1.6, { w: 512, h: 80, bg: '#1d5fa8', fg: '#fff', font: '700 52px Rubik, sans-serif', double: true })
  s1.position.set(0, 7, 9.35)
  const s2 = s1.clone(); s2.position.set(-14, 3.2, -6.2)
  const s3 = s1.clone(); s3.position.set(-14, 3.2, 6.2)
  g.add(clock, s1, s2, s3)
  return { group: g, s }
}

// Kullo åkeri: the blue shed, and its lot to the east (DEPOT_LOT in land.js): a bay for each tanker, which the tankers
// themselves park in (infra.routes.lastbil, vehicles.js), white lines between the bays, arrows down the aisles, a
// diesel pump by the way out and a driveway down to the Sköldvik road
// asphalt laid over the ground in the depot's frame, from (x0, z0) to (x1, z1) in steps of st: each vertex `lift` over
// the ground as drawn (L.groundY: the terrain mesh, straight between its points, can stand above L.height in a hollow
// such as the ditch by a road; the higher of the two). It runs up to the roads' edges and never over them: a cell
// wholly on a road is left out, and a vertex on one is slid off it, down the distance to the road, to ED (in drape) from
// its edge, so the asphalt's edge follows the road's
// shape(x, z), if given: a shape that isn't a rectangle, by how far outside it a point is (less than 0 inside). Only the
// cells with a corner inside are laid, their corners outside it slid onto its edge
// flat: a car park on a flat pad (level.js): its top lies flat, lift over the pad (at's height), right to
// its edges; else, where it meets a road, it comes up level with the road's surface (a driveway onto it), just under it.
// skirt: a concrete skirt round its outer edge (false: none, a kerb has its own)
function drape(L, [x0, x1, z0, z1], color, st = .5, lift = .14, [toW, at] = [depotAt, SITES.depot], shape = null, flat = false, skirt = true) {
  const y0 = L.height(...at), nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st), pos = []
  const gy = (x, z) => Math.max(L.height(x, z), L.groundY ? L.groundY(x, z) : -Infinity)
  const rd = (lx, lz) => L.roadD(...toW(lx, lz))
  // (a flat car park lies over the end of a road that runs into it, and stops short of any that passes it by: it is laid
  // where no road passes; anything else tucks in just under the road's edge, level with it)
  const ED = flat ? -Infinity : -.25
  const on = [], off = [], V = [], sh = (lx, lz) => shape(...toW(lx, lz))
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    let lx = lerp(x0, x1, i / nx), lz = lerp(z0, z1, j / nz)
    on.push(rd(lx, lz) < ED)
    off.push(!!shape && sh(lx, lz) > 0)
    for (let k = 0, d; shape && k < 4 && (d = sh(lx, lz)) > .02; k++) {
      const gx = sh(lx + .2, lz) - sh(lx - .2, lz), gz = sh(lx, lz + .2) - sh(lx, lz - .2), g = Math.hypot(gx, gz) || 1
      lx -= d * gx / g; lz -= d * gz / g
    }
    // (and never out past its rectangle: the lot's clip (kit.js lotMesh) is its top's bounding box, and a corner slid out
    // past the edge would stop the roads that run into it short of where its asphalt begins, a strip of ground between)
    lx = Math.min(x1, Math.max(x0, lx)); lz = Math.min(z1, Math.max(z0, lz))
    for (let k = 0, d; k < 4 && (d = rd(lx, lz)) < ED; k++) {
      const gx = rd(lx + .2, lz) - rd(lx - .2, lz), gz = rd(lx, lz + .2) - rd(lx, lz - .2), g = Math.hypot(gx, gz) || 1
      lx += (ED - d) * gx / g; lz += (ED - d) * gz / g
    }
    const w = toW(lx, lz), g0 = gy(...w), T = !flat && L.roadD(...w) < 1.5 && L.roadTop?.(...w)
    const top = flat ? y0 + lift : T ? lerp(T[0] - .03, Math.max(g0 + lift, T[0] - .03), smooth(.3, 1.5, L.roadD(...w))) : g0 + lift
    V.push([lx, top - y0, lz, Math.min(g0, top) - y0, lx !== lerp(x0, x1, i / nx) || lz !== lerp(z0, z1, j / nz)])
  }
  const at_ = (i, j) => i * (nz + 1) + j
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const k = [at_(i, j), at_(i, j + 1), at_(i + 1, j), at_(i + 1, j + 1)]
    if (k.every(q => on[q])) continue
    if (k.every(q => off[q])) continue
    const [a, b, c, d] = k.map(q => V[q].slice(0, 3))
    pos.push(...a, ...b, ...c, ...c, ...b, ...d)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.computeVertexNormals()
  if (shape || !skirt) return part(geo, color)
  // a concrete skirt round its outer edge, from the asphalt's edge down into the ground (none along a road's edge)
  const sk = [], edge = [...Array.from({ length: nx + 1 }, (_, i) => at_(i, 0)), ...Array.from({ length: nz }, (_, j) => at_(nx, j + 1)),
    ...Array.from({ length: nx }, (_, i) => at_(nx - 1 - i, nz)), ...Array.from({ length: nz }, (_, j) => at_(0, nz - 1 - j))]
  for (let e = 1; e < edge.length; e++) {
    const p = V[edge[e - 1]], q = V[edge[e]]
    // (not where its edge has been slid along a road's, unless it lies flat: the road's own edge is there). It goes on
    // a little way under the ground before it ends
    if (on[edge[e - 1]] || on[edge[e]] || (!flat && (p[4] || q[4]))) continue
    const top = [p[0], p[1] - .01, p[2]], top2 = [q[0], q[1] - .01, q[2]], bot = [p[0], p[3] - .6, p[2]], bot2 = [q[0], q[3] - .6, q[2]]
    // (both ways round: seen from outside whichever way the edge runs)
    sk.push(...top, ...bot, ...top2, ...top2, ...bot, ...bot2, ...top, ...top2, ...bot, ...top2, ...bot2, ...bot)
  }
  if (!sk.length) return part(geo, color)
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sk, 3))
  sg.computeVertexNormals()
  return merge([part(geo, color), part(sg, 0xa9a69c)])
}

// the workers' cars, parked where they work (Kullo åkeri, Box Schakt, Neste's gate at Sköldvik): the road cars' model,
// each at [lx, lz, ry] in a site's frame (toW, at: as drape's), on the ground there
export const STAFF_COLORS = [0xd8d8d4, 0x2b2f33, 0x9aa3a8, 0x8f1d1d, 0x2f4f7a, 0xf4f4f2, 0x3e5a3a, 0xb8a27a]
function staffCars(L, spots, [toW, at], seed) {
  const r = rng(seed), y0 = L.height(...at)
  return carParts(spots.map(([lx, lz, ry], i) => {
    const [x, z] = toW(lx, lz)
    return { x: lx, y: Math.max(L.height(x, z), L.groundY ? L.groundY(x, z) : -Infinity) - y0 + .2, z: lz, ry: ry + r.range(-.05, .05), s: CAR_SIZE, color: STAFF_COLORS[(seed * 5 + i * 3) % STAFF_COLORS.length] }
  }))
}
// Neste's staff car park at Sköldvik, beside the end of the road by the refinery's gate (NESTE_STAFF: its middle), off
// the road a little way, a row of cars nosed in away from it
export const NESTE_STAFF = [236, 513]
// its surface round NESTE_STAFF: [x0, x1, z0, z1]
export const NESTE_LOT = [-11, 6, -6.2, 6.2]
function nesteStaff(L) {
  const [cx, cz] = L.map?.nesteStaff ?? oldAt(...NESTE_STAFF), fr = [(lx, lz) => [cx + lx, cz + lz], [cx, cz]], g = new THREE.Group()
  g.add(mesh(merge([drape(L, NESTE_LOT, 0x55595b, .5, .14, fr)])))
  g.add(staffCars(L, [-4.2, -1.4, 1.4, 4.2].map(z => [2.6, z, 0]), fr, 31))
  g.position.set(cx, L.height(cx, cz), cz)
  return g
}
function depot(L) {
  const g = new THREE.Group(), D = DEPOT_LOT, [x0, x1, z0, z1] = D.slab, ASPH = 0x55595b, LINE = 0xeeeeee
  const bx = (D.x[0] + D.x[1]) / 2, bl = D.x[1] - D.x[0]
  // an arrow painted on the asphalt at (x, z), pointing along a (rotation.y)
  const arrow = (x, z, a) => {
    const tx = x + Math.cos(a) * 1.4, tz = z - Math.sin(a) * 1.4
    return [part(box(2.8, .05, .4), LINE, { x, y: .21, z, ry: a }),
      ...[a + 2.4, a - 2.4].map(b => part(box(1.4, .05, .4), LINE, { x: tx + Math.cos(b) * .6, y: .21, z: tz - Math.sin(b) * .6, ry: b }))]
  }
  g.add(mesh(merge([
    part(box(26, 8, 15), 0x2f6fb3), part(gable(26, 15, 2.4, .4), 0x5d6468, { y: 8 }),
    ...[-8, 0, 8].map(x => part(box(6, 5.6, .2), 0x9aa3a8, { x, y: 0, z: 7.55 })),
    // the lot (on its pad, level with the shed), the forecourt in front of the doors and the driveway down to the road:
    // the lot flat on its pad, the rest laid on the ground as it is, up to the roads' edges and level with them there
    drape(L, D.slab, ASPH, .5, .2, undefined, null, true),
    drape(L, [-13, x0 + .5, 7.4, 19], ASPH, .5),
    drape(L, [D.rear - 3.5, D.out + 3.5, z1 - .5, z1 + 9], ASPH),
    // the bays: lines between them, and a stop line at each end
    ...Array.from({ length: D.bays + 1 }, (_, k) => part(box(bl, .05, .2), LINE, { x: bx, y: .21, z: D.z0 + D.w / 2 - k * D.w })),
    ...D.x.map(x => part(box(.2, .05, D.bays * D.w), LINE, { x, y: .21, z: D.z0 + D.w / 2 - D.bays * D.w / 2 })),
    // one way round: up the rear aisle, out along the front one and back along the south
    ...arrow(D.rear, 12, Math.PI / 2), ...arrow(D.rear, -14, Math.PI / 2), ...arrow(D.front, -14, -Math.PI / 2), ...arrow(D.front, 12, -Math.PI / 2), ...arrow(28, D.south, Math.PI),
    // the diesel pump by the way out, and the lamp posts
    part(box(1.4, .3, 3), 0x9aa3a8, { x: D.front + 2.6, y: .2, z: 16 }), part(box(.9, 2.2, 1.4), 0xe4b45c, { x: D.front + 2.6, y: .5, z: 16 }),
    ...[[x0 + .6, z0 + .6], [x1 - .6, z0 + .6], [x1 - .6, z1 - .6], [x0 + .6, -2]].flatMap(([x, z]) => [part(box(.3, 7, .3), 0x777777, { x, z }), part(box(1.4, .3, .5), 0x777777, { x, y: 7, z })]),
  ])))
  const sign = signMesh('KULLO ÅKERI', 12, 2, { w: 512, h: 80, bg: '#fff', fg: '#2f6fb3', font: '800 56px Rubik, sans-serif' })
  sign.position.set(0, 9.2, 7.65)
  g.add(sign)
  // (the workers' cars, on the apron in front of the doors, along its far edge, nosed in towards the building)
  g.add(staffCars(L, [-11.2, -8.6, -6, -3.4].map(x => [x, 16.6, Math.PI / 2]), [depotAt, SITES.depot], 11))
  return g
}

// A loader's arm at work (an excavator: excavator.js excavatorLoader, ld): between its heap (toHeap: from the loader, in its parent's
// frame) and the bed of the truck it fills. load: { obj, f, snow }, f running 0 to 1 through one bucketful (swing over to .3,
// tip .3 to .55, swing back to .85, dig), or null (waiting by the heap). Returns update(dt, load, emit, calm)
export function loaderArm(ld, toHeap) {
  // the loader's two poses: at the heap (its near side, a little up it) and over a truck's bed; f runs through one
  // bucketful while a truck is loaded (vehicles.js LOADING): swing over (to .3), tip (.3 to .55), swing back (to .85), dig
  const heapD = Math.hypot(...toHeap)
  // (its reach as the old loader's, made for one at size 1: scaled with it)
  const scl = ld.scale
  const heapPose = { yaw: Math.atan2(-toHeap[1], toHeap[0]), d: heapD - 3.4 * scl - ld.pivot.x, h: -.9 * scl }
  const cur = { yaw: heapPose.yaw, d: heapPose.d, h: heapPose.h + 1.5 * scl, curl: .3 }
  const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _box = new THREE.Box3()
  let tipped = false
  return (dt, load, emit, calm) => {
    let want = { ...heapPose, h: heapPose.h + 1.6 * scl, curl: .3 }, lump = true
    if (load) {
      // the bed, in the loader's frame
      _box.setFromObject(load.obj.userData.load).getCenter(_v); ld.g.updateWorldMatrix(true, false); ld.g.worldToLocal(_v)
      const dx = _v.x, dz = _v.z, over = { yaw: Math.atan2(-dz, dx), d: Math.hypot(dx, dz) - ld.pivot.x + .4 * scl, h: _v.y - ld.pivot.y + 2.4 * scl }
      const f = load.f, sm = (a, b) => smooth(a, b, f)
      const mix = (A, B, k) => ({ yaw: A.yaw + Math.atan2(Math.sin(B.yaw - A.yaw), Math.cos(B.yaw - A.yaw)) * k, d: lerp(A.d, B.d, k), h: lerp(A.h, B.h, k) })
      if (f < .3) want = { ...mix(want, over, sm(.02, .3)), curl: .3 }
      else if (f < .55) { want = { ...over, curl: .3 - 1.9 * Math.sin(Math.PI * sm(.3, .55)) }; lump = f < .4 }
      else if (f < .85) { want = { ...mix(over, heapPose, sm(.55, .85)), curl: .2 }; lump = false }
      else { want = { ...heapPose, h: heapPose.h + Math.sin(Math.PI * sm(.85, 1)) * -.4 * scl, curl: .2 + sm(.88, 1) * .3 }; lump = f > .95 }
      if (f >= .38 && f < .55 && !tipped) { tipped = true; if (!calm) { ld.lip(_w); emit.burst(_w.x, _w.y - 1, _w.z, 12, { color: load.snow ? 0xf4f8fc : 0x9a8a6a, size: 1.4, grow: 3, life: 1, rise: 2, speed: 4, alpha: .8 }) } }
      if (f > .6) tipped = false
    }
    const k = 1 - Math.exp(-dt * 9)
    cur.yaw += Math.atan2(Math.sin(want.yaw - cur.yaw), Math.cos(want.yaw - cur.yaw)) * k
    cur.d = lerp(cur.d, want.d, k); cur.h = lerp(cur.h, want.h, k); cur.curl = lerp(cur.curl, want.curl, k)
    ld.reach(cur.yaw, cur.d, cur.h, cur.curl)
    ld.lump.visible = lump
  }
}

// A stop of the dump trucks' winter round (fleet.js routes.stops, vehicles.js roam's nextStop), beside the patch at the
// end of its spur (drawn by infra.js dirtWorks), on the side of it with dry land off the road:
// - a snow pile ('pile'): the towns' ploughed snow in a heap, and a loader that fills the trucks from it (winter only)
// - a gravel pit ('pit'): heaps of gravel, a screen on legs over one, and a loader that fills the trucks
// - the snow tip ('snow'): a quay (laituri) the trucks back onto to tip the snow into the river
// update(dt, loads): loads, vehicles.dumpers.stopLoads(), the trucks being loaded at stops ({ obj, f, at })
function stopSite(L, id, sp, e) {
  const kind = id.split(':')[0], [a, b] = sp, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  // (the loader beside where the truck stands, its heaps further out, all clear of the roads: fleet.js pitLayout)
  const lay = pitLayout(sp, e, L.dirtD ?? L.roadD, L.isWater ?? (() => false), kind === 'pit'), { c, heap } = lay
  const g = new THREE.Group(); g.position.set(c[0], L.height(c[0], c[1]) + .1, c[1])
  const hx = heap[0] - c[0], hz = heap[1] - c[1]
  // (each heap on the ground under it, in the loader's frame)
  const rel = q => ({ x: q.x - c[0], y: L.height(q.x, q.z) - g.position.y - .1, z: q.z - c[1] })
  let arm = null
  if (kind === 'pile' || kind === 'pit') {
    const P = lay.parts.slice(1).map(q => ({ ...q, ...rel(q) }))
    const parts = kind === 'pile'
      ? [part(cone(5, 3.4, 9), 0xeef2f6, P[0]), part(cone(3, 2, 8), 0xe4e9ee, P[1])]
      : [
          part(cone(4.6, 3.8, 9), 0x8f8a7a, P[0]), part(cone(3.4, 2.8, 8), 0xa08960, P[1]), part(cone(3, 2.4, 8), 0x9a9894, P[2]),
          // (the screen over the second heap: a hopper on four legs)
          ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([p, q]) => part(box(.3, 4.4, .3), 0x5d6468, { x: P[1].x + p * 1.4, y: P[1].y + .1, z: P[1].z + q * 1.4 })),
          part(box(3.6, 1.6, 3.6), 0xf2b630, { x: P[1].x, y: P[1].y + 4.5, z: P[1].z }),
        ]
    g.add(mesh(merge(parts)))
    const ld = excavatorLoader(LOADER_SIZE); g.add(ld.g)
    arm = loaderArm(ld, [hx, hz])
    if (kind === 'pile') g.userData.winterOnly = true
  }
  if (kind === 'snow') {
    // the quay (laituri) the trucks back onto to tip: a concrete deck from the patch out over the water, level with the
    // ground where the truck stands, deep enough to reach down into the water, with a wheel stop along its outer edge
    // and a bollard at each corner. In its own frame: x out along the spur from where the truck stands, z across
    const q = new THREE.Group(), top = L.height(e[0], e[1]) + .04, OUT = SNOW_BACK + 5
    q.position.set(e[0] - c[0], -g.position.y, e[1] - c[1]); q.rotation.y = Math.atan2(-u[1], u[0])
    q.add(mesh(merge([
      part(box(OUT + 3, 2.4, 7), 0x9c9a92, { x: (OUT - 3) / 2, y: top - 2.4 }),
      part(box(.5, .45, 6.4), 0xd9a52b, { x: OUT - .6, y: top }),
      ...[-3.1, 3.1].map(z => part(cyl(.22, .22, .7, 8), 0x3a3a3a, { x: OUT - .4, y: top, z })),
    ])))
    g.add(q)
  }
  return {
    group: g,
    update(dt, loads, emit, calm, winter) {
      if (g.userData.winterOnly) g.visible = winter > .5
      if (arm && dt && g.visible) arm(dt, loads?.find(q => q.at === id) ?? null, emit, calm)
    },
  }
}

// Box Schakt: a gravel yard with heaps, a site hut and room for SCHAKT_MAX excavators (shown: one per machine bought);
// with the rock crusher (p_kross) a crusher and its conveyor stand at the back. The first machine is the loader by the
// loading spot (SCHAKT_YARD): it fills each dump truck that comes home (update, from vehicles.dumpers.loading()), and
// the trucks park in the bays on the east side when the drivers have had enough
const SCHAKT_MAX = 6
// the excavators that fill the trucks (at Box and the winter round's stops): at the trucks' size, like the one the
// low-loader carries
const LOADER_SIZE = BIG_SIZE
function schakt(L) {
  const g = new THREE.Group(), Y = SCHAKT_YARD, [x0, x1, z0, z1] = Y.slab, GRAV = 0xb59a6a, FENCE = 0xd9573f
  const fr = [schaktAt, SITES.schakt], y0 = L.height(...SITES.schakt), gy = (x, z) => L.height(...schaktAt(x, z)) - y0
  const bz = Array.from({ length: Y.bays }, (_, i) => Y.z0 - i * Y.w), heap = h => part(cone(h.r, h.h, h.n), h.color, { x: h.x, z: h.z })
  const fence = (ax, az, bx, bz_) => { const l = Math.hypot(bx - ax, bz_ - az); return part(box(l, 1.4, .3), FENCE, { x: (ax + bx) / 2, y: gy((ax + bx) / 2, (az + bz_) / 2), z: (az + bz_) / 2, ry: -Math.atan2(bz_ - az, bx - ax) }) }
  g.add(mesh(merge([
    // the gravel, and the drive out to r0 (both on the ground, clear of the road)
    drape(L, Y.slab, GRAV, .5, .12, fr), drape(L, [Y.gate - 4.5, Y.gate + 4.5, z1 - .5, 34], GRAV, .5, .12, fr),
    // heaps, the site hut by the gate and the fence round the yard, open at the gate
    ...SCHAKT_HEAPS.filter(h => !h.kross).map(heap),
    part(box(7, 3, 3.4), 0xf2b630, { x: -11, z: 17 }), part(box(7.4, .3, 3.8), 0x5d6468, { x: -11, y: 3, z: 17 }),
    fence(x0, z0, x1, z0), fence(x0, z0, x0, z1), fence(x1, z0, x1, z1), fence(x0, z1, Y.gate - 5, z1), fence(Y.gate + 5, z1, x1, z1),
    // the parking bays: a concrete strip with a white line between each two
    part(box(x1 - Y.aisle - 2.5, .1, Y.w * Y.bays), 0x9c9a92, { x: (Y.aisle + 2 + x1 - .5) / 2, y: gy(Y.bayX, 4) + .1, z: Y.z0 + Y.w / 2 - Y.w * Y.bays / 2 }),
    ...[...bz.map(z => z + Y.w / 2), bz.at(-1) - Y.w / 2].map(z => part(box(x1 - Y.aisle - 3, .05, .25), 0xeeeeee, { x: (Y.aisle + 2.5 + x1 - .5) / 2, y: gy(Y.bayX, z) + .2, z })),
  ])))
  // (the workers' cars, inside the fence between the hut and the gate, nosed in towards the fence)
  g.add(staffCars(L, [[-6.2, 19.6, -Math.PI / 2], [-3.8, 19.6, -Math.PI / 2]], fr, 12))
  const sign = signMesh('BOX SCHAKT', 10, 1.7, { w: 512, h: 80, bg: '#f2b630', fg: '#2b2b2b', font: '800 54px Rubik, sans-serif', double: true })
  sign.position.set(-11, 4.6, 18.8)
  g.add(sign)
  const ld = excavatorLoader(LOADER_SIZE); ld.g.position.set(Y.loader[0], gy(...Y.loader) + .1, Y.loader[1]); g.add(ld.g)
  const machines = [ld.g, ...SCHAKT_MACHINES.map(([x, z, a, p]) => {
    const e = excavatorStatic(...p); e.position.set(x, gy(x, z) + .2, z); e.rotation.y = a; e.scale.setScalar(BIG_SIZE); g.add(e); return e
  })]
  machines.forEach(m => { m.visible = false })
  let shown = 0, away = false
  const crusher = mesh(merge([
    part(box(6, 5, 5), 0x5d6468, { x: 2, z: -8 }), part(cone(3, 3, 4), 0x777777, { x: 2, y: 5, z: -8, ry: Math.PI / 4 }),
    part(box(12, .5, 1.4), 0x333333, { x: -6, y: 4, z: -8, rz: -.35 }), ...SCHAKT_HEAPS.filter(h => h.kross).map(heap),
  ]))
  crusher.visible = false
  g.add(crusher)
  const arm = loaderArm(ld, [Y.heap[0] - Y.loader[0], Y.heap[1] - Y.loader[1]])
  return {
    group: g,
    // n machines (the loader first), and with away one of the others is out at a building site (vehicles.dumpers' kit)
    set(n, kross) { shown = n; machines.forEach((m, i) => { m.visible = i < n && !(away && i === n - 1 && n > 1) }); crusher.visible = !!kross },
    away(on) { if (!!on !== away) { away = !!on; this.set(shown, crusher.visible) } },
    update(dt, load, emit, calm) { if (ld.g.visible && dt) arm(dt, load, emit, calm) },
  }
}

// Biltema by Kungsporten (p_biltema): a big blue shed with a car park in front (local +z), where the dump trucks park
// for their coffee break (vehicles.dumpers, infra.routes.coffee). The shed is a group of its own (userData.shed), standing on
// y = 0, so it can rise out of the ground while it is built (a crane beside it: userData.crane)
export function biltema() {
  const g = new THREE.Group()
  // the car park, under the winter's snow like Snigel's and Kungsporten's (towns.js: the same asphalt and paint)
  // (drawn over the end of its road, which runs on into it just under its top: kit.js MAT.lot; a slab deep enough
  // that where the ground falls away from it its edge still reaches down into it)
  const lot = asphaltLot(standardMat({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  g.add(lotMesh(merge([
    // reaching east past the shed for the last bays
    part(box(33.2, 1.6, 32), 0x55595c, { x: 1.6, y: ROAD_UP - 1.6, z: 4 }),
    // ten bays (infra.routes.coffee), and the lane in front of them, which Biltema's road (r13) comes up into from the east
    ...Array.from({ length: 11 }, (_, k) => part(box(.2, .06, 9), 0xe8e6df, { x: -14.2 + k * 3.2, y: ROAD_UP - .03, z: 5.5 })),
  ]), lot, { shadow: false }))
  // the real one (Ratsumestarinkatu, Kuninkaanportti): a low blue box with a yellow logo band, a glazed entrance with a
  // canopy and a cart bay, a loading dock on the side, plant on the flat roof, and a tall pylon sign by the car park
  const BL = 0x1f5fae, YL = 0xffd21f, GR = 0x7c7f80
  const shed = new THREE.Group()
  shed.add(mesh(merge([
    part(box(24, 7, 11), BL, { z: -6 }), part(box(24.4, .4, 11.4), GR, { y: 7, z: -6 }),
    part(box(24.2, .6, 11.2), 0x174a8a, { y: 7.4, z: -6 }),                      // parapet
    part(box(24.2, .9, .1), 0x174a8a, { y: 0, z: -.4 }),                         // plinth strip
    part(box(24.2, .35, .12), YL, { y: 3.9, z: -.42 }),                          // yellow stripe along the front
    // entrance: glazed bay with a canopy on two posts, and a cart bay beside it
    part(box(7, .3, 2.2), YL, { x: -4, y: 3.4, z: .6 }),
    ...[-7.3, -.7].map(x => part(box(.2, 3.4, .2), 0xcfd3d6, { x, z: 1.5 })),
    part(box(3, 1.4, 1.3), 0x9aa0a3, { x: 7, y: 0, z: .3 }),                     // cart shelter
    part(box(3.2, .15, 1.5), YL, { x: 7, y: 1.4, z: .3 }),
    // loading dock at the east side: a ramp with two shutter doors
    part(box(.3, 1.2, 6), 0x9a9d9e, { x: 12.3, y: 0, z: -6 }),
    ...[-8, -4.5].map(z => part(box(.15, 2.6, 2.2), 0xb8bcbe, { x: 12.2, y: 1.2, z })),
    // rooftop plant
    part(box(3.4, 1.3, 2.4), 0xa7adb0, { x: -6, y: 7.4, z: -8 }), part(box(2.6, 1.1, 2), 0xa7adb0, { x: 3, y: 7.4, z: -9 }),
    part(cyl(.4, .4, 1.2, 8), 0x6e7376, { x: 8, y: 7.4, z: -7 }), part(cyl(.4, .4, 1.2, 8), 0x6e7376, { x: 9.4, y: 7.4, z: -7 }),
    // wall lights over the entrance
    ...[-7.5, 0, 7.5].map(x => part(box(.5, .25, .3), 0xeeeeee, { x, y: 5.6, z: -.3 })),
  ])))
  const glass = new THREE.Mesh(merge([
    part(box(6.4, 3, .15), 0xffffff, { x: -4, y: .2, z: -.4 }),                  // entrance wall
    part(box(.12, 1.6, 4.5), 0xffffff, { x: -12.1, y: 1.4, z: -6 }),             // west window strip
  ]), MAT.glass)
  shed.add(glass)
  shed.add(mesh(merge([                                                          // door frames and mullions
    ...[-6.9, -5.4, -2.6, -1.1, -4].map(x => part(box(.12, 3, .2), 0xcfd3d6, { x, y: .2, z: -.35 })),
    part(box(6.5, .12, .2), 0xcfd3d6, { x: -4, y: 3.1, z: -.35 }),
  ])))
  const sign = signMesh('BILTEMA', 12, 2.2, { w: 512, h: 96, bg: '#1f5fae', fg: '#ffd21f', font: '800 66px Rubik, sans-serif' })
  sign.position.set(0, 5.4, -.38)
  shed.add(sign)
  const sub = signMesh('Allt för bilen, hemmet och fritiden', 8, .8, { w: 512, h: 50, bg: '#ffd21f', fg: '#1f5fae', font: '700 30px Rubik, sans-serif' })
  sub.position.set(6, 4.3, -.37)
  shed.add(sub)
  g.add(shed)
  // pylon sign at the car park's west edge, and a few carts by the cart bay
  const pylon = mesh(merge([part(box(.7, 9, .7), 0x9a9d9e, { x: -17, z: 12 }), part(box(3.4, 2.6, .5), BL, { x: -17, y: 8.5, z: 12 }), part(box(3.6, .4, .6), YL, { x: -17, y: 8.1, z: 12 })]))
  g.add(pylon)
  const ps = signMesh('BILTEMA', 3, .9, { w: 256, h: 76, bg: '#1f5fae', fg: '#ffd21f', font: '800 48px Rubik, sans-serif' })
  ps.position.set(-17, 9.8, 12.3); g.add(ps)
  g.add(mesh(merge(Array.from({ length: 4 }, (_, i) => part(box(.7, .8, 1), 0xb8bcbe, { x: 6.2 + i * .75, y: .35, z: 1.4 + i * .1 })))))
  const c = crane()
  c.scale.setScalar(.55); c.position.set(15, 0, -14); c.visible = false
  g.add(c)
  g.userData.shed = shed; g.userData.crane = c
  return g
}

// Snigel's apron between its lot and Snigels infart (SNIGEL_TANK): the road's own width (TYPES.vag), rounded into the
// lot's east edge over `fillet` either side, as a kerb's corner would. How far a world point is outside it (< 0 inside)
export function snigelApron(x, z) {
  if (globalThis.__core) return 99 // (draft: cityaprons.js draws the whole mouth)
  const T = SNIGEL_TANK, [e, o] = T.road, l = Math.hypot(o[0] - e[0], o[1] - e[1]), u = [(o[0] - e[0]) / l, (o[1] - e[1]) / l]
  const [sx, sz] = SITES.snigel, c = Math.cos(SITES.snigelFace), s = Math.sin(SITES.snigelFace), dx = x - sx, dz = z - sz
  // (in the lot's frame: snigelAt the other way round)
  const lx = c * dx - s * dz, lz = s * dx + c * dz, F = T.fillet
  const a = lx - T.lot[1], t = Math.abs((lx - e[0]) * -u[1] + (lz - e[1]) * u[0]) - TYPES.vag.w / 2
  if (t <= 0 || a >= F) return t
  if (t < F) return F - Math.hypot(F - a, F - t)
  return Math.hypot(Math.max(a, 0), t - F)
}

// the price sign: on the lot's green island behind the canopy (land.js SNIGEL_YARD.grass[0]), at its +x end, wholly on it
// (its legs and boards, turned 45°, reach 1.94 each way)
export const SIGN = [9.8, -8.4]
// (the Borgå draft: as the station there has them, a restaurant built on to the shop's back and a car wash on the strip
// towards the motorway)
function snigelMore(sx, sz, sw) {
  const U = ROAD_UP, x = sx - sw / 2 - 2.2, out = [part(box(4.6, 3.7, 9), 0x4a4f54, { x, y: U, z: sz }), part(box(5, .35, 9.6), 0xe1251b, { x, y: 3.7 + U, z: sz }), part(box(4.4, .1, 8.8), 0x7c7f80, { x, y: 4.05 + U, z: sz })]
  for (const o of [-2.9, 0, 2.9]) out.push(part(box(.08, 2, 2.3), 0x9fc4d6, { x: x - 2.32, y: .9 + U, z: sz + o }))
  const wx = -5.4, wz = -8
  out.push(part(box(13, 4, 5.4), 0xf1efe8, { x: wx, y: U, z: wz }), part(box(13.3, .55, 5.7), 0xffd21f, { x: wx, y: 3.7 + U, z: wz }), part(box(13.35, .15, 5.75), 0xe1251b, { x: wx, y: 4.25 + U, z: wz }))
  for (const s of [-1, 1]) out.push(part(box(.1, 3, 3.4), s < 0 ? 0x2b3238 : 0x39434a, { x: wx + s * 6.52, y: U, z: wz }), part(box(.12, .3, 3.9), 0x2f7fc8, { x: wx + s * 6.53, y: 3.05 + U, z: wz }))
  for (let i = 0; i < 4; i++) out.push(part(box(2.1, 1.5, .08), 0x9fc4d6, { x: wx - 4.6 + i * 3.05, y: 1.4 + U, z: wz + 2.72 }))
  return out
}
export function snigel(L) {
  const g = new THREE.Group()
    const Y = 0xffd21f, R = 0xe1251b, T = SNIGEL_TANK, X = SNIGEL_PUMPS.X, { shop: { c: [sx, sz], size: [sw, sd] }, disc, grass } = SNIGEL_YARD
  // (a grass island: a light kerb round it, the grass just inside and above it)
  // (the lot's asphalt: in the light the roads' textured asphalt shows in, so the forecourt and Snigels infart, which runs
  // on into it from the roundabout, read as one surface, not a pale slab laid over the road)
  const KERB = 0xc9c6bd, GRASS = 0x7fae55, TARMAC = 0x5c5d5f
  const island = ([x0, x1, z0, z1]) => [part(box(x1 - x0, .2, z1 - z0), KERB, { x: (x0 + x1) / 2, y: ROAD_UP - .05, z: (z0 + z1) / 2 }),
    part(box(x1 - x0 - .5, .2, z1 - z0 - .5), GRASS, { x: (x0 + x1) / 2, y: ROAD_UP - .03, z: (z0 + z1) / 2 })]
  // the lot west of the forecourt and the strip along its front, and the forecourt itself (drawn over the end of r23,
  // which runs on into it just under its top: MAT.lot): asphalt lanes, grass between them (SNIGEL_YARD)
  g.add(lotMesh(merge([
    drape(L, T.lot, TARMAC, .5, ROAD_UP, [snigelAt, SITES.snigel], null, true),
    // the apron east of the lot, between it and Snigels infart (SNIGEL_TANK.apron): the road's own width (TYPES.vag), the
    // tankers turning off it and onto it inside the lot (land.js snigelTankWays); on the ground levelled under it
    drape(L, T.apron, TARMAC, .5, ROAD_UP, [snigelAt, SITES.snigel], snigelApron),
    ...grass.flatMap(island),
    part(cyl(disc, disc, .2, 40), KERB, { x: sx, y: ROAD_UP - .05, z: sz }), part(cyl(disc - .25, disc - .25, .2, 40), GRASS, { x: sx, y: ROAD_UP - .03, z: sz }),
    // (and on it, so they show over it: the pump islands, the raggare's meet bays, the tanks' lids in their yellow box)
    ...SNIGEL_PUMPS.ISLANDS.map(z => part(box(6.4, .3, 1.3), 0xb9b6ad, { x: X, z })),
    // the raggare's meet bays along the lot's west edge (SNIGEL_MEET): white lines between them
    ...[...SNIGEL_MEET.Z.map(z => z - 1.4), SNIGEL_MEET.Z.at(-1) + 1.4].map(z => part(box(5, .03, .12), 0xf2f2ee, { x: -47, y: ROAD_UP, z })),
    part(box(.1, .03, 2.9), Y, { x: T.lids[0][0] - .75, y: ROAD_UP, z: (T.lids[0][1] + T.lids[1][1]) / 2 }), part(box(.1, .03, 2.9), Y, { x: T.lids[0][0] + .75, y: ROAD_UP, z: (T.lids[0][1] + T.lids[1][1]) / 2 }),
    ...T.lids.map(([x, z]) => part(cyl(.42, .42, .08, 14), 0x3b3d3e, { x, y: ROAD_UP - .05, z })),
  ]), MAT.lot))
  // the shop's front (+x) face
  const fx = sx + sw / 2
  // the shop is hollow: walls round a lit sales floor, the front window glass (see in: shelves of goods along the back wall,
  // a chiller, a gondola in the middle, the counter with the till, the grill and the coffee machine by the door)
  const x0 = sx - sw / 2, z0 = sz - sd / 2, z1 = sz + sd / 2, WALL = 0xf4f2ec, H = 4.2, U = ROAD_UP
  const blk = (xa, xb, ya, yb, za, zb, col) => part(box(xb - xa, yb - ya, zb - za), col, { x: (xa + xb) / 2, y: ya + U, z: (za + zb) / 2 })
  const shopShell = [
    blk(x0, fx, -.05, .05, z0, z1, 0xb9b3a4), // floor
    blk(x0, x0 + .2, 0, H, z0, z1, WALL), blk(x0 + .2, fx - .2, 0, H, z0, z0 + .2, WALL), blk(x0 + .2, fx - .2, 0, H, z1 - .2, z1, WALL), // back and side walls
    blk(fx - .2, fx, 0, .45, z0, z1, WALL), blk(fx - .2, fx, 3.05, H, z0, z1, WALL), // front: under and over the window
    blk(fx - .2, fx, .45, 3.05, z0, z0 + .8, WALL), blk(fx - .2, fx, .45, 3.05, sz + 2.3, z1, WALL),
  ]
  // the goods: boxes, tins and bottles in a few colours, filling each shelf board at random (a fixed seed)
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const GOODS = [0xe1251b, 0xffd21f, 0x2f7fc8, 0x3aa655, 0xf08a24, 0xf4f1ea, 0x8e4fb0, 0x6b4226, 0xd8479a]
  const goods = []
  const shelfRun = (x, za, zb, tiers, depth, boardCol) => { // a run of shelving along z at x, goods on every board
    for (const y of tiers) {
      goods.push(blk(x - depth / 2, x + depth / 2, y - .04, y, za, zb, boardCol))
      for (let z = za + .1; z < zb - .15;) {
        const w = .14 + rnd() * .18, h = .22 + rnd() * .2, d = Math.min(depth - .08, .2 + rnd() * .15)
        if (rnd() < .93) goods.push(blk(x - d / 2, x + d / 2, y, y + h, z, Math.min(z + w, zb - .05), GOODS[Math.floor(rnd() * GOODS.length)]))
        z += w + .03
      }
    }
  }
  const upright = (x, za, zb, depth, top) => [blk(x - depth / 2, x + depth / 2, 0, top, za - .04, za + .04, 0x7c7f80), blk(x - depth / 2, x + depth / 2, 0, top, zb - .04, zb + .04, 0x7c7f80)]
  const zl = z0 + .3, zr = sz + 1.9
  // the back wall: tall shelving with five boards, the gondola in the middle, the chiller along the side wall
  shelfRun(x0 + .5, zl, zr, [.3, .85, 1.4, 1.95, 2.5], .5, 0x9aa0a3)
  shelfRun(sx + .3, zl + .5, zr - 1.1, [.3, .75, 1.2], .6, 0x9aa0a3)
  const chill = [blk(sx - 1.6, sx + 1.4, 0, 2.2, z0 + .2, z0 + .85, 0xdfe6ea), blk(sx - 1.6, sx + 1.4, .6, 2.1, z0 + .85, z0 + .88, 0x9fd3ea)]
  for (const y of [.8, 1.25, 1.7]) for (let x = sx - 1.5; x < sx + 1.3; x += .22) goods.push(blk(x, x + .15, y, y + .3, z0 + .9, z0 + 1.05, rnd() < .5 ? 0x2f7fc8 : GOODS[Math.floor(rnd() * GOODS.length)]))
  const gondolaPost = [blk(sx + .3 - .3, sx + .3 + .3, 0, .3, zl + .5, zr - 1.1, 0x5d6468), ...upright(sx + .3, zl + .5, zr - 1.1, .6, 1.3)]
  // the counter by the door, the till, the grill with sausages and the coffee machine, and a shop assistant's stool
  const cz = sz + 3.1
  const counter = [blk(sx - 1.2, sx + 1.2, 0, 1.05, cz, cz + 1.9, 0x3b4550), blk(sx - 1.3, sx + 1.3, 1.05, 1.12, cz - .05, cz + 1.95, 0xd9d4c4),
    blk(sx + .1, sx + .6, 1.12, 1.35, cz + .2, cz + .7, 0x1d2226), blk(sx + .2, sx + .5, 1.35, 1.55, cz + .25, cz + .65, 0x9fd3ea),
    blk(sx - .9, sx - .3, 1.12, 1.4, cz + .2, cz + 1.2, 0x7c7f80), blk(sx - 1.0, sx - .2, 1.4, 1.46, cz + .1, cz + 1.3, 0x5d6468),
    ...[0, 1, 2, 3].map(i => blk(sx - .85, sx - .35, 1.46, 1.56, cz + .2 + i * .22, cz + .3 + i * .22, 0xb3502a)),
    blk(sx - .1, sx + .3, 1.12, 1.6, cz + 1.3, cz + 1.7, 0x2b2f33)]
  // the shop stays lit: strip lights under the roof (MAT.lamp, so they glow at night too)
  const strips = merge([0, 1].map(i => blk(sx - 1.5 + i * 3, sx - 1.2 + i * 3, H - .12, H - .02, z0 + .5, z1 - .5, 0xfff4cf)))
  const shopInside = [...goods, ...upright(x0 + .5, zl, zr, .5, 2.55), ...chill, ...gondolaPost, ...counter]
  const shopLights = mesh(strips, MAT.lamp, { shadow: false })
  g.add(shopLights)
  // the window and the door's glass: see through
  const pane = new THREE.Mesh(new THREE.BoxGeometry(.06, 2.6, 6.9).translate(fx - .1, .45 + 1.3 + U, sz - 1.2), standardMat({ color: 0xbfe2f2, roughness: .05, metalness: .2, transparent: true, opacity: .22 }))
  g.add(pane)
  g.add(mesh(merge([
    // the tanks' vent pipes at the back
    ...[-.5, .5].flatMap(dz => [part(cyl(.09, .09, 4.4, 8), 0x9aa0a3, { x: T.vents[0], z: T.vents[1] + dz }), part(cyl(.16, .16, .3, 8), 0x5d6468, { x: T.vents[0], y: 4.4, z: T.vents[1] + dz })]),
    // the shop in the middle of the tankers' loop, on its grass, its window and door towards the forecourt (+x)
    ...shopShell, ...shopInside,
    part(box(sw + .4, .7, sd + .4), R, { x: sx, y: 4.2 + ROAD_UP, z: sz }),
    part(box(sw + .1, .15, sd + .1), 0x7c7f80, { x: sx, y: 4.85 + ROAD_UP, z: sz }),
    part(box(.14, 2.4, 1.6), 0x5b6d78, { x: fx + .06, y: .3 + ROAD_UP, z: sz + 3.9 }),
    // the canopy on four posts, white with a yellow and red edge, over two pump islands along the way in (SNIGEL_PUMPS:
    // the cars fill up in the lanes either side of them)
    ...[[-6.5, 0], [6.5, 0], [-6.5, 6], [6.5, 6]].map(([x, z]) => part(box(.5, 5, .5), 0xe9e9e4, { x: x + X, z })),
    part(box(17, .7, 11), 0xf4f4f0, { x: X, y: 5, z: 3 }), part(box(17.2, .45, 11.2), Y, { x: X, y: 5.05, z: 3 }), part(box(17.3, .16, 11.3), R, { x: X, y: 5.5, z: 3 }),
    ...SNIGEL_PUMPS.ISLANDS.flatMap(z =>
      // (each pump: a red body, a dark display on each side, a yellow cap on top of it)
      [-1.7, 1.7].map(x => x + X).flatMap(x => [part(box(.6, 1.3, .9), R, { x, y: .3, z }), part(box(.66, .5, .96), Y, { x, y: 1.6, z }),
        part(box(.4, .45, .04), 0x1d2226, { x, y: 1.05, z: z + .47 }), part(box(.4, .45, .04), 0x1d2226, { x, y: 1.05, z: z - .47 })])),
    ...(SITES.snigelK ? snigelMore(sx, sz, sw) : []),
    // the price sign on the grass behind the canopy (SIGN; clear of where the tankers turn)
    // (on two legs either side of the boards, along them: local x turned -45°)
    ...[-2.55, 2.55].map(d => part(box(.4, 14.6, .4), 0x7c7f80, { x: SIGN[0] + d * Math.SQRT1_2, z: SIGN[1] + d * Math.SQRT1_2, ry: -Math.PI / 4 })),
    part(box(5.5, .3, .5), 0x7c7f80, { x: SIGN[0], y: 14.6, z: SIGN[1], ry: -Math.PI / 4 }),
  ])))
  const logo = snigelLogo()
  // the logo on the canopy's front and back, on the shop, and at the top of the price sign
  // (the canopy's on a panel standing just clear of its rim, which reaches 8.65 and -2.65; the shop's beside its window)
  const logoMat = standardMat({ map: logo, roughness: .5 })
  for (const [x, y, z, ry, s, panel] of [[X, 5.35, 8.8, 0, 2.2, true], [X, 5.35, -2.8, Math.PI, 2.2, true], [fx + .07, 3.1 + ROAD_UP, sz + 3.9, Math.PI / 2, 1.5, false]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), logoMat)
    m.position.set(x, y, z); m.rotation.y = ry; g.add(m)
    if (panel) { const b = mesh(merge([part(box(s + .1, s + .1, .1), Y, { y: -(s + .1) / 2, z: -.06 })])); b.position.copy(m.position); b.rotation.y = ry; g.add(b) }
  }
  const word = signMesh('SNIGEL', 6, 1.1, { w: 384, h: 72, bg: '#ffd21f', fg: '#e1251b', font: '900 56px Rubik, sans-serif' })
  word.position.set(fx + .07, 3.62 + ROAD_UP, sz - 1.2); word.rotation.y = Math.PI / 2; g.add(word)
  const top = new THREE.Mesh(twoSided(4.4, 4.4), standardMat({ map: logo, roughness: .5 }))
  top.position.set(SIGN[0], 12.3, SIGN[1]); top.rotation.y = -Math.PI / 4; g.add(top)
  const prices = signMesh('95 E10   2,19\nV-POWER   2,39\nDIESEL   1,99\nKORV   3,50', 4.4, 3.8, { w: 256, h: 224, bg: '#1b1b1b', fg: '#ffd21f', font: '700 30px Rubik, sans-serif', double: true })
  prices.position.set(SIGN[0], 8, SIGN[1]); prices.rotation.y = -Math.PI / 4; g.add(prices)
  return g
}

// Hax Bil & Plåt (SITES.haxGarage, HAX_GARAGE): a long low workshop along the back of a gravelled yard, its three doors open
// (dark inside) towards the yard, where the road cars nose in to be seen to; a sign on the roof, an old wreck and a pile of
// tyres by the end wall
function haxGarage(L) {
  const g = new THREE.Group(), toW = (lx, lz) => HAX_GARAGE.at(lx, lz)
  const wall = 0xd9cfbd, trim = 0x2f5f8f
  // the yard: flat on its pad right to its edges, over the end of the Hax road (kit.js lotMesh)
  g.add(lotMesh(drape(L, [-13, 13, -9.5, 9.5], 0x8f8a80, .5, ROAD_UP, [toW, SITES.haxGarage], null, true), MAT.lot))
  g.add(mesh(merge([
    part(box(22, 4.4, 6), wall, { x: -1.5, z: -6 }), part(box(22.4, .5, 6.6), 0x6b6f72, { x: -1.5, y: 4.4, z: -6 }),
    part(box(22.1, .6, .1), trim, { x: -1.5, y: 3.6, z: -2.95 }),
    // the open doors: dark inside, a frame round each
    ...HAX_GARAGE.DOORS.flatMap(x => [part(box(3.4, 3.2, .1), 0x24282b, { x, y: .2, z: -2.94 }), part(box(.2, 3.4, .14), trim, { x: x - 1.8, y: .2, z: -2.93 }), part(box(.2, 3.4, .14), trim, { x: x + 1.8, y: .2, z: -2.93 })]),
    // the tyres by the end wall, and a wreck waiting for parts
    ...[0, 1, 2, 3].map(i => part(cyl(.45, .45, .3, 10), 0x1d1f21, { x: 10.8, y: .2 + i * .3, z: -7.5 })),
    ...[0, 1, 2].map(i => part(cyl(.45, .45, .3, 10), 0x1d1f21, { x: 11.8, y: .2 + i * .3, z: -6.8 })),
    part(box(4, 1.1, 1.8), 0x8a5a3a, { x: -10.5, y: .4, z: 6.5, ry: .3 }), part(box(2, .8, 1.6), 0x7a4e33, { x: -10.8, y: 1.4, z: 6.4, ry: .3 }),
  ])))
  const sign = signMesh('HAX BIL & PLÅT', 9, 1.2, { w: 512, h: 72, bg: '#2f5f8f', fg: '#f4f1ea', font: '800 50px Rubik, sans-serif' })
  sign.position.set(-1.5, 5.3, -3.1); g.add(sign)
  return g
}

// the station's hut (white, a flat roof, a door, a sign on the roof edge, its front local +z) on a concrete slab, and
// the cable from its roof up the hill to the mast (at, its world position, 6 up its side) on wooden poles: all in world
// coordinates, one group (it sinks with Hammars: flood.js)
function gupiHut(L, at) {
  const g = new THREE.Group(), [hx, hz] = SITES.gupiHut, a = SITES.gupiHutA, hy = L.height(hx, hz)
  const hut = new THREE.Group()
  hut.add(mesh(merge([
    part(box(9.4, .4, 6), 0xa9a69c, { y: -.2 }),
    part(box(7.6, 3, 4), 0xf3f1ea), part(box(8, .3, 4.4), 0x4d5357, { y: 3 }), part(box(1.2, 2.1, .1), 0x2f6fb3, { x: -1.8, z: 2.05 }),
    // where the cable comes in: a box on the roof at the back
    part(box(.6, .5, .6), 0x6b7074, { x: 3, y: 3.3, z: -1.4 }),
  ])))
  const sign = signMesh('RADIO GUPI', 5.2, 1, { w: 512, h: 98, bg: '#d23b2c', fg: '#fff', font: '800 60px Rubik, sans-serif', double: true })
  sign.position.set(0, 3.75, 2.25); hut.add(sign)
  hut.position.set(hx, hy, hz); hut.rotation.y = a; g.add(hut)
  // the cable: from the roof box, over two poles, to the mast
  const c = Math.cos(a), sn = Math.sin(a), start = [hx + 3 * c - 1.4 * sn, hy + 3.6, hz - 3 * sn - 1.4 * c]
  const d = Math.hypot(at[0] - start[0], at[2] - start[2]), ux = (at[0] - start[0]) / d, uz = (at[2] - start[2]) / d
  const end = [at[0] - ux * 1.4, at[1], at[2] - uz * 1.4], pts = [start]
  const parts = []
  for (const f of [1 / 3, 2 / 3]) {
    const x = lerp(start[0], end[0], f), z = lerp(start[2], end[2], f)
    // (a pole's foot well into the ground, where the slope is lowest round it)
    // (cyl and box stand on y: the pole from a unit under the ground, the crossbar at its top, the cable on that)
    const y = Math.min(...[[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].map(([a, b]) => L.height(x + a, z + b))) - 1
    parts.push(part(cyl(.13, .16, 5.4, 8), 0x6b4f35, { x, y, z }), part(box(.9, .12, .12), 0x6b4f35, { x, y: y + 5.28, z, ry: Math.atan2(-uz, ux) + Math.PI / 2 }))
    pts.push([x, y + 5.42, z])
  }
  pts.push(end)
  // (each span sags a little in the middle)
  for (let i = 1; i < pts.length; i++) {
    const A = pts[i - 1], B = pts[i], n = 8, span = Math.hypot(B[0] - A[0], B[2] - A[2]), sag = span * .035
    for (let k = 0; k < n; k++) {
      const q = t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - sag * 4 * t * (1 - t), lerp(A[2], B[2], t)]
      const p0 = q(k / n), p1 = q((k + 1) / n), dv = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), len = dv.length()
      const geo = box(len, .07, .07)
      geo.translate(0, -.035, 0)
      geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dv.normalize()))
      geo.translate((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2)
      parts.push(part(geo, 0x1d1f21))
    }
  }
  g.add(mesh(merge(parts)))
  return g
}

// a bus stop's bays (an entry of L.stops): asphalt beside the road on each side, out to the bay's edge, and a kerb
// along the back of each, round the tapers
export function busBays(L, st) {
  const [cx, cz] = st.Q, y0 = L.height(cx, cz), g = new THREE.Group(), parts = [], span = BAY.L + BAY.T
  for (const b of st.bays) {
    // (the road's own worn asphalt, its grain carried on from the road's)
    const top = new THREE.Mesh(asphaltLook(drape(L, [-span - 4, span + 4, -span - 4, span + 4], 0x55595b, .5, .24, [(x, z) => [cx + x, cz + z], st.Q], b.shape), false, cx, cz), wornAsphalt(-2))
    top.receiveShadow = true; g.add(top)
    // the kerb: one smooth piece along the bay's edge, round the tapers: its height eased along it (the ground's, a
    // running mean), and its foot reaching down into the ground
    // (the road's direction over a few units either side, and the line then eased: the road is a polyline, and its
    // corners would otherwise show as steps in the kerb where the road bends)
    const edge = u => { const w = st.hw + BAY.W * (1 - smooth(BAY.L, span, Math.abs(u))), p = st.at(u), a = st.at(u - 2.5), q = st.at(u + 2.5), l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, r = [-(q[1] - a[1]) / l * b.side, (q[0] - a[0]) / l * b.side]; return [p[0] + r[0] * (w + .2), p[1] + r[1] * (w + .2)] }
    let E = [], ST = .5
    for (let u = -span; u <= span + 1e-6; u += ST) E.push(edge(u))
    for (let pass = 0; pass < 3; pass++) E = E.map((p, i) => { if (i < 2 || i > E.length - 3) return p; let x = 0, z = 0; for (let k = -2; k <= 2; k++) { x += E[i + k][0]; z += E[i + k][1] } return [x / 5, z / 5] })
    const gy = E.map(p => Math.max(L.height(...p), L.groundY ? L.groundY(...p) : -Infinity))
    const ys = gy.map((_, i) => { let t = 0, n = 0; for (let k = -4; k <= 4; k++) if (gy[i + k] !== undefined) { t += gy[i + k]; n++ } return Math.max(t / n, gy[i]) })
    const pos = [], idx = []
    E.forEach((p, i) => {
      const a = E[Math.max(0, i - 1)], c = E[Math.min(E.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
      const nx = -(c[1] - a[1]) / l * .16, nz = (c[0] - a[0]) / l * .16, top = ys[i] + .42 - y0, foot = Math.min(gy[i], ys[i]) - .25 - y0
      for (const [sx, y] of [[-1, foot], [-1, top], [1, top], [1, foot]]) pos.push(p[0] + nx * sx - cx, y, p[1] + nz * sx - cz)
    })
    for (let i = 0; i + 1 < E.length; i++) for (let f = 0; f < 3; f++) {
      const a = i * 4 + f, b2 = a + 1, c = a + 4, d = a + 5
      idx.push(a, b2, c, b2, d, c, a, c, b2, b2, c, d)
    }
    // the ends closed
    for (const o of [0, (E.length - 1) * 4]) idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2)
    // (each face both ways round, so whichever way the bay runs it is seen from outside; flat-shaded)
    let kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); kg.setIndex(idx)
    kg = kg.toNonIndexed(); kg.computeVertexNormals()
    parts.push(part(kg, 0xc9c6bd))
  }
  const m = mesh(merge(parts)); m.receiveShadow = true
  g.position.set(cx, y0, cz); g.add(m)
  return g
}

// Borgå busstation (BUS_ST in land.js): asphalt beside Lovisavägen, terminal building with glazed waiting hall and
// Matkahuolto parcel dock, kerbed island platform with architectural canopy, zebra crossing, painted bus lane and
// parking bays, bike shelter, glowing street lamps and entrance pylon. Drawn turned SITES.busStA at SITES.busSt
function busStation(L) {
  const B = BUS_ST, y0 = L.height(...SITES.busSt), parts = [], lampParts = []
  const gy = (lx, lz) => { const p = busStAt(lx, lz); return Math.max(L.height(...p), L.groundY ? L.groundY(...p) : -Infinity) - y0 }
  const LINE = 0xeeeeee, YELLOW = 0xf2d04a, STEEL = 0x4b5258
  parts.push(drape(L, B.slab, 0x55595b, .5, .2, [busStAt, SITES.busSt]))
  // (the apron: from the slab's edge out to the road, along the way in, tucked in under the road's edge)
  const innW = B.inn.slice(B.APRON).map(p => busStAt(...p))
  parts.push(drape(L, [-26, -4, B.slab[3], 30], 0x55595b, .5, .2, [busStAt, SITES.busSt], (x, z) => dLine(x, z, innW) - B.apron))
  // (and along the way out the other way, BUS_ST.outE, from the slab's far corner over the verge on to the road)
  const outW = B.outE.slice(6).map(p => busStAt(...p))
  parts.push(drape(L, [16, 31, B.slab[3] - 1, 17], 0x55595b, .5, .2, [busStAt, SITES.busSt], (x, z) => dLine(x, z, outW) - 3.2))
  // the platform: its top a sheet on the ground, raised, with a kerb round it
  const [px0, px1, pz0, pz1] = B.platform
  parts.push(drape(L, B.platform, 0xb9b6ad, .5, .46, [busStAt, SITES.busSt], null, false, false))
  const kerb = (ax, az, bx, bz) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az)))
    for (let k = 0; k < n; k++) {
      const x = lerp(ax, bx, (k + .5) / n), z = lerp(az, bz, (k + .5) / n), l = Math.hypot(bx - ax, bz - az) / n
      const g = box(l + .05, .62, .3); g.rotateY(-Math.atan2(bz - az, bx - ax)); g.translate(x, gy(x, z) + .17, z)
      parts.push(part(g, 0xc9c6bd))
    }
  }
  kerb(px0, pz0, px1, pz0); kerb(px1, pz0, px1, pz1); kerb(px1, pz1, px0, pz1); kerb(px0, pz1, px0, pz0)
  // tactile yellow safety strip along the platform boarding edge (-z side) and low guardrail along its back (+z side)
  for (let x = px0 + .6; x <= px1 - .6; x += 2) {
    parts.push(part(box(1.9, .04, .22), YELLOW, { x, y: gy(x, pz0 + .22) + .46, z: pz0 + .22 }))
  }
  for (let x = px0 + .5; x <= px1 - .5; x += 2.2) {
    const y = gy(x, pz1 - .14) + .46
    parts.push(part(cyl(.04, .04, .95, 6), STEEL, { x, y, z: pz1 - .14 }))
  }
  parts.push(
    part(box(px1 - px0 - 1, .06, .06), STEEL, { x: (px0 + px1) / 2, y: gy((px0 + px1) / 2, pz1 - .14) + 1.38, z: pz1 - .14 }),
    part(box(px1 - px0 - 1, .05, .05), STEEL, { x: (px0 + px1) / 2, y: gy((px0 + px1) / 2, pz1 - .14) + .92, z: pz1 - .14 }),
  )
  // painted asphalt markings: stop line, yellow boarding edge dashes, zebra crossing, directional arrows, parking bays
  const mark = (w, d, col, x, z, ry = 0) => part(box(w, .05, d), col, { x, y: gy(x, z) + .22, z, ry })
  const arrow = (x, z, a) => {
    const tx = x + Math.cos(a) * 1.15, tz = z - Math.sin(a) * 1.15
    return [mark(2.3, .32, LINE, x, z, a), ...[a + 2.4, a - 2.4].map(b => mark(1.15, .32, LINE, tx + Math.cos(b) * .5, tz - Math.sin(b) * .5, b))]
  }
  parts.push(mark(.32, 3.1, YELLOW, B.stop[0] + 5.6, 0))
  for (let x = -5; x <= 9.5; x += 1.8) parts.push(mark(1.0, .18, YELLOW, x, 1.55))
  // zebra crossing between the terminal entrance (z = -3.2) and the boarding platform (z = 1.9)
  for (const x of [-1.8, -1.0, -.2, .6, 1.4]) parts.push(mark(.46, 3.6, LINE, x, -.65))
  // one-way arrows along entry, bus lane and exit loop
  parts.push(...arrow(-13.2, 5.8, -1.0), ...arrow(-6.5, 0, 0), ...arrow(13.2, .35, -.25), ...arrow(18.8, 6.8, -Math.PI / 2))
  // staff / drop-off parking bays on the west side + parking sign post
  for (const x of [...B.parking.x.map(v => v - 1.3), B.parking.x.at(-1) + 1.3]) parts.push(mark(.14, 4.4, LINE, x, B.parking.z))
  parts.push(mark(B.parking.x.length * 2.6 + .14, .14, LINE, B.parking.x[1], B.parking.z - 2.2))
  const psx = B.parking.x[0] - 1.5, psz = B.parking.z - 2.4
  parts.push(part(cyl(.06, .07, 2.6, 8), STEEL, { x: psx, y: gy(psx, psz), z: psz }))
  // tapered street lamps with angled arms and glowing luminaire heads (MAT.lamp)
  for (const [x, z] of [[px0 + .6, pz1 - .5], [px1 - .6, pz1 - .5], [-21.5, -8.6], [15.5, -8.6]]) {
    const y = gy(x, z), dir = z > 0 ? -1 : 1
    parts.push(
      part(cyl(.1, .18, 6.8, 8), 0x5c646a, { x, y, z }),
      part(box(.24, .18, 1.3), 0x5c646a, { x, y: y + 6.72, z: z + dir * .5 }),
    )
    lampParts.push(part(box(.34, .12, .62), 0xfff4cf, { x, y: y + 6.62, z: z + dir * .88 }))
  }
  // entrance pylon frame by Lovisavägen
  const py = Math.max(gy(-6.2, 10.2), gy(1.2, 10.2))
  for (const x of [-6.2, 1.2]) parts.push(part(box(.32, 4.9, .32), STEEL, { x, y: gy(x, 10.2), z: 10.2 }))
  parts.push(part(box(7.8, .22, .4), 0x1d5fa8, { x: -2.5, y: py + 4.85, z: 10.2 }))
  lampParts.push(part(box(7.2, .12, .26), 0xfff4cf, { x: -2.5, y: py + 4.74, z: 10.2 }))

  const g = new THREE.Group(), m = mesh(merge(parts)); m.receiveShadow = true; g.add(m)
  g.add(mesh(merge(lampParts), MAT.lamp, { shadow: false }))

  // terminal building on the flat south side of the bus lane
  const term = busTerminal(), tx = 0, tz = -6.7
  term.position.set(tx, gy(tx, tz) + .18, tz)
  g.add(term)

  // covered bicycle rack beside the terminal's west side
  const bikes = busBikeShelter(), bx = -12.0, bz = -6.4
  bikes.position.set(bx, gy(bx, bz) + .18, bz)
  g.add(bikes)

  // parked staff / drop-off cars in two of the three west parking bays
  g.add(staffCars(L, [
    [B.parking.x[0], B.parking.z, Math.PI / 2],
    [B.parking.x[2], B.parking.z, Math.PI / 2],
  ], [busStAt, SITES.busSt], 53))

  // full-length architectural canopy on the island platform
  const canopy = busCanopy(), sx = (px0 + px1) / 2, sz = (pz0 + pz1) / 2 + .1
  canopy.position.set(sx, gy(sx, sz) + .46, sz)
  g.add(canopy)

  // waiting passengers on the platform and by the terminal entrance
  for (const [px, pz, ry, seed] of [[4.2, 3.0, Math.PI, 41], [-2.0, 2.9, Math.PI - .3, 42], [1.6, -3.7, .2, 43]]) {
    const p = person(seed, false)
    p.position.set(px, gy(px, pz) + (pz > 0 ? .46 : .42), pz)
    p.rotation.y = ry
    g.add(p)
  }

  // parking sign and upgraded double-sided entrance pylon signage
  const pSign = signMesh('P', .72, .72, { w: 64, h: 64, bg: '#1d5fa8', fg: '#ffffff', font: '800 44px Rubik, sans-serif', double: true })
  pSign.position.set(psx, gy(psx, psz) + 2.45, psz); g.add(pSign)

  const sign = signMesh('BORGÅ BUSSTATION', 7.8, 1.2, { w: 512, h: 80, bg: '#1d5fa8', fg: '#ffffff', font: '800 48px Rubik, sans-serif', double: true })
  sign.position.set(-2.5, py + 4.1, 10.2); g.add(sign)
  const sub = signMesh('MATKAHUOLTO', 7.2, .65, { w: 512, h: 48, bg: '#2b343c', fg: '#ffd859', font: '700 28px Rubik, sans-serif', double: true })
  sub.position.set(-2.5, py + 3.05, 10.2); g.add(sub)
  return g
}

// a turning loop off the road (an entry of L.loops): asphalt over the ground up to the road's edge, round a kerbed
// grass island with a few shrubs (Lovisa's, at Valkom)
export function turnLoop(L, lp, seed) {
  const [cx, cz] = lp.C, y0 = L.height(cx, cz), r = 14
  const shape = (x, z) => Math.min(...lp.drive.map(P => dLine(x, z, P))) - 2.4
  const g = new THREE.Group(); g.position.set(cx, y0, cz)
  const kerb = part(cyl(lp.R - .95, lp.R - .8, .5, 40), 0xc9c6bd, { y: .1 }), grass = part(cyl(lp.R - 1.2, lp.R - 1.2, .52, 40), 0x7fae55, { y: .12 })
  const rs = rng(seed), bush = []
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + rs() * .6, d = i ? rs.range(1.2, lp.R - 2.6) : 0, sz = i ? rs.range(.6, .9) : 1.1; bush.push(part(new THREE.IcosahedronGeometry(sz, 0), rs.pick([0x3f7a3a, 0x4f8a43, 0x5c9a4a]), { x: Math.cos(a) * d, y: .5 + sz * .5, z: Math.sin(a) * d })) }
  // (the island: on the ground at its middle; the pad keeps that level)
  const loop = mesh(merge([drape(L, [-r, r, -r, r], 0x55595b, .5, .14, [(x, z) => [cx + x, cz + z], lp.C], shape), kerb, grass, ...bush]))
  loop.receiveShadow = true; g.add(loop)
  return g
}

// ---------- the whole set of sites ----------
export function buildSites(L, scene, rail, emit, vehicles) {
  const risers = []
  const at = (obj, x, z, a = 0, dy = 0) => { obj.position.set(x, L.height(x, z) + dy, z); obj.rotation.y = a; scene.add(obj); return obj }
  const W = { dc: 0, rail: 0, station: false, air: null }

  // data centres
  const dcs = []
  const dcEmit = []
  function setDC(n) {
    n = Math.min(n, DC_SPOTS.length)
    while (dcs.length < n) {
      // every third one is Microslop's: Googol rents out the space it doesn't need
      const brand = dcs.length % 3 === 2 ? 'microslop' : 'googol'
      const [x, z, a] = DC_SPOTS[dcs.length], d = dataCentre(brand)
      d.userData.kind = 'dc'; d.userData.brand = brand
      at(d, x, z, a)
      if (W.ready) { riser(d); risers.push(d); emit.burst(x, L.height(x, z) + 2, z, 40, { color: 0xa88a62, size: 6, grow: 14, life: 2.4, rise: 2, speed: 14 }) }
      dcs.push(d)
      const c = Math.cos(a), s = Math.sin(a)
      dcEmit.push(emit.add({ x: x + 13 * c + 9 * s, y: L.height(x, z) + 10.5, z: z - 13 * s + 9 * c, rate: 1.6, size: 4, grow: 12, life: 3.5, color: 0xffffff, rise: 4, drift: 1.5, alpha: .6 }))
    }
    while (dcs.length > n) { scene.remove(dcs.pop()); emit.remove(dcEmit.pop()) }
  }

  // airport
  const air = airport(L)
  air.setStage(0)
  scene.add(air.group)
  const airStakes = instanced(merge([part(box(.4, 2.6, .4), 0xf4f1ea), part(box(.45, .6, .45), 0xd63f2e, { y: 2.2 })]), MAT.vc, (() => {
    const out = []
    for (let u = -AIR.len / 2 - 10; u <= AIR.len / 2 + 10; u += 12) for (const v of [-74, 22]) { const [x, z] = fromRunway(u, v); out.push({ x, y: L.height(x, z), z }) }
    for (let v = -74; v <= 22; v += 12) for (const u of [-AIR.len / 2 - 10, AIR.len / 2 + 10]) { const [x, z] = fromRunway(u, v); out.push({ x, y: L.height(x, z), z }) }
    return out
  })(), { shadow: false })
  airStakes.visible = false
  scene.add(airStakes)
  let airBuild = null, airLevel = 0

  // Tjusterby C is bought; Borgå station comes with the line
  const st = station(L, rail, SITES.station, 'TJUSTERBY C', 0xe5b94e)
  st.group.visible = false
  scene.add(st.group)
  const bst = station(L, rail, SITES.borgaSt, 'BORGÅ', 0xc96f4a)
  bst.group.visible = false
  scene.add(bst.group)
  // Kreppelby station: a side quest on Östbanan
  const kst = station(L, rail, SITES.krepSt, 'KREPPELBY', 0x8fa9bf)
  kst.group.visible = false
  scene.add(kst.group)

  // one-off sites
  const depotObj = at(depot(L), ...SITES.depot, SITES.depotA); depotObj.visible = false
  scene.add(nesteStaff(L))
  const rinkObj = at(rink(), ...SITES.rink, .1, .05); rinkObj.visible = false
  // both of Tolkis's pitches in one group, so they hover and pick as one place
  const footballObj = new THREE.Group(), pitches = SITES.football.map(([x, z]) => {
    const p = pitch(); p.position.set(x, L.height(...SITES.footballMid), z); p.rotation.y = SITES.footballA; footballObj.add(p); return p
  })
  scene.add(footballObj)
  const yard = schakt(L), schaktObj = at(yard.group, ...SITES.schakt, SITES.schaktA); schaktObj.visible = false
  // (the stops of the dump trucks' winter round: the snow tip's quay, the gravel pits, the snow piles in winter)
  const roundStops = Object.entries(vehicles.stops ?? {}).filter(([id]) => !id.startsWith('tip:')).map(([id, st]) => { const q = stopSite(L, id, st.sp, st.end); scene.add(q.group); return q })
  const plant = strom(), stromObj = at(plant.group, ...SITES.strom, -.15)
  const biltemaObj = at(biltema(), ...SITES.biltema, SITES.biltemaA); biltemaObj.visible = false
  const statue = benkku(), benkkuObj = at(statue.group, ...SITES.benkku, .4); benkkuObj.visible = false
  const gupi = gupiMast(), gupiObj = at(gupi.group, ...SITES.tele, 2.3); gupiObj.visible = false
  const gupiLow = gupiHut(L, [SITES.tele[0], gupiObj.position.y + 6, SITES.tele[1]]); gupiLow.visible = false; scene.add(gupiLow)
  const snigelObj = at(snigel(L), ...SITES.snigel, SITES.snigelFace)
  snigelObj.scale.setScalar(SITES.snigelK ?? 1)
  at(haxGarage(L), ...SITES.haxGarage, SITES.haxGarageA)
  // the salmon jumping in Borgå å below the fish ladder, while its upkeep is paid
  const salmon = emit.add({ x: SITES.damm[0] + 2, y: .2, z: SITES.damm[1] + 6, rate: 2.5, size: .9, grow: 0, life: .55, color: 0xe9b8a8, rise: 9, speed: 2.5, alpha: 1, on: false })
  // Googol's dam across Borgå å (p_damm), and Saxby protesting beside it
  const damm = new THREE.Group()
  damm.add(mesh(merge([part(box(26, 7, 3.4), 0xa7a7a0, { y: -3 }), part(box(26.4, .5, 3.8), 0x8a8a84, { y: 4 }), part(box(3, 9, 4.4), 0x95958e, { x: 0, y: -3 })])))
  const protest = new THREE.Group()
  for (let k = 0; k < 6; k++) { const p = person(k + 4, true); p.position.set(18 + (k % 3) * 2.4, 0, -6 + Math.floor(k / 3) * 2.6); p.rotation.y = -Math.PI / 2 + (k - 2.5) * .15; protest.add(p) }
  damm.add(protest)
  at(damm, ...SITES.damm, 0, 0); damm.visible = false
  const swimObj = at(swimHall(), ...SITES.swim, SITES.swimA ?? .3) // (always there; it steams once the waste heat warms it: S.swim)
  const swimSteam = emit.add({ x: SITES.swim[0], y: L.height(...SITES.swim) + 11, z: SITES.swim[1], rate: 1.4, size: 4, grow: 14, life: 4, color: 0xffffff, rise: 4, drift: 1.5, alpha: .55, on: false })
  // the bus stop in Tjusterby (L.stops): the road wider on either side for a stretch, a bay for each way (asphalt from
  // the road's edge out to the bay's, a kerb along its back) and a shelter behind each; and Borgå busstation (shown with
  // p_buss)
  const stops = []
  const stA = L.stops?.busA
  if (!stA) stops.push(at(busStop(), ...SITES.busA, Math.PI / 2 + .3))
  else {
    scene.add(busBays(L, stA))
    for (const b of stA.bays) stops.push(at(busStop(), ...b.shelter, b.shelterA, .1))
  }
  // and Borgå busstation, where they turn round
  if (!globalThis.__busFixed) stops.push(at(busStation(L), ...SITES.busSt, SITES.busStA)) // (draft: cityscene.js has its own)
  stops.forEach(s => { s.visible = false })

  // protesters
  // (round Tjusterby: from TJ)
  const SPOTS = [[-34, -8], [-24, 2], [-38, 10], [20, -44], [14, -54], [28, -8], [-26, -16], [8, -32], [-44, 1], [22, 34], [-20, 28], [-48, 18], [32, 10], [-30, 18]].map(([u, v]) => [TJ[0] + u, TJ[1] + v])
  const people = SPOTS.map(([x, z], i) => {
    for (let k = 0; k < 30 && (L.roadD(x, z) < 1.5 || L.railD(x, z) < 8); k++) { x += Math.cos(k) * 2; z += Math.sin(k) * 2 }
    const p = person(i)
    at(p, x, z, (Math.random() - .5) * .7)
    p.visible = false
    return { p, y: p.position.y, ph: i * .7 }
  })
  // E18 blockade: the villagers' tractors drive in from the fields and park across the E18 south-west of
  // Tjusterby (by the fields at Blinkon), more of them the angrier the village is. Traffic queues up behind them (vehicles.setGate).
  const block = new THREE.Group()
  const e18 = L.net.street('e18').line
  const [b0, b1] = oldAt(270, 319), bi = e18.reduce((b, p, i) => Math.hypot(p[0] - b0, p[1] - b1) < Math.hypot(e18[b][0] - b0, e18[b][1] - b1) ? i : b, 0)
  const [bx, bz] = e18[bi]
  const ad = [e18[bi + 3][0] - e18[bi - 3][0], e18[bi + 3][1] - e18[bi - 3][1]], al = Math.hypot(...ad)
  const ux = ad[0] / al, uz = ad[1] / al, px = -uz, pz = ux // along the road, and across it
  const roadA = Math.atan2(uz, ux)
  const groundY = (x, z) => L.roadD(x, z) < 7 ? Math.max(L.roadY(x, z, 'e18'), L.height(x, z)) : L.height(x, z)
  // where each tractor parks: [along, across, twist]. Three herringbone across the road, then the verges
  // (all between the old Helsinki road, r0, a dozen units to the north, and the fields south: none on r0)
  const SLOTS = [[-1.6, -3.7, .65], [1.4, 0, -.65], [-1.6, 3.7, .65], [1.2, 8.2, -.3], [-9, -9.5, .9], [9, 9.5, -.8], [-17, -10.5, .4], [15, -10, -.5]]
  const beaconMat = standardMat({ color: 0xff9a1a, emissive: 0xff8a00, emissiveIntensity: 0 })
  beaconMat.userData.noSnow = true
  const blockers = SLOTS.map(([a, c, tw], i) => {
    const t = MODELS.traktor()
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(.5, .35, .5), beaconMat)
    lamp.position.set(-.3, 3.85, 0)
    t.add(lamp)
    t.visible = false
    block.add(t)
    const x = bx + ux * a + px * c, z = bz + uz * a + pz * c
    // they come across the fields from either side of the road
    const side = c < 0 ? -1 : 1, fx = x + px * side * (48 + i * 6) - ux * (10 + i * 4), fz = z + pz * side * (48 + i * 6) - uz * (10 + i * 4)
    return { t, x, z, fx, fz, a: -(roadA + Math.PI / 2 * side) + tw, k: 0, delay: i * .7 }
  })
  const banner = signMesh('TJUSTERBY ÄR INTE\nTILL SALU!', 14, 4, { w: 512, h: 160, bg: '#fbfaf4', fg: '#c8312a', font: '800 52px Rubik, sans-serif', border: '#16221d', double: true, shadow: true })
  const bpx = bx - ux * 7 - px * 1, bpz = bz - uz * 7 - pz * 1
  banner.position.set(bpx, groundY(bpx, bpz) + 5, bpz); banner.rotation.y = -roadA + Math.PI / 2
  const poles = mesh(merge([part(cyl(.15, .15, 7, 5), 0x6b4a2a, { x: -7 }), part(cyl(.15, .15, 7, 5), 0x6b4a2a, { x: 7 })]))
  poles.position.set(bpx, groundY(bpx, bpz), bpz); poles.rotation.y = banner.rotation.y
  const pul = [bx - ux * 4 - px * 14, bz - uz * 4 - pz * 14]
  const pulla = mesh(merge([part(box(4, 1.8, 2), 0x8a5a3a), part(box(4.2, .1, 2.2), 0xf4f1ea, { y: 1.8 }), ...[-1.2, 0, 1.2].map(x => part(new THREE.SphereGeometry(.45, 8, 6), 0xc98a3c, { x, y: 2.1 }))]))
  pulla.position.set(pul[0], groundY(...pul), pul[1])
  // a few villagers with placards at the barricade, on the E18 (none out on the old Helsinki road north of it)
  const crowd = [[-6, -4], [-5, 0], [-6.5, 4]].map(([a, c], i) => {
    const p = person(i + 3), x = bx + ux * a + px * c, z = bz + uz * a + pz * c
    p.position.set(x, groundY(x, z), z); p.rotation.y = -roadA + Math.PI + (Math.random() - .5) * .6
    return p
  })
  const extras = new THREE.Group()
  extras.add(banner, poles, pulla, ...crowd)
  extras.visible = false
  block.add(extras)
  scene.add(block)
  let blockWant = 0, blockT = 0
  function updateBlock(t, dt, reduce) {
    blockT += dt
    let any = false
    blockers.forEach((b, i) => {
      const want = i < blockWant
      // the first ones set off one after another; later ones come as the anger grows
      if (want && b.k === 0 && b.start == null) b.start = blockT + (i < 4 ? i * .8 : 0)
      if (!want) b.start = null
      if (reduce) b.k = +want
      else if (want) { if (blockT >= b.start) b.k = Math.min(1, b.k + dt / 6.5) }
      else b.k = Math.max(0, b.k - dt / 5)
      b.t.visible = b.k > 0
      if (!b.t.visible) return
      any = true
      const e = b.k * b.k * (3 - 2 * b.k)
      const x = lerp(b.fx, b.x, e), z = lerp(b.fz, b.z, e)
      b.t.position.set(x, groundY(x, z), z)
      // drive to the road and turn across it; drive home again facing away
      const drive = -Math.atan2(b.z - b.fz, b.x - b.fx)
      b.t.rotation.set(0, !want ? drive + Math.PI : b.k < .85 ? drive : lerp(drive, b.a, smooth(.85, 1, b.k)), 0)
    })
    extras.visible = blockWant > 0 && blockers[0].k > .9
    beaconMat.emissiveIntensity = any ? (Math.sin(t * 9) > 0 ? 2.2 : .1) : 0
    vehicles.setGate(blockWant > 0 ? { x: bx, z: bz } : null)
  }

  // the police come for you: two vans with blue lights at the manor (the prison ending)
  const police = new THREE.Group(), vans = [[2, 13, .2], [9.5, 11.5, 2.75]].map(([dx, dz, a]) => {
    const van = policeVan()
    van.scale.setScalar(CAR_SIZE)
    van.position.set(SITES.manor[0] + dx, 0, SITES.manor[1] + dz); van.rotation.y = a
    police.add(van)
    return van
  })
  // (by the front steps, clear of the trees; stood on the lawn as they come, not while the map is built: the ground is still being shaped then. On all four
  // wheels: pitched and rolled with it; rotation order YZX)
  function parkVans() {
    for (const van of vans) {
      const { x, z } = van.position, a = van.rotation.y, c = Math.cos(a), n = Math.sin(a), at = (u, w) => L.height(x + u * c + w * n, z - u * n + w * c)
      const f = at(1.4, 0), b = at(-1.4, 0), r = at(0, .75), l = at(0, -.75)
      van.position.y = (f + b + r + l) / 4
      van.rotation.set(Math.atan2(l - r, 1.5), a, Math.atan2(f - b, 2.8))
    }
  }
  police.visible = false
  police.name = 'police'
  scene.add(police)

  // Kreppelby: four skyscrapers, built one at a time with a crane and dust, like the airport
  const [kx, kz] = KREPPELBY, ky = L.height(kx, kz)
  const KSPOTS = [[-13, 9], [9, 12], [-10, -12], [11, -9]]
  const towers = KSPOTS.map(([dx, dz], k) => {
    const t = towerModel(k)
    t.position.set(kx + dx, ky - .3, kz + dz); t.rotation.y = .35
    // a diorama skyscraper: tall next to the farms, not taller than the board is wide
    t.scale.setScalar(.6); t.userData.s = .6
    t.visible = false
    scene.add(t)
    return t
  })
  // the headquarters that starts it all: a low glass office with the company's name, and a bale by the door
  const hq = new THREE.Group()
  hq.add(glass(12, 8, 9.6), mesh(merge([...slab(12, 8, 9.6), part(box(13, .5, 9), 0x9aa3a8, { y: 10.2 }),
    part(new THREE.CylinderGeometry(1.4, 1.4, 2, 16).rotateX(Math.PI / 2), 0xd8bf6a, { x: -3, y: 1.4, z: 6 })])))
  const hqSign = signMesh('TJUSTERBY HÖ', 10, 1.6, { w: 512, h: 80, bg: '#2f6b3a', fg: '#f4f1ea', font: '800 46px Rubik, sans-serif' })
  hqSign.position.set(0, 12, 0)
  hq.add(hqSign)
  hq.position.set(kx + 1, ky - .2, kz); hq.rotation.y = .35
  hq.visible = false
  hq.userData.kind = 'hq'
  scene.add(hq)
  let hqShown = false

  const kcrane = crane()
  kcrane.scale.setScalar(1.9)
  kcrane.visible = false
  scene.add(kcrane)
  let krepShown = 0, krepBuild = null
  function setKrep(n, animate, reduce) {
    if (n < krepShown || !animate) {
      towers.forEach((t, i) => { t.visible = i < n; t.scale.y = t.userData.s })
      krepShown = n; krepBuild = null; kcrane.visible = false
      return
    }
    if (n > krepShown && !krepBuild) {
      const i = krepShown, t = towers[i]
      t.visible = true; t.scale.y = .001
      kcrane.position.set(t.position.x + 9, ky, t.position.z - 7); kcrane.visible = true
      krepBuild = { i, t: 0, dur: reduce ? .3 : 8 }
    }
  }
  let krepWant = 0
  function updateKrep(t, dt, reduce) {
    if (!krepBuild) { if (krepWant > krepShown) setKrep(krepWant, true, reduce); return }
    const b = krepBuild, tw = towers[b.i]
    b.t += dt
    const p = Math.min(1, b.t / b.dur)
    tw.scale.y = Math.max(.001, smooth(0, 1, p) * tw.userData.s)
    kcrane.userData.jib.rotation.y = t * .5
    if (!reduce && Math.random() < dt * 12) emit.puff(tw.position.x + (Math.random() - .5) * 14, ky + 1, tw.position.z + (Math.random() - .5) * 14, { color: 0xa88a62, size: 5, grow: 12, life: 2, rise: 2, drift: 3 })
    if (p >= 1) {
      krepShown = b.i + 1; krepBuild = null; kcrane.visible = false
      if (!reduce) emit.burst(tw.position.x, ky + 20, tw.position.z, 40, { color: 0xffd35a, size: 2, grow: 1, life: 1.4, rise: 8, speed: 16, bright: true, alpha: 1 })
    }
  }

  // Biltema built like a skyscraper: the shed rises out of its pad beside a crane, in a cloud of dust
  let bilWant = false, bilShown = false, bilBuild = null
  const bilShed = biltemaObj.userData.shed, bilCrane = biltemaObj.userData.crane
  function setBiltema(on) {
    bilShown = on; bilBuild = null
    biltemaObj.visible = on; bilShed.scale.y = 1; bilCrane.visible = false
  }
  function updateBiltema(t, dt, reduce) {
    if (!bilBuild) {
      if (!bilWant || bilShown) return
      bilShown = true; biltemaObj.visible = true; bilShed.scale.y = .001; bilCrane.visible = true
      bilBuild = { t: 0, dur: reduce ? .3 : 6 }
    }
    const b = bilBuild, [bx, bz] = SITES.biltema, by = biltemaObj.position.y
    b.t += dt
    const p = Math.min(1, b.t / b.dur)
    bilShed.scale.y = Math.max(.001, smooth(0, 1, p))
    bilCrane.userData.jib.rotation.y = t * .5
    if (!reduce && Math.random() < dt * 10) emit.puff(bx + (Math.random() - .5) * 22, by + 1, bz + (Math.random() - .5) * 22, { color: 0xa88a62, size: 4, grow: 10, life: 2, rise: 2, drift: 3 })
    if (p >= 1) {
      bilBuild = null; bilCrane.visible = false
      if (!reduce) emit.burst(bx, by + 9, bz, 30, { color: 0xffd35a, size: 2, grow: 1, life: 1.4, rise: 8, speed: 14, bright: true, alpha: 1 })
    }
  }

  // sausage party
  const party = new THREE.Group()
  party.add(mesh(merge([
    part(cyl(1.3, 1.1, .8, 12), 0x222222, { y: 2.2 }), ...[0, 1, 2].map(k => part(cyl(.08, .08, 2.2, 4), 0x333333, { x: Math.cos(k * 2.1), z: Math.sin(k * 2.1) })),
    ...[-.6, -.2, .2, .6].map(z => part(cyl(.18, .18, 1.6, 6).rotateZ(Math.PI / 2), 0xb5452e, { y: 3.1, z })),
    part(box(6, .2, 2.4), 0xa87a4a, { x: 5, y: 2 }), part(box(.2, 2, 2), 0x7a5a3a, { x: 2.4 }), part(box(.2, 2, 2), 0x7a5a3a, { x: 7.6 }),
    part(cyl(.1, .1, 8, 4), 0xdddddd, { x: -4, z: -3 }),
  ])))
  // the flag: KORV at a sausage party, LAX at the Laxfest in Saxby
  const flagTex = { korv: signTexture('KORV', { w: 128, h: 80, bg: '#e4b45c', fg: '#6a2a10', font: '800 40px Rubik, sans-serif' }), lax: signTexture('LAX', { w: 128, h: 80, bg: '#f2a48c', fg: '#1f4a6e', font: '800 40px Rubik, sans-serif' }) }
  // (one flag each, shown in turn: swapping one flag's texture could leave KORV up at the Laxfest)
  const flags = Object.fromEntries(Object.entries(flagTex).map(([k, t]) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2), standardMat({ map: t, side: THREE.DoubleSide }))
    f.position.set(-2.4, 7, -3); f.visible = k === 'korv'; party.add(f); return [k, f]
  }))
  const guests = []
  // in a ring round the grill (at 0, 0) and the table (x 2 to 8, z ±1.2)
  for (let k = 0; k < 8; k++) { const p = person(k + 2, false); const a = k / 8 * 6.28; p.position.set(Math.cos(a) * 7 + 3.5, 0, Math.sin(a) * 4); p.rotation.y = -a - Math.PI / 2; party.add(p); guests.push(p) }
  at(party, ...SITES.party, .2)
  party.visible = false
  const smoke = emit.add({ x: SITES.party[0], y: L.height(...SITES.party) + 4, z: SITES.party[1], rate: 4, size: 2.4, grow: 9, life: 3, color: 0xcfcfcf, rise: 3.5, drift: 1, on: false })
  let partyT = 0

  // envelopes in flight and golden bales
  const flights = []
  let golden = null
  const goldMat = standardMat({ color: 0xffc83a, metalness: .9, roughness: .25, emissive: 0x7a5200, emissiveIntensity: .6 })

  // pulse rings that point at something new
  const rings = []
  function beacon(x, z, color = 0xe4b45c) {
    const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }))
    m.position.set(x, L.height(x, z) + 1.2, z)
    m.renderOrder = 4
    scene.add(m)
    rings.push({ m, t: 0 })
  }

  // The waterfront, pier and boats sink together in the Hammars flood.
  const [barX, barZ] = SITES.bar
  const deckHeight = L.height(barX, barZ) + .35
  const { bar, boats } = hamari(deckHeight)
  bar.position.set(barX, deckHeight, barZ)
  bar.rotation.y = HAMARI_YAW
  scene.add(bar)

  return {
    bar,
    towers, hq, kreppelby: KREPPELBY, krepStGroup: kst.group,
    risers, dcs, depotObj, schaktObj, stromObj, biltemaObj, benkkuObj, gupiObj, gupiLow, snigelObj, rinkObj, swimObj, footballObj, stationGroup: st.group, borgaStGroup: bst.group,
    airport: air,
    station: st,
    sync(S) {
      setDC(S.dc)
      const rp = S.railProgress
      rail.show(rp)
      rail.plan(S.railPlan && rp === 0)
      airStakes.visible = !!S.airPlan && !S.air && airLevel === 0
      st.group.visible = !!S.station
      bst.group.visible = rp >= 1
      kst.group.visible = !!S.krepSt && rp >= 1
      vehicles.trains.setStops([bst.s, S.station ? st.s : null, S.krepSt ? kst.s : null].filter(s => s !== null))
      depotObj.visible = !!S.depot
      plant.set(S.strom)
      // Biltema: at once without the animation (a load, a new game), else built in update (updateBiltema)
      bilWant = !!S.biltema || !!globalThis.__biltemaA // (draft: shown to judge its place)
      if (!S.animate || !bilWant) setBiltema(bilWant)
      benkkuObj.visible = !!S.benkku; statue.set(S.benkku === 'down', false)
      gupiObj.visible = !!S.gupi; gupi.mast.visible = S.gupi === 'mast'
      // (the hut down the hill goes under with Hammars: flood.js hides it once it has)
      if (!S.flood) gupiLow.visible = !!S.gupi
      salmon.on = !!S.lax && !S.damm
      damm.visible = !!S.damm
      schaktObj.visible = S.grav > 0; yard.set(Math.min(S.grav || 0, SCHAKT_MAX), S.kross)
      rinkObj.visible = !!S.rink
      swimSteam.on = !!S.swim
      stops.forEach(s => { s.visible = !!S.busStops || !!globalThis.__biltemaA })
      const n = Math.min(people.length, Math.round(S.ang / 7))
      people.forEach((p, i) => { p.p.visible = i < n })
      // 3 tractors at the start of the blockade, one more for every 10 % of anger above it, up to 8
      blockWant = S.blockade ? Math.min(blockers.length, 3 + Math.floor(Math.max(0, S.ang - 30) / 10)) : 0
      if (S.police && !police.visible) parkVans()
      police.visible = !!S.police
      if (!!S.hq !== hqShown) {
        hqShown = !!S.hq; hq.visible = hqShown
        if (hqShown && S.animate) { riser(hq, 2.4); risers.push(hq); emit.burst(kx, ky + 2, kz, 40, { color: 0xa88a62, size: 6, grow: 14, life: 2.4, rise: 2, speed: 14 }) }
        else hq.scale.set(1, 1, 1)
      }
      krepWant = S.krep || 0
      if (!S.animate || krepWant < krepShown) setKrep(krepWant, false)
      W.ready = true
    },
    // airport build animation to the end (the first flight); resolves when finished
    buildAirport(dur) {
      return new Promise(res => { airBuild = { t: 0, dur, from: airLevel, to: 5, res } })
    },
    setAirport(stage) { airBuild = null; airLevel = stage === 2 ? 5 : 0; air.setStage(stage) },
    // the airport's stages: level 0…4 as the stages are bought; animate: build up to it, else jump there
    airLevel(level, animate, dur = 6) {
      if (level === airLevel && !airBuild) return
      if (!animate || level < airLevel) { airBuild = null; airLevel = level; air.setLevel(level); return }
      airBuild = { t: 0, dur, from: airLevel, to: level }
    },
    // where: the school (a sausage party) by default, or the Laxfest in Saxby
    party(dur = 28, where = SITES.party, sign = 'korv') {
      for (const [k, f] of Object.entries(flags)) f.visible = k === (flags[sign] ? sign : 'korv')
      const [x, z] = where, y = L.height(x, z)
      party.position.set(x, y + .2, z); smoke.x = x; smoke.y = y + 4; smoke.z = z
      partyT = dur; party.visible = true; smoke.on = true
    },
    envelope(from = SITES.manor, to = SITES.townhall) {
      return new Promise(res => {
        const m = envelope(); scene.add(m)
        const a = new THREE.Vector3(from[0], L.height(...from) + 8, from[1]), b = new THREE.Vector3(to[0], L.height(...to) + 14, to[1])
        flights.push({ m, a, b, t: 0, dur: 2.4, res })
      })
    },
    // (free(x, z): whether it may lie there)
    spawnGolden(free = () => true) {
      const r = Math.random, cand = L.fields.filter(f => f.x > BOARD.x0 + 120 && f.x < BOARD.x1 - 160 && f.z > BOARD.z0 + 60 && f.z < BOARD.z1 - 180 && free(f.x, f.z))
      const f = cand[Math.floor(r() * cand.length)]
      const g = new THREE.Group()
      const bale = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 4, 24).rotateX(Math.PI / 2), goldMat)
      bale.castShadow = true
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.6, 90, 16, 1, true).translate(0, 45, 0), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }))
      g.add(bale, beam)
      g.position.set(f.x, L.height(f.x, f.z) + 3.6, f.z)
      g.userData.kind = 'golden'
      scene.add(g)
      golden = { g, bale, t: 0, life: 22 }
      return { x: f.x, z: f.z }
    },
    get golden() { return golden?.g },
    takeGolden() {
      if (!golden) return null
      const p = golden.g.position.clone()
      emit.burst(p.x, p.y, p.z, 50, { color: 0xffd35a, size: 2, grow: 1, life: 1.4, rise: 8, speed: 16, bright: true, alpha: 1 })
      scene.remove(golden.g); golden = null
      return p
    },
    beacon,
    // the villagers pull Benkku over (sync puts it straight on its back; this lets it fall)
    benkkuFall() {
      statue.set(true, true)
      const [x, z] = SITES.benkku
      emit.burst(x, L.height(x, z) + 1, z - 6, 30, { color: 0xc9b99a, size: 3, grow: 8, life: 2, rise: 3, speed: 10, alpha: .7 })
    },
    update(t, dt, night, still, winter = 0, elapsed = dt) {
      boats.visible = summerBoats(winter)
      statue.update(dt)
      if (schaktObj.visible) { yard.away(vehicles.dumpers?.kitAway?.()); yard.update(dt, vehicles.dumpers?.loading?.(), emit, still) }
      for (const q of roundStops) q.update(dt, vehicles.dumpers?.stopLoads?.(), emit, still, winter)
      updateRisers(risers, dt)
      updateBlock(t, dt, still)
      updateKrep(t, dt, still)
      updateBiltema(t, dt, still)
      if (police.visible) for (const v of vans) { const { x, z } = v.position, a = v.rotation.y; blueLights(v, t, still); headlights(v, night, 0, 0, d => L.height(x + Math.cos(a) * d, z - Math.sin(a) * d)) }
      for (const p of crowd) if (extras.visible && !still) p.position.y = groundY(p.position.x, p.position.z) + Math.max(0, Math.sin(t * 5 + p.id)) * .5
      for (const d of dcs) for (const f of d.userData.fans) f.rotation.y += dt * 9
      ledMat2.emissiveIntensity = 1.2 + Math.sin(t * 7 + 1) * .4 + night * 1.5
      for (const p of people) if (p.p.visible && !still) {
        p.p.position.y = p.y + Math.max(0, Math.sin(t * 6 + p.ph)) * .7
        p.p.rotation.z = Math.sin(t * 3 + p.ph) * .08
      }
      if (rinkObj.visible) for (const k of rinkObj.userData.players) {
        const a = t * .9 + k.ph
        k.p.position.set(Math.sin(a) * k.r * 1.6, .3, Math.sin(a * 2) * k.r * .5)
        k.p.rotation.y = -Math.atan2(Math.cos(a * 2) * k.r, Math.cos(a) * k.r * 1.6)
      }
      // the game on Tolkis bollplan: summer days only. The ball wanders, each player runs (at most `run` a second)
      // towards it if it is near their spot, else back home; the keepers follow it along their line
      pitches.forEach((pitch, i) => {
        const game = pitch.userData.game, t2 = t + i * 40
        game.team.visible = winter < .5 && night < .5
        if (!game.team.visible || still) return
        const [W, D] = PITCH, bx = Math.sin(t2 * .37) * (W / 2 - 3) + Math.sin(t2 * 1.3) * 1.5, bz = Math.sin(t2 * .53 + 1) * (D / 2 - 2.5)
        game.ball.position.set(bx, .4 + Math.abs(Math.sin(t2 * 3.1)) * .5, bz)
        for (const k of game.players) {
          let tx = k.home[0], tz = k.home[1]
          if (k.keeper) tz = clamp(bz * .4, -1.8, 1.8)
          else if (Math.hypot(bx - k.home[0], bz - k.home[1]) < 8) { tx = bx - k.side * .5 + Math.sin(t2 + k.ph) * .6; tz = bz + Math.cos(t2 * 1.3 + k.ph) * .8 }
          const dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz), run = 4.5 * dt
          if (d > .05) { const s = Math.min(1, run / d); k.x += dx * s; k.z += dz * s }
          k.p.position.set(k.x, .12 + (d > .3 ? Math.abs(Math.sin(t2 * 9 + k.ph)) * .15 : 0), k.z)
          k.p.rotation.y = Math.atan2(-(bz - k.z), bx - k.x)
        }
      })
      if (partyT > 0) {
        partyT -= dt
        guests.forEach((g, i) => { g.position.y = Math.max(0, Math.sin(t * 5 + i)) * .3 })
        if (partyT <= 0) { party.visible = false; smoke.on = false }
      }
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i]
        f.t += dt
        const k = Math.min(1, f.t / f.dur), e = k * k * (3 - 2 * k)
        f.m.position.lerpVectors(f.a, f.b, e)
        f.m.position.y += Math.sin(Math.PI * e) * 70
        f.m.rotation.set(Math.sin(t * 5) * .3, t * 6, Math.cos(t * 4) * .2)
        if (k >= 1) { scene.remove(f.m); emit.burst(f.b.x, f.b.y, f.b.z, 18, { color: 0xe4b45c, size: 1.6, life: 1.2, rise: 5, speed: 8, bright: true, alpha: 1 }); f.res(f.b); flights.splice(i, 1) }
      }
      if (golden) {
        golden.t += dt
        golden.bale.rotation.y = t * 1.6
        golden.bale.position.y = Math.sin(t * 2.5) * .6
        if (Math.random() < dt * 8) emit.puff(golden.g.position.x + (Math.random() - .5) * 5, golden.g.position.y + Math.random() * 3, golden.g.position.z + (Math.random() - .5) * 5, { color: 0xffe08a, size: 1.1, grow: 0, life: 1.2, rise: 4, bright: true, alpha: 1 })
        if (golden.t > golden.life) { scene.remove(golden.g); golden = null }
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]
        r.t += dt
        const k = (r.t % 1.2) / 1.2
        r.m.scale.setScalar(4 + k * 34)
        r.m.material.opacity = (1 - k) * .9
        if (r.t > 3.6) { scene.remove(r.m); rings.splice(i, 1) }
      }
      if (airBuild) {
        airBuild.t += elapsed
        const p = Math.min(1, airBuild.t / airBuild.dur), x = lerp(airBuild.from, airBuild.to, smooth(0, 1, p))
        air.setLevel(x); airLevel = x
        for (const c of air.cranes) c.userData.jib.rotation.y = t * .4
        if (!still && Math.random() < dt * 14) { const [px, pz] = fromRunway(-AIR.len / 2 + AIR.len * clamp(x - 1, 0, 1), (Math.random() - .5) * 20 - (x > 2 ? 50 : 0)); emit.puff(px, L.airH + 1, pz, { color: 0xa88a62, size: 5, grow: 12, life: 2, rise: 2, drift: 3 }) }
        if (p >= 1) { const r = airBuild.res; airBuild = null; r?.() }
      }
      if (air.done.visible) air.sock.rotation.y = Math.sin(t * .3) * .4
    },
  }
}
