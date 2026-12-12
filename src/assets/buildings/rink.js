// The hockey rink.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, MAT, mesh } from '../../world/kit.js'
import { HUMAN_H } from '../people/person.js'

function rink() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256
  const c = cv.getContext('2d')
  c.fillStyle = '#eef6fa'; c.fillRect(0, 0, 512, 256)
  c.fillStyle = '#d63f2e'; c.fillRect(253, 0, 6, 256)
  c.fillStyle = '#2f6fb3'; c.fillRect(170, 0, 8, 256); c.fillRect(334, 0, 8, 256)
  c.strokeStyle = '#2f6fb3'; c.lineWidth = 3; c.beginPath(); c.arc(256, 128, 36, 0, 7); c.stroke()
  c.strokeStyle = '#d63f2e'; for (const [x, y] of [[90, 70], [90, 186], [422, 70], [422, 186]]) { c.beginPath(); c.arc(x, y, 26, 0, 7); c.stroke() }
  c.fillStyle = 'rgba(0,0,0,.6)'; c.font = '700 28px Rubik, sans-serif'; c.textAlign = 'center'; c.fillText('TJUSTERBY HÖ', 256, 138)
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
  const g = new THREE.Group()
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(28, 14).rotateX(-Math.PI / 2), standardMat({ map: tex, roughness: .15, metalness: .1 }))
  ice.position.y = .3; ice.receiveShadow = true
  g.add(ice)
  const boards = []
  for (const s of [-1, 1]) { boards.push(part(box(28.4, 1.1, .3), 0xf4f4f2, { z: s * 7.1 }), part(box(.3, 1.1, 14.4), 0xf4f4f2, { x: s * 14.1 }), part(box(28.4, .2, .32), 0x2f6fb3, { z: s * 7.1, y: 1.1 }), part(box(.32, .2, 14.4), 0x2f6fb3, { x: s * 14.1, y: 1.1 })) }
  for (const [x, z] of [[-15, -8], [15, -8], [-15, 8], [15, 8]]) boards.push(part(box(.35, 11, .35), 0x777777, { x, z }), part(box(2, .8, .6), 0x444444, { x, z, y: 11 }))
  boards.push(part(box(16, 1.2, 3), 0x7a5a3a, { z: 10 }), part(box(16, 1.2, 1.5), 0x7a5a3a, { z: 11, y: 1.2 }))
  g.add(mesh(merge(boards)))
  const lampGeo = box(1.6, .4, .5)
  for (const [x, z] of [[-15, -8], [15, -8], [-15, 8], [15, 8]]) { const l = new THREE.Mesh(lampGeo, MAT.lamp); l.position.set(x, 11.6, z); g.add(l) }
  // a few players
  const players = []
  for (let k = 0; k < 6; k++) {
    const p = mesh(merge([part(cyl(.45, .5, 1.4, 6), k < 3 ? 0xd63f2e : 0x2f6fb3, { y: .2 }), part(new THREE.SphereGeometry(.38, 8, 6), 0xf4f4f2, { y: 1.9 }), part(box(.12, .1, 1.6), 0x333333, { x: .4, y: .2, z: .5, ry: .4 })]))
    p.scale.setScalar(HUMAN_H / 2.28)
    p.position.y = .3
    g.add(p); players.push({ p, ph: k * 1.1, r: 3 + k % 3 * 2.2 })
  }
  g.userData.players = players
  return g
}

export { rink }
