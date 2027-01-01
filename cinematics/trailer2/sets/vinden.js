// The cabin's attic by torchlight: sheets over furniture, skis, a cradle that has not quite stopped. In the big mirror
// against the gable the same attic goes on, but there the light comes from the other side, and it finds us.
import { T, V, PI, tau, sin, cos, rng, range, slab, drum, rod, tube, hoop, instances, surface, finish, light, motes, E, mix } from '../../trailer/art/workshop.js'
import { stage, look, rail, hand, spot, glassOfWater, node, form } from '../art/stage.js'
import { skin, wood, cloth } from '../art/skin.js'
import { halo } from '../art/fire.js'

const WIDE = 2.75, RIDGE = 2.95, KNEE = 0.55, NEAR = 2.8, GABLE = -3.1
const MIRROR = [0.55, 1.02, 0.43, 0.86]
const boards = wood(0x8d6a48, { along: 'z', across: 'x', width: 0.17, rough: 0.8, sheen: 0.1, dark: 0.55, relief: 0.0008, gap: 0.006, own: true })
const old = (o = {}) => wood(0x7a5638, { rough: 0.75, own: true, dark: 0.5, relief: 0.0007, ...o })
const sheet = skin({ color: 0xd9d4c6, rough: 0.97, own: true, fine: 0.003, side: T.DoubleSide, high: 'float high(vec3 p,vec2 q){return .0003*(sin(p.x*1900.)+sin(p.y*1900.))+.002*fb(p*14.);}', paint: 'c*=.78+.3*fb(p*3.);c=mix(c,c*vec3(.8,.68,.5),smoothstep(.55,.75,fb(p*2.1+4.))*.6);' })

// a sheet thrown over something: `top(x, z)` is how high the thing stands under it (-1 to 1 across)
function drape(p, x, z, w, d, turn, seed, top) {
  const g = surface(190, 60, (u, v) => {
    const a = u * tau, c = cos(a), s = sin(a), k = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -0.2
    const fold = 0.5 + 0.5 * sin(a * 11 + 2.2 * sin(a * 3 + seed) + seed), fine = sin(a * 29 + seed * 3)
    if (v < 0.45) {
      const r = v / 0.45, X = c * k * r, Z = s * k * r
      return [X * w, top(X, Z) + 0.006 * sin(X * 9 + Z * 7 + seed) - 0.015 * r ** 6, Z * d]
    }
    const f = (v - 0.45) / 0.55, X = c * k, Z = s * k, h = top(X * 0.98, Z * 0.98) - 0.02, out = 0.02 + f * (0.03 + 0.11 * fold + 0.012 * fine) + 0.06 * f ** 7
    return [X * w + c * out, h * (1 - f) + 0.012 + 0.012 * f * fine, Z * d + s * out]
  })
  const o = form(p, g, sheet, x, 0, z)
  o.rotation.y = turn
  return o
}
function brickwork(p, x, z) {
  const clay = skin({ color: 0x7c4534, rough: 0.95, own: true, fine: 0.005, high: `float b(vec3 p,out vec2 id){vec2 q=vec2(p.x+p.z,p.y)/vec2(.262,.077);q.x+=.5*mod(floor(q.y),2.);id=floor(q);vec2 f=abs(fract(q)-.5);return smoothstep(.5,.47,f.x)*smoothstep(.5,.42,f.y);}
 float high(vec3 p,vec2 q){vec2 i;return .008*b(p,i)+.004*fb(p*40.);}`, paint: 'vec2 i;float k=b(p,i);c=mix(vec3(.2,.18,.15),c*(.55+.8*h21(i))*(.7+.5*fb(p*20.)),k);' })
  form(p, new T.BoxGeometry(0.66, 3.4, 0.56), clay, x, 1.7, z)
}
// everything in the attic. It is built twice: once here and once in the mirror
function things(p) {
  const h = GABLE - NEAR
  slab(p, boards, 0, -0.03, (NEAR + GABLE) / 2, 2 * WIDE + 0.6, 0.06, -h)
  const rise = RIDGE - KNEE, len = Math.hypot(WIDE, rise), a = Math.atan2(rise, WIDE)
  for (const s of [-1, 1]) {
    const r = node(p, (s * WIDE) / 2, (RIDGE + KNEE) / 2, (NEAR + GABLE) / 2)
    r.rotation.z = -s * a
    slab(r, wood(0x7d5c3e, { along: 'z', across: 'x', width: 0.15, rough: 0.85, own: true, gap: 0.007 }), 0, 0.09, 0, len + 0.1, 0.04, -h)
    for (let z = h / 2 + 0.35; z < -h / 2; z += 0.88) slab(r, old({ along: 'x', across: 'y' }), 0, 0.0, z, len, 0.15, 0.065, 0.006)
    slab(p, old({ along: 'z', across: 'y', width: 0.16 }), s * WIDE, KNEE / 2, (NEAR + GABLE) / 2, 0.04, KNEE + 0.1, -h)
    // nails that have come through
    instances(r, new T.ConeGeometry(0.0022, 0.03, 5).rotateX(PI), finish(0x3a332c, 0.6, 0.6), 90, (o, i) => (o.position.set(((i * 0.377) % 1 - 0.5) * len, 0.058, ((i * 0.618) % 1 - 0.5) * -h), undefined))
  }
  for (let z = NEAR - 0.4; z > GABLE; z -= 1.76) slab(p, old({ along: 'x', across: 'y' }), 0, 2.32, z, 1.6, 0.13, 0.06, 0.005)
  brickwork(p, 1.35, -1.55)
  // under sheets: an armchair, something tall and thin, a table with something on it
  drape(p, -1.35, -1.75, 0.42, 0.42, 0.5, 1, (x, z) => mix(0.62, 1.06, E(-z, 0.15, 0.5)) + 0.1 * E(Math.abs(x), 0.6, 0.85) * E(z, -0.4, 0))
  drape(p, -0.55, -2.55, 0.17, 0.17, 0, 4, (x, z) => 1.66 + 0.09 * Math.sqrt(Math.max(0, 1 - 0.5 * (x * x + z * z))))
  drape(p, 1.55, -0.25, 0.36, 0.6, 0.12, 7, (x, z) => 0.72 + 0.3 * Math.exp(-((x * 2.2) ** 2 + ((z - 0.25) * 3) ** 2)))
  // a chest with iron bands, cases on it, the glass
  const iron = finish(0x26282a, 0.55, 0.6), chest = node(p, -1.55, 0, -0.25)
  chest.rotation.y = 0.24
  slab(chest, wood(0x3f5a58, { along: 'x', across: 'y', width: 0.16, rough: 0.6, own: true }), 0, 0.24, 0, 0.92, 0.46, 0.5, 0.01)
  for (const x of [-0.34, 0.34]) slab(chest, iron, x, 0.24, 0, 0.05, 0.475, 0.512, 0.004)
  slab(chest, iron, 0, 0.36, 0.255, 0.1, 0.12, 0.014, 0.004)
  const leather = skin({ color: 0x5a3018, rough: 0.55, own: true, fine: 0.002, high: 'float high(vec3 p,vec2 q){return .0008*fb(p*160.);}', paint: 'c*=.6+.7*fb(p*8.);' })
  slab(chest, leather, -0.12, 0.56, -0.05, 0.58, 0.17, 0.36, 0.025)
  for (const x of [-0.3, 0.06]) slab(chest, finish(0x2c1a10, 0.6), x, 0.56, -0.05, 0.035, 0.176, 0.366, 0.004)
  tube(chest, finish(0x2c1a10, 0.6), 0.009, [-0.2, 0.55, 0.14], [-0.17, 0.57, 0.18], [-0.07, 0.57, 0.18], [-0.04, 0.55, 0.14])
  glassOfWater(chest, 0.34, 0.47, 0.1)
  // skis and sticks against the slope
  for (const [x, z, t, c] of [[-1.9, 0.75, 0.22, 0xa8432a], [-1.82, 0.92, 0.27, 0xa8432a]]) {
    const ski = node(p, x, 0, z)
    ski.rotation.set(-0.04, 0.9, t)
    form(ski, surface(6, 60, (u, v) => {
      const y = v * 1.98, tip = E(y, 1.72, 1.98)
      return [0.13 * tip * tip + 0.004, y, (u - 0.5) * 0.082 * (1 - 0.95 * E(y, 1.9, 1.98)) * (1 - 0.12 * sin(v * PI))]
    }), finish(c, 0.45, 0, { side: T.DoubleSide }))
    slab(ski, finish(0x2a2320, 0.7), 0.02, 0.95, 0, 0.03, 0.09, 0.09, 0.006)
  }
  for (const z of [0.55, 0.62]) {
    const pole = node(p, -1.98, 0, z)
    pole.rotation.z = 0.24
    rod(pole, finish(0xb98f52, 0.5), 0.01, [0, 0, 0], [0, 1.35, 0])
    hoop(pole, finish(0x6b4a26, 0.7), 0, 0.1, 0, 0.062, 0.005, 'y')
  }
  // the cradle, with a small blanket in it
  const cradle = node(p, 0.15, 0.62, -1.75), blue = wood(0x5f7f8c, { along: 'x', across: 'y', rough: 0.55, own: true }), sway = node(cradle, 0, 0, 0)
  const c = node(sway, 0, -0.62, 0)
  for (const x of [-0.36, 0.36]) {
    slab(c, blue, x, 0.32, 0, 0.022, x < 0 ? 0.5 : 0.36, 0.4, 0.008)
    form(c, new T.TorusGeometry(0.6, 0.014, 10, 40, 0.86).rotateZ(-PI / 2 - 0.43).rotateY(PI / 2), blue, x, 0.62, 0)
  }
  for (const s of [-1, 1]) {
    const side = slab(c, blue, 0, 0.3, s * 0.19, 0.72, 0.3, 0.02, 0.006)
    side.rotation.x = s * 0.17
    for (let i = 0; i < 3; i++) drum(c, finish(0xc0493a, 0.6), -0.2 + i * 0.2, 0.31, s * 0.204, 0.03, 0.006, 'z').rotation.x = PI / 2 + s * 0.17
  }
  slab(c, blue, 0, 0.17, 0, 0.72, 0.02, 0.32)
  form(c, surface(40, 30, (u, v) => [(u - 0.5) * 0.66, 0.31 + 0.05 * sin(PI * u) * sin(PI * v) + 0.007 * sin(u * 23 + v * 9), (v - 0.5) * 0.34]), cloth(0xffffff, { weave: 300, own: true, stripes: 'vec2 k=fract(q*vec2(7.,4.));c=mix(vec3(.75,.7,.58),vec3(.45,.09,.07),step(k.x,.5)*.6+step(k.y,.5)*.4);' }))
  // a bulb nobody has replaced
  rod(p, iron, 0.003, [0, 2.3, -0.7], [0, 2.0, -0.7])
  drum(p, iron, 0, 1.98, -0.7, 0.014, 0.05)
  form(p, new T.SphereGeometry(0.03, 24, 16), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.25, envMapIntensity: 3 }), 0, 1.935, -0.7)
  return (s) => (sway.rotation.x = 0.13 * Math.exp(-s * 0.05) * sin(s * 2.5))
}
// (its beam is not drawn on this side of `edge`)
function torch(p, tint, power, size, edge = 99) {
  const g = node(p), lamp = spot(g, tint, power, [0, 0, 0], [0, 0, -1], 0.4, { blur: 0.8, shadow: 2048 })
  const beam = form(g, new T.CylinderGeometry(0.03, 1.55, 5, 64, 1, true).translate(0, -2.5, 0).rotateX(PI / 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { tint: { value: new T.Color(tint) }, gain: { value: size } },
    vertexShader: 'varying vec3 n,v;varying float h,z;void main(){h=uv.y;z=(modelMatrix*vec4(position,1.)).z;vec4 e=modelViewMatrix*vec4(position,1.);v=normalize(-e.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*e;}',
    fragmentShader: `varying vec3 n,v;varying float h;uniform vec3 tint;uniform float gain;varying float z;void main(){if(z>${edge.toFixed(2)})discard;gl_FragColor=vec4(tint*gain*pow(abs(dot(normalize(n),normalize(v))),1.6)*pow(max(h,0.),2.6),1.);}`,
  }))
  beam.castShadow = beam.receiveShadow = false
  beam.userData.unshaded = true
  return (from, to) => {
    g.position.set(...from)
    g.updateMatrixWorld()
    lamp.target.position.set(...g.worldToLocal(V(...to)).toArray())
    beam.lookAt(g.parent.localToWorld(V(...to)))
    beam.rotateY(PI)
  }
}

export function vinden() {
  const set = stage(0x0b0a0a, 0)
  const { world: p } = set
  Object.assign(set, { middle: V(0, 1.2, -0.4), ambient: 3, exposure: 1.5, bloom: 0.2, corners: 1, live: true })
  const here = things(p), there = node(p, 0, 0, 2 * GABLE)
  there.scale.z = -1
  const beyond = things(there)
  // the gable, with the mirror's glass cut out of it
  const [mx, my, mw, mh] = MIRROR
  const wall = new T.Shape([[-WIDE - 0.2, -0.05], [WIDE + 0.2, -0.05], [WIDE + 0.2, KNEE], [0, RIDGE + 0.2], [-WIDE - 0.2, KNEE]].map((v) => new T.Vector2(...v)))
  const oval = new T.Path()
  const at = (a, k = 1) => [mx + mw * k * Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.8, my + mh * k * Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.8]
  oval.setFromPoints(range(97, (i) => new T.Vector2(...at((i / 96) * tau))))
  wall.holes.push(oval)
  form(p, new T.ExtrudeGeometry(wall, { depth: 0.13, bevelEnabled: false }), wood(0x7d5c3e, { along: 'y', across: 'x', width: 0.16, rough: 0.85, gap: 0.007 }), 0, 0, GABLE - 0.115)
  const back = slab(p, finish(0x0a0908, 1), 0, 1.5, 2 * GABLE - NEAR, 7, 4, 0.05), rear = slab(p, finish(0x3a2a1c, 1), 0, 1.5, NEAR, 7, 4, 0.05)
  back.castShadow = rear.castShadow = false
  // its frame: gilded once, carved, foxed at the edge
  const gilt = skin({ color: 0xb58b3e, rough: 0.4, metal: 0.75, fine: 0.002, side: T.DoubleSide, high: 'float high(vec3 p,vec2 q){return .004*sin(q.x*420.)*smoothstep(.2,.5,q.y)*smoothstep(.95,.6,q.y)+.0008*fb(p*90.);}', paint: 'float w=smoothstep(.5,.72,fb(p*9.));c=mix(c,vec3(.16,.09,.045),w);r=mix(r,.85,w);m*=1.-w;' })
  form(p, surface(240, 16, (u, v) => {
    const a = u * tau, b = v * PI, [x, y] = at(a, 1), n = Math.hypot(cos(a), sin(a) * 0.55), o = 0.045 * (1 - cos(b))
    return [x + (cos(a) / n) * o * 0.95, y + ((sin(a) * 0.62) / n) * o * 1.3, GABLE - 0.004 + 0.075 * sin(b) ** 0.7]
  }), gilt)
  form(p, new T.ShapeGeometry(new T.Shape(oval.getPoints())), new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 w;float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 q=(w.xy-vec2(${mx},${my}))/vec2(${mw},${mh});float r=pow(pow(abs(q.x),2.5)+pow(abs(q.y),2.5),.4);float s=.5*n(w.xy*23.)+.3*n(w.xy*61.)+.2*n(w.xy*170.);float a=smoothstep(.62,.8,s*.75+.5*smoothstep(.6,1.05,r));gl_FragColor=vec4(vec3(.012,.011,.009),a*.8+.05);}`,
  }), 0, 0, GABLE + 0.018).castShadow = false

  light(p, 0x6f8cc4, 3.2, 0.7, 2.2, 1.6)
  const ours = torch(p, 0xffe2b4, 26, 0.05), theirs = torch(p, 0xdfeaff, 26, 0.09, GABLE)
  const star = halo(p, 0xdfeaff, 0, 0, 0, 0.55, 0), eye2 = form(p, new T.SphereGeometry(0.03, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(14, 15, 17) }))
  eye2.castShadow = false
  const dust = rng(11), specks = range(420, () => [dust(), dust(), dust(), dust()])
  const float = motes(p, 0xffe6c0, 0.0075, 420, (i, t) => {
    const [a, b, c, d] = specks[i]
    return [(a - 0.5) * 3.4 + 0.1 * sin(t * 0.3 + d * 9), 0.2 + 2 * ((b + t * 0.008 * (d - 0.3) + 1) % 1), mix(1.4, -5.4, c) + 0.1 * cos(t * 0.25 + d * 7)]
  })
  const eye = rail([0.05, 1.52, 2.1], [-0.05, 1.5, 1.2], [0.1, 1.42, 0.2], [0.36, 1.3, -0.75], [0.45, 1.24, -1.15])
  const aim = rail([-1.6, 1.0, -0.2], [-1.2, 0.95, -1.6], [0.1, 0.8, -2.2], [0.5, 1.02, GABLE], [0.52, 1.06, GABLE])
  const beam = rail([-1.95, 1.25, 0.7], [-1.45, 0.7, -0.4], [-1.2, 0.8, -1.9], [-0.4, 1.2, -2.6], [0.15, 0.45, -1.8], [0.6, 0.9, GABLE], [0.62, 0.35, GABLE - 0.2])
  // in the mirror: it comes round the chimney, on the wrong side, and stops at us
  const walk = rail([2.1, 0.9, -5.9], [1.35, 1.25, -5.8], [0.75, 1.42, -5.5], [0.5, 1.4, -5.1])
  set.pose = (cam, u, s) => {
    here(s)
    beyond(s + 0.7)
    float(s)
    const k = mix(u, E(u, 0, 0.95), 0.6), from = eye(k), at = aim(E(u, 0.02, 0.78))
    const shake = [0.03 * sin(s * 2.7), 0.03 * sin(s * 3.3 + 1), 0]
    ours([from[0] - 0.28, from[1] - 0.22, from[2] - 0.15], beam(E(u, 0, 0.85) * 0.5 + u * 0.5).map((v, i) => v + shake[i]))
    const w = walk(E(u, 0.5, 0.95)), face = E(u, 0.76, 0.93), on = u > 0.5
    const to = [mix(-0.9, from[0], face), mix(0.6, from[1], face), mix(-4.4, from[2], face)]
    theirs(on ? w : [0, -5, -8], to)
    eye2.position.set(...w)
    eye2.visible = on
    star.value = on ? mix(0.12, 1.1, face) : 0
    star.at(w)
    look(cam, from, at, mix(48, 40, E(u, 0.4, 1)), { sharp: mix(2.2, 2.3, u), aperture: 0.0008 })
    hand(cam, s, 1.6)
  }
  return set
}
