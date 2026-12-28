// The hollow beyond the committee rooms. The broken ledges and two distant works
// are in world space so they move past one another on the descent in main.js.
import * as T from 'three'
import { plant, steam } from '../trailer2/art/fire.js'
import { random } from '../arkivet-lib/print.js'
import { group, box, bar, piece } from '../arkivet-lib/model.js'

const { sin, cos, PI } = Math
const tau = PI * 2

// A shear face with a broad lip and long vertical cleavages. Keep the angular
// samples in register between strata so each fault goes through the whole rock.
export function basalt(seed, n = 56, layers = 16) {
  const rand = random(seed), pos = [], colors = [], index = []
  const cracks = Array.from({ length: n }, () => rand())
  for (let j = 0; j <= layers; j++) {
    const f = j / layers, slip = .04 * sin(f * 15 + seed)
    const stratum = .68 + .36 * rand()
    for (let i = 0; i < n; i++) {
      const a = i * tau / n
      const fault = cracks[i] * .18 + .09 * cos(a * 5 + seed) + .05 * sin(a * 13)
      const r = (1 - f) ** .68 * (1 + fault + slip + .055 * rand())
      pos.push(r * cos(a) + f * .15, -f - sin(PI * f) * (.075 * sin(a * 4) + .04 * rand()), r * sin(a))
      const c = stratum * (.68 + fault + .27 * rand())
      colors.push(c * .105, c * .13, c * .16)
      const k = j * n + i, l = j * n + (i + 1) % n
      if (j < layers) index.push(k, l, k + n, l, l + n, k + n)
      if (!j && i > 0 && i < n - 1) index.push(0, l, k)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .88 }))
}

export function shelf(g, x, y, z, w, h, d, seed) {
  const rock = basalt(seed, 96, 25)
  rock.position.set(x, y, z)
  rock.scale.set(w, h, d)
  g.add(rock)
  const rand = random(seed), shard = new T.DodecahedronGeometry(1, 0)
  for (let i = 0; i < 220; i++) {
    const a = rand() * tau, f = rand() ** 2 * .88, r = (1 - f) ** .68
    const l = (.021 + .098 * rand()) * r
    piece(g, shard, rand() < .5 ? 0x384556 : 0x465059, x + (r * cos(a) + f * .15) * w, y - (f + .16) * h,
      z + r * sin(a) * d, l * w, (.084 + .166 * rand()) * h * r, l * d).rotation.z = .54 * cos(a) - .18
  }
}

// Flecks turn in the draught. The dim ones disappear far short of the cliff.
function dust(g, uniforms, rand) {
  const xyz = []
  for (let i = 0; i < 8400; i++) xyz.push(rand() * 300 - 150, rand() * 144 - 72, rand() * 220 - 40)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.add(new T.Points(geo, new T.ShaderMaterial({
    uniforms, depthWrite: false, transparent: true, blending: T.AdditiveBlending,
    vertexShader: `uniform float uTime; varying vec3 tint;
      void main(){
        vec3 p=position;
        float seed=fract(p.x*35.2);
        p.y=mod(p.y+uTime*(.16+seed*.37)+72.,144.)-72.;
        p.x+=sin(p.y*.38+uTime*.23);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(115./max(4.,-eye.z),1.4,6.);
        tint=mix(vec3(.33,.72,1.),vec3(1.,.51,.1),seed)*(.35+.25*sin(p.y+seed*22.))
          *smoothstep(3.,16.,-eye.z)*(1.-smoothstep(75.,160.,-eye.z));
      }`,
    fragmentShader: `varying vec3 tint;void main(){
      vec2 d=gl_PointCoord-.5;gl_FragColor=vec4(tint*exp(-16.*dot(d,d)),1.);}`,
  })))
}

export function cavern(g, uniforms, lamps) {
  const rand = random(917), smoke = []
  dust(g, uniforms, rand)
  // Mineral fragments catch the cold light high above the suspended island.
  const splinter = new T.IcosahedronGeometry(1, 0)
  const faults = random(145)
  for (let i = 0; i < 170; i++) {
    const a = faults() * tau, d = faults() * 33
    const l = .11 + faults() ** 3 * 1.23
    piece(g, splinter, 0x516278, cos(a) * d + 6, 51 + faults() * 19 - d * .48,
      57 + d * sin(a), l, l * 1.4, l).rotation.z = a
  }
  // Two overlapping rims, with seams of service lights tracing the cut in the rock.
  const spire = new T.DodecahedronGeometry(1, 0)
  for (const sign of [-1, 1]) {
    const rim = group(g)
    for (let i = 0; i < 340; i++) {
      const a = rand() * 4.2 - 2.1, r = 190 + rand() * 112
      const x = r * sin(a), z = r * cos(a), y = sign * (159 + 24 * cos(a * 8))
      const h = 38 + 65 * rand(), w = 9 + 29 * rand()
      piece(rim, spire, rand() < .5 ? 0x222535 : 0x293445, x, y, z, w, h, w).rotation.z = .3 * sin(a * 7)
      if (i % 3) continue
      for (let j = 0; j < 8; j++) {
        const d = r - w - 3, b = a + j * .012
        lamps.push({ pos: new T.Vector3(d * sin(b), y - sign * h * .72, d * cos(b)), col: [.28, .56, .8], size: .75 })
      }
    }
  }
  for (const [x, y, z, angle, seed] of [[-176, -44, 99, 2.25, 173], [34, -60, 202, PI, 484], [179, -31, 82, -2.2, 195]]) {
    const ledge = group(g, x, y, z)
    ledge.rotation.y = angle
    shelf(ledge, 0, -.2, -15, 103, 70, 49, seed)
    const works = plant(ledge, { seed, glow: 1.4, width: 166 })
    smoke.push(t => works.burn(t, [.78 + .13 * sin(t * 3 + x), .42 + .08 * sin(t * 5)]))
    for (const f of works.flares) smoke.push(steam(ledge, f.x, f.y + 3, f.z, 42, 69, { seed, gain: .18, color: 0x859fd9 }))
  }
  // High trestles and service levels disappearing into the blue.
  for (const [y, z] of [[49, 171], [-32, 160]]) {
    for (let i = -10; i <= 10; i++) {
      const x = 16 * i
      box(g, 0x384252, x, y, z, 16, .6, 5)
      for (const dy of [1, 3]) box(g, 0x73767a, x, y + dy, z, 16, .6, .6)
      for (const a of [-1, 1]) bar(g, 0x475161, [x - 8, y + 2 + a * 2, z - 2], [x + 8, y + 2 - a * 2, z - 2], .16)
      if (!(i % 3)) {
        box(g, 0x313947, x, y + Math.sign(y) * 47, z, 1.7, 94, 2)
        smoke.push(steam(g, x, y + 1, z, 25, 29, { gain: .12, color: 0x8db4e9, seed: i }))
      }
      lamps.push({ pos: new T.Vector3(x, y + 1, z - 2.4), col: [1, .53, .18], size: 2 })
    }
  }
  return t => { for (const animate of smoke) animate(t) }
}
