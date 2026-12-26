// A fox that lies down to sleep: in metres, facing +x, its paws at y = 0 under its middle. fox() gives a group with
// userData.pose(down, eyes): down 0 standing .. 1 curled up with its nose under its tail; eyes 1 open .. 0 shut.
import * as THREE from 'three/webgpu'
import { rng } from '../../src/world/geo.js'
import { attribute } from 'three/tsl'
import { part, merge, mesh as solid } from '../../src/world/kit.js'
import { limb, loft } from '../../src/assets/nature/moose.js'

const COAT = 0xc4622a, BACK = 0x9c4a20, WHITE = 0xf1e9dc, DARK = 0x2a211d
const ball = (r, c, o = {}) => part(new THREE.SphereGeometry(r, 9, 7), c, o)

// Grow short tapered tufts on the lofts and longer guard hairs on the brush. Root, tip and colour
// stay on the same triangle as the fox tucks in, including on the curved sleeping pose.
function coat(geo, length, r) {
  const { position, color } = geo.attributes
  const p = [], c = [], n = []
  const a = new THREE.Vector3(), b = a.clone(), d = a.clone(), normal = a.clone(), root = a.clone()
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i)
    b.fromBufferAttribute(position, i + 1).sub(a)
    d.fromBufferAttribute(position, i + 2).sub(a)
    normal.crossVectors(b, d)
    const count = Math.floor(normal.length() * 18500 + r())
    normal.normalize()
    for (let j = 0; j < count; j++) {
      const u = Math.sqrt(r()), v = r() * u, w = length * r.range(.25, 1)
      root.copy(a).addScaledVector(b, u - v).addScaledVector(d, v)
      const tint = r.range(.47, 1.24)
      for (const e of [-1, 1, 0]) {
        const h = e ? -.001 : w, spread = e * .0024
        p.push(root.x + h * (normal.x - .37) + spread, root.y + h * (normal.y - .22), root.z + h * normal.z - spread)
        n.push(normal.x, normal.y, normal.z)
        const bright = tint * (e ? .71 : 1.4)
        c.push(color.getX(i) * bright, color.getY(i) * bright, color.getZ(i) * bright)
      }
    }
  }
  const hair = new THREE.BufferGeometry()
  hair.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  hair.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
  hair.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  return merge([geo, hair])
}

export function fox() {
  const fur = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide })
  fur.emissiveNode = attribute('color', 'vec3').mul(.14)
  const r = rng(19)
  const mesh = (geo, hair = 0) => solid(hair ? coat(geo, hair, r) : geo, fur)
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(), curl = new THREE.Group()
  // standing: the body on four thin legs
  const trunk = mesh(merge([
    part(loft([[-.34, .02, .05, .05], [-.28, .02, .1, .085], [-.05, 0, .1, .085], [.18, .01, .115, .09], [.3, .05, .07, .06]]), COAT, {}),
    part(loft([[-.3, .06, .07, .05], [0, .055, .06, .05], [.24, .075, .055, .045]]), BACK, {}),
    ball(.075, WHITE, { x: .255, y: -.02, sx: .55, sy: 1.15, sz: .7 }),
  ]), .021)
  const legs = mesh(merge([[.2, .055], [.2, -.055], [-.24, .055], [-.24, -.055]].flatMap(([x, z]) => [limb([x, 0, z], [x + .01, -.2, z], .036, .022, COAT), limb([x + .01, -.18, z], [x + .02, -.36, z], .022, .02, DARK)])))
  body.add(trunk)
  const skull = [
    part(loft([[-.08, 0, .05, .05], [0, .01, .075, .075], [.07, 0, .055, .055], [.15, -.02, .026, .024], [.19, -.022, .016, .016]]), COAT, {}),
    part(loft([[.02, -.035, .034, .058], [.09, -.03, .03, .042], [.17, -.034, .014, .017]]), WHITE, {}), ball(.016, DARK, { x: .19, y: -.012, sz: 1.15 }),
    ...[-1, 1].flatMap(e => [part(new THREE.ConeGeometry(.032, .095, 4), COAT, { x: -.015, y: .1, z: e * .045, rx: e * .16 }), part(new THREE.ConeGeometry(.018, .06, 4), DARK, { x: 0, y: .115, z: e * .048, rx: e * .16 })]),
  ]
  head.add(mesh(merge(skull)))
  const eyes = mesh(merge([-1, 1].map(e => ball(.011, 0x15100c, { x: .075, y: .022, z: e * .046 })))), lids = mesh(merge([-1, 1].map(e => part(new THREE.BoxGeometry(.035, .0034, .005), DARK, { x: .075, y: .014, z: e * .053, ry: e * .3 }))))
  head.add(eyes, lids)
  tail.add(mesh(merge([part(loft([[0, 0, .03, .03], [-.12, 0, .06, .055], [-.28, 0, .072, .066], [-.38, 0, .05, .045]]), COAT, {}), part(loft([[-.36, 0, .055, .05], [-.44, 0, .034, .03], [-.5, 0, .008, .008]]), WHITE, {})]), .025))
  // curled up: a ring of fox, the tail round in front of it
  const ring = (r, a0, a1, w, h, c, n = 9) => merge(Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1), k = Math.sin(Math.PI * (.18 + .64 * i / (n - 1))); return part(new THREE.SphereGeometry(w * (.7 + .3 * k), 8, 6), c, { x: Math.cos(a) * r, y: h * k * .9, z: Math.sin(a) * r, sy: h / w }) }))
  curl.add(mesh(ring(.17, 1.1, 5.2, .12, .115, COAT, 17), .015), mesh(ring(.215, -1.15, 1.35, .07, .06, COAT, 13), .022), mesh(ring(.215, 1.45, 1.8, .055, .05, WHITE, 3), .018))
  const neck = mesh(ball(.081, COAT, { sy: 1.3 }), .012)
  const paws = mesh(merge([.2, -.24].flatMap(x => [-.055, .055].map(z => ball(.03, DARK, { x: x + .036, y: .032, z, sx: 1.46, sy: .76 })))))
  for (const sign of [-1, 1]) {
    const whiskers = []
    for (let i = -1; i < 2; i++) whiskers.push(limb([.122, -.025, sign * .026], [.09 + i * .023, -.018 + i * .014, sign * .106], .0014, .0003, WHITE))
    head.add(mesh(merge(whiskers)))
  }
  g.add(body, legs, head, tail, curl, neck, paws)
  const at = (o, a, b, k) => o.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k)
  g.userData.pose = (down, open) => {
    // (it sinks down on its legs, turns in on itself, and lays its head on its tail)
    const sink = Math.min(1, down * 1.35), turn = Math.min(1, Math.max(0, (down - .45) / .55))
    at(body, [0, .43, 0], [-.02, .1, 0], sink); body.scale.set(1 - turn * .45, 1 - turn * .1, 1 + turn * .3)
    legs.position.y = .4 - sink * .34; legs.scale.set(1, 1 - sink * .86, 1); legs.visible = turn < .6
    at(head, [.36, .58, 0], [.21, .214, .15], down)
    head.rotation.set(.07 * turn, -down * 2.36, -.15 - .12 * down, 'YXZ')
    neck.position.copy(head.position)
    neck.position.x -= .068
    neck.position.y = (head.position.y + body.position.y) * .5
    neck.scale.y = Math.max(1, (head.position.y - body.position.y) * 5.2)
    paws.visible = legs.visible
    at(tail, [-.33, .44, 0], [-.26, .09, .06], sink); tail.rotation.set(0, turn * 2.1, .55 * (1 - sink), 'YXZ'); tail.visible = turn < .96
    curl.visible = turn > 0
    curl.scale.setScalar(Math.min(1, turn * 1.36))
    body.visible = turn < .97
    body.scale.y *= Math.min(1, (1 - turn) * 3)
    tail.scale.setScalar(Math.min(1, (1 - turn) * 1.38))
    eyes.scale.y = Math.max(.05, open); eyes.visible = open > .1; lids.visible = open <= .4
  }
  g.userData.pose(0, 1)
  return g
}
