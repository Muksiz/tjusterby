// The fishing spot in the bay east of the Sköldvik berth (where things go: fishspot.js). Summer: anglers in anchored
// rowboats and one on the shore; winter: ice fishers on boxes by their holes, someone drilling a new hole with an ice
// auger (it turns), and a kicksled. update(t, k, night, still, gone) swaps the two with the ice (k: winter.js's, as the boats are hidden),
// bobs the boats and jigs the rods (not with still), and hides it all once the paperclips have the bay (gone).
import { features, hand } from '../assets/people/features.js'
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'
import { rng } from './geo.js'
import { part, merge, box, cyl, cone, mesh, MAT } from './kit.js'
import { fishingPlan, FISH } from './fishspot.js'
import { HUMAN_H } from '../assets/people/person.js'

export const FISH_PERSON_SCALE = HUMAN_H / 3.95

const COATS = [0x2f4f7a, 0xc8312a, 0x3e5a3a, 0xd6862e, 0x2b2b2b, 0x7b3f8f]
const SKIN = 0xf0c6a4
// the model's forward is +x; a heading a (facing (cos a, sin a) in x, z) turns it by -a about y
const face = (o, a) => { o.rotation.y = -a; return o }

// a seated angler facing +x, in coat colour c, a beanie in winter or a cap in summer, sitting at height y (on a box or
// a thwart), and the rod (a group of its own so it can jig) held out over the water ahead
function angler(c, winter, y) {
  const g = new THREE.Group(), s = FISH_PERSON_SCALE
  const body = new THREE.Group()
  body.position.y = y
  body.scale.setScalar(s)
  body.add(mesh(merge([
    part(box(.9, .45, .8), 0x2b3a55, { x: .35, y: 0 }), // thighs
    part(box(.35, .9, .7), 0x2b3a55, { x: .75, y: -.9 }), // shins
    part(cyl(.5, .55, 1.3, 8), c, { y: .2 }),
    part(new THREE.SphereGeometry(.42, 10, 8), SKIN, { y: 1.85 }),
    ...features(SKIN, 1.85, .42, Math.PI / 2),
    ...[-1, 1].flatMap(side => [
      part(cyl(.115, .14, .72, 6), c, { y: 1.21, z: side * .4, rz: -1.88, ry: side * .45 }),
      ...hand(SKIN, .62, .99, side * .088, .129, side),
    ]),
    winter
      ? part(new THREE.SphereGeometry(.45, 10, 6, 0, 6.3, 0, 1.5), 0xc8312a, { y: 1.9 })
      : part(cyl(.46, .46, .22, 10), 0xe9d9a0, { y: 2.05 }),
    winter ? null : part(box(.5, .06, .7), 0xe9d9a0, { x: .4, y: 2.05 }),
  ])))
  g.add(body)
  const rod = new THREE.Group(); rod.position.set(.6 * s, y + 1 * s, 0)
  const len = (winter ? 1.1 : 3.6) * s, tilt = winter ? .35 : .7
  // the line: from the rod's tip down to just under the water (or into the hole)
  const tipY = Math.sin(tilt) * len, drop = y + 1 * s + tipY + .2
  rod.add(mesh(merge([
    part(cyl(.035 * s, .06 * s, len, 4), winter ? 0xd8d4c8 : 0x3a3a3a, { rz: -Math.PI / 2 + tilt }),
    part(cyl(.012 * s, .012 * s, drop, 3), 0xe8e8e8, { x: Math.cos(tilt) * len, y: tipY - drop }),
  ]), MAT.vc, { shadow: false }))
  g.add(rod)
  g.userData.rod = rod
  return g
}

// someone standing at an ice auger, facing +x, hands on its crank; the auger (userData.auger, a group of its own so it
// turns) stands upright in the ice FISH.stand ahead, its blade in the ice
function driller(c, stand) {
  const g = new THREE.Group(), s = FISH_PERSON_SCALE
  const personMesh = mesh(merge([
    ...[-.25, .25].map(z => part(cyl(.2, .22, 1.5, 6), 0x2b3a55, { z })), // the legs
    part(cyl(.5, .55, 1.6, 8), c, { y: 1.5 }),
    ...features(SKIN, 3.5, .42, Math.PI / 2),
    ...[-1, 1].flatMap(side => hand(0x342f2c, .94, 2.64, .35 * side, .148, side)),
    part(new THREE.SphereGeometry(.42, 10, 8), SKIN, { y: 3.5 }),
    part(new THREE.SphereGeometry(.45, 10, 6, 0, 6.3, 0, 1.5), 0xc8312a, { y: 3.55 }),
    ...[-.35, .35].map(z => part(cyl(.13, .13, .85, 5), c, { x: .1, y: 2.8, z, rz: -1.75 })), // the arms, out to the crank
  ]).scale(s, s, s))
  personMesh.position.x = stand - .9 * s
  g.add(personMesh)
  const auger = new THREE.Group(); auger.position.x = stand
  auger.add(mesh(merge([
    part(cyl(.06, .06, 2.4, 5), 0x9aa0a4, { y: .05 }), // the shaft
    part(cyl(.2, .2, .35, 8), 0x7a8086, { y: -.05 }), // the blade at the ice
    part(box(.06, .06, .9), 0x9aa0a4, { y: 2.45, z: .45 }), part(box(.06, .06, .9), 0x9aa0a4, { x: .0, y: 2.1, z: -.45 }), // the crank
    part(cyl(.07, .07, .4, 5), 0x1d1f21, { y: 2.45, z: .9 }), part(cyl(.07, .07, .4, 5), 0x1d1f21, { y: 2.1, z: -.9 }), // its grips
  ]).scale(s, s, s), MAT.vc, { shadow: true }))
  g.add(auger)
  g.userData.auger = auger
  return g
}

// a wooden rowboat, bow +x, its thwarts at y .55
function rowboat() {
  return mesh(merge([
    part(box(5.2, .55, 2), 0x8a5a32, { y: -.25 }),
    part(cone(1, 1.3, 4), 0x8a5a32, { x: 2.6, rz: -Math.PI / 2, y: .02, sz: .95, sy: .55 }),
    part(box(5, .12, 2.06), 0x5e3c20, { y: .3 }), // the gunwale
    part(box(4.6, .1, 1.7), 0xb98a5a, { y: .15 }), // the bottom boards
    ...[-1.4, .6].map(x => part(box(.4, .1, 1.8), 0xb98a5a, { x, y: .45 })), // the thwarts
  ]))
}

// a hole in the ice: dark water in a ring of slush and the drilled-out ice beside it
const HOLE_MAT = standardMat({ color: 0x1c3440, roughness: .1 })
const SLUSH_MAT = standardMat({ color: 0xe4eef2, roughness: .85 })
HOLE_MAT.userData.noSnow = SLUSH_MAT.userData.noSnow = true
function hole() {
  const g = new THREE.Group()
  const ring = new THREE.Mesh(new THREE.CircleGeometry(.95, 14).rotateX(-Math.PI / 2), SLUSH_MAT); ring.position.y = .07
  const water = new THREE.Mesh(new THREE.CircleGeometry(.45, 12).rotateX(-Math.PI / 2), HOLE_MAT); water.position.y = .09
  const pile = new THREE.Mesh(new THREE.SphereGeometry(.5, 7, 4, 0, 6.3, 0, 1.4).scale(1, .35, .8), SLUSH_MAT); pile.position.set(.95, .05, .5)
  ring.receiveShadow = water.receiveShadow = pile.receiveShadow = true
  g.add(ring, water, pile)
  return g
}

// a kicksled (potkukelkka): two long runners, the uprights and handlebar at the back, the seat at the front; forward +x
function kicksled() {
  return mesh(merge([
    ...[-.32, .32].map(z => part(box(3.2, .06, .08), 0x8a8f93, { x: -.3, z })),
    ...[-.32, .32].map(z => part(box(.08, 1.9, .08), 0x9a6b3a, { x: -1.35, y: 0, z, rz: .12 })),
    part(box(.1, .1, .9), 0x2b2b2b, { x: -1.55, y: 1.88 }),
    part(box(.75, .1, .7), 0x9a6b3a, { x: .45, y: .85 }),
    ...[-.28, .28].map(z => part(box(.08, .85, .08), 0x9a6b3a, { x: .45, z })),
    part(box(.08, .7, .7), 0x9a6b3a, { x: .12, y: .9 }),
  ]))
}

export function buildFishing(L, scene) {
  const r = rng(31), P = fishingPlan(L.sdf, r)
  const summer = new THREE.Group(), winter = new THREE.Group()
  summer.visible = false; winter.visible = false
  scene.add(summer, winter)
  const boats = [], rods = []

  // summer: the boats (each turned on its anchor), their anglers on the thwarts, facing over the side; and the shore
  P.boats.forEach((b, i) => {
    const g = face(new THREE.Group(), b.a)
    g.position.set(b.x, 0, b.z)
    g.add(rowboat())
    for (let k = 0; k < b.anglers; k++) {
      const a = angler(COATS[(i * 2 + k) % COATS.length], false, .55)
      a.position.set(k ? .6 : -1.4, 0, 0); a.rotation.y = k ? -Math.PI / 2 : Math.PI / 2 // (out over each side)
      g.add(a); rods.push(a.userData.rod)
    }
    summer.add(g); boats.push({ g, ph: i * 2.1 })
  })
  if (P.shore) {
    const a = face(angler(COATS[4], false, .38), P.shore.a)
    a.position.set(P.shore.x, L.height(P.shore.x, P.shore.z), P.shore.z)
    a.add(mesh(part(box(.45, .38, .4), 0x2f6fb3, { x: -.04 }))) // a cool box to sit on
    summer.add(a); rods.push(a.userData.rod)
  }

  // winter: the holes and their fishers on boxes, and the sled
  P.holes.forEach((h, i) => {
    const o = hole(); o.position.set(h.x, 0, h.z); o.rotation.y = h.a; winter.add(o)
    const a = face(angler(COATS[(i + 1) % COATS.length], true, .34), h.fisher.a)
    a.position.set(h.fisher.x, .05, h.fisher.z)
    a.add(mesh(part(box(.4, .34, .36), i % 2 ? 0x2f6fb3 : 0xe4b45c, { x: -.03 }))) // the box they sit on
    winter.add(a); rods.push(a.userData.rod)
  })
  // the driller, and the shavings piled round where the auger goes in
  let auger = null
  if (P.drill) {
    const d = P.drill, g = face(driller(COATS[0], FISH.stand), d.person.a)
    g.position.set(d.person.x, .05, d.person.z)
    const chips = new THREE.Mesh(new THREE.SphereGeometry(.7, 9, 4, 0, 6.3, 0, 1.4).scale(1, .25, 1), SLUSH_MAT); chips.position.set(d.x, .05, d.z)
    winter.add(g, chips); auger = g.userData.auger
  }
  if (P.sled) { const s = face(kicksled(), P.sled.a); s.position.set(P.sled.x, .05, P.sled.z); winter.add(s) }

  return {
    plan: P,
    update(t, k, night, still, gone = false) {
      summer.visible = !gone && k < .5
      winter.visible = !gone && k >= .5
      if (still) return
      if (auger) auger.rotation.y = t * 5 // (a turn a little more than a second)
      if (summer.visible) for (const b of boats) { b.g.position.y = Math.sin(t * 1.2 + b.ph) * .1; b.g.rotation.x = Math.sin(t * .9 + b.ph) * .04 }
      // jigging: a little lift of the rod every second or two, each on its own beat
      rods.forEach((o, i) => { const j = Math.max(0, Math.sin(t * (2.2 + (i % 3) * .4) + i * 1.7)); o.rotation.z = j * j * .25 })
    },
  }
}
