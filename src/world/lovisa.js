
// Lovisa: the second board, east of Borgå, reached by Östbanan (click Borgå station on the main map). index.js builds
// it the first time the player goes there, into a scene of its own, and renders it instead of the main one while the
// player is there. The player's trains call at Lovisa station on their way to Kotka, and the town, the harbour at Valkom,
// Hästholmen's power station, Svartholm and Pernå go about their business. sync(G) shows what the player owns here
// (G.lovisa: the data centre by the power station, the rubbish at Valkom), the crowd on the square as Lovisa's anger
// climbs, and the fire after Albert's sabotage.
import * as THREE from 'three'
import { LOVISA, SITES, TOWN, OLD_RAIL } from '../data-lovisa.js'
import { BOARD, rng, inPoly, clamp, smooth } from './geo.js'
import { buildLand } from './land.js'
import { buildListener } from './listen.js'
import { buildTerrain } from './terrain.js'
import { planTrees, buildTrees, buildBoats, buildGulls } from './nature.js'
import { Builder } from './towns.js'
import { buildRoads, buildRail, buildTrack } from './infra.js'
import { buildVehicles, MODELS, poseOnPath } from './vehicles.js'
import { headlights } from '../assets/vehicles/lights.js'
import { station, turnLoop } from './sites.js'
import { buildParticles } from './particles.js'
import { buildOverlay } from './overlay.js'
import { HUMAN_H } from '../assets/people/person.js'
import { buildWinter, snowifyScene } from './winter.js'
import { box, instanced } from './kit.js'

import { church } from '../assets/lovisa/church.js'
import { townhall } from '../assets/lovisa/townhall.js'
import { pernaChurch } from '../assets/lovisa/pernaChurch.js'
import { fort } from '../assets/lovisa/fort.js'
import { plant } from '../assets/lovisa/plant.js'
import { crane } from '../assets/lovisa/harbourCrane.js'
import { ship } from '../assets/lovisa/ship.js'
import { dataCentre } from '../assets/lovisa/dataCentre.js'
import { bags } from '../assets/lovisa/bags.js'

// put obj on the ground at (x, z), turned a
function place(L, scene, obj, [x, z], a = 0, kind = null) {
  obj.position.set(x, L.height(x, z), z)
  obj.rotation.y = a
  if (kind) obj.userData.kind = kind
  scene.add(obj)
  return obj
}

// (exported for the tests: returns the buildings)
export function buildTown(L, scene, trees = []) {
  const B = new Builder(L, trees), r = rng(41)
  const okLand = (x, z, pad = 0) => !L.isWater(x, z) && L.sdf(x, z) > 2 + pad && L.riverD(x, z) > 8 + pad && L.roadD(x, z) > 1.8 + pad && L.railD(x, z) > 8 + pad && !L.nearSite(x, z)
  // keep the landmarks clear
  for (const [k, rad] of [['church', 18], ['townhall', 10], ['harbour', 26], ['station', 16]]) B.occ.push([...SITES[k], rad])
  for (const lp of Object.values(L.loops ?? {})) B.occ.push([...lp.C, 13])
  // the old town round the square: tight colourful wooden houses
  for (let i = 0; i < 500; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 42, x = 592 + Math.cos(a) * d, z = 240 + Math.sin(a) * d
    if (!okLand(x, z, -.5) || !inPoly(x, z, TOWN)) continue
    const w = r.range(6.5, 9), dd = r.range(5, 6.5)
    if (!B.free(x, z, Math.hypot(w, dd) / 2)) continue
    B.add({ kind: 'house', x, z, w, d: dd, h: r.range(3.6, 4.4), a: r.pick([0, Math.PI / 2]) + .35 + r.range(-.08, .08), wall: r.pick([0xf1d36a, 0x7fa7c9, 0xe8b04f, 0x9cc28f, 0xf4efe2, 0xe9a8a0, 0xd9573f, 0xb7d0c4]), roof: r.pick([0x5b3a30, 0x3f4446, 0x6e3326]) })
  }
  // the rest of the town: houses, a few blocks towards the middle
  const tx = TOWN.map(p => p[0]), tz = TOWN.map(p => p[1])
  for (let i = 0; i < 6000 && B.list.length < 300; i++) {
    const [x, z] = B.roadside(r.range(Math.min(...tx), Math.max(...tx)), r.range(Math.min(...tz), Math.max(...tz)), 5, r())
    if (!inPoly(x, z, TOWN) || !okLand(x, z)) continue
    if (Math.hypot(x - 575, z - 215) < 40 && r() < .4) {
      const w = r.range(14, 20), d = r.range(9, 11)
      if (!B.free(x, z, Math.hypot(w, d) / 2)) continue
      B.add({ kind: 'block', x, z, w, d, h: r.range(8, 12), a: r.range(-.3, .3) + .35, wall: r.pick([0xe9e4da, 0xd9d2c4, 0xcfd6da, 0xe6d3b8]) })
    } else {
      const w = r.range(7, 10), d = r.range(6, 7.5)
      if (!B.free(x, z, Math.hypot(w, d) / 2 + 1.5)) continue
      B.add({ kind: 'house', x, z, w, d, h: r.range(3.8, 5), a: r.range(-.4, .4), wall: r.pick([0xefe6d2, 0xe8d9b0, 0xf3f0ea, 0xd9c39a, 0xc7d3d8, 0xe9b98d, 0xb8c9a8]), roof: r.pick([0x6b6f73, 0x8a4b3c, 0x5d6468, 0x9a5a43]) })
    }
  }
  // villages round their labels
  for (const [, vx, vy, c] of LOVISA.LABELS) {
    if (c !== 'v') continue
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
  // farms in the countryside
  for (let i = 0; i < 4000 && B.list.length < 520; i++) {
    const [x, z] = B.roadside(r.range(BOARD.x0 + 10, BOARD.x1 - 10), r.range(BOARD.z0 + 10, BOARD.z1 - 10), 5, r())
    if (!okLand(x, z, 2) || L.builtUp(x, z) || L.inField(x, z, 2) || !(L.inField(x, z, 16))) continue
    if (!B.free(x, z, 14)) continue
    const a = r() * 3
    B.add({ kind: 'red', x, z, w: 9, d: 6, h: 4.4, a, wall: 0xffffff, roof: 0x2f2b2a })
    const bx = x + Math.cos(a) * 11, bz = z - Math.sin(a) * 11
    if (okLand(bx, bz) && B.free(bx, bz, 7)) B.add({ kind: 'barn', x: bx, z: bz, w: 13, d: 8, h: 5.5, a: a + Math.PI / 2, wall: 0xffffff, roof: 0x5d6468, rh: 5 })
  }
  B.build(scene)
  return B.list
}

// the first point at sea (sdf below `deep`) going from `from` towards `dir`
function seaward(L, [x, z], [dx, dz], deep = -5) {
  for (let k = 0; k < 200; k++) { if (L.sdf(x, z) < deep) return [x, z]; x += dx; z += dz }
  return [x, z]
}

export async function buildLovisa(container, { quality, reduce, winter, step, progress, hooks }) {
  const scene = new THREE.Scene()
  progress('Mäter upp Lovisa…')
  await step()
  const L = buildLand(LOVISA)
  const plan = planTrees(L)
  const listen = buildListener(L, plan.trees, [])
  progress('Målar Lovisa…')
  await step()
  const terrain = buildTerrain(L, scene, { clusters: plan.clusters }, { low: quality === 'low' })
  const emit = buildParticles(scene)
  buildTrees(L, plan, scene)
  progress('Bygger Lovisa…')
  await step()
  buildTown(L, scene, plan.trees)
  const infra = buildRoads(L, scene)
  const rail = buildRail(L, scene)
  const old = buildTrack(L, scene, L.tracks[0] ?? OLD_RAIL)

  // landmarks, each with its own tooltip (main.js tip())
  const marks = [
    place(L, scene, church(), SITES.church, .35, 'lovisaKyrka'),
    place(L, scene, townhall(), SITES.townhall, .35, 'lovisaRadhus'),
    place(L, scene, pernaChurch(), SITES.pernaChurch, .5, 'pernaKyrka'),
  ]
  const fortObj = place(L, scene, fort(), SITES.fort, .2, 'svartholm')
  fortObj.position.y = Math.max(fortObj.position.y, .9)
  const plantObj = place(L, scene, plant(), SITES.plant, -1, 'karnkraft')
  plantObj.scale.setScalar(.62)
  // Valkom: two cranes on the quay and a ship alongside
  const harbour = new THREE.Group()
  harbour.userData.kind = 'valkom'
  scene.add(harbour)
  const quay = seaward(L, SITES.harbour, [1, 0], -.5), berth = seaward(L, quay, [1, 0], -6)
  const cranes = [-10, 6].map((dz, i) => {
    const c = crane(i ? 0x2f6fb3 : 0xe4b45c), x = quay[0] - 6, z = quay[1] + dz
    c.position.set(x, Math.max(L.height(x, z), .6), z)
    c.rotation.y = 0
    harbour.add(c)
    return c
  })
  // containers stacked on the quay south of the cranes
  const boxes = [], cr = rng(52)
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
    const x = quay[0] - 10 - j * 3.4, z = quay[1] + 16 + i * 7
    if (L.sdf(x, z) < 2 || L.roadD(x, z) < 3 || L.railD(x, z) < 4) continue
    for (let k = 0; k < cr.int(1, 3); k++) boxes.push({ x, y: Math.max(L.height(x, z), .6) + k * 2.6, z, sx: 2.6, sy: 2.6, sz: 6.2, color: cr.pick([0xc8312a, 0x2f6fb3, 0xe4b45c, 0x3d7a4d, 0x9aa3a8, 0xd9573f]) })
  }
  harbour.add(instanced(box(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .7, metalness: .2 }), boxes))
  const boat = ship()
  boat.position.set(berth[0] + 4, .9, berth[1])
  boat.rotation.y = Math.PI / 2 + .1
  harbour.add(boat)

  // the rubbish trucks' turning loop at Valkom (L.loops.valkom), where they tip
  for (const lp of Object.values(L.loops ?? {})) scene.add(turnLoop(L, lp, 47))

  // the rubbish (p_sophamn): heaps by the quay and on the ship's deck instead of timber
  const dump = new THREE.Group()
  dump.userData.kind = 'valkom'
  dump.visible = false
  scene.add(dump)
  const [dx, dz] = SITES.dump
  for (const [ox, oz, n, rad] of [[0, 0, 70, 7], [-9, 6, 40, 5], [7, -7, 30, 4]]) {
    const h = bags(n, rad, 61 + n, 3.2)
    h.position.set(dx + ox, Math.max(L.height(dx + ox, dz + oz), .6), dz + oz)
    dump.add(h)
  }
  const deck = bags(60, 9, 71, 2.6)
  deck.scale.set(1.6, 1, .9); deck.position.set(0, 1.2, 0)
  deck.visible = false
  boat.add(deck)

  // the data centre on the plant's power (p_karn), and its burnt shell after Albert
  const dcObj = place(L, scene, dataCentre(), SITES.dc, .4, 'lovisaDc')
  const dcBurnt = place(L, scene, dataCentre(true), SITES.dc, .4, 'lovisaDc')
  dcObj.visible = dcBurnt.visible = false

  // the riot on the square: people gather as Lovisa's anger climbs past 40, all of them by RIOT
  const CROWD = 70, cr2 = rng(83), crowd = []
  const [sx, sz] = SITES.square
  for (let i = 0; i < 400 && crowd.length < CROWD; i++) {
    const a = cr2() * 6.283, d = Math.sqrt(cr2()) * 16, x = sx + Math.cos(a) * d, z = sz + Math.sin(a) * d
    if (L.isWater(x, z) || L.sdf(x, z) < 2) continue
    crowd.push({ x, y: L.height(x, z) + HUMAN_H / 2, z, ry: cr2() * 6.283, sx: HUMAN_H * .42, sy: HUMAN_H, sz: HUMAN_H * .3, ph: cr2() * 6.283, color: cr2.pick([0x2d4a63, 0x7a2a22, 0x3d5a3a, 0x4a4440, 0xc9a26b, 0x6a6e72, 0xd9573f]) })
  }
  const people = instanced(box(1, 1, 1).translate(0, -.5, 0), new THREE.MeshStandardMaterial({ roughness: .8 }), crowd, { shadow: false })
  people.count = 0
  scene.add(people)
  const _o = new THREE.Object3D()
  const torches = emit.add({ x: sx, y: L.height(sx, sz) + 3, z: sz, rate: 14, size: 1.2, grow: 1, life: .7, color: 0xffa03a, rise: 3, drift: 9, alpha: .9, bright: true, on: false })

  // Albert's sabotage: fire and smoke from the power station and the data centre
  const blaze = []
  function sabotage() {
    if (blaze.length) return
    for (const [x, z, k] of [[SITES.plant[0], SITES.plant[1], 1.6], [SITES.dc[0], SITES.dc[1], 1]]) {
      const y = Math.max(L.height(x, z), .6)
      emit.burst(x, y + 6, z, 50, { color: 0xff8a2a, size: 4 * k, grow: 8, life: 1.6, rise: 10, speed: 18, bright: true, alpha: 1 })
      blaze.push(emit.add({ x, y: y + 8, z, rate: 16, size: 3 * k, grow: 5, life: 1.1, color: 0xff8a2a, rise: 9, drift: 5 * k, alpha: .9, bright: true, on: true }))
      blaze.push(emit.add({ x, y: y + 12, z, rate: 9, size: 6 * k, grow: 26, life: 5, color: 0x2e2a28, rise: 7, drift: 6, alpha: .65, on: true }))
    }
  }

  // Lovisa station: shown once Östbanan runs (it is always built by the time anyone can come here)
  const st = station(L, rail, SITES.station, 'LOVISA', 0xe0c87a)
  st.group.userData.kind = 'lovisaSt'
  st.group.visible = false
  scene.add(st.group)

  const vehicles = buildVehicles(L, scene, infra, rail, emit, {
    onTrip: (kind, pos) => { const t = hooks.tripText?.(kind); if (t) overlay.pop(pos, t) },
  })
  vehicles.trains.setStops([st.s])
  // Lovisa's own farmers on their fields
  vehicles.tractors.set(5)
  for (const o of vehicles.all) if (o.userData.kind === 'traktor') o.userData.kind = 'bonde'

  // a freight train on the old line now and then: down from the board's north edge to the harbour, a while at the
  // quay, and back north
  const goods = []
  for (let k = 0; k < 5; k++) {
    const o = MODELS.freight(k === 0)
    o.userData.kind = 'lovisaGods'
    o.visible = false
    scene.add(o); goods.push(o)
  }
  const GP = old.path, CAR = 13.2, GV = 9, GOODS_T = GP.len / GV * 2 + 40 + 60
  function updateGoods(t, night) {
    // out (front first) for len/GV s, 40 s at the quay, back, then 60 s off the board
    const T1 = GP.len / GV, tau = t % GOODS_T
    let s, dir
    if (tau < T1) { s = smooth(0, 1, tau / T1) * GP.len; dir = 1 }
    else if (tau < T1 + 40) { s = GP.len; dir = 1 }
    else if (tau < 2 * T1 + 40) { s = (1 - smooth(0, 1, (tau - T1 - 40) / T1)) * GP.len; dir = 1 }
    else s = -1e9
    goods.forEach((o, k) => {
      const sc = s - (k + .5) * CAR
      o.visible = sc > 6 && sc < GP.len
      if (o.visible) poseOnPath(o, GP, sc, 0, CAR * .68, dir)
      if (k === 0) headlights(o, night, 0)
    })
  }

  const boats = buildBoats(L, scene)
  const gulls = buildGulls(scene)
  const overlay = buildOverlay(container, L)
  overlay.show(false)
  const wint = buildWinter(scene, { water: terrain.water, boats: boats.objects, quality, reduce, spot: false })
  wint.set(winter, true)
  snowifyScene(scene)

  const pickables = () => [...vehicles.all, ...goods, st.group, harbour, dump, dcObj, dcBurnt, fortObj, plantObj, ...marks].filter(o => o.visible !== false)
  let shownRail = null, crowdN = 0
  return {
    scene, L, SITES, terrain, emit, vehicles, infra, overlay, winter: wint, listen, station: st,
    pickables,
    // the player's trains: as many as on the main map, once Östbanan is built
    sync(G, railDone) {
      if (railDone !== shownRail) { rail.show(railDone ? 1 : 0); st.group.visible = railDone; shownRail = railDone }
      vehicles.trains.set(railDone ? G.tag : 0, 3)
      vehicles.trains.setFreight(G.freight || 0)
      // what the player owns here, Lovisa's anger, and Albert
      const lv = G.lovisa || {}
      dump.visible = deck.visible = !!lv.sophamn
      dcObj.visible = !!lv.karn && !lv.albert; dcBurnt.visible = !!lv.albert
      vehicles.sopbil.set(lv.albert ? 0 : lv.sopbil || 0)
      crowdN = Math.round(CROWD * clamp((lv.lang - 40) / 35, 0, 1)) || 0
      people.count = Math.min(crowd.length, crowdN)
      torches.on = !!lv.riot && !lv.albert
      if (lv.albert) sabotage()
    },
    update(t, wt, dt, night, still) {
      vehicles.update(wt, dt, still, null, night)
      updateGoods(still ? 200 : wt, night)
      terrain.update(t)
      for (const c of cranes) c.userData.jib.rotation.y = Math.sin(t * .12 + c.position.z) * .9
      if (!still) { boats(wt); gulls(wt) }
      // the crowd on the square sways and jumps, more when it riots
      if (people.count && !still) {
        const jump = torches.on ? .9 : .3
        for (let i = 0; i < people.count; i++) {
          const c = crowd[i]
          _o.position.set(c.x, c.y + Math.max(0, Math.sin(t * 6 + c.ph)) * jump, c.z)
          _o.rotation.set(0, c.ry + Math.sin(t * 1.3 + c.ph) * .4, 0)
          _o.scale.set(c.sx, c.sy, c.sz)
          _o.updateMatrix()
          people.setMatrixAt(i, _o.matrix)
        }
        people.instanceMatrix.needsUpdate = true
      }
      emit.update(dt, still)
    },
  }
}
