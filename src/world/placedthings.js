// What the player has put down on the map (src/tycoon/placed.js S.things), drawn: the upgrades' places. The ground is levelled under all of it, the sites' own buildings (sites.js) too, and
// nothing grows there (lay). models: one of each kind for the ghost too (placetool.js). index.js
import * as THREE from 'three/webgpu'
import { groundOf } from './placing.js'
import { UPGRADES, upgrade } from '../assets/buildings/upgrades.js'
import { dataCentre } from '../assets/buildings/dataCentre.js'
import { MODELS } from './vehicles.js'

const DRAWN = new Set(UPGRADES)

// a fresh one of kind, for the ghost: its own materials are not touched, as it is thrown away
export function modelOf(kind) {
  if (DRAWN.has(kind)) return upgrade(kind)
  if (kind === 'dc') return dataCentre('googol')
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
          Object.assign(o.userData, { kind: 'thing', id: t.kind })
          if (t.kind === 'p_marbella') o.userData.solids = [] // (a green is walked on)
          shown.set(t.id, o); group.add(o)
        }
        if (fresh || !same(o.userData.at, t)) {
          o.userData.at = { x: t.x, z: t.z, a: t.a }
          o.position.set(t.x, height(t.x, t.z), t.z); o.rotation.y = t.a
          if (animate) emit.burst(t.x, o.position.y + 1, t.z, 20, { color: 0xa88a62, size: 4, grow: 9, life: 1.8, rise: 2, speed: 9 })
        }
        if (fresh) snow()
      }
      for (const [id, o] of shown) if (!on.has(id)) { group.remove(o); shown.delete(id); o.traverse(m => m.geometry?.dispose()) }
    },
    // the ground under them was drawn again: they stand on it as it is now
    get objects() { return [...shown.values()] },
  }
}
