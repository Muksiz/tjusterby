// Kungsporten's car park and the silage bales near Tjusterby. The models are in src/assets/ (buildings/kungsporten.js
// draws the stores, nature/bale.js the bales).
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'
import { rng } from './geo.js'
import { box, instanced, lotMesh, asphaltLot } from './kit.js'
import { baleGeo, baleMat } from '../assets/nature/bale.js'
import { TJ, ROAD_UP, KUNGS_LOT } from './land.js'
import { CAR_SIZE } from './vehicles.js'
import { carParts } from '../assets/vehicles/car.js'

// Kungsporten's car park in the site's frame (as KUNGS_LOT lays it out; its stores are drawn by places.js): up: how
// high its top is over the ground (as a road's surface), depth: how deep its slab goes, under uneven ground
export function kungsportenLot({ up = ROAD_UP, depth = 1.6 } = {}) {
  const r = rng(31), g = new THREE.Group()
  // the car park, under the winter's snow like the rest of the ground, with cars in two rows of bays sized for the road cars (carGeo, 4.2 by 1.9, at
  // full size): a back row by the stores and a front row by the road, an aisle between them where r14 comes in
  // (its top as high over the ground as a road's surface, land.js ROAD_UP: the way in (r14) meets its edge level)
  const lot = lotMesh(box(41, depth, 16.5), asphaltLot(standardMat({ color: 0x55595c, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), { shadow: false })
  lot.position.set(-3, up - depth, 5.65)
  g.add(lot)
  const { BAY, DEEP, X0 } = KUNGS_LOT
  const stripes = [], cars = []
  // (KUNGS_LOT.rows: [row centre, bays, which way a car nosed in faces]; the free bays are kept for the road cars that
  // come to park, traffic.js, the staff bays for the commuters who work at the stores, vehicles.js toWork, and the
  // front row's meet bays for the raggare's meetups)
  for (const [ri, [row, n, nose]] of KUNGS_LOT.rows.entries()) for (let k = 0; k <= n; k++) {
    // a painted line between bays, and (once per row) one across their far end, away from the aisle
    stripes.push({ x: X0 + k * BAY, y: up + .03, z: row, sx: .2, sy: .06, sz: DEEP })
    if (k === 0) stripes.push({ x: X0 + n * BAY / 2, y: up + .03, z: row - nose * (DEEP / 2 - .1), sx: n * BAY + .2, sy: .06, sz: .2 })
    if (k === n || r() < .35 || (ri === 0 && (KUNGS_LOT.free.includes(k) || KUNGS_LOT.staff.includes(k))) || (ri === 1 && (KUNGS_LOT.meet.includes(k) || KUNGS_LOT.free.includes(100 + k)))) continue
    const color = r.pick([0xd8d8d4, 0x2b2f33, 0x9aa3a8, 0x8f1d1d, 0x2f4f7a, 0xf4f4f2, 0x3e5a3a])
    // the road cars' model at the road cars' size: most parked nose in, away from the aisle (ry π/2 turns its nose to -z)
    const ry = (r() < .75 ? nose : -nose) * Math.PI / 2 + r.range(-.06, .06)
    cars.push({ x: X0 + (k + .5) * BAY + r.range(-.15, .15), y: up, z: row + r.range(-.25, .25), ry, s: CAR_SIZE, color })
  }
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), standardMat({ color: 0xe8e6df, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), stripes, { shadow: false }))
  g.add(carParts(cars))
  return g
}

// ---------- silage bales near Tjusterby: clickable ----------
// reach: how far from Tjusterby the fields with bales may be; taken(x, z): no bale there (the fields the tractors work)
export function buildBales(L, scene, { reach = 170, taken = () => false } = {}) {
  const r = rng(8), spots = []
  const dist = f => Math.hypot(f.x - TJ[0], f.z - TJ[1])
  const near = L.fields.filter(f => dist(f) < reach && !taken(f.x, f.z)).sort((a, b) => dist(a) - dist(b)).slice(0, 7)
  for (const f of near) {
    const n = r.int(3, 5), c = Math.cos(f.a), s = Math.sin(f.a)
    for (let k = 0; k < n; k++) {
      const u = r.range(-f.w / 2 + 4, f.w / 2 - 4), v = r.range(-f.d / 2 + 4, f.d / 2 - 4)
      const x = f.x + u * c - v * s, z = f.z + u * s + v * c
      if (taken(x, z) || spots.some(p => Math.hypot(p.x - x, p.z - z) < 4)) continue
      spots.push({ x, z, a: r() * 3, y: L.height(x, z) })
    }
  }
  const geo = baleGeo(), mat = baleMat()
  const im = new THREE.InstancedMesh(geo, mat, spots.length)
  im.castShadow = im.receiveShadow = true
  const o = new THREE.Object3D(), squash = new Float32Array(spots.length)
  const set = i => {
    const p = spots[i], k = squash[i]
    o.position.set(p.x, p.y + 1.45 * (1 - k * .25), p.z)
    o.rotation.set(0, p.a, 0)
    o.scale.set(1 + k * .25, 1 - k * .25, 1 + k * .15)
    o.updateMatrix()
    im.setMatrixAt(i, o.matrix)
  }
  spots.forEach((_, i) => set(i))
  im.name = 'bales'
  scene.add(im)
  return {
    mesh: im, spots,
    hit(i) { squash[i] = 1 },
    update(dt) {
      let any = false
      for (let i = 0; i < spots.length; i++) if (squash[i] > 0) { squash[i] = Math.max(0, squash[i] - dt * 6); set(i); any = true }
      if (any) im.instanceMatrix.needsUpdate = true
    },
  }
}
