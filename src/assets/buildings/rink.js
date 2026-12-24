// The hockey rink.
import { features, hand, wearsGlasses } from '../people/features.js'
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
  c.fillStyle = 'rgba(0,0,0,.6)'; c.font = '700 28px Rubik, sans-serif'; c.textAlign = 'center'; c.fillText('HINTHAARAN JUNNUT', 256, 138)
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
    const shirt = k < 3 ? 0xd63f2e : 0x2f6fb3
    const p = mesh(merge([
      part(cyl(.38, .4, .94, 8), shirt, { y: .64 }),
      ...[-1, 1].flatMap(side => [
        part(cyl(.14, .13, .57, 7), 0x283040, { y: .12, z: .19 * side }),
        part(box(.46, .14, .23), 0x222228, { x: .07, z: .19 * side }),
        part(cyl(.09, .12, .59, 7), shirt, { x: .27, y: .94, z: .39 * side, rz: .46 }),
        ...hand(0x273342, .28, .92, .39 * side, .12, side),
      ]),
      part(new THREE.SphereGeometry(.31, 10, 8), 0xe0b08a, { y: 1.9 }),
      ...features(0xe0b08a, 1.9, .31, Math.PI / 2, false, wearsGlasses(k)),
      part(new THREE.SphereGeometry(.35, 10, 6, 0, 6.3, 0, 1.48), 0xf4f4f2, { y: 1.93 }),
      part(box(.08, .96, .08), 0x333333, { x: .54, y: .44, z: .4, rz: .52 }),
      part(box(.57, .11, .084), 0x333333, { x: 1, y: .01, z: .4 }),
    ]))
    p.scale.setScalar(HUMAN_H / 2.28)
    p.position.y = .3
    g.add(p); players.push({ p, ph: k * 1.1, r: 3 + k % 3 * 2.2 })
  }
  g.userData.players = players
  return g
}

export { rink }
