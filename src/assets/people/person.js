// A person, with a protest sign or without, in one of a few skin tones and shirts.
// Every human in the game is sized to HUMAN_H: 1.8 m at HUMAN_SCALE, .8 of a metre a board unit (1.44 board units; the cars are drawn at CAR_SIZE, .9).
import { features, hand, wearsGlasses, HAIR } from './features.js'
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, mesh, signTexture, twoSided } from '../../world/kit.js'

export const HUMAN_SCALE = .8
export const HUMAN_H = 1.8 * HUMAN_SCALE
const PERSON_SCALE = HUMAN_H / 3.65

// ---------- people ----------
const SIGN_TEXTS = ['NEJ!', 'VÅR BY!', 'EI!', 'STOPP!', 'HÖ > MOLN', 'RÄDDA\nTJUSTERBY', 'BORT MED\nKUVERTEN', 'TYST!']
// (painted when the first sign is made: the canoes' and smokers' people need no canvas. The letters as large as the longest line has room for)
let signTex = null
const paintSigns = () => SIGN_TEXTS.map(t => signTexture(t, { w: 128, h: 96, bg: '#fbfaf4', fg: '#c8312a', font: `800 ${Math.min(30, Math.floor(112 / (.7 * Math.max(...t.split('\n').map(l => l.length)))))}px Rubik, sans-serif`, border: '#16221d' }))
const skin = [0xf0c6a4, 0xe0b08a, 0xf3d2b8]
const shirts = [0x3c5a99, 0xd6862e, 0x7b3f8f, 0x2f8a5a, 0xc8312a, 0xe4b45c, 0x2b2b2b]
function person(i, sign = true) {
  const g = new THREE.Group(), s = PERSON_SCALE
  const body = mesh(merge([
    ...[-1, 1].flatMap(side => [
      part(cyl(.18, .16, 1.22, 7), 0x2b3a55, { x: side * .21 }),
      part(box(.32, .16, .49), 0x262528, { x: side * .21, z: .07 }),
      part(cyl(.115, .145, .87, 7), shirts[i % shirts.length], { x: side * .66, y: 1.52, rz: side * .2 }),
      ...hand(skin[i % 3], side * .69, 1.48, 0, .155, side),
    ]),
    part(cyl(.55, .5, 1.6, 8), shirts[i % shirts.length], { y: 1.1 }),
    ...features(skin[i % 3], 3.1, .48, 0, false, wearsGlasses(i)),
    part(new THREE.SphereGeometry(.48, 10, 8), skin[i % 3], { y: 3.1 }),
    part(new THREE.SphereGeometry(.5, 10, 6, 0, 6.3, 0, 1.4), i % 2 ? HAIR[(i >> 1) % HAIR.length] : 0xc41e2a, { y: 3.15 }),
    ...(i % 2 ? [] : [part(box(.74, .044, .49), 0xc41e2a, { y: 3.29, z: .43, rx: .09 })]),
  ]).scale(s, s, s))
  g.add(body)
  if (sign) {
    if (i % 4 === 3) {
      g.add(mesh(merge([part(cyl(.07, .07, 4, 4), 0x6b4a2a, { x: .7, y: .8 }), part(box(.8, .08, .08), 0x777777, { x: .7, y: 4.8 }), ...[-.3, 0, .3].map(x => part(box(.06, .8, .06), 0x777777, { x: .7 + x, y: 4.8 }))]).scale(s, s, s)))
    } else {
      const stick = mesh(part(cyl(.07, .07, 3.4, 4), 0x6b4a2a, { x: .7, y: 1.2 }).scale(s, s, s))
      const plate = new THREE.Mesh(twoSided(2.4 * s, 1.8 * s), standardMat({ map: (signTex ??= paintSigns())[i % SIGN_TEXTS.length] }))
      plate.position.set(.7 * s, 4.8 * s, .05 * s)
      plate.castShadow = true
      g.add(stick, plate)
    }
  }
  return g
}

export { skin, shirts, person }
