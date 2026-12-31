// The village parties: the sausage party (korv) by the school and the Laxfest (lax) in Saxby, built in metres at the people's size
// (person.js HUMAN_SCALE). Both: a flag on its pole, two laid trestle tables with benches and guests standing about. The sausage
// party has a kettle grill full of sausages, the Laxfest a fire with fillets nailed up on planks round it.
// userData: guests (who hop), fires ({ korv, lax }: the group shown at each), smoke: how high over the ground it rises from.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { box, cyl, merge, mesh, part, signTexture, twoSided } from '../../world/kit.js'
import { HUMAN_SCALE, person } from '../people/person.js'

const wood = 0xa87a4a, dark = 0x7a5a3a, black = 0x222426, steel = 0x9aa0a4, sausage = 0xa8442c, bun = 0xe0b878, salmon = 0xe98a66
const FLAGS = { korv: ['KORV', '#e4b45c', '#6a2a10'], lax: ['LAX', '#f2a48c', '#1f4a6e'] }
const TABLES = [[2.6, -.9, .08], [2.5, 1.5, -.05]]

// a trestle table 2.2 m long and .74 high with a bench on each side; what: a cloth and what stands on it
function table(x, z, a, k) {
  const P = [
    part(box(2.2, .05, .74), wood, { y: .7 }), part(box(1.5, .012, .76), k ? 0xf1efe6 : 0xc8453a, { y: .75 }),
    ...[-.8, .8].flatMap(u => [part(box(.06, .7, .5), dark, { x: u }), part(box(.08, .05, .62), dark, { x: u, y: .65 })]),
    ...[-.68, .68].flatMap(v => [part(box(2.2, .045, .27), wood, { y: .4, z: v }), ...[-.85, .85].map(u => part(box(.05, .4, .22), dark, { x: u, z: v }))]),
    // a stack of cups, the mustard and the ketchup
    part(cyl(.04, .03, .2, 8), 0xf4f3ee, { x: .02, y: .762, z: .1 }), part(cyl(.03, .035, .17, 8), 0xe3b21c, { x: -.05, y: .762, z: -.05 }), part(cyl(.03, .035, .17, 8), 0xb8281e, { x: .05, y: .762, z: -.08 }), ...[-.05, .05].map((u, i) => part(cyl(.006, .014, .05, 6), i ? 0xb8281e : 0xe3b21c, { x: u, y: .93, z: i ? -.08 : -.05 })),
  ]
  return P.map(g => g.rotateY(a).translate(x, 0, z))
}
// what is on its plates: a bun with a sausage, or a piece of salmon with a slice of lemon and some potatoes
function plates(x, z, a, lax) {
  return [-.55, -.2, .2, .55].flatMap((u, i) => {
    const v = i % 2 ? .2 : -.2, plate = part(cyl(.11, .09, .015, 10), 0xf4f3ee, { x: u, y: .762, z: v })
    return [plate, ...(lax ? [part(box(.13, .025, .06), salmon, { x: u, y: .777, z: v - .02, ry: .3 }), part(cyl(.02, .02, .008, 8), 0xf0d84a, { x: u + .05, y: .777, z: v + .045 }), ...[0, 1].map(k => part(cyl(.02, .018, .025, 6), 0xe9d9a0, { x: u - .05 + k * .04, y: .777, z: v + .05 }))]
      : [part(cyl(.032, .032, .15, 6).rotateZ(Math.PI / 2), bun, { x: u, y: .8, z: v }), part(cyl(.016, .016, .19, 5).rotateZ(Math.PI / 2), sausage, { x: u, y: .825, z: v })])]
  }).map(g => g.rotateY(a).translate(x, 0, z))
}

// the kettle grill, .85 m to its grate: the kettle on three legs, its handles, the coals, the grate's bars and the sausages on it
function grill() {
  const top = .82, P = [
    part(cyl(.34, .2, .26, 14), black, { y: top - .28 }), part(cyl(.35, .35, .03, 14), 0x33373a, { y: top - .03 }), part(cyl(.32, .32, .012, 14), 0x4a2416, { y: top - .012 }),
    ...[0, 1, 2].map(k => part(cyl(.014, .014, .62, 5), steel, { x: Math.cos(k * 2.094) * .22, z: Math.sin(k * 2.094) * .22, rx: Math.sin(k * 2.094) * .16, rz: -Math.cos(k * 2.094) * .16 })),
    part(cyl(.13, .13, .02, 10), steel, { y: .3 }), ...[-1, 1].map(s => part(box(.05, .03, .2), dark, { z: 0, x: s * .38, y: top - .09 })),
  ]
  for (let i = -4; i <= 4; i++) P.push(part(box(.008, .008, 2 * Math.sqrt(.33 ** 2 - (i * .07) ** 2)), steel, { x: i * .07, y: top + .005 }))
  for (let i = 0; i < 9; i++) { const v = -.22 + (i % 3) * .2, u = -.18 + Math.floor(i / 3) * .18; P.push(part(cyl(.02, .02, .14, 6).rotateZ(Math.PI / 2), i % 4 ? sausage : 0x7e2f1c, { x: u, y: top + .018, z: v, ry: (i % 3 - 1) * .2 })) }
  // a side table with the tongs, the raw ones in a tray and a bag of charcoal
  P.push(part(box(.5, .03, .4), wood, { x: -.75, y: .78 }), ...[[-.95, -.15], [-.55, -.15], [-.95, .15], [-.55, .15]].map(([x, z]) => part(box(.035, .78, .035), dark, { x, z })), part(box(.3, .04, .2), 0xd7dadc, { x: -.75, y: .81, z: .05 }), ...[0, 1, 2, 3].map(i => part(cyl(.018, .018, .16, 6), 0xc9705a, { x: -.84 + i * .05, y: .85, z: -.02, rx: Math.PI / 2 })), part(box(.02, .012, .3), steel, { x: -.56, y: .81, ry: .2 }), part(box(.3, .42, .18), 0x3a2c22, { x: -.75, z: .35, ry: .3 }))
  return P
}

// the Laxfest's fire: a ring of stones, logs, and planks leaning in over it all round with a fillet on each
function fire() {
  const P = []
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; P.push(part(box(.2, .14, .16), i % 2 ? 0x7d7f7e : 0x8f918e, { x: Math.cos(a) * .62, z: Math.sin(a) * .62, ry: -a + i })) }
  for (let i = 0; i < 5; i++) P.push(part(cyl(.05, .05, .7, 6).rotateZ(Math.PI / 2), 0x3b2a20, { y: .1 + (i % 2) * .07, ry: i * .7 }))
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + .3, plank = [part(box(.03, .95, .26), 0xb98a55, {}), part(box(.03, .62, .19), salmon, { x: -.03, y: .22 }), ...[.32, .5, .68].map(y => part(box(.012, .02, .19), 0xf6c0a0, { x: -.05, y }))]
    P.push(...plank.map(g => g.rotateZ(.3).translate(1, 0, 0).rotateY(-a)))
  }
  return P
}

const flames = () => mesh(merge([0, 1, 2, 3].map(i => part(new THREE.ConeGeometry(.12 - i * .012, .5 - i * .06, 6).translate(0, .25, 0), 0xffffff, { x: Math.cos(i * 1.9) * .13, y: .1, z: Math.sin(i * 1.9) * .13 }))), standardMat({ color: 0xff9a30, emissive: 0xff6a10, emissiveIntensity: 1.6, roughness: 1 }))

export function festival() {
  const g = new THREE.Group(), world = new THREE.Group(), guests = []
  world.scale.setScalar(HUMAN_SCALE); g.add(world)
  world.add(mesh(merge([...TABLES.flatMap(([x, z, a], k) => table(x, z, a, k)), part(cyl(.035, .045, 4.6, 8), 0xe4e6e6, { x: -1.7, z: -1.5 }), part(new THREE.SphereGeometry(.07, 8, 6), 0xd8b04a, { x: -1.7, y: 4.62, z: -1.5 })])))
  const fires = { korv: new THREE.Group(), lax: new THREE.Group() }
  fires.korv.add(mesh(merge([...grill(), ...TABLES.flatMap(t => plates(...t))]))); fires.lax.add(mesh(merge([...fire(), ...TABLES.flatMap(t => plates(...t, true))])), flames())
  // (one flag each: swapping one flag's texture could leave KORV up at the Laxfest)
  for (const [k, [text, bg, fg]] of Object.entries(FLAGS)) {
    const f = new THREE.Mesh(twoSided(1.7, 1.05), standardMat({ map: signTexture(text, { w: 128, h: 80, bg, fg, font: '800 40px Rubik, sans-serif' }) }))
    f.position.set(-.83, 3.98, -1.5); f.castShadow = true
    fires[k].add(f); fires[k].visible = k === 'korv'; world.add(fires[k])
  }
  // the cook at the grill, some by the fire and the tables, all turned to what they stand at
  const at = [[-.05, -.85, 0, 0], [-.9, 1.1, 0, 0], [.9, 1.2, 0, 0], [1.15, -.2, 0, 0], [2.2, -2.1, 2.6, -.9], [3.9, -1.7, 2.6, -.9], [4.2, .3, 2.5, .3], [3.7, 2.7, 2.5, 1.5], [1.6, 2.8, 2.5, 1.5], [-1.4, -.5, 0, 0]]
  at.forEach(([x, z, tx, tz], k) => {
    const p = person(k + 2, false)
    p.position.set(x * HUMAN_SCALE, 0, z * HUMAN_SCALE); p.rotation.y = Math.atan2(tx - x, tz - z)
    g.add(p); guests.push(p)
  })
  Object.assign(g.userData, { guests, fires, smoke: .95 * HUMAN_SCALE })
  return g
}
