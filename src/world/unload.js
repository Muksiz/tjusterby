// Scenery let go of (index.js: the board the player is not on; trip.js: the road behind). What three holds for it on the
// GPU is freed, and its render objects with it, which otherwise keep every mesh that ever used a shared material in
// memory. What is freed can be drawn again: three sends it anew, as if seen for the first time. No DOM.

const texturesOf = (m, add) => { for (const v of Object.values(m)) if (v?.isTexture) add(v) }
// all the geometries and textures in use under roots
export function held(roots) {
  const out = new Set(), mats = new Set()
  for (const r of roots) r.traverse(o => {
    if (o.geometry) out.add(o.geometry)
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && !mats.has(m)) { mats.add(m); texturesOf(m, t => out.add(t)) }
  })
  return out
}
// a mesh out of the scene for good, its geometry freed or kept by whoever owns it
export const dropMesh = o => { o.removeFromParent(); o.dispatchEvent({ type: 'dispose' }) }
// Frees everything under roots, a few objects at a time (slices.js), but for what is in kept (held(): things still drawn
// elsewhere, which would not notice a texture gone). textures: theirs too. Returns the materials seen
export function* freeSteps(roots, { kept = new Set(), textures = true } = {}) {
  const all = [], mats = new Set(), done = new Set()
  for (const r of roots) r.traverse(o => { if (o.geometry) all.push(o) })
  const free = x => { if (!kept.has(x) && !done.has(x)) { done.add(x); x.dispose() } }
  let n = 0
  for (const o of all) {
    free(o.geometry)
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && !mats.has(m)) { mats.add(m); if (textures) texturesOf(m, free) }
    if (o.isInstancedMesh) o.dispose(); else o.dispatchEvent({ type: 'dispose' })
    if (++n % 16 === 0) yield
  }
  return mats
}
