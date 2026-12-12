// A data centre: Googol's (its logo in raised coloured letters) or Microslop's (four squares and the name).
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, MAT, mesh } from '../../world/kit.js'

// ---------- data centre ----------
const ledMat2 = standardMat({ color: 0x0f2030, emissive: 0x59b8ff, emissiveIntensity: 1.5 })
// GOOGOL on the side of every data centre: letters that stand a little out from the wall, each in its own colour
// (blue, red, yellow, blue, green, red). Drawn from arcs and bars, 2 units high (y −1…1), extruded `depth` along +z.
const dcLogoGeo = (() => {
  const ring = (a0, a1, R = 1, r = .58) => {
    const s = new THREE.Shape()
    s.absarc(0, 0, R, a0, a1, false)
    s.absarc(0, 0, r, a1, a0, true)
    return s
  }
  const rect = (x0, y0, x1, y1) => new THREE.Shape([new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)])
  // each letter: its shapes (x from 0) and width
  const O = { shapes: [ring(0, Math.PI * 2)], w: 2 }
  const G = { shapes: [ring(.75, Math.PI * 2), rect(.1, -.2, 1, .2)], w: 2 }
  const L = { shapes: [rect(-1, -1, -.58, 1), rect(-1, -1, .3, -.6)], w: 1.3, x: 1 }
  const letters = [[G, 0x4285f4], [O, 0xea4335], [O, 0xfbbc05], [G, 0x4285f4], [O, 0x34a853], [L, 0xea4335]]
  const gap = .3, depth = .35, width = letters.reduce((w, [l]) => w + l.w, 0) + gap * (letters.length - 1)
  const parts = []
  let x = -width / 2
  for (const [l, color] of letters) {
    const geo = new THREE.ExtrudeGeometry(l.shapes, { depth, bevelEnabled: false, curveSegments: 10 })
    parts.push(part(geo, color, { x: x + (l.x ?? l.w / 2) }))
    x += l.w + gap
  }
  return merge(parts)
})()
// Microslop's logo: four raised squares (red, green, blue, yellow) and the name painted on the wall beside them
const msSquares = merge([[0xf25022, -1, 1], [0x7fba00, 1, 1], [0x00a4ef, -1, -1], [0xffb900, 1, -1]].map(([c, sx, sy]) =>
  part(new THREE.BoxGeometry(.95, .95, .35), c, { x: sx * .525, y: sy * .525, z: .175 })))
// drawn on first use, when Rubik has long since loaded
let msNameTex = null
const msName = () => msNameTex ??= (() => {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128
  const g = cv.getContext('2d')
  g.fillStyle = '#5e6266'; g.font = '600 92px Rubik, sans-serif'; g.textBaseline = 'middle'
  g.fillText('Microslop', 8, 68)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
})()
// brand: 'googol' or 'microslop' (the sign on the front; the building is the same)
function dataCentre(brand = 'googol') {
  const g = new THREE.Group()
  const wall = 0xd9dee2, dark = 0x8a949b, roof = 0xb8c0c5
  const body = [
    part(box(32, 7.5, 16), wall, { z: 5, y: -1 }), part(box(32.1, 1.6, 16.1), dark, { z: 5, y: -1 }),
    part(box(32.4, .5, 16.4), roof, { z: 5, y: 6.5 }),
    part(box(24, 6, 12), 0xcfd6db, { z: -11, x: 3, y: -1 }), part(box(24.4, .5, 12.4), roof, { z: -11, x: 3, y: 5 }),
    part(box(6, 3, 5), 0xe7eaec, { x: 13, y: 7, z: 9 }),
    ...[-9, -3, 3, 9].flatMap(x => [-1, 1].map(s => part(box(4.6, 1.6, 3.2), 0xaeb6bb, { x, y: 7, z: 5 + s * 4 }))),
    ...[-6, 0, 6, 12].map(x => part(box(4, 1.4, 3), 0xaeb6bb, { x: x - 1, y: 5.5, z: -11 })),
    // generators and a substation
    ...[0, 1, 2].map(k => part(box(5, 2.6, 2.6), 0x51606b, { x: -21, y: -.4, z: -8 + k * 4 })),
    ...[0, 1, 2].map(k => part(cyl(.25, .25, 2.5, 6), 0x333333, { x: -22.4, y: 2, z: -8 + k * 4 })),
    part(box(9, .4, 7), 0x9a9a95, { x: 19, y: -.2, z: -8 }),
    part(box(2.4, 3, 2.4), 0x6f7a80, { x: 17, y: 0, z: -9 }), part(box(2.4, 3, 2.4), 0x6f7a80, { x: 21, y: 0, z: -9 }),
    part(box(.25, 7, .25), 0x8d9396, { x: 16, y: 0, z: -5 }), part(box(.25, 7, .25), 0x8d9396, { x: 22, y: 0, z: -5 }), part(box(6.3, .25, .25), 0x8d9396, { x: 19, y: 6.8, z: -5 }),
  ]
  g.add(mesh(merge(body), MAT.vc))
  const fanGeo = merge([part(box(3.2, .12, .5), 0x2a2e31), part(box(.5, .12, 3.2), 0x2a2e31)])
  const fans = []
  for (const x of [-9, -3, 3, 9]) for (const s of [-1, 1]) {
    const f = new THREE.Mesh(fanGeo, MAT.vc)
    f.position.set(x, 8.75, 5 + s * 4)
    g.add(f); fans.push(f)
  }
  const led2 = new THREE.Mesh(new THREE.BoxGeometry(20, .3, .12), ledMat2); led2.position.set(3, 1.6, -4.94)
  g.add(led2)
  if (brand === 'microslop') {
    const sq = mesh(msSquares, MAT.vcShiny)
    sq.scale.setScalar(1.1)
    sq.position.set(-12, 4.4, 13.02)
    const name = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.4), standardMat({ map: msName(), transparent: true, roughness: .6 }))
    name.position.set(-5.4, 4.35, 13.04)
    g.add(sq, name)
  } else {
    const logo = mesh(dcLogoGeo, MAT.vcShiny)
    logo.scale.setScalar(1.1)
    logo.position.set(-6, 4.4, 13.02)
    g.add(logo)
  }
  g.userData.fans = fans
  return g
}

export { ledMat2, dataCentre }
