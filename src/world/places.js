// The map's landmarks drawn (issue #136) and the reworked Sköldvik oil refinery (issue #178): the game's
// own models (src/assets/buildings/) for the cathedral, Kungsporten, and the full Sköldvik refinery ported from
// world/towns.js (tanks in bunds, LPG spheres, process unit, pipe racks, stacks, light masts, control room, workers,
// animated night flare, smoke, sparks and entrance sign). The place names are drawn by the old board's overlay.
import * as THREE from 'three/webgpu'
import { marketSquare } from '../assets/buildings/market.js'
import { MARKET, marketFloor, marketGround } from './props.js'
import { cathedral } from '../assets/buildings/cathedral.js'
import { kungsportenStores } from '../assets/buildings/kungsporten.js'
import { manor } from '../assets/buildings/manor.js'
import { part, merge, box, cyl, cone, MAT, mesh, instanced, signMesh } from './kit.js'
import {
  TANK_WHITES, processUnits, HEATER_STACK, rack as rackModel, tankFarm, bunds, sphereSet, stack,
  lightMast, controlRoom, flareStack, FLARE_H, flareFlame, refinerySign, signPosts,
} from '../assets/buildings/refinery.js'
import { rackRuns, tankFloor, workersOut, flareLook } from './refineryplan.js'
import { workers as workerMesh } from '../assets/people/worker.js'
import { WIND } from './particles.js'
import { ROAD_UP } from './ground.js'

// sites: { name: [x, z, a] } (a: rotation.y, its front towards the nearest road)
export function buildPlaces(scene, { sites }, yAt, { manorAt = null } = {}) {
  const g = new THREE.Group()
  g.name = 'places'
  const put = (m, [x, z, a]) => { m.position.set(x, yAt(x, z), z); m.rotation.y = a; g.add(m); return m }
  if (sites?.cathedral) {
    const [cx, cz, ca] = sites.cathedral
    const cat = put(cathedral(), sites.cathedral)
    g.catObj = cat
    // Ground the separate bell tower to the hillside height at its world coordinates so its steps sit flush
    const bt = cat.getObjectByName('bellTower')
    if (bt) {
      const c = Math.cos(ca), s = Math.sin(ca)
      const bx = cx + bt.position.x * c + bt.position.z * s
      const bz = cz - bt.position.x * s + bt.position.z * c
      bt.position.y = yAt(bx, bz) - yAt(cx, cz)
    }
  }
  g.marketObj = put(marketSquare(MARKET.w, MARKET.d, marketGround(yAt)), MARKET.site)
  g.marketObj.name = 'Borgå torg'
  g.marketObj.position.y = marketFloor(yAt)
  // (Kungsporten's stores can be clicked and named: index.js pick)
  g.kungsObj = sites?.kungsporten ? put(kungsportenStores({ ground: ROAD_UP }), sites.kungsporten) : null
  // Tjusterby manor (world/towns.js placeManor), where the police come for the player and the envelopes leave from
  g.manorObj = manorAt ? put(manor(), [manorAt[0], manorAt[1], -.04]) : null
  scene.add(g)
  return g
}

// The road signs (props.js placeSigns: [{ text, x, z, a, kind }]) as the board draws them (world/infra.js): a panel on
// two posts, the E18's a green shield, the places' blue
const SHIELD = { bg: '#127a3e', fg: '#fff', font: '700 64px Rubik, sans-serif', border: '#fff' }
// (a distance along the motorway: green, as its shields)
const FAR = { ...SHIELD, font: '700 42px Rubik, sans-serif' }
const PLACE = { bg: '#1d5fa8', fg: '#fff', font: '700 42px Rubik, sans-serif', border: '#fff' }
export function buildSigns(scene, signs, yAt) {
  const all = new THREE.Group()
  all.name = 'signs'
  for (const s of signs) {
    const [w, h, look] = s.kind === 'e18' ? [6, 3.4, SHIELD] : s.kind === 'far' ? [8, 4, FAR] : [8, 4, PLACE]
    const g = new THREE.Group(), face = signMesh(s.text, w, h, { w: 256, h: 128, double: true, ...look })
    face.position.y = 4.4
    g.add(face, mesh(merge([part(box(.35, 4.4, .35), 0x777777, { x: -w / 2 + 1 }), part(box(.35, 4.4, .35), 0x777777, { x: w / 2 - 1 })])))
    g.position.set(s.x, yAt(s.x, s.z), s.z); g.rotation.y = s.a
    all.add(g)
  }
  scene.add(all)
  return all
}

// The full Sköldvik oil refinery on the map (plan: refinery.js planRefinery()), without the pier and tanker (sea.js
// harbour places them on the Sköldvik coast).
export function buildRefinery(scene, plan, heightAt, emit, { sign = null } = {}) {
  const g = new THREE.Group()
  g.name = 'refinery'
  // Crude (floating roof) and product (cone roof) tanks, each on a level floor inside its walled bund
  const tanks = [
    ...plan.crude.map(t => ({ ...t, roof: 'float', color: 0xe4e6e3 })),
    ...plan.product.map((t, i) => ({ ...t, roof: 'cone', color: TANK_WHITES[i % TANK_WHITES.length] })),
  ].map(t => ({ ...t, ...tankFloor(t, heightAt) }))
  g.add(bunds(tanks), tankFarm(tanks))
  g.add(sphereSet(plan.spheres.map(s => ({ ...s, y: heightAt(s.x, s.z) }))))
  // Process unit: red steel frames, columns, green pipes, heater + heater stack
  const [px, pz] = plan.process, y0 = heightAt(px, pz)
  const pm = processUnits()
  pm.position.set(px, y0, pz)
  g.add(pm)
  // Pipe racks joining process unit, tanks, flare and harbour run
  for (const { path, loop } of plan.racks) {
    let y = .5
    for (const run of rackRuns(path)) for (let t = 0; t <= 1; t += .1) {
      y = Math.max(y, heightAt(run.from[0] + (run.to[0] - run.from[0]) * t, run.from[1] + (run.to[1] - run.from[1]) * t))
    }
    const m = rackModel(path, { loop, drop: true })
    m.position.y = y
    g.add(m)
  }
  for (const [x, z] of plan.masts) {
    const m = lightMast()
    m.position.set(x, heightAt(x, z), z)
    g.add(m)
  }
  // Control room by the staff car park (its door turned towards the lot) and the daytime refinery crew
  const ctl = controlRoom(plan.control.d, plan.control.w)
  ctl.position.set(plan.control.x, heightAt(plan.control.x, plan.control.z), plan.control.z)
  ctl.rotation.y = plan.control.a
  g.add(ctl)
  const crew = workerMesh(plan.workers(heightAt))
  g.add(crew)
  // Flare stack, 3-layer teardrop flame (burns after dark only), PointLight glow, smoke and sparks
  const [fx, fz] = plan.flare, fy = heightAt(fx, fz)
  const flare = flareStack()
  flare.position.set(fx, fy, fz)
  g.add(flare)
  const fire = flareFlame()
  fire.group.position.set(fx, fy + FLARE_H - .4, fz)
  g.add(fire.group)
  const glow = new THREE.PointLight(0xff8a2b, 0, 150, 1.5)
  glow.position.set(fx, fy + FLARE_H + 4, fz)
  g.add(glow)
  const flareSmoke = emit?.add({ x: fx, y: fy + FLARE_H + .3, z: fz, rate: 1.6, size: 3, grow: 16, life: 6, color: 0x8a8c8d, rise: 4.5, drift: 1.5, alpha: .7 })
  const sparks = emit?.add({ x: fx, y: fy + FLARE_H + 2, z: fz, rate: 0, size: .5, grow: .1, life: 1.3, color: 0xffb24a, rise: 8, drift: 3, alpha: 1, bright: true })
  // Tall stacks (first one smokes) + heater stack smoke
  const smokes = []
  plan.stacks.forEach(([x, z, h], i) => {
    const y = heightAt(x, z), m = stack(h)
    m.position.set(x, y, z)
    g.add(m)
    if (i === 0 && emit) smokes.push(emit.add({ x, y: y + h + .5, z, rate: 2.2, size: 8, grow: 26, life: 7, color: 0xe8ebec, rise: 5, drift: 2.5 }))
  })
  const [hx, hz, hh] = HEATER_STACK
  if (emit) smokes.push(emit.add({ x: px + hx, y: y0 + hh + .5, z: pz + hz, rate: .7, size: 4, grow: 14, life: 4, color: 0xf4f6f6, rise: 4, drift: 2 }))
  // Entrance sign ("SKÖLDVIK OLJERAFFINADERI") beside Nestevägen, posts behind its face and anchored into the ground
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
  const update = (t, night, still = false) => {
    crew.visible = workersOut(night)
    const F = flareLook(night, still ? 0 : t, WIND)
    fire.update({ ...F, t: still ? 0 : t })
    glow.intensity = 3200 * F.glow
    if (flareSmoke) {
      flareSmoke.on = F.smoke > 0; flareSmoke.rate = F.smoke
      flareSmoke.y = fy + FLARE_H + .3 + F.flame * 8
    }
    if (sparks) { sparks.on = F.sparks > 0; sparks.rate = F.sparks }
  }
  update(0, 0, true)
  return { group: g, crew, fire, glow, smokes, flareSmoke, sparks, update }
}

// Traffic cones and a red and white barrier across each way into a cut road (cuts.js cutEnds: [{ x, z, dx, dz, w }],
// (dx, dz) along the cut piece), a little way into it, as the board closes its (world/infra.js). One group, hidden
// until the road is cut.
export function buildCones(scene, ends, yAt) {
  const grp = new THREE.Group()
  grp.name = 'cones'
  const coneGeo = merge([part(cone(.45, 1.1, 10), 0xff6a1a), part(cyl(.47, .47, .18, 10), 0xf4f4f2, { y: .45 }), part(box(1.1, .12, 1.1), 0x222222)])
  const items = []
  for (const e of ends) {
    const nx = -e.dz, nz = e.dx, half = e.w / 2
    const at = (along, across) => [e.x + e.dx * along + nx * across, e.z + e.dz * along + nz * across]
    // (cones across the way in, the outer ones a little further in; the barrier in front of them)
    for (let k = -1; k <= 1.001; k += .5) { const [x, z] = at(6 + Math.abs(k) * 1.2, k * half); items.push({ x, y: yAt(x, z) + .05, z }) }
    const [bx, bz] = at(4.5, 0), hw = Math.max(2.6, half), n = Math.max(2, Math.round(hw / .45))
    const barrier = mesh(merge([part(box(.2, 1.1, .2), 0x777777, { x: -hw }), part(box(.2, 1.1, .2), 0x777777, { x: hw }),
      ...Array.from({ length: n }, (_, i) => part(box(.9, .45, .12), i % 2 ? 0xffffff : 0xd63f2e, { x: -hw + .45 + (2 * hw - .9) * i / (n - 1), y: .9 }))]))
    barrier.position.set(bx, yAt(bx, bz), bz); barrier.rotation.y = -Math.atan2(nz, nx)
    grp.add(barrier)
  }
  if (items.length) grp.add(instanced(coneGeo, MAT.vc, items))
  grp.visible = false
  scene.add(grp)
  return grp
}
