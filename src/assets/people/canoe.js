// A canoe with its paddlers, bow to +x, the waterline at y = 0. userData.paddles: a group per paddle, its pivot at the
// paddler's hands (the drawing swings them).
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, mesh } from '../../world/kit.js'
import { skin, shirts } from './person.js'
import { features, wearsGlasses, HAIR } from './features.js'

const HULL = [0xb8322a, 0x2f6b4a, 0xd9a825, 0x2f5f8f]
const L = 1.8, W = .48
// the hull from above: widest in the middle, a smooth curve to a point at either end
function outline(path, l, w) {
  path.moveTo(-l, 0)
  path.quadraticCurveTo(-l * .55, -w, 0, -w)
  path.quadraticCurveTo(l * .55, -w, l, 0)
  path.quadraticCurveTo(l * .55, w, 0, w)
  path.quadraticCurveTo(-l * .55, w, -l, 0)
  return path
}
const slab = (shape, depth, y, color) => part(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2), color, { y })

// a seated paddler at x: the trunk, head and cap, and the arms forward to the paddle
function sitter(i, x) {
  const shirt = shirts[i % shirts.length], head = .2, y = .96
  return [
    part(cyl(.17, .2, .55, 8), shirt, { x, y: .24 }),
    part(new THREE.SphereGeometry(head, 10, 8), skin[i % 3], { x, y }),
    ...features(skin[i % 3], y, head, Math.PI / 2, false, wearsGlasses(i)).map(g => g.translate(x, 0, 0)),
    part(new THREE.SphereGeometry(head * 1.05, 10, 6, 0, 6.3, 0, 1.3), i % 2 ? HAIR[(i >> 1) % HAIR.length] : 0xc41e2a, { x, y: y + .02 }),
    ...[-1, 1].map(s => part(box(.4, .09, .09), shirt, { x: x + .2, y: .6, z: s * .15 })),
  ]
}

export function canoe(i, two = false) {
  const g = new THREE.Group()
  g.name = 'canoe'
  const color = HULL[i % HULL.length]
  const side = outline(new THREE.Shape(), L, W)
  side.holes.push(outline(new THREE.Path(), L - .16, W - .09))
  const seats = two ? [-.8, .7] : [-.4]
  g.add(mesh(merge([
    slab(outline(new THREE.Shape(), L - .06, W - .04), .2, -.1, color),
    slab(side, .26, .08, color),
    slab(outline(new THREE.Shape(), L - .18, W - .1), .03, .1, 0xb98a5a),
    ...seats.flatMap((x, k) => sitter(i + k * 3, x)),
  ])))
  g.userData.paddles = seats.map((x, k) => {
    const paddle = new THREE.Group()
    paddle.position.set(x + .38, .6, 0)
    // (bow and stern paddle on their own sides)
    const z = k % 2 ? -1 : 1
    paddle.add(mesh(merge([
      part(cyl(.025, .025, 1.15, 5).center(), 0x8a5a32, { z: z * .4, y: -.14, rx: -z * .95 }),
      part(box(.16, .3, .04), 0x8a5a32, { z: z * .9, y: -.5, rx: -z * .95 }),
    ])))
    g.add(paddle)
    return paddle
  })
  return g
}
