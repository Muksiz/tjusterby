// Lovisa's models, each at the origin: the church, the town hall, Pernå church, Svartholm fortress, the power station,
// a harbour crane, a ship, the player's data centre (whole or burnt) and a heap of rubbish bags. Where they stand is
// world/lovisa.js.
import * as THREE from 'three'
import { rng } from '../world/geo.js'
import { part, merge, box, cyl, cone, gable, MAT, mesh, instanced } from '../world/kit.js'

// ---------- landmarks ----------
// Lovisa kyrka: red brick, a tall west tower with a green spire
function church() {
  const brick = 0xa8452f, trim = 0xe9dcc4, roof = 0x46584e
  return mesh(merge([
    part(box(24, 10, 11), brick, { y: -2 }),
    part(gable(24, 11, 7, .4), roof, { y: 8 }),
    // transept
    part(box(9, 9, 17), brick, { x: 3, y: -2 }), part(gable(9, 17, 6, .4), roof, { x: 3, y: 7, ry: Math.PI / 2 }),
    // the west tower and its spire
    part(box(7, 19, 7), brick, { x: -14, y: -2 }), part(box(7.4, .6, 7.4), trim, { x: -14, y: 17 }),
    part(cone(4.6, 16, 8), roof, { x: -14, y: 17.4 }), part(cyl(.12, .12, 3, 4), 0xd8b24a, { x: -14, y: 33 }),
    // tall pointed windows and the west door
    ...[-7, -1, 7].flatMap(u => [part(box(1.3, 4.6, .3), 0x3e5670, { x: u, y: 2, z: 5.55 }), part(box(1.3, 4.6, .3), 0x3e5670, { x: u, y: 2, z: -5.55 })]),
    part(box(.3, 4, 2), 0x5a3a2a, { x: -17.6, y: -2 }), part(box(.3, 2.4, 2.4), 0xf4f1ea, { x: -17.6, y: 10, rx: 0 }),
  ]))
}
// the town hall on the square: yellow, white corners, a clock turret
function townhall() {
  return mesh(merge([
    part(box(15, 7.5, 9), 0xe6cf8a, { y: -1.5 }),
    part(box(.5, 7.5, 9.2), 0xfbf8ef, { x: -7.5, y: -1.5 }), part(box(.5, 7.5, 9.2), 0xfbf8ef, { x: 7.5, y: -1.5 }),
    part(gable(15, 9, 3.2, .4), 0x3f4446, { y: 6 }),
    part(box(3, 3, 3), 0xfbf8ef, { y: 8.6 }), part(cone(2.3, 3, 4), 0x3f4446, { y: 11.6, ry: Math.PI / 4 }),
    ...[-5, -2.5, 2.5, 5].map(u => part(box(1.2, 2, .2), 0x3b4a55, { x: u, y: 2.2, z: 4.55 })),
    part(box(2, 3, .2), 0x6a5040, { y: 0, z: 4.6 }),
  ]))
}
// Pernå kyrka: grey stone, a steep roof with a stepped west gable, and a red wooden bell tower beside it
function pernaChurch() {
  const g = new THREE.Group()
  g.add(mesh(merge([
    part(box(16, 7, 8.5), 0xb3ab9c, { y: -2 }),
    part(gable(16, 8.5, 8, .3), 0x3a3330, { y: 5 }),
    ...[0, 1, 2, 3].map(k => part(box(.8, 2, 8.6 - k * 2), 0xb3ab9c, { x: -7.6, y: 5 + k * 2 })),
    part(box(6, 5, 6), 0xb3ab9c, { x: 5, y: -2, z: 6 }), part(gable(6, 6, 3.5, .3), 0x3a3330, { x: 5, y: 3, z: 6, ry: Math.PI / 2 }),
    part(box(.3, 3.5, 1.8), 0x5a3a2a, { x: -8.2, y: -1.5 }),
  ])))
  const bell = mesh(merge([
    part(box(4.5, 6, 4.5), 0x9e2b22, { y: -1 }), part(box(3.6, 2.6, 3.6), 0x9e2b22, { y: 5 }),
    part(cone(3.4, 5, 4), 0x2f2b2a, { y: 7.6, ry: Math.PI / 4 }),
  ]))
  bell.position.set(-14, 0, 9)
  g.add(bell)
  return g
}
// Svartholm: a low star of granite walls on its island, grass inside, a few buildings
function fort() {
  const stone = 0x8d8a82
  const parts = []
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2, b = a + Math.PI / 6
    parts.push(part(box(8.2, 2.8, 2), stone, { x: Math.cos(b) * 5.6, z: Math.sin(b) * 5.6, y: -1, ry: -b - Math.PI / 2 }))
    parts.push(part(box(3.2, 3, 3.2), stone, { x: Math.cos(a) * 7.2, z: Math.sin(a) * 7.2, y: -1, ry: -a + Math.PI / 4 }))
  }
  parts.push(part(cyl(5.2, 5.2, .4, 6), 0x7fa05a, { y: .6 }))
  parts.push(part(box(5, 2.6, 3), 0xd9cdb4, { x: -1, y: .6, z: -1 }), part(gable(5, 3, 1.4, .2), 0x5a3a2a, { x: -1, y: 3.2, z: -1 }))
  parts.push(part(cyl(.08, .08, 5, 4), 0xdddddd, { x: 2.5, z: 2, y: .6 }))
  const g = new THREE.Group()
  g.add(mesh(merge(parts)))
  // the flag: Finland's, on the old fortress
  const flag = mesh(merge([part(box(2.2, 1.3, .05), 0xffffff), part(box(2.2, .32, .06), 0x1b4fa0, { y: .5 }), part(box(.4, 1.3, .06), 0x1b4fa0, { x: -.25 })]), MAT.vc, { shadow: false })
  flag.position.set(3.6, 4.6, 2)
  g.add(flag)
  return g
}
// the nuclear power station on Hästholmen: two reactor buildings with domed containments, the turbine hall
// towards the sea, the vent stack
function plant() {
  const white = 0xe4e2dc, grey = 0xb9bcbd, blue = 0x4d6f8e
  const parts = []
  for (const x of [-12, 12]) {
    parts.push(part(box(18, 11, 18), white, { x, y: -2 }), part(box(18.2, 1.2, 18.2), blue, { x, y: 7 }))
    parts.push(part(cyl(6.5, 6.5, 5, 24), grey, { x, y: 9 }), part(new THREE.SphereGeometry(6.5, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), grey, { x, y: 14 }))
  }
  parts.push(part(box(50, 9, 13), white, { z: 18, y: -2 }), part(box(50.2, 1, 13.2), blue, { z: 18, y: 6 }))
  parts.push(part(box(10, 6, 8), grey, { x: 30, z: 4, y: -2 }), part(box(8, 4, 6), white, { x: -30, z: 6, y: -2 }))
  // the vent stack, red and white
  for (let k = 0; k < 6; k++) parts.push(part(cyl(1.25 - k * .08, 1.3 - k * .08, 5, 12), k % 2 ? 0xc8312a : 0xf4f1ea, { y: k * 5, z: -6 }))
  return mesh(merge(parts))
}
// a harbour crane: a tower on a portal, a jib out over the water
function crane(color) {
  const g = new THREE.Group()
  g.add(mesh(merge([
    part(box(1, 4, 1), color, { x: -2.2, z: -2.2 }), part(box(1, 4, 1), color, { x: 2.2, z: -2.2 }), part(box(1, 4, 1), color, { x: -2.2, z: 2.2 }), part(box(1, 4, 1), color, { x: 2.2, z: 2.2 }),
    part(box(5.6, 1.2, 5.6), color, { y: 4 }), part(box(1.6, 12, 1.6), color, { y: 5 }),
  ])))
  const jib = mesh(merge([part(box(3, 3, 3), color, { y: 0 }), part(box(18, .9, .9), color, { x: 7, y: 2 }), part(box(4, 1.4, 1.4), 0x444444, { x: -3, y: 1.8 }), part(cyl(.06, .06, 6, 4), 0x333333, { x: 14, y: -4 })]))
  jib.position.y = 17
  g.add(jib)
  g.userData.jib = jib
  return g
}
// a cargo ship, bow towards +x
function ship() {
  return mesh(merge([
    part(box(40, 3.4, 8), 0x2d4a63, { y: -2.2 }), part(box(40.2, .6, 8.2), 0xb03a2e, { y: -2.4 }),
    part(box(8, 2.2, 6), 0x2d4a63, { x: 21, y: -2.2, sx: 1, sz: .7 }),
    part(box(7, 7, 7.4), 0xf4f1ea, { x: -15, y: 1.2 }), part(box(7.4, .8, 7.8), 0x2d4a63, { x: -15, y: 8 }),
    part(cyl(.7, .9, 3, 8), 0xe4b45c, { x: -17, y: 8.8 }),
    // timber on deck: Lovisa ships sawn goods
    ...[-6, 2, 10].map(x => part(box(6.5, 2.4, 6.4), 0xc9a26b, { x, y: 1.2 })),
  ]))
}

// the player's data centre on the plant's power (p_karn): two halls with cooling fans on the roof. burnt: after Albert
function dataCentre(burnt = false) {
  const wall = burnt ? 0x3a3734 : 0x9aa3a8, stripe = burnt ? 0x2a2624 : 0x2f9e6a, fan = burnt ? 0x1f1d1c : 0x5d6468
  return mesh(merge([
    ...[-6, 6].flatMap(z => [
      part(box(22, 6, 10), wall, { y: -1, z }), part(box(22.2, .5, 10.2), stripe, { y: 4.6, z }),
      ...(burnt ? [-6, 4] : [-7, 0, 7]).map(x => part(cyl(1.4, 1.4, 1.2, 10), fan, { x, y: 5, z })),
    ]),
    part(box(4, 3, 4), burnt ? 0x2a2624 : 0x6b6f73, { x: 13.5, y: -1 }),
    // the power line's last pylon, towards Hästholmen
    part(box(.5, 12, .5), 0x8d9396, { x: 16, z: 10 }), part(box(5, .4, .4), 0x8d9396, { x: 16, y: 11, z: 10 }),
  ]))
}
// rubbish bags in a heap (count, around 0, 0), for the quay and the ship's deck
function bags(n, rad, seed, h = 3) {
  const r = rng(seed), items = []
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * rad, y = (1 - d / rad) * h * r.range(.5, 1)
    items.push({ x: Math.cos(a) * d, y, z: Math.sin(a) * d * .7, ry: r() * 3, s: r.range(.9, 1.5), color: r.pick([0x1d1f1e, 0x2b2d2c, 0x2e4a2f, 0x3a5d80, 0xd8d6cf, 0x5a4a3a, 0x1d1f1e]) })
  }
  return instanced(new THREE.IcosahedronGeometry(.75, 0), new THREE.MeshStandardMaterial({ roughness: .5, metalness: .1 }), items)
}

// ---------- the town and the countryside ----------

export { church, townhall, pernaChurch, fort, plant, crane, ship, dataCentre, bags }
