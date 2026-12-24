// A fox that lies down to sleep: in metres, facing +x, its paws at y = 0 under its middle. fox() gives a group with
// userData.pose(down, eyes): down 0 standing .. 1 curled up with its nose under its tail; eyes 1 open .. 0 shut.
import * as THREE from 'three/webgpu'
import { attribute } from 'three/tsl'
import { part, merge, mesh as solid } from '../../src/world/kit.js'
import { limb, loft } from '../../src/assets/nature/moose.js'

const COAT = 0xc4622a, BACK = 0x9c4a20, WHITE = 0xf1e9dc, DARK = 0x2a211d
const ball = (r, c, o = {}) => part(new THREE.SphereGeometry(r, 9, 7), c, o)

// (a little light of its own: it is looked at after sunset)
let fur = null
export function fox() {
  fur ??= Object.assign(new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .9 }), { emissiveNode: attribute('color', 'vec3').mul(.3) })
  const mesh = geo => solid(geo, fur)
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(), curl = new THREE.Group()
  // standing: the body on four thin legs
  const trunk = mesh(merge([
    part(loft([[-.34, .02, .05, .05], [-.28, .02, .1, .085], [-.05, 0, .1, .085], [.18, .01, .115, .09], [.3, .05, .07, .06]]), COAT, {}),
    part(loft([[-.3, .06, .07, .05], [0, .055, .06, .05], [.24, .075, .055, .045]]), BACK, {}),
    ball(.075, WHITE, { x: .255, y: -.02, sx: .55, sy: 1.15, sz: .7 }),
  ]))
  const legs = mesh(merge([[.2, .055], [.2, -.055], [-.24, .055], [-.24, -.055]].flatMap(([x, z]) => [limb([x, 0, z], [x + .01, -.2, z], .036, .022, COAT), limb([x + .01, -.18, z], [x + .02, -.36, z], .022, .02, DARK)])))
  body.add(trunk)
  const skull = [
    part(loft([[-.08, 0, .05, .05], [0, .01, .075, .075], [.07, 0, .055, .055], [.15, -.02, .026, .024], [.19, -.022, .016, .016]]), COAT, {}),
    part(loft([[.02, -.035, .034, .058], [.09, -.03, .03, .042], [.17, -.034, .014, .017]]), WHITE, {}), ball(.014, DARK, { x: .19, y: -.012 }),
    ...[-1, 1].flatMap(e => [part(new THREE.ConeGeometry(.032, .095, 4), COAT, { x: -.015, y: .1, z: e * .045, rx: e * .16 }), part(new THREE.ConeGeometry(.018, .06, 4), DARK, { x: 0, y: .115, z: e * .048, rx: e * .16 })]),
  ]
  head.add(mesh(merge(skull)))
  const eyes = mesh(merge([-1, 1].map(e => ball(.011, 0x15100c, { x: .075, y: .022, z: e * .046 })))), lids = mesh(merge([-1, 1].map(e => part(new THREE.BoxGeometry(.03, .005, .012), DARK, { x: .075, y: .014, z: e * .05 }))))
  head.add(eyes, lids)
  tail.add(mesh(merge([part(loft([[0, 0, .03, .03], [-.12, 0, .06, .055], [-.28, 0, .072, .066], [-.38, 0, .05, .045]]), COAT, {}), part(loft([[-.36, 0, .055, .05], [-.44, 0, .034, .03], [-.5, 0, .008, .008]]), WHITE, {})])))
  // curled up: a ring of fox, the tail round in front of it
  const ring = (r, a0, a1, w, h, c, n = 9) => merge(Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1), k = Math.sin(Math.PI * (.18 + .64 * i / (n - 1))); return part(new THREE.SphereGeometry(w * (.7 + .3 * k), 8, 6), c, { x: Math.cos(a) * r, y: h * k * .9, z: Math.sin(a) * r, sy: h / w }) }))
  curl.add(mesh(ring(.17, 1.1, 5.2, .12, .115, COAT, 17)), mesh(ring(.215, -1.15, 1.35, .07, .06, COAT, 13)), mesh(ring(.215, 1.45, 1.8, .055, .05, WHITE, 3)))
  g.add(body, legs, head, tail, curl)
  const at = (o, a, b, k) => o.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k)
  g.userData.pose = (down, open) => {
    // (it sinks down on its legs, turns in on itself, and lays its head on its tail)
    const sink = Math.min(1, down * 1.6), turn = Math.max(0, (down - .45) / .55)
    at(body, [0, .43, 0], [-.02, .1, 0], sink); body.scale.set(1 - turn * .45, 1 - turn * .1, 1 + turn * .3)
    legs.position.y = .4 - sink * .34; legs.scale.set(1, 1 - sink * .86, 1); legs.visible = turn < .6
    at(head, [.36, .58, 0], [.21, .175, .15], down); head.rotation.set(0, -down * 2.5, -.15 - .12 * down, 'YXZ')
    at(tail, [-.33, .44, 0], [-.26, .09, .06], sink); tail.rotation.set(0, turn * 2.1, .55 * (1 - sink), 'YXZ'); tail.visible = turn < .75
    curl.visible = turn > .55; body.visible = turn < .85; curl.scale.setScalar(.75 + .25 * Math.min(1, (turn - .55) / .45))
    eyes.scale.y = Math.max(.05, open); eyes.visible = open > .1; lids.visible = open <= .4
  }
  g.userData.pose(0, 1)
  return g
}
