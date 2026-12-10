// Loads and drops the realistic-scale map's tiles as the camera moves (issue #89). A tile on show is a group in
// the scene that each layer (the ground, the roads, the buildings, the trees…) has added its part to.
import * as THREE from 'three'
import { tilesNear } from '../map/ground.js'

// how far round the point the camera looks at tiles are shown, by the camera's distance from it: nothing from the
// whole-board view (the coarse ground alone), a wide ring from the middle distance, less right down at street level
export function showRadius(dist) {
  if (dist > 9000) return 0
  return Math.max(900, Math.min(3200, dist * 1.5 + 500))
}

export function createTiles(map, scene, layers) {
  const shown = new Map() // key -> ctx
  const building = new Set()
  const queue = []
  let want = new Set(), last = { x: NaN, z: NaN, r: -1 }

  function dispose(ctx) {
    for (const l of layers) l.dispose?.(ctx)
    scene.remove(ctx.group)
    // (what several tiles share, such as the water's sheet and material, is marked userData.shared and kept)
    ctx.group.traverse(o => {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose()
      for (const m of [].concat(o.material || [])) if (!m.userData.shared) { m.map?.dispose(); m.dispose() }
    })
  }
  async function make({ ix, iz, key }) {
    building.add(key)
    try {
      const data = await map.loadAround(ix, iz)
      if (!data || !want.has(key) || shown.has(key)) return
      const ctx = { ix, iz, key, data, group: new THREE.Group() }
      ctx.group.name = 'tile ' + key
      for (const l of layers) l.build(ctx)
      scene.add(ctx.group)
      shown.set(key, ctx)
    } finally { building.delete(key) }
  }

  return {
    shown,
    // the ground as drawn at a point, if its tile is on show (else null)
    groundAt(x, z) { const c = shown.get(Math.floor(x / 1000) + '_' + Math.floor(z / 1000)); return c?.groundAt ? c.groundAt(x, z) : null },
    // call every frame: (x, z) is where the camera looks, dist how far away it is
    update(x, z, dist) {
      const r = showRadius(dist)
      if (Math.hypot(x - last.x, z - last.z) > 60 || r !== last.r) {
        last = { x, z, r }
        const list = r ? tilesNear(x, z, r, map.exists) : []
        want = new Set(list.map(t => t.key))
        queue.length = 0
        for (const t of list) if (!shown.has(t.key) && !building.has(t.key)) queue.push(t)
        // drop what is well out of reach
        const keep = new Set((r ? tilesNear(x, z, r + 1200, map.exists) : []).map(t => t.key))
        for (const [k, ctx] of shown) if (!keep.has(k)) { dispose(ctx); shown.delete(k) }
      }
      for (const ctx of shown.values()) for (const l of layers) l.update?.(ctx, x, z)
      // one tile a frame, nearest first
      if (queue.length && building.size < 2) make(queue.shift())
      return queue.length + building.size
    },
  }
}
