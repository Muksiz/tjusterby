// The secret refinery in the hollow: small plants on rocks of their own, out along the golden pipes in abyss.js.
// Five kinds share their geometry. Some hang on their side, some upside down. There is nobody on them.
import * as T from 'three'
import { group, batch, box, cyl, bar, steel, dark, yellow } from '../arkivet-lib/model.js'
import { PAINT as C } from '../arkivet-lib/oilkit.js'
import { rng } from '../arkivet-lib/fabrication.js'
import { tank, chimney, pump, exchanger, frame, airCooler, furnace, catwalk } from '../arkivet-lib/oilunits.js'
import { random } from '../arkivet-lib/print.js'
import { basalt } from './cavern.js'
import { equipment, fractionator } from './works.js'

const { PI, sin, cos } = Math
const tau = PI * 2
const R = 12

// A gas holder on its legs, with a gallery round the middle.
function holder(s, r) {
  const y = r + 1.6
  s.lathe(0, y, 0, Array.from({ length: 21 }, (_, j) => [r * sin(PI * j / 20), -r * cos(PI * j / 20)]), C.cream, { seg: 28 })
  for (const d of [-.45, 0, .45]) s.ring(0, y + d * r, 0, r * Math.sqrt(1 - d * d) + .03, .08, C.alu2, { seg: 28 })
  for (let j = 0; j < 8; j++) {
    const a = j * tau / 8, b = a + tau / 8, q = r * .9
    s.cyl(q * cos(a), 0, q * sin(a), .17, y, C.red)
    s.bar(q * cos(a), .3, q * sin(a), q * cos(b), y - .5, q * sin(b), .1, C.steel)
  }
  s.pipe([[0, y + r, 0], [0, y + r + 1.4, 0], [r + .6, y + r + 1.4, 0], [r + .6, .2, 0]], .16, C.green)
  s.lamp(0, y + r + 1.7, 0, 'sodium', 1.1)
  s.lamp(r * .8, y + .5, r * .8, 'cool', 1.2)
}

const kinds = [
  // Distillation: three columns and their exchangers.
  (s, rnd) => {
    s.at(-4.6, 0, -2, 0, () => fractionator(s, 30, 1.7))
    s.at(1.6, 0, -4.6, 0, () => fractionator(s, 22, 1.25))
    s.at(6.6, 0, -1.4, 0, () => fractionator(s, 15, 1))
    s.at(1, 0, 5, 0, () => exchanger(s, 6, .62, rnd, 3))
    catwalk(s, -4.6, 1.2, 6.6, 1.2, 6.55, { lamp: 'sodium', ok: () => false })
  },
  // Gas: two spheres and their pumps.
  (s, rnd) => {
    s.at(-4.9, 0, -1.6, 0, () => holder(s, 4.1))
    s.at(5, 0, -1, 0, () => holder(s, 3.5))
    for (const x of [-4, 0, 4]) s.at(x, 0, 6.8, 0, () => pump(s, rnd))
  },
  // Storage, with one column to feed it.
  (s, rnd) => {
    s.at(-5.2, 0, 1.6, 0, () => tank(s, { r: 4, h: 8, a0: .7, name: 'T-104' }))
    s.at(4.8, 0, 2.8, 0, () => tank(s, { r: 3.3, h: 10, a0: 1.2, name: 'T-105' }))
    s.at(1.4, 0, -5.6, 0, () => fractionator(s, 24, 1.35))
    s.at(-3.6, 0, -6.4, 0, () => pump(s, rnd))
  },
  // The furnace and its chimney.
  (s, rnd) => {
    s.at(-2.6, 0, 1.8, 0, () => furnace(s, { w: 10, d: 6, h: 9, stack: 24 }))
    s.at(6.8, 0, -3, 0, () => chimney(s, 34, 1.15, 3))
    s.at(6.4, 0, 4.4, 0, () => exchanger(s, 5, .6, rnd, 2))
  },
  // The cracker: its frame full of vessels, and the flare that burns off what is left.
  (s, rnd) => {
    s.at(-2.4, 0, .4, 0, () => {
      frame(s, { nx: 2, nz: 1, color: C.red, rnd, levels: [6.55, 12.95] })
      airCooler(s, 11, 5.4, 12.98)
    })
    s.at(8, 0, -3, 0, () => {
      s.cyl(0, 0, 0, .24, 31, C.alu)
      for (let j = 0; j < 3; j++) {
        const a = j * tau / 3
        s.bar(1.5 * cos(a), 0, 1.5 * sin(a), .3 * cos(a), 29, .3 * sin(a), .13, C.steel)
        for (let y = 2; y < 28; y += 2.6) {
          const q = 1.5 - 1.2 * y / 29, b = a + tau / 3
          s.bar(q * cos(a), y, q * sin(a), q * cos(b), y + 1.3, q * sin(b), .08, C.steel)
        }
      }
      s.lamp(0, 29, 1, 'red', 1)
    })
    s.at(-3, 0, 7.4, 0, () => pump(s, rnd))
  },
]

function deck(g) {
  cyl(g, dark, 0, -.35, 0, R, .7)
  cyl(g, steel, 0, -.86, 0, R + .16, .3)
  for (let j = 0; j < 32; j++) {
    const a = j * tau / 32, b = a + tau / 32, x = R * sin(a), z = R * cos(a)
    box(g, steel, x, .62, z, .08, 1.24, .08)
    for (const y of [.62, 1.2]) bar(g, y > 1 ? yellow : steel, [x, y, z], [R * sin(b), y, R * cos(b)], .06)
    if (j % 2) continue
    bar(g, 0x59432e, [x * .97, -.9, z * .97], [x * .68, -5.6, z * .68], .16)
  }
  // The manifold where the golden pipe comes in.
  cyl(g, 0xb8842e, 0, .7, 9.6, .5, 1.4)
  for (const x of [-1.5, 1.5]) cyl(g, 0xb8842e, x, .5, 9.6, .3, 1)
  bar(g, 0xb8842e, [-2.2, 1, 9.6], [2.2, 1, 9.6], .24)
}

function kind(i) {
  const g = new T.Group(), lamps = []
  equipment(g, lamps, s => kinds[i](s, rng(1951 + i * 7)))
  deck(g)
  batch(g)
  return { g, lamps, burns: i === 4 }
}

const flame = new T.ConeGeometry(.9, 5.4, 12, 6).translate(0, 2.7, 0)
const fire = new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { time: { value: 0 } },
  vertexShader: `uniform float time;varying float h;void main(){h=position.y/5.4;vec3 p=position;
    p.x+=sin(time*7.+h*6.)*.5*h*h;p.z+=cos(time*5.3+h*5.)*.4*h*h;p.y*=1.+.13*sin(time*9.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader: `varying float h;void main(){gl_FragColor=vec4(mix(vec3(3.4,1.9,.6),vec3(1.7,.3,.05),h)*(1.-h),1.);}`,
})

export function modules(parent, lights) {
  const plants = kinds.map((_, i) => kind(i)), rocks = Array.from({ length: 5 }, (_, i) => basalt(195 + i, 40, 12)), rand = random(4411)
  return {
    place(x, y, z, i) {
      const { g: plant, lamps, burns } = plants[i % plants.length], g = group(parent, x, y, z)
      // Most of them the right way up, and every fourth from the other side of things.
      g.rotation.set((rand() - .5) * .3, Math.atan2(-x, -z) + (rand() - .5) * .9, (rand() - .5) * .34 + (i % 4 === 3 ? PI : 0), 'YXZ')
      g.add(plant.clone())
      const rock = rocks[(i * 3) % rocks.length].clone()
      rock.scale.set(11.6, 15 + i * 5 % 9, 11.6)
      rock.position.y = -.9
      g.add(rock)
      for (const l of lamps) lights.push({ ...l, parent: g })
      if (burns) {
        const f = new T.Mesh(flame, fire)
        f.position.set(8, 31, -3)
        g.add(f)
        lights.push({ parent: g, pos: new T.Vector3(8, 33, -3), col: [1, .42, .1], size: 7 })
      }
    },
    update(t) { fire.uniforms.time.value = t },
  }
}
