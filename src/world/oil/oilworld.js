// Sköldvik's refinery from the inside: a first-person place (fpplaces.js), built when the player walks in through the main
// gate and disposed of on the way out, while the map is unloaded. Always night. The plan is oilplan.js, how one walks and
// climbs there oilwalk.js, its light oillight.js, its trucks oiltrucks.js; what is drawn is assets/oil/. 1 unit = 1 metre.
import * as THREE from 'three/webgpu'
import { createAir } from '../../assets/oil/air.js'
import { bakeModel, bufGeometry, softGeometry } from '../../assets/oil/geometry.js'
import { buildSky } from '../../assets/oil/sky.js'
import { buildGround, buildVista, createLand } from '../../assets/oil/land.js'
import { buildCars, buildFires, buildGlows, buildHalos, buildPoints, buildSteam } from '../../assets/oil/glows.js'
import { buildPlants } from '../../assets/oil/plants.js'
import { buildGlass, buildScreens, buildSigns } from '../../assets/oil/panels.js'
import { buildFans, lowTruck } from '../../assets/oil/things.js'
import { workerParts, WORKER_H } from '../../assets/people/worker.js'
import { lastbil } from '../../assets/vehicles/tanker.js'
import { merge } from '../kit.js'
import { BARS, BOX, CONTROL, FLARE_AT, GATE_AT, HARBOUR, HOUSES, LOTS, PARK, R, ROAD_RECTS, S, SEA, SHIP_AT, SPAWN, X, Z, buildSteps, ground, houseRect, inWild, indoorsAt, inside, lift, whereAt, wooded } from './oilplan.js'
import { PIT, UNDER, cultGround } from './oilcult.js'
import { lightSteps } from './oillight.js'
import { BODY, createClimber, createEnv, grab, stepClimber } from './oilwalk.js'
import { PARKED, TRUCK, createTrucks } from './oiltrucks.js'
import { createRides } from './oildrive.js'
import { buildRides } from '../../assets/oil/rides.js'
import { BUILDINGS, TANKS, TERMINAL, UNITS } from '../refineryplan.js'
import { walkMatrices } from '../scenewalk.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const LOOK = .0024, PITCH_MAX = 1.5
export const OIL_FOV = 68
const EXIT = '← Gå ut till Sköldvik', EXPOSURE = 1.12
const SCALE = 1.35 // (a tanker of the map's in metres)
// what the volume of lamplight covers: the site, the trestle, the jetty and the ship
const LIT = { x0: -290, x1: 482, y0: -13, y1: 98, z0: -462, z1: 462 }
const SAYS = {
  coffee: ['<b>Automatkaffe</b> · Kokt klockan tre, någon gång i veckan', '<b>Automatkaffe</b> · Smakar svagt av nafta', '<b>Automatkaffe</b> · Oktantal 95'],
  model: ['<b>Modellen</b> · Hela raffinaderiet i skala 1:130. Någon har ställt en älg vid cisternparken'],
  ship: ['<b>Eagle S</b> · 229 meter råoljetanker. Landgången är uppdragen och ankaret saknas', '<b>Eagle S</b> · Ingen ombord vill tala om sjökablar'],
  tower: ['<b>Näste 1</b> · Det första destillationstornet, 1965. Skala 1:20. Läcker i samma skala'],
  water: ['<b>Vattenautomaten</b> · Kallt, klart och bara lite skimrande'],
  drawings: ['<b>Rörritningen</b> · Rör 4711 går från sig själv till sig självt. Ingen vågar stänga ventilen', '<b>Rörritningen</b> · Reviderad 43 gånger. Senast med kulspetspenna'],
  server: ['<b>Servrarna</b> · De hummar i B-dur. En av dem bryter googol', '<b>Servrarna</b> · På en lapp: ”Stäng INTE av. Vet inte vad den gör. /Kaj, 2009”'],
  meeting: ['<b>Dagordning</b> · 1. Mötets öppnande. 2. Nästa möte. 3. Mötets avslutande', '<b>Dagordning</b> · 1. Hållbarhet. 2. Bensinpriset. 3. Punkt 1 stryks'],
  menu: ['<b>Dagens lunch</b> · Raffinerad ärtsoppa, oktan 95. Pannkaka till efterrätt', '<b>Dagens lunch</b> · Krackade nötter på en bädd av tung eldningsolja (vegetarisk)'],
  kitchen: ['<b>Soppan</b> · Behöver salt. Och mindre fotogen'],
  coldroom: ['<b>Kylrummet</b> · Fyrahundra liter ärtsoppa och en förvånad gädda'],
  piano: ['<b>Pianot</b> · Ostämt sedan oljekrisen', '<b>Pianot</b> · Någon har lagt en skiftnyckel i det. Det låter bättre så'],
  aulacoffee: ['<b>Kardemummabulle</b> · Från förra årsstämman. Knaprig'],
  lecture: ['<b>Talarstolen</b> · ”Kära aktieägare, oljan tar aldrig slut. Tack.” Ingen applåderar', '<b>Talarstolen</b> · Mikrofonen är på. Det har den varit hela tiden'],
  flask: ['<b>Provet</b> · Toner av tjära, våt björk och E18', '<b>Provet</b> · Årgång 1987, med lång eftersmak'],
  pilot: ['<b>Försöksanläggningen</b> · Gör en liter diesel om dagen av två liter diesel'],
  algae: ['<b>Algerna</b> · De vinkar inte tillbaka. Än', '<b>Algerna</b> · Framtidens bränsle, sedan 1974'],
  pumphouse: ['<b>Pumpen</b> · Tyst sedan 1987. Något bor i den nu', '<b>Pumpen</b> · Den droppar fortfarande. Ingen vet vad'],
  fallen: ['<b>Kolonn 7</b> · Föll en novembernatt. Skogen hörde det, men sa inget', '<b>Kolonn 7</b> · Man kan gå rakt igenom. Luktar bensin och kantarell'],
  wagons: ['<b>Vagnen</b> · ”Töms senast 14.3.1989”'],
  campfire: ['<b>Kokkaffe</b> · Smakar rök, tall och en aning diesel', '<b>Kokkaffe</b> · Bättre än automatens. Säg det inte till någon'],
  noexit: ['<b>Tjänstebilen</b> · Dörren går inte upp här. Kör en bit till', '<b>Trångt</b> · Här kommer man varken ur eller av'],
  still: ['<b>Stanna först</b> · Skyddsombudet tittar'],
  gate: ['<b>Porten</b> · Nästes bilar och cyklar stannar innanför', '<b>Porten</b> · ”Fordon lämnar ej området. Olja gör.”'],
  lathe: ['<b>Svarven</b> · Står aldrig still. Ingen minns vad den svarvar'],
  lift: ['<b>Tjänstebil 7</b> · Droppar olja. Den ska göra det, säger Kalle', '<b>Tjänstebil 7</b> · Fjärde hjulet är på semester'],
  fireengine: ['<b>Brandbilen</b> · 9 000 liter vatten, 1 000 liter skum, noll övningar i år'],
  firepole: ['<b>Stången</b> · Leder upp till en våning som aldrig byggdes'],
  forklift: ['<b>Trucken</b> · Tut', '<b>Trucken</b> · Tut tut'],
  store: ['<b>Nummerlapp 4712</b> · Nu betjänas: 12', '<b>Nummerlapp 4713</b> · Lagerchefen har gått på rast. 1994'],
  forge: ['<b>Klang</b> · Det hörs ända till Emsalö'],
  switchgear: ['<b>Skåpen</b> · De brummar ”Finlandia”, lite falskt'],
  norr: ['<b>Kontroll norr</b> · Allt grönt. Någon har målat lamporna'],
  syd: ['<b>Kontroll syd</b> · Allt lugnt. Misstänkt lugnt'],
  guard: ['<b>Vakten</b> · ”Jag har inte sett dig. Skriv här att jag inte har sett dig”'],
  quayhut: ['<b>Skeppsloggen</b> · Eagle S: ”Ankare: 1. Ankare: 0. Ankare: vet ej”'],
  microscope: ['<b>Mikroskopet</b> · Något där nere tittar tillbaka'],
}

// mission: what a mission of the story's has going on here (story/nasteworld.js), or null: dress(site) lays out its things
// before they are made into meshes; start({ scene, air, site }); off(spot): not to be used now; use(spot): true if it was
// the mission's, or { sit, yaw, pitch } to sit down; leaving(): may one go out through the gate; push: its people's room;
// spawn: where one starts (null: inside the gate); racks: bicycle racks of its own; breath(i, dt): how high flare i burns; update(dt, clock, eyes, camera, me); control(dt, input, eyes, view): true while it has the player's hands (it sets eyes and me; view: a little turn on top), and then busy { prompt, hint }, press() (E), quit(); under: is one below
// ground, where nothing of the refinery is seen; chant: how loud they sing there; dispose()
export async function buildOilWorld({ el, keys, lock = null, renderer = null, quality = 'high', reduce = false, winter = false, progress = () => {}, surroundings = null, mission = null, onExit, onState, onSound }) {
  const breathe = () => new Promise(r => typeof requestAnimationFrame === 'undefined' ? r() : setTimeout(r))
  // a generator run a slice at a time
  const run = async (it, slice = 40) => { let t = performance.now(), s = it.next(); while (!s.done) { if (performance.now() - t > slice) { await breathe(); t = performance.now() } s = it.next() } return s.value }
  const low = quality === 'low', scene = new THREE.Scene(), throws = []
  scene.background = new THREE.Color(0x05080f)
  progress('Svetsar ihop rören…'); await breathe()
  const { site, harbour, ship } = await run(buildSteps({ story: !!mission }))
  mission?.dress(site)
  // the jetty and the ship have frames of their own
  const quay = new THREE.Group(); quay.position.set(HARBOUR.x, 0, HARBOUR.z); quay.rotation.y = HARBOUR.a
  const eagle = new THREE.Group(); eagle.position.set(SHIP_AT.x, SEA, SHIP_AT.z); eagle.rotation.y = SHIP_AT.turn; quay.add(eagle); scene.add(quay)
  scene.updateMatrixWorld(true)
  const v = new THREE.Vector3(), out = (list, o, turn) => list.map(q => { if (Array.isArray(q)) return q.map(c => v.set(...c).applyMatrix4(o.matrixWorld).toArray()); v.set(q.x, q.y, q.z).applyMatrix4(o.matrixWorld); return { ...q, x: v.x, y: v.y, z: v.z, ...(q.a === undefined ? {} : { a: q.a + turn }) } })
  const both = k => [...site[k], ...out(harbour[k], quay, HARBOUR.a), ...out(ship[k], eagle, HARBOUR.a + SHIP_AT.turn)]
  const lamps = both('lamps')

  progress('Tänder tvåtusen lampor…'); await breathe()
  const light = await run(lightSteps(lamps.map(l => l.kind === 'red' ? { ...l, k: l.k * .5 } : l), LIT, low ? [5.5, 4.5] : [3.5, 3]))
  await breathe()
  const air = createAir({ light, flares: FLARE_AT, low }), { u } = air
  throws.push(air)
  const sky = buildSky(air); scene.add(sky.dome)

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
  const plants = buildPlants(air, site.plants, { low }); scene.add(plants.group); throws.push(plants)
  scene.add(buildGlows(air, lamps, vista.lights), buildSteam(air, both('steams'), { low }), buildFires(air, site.flames, FLARE_AT), buildHalos(air, FLARE_AT))
  const cars = buildCars(air, vista.streets, { low }); scene.add(cars.mesh)
  const signs = buildSigns(air, both('signs')), screens = buildScreens(air, both('screens')); scene.add(signs.mesh, screens.mesh, buildGlass(air, both('panes'))); throws.push(signs, screens)
  scene.add(buildFans(air, both('fans')))

  progress('Väcker nattskiftet…'); await breathe()
  { // the night shift, in one mesh
    const parts = (mission ? [] : both('people')).flatMap((p, i) => workerParts(i, p.pose).map(g => g.scale(1.8 / WORKER_H, 1.8 / WORKER_H, 1.8 / WORKER_H).rotateY(p.a).translate(p.x, p.y, p.z)))
    if (parts.length) { const crew = new THREE.Mesh(bakeModel(new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true })), { gloss: .15 }), air.solid); crew.matrixAutoUpdate = false; scene.add(crew) }
  }
  // Näste's tankers: the map's own model, a plain one from afar
  const model = lastbil(0), tail = model.userData.trailer, cabGeo = bakeModel(model, { skip: o => o === tail }), tankGeo = bakeModel(tail), plain = lowTruck()
  const rig = () => { const g = new THREE.Group(), cab = new THREE.Mesh(cabGeo, air.solid), tank = new THREE.Mesh(tankGeo, air.solid), cab1 = new THREE.Mesh(plain.cab, air.solid), tank1 = new THREE.Mesh(plain.tank, air.solid), a = new THREE.Group(), b = new THREE.Group(); a.add(cab, cab1); b.add(tank, tank1); a.scale.setScalar(SCALE); b.scale.setScalar(SCALE); g.add(a, b); scene.add(g); return { g, a, b, near: [cab, tank], far: [cab1, tank1] } }
  const place = (r, x, z, h, th) => { r.a.position.set(x, 0, z); r.a.rotation.y = h; r.b.position.set(x + Math.cos(h) * TRUCK.kingpin, 0, z - Math.sin(h) * TRUCK.kingpin); r.b.rotation.y = th }
  // (Hamnvägen as the map has it, up to the gate)
  const streetIn = () => {
    const r = surroundings?.roads.find(q => q.name === 'Hamnvägen'); if (!r) return undefined
    let L = r.line.map(([x, z]) => [X(x), Z(z)]); if (Math.hypot(L[0][0] - GATE_AT.x, L[0][1] - GATE_AT.z) < Math.hypot(L.at(-1)[0] - GATE_AT.x, L.at(-1)[1] - GATE_AT.z)) L = L.reverse()
    const o = []; let left = 190; for (let i = L.length - 1; i > 0 && left > 0; i--) { if (!o.length || Math.hypot(L[i][0] - o[0][0], L[i][1] - o[0][1]) > 24) { if (o.length) left -= Math.hypot(L[i][0] - o[0][0], L[i][1] - o[0][1]); o.unshift(L[i]) } }
    const near = o.filter(p => p[0] < GATE_AT.x - 18); return near.length > 2 ? [...near, [GATE_AT.x - 12, GATE_AT.z]] : undefined
  }
  const trucks = createTrucks({ road: streetIn(), count: low ? 4 : 6 }), movers = trucks.list.map(rig)
  const parked = PARKED.map(i => { const r = rig(), l = LOTS[i]; place(r, l.x, (l.z0 + l.z1) / 2, -Math.PI / 2, -Math.PI / 2); return r })
  const beams = buildPoints(air, trucks.list.length * 4); scene.add(beams.mesh)
  const arms = BARS.map(b => { const m = new THREE.Mesh(plain.arm, air.solid); m.position.set(b.x, 1, b.z + b.side * 5.2); m.rotation.order = 'YXZ'; m.rotation.y = b.side > 0 ? Math.PI : 0; scene.add(m); return m })

  // Näste's own vans and bicycles, there to be taken (oildrive.js)
  progress('Tankar tjänstebilarna…'); await breathe()
  const env = createEnv(site, mission ? cultGround : ground), input = { f: 0, s: 0, run: false, jump: false, crouch: false }, spot2 = { x: 0, z: 0 }
  // (nobody walks through a truck)
  const pushes = env.push
  env.push = (x, z, y, o, r = BODY.r) => { pushes(x, z, y, o, r); if (mission?.push(o.x, o.z, y, r, spot2)) pushes(spot2.x, spot2.z, y, o, r); if (trucks.push(o.x, o.z, y, r, spot2)) pushes(spot2.x, spot2.z, y, o, r); if (rides.push(o.x, o.z, y, r, spot3, rides.on)) pushes(spot3.x, spot3.z, y, o, r); return o }
  const spot3 = { x: 0, z: 0 }, rides = createRides({ env, indoors: indoorsAt, racks: mission?.racks, movers: [trucks, ...(mission ? [{ push: (x, z, y, r, o) => { const p = mission.push(x, z, y, r, o); o.x = p ? p.x : x; o.z = p ? p.z : z; return !!p } }] : [])] })
  const rect = b => R([b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2]), carts = buildRides(air, rides.list, {
    box: BOX, roads: ROAD_RECTS, blocks: [PARK, R(TERMINAL.rect), ...UNITS.map(rect)], houses: [...Object.values(HOUSES).map(h => houseRect(h)), ...BUILDINGS.filter((_, i) => !Object.values(HOUSES).some(h => h.i === i)).map(rect)], tanks: TANKS.map(t => [X(t.x), Z(t.z), t.r * S]),
    names: [['Kontroll', CONTROL.x, CONTROL.z], ['Kontor', HOUSES.office.x, HOUSES.office.z], ['Matsal', HOUSES.canteen.x, HOUSES.canteen.z], ['Aula', HOUSES.hall.x, HOUSES.hall.z], ['Labb', HOUSES.lab.x, HOUSES.lab.z], ['Parkering', (PARK[0] + PARK[2]) / 2, (PARK[1] + PARK[3]) / 2], ['Lastning', X(833), Z(1590)], ['Porten', GATE_AT.x + 16, GATE_AT.z], ['Kajen', 262, -28]],
    where: q => whereAt(q.x, q.z, q.y),
  }, { low })
  scene.add(carts.group); throws.push(carts)

  // ---------- the visitor ----------
  const me = createClimber(mission?.spawn ?? SPAWN), exposure0 = renderer?.toneMappingExposure ?? 1
  let sitting = null, saved = null, exiting = false, hintKey = '', drag = null, surge = 0, told = null, toldFor = 0, honked = 0, fineFar = low ? 75 : 135, rigFar = low ? 28 : 55, eased = 0, unlooked = 9, rode = 0, wasF = false, wasQ = false, ticked = 0
  const left = [], standsInWay = q => q.y < 3 && trucks.waits(q.x, q.z)
  const eyes = new THREE.Vector3(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), player = { x: 0, y: 0, z: 0 }
  const captured = () => !!lock?.locked
  const view = { pitch: 0, yaw: 0, roll: 0 }
  let zoom = 1 // (the camera drawn in: the view turns as much slower)
  const onDown = e => { if (e.button === 0 && !captured()) drag = { x: e.clientX, y: e.clientY } }, onUp = () => { drag = null }
  const onMove = e => {
    let dx, dy
    if (captured()) { dx = e.movementX || 0; dy = e.movementY || 0 } else if (drag && e.buttons) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY } else return
    unlooked = 0; me.yaw -= dx * LOOK * zoom; me.pitch = clamp(me.pitch - dy * LOOK * zoom, -PITCH_MAX, PITCH_MAX)
  }
  el.addEventListener('pointerdown', onDown)
  const listens = [['pointerup', onUp], ['pointermove', onMove], ['blur', onUp]]
  for (const [k, f] of listens) addEventListener(k, f)

  // (a mission's own come before the rest, but have to be looked at)
  const looked = (s, d) => d < .5 || (-Math.sin(me.yaw) * (s.x - me.x) - Math.cos(me.yaw) * (s.z - me.z)) / d > .5
  const nearSpot = () => { let best = null, bd = 1e9; for (const s of site.spots) { let d = Math.hypot(me.x - s.x, me.z - s.z); if (d > s.r || Math.abs(me.y - s.y) > 1.6 || mission?.off(s)) continue; if (s.clue) { if (!looked(s, d)) continue; d -= 9 } if (d < bd) { bd = d; best = s } } return best }
  const ladder = () => me.on || me.move ? null : env.ladderAt(me.x, me.z, me.y)
  function standUp() { if (mission?.busy) return mission.quit(); if (!sitting || mission?.seated) return false; sitting = null; if (saved) { Object.assign(me, saved); saved = null } say(true); return true }
  // out through the gate, unless a mission keeps it shut
  function leave() { if (mission && !mission.leaving()) { me.x = Math.max(me.x, GATE_AT.x - 4.5); told = '<b>Porten</b> · Låst för natten. Hålet i staketet är kvar'; toldFor = 5; return } exiting = true; onExit?.() }
  function interact() {
    if (exiting || me.move || mission?.seated) return false
    if (mission?.busy) return mission.press()
    if (sitting) return standUp()
    if (me.on) { me.slide = true; return true }
    if (rides.on) return climbOut()
    const s = nearSpot(), l = ladder(), q = s && s.id !== 'exit' || me.on ? null : rides.near(me.x, me.z, me.y)
    if (q) { climbIn(q); return true }
    if (l && !(s && s.id !== 'exit')) { grab(me, l); onSound?.('rung'); say(true); return true }
    if (!s) return false
    const done = mission?.use(s)
    if (done?.sit) { saved = { x: me.x, y: me.y, z: me.z }; sitting = { id: s.id, at: done.sit, seat: 'Din plats' }; me.yaw = done.yaw; me.pitch = done.pitch }
    else if (done) { /* the mission's */ }
    else if (s.id === 'exit') leave()
    else if (s.sit) { saved = { x: me.x, y: me.y, z: me.z }; sitting = s; me.yaw = s.yaw + CONTROL_TURN; me.pitch = s.pitch; say(true) }
    else if (s.id === 'flare') { surge = 9; onSound?.('flareUp'); told = '<b>Facklorna</b> · Så där gör man inte. Men snyggt blev det'; toldFor = 6 }
    else { const t = SAYS[s.id]; if (t) { told = t[Math.floor(Math.random() * t.length)]; toldFor = 7; if (s.id === 'coffee') onSound?.('coffee') } }
    say(true)
    return true
  }
  const joke = (id, secs = 5) => { const t = SAYS[id]; told = t[Math.floor(Math.random() * t.length)]; toldFor = secs }
  function climbIn(q) {
    rides.enter(q); carts.ride(q); rode = 0; unlooked = 9; me.on = me.move = null; Object.assign(me, { x: q.x, z: q.z, y: q.y, yaw: q.h - Math.PI / 2, pitch: q.kind === 'van' ? -.05 : -.16 })
    onSound?.(q.kind === 'van' ? 'carDoor' : 'tick'); say(true)
  }
  function climbOut() {
    const q = rides.on
    if (Math.abs(q.v) > 2.5) { joke('still', 3); say(true); return true }
    const p = rides.exit()
    if (!p) { joke('noexit'); say(true); return true }
    const yaw = me.yaw; Object.assign(me, createClimber({ ...p, yaw, pitch: clamp(me.pitch, -.4, .4) })); me.smooth = 0; carts.ride(null)
    onSound?.(q.kind === 'van' ? 'carDoor' : 'step'); say(true)
    return true
  }
  function say(force = false) {
    const b = mission?.busy
    if (b) { const key = `busy|${b.prompt}|${b.hint}`; if (!force && key === hintKey) return; hintKey = key; onState?.({ sitting: null, exit: EXIT, prompt: b.prompt, promptId: 'sida', hint: b.hint }); return }
    const on = rides.on
    if (on) {
      const van = on.kind === 'van', here = whereAt(on.x, on.z, on.y), first = rode < 9, key = `ride|${van}|${first}|${here}|${told ?? ''}`
      if (!force && key === hintKey) return
      hintKey = key
      onState?.({ sitting: null, exit: EXIT, prompt: van ? 'Kliv ur' : 'Kliv av', promptId: 'ride', hint: told ?? (first ? van ? '<b>Nästes tjänstebil</b> · WASD: kör · Mellanslag: handbroms · F: ljus · Q: tuta · E: kliv ur' : '<b>Nästecykeln</b> · W: trampa · Shift: fortare · S: bromsa · F: ljus · Q: pling · E: kliv av' : `<b>${here}</b> · E: ${van ? 'kliv ur' : 'kliv av'}`) })
      return
    }
    const s = sitting ? null : nearSpot(), l = ladder(), ride = sitting || s && s.id !== 'exit' || me.on ? null : rides.near(me.x, me.z, me.y), here = whereAt(me.x, me.z, me.y), up = me.y - lift(me.x, me.z), high = up > 9 ? Math.round(up) : 0
    const key = `${sitting?.id ?? ''}|${s?.id ?? ''}${s?.n ?? ''}|${l?.end ?? ''}|${me.on ? 1 : 0}|${ride?.kind ?? ''}|${here}|${high}|${told ?? ''}`
    if (!force && key === hintKey) return
    hintKey = key
    const climb = l && !(s && s.id !== 'exit')
    onState?.({
      sitting: sitting?.id ?? null, exit: EXIT,
      prompt: mission?.seated ? null : sitting ? 'Res dig' : ride ? ride.kind === 'van' ? 'Kör tjänstebilen' : 'Ta cykeln' : climb ? l.end === 'foot' ? 'Klättra upp' : 'Klättra ner' : s?.label ?? null, promptId: sitting ? 'stand' : ride ? 'ride' : climb ? 'ladder' : s?.id ?? null,
      hint: mission?.seated ? null : told ?? (sitting ? `<b>${sitting.seat ?? 'Skiftledarens plats'}</b> · Musen: se dig omkring · E: res dig` : me.on ? '<b>Stegen</b> · W: upp · S: ner · Shift: fortare · Mellanslag: glid ner' : `<b>${here}</b>${high ? ` · ${high} meter upp` : ''}`),
    })
  }
  const CONTROL_TURN = 0

  // at the wheel, or in the saddle
  function riding(clock, dt) {
    const q = rides.on, van = q.kind === 'van', k = keys.held, h0 = q.h, f = k.has('down'), horn = k.has('turnL')
    rode += dt; unlooked += dt
    if (mission?.seated) input.f = input.s = 0
    const e = rides.drive(input, dt)
    if (e.hit) onSound?.('bump', Math.min(1, e.hit / 9))
    if (e.gate && told === null) joke('gate')
    if (f && !wasF) { q.lights = !q.lights; onSound?.('tick') }
    if (horn && !wasQ) { q.horn = .5; onSound?.(van ? 'vanHorn' : 'bell') }
    wasF = f; wasQ = horn
    if (!van && Math.abs(q.v) > .8 && !input.f && (ticked += Math.abs(q.v) * dt) > .24) { ticked = 0; onSound?.('tick') }
    // (the head goes with the car; left alone, it looks ahead again)
    me.x = q.x; me.z = q.z; me.y = q.y; me.yaw += Math.atan2(Math.sin(q.h - h0), Math.cos(q.h - h0))
    const off = Math.atan2(Math.sin(me.yaw - q.h + Math.PI / 2), Math.cos(me.yaw - q.h + Math.PI / 2))
    if (unlooked > 1.4 && q.v > 2) { const c = 1 - Math.exp(-dt * 1.6); me.yaw -= off * c; me.pitch += ((van ? -.05 : -.13) - me.pitch) * c }
    carts.eyes(eyes)
    const ahead = Math.cos(off), aside = Math.sin(off), calm = reduce ? .3 : 1
    euler.set(me.pitch + ((van ? q.pitch + q.dive * .7 : q.pitch) * ahead + (van ? -q.roll : 0) * aside) * calm, me.yaw, ((van ? -q.roll * ahead : q.lean * .55 * ahead) - q.pitch * aside * .6) * calm)
  }

  // ---------- a frame ----------
  function update(clock, dt, camera, conditions = {}) {
    const k = keys.held
    input.f = (k.has('fwd') ? 1 : 0) - (k.has('back') ? 1 : 0); input.s = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0); input.run = !!keys.fast; input.jump = !!keys.jump; input.crouch = !!keys.crouch
    let bob = 0
    euler.set(me.pitch, me.yaw, 0)
    const taken = !rides.on && !sitting && !!mission?.control?.(dt, input, eyes, view)
    if (taken) { /* the mission's */ }
    else if (rides.on) riding(clock, dt)
    else if (sitting) eyes.lerp(v.set(...(sitting.at ?? [me.x, me.y + 1.3, me.z])), Math.min(1, dt * 5))
    else {
      const ev = stepClimber(me, input, dt, env), high = me.y > ground(me.x, me.z) + .4
      if (ev === 'step') onSound?.(high ? 'grating' : me.y < UNDER ? 'step' : wooded(me.x, me.z) || inWild(me.x, me.z) ? 'grass' : 'step'); else if (ev === 'rung' || ev === 'top' || ev === 'foot') onSound?.('rung'); else if (ev === 'land') onSound?.(high ? 'grating' : 'step')
      // (a truck that comes up from behind nudges one aside)
      if (!me.on && !me.move && trucks.push(me.x, me.z, me.y, BODY.r, spot2)) { env.push(spot2.x, spot2.z, me.y, spot2); const h = env.floorAt(spot2.x, spot2.z, me.y); if (h > -5 && Math.abs(h - me.y) < .7) { me.x = spot2.x; me.z = spot2.z } }
      if (me.x < GATE_AT.x - 5 && me.y > -3 && !exiting) leave()
      if (!reduce && !me.legs.up && !me.on) bob = Math.abs(Math.sin(me.stride / 1.55 * Math.PI)) * .022
      eyes.set(me.x, me.y + BODY.eye + me.lift + (me.smooth ?? 0) + bob, me.z)
    }
    camera.position.copy(eyes)
    if (!rides.on) euler.set(me.pitch + (taken ? view.pitch : 0), me.yaw + (taken ? view.yaw : 0), taken ? view.roll : 0)
    camera.quaternion.setFromEuler(euler)
    zoom = camera.fov / OIL_FOV
    camera.near = .08; camera.far = 9000; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
    u.px.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(200, el.clientHeight || 800)
    u.time.value = reduce ? clock * .4 : clock
    u.winter.value = conditions.winterK ?? (winter ? 1 : 0)
    const rain = conditions.weather?.rain ?? 0; u.wet.value += (.7 + Math.min(1, rain) * .3 - u.wet.value) * Math.min(1, dt)
    // the flares burn unevenly, each in its own time, and higher when somebody has pressed the button
    surge = Math.max(0, surge - dt); eased += ((surge > 0 ? 1 : 0) - eased) * Math.min(1, dt * (surge > 0 ? 2.5 : .8))
    mission?.update(dt, clock, eyes, camera, me, rides.on, { back: k.has('back') })
    const t = clock, calm = reduce ? .25 : 1
    for (let i = 0; i < 2; i++) u.fire[i].value = (.95 + calm * (.09 * Math.sin(t * 2.3 + i * 4) + .07 * Math.sin(t * 5.1 + i) + .05 * Math.sin(t * 11.7 + i * 2)) + (i ? .15 : 0) * Math.sin(t * .13)) * (1 + eased * 1.5) * (mission ? mission.breath(i, dt) : 1)
    if (toldFor > 0 && (toldFor -= dt) <= 0) told = null

    // the trucks
    player.x = me.x; player.y = me.y; player.z = me.z; player.r = rides.on?.kind === 'van' ? 1.7 : .7
    left.length = 0; for (const q of rides.list) if (q.moved && q !== rides.on) left.push(q)
    trucks.update(dt, player, left); rides.update(dt, me, standsInWay); carts.update(eyes, clock)
    trucks.list.forEach((q, i) => {
      const r = movers[i], on = !q.out; r.g.visible = on
      const c = Math.cos(q.h), s = Math.sin(q.h), ct = Math.cos(q.th), st = Math.sin(q.th)
      if (on) { place(r, q.x, q.z, q.h, q.th); lod(r, q.x, q.z) }
      for (const e of [0, 1]) {
        const w = e ? 1.05 : -1.05, front = (eyes.x - q.x) * c - (eyes.z - q.z) * s
        beams.set(i * 4 + e, q.x + c * 9.35 + s * w, 1.05, q.z - s * 9.35 + c * w, on && front > 6 && !q.loading ? 2.1 : 0, 1.5, 1.4, 1.2)
        beams.set(i * 4 + 2 + e, q.tx - ct * 2.2 + st * w, 1.1, q.tz + st * 2.2 + ct * w, on && front < 0 ? 1 : 0, q.brake || q.loading ? 2.4 : .9, .05, .03)
      }
      if (q.honk > 2.5 && clock - honked > 6) { honked = clock; onSound?.('truckHorn') }
    })
    beams.send()
    parked.forEach((r, i) => lod(r, LOTS[PARKED[i]].x, LOTS[PARKED[i]].z0 + 12))
    arms.forEach((m, i) => { m.rotation.x = -trucks.bars[i] * 1.35 })

    const under = !!mission?.under
    for (const p of pieces) { const d = p.ball.center.distanceTo(eyes) - p.ball.radius; const on = !under && (!p.near || d < p.near) && !(p.room && otherStorey(p.room)); if (p.main) p.main.visible = on; if (p.fine) p.fine.visible = on && d < fineFar; if (p.grate) p.grate.visible = on && d < 700; if (p.soft) p.soft.visible = on && d < 60 }
    plants.update(eyes, u.winter.value); cars.update(dt, eyes, land.y); sky.follow(eyes)
    // (the eye gets used to the lit rooms)
    if (renderer) renderer.toneMappingExposure = exposure0 * EXPOSURE
    walkMatrices(scene)
    say()
  }
  // (indoors only one's own storey is drawn, and by the stairs the ones they lead to)
  function otherStorey(r) { return Math.abs(eyes.x - r.x) < r.w / 2 - .4 && Math.abs(eyes.z - r.z) < r.d / 2 - .4 && (eyes.y < r.y - .4 || eyes.y > r.y + 4.9) && !(r.stairs && Math.hypot(eyes.x - r.stairs[0], eyes.z - r.stairs[1]) < 6.5) }
  function lod(r, x, z) { const near = Math.hypot(x - eyes.x, z - eyes.z) < rigFar; r.near[0].visible = r.near[1].visible = near; r.far[0].visible = r.far[1].visible = !near }

  const scape = { sea: 0, forest: 0, field: 0, road: 0, dc: 0, near: 1, pan: {}, inside: 0, plant: 0, flare: 0, hiss: 0, rain: 0, thunder: 0, autumn: 0, van: null, bike: 0 }, motor = { rpm: 0, load: 0, speed: 0 }
  function hear(eye, { weather = null } = {}) {
    let f = 0, h = 0
    for (const a of FLARE_AT) f = Math.max(f, 1 / (1 + (Math.hypot(a.x - eye.x, a.z - eye.z, (a.y - eye.y) * .8) / 55) ** 2))
    for (const s of site.steams) { const d2 = (s.x - eye.x) ** 2 + (s.y - eye.y) ** 2 + (s.z - eye.z) ** 2; if (d2 < 400) h = Math.max(h, 1 / (1 + d2 / 14)) }
    const here = whereAt(eye.x, eye.z, eye.y - 1.6), room = indoorsAt(eye.x, eye.z, eye.y - 1.6), old = here === 'Gamla delen' || here === 'Urskogen'
    let near = 0; for (const c of UNIT_AT) near = Math.max(near, 1 / (1 + (Math.max(0, Math.hypot(c[0] - eye.x, c[1] - eye.z) - 22) / 45) ** 2))
    scape.inside = room ? 1 : 0; scape.plant = room ? .22 : .25 + near * .75; scape.flare = (f + eased * .6) * (room ? .3 : 1); scape.hiss = room ? 0 : h
    scape.sea = room ? 0 : clamp((eye.x - 230) / 130, 0, 1); scape.forest = room ? 0 : old ? .7 : wooded(eye.x, eye.z) ? .55 : .12; scape.chant = mission?.chant ?? 0; if (mission) scape.flare *= Math.min(1, u.fire[0].value); if (mission?.under) scape.plant = scape.flare = 0; scape.rain = (weather?.rain ?? 0) * (room ? .25 : 1); scape.thunder = weather?.thunder ?? 0
    // (in the cab the plant is behind glass)
    const q = rides.on, cab = q?.kind === 'van'
    if (cab) { motor.rpm = q.rpm; motor.load = q.load; motor.speed = Math.abs(q.v) / 20; scape.plant *= .45; scape.flare *= .45; scape.hiss *= .3; scape.sea *= .4; scape.forest *= .3 }
    scape.van = cab ? motor : null; scape.bike = q && !cab ? Math.min(1, Math.abs(q.v) / 9) : 0
    return scape
  }
  const UNIT_AT = site.steams.length ? [...site.chunks.keys()].filter(k => /^unit\d+$/.test(k)).map(k => { const p = pieces[[...site.chunks.keys()].indexOf(k)]; return p ? [p.ball.center.x, p.ball.center.z] : [0, 0] }) : []

  function dispose() {
    el.removeEventListener('pointerdown', onDown)
    for (const [k, f] of listens) removeEventListener(k, f)
    mission?.dispose()
    for (const t of throws) t.dispose?.()
    const geos = new Set([cabGeo, tankGeo, plain.cab, plain.tank, plain.arm]), mats = new Set()
    scene.traverse(o => { if (o.geometry) geos.add(o.geometry); if (o.material) mats.add(o.material) })
    for (const g of geos) g.dispose()
    for (const m of mats) m.dispose()
    if (renderer) renderer.toneMappingExposure = exposure0
    scene.clear()
  }
  // (a seat's place is given in the building's frame)
  mission?.start({ scene, air, site, reduce, sound: (...a) => onSound?.(...a) })
  for (const s of site.spots) if (s.sit) s.at = s.seat ? [s.x + s.sit[0], s.y + s.sit[1], s.z + s.sit[2]] : [s.x + (s.sit[0] - 10.7), s.y + 1.25, s.z + (s.sit[2] + 1.1)]
  say(true)
  return {
    scene, fov: OIL_FOV, update, hear, interact, standUp, leave() {},
    setQuality(q) { fineFar = q === 'low' ? 75 : 135; rigFar = q === 'low' ? 28 : 55 },
    setBudget(b) { fineFar = b.shadowSize < 4096 || low ? 75 : 135 },
    get sitting() { return sitting?.id ?? null },
    look(x, z, yaw = me.yaw, pitch = me.pitch, y = 0) { sitting = null; saved = null; if (rides.on) { rides.on.v = 0; rides.on = null; carts.ride(null) } const h = env.floorAt(x, z, y < UNDER ? y + .3 : Math.max(y + .3, inside(x, z) ? ground(x, z) : y)); Object.assign(me, createClimber({ x, z, y: Number.isFinite(h) && h > -20 ? h : y, yaw, pitch })); me.smooth = 0 },
    // (for pictures and tests: into the nth van or on to the nth bicycle, where it stands or at a place given)
    ride(kind, n = 0, at = null) { if (sitting) return null; const q = rides.list.filter(o => o.kind === kind)[n]; if (!q) return null; if (rides.on) rides.on = null; if (at) { const home = q.home; q.home = at; rides.park(q); q.home = home } climbIn(q); return q },
    gaze(turn, pitch) { me.yaw += turn; me.pitch += pitch },
    get rides() { return rides },
    sit(id) { if (nearSpot()?.id === id) interact() },
    state: () => ({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, sitting: sitting?.id ?? null, climbing: !!me.on, room: whereAt(me.x, me.z, me.y), houses: vista.houses ?? 0, trees: vista.trees ?? 0, trucks: trucks.list.filter(t => !t.out).length, ride: rides.on?.kind ?? null }),
    dispose,
  }
}
