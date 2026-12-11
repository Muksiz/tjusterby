// Radio Gupi's mast on Teleberget.
import * as THREE from 'three/webgpu'
import { lerp } from '../../world/geo.js'
import { part, merge, box, MAT, mesh } from '../../world/kit.js'

// Radio Gupi on Teleberget (p_gupi): a lattice mast, three legs painted red and white in bands, tapering to the top,
// with dishes on its sides, an aviation light at the top and half way up (lit at night, MAT.red), on a concrete footing.
// The station's hut stands down on the flat at the hill's foot (gupiHut, SITES.gupiHut), a cable up to the mast on poles
const GUPI_H = 30
function gupiMast() {
  const g = new THREE.Group(), mast = new THREE.Group(), parts = [], hut = [], RED = 0xd23b2c, WHITE = 0xf1efe8, STEEL = 0x8c9196
  // a bar of thickness t from p to q
  const bar = (p, q, t, color) => {
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = d.length()
    const geo = box(len, t, t)
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()))
    geo.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)
    parts.push(part(geo, color))
  }
  const leg = (i, y) => { const r = lerp(2.6, .7, y / GUPI_H), a = i * Math.PI * 2 / 3 + .4; return [Math.cos(a) * r, y + .4, Math.sin(a) * r] }
  const N = 8, step = GUPI_H / N
  for (let k = 0; k < N; k++) {
    const y0 = k * step, y1 = y0 + step, c = k % 2 ? WHITE : RED
    for (let i = 0; i < 3; i++) {
      bar(leg(i, y0), leg(i, y1), .34, c)
      bar(leg(i, y1), leg((i + 1) % 3, y1), .14, STEEL)
      bar(leg(i, y0), leg((i + 1) % 3, y1), .1, STEEL)
    }
  }
  // the whip on top, the dishes, the concrete footing
  bar([0, GUPI_H + .4, 0], [0, GUPI_H + 6, 0], .22, RED)
  for (const [y, a] of [[17, .4], [22, 2.5], [12, 4.4]]) {
    const r = lerp(2.6, .7, y / GUPI_H) + .4, dish = new THREE.CylinderGeometry(1.1, .8, .35, 16).rotateZ(Math.PI / 2)
    dish.rotateY(-a); dish.translate(Math.cos(a) * r, y, Math.sin(a) * r); parts.push(part(dish, 0xe9e7e0))
  }
  hut.push(part(box(7, .6, 7), 0xa9a69c, { y: 0 }))
  mast.add(mesh(merge(parts))); g.add(mesh(merge(hut)), mast)
  // the aviation lights
  for (const y of [GUPI_H + 6.2, GUPI_H / 2]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.7, .7, .7), MAT.red); l.position.set(0, y, 0); mast.add(l) }
  // mast: hidden while it is on its way (bought after Hammars sank: game.js GUPI_LATE)
  return { group: g, mast }
}

export { gupiMast }
