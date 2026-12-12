// The rubbish truck, with its hatch.
import * as THREE from 'three/webgpu'
import { part, merge, box, MAT, mesh } from '../../world/kit.js'
import { GLASS, CHROME, wheels, lamps, vehicle } from './parts.js'
import { addBeams, sideMarkers } from './lights.js'
import { hubs, mirrors, grille, roofLamps, steps, addDetail, detailGeo } from './detail.js'

// the close-up detail (detail.js): the cab's mirrors, grille, roof lamps and steps, and the wheels' hubs (the old dump
// truck's cab and wheels, which the rubbish truck kept)
const cabDetailGeo = detailGeo([
  ...mirrors(4.55, 2.9, 1.3), ...grille(4.73, 1.45, 1.9, 4), ...roofLamps(4.6, 3.5, .9, 4), ...steps(4.4, .45, 1.25),
  ...hubs([3.4, -2.6, -4], 1.1, .6, .55),
])
// ---------- Lovisa's rubbish trucks (sopbil): a white cab, a green compactor body and its rear hatch, which swings up
// at Valkom while it tips (userData.hose, the open hatch, shown while unloading; userData.shut, the closed one, hidden) ----------
const SOP_GREEN = 0x3d8b45
const sopGeo = merge([
  part(box(2.6, 2.6, 2.6), 0xf4f4f2, { x: 3.4, y: .9 }), part(box(.2, 1.1, 2.3), GLASS, { x: 4.72, y: 2.2 }),
  part(box(.12, .9, .9), GLASS, { x: 3.4, y: 2.3, z: 1.31 }), part(box(.12, .9, .9), GLASS, { x: 3.4, y: 2.3, z: -1.31 }),
  part(box(.5, .3, 2.2), CHROME, { x: 4.75, y: 1 }), part(box(.5, .3, 1), 0xff8a1a, { x: 3.2, y: 3.5 }),
  part(box(9, .4, 1.8), 0x333333, { x: -.2, y: .7 }),
  part(box(5.9, 2.9, 2.6), SOP_GREEN, { x: -1.15, y: 1.1 }), part(box(5.92, .45, 2.62), 0xf4f4f2, { x: -1.15, y: 2.1 }),
  part(box(.3, .3, 2.62), 0x2a5e30, { x: 1.7, y: 3.7 }),
  ...wheels([3.4, -2.6, -4], 1.1, .6, .55),
])
const sopHatch = open => part(new THREE.BoxGeometry(.5, 2.8, 2.5).translate(-.25, -1.4, 0), 0x2f6e37, { x: -4.1, y: 4, rz: open ? -1.15 : 0 })
const sopShutGeo = merge([sopHatch(false)]), sopOpenGeo = merge([sopHatch(true), part(box(1.4, .5, 1.8), 0x6b6a5e, { x: -5.4, y: 0 })])
export const sopbil = () => {
  const g = vehicle(sopGeo, lamps(4.75, -4.62, .85, 1.1)), shut = mesh(sopShutGeo, MAT.vc), open = mesh(sopOpenGeo, MAT.vc)
  open.visible = false; g.add(shut, open); addBeams(g, 4.75, .85, 1.1)
  g.userData.hose = open; g.userData.shut = shut
  addDetail(g, cabDetailGeo)
  sideMarkers(g, [[g, [[4.4, .3]], 1.33], [g, [[1.2, .5], [-.9, .5]], 1.32]])
  return g
}
