// The man on a stool in the Hindhår forest, at the origin; where he sits and when is world/watcher.js.
import * as THREE from 'three/webgpu'
import { part, merge, mesh, MAT } from '../../world/kit.js'

// Seated on a three-legged stool, facing +z, his rig in groups that pivot: the hips (they shift on the stool), the
// torso at the waist, the head, and each arm at the shoulder and the elbow. userData.pose(t) moves them, t in seconds:
// the right arm pumps, the left hand grips the knee, the body rocks and the head lolls. About 5.5 tall at scale 1.
const SKIN = 0xf0c6a4, SHIRT = 0x3c5a99, PANTS = 0x2b3a55, HAIR = 0x6b4a2a, SHOE = 0x22201e, WOOD = 0x8a5a33
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d)
const C = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg)
const S = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h)
const flat = parts => mesh(merge(parts), MAT.vcFlat)
export function watcher() {
  const g = new THREE.Group()
  // the stool: its seat, and three legs splayed round it
  g.add(flat([part(C(.9, 1, .18, 10), WOOD, { y: 2.2 }),
    ...[0, 1, 2].map(i => { const a = i / 3 * Math.PI * 2; return part(B(.18, 2.2, .18), WOOD, { x: Math.cos(a) * .6, y: 1, z: Math.sin(a) * .6 }) })]))
  // hips and legs: thighs level, shins down
  const hips = new THREE.Group(); hips.position.y = 2.5; g.add(hips)
  hips.add(flat([part(B(1.5, .7, .9), PANTS, { y: .1 }), ...[-1, 1].flatMap(sd => [
    part(B(.55, .5, 1.5), PANTS, { x: sd * .5, y: .2, z: .75 }),
    part(B(.5, 2.2, .5), PANTS, { x: sd * .5, y: -.95, z: 1.4 }),
    part(B(.55, .35, .95), SHOE, { x: sd * .5, y: -2.2, z: 1.55 }),
  ])]))
  // the torso pivots at the waist, so he can rock
  const torso = new THREE.Group(); torso.position.y = .45; hips.add(torso)
  torso.add(flat([part(C(.62, .78, 1.7, 8), SHIRT, { y: .85 })]))
  // the head: wide staring eyes, googly pupils and a gaping mouth
  const head = new THREE.Group(); head.position.y = 2.05; torso.add(head)
  head.add(flat([
    part(S(.48), SKIN), part(new THREE.SphereGeometry(.5, 10, 6, 0, Math.PI * 2, 0, 1.35), HAIR, { y: .04 }),
    part(S(.16, 8, 6), 0x3a1f1f, { y: -.22, z: .42, sy: 1.2, sz: .6 }),
    ...[-1, 1].flatMap(sd => [part(S(.15, 8, 6), 0xfbfaf4, { x: sd * .18, y: .12, z: .4 }), part(S(.06, 6, 5), 0x16221d, { x: sd * .18, y: .12, z: .53 })]),
  ]))
  // the arms: shoulder, upper arm, elbow, forearm and a big mitten of a hand
  const arm = x => {
    const shoulder = new THREE.Group(); shoulder.position.set(x, 1.5, 0); torso.add(shoulder)
    shoulder.add(flat([part(B(.4, 1.1, .4), SHIRT, { y: -.55 })]))
    const elbow = new THREE.Group(); elbow.position.y = -1.1; shoulder.add(elbow)
    elbow.add(flat([part(B(.34, 1, .34), SKIN, { y: -.5 }), part(S(.26, 8, 6), SKIN, { y: -1.05, sx: 1.8, sy: 1.5, sz: 1.8 })]))
    return { shoulder, elbow }
  }
  const right = arm(-.85), left = arm(.85)
  g.userData.pose = t => {
    const pump = Math.sin(t * 7), sway = Math.sin(t * 3.5), bounce = Math.abs(pump)
    right.shoulder.rotation.set(-1.15 + pump * .25, 0, .25)
    right.elbow.rotation.x = -.9 - Math.max(0, pump) * .5
    left.shoulder.rotation.set(-.5, 0, -.55)
    left.elbow.rotation.x = -1.1
    torso.rotation.set(-.08 - bounce * .05, 0, sway * .06)
    hips.position.x = sway * .08
    head.rotation.set(.1 + bounce * .06, 0, sway * .1)
    head.position.y = 2.05 + bounce * .04
  }
  g.userData.pose(0)
  return g
}
