// People and small things, each at the origin: a person (a protester with a sign, or without), and an envelope.
// Where they gather is world/sites.js.
import * as THREE from 'three'
import { part, merge, box, cyl, mesh, signTexture, twoSided } from '../world/kit.js'

// ---------- people ----------
const SIGN_TEXTS = ['NEJ!', 'VÅR BY!', 'EI!', 'STOPP!', 'HÖ > MOLN', 'RÄDDA\nTJUSTERBY', 'BORT MED\nKUVERTEN', 'TYST!']
const signTex = SIGN_TEXTS.map(t => signTexture(t, { w: 128, h: 96, bg: '#fbfaf4', fg: '#c8312a', font: '800 30px Rubik, sans-serif', border: '#16221d' }))
const skin = [0xf0c6a4, 0xe0b08a, 0xf3d2b8]
const shirts = [0x3c5a99, 0xd6862e, 0x7b3f8f, 0x2f8a5a, 0xc8312a, 0xe4b45c, 0x2b2b2b]
function person(i, sign = true) {
  const g = new THREE.Group()
  const body = mesh(merge([
    part(cyl(.35, .45, 1.1, 6), 0x2b3a55, { y: 0 }),
    part(cyl(.55, .5, 1.6, 8), shirts[i % shirts.length], { y: 1.1 }),
    part(new THREE.SphereGeometry(.48, 10, 8), skin[i % 3], { y: 3.1 }),
    part(new THREE.SphereGeometry(.5, 10, 6, 0, 6.3, 0, 1.4), i % 2 ? 0x6b4a2a : 0xe9d9a0, { y: 3.15 }),
  ]))
  g.add(body)
  if (sign) {
    if (i % 4 === 3) {
      g.add(mesh(merge([part(cyl(.07, .07, 4, 4), 0x6b4a2a, { x: .7, y: .8 }), part(box(.8, .08, .08), 0x777777, { x: .7, y: 4.8 }), ...[-.3, 0, .3].map(x => part(box(.06, .8, .06), 0x777777, { x: .7 + x, y: 4.8 }))])))
    } else {
      const stick = mesh(part(cyl(.07, .07, 3.4, 4), 0x6b4a2a, { x: .7, y: 1.2 }))
      const plate = new THREE.Mesh(twoSided(2.4, 1.8), new THREE.MeshStandardMaterial({ map: signTex[i % signTex.length] }))
      plate.position.set(.7, 4.8, .05)
      plate.castShadow = true
      g.add(stick, plate)
    }
  }
  return g
}

// ---------- envelope ----------
function envelope() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 90
  const c = cv.getContext('2d')
  c.fillStyle = '#d9a95a'; c.fillRect(0, 0, 128, 90)
  c.strokeStyle = '#8a6420'; c.lineWidth = 4; c.beginPath(); c.moveTo(2, 4); c.lineTo(64, 52); c.lineTo(126, 4); c.stroke()
  c.fillStyle = '#b8862e'; c.fillRect(54, 44, 20, 14)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  const m = new THREE.Mesh(new THREE.BoxGeometry(6, .3, 4.2), [
    new THREE.MeshStandardMaterial({ color: 0xc89a4c }), new THREE.MeshStandardMaterial({ color: 0xc89a4c }),
    new THREE.MeshStandardMaterial({ map: t }), new THREE.MeshStandardMaterial({ color: 0xc89a4c }),
    new THREE.MeshStandardMaterial({ color: 0xc89a4c }), new THREE.MeshStandardMaterial({ color: 0xc89a4c }),
  ])
  m.castShadow = true
  return m
}

export { skin, person, envelope }
