// Lovisa on the map (issue #148): the second board, built from public/map/lovisa/ (scripts/worldmap.js
// lovisa) the first time the player goes there: a scene of its own that
// index.js renders instead of the main map's while the player is there. The player's trains call at Lovisa station on
// Östbanan, the rubbish trucks come in from Borgå to tip at Valkom, the farmers work their fields, a freight train runs
// down the old line to the harbour now and then, and the town, Valkom's cranes, Hästholmen's power station, Svartholm
// and Pernå's church stand where they really are. sync(G) shows what the player owns here (G.lovisa: the data centre
// by the power station, the rubbish at Valkom), the crowd on the square as Lovisa's anger climbs, and the fire after
// Albert's sabotage.
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'
import { rng, clamp, smooth, sampleCurve, clipToBoard } from './geo.js'
import { loadBoard, paintLoaded, houseList, roadSurface, railOn } from './board.js'
import { DEEP } from './walk.js'
import { meshFootprints } from './firstperson.js'
import { createRest } from './rest.js'
import { spread, createBreather } from './slices.js'
import { buildRoadsSteps } from './roads.js'
import { groundOf, ringsOf, platformsOf } from './roadland.js'
import { CELLS } from './roadsnow.js'
import { railProfile } from './rail.js'
import { terrainSteps, groundLike } from './terrain.js'
import { waterSteps, dressWaterSteps } from './water.js'
import { forestSteps, buildHouses } from './scenery.js'
import { plantChunk, houseGrid } from './forest.js'
import { createTrunks } from './trunks.js'
import { fieldSteps } from './game.js'
import { seaSdf } from './sea.js'
import { pickLights } from './junctions.js'
import { planner } from './ways.js'
import { lovisaSites, railOf, freightOf, westEdge, valkomLoop, sopRoutes, LOVISA_ROADS } from './lovisaland.js'
import { fromOld } from './scale.js'
import { ALPHA } from '../map/style.js'
import { actionsOf, replay, keepWhole, streetNet } from './roadgraph.js'
import { routeKit, railSteps, buildTrack } from './infra.js'
import { vehicleSteps, MODELS, poseOnPath, bogiesOn, trainOffsets, addModel } from './vehicles.js'
import { RAIL_K } from './rail.js'
import { sopbil } from '../assets/vehicles/rubbishTruck.js'
import { headlights } from '../assets/vehicles/lights.js'
import { station, turnLoop } from './sites.js'
import { buildParticles } from './particles.js'
import { buildChimneySmoke } from './chimneys.js'
import { buildOverlay } from './overlay.js'
import { buildWinter, snowifyScene } from './winter.js'
import { buildListener } from './listen.js'
import { buildBoats, buildGulls } from './nature.js'
import { box, instanced } from './kit.js'
import { church } from '../assets/lovisa/church.js'
import { townhall } from '../assets/lovisa/townhall.js'
import { pernaChurch } from '../assets/lovisa/pernaChurch.js'
import { fort } from '../assets/lovisa/fort.js'
import { plant } from '../assets/lovisa/plant.js'
import { crane, craneSlew } from '../assets/lovisa/harbourCrane.js'
import { ship } from '../assets/lovisa/ship.js'
import { dataCentre } from '../assets/lovisa/dataCentre.js'
import { buildTable } from './table.js'
import { motorwayOf } from './motorway.js'
import { mapLimits, townAt } from './speeds.js'
import { bags } from '../assets/lovisa/bags.js'

// from (x, z) along (dx, dz) until the water is deeper than `deep` from the shore (sea.js seaSdf)
function seaward(L, [x, z], [dx, dz], deep = -5) {
  for (let k = 0; k < 200; k++) { if (L.sdf(x, z) < deep) return [x, z]; x += dx; z += dz }
  return [x, z]
}

// sliceMs: how much of each frame building it may take: a little while the player drives there (trip.js), most of it behind
// the train's fade
export async function buildLovisa(container, { quality, reduce, winter, progress, hooks, worker = null, sliceMs = 40 }) {
  const breathe = createBreather(sliceMs), later = steps => spread(steps, breathe)
  const scene = new THREE.Scene()
  const low = quality === 'low'
  progress('Mäter upp Lovisa…')
  const B = await loadBoard('lovisa', null, { breathe }), { S, meta, N, hlist, places, ground0: natural, G, cv } = B
  const SITES = lovisaSites(S, places.game)
  const { kindAt, water, wet, farm, waterY } = await paintLoaded(B, breathe)
  // the player's roads here (main.js S.roads, under LOVISA_ROADS), replayed on the network as the map has it
  keepWhole(N)
  const roadEnv = { ground: natural, water, waterY }, roadActs = actionsOf(LOVISA_ROADS)
  const wholeNet = roadActs.length ? streetNet(N) : null
  replay(N, roadActs, roadEnv)
  progress('Lägger Lovisas vägar…')
  // (cells of its own for the snow on its roads: no plough of the main map's finds them, and they are given back)
  const snowCells = CELLS.apart()
  const roads = await later(buildRoadsSteps(scene, N, { natural, water, wet, cells: snowCells }))
  roads.setQuality(low)
  const L = roads.L
  L.net.env = { ...roadEnv, rail: (x, z) => L.railD?.(x, z) ?? 99 }
  await breathe()
  L.sdf = seaSdf(water, S)
  L.isWater = water
  progress('Målar Lovisa…')
  const terrain = await later(terrainSteps(scene, { rect: S, tex: { image: cv, ...G }, yAt: (x, z, q) => Math.min(L.height(x, z), roads.layer.floor.at(x, z, q)), low, worker }))
  groundLike(roads.layer.bank, terrain.texture, G)
  await later(waterSteps(scene, B.wlev, meta.water, terrain.water.material, S))
  // the old board's water here too (water.js dressWater), and its ice in winter
  const waterLook = await later(dressWaterSteps(terrain.water.material, S, (x, z) => { const lev = waterY(x, z); return natural(x, z) - lev > 2 ? 0 : lev - L.height(x, z) }))
  const groundAt = (x, z) => Math.max(0, L.height(x, z))
  // the board on its table, with Lovisa's plaque (table.js)
  await breathe()
  const board = buildTable(scene, (x, z) => L.height(x, z), 'lovisa')
  await breathe()
  // Östbanan, on its embankment and viaducts as on the main map (board.js railOn), and the old line to the harbour
  L.map.RAIL = railOf(S)
  const railLine = clipToBoard(sampleCurve(L.map.RAIL, 1.5), 0)
  const railBank = railOn(L, N, railLine, water).bankAt
  L.map.railBankW = 13
  const freightLine = clipToBoard(sampleCurve(freightOf(S), 1.5), 0), FR = railProfile(freightLine, { ground: L.height, water })
  const railD = (x, z) => Math.min(L.railD(x, z), FR.railD(x, z))

  progress('Bygger Lovisa…')
  // the houses (the import's), none on the railways, round the landmarks or on the square, where the crowd gathers
  const ROOM = { church: 12, townhall: 10, harbour: 26, station: 18, plant: 22, dc: 16, dump: 14, square: 18, fort: 8, pernaChurch: 10 }
  const houses = houseList(hlist).filter(o => {
    const r = Math.max(o.w, o.d) / 2
    return railD(o.x, o.z) > 8 + r && Object.entries(ROOM).every(([k, rr]) => Math.hypot(o.x - SITES[k][0], o.z - SITES[k][1]) > rr + r)
  })
  await breathe()
  // the rubbish trucks' turning loop at Valkom, beside the heaps, off their way in from Borgå, and the houses off it
  const fleetNet = L.net.cut.size && wholeNet ? wholeNet : L.net
  const P = planner(fleetNet.graph, { motorway: motorwayOf(fleetNet.roads) }), from = westEdge(P)
  const loop = from && valkomLoop(L, P, SITES.dump, from, { room: 30, ok: (x, z) => !water(x, z) && L.roadD(x, z) > 3 && natural(x, z) > .2 })
  L.loops = loop ? { valkom: loop } : {}
  const offLoop = o => !loop || Math.hypot(o.x - loop.C[0], o.z - loop.C[1]) > 16 + Math.max(o.w, o.d) / 2
  houses.splice(0, houses.length, ...houses.filter(offLoop))
  await breathe()
  const houseMesh = buildHouses(scene, houses, L.height)
  await breathe()
  // (no tree on a house, a landmark, the loop or a railway; no road through a landmark either, roadtool.js)
  const siteList = Object.entries(ROOM).map(([k, r]) => ({ x: SITES[k][0], z: SITES[k][1], w: r * 1.42, d: r * 1.42 }))
  const hg = houseGrid([...houses, ...siteList, ...(loop ? [{ x: loop.C[0], z: loop.C[1], w: 30, d: 30 }] : []),
    ...[...railLine, ...freightLine].filter((p, i) => i % 3 === 0).map(p => ({ x: p[0], z: p[1], w: 16, d: 16 }))])
  {
    const sg = houseGrid(siteList)
    L.houses = houses.map(o => [o.x, o.z, Math.hypot(o.w, o.d) / 2])
    L.nearSite = (x, z, pad = 0) => !sg.free(x, z, pad)
    L.keepOut = () => false
  }
  await breathe()
  const overlay = buildOverlay(container, { map: { LABELS: places.labels }, height: groundAt })
  overlay.show(false)

  // the land as the vehicles ask for it (as index.js does for the main map)
  L.fields = await later(fieldSteps(S, { farm, ok: (x, z) => !water(x, z) && L.roadD(x, z) > 2 && hg.free(x, z, 2) }))
  roadSurface(L)
  {
    const e18Id = fleetNet.roads.filter(s => s.kind === 'e18').sort((a, b) => b.line.length - a.line.length)[0]?.id, streetOf = L.net.street
    L.net.street = id => streetOf(id === 'e18' ? e18Id : id)
  }
  await breathe()
  L.speedLimit = mapLimits(L.roads, L.net.N, wholeNet?.roads, townAt(houses))
  L.map.home = SITES.square
  L.map.parks = []; L.map.meets = []; L.map.works = []
  L.map.lights = pickLights(L.net.graph, N, L.roads)
  L.map.carEvery = 360
  L.stops = {}

  // ---------- the landmarks ----------
  await breathe()
  const place = (obj, [x, z], a = 0, kind = null) => {
    obj.position.set(x, L.height(x, z), z)
    obj.rotation.y = a
    if (kind) obj.userData.kind = kind
    scene.add(obj)
    return obj
  }
  const marks = [
    place(church(), SITES.church, .35, 'lovisaKyrka'),
    place(townhall(), SITES.townhall, .35, 'lovisaRadhus'),
    place(pernaChurch(), SITES.pernaChurch, .5, 'pernaKyrka'),
  ]
  const fortObj = place(fort(), SITES.fort, .2, 'svartholm')
  fortObj.position.y = Math.max(fortObj.position.y, .9)
  const plantObj = place(plant(), SITES.plant, -1, 'karnkraft')
  plantObj.scale.setScalar(.62)
  // Valkom: two cranes on the quay and a ship alongside
  const harbour = new THREE.Group()
  harbour.userData.kind = 'valkom'
  scene.add(harbour)
  const quay = seaward(L, SITES.harbour, [1, 0], -.5), berth = seaward(L, quay, [1, 0], -6)
  const cranes = [-10, 6].map((dz, i) => {
    const c = crane(i ? 0x2f6fb3 : 0xe91d2d), x = quay[0] - 6, z = quay[1] + dz
    // (each swings its boom out over the ship and away from the other, never across into its reach: craneSlew)
    c.userData.side = i ? 1 : -1
    c.position.set(x, Math.max(L.height(x, z), .6), z)
    harbour.add(c)
    return c
  })
  // containers stacked on the quay south of the cranes
  const boxes = [], cr = rng(52)
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
    const x = quay[0] - 10 - j * 3.4, z = quay[1] + 16 + i * 7
    if (L.sdf(x, z) < 2 || L.roadD(x, z) < 3 || railD(x, z) < 4) continue
    for (let k = 0; k < cr.int(1, 3); k++) boxes.push({ x, y: Math.max(L.height(x, z), .6) + k * 2.6, z, sx: 2.6, sy: 2.6, sz: 6.2, color: cr.pick([0xc8312a, 0x2f6fb3, 0xe4b45c, 0x3d7a4d, 0x9aa3a8, 0xd9573f]) })
  }
  harbour.add(instanced(box(1, 1, 1), standardMat({ roughness: .7, metalness: .2 }), boxes))
  await breathe()
  const boat = ship()
  await breathe()
  boat.position.set(berth[0] + 4, .9, berth[1])
  boat.rotation.y = Math.PI / 2 + .1
  harbour.add(boat)
  // the rubbish trucks' turning loop, where they tip
  if (loop) scene.add(turnLoop(L, loop, 47))
  // the rubbish (p_sophamn): heaps by the quay and on the ship's deck instead of timber
  const dump = new THREE.Group()
  dump.userData.kind = 'valkom'
  dump.visible = false
  scene.add(dump)
  {
    const [dx, dz] = SITES.dump
    for (const [ox, oz, n, rad] of [[0, 0, 70, 7], [-9, 6, 40, 5], [7, -7, 30, 4]]) {
      const h = bags(n, rad, 61 + n, 3.2)
      h.position.set(dx + ox, Math.max(L.height(dx + ox, dz + oz), .6), dz + oz)
      dump.add(h)
    }
  }
  const deck = bags(60, 9, 71, 2.6)
  deck.scale.set(1.5, 1, .58); deck.position.set(3.4, 2, 0) // (on the hatches)
  deck.visible = false
  boat.add(deck)
  // the data centre on the plant's power (p_karn), and its burnt shell after Albert
  const dcObj = place(dataCentre(), SITES.dc, .4, 'lovisaDc')
  const dcBurnt = place(dataCentre(true), SITES.dc, .4, 'lovisaDc')
  dcObj.visible = dcBurnt.visible = false
  const emit = buildParticles(scene)
  emit.setQuality(quality)
  const chimneySmoke = buildChimneySmoke(emit, houseMesh.smokers)
  // the riot on the square: people gather as Lovisa's anger climbs past 40, all of them by RIOT
  const CROWD = 70, cr2 = rng(83), crowd = []
  const [sx, sz] = SITES.square
  for (let i = 0; i < 400 && crowd.length < CROWD; i++) {
    const a = cr2() * 6.283, d = Math.sqrt(cr2()) * 16, x = sx + Math.cos(a) * d, z = sz + Math.sin(a) * d
    if (water(x, z) || L.sdf(x, z) < 2) continue
    crowd.push({ x, y: L.height(x, z) + 1.2, z, ry: cr2() * 6.283, sx: 1, sy: 2.4, sz: .7, ph: cr2() * 6.283, color: cr2.pick([0x2d4a63, 0x7a2a22, 0x3d5a3a, 0x4a4440, 0xc9a26b, 0x6a6e72, 0xd9573f]) })
  }
  const people = instanced(box(1, 1, 1).translate(0, -.5, 0), standardMat({ roughness: .8 }), crowd, { shadow: false })
  people.count = 0
  people.visible = false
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

  // ---------- the railways ----------
  await breathe()
  const rail = await later(railSteps(Object.assign(Object.create(L), { height: (x, z) => { const b = railBank(x, z); return b == null ? L.height(x, z) : Math.max(L.height(x, z), b) } }), scene))
  await breathe()
  const old = buildTrack(Object.assign(Object.create(L), { railY: FR.railY }), scene, freightLine)
  // Lovisa station: shown once Östbanan runs (it is always built by the time anyone can come here)
  const st = station(L, rail, SITES.station, 'LOVISA', 0xe0c87a)
  st.group.userData.kind = 'lovisaSt'
  st.group.visible = false
  scene.add(st.group)

  // ---------- the vehicles ----------
  await breathe()
  const out = Object.fromEntries(fleetNet.roads.map(r => [r.id, clipToBoard(r.line, .2)]))
  const kit = routeKit(L, out)
  const infra = {
    routes: loop && from ? sopRoutes(L, kit, P, loop, from) : {}, closed: new Set(), cutRoad() {}, showRoad() {}, pave() { return [] }, haulRoads() {}, tips() {},
    // the road tool changed the network (roadtool.js applyLive): as on the main map (index.js infra.refresh)
    refresh(change) {
      roads.refresh(change)
      const g = groundOf(L.roads, { natural, wet, rings: ringsOf(L.net.N), pads: [...(L.net.N?.pads ?? []), ...platformsOf(L.net.N, natural)] })
      L.height = L.groundY = g.height; L.roadD = g.roadD; L.beds = g.beds; roadSurface(L)
    },
  }
  addModel('sopbil', sopbil)
  await breathe()
  const vehicles = await later(vehicleSteps(L, scene, infra, rail, emit, {
    onTrip: (kind, pos) => { const t = hooks.tripText?.(kind); if (t) overlay.pop(pos, t) },
  }))
  vehicles.trains.setStops([st.s])
  // Lovisa's own farmers on their fields
  vehicles.tractors.set(5)
  for (const o of vehicles.all) if (o.userData.kind === 'traktor') o.userData.kind = 'bonde'
  // a freight train on the old line now and then: down from the board's north edge to the harbour, a while at the
  // quay, and back north; a DV12 diesel pulling freight wagons (train.js), each between its bogies, coupled at their
  // pins (carOffsets: each car's middle back from the train's front)
  const GOODS = ['dv12', 'godsvagn', 'godsvagn', 'godsvagn', 'godsvagn'], goodsAt = trainOffsets(GOODS)
  const goods = GOODS.map((kind, k) => {
    const o = MODELS.tagCar(kind, k === 0)
    o.userData.kind = 'lovisaGods'
    o.visible = false
    scene.add(o); return o
  })
  const GP = old.path, GV = 9, GOODS_T = GP.len / GV * 2 + 40 + 60
  function updateGoods(t, night) {
    // out (front first) for len/GV s, 40 s at the quay, back, then 60 s off the board
    const T1 = GP.len / GV, tau = t % GOODS_T
    let s
    if (tau < T1) s = smooth(0, 1, tau / T1) * GP.len
    else if (tau < T1 + 40) s = GP.len
    else if (tau < 2 * T1 + 40) s = (1 - smooth(0, 1, (tau - T1 - 40) / T1)) * GP.len
    else s = -1e9
    goods.forEach((o, k) => {
      const sc = s - goodsAt[k]
      o.visible = sc > 6 && sc < GP.len
      if (o.visible) { poseOnPath(o, GP, sc, 0, 2 * o.userData.half * RAIL_K, 1); bogiesOn(o, GP, sc, 0, 1) }
      if (k === 0) headlights(o, night, 0)
    })
  }

  // ---------- the sea, the forest, the winter, what is heard ----------
  await breathe()
  const boats = buildBoats(L, scene, { z0: fromOld(S, 0, 420)[1], n: 14 })
  const gulls = buildGulls(scene, (x, z) => fromOld(S, x, z), (x, z) => L.height(x, z))
  await breathe()
  const forest = await later(forestSteps(scene, { yAt: (x, z) => L.height(x, z), rect: S, low, worker, plant: (ci, cj) => plantChunk(ci, cj, { kindAt, roadD: (x, z) => L.roadD(x, z), water, houses: hg, rect: S }) }))
  const wint = buildWinter(scene, { water: terrain.water, boats: boats.objects, quality, reduce })
  wint.set(winter, true)
  snowifyScene(scene)
  await breathe()
  const listen = await (async () => {
    const trees = []
    for (let z = S.z0; z < S.z1; z += 6) {
      for (let x = S.x0; x < S.x1; x += 6) if (kindAt(x, z) === ALPHA.forest) trees.push({ x, z })
      await breathe()
    }
    return buildListener({ sdf: (x, z) => natural(x, z) < 0 ? -1 : 1, farm, e18Line: L.e18Line }, trees, [], { houses })
  })()

  const pickables = () => [...vehicles.all, ...goods, st.group, harbour, dump, dcObj, dcBurnt, fortObj, plantObj, ...marks].filter(o => o.visible !== false)
  let shownRail = null
  // (its matrices are walked by the world, as the main map's are: scenewalk.js)
  scene.matrixWorldAutoUpdate = false; scene.matrixAutoUpdate = false
  const rest = createRest(scene)
  return {
    // all of it hidden while the player is far out on the E18
    rest,
    // gone for good: what is not under its scene (the scene itself: unload.js)
    dispose() { overlay.dispose(); forest.clear(); terrain.dispose(); waterLook.dispose(); snowCells.free() },
    board,
    scene, L, S, SITES, terrain, forest, roads, emit, vehicles, infra, overlay, winter: wint, listen, station: st, loop,
    // what first person walks and drives on here (index.js): what stands in the way, and where the water is deep
    water: (x, z) => water(x, z) && waterY(x, z) - L.height(x, z) > DEEP,
    level: (x, z) => water(x, z) ? waterY(x, z) : -Infinity,
    trunks: createTrunks([forest]),
    drawn: { ground: terrain.drawnAt, tops: [roads.layer.floor.top] },
    solids: () => [...houses, ...meshFootprints([...marks, fortObj, plantObj, ...cranes, boat, dump, dcObj, dcBurnt, st.group], (x, z) => L.height(x, z))],
    groundAt, surface: (x, z) => Math.max(waterY(x, z), L.height(x, z)), pickables,
    setQuality(q) {
      const isLow = q === 'low'
      terrain.setQuality(isLow)
      forest.setQuality(isLow)
      roads.setQuality(isLow)
      wint.setQuality(q)
      emit.setQuality(q)
    },
    // what can be followed here: its vehicles and the freight train
    followable: () => [...vehicles.all, ...goods],
    // what the camera starts on: the town from the station's side
    home: [SITES.square[0], SITES.square[1] - 40],
    // the player's trains, as many as on the main map, once Östbanan is built; what the player owns here
    // (railDone: Östbanan reaches Lovisa. One may have come by road long before it does)
    sync(G, railDone) {
      const had = vehicles.all.length
      if (railDone !== shownRail) { rail.show(railDone ? 1 : 0); st.group.visible = railDone; shownRail = railDone }
      vehicles.trains.set(railDone ? G.tag : 0, 3)
      vehicles.trains.setFreight(railDone ? G.freight || 0 : 0)
      // what the player owns here, Lovisa's anger, and Albert
      const lv = G.lovisa || {}
      dump.visible = deck.visible = !!lv.sophamn
      boat.userData.timber.visible = !lv.sophamn
      dcObj.visible = !!lv.karn && !lv.albert; dcBurnt.visible = !!lv.albert
      vehicles.sopbil.set(lv.albert ? 0 : lv.sopbil || 0)
      if (vehicles.all.length > had) snowifyScene(scene)
      people.count = Math.min(crowd.length, Math.round(CROWD * clamp((lv.lang - 40) / 35, 0, 1)) || 0)
      people.visible = people.count > 0
      torches.on = !!lv.riot && !lv.albert
      if (lv.albert) sabotage()
    },
    // t: the clock (s), dt; night 0..1; still: reduced motion; eye: the camera's position, at: the point it looks at,
    // dist: how far apart. Returns how many terrain chunks are still to come (terrain.update)
    update(t, dt, night, still, { eye, at, dist, camera }) {
      if (rest.on) { emit.update(dt, still); return 0 }
      if (!still) waterLook.update(t)
      vehicles.update(t, dt, still, night)
      updateGoods(still ? 200 : t, night)
      for (const c of cranes) c.userData.jib.rotation.y = craneSlew(c.userData.side, t, c.position.z)
      if (!still) boats(t)
      gulls(t, night, still)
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
      chimneySmoke(dt, eye, wint.on)
      emit.update(dt, still)
      houseMesh.updateDetails(eye)
      forest.update(at, dist, camera)
      return terrain.update(eye)
    },
  }
}
