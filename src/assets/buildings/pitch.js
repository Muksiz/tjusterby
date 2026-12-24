// The football pitch, with its players.
import { PITCH } from '../../world/land.js'
import { features, hand, wearsGlasses } from '../people/features.js'
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, mesh } from '../../world/kit.js'
import { skin, HUMAN_H } from '../people/person.js'

// Tolkis bollplan: grass with painted lines, two goals, and a summer game of eight players and a ball (see update).
function pitch() {
  const [W, D] = PITCH, cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * D / W)
  const c = cv.getContext('2d'), H = cv.height, sx = 512 / W, sz = H / D
  for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#5e9a46' : '#66a34d'; c.fillRect(i * 512 / 12, 0, 512 / 12 + 1, H) }
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3
  const x0 = sx, y0 = sz, x1 = 512 - x0, y1 = H - y0
  c.strokeRect(x0, y0, x1 - x0, y1 - y0)
  c.beginPath(); c.moveTo(256, y0); c.lineTo(256, y1); c.stroke()
  c.beginPath(); c.arc(256, H / 2, 2.6 * sx, 0, 7); c.stroke()
  for (const [a, d] of [[x0, 1], [x1, -1]]) {
    c.strokeRect(Math.min(a, a + d * 4.3 * sx), H / 2 - 5.4 * sz, 4.3 * sx, 10.8 * sz)
    c.strokeRect(Math.min(a, a + d * 1.5 * sx), H / 2 - 2.6 * sz, 1.5 * sx, 5.2 * sz)
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
  const g = new THREE.Group()
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), standardMat({ map: tex, roughness: .95 }))
  grass.position.y = .12; grass.receiveShadow = true
  g.add(grass)
  // the goals: white posts and crossbar, a see-through net sloping back from the bar to the ground
  const parts = [], net = []
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - .1)
    parts.push(part(box(.18, 1.9, .18), 0xf4f4f2, { x, z: -2.1 }), part(box(.18, 1.9, .18), 0xf4f4f2, { x, z: 2.1 }),
      part(box(.18, .18, 4.4), 0xf4f4f2, { x, y: 1.75 }))
    const back = new THREE.PlaneGeometry(4.2, 2.1).rotateY(Math.PI / 2).rotateZ(s * .45)
    net.push(back.translate(x + s * .5, .95, 0))
    for (const z of [-2.1, 2.1]) net.push(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 0, z), new THREE.Vector3(x, 1.9, z),
      new THREE.Vector3(x + s * .05, 1.9, z), new THREE.Vector3(x, 0, z), new THREE.Vector3(x + s * .05, 1.9, z), new THREE.Vector3(x + s * 1.3, 0, z)]))
  }
  g.add(mesh(merge(parts)))
  const netMat = standardMat({ color: 0xf2f2f0, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false, roughness: 1 })
  for (const geo of net) { if (!geo.attributes.normal) geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, netMat)) }
  const ball = mesh(new THREE.SphereGeometry(.3, 8, 6), standardMat({ color: 0xf4f4f2, roughness: .6 }))
  ball.position.y = .4
  const team = new THREE.Group(), players = [], k0 = W / 22
  for (let k = 0; k < 8; k++) {
    // shirts orange and blue, the keepers in green and yellow; black shorts, white socks, arms in the shirt's colour.
    // box() stands on its base: each part's y is where it starts
    const keeper = k % 4 === 0, shirt = keeper ? (k < 4 ? 0x3d9a4a : 0xe6c13a) : k < 4 ? 0xd6862e : 0x3c5a99, sk = skin[k % 3]
    const p = mesh(merge([
      ...[-.12, .12].map(z => part(box(.16, .58, .16), 0xf4f4f2, { z })),
      part(box(.32, .3, .42), 0x222222, { y: .56 }),
      part(box(.3, .62, .46), shirt, { y: .84 }),
      ...[-.3, .3].map(z => part(box(.13, .56, .13), shirt, { y: .9, z })),
      ...features(sk, 1.66, .2, Math.PI / 2, false, wearsGlasses(k)),
      ...[-1, 1].flatMap(side => hand(sk, 0, .89, side * .3, .075, side)),
      part(new THREE.SphereGeometry(.2, 10, 8), sk, { y: 1.66 }),
      part(new THREE.SphereGeometry(.21, 10, 6, 0, 6.3, 0, 1.3), k % 3 ? 0x4a3322 : 0xd9c48a, { y: 1.69 }),
    ]))
    p.scale.setScalar(HUMAN_H / 1.9)
    p.position.y = .12
    // the first of each side keeps goal; the others hold a home spot and run at the ball when it is near
    const side = k < 4 ? -1 : 1
    const home = keeper ? [side * (W / 2 - 2), 0] : [side * [0, 6, 3, 3][k % 4] * .9 * k0, [0, 0, -4.5, 4.5][k % 4]]
    team.add(p); players.push({ p, side, keeper, home, x: home[0], z: home[1], ph: k * 1.7 })
  }
  team.add(ball)
  g.add(team)
  g.userData.game = { team, ball, players }
  return g
}

export { PITCH, pitch }
