// Sköldvik's refinery from the inside: a first-person place (fpplaces.js), built when the player walks in through the main
// gate and disposed of on the way out, while the map is unloaded. Night, or with `day` a summer's day (assets/oil/day.js). The plan is oilplan.js, how one walks and
// climbs there oilwalk.js, its light oillight.js, its trucks oiltrucks.js; what is drawn is assets/oil/. 1 unit = 1 metre.
import { viewHeight } from '../viewheight.js'
import { emptyScene } from '../unload.js'
import * as THREE from 'three/webgpu'
import { createAir } from '../../assets/oil/air.js'
import { bakeModel, bufGeometry, softGeometry } from '../../assets/oil/geometry.js'
import { buildSky } from '../../assets/oil/sky.js'
import { buildGround, buildVista, createLand } from '../../assets/oil/land.js'
import { buildCars, buildFires, buildGlows, buildHalos, buildPoints, buildSmoke, buildSteam } from '../../assets/oil/glows.js'
import { DAY_SKY, buildVehicleShades } from '../../assets/oil/day.js'
import { buildSky as buildMapSky } from '../sky.js'
import { buildTraffic } from '../../assets/vista/traffic.js'
import { buildPlants } from '../../assets/oil/plants.js'
import { buildGlass, buildScreens, buildSigns } from '../../assets/oil/panels.js'
import { buildFans, gateArm } from '../../assets/oil/things.js'
import { buildSocks } from '../../assets/oil/sock.js'
import { buildTankers } from '../../assets/oil/tankers.js'
import { workerParts, WORKER_H } from '../../assets/people/worker.js'
import { merge } from '../kit.js'
import { CRUDE, HEATER } from './oilcrude.js'
import { BARS, FLARE_AT, GATE_AT, HARBOUR, SEA, SHIP_AT, SPAWN, X, Z, buildSteps, ground, inWild, indoorsAt, noVansAt, inside, lift, oilDeep, whereAt, wooded } from './oilplan.js'
import { createFlare } from './oilflare.js'
import { PIT, UNDER, cultGround } from './oilcult.js'
import { lightSteps } from './oillight.js'
import { BODY, createClimber, createEnv, grab, stepClimber, withVehicles } from './oilwalk.js'
import { BIKE_IN_TIME, BIKE_OUT_TIME, KNEEL_DOWN_TIME, KNEEL_UP_TIME, LADDER_TOP_TIME, VAN_IN_TIME, VAN_OUT_TIME, bikeDismount, bikeMount, kneelDown, kneelUp, ladderMantle, vanEnter, vanExit } from './oilanim.js'
import { smooth } from '../geo.js'
import { oilWalk } from './oilway.js'
import { UP } from '../carride.js'
import { PARKED, TRUCK, createTrucks } from './oiltrucks.js'
import { createRides, gearOf, motorOf } from './oildrive.js'
import { behind } from './oilhaul.js'
import { CHASE_FOV, createVanChase } from './oilchase.js'
import { buildRides } from '../../assets/oil/rides.js'
import { NO_ZOOM } from '../zoom.js'
import { DAY_T, nightExposure } from '../daytime.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const LOOK = .0024, PITCH_MAX = 1.5
// (zoomed: the right mouse button held, farther in than elsewhere: it is the camera's own lens for the pictures)
export const OIL_FOV = 68, OIL_ZOOMED = 20
const EXIT = '← Gå ut till Sköldvik', EXPOSURE = 1.12
const CLEAR = { rain: 0, cloud: 0, flash: 0, mode: 'partly' }
// what the volume of lamplight covers: the site, the trestle, the jetty and the ship
const LIT = { x0: -290, x1: 482, y0: -13, y1: 98, z0: -462, z1: 462 }
// what is said about a thing when E is pressed at it: one of these. Only a person's words have a name over them ([who, words])
const SAYS = {
  coffee: ['Kokt klockan tre, någon gång i veckan', 'Smakar svagt av nafta', 'Oktantal 95'],
  model: ['Hela raffinaderiet i skala 1:130. Någon har ställt en älg vid cisternparken'],
  ship: ['229 meter råoljetanker. Landgången är uppdragen och ankaret saknas', 'Ingen ombord vill tala om sjökablar'],
  tower: ['Näste 1, det första destillationstornet, 1965. Skala 1:20. Läcker i samma skala'],
  peephole: ['Trehundrafemtio grader. Någon har grillat här. Det ligger en senapstub', 'En gång om dagen tittar någon in och nickar. Det är hela jobbet', 'Varmt, med inslag av varmt'],
  crudepumps: ['Fyra pumpar, fyra toner. Tillsammans blir det nästan Finlandia', 'De har brummat sedan 1965. Ingen har hittat knappen', 'Bensinpumpen låter dyrast'],
  crudeboard: ['Koka, låt stiga, fånga. Någon har skrivit under: ”som pannkakor”', 'Det lätta stiger, det tunga stannar. Gäller även i ledningsgruppen'],
  water: ['Kallt, klart och bara lite skimrande'],
  drawings: ['Rör 4711 går från sig själv till sig självt. Ingen vågar stänga ventilen', 'Reviderad 43 gånger. Senast med kulspetspenna'],
  server: ['De hummar i B-dur. En av dem bryter googol', 'På en lapp: ”Stäng INTE av. Vet inte vad den gör. /Kaj, 2009”'],
  meeting: ['1. Mötets öppnande. 2. Nästa möte. 3. Mötets avslutande', '1. Hållbarhet. 2. Bensinpriset. 3. Punkt 1 stryks'],
  menu: ['Raffinerad ärtsoppa, oktan 95. Pannkaka till efterrätt', 'Krackade nötter på en bädd av tung eldningsolja (vegetarisk)'],
  kitchen: ['Behöver salt. Och mindre fotogen'],
  coldroom: ['Fyrahundra liter ärtsoppa och en förvånad gädda'],
  piano: ['Ostämt sedan oljekrisen', 'Någon har lagt en skiftnyckel i det. Det låter bättre så'],
  aulacoffee: ['Från förra årsstämman. Knaprig'],
  lecture: ['”Kära aktieägare, oljan tar aldrig slut. Tack.” Ingen applåderar', 'Mikrofonen är på. Det har den varit hela tiden'],
  flask: ['Toner av tjära, våt björk och E18', 'Årgång 1987, med lång eftersmak'],
  pilot: ['Gör en liter diesel om dagen av två liter diesel'],
  algae: ['De vinkar inte tillbaka. Än', 'Framtidens bränsle, sedan 1974'],
  pumphouse: ['Tyst sedan 1987. Något bor i den nu', 'Den droppar fortfarande. Ingen vet vad'],
  fallen: ['Kolonn 7 föll en novembernatt. Skogen hörde det, men sa inget', 'Man kan gå rakt igenom. Luktar bensin och kantarell'],
  wagons: ['”Töms senast 14.3.1989”'],
  campfire: ['Smakar rök, tall och en aning diesel', 'Bättre än automatens. Säg det inte till någon'],
  noexit: ['Dörren går inte upp här. Kör en bit till', 'Trångt. Här kommer man varken ur eller av'],
  lathe: ['Står aldrig still. Ingen minns vad den svarvar'],
  lift: ['Droppar olja. Den ska göra det, säger Kalle', 'Fjärde hjulet är på semester'],
  fireengine: ['9 000 liter vatten, 1 000 liter skum, noll övningar i år'],
  firepole: ['Leder upp till en våning som aldrig byggdes'],
  forklift: ['Tut', 'Tut tut'],
  store: ['Nummerlapp 4712. Nu betjänas: 12', 'Nummerlapp 4713. Lagerchefen har gått på rast. 1994'],
  forge: ['Klang. Det hörs ända till Emsalö'],
  switchgear: ['De brummar ”Finlandia”, lite falskt'],
  norr: ['Allt grönt. Någon har målat lamporna'],
  syd: ['Allt lugnt. Misstänkt lugnt'],
  quayhut: ['Eagle S: ”Ankare: 1. Ankare: 0. Ankare: vet ej”'],
  microscope: ['Något där nere tittar tillbaka'],
}

// The optional mission.models hooks replace pallet, anchor and flare geometry for the film.
// mission: what a mission of the story's has going on here (story/nasteworld.js), or null: dress(site, ship) lays out its things
// before they are made into meshes; start({ scene, air, site, way }); off(spot): not to be used now; use(spot): true if it was
// the mission's, or { sit, yaw, pitch, stand } to sit down (stand: where one gets up, if not there; seated: there is no getting up; when it ends one stands there); gate(): somebody is at the gate, which is the mission's to let them out through; push: its people's room;
// spawn: where one starts (null: inside the gate); racks: bicycle racks of its own; update(dt, clock, eyes, camera, me); control(dt, input, eyes, view): true while it has the player's hands (it sets eyes and me; view: a little turn on top), and then busy { prompt }, press() (E), quit(); under: is one below, and below(o): is that where o, a child of the scene, belongs
// ground, where nothing of the refinery is seen; shut(o, y, r): what it keeps shut now, for finding the way (oilway.js), and lift(): its lift, if one may take it; chant: how loud they sing there; dispose()
// day: it is day the whole visit: sun and shadows, lamps lit only indoors, the flares only smoke, and the arsenic is gone. skyMaps: the clouds' pictures for it
export async function buildOilWorld({ el, keys, lock = null, zoom = NO_ZOOM, renderer = null, quality = 'high', fullDetail = false, reduce = false, winter = false, progress = () => {}, surroundings = null, mission = null, day = false, skyMaps = null, carView = { outside: false }, onExit, onState, onLine, onSound }) {
  const breathe = () => new Promise(r => typeof requestAnimationFrame === 'undefined' ? r() : setTimeout(r))
  // a generator run a slice at a time
  const run = async (it, slice = 40) => { let t = performance.now(), s = it.next(); while (!s.done) { if (performance.now() - t > slice) { await breathe(); t = performance.now() } s = it.next() } return s.value }
  const low = quality === 'low', scene = new THREE.Scene(), throws = []
  scene.background = new THREE.Color(0x05080f)
  progress('Svetsar ihop rören…'); await breathe()
  const { site, harbour, ship } = await run(buildSteps({ story: !!mission, empty: day, models: mission?.models }))
  mission?.dress(site, ship)
  // the jetty and the ship have frames of their own
  const quay = new THREE.Group(); quay.position.set(HARBOUR.x, 0, HARBOUR.z); quay.rotation.y = HARBOUR.a
  const eagle = new THREE.Group(); eagle.position.set(SHIP_AT.x, SEA, SHIP_AT.z); eagle.rotation.y = SHIP_AT.turn; quay.add(eagle); scene.add(quay)
  scene.updateMatrixWorld(true)
  const v = new THREE.Vector3(), out = (list, o, turn) => list.map(q => { if (Array.isArray(q)) return q.map(c => v.set(...c).applyMatrix4(o.matrixWorld).toArray()); v.set(q.x, q.y, q.z).applyMatrix4(o.matrixWorld); return { ...q, x: v.x, y: v.y, z: v.z, ...(q.a === undefined ? {} : { a: q.a + turn }) } })
  const both = k => [...site[k], ...out(harbour[k], quay, HARBOUR.a), ...out(ship[k], eagle, HARBOUR.a + SHIP_AT.turn)]
  // (by day only the rooms' lamps are lit, and what glows)
  const lamps = both('lamps').filter(l => !day || l.kind === 'ember' || l.kind !== 'red' && indoorsAt(l.x, l.z, l.y - .5))

  progress(day ? 'Släcker lamporna…' : 'Tänder lamporna…'); await breathe()
  const light = await run(lightSteps(lamps.map(l => l.kind === 'red' ? { ...l, k: l.k * .5 } : l), LIT, low ? [5.5, 4.5] : [3.5, 3]))
  await breathe()
  const air = createAir({ light, flares: FLARE_AT, low, day, renderer }), { u } = air
  // A film may light the ground and vegetation before their materials are built.
  mission?.lighting?.({ air, scene, eagle })
  mission?.models?.flares?.({ air, scene, stacks: FLARE_AT })
  throws.push(air)
  const sky = day ? daySky() : buildSky(air); scene.add(sky.dome)

  // ----- the plant, piece by piece -----
  progress('Reser destillationskolonnerna…')
  const pieces = []
  const piece = async (chunks, parent) => {
    for (const c of chunks.values()) {
      const p = { ball: null, main: null, fine: null, grate: null, soft: null, near: c.near, room: c.room && { ...c.room, y: c.room.y + lift(c.room.x, c.room.z) } }
      for (const k of ['main', 'fine', 'grate']) if (c[k].m) { const m = new THREE.Mesh(bufGeometry(c[k]), k === 'grate' ? air.grate : air.solid); m.matrixAutoUpdate = false; m.updateMatrix(); parent.add(m); p[k] = m; if (!p.ball) p.ball = m.geometry.boundingSphere.clone() }
      const under = softGeometry(c.softs); if (under) { p.soft = new THREE.Mesh(under, air.soft); p.soft.matrixAutoUpdate = false; p.soft.renderOrder = 1; parent.add(p.soft) }
      if (p.ball) { parent.updateMatrixWorld(true); p.ball.applyMatrix4(parent.matrixWorld); pieces.push(p) }
      c.main = c.fine = c.grate = c.softs = null
      if (pieces.length % 12 === 0) await breathe()
    }
  }
  await piece(site.chunks, scene); await piece(harbour.chunks, quay); await piece(ship.chunks, eagle)

  progress('Målar in Sköldvik i horisonten…'); await breathe()
  const land = createLand(surroundings), far = new THREE.Group(); scene.add(far)
  throws.push(buildGround(air, land, site, far, mission && PIT)); await breathe()
  const vista = buildVista(air, land, surroundings, far, { low }); await breathe()

  progress('Låter naturen ta tillbaka sitt…'); await breathe()
  // (by day what grows low under the trees stands in their shade)
  if (day) for (const p of site.plants) if (!/spruce|pine|birch|scots|linden|snag/.test(p.kind) && (wooded(p.x, p.z) || inWild(p.x, p.z))) p.sun = .5
  const plants = buildPlants(air, site.plants, { low }); scene.add(plants.group); throws.push(plants)
  if (day) scene.add(buildGlows(air, lamps, [], null), buildFires(air, site.flames, []), buildSmoke(air, FLARE_AT, { low }))
  else scene.add(buildGlows(air, lamps, vista.lights), buildFires(air, site.flames, mission?.models?.flares ? [] : FLARE_AT), buildHalos(air, FLARE_AT))
  scene.add(buildSteam(air, both('steams'), { low }))
  // (by day one sees the cars themselves, by night their lamps)
  const cars = day ? buildTraffic(air, vista.streets, [], low ? 24 : 60, (x, z) => land.y(x, z) + .12) : buildCars(air, vista.streets, { low }); if (cars) scene.add(...cars.meshes ?? [cars.mesh])
  const signs = buildSigns(air, both('signs')), screens = buildScreens(air, both('screens')); scene.add(signs.mesh, screens.mesh, buildGlass(air, both('panes'))); throws.push(signs, screens)
  scene.add(buildFans(air, both('fans')))

  progress(day ? 'Väcker dagskiftet…' : 'Väcker nattskiftet…'); await breathe()
  { // the night shift, in one mesh
    const parts = (mission ? [] : both('people')).flatMap((p, i) => workerParts(i, p.pose).map(g => g.scale(1.8 / WORKER_H, 1.8 / WORKER_H, 1.8 / WORKER_H).rotateY(p.a).translate(p.x, p.y, p.z)))
    if (parts.length) { const crew = new THREE.Mesh(bakeModel(new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true })), { gloss: .15 }), air.solid); crew.matrixAutoUpdate = false; scene.add(crew) }
  }
  // Näste's tankers: the map's own model, near and far
  await breathe()
  const tankers = await buildTankers(air); throws.push(tankers); await breathe()
  const place = (r, x, z, h, th) => { r.a.position.set(x, 0, z); r.a.rotation.y = h; r.b.position.set(x + Math.cos(h) * TRUCK.kingpin, 0, z - Math.sin(h) * TRUCK.kingpin); r.b.rotation.y = th }
  // (Hamnvägen as the map has it, up to the gate)
  const streetIn = () => {
    const r = surroundings?.roads.find(q => q.name === 'Hamnvägen'); if (!r) return undefined
    let L = r.line.map(([x, z]) => [X(x), Z(z)]); if (Math.hypot(L[0][0] - GATE_AT.x, L[0][1] - GATE_AT.z) < Math.hypot(L.at(-1)[0] - GATE_AT.x, L.at(-1)[1] - GATE_AT.z)) L = L.reverse()
    const o = []; let left = 190; for (let i = L.length - 1; i > 0 && left > 0; i--) { if (!o.length || Math.hypot(L[i][0] - o[0][0], L[i][1] - o[0][1]) > 24) { if (o.length) left -= Math.hypot(L[i][0] - o[0][0], L[i][1] - o[0][1]); o.unshift(L[i]) } }
    const near = o.filter(p => p[0] < GATE_AT.x - 18); return near.length > 2 ? [...near, [GATE_AT.x - 12, GATE_AT.z]] : undefined
  }
  const occupied = mission?.parked ?? PARKED
  // (the parked ones are there to be taken: createRides below)
  const trucks = createTrucks({ road: streetIn(), parked: occupied, still: [], count: low ? 4 : 6 }), movers = trucks.list.map(() => { const r = tankers.driving(); scene.add(r.g); return r })
  const beams = buildPoints(air, trucks.list.length * 4); scene.add(beams.mesh)
  const socks = buildSocks(site.socks, air.solid); scene.add(socks.group)
  const armGeo = gateArm(), arms = BARS.map(b => { const m = new THREE.Mesh(armGeo, air.solid); m.position.set(b.x, 1, b.z + b.side * 5.2); m.rotation.order = 'YXZ'; m.rotation.y = b.side > 0 ? Math.PI : 0; scene.add(m); return m })

  // Näste's own vans, bicycles and parked trucks, there to be taken (oildrive.js)
  progress('Tankar tjänstebilarna…'); await breathe()
  const env = createEnv(site, mission ? cultGround : ground), input = { f: 0, s: 0, run: false, jump: false, crouch: false }, spot2 = { x: 0, z: 0 }
  // (the way on foot to somewhere: footway.js. Past what moves, so before that is in it)
  const way = { walk: oilWalk(env, { shut: mission?.shut, lift: mission?.lift }), site }
  // (nobody walks through a truck or a van, but on their roofs one can stand)
  withVehicles(env, [...(mission ? [{ push: (x, z, y, r, o) => mission.push(x, z, y, r, o) }] : []), trucks, { push: (x, z, y, r, o, foot) => rides.push(x, z, y, r, o, rides.on, foot), under: (x, z, feet, o) => rides.under(x, z, feet, o) }])
  const rides = createRides({ env, lots: occupied, indoors: (x, z, y, q) => q.kind === 'truck' ? indoorsAt(x, z, y) : noVansAt(x, z, y), racks: mission?.racks, movers: [trucks, ...(mission ? [{ push: (x, z, y, r, o) => { const p = mission.push(x, z, y, r, o); o.x = p ? p.x : x; o.z = p ? p.z : z; return !!p } }] : [])] })
  const carts = buildRides(air, rides.list, { low, tankers })
  scene.add(carts.group); throws.push(carts)

  // the sun's shadows: what stands, once; what moves, laid under it every frame
  let untaken = 0
  const shades = day ? buildVehicleShades(air, trucks.list.length * 2 + rides.list.reduce((n, q) => n + (q.K.H ? 2 : 1), 0)) : null
  if (day) {
    scene.add(shades.mesh)
    await breathe(); sunShadows()
  }
  // (again when a parked truck has been taken, or put back: untaken)
  function sunShadows() {
    untaken = rides.list.reduce((n, q) => n + (q.K.H && !q.moved ? 1 : 0), 0)
    if (renderer) {
      scene.updateMatrixWorld(true)
      const casters = pieces.flatMap(p => [[p.main, 'solid'], [p.near ? null : p.fine, 'solid'], [p.grate, 'grate']]).filter(([m]) => m).map(([m, kind]) => ({ geometry: m.geometry, matrix: m.matrixWorld, kind }))
      for (const c of carts.parked()) casters.push({ ...c, kind: 'solid' })
      air.day.drawShadows(renderer, [...casters, ...plants.casters()])
    }
  }

  // (outside: the van or truck one drives is seen from behind)
  const chase = createVanChase({ env, rides, movers: mission ? [trucks, { push: (x, z, y, r, o) => mission.doors(x, z, y, r, o) }] : [trucks] })
  let outside = false

  // ---------- the visitor ----------
  const me = createClimber(mission?.spawn ?? SPAWN), exposure0 = renderer?.toneMappingExposure ?? 1
  let sitting = null, saved = null, exiting = false, hintKey = '', drag = null, blown = -9, honked = 0, fineFar = low ? 75 : 135, rigSeen = low ? 1 : .5, unlooked = 9, wasQ = false, ticked = 0
  // (what stands about for the tankers to stop for: { x, z, y, r }, a truck and its trailer as a row of them)
  const left = [], rows = rides.list.map(q => q.K.H ? [0, 1, 4.5, 8, 11.5].map(d => ({ d, x: 0, z: 0, y: 0, r: 1.7 })) : null)
  const rowOf = q => { for (const o of rows[q.id]) { o.y = q.y; if (o.d) behind(q, q.K.H, o.d, 0, o); else { o.x = q.x; o.z = q.z } } return rows[q.id] }
  const standsInWay = q => q.y < 3 && (q.K.H ? rowOf(q).some(o => trucks.waits(o.x, o.z, o.r)) : trucks.waits(q.x, q.z))
  const eyes = new THREE.Vector3(me.x, me.y + BODY.eye, me.z), aim = new THREE.Vector3(), seatEye = new THREE.Vector3(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), cab = new THREE.Euler(0, 0, 0, 'YZX'), head = new THREE.Quaternion(), player = { x: 0, y: 0, z: 0 }
  const pose = {
    kind: null, t: 0, side: -1, kicked: false,
    from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },
    to: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },
    now: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dpitch: 0, dy: 0, roll: 0 },
  }
  const clearPose = () => { pose.kind = null; pose.t = 0; pose.kicked = false }
  const captured = () => !!lock?.locked
  const view = { pitch: 0, yaw: 0, roll: 0 }
  const onDown = e => { if (e.button === 0 && !captured()) drag = { x: e.clientX, y: e.clientY } }, onUp = () => { drag = null }
  const onMove = e => {
    let dx, dy
    if (captured()) { dx = e.movementX || 0; dy = e.movementY || 0 } else if (drag && e.buttons) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY } else return
    if (outside) { chase.turn(dx * LOOK * zoom.turn, dy * LOOK * zoom.turn); return }
    unlooked = 0; me.yaw -= dx * LOOK * zoom.turn; me.pitch = clamp(me.pitch - dy * LOOK * zoom.turn, -PITCH_MAX, PITCH_MAX)
  }
  el.addEventListener('pointerdown', onDown)
  const listens = [['pointerup', onUp], ['pointermove', onMove], ['blur', onUp]]
  for (const [k, f] of listens) addEventListener(k, f)

  // (a mission's own come before the rest, but have to be looked at)
  const looked = (s, d) => d < .5 || (-Math.sin(me.yaw) * (s.x - me.x) - Math.cos(me.yaw) * (s.z - me.z)) / d > .5
  const flare = createFlare()
  const nearSpot = () => { let best = null, bd = 1e9; for (const s of site.spots) { let d = Math.hypot(me.x - s.x, me.z - s.z); if (d > s.r || Math.abs(me.y - s.y) > 1.6 || mission?.off(s)) continue; if (s.clue) { if (!looked(s, d)) continue; d -= 9 } if (d < bd) { bd = d; best = s } } return best }
  const ladder = () => me.on || me.move || me.legs.h > 1 ? null : env.ladderAt(me.x, me.z, me.y)
  function standUp() { if (mission?.busy) return mission.quit(); if (!sitting || mission?.seated) return false; sitting = null; if (saved) { Object.assign(me, saved); saved = null } say(true); return true }
  // out through the gate, unless a mission keeps it shut
  function leave() { if (mission) { me.x = Math.max(me.x, GATE_AT.x - 4.5); mission.gate(); return } exiting = true; onExit?.() }
  function sitDown(s) { clearPose(); saved = { x: me.x, y: me.y, z: me.z }; sitting = s; me.yaw = s.yaw + CONTROL_TURN; me.pitch = s.pitch; say(true) }
  function interact() {
    if (exiting || me.move || mission?.seated || pose.kind === 'kneelUp') return false
    if (mission?.busy) return mission.press()
    if (sitting) return standUp()
    if (me.on) { me.slide = true; return true }
    // (in a van or on a bicycle E is the lights and F gets out, as in the player's own car: getInOut)
    if (rides.on) { switchLights(rides.on); return true }
    const s = nearSpot(), l = ladder(), q = rideNear(s)
    if (q) { climbIn(q); return true }
    if (l && !(s && s.id !== 'exit')) { clearPose(); grab(me, l); onSound?.('rung'); say(true); return true }
    if (!s) return false
    const done = mission?.use(s)
    if (done?.sit) {
      saved = { x: done.stand?.x ?? done.sit[0], y: me.y, z: done.stand?.z ?? done.sit[2] }; sitting = { id: s.id, at: done.sit, held: true, kneel: !!done.kneel }
      clearPose()
      if (done.kneel && !reduce) {
        pose.kind = 'kneelDown'; pose.t = 0; pose.kicked = false
        Object.assign(pose.from, { x: eyes.x, y: eyes.y, z: eyes.z, yaw: me.yaw, pitch: me.pitch })
        Object.assign(pose.to, { x: done.sit[0], y: done.sit[1], z: done.sit[2], yaw: done.yaw, pitch: done.pitch })
        kneelDown(0, pose.from, pose.to, pose.now)
      } else { me.yaw = done.yaw; me.pitch = done.pitch; if (done.kneel) eyes.set(done.sit[0], done.sit[1], done.sit[2]) }
    }
    else if (done) { /* the mission's */ }
    else if (s.id === 'exit') leave()
    else if (s.sit) sitDown(s)
    else if (s.id === 'flare') {
      // (pressed again and again the roar of it is not laid upon itself, and nothing more is said)
      if (flare.k < .1) told(['', 'Så där gör man inte. Men snyggt blev det'], 6)
      flare.press(); onSound?.('tick'); if (u.time.value - blown > 2.5 || u.time.value < blown) { blown = u.time.value; onSound?.('flareUp') }
    }
    else if (SAYS[s.id]) { joke(s.id, 7); if (s.id === 'coffee') onSound?.('coffee') }
    say(true)
    return true
  }
  const told = (words, secs) => onLine?.(words, secs)
  const joke = (id, secs = 5) => { const t = SAYS[id], said = t[Math.floor(Math.random() * t.length)]; told(Array.isArray(said) ? said : ['', said], secs) }
  const switchLights = q => { q.lights = !q.lights; onSound?.('tick') }
  // the van or bicycle one can get into, if nothing else is meant (s: the spot that is near)
  const rideNear = s => s && s.id !== 'exit' || me.on ? null : rides.near(me.x, me.z, me.y)
  // F: out of a van or off a bicycle, at any speed, and into one that is near. Returns whether it did
  function getInOut() {
    if (exiting || me.move || sitting || mission?.busy || mission?.seated || pose.kind === 'kneelUp') return false
    if (rides.on) return climbOut()
    const q = rideNear(nearSpot())
    if (q) climbIn(q)
    return !!q
  }
  function climbIn(q, instant = false) {
    // (Q held since before does nothing until pressed again; a van is seen as the last car was)
    const fx = eyes.x, fy = eyes.y, fz = eyes.z, fyaw = me.yaw, fpitch = me.pitch
    const side = (fx - q.x) * Math.sin(q.h) + (fz - q.z) * Math.cos(q.h) >= 0 ? 1 : -1
    wasQ = true; outside = q.kind !== 'bike' && carView.outside; chase.reset()
    rides.enter(q); carts.ride(q); unlooked = 9; me.on = me.move = me.aboard = null; me.gx = me.gz = 0
    const targetYaw = q.h - Math.PI / 2, targetPitch = q.kind !== 'bike' ? -.05 : -.16
    Object.assign(me, { x: q.x, z: q.z, y: q.y, yaw: targetYaw, pitch: targetPitch })
    clearPose()
    if (!instant && !reduce) {
      pose.kind = q.kind !== 'bike' ? 'vanIn' : 'bikeIn'; pose.t = 0; pose.side = side; pose.kicked = false
      Object.assign(pose.from, { x: fx, y: fy, z: fz, yaw: fyaw, pitch: fpitch })
      carts.eyes(seatEye)
      Object.assign(pose.to, { x: seatEye.x, y: seatEye.y, z: seatEye.z, yaw: targetYaw, pitch: targetPitch })
      if (!outside) {
        me.yaw = fyaw; me.pitch = fpitch
        if (pose.kind === 'vanIn') vanEnter(0, pose.from, pose.to, side, pose.now)
        else { bikeMount(0, pose.from, pose.to, side, pose.now); q.lean = -side * .14 }
      }
    }
    onSound?.(q.kind !== 'bike' ? 'carDoor' : 'tick'); say(true)
  }
  // C in a van or a truck: from behind it, or from the driver's seat, both looking ahead, as in the player's own car. Whether it did
  function toggleView() {
    if (!rides.on || rides.on.kind === 'bike' || mission?.seated) return false
    clearPose()
    carView.outside = outside = !outside; chase.reset(); unlooked = 9; me.yaw = rides.on.h - Math.PI / 2; me.pitch = -.05
    return true
  }
  function climbOut() {
    const q = rides.on, wasOutside = outside, fx = eyes.x, fy = eyes.y, fz = eyes.z, p = rides.exit()
    if (!p) { joke('noexit'); say(true); return true }
    const side = (p.x - q.x) * Math.sin(q.h) + (p.z - q.z) * Math.cos(q.h) >= 0 ? 1 : -1
    const yaw = me.yaw; Object.assign(me, createClimber({ ...p, yaw, pitch: clamp(me.pitch, -.4, .4) })); me.smooth = 0; carts.ride(null); outside = false
    clearPose()
    if (!reduce && !wasOutside) {
      pose.kind = q.kind !== 'bike' ? 'vanOut' : 'bikeOut'; pose.t = 0; pose.side = side; pose.kicked = false
      Object.assign(pose.from, { x: fx, y: fy, z: fz })
      Object.assign(pose.to, { x: me.x, y: me.y + BODY.eye, z: me.z })
      // (the van gives under one by itself: oildrive.js enter, exit)
      if (pose.kind === 'vanOut') vanExit(0, pose.from, pose.to, side, pose.now)
      else bikeDismount(0, pose.from, pose.to, side, pose.now)
    }
    onSound?.(q.kind !== 'bike' ? 'carDoor' : 'step'); say(true)
    return true
  }
  function say(force = false) {
    const b = mission?.busy
    if (b) { const key = `busy|${b.prompt}`; if (!force && key === hintKey) return; hintKey = key; onState?.({ sitting: null, exit: EXIT, prompt: b.prompt, promptId: 'sida' }); return }
    // (getting up is by E, as sitting down was, and nothing says so; out of a ride is by F alone, so that is told)
    const on = rides.on || sitting, s = on ? null : nearSpot(), l = on ? null : ladder(), ride = on ? null : rideNear(s)
    const key = `${sitting?.id ?? ''}|${rides.on ? 1 : 0}|${s?.id ?? ''}${s?.n ?? ''}|${l?.end ?? ''}|${ride?.kind ?? ''}`
    if (!force && key === hintKey) return
    hintKey = key
    const climb = l && !(s && s.id !== 'exit')
    onState?.({
      sitting: sitting?.id ?? null, exit: EXIT,
      keys: rides.on ? 'F' : ride ? 'EF' : 'E', out: !!rides.on,
      prompt: rides.on ? rides.on.kind !== 'bike' ? 'Kliv ur' : 'Kliv av' : ride ? ride.kind !== 'bike' ? 'Kör' : 'Cykla' : climb ? l.end === 'foot' ? 'Klättra upp' : 'Klättra ner' : s?.label ?? null, promptId: sitting ? 'stand' : rides.on || ride ? 'ride' : climb ? 'ladder' : s?.id ?? null,
    })
  }
  const CONTROL_TURN = 0

  // at the wheel, or in the saddle
  function riding(clock, dt) {
    const q = rides.on, van = q.kind !== 'bike', k = keys.held, h0 = q.h, horn = k.has('turnL')
    unlooked += dt
    if (mission?.seated) { input.f = input.s = 0; input.run = false }
    // (somebody in the van who wants to drive as well: Bensa, story/sideworld.js)
    input.pull = van && !mission?.seated && mission?.paws?.(dt, q, input.s) || 0
    const held = q.brake, e = rides.drive(input, dt)
    // (a truck's brakes let their air out as they are let go of, when it has nearly stopped)
    if (q.kind === 'truck' && held && !q.brake && Math.abs(q.v) < 2.5) onSound?.('airBrake')
    if (e.hit) onSound?.('bump', Math.min(1, e.hit / 9))
    if (e.fell) onSound?.('bump', .7); else if (e.land > .5) onSound?.('bump', Math.min(.3, e.land * .12))
    if (e.gate) mission?.gate(q.kind)
    if (horn && !wasQ) { q.horn = .5; onSound?.(q.kind === 'truck' ? 'truckHorn' : van ? 'vanHorn' : 'bell') }
    wasQ = horn
    if (!van && Math.abs(q.v) > .8 && !input.f && (ticked += Math.abs(q.v) * dt) > .24) { ticked = 0; onSound?.('tick') }
    // (the head goes with the car; left alone, it looks ahead again)
    const dh = Math.atan2(Math.sin(q.h - h0), Math.cos(q.h - h0)), mounting = pose.kind === 'vanIn' || pose.kind === 'bikeIn'
    me.x = q.x; me.z = q.z; me.y = q.y
    // (getting in, the way up turns the head: its ends go with the car)
    if (!mounting || outside) me.yaw += dh
    const off = Math.atan2(Math.sin(me.yaw - q.h + Math.PI / 2), Math.cos(me.yaw - q.h + Math.PI / 2))
    if (!mounting && unlooked > 1.4 && q.v > 2) { const c = 1 - Math.exp(-dt * 1.6); me.yaw -= off * c; me.pitch += ((van ? -.05 : -.13) - me.pitch) * c }
    if (outside) {
      const c = chase.step(q, dt)
      if (pose.kind === 'vanIn') {
        pose.t += dt; const k = smooth(0, VAN_IN_TIME, pose.t)
        eyes.set(pose.from.x + (c.x - pose.from.x) * k, pose.from.y + (c.y - pose.from.y) * k, pose.from.z + (c.z - pose.from.z) * k)
        if (pose.t >= VAN_IN_TIME) clearPose()
      } else eyes.set(c.x, c.y, c.z)
      aim.set(c.tx, c.ty, c.tz); return
    }
    carts.eyes(eyes)
    let mountRoll = 0
    if (mounting) {
      pose.from.yaw += dh
      Object.assign(pose.to, { x: eyes.x, y: eyes.y, z: eyes.z, yaw: q.h - Math.PI / 2, pitch: van ? -.05 : -.16 })
      const prevYaw = pose.now.yaw, prevPitch = pose.now.pitch
      pose.t += dt
      const p = van ? vanEnter(pose.t, pose.from, pose.to, pose.side, pose.now) : bikeMount(pose.t, pose.from, pose.to, pose.side, pose.now)
      eyes.set(p.x, p.y, p.z)
      me.yaw += p.yaw - prevYaw; me.pitch = clamp(me.pitch + p.pitch - prevPitch, -PITCH_MAX, PITCH_MAX)
      mountRoll = p.roll
      if (pose.t >= (van ? VAN_IN_TIME : BIKE_IN_TIME)) clearPose()
    }
    const ahead = Math.cos(off), aside = Math.sin(off), calm = reduce ? .3 : 1
    if (van) {
      // (the head sways with the cab, as in the player's own car: it is the world outside that tilts. rides.js pose)
      cab.set((q.sway - q.roll) * calm, q.h, (q.pitch + q.dive) * calm); euler.set(me.pitch, me.yaw - q.h, mountRoll)
      return
    }
    euler.set(me.pitch + (q.pitch + q.up * .6) * ahead * calm, me.yaw, ((q.lean * .55 + q.tip * .75) * ahead - (q.pitch + q.up * .6) * aside * .6) * calm + mountRoll)
  }

  // ---------- a frame ----------
  // what is left out while one is under the ground, put back before the next frame has its say
  const hidden = []
  function update(clock, dt, camera, conditions = {}) {
    for (const o of hidden) o.visible = true; hidden.length = 0
    const k = keys.held
    input.f = (k.has('fwd') ? 1 : 0) - (k.has('back') ? 1 : 0); input.s = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0); input.run = !!keys.fast; input.jump = !!keys.jump; input.crouch = !!keys.crouch
    let bob = 0, extraRoll = 0
    euler.set(me.pitch, me.yaw, 0)
    const taken = !rides.on && !sitting && !!mission?.control?.(dt, input, eyes, view)
    if (taken) { /* the mission's */ }
    else if (rides.on) riding(clock, dt)
    else if (sitting) {
      if (pose.kind === 'kneelDown') {
        const prevYaw = pose.now.yaw, prevPitch = pose.now.pitch
        pose.t += dt
        const p = kneelDown(pose.t, pose.from, pose.to, pose.now)
        if (!pose.kicked && pose.t >= .74) { pose.kicked = true; onSound?.('step') }
        eyes.set(p.x, p.y, p.z)
        me.yaw += p.yaw - prevYaw; me.pitch = clamp(me.pitch + p.pitch - prevPitch, -PITCH_MAX, PITCH_MAX)
        extraRoll = p.roll
        if (pose.t >= KNEEL_DOWN_TIME) clearPose()
      } else eyes.lerp(v.set(...(sitting.at ?? [me.x, me.y + 1.3, me.z])), Math.min(1, dt * 5))
    } else if (pose.kind === 'kneelUp') {
      const prevPitch = pose.now.dpitch
      pose.t += dt
      const p = kneelUp(pose.t, pose.from, pose.to, pose.now)
      eyes.set(p.x, p.y, p.z)
      me.pitch = clamp(me.pitch + p.dpitch - prevPitch, -PITCH_MAX, PITCH_MAX)
      extraRoll = p.roll
      if (pose.t >= KNEEL_UP_TIME) clearPose()
    } else {
      const ev = stepClimber(me, input, dt, env), high = me.y > ground(me.x, me.z) + .4, oily = me.legs.up ? 0 : oilDeep(me.x, me.z, me.y)
      if (oily && (ev === 'step' || ev === 'land')) onSound?.(ev === 'land' && oily > .3 ? 'splash' : 'wade'); else if (ev === 'step') onSound?.(high ? 'grating' : me.y < UNDER ? 'step' : wooded(me.x, me.z) || inWild(me.x, me.z) ? 'grass' : 'step'); else if (ev === 'rung' || ev === 'top' || ev === 'foot') onSound?.('rung'); else if (ev === 'land') onSound?.(high ? 'grating' : 'step')
      if (ev === 'top' && !reduce) { pose.kind = 'mantle'; pose.t = 0; pose.side = me.rung & 1 ? 1 : -1; pose.kicked = false; ladderMantle(0, pose.side, pose.now) }
      // (a truck that comes up from behind nudges one aside)
      if (!me.on && !me.move && !me.legs.up && trucks.push(me.x, me.z, me.y, BODY.r, spot2, me.aboard ? UP.aboard : UP.kerb)) { env.push(spot2.x, spot2.z, me.y, spot2); const h = env.floorAt(spot2.x, spot2.z, me.y); if (h > -5 && Math.abs(h - me.y) < .7) { me.x = spot2.x; me.z = spot2.z } }
      if (me.x < GATE_AT.x - 5 && me.y > -3 && !exiting) leave()
      if (!reduce && !me.legs.up && !me.on) bob = Math.abs(Math.sin(me.stride / 1.55 * Math.PI)) * .022
      if (me.rising) me.rising = me.rising < .01 ? 0 : me.rising * Math.exp(-dt * 2.6)
      eyes.set(me.x, me.y + BODY.eye + me.lift + (me.smooth ?? 0) + bob - (me.rising ?? 0), me.z)
      if (pose.kind === 'vanOut' || pose.kind === 'bikeOut') {
        const prevPitch = pose.now.dpitch
        pose.t += dt
        pose.to.x = eyes.x; pose.to.y = eyes.y; pose.to.z = eyes.z
        const p = pose.kind === 'vanOut' ? vanExit(pose.t, pose.from, pose.to, pose.side, pose.now) : bikeDismount(pose.t, pose.from, pose.to, pose.side, pose.now)
        if (pose.kind === 'vanOut' && !pose.kicked && pose.t >= .46) { pose.kicked = true; onSound?.('step') }
        eyes.set(p.x, p.y, p.z)
        me.pitch = clamp(me.pitch + p.dpitch - prevPitch, -PITCH_MAX, PITCH_MAX)
        extraRoll = p.roll
        if (pose.t >= (pose.kind === 'vanOut' ? VAN_OUT_TIME : BIKE_OUT_TIME)) clearPose()
      } else if (pose.kind === 'mantle') {
        const prevPitch = pose.now.dpitch
        pose.t += dt
        const p = ladderMantle(pose.t, pose.side, pose.now)
        eyes.y += p.dy
        me.pitch = clamp(me.pitch + p.dpitch - prevPitch, -PITCH_MAX, PITCH_MAX)
        extraRoll = p.roll
        if (pose.t >= LADDER_TOP_TIME) clearPose()
      }
    }
    camera.position.copy(eyes)
    if (!rides.on) euler.set(me.pitch + (taken ? view.pitch : 0), me.yaw + (taken ? view.yaw : 0), (taken ? view.roll : 0) + extraRoll)
    if (outside) { camera.up.set(0, 1, 0); camera.lookAt(aim) } else { camera.quaternion.setFromEuler(euler); if (rides.on && rides.on.kind !== 'bike') camera.quaternion.premultiply(head.setFromEuler(cab)) }
    camera.near = .08; camera.far = 9000; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
    u.px.value = 2 * Math.tan(camera.fov * Math.PI / 360) / viewHeight(el)
    u.time.value = reduce ? clock * .4 : clock
    u.winter.value = conditions.winterK ?? (winter ? 1 : 0)
    const rain = conditions.weather?.rain ?? 0; u.wet.value += ((day ? .1 + Math.min(1, rain) * .9 : .7 + Math.min(1, rain) * .3) - u.wet.value) * Math.min(1, dt)
    // the flares burn unevenly, each in its own time, and higher the more somebody presses the button
    flare.step(dt)
    mission?.update(dt, clock, eyes, camera, me, rides.on, { back: k.has('back'), outside })
    // (up from one's knees, the head from where it was)
    if (sitting?.held && !mission.seated) {
      const knelt = sitting.kneel, fx = eyes.x, fy = eyes.y, fz = eyes.z
      standUp()
      clearPose()
      if (knelt && !reduce) {
        pose.kind = 'kneelUp'; pose.t = 0
        Object.assign(pose.from, { x: fx, y: fy, z: fz })
        Object.assign(pose.to, { x: me.x, y: me.y + BODY.eye, z: me.z })
        kneelUp(0, pose.from, pose.to, pose.now)
      } else if (!knelt) me.rising = me.y + BODY.eye - fy
    }
    const t = clock, calm = reduce ? .25 : 1
    for (let i = 0; i < 2; i++) u.fire[i].value = (.95 + calm * (.09 * Math.sin(t * 2.3 + i * 4) + .07 * Math.sin(t * 5.1 + i) + .05 * Math.sin(t * 11.7 + i * 2)) + (i ? .15 : 0) * Math.sin(t * .13)) * flare.force

    // the trucks
    player.x = me.x; player.y = me.y; player.z = me.z; player.r = rides.on && rides.on.kind !== 'bike' ? 1.7 : .7
    left.length = 0; for (const q of rides.list) if (q.K.H ? q.moved : q.moved && q !== rides.on) { if (q.K.H) left.push(...rowOf(q)); else left.push(q) }
    trucks.update(dt, player, left); rides.update(dt, me, standsInWay); carts.update(eyes, clock, fullDetail, outside, rigSeen * u.px.value)
    const under = !!mission?.under
    trucks.list.forEach((q, i) => {
      const r = movers[i], on = !q.out; r.g.visible = on && !under
      const c = Math.cos(q.h), s = Math.sin(q.h), ct = Math.cos(q.th), st = Math.sin(q.th)
      if (on) { place(r, q.x, q.z, q.h, q.th); tankers.detail(r, Math.hypot(q.x - eyes.x, q.z - eyes.z), fullDetail ? 0 : rigSeen * u.px.value) }
      for (const e of [0, 1]) {
        const w = e ? 1.05 : -1.05, front = (eyes.x - q.x) * c - (eyes.z - q.z) * s
        beams.set(i * 4 + e, q.x + c * 9.35 + s * w, 1.05, q.z - s * 9.35 + c * w, on && front > 6 && !q.loading && !day ? 2.1 : 0, 1.5, 1.4, 1.2)
        beams.set(i * 4 + 2 + e, q.tx - ct * 2.2 + st * w, 1.1, q.tz + st * 2.2 + ct * w, on && front < 0 && (!day || q.brake) ? 1 : 0, q.brake || q.loading ? 2.4 : .9, .05, .03)
      }
      if (day) {
        shades.set(i * 2, q.x + c * 6.6, .02, q.z - s * 6.6, q.h, on && !under ? 5.6 : 0, 2.9, 3.6)
        shades.set(i * 2 + 1, q.tx + ct * 3.4, .02, q.tz - st * 3.4, q.th, on && !under ? 12 : 0, 2.9, 3.7)
      }
      if (q.honk > 2.5 && clock - honked > 6) { honked = clock; onSound?.('truckHorn') }
    })
    beams.send()
    if (day) {
      let i = trucks.list.length * 2, n = 0
      for (const q of rides.list) {
        const van = q.kind === 'van', seen = Math.hypot(q.x - eyes.x, q.z - eyes.z) < 260 && !under
        if (!q.K.H) { shades.set(i++, q.x, q.y + .01, q.z, q.h, !seen ? 0 : van ? 5.2 : 1.7, van ? 1.9 : .16, van ? 2.2 : .85) ; continue }
        // (a truck in its place is in the picture of what stands)
        const on = seen && q.moved; if (!q.moved) n++
        behind(q, q.K.H, 7.3, 0, spot2)
        shades.set(i++, q.x + Math.cos(q.h) * 1.1, q.y + .01, q.z - Math.sin(q.h) * 1.1, q.h, on ? 5.6 : 0, 2.9, 3.6); shades.set(i++, spot2.x, q.ty + .01, spot2.z, q.th, on ? 12 : 0, 2.9, 3.7)
      }
      if (n !== untaken) sunShadows()
      shades.send()
    }
    arms.forEach((m, i) => { m.rotation.x = -trucks.bars[i] * 1.35 })

    // Offline cameras keep the complete site, including other floors, throughout their moves.
    if (!fullDetail) for (const p of pieces) { const d = p.ball.center.distanceTo(eyes) - p.ball.radius; const on = !under && (!p.near || d < p.near) && !(p.room && otherStorey(p.room)); if (p.main) p.main.visible = on; if (p.fine) p.fine.visible = on && d < fineFar; if (p.grate) p.grate.visible = on && d < 700; if (p.soft) p.soft.visible = on && d < 60 }
    socks.update(clock, eyes, reduce, under, fullDetail)
    plants.update(eyes, u.winter.value, fullDetail); if (day) cars?.update(dt, 0); else cars.update(dt, eyes, land.y)
    sky.follow(eyes, clock, conditions, under)
    // (the eye gets used to the lit rooms)
    if (renderer) renderer.toneMappingExposure = exposure0 * EXPOSURE * nightExposure(day ? 0 : 1)
    // (under the ground there may be windows (oilabyss.js): nothing up here is seen through them, nor drawn)
    if (under) for (const o of scene.children) if (o.visible && !mission.below(o)) { o.visible = false; hidden.push(o) }
    say()
  }
  // (indoors only one's own storey is drawn, and by the stairs the ones they lead to)
  function otherStorey(r) { return Math.abs(eyes.x - r.x) < r.w / 2 - .4 && Math.abs(eyes.z - r.z) < r.d / 2 - .4 && (eyes.y < r.y - .4 || eyes.y > r.y + 4.9) && !(r.stairs && Math.hypot(eyes.x - r.stairs[0], eyes.z - r.stairs[1]) < 6.5) }

  const scape = { sea: 0, forest: 0, field: 0, road: 0, dc: 0, near: 1, pan: {}, inside: 0, plant: 0, flare: 0, hiss: 0, rain: 0, thunder: 0, autumn: 0, bike: 0 }, motor = {}
  function hear(eye, { weather = null } = {}) {
    let f = 0, h = 0
    for (const a of FLARE_AT) f = Math.max(f, 1 / (1 + (Math.hypot(a.x - eye.x, a.z - eye.z, (a.y - eye.y) * .8) / 55) ** 2))
    for (const s of site.steams) { const d2 = (s.x - eye.x) ** 2 + (s.y - eye.y) ** 2 + (s.z - eye.z) ** 2; if (d2 < 400) h = Math.max(h, 1 / (1 + d2 / 14)) }
    const here = whereAt(eye.x, eye.z, eye.y - 1.6), room = indoorsAt(eye.x, eye.z, eye.y - 1.6), old = here === 'Gamla delen'
    let near = 0; for (const c of UNIT_AT) near = Math.max(near, 1 / (1 + (Math.max(0, Math.hypot(c[0] - eye.x, c[1] - eye.z) - 22) / 45) ** 2))
    scape.inside = room ? 1 : 0; scape.plant = room ? .22 : .25 + near * .75; scape.flare = (f + Math.min(1.2, flare.k * .6)) * (room ? .3 : 1) * (day ? .4 : 1); scape.hiss = room ? 0 : h
    scape.sea = room ? 0 : clamp((eye.x - 230) / 130, 0, 1); scape.forest = room ? 0 : old ? .7 : wooded(eye.x, eye.z) ? .55 : .12; scape.chant = mission?.chant ?? 0; if (burner && !room) scape.flare = Math.max(scape.flare, .45 / (1 + (Math.hypot(eye.x - burner.x, eye.z - burner.z) / 9) ** 2)); if (mission?.under) scape.plant = scape.flare = 0; scape.rain = (weather?.rain ?? 0) * (room ? .25 : 1); scape.thunder = weather?.thunder ?? 0
    // (in the cab the plant is behind glass)
    const q = rides.on, cab = !!q && q.kind !== 'bike'
    if (cab && !outside) { scape.plant *= .45; scape.flare *= .45; scape.hiss *= .3; scape.sea *= .4; scape.forest *= .3 }
    scape.bike = q && !cab ? Math.min(1, Math.abs(q.v) / 9) : 0
    return scape
  }
  // (the distillation unit's furnace roars like a small flare)
  const burner = site.chunks.has('crudeheater') ? { x: CRUDE.x + HEATER.x, z: CRUDE.z } : null
  const UNIT_AT = site.steams.length ? [...site.chunks.keys()].filter(k => /^(unit\d+|crudepumps)$/.test(k)).map(k => { const p = pieces[[...site.chunks.keys()].indexOf(k)]; return p ? [p.ball.center.x, p.ball.center.z] : [0, 0] }) : []

  // the map's own sky over the day, its clouds and all
  function daySky() {
    const copy = k => skyMaps?.[k].clone() ?? new THREE.Texture(), clouds = copy('clouds'), deck = copy('deck'), moonMap = copy('moonMap'), dome = new THREE.Group()
    const s = buildMapSky(dome, renderer, { hemi: new THREE.HemisphereLight(), sun: new THREE.DirectionalLight(), bg: scene.background, quality, clouds, deck, moonMap, air: DAY_SKY })
    const state = { eye: null, at: new THREE.Vector3(), far: 9000, weather: CLEAR, clock: 0, lit: [] }
    throws.push({ dispose() { s.disposeTextures(); clouds.dispose(); deck.dispose(); moonMap.dispose() } })
    return { dome, follow(eye, clock, { weather = CLEAR }, under) {
      const cloud = weather.cloud ?? 0
      state.eye = state.at = eye; state.weather = weather; state.clock = reduce ? 0 : clock; s.apply(DAY_T, state)
      dome.visible = !under; u.direct.value = 1 - cloud * .92; u.open.value = 1 - cloud * .3
    } }
  }

  function dispose() {
    el.removeEventListener('pointerdown', onDown)
    for (const [k, f] of listens) removeEventListener(k, f)
    mission?.dispose()
    for (const t of throws) t.dispose?.()
    emptyScene(scene)
    if (renderer) renderer.toneMappingExposure = exposure0
    scene.clear()
  }
  // (a seat's place is given in the building's frame)
  mission?.start({ scene, air, site, reduce, rides, way, sound: (...a) => onSound?.(...a) })
  for (const s of site.spots) if (s.sit) s.at = s.seat ? [s.x + s.sit[0], s.y + s.sit[1], s.z + s.sit[2]] : [s.x + (s.sit[0] - 10.7), s.y + 1.25, s.z + (s.sit[2] + 1.1)]
  say(true)
  return {
    scene, get fov() { return outside ? CHASE_FOV : mission?.bowling ? 36 : OIL_FOV }, zoomed: OIL_ZOOMED, update, hear, interact, getInOut, toggleView,
    // what stands over the view of the van seen from outside (from inside it is on the dash): { speed, gear }, or null
    get speedo() { const q = rides.on; if (!outside || !q) return null; const n = Math.round(Math.abs(q.v) * 3.6); return { speed: String(n), gear: gearOf(q) } },
    standUp, leave() {},
    setQuality(q) { fineFar = q === 'low' ? 75 : 135; rigSeen = q === 'low' ? 1 : .5 },
    setBudget(b) { fineFar = b.shadowSize < 4096 || low ? 75 : 135 },
    get sitting() { return sitting?.id ?? null },
    look(x, z, yaw = me.yaw, pitch = me.pitch, y = 0) { clearPose(); sitting = null; saved = null; if (rides.on) { rides.on.v = 0; rides.on = null; carts.ride(null); outside = false } const h = env.floorAt(x, z, y < UNDER ? y + .3 : Math.max(y + .3, inside(x, z) ? ground(x, z) : y)); Object.assign(me, createClimber({ x, z, y: Number.isFinite(h) && h > -20 ? h : y, yaw, pitch })); me.smooth = 0; eyes.set(me.x, me.y + BODY.eye, me.z) },
    // (for pictures and tests: into the nth van or on to the nth bicycle, where it stands or at a place given)
    ride(kind, n = 0, at = null) { if (sitting) return null; const q = rides.list.filter(o => o.kind === kind)[n]; if (!q) return null; if (rides.on) rides.on = null; if (at) { const home = q.home; q.home = at; rides.park(q); q.home = home } climbIn(q, true); return q },
    gaze(turn, pitch) { if (outside) { chase.turn(-turn, -pitch); return } me.yaw += turn; me.pitch += pitch },
    get rides() { return rides }, site, way,
    // the engine of the van or truck one sits in (audio/vansound.js), or null
    get motor() { const q = rides.on; return q && q.kind !== 'bike' ? motorOf(q, outside, motor) : null },
    sit(id) { if (nearSpot()?.id === id) interact() },
    // where the player is and what they have changed there, as JSON; and back to it in a place just built (story/resume.js)
    // (at the wheel, in a seat or on a ladder; on one's knees one stands up; mid-mantle lands on the deck)
    keep: () => ({ x: me.move ? me.move.to[0] : me.x, y: me.move ? me.move.to[1] : me.y, z: me.move ? me.move.to[2] : me.z, yaw: me.yaw, pitch: me.pitch, sitting: sitting?.id ?? null, ladder: me.on ? [me.on.x, me.on.y0, me.on.z] : null, rides: rides.keep(), ride: rides.on ? { id: rides.on.id, lights: rides.on.lights, outside } : null }),
    back(k) {
      clearPose()
      rides.back(k.rides)
      // (what is under the control building is there only while the mission has it open)
      if (k.y < UNDER && !mission?.cult?.open) return
      const q = k.ride && rides.list[k.ride.id]
      if (q) { climbIn(q, true); q.lights = k.ride.lights; outside = !!k.ride.outside; me.yaw = k.yaw; me.pitch = k.pitch; return }
      this.look(k.x, k.z, k.yaw, k.pitch, k.y)
      const l = k.ladder && env.cellAt(k.x, k.z)?.ladders.find(l => l.x === k.ladder[0] && l.y0 === k.ladder[1] && l.z === k.ladder[2])
      if (l) { me.on = l; me.y = Math.min(l.y1, Math.max(l.y0, k.y)) }
      const s = k.sitting && site.spots.filter(s => s.sit && s.id === k.sitting).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]
      if (s) { sitDown(s); me.yaw = k.yaw; me.pitch = k.pitch }
      say(true)
    },
    state: () => ({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, sitting: sitting?.id ?? null, climbing: !!(me.on || me.move), air: me.legs.up || !!mission?.busy, room: whereAt(me.x, me.z, me.y), houses: vista.houses ?? 0, trees: vista.trees ?? 0, trucks: trucks.list.filter(t => !t.out).length, ride: rides.on?.kind ?? null }),
    dispose,
  }
}
