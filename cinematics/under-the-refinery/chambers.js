// The same committee meeting, repeated behind every window in the hollow.
// Use a shared set of meshes for the houses and their suspension gear.
import * as T from 'three'
import { group, batch, piece, box, cyl, bar, dark, steel } from '../arkivet-lib/model.js'
import { basalt } from './cavern.js'

const { PI, sin, cos } = Math
const tau = PI * 2
const brass = 0xb88239, bronze = 0x59432e, iron = 0x233141
const ring = new T.TorusGeometry(1, .013, 6, 48).rotateX(PI / 2)
const rib = new T.TorusGeometry(8.95, .094, 6, 20, PI).scale(1, .46, 1)
const cowl = new T.CylinderGeometry(.23, .53, 1.43, 16)
const head = new T.SphereGeometry(.29, 12, 8)

function rotunda() {
  const g = new T.Group()
  const dome = new T.Mesh(new T.SphereGeometry(8.91, 48, 18, 0, tau, 0, PI / 2),
    new T.MeshStandardMaterial({ color: 0x293d48, metalness: .48, roughness: .5 }))
  dome.position.y = 5.2
  dome.scale.y = .45
  g.add(dome)
  for (let i = 0; i < 10; i++) piece(g, rib, bronze, 0, 5.2, 0, 1, 1, 1).rotation.y = PI * i / 10
  for (const [y, r, h, color] of [
    [-.3, 9.5, .76, iron], [.26, 9.18, .54, dark], [.54, 9.42, .16, brass],
    [4.67, 9.22, .39, iron], [4.98, 9.51, .28, bronze], [5.21, 9.15, .24, dark],
    [9.18, 2.44, .36, bronze], [9.71, 1.68, .87, iron], [10.26, 1.92, .23, brass],
  ]) cyl(g, color, 0, y, 0, r, h)
  for (const [y, r] of [[-.6, 9.48], [.04, 9.36], [1.32, 9.62], [4.41, 9.13], [5.24, 9.37], [8.52, 5.11]]) {
    piece(g, ring, brass, 0, y, 0, r, 5, r)
  }
  // Lit back wall, shadowed figures, a table and pendant lamps seen in parallax.
  const inside = new T.Mesh(new T.CylinderGeometry(5.5, 5.5, 4.2, 48, 1, true), new T.ShaderMaterial({
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;void main(){
      float bay=cos(v.x*6.283185*12.);
      float gleam=.18+(.65+.25*bay)*sin(v.y*3.14159);
      gl_FragColor=vec4(vec3(2.,.79,.16)*gleam,1.);}`,
  }))
  inside.position.y = 2.55
  g.add(inside)
  cyl(g, bronze, 0, 1.58, 0, 6.46, .22)
  for (let j = 0; j < 24; j++) {
    const a = j * tau / 24, x = sin(a), z = cos(a)
    cyl(g, iron, x * 8.95, 2.6, z * 8.95, .146, 4.26)
    cyl(g, brass, x * 8.95, 4.19, z * 8.95, .21, .27)
    box(g, steel, x * 9.62, .43, z * 9.62, .08, 1.83, .09)
    box(g, bronze, x * 9.31, -.34, z * 9.31, .3, .46, 1).rotation.y = a
    const b = a + PI / 24, u = sin(b), w = cos(b)
    box(g, iron, u * 8.84, 3.63, w * 8.84, 2.35, .074, .1).rotation.y = b
    if (j % 2) {
      cyl(g, iron, u * 7.6, 3.99, w * 7.6, .032, 1.28)
      cyl(g, bronze, u * 7.6, 3.37, w * 7.6, .4, .18)
      cyl(g, 0xffc463, u * 7.6, 3.23, w * 7.6, .23, .13)
      continue
    }
    piece(g, cowl, 0x0b161b, u * 6.93, 1.52, w * 6.93, 1, 1, 1)
    piece(g, head, 0x0e1618, u * 6.85, 2.48, w * 6.85, 1, 1.45, 1)
    cyl(g, bronze, u * 6.89, 2.163, w * 6.89, .308, .073)
    for (const side of [-1, 1]) bar(g, iron, [u * 6.94, 2, w * 6.94], [u * 6.29 + w * side * .25, 1.71, w * 6.29 - u * side * .25], .102)
  }
  // An inspection gallery hugs the rock beneath the floor. Radial struts
  // tie it to the sill, with gold collars on each end.
  for (const [y, r] of [[-1.64, 9.69], [-2.26, 9.69], [-2.46, 9.55]]) {
    piece(g, ring, y === -1.64 ? brass : steel, 0, y, 0, r, 4, r)
  }
  for (let j = 0; j < 32; j++) {
    const a = j * tau / 32, x = sin(a), z = cos(a)
    const b = a + PI / 32
    box(g, iron, sin(b) * 8.97, -2.35, cos(b) * 8.97, 1.77, .12, 1.41).rotation.y = b
    box(g, steel, x * 9.69, -1.99, z * 9.69, .063, .91, .063)
    if (j % 2) continue
    bar(g, bronze, [x * 9.37, -.45, z * 9.37], [x * 7.12, -4.92, z * 7.12], .145)
    cyl(g, brass, x * 9.37, -.75, z * 9.37, .22, .21)
    box(g, brass, x * 9.7, -2.31, z * 9.7, .33, .25, .27).rotation.y = a
  }
  // Three tension cables meet at a common shackle above the dome.
  for (let i = 0; i < 3; i++) {
    const a = i * tau / 3
    for (const d of [-.015, .015]) bar(g, iron, [sin(a + d) * 8.47, 5.2, cos(a + d) * 8.47], [0, 20, 0], .087)
    cyl(g, brass, sin(a) * 8.47, 5.57, cos(a) * 8.47, .37, .88)
  }
  cyl(g, dark, 0, 19.7, 0, .68, 1.6)
  cyl(g, brass, 0, 20.48, 0, .74, .22)
  batch(g)
  return g
}

export function chambers(parent, lights) {
  const house = rotunda()
  const bases = Array.from({ length: 5 }, (_, i) => basalt(195 + i, 28, 8))
  return (x, y, z, i) => {
    const g = group(parent, x, y, z)
    g.rotation.y = Math.atan2(x, z)
    g.add(house.clone())
    const rock = bases[i % bases.length].clone()
    rock.scale.set(8.9, 12 + i % 4, 8.9)
    rock.position.y = -.58
    g.add(rock)
    cyl(g, iron, 0, 68, 0, .17, 96)
    for (let j = 0; j < 8; j++) {
      const a = j * PI / 4
      lights.push({ parent: g, pos: new T.Vector3(sin(a) * 9.72, .38, cos(a) * 9.72), col: [1, .48, .11], size: 1.3 })
    }
    lights.push({ parent: g, pos: new T.Vector3(0, 10.74, 0), col: [1, .07, .01], size: 1.7 })
  }
}
