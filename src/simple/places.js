// The simplified map's landmarks drawn (issue #136) and the reworked Sköldvik oil refinery (issue #178): the game's
// own models (src/assets/buildings/) for the cathedral, Kungsporten, and the full Sköldvik refinery ported from
// world/towns.js (tanks in bunds, LPG spheres, process unit, pipe racks, stacks, light masts, control room, workers,
// animated night flare, smoke, sparks and entrance sign). The place names are drawn by the old board's overlay.
import * as THREE from 'three'
import { cathedral } from '../assets/buildings/cathedral.js'
import { kungsportenStores } from '../assets/buildings/kungsporten.js'
import {
  TANK_WHITES, processUnits, HEATER_STACK, rack as rackModel, tankFarm, bunds, sphereSet, stack,
  lightMast, controlRoom, flareStack, FLARE_H, flareFlame, refinerySign, signPosts,
} from '../assets/buildings/refinery.js'
import { rackRuns, tankFloor, workersOut, flareLook } from '../world/refineryplan.js'
import { workers as workerMesh } from '../assets/people/worker.js'
import { WIND } from '../world/particles.js'
import { ROAD_UP } from './ground.js'

// sites: { name: [x, z, a] } (a: rotation.y, its front towards the nearest road)
export function buildPlaces(scene, { sites }, yAt) {
  const g = new THREE.Group()
  g.name = 'places'
  const put = (m, [x, z, a]) => { m.position.set(x, yAt(x, z), z); m.rotation.y = a; g.add(m); return m }
  if (sites?.cathedral) put(cathedral(), sites.cathedral)
  if (sites?.kungsporten) put(kungsportenStores({ ground: ROAD_UP }), sites.kungsporten)
  scene.add(g)
  return g
}

// The full Sköldvik oil refinery on the simplified map (plan: refinery.js planRefinery()). Mirrors world/towns.js
// refinery() minus the pier and tanker (which simple/index.js already places on the Sköldvik coast).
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
  const update = (t, night, off = false, still = false) => {
    crew.visible = workersOut(night, off)
    for (const s of smokes) s.on = !off
    const F = flareLook(night, still ? 0 : t, off, WIND)
    fire.update({ ...F, t: still ? 0 : t })
    glow.intensity = 3200 * F.glow
    if (flareSmoke) {
      flareSmoke.on = F.smoke > 0; flareSmoke.rate = F.smoke
      flareSmoke.y = fy + FLARE_H + .3 + F.flame * 8
    }
    if (sparks) { sparks.on = F.sparks > 0; sparks.rate = F.sparks }
  }
  update(0, 0, false, true)
  return { group: g, crew, fire, glow, smokes, flareSmoke, sparks, update }
}
