// Tjusterby, from memory: the village rebuilt indoors, far down in the data center, by something that has only heard of it.
// One house, three times. One tree. The name nearly right. The moon stands parked behind the last house, plugged in.
import { T, V, PI, sin, rng, range, slab, drum, rod, tube, instances, bitmap, finish, light, E, mix } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { house } from '../../trailer/art/village.js'
import { cow } from '../../trailer/art/cow.js'
import { noise2 } from '../../intro/lib/rand.js'
import { stage, look, rail, hand, spot, glassOfWater, lathe, node, form } from '../art/stage.js'
import { skin } from '../art/skin.js'
import { halo } from '../art/fire.js'

const HALL = [-30, 30, -46, 16], TOP = 17
const HOUSES = [[-9.5, -9], [-9.5, -22], [-9.5, -35]]
const MOON = [6.5, 5.1, -34]

function hall(p) {
  const [x0, x1, z0, z1] = HALL, w = x1 - x0, d = z1 - z0, zm = (z0 + z1) / 2
  const steel = skin({ color: 0x858988, rough: 0.6, metal: 0.4, fine: 0.03, side: T.DoubleSide, high: 'float high(vec3 p,vec2 q){return .03*smoothstep(-.3,.3,sin((p.x+p.z)*9.));}', paint: 'float s=p.x+p.z;c*=.6+.5*fb(vec2(s*.4,p.y*.25));c*=1.-.5*step(.985,fract(p.y/3.2));' })
  for (const [x, z, l, a] of [[0, z0, w, 0], [0, z1, w, 0], [x0, zm, d, PI / 2], [x1, zm, d, PI / 2]]) form(p, new T.PlaneGeometry(l, TOP), steel, x, TOP / 2, z).rotation.y = a
  slab(p, finish(0x2a2c2c, 0.9), 0, TOP + 0.1, zm, w, 0.2, d)
  for (let z = z0 + 5; z < z1; z += 8) slab(p, finish(0x3b3f40, 0.7, 0.4), 0, TOP - 0.5, z, w, 0.8, 0.2)
  slab(p, skin({ color: 0x7c7a74, rough: 0.5, high: 'float high(vec3 p,vec2 q){return .001*fb(p*12.);}', paint: 'vec2 k=abs(fract(p.xz/6.)-.5);c*=.75+.4*fb(p.xz*.7);c*=1.-.5*step(.497,max(k.x,k.y));r+=.3*fb(p.xz*1.7);' }), 0, -0.1, zm, w, 0.2, d)
  const iron = finish(0x202426, 0.6, 0.5), bulb = new T.MeshBasicMaterial({ color: new T.Color(12, 10.4, 8) })
  const beam = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 n,v;varying float h;void main(){h=uv.y;vec4 e=modelViewMatrix*vec4(position,1.);v=normalize(-e.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*e;}',
    fragmentShader: 'varying vec3 n,v;varying float h;void main(){gl_FragColor=vec4(vec3(1.,.87,.68)*pow(abs(dot(normalize(n),normalize(v))),1.7)*pow(max(h,0.),2.2)*.08,1.);}',
  })
  for (const x of [-21, -3, 14]) for (let z = 4; z > z0; z -= 13) {
    lathe(p, iron, x, TOP - 3, z, [[0.8, 0], [0.7, 0.2], [0.3, 0.5], [0.1, 0.8], [0, 0.82]], 32).material.side = T.DoubleSide
    rod(p, iron, 0.03, [x, TOP - 2.2, z], [x, TOP, z])
    drum(p, bulb, x, TOP - 2.95, z, 0.6, 0.05).castShadow = false
    const c = form(p, new T.CylinderGeometry(0.75, 5.4, TOP - 3.4, 40, 1, true), beam, x, (TOP - 3) / 2, z)
    c.castShadow = c.receiveShadow = false
    c.userData.unshaded = true
  }
}
// the sky: painted boards on a frame, that stop too soon
function backdrop(p) {
  const w = 36, h = 11.5
  const sky = bitmap(2048, 654, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H), r = rng(12)
    g.addColorStop(0, '#5f9bd0')
    g.addColorStop(0.7, '#bcd9e4')
    g.addColorStop(1, '#dfe6cf')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
    // the same cloud, five times
    for (let i = 0; i < 5; i++) for (const [x, y, a, b] of [[0, 0, 90, 36], [70, -26, 74, 44], [140, -4, 84, 34], [60, 18, 130, 22]]) {
      c.fillStyle = 'rgba(255,255,250,.93)'
      c.beginPath()
      c.ellipse(130 + i * 400 + x, 170 + (i % 2) * 120 + y, a, b, 0, 0, 2 * PI)
      c.fill()
    }
    // a wood in one colour
    c.fillStyle = '#4b7a4c'
    for (let i = 0; i < 90; i++) {
      c.beginPath()
      c.moveTo(i * 23.4 - 22, H)
      c.lineTo(i * 23.4 + 10, H - 96 - 34 * (i % 3))
      c.lineTo(i * 23.4 + 42, H)
      c.fill()
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(255,255,255,${0.03 * r()})`
      c.fillRect(r() * W, r() * H, 60 + 160 * r(), 2 + 3 * r())
    }
    c.fillStyle = 'rgba(40,40,40,.35)'
    for (let i = 1; i < 12; i++) c.fillRect((i * W) / 12 - 1, 0, 2.5, H)
  })
  form(p, new T.PlaneGeometry(w, h), finish(0xffffff, 0.8, 0, { map: sky }), -3, h / 2 + 0.3, -43.5)
  const pine = finish(0xb98a52, 0.8)
  slab(p, pine, -3, h / 2 + 0.3, -43.62, w + 0.1, h + 0.1, 0.16)
  for (let i = 0; i <= 6; i++) rod(p, pine, 0.07, [-21 + i * 6, h * 0.8, -43.8], [-21 + i * 6, 0, -45.8])
}
export function minnet() {
  const set = stage(0x55595a, 0.0085)
  const { world: p } = set
  Object.assign(set, { middle: V(-1, 3.5, -6), ambient: 1.1, exposure: 1.05, bloom: 0.2, corners: 0.6 })
  hall(p)
  backdrop(p)
  // the lawn is a carpet, with a loose corner
  const lawn = skin({ color: 0x3f7a2f, rough: 1, fine: 0.012, side: T.DoubleSide, high: 'float high(vec3 p,vec2 q){return .012*vn(p.xz*110.);}', paint: 'c*=.6+.7*vn(p.xz*110.);c*=.88+.2*step(.5,fract(p.x/4.));float px=length(fwidth(p.xz));c*=1.-.5*step(.4985,abs(fract(p.x/4.)-.5))*(1.-smoothstep(.02,.1,px));' })
  const carpet = new T.PlaneGeometry(40, 50, 200, 250).rotateX(-PI / 2), at = carpet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), k = Math.max(0, (x + z - 41.2) / 3.4)
    at.setXYZ(i, x - 1.4 * k ** 1.5, 0.022 + (k > 0 ? 1.1 * Math.sin(Math.min(1.9, k * 1.5)) : 0) + 0.01 * noise2(x * 0.7, z * 0.7, 3), z - 1.4 * k ** 1.5)
  }
  carpet.computeVertexNormals()
  form(p, carpet, lawn, -2, 0, -18)
  // the road goes from nowhere to nowhere; somebody has heard that there are lines on roads
  slab(p, skin({ color: 0x3f4042, rough: 0.9, high: 'float high(vec3 p,vec2 q){return .004*vn(p*90.);}', fine: 0.01, paint: 'c*=.7+.5*vn(p*90.);' }), 1.2, 0.045, -19, 5.4, 0.05, 45)
  const line = finish(0xe9e6da, 0.8)
  for (let i = 0; i < 15; i++) slab(p, line, 1.2, 0.0725, 1.4 - i * 2.9, i % 4 === 2 ? 1.5 : 0.13, 0.004, i % 4 === 2 ? 0.13 : 1.5)
  // one house, three times over
  for (const [x, z] of HOUSES) house(p, x, z, 0, true)
  // one tree, on a foot of boards, like a Christmas tree
  const spots = [...range(7, (i) => [5.6, -2 - i * 5]), ...range(6, (i) => [9.6, -4.5 - i * 5]), ...range(5, (i) => [-16.5, -3 - i * 6.5]), [-3.7, -15.5], [-3.7, -28.5]].filter(([x, z]) => !(x > 4 && z < -27))
  instances(p, spruceGeometry(4), conifer, spots.length, (o, i) => (o.position.set(spots[i][0], 0.12, spots[i][1]), o.scale.setScalar(5.2), new T.Color(0.95, 1.1, 0.9)))
  const pine = finish(0xc59a62, 0.8)
  for (const [x, z] of spots) {
    slab(p, pine, x, 0.09, z, 1.3, 0.09, 0.13)
    slab(p, pine, x, 0.16, z, 0.13, 0.09, 1.3)
  }
  // the cow, the cow and the cow
  for (const i of [0, 1, 2]) cow(node(p, -3.6, 0.03, -3.2 - i * 2.9), 1)
  // the sign
  const words = bitmap(1024, 300, (c, w, h) => {
    c.fillStyle = '#1d4f9c'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#f4f2ea'
    c.lineWidth = 12
    c.strokeRect(18, 18, w - 36, h - 36)
    c.fillStyle = '#f4f2ea'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 150px Rubik'
    c.fillText('TJUSTREBY', w / 2, h / 2 + 10, w * 0.86)
  })
  const sign = node(p, -1.75, 0, 1.2)
  sign.rotation.y = 0.2
  const zinc = finish(0x9aa1a4, 0.38, 0.8)
  slab(sign, zinc, 0, 1.62, -0.012, 1.66, 0.5, 0.02, 0.006)
  form(sign, new T.PlaneGeometry(1.64, 0.48), finish(0xffffff, 0.35, 0.1, { map: words }), 0, 1.62, 0.002)
  for (const s of [-1, 1]) {
    drum(sign, zinc, s * 0.6, 0.93, -0.05, 0.03, 1.86)
    slab(sign, finish(0x8b8a86, 0.9), s * 0.6, 0.07, -0.05, 0.36, 0.12, 0.36, 0.01)
  }
  glassOfWater(sign, 0.6, 1.862, -0.05).scale.setScalar(0.9)
  // the moon, on its trolley, with a cable to the wall
  const [mx, my, mz] = MOON
  const crater = skin({
    color: 0xe9e2cf, rough: 0.95, own: true, fine: 0.05,
    high: 'float high(vec3 p,vec2 q){float h=0.;for(int i=0;i<3;i++){float f=.55*pow(2.1,float(i));vec2 k=cells(p.xy*f+p.z*f*.6);h-=(.11/float(i+1))*smoothstep(.42,.2,k.x)*step(.4,k.y);h+=(.05/float(i+1))*smoothstep(.1,.0,abs(k.x-.42))*step(.4,k.y);}return h+.03*fb(p*3.);}',
    paint: 'float sea=smoothstep(.46,.6,fb(p*.42+3.));c*=mix(1.,.55,sea)*(.8+.35*fb(p*2.));glow=c*vec3(1.,.94,.8)*.42*(.7+.9*h);',
  })
  const ball = form(p, new T.SphereGeometry(4, 128, 96), crater, mx, my, mz)
  ball.castShadow = false
  const red = finish(0xa52a1c, 0.5), rubber = finish(0x151515, 0.8)
  for (const s of [-1, 1]) {
    slab(p, red, mx + s * 2, 0.75, mz, 0.24, 0.24, 6)
    slab(p, red, mx, 0.75, mz + s * 2.6, 4.2, 0.24, 0.24)
    for (const z of [-2.4, 2.4]) drum(p, rubber, mx + s * 2.25, 0.4, mz + z, 0.4, 0.22, 'x')
    rod(p, red, 0.1, [mx + s * 2, 0.8, mz + 2.6], [mx + s * 1.5, 2.6, mz + 2.2])
  }
  tube(p, rubber, 0.045, [mx + 2, 0.7, mz + 2], [mx + 3.6, 0.06, mz + 4], [mx + 2.2, 0.06, mz + 8], [mx + 5, 0.06, mz + 12], [mx + 3.6, 0.06, mz + 20], [mx + 8, 0.06, mz + 26], [18, 0.06, 4])
  const air = halo(p, 0xffe9c0, mx, my, mz, 9, 0.12), moonlight = light(p, 0xffe9c0, 90, mx - 1, my + 2, mz + 6.5)
  moonlight.distance = 40

  const key = spot(p, 0xffe2b4, 1500, [6, 15, 8], [-3, 0.5, -5], 0.75, { blur: 0.9, shadow: 4096 })
  key.shadow.camera.near = 3
  for (const [x, z] of [[-3, -22], [-20, -14], [12, -14]]) spot(p, 0xffdcae, 1300, [x, TOP - 3, z], [x, 0, z], 0.7, { blur: 1 })
  const sky = spot(p, 0xfff0d8, 1500, [-3, 14, -26], [-3, 5, -43.5], 0.9, { blur: 0.8 })
  const eye = rail([-1.5, 1.72, 3.5], [-1.0, 1.9, 4.6], [0.6, 4.2, 8.2], [1.6, 7.6, 13])
  const aim = rail([-1.72, 1.6, 1.2], [-1.6, 1.75, -4], [-1.0, 2.8, -14], [-0.8, 3.4, -18])
  set.pose = (cam, u, s) => {
    const k = mix(u, E(u, 0.08, 1), 0.75), from = eye(k), plug = sin(s * 47) * sin(s * 7.3) > 0.72 ? 0.8 : 1
    air.value = 0.12 * plug
    moonlight.intensity = 90 * plug
    sky.intensity = 1500
    look(cam, from, aim(k), mix(36, 50, E(u, 0.1, 0.9)), { sharp: mix(2.3, 16, E(u, 0.08, 0.4)), aperture: mix(0.0035, 0.0001, E(u, 0.06, 0.4)) })
    hand(cam, s, 0.9)
  }
  return set
}
