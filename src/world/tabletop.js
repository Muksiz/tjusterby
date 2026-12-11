// What lies on the table beside the board, as if a game were in progress: two dice, play money and spare houses
// at the front right.
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { BOARD, rng } from './geo.js'
import { mesh, instanced } from './kit.js'

import { dieFace } from '../assets/tabletop/die.js'
import { note } from '../assets/tabletop/note.js'
import { houseGeo } from '../assets/tabletop/spareHouse.js'

// ---------- the table ----------
// table: the table's height
export function buildTabletop(L, scene, { table } = {}) {
  const props = new THREE.Group()
  scene.add(props)
  const { x1, z1 } = BOARD

  // dice, one showing five and one six
  const faces = [3, 4, 1, 6, 2, 5].map(dieFace) // +x, −x, +y, −y, +z, −z: opposite faces add up to seven
  const dieGeo = new RoundedBoxGeometry(8, 8, 8, 4, 1.2)
  for (const [x, z, rx, ry] of [[x1 - 88, z1 + 30, Math.PI / 2, .5], [x1 - 72, z1 + 41, Math.PI, -.35]]) {
    const d = new THREE.Mesh(dieGeo, faces)
    d.rotation.order = 'YXZ'; d.rotation.set(rx, ry, 0)
    d.position.set(x, table + 4, z); d.castShadow = d.receiveShadow = true
    props.add(d)
  }

  // play money: a pile of each note, and a few loose ones fanned out
  const edge = standardMat({ color: 0xeee8d8, roughness: .9 })
  const noteGeo = new THREE.BoxGeometry(30, .22, 15)
  const r = rng(77)
  for (const [i, [v, ink, tint]] of [[20, '#1f4f8a', '#cddcef'], [50, '#a4531a', '#f3d9bf'], [100, '#1f6b3d', '#cfe8d4']].entries()) {
    const face = standardMat({ map: note(v, ink, tint), roughness: .85 })
    const n = 9 + Math.floor(r() * 6), cx = x1 - 190 + i * 36, cz = z1 + 40 + (i % 2) * 6, items = []
    for (let k = 0; k < n; k++) items.push({ x: cx + r.range(-.6, .6), y: table + .11 + k * .23, z: cz + r.range(-.6, .6), ry: r.range(-.07, .07) + (i - 1) * .12 })
    if (i === 2) for (let k = 0; k < 3; k++) items.push({ x: cx + 14 + k * 6, y: table + .11 + k * .23, z: cz + 14 + k * 3, ry: -.5 + k * .35 })
    props.add(instanced(noteGeo, [edge, edge, face, face, edge, edge], items))
  }

  // spare houses, one knocked over
  const hg = houseGeo()
  for (const [x, z, ry, tipped] of [[x1 - 40, z1 + 26, .3, false], [x1 - 31, z1 + 33, -.2, false], [x1 - 46, z1 + 37, 1.1, false], [x1 - 26, z1 + 45, .6, true]]) {
    const h = mesh(hg)
    h.rotation.order = 'YXZ'; h.rotation.set(0, ry, tipped ? Math.PI / 2 : 0)
    h.position.set(x, table + (tipped ? 2.45 : 0), z)
    props.add(h)
  }

  return { props }
}
