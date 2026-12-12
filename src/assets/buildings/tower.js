// Kreppelby's office towers (three kinds), with glass that lights at night, and their slabs.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, cone, MAT, mesh, NIGHT_MATS } from '../../world/kit.js'

// ---------- Kreppelby's skyscrapers (the side quest) ----------
// glass that lights up at night (registered with the day cycle through NIGHT_MATS)
const towerGlass = standardMat({ color: 0x7fa6c2, metalness: .45, roughness: .18, emissive: 0xffd58a, emissiveIntensity: 0 })
NIGHT_MATS.push([towerGlass, 0, .55])
// a block of glass with white floor bands every 3.2 units, standing on y = 0 at (x, z)
function slab(w, d, h, { x = 0, y = 0, z = 0, band = 0xf2f2ee } = {}) {
  const parts = [part(box(w + .3, .6, d + .3), band, { x, y, z })]
  for (let f = 3.2; f < h - .5; f += 3.2) parts.push(part(box(w + .2, .35, d + .2), band, { x, y: y + f, z }))
  parts.push(part(box(w + .5, .8, d + .5), band, { x, y: y + h, z }))
  return parts
}
const glass = (w, d, h, x = 0, z = 0, y = 0) => { const m = new THREE.Mesh(box(w, h, d), towerGlass); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m }
function towerModel(k) {
  const g = new THREE.Group(), lamp = (h, x = 0) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.8, .8, .8), MAT.red); l.position.set(x, h, 0); g.add(l) }
  if (k === 0) {
    // Kreppelby Tower: a plain glass box, 22 floors
    g.add(glass(9, 9, 70), mesh(merge([...slab(9, 9, 70), part(box(4, 3, 4), 0x9aa3a8, { y: 70.8 })])))
    lamp(74.5)
  } else if (k === 1) {
    // Jackarby Trade Center: two towers
    for (const x of [-6.5, 6.5]) g.add(glass(8, 8, 84, x), mesh(merge(slab(8, 8, 84, { x }))))
    g.add(mesh(merge([part(box(.3, 9, .3), 0x777777, { x: -6.5, y: 84.8 })])))
    lamp(94.2, -6.5) // on top of the antenna, which stands on the west tower
  } else if (k === 2) {
    // Kreppelby Heights: stepped, with a golden crown
    g.add(glass(12, 10, 52), glass(9, 8, 26, 0, 0, 52), mesh(merge([...slab(12, 10, 52, { band: 0xe9dcc4 }), ...slab(9, 8, 26, { y: 52, band: 0xe9dcc4 }), part(cone(4.6, 9, 4), 0xe4b45c, { y: 78.8, ry: Math.PI / 4 })])))
    lamp(88.5)
  } else {
    // Burj Kreppelby: tapering tiers and a spire, the tallest thing on the board
    const tiers = [[13, 40], [10, 34], [7.5, 28], [5, 20], [3, 14]]
    let y = 0
    const parts = []
    for (const [w, h] of tiers) { g.add(glass(w, w, h, 0, 0, y)); parts.push(...slab(w, w, h, { y })); y += h }
    parts.push(part(cyl(.25, 1, 26, 8), 0xdfe4e6, { y }))
    g.add(mesh(merge(parts)))
    lamp(y + 26.5)
  }
  return g
}

export { slab, glass, towerModel }
