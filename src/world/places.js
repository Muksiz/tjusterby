// The map's landmarks drawn (issue #136) and the reworked Sköldvik oil refinery (issue #178): the game's
// own models (src/assets/buildings/) for the cathedral, Kungsporten, and the full Sköldvik refinery ported from
// world/towns.js (tanks in bunds, LPG spheres, process unit, pipe racks, stacks, light masts, control room, workers,
// animated night flare, smoke, sparks and entrance sign). The place names are drawn by the old board's overlay.
import * as THREE from 'three/webgpu'
import { marketSquare } from '../assets/buildings/market.js'
import { MARKET, marketFloor, marketGround, BELL_TOWER_OFFSET } from './props.js'
import { cathedral } from '../assets/buildings/cathedral.js'
import { kungsportenStores } from '../assets/buildings/kungsporten.js'
import { manor } from '../assets/buildings/manor.js'
import { sight } from '../assets/buildings/sights.js'
import { SIGHTS, sightOf } from './sights.js'
import { carParts } from '../assets/vehicles/car.js'
import { CAR_SIZE } from './vehicles.js'
import { part, merge, box, cyl, cone, MAT, mesh, instanced, signMesh } from './kit.js'
import {
  TANK_WHITES, HEATER_STACK, rackParts, tankFarm, bunds, sphereSet, stack, flareStack, FLARE_H, flareFlame,
  refinerySign, signPosts,
} from '../assets/buildings/refinery.js'
import {
  sitePaving, fenceParts, fenceFabricMat, terminalModel, unitParts, buildingParts, coolerParts, bulletParts, vapourParts, pumpParts,
  nameSign, lightPools, mazeMeshes, rusted, rustPipe, bushMesh,
} from '../assets/buildings/refinerysite.js'
import { oldBushes } from './refinerygreen.js'
import { gateModel, yardModel } from '../assets/buildings/refinerygate.js'
import { rackRuns, bundFloor, workersOut, flareLook, flareTurn, barStep, ROADS, SHORE_FENCES, fenceRuns, unitHut, MAST_H, CDU_K, FLAGS, BAR_NEAR, BAY_X, BAYS, TIER, stackR } from './refineryplan.js'

// the stacks banded red and white (by their place in STACKS), and how far apart the lamps under the racks are
const BANDED = [0, 3], RACK_LAMP = 14
// from how far off the flags before the gate are seen to stir
const FLAGS_NEAR = 140
// the squares the cars parked on the lots are drawn by, units
const PARK_CELL = 256
import { workers as workerMesh } from '../assets/people/worker.js'
import { WIND } from './particles.js'
import { CLOTH_STEP } from './breeze.js'
import { ROAD_UP } from './ground.js'
import { finish } from './slices.js'

// sites: { name: [x, z, a] } (a: rotation.y, its front towards the nearest road)
export function buildPlaces(...of) { return finish(buildPlacesSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* buildPlacesSteps(scene, { sites }, yAt, { manorAt = null, lotTop = null } = {}) {
  const g = new THREE.Group()
  g.name = 'places'
  const put = (m, [x, z, a]) => { m.position.set(x, yAt(x, z), z); m.rotation.y = a; g.add(m); return m }
  if (sites?.cathedral) {
    const [cx, cz, ca] = sites.cathedral
    const cat = put(cathedral(), sites.cathedral)
    g.catObj = cat
    const k = globalThis.__church ?? 1
    cat.scale.setScalar(k)
    // Ground the separate bell tower to the hillside height at its world coordinates so its steps sit flush
    const bt = cat.getObjectByName('bellTower')
    if (bt) {
      if (globalThis.__core) { bt.position.x = BELL_TOWER_OFFSET[0]; bt.position.z = BELL_TOWER_OFFSET[1] }
      const c = Math.cos(ca), s = Math.sin(ca)
      const bx = cx + (bt.position.x * c + bt.position.z * s) * k
      const bz = cz + (-bt.position.x * s + bt.position.z * c) * k
      bt.position.y = (yAt(bx, bz) - yAt(cx, cz)) / k
    }
  }
  yield
  g.marketObj = put(marketSquare(MARKET.w, MARKET.d, marketGround(yAt)), MARKET.site)
  yield
  g.marketObj.name = 'Borgå torg'
  g.marketObj.position.y = marketFloor(yAt)
  // (Kungsporten's stores can be clicked and named: index.js pick)
  g.kungsObj = sites?.kungsporten ? put(kungsportenStores({ ground: ROAD_UP }), sites.kungsporten) : null
  // Tjusterby manor (world/towns.js placeManor), where the police come for the player and the envelopes leave from
  yield
  g.manorObj = manorAt ? put(manor(), [manorAt[0], manorAt[1], -.04]) : null
  // Borgå's sights (sights.js), each clicked and named by its id
  g.sights = []
  for (const { id, x, z, a, afloat } of SIGHTS) { yield; const m = put(sight(id), [x, z, a]); if (afloat) m.position.y = 0; m.name = 'sight-' + id; m.userData.kind = 'sight'; m.userData.sight = id; m.scale.setScalar(sightOf(id).k ?? 1); g.sights.push(m) }
  // the cars parked on their lots, drawn together a square of the map at a time (again when the map editor moves a lot)
  g.parkOnLots = () => {
    if (g.parked) { g.remove(g.parked); g.parked.traverse(m => { if (m.isInstancedMesh) m.dispose() }) }
    const cells = new Map(), v = new THREE.Vector3()
    for (const m of g.sights) if (m.visible) {
      m.updateMatrix()
      for (const c of m.userData.cars ?? []) {
        v.set(c.x, c.y, c.z).applyMatrix4(m.matrix)
        // (on the big stores' lots, which are not level: on their asphalt)
        v.y = lotTop?.(v.x, v.z) ?? v.y
        const k = Math.floor(v.x / PARK_CELL) * 131071 + Math.floor(v.z / PARK_CELL), it = { x: v.x, y: v.y, z: v.z, ry: c.ry + m.rotation.y, s: CAR_SIZE, color: c.color }
        if (cells.has(k)) cells.get(k).push(it); else cells.set(k, [it])
      }
    }
    g.parked = new THREE.Group(); g.parked.name = 'parked-lots'
    for (const list of cells.values()) g.parked.add(carParts(list))
    g.add(g.parked)
  }
  yield
  g.parkOnLots()
  scene.add(g)
  return g
}

// The road signs (props.js placeSigns: [{ text, x, z, a, kind }]) as the board draws them (world/infra.js): a panel on
// two posts, the E18's a green shield, the places' blue
const SHIELD = { bg: '#127a3e', fg: '#fff', font: '700 64px Rubik, sans-serif', border: '#fff' }
// (a distance along the motorway: green, as its shields)
const FAR = { ...SHIELD, font: '700 32px Rubik, sans-serif' }
const PLACE = { bg: '#1d5fa8', fg: '#fff', font: '700 42px Rubik, sans-serif', border: '#fff' }
export function buildSigns(scene, signs, yAt, { directional = false } = {}) {
  const all = new THREE.Group()
  all.name = 'signs'
  for (const s of signs) {
    const g = new THREE.Group()
    if (s.kind.startsWith('small')) {
      // (a small one, the same blue place sign or the motorway's green shield, on one pole: all of the map's, data.js SIGNS)
      const face = signMesh(s.text, 2.6, 1.3, { w: 256, h: 128, double: true, ...(s.kind === 'smallE18' ? SHIELD : PLACE) })
      face.position.y = 1.7
      g.add(face, mesh(part(box(.14, 2.4, .14), 0x777777, { z: -.1 })))
    } else {
      const [w, h, look] = s.kind === 'e18' ? [6, 3.4, SHIELD] : s.kind === 'far' ? [8, 4, FAR] : [8, 4, PLACE]
      const face = signMesh(s.text, w, h, { w: 256, h: 128, double: !directional, ...look })
      face.position.y = 4.4
      const frame = [-1, 1].map(side => part(box(.35, 4.4, .35), 0x777777, { x: side * (w / 2 - 1), z: directional ? -.3 : 0 }))
      if (directional) {
        frame.push(part(box(w, h, .1), 0xa2a9ab, { y: 4.4 - h / 2, z: -.08 }))
        for (const y of [3.4, 5.3]) frame.push(part(box(w - .3, .15, .16), 0x737e83, { y, z: -.2 }))
      }
      g.add(face, mesh(merge(frame)))
    }
    g.position.set(s.x, yAt(s.x, s.z), s.z); g.rotation.y = s.a
    all.add(g)
  }
  scene.add(all)
  return all
}

// The full Sköldvik oil refinery on the map (plan: refinery.js planRefinery()), without the jetty and tanker (sea.js
// harbour places them on the Sköldvik coast): the paving and the site's roads, the fence, the main gate with its
// barriers and guard house, Näste's truck loading terminal, the tank farms in their bunds, the LPG spheres and bullets,
// the process units in their lines with their small control houses, the buildings (the main control house among
// them), the cooling tower, the pipe racks, the stacks, the light masts, the workers, the flare and the entrance sign.
// The static parts merge into a few meshes by material.
export function buildRefinery(...of) { return finish(buildRefinerySteps(...of)) }
// (the same a piece at a time: slices.js)
export function* buildRefinerySteps(scene, plan, heightAt, emit, { sign = null } = {}) {
  const g = new THREE.Group()
  g.name = 'refinery'
  // (the site is levelled but for its green hills: one height under all that stands there, refinery.js levelRefinery)
  const [gx, gz] = [plan.gate.x + 8, plan.gate.z]
  const y = heightAt(gx, gz)
  g.add(sitePaving(ROADS, y, heightAt))
  yield
  // the fence: its steel in the big merge below, its mesh see-through
  const fence = fenceParts(fenceRuns(plan.holes), y)
  // (the ones over the shore stand on the ground, and in the sea never far under it)
  const yard = yardModel(y, heightAt)
  const shore = fenceParts(SHORE_FENCES, (x, z) => Math.max(heightAt(x, z), -.6))
  g.add(mesh(merge([fence.fabric, shore.fabric]), fenceFabricMat(), { shadow: false }), yard)
  yield
  const gate = gateModel(y), terminal = terminalModel(y)
  g.add(gate.group, terminal.group)
  // tanks (crude: floating roofs, products: cone roofs), each bund's floor level at its highest ground
  const floors = plan.bunds.map(b => bundFloor(b.rect, heightAt))
  const isOld = t => !!plan.bunds[t.bund].old, bundsOf = old => bunds(plan.bunds.flatMap((b, i) => !!b.old === old ? [{ rect: b.rect, ...floors[i] }] : []))
  g.add(bundsOf(false))
  const farm = old => tankFarm(plan.tanks.map((t, i) => ({ ...t, y: floors[t.bund].y, color: t.roof === 'float' ? 0xe4e6e3 : TANK_WHITES[i % TANK_WHITES.length] })).filter(t => isOld(t) === old))
  g.add(farm(false))
  yield
  // the abandoned corner's, rusty: its bunds, tanks and units (below)
  const oldBunds = bundsOf(true), oldTanks = farm(true), oldSteel = []
  rusted(oldBunds.geometry, y); rusted(oldTanks.geometry, y); oldTanks.material = MAT.vcDull
  g.add(oldBunds, oldTanks)
  yield
  g.add(bushMesh(oldBushes().map(b => ({ ...b, y: b.up ? y + b.up : heightAt(b.x, b.z) }))))
  g.add(sphereSet(plan.spheres.map(s => ({ ...s, y: heightAt(s.x, s.z) }))))
  // everything else of steel and concrete in one mesh, the windows in one, the lamps in one
  const steel = [...fence.steel, ...shore.steel], glass = [], lamps = [], red = []
  steel.push(...bulletParts(plan.bullets.map(b => ({ ...b, y: heightAt(b.x, b.z) }))))
  const pipes = []
  for (const u of plan.units) {
    yield
    const uy = heightAt(u.x, u.z) + .1, up = unitParts(u), at = q => q.translate(u.x, uy, u.z)
    if (u.old) oldSteel.push(...up.map(at))
    else { steel.push(...up.map(at)); lamps.push(...up.lamps.map(at)); red.push(...up.red.map(at)) }
    for (const q of up.pipes) pipes.push({ ...q, ...(u.old ? { color: rustPipe(pipes.length) } : {}), pts: q.pts.map(([x, y, z]) => [x + u.x, y + uy, z + u.z]) })
  }
  // (the units' tangles of pipes, all of them in three instanced meshes)
  yield
  g.add(...mazeMeshes(pipes))
  yield
  // night: a lamp on each tank's rim and on top of each sphere, a red light on each stack's top
  for (const t of plan.tanks) if (!isOld(t)) lamps.push(part(box(.3, .3, .3), 0xffffff, { x: t.x + t.r * .7, z: t.z - t.r * .7, y: floors[t.bund].y + t.h + .2 }))
  for (const sp of plan.spheres) lamps.push(part(box(.4, .3, .4), 0xffffff, { x: sp.x, z: sp.z, y: heightAt(sp.x, sp.z) + 2 * sp.r + 1.9 }))
  const signs = []
  const house = (b, old = false) => {
    const by = heightAt(b.x, b.z), { body, glass: gl, lamps: lm, sign: sg } = buildingParts(b), a = b.a ?? 0
    const put = q => q.rotateY(a).translate(b.x, by, b.z)
    if (old) { oldSteel.push(...body.map(put)); return }
    steel.push(...body.map(put)); glass.push(...gl.map(put)); lamps.push(...lm.map(put))
    if (sg) {
      const [text, w, sx, sy, sz] = sg, m = nameSign(text, w, b.kind), c = Math.cos(a), s = Math.sin(a)
      m.position.set(b.x + sx * c + sz * s, by + sy, b.z - sx * s + sz * c); m.rotation.y = a
      signs.push(m)
    }
  }
  for (const b of plan.buildings) { house(b); yield }
  for (const u of plan.units) house(unitHut(u), u.old)
  for (const [at, parts] of [[plan.vapour, vapourParts], [plan.pumps, pumpParts]]) { const { body, lamps: lm } = parts(at), put = q => q.translate(at.x, heightAt(at.x, at.z), at.z); steel.push(...body.map(put)); lamps.push(...lm.map(put)) }
  for (const c of plan.coolers) steel.push(...coolerParts(c).map(q => q.translate(c.x, heightAt(c.x, c.z), c.z)))
  // pipe racks joining the units, the tanks, the terminal and the jetty
  for (const { path, loop } of plan.racks) {
    yield
    let ry = .5
    for (const run of rackRuns(path)) for (let t = 0; t <= 1; t += .1) {
      ry = Math.max(ry, heightAt(run.from[0] + (run.to[0] - run.from[0]) * t, run.from[1] + (run.to[1] - run.from[1]) * t))
    }
    steel.push(...rackParts(path, { loop, drop: true }).map(q => q.translate(0, ry, 0)))
    // (a lamp hung under its top tier every RACK_LAMP along it)
    for (const run of rackRuns(path)) for (let s = 4; s < run.len - 2; s += RACK_LAMP) {
      const u = s / run.len
      const x = run.from[0] + (run.to[0] - run.from[0]) * u, z = run.from[1] + (run.to[1] - run.from[1]) * u, y = ry + TIER[1] - .95
      lamps.push(part(box(.5, .12, .3), 0xffffff, { x, z, y })); steel.push(part(box(.08, .85, .08), 0x6f787c, { x, z, y: y + .1 }))
    }
  }
  // the light masts: a pole, a head and its ring of lamps
  for (const [x, z] of plan.masts) {
    const my = heightAt(x, z)
    steel.push(part(cyl(.16, .28, MAST_H, 8), 0xbfc3c4, { x, z, y: my }), part(box(2.2, .25, 2.2), 0x6f787c, { x, z, y: my + MAST_H - .4 }))
    for (let k = 0; k < 4; k++) { const q = k / 4 * Math.PI * 2 + Math.PI / 4; lamps.push(part(box(.6, .4, .25), 0xffffff, { x: x + Math.cos(q) * .8, z: z + Math.sin(q) * .8, y: my + MAST_H - .1, ry: -q + Math.PI / 2 })) }
  }
  // tall stacks (the first one smokes)
  yield
  const smokes = []
  plan.stacks.forEach(([x, z, h], i) => {
    const sy = heightAt(x, z), m = stack(h, { banded: BANDED.includes(i) })
    m.position.set(x, sy, z)
    g.add(m)
    for (const f of [.55, 1]) red.push(part(box(.4, .4, .4), 0xffffff, { x: x + (f < 1 ? stackR(h) * .95 : 0), z, y: sy + h * f + (f < 1 ? 0 : .05) }))
    if (i === 0 && emit) smokes.push(emit.add({ x, y: sy + h + .5, z, rate: 2.2, size: 6, grow: 22, life: 7, color: 0xe8ebec, rise: 5, drift: 2.5 }))
  })
  // the crude unit's heater stack, and steam off the cooling tower
  const [px, pz] = plan.process, py = heightAt(px, pz) + .1
  const [hx, hz, hh] = HEATER_STACK
  if (emit) smokes.push(emit.add({ x: px + hx * CDU_K, y: py + hh * CDU_K + .5, z: pz + hz * CDU_K, rate: .7, size: 3, grow: 10, life: 4, color: 0xf4f6f6, rise: 4, drift: 2 }))
  for (const c of plan.coolers) if (emit) smokes.push(emit.add({ x: c.x, y: heightAt(c.x, c.z) + c.h + 2.5, z: c.z, rate: 1.4, size: 5, grow: 14, life: 4, color: 0xfafafa, rise: 3, drift: 2, alpha: .55 }))
  yield
  g.add(mesh(rusted(merge(oldSteel), y), MAT.vcDull))
  yield
  g.add(mesh(merge(steel), MAT.vcShiny), mesh(merge(glass), MAT.glass, { shadow: false }), mesh(merge(lamps), MAT.lamp, { shadow: false }), mesh(merge(red), MAT.red, { shadow: false }), ...signs)
  // the light on the ground round the masts, under the canopies, in the units and before the buildings' doors
  yield
  const pools = lightPools([
    ...plan.masts.map(([x, z]) => ({ x, z, r: 17, k: 1 })),
    ...plan.units.filter(u => !u.old).map(u => ({ x: u.x, z: u.z, r: Math.max(u.w, u.d) * .62, k: .7 })),
    ...plan.buildings.map(b => ({ x: b.x + Math.sin(b.a ?? 0) * (b.d / 2 + 2), z: b.z + Math.cos(b.a ?? 0) * (b.d / 2 + 2), r: 6, k: .8 })),
    ...BAYS.map(z => ({ x: BAY_X, z, r: 7, k: .9 })),
    { x: plan.gate.x + 8, z: plan.gate.z, r: 13, k: 1 },
    { x: plan.gate.x - 6, z: plan.gate.z, r: 9, k: .8 }, { x: plan.staff[0], z: plan.staff[1], r: 10, k: .8 },
  ], y + .2)
  g.add(pools)
  const crew = workerMesh(plan.workers(heightAt))
  g.add(crew)
  yield
  // The flares: each its stack, a 3-layer teardrop flame (burns after dark only), smoke and sparks. They burn in turn
  // (flareTurn) and share one PointLight, which stands at the one whose turn it is: every light in the scene costs each
  // lit pixel of the map, by day too, and a change in their number builds every lit shader again
  const glow = new THREE.PointLight(0xff8a2b, 0, 150, 1.5)
  g.add(glow)
  const flares = plan.flares.map(([fx, fz], i) => {
    const fy = heightAt(fx, fz), stackM = flareStack(), fire = flareFlame()
    stackM.position.set(fx, fy, fz)
    fire.group.position.set(fx, fy + FLARE_H - .4, fz)
    g.add(stackM, fire.group)
    const smoke = emit?.add({ x: fx, y: fy + FLARE_H + .3, z: fz, rate: 1.6, size: 3, grow: 16, life: 6, color: 0x8a8c8d, rise: 4.5, drift: 1.5, alpha: .7 })
    const sparks = emit?.add({ x: fx, y: fy + FLARE_H + 2, z: fz, rate: 0, size: .5, grow: .1, life: 1.3, color: 0xffb24a, rise: 8, drift: 3, alpha: 1, bright: true })
    // (each flickers in its own time)
    return { fire, smoke, sparks, x: fx, y: fy, z: fz, phase: i * 7.3 }
  })
  // Entrance sign ("SKÖLDVIK OLJERAFFINADERI") beside the road to the gate, posts behind its face and anchored
  if (sign?.at) {
    const [sgx, sgz] = sign.at, sa = sign.a ?? 0, sy = heightAt(sgx, sgz)
    const signN = refinerySign()
    signN.position.set(sgx, sy + 4.5, sgz); signN.rotation.y = sa
    const post = signPosts()
    const postX = sgx + Math.sin(sa) * -.35, postZ = sgz + Math.cos(sa) * -.35
    const postY = Math.min(
      sy,
      heightAt(postX - 6 * Math.cos(sa), postZ + 6 * Math.sin(sa)),
      heightAt(postX + 6 * Math.cos(sa), postZ - 6 * Math.sin(sa)),
    ) - .2
    post.position.set(postX, postY, postZ); post.rotation.y = sa
    g.add(signN, post)
  }
  scene.add(g)
  // the barriers lift for a truck near them (trucks: their objects, or null), the terminal's
  // arms come down onto a truck standing at its bay
  const lift = gate.arms.map(() => 0)
  let last = 0, waved = 0
  // (whose turn it is, and how brightly it burns: 0 by day; for its streak on the water, index.js)
  const burning = { i: 0, flame: 0 }
  // (eye: the camera; the flags before the gate stir only for one near enough to see it)
  const update = (t, night, still = false, trucks = null, eye = null) => {
    const dt = Math.min(.1, Math.max(0, t - last)); last = t
    if (!still && eye && Math.abs(t - waved) >= CLOTH_STEP && Math.hypot(eye.x - FLAGS[1][0], eye.y - y, eye.z - FLAGS[1][1]) < FLAGS_NEAR) { yard.userData.wave(t); waved = t }
    crew.visible = workersOut(night)
    pools.userData.setNight(night)
    // (under reduced motion the first one burns all night)
    const turn = still ? { i: 0, lit: 1 } : flareTurn(t)
    flares.forEach((f, i) => {
      const on = i === turn.i, ft = still ? 0 : t + f.phase, F = flareLook(night, ft, WIND, on ? turn.lit : 0)
      f.fire.update({ ...F, t: ft })
      if (on) {
        glow.position.set(f.x, f.y + FLARE_H + 4, f.z); glow.intensity = 3200 * F.glow
        burning.i = i; burning.flame = F.flame
      }
      if (f.smoke) {
        f.smoke.on = F.smoke > 0; f.smoke.rate = F.smoke
        f.smoke.y = f.y + FLARE_H + .3 + F.flame * 8
      }
      if (f.sparks) { f.sparks.on = F.sparks > 0; f.sparks.rate = F.sparks }
    })
    gate.arms.forEach((arm, i) => {
      lift[i] = barStep(lift[i], trucks ? barrierUp(arm, trucks) : false, still ? 1 : dt)
      arm.pivot.rotation.set(0, arm.pivot.userData.turn, lift[i] * Math.PI / 2 * .95)
    })
    for (const bay of terminal.arms) {
      const on = !!trucks && atBay(bay, trucks)
      bay.down.visible = on; bay.up.visible = !on
    }
  }
  update(0, 0, true)
  return { group: g, crew, flares, glow, burning, smokes, gate, terminal, pools, update }
}
// is a truck (an object, or a fleet's item with its obj) within BAR_NEAR of a barrier, in its lane? Is one standing at
// a bay?
const objOf = o => o.obj ?? o
const barrierUp = (arm, trucks) => trucks.some(t => { const o = objOf(t); return o.visible !== false && Math.abs(o.position.z - arm.z) < 2.2 && Math.abs(o.position.x - arm.x) < BAR_NEAR })
const atBay = (bay, trucks) => trucks.some(t => { const o = objOf(t); return o.visible !== false && Math.abs(o.position.z - bay.z) < 1.5 && Math.abs(o.position.x - BAY_X) < 6 })

// What closes each way into a cut road (cuts.js cutEnds): the asphalt that is left there, the street's or a junction's mouth, ended
// square with a side down into the ground, and on it, back from that end, cones and a red and white barrier before them. edge(e):
// the line across it where the cut piece began, its two ends [x, y, z]; topAt(x, z, y): how high the road lies there, about y.
// One group, hidden until the road is cut.
const END_LIP = .34
export function buildCones(scene, ends, { edge, topAt }) {
  const grp = new THREE.Group()
  grp.name = 'cones'
  const coneGeo = merge([part(cone(.45, 1.1, 10), 0xff6a1a), part(cyl(.21, .29, .2, 10), 0xf4f4f2, { y: .45 }), part(box(1.1, .12, 1.1), 0x222222)])
  const items = []
  for (const e of ends) {
    const [a, b] = edge(e), wide = Math.hypot(b[0] - a[0], b[2] - a[2]), ax = (b[0] - a[0]) / wide, az = (b[2] - a[2]) / wide
    // (out: away from the road that is left)
    const s = Math.sign(-az * e.dx + ax * e.dz) || 1, ox = -az * s, oz = ax * s, mid = a.map((v, i) => (v + b[i]) / 2)
    // (d back from the end, u across it)
    const at = (d, u) => { const x = mid[0] + ax * u - ox * d, z = mid[2] + az * u - oz * d; return { x, y: topAt(x, z, mid[1]), z } }
    const ry = -Math.atan2(az, ax), half = Math.min(wide, e.w + 1) / 2
    if (!e.bare) {
      // (on past the sides' own skirts, its corners at the road's: each its own height)
      const P = [], v = (q, o, down = 0) => [q[0] + ox * o, q[1] - down, q[2] + oz * o], quad = (p, q, r, t) => { const up = (q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0]); P.push(...(up > 0 ? [p, r, q, p, t, r] : [p, q, r, p, r, t]).flat()) }
      const flat = [], S = P
      quad(v(a, -.05), v(b, -.05), v(b, END_LIP), v(a, END_LIP)); flat.push(...S.splice(0))
      // (its sides seen from either way: drawn both ways round)
      for (const [p, o, q, r] of [[a, END_LIP, b, END_LIP], [a, -.05, a, END_LIP], [b, -.05, b, END_LIP]]) { const [k, l, m, n] = [v(p, o), v(q, r), v(q, r, 1.3), v(p, o, 1.3)]; S.push(...k, ...l, ...m, ...k, ...m, ...n, ...k, ...m, ...l, ...k, ...n, ...m) }
      const geo = pos => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g }
      grp.add(mesh(part(geo(flat), 0x55595c), MAT.lot, { shadow: false }), mesh(part(geo(S), 0x24272b), MAT.vc, { shadow: false }))
    }
    // (the outer cones a little nearer the end)
    for (let k = -1; k <= 1.001; k += .5) items.push({ ...at(1.7 - Math.abs(k) * .7, k * (half - .85)), ry, s: .85 })
    const hw = half - .3, n = Math.max(2, Math.round(hw / .45)), q = at(3.2, 0), l = at(3.2, -hw), r = at(3.2, hw)
    const barrier = mesh(merge([part(box(.2, 1.4, .2), 0x777777, { x: -hw, y: -.3 }), part(box(.2, 1.4, .2), 0x777777, { x: hw, y: -.3 }),
      ...Array.from({ length: n }, (_, i) => part(box(.9, .45, .12), i % 2 ? 0xffffff : 0xd63f2e, { x: -hw + .45 + (2 * hw - .9) * i / (n - 1), y: .9 }))]))
    barrier.position.set(q.x, (l.y + r.y) / 2, q.z); barrier.rotation.set(0, ry, Math.atan2(r.y - l.y, 2 * hw), 'YXZ')
    grp.add(barrier)
  }
  if (items.length) grp.add(instanced(coneGeo, MAT.vc, items))
  grp.visible = false
  scene.add(grp)
  return grp
}
