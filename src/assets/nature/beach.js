// The things on a beach: parasols, towels, sunbathers, a ball (merged into one mesh a beach, for the summer's days) and
// a changing hut (there all year). Built where they lie on the map; y(x, z) is the ground's height.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, cone, ball, mesh } from '../../world/kit.js'

const COLOURS = [0xd8412f, 0x2f6fb3, 0xf0b429, 0x2f9a6a, 0xe86aa0, 0x7b4fb0]
const SKIN = 0xe8b08a, WHITE = 0xf6f3ea, WOOD = 0x9a7248

function thing(g, y) {
  const color = COLOURS[g.c], other = COLOURS[(g.c + 2) % COLOURS.length]
  // (local +x is towards the sea)
  const put = (geo, col, x = 0, up = 0, z = 0, rz = 0) => part(geo.rotateZ(rz).translate(x, up, z).rotateY(-g.a).translate(g.x, y, g.z), col)
  if (g.kind === 'parasol') {
    const panels = Array.from({ length: 8 }, (_, i) => put(new THREE.ConeGeometry(1.15, .42, 2, 1, true, i * Math.PI / 4, Math.PI / 4), i % 2 ? WHITE : color, 0, 1.8))
    return [put(cyl(.04, .04, 1.9, 6), WHITE), ...panels, put(ball(.08, 0), color, 0, 2.05)]
  }
  if (g.kind === 'towel') return [put(box(1.7, .05, .85), color, 0, .03), ...[-.45, .15].map(x => put(box(.16, .06, .86), WHITE, x, .035))]
  if (g.kind === 'ball') return [put(new THREE.SphereGeometry(.28, 12, 8), color, 0, .28), put(new THREE.TorusGeometry(.285, .045, 6, 16), WHITE, 0, .28)]
  // a sunbather on their back on a towel, feet to the sea
  return [
    put(box(1.75, .05, .85), color, 0, .03),
    ...[-.13, .13].map(z => put(box(.72, .16, .18), SKIN, .34, .08, z)),
    put(box(.28, .2, .48), other, -.12, .08),
    put(box(.42, .2, .44), SKIN, -.45, .08),
    ...[-.31, .31].map(z => put(box(.55, .11, .11), SKIN, -.34, .08, z)),
    put(new THREE.SphereGeometry(.19, 10, 8), SKIN, -.84, .23),
    put(new THREE.SphereGeometry(.2, 10, 6, 0, 6.3, 0, 1.3), 0x6b4a2a, -.87, .25, 0, Math.PI / 2.4),
  ]
}

export const beachThings = (goods, y) => mesh(merge(goods.flatMap(g => thing(g, y(g.x, g.z)))))

// a striped wooden changing hut with a gabled roof, its door to the sea
export function beachHut([x, z], a, y, i) {
  const color = COLOURS[i % COLOURS.length]
  const put = (geo, col, px = 0, up = 0, pz = 0) => part(geo.translate(px, up, pz).rotateY(-a).translate(x, y, z), col)
  return mesh(merge([
    put(box(1.5, .2, 1.5), WOOD),
    put(box(1.3, 1.8, 1.3), WHITE, 0, .2),
    ...[-.45, 0, .45].flatMap(o => [-1, 1].map(side => put(box(.22, 1.8, .03), color, o, .2, side * .66))),
    ...[-.45, .45].map(o => put(box(.03, 1.8, .22), color, -.66, .2, o)),
    put(box(.05, 1.4, .62), color, .66, .2),
    put(cone(1.15, .7, 4).rotateY(Math.PI / 4), 0x5a3a32, 0, 2),
  ]))
}
