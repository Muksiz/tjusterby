// The whole simhall as meshes, room by room (issue #427): the shell, the lamps, the furniture and the plants, each room
// one mesh for each thing it is drawn with. Used by the game (world/bathworld.js) and by the light's bake
// (scripts/bathlight.js). A generator: a room a turn, so the loading screen lives.
import * as THREE from 'three/webgpu'
import { POOLS, ROOMS, ROOM_IDS } from '../../world/bathplan.js'
import { LAYER, Mesher, probeCoords } from './kit.js'
import { buildShell } from './shell.js'
import { buildFittings } from './fittings.js'
import { furnish } from './furniture.js'
import { plantUp } from './tropic.js'
import { aeroExtras } from './aero.js'
import { jungleExtras } from './jungle.js'
import { signGeometry } from './signs.js'

export function* buildModel(S, { water = null, low = false } = {}) {
  const mats = S.kinds ??= {
    wall: S.tiled(), floor: S.tiled({ floor: true }), basin: S.tiled({ basin: true }), thing: S.painted(), sunkThing: S.painted({ basin: true }), leaf: S.painted({ leafy: true }), card: S.foliage(),
    glow: S.glow(), glass: S.glass(),
  }
  const rooms = {}
  for (const id of ROOM_IDS) {
    const m = new Mesher(id), group = new THREE.Group()
    buildShell(m, id)
    buildFittings(m, id)
    const extra = furnish(m, id, low) ?? {}
    plantUp(m, id, low)
    if (id === 'aero') { const a = aeroExtras(S); for (const o of a.objects) { o.name ||= 'aero-own'; group.add(o) } extra.update = a.update; extra.dispose = a.dispose }
    if (id === 'djungel') { const a = jungleExtras(S); for (const o of a.objects) { o.name ||= 'jungle-own'; group.add(o) } extra.update = a.update; extra.dispose = a.dispose }
    const geos = m.finish(), meshes = {}
    for (const [k, g] of Object.entries(geos)) {
      const mesh = new THREE.Mesh(g, mats[k])
      mesh.name = `${id}-${k}`; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false
      if (LAYER[k]) mesh.layers.set(LAYER[k])
      if (k === 'glass') mesh.renderOrder = 2
      group.add(mesh); meshes[k] = mesh
    }
    const signs = signGeometry(id)
    if (signs) { probeCoords(signs, id); const mesh = new THREE.Mesh(signs, S.signs ??= S.sign()); mesh.name = `${id}-signs`; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; group.add(mesh) }
    const pools = POOLS.filter(p => p.room === id)
    if (water && pools.length) { const w = water.mesh(id === 'neon' ? [...pools, { outline: [[18.9, 23.4], [21.1, 23.4], [21.1, 24.2], [18.9, 24.2]], murk: 'rose', calm: .8, level: pools[0].level }] : pools, g => probeCoords(g, id)); w.matrixAutoUpdate = false; group.add(w); meshes.water = w }
    group.name = id
    rooms[id] = { id, group, meshes, extra, plan: ROOMS[id] }
    yield rooms
  }
  return rooms
}
