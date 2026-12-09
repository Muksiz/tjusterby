// Borgå, Tjusterby, the villages, Sköldvik refinery, silage bales.
import * as THREE from 'three'
import { BORGA, REF, RIVER_DEFS, LABELS, HAMLETS } from '../data.js'
import { BOARD, rng, inPoly, lerp } from './geo.js'
import { part, merge, box, cyl, cone, gable, MAT, mesh, instanced, signMesh, lotMesh } from './kit.js'
import { SITES, TJ, ROAD_UP, KUNGS_LOT } from './land.js'
import { carGeo, CAR_SIZE } from './vehicles.js'

// ---------- wall textures (window patterns) ----------
function wallTextures(kind) {
  const W = 128, H = 64
  const c = document.createElement('canvas'), e = document.createElement('canvas')
  c.width = e.width = W; c.height = e.height = H
  const g = c.getContext('2d'), ge = e.getContext('2d')
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H)
  const win = (x, y, w, h, frame, lit) => {
    g.fillStyle = frame; g.fillRect(x - 2, y - 2, w + 4, h + 4)
    g.fillStyle = '#3b4a55'; g.fillRect(x, y, w, h)
    g.fillStyle = 'rgba(190,225,240,.35)'; g.fillRect(x, y, w, h * .45)
    g.fillStyle = frame; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h / 2 - 1, w, 2)
    if (lit) { ge.fillStyle = '#ffcf7a'; ge.fillRect(x, y, w, h) }
  }
  if (kind === 'house') {
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, W, H)
    for (let y = 4; y < H; y += 6) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, y, W, 1) }
    win(18, 20, 18, 22, '#fbfbf8', true); win(92, 20, 18, 22, '#fbfbf8', false)
    g.fillStyle = '#6a5040'; g.fillRect(56, 26, 16, 38)
    ge.fillStyle = '#000'
  } else if (kind === 'red') {
    g.fillStyle = '#9e2b22'; g.fillRect(0, 0, W, H)
    for (let x = 0; x < W; x += 5) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, 0, 1, H) }
    g.fillStyle = '#f3efe6'; g.fillRect(0, 0, 7, H); g.fillRect(W - 7, 0, 7, H); g.fillRect(0, 0, W, 4)
    win(22, 20, 16, 20, '#f3efe6', true); win(90, 20, 16, 20, '#f3efe6', true)
    g.fillStyle = '#5e3427'; g.fillRect(56, 28, 16, 36)
  } else if (kind === 'block') {
    g.fillStyle = '#efece6'; g.fillRect(0, 0, W, H)
    for (let f = 0; f < 4; f++) for (let k = 0; k < 6; k++) {
      const x = 8 + k * 20, y = 5 + f * 15
      g.fillStyle = '#44525c'; g.fillRect(x, y, 12, 9)
      g.fillStyle = 'rgba(190,225,240,.3)'; g.fillRect(x, y, 12, 4)
      if ((f * 7 + k * 3) % 5 < 3) { ge.fillStyle = (f + k) % 3 ? '#ffd38a' : '#cfe4ff'; ge.fillRect(x, y, 12, 9) }
    }
  } else if (kind === 'barn') {
    g.fillStyle = '#8f2a21'; g.fillRect(0, 0, W, H)
    for (let x = 0; x < W; x += 6) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 1.5, H) }
    g.fillStyle = '#f3efe6'; g.fillRect(40, 18, 48, 46); g.fillStyle = '#7a241c'; g.fillRect(44, 22, 40, 42)
    g.strokeStyle = '#f3efe6'; g.lineWidth = 3; g.beginPath(); g.moveTo(44, 22); g.lineTo(84, 64); g.moveTo(84, 22); g.lineTo(44, 64); g.stroke()
  }
  const t = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e)
  t.colorSpace = te.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return [t, te]
}

export const windowMats = []
export function wallMat(kind) {
  const [map, em] = wallTextures(kind)
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: .85 })
  windowMats.push(m)
  return m
}

// Buildings collected as plain records, then drawn as a few instanced meshes
const CROWN = [2.7, 2.6, 2.3], FILLER = .7
export class Builder {
  // trees: the board's trees ({ x, z, s }), planted before the buildings: no building stands where one grows
  constructor(L, trees = []) {
    this.L = L; this.list = []; this.occ = []
    this.trees = new Map()
    for (const t of trees) { const k = `${Math.floor(t.x / 10)},${Math.floor(t.z / 10)}`; if (!this.trees.has(k)) this.trees.set(k, []); this.trees.get(k).push(t) }
  }
  // does a tree stand on the footprint, or its leaves reach over it? (its crown's radius by kind, as nature.js draws
  // them: spruce, pine, birch)
  treeOn(x, z, w, d, a = 0) {
    const c = Math.cos(a), s = Math.sin(a), reach = Math.hypot(w, d) / 2 + 3
    for (let i = Math.floor((x - reach) / 10); i <= Math.floor((x + reach) / 10); i++) for (let j = Math.floor((z - reach) / 10); j <= Math.floor((z + reach) / 10); j++) {
      for (const t of this.trees.get(`${i},${j}`) ?? []) {
        const dx = t.x - x, dz = t.z - z, u = dx * c - dz * s, v = dx * s + dz * c, rr = (CROWN[t.kind] ?? 2.7) * (t.s ?? 1)
        if (Math.abs(u) < w / 2 + rr && Math.abs(v) < d / 2 + rr) return true
      }
    }
    return false
  }
  free(x, z, rad) { return !this.occ.some(([ox, oz, or]) => Math.hypot(ox - x, oz - z) < (or + rad) * .9) }
  // the whole footprint, at most 3 units between the points tried, inside the board, on dry land, clear of the rivers, Östbanan and the
  // roads (a unit off their edge; a road bending past a long block's corner would slip between fewer points)
  dry(x, z, w, d, a = 0) {
    const c = Math.cos(a), s = Math.sin(a), L = this.L, nu = Math.max(2, Math.ceil(w / 3)), nv = Math.max(2, Math.ceil(d / 3))
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu - .5, v = j / nv - .5
      const px = x + u * w * c + v * d * s, pz = z - u * w * s + v * d * c // as rotation.y = a turns it
      if (px < BOARD.x0 + 3 || px > BOARD.x1 - 3 || pz < BOARD.z0 + 3 || pz > BOARD.z1 - 3 || L.isWater(px, pz) || L.sdf(px, pz) < 1.5 || L.riverD(px, pz) < 10 || L.height(px, pz) < .3 || L.railD(px, pz) < 6.5 || L.roadD(px, pz) < 1 || L.onHill(px, pz)) return false
    }
    return !this.treeOn(x, z, w, d, a)
  }
  // (and none on the map's hills: L.onHill, nor where a tree grows: treeOn)
  // returns null (and builds nothing) where the house would stand in the water. The filler houses, blocks and barns are
  // built at FILLER of the size asked for (footprint, height and roof), on the spot asked for
  add(b) {
    b.w *= FILLER; b.d *= FILLER; b.h *= FILLER; if (b.rh !== undefined) b.rh *= FILLER
    if (!this.dry(b.x, b.z, b.w, b.d, b.a)) return null
    const g = this.L.height(b.x, b.z)
    b.y = g
    this.list.push(b)
    this.occ.push([b.x, b.z, Math.hypot(b.w, b.d) / 2])
    return b
  }
  build(scene) {
    const kinds = { house: wallMat('house'), red: wallMat('red'), block: wallMat('block'), barn: wallMat('barn') }
    const flatRoof = new THREE.MeshStandardMaterial({ color: 0x5f6366, roughness: .9 })
    const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)
    for (const [k, mat] of Object.entries(kinds)) {
      const items = this.list.filter(b => b.kind === k)
      if (!items.length) continue
      const im = instanced(unit, [mat, mat, flatRoof, flatRoof, mat, mat], items.map(b => ({
        x: b.x, y: b.y - 1.4, z: b.z, ry: b.a, sx: b.w, sy: b.h + 1.4, sz: b.d, color: b.wall ?? 0xffffff,
      })))
      scene.add(im)
    }
    const roofed = this.list.filter(b => b.roof !== undefined)
    const roofs = instanced(gable(1, 1, 1, .07), new THREE.MeshStandardMaterial({ roughness: .75, flatShading: true }), roofed.map(b => ({
      x: b.x, y: b.y + b.h, z: b.z, ry: b.a, sx: b.w, sy: b.rh ?? b.d * .55, sz: b.d, color: b.roof,
    })))
    scene.add(roofs)
    // chimneys on some houses
    const ch = roofed.filter((b, i) => b.kind !== 'barn' && i % 3 === 0)
    scene.add(instanced(box(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x8a5a48, roughness: .9 }), ch.map(b => {
      const c = Math.cos(b.a), s = Math.sin(b.a), u = b.w * .25, v = b.d * .18
      return { x: b.x + u * c + v * s, y: b.y + b.h + .2 * FILLER, z: b.z - u * s + v * c, ry: b.a, sx: .9 * FILLER, sy: (b.rh ?? b.d * .55) * .9 + .6 * FILLER, sz: .9 * FILLER }
    })))
  }
}

function cathedral(L) {
  const [x, z] = SITES.cathedral
  const g = new THREE.Group()
  const stone = 0xf1ece0, roofC = 0x3a3d41
  const body = merge([
    part(box(30, 10, 13), stone, { y: -2 }),
    part(gable(30, 13, 12, .4), roofC, { y: 8 }),
    part(box(8, 8, 15), stone, { x: 9, y: -2, ry: Math.PI / 2 }),
    part(box(6, 13, 6), stone, { x: -17, y: -2 }),
    part(cone(4.8, 9, 4), roofC, { x: -17, y: 11, ry: Math.PI / 4 }),
    part(box(1.2, 4.6, .3), 0x5a4a3a, { x: -17, y: -1.8, z: 3.05 }),
    ...[-9, -3, 3, 9].map(u => part(box(1.4, 3.6, .3), 0x4c6a8a, { x: u, y: 2.5, z: 6.55 })),
    ...[-9, -3, 3, 9].map(u => part(box(1.4, 3.6, .3), 0x4c6a8a, { x: u, y: 2.5, z: -6.55 })),
    part(box(6.5, 9, .4), stone, { x: 15.2, y: 8, rx: 0 }),
  ])
  g.add(mesh(body))
  // separate bell tower
  const bell = merge([
    part(box(6, 11, 6), 0xf4f0e6, { y: -2 }),
    part(cone(4.8, 8, 4), roofC, { y: 9, ry: Math.PI / 4 }),
    part(cyl(.15, .15, 4, 4), 0x333333, { y: 16.5 }),
    part(box(2.4, .25, .25), 0x333333, { y: 19 }),
    part(box(1.8, 2.4, .3), 0x2e2a26, { y: 5, z: 3.05 }),
  ])
  const bt = mesh(bell); bt.position.set(-24, 0, 14)
  g.add(bt)
  g.position.set(x, L.height(x, z), z)
  g.rotation.y = .12
  return g
}

function manor(L) {
  const [x, z] = SITES.manor
  const g = merge([
    part(box(16, 7.5, 9), 0xe9c35a, { y: -1.5 }),
    part(box(.6, 7.5, 9.2), 0xfbf8ef, { x: -8, y: -1.5 }), part(box(.6, 7.5, 9.2), 0xfbf8ef, { x: 8, y: -1.5 }),
    part(gable(16, 9, 5, .5), 0x2f2b2a, { y: 6 }),
    ...[-5.5, -2, 2, 5.5].map(u => part(box(1.4, 2, .2), 0x3b4a55, { x: u, y: 2.2, z: 4.55 })),
    ...[-5.5, 5.5].map(u => part(box(1.4, 2, .2), 0x3b4a55, { x: u, y: -.6 + 1.5, z: 4.55 })),
    part(box(2, 3.2, .2), 0x6a5040, { y: 0, z: 4.6 }),
    part(box(4, .4, 2.4), 0xfbf8ef, { y: 3, z: 5.6 }),
    part(cyl(.18, .18, 3, 6), 0xfbf8ef, { x: -1.7, y: 0, z: 6.5 }), part(cyl(.18, .18, 3, 6), 0xfbf8ef, { x: 1.7, y: 0, z: 6.5 }),
    part(box(1.1, 3, 1.1), 0xfbf8ef, { x: 4, y: 9.5 }),
  ])
  const m = mesh(g)
  m.position.set(x, L.height(x, z), z)
  m.rotation.y = -.04
  return m
}

// Kungsporten: big-box stores and a car park facing the E18, with a pylon sign for the motorway
function kungsporten(L) {
  const [x, z] = SITES.kungsporten, r = rng(31)
  const g = new THREE.Group()
  // stores along the back, their fronts at local z = -2.6; [x, width, depth, height, wall, fascia, sign, sign colour]
  // (Motonet, the car-parts store, at the east end; the site is boxed in by roads: Biltema's (r13) to the west, the way in (r14) to the east, Kungsvägen behind)
  const F = -2.6
  const stores = [
    [-12.3, 14.6, 10.5, 7.5, 0xe9e6df, 0xd63f2e, 'KORVKUNGEN', '#fff'],
    [2.1, 13.6, 10.5, 6.9, 0xd9d2c4, 0x2f6fb3, 'BYGG-BOSSE', '#fff'],
    [13.3, 7.6, 9, 5.6, 0xe4e7ea, 0x1f3f8f, 'MOTONET', '#fff'],
  ]
  const parts = []
  for (const [sx, w, d, h, wall, fascia] of stores) {
    parts.push(
      part(box(w, h + 1.5, d), wall, { x: sx, y: -1.5, z: F - d / 2 }),
      part(box(w + .2, .3, d + .2), 0x7c7f80, { x: sx, y: h - .1, z: F - d / 2 }),
      part(box(w + .3, 1.5, .3), fascia, { x: sx, y: h - 1.25, z: F }),
      part(box(w * .9, .25, 2.1), fascia, { x: sx, y: 3.1, z: F + .95 }),
    )
  }
  // Motonet's tyres out front, in stacks by its door
  for (const [tx, tz, n] of [[10.6, -1.7, 4], [11.5, -1.7, 3], [16.2, -1.7, 5]]) for (let i = 0; i < n; i++) parts.push(part(cyl(.42, .42, .28, 10), 0x1d1f21, { x: tx, y: ROAD_UP + i * .28, z: tz }))
  // the pylon sign by the motorway, in the car park's front corner, and the lamp posts down the aisle
  parts.push(part(box(.6, 12, .6), 0x5d6468, { x: 13.6, z: 12.6 }), part(box(.6, 12, .6), 0x5d6468, { x: 16.4, z: 12.6 }))
  const lamps = [[-14.6, 13.6], [-3.8, 13.6], [7, 13.6]] // (on the lines between the front row's bays, at their far end)
  for (const [lx, lz] of lamps) parts.push(part(box(.25, 6, .25), 0x5d6468, { x: lx, z: lz }))
  g.add(mesh(merge(parts)))
  // shop windows and lamps that light up at night
  for (const [sx, w] of stores) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(w * .8, 2.4), MAT.glass); gl.position.set(sx, 1.4, F + .05); g.add(gl) }
  for (const [lx, lz] of lamps) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.1, .3, .55), MAT.lamp); l.position.set(lx, 6, lz); g.add(l) }
  for (const [sx, w, , h, , fascia, text, fg] of stores) {
    const sign = signMesh(text, w * .8, 1.3, { w: 512, h: 80, bg: '#' + fascia.toString(16).padStart(6, '0'), fg, font: '800 56px Rubik, sans-serif' })
    sign.position.set(sx, h - .55, F + .2)
    g.add(sign)
  }
  const pylon = signMesh('KUNGSPORTEN\nKUNINKAANPORTTI', 5.6, 2.8, { w: 512, h: 256, bg: '#16221d', fg: '#f3d38a', font: '800 44px Rubik, sans-serif', border: '#f3d38a', double: true, shadow: true })
  pylon.position.set(15, 10.4, 12.95)
  g.add(pylon)
  // the car park, ploughed in winter, with cars in two rows of bays sized for the road cars (carGeo, 4.2 by 1.9, at
  // full size): a back row by the stores and a front row by the road, an aisle between them where r14 comes in
  const clear = m => { m.userData.noSnow = true; return m }
  // (its top as high over the ground as a road's surface, land.js ROAD_UP: the way in (r14) meets its edge level)
  const lot = lotMesh(box(38, 1.6, 16.5), clear(new THREE.MeshStandardMaterial({ color: 0x55595c, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), { shadow: false })
  lot.position.set(-1.5, ROAD_UP - 1.6, 5.65)
  g.add(lot)
  const { BAY, DEEP, X0 } = KUNGS_LOT
  const stripes = [], cars = []
  // (KUNGS_LOT.rows: [row centre, bays, which way a car nosed in faces]; the free bays are kept for the road cars that
  // come to park, traffic.js, and the front row's meet bays for the raggare's meetups)
  for (const [ri, [row, n, nose]] of KUNGS_LOT.rows.entries()) for (let k = 0; k <= n; k++) {
    // a painted line between bays, and (once per row) one across their far end, away from the aisle
    stripes.push({ x: X0 + k * BAY, y: ROAD_UP + .03, z: row, sx: .2, sy: .06, sz: DEEP })
    if (k === 0) stripes.push({ x: X0 + n * BAY / 2, y: ROAD_UP + .03, z: row - nose * (DEEP / 2 - .1), sx: n * BAY + .2, sy: .06, sz: .2 })
    if (k === n || r() < .35 || (ri === 0 && KUNGS_LOT.free.includes(k)) || (ri === 1 && (KUNGS_LOT.meet.includes(k) || KUNGS_LOT.free.includes(100 + k)))) continue
    const color = r.pick([0xd8d8d4, 0x2b2f33, 0x9aa3a8, 0x8f1d1d, 0x2f4f7a, 0xf4f4f2, 0x3e5a3a])
    // the road cars' model at the road cars' size: most parked nose in, away from the aisle (ry π/2 turns its nose to -z)
    const ry = (r() < .75 ? nose : -nose) * Math.PI / 2 + r.range(-.06, .06)
    cars.push({ x: X0 + (k + .5) * BAY + r.range(-.15, .15), y: ROAD_UP, z: row + r.range(-.25, .25), ry, s: CAR_SIZE, color })
  }
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), clear(new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), stripes, { shadow: false }))
  g.add(instanced(carGeo, MAT.vcShiny, cars))
  g.position.set(x, L.height(x, z), z)
  g.rotation.y = SITES.kungsA
  return g
}

function refinery(L, scene, emit) {
  const r = rng(3), tanks = [], tops = []
  for (let x = 176; x < 350; x += 15) for (let z = 494; z < 608; z += 14) {
    const xx = x + r.range(-2, 2), zz = z + r.range(-2, 2)
    if (!(inPoly(xx, zz, REF) && inPoly(xx - 10, zz, REF) && inPoly(xx + 10, zz, REF) && r() > .22 && !(xx > 280 && xx < 322 && zz < 524))) continue
    if (L.sdf(xx, zz) < 9 || L.roadD(xx, zz) < 8 || Math.hypot(xx - 250, zz - 505) < 12 || Math.hypot(xx - 236, zz - 513) < 15 || Math.hypot(xx - 322, zz - 498) < 10) continue
    const rad = r.range(4.2, 6.6), h = r.range(4.5, 7.5), y = L.height(xx, zz)
    tanks.push({ x: xx, y: y - .5, z: zz, sx: rad, sz: rad, sy: h + .5, color: r.pick([0xf2f3f1, 0xe9ecec, 0xdfe4e6]) })
    tops.push({ x: xx, y: y + h, z: zz, sx: rad * 1.02, sz: rad * 1.02, sy: .6, color: 0xc7cdd1 })
  }
  scene.add(instanced(cyl(1, 1, 1, 20), new THREE.MeshStandardMaterial({ roughness: .3, metalness: .3 }), tanks))
  scene.add(instanced(new THREE.CylinderGeometry(.85, 1, 1, 20).translate(0, .5, 0), new THREE.MeshStandardMaterial({ roughness: .5 }), tops))
  // process units: distillation columns, cracker, pipe racks
  const proc = []
  const y0 = L.height(300, 508)
  for (const [x, z, h, rr] of [[292, 516, 30, 1.6], [301, 511, 36, 2], [310, 518, 26, 1.4], [318, 508, 22, 2.6], [287, 506, 18, 1.2]]) {
    proc.push(part(cyl(rr, rr, h, 12), 0xc9cfd2, { x: x - 300, z: z - 508 }))
    proc.push(part(cyl(rr * 1.05, rr * 1.05, 1.2, 12), 0xd63f2e, { x: x - 300, z: z - 508, y: h - 1.2 }))
    for (let k = 4; k < h - 2; k += 5) proc.push(part(cyl(rr * 1.25, rr * 1.25, .35, 12), 0x8f989d, { x: x - 300, z: z - 508, y: k }))
  }
  proc.push(part(box(30, 6, 12), 0xa9b2b6, { x: -2, z: -2, y: -1 }))
  proc.push(part(box(34, 1, 2), 0x6f787c, { x: -2, z: 8, y: 7 }), part(box(2, 7, 2), 0x6f787c, { x: -18, z: 8, y: 0 }), part(box(2, 7, 2), 0x6f787c, { x: 14, z: 8, y: 0 }))
  for (let k = 0; k < 4; k++) proc.push(part(cyl(.35, .35, 34, 6), [0xd8c25a, 0x9aa3a8, 0xc85a3a, 0x9aa3a8][k], { x: -19, z: 6.5 + k * .9, y: 8, rz: -Math.PI / 2 }))
  const pm = mesh(merge(proc), MAT.vcShiny)
  pm.position.set(300, y0, 508)
  scene.add(pm)
  // long pipe racks to the harbour
  const rack = []
  for (const [x0, z0, x1, z1] of [[250, 530, 330, 548], [300, 520, 300, 560], [330, 546, 352, 548]]) {
    const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), n = Math.floor(len / 8)
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, yy = L.height(mx, mz)
    const g = [part(box(len, .5, 2.4), 0x6f787c, { y: 3.4 })]
    for (let k = 0; k < 3; k++) g.push(part(cyl(.3, .3, len, 6), [0xd8c25a, 0x9aa3a8, 0xc85a3a][k], { y: 4.2, z: -.8 + k * .8, rz: Math.PI / 2, x: len / 2 }))
    for (let k = 0; k <= n; k++) g.push(part(box(.4, 3.4, 2.4), 0x6f787c, { x: -len / 2 + k * len / n }))
    const m = mesh(merge(g), MAT.vcShiny)
    m.position.set(mx, Math.max(yy, .5), mz); m.rotation.y = -a
    scene.add(m)
  }
  // flare stack and chimney
  const fx = 250, fz = 505, fy = L.height(fx, fz)
  const flare = mesh(merge([
    part(cyl(.7, 1, 40, 8), 0xb8bec2), part(cyl(.9, .9, 1.4, 8), 0xd63f2e, { y: 38.6 }),
    part(box(.2, 40, .2), 0x777777, { x: 1.4 }), part(box(.2, 40, .2), 0x777777, { x: -1.4 }),
  ]), MAT.vcShiny)
  flare.position.set(fx, fy, fz)
  scene.add(flare)
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 8, 1, true).translate(0, 3.5, 0), new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: .9, toneMapped: false }))
  const flameIn = new THREE.Mesh(new THREE.ConeGeometry(.8, 4.5, 8).translate(0, 2.2, 0), new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false }))
  flame.position.set(fx, fy + 40, fz); flameIn.position.copy(flame.position)
  scene.add(flame, flameIn)
  const glow = new THREE.PointLight(0xff8a2b, 0, 120, 1.6)
  glow.position.set(fx, fy + 44, fz)
  scene.add(glow)
  const cx = 322, cz = 498, cy = L.height(cx, cz)
  const chim = mesh(merge([part(cyl(1.6, 2.2, 28, 12), 0xd9dcdc), part(cyl(1.65, 1.65, 2, 12), 0xd63f2e, { y: 22 }), part(cyl(1.65, 1.65, 2, 12), 0xd63f2e, { y: 26 })]), MAT.vcShiny)
  chim.position.set(cx, cy, cz)
  scene.add(chim)
  const smokes = []
  smokes.push(emit.add({ x: cx, y: cy + 28.5, z: cz, rate: 2.2, size: 8, grow: 26, life: 7, color: 0xe8ebec, rise: 5, drift: 2.5 }))
  smokes.push(emit.add({ x: 301, y: y0 + 36.5, z: 511, rate: .7, size: 4, grow: 14, life: 4, color: 0xf4f6f6, rise: 4, drift: 2 }))
  // harbour: pier and tanker ship
  const pier = mesh(merge([part(box(44, 1, 4), 0xb8b2a5), ...[0, 1, 2, 3, 4].map(k => part(box(1, 4, 1), 0x6f6a5f, { x: -20 + k * 10, y: -3.5 }))]))
  pier.position.set(368, 1, 548)
  scene.add(pier)
  const ship = mesh(merge([
    part(box(56, 3.2, 10), 0x8b2d2a, { y: -2.4 }), part(box(56, 2.6, 10.2), 0x22313a, { y: .4 }),
    // the bow: wedges in the hull's two colours, turned so the gable's ridge stands upright and its apex points ahead
    part(gable(3.2, 10, 8), 0x8b2d2a, { x: 28, y: -.8, rz: -Math.PI / 2 }), part(gable(2.6, 10.2, 8.2), 0x22313a, { x: 28, y: 1.7, rz: -Math.PI / 2 }),
    part(box(48, .4, 9.4), 0x9a3a30, { y: 3 }),
    part(box(9, 7, 9), 0xf4f4f2, { x: -21, y: 3.2 }), part(box(10, 1.2, 9.6), 0xf4f4f2, { x: -21, y: 9.5 }),
    part(box(8.6, 1, .2), 0x2d4a5e, { x: -21, y: 8.2, z: 4.55 }),
    part(cyl(1.3, 1.3, 5, 10), 0x3b6b9e, { x: -24, y: 10.2 }), part(cyl(1.35, 1.35, 1, 10), 0x16221d, { x: -24, y: 14.6 }),
    part(box(36, 1, 1.2), 0x6f787c, { x: 6, y: 3.6 }),
    ...[-8, 0, 8, 16].map(u => part(cyl(.5, .5, 3, 6), 0xc9a63a, { x: u, y: 3.4, z: 2.5 })),
  ]), MAT.vcShiny)
  // the tanker lies in Sköldviksfjärden, bow to the north
  const SX = 377, SZ = 588, SA = Math.PI / 2 + .04
  ship.position.set(SX, 0, SZ); ship.rotation.y = SA
  scene.add(ship)
  smokes.push(emit.add({ x: SX - 24 * Math.cos(SA), y: 15.5, z: SZ + 24 * Math.sin(SA), rate: .5, size: 3.5, grow: 10, life: 5, color: 0x9ea4a7, rise: 3, drift: 3 }))
  const signN = signMesh('SKÖLDVIK\nOLJERAFFINADERI', 18, 6, { w: 512, h: 170, bg: '#1f4b7a', fg: '#fff', font: '700 46px Rubik, sans-serif', double: true, shadow: true })
  const [sgx, sgz] = SITES.refSign
  signN.position.set(sgx, L.height(sgx, sgz) + 4.5, sgz); signN.rotation.y = -.5
  const post = mesh(merge([part(box(.5, 4, .5), 0x555555, { x: -6 }), part(box(.5, 4, .5), 0x555555, { x: 6 })]))
  // the posts stand just behind the sign, so they don't poke through its face
  post.position.set(sgx + Math.sin(-.5) * -.35, L.height(sgx, sgz), sgz + Math.cos(-.5) * -.35); post.rotation.y = -.5
  scene.add(signN, post)
  return {
    ship,
    // off: the refinery has been turned into paperclips, nothing burns or smokes
    update(t, night, off = false) {
      flame.visible = flameIn.visible = !off
      for (const s of smokes) s.on = !off
      if (off) { glow.intensity = 0; return }
      const f = .85 + Math.sin(t * 23) * .08 + Math.sin(t * 13.7) * .07
      flame.scale.set(1 + Math.sin(t * 17) * .08, f, 1 + Math.cos(t * 19) * .08)
      flameIn.scale.set(1, f * 1.05, 1)
      glow.intensity = (400 + night * 2600) * f
      ship.position.y = Math.sin(t * .6) * .25
      ship.rotation.z = Math.sin(t * .45) * .01
    },
  }
}

export function buildTowns(L, scene, emit, trees = []) {
  const B = new Builder(L, trees), r = rng(19)
  const okLand = (x, z, pad = 0) => !L.isWater(x, z) && L.sdf(x, z) > 2 + pad && L.riverD(x, z) > 12 + pad && L.roadD(x, z) > 1.8 + pad && L.railD(x, z) > 8 + pad && !L.nearSite(x, z)
  // x of Borgå å at z, through the town (the river runs from the bay northwards)
  const RV = RIVER_DEFS[0].pts
  const riverX = z => { for (let i = 1; i < RV.length; i++) { const [a, b] = [RV[i - 1], RV[i]]; if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) } return RV.at(-1)[0] }

  // cathedral first so nothing is built on top of it
  B.occ.push([SITES.cathedral[0] - 6, SITES.cathedral[1] + 4, 22], [SITES.swim[0], SITES.swim[1], 14])
  // the bus stops' bays and shelters (land.js BUS_STOP), and any turning loop
  for (const lp of Object.values(L.loops ?? {})) B.occ.push([...lp.C, 13])
  for (const st of Object.values(L.stops ?? {})) for (const b of st.bays) {
    B.occ.push([...b.shelter, 6])
    for (const u of [-14, -7, 0, 7, 14]) { const p = st.at(u); B.occ.push([p[0] + st.r[0] * b.side * 6, p[1] + st.r[1] * b.side * 6, 5]) }
  }
  // Borgå old town: tight colourful wooden houses on the hill east of the river
  for (let i = 0; i < 400; i++) {
    const x = r.range(584, 650), z = r.range(48, 114)
    if (!okLand(x, z, -.5) || !inPoly(x, z, BORGA)) continue
    const w = r.range(6.5, 9), d = r.range(5, 6.5)
    if (!B.free(x, z, Math.hypot(w, d) / 2)) continue
    B.add({ kind: 'house', x, z, w, d, h: r.range(3.6, 4.6), a: r.pick([0, Math.PI / 2]) + r.range(-.12, .12), wall: r.pick([0xf1d36a, 0xd9573f, 0x7fa7c9, 0xe8b04f, 0xd96d4c, 0x9cc28f, 0xf4efe2, 0xe9a8a0]), roof: r.pick([0x5b3a30, 0x3f4446, 0x6e3326, 0x8c3b2a]) })
  }
  // the red shore storehouses
  for (let z = 48; z < 118; z += 8.4) {
    // the first dry spot east of the river, right on the bank
    let x = riverX(z) + 6
    while (x < riverX(z) + 40 && !B.dry(x, z, 6.4, 8.6)) x += 1
    if (!B.dry(x, z, 6.4, 8.6) || L.railD(x, z) < 8 || L.roadD(x, z) < 4 || L.nearSite(x, z)) continue
    B.add({ kind: 'red', x, z, w: 6.4, d: 8.6, h: 5.4, a: r.range(-.06, .06), wall: 0xffffff, roof: r.pick([0x4a4645, 0x5a3a32, 0x3f4446]), rh: 4.2 })
  }
  // modern Borgå: houses, apartment blocks, shops
  const bx = BORGA.map(p => p[0]), bz = BORGA.map(p => p[1])
  for (let i = 0; i < 2400 && B.list.length < 380; i++) {
    const x = r.range(Math.min(...bx), Math.max(...bx)), z = r.range(Math.min(...bz), Math.max(...bz))
    if (!inPoly(x, z, BORGA) || !okLand(x, z)) continue
    const centre = Math.hypot(x - 650, z - 125) < 45 || Math.hypot(x - 562, z - 122) < 32
    if (centre && r() < .6) {
      const w = r.range(14, 24), d = r.range(9, 12)
      if (!B.free(x, z, Math.hypot(w, d) / 2)) continue
      B.add({ kind: 'block', x, z, w, d, h: r.range(9, 15), a: r.range(-.3, .3) + r.pick([0, Math.PI / 2]), wall: r.pick([0xe9e4da, 0xd9d2c4, 0xcfd6da, 0xe6d3b8, 0xbfc7c9]) })
    } else {
      const w = r.range(7, 10), d = r.range(6, 7.5)
      if (!B.free(x, z, Math.hypot(w, d) / 2 + 1.5)) continue
      B.add({ kind: 'house', x, z, w, d, h: r.range(3.8, 5), a: r.range(-.4, .4), wall: r.pick([0xefe6d2, 0xe8d9b0, 0xf3f0ea, 0xd9c39a, 0xc7d3d8, 0xe9b98d, 0xb8c9a8]), roof: r.pick([0x6b6f73, 0x8a4b3c, 0x5d6468, 0x9a5a43]) })
    }
  }
  // Tjusterby: red farmhouses with white corners, barns
  for (const [x, z] of [[297, 181], [312, 205], [290, 198], [318, 224], [296, 222], [280, 236], [308, 166]]) {
    if (!B.free(x, z, 6)) continue
    B.add({ kind: 'red', x, z, w: 11, d: 7, h: 4.8, a: r.range(-.15, .15), wall: 0xffffff, roof: 0x2f2b2a })
  }
  B.occ.push([SITES.manor[0], SITES.manor[1], 11])
  // villages around the labels
  const villages = LABELS.filter(l => l[3] === 'v')
  for (const [, vx, vy] of villages) {
    let n = 0
    for (let i = 0; i < 60 && n < 7; i++) {
      const x = vx + r.range(-34, 34), z = vy + 14 + r.range(-24, 24)
      if (!okLand(x, z, 1) || L.inField(x, z, 3) || L.builtUp(x, z)) continue
      const barn = r() < .3, w = barn ? r.range(12, 16) : r.range(8, 11), d = barn ? r.range(7, 9) : r.range(5.5, 7)
      if (!B.free(x, z, Math.hypot(w, d) / 2 + 2)) continue
      n++
      if (barn) B.add({ kind: 'barn', x, z, w, d, h: r.range(5, 6.5), a: r() * 3, wall: 0xffffff, roof: r.pick([0x3f4446, 0x5d6468, 0x7c7f80]), rh: d * .62 })
      else if (r() < .6) B.add({ kind: 'red', x, z, w, d, h: r.range(4, 5), a: r() * 3, wall: 0xffffff, roof: r.pick([0x2f2b2a, 0x3d2622]) })
      else B.add({ kind: 'house', x, z, w, d, h: r.range(4, 5), a: r() * 3, wall: r.pick([0xf1d36a, 0xf3f0ea, 0xe8d9b0, 0xb8c9a8]), roof: r.pick([0x3f4446, 0x8a4b3c]) })
    }
  }
  // a few farms along Borgnäsvägen towards Hindhår: a red house and a barn or two each
  for (const [hx, hz] of HAMLETS) {
    let n = 0
    for (let i = 0; i < 50 && n < 3; i++) {
      const x = hx + r.range(-16, 16), z = hz + r.range(-14, 14)
      if (!okLand(x, z, 1) || L.inField(x, z, 3) || L.builtUp(x, z)) continue
      const barn = n > 0 && r() < .6, w = barn ? r.range(12, 15) : r.range(8, 10), d = barn ? r.range(7, 8.5) : r.range(5.5, 6.5)
      if (!B.free(x, z, Math.hypot(w, d) / 2 + 2)) continue
      n++
      if (barn) B.add({ kind: 'barn', x, z, w, d, h: r.range(5, 6.5), a: r() * 3, wall: 0xffffff, roof: r.pick([0x3f4446, 0x5d6468]), rh: d * .62 })
      else B.add({ kind: 'red', x, z, w, d, h: r.range(4, 4.8), a: r() * 3, wall: 0xffffff, roof: 0x2f2b2a })
    }
  }
  // lonely farms in the countryside
  for (let i = 0; i < 1300 && B.list.length < 600; i++) {
    const x = r.range(BOARD.x0 + 10, BOARD.x1 - 10), z = r.range(BOARD.z0 + 10, BOARD.z1 - 10)
    if (!okLand(x, z, 2) || L.builtUp(x, z) || L.inField(x, z, 2) || !(L.inField(x, z, 16))) continue
    if (!B.free(x, z, 14)) continue
    const a = r() * 3
    B.add({ kind: 'red', x, z, w: 9, d: 6, h: 4.4, a, wall: 0xffffff, roof: 0x2f2b2a })
    const bx = x + Math.cos(a) * 11, bz = z - Math.sin(a) * 11
    if (okLand(bx, bz) && B.free(bx, bz, 7)) B.add({ kind: 'barn', x: bx, z: bz, w: 13, d: 8, h: 5.5, a: a + Math.PI / 2, wall: 0xffffff, roof: 0x5d6468, rh: 5 })
  }
  B.build(scene)
  scene.add(cathedral(L))
  scene.add(manor(L))
  const kungsObj = kungsporten(L)
  scene.add(kungsObj)
  const ref = refinery(L, scene, emit)
  return { ref, kungsObj, buildings: B.list }
}

// ---------- silage bales near Tjusterby: clickable ----------
export function buildBales(L, scene) {
  const r = rng(8), spots = []
  const dist = f => Math.hypot(f.x - TJ[0], f.z - TJ[1])
  const near = L.fields.filter(f => dist(f) < 170).sort((a, b) => dist(a) - dist(b)).slice(0, 7)
  for (const f of near) {
    const n = r.int(3, 5), c = Math.cos(f.a), s = Math.sin(f.a)
    for (let k = 0; k < n; k++) {
      const u = r.range(-f.w / 2 + 4, f.w / 2 - 4), v = r.range(-f.d / 2 + 4, f.d / 2 - 4)
      const x = f.x + u * c - v * s, z = f.z + u * s + v * c
      if (spots.some(p => Math.hypot(p.x - x, p.z - z) < 4)) continue
      spots.push({ x, z, a: r() * 3, y: L.height(x, z) })
    }
  }
  const geo = new THREE.CylinderGeometry(1.5, 1.5, 2.2, 18).rotateX(Math.PI / 2)
  const tex = (() => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64
    const g = cv.getContext('2d'); g.fillStyle = '#f6f7f3'; g.fillRect(0, 0, 64, 64)
    g.fillStyle = 'rgba(120,150,120,.25)'; for (let i = 0; i < 64; i += 9) g.fillRect(0, i, 64, 2)
    g.fillStyle = '#8fbf5b'; g.fillRect(20, 0, 3, 64); g.fillRect(40, 0, 3, 64)
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t
  })()
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .35, metalness: 0, color: 0xffffff })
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
