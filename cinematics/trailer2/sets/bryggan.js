// Emsalö, before the sun: mist on the water, a glass on the jetty, and a rowing boat that comes in by itself with its oars
// shipped. Behind it the lamp in the cabin goes out.
import { Reflector } from 'three/addons/objects/Reflector.js'
import { T, V, PI, tau, sin, cos, rng, range, slab, drum, rod, tube, hoop, instances, surface, bitmap, finish, light, mist, E, mix, put } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { noise2 } from '../../intro/lib/rand.js'
import { stage, look, rail, hand, sun, glassOfWater, node, form } from '../art/stage.js'
import { skin, wood } from '../art/skin.js'
import { dome, halo } from '../art/fire.js'

export const OUT = 4.7
const AIR = 0xc9b3ae

function sea(p, boat) {
  const U = { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, boat: { value: boat }, air: { value: new T.Color(AIR) } }
  const water = put(p, new Reflector(new T.PlaneGeometry(300, 200), { textureWidth: 1600, textureHeight: 900, clipBias: 0.001, shader: {
    name: 'Dawn', uniforms: U,
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 q;varying vec3 w;void main(){q=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float time;uniform vec4 boat;uniform vec3 air;varying vec4 q;varying vec3 w;
 vec2 slope(vec2 p){vec2 g=vec2(0.);for(int i=0;i<9;i++){float a=float(i)*2.4+.6,f=.8+float(i)*1.2;vec2 k=vec2(cos(a),sin(a))*f;g+=k*cos(dot(p,k)+time*sqrt(9.8*f)*.3+float(i)*1.7)*.0026/(1.+.3*float(i));}
  // what the boat pushes before it
  vec2 o=p-boat.xy;float c=cos(boat.z),s=sin(boat.z);vec2 e=vec2(o.x*c-o.y*s,o.x*s+o.y*c);float l=length(e*vec2(1.5,.62));g+=o/(length(o)+.01)*cos(l*17.-time*4.)*.035*exp(-max(0.,l-1.)*1.3)*step(.9,l)*boat.w;
  for(int i=0;i<4;i++){vec2 b=p-vec2(i<2?-.62:.62,mod(float(i),2.)<1.?-1.1:-3.2);float r=length(b);g+=b/(r+.01)*cos(r*42.-time*5.)*.012*exp(-r*4.);}
  return g;}
 void main(){vec3 v=normalize(cameraPosition-w);float far=length(cameraPosition-w);vec2 g=slope(w.xz)/(1.+far*.05);vec3 n=normalize(vec3(-g.x,1.,-g.y));
  float f=.02+.98*pow(1.-max(0.,dot(n,v)),5.);vec3 m=texture2D(tDiffuse,q.xy/q.w+vec2(g.x,-g.y)*vec2(.5,1.3)*min(1.,5./far)).rgb;
  vec3 deep=vec3(.010,.022,.024);vec3 c=mix(deep,m*.94,clamp(f*1.25+.06,0.,1.));float k=1.-exp(-pow(far*.021,2.));gl_FragColor=vec4(mix(c,air*.82,k),1.);}`,
  } }), 0, 0, -60)
  water.rotation.x = -PI / 2
  water.material.uniforms.boat.value = boat
  return water.material.uniforms.time
}
function jetty(p) {
  const grey = wood(0x8d8a82, { along: 'x', across: 'z', rough: 0.8, relief: 0.0012, dark: 0.6, sheen: 0.35, own: true }), rand = rng(9)
  for (let i = 0; i < 36; i++) {
    const o = slab(p, grey, 0.02 * (rand() - 0.5), 0.36 + 0.004 * rand(), 1.9 - i * 0.153, 1.28 + 0.03 * rand(), 0.034, 0.14, 0.004)
    o.rotation.set(0.008 * (rand() - 0.5), 0.012 * (rand() - 0.5), 0.006 * (rand() - 0.5))
    for (const s of [-1, 1]) for (const d of [-0.03, 0.035]) drum(p, finish(0x5a4a3a, 0.6, 0.5), s * 0.53, 0.3795, 1.9 - i * 0.153 + d, 0.0045, 0.002)
  }
  const beam = wood(0x6b675f, { along: 'z', across: 'y', rough: 0.9, own: true }), pile = skin({ color: 0x5d574c, rough: 0.9, own: true, fine: 0.004, high: 'float high(vec3 p,vec2 q){return .005*fb(vec3(p.x*40.,p.y*3.,p.z*40.));}', paint: 'c*=.6+.7*fb(vec3(p.x*30.,p.y*2.,p.z*30.));' })
  for (const s of [-1, 1]) {
    slab(p, beam, s * 0.53, 0.27, -0.8, 0.09, 0.15, 5.4)
    for (const z of [-1.1, -3.2]) {
      drum(p, pile, s * 0.62, 0.1, z, 0.085, z < -3 ? 1.5 : 0.8)
      // green where the water has stood
      hoop(p, finish(0x26331c, 0.95), s * 0.62, 0.05, z, 0.084, 0.012, 'y').scale.z = 6
    }
  }
  // a mooring ring, a coil of rope, the glass
  hoop(p, finish(0x5b3a26, 0.7, 0.5), 0.46, 0.41, -3.2, 0.05, 0.008, 'x')
  const rope = skin({ color: 0xb9a273, rough: 0.95, own: true, fine: 0.002, high: 'float high(vec3 p,vec2 q){return .002*sin(q.x*900.+q.y*18.8);}', paint: 'c*=.7+.4*sin(q.x*900.+q.y*18.8)*.5+.2;' })
  tube(p, rope, 0.0095, ...range(70, (i) => [-0.38 + (0.075 + 0.0011 * i) * cos(i * 0.55), 0.39 + 0.0006 * i, -2.72 + (0.075 + 0.0011 * i) * sin(i * 0.55)]), [-0.1, 0.388, -2.9], [0.2, 0.388, -3.05], [0.46, 0.4, -3.2])
  glassOfWater(p, 0.27, 0.379, -2.66)
}
function rowingBoat(p) {
  const g = node(p), L = 4.3
  const tar = skin({ color: 0x7c8f8a, rough: 0.5, own: true, fine: 0.003, side: T.DoubleSide, high: 'float high(vec3 p,vec2 q){return .0006*fb(vec3(p.x*20.,p.y*20.,p.z*3.)*4.);}', paint: 'c=mix(c,vec3(.30,.17,.09),step(.5,q.y)*0.);float w=smoothstep(.6,.75,fb(vec3(p.x*9.,p.y*9.,p.z*3.)));c=mix(c,vec3(.32,.24,.16),w*.8);c*=.75+.4*fb(p*vec3(4.,4.,1.));' })
  const inner = wood(0xa8743e, { along: 'z', across: 'x', rough: 0.45, own: true, sheen: 0.25 }), rail1 = wood(0x6a4222, { along: 'z', across: 'x', rough: 0.4, own: true })
  // t from the stern (0) to the stem (1); s across, -1 to 1
  const beam = (t) => 0.7 * (t < 0.42 ? mix(0.66, 1, sin((t / 0.42) * PI * 0.5)) : Math.max(0, cos(((t - 0.42) / 0.58) * PI * 0.5)) ** 0.75)
  const top = (t) => 0.4 + 0.3 * Math.max(0, t - 0.42) ** 1.7 * 1.9 + 0.1 * Math.max(0, 0.42 - t) ** 1.6
  const keel = (t) => -0.17 + 0.62 * Math.max(0, t - 0.82) ** 1.6 * 4 + 0.08 * Math.max(0, 0.3 - t)
  const hull = (inset) => surface(84, 90, (u, v) => {
    const s = u * 2 - 1, t = v, a = Math.abs(s), b = beam(t), strake = a * 5, lap = (strake - Math.floor(Math.min(strake, 4.999))) * 0.014 * (1 - t ** 8)
    const x = Math.sign(s) * (b * Math.max(0, 1 - Math.max(0, 1 - a) ** 2.1) ** 0.75 - lap * E(b, 0, 0.2) - inset * E(b, 0, 0.2)), k = a ** 2.4
    return [x, mix(keel(t), top(t), k) + inset * 0.6, (0.5 - t) * L]
  })
  form(g, hull(0), tar)
  form(g, hull(0.02), inner).material.side = T.DoubleSide
  // stern, gunwale, ribs, boards to stand on
  const stern = new T.Shape(range(41, (i) => {
    const s = i / 20 - 1, a = Math.abs(s)
    return new T.Vector2(Math.sign(s) * beam(0) * (1 - (1 - a) ** 2.1) ** 0.75, mix(keel(0), top(0), a ** 2.4))
  }))
  form(g, new T.ExtrudeGeometry(stern, { depth: 0.03, bevelEnabled: false }), tar, 0, 0, L / 2 - 0.02)
  slab(g, rail1, 0, top(0), L / 2, 1.0, 0.03, 0.05, 0.008)
  for (const s of [-1, 1]) tube(g, rail1, 0.02, ...range(24, (i) => [s * beam((i / 23) * 0.995), top(i / 23), (0.5 - (i / 23) * 0.995) * L]))
  for (let i = 1; i < 12; i++) {
    const t = i / 13
    tube(g, rail1, 0.011, ...range(15, (j) => {
      const s = (j / 14) * 1.9 - 0.95, a = Math.abs(s)
      return [Math.sign(s) * (beam(t) * (1 - (1 - a) ** 2.1) ** 0.75 - 0.03), mix(keel(t), top(t), a ** 2.4) + 0.02, (0.5 - t) * L]
    }))
  }
  const floor = new T.Shape(range(60, (i) => {
    const k = i < 30 ? i / 29 : 1 - (i - 30) / 29, t = mix(0.01, 0.86, k)
    return new T.Vector2((i < 30 ? 1 : -1) * Math.max(0.02, beam(t) * 0.86 - 0.04), (0.5 - t) * L)
  }))
  form(g, new T.ShapeGeometry(floor).rotateX(PI / 2), wood(0x8a6a44, { along: 'z', across: 'x', width: 0.12, rough: 0.7, own: true, gap: 0.008, side: T.DoubleSide }), 0, 0.055, 0)
  for (const t of [0.12, 0.44, 0.7]) slab(g, inner, 0, 0.27 + (t > 0.6 ? 0.05 : 0), (0.5 - t) * L, 2 * beam(t) - 0.08, 0.028, 0.24, 0.006)
  drum(g, rail1, 0, top(1) - 0.12, -L / 2 + 0.01, 0.022, 0.55)
  // the oars, shipped; the rowlocks; a rope over the bow into the water
  const ash = wood(0xc79a5e, { along: 'z', across: 'x', rough: 0.4, own: true }), iron = finish(0x3c3f40, 0.5, 0.7)
  for (const s of [-1, 1]) {
    const oar = node(g, s * 0.24, 0.32, 0.1)
    oar.rotation.set(-0.02, s * 0.05, 0)
    form(oar, new T.CylinderGeometry(0.019, 0.023, 1.75, 20).rotateX(PI / 2), ash)
    form(oar, surface(12, 24, (u, v) => [(u - 0.5) * 0.15 * Math.min(1, 0.25 + v * 1.6), 0.012 * (1 - Math.abs(2 * u - 1)), 0.85 + 0.62 * v]), ash).material.side = T.DoubleSide
    const x = s * beam(0.5)
    hoop(g, iron, x, top(0.5) + 0.075, 0, 0.034, 0.006)
    rod(g, iron, 0.006, [x, top(0.5) - 0.02, 0], [x, top(0.5) + 0.04, 0])
  }
  tube(g, finish(0xb9a273, 0.95), 0.0085, [0, top(1) - 0.05, -L / 2 - 0.0], [0.03, top(1) - 0.1, -L / 2 - 0.07], [0.06, 0.2, -L / 2 - 0.1], [0.1, 0, -L / 2 - 0.13], [0.2, -0.3, -L / 2 - 0.1])
  const plate = form(g, new T.PlaneGeometry(0.42, 0.105), finish(0xffffff, 0.6, 0, { map: bitmap(512, 128, (c, w, h) => {
    c.fillStyle = '#5f7470'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#efe8d4'
    c.font = '600 92px Rubik'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('MARIT', w / 2, h / 2 + 6)
  }) }), 0, 0.26, L / 2 + 0.012)
  plate.castShadow = false
  return g
}
function shore(p) {
  const land = new T.PlaneGeometry(150, 46, 220, 60).rotateX(-PI / 2), at = land.attributes.position, rand = rng(5)
  const lie = (x, z) => 1.6 * E(-z, 23 + 5 * noise2(x * 0.06, 3, 2) + 11 * E(x, -4, 14), 34 + 11 * E(x, -4, 14)) * (1 + 0.5 * noise2(x * 0.12, z * 0.12, 4)) - 0.35 + 0.2 * noise2(x * 0.5, z * 0.5, 6)
  for (let i = 0; i < at.count; i++) at.setY(i, lie(at.getX(i), at.getZ(i) - 42))
  land.computeVertexNormals()
  form(p, land, skin({ color: 0xffffff, rough: 0.95, fine: 0.05, high: 'float high(vec3 p,vec2 q){return .05*fb(p*2.);}', paint: 'float k=smoothstep(.1,.7,p.y+.3*fb(p.xz));c=mix(vec3(.17,.15,.14)*(.6+.8*fb(p*1.7)),vec3(.05,.065,.025)*(.6+.9*fb(p.xz*3.)),k);' }), 0, 0, -42)
  for (const k of [1, 4, 8])
    instances(p, spruceGeometry(k), conifer, 64, (o) => {
      const x = -64 + 128 * rand(), z = -37 - 24 * rand() - 11 * E(x, -4, 14)
      const clear = Math.hypot(x + 9, z + 33) < 7
      o.position.set(x, lie(x, z) - 0.2, z)
      o.scale.setScalar(clear ? 0 : 7 + 9 * rand())
      o.rotation.y = rand() * tau
      return new T.Color().setScalar(0.45 + 0.5 * rand())
    })
  // the cabin: logs, a tiled roof, one window with a lamp behind it
  const c = node(p, -9, 1.0, -33), log = wood(0x5a4230, { along: 'x', across: 'y', rough: 0.9, own: true })
  c.rotation.y = 0.32
  for (let i = 0; i < 12; i++) {
    drum(c, log, 0, 0.1 + i * 0.21, 2.2, 0.115, 6.2, 'x')
    for (const s of [-1, 1]) drum(c, log, s * 2.95, 0.2 + i * 0.21, 0, 0.115, 4.6, 'z')
  }
  slab(c, finish(0x1a1512, 1), 0, 1.3, 0, 5.8, 2.6, 4.2)
  for (const s of [-1, 1]) {
    const r = slab(c, finish(0x4b2f28, 0.9), 0, 3.35, s * 1.35, 7, 0.12, 3.2)
    r.rotation.x = s * 0.6
  }
  slab(c, finish(0x5a3a30, 0.9), 1.2, 4.3, -0.3, 0.7, 1.5, 0.6)
  const white = finish(0xc9c5ba, 0.7), pane = new T.MeshBasicMaterial({ color: 0xffffff })
  slab(c, white, -0.6, 1.5, 2.3, 1.7, 1.35, 0.06)
  form(c, new T.PlaneGeometry(1.45, 1.1), pane, -0.6, 1.5, 2.34)
  for (const x of [-0.6]) slab(c, white, x, 1.5, 2.35, 0.07, 1.1, 0.03)
  slab(c, white, -0.6, 1.62, 2.35, 1.45, 0.045, 0.03)
  slab(c, finish(0x6a2a20, 0.8), 1.7, 1.05, 2.3, 0.95, 2.0, 0.06)
  const glow = halo(c, 0xffa54a, -0.6, 1.5, 2.7, 3.2, 0.5), lamp = light(c, 0xffa850, 20, -0.6, 1.5, 3.4)
  return (k) => {
    pane.color.setRGB(mix(0.05, 5, k), mix(0.06, 2.6, k), mix(0.075, 0.85, k))
    glow.value = 0.55 * k
    lamp.intensity = 20 * k
  }
}

export function bryggan() {
  const set = stage(AIR, 0.021)
  const { scene, world: p } = set
  Object.assign(set, { middle: V(0, 1.3, -1), ambient: 1, exposure: 0.95, bloom: 0.14, corners: 0, live: true, bounces: 1 })
  // (a pale sky, warm low down to the right where the sun is on its way)
  const sky = dome(scene, { zenith: 0x55749f, horizon: 0xc9a9ae, low: 0xf0b48c, band: 0.5 })
  sky.userData.unshaded = false
  sky.userData.surround = true
  put(p, new T.HemisphereLight(0xc8d2e4, 0x4a4a44, 1.1))
  sun(p, 0xffb27c, 2.4, [16, 6, -14], [0, 0, -4], 9, { size: 2048, soft: 6 })
  const where = new T.Vector4(0, 0, 0, 1), time = sea(p, where)
  jetty(p)
  const boat = rowingBoat(p), lamp = shore(p), rand = rng(3)
  const veil = range(46, (i) => {
    const z = i < 10 ? -5 - 4 * rand() : -9 - 26 * rand()
    const m = mist(p, 0xe6d3cd, (rand() - 0.5) * 46, 0.25 + 0.6 * rand(), z, 9 + 9 * rand(), 0.9 + 1.4 * rand(), 0.08 + 0.12 * rand())
    m.userData.x = m.position.x
    m.userData.v = 0.1 + 0.16 * rand()
    return m
  })
  const way = rail([5.2, 0, -10.6], [3.3, 0, -7.6], [1.75, 0, -5.4], [1.33, 0, -4.35])
  const eye = rail([-0.42, 0.82, -0.35], [-0.36, 0.95, -0.75], [-0.22, 1.16, -1.3])
  const aim = rail([0.5, 0.5, -5], [0.35, 0.55, -6], [-0.2, 0.62, -7])
  set.pose = (cam, u, s) => {
    time.value = s + 40
    const k = 1 - (1 - u) ** 1.7, at = way(k), turn = mix(-0.55, 0.32, E(k, 0, 1))
    boat.position.set(at[0], 0.0 + 0.012 * sin(s * 1.4), at[2])
    boat.rotation.set(0.01 * sin(s * 1.1), turn + PI, 0.022 * sin(s * 1.25 + 1), 'YXZ')
    where.set(at[0], at[2], turn, 1 - 0.6 * u)
    lamp(1 - E(s, OUT, OUT + 0.12))
    for (const m of veil) m.position.x = m.userData.x + m.userData.v * s
    look(cam, eye(E(u)), aim(E(u)), 44, { sharp: mix(2.4, 3.6, E(u, 0.2, 0.7)), aperture: 0.0009 })
    hand(cam, s, 1)
  }
  return set
}
