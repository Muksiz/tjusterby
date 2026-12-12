// A refinery worker (Sköldvik, issue #29): blue workwear with yellow hi-vis bands, boots, gloves and a hard hat, in one of
// a few poses. The model faces +z with its feet at the origin, WORKER_H tall to the hat's top: the size of the game's
// other people (person.js HUMAN_H: 1.8 m at the cars' board scale), drawn at 1.8 and scaled by WORKER_SCALE.
// workerParts gives its coloured parts (to merge many into one mesh: workers); worker gives one as a mesh.
import { features, hand } from './features.js'
import * as THREE from 'three/webgpu'
import { part, merge, cyl, mesh, MAT } from '../../world/kit.js'
import { skin, HUMAN_SCALE, HUMAN_H } from './person.js'

export const WORKER_SCALE = HUMAN_SCALE
export const WORKER_H = HUMAN_H
const BLUE = 0x1f4f9c, NAVY = 0x1b2f57, HIVIS = 0xf2c61f, BOOT = 0x26221f, GLOVE = 0xd9b44a
const HATS = [0xf4f4f0, 0xf2c61f, 0xf4f4f0, 0x2f6fd1]
// stand: arms down; work: both hands forward (at a valve or a gauge); reach: one arm up with a wrench; climb: on a
// ladder, both arms up, one knee raised
export const POSES = ['stand', 'work', 'reach', 'climb']
// [shoulder angle (about x: + swings the arm forward), its spread] for the left and right arms
const ARMS = { stand: [[.1, .12], [.1, .12]], work: [[1.25, .05], [1.1, .05]], reach: [[.25, .12], [2.85, .05]], climb: [[2.9, .1], [2.6, .1]] }

// an arm or a leg: a cylinder hanging down from its pivot (len long), swung by rx, spread by rz
function limb(r0, r1, len, color, { x, y, rx = 0, rz = 0 }) {
  return part(new THREE.CylinderGeometry(r0, r1, len, 7).translate(0, -len / 2, 0), color, { x, y, rx: -rx, rz })
}

export function workerParts(i = 0, pose = 'stand') {
  const p = [], hat = HATS[i % HATS.length], arms = ARMS[pose] ?? ARMS.stand
  // legs: trousers with a hi-vis band below the knee, boots; climbing, the right knee comes up to the next rung
  for (const [side, lift] of [[-1, 0], [1, pose === 'climb' ? .9 : 0]]) {
    const x = side * .11, hip = .82
    p.push(limb(.1, .085, .74, NAVY, { x, y: hip, rx: lift }))
    const fy = hip - Math.cos(lift) * .74, fz = Math.sin(lift) * .74
    p.push(part(cyl(.095, .095, .07, 7), HIVIS, { x, y: hip - Math.cos(lift) * .5 - .035, z: Math.sin(lift) * .5 }))
    p.push(part(new THREE.BoxGeometry(.17, .12, .28), BOOT, { x, y: fy + .02, z: fz + .05 }))
  }
  // the jacket, its hi-vis bands round the chest and the waist, the collar
  p.push(part(cyl(.2, .22, .62, 9), BLUE, { y: .8 }))
  p.push(part(cyl(.215, .215, .07, 9), HIVIS, { y: 1.12 }), part(cyl(.225, .225, .06, 9), HIVIS, { y: .9 }))
  p.push(part(cyl(.11, .17, .08, 9), BLUE, { y: 1.42 }))
  // the arms (sleeves with a hi-vis band, gloves); reaching up, a wrench in the right hand
  arms.forEach(([rx, rz], k) => {
    const side = k ? 1 : -1, x = side * .25, y = 1.36
    p.push(limb(.07, .065, .5, BLUE, { x, y, rx, rz: side * rz }))
    const hx = x + side * Math.sin(rz) * .55, hy = y - Math.cos(rx) * .55, hz = Math.sin(rx) * .55
    p.push(part(cyl(.072, .072, .06, 7), HIVIS, { x: x + side * Math.sin(rz) * .3, y: y - Math.cos(rx) * .3 - .03, z: Math.sin(rx) * .3 }))
    p.push(...hand(GLOVE, hx, hy, hz, .077, side))
    if (pose === 'reach' && k) p.push(part(new THREE.BoxGeometry(.05, .3, .05), 0x8d9294, { x: hx, y: hy + .15, z: hz }))
  })
  p.push(...features(skin[i % skin.length], 1.56, .14))
  // the head and the hard hat (a dome with a brim)
  p.push(part(new THREE.SphereGeometry(.14, 9, 7), skin[i % skin.length], { y: 1.56 }))
  p.push(part(new THREE.SphereGeometry(.165, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hat, { y: 1.6 }))
  p.push(part(cyl(.2, .2, .025, 10), hat, { y: 1.6 }))
  for (const g of p) g.scale(WORKER_SCALE, WORKER_SCALE, WORKER_SCALE)
  return p
}

export const worker = (i = 0, pose = 'stand') => mesh(merge(workerParts(i, pose)), MAT.vc)

// many workers as one mesh: a list of { x, y, z, a (rotation.y), pose, i }
export function workers(list) {
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1)
  return mesh(merge(list.map(({ x, y, z, a = 0, pose, i = 0 }) => {
    _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(_up, a), _s)
    return workerParts(i, pose).map(g => g.applyMatrix4(_m))
  })), MAT.vc)
}
