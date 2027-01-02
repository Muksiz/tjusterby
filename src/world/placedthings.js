// What the player has put down on the map (src/tycoon/placed.js S.things), drawn: the upgrades' places. The ground is levelled under all of it, the sites' own buildings (sites.js) too, and
// nothing grows there (lay). models: one of each kind for the ghost too (placetool.js). index.js
import * as THREE from 'three/webgpu'
import { groundOf } from './placing.js'
import { UPGRADES, upgrade } from '../assets/buildings/upgrades.js'
import { excavatorStatic } from '../assets/vehicles/excavator.js'
import { dataCentre } from '../assets/buildings/dataCentre.js'
import { rink } from '../assets/buildings/rink.js'
import { benkku } from '../assets/buildings/benkku.js'
import { hayHq, towerModel } from '../assets/buildings/tower.js'
import { MODELS, BIG_SIZE } from './vehicles.js'

const DRAWN = new Set(UPGRADES)
const scaled = (o, k) => { o.scale.setScalar(k); const g = new THREE.Group(); g.add(o); return g }

// a fresh one of kind, for the ghost: its own materials are not touched, as it is thrown away
export function modelOf(kind) {
  if (DRAWN.has(kind)) return upgrade(kind)
  if (kind === 'grav') return scaled(excavatorStatic(.15, .9, 1, -.5), BIG_SIZE)
  if (kind === 'dc') return dataCentre('googol')
  if (kind === 'p_hockey') return rink()
  if (kind === 'p_benkku') return benkku().group
  if (kind === 'p_hk') return hayHq()
  if (/^p_krep\d$/.test(kind)) return scaled(towerModel(+kind.slice(-1) - 1), .6)
  if (kind === 'tag') return MODELS.tagCar('lok', true)
  if (MODELS[kind]) return MODELS[kind](0)
  return new THREE.Group()
}

// beds: settle.js, the ground levelled; kept: index.js's set of shapes nothing grows on; grown(box): the ground, trees and grass there drawn again
export function createPlacedThings(scene, { beds, kept, grown, height, emit, snow }) {
  const laid = new Map(), shown = new Map()
  const group = new THREE.Group()
  group.name = 'placed things'
  scene.add(group)
  const same = (g, t) => g.x === t.x && g.z === t.z && g.a === t.a
  const boxOf = g => { const r = Math.hypot(g.w, g.d) / 2 + 12; return [g.x - r, g.z - r, g.x + r, g.z + r] }

  // (what the game put there itself stands on ground that is its own already: its sites')
  const own = t => groundOf(t.kind, t.x, t.z, t.a) && !(t.auto && !DRAWN.has(t.kind))
  // the ground under everything as it stands now. quiet: while the map is built, before anything is drawn of it
  function lay(things, quiet = false) {
    const ids = new Set(), boxes = []
    for (const t of things) {
      if (!own(t)) continue
      ids.add(t.id)
      const was = laid.get(t.id)
      if (was && same(was, t)) continue
      if (was) { beds.drop(was); kept.delete(was); boxes.push(boxOf(was)) }
      const g = groundOf(t.kind, t.x, t.z, t.a)
      beds.house(g); kept.add(g); laid.set(t.id, g); boxes.push(boxOf(g))
    }
    for (const [id, g] of laid) if (!ids.has(id)) { beds.drop(g); kept.delete(g); laid.delete(id); boxes.push(boxOf(g)) }
    if (!quiet) for (const b of boxes) grown(b)
    return boxes.length > 0
  }
  return {
    group, lay,
    // animate: what is new comes up out of a cloud of dust
    sync(things, animate) {
      const on = new Set()
      for (const t of things) {
        if (!DRAWN.has(t.kind)) continue
        on.add(t.id)
        let o = shown.get(t.id)
        const fresh = !o
        if (fresh) {
          o = upgrade(t.kind)
          Object.assign(o.userData, { kind: 'thing', thing: t.id, id: t.kind })
          if (t.kind === 'p_marbella') o.userData.solids = [] // (a green is walked on)
          shown.set(t.id, o); group.add(o)
          // (a grill smokes, and its guests hop: update)
          if (t.kind === 'grill') o.userData.smokes = emit.add({ x: t.x, y: height(t.x, t.z) + o.userData.smoke, z: t.z, rate: 5, size: .5, grow: 2.6, life: 3, color: 0xcfcfcf, rise: 2, drift: .6, alpha: .5 })
        }
        if (fresh || !same(o.userData.at, t)) {
          o.userData.at = { x: t.x, z: t.z, a: t.a }
          o.position.set(t.x, height(t.x, t.z), t.z); o.rotation.y = t.a
          if (animate) emit.burst(t.x, o.position.y + 1, t.z, 20, { color: 0xa88a62, size: 4, grow: 9, life: 1.8, rise: 2, speed: 9 })
        }
        if (fresh) snow()
      }
      for (const [id, o] of shown) if (!on.has(id)) { group.remove(o); shown.delete(id); if (o.userData.smokes) emit.remove(o.userData.smokes); o.traverse(m => m.geometry?.dispose()) }
    },
    update(t, still) {
      if (!still) for (const o of shown.values()) if (o.userData.smokes) o.userData.guests.forEach((g, i) => { g.position.y = Math.max(0, Math.sin(t * 5 + i)) * .12 })
    },
    // the ground under them was drawn again: they stand on it as it is now
    get objects() { return [...shown.values()] },
  }
}
