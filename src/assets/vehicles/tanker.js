// The articulated tanker: a tractor unit and a tank trailer hinged at the kingpin, with its delivery hose.
import * as THREE from 'three'
import { part, merge, box, cyl, MAT, mesh } from '../../world/kit.js'
import { BLACK, GLASS, CHROME, wheels, lamps, vehicle } from './parts.js'
import { addBeams, sideMarkers } from './lights.js'
import { hubs, mirrors, grille, roofLamps, steps, fuelTank, addDetail, detailGeo } from './detail.js'

// The tankers are articulated (a semi-trailer): a tractor unit, and the tank on a trailer hinged at the fifth wheel,
// KINGPIN ahead of the middle, that follows it round the bends (userData.trailer, swung by `articulate`). The trailer's
// geometry is drawn in the truck's own frame and moved back by KINGPIN, so it pivots about the kingpin
const KINGPIN = 1.3, TRAILER_AXLE = -4.15 - KINGPIN
const cabGeo = color => merge([
  part(box(2.6, 2.8, 2.5), color, { x: 3.8, y: .9 }), part(box(.2, 1.1, 2.2), GLASS, { x: 5.1, y: 2.3 }),
  part(box(2.4, .6, 2.4), color, { x: 3.7, y: 3.7 }), part(box(.25, .6, 2.6), CHROME, { x: 5.12, y: 1.1 }),
  part(box(4.4, .4, 1.4), 0x333333, { x: 2.6, y: .7 }), // the tractor's chassis
  part(cyl(.75, .75, .12, 14), 0x222222, { x: KINGPIN, y: 1.02 }), // the fifth wheel
  part(cyl(.12, .12, 1.8, 6), CHROME, { x: 2.35, y: 2.6, z: -1 }), // the exhaust stack behind the cab
  ...[.55, 2.05].map(x => part(box(.12, .7, 2.3), BLACK, { x, y: .3 })), // mudflaps behind the axles
  ...wheels([3.8, 1.3], 1.05, .55, .5),
])
const semiTankGeo = color => {
  const g = merge([
    // the tank, from just behind the cab to the back, on the trailer's chassis
    part(new THREE.CylinderGeometry(1.2, 1.2, 6.6, 16), 0xd7dbde, { x: -2, y: 2.35, rz: Math.PI / 2 }),
    part(box(5.8, .25, .6), 0x9aa0a3, { x: -2, y: 3.45 }),
    part(new THREE.CylinderGeometry(1.22, 1.22, .35, 16), color, { x: -5.15, y: 2.35, rz: Math.PI / 2 }),
    part(new THREE.CylinderGeometry(1.22, 1.22, .35, 16), color, { x: 1.15, y: 2.35, rz: Math.PI / 2 }),
    part(box(6.6, .35, 1.5), 0x333333, { x: -2.2, y: .95 }),
    part(box(.5, .4, 1.5), 0x555555, { x: -3.4, y: 1.05 }),
    // the landing legs, wound up, under its front
    ...[1, -1].map(sd => part(box(.18, .8, .18), 0x555555, { x: -.3, y: .7, z: sd * .65 })),
    // the rear bumper, which carries the tail lights, and mudflaps behind the back wheels
    part(box(.3, .45, 2.3), 0x333333, { x: -5.4, y: .75 }),
    // the side guards between the landing legs and the wheels, which carry the side marker lamps
    ...[1, -1].map(sd => part(box(3.5, .14, .06), 0x2a2a2a, { x: -1.15, y: .75, z: sd * 1.2 })),
    part(box(.1, .7, .6), BLACK, { x: -5.15, y: .25, z: .85 }), part(box(.1, .7, .6), BLACK, { x: -5.15, y: .25, z: -.85 }),
    ...wheels([-3.6, -4.7], 1.05, .55, .5),
  ])
  g.translate(-KINGPIN, 0, 0)
  return g
}
const truckLamps = lamps(5.15, -5.6, .8, .8)
truckLamps.rear.translate(-KINGPIN, 0, 0)
// all tankers (diesel from Sköldvik), so they don't get mixed up with Box Schakt's dump trucks: the cab in the haulier's colour, the tank's ends to match
const TANKER_PAINT = [0xf4f4f2, 0x3a8a4a, 0x6a6e72, 0xe4b45c]
const truckGeos = TANKER_PAINT.map(c => ({ cab: cabGeo(c), tank: semiTankGeo(c === 0xf4f4f2 ? 0x2f6fb3 : c) }))
// the delivery hose (userData.hose, shown while it unloads): from the tank's right side down to the lids on the ground
const hoseGeo = merge([part(cyl(.1, .1, 2.3, 8), 0x1d1f21, { x: -1.5, y: 1.4, z: 1.2, rx: 2.164 }), part(box(.4, .4, .4), 0x9aa0a3, { x: -1.5, y: 1.25, z: 1.25 })])
hoseGeo.translate(-KINGPIN, 0, 0)
// the close-up detail (detail.js): the cab's mirrors, grille, roof lamps, steps and fuel tank and its wheels' hubs; the
// trailer's bands round the tank, the ladder at its back and its hubs (in the trailer's frame)
const cabDetail = detailGeo([
  ...mirrors(4.95, 3, 1.25), ...grille(5.13, 1.8, 1.7, 3), ...roofLamps(4.85, 4.3, .9, 5), ...steps(4.75, .45, 1.2),
  ...fuelTank(1.95, 3.15, .75, .95), ...hubs([3.8, 1.3], 1.05, .55, .5),
])
const tankDetail = (() => {
  const g = detailGeo([
    ...[-.4, -3.6].map(x => part(new THREE.CylinderGeometry(1.24, 1.24, .12, 20), 0x6a6e72, { x, y: 2.35, rz: Math.PI / 2 })),
    ...[1, -1].map(sd => part(box(.06, 2.2, .06), 0x6a6e72, { x: -5.36, y: 1.3, z: sd * .3 })),
    ...[1.5, 1.9, 2.3, 2.7, 3.1].map(y => part(box(.06, .05, .6), 0x6a6e72, { x: -5.36, y })),
    ...hubs([-3.6, -4.7], 1.05, .55, .5),
  ])
  g.translate(-KINGPIN, 0, 0)
  return g
})()
export const lastbil = i => {
  const G = truckGeos[i % truckGeos.length], g = vehicle(G.cab)
  g.add(new THREE.Mesh(truckLamps.front, MAT.ledLamp)) // (the tail lights are on the trailer)
  addBeams(g, 5.15, .8, .8)
  const trailer = new THREE.Group(); trailer.position.x = KINGPIN
  const hose = mesh(hoseGeo, MAT.vc)
  trailer.add(mesh(G.tank, MAT.vcShiny), new THREE.Mesh(truckLamps.rear, MAT.red), hose)
  hose.visible = false; g.add(trailer)
  g.userData.hose = hose; g.userData.trailer = trailer
  // the side marker lamps: one low on the cab, three along the trailer's side guards and one by its tail
  addDetail(g, cabDetail); addDetail(trailer, tankDetail)
  sideMarkers(g, [[g, [[4.7, .25]], 1.28], [trailer, [.4, -1.15, -2.7].map(x => [x - KINGPIN, .75]), 1.24], [trailer, [[-5.3 - KINGPIN, .75]], 1.17]])
  return g
}

export { KINGPIN, TRAILER_AXLE }
