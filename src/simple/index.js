// The simplified map (issue #136): the real place at about 1:6, so the roads, houses, trees and cars on it stand about
// six times as big as they would at true scale, built by scripts/simplemap.js into public/map/simple-main/. Shown
// instead of the old board with ?map=ny while it is built; it answers the same calls as src/world/index.js
// (createWorld's API), the ones it has no answer to yet doing nothing.
import * as THREE from 'three'
import { MapControls } from 'three/addons/controls/MapControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { setBoard, smooth } from '../world/geo.js'
import { SIMPLE, project } from './frame.js'
import { makeGrid, unpackHeights, wetness, fieldAt, ROAD_UP } from './ground.js'
import { createTerrain } from './terrain.js'
import { buildWater } from './water.js'
import { buildRoads } from './roads.js'
import { createForest, buildHouses } from './nature.js'
import { plantChunk, houseGrid } from './forest.js'
import { buildPlaces } from './places.js'
import { buildOverlay } from '../world/overlay.js'
import { paintColours, KIND_ALPHA, KINDS, KIND } from './paint.js'
import { levelPlot, clearPlot, onPlot, plotPoly, PLOT } from './airport.js'
import { ALPHA } from '../map/style.js'
import { useGamePlaces, fieldsOf } from './game.js'
import { buildSites } from '../world/sites.js'
import { buildParticles } from '../world/particles.js'
import { buildVehicles } from '../world/vehicles.js'
import { Path } from '../world/geo.js'
import { pickLights } from './traffic.js'
import { routeKit, dirtWorks, buildRail } from '../world/infra.js'
import { railProfile, pointGrid } from './rail.js'
import { planner } from './ways.js'
import { faceStreets, gateTracks, placeDirt, fleetRoutes } from './fleet.js'
import { placeStop, busRoutes } from './buses.js'
import { BAY } from '../world/land.js'
import { TIPS, HAULS } from '../world/land.js'
import { clipToBoard } from '../world/geo.js'
import { SITES, DC_SPOTS, TJ, oldAt, runwayLocal, fromRunway } from '../world/land.js'
import { createKeys, keyStep, keyTyping } from '../world/keys.js'
import { buildAirForest, buildBoats, buildGulls } from '../world/nature.js'
import { buildTanker } from '../world/tanker.js'
import { ROUTE } from '../world/voyage.js'
import { buildFishing } from '../world/fishing.js'
import { FISH_SPOT } from '../world/fishspot.js'
import { pier as pierModel } from '../assets/buildings/refinery.js'
import { seaSdf, harbour, fishSpot } from './sea.js'
import { SPURS, fitSite, pointsOf, layLots, parksOn, nearLots, onLots, lotPoints } from './lots.js'
import { kungsportenLot } from '../world/towns.js'
import { buildFlood, HAMMARS } from '../world/flood.js'
import { buildGem, gemifyScene, inGem, stageView } from '../world/gem.js'
import { RAIL, KREPPELBY, AIR } from '../data.js'
import { sampleCurve } from '../world/geo.js'
import { fromOld } from './frame.js'
import { viewWindow, easeCover, sameCover } from '../world/view.js'
import { stepTod, TIME_MODES, SEASONS, winterAt, DAY_T, NIGHT_T } from '../world/daytime.js'
import { buildWinter, snowifyScene, snowSpot } from '../world/winter.js'
import { buildListener } from '../world/listen.js'
import { NIGHT_MATS } from '../world/kit.js'
import { windowMats } from '../assets/buildings/house.js'
import { buildSky } from './sky.js'
import { homeView, followNext } from './camera.js'

// where each project is built, for its beacon (as src/world/index.js api.project has it; read when asked, once the
// places are laid)
const PROJECT_AT = {
  p_lastbil: () => SITES.depot, p_kross: () => SITES.schakt, p_strom: () => SITES.strom, p_biltema: () => SITES.biltema, p_benkku: () => SITES.benkku, p_gupi: () => SITES.tele,
  p_damm: () => SITES.damm, p_haxvag: () => oldAt(392, 34), p_hockey: () => SITES.rink, p_varme: () => SITES.swim, p_station: () => SITES.station, p_buss: () => SITES.busA, p_press: () => TJ, p_turbo: () => TJ,
  p_googol: () => DC_SPOTS[0], p_marbella: () => SITES.townhall, p_styrelse: () => SITES.townhall, p_lobby: () => SITES.townhall, p_pendel: () => SITES.station,
  p_kiosk: () => SITES.station, p_arskort: () => SITES.station, p_ensilage: () => TJ, p_plog: () => SITES.depot, p_nattbuss: () => SITES.busSt,
  p_godstag: () => SITES.station, p_dubbel: () => SITES.station, p_snabb: () => SITES.station, p_bastu: () => SITES.townhall, p_kylning: () => DC_SPOTS[0],
  p_val: () => SITES.townhall, p_hk: () => KREPPELBY, p_krepst: () => SITES.krepSt,
  p_air0: () => [AIR.x, AIR.y], p_air1: () => [AIR.x, AIR.y], p_air2: () => [AIR.x, AIR.y], p_air3: () => [AIR.x, AIR.y - 58], p_air4: () => [AIR.x + 58, AIR.y - 64],
}

const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
// how long (s) an airport stage takes to go up (sites.airLevel)
const AIR_ANIM = 6

async function inflate(buf) {
  const ds = new DecompressionStream('deflate'), out = new Response(new Blob([buf]).stream().pipeThrough(ds))
  return await out.arrayBuffer()
}
function loadImage(url) {
  return new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => fail(new Error('could not load ' + url)); im.src = url })
}

export async function createWorld(container, hooks, opts = {}) {
  const reduce = !!opts.reduceMotion
  const quality = opts.quality === 'low' ? 'low' : 'high'
  const progress = opts.onProgress || (() => {})
  const board = 'main', S = SIMPLE[board]
  setBoard(S)
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'high' ? 2 : 1))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.localClippingEnabled = true
  renderer.domElement.className = 'gl3d'
  renderer.domElement.tabIndex = 0
  renderer.domElement.setAttribute('aria-label', '3D-karta över Tjusterby, Borgå och Sköldvik, förenklad. Dra för att panorera, högerklicka och dra för att vrida, scrolla för att zooma.')
  container.prepend(renderer.domElement)
  const el = renderer.domElement

  const scene = new THREE.Scene()
  const bg = new THREE.Color(0xa9c4d6)
  scene.background = bg
  scene.fog = new THREE.Fog(bg, 1500, 9000)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture
  scene.environmentIntensity = .5

  const camera = new THREE.PerspectiveCamera(36, 1, .5, 20000)
  const controls = new MapControls(camera, el)
  controls.enableDamping = true
  controls.dampingFactor = .09
  controls.minDistance = 8
  controls.maxDistance = 6500
  controls.maxPolarAngle = 1.42
  controls.minPolarAngle = .1
  controls.zoomToCursor = true
  controls.zoomSpeed = 1.2

  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x5d6b3a, .9)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff4e0, 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(quality === 'high' ? 4096 : 2048, quality === 'high' ? 4096 : 2048)
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .4
  scene.add(sun, sun.target)
  const sunDir = new THREE.Vector3(.45, .78, .44).normalize()

  const paint = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)))
  progress('Läser kartan…', .06)
  await paint()
  const base = import.meta.env.BASE_URL + 'map/simple-' + board + '/'
  const meta = await (await fetch(base + 'meta.json')).json()
  let fetched = 0
  const track = p => p.then(v => { fetched++; progress('Läser kartan…', .06 + (fetched / 6) * .24); return v })
  const [N, hlist, places, hbuf, wbuf, image] = await Promise.all([
    track(fetch(base + meta.roads).then(r => r.json())),
    track(fetch(base + meta.houses).then(r => r.json())),
    track(fetch(base + meta.places).then(r => r.json())),
    track(fetch(base + meta.height.file).then(r => r.arrayBuffer()).then(b => meta.height.deflated ? inflate(b) : b)),
    track(fetch(base + meta.water.file).then(r => r.arrayBuffer()).then(b => meta.water.deflated ? inflate(b) : b)),
    track(loadImage(base + meta.ground.file)),
  ])
  progress('Målar marken…', .34)
  await paint()
  // the game's places on this map, before anything is built on them
  useGamePlaces(S, places.game ?? {})
  // (Kungsporten's car park turned with its stores, as the import placed them)
  if (places.sites?.kungsporten) SITES.kungsA = places.sites.kungsporten[2]
  // (kept in hundredths of a unit: the grid is big)
  const H = meta.height, ground0 = makeGrid(H, unpackHeights(new Int16Array(hbuf), H.w, H.d, false), .01).at
  // the airport's plot (airport.js): level, open and clear of streets, houses and water from the start, as on the board
  const plot = levelPlot(ground0), natural = plot.height
  clearPlot(N)
  const wlev = new Int16Array(wbuf)
  {
    const Wm = meta.water
    for (let j = 0; j < Wm.h; j++) for (let i = 0; i < Wm.w; i++) if (onPlot(Wm.x0 + i + .5, Wm.z0 + j + .5, PLOT.blend * .5)) wlev[j * Wm.w + i] = -32768
  }
  // the ground picture: its kinds (paint.js KINDS, in its red channel), then coloured here
  const G = meta.ground, cv = document.createElement('canvas')
  cv.width = G.w; cv.height = G.h
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(image, 0, 0)
  const raw = cx.getImageData(0, 0, G.w, G.h), idx = new Uint8Array(G.w * G.h)
  for (let k = 0; k < idx.length; k++) idx[k] = raw.data[k * 4]
  // (the plot a meadow, its brook gone under it)
  for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) if (onPlot(G.x0 + i + .5, G.z0 + j + .5, PLOT.blend * .5)) idx[j * G.w + i] = KIND.meadow
  raw.data.set(paintColours(idx, G.w, G.h, G.x0, G.z0, (x, z) => Math.max(0, -ground0(x, z))))
  cx.putImageData(raw, 0, 0)
  // show the painted 2D map behind the loading pill while the 3D layers are built
  {
    const tj0 = places.labels.find(l => l[0] === 'Tjusterby') ?? [0, (S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2]
    opts.onPreview?.(cv, [(tj0[1] - G.x0) / G.w, (tj0[2] - G.z0) / G.h])
  }
  // what kind of ground (style.js ALPHA: water, forest, open, hard) is at (x, z)
  const kindAt = (x, z) => { const i = Math.floor(x - G.x0), j = Math.floor(z - G.z0); return i >= 0 && j >= 0 && i < G.w && j < G.h ? KIND_ALPHA[idx[j * G.w + i]] : 0 }
  const water = (x, z) => kindAt(x, z) === ALPHA.water
  const wet = fieldAt(wetness(k => KIND_ALPHA[idx[k]] === ALPHA.water, G.w, G.h), G.w, G.h, G.x0, G.z0, 1 / 255)

  // the board's car parks (lots.js): Snigel's and Hax's places fitted to the streets here (each lot clear of them, on
  // land, its road straight out to one), then each lot on a short road of its own, from its way in out to the street
  // (one by one: each fitted to the streets with the roads before it on them)
  const laidLots = []
  {
    const on = (x, z) => x > S.x0 + 4 && x < S.x1 - 4 && z > S.z0 + 4 && z < S.z1 - 4 && !water(x, z)
    for (const sp of SPURS) {
      if (sp.site) {
        const f = fitSite({ x0: SITES[sp.site][0], z0: SITES[sp.site][1], a0: SITES[sp.face], rect: sp.rect, end: sp.end, out: sp.out }, pointsOf(N), { ok: on, ground: natural })
        if (f) { SITES[sp.site] = [f.x, f.z]; SITES[sp.face] = f.a; if (places.game?.[sp.site]) places.game[sp.site] = [f.x, f.z] }
      }
      laidLots.push(...layLots(N, { ground: natural }, [sp]))
    }
  }
  progress('Lägger vägarna…', .48)
  await paint()
  const roads = buildRoads(scene, N, { natural, water, wet })
  const L = roads.L
  progress('Formar landskapet…', .62)
  await paint()
  // (the ground as drawn: Hammars' flood lowers it where the sea comes, groundY, once it is built below)
  let flood = null
  const drawnY = (x, z) => flood ? flood.groundY(x, z, L.height(x, z)) : L.height(x, z)
  const terrain = createTerrain(scene, { rect: S, tex: { image: cv, ...G }, yAt: drawnY, low: quality === 'low' })
  buildWater(scene, wlev, meta.water, terrain.water.material)
  const groundAt = (x, z) => Math.max(0, L.height(x, z))
  // Östbanan (rail.js): the board's line on this map, riding over the ground and up over the roads and the water
  L.map.RAIL = RAIL.map(([x, z]) => fromOld(S, x, z))
  const railLine = clipToBoard(sampleCurve(L.map.RAIL, 1.5), 0)
  let railBank = null
  {
    // (a road's surface where the line crosses one: its own height, as the roads are drawn)
    // (big: the motorway, its ramps and the tertiary streets and up, which it bridges; the rest cross it on the level)
    const big = r => r.kind === 'e18' || r.segs.some(id => ['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'secondary', 'tertiary'].includes(N.segs[id]?.cls))
    const rp = L.roads.flatMap(r => { const b = big(r); return r.line.map(p => [p[0], p[1], p.y ?? L.height(p[0], p[1]), r.w / 2, b]) }), near = pointGrid(rp, 10)
    const roadAt = (x, z) => {
      let out = null
      near(x, z, 12, k => { const p = rp[k]; if (Math.hypot(p[0] - x, p[1] - z) < p[3] + 2.5 && (!out || p[4] > out.big || (p[4] === out.big && p[2] > out.y))) out = { y: p[2], big: p[4] } })
      return out
    }
    const R = railProfile(railLine, { ground: L.height, roadAt, water })
    L.railY = R.railY; L.railD = R.railD; railBank = R.bankAt
  }
  progress('Bygger husen…', .74)
  await paint()
  // (none on the railway's way: as on the board, it is kept clear from the start)
  const houses = hlist.map(([kind, x, z, w, d, h, a, wall, roof, rh]) => ({ kind, x, z, w, d, h, a, wall, roof, rh }))
    .filter(o => L.railD(o.x, o.z) > 8 + Math.max(o.w, o.d) / 2 && !onPlot(o.x, o.z, 6 + Math.max(o.w, o.d) / 2) && !nearLots(laidLots, o.x, o.z, 4 + Math.max(o.w, o.d) / 2) && !onLots(o.x, o.z, 2 + Math.max(o.w, o.d) / 2))
  const houseMesh = buildHouses(scene, houses, L.height)
  buildPlaces(scene, places, L.height)
  // Kungsporten's car park before its stores (towns.js draws it on the board), its slab deep enough for the ground here
  if (places.sites?.kungsporten) {
    const [x, z, a] = places.sites.kungsporten, lot = kungsportenLot({ up: ROAD_UP, depth: 4 })
    lot.position.set(x, L.height(x, z), z); lot.rotation.y = a
    scene.add(lot)
  }
  // (no tree on a house, a tank or a landmark)
  const SITE_R = { cathedral: 16, kungsporten: 34, refinery: 40 }
  // (nor on the airport's plot: its own forest, buildAirForest, stands there until it is felled)
  const plotPts = []
  for (let u = -AIR.len / 2 - PLOT.du; u <= AIR.len / 2 + PLOT.du; u += 8) for (let v = PLOT.v0; v <= PLOT.v1; v += 8) { const [x, z] = fromRunway(u, v); plotPts.push({ x, z, w: 12, d: 12 }) }
  const freeOf = extra => houseGrid([...extra, ...plotPts, ...lotPoints(), ...houses, ...places.tanks.map(t => ({ x: t.x, z: t.z, w: t.r * 1.5, d: t.r * 1.5 })),
    ...Object.entries(places.sites).filter(([, p]) => p).map(([k, p]) => ({ x: p[0], z: p[1], w: SITE_R[k] * 1.42, d: SITE_R[k] * 1.42 })),
    ...Object.entries(places.game ?? {}).filter(([k, p]) => typeof p[0] === 'number' && places.rooms?.[k] > 0).map(([k, p]) => ({ x: p[0], z: p[1], w: places.rooms[k] * 1.42, d: places.rooms[k] * 1.42 }))])
  let hg = freeOf([])
  // the dump trucks' tips and haul tracks (fleet.js), on open ground off the streets; then the trees keep off them
  const ways = planner(L.net.graph)
  faceStreets(ways)
  // (open ground: no water within a couple of units, the narrowest brook included, no road, no house)
  const dry = (x, z) => ![[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([u, v]) => water(x + u, z + v))
  placeDirt(ways, (x, z) => dry(x, z) && L.roadD(x, z) > 3 && hg.free(x, z, 4))
  // the bus stop in Tjusterby (buses.js), its bays and shelters drawn by world/sites.js
  L.stops = {}
  { const st = placeStop(ways, new Map(L.roads.map(r => [r.id, r]))); if (st) L.stops.busA = st }
  {
    const along = ([a, b], w) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); return Array.from({ length: n + 1 }, (_, i) => ({ x: a[0] + (b[0] - a[0]) * i / n, z: a[1] + (b[1] - a[1]) * i / n, w, d: w })) }
    hg = freeOf([...Object.values(TIPS).flatMap(t => along(t, 9)), ...Object.values(HAULS).flatMap(h => along(h, 9)), ...gateTracks(ways).flatMap(t => along(t, 8)),
      ...railLine.filter((p, i) => i % 3 === 0).map(p => ({ x: p[0], z: p[1], w: 16, d: 16 })),
      ...(L.stops.busA ? Array.from({ length: 13 }, (_, k) => { const st = L.stops.busA, p = st.at((k - 6) * (BAY.L + BAY.T) / 6); return { x: p[0], z: p[1], w: (st.hw + BAY.W + 5) * 2, d: (st.hw + BAY.W + 5) * 2 } }) : [])])
  }
  const overlay = buildOverlay(container, { map: { LABELS: places.labels }, height: groundAt })

  // ---------- what the game builds (sites.js, at the places on this map) ----------
  progress('Bygger platserna…', .86)
  await paint()
  // (the farm fields: where a golden bale may lie, and later the tractors work)
  const farm = (x, z) => { const i = Math.floor(x - G.x0), j = Math.floor(z - G.z0); return i >= 0 && j >= 0 && i < G.w && j < G.h && /^farm/.test(KINDS[idx[j * G.w + i]]) }
  L.fields = fieldsOf(S, { farm, ok: (x, z) => !water(x, z) && L.roadD(x, z) > 2 && hg.free(x, z, 2) })
  L.airH = plot.airH
  // the road's surface: street id's own height at its point nearest (x, z) (its line carries one at every point: a street
  // is graded and bridged above the ground), else the ground's
  {
    const byId = new Map(L.roads.map(r => [r.id, r.line]))
    L.roadY = (x, z, id) => {
      const P = id && byId.get(id)
      if (!P || P[0]?.y == null) return L.height(x, z) + .12
      let b = P[0], bd = Infinity
      for (const p of P) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; b = p } }
      return bd < 36 ? b.y : L.height(x, z) + .12
    }
  }
  const e18Id = L.roads.filter(s => s.kind === 'e18').sort((a, b) => b.line.length - a.line.length)[0]?.id
  const streetOf = L.net.street
  L.net.street = id => streetOf(id === 'e18' ? e18Id : id)
  const emit = buildParticles(scene)
  // (built on its embankment: under the track the ground is the bank's top, so buildRail lays a deck only on the viaducts,
  // and the shoulder slopes from it down to the real ground, railBankW out)
  L.map.railBankW = 13
  const rail = buildRail(Object.assign(Object.create(L), { height: (x, z) => { const b = railBank(x, z); return b == null ? L.height(x, z) : Math.max(L.height(x, z), b) } }), scene)
  // ---------- the traffic (world/vehicles.js, issue #141) ----------
  // the background cars on every street, the traffic lights at the big junctions (traffic.js pickLights); the fleets
  // that drive the game's routes (tankers, dump trucks, buses, trains) come with their own pieces (#142 to #144), so
  // they have none here yet and stand idle
  L.map.home = TJ
  // (the car parks on their roads, lots.js; the raggare's meetups in two of them)
  { const { parks, meets } = parksOn(L.roads, laidLots); L.map.parks = parks; L.map.meets = meets }
  L.map.works ??= []
  L.map.lights = pickLights(L.net.graph, N, L.roads)
  L.map.carEvery = 360
  L.isWater = water
  // the player's trucks' routes along the streets (fleet.js), built with the board's route builder; the dirt roads
  // (each street's line carries its surface's height at every point, as the roads are drawn: the routes keep to it)
  const out = Object.fromEntries(L.roads.map(r => [r.id, clipToBoard(r.line, .2)]))
  const dirtG = new THREE.Group(); scene.add(dirtG)
  const dirt = dirtWorks(L, dirtG, HAULS, TIPS), kit = routeKit(L, out)
  const infra = {
    routes: { ...fleetRoutes(L, kit, ways), ...busRoutes(L, kit, ways, L.stops.busA) }, closed: new Set(), cutRoad() {}, showRoad() {}, pave() { return [] },
    haulRoads: done => dirt.haulRoads(done), tips: grey => dirt.tips(grey),
  }
  const vehicles = buildVehicles(L, scene, infra, rail, emit, {
    onTrip: (kind, pos) => { const t = hooks.tripText?.(kind); if (t) overlay.pop(pos, t) },
  })
  const sites = buildSites(L, scene, rail, emit, vehicles)
  // the forest on the airport's plot (world/nature.js), felled by the first airport step (p_air0)
  // (only its trees on the plot: the outline given is the plot's own, a little inside it)
  const airPlot = { u0: -AIR.len / 2 - 10, u1: AIR.len / 2 + 10, v0: -82, v1: 22, local: runwayLocal, at: fromRunway }
  // (and none off it: what the board asks of the ground round the plot, this map leaves out)
  const offPlot = { haulD: () => 99, inField: () => false, keepOut: () => true, builtUp: () => false, nearSite: () => false, riverD: () => 99 }
  const airForest = buildAirForest(Object.assign(Object.create(L), offPlot), scene, airPlot, [plotPoly(airPlot)])
  let felling = null
  // (the trees in Hammars go down with it, and are gone once the sea is in)
  const forest = createForest(scene, { yAt: drawnY, low: quality === 'low', plant: (ci, cj) => plantChunk(ci, cj, { kindAt, roadD: L.roadD, water, houses: hg, rect: S }).filter(t => !(flood?.done && flood.wet(t.x, t.z))) })
  // Hammars sinks (world/flood.js), after everything else is built: it collects what stands there. On this map it is
  // where the board has it, as far round as there (in this map's units) and up to a little under its hills; every road
  // keeps its ground
  // (oldK: how many of this map's units to one of the old board's)
  const hamC = oldAt(...HAMMARS), oldK = Math.hypot(oldAt(100, 0)[0] - oldAt(0, 0)[0], oldAt(100, 0)[1] - oldAt(0, 0)[1]) / 100
  flood = buildFlood(L, scene, {
    groundCanvas: cv, groundTex: terrain.texture, texScale: 1, board: { x0: G.x0, z0: G.z0 }, emit, at: hamC, R: 58 * oldK, H: 6, sunk: null,
    chunks: { refresh: (...b) => { terrain.refresh(...b); forest.refresh(...b) } },
  })
  for (const o of [sites.bar, sites.barScreen, sites.gupiLow]) if (o) flood.add(o)
  if (sites.gupiObj) flood.island(sites.gupiObj, 0)
  // ---------- the sea (sea.js): the tanker at Sköldvik, the boats, the gulls and the fishing spot ----------
  // (how far from the shore each point is, as the board's modules ask: L.sdf)
  L.sdf = seaSdf(water, S)
  // the harbour on this coast: the pier out from the shore where the board has it, the tanker alongside, and its way
  // out down the fjord as the board has it, on to beyond the south edge
  const port = harbour(L.sdf, oldAt(368, 548), ROUTE.slice(2).map(p => oldAt(...p)))
  let tanker = null
  if (port) {
    const pier = pierModel()
    pier.position.set(port.pier.x, 1, port.pier.z); pier.rotation.y = port.pier.a
    scene.add(pier)
    tanker = buildTanker(scene, emit, { berth: port.berth, route: port.route, turn: 3, k: oldK })
  }
  // the fishing spot: in the bay east of the berth, a little out from the shore
  { const p = fishSpot(L.sdf, oldAt(FISH_SPOT.x, FISH_SPOT.z)); if (p) { FISH_SPOT.x = p[0]; FISH_SPOT.z = p[1] } }
  const fishing = buildFishing(L, scene)
  const boats = buildBoats(L, scene, { z0: oldAt(0, 200)[1], n: 16 })
  const gulls = buildGulls(scene, oldAt)
  // GEM-1's paperclips (world/gem.js), spreading as far over this map as over the board
  const gem = buildGem(L, scene, emit, { low: quality === 'low', k: oldK })
  let frozen = false, endAnim = null

  let VW = 1, VH = 1, pxScale = 1, cover = { ...opts.cover }, coverTo = { ...opts.cover }, free = { x: 0, y: 0, w: 1, h: 1 }

  // ---------- the camera ----------
  const view = (x, z, dist = 260, phi = .9, theta = 0) => ({ target: [x, groundAt(x, z), z], dist, phi, theta })
  function setView(v) {
    controls.target.set(...v.target)
    camera.position.setFromSpherical(new THREE.Spherical(v.dist, v.phi, v.theta)).add(controls.target)
    controls.update()
  }
  let fly = null, follow = null, cine = null
  function flyTo(v, dur = 1.8) {
    if (reduce) { setView(v); return }
    follow = null
    const sph = new THREE.Spherical().setFromVector3(new THREE.Vector3().subVectors(camera.position, controls.target))
    let dTheta = v.theta - sph.theta
    while (dTheta > Math.PI) dTheta -= Math.PI * 2
    while (dTheta < -Math.PI) dTheta += Math.PI * 2
    fly = { t: 0, dur, from: { target: controls.target.clone(), dist: sph.radius, phi: sph.phi, theta: sph.theta }, to: { target: new THREE.Vector3(...v.target), dist: v.dist, phi: v.phi, theta: sph.theta + dTheta } }
  }
  // grabbing the map stops a flight; a followed vehicle stays followed, and a drag turns the view round it instead
  controls.addEventListener('start', () => { if (fly?.then && !follow) hooks.onFollow?.(null); fly = null })
  const PAN = { left: controls.mouseButtons.LEFT, one: controls.touches.ONE }
  function orbitFollow(on) {
    controls.mouseButtons.LEFT = on ? THREE.MOUSE.ROTATE : PAN.left
    controls.touches.ONE = on ? THREE.TOUCH.ROTATE : PAN.one
  }
  // ---------- following ----------
  // what can be followed: the player's vehicles (world/vehicles.js all, each an Object3D with userData.kind); the follow
  // chip's arrows go through their kinds in camera.js FOLLOW_ORDER
  const followable = vehicles.all
  let autoFollow = opts.autoFollow !== false
  function startFollow(o) { follow = o; fly = null; hooks.onFollow?.(o.userData.kind, o) }
  const _fp = new THREE.Vector3()
  function followTo(o, dist = 80) {
    if (!o?.parent || cine) return
    const sph = new THREE.Spherical().setFromVector3(_fp.subVectors(camera.position, controls.target))
    o.getWorldPosition(_fp)
    if (reduce) { setView(view(_fp.x, _fp.z, dist, .9, sph.theta)); startFollow(o); return }
    flyTo(view(_fp.x, _fp.z, dist, .9, sph.theta), 1.6)
    // (the chip changes at once, while the camera is on its way)
    if (fly) { fly.then = o; hooks.onFollow?.(o.userData.kind, o) }
  }
  // an event: follow o, or (autoFollow off) fly to where it is
  function eventAt(o, dist = 90) {
    if (!o) return
    if (autoFollow) followTo(o, dist)
    else if (!reduce) flyTo(view(o.position.x, o.position.z, dist, .9, .3), 2)
  }
  function followCycle(dir) {
    const objs = followable.filter(o => o.visible !== false && o.parent)
    const cur = follow ?? fly?.then
    const key = o => o.userData.kind === 'dumper' ? (o.userData.jokerit ? 'dumper-jok' : 'dumper-ifk') : o.userData.kind
    const o = followNext(objs.map(o => ({ o, kind: key(o), d: o.getWorldPosition(_fp).distanceToSquared(controls.target) })), cur ? key(cur) : null, dir)
    if (o) followTo(o, clamp(camera.position.distanceTo(controls.target), 60, 170))
  }
  // (the camera starts over Tjusterby)
  const tj = places.labels.find(l => l[0] === 'Tjusterby') ?? [0, (S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2]
  const home = () => { const v = homeView(tj[1], tj[2], free); return view(v.x, v.z, v.dist, v.phi, v.theta) }
  setView(home())

  // ---------- day, night and the seasons ----------
  // tod: .34 is midday, .85 midnight (world/daytime.js); timeMode: day, night or the cycle, the player's choice
  let timeMode = TIME_MODES.includes(opts.time) ? opts.time : opts.night ? 'night' : 'cycle'
  let tod = timeMode === 'night' ? NIGHT_T : DAY_T, night = 0, winterK = 0
  // a night cruise in Kreppelby makes it night until cruiseNight (seconds, performance clock), darker than most (deep)
  let cruiseNight = 0, deep = 0
  let seasonMode = SEASONS.includes(opts.season) ? opts.season : opts.winter ? 'winter' : 'cycle', yearT = 0
  const sky = buildSky(scene, renderer, { hemi, sun, bg, quality })
  const lit = [...NIGHT_MATS, ...windowMats.map(m => [m, 0, 1.15])]
  // (Snäckviken's own winter is the old board's)
  const winter = buildWinter(scene, { water: terrain.water, boats: boats.objects, quality, reduce, spot: false })
  snowSpot(false)
  winter.set(winterAt(seasonMode, yearT), true)
  // (snow first: its patch has to sit inside gemify's, winter.js)
  progress('Förbereder utsikten…', .95)
  await paint()
  snowifyScene(scene); gemifyScene(scene)
  // ---------- what the camera hears (world/listen.js) ----------
  const listen = (() => {
    // (the forest as points, from the ground picture: listen.js counts trees a cell; the trees themselves are planted
    // only round the camera)
    const trees = []
    for (let z = S.z0; z < S.z1; z += 6) for (let x = S.x0; x < S.x1; x += 6) if (kindAt(x, z) === ALPHA.forest) trees.push({ x, z })
    return buildListener({ sdf: (x, z) => natural(x, z) < 0 ? -1 : 1, farm, e18Line: L.e18Line }, trees)
  })()

  // ---------- the game's state on the map (main.js worldState) ----------
  const shown = {}, state = { dc: 0 }
  const look = (x, z, dist = 210) => { if (!reduce) flyTo(view(x, z, dist, .88, 0), 2.2) }
  // Östbanan built: laid down the line over a few seconds (railAnim), then the trains run
  const railState = { rail: false, p: 0, station: false }
  const airState = { level: 0, cut: false, air: null }
  let railAnim = null
  const railMid = railLine[railLine.length >> 1]
  function sync(G) {
    if (G.rail && !railState.rail) {
      railState.rail = true
      if (G.animate && !reduce) { railAnim = { t: 0, dur: 7 }; flyTo(view(railMid[0], railMid[1], 900, .78, 0), 2.6) } else { railState.p = 1; rail.show(1) }
    }
    if (!G.rail) { railState.rail = false; railState.p = 0; railAnim = null }
    vehicles.trains.set(railState.p >= 1 ? G.tag : 0, 3)
    vehicles.trains.setFreight(G.freight || 0)
    if (G.station && !railState.station) overlay.label('station', 'Tjusterby C', SITES.station[0], SITES.station[1] + 14)
    if (!G.station) overlay.unlabel('station')
    railState.station = G.station
    // the airport, stage by stage: go and watch each one being built
    const lev = G.airLevel || 0
    if (lev !== airState.level && G.air !== 'done' && G.air !== 'building') {
      sites.airLevel(lev, G.animate && !reduce, AIR_ANIM)
      if (lev > airState.level && G.animate && !reduce) flyTo(view(AIR.x, AIR.y - 20, 330, .88, 0), 2.4)
    }
    airState.level = lev
    // the forest on the plot: felled tree by tree when the first step is bought, gone once the earthworks start
    if (G.airCut && !airState.cut) {
      if (G.animate && !reduce) { felling = 0; flyTo(view(AIR.x, AIR.y - 20, 300, .88, 0), 2.4) } else airForest.setCut(1)
    }
    if (!G.airCut) { felling = null; airForest.setCut(0) }
    airForest.hide(lev >= 1 || G.air === 'done')
    airState.cut = !!G.airCut
    if (G.air === 'done' && airState.air !== 'done') { sites.setAirport(2); vehicles.plane.show(true); overlay.label('air', 'Helsingfors-Tjusterby flygplats', AIR.x, AIR.y - 70, 'big') }
    if (!G.air && airState.air) { sites.setAirport(0); vehicles.plane.show(false) }
    if (!G.air) overlay.unlabel('air')
    airState.air = G.air
    // the sea rises in Hammars; the first time, the camera goes to have a look
    if (!!G.flood !== flood.on) {
      flood.set(G.flood, !G.animate || reduce)
      if (G.flood && G.animate && !reduce) flyTo(view(hamC[0], hamC[1] + 6, 520, .8, 0), 2.6)
    }
    // GEM-1: the paperclip front, frozen traffic once the board is gone, the end
    const gst = G.gem ?? null
    if (gst !== gem.stage) {
      gem.set(gst, !G.animate || reduce)
      if (gst == null) vehicles.unstick()
      const v = gst === -1 ? [DC_SPOTS[0][0], DC_SPOTS[0][1] - 10, 330 * oldK] : stageView(gst)
      if (v && G.animate && !reduce) flyTo(view(v[0], v[1], v[2], gst >= 4 ? .8 : .88, 0), 2.6)
    }
    frozen = gst != null && gst >= 5
    container.classList.toggle('gemworld', frozen)
    if (G.end === 'done') { gem.show(true); sites.sinkDCs(1) }
    if (!G.end && state.end) { gem.show(false); endAnim = null }
    state.end = G.end
    // the trucks (fleet.js routes)
    const had = new Set(vehicles.all)
    vehicles.tractors.set(G.traktor); vehicles.tractors.setTurbo(!!G.turbo)
    vehicles.buses.set(G.buss); vehicles.ville.set(G.ville, G.villeTrip)
    vehicles.trucks.set(G.lastbil)
    vehicles.hax.pave(G.haxPaved); infra.haulRoads(G.done || []); infra.tips(!!G.grus)
    vehicles.dumpers.set(G.dumper || 0); vehicles.dumpers.sponsors(G.jok || [], G.jokBust); vehicles.dumpers.mode(G.dumpMode || 'work')
    // a vehicle just bought: go and follow it, if it is the first of its kind on the map, or wears Jokerit's sticker
    if (G.animate && autoFollow) {
      const kinds = new Set([...had].map(o => o.userData.kind))
      const nu = vehicles.all.filter(o => !had.has(o))
      const o = nu.find(o => o.userData.jokerit) ?? nu.find(o => !kinds.has(o.userData.kind))
      if (o) followTo(o)
    }
    sites.sync({
      dc: G.dc, railProgress: railState.p, railPlan: G.railPlan, airPlan: G.airPlan, air: G.air, station: G.station && railState.p >= 1,
      depot: G.depot, flood: G.flood, grav: G.grav, kross: G.kross, strom: G.strom, biltema: G.biltema, benkku: G.benkku, gupi: G.gupi, lax: G.lax, damm: G.damm, schakt: G.grav > 0, rink: G.rink, swim: G.swim, busStops: G.busStops, krepSt: G.krepSt, ang: G.ang, blockade: G.blockade, police: G.police, krep: G.krep, hq: G.hq, animate: G.animate,
    })
    // something new built: a beacon over it, and the camera goes to have a look
    for (const k of ['depot', 'schakt', 'biltema', 'rink', 'swim', 'busStops']) {
      const on = k === 'schakt' ? G.grav > 0 : G[k]
      if (on && shown[k] === false && G.animate) { const p = { busStops: SITES.busA }[k] ?? SITES[k]; sites.beacon(p[0], p[1]); look(p[0], p[1]) }
      shown[k] = !!on
    }
    if (G.dc > state.dc && G.animate) { const [x, z] = DC_SPOTS[Math.min(G.dc, DC_SPOTS.length) - 1]; sites.beacon(x, z, 0x3ee08f) }
    state.dc = G.dc
    if (G.police && !state.police && G.animate) look(SITES.manor[0] - 6, SITES.manor[1] + 10, 120)
    state.police = G.police
    if ((G.krep || 0) > (state.krep || 0) && G.animate) look(KREPPELBY[0], KREPPELBY[1], 330)
    if ((G.krep >= 4) !== (state.krep >= 4)) {
      if (G.krep >= 4) overlay.label('krepbig', 'Metropolen Kreppelby', KREPPELBY[0] - 10, KREPPELBY[1] + 44, 'big')
      else overlay.unlabel('krepbig')
    }
    state.krep = G.krep || 0
    if (G.hq && !state.hq && G.animate) look(KREPPELBY[0], KREPPELBY[1], 200)
    state.hq = !!G.hq
  }
  // ---------- picking ----------
  // what the pointer is over: the golden bale, a vehicle that can be followed, or one of the game's buildings; a tip
  // names it (main.js hooks.tip), a click takes the bale, follows the vehicle or flies to the building
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
  // (the buildings named by what they are, for the tips: main.js tip)
  for (const t of sites.towers) t.userData.kind = 'krep'
  for (const [obj, kind] of [[sites.depotObj, 'depot'], [sites.schaktObj, 'schakt'], [sites.stromObj, 'strom'], [sites.biltemaObj, 'biltema'], [sites.benkkuObj, 'benkku'], [sites.gupiObj, 'gupi'], [sites.gupiLow, 'gupi'], [sites.snigelObj, 'snigel'], [sites.rinkObj, 'rink'], [sites.swimObj, 'swim'], [sites.footballObj, 'football'], [sites.stationGroup, 'station'], [sites.borgaStGroup, 'borgaSt'], [sites.krepStGroup, 'krepSt']]) if (obj) obj.userData.kind = kind
  const pickables = () => [sites.golden, ...followable, ...sites.dcs, ...sites.towers, sites.hq, sites.depotObj, sites.schaktObj, sites.stromObj, sites.biltemaObj, sites.benkkuObj, sites.gupiObj, sites.gupiLow, sites.snigelObj, sites.rinkObj, sites.swimObj, sites.footballObj, sites.stationGroup, sites.borgaStGroup, sites.krepStGroup].filter(o => o && o.visible !== false)
  function pick(x, y) {
    const r = el.getBoundingClientRect()
    ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1)
    ray.setFromCamera(ndc, camera)
    // (the raycaster also hits hidden meshes, an unbuilt stage: the nearest one that is shown)
    const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true }
    const hit = ray.intersectObjects(pickables(), true).find(h => shown(h.object))
    if (!hit) return null
    let o = hit.object
    while (o && !o.userData.kind && o !== sites.golden) o = o.parent
    if (!o) return null
    return { kind: o === sites.golden ? 'golden' : o.userData.kind, obj: o, point: hit.point }
  }
  // where a clicked place is: the middle of its shown meshes (some are groups at the origin with their parts on the map)
  const focusBox = new THREE.Box3(), partBox = new THREE.Box3()
  function focusOf(o) {
    focusBox.makeEmpty()
    o.updateWorldMatrix(true, true)
    o.traverseVisible(m => {
      if (!m.isMesh) return
      if (m.isInstancedMesh) { if (!m.count) return; m.computeBoundingBox(); partBox.copy(m.boundingBox) }
      else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); partBox.copy(m.geometry.boundingBox) }
      focusBox.union(partBox.applyMatrix4(m.matrixWorld))
    })
    return focusBox.isEmpty() ? o.getWorldPosition(new THREE.Vector3()) : focusBox.getCenter(new THREE.Vector3())
  }
  let down = null, mouse = null, hoverAcc = 0
  // the camera from the keyboard (world/keys.js): the keys in the WASD places on any layout, the arrows, Q and E to turn, Space up, Shift down, R fast;
  // not while typing in a field. (They replace MapControls' arrow keys, which only worked with the map focused.)
  const keys = createKeys()
  // (Space and the arrows would scroll the page, and Space press a button just clicked: the camera has them instead)
  const typing = e => { const a = document.activeElement; return keyTyping(e, a === document.body ? null : a, !!a?.matches?.(':focus-visible')) }
  const own = e => e.code.startsWith('Arrow') || e.code === 'Space'
  addEventListener('keydown', e => { if (keys.down(e, typing(e)) && own(e)) e.preventDefault() })
  addEventListener('keyup', e => { if (keys.up(e) && own(e) && !typing(e)) e.preventDefault() })
  addEventListener('blur', () => { keys.clear(); rightDrag = false })
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); rightDrag = false } })
  // releasing a right-click drag off the canvas (e.g. over the panel) would open the browser menu; suppress it, and if
  // a menu still opens (Firefox opens it on Shift+right-click regardless), drop held keys so none stick after it closes
  let rightDrag = false, rightUp = -1e9
  addEventListener('pointerup', e => { if (e.button === 2 && rightDrag) { rightDrag = false; rightUp = performance.now() } })
  addEventListener('pointercancel', () => { rightDrag = false })
  addEventListener('contextmenu', e => { if (rightDrag || performance.now() - rightUp < 100) e.preventDefault() }, true)
  addEventListener('contextmenu', e => { if (!e.defaultPrevented || e.shiftKey) keys.clear() })
  el.addEventListener('pointerdown', e => { keys.syncShift(e); if (e.button === 2) rightDrag = true; down = { x: e.clientX, y: e.clientY, t: performance.now() } })
  el.addEventListener('pointermove', e => { keys.syncShift(e); mouse = { x: e.clientX, y: e.clientY }; overlay.moveTip(e.clientX, e.clientY) })
  el.addEventListener('pointerleave', () => { mouse = null; overlay.tip(null); el.style.cursor = '' })
  el.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 600 || e.button !== 0) return
    let h = pick(e.clientX, e.clientY)
    // a gull near the click (they're small, so near is enough), unless a vehicle or the golden bale was hit
    if (!followable.includes(h?.obj) && h?.kind !== 'golden') { const g = gulls.near(e.clientX, e.clientY, camera, el.getBoundingClientRect()); if (g) h = { kind: 'mås', obj: g } }
    if (!h) return
    if (h.kind === 'mås') startFollow(h.obj)
    else if (h.kind === 'golden') {
      const pos = sites.takeGolden(), text = hooks.onGolden?.()
      if (pos && text) overlay.pop(pos, text, 'big gold')
    } else if (followable.includes(h.obj)) startFollow(h.obj)
    else { const p = focusOf(h.obj); flyTo(view(p.x, p.z, 150, .85, 0), 2.4) }
  })
  // a double click on the ground flies in to it
  el.addEventListener('dblclick', e => {
    const r = el.getBoundingClientRect()
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1)
    ray.setFromCamera(ndc, camera)
    const hit = ray.intersectObjects(terrain.group?.children ?? [])[0]
    if (hit) { const sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); flyTo({ target: hit.point.toArray(), dist: Math.max(70, sph.radius * .45), phi: sph.phi, theta: sph.theta }, 1.2) }
  })
  function updateHover() {
    if (!mouse) return
    let h = pick(mouse.x, mouse.y)
    if (!followable.includes(h?.obj) && h?.kind !== 'golden') { const g = gulls.near(mouse.x, mouse.y, camera, el.getBoundingClientRect()); if (g) h = { kind: 'mås', obj: g } }
    el.style.cursor = h ? 'pointer' : ''
    overlay.tip(h ? hooks.tip?.(h.kind, h) || null : null, mouse.x, mouse.y)
  }

  // ---------- size ----------
  // the map fills the window and the panel floats over it: cover is how many px of the canvas the UI covers on each
  // side (main.js setCover), and the camera frames the part left free (world/view.js), easing to coverTo as it slides
  function frameView() {
    const v = viewWindow(VW, VH, cover)
    free = v.free
    camera.aspect = v.aspect
    camera.setViewOffset(...v.view)
    pxScale = v.height * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360))
    emit.setScale(pxScale)
  }
  function resize() {
    VW = Math.max(1, container.clientWidth); VH = Math.max(1, container.clientHeight)
    renderer.setSize(VW, VH, false)
    frameView()
  }
  new ResizeObserver(resize).observe(container)
  resize()

  // ---------- every frame ----------
  let last = performance.now(), frames = 0, fpsAt = last, waiting = 0, clock = 0, snowAcc = 0
  const off = new THREE.Vector3()
  function frame(now) {
    requestAnimationFrame(frame)
    const dt = Math.min(.1, (now - last) / 1000)
    last = now
    if (!sameCover(cover, coverTo)) { cover = easeCover(cover, coverTo, dt, reduce).cover; frameView() }
    if (cruiseNight && performance.now() / 1000 > cruiseNight) cruiseNight = 0
    tod = stepTod(tod, timeMode, dt, { cruise: !!cruiseNight, reduce }).tod
    { const to = cruiseNight ? 1 : 0; if (deep !== to) deep = reduce ? to : clamp(deep + Math.sign(to - deep) * dt * .35, 0, 1) }
    if (seasonMode === 'cycle') yearT += dt
    { const w = winterAt(seasonMode, yearT); if (w !== winter.on) winter.set(w) }
    // a scripted camera (cinematic) overrides flights and following
    orbitFollow(!!(follow || fly?.then))
    if (cine) { fly = follow = null; setView(cine(dt)) }
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / fly.dur)
      if (fly.then) fly.then.getWorldPosition(fly.to.target)
      const k = easeInOut(fly.t), a = fly.from, b = fly.to
      controls.target.lerpVectors(a.target, b.target, k)
      const dist = Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * k)
      camera.position.setFromSpherical(new THREE.Spherical(dist, a.phi + (b.phi - a.phi) * k, a.theta + (b.theta - a.theta) * k)).add(controls.target)
      if (fly.t >= 1) { const o = fly.then; fly = null; if (o?.parent && o.visible !== false) startFollow(o) }
    } else if (follow) {
      if (!follow.parent || follow.visible === false) { follow = null; hooks.onFollow?.(null) }
      else {
        follow.getWorldPosition(_fp)
        const d = _fp.sub(controls.target).multiplyScalar(Math.min(1, dt * 4))
        controls.target.add(d); camera.position.add(d)
      }
    }
    // (the keyboard moves the camera: that lets go of a vehicle or gull followed, or stops a flight, as a drag would)
    if (!cine && keyStep(keys, camera.position, controls.target, dt, null, { min: controls.minDistance, max: controls.maxDistance })) {
      fly = null
      if (follow) { follow = null; hooks.onFollow?.(null) }
    }
    controls.update()
    // the point looked at rides on the ground
    const gy = groundAt(controls.target.x, controls.target.z)
    if (Math.abs(gy - controls.target.y) > .01) { const d = gy - controls.target.y; controls.target.y += d; camera.position.y += d }
    const dist = off.subVectors(camera.position, controls.target).length()
    camera.near = clamp(dist / 200, .3, 30); camera.far = dist * 6 + 9000
    camera.updateProjectionMatrix()
    scene.fog.near = dist * 2.5 + 900; scene.fog.far = dist * 7 + 7000
    const s = clamp(dist * .9, 60, 900), sc = sun.shadow.camera
    const lights = sky.apply(tod, { deep, winter: winterK, at: controls.target, eye: camera.position, lit })
    night = lights.night
    sunDir.set(...lights.dir)
    if (Math.abs(sc.right - s) > s * .15 || sun.target.position.distanceTo(controls.target) > s * .25) {
      sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.near = 10; sc.far = 3000
      sc.updateProjectionMatrix()
      sun.target.position.copy(controls.target)
    }
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 1200)
    emit.setLight(sky.tint)
    winterK = winter.update(dt, camera, dist, pxScale, night)
    // (trees and houses planted since: the snow reaches their materials)
    if ((snowAcc += dt) > 1.5) { snowAcc = 0; snowifyScene(scene); gemifyScene(scene) }
    clock += dt
    if ((hoverAcc += dt) > .08) { hoverAcc = 0; updateHover() }
    emit.update(dt, reduce)
    flood.update(clock, dt, reduce, winterK > .5)
    if (felling != null) { felling = Math.min(1, felling + dt / 7); airForest.setCut(felling); if (felling >= 1) felling = null }
    if (railAnim) {
      railAnim.t += dt
      railState.p = Math.min(1, railAnim.t / railAnim.dur)
      rail.show(railState.p)
      // (dust where the line is being laid)
      const f = rail.frontAt(railState.p)
      if (Math.random() < dt * 30) emit.puff(f.x, f.y + 1, f.z, { color: 0xa88a62, size: 4, grow: 10, life: 1.8, rise: 2, drift: 3 })
      if (railState.p >= 1) { railAnim = null; hooks.onRailDone?.() }
    }
    gem.update(dt, reduce)
    // the sea: the tanker on its voyage (still once the refinery is paperclips), the boats and gulls, the anglers
    tanker?.update(clock, gem.stage != null && gem.stage >= 3, reduce, winterK)
    if (!reduce && !frozen) { boats(clock, gem.stage != null ? inGem : null); gulls(clock) }
    fishing.update(clock, winterK, night, reduce || frozen, gem.stage != null && inGem(FISH_SPOT.x, FISH_SPOT.z))
    if (endAnim) { endAnim.t += dt; sites.sinkDCs(smooth(.5, 3.5, endAnim.t)) }
    vehicles.update(clock, frozen ? 0 : dt, reduce, gem.stage != null ? inGem : null, night)
    sites.update(clock, frozen ? 0 : dt, night, reduce, winterK)
    waiting = terrain.update(camera.position)
    forest.update(controls.target, dist)
    overlay.update(camera, container.clientWidth, container.clientHeight, dt)
    // (the world shudders while GEM-1's front moves)
    const quake = reduce ? 0 : gem.shake, shakeOff = new THREE.Vector3()
    if (quake > .02) {
      const k = quake * camera.position.distanceTo(controls.target) * .0035
      shakeOff.set((Math.random() - .5) * k, (Math.random() - .5) * k, (Math.random() - .5) * k)
      camera.position.add(shakeOff)
    }
    renderer.render(scene, camera)
    camera.position.sub(shakeOff)
    frames++
    if (now - fpsAt > 1000) { api.fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now }
  }
  requestAnimationFrame(frame)

  const noop = () => {}
  const api = {
    fps: 0,
    meta, N, L,
    get info() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, waiting, trees: forest.count } },
    debug: import.meta.env.DEV ? { scene, camera, controls, terrain, roads, forest, houses, houseMesh, sites, vehicles, infra, ways, pick, THREE } : null,
    setView,
    home: () => flyTo(home()),
    flyTo: async (x, z, dist, phi, theta) => flyTo(view(x, z, dist, phi, theta)),
    // a place by latitude and longitude
    flyToLatLon: (lat, lon, dist = 200, phi = .9, theta = 0) => { const [x, z] = project(S, lat, lon); flyTo(view(x, z, dist, phi, theta)) },
    travel: async () => {},
    get where() { return 'main' },
    get roadEditor() { return null },
    get night() { return night },
    // what the camera hears (world/listen.js), with the eased night and winter so the sound crossfades with the light
    hear(dc) {
      const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), l = Math.hypot(r.x, r.z) || 1, p = camera.position
      const out = listen(controls.target.x, controls.target.z, p.distanceTo(controls.target), r.x / l, r.z / l, [p.x, p.y, p.z], dc)
      out.night = night; out.winter = winterK
      return out
    },
    setTheme(name) { sky.setTheme(name) },
    // the panel's cover (main.js): now skips the slide
    setCover(c, now = false) { coverTo = { ...c }; if (now) { cover = { ...c }; frameView() } },
    // day, night or the cycle (daytime.js TIME_MODES); summer, winter or the cycle (SEASONS)
    setTime(mode) { if (TIME_MODES.includes(mode)) timeMode = mode },
    setSeason(mode) { if (!SEASONS.includes(mode)) return; seasonMode = mode; winter.set(winterAt(mode, yearT)) },
    setTimeOfDay(v) { tod = v },
    // for scripted footage: fn(dt) returns a view { target, dist, phi, theta } every frame; null hands the camera back
    cinematic(fn) { cine = fn },
    // the follow chip's arrows: the next (dir 1) or previous (-1) kind of vehicle
    followCycle,
    setAutoFollow(on) { autoFollow = !!on },
    stopFollow() { follow = null; if (fly) fly.then = null },
    // (for the vehicles' pieces of the port: what can be followed, and an event to go and look at)
    followable, eventAt,
    // a gravel run to Hax, and the truck breaking down on the way; Pedro sabotages Jokerit's dump truck i
    // Kreppelby's night cruise: night falls, and old cars cruise the street past the towers for dur seconds
    cruise(dur) {
      if (!infra.routes.cruise) return
      vehicles.cruise.go(dur)
      cruiseNight = performance.now() / 1000 + dur
      sites.beacon(...KREPPELBY, 0xff5fa8)
      if (autoFollow) eventAt(vehicles.cruise.list[0], 70)
      else if (!reduce) flyTo(view(KREPPELBY[0], KREPPELBY[1], 120, .95, .45), 2.5)
    },
    haxGo: dur => { vehicles.hax.go(dur); if (autoFollow) eventAt(vehicles.hax.obj) },
    haxBreak: () => { if (vehicles.hax.break()) eventAt(vehicles.hax.obj) },
    jokeritCrash: i => eventAt(vehicles.dumpers.destroy(i)),
    // debug mode's stress test: more background cars (debug.js)
    setStress(k) { vehicles.setStress?.(k) },
    setQuality(q) { renderer.setPixelRatio(Math.min(devicePixelRatio, q === 'high' ? 2 : 1)); resize() },
    screen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera), r = el.getBoundingClientRect(); return { x: r.left + (v.x * .5 + .5) * r.width, y: r.top + (-v.y * .5 + .5) * r.height } },
    label: (...a) => overlay.label(...a),
    unlabel: id => overlay.unlabel(id),
    tip: (...a) => overlay.tip(...a),
    sync,
    pop: (pos, text, cls) => overlay.pop(pos, text, cls),
    kuvert: () => sites.envelope(),
    party() { sites.party(); sites.beacon(...SITES.party, 0xff7a5c) },
    // a lobster dinner with the council at the town hall
    dinner() { sites.beacon(...SITES.townhall, 0xe4b45c) },
    // a Laxfest in Saxby, by the rapids below Strömsberg
    laxfest() { sites.party(28, SITES.laxfest, 'lax'); sites.beacon(...SITES.laxfest, 0xe9b8a8); look(SITES.laxfest[0] - 12, SITES.laxfest[1], 110) },
    benkkuFall() { sites.benkkuFall(); look(SITES.benkku[0], SITES.benkku[1], 80) },
    spawnGolden: () => sites.spawnGolden(),
    get hasGolden() { return !!sites.golden },
    // a beacon over where a project is built (the dump trucks' jobs come with them, issue #142)
    project(id) {
      // (the dump trucks drive to its building site for a while; once the airport's terminal goes up it needs no more)
      const job = infra.routes.jobs[id]
      if (job) vehicles.dumpers.job(job, id === 'p_air3' || id === 'p_air4' ? 6 : 480)
      const at = PROJECT_AT[id]?.()
      if (at) sites.beacon(at[0], at[1])
    },
    // the airport's last step: the terminal and the runway go up, then the plane takes off and the camera follows it
    async buildAirport() {
      flyTo(view(AIR.x, AIR.y - 20, 330, .88, 0), 2.4)
      await sites.buildAirport(reduce ? .3 : 7)
      vehicles.plane.show(true)
      overlay.label('air', 'Helsingfors-Tjusterby flygplats', AIR.x, AIR.y - 70, 'big')
      airState.air = 'done'
      if (!reduce) { follow = vehicles.plane.obj; hooks.onFollow?.('flyg') }
    },
    // the bad ending: the camera pulls back, the data centres sink and a giant paperclip rises
    async endGem() {
      follow = null; hooks.onFollow?.(null)
      flyTo(view(DC_SPOTS[0][0], DC_SPOTS[0][1] + 10, 520 * oldK, .92, 0), 2.4)
      endAnim = { t: 0 }
      gem.rise(reduce ? .1 : 5.5)
      return new Promise(res => setTimeout(res, reduce ? 300 : 6500))
    },
  }
  api.setTheme(opts.theme)
  setView(home())
  if (import.meta.env.DEV) window.__world = api
  return new Proxy(api, { get: (t, k) => k in t ? t[k] : typeof k === 'string' && k !== 'then' ? noop : undefined })
}
