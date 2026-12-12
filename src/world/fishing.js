// The fishing spot in the bay east of the Sköldvik berth (where things go: fishspot.js). Summer: anglers in anchored
// rowboats and one on the shore; winter: ice fishers on boxes by their holes, someone drilling a new hole with an ice
// auger (it turns), and a kicksled. update(t, k, night, still, gone) swaps the two with the ice (k: winter.js's, as the boats are hidden),
// bobs the boats and jigs the rods (not with still), and hides it all once the paperclips have the bay (gone).
import { features, hand } from '../assets/people/features.js'
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'
import { rng } from './geo.js'
import { part, merge, box, cyl, cone, ball, mesh, MAT } from './kit.js'
import { fishingPlan, FISH } from './fishspot.js'
import { HUMAN_H, HUMAN_SCALE } from '../assets/people/person.js'

export const FISH_PERSON_SCALE = HUMAN_H / 3.95

const COATS = [0x2f4f7a, 0xc8312a, 0x3e5a3a, 0xd6862e, 0x2b2b2b, 0x7b3f8f]
const SKIN = 0xf0c6a4
// the model's forward is +x; a heading a (facing (cos a, sin a) in x, z) turns it by -a about y
const face = (o, a) => { o.rotation.y = -a; return o }

// Keep the knit trim, mittens and equipment visible through the snow.
const gear = standardMat({ vertexColors: true, roughness: .8 })
gear.userData.noSnow = true
function beanie(y, color) {
  return [
    part(new THREE.SphereGeometry(.45, 10, 6, 0, 6.3, 0, 1.5), color, { y }),
    part(cyl(.47, .47, .12, 10), 0xf3e7c9, { y }),
    part(ball(.13, 0), 0xf3e7c9, { y: y + .46 }),
  ]
}

// a seated angler facing +x, in coat colour c, a beanie in winter or a cap in summer, sitting at height y (on a box or
// a thwart), and the rod (a group of its own so it can jig) held out over the water ahead
function angler(c, winter, y) {
  const g = new THREE.Group(), s = FISH_PERSON_SCALE
  const body = new THREE.Group()
  body.position.y = y
  body.scale.setScalar(s)
  body.add(mesh(merge([
    part(box(.9, .45, .8), 0x2b3a55, { x: .35, y: 0 }), // thighs
    winter ? [-.2, .2].flatMap(z => [
      part(cyl(.16, .17, .8, 7), 0x2b3a55, { x: .75, y: -.8, z }),
      part(box(.53, .25, .34), 0x272528, { x: .84, y: -.93, z }),
    ]) : part(box(.35, .9, .7), 0x2b3a55, { x: .75, y: -.9 }), // shins
    part(cyl(.5, .55, 1.3, 8), c, { y: .2 }),
    part(new THREE.SphereGeometry(.42, 10, 8), SKIN, { y: 1.85 }),
    ...features(SKIN, 1.85, .42, Math.PI / 2),
    ...[-1, 1].flatMap(side => [
      part(cyl(.115, .14, .72, 6), c, { y: 1.21, z: side * .4, rz: -1.88, ry: side * .45 }),
      ...hand(winter ? 0x342f2c : SKIN, .62, .99, side * .088, .129, side),
    ]),
    winter
      ? beanie(1.9, c === COATS[1] ? COATS[0] : COATS[1])
      : part(cyl(.46, .46, .22, 10), 0xe9d9a0, { y: 2.05 }),
    winter ? null : part(box(.5, .06, .7), 0xe9d9a0, { x: .4, y: 2.05 }),
  ]), winter ? gear : MAT.vc))
  g.add(body)
  const rod = new THREE.Group(); rod.position.set(.6 * s, y + 1 * s, 0)
  const tilt = winter ? .35 : .7
  const len = winter ? (FISH.seat - rod.position.x) / Math.cos(tilt) : 3.6 * s
  // the line: from the rod's tip down to just under the water (or into the hole)
  const tipY = Math.sin(tilt) * len, drop = y + 1 * s + tipY + .2
  rod.add(mesh(merge([
    part(cyl(.035 * s, .06 * s, len, 4), winter ? 0xd8d4c8 : 0x3a3a3a, { rz: -Math.PI / 2 + tilt }),
    winter ? part(cyl(.055, .055, .05, 8), 0xf5a826, { x: .09, rx: Math.PI / 2, z: -.025 }) :
    part(cyl(.012 * s, .012 * s, drop, 3), 0xe8e8e8, { x: Math.cos(tilt) * len, y: tipY - drop }),
  ]), MAT.vc, { shadow: false }))
  if (winter) {
    // Pivot the line at the tip so lifting the rod keeps the line vertical.
    const line = mesh(part(cyl(.005, .005, drop, 4), 0xe8e8e8, { y: -drop }), gear, { shadow: false })
    line.position.set(FISH.seat - rod.position.x, tipY, 0)
    rod.add(line)
    rod.userData.line = line
  }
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
    ...beanie(3.55, COATS[1]),
    ...[-.35, .35].map(z => part(cyl(.13, .13, .85, 5), c, { x: .1, y: 2.8, z, rz: -1.75 })), // the arms, out to the crank
  ]).scale(s, s, s), gear)
  personMesh.position.x = stand - .9 * s
  g.add(personMesh)
  // Keep the crank under the mittens while the cutting spiral spins.
  g.add(mesh(merge([
    part(cyl(.06, .06, 2.45, 6), 0x9aa0a4, { x: .9 }),
    part(box(.06, .06, .7), 0x9aa0a4, { x: .9, y: 2.42 }),
    ...[-.35, .35].map(z => part(cyl(.075, .075, .36, 6), 0x1d1f21, { x: .9, y: 2.43, z })),
  ]).scale(s, s, s), gear))
  const auger = new THREE.Group()
  auger.position.x = stand
  auger.add(mesh(merge(Array.from({ length: 24 }, (_, i) => {
    const a = i * Math.PI / 6
    return part(box(.24, .035, .125).rotateX(.35), 0xd95123, {
      x: .12 * Math.cos(a), y: .04 + i * .04, z: -.12 * Math.sin(a), ry: a,
    })
  })).scale(s, s, s), gear))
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

// A small bore with a wet inner lip and loose ice chips. The unfinished bore still has a plug of ice.
function hole(drilling = false) {
  const parts = [
    part(cyl(.145, .19, .035, 14), 0xd7e9f1, { y: .045 }),
    part(cyl(.112, .125, .008, 14), 0x7eafc0, { y: .08 }),
    part(cyl(.095, .095, .006, 14), drilling ? 0xc4dce6 : 0x102c3b, { y: .088 }),
  ]
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, r = .16 + .025 * (i % 4)
    parts.push(part(ball(.03 + .009 * (i % 3), 0), i % 2 ? 0xf5fbff : 0xb9d7e6,
      { x: r * Math.cos(a), z: r * Math.sin(a), y: .065, sy: .65, ry: a }))
  }
  return mesh(merge(parts), gear, { shadow: false })
}

// Adult kicksled in metres, facing +x. The rider stands on the long tails behind the seat.
function kicksled() {
  const wood = 0xc48a49, red = 0xb92f24, steel = 0x8697a1, rubber = 0x25282c
  const parts = [
    part(box(.05, .05, .61), wood, { x: .04, y: .91 }),
    ...[.55, .69].map(y => part(box(.035, .105, .42), red, { x: .15 - .12 * y, y })),
    ...[.21, .32, .43, .54].map(x => part(box(.095, .035, .45), wood, { x, y: .42 })),
    part(box(.04, .045, .41), steel, { x: .54, y: .11 }),
    ...[-1, 1].flatMap(side => {
      const z = side * .2
      return [
        part(box(1.72, .042, .027), steel, { x: -.09, z }),
        part(box(.04, .19, .027), steel, { x: .76, y: .02, z, rz: -.86 }),
        part(box(.27, .025, .065), rubber, { x: -.39, y: .042, z }),
        part(box(.046, .91, .045), red, { x: .15, y: .03, z, rz: .12 }),
        part(box(.045, .36, .04), red, { x: -.19, y: .03, z, rz: -.95 }),
        part(box(.51, .05, .045), red, { x: .34, y: .37, z }),
        part(box(.04, .35, .04), wood, { x: .54, y: .03, z }),
        part(box(.066, .066, .13), rubber, { x: .04, y: .9, z: .275 * side }),
      ]
    }),
  ]
  return mesh(merge(parts).scale(HUMAN_SCALE, HUMAN_SCALE, HUMAN_SCALE), gear)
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
    a.add(mesh(merge([
      part(box(.4, .29, .36), i % 2 ? 0x2f6fb3 : 0xe4b45c, { x: -.03 }),
      part(box(.42, .05, .38), 0xeee7d7, { x: -.03, y: .29 }),
      part(box(.03, .08, .08), 0x353942, { x: -.235, y: .235 }),
      // Stainless flask with a coloured cup beside the tackle box.
      part(cyl(.049, .049, .21, 8), 0xacbdc4, { z: .28 }),
      part(cyl(.05, .05, .06, 8), 0xb83229, { z: .28, y: .21 }),
    ]), gear))
    winter.add(a); rods.push(a.userData.rod)
  })
  // the driller, and the shavings piled round where the auger goes in
  let auger = null
  if (P.drill) {
    const d = P.drill, g = face(driller(COATS[0], FISH.stand), d.person.a)
    g.position.set(d.person.x, .05, d.person.z)
    const chips = hole(true)
    chips.position.set(d.x, 0, d.z)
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
      rods.forEach((o, i) => {
        const j = Math.max(0, Math.sin(t * (2.2 + (i % 3) * .4) + i * 1.7))
        o.rotation.z = j * j * .25
        if (o.userData.line) o.userData.line.rotation.z = -o.rotation.z
      })
    },
  }
}
