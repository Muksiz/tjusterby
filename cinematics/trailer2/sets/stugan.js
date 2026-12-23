// Det som blir kvar: the cabin on Emsalö, an autumn evening. Somebody has just got up from the desk: the coffee steams, the
// tape goes round, the chair still rocks and a letter stops in the middle of a word. Across the strait the two flares take turns.
import { T, V, PI, tau, sin, cos, rng, range, slab, drum, rod, tube, oval, hoop, instances, surface, bitmap, finish, light, E, mix } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { stage, look, rail, hand, spot, glassOfWater, lathe, node, form } from '../art/stage.js'
import { skin, wood, cloth } from '../art/skin.js'
import { steam, plant, dome } from '../art/fire.js'
import { flares } from '../film.js'

export const CHANGE = 6.2
// what the letter says, up to where it was left
const TEXT = ['Emsalö, den 14 oktober', '', 'Till den som hittar det här.', '', 'Nyckeln hänger där den alltid har', 'hängt. Kaffet är nog varmt än.', 'Rör gärna ingenting förrän du har', 'läst färdigt, för jag är strax till']
const WALL = -2.2, WEST = -2.75, SILL = 0.98, WIN = [-0.82, 0.82, SILL, 2.18]
const chrome = finish(0xdfe3e4, 0.16, 1), dark = finish(0x15171a, 0.55, 0.1), brass = finish(0xc79a4a, 0.28, 0.9)

const pictures = {}
export async function loadPictures() {
  const load = new T.ImageLoader()
  await Promise.all(['perch', 'winter', 'buoy', 'tractor'].map(async (name) => {
    const t = new T.Texture(await load.loadAsync(new URL(`../../trailer/art/paintings/${name}.jpg`, import.meta.url).href))
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 8
    t.needsUpdate = true
    pictures[name] = t
  }))
}

// ---- the house round it
function walls(p) {
  const log = wood(0xc39c6c, { along: 'x', across: 'y', rough: 0.66, relief: 0.0009, dark: 0.42, own: true })
  const R = 0.112, pitch = 0.196
  // (a log's own grain runs along its own x; the cracks open where the axe left them)
  const round = new T.CylinderGeometry(R, R, 1, 40, 1).rotateZ(PI / 2)
  const list = []
  for (let y = 0.1, j = 0; y < 2.9; y += pitch, j++) {
    const cut = y > WIN[2] - 0.12 && y < WIN[3] + 0.1
    if (cut) list.push([WEST - 0.2, WIN[0] - 0.1, y, 'z'], [WIN[1] + 0.1, 3.4, y, 'z'])
    else list.push([WEST - 0.2, 3.4, y, 'z'])
    list.push([WALL - 0.3, 4.2, y + pitch / 2, 'x'])
  }
  for (const [a, b, y, side] of list) {
    const g = round.clone().scale(b - a, 1, 1)
    const o = form(p, g, log, side === 'z' ? (a + b) / 2 : WEST - 0.05, y, side === 'z' ? WALL - 0.05 : (a + b) / 2)
    if (side === 'x') o.rotation.y = PI / 2
    // (each log a tone and a grain of its own)
    g.translate(0, 0, 0)
    const at = g.attributes.position, shift = y * 3.7 + (side === 'x' ? 5 : 0)
    for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) + shift)
    o.translateX(-shift)
  }
  const moss = finish(0x4a4326, 1)
  for (let y = 0.1; y < 2.9; y += pitch) {
    if (y < WIN[2] - 0.15 || y > WIN[3]) slab(p, moss, 0.3, y + pitch / 2, WALL - 0.015, 6.4, 0.035, 0.03)
    else for (const [a, b] of [[WEST, WIN[0] - 0.1], [WIN[1] + 0.1, 3.4]]) slab(p, moss, (a + b) / 2, y + pitch / 2, WALL - 0.015, b - a, 0.035, 0.03)
    slab(p, moss, WEST + 0.0, y, 1, 0.03, 0.035, 6.4)
  }
  slab(p, wood(0x9a6234, { along: 'z', across: 'x', width: 0.145, rough: 0.42, sheen: 0.22, gap: 0.004 }), 0.5, -0.03, 1, 7, 0.06, 7)
  slab(p, wood(0xc9a574, { along: 'z', across: 'x', width: 0.12, rough: 0.7 }), 0.5, 2.92, 1, 7, 0.05, 7)
  for (const z of [-1.2, 0.9]) form(p, new T.CylinderGeometry(0.1, 0.11, 7, 32).rotateZ(PI / 2), wood(0x8f5a2c, { along: 'x', across: 'y', rough: 0.6 }), 0.5, 2.76, z)
}
function window(p) {
  const white = skin({ color: 0xe9e4d6, rough: 0.5, fine: 0.004, high: 'float high(vec3 p,vec2 q){return .0004*vn(vec3(p.x*30.,p.y*30.,p.z*30.))+.0003*fb(p.xy*vec2(120.,9.));}', paint: 'c*=.9+.14*fb(p*8.);' })
  const [a, b, c, d] = WIN, w = b - a, h = d - c, x = (a + b) / 2, y = (c + d) / 2
  for (const s of [-1, 1]) {
    slab(p, white, x + (s * (w + 0.12)) / 2, y, WALL + 0.03, 0.13, h + 0.24, 0.05, 0.006)
    slab(p, white, x + (s * w) / 2, y, WALL - 0.1, 0.05, h, 0.24)
  }
  slab(p, white, x, d + 0.09, WALL + 0.035, w + 0.34, 0.15, 0.06, 0.008)
  slab(p, white, x, d + 0.0, WALL - 0.1, w, 0.05, 0.24)
  slab(p, white, x, c - 0.02, WALL + 0.0, w + 0.3, 0.045, 0.34, 0.01)
  for (const s of [-1, 1]) {
    // a casement a side, three panes in each
    const cx = x + (s * w) / 4
    for (const e of [-1, 1]) slab(p, white, cx + e * (w / 4 - 0.03), y, WALL - 0.13, 0.055, h, 0.045, 0.006)
    for (const v of [c + 0.03, d - 0.03]) slab(p, white, cx, v, WALL - 0.13, w / 2, 0.06, 0.045, 0.006)
    for (const k of [1 / 3, 2 / 3]) slab(p, white, cx, mix(c, d, k), WALL - 0.13, w / 2, 0.024, 0.035, 0.004)
    const pane = form(p, new T.PlaneGeometry(w / 2, h), new T.MeshPhysicalMaterial({ color: 0x8fa3a8, roughness: 0.04, transparent: true, opacity: 0.07, depthWrite: false, envMapIntensity: 1.1 }), cx, y, WALL - 0.128)
    pane.castShadow = false
  }
  drum(p, brass, x + 0.03, y - 0.05, WALL - 0.1, 0.007, 0.09)
  // curtains of thin white cotton, drawn aside, with a woven border
  const lace = skin({
    color: 0xf1ebdd, rough: 0.95, own: true, fine: 0.003, side: T.DoubleSide, transparent: true, opacity: 0.93,
    high: 'float high(vec3 p,vec2 q){return .0005*(sin(q.x*2600.)+sin(q.y*3400.));}',
    paint: `float hem=smoothstep(.17,.165,q.y)*step(.03,q.y);vec2 k=fract(q*vec2(26.,38.))-.5;float dia=step(abs(k.x)+abs(k.y),.34);c=mix(c,vec3(.52,.07,.06),hem*dia);
 c*=.86+.2*vn(q*vec2(900.,1300.));glow=c*vec3(.05,.055,.075);`,
  })
  for (const s of [-1, 1]) {
    const g = surface(150, 70, (u, v) => {
      const wide = 0.44 - 0.13 * E(v, 0.05, 0.55) + 0.05 * E(v, 0.6, 1), fold = 0.022 * sin(u * 58 + 1.5 * sin(v * 3)) * (0.55 + 0.45 * sin(u * 13 + 2)) * (0.5 + 0.5 * v + 0.2)
      return [s * (0.98 - wide * u) + 0.012 * sin(v * 7 + u * 9), 2.36 - 1.42 * v + 0.012 * sin(u * 58), WALL + 0.1 + fold]
    })
    const o = form(p, g, lace)
    o.castShadow = true
  }
  drum(p, brass, 0, 2.38, WALL + 0.1, 0.009, 2.25, 'x')
  for (const s of [-1, 1]) oval(p, brass, s * 1.13, 2.38, WALL + 0.1, 0.02)
}

// ---- what is outside: the strait in the blue hour, skerries, the refinery on the other side
function strait(p) {
  const out = node(p, 0, -3.2, 0)
  const works = node(out, -84, 0.3, -330)
  const refinery = plant(works, { at: [-29, 27], tall: 54, width: 210, glow: 1.6, seed: 9, fog: false })
  const U = { time: { value: 0 }, a: { value: 1 }, b: { value: 0 }, la: { value: refinery.flares[0].clone().add(V(-84, 4, -330)) }, lb: { value: refinery.flares[1].clone().add(V(-84, 4, -330)) } }
  const sea = form(out, new T.PlaneGeometry(900, 340).rotateX(-PI / 2), new T.ShaderMaterial({
    uniforms: U,
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;uniform float time,a,b;uniform vec3 la,lb;
float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(w-cameraPosition);vec2 p=w.xz*vec2(.35,1.);
 float e=.05;vec2 g=vec2(n(p*1.3+time*vec2(.3,.7))-.5,n(p*1.1-time*vec2(.4,.5)+9.)-.5)+.6*vec2(n(p*3.1+time*.9)-.5,n(p*2.7-time*1.1)-.5);
 vec3 N=normalize(vec3(g.x*e,1.,g.y*e*2.2));vec3 r=reflect(v,N);
 vec3 sky=mix(vec3(.40,.21,.13),vec3(.045,.085,.19),smoothstep(-.02,.22,r.y));
 float f=.04+.96*pow(1.-max(0.,dot(-v,N)),4.);vec3 c=mix(vec3(.004,.012,.02),sky*.5,f);
 for(int i=0;i<2;i++){vec3 L=normalize((i==0?la:lb)-w);vec3 d=r-L;float s=exp(-(d.x*d.x*900.+d.y*d.y*26.));c+=vec3(1.,.36,.08)*s*(i==0?a:b)*1.7;}
 float far=smoothstep(60.,330.,-w.z);c=mix(c,vec3(.16,.13,.15),far*.35);gl_FragColor=vec4(c,1.);}`,
  }), 0, 0, -190)
  sea.receiveShadow = sea.castShadow = false
  // near ground, skerries, and pines black against the water
  const rock = skin({ color: 0x3a3632, rough: 0.95, high: 'float high(vec3 p,vec2 q){return .1*fb(p*1.6);}', paint: 'c*=.4+.9*fb(p*.8);' })
  for (const [x, z, w, h] of [[-34, -84, 13, 1.6], [26, -118, 18, 2], [62, -90, 12, 1.4], [-78, -150, 24, 2.4]]) oval(out, rock, x, -0.4, z, w, h, w * 0.4)
  form(out, new T.PlaneGeometry(90, 26, 1, 1).rotateX(-PI / 2 + 0.11), skin({ color: 0x4c4424, rough: 1, paint: 'c*=.3+.9*fb(p*2.);' }), 0, 0.9, -14)
  const rand = rng(12)
  for (const k of [1, 8])
    instances(out, spruceGeometry(k), conifer, 40, (o, i) => {
      const near = i % 3
      const [x, z] = near ? [[-34, 26, 62, -78][i % 4] + (rand() - 0.5) * 18, [-84, -118, -90, -150][i % 4] + (rand() - 0.5) * 5] : [(i % 2 ? 1 : -1) * (9 + rand() * 24), -13 - rand() * 14]
      o.position.set(x, near ? 0.6 : 0.6, z)
      o.scale.setScalar(near ? 3 + rand() * 4 : 6 + rand() * 5)
      return new T.Color().setScalar(0.35 + 0.3 * rand())
    })
  // a birch bough in yellow leaf, just outside the panes
  const bough = node(p, 0.62, 2.5, WALL - 0.9), twig = finish(0x2a211b, 0.9)
  const leaves = []
  for (let i = 0; i < 7; i++) {
    const at = (k) => [0.5 - 0.95 * k * (0.6 + 0.1 * i), 0.25 - 0.2 * i * 0.3 - 0.75 * k * k * (0.5 + 0.09 * i), -0.3 + 0.12 * i * k]
    tube(bough, twig, 0.004, at(0), at(0.33), at(0.66), at(1))
    for (let n = 0; n < 24; n++) leaves.push(at(0.12 + 0.88 * rand()).map((v) => v + (rand() - 0.5) * 0.07))
  }
  instances(bough, new T.CircleGeometry(1, 6).scale(0.75, 1, 1), finish(0xffffff, 0.7, 0, { side: T.DoubleSide }), leaves.length, (o, i) => {
    o.position.set(...leaves[i])
    o.rotation.set(rand() * 3, rand() * 6, rand() * 6)
    o.scale.setScalar(0.017 + 0.012 * rand())
    return new T.Color().setHSL(0.1 + 0.035 * rand(), 0.8, 0.25 + 0.15 * rand())
  })
  return (t, [a, b]) => {
    U.time.value = t
    U.a.value = a
    U.b.value = b
    refinery.burn(t, [a, b])
    bough.rotation.z = 0.02 * sin(t * 0.9) + 0.012 * sin(t * 2.3)
  }
}

// ---- the desk
const enamel = skin({ color: 0x24493f, rough: 0.27, metal: 0.1, own: true, fine: 0.0015, high: 'float high(vec3 p,vec2 q){return .00022*vn(p*900.)+.0002*fb(p*50.);}', paint: 'float w=smoothstep(.72,.8,fb(p*vec3(30.,30.,30.)));c=mix(c,vec3(.25,.24,.2),w*.5);r=mix(r,.5,w);' })
function typewriter(p, x, y, z, turn) {
  const g = node(p, x, y, z)
  g.rotation.y = turn
  // the shell, from a profile seen from the side: [z, y]
  const side = new T.Shape([[-0.15, 0.012], [-0.155, 0.1], [-0.13, 0.118], [-0.02, 0.118], [0.022, 0.1], [0.045, 0.062], [0.155, 0.034], [0.165, 0.02], [0.16, 0.012]].map((v) => new T.Vector2(...v)))
  const shell = new T.ExtrudeGeometry(side, { depth: 0.29, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 5 }).rotateY(-PI / 2).translate(0.145, 0, 0)
  form(g, shell, enamel)
  slab(g, dark, 0, 0.1185, -0.03, 0.2, 0.012, 0.09, 0.004)
  // (the well the types lie in)
  for (let i = 0; i < 42; i++) {
    const a = ((i / 41 - 0.5) * PI) / 1.25
    rod(g, chrome, 0.0012, [0.082 * sin(a), 0.1262, 0.0 + 0.012 * cos(a) - 0.005], [0.02 * sin(a), 0.1262, -0.052 + 0.01 * cos(a)])
    slab(g, chrome, 0.083 * sin(a), 0.1275, 0.0075 * cos(a), 0.003, 0.004, 0.006).rotation.y = a
  }
  for (const s of [-1, 1]) {
    drum(g, dark, s * 0.108, 0.13, -0.045, 0.026, 0.014)
    drum(g, dark, s * 0.108, 0.138, -0.045, 0.01, 0.006)
    for (const v of [-0.12, 0.12]) drum(g, dark, s * 0.12, 0.006, v, 0.012, 0.014)
  }
  // keys
  const rows = ['1234567890+', 'QWERTYUIOPÅ', 'ASDFGHJKLÖÄ', 'ZXCVBNM,.-']
  const cap = lathe
  rows.forEach((row, j) =>
    [...row].forEach((letter, i) => {
      const kx = -0.108 + i * 0.0205 + j * 0.0055, kz = 0.062 + j * 0.0225, ky = 0.0785 - j * 0.0072
      rod(g, dark, 0.0017, [kx, ky - 0.02, kz - 0.004], [kx, ky, kz])
      cap(g, chrome, kx, ky, kz, [[0, 0.0005], [0.0074, 0.0005], [0.0083, 0.002], [0.0082, 0.0042], [0.0073, 0.0046]], 28)
      const face = form(g, new T.CircleGeometry(0.0074, 28).rotateX(-PI / 2), new T.MeshStandardMaterial({ roughness: 0.14, envMapIntensity: 1.4, map: bitmap(64, 64, (c) => {
        c.fillStyle = '#e8dfc6'
        c.fillRect(0, 0, 64, 64)
        c.fillStyle = '#191919'
        c.font = '600 36px Inter'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText(letter, 32, 34)
      }) }), kx, ky + 0.0044, kz)
      face.castShadow = false
    }),
  )
  slab(g, dark, 0, 0.05, 0.153, 0.13, 0.007, 0.012, 0.003)
  const badge = form(g, new T.PlaneGeometry(0.075, 0.013), finish(0xffffff, 0.4, 0.3, { map: bitmap(512, 90, (c, w, h) => {
    c.fillStyle = '#23483e'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#e3c98a'
    c.font = 'italic 600 74px Inter'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('Tjusterby', w / 2, h / 2 + 4)
  }) }), 0, 0.0905, 0.0405)
  badge.rotation.x = -0.54 - 0.5
  // the carriage: platen, knobs, lever, rail
  const car = node(g, -0.052, 0.147, -0.085)
  drum(car, finish(0x0f1011, 0.62), 0, 0, 0, 0.0185, 0.3, 'x')
  for (const s of [-1, 1]) {
    drum(car, dark, s * 0.172, 0, 0, 0.017, 0.022, 'x')
    range(16, (i) => slab(car, dark, s * 0.172, 0.017 * cos((i * tau) / 16), 0.017 * sin((i * tau) / 16), 0.02, 0.003, 0.003))
    slab(car, enamel, s * 0.156, -0.008, 0, 0.007, 0.046, 0.07, 0.003)
  }
  slab(car, chrome, 0, -0.024, 0, 0.33, 0.008, 0.05, 0.002)
  tube(car, chrome, 0.0032, [-0.156, 0.012, 0.03], [-0.178, 0.022, 0.05], [-0.186, 0.03, 0.085], [-0.182, 0.034, 0.112])
  rod(car, chrome, 0.0022, [-0.13, 0.021, 0.013], [0.13, 0.021, 0.013])
  for (const s of [-0.075, 0.085]) drum(car, dark, s, 0.021, 0.013, 0.0056, 0.016, 'x')
  // the letter
  const text = TEXT
  const page = bitmap(1024, 1448, (c, w, h) => {
    c.fillStyle = '#ece2c8'
    c.fillRect(0, 0, w, h)
    const r = rng(8)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${120 + r() * 60},${95 + r() * 40},50,${0.03 + r() * 0.05})`
      c.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 2)
    }
    c.font = '500 40px "Courier New", "Liberation Mono", monospace'
    text.forEach((line, j) =>
      [...line].forEach((ch, i) => {
        c.fillStyle = `rgba(24,22,30,${0.68 + r() * 0.3})`
        c.fillText(ch, 104 + i * 24.2, 720 + j * 66 + (r() - 0.5) * 3.2)
      }),
    )
  })
  const sheet = surface(20, 60, (u, v) => {
    // up from behind the platen and leaning back a little; the last line sits over the roller
    const s = 0.215 * (1 - v)
    if (s < 0.03) {
      const a = s / 0.0195
      return [(u - 0.5) * 0.21, 0.0195 * sin(a - 0.35), 0.0195 * cos(a - 0.35)]
    }
    const k = s - 0.03
    return [(u - 0.5) * 0.21, 0.0195 * sin(1.19) + k * 0.985, 0.0195 * cos(1.19) - 0.32 * k + 0.9 * k * k + 0.004 * sin(u * 3 + 1)]
  })
  form(car, sheet, finish(0xffffff, 0.86, 0, { map: page, side: T.DoubleSide, emissive: 0xffe9c8, emissiveMap: page, emissiveIntensity: 0.16 }), 0.03, 0, 0)
  return g
}
function recorder(p, x, y, z, turn) {
  const g = node(p, x, y, z)
  g.rotation.y = turn
  const teak = wood(0x6b3d20, { along: 'x', across: 'y', own: true, rough: 0.4 }), plate = finish(0xb9b7ac, 0.35, 0.75)
  slab(g, teak, 0, 0.055, 0, 0.36, 0.11, 0.27, 0.01)
  slab(g, plate, 0, 0.112, -0.03, 0.33, 0.006, 0.185, 0.003)
  slab(g, finish(0xd8d2c0, 0.5), 0, 0.113, 0.093, 0.33, 0.012, 0.045, 0.004)
  const tape = finish(0x2a1712, 0.3), clear = new T.MeshPhysicalMaterial({ color: 0xe9efe9, roughness: 0.1, transparent: true, opacity: 0.32, side: T.DoubleSide, envMapIntensity: 1.6 })
  const reels = [[-0.085, 0.058], [0.085, 0.038]].map(([rx, full]) => {
    const r = node(g, rx, 0.121, -0.035)
    drum(r, tape, 0, 0.004, 0, full, 0.0062)
    drum(r, finish(0xe5e0d2, 0.4), 0, 0.0055, 0, 0.019, 0.011)
    // a flange with three windows in it
    const s = new T.Shape()
    s.absarc(0, 0, 0.072, 0, tau)
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3, hole = new T.Path()
      hole.absarc(0, 0, 0.06, a + 0.25, a + 1.75, false)
      hole.absarc(0, 0, 0.026, a + 1.55, a + 0.45, true)
      s.holes.push(hole)
    }
    for (const h of [0.0002, 0.0085]) form(r, new T.ExtrudeGeometry(s, { depth: 0.0012, bevelEnabled: false, curveSegments: 40 }).rotateX(-PI / 2), h > 0.001 ? clear : plate, 0, h, 0).castShadow = h < 0.001
    for (let i = 0; i < 3; i++) slab(r, dark, 0.009 * cos((i * tau) / 3), 0.0115, 0.009 * sin((i * tau) / 3), 0.008, 0.002, 0.003).rotation.y = (-i * tau) / 3
    return r
  })
  slab(g, plate, 0, 0.124, 0.05, 0.075, 0.02, 0.026, 0.004)
  for (const s of [-1, 1]) {
    drum(g, chrome, s * 0.055, 0.124, 0.052, 0.006, 0.02)
    rod(g, tape, 0.0012, [s * 0.14, 0.126, -0.01], [s * 0.058, 0.126, 0.055])
  }
  for (let i = 0; i < 5; i++) slab(g, i === 3 ? finish(0xa52a1c, 0.4) : finish(0xf0ead8, 0.4), -0.12 + i * 0.026, 0.124, 0.095, 0.021, 0.014, 0.03, 0.003).rotation.x = i === 3 ? 0.18 : 0
  const dial = form(g, new T.PlaneGeometry(0.05, 0.026).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: new T.Color(1.6, 0.95, 0.35), map: bitmap(256, 128, (c, w, h) => {
    c.fillStyle = '#e8c479'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#33241a'
    c.lineWidth = 5
    c.beginPath()
    c.arc(w / 2, h * 1.35, h, PI * 1.22, PI * 1.78)
    c.stroke()
  }) }), 0.1, 0.1196, 0.095)
  dial.castShadow = false
  const needle = node(g, 0.1, 0.1202, 0.113)
  slab(needle, dark, 0, 0, -0.012, 0.0008, 0.0008, 0.022)
  return (t) => {
    reels[0].rotation.y = -t * 1.05
    reels[1].rotation.y = -t * 1.6
    needle.rotation.y = 0.35 * sin(t * 3.1) * sin(t * 7.7) - 0.25
  }
}
function lamp(p, x, y, z) {
  lathe(p, brass, x, y, z, [[0, 0.002], [0.08, 0], [0.084, 0.008], [0.03, 0.022], [0.012, 0.045], [0.018, 0.09], [0.034, 0.13], [0.018, 0.17], [0.0075, 0.2], [0.0075, 0.32]])
  const shade = skin({ color: 0xf0c98c, rough: 0.9, own: true, side: T.DoubleSide, fine: 0.003, high: 'float high(vec3 p,vec2 q){return .0014*abs(sin(q.x*3.1416*48.));}', paint: 'float k=smoothstep(0.,.9,q.y)*smoothstep(1.25,.3,q.y);glow=vec3(1.,.62,.3)*(.4+.95*k)*(.8+.2*abs(sin(q.x*3.1416*48.)));' })
  const s = lathe(p, shade, x, y + 0.27, z, [[0.158, 0], [0.085, 0.17]], 96)
  s.castShadow = false
  for (const [r, h] of [[0.159, 0], [0.086, 0.17]]) hoop(p, finish(0x8a5a2a, 0.8), x, y + 0.27 + h, z, r, 0.0035, 'y')
  const down = spot(p, 0xffd09a, 5.2, [x, y + 0.42, z], [x, y, z], 0.95, { blur: 0.75, shadow: 2048 })
  const all = light(p, 0xffc68e, 0.85, x, y + 0.36, z)
  return { down, all }
}
function desk(p) {
  const y = 0.745, top = wood(0x7a4a28, { along: 'x', across: 'z', width: 0.235, rough: 0.36, sheen: 0.18, relief: 0.0004, gap: 0.0014 })
  slab(p, top, 0, y - 0.017, -1.74, 1.78, 0.034, 0.76, 0.008)
  const leg = wood(0x6b3f22, { along: 'y', across: 'x', rough: 0.45 })
  for (const s of [-1, 1]) for (const z of [-1.42, -2.05]) lathe(p, leg, s * 0.82, 0, z, [[0.016, 0], [0.024, 0.1], [0.03, 0.42], [0.022, 0.5], [0.034, 0.56], [0.034, 0.73]], 32)
  slab(p, leg, 0, 0.665, -1.4, 1.6, 0.12, 0.022)
  for (const s of [-1, 0, 1]) {
    slab(p, leg, s * 0.5, 0.665, -1.388, 0.46, 0.09, 0.014, 0.005)
    oval(p, brass, s * 0.5, 0.665, -1.372, 0.013)
  }
  typewriter(p, -0.06, y, -1.6, 0.06)
  const tape = recorder(p, -0.6, y, -1.72, 0.28)
  lamp(p, 0.66, y, -1.9)
  // coffee, on a saucer with a crumb of bun
  const china = finish(0xeee6d4, 0.18), cx = 0.31, cz = -1.52
  lathe(p, china, cx, y, cz, [[0, 0.003], [0.035, 0.001], [0.062, 0.01], [0.074, 0.017], [0.073, 0.0185], [0.05, 0.011], [0, 0.007]])
  lathe(p, china, cx, y + 0.008, cz, [[0, 0], [0.022, 0], [0.024, 0.006], [0.037, 0.03], [0.041, 0.062], [0.0395, 0.0625], [0.035, 0.03], [0.02, 0.009], [0, 0.008]])
  hoop(p, finish(0x2f5a86, 0.2), cx, y + 0.0665, cz, 0.0405, 0.0011, 'y')
  form(p, new T.CircleGeometry(0.038, 40).rotateX(-PI / 2), finish(0x1c0d06, 0.05), cx, y + 0.06, cz)
  hoop(p, china, cx + 0.05, y + 0.04, cz + 0.01, 0.016, 0.004)
  const fume = steam(p, cx, y + 0.06, cz, 0.13, 0.3, { gain: 0.34, color: 0xffe2bd, pace: 0.6 })
  glassOfWater(p, 0.47, y, -1.72)
  // letters in a bundle, spectacles, a pencil, books
  const rand = rng(5), paper = finish(0xe6dabd, 0.9)
  for (let i = 0; i < 9; i++) slab(p, i % 3 ? paper : finish(0xc9b48c, 0.9), -0.36 + 0.006 * rand(), y + 0.002 + i * 0.0026, -1.99 + 0.006 * rand(), 0.2, 0.0022, 0.12).rotation.y = 0.05 * rand() + 0.12
  for (const [w, d] of [[0.007, 0.123], [0.203, 0.007]]) slab(p, finish(0x9b2a24, 0.7), -0.357, y + 0.013, -1.987, w, 0.026, d).rotation.y = 0.15
  rod(p, finish(0xc9961e, 0.4), 0.0036, [0.14, y + 0.004, -1.4], [0.3, y + 0.004, -1.385])
  const wire = finish(0x2b2622, 0.3, 0.6)
  const eye = node(p, 0.13, y, -1.45)
  eye.rotation.y = 0.5
  for (const s of [-1, 1]) {
    const ring = hoop(eye, wire, s * 0.031, 0.021, 0, 0.0235, 0.0013)
    ring.scale.y = 0.84
    const pane = form(eye, new T.CircleGeometry(0.023, 32), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.02, envMapIntensity: 3, side: T.DoubleSide }), s * 0.031, 0.021, 0)
    pane.scale.y = 0.84
    pane.castShadow = false
    tube(eye, wire, 0.0011, [s * 0.055, 0.025, 0], [s * 0.056, 0.016, -0.06], [s * 0.05, 0.004, -0.12])
  }
  tube(eye, wire, 0.0013, [-0.008, 0.023, 0], [0, 0.028, 0.002], [0.008, 0.023, 0])
  // a pelargonium on the sill
  const px = -0.52, py = SILL + 0.003, pz = WALL + 0.06
  lathe(p, finish(0xa8512c, 0.85), px, py, pz, [[0, 0], [0.042, 0], [0.056, 0.085], [0.063, 0.086], [0.064, 0.106], [0.056, 0.106], [0.052, 0.095], [0, 0.093]])
  const round = surface(16, 6, (u, v) => {
    const a = u * tau * 0.94 + 0.18, r = v * (0.03 + 0.0035 * cos(a * 7)) * (1 - 0.1 * cos(a))
    return [r * sin(a), 0.012 * v * v + 0.004 * v * cos(a * 5), r * cos(a)]
  })
  instances(p, round, finish(0xffffff, 0.75, 0, { side: T.DoubleSide }), 74, (o) => {
    const a = rand() * tau, r = 0.1 * Math.sqrt(rand())
    o.position.set(px + r * sin(a), py + 0.12 + 0.19 * rand() * (1 - r * 4), pz + r * 0.8 * cos(a) + 0.02)
    o.rotation.set((rand() - 0.3) * 1.1, a, (rand() - 0.5) * 0.9)
    o.scale.setScalar(0.7 + 0.6 * rand())
    return new T.Color().setHSL(0.27 + 0.04 * rand(), 0.45, 0.12 + 0.12 * rand())
  })
  instances(p, new T.SphereGeometry(1, 10, 8), finish(0xffffff, 0.7), 60, (o, i) => {
    const h = i % 3, a = i * 2.4, r = 0.021 * Math.sqrt((i % 20) / 20)
    o.position.set(px + [-0.04, 0.05, 0.01][h] + r * sin(a), py + [0.34, 0.31, 0.38][h] + 0.012 * cos(r * 60), pz + 0.02 + r * cos(a))
    o.scale.set(0.007, 0.005, 0.007)
    return new T.Color(0.62 + 0.2 * rand(), 0.05, 0.045)
  })
  for (const [a, h] of [[-0.04, 0.34], [0.05, 0.31], [0.01, 0.38]]) rod(p, finish(0x4d6b2c, 0.8), 0.0022, [px, py + 0.1, pz], [px + a, py + h, pz + 0.02])
  return (t) => (tape(t), fume(t))
}

// ---- the rest of the room
function rocker(p, x, z, turn) {
  const pivot = node(p, x, 0, z)
  pivot.rotation.y = turn
  // (rolls on its runners: turning about the circle's middle, and the middle moves along)
  const roll = node(pivot, 0, 0.95, 0), g = node(roll, 0, -0.95, 0)
  const black = skin({ color: 0x1d1a18, rough: 0.3, own: true, fine: 0.002, high: 'float high(vec3 p,vec2 q){return .0003*fb(p*70.);}', paint: 'float w=smoothstep(.66,.76,fb(p*21.));c=mix(c,vec3(.2,.1,.045),w*.7);' })
  for (const s of [-1, 1]) {
    const run = range(13, (i) => {
      const a = -0.5 + i * 0.075
      return [s * 0.235, 0.95 - 0.935 * cos(a), 0.935 * sin(a)]
    })
    tube(g, black, 0.0165, ...run)
    for (const z0 of [0.17, -0.2]) lathe(g, black, s * 0.225, 0, z0, [[0.0125, 0.035], [0.019, 0.14], [0.013, 0.2], [0.018, 0.3], [0.014, 0.42]], 20)
    tube(g, black, 0.013, [s * 0.215, 0.43, -0.19], [s * 0.235, 0.75, -0.25], [s * 0.22, 1.12, -0.36])
    tube(g, black, 0.0155, [s * 0.235, 0.67, -0.24], [s * 0.255, 0.68, 0], [s * 0.255, 0.665, 0.2], [s * 0.25, 0.64, 0.245])
    lathe(g, black, s * 0.245, 0.42, 0.17, [[0.01, 0], [0.015, 0.1], [0.01, 0.24]], 18)
    lathe(g, black, s * 0.245, 0.42, 0, [[0.008, 0], [0.012, 0.1], [0.008, 0.25]], 18)
  }
  for (const z0 of [0.18, -0.18]) drum(g, black, 0, 0.2, z0, 0.0105, 0.44, 'x')
  form(g, surface(24, 24, (u, v) => {
    const a = (u - 0.5) * 2, b = (v - 0.5) * 2
    return [0.245 * a * (1 - 0.06 * b * b), 0.435 - 0.018 * (1 - a * a) * (1 - b * b) + 0.012 * b * b, 0.225 * b]
  }), black).material.side = T.DoubleSide
  for (let i = -4; i <= 4; i++) tube(g, black, 0.0062, [i * 0.044, 0.43, -0.2], [i * 0.047, 0.72, -0.245], [i * 0.045, 1.1, -0.355])
  form(g, surface(40, 8, (u, v) => {
    const a = (u - 0.5) * 2
    return [0.262 * a, 1.08 + 0.12 * v * (1 - 0.35 * a * a) + 0.02 * (1 - a * a), -0.35 - 0.035 * v + 0.02 * a * a]
  }), black)
  // a blanket somebody has pushed aside as they got up
  const plaid = cloth(0xffffff, { weave: 420, own: true, stripes: `vec2 k=fract(q*vec2(5.,6.));vec3 red=vec3(.36,.035,.03),green=vec3(.03,.09,.055);float sx=step(k.x,.42),sy=step(k.y,.42);
 c=mix(red,green,.5*sx+.5*sy);float l=step(abs(k.x-.7),.02)+step(abs(k.y-.7),.02);c=mix(c,vec3(.75,.62,.3),min(1.,l)*.75);c*=1.4;` })
  form(g, surface(70, 110, (u, v) => {
    const s = v * 1.5, crease = 0.012 * sin(u * 21 + s * 5) + 0.008 * sin(u * 37 - s * 9)
    const px = 0.03 + (u - 0.5) * 0.4 + 0.03 * sin(s * 4)
    if (s < 0.62) return [px, 1.06 - s * 0.98, -0.315 + 0.115 * (s / 0.62) + 0.022 + crease]
    if (s < 1.05) {
      const k = (s - 0.62) / 0.43
      return [px, 0.452 + 0.012 * (1 - k) + crease * 0.6 + 0.012, -0.2 + 0.43 * k]
    }
    const k = s - 1.05
    return [px + 0.05 * k * sin(u * 8), 0.462 - k * 0.78, 0.232 + 0.02 * sin(k * 9) + crease * 1.6]
  }), plaid)
  return (s) => {
    const a = 0.155 * Math.exp(-s * 0.1) * sin(s * 2.9 + 0.9)
    roll.rotation.x = a
    roll.position.z = 0.94 * a
  }
}
function shelf(p, x, z) {
  const board = wood(0x7d4d29, { along: 'z', across: 'x', rough: 0.5 }), rand = rng(31)
  const g = node(p, x, 0, z)
  for (const s of [-1, 1]) slab(g, board, 0, 1.0, s * 0.56, 0.26, 2.0, 0.026)
  for (let j = 0; j < 6; j++) slab(g, board, 0, 0.12 + j * 0.375, 0, 0.26, 0.024, 1.1)
  const books = []
  for (let j = 0; j < 5; j++)
    for (let at = -0.53; at < 0.5; ) {
      const w = 0.014 + 0.036 * rand() ** 1.6, h = 0.19 + 0.11 * rand(), gap = rand() < 0.07
      if (gap) {
        at += 0.06 + 0.1 * rand()
        continue
      }
      books.push([0.015 + 0.02 * rand(), 0.133 + j * 0.375, at + w / 2, w - 0.0015, h, 0.15 + 0.05 * rand(), rand() < 0.08 ? 0.12 : 0, rand()])
      at += w
    }
  const spine = skin({
    color: 0xffffff, rough: 0.6, own: true, fine: 0.001, high: 'float high(vec3 p,vec2 q){return .0004*vn(p*vec3(9.,90.,20.)*9.);}',
    paint: `float a=p.y;float band=step(abs(abs(a-.5)-.33),.012)+step(abs(abs(a-.5)-.29),.004);c=mix(c,vec3(.62,.44,.17),min(1.,band)*step(.35,sI));
 float words=step(abs(a-.55),.13)*step(.45,vn(vec2(a*120.+sI*40.,floor(p.z*5.)+sI*9.)))*step(abs(p.z),.2);c=mix(c,vec3(.68,.55,.3),words*.7);`,
  })
  instances(g, new T.BoxGeometry().translate(0, 0.5, 0), spine, books.length, (o, i) => {
    const [bx, y, at, w, h, d, lean, r] = books[i]
    o.position.set(bx, y, at)
    o.scale.set(d, h, w)
    o.rotation.x = lean
    return new T.Color().setHSL([0.01, 0.33, 0.6, 0.09, 0.98, 0.11][Math.floor(r * 6)], 0.25 + 0.35 * rand(), 0.05 + 0.13 * rand())
  })
}
function frame(p, name, x, y, w, h, turn = 0) {
  const g = node(p, x, y, WALL + 0.085)
  g.rotation.z = turn
  const t = pictures[name], m = wood(0x5a3318, { along: 'x', across: 'y', own: true, rough: 0.35 })
  form(g, new T.PlaneGeometry(w, h), finish(0xffffff, 0.45, 0, { map: t }))
  for (const s of [-1, 1]) {
    slab(g, m, 0, s * (h / 2 + 0.014), 0.006, w + 0.06, 0.03, 0.026, 0.005)
    slab(g, m, s * (w / 2 + 0.014), 0, 0.006, 0.03, h + 0.06, 0.026, 0.005)
  }
}

export function stugan() {
  const set = stage(0x1a1410, 0)
  const { scene, world: p } = set
  Object.assign(set, { middle: V(0.2, 1.4, 0.2), ambient: 0.95, exposure: 1.4, bloom: 0.14, corners: 1, bounces: 2, live: true })
  dome(scene, { zenith: 0x0a1430, horizon: 0x3d3b52, low: 0x9a5a3a, band: 0.26 })
  walls(p)
  window(p)
  // (behind the camera, so that the room is closed and lights itself)
  slab(p, finish(0x8a5a30, 0.8), 0.5, 1.5, 4.4, 7, 3, 0.1)
  slab(p, finish(0x8a5a30, 0.8), 3.45, 1.5, 1, 0.1, 3, 7)
  const sea = strait(p), table = desk(p)
  shelf(p, WEST + 0.2, -1.35)
  frame(p, 'perch', -1.52, 1.86, 0.44, 0.32, 0.01)
  frame(p, 'winter', -1.56, 1.42, 0.34, 0.25, -0.012)
  frame(p, 'buoy', 1.5, 1.82, 0.4, 0.3, -0.008)
  frame(p, 'tractor', 1.93, 1.5, 0.3, 0.22, 0.014)
  const rock = rocker(p, -0.98, -0.66, 0.8)
  // a rag rug
  const rug = cloth(0xffffff, { weave: 150, stripes: `float k=q.y*3.4;float b=floor(k*9.);float h=h11(b+2.);c=h<.2?vec3(.42,.05,.04):h<.4?vec3(.62,.52,.36):h<.55?vec3(.06,.1,.2):h<.75?vec3(.5,.34,.12):h<.9?vec3(.07,.16,.12):vec3(.65,.6,.5);c*=.65+.6*vn(vec2(q.x*55.,k*60.));` })
  form(p, surface(20, 160, (u, v) => [(u - 0.5) * 0.95 + 0.006 * sin(v * 60), 0.009 + 0.004 * sin(v * 300) + 0.004 * sin(v * 9 + u * 4), (v - 0.5) * 3.4]), rug, -0.35, 0, 0.7).rotation.y = 0.22
  // an open box on the floor, things wrapped in newspaper: what the visit is for
  const card = skin({ color: 0x9a7448, rough: 0.95, own: true, fine: 0.004, high: 'float high(vec3 p,vec2 q){return .0004*sin(p.x*900.)+.001*fb(p*14.);}', paint: 'c*=.8+.3*fb(p*9.);' })
  const box = node(p, 0.98, 0, -0.85)
  box.rotation.y = -0.35
  for (const [x, z, w, d] of [[0, 0.17, 0.5, 0.006], [0, -0.17, 0.5, 0.006], [0.25, 0, 0.006, 0.34], [-0.25, 0, 0.006, 0.34]]) slab(box, card, x, 0.15, z, w, 0.3, d)
  for (const [z, a] of [[0.17, 0.9], [-0.17, -0.7]]) {
    const flap = node(box, 0, 0.3, z)
    flap.rotation.x = a
    slab(flap, card, 0, 0, z > 0 ? 0.08 : -0.08, 0.49, 0.005, 0.16)
  }
  const news = finish(0xc9c2ae, 0.95), r = rng(6)
  for (let i = 0; i < 9; i++) {
    const g = new T.IcosahedronGeometry(0.07 + 0.03 * r(), 3), a = g.attributes.position
    for (let n = 0; n < a.count; n++) {
      const v = V(a.getX(n), a.getY(n), a.getZ(n)), k = 1 + 0.16 * sin(v.x * 70 + i) * sin(v.y * 60) + 0.1 * sin(v.z * 90 + v.x * 40)
      a.setXYZ(n, v.x * k, v.y * k, v.z * k)
    }
    g.computeVertexNormals()
    form(box, g, news, -0.16 + (i % 3) * 0.16, 0.2 + 0.08 * r(), -0.09 + 0.09 * (i % 3) * r())
  }

  // light: what is left of the day, the fire to the left behind us, and the flares through the panes
  const day = spot(p, 0x86a4e8, 150, [1.1, 3.3, -6.2], [-0.3, 0.2, 0.2], 0.42, { blur: 0.8, shadow: 2048 })
  const fire = spot(p, 0xff9c5c, 15, [-2.0, 0.55, 3.6], [-0.3, 0.9, -1.6], 0.95, { blur: 0.9, shadow: 2048 })
  const glow = [[-2.3, 2.6], [1.7, 2.4]].map(([x, y]) => spot(p, 0xff8038, 0, [x, y, -8], [-x * 0.32, 0.6, 0.4], 0.3, { blur: 0.7, shadow: 2048 }))
  light(p, 0xffe0bc, 0.32, 0.5, 1.5, -0.75)
  light(p, 0xffc794, 1.3, -1.6, 2.2, 2.6)

  const eye = rail([0.21, 1.045, -1.2], [0.26, 1.07, -1.08], [0.52, 1.2, -0.5], [0.92, 1.36, 0.8], [1.08, 1.4, 1.95])
  const aim = rail([-0.07, 0.945, -1.68], [-0.06, 0.95, -1.68], [-0.1, 1.0, -1.72], [-0.3, 1.04, -1.8], [-0.38, 1.0, -1.8])
  set.pose = (cam, u, s) => {
    const ks = flares(s, CHANGE)
    sea(s, ks)
    table(s)
    rock(s)
    glow.forEach((l, i) => (l.intensity = 70 * ks[i]))
    fire.intensity = 15 * (1 + 0.14 * sin(s * 9) * sin(s * 3.1) + 0.08 * sin(s * 17 + 1))
    day.intensity = 150
    const k = mix(u, E(u), 0.75), at = aim(k), from = eye(k)
    look(cam, from, at, mix(33, 46, E(u, 0.2, 0.9)), { sharp: mix(0.56, 3.3, E(u, 0.2, 0.7)), aperture: mix(0.007, 0.0012, E(u, 0.15, 0.65)) })
    hand(cam, s, 0.7)
  }
  return set
}
