// The swimming hall in Borgå (sites.js; its front doors: world/bathentry.js): plain box with a barrel roof, glazed front, entrance canopy,
// window bands, rooftop plant, a slide tower and a bike rack. Front faces +z.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, MAT, mesh, signMesh } from '../../world/kit.js'

// how far down its foundation and all that stands before it go: the lawn falls away by 1.8 towards the road (tests/swimhall.test.js)
export const FOOT = 2.6

function swimHall() {
  const g = new THREE.Group()
  const solid = [
    part(box(25, FOOT + .2, 16), 0x9a9890, { y: -FOOT }),              // foundation, down into the slope
    part(box(24, 6, 15), 0xe9e4da),                                    // main walls
    part(box(24.2, .5, 15.2), 0x2f8fae, { y: 5.5 }),                   // blue eave band
    part(box(24.2, .9, 15.2), 0x2f8fae, { y: 0 }),                     // blue base stripe
    part(new THREE.CylinderGeometry(9, 9, 24, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).rotateY(Math.PI / 2).scale(1, .45, .85), 0x6aa6c8, { y: 6 }),
    part(box(24.4, .25, .5), 0xdfe6ea, { y: 6, z: 7.5 }),              // front roof lip
    part(box(24.4, .25, .5), 0xdfe6ea, { y: 6, z: -7.5 }),
    part(box(9.2, 1.75, .14), 0x2f8fae, { y: 6.2, z: 7.68 }),          // the sign's board
    // entrance canopy on two pillars
    part(box(8, .35, 3.2), 0x2f8fae, { y: 3.6, z: 9 }),
    ...[-3.6, 3.6].map(x => part(cyl(.18, .18, 3.6 + FOOT, 8), 0xcfd6da, { x, y: -FOOT, z: 10.4 })),
    part(box(9, .15, 3.4), 0xffffff, { y: 3.95, z: 9 }),
    // doorstep and ramp
    part(box(9, FOOT + .15, 3.4), 0xb9b6ae, { y: -FOOT, z: 9.2 }),
    // rooftop plant: ventilation boxes, chimney, pipes
    part(box(3.2, 1.4, 2.4), 0x9aa3a8, { x: -6, y: 7.2, z: -2 }),
    part(box(2.4, 1.1, 2), 0x9aa3a8, { x: 4, y: 7.3, z: -3 }),
    part(cyl(.5, .6, 4, 10), 0xb5b0a6, { x: 9, y: 6, z: -4 }),
    part(cyl(.65, .5, .3, 10), 0x555a5e, { x: 9, y: 10 }),
    ...[-6.8, -5.2].map(x => part(cyl(.25, .25, .4, 8), 0x555a5e, { x, y: 8.6, z: -2 })),
    // slide tower at the back-right corner
    part(box(3, 8, 3), 0xe9e4da, { x: 10, y: 0, z: -9.2 }),
    part(box(3.2, .3, 3.2), 0x2f8fae, { x: 10, y: 8, z: -9.2 }),
    part(new THREE.TorusGeometry(2.2, .3, 6, 14, Math.PI * 1.5).rotateX(Math.PI / 2), 0xe8503a, { x: 10, y: 5, z: -7 }),
    // flagpole
    part(cyl(.08, .1, 8 + FOOT, 6), 0xdddddd, { x: -11.5, y: -FOOT, z: 9.5 }),
    part(box(1.6, 1, .05), 0x2f8fae, { x: -10.7, y: 7, z: 9.5 }),
    // bike rack
    ...Array.from({ length: 5 }, (_, i) => part(box(.08, .8, .6), 0x555a5e, { x: 5.5 + i * .6, z: 9.8 })),
    part(box(3, .08, .08), 0x555a5e, { x: 6.7, y: .8, z: 9.8 }),
    // side window mullions and entrance door frame
    ...[-1, 1].flatMap(s => Array.from({ length: 7 }, (_, i) => part(box(.12, 2.6, .12), 0x2f8fae, { x: s * 12.05, y: 2.2, z: -6 + i * 2 }))),
    part(box(.15, 3, .15), 0xcfd6da, { x: -1.1, z: 7.6 }), part(box(.15, 3, .15), 0xcfd6da, { x: 1.1, z: 7.6 }),
  ]
  g.add(mesh(merge(solid)))

  // glazing: front curtain wall, door, side window bands, clerestory under the roof
  const glassParts = [
    part(box(20, 3.6, .3), 0xffffff, { y: 1, z: 7.6 }),
    part(box(.3, 2.6, 13), 0xffffff, { x: 12.05, y: 1.8 }),
    part(box(.3, 2.6, 13), 0xffffff, { x: -12.05, y: 1.8 }),
    part(box(18, .9, .3), 0xffffff, { y: 5, z: -7.6 }),
  ]
  g.add(new THREE.Mesh(merge(glassParts), MAT.glass))
  // front glazing bars
  g.add(mesh(merge(Array.from({ length: 9 }, (_, i) => part(box(.12, 3.7, .2), 0xcfd6da, { x: -8 + i * 2, y: 1, z: 7.75 })))))

  // (up on the edge of the roof, where the canopy doesn't hide it from the road)
  const sign = signMesh('Borgå Simhall', 9, 1.6, { w: 512, h: 90, bg: '#2f8fae', fg: '#fff', font: '700 56px Rubik, sans-serif' })
  sign.position.set(0, 7.05, 7.78)
  g.add(sign)
  const sign2 = signMesh('Välkommen', 4, .7, { w: 256, h: 50, bg: '#ffffff', fg: '#2f8fae', font: '600 30px Rubik, sans-serif' })
  sign2.position.set(0, 3.3, 10.65)
  g.add(sign2)
  return g
}

export { swimHall }
