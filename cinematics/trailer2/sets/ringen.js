// Välkommen till familjen: the old corner of the refinery at night. Fourteen places in a ring in front of Pumphus 3: helmets
// with names on them, candles between, and on a plinth in the middle one helmet that has no name yet. The two flares over
// the trees take turns. In the dark between them the night shift comes out of the wood.
import { T, V, PI, tau, sin, cos, rng, range, slab, drum, rod, tube, oval, instances, surface, bitmap, light, mist, finish, E, mix } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { noise2 } from '../../intro/lib/rand.js'
import { stage, look, rail, hand, sun, spot, glassOfWater, lathe, node, form, put } from '../art/stage.js'
import { skin, rusty } from '../art/skin.js'
import { flame, halo, steam, plant, dome } from '../art/fire.js'
import { flares } from '../film.js'

export const CHANGE = 5.6
const lie = (x, z) => {
  const r = Math.hypot(x, z), k = Math.min(1, Math.max(0, (r - 2) / 5))
  return k * (0.22 * noise2(x * 0.35, z * 0.35, 3) + 0.09 * noise2(x * 1.3, z * 1.3, 5)) + 0.02 * noise2(x * 3, z * 3, 8) - 0.01
}

export const shell = (color, worn) =>
  skin({
    color, rough: 0.28, own: true, fine: 0.0012, side: T.DoubleSide,
    high: 'float high(vec3 p,vec2 q){return .00025*fb(p*60.)-.0005*smoothstep(.985,1.,vn(vec3(p.x*400.,p.y*30.,p.z*60.)));}',
    paint: `float dirt=smoothstep(.42,.7,fb(p*24.)+${worn.toFixed(2)}*(.12-p.y)*3.);c=mix(c,vec3(.09,.07,.045),dirt*${worn.toFixed(2)});
 float scratch=smoothstep(.78,.86,vn(vec3(p.x*260.,p.y*14.,p.z*90.)))*smoothstep(.5,.7,fb(p*13.));c*=1.-.3*scratch*${worn.toFixed(2)};
 float moss=smoothstep(.56,.72,fb(p*17.+4.))*smoothstep(.07,.0,p.y)*${worn.toFixed(2)};c=mix(c,vec3(.05,.085,.02),moss);r=mix(r,.85,max(dirt*.7,moss));`,
  })
// A site helmet, .29 long: a ribbed crown, a peak in front (+z), the harness inside.
export const crown = surface(96, 56, (u, v) => {
  const a = u * tau, s = sin(a), c = cos(a)
  const up = Math.min(1, v / 0.86), w = (up * PI) / 2
  let r = sin(w) ** 0.84, y = 0.142 * cos(w) ** 0.92
  // three ribs from front to back
  const side = r * s
  const rib = Math.max(0, ...[-0.36, 0, 0.36].map((o) => 1 - Math.abs(side - o) / 0.1)) * E(0.97 - r, 0, 0.2)
  y += 0.0055 * E(rib, 0, 0.7)
  if (v > 0.86) {
    const k = (v - 0.86) / 0.14, peak = Math.max(0, c) ** 3
    r = 1 + k * (0.09 + 0.36 * peak)
    y = -0.004 - k * (0.011 + 0.022 * peak)
  }
  return [0.112 * r * s, y, 0.138 * r * c]
})
const strap = finish(0x1c1d1f, 0.8)
function helmet(p, x, z, turn, color, worn, name, y = 0) {
  const g = node(p, x, y + 0.034, z)
  g.rotation.set(0.04 * sin(x * 9), turn, 0.05 * cos(z * 7))
  form(g, crown, shell(color, worn))
  lathe(g, strap, 0, 0.012, 0, [[0.092, 0], [0.095, 0.03], [0.09, 0.032]]).scale.z = 1.2
  // the name on a strip of tape over the peak
  const tape = bitmap(512, 96, (c, w, h) => {
    c.fillStyle = name ? '#d9d2bd' : '#e6d9a8'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#20242a'
    c.font = '600 66px Inter'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(name, w / 2, h / 2 + 4)
  })
  const label = form(g, surface(16, 2, (u, v) => {
    const a = (u - 0.5) * 0.74
    const k = 0.995 + 0.02 * v
    return [0.112 * k * sin(a), 0.044 - 0.022 * v, 0.138 * k * cos(a)]
  }), finish(0xffffff, 0.5, 0, { map: tape, side: T.DoubleSide }))
  label.castShadow = false
  return g
}

const wax = skin({
  color: 0xe8dcbb, rough: 0.42, own: true, fine: 0.002,
  high: 'float high(vec3 p,vec2 q){return .0016*vn(vec3(atan(p.x,p.z)*4.,p.y*9.,1.))+.0006*fb(p*70.);}',
  paint: 'glow=vec3(1.,.36,.08)*.55*exp(-max(0.,.0-p.y)*24.);',
})
function candle(p, x, y, z, h, seed) {
  const g = node(p, x, y + h, z)
  lathe(g, wax, 0, 0, 0, [[0, -0.007], [0.021, -0.006], [0.027, 0.002], [0.0305, 0], [0.032, -0.012], [0.0325, -h * 0.6], [0.037, -h + 0.006], [0.052, -h]], 40)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.7 + seed, l = 0.02 + 0.05 * ((i * 0.37 + seed * 0.31) % 1)
    tube(g, wax, 0.0042, [0.03 * sin(a), 0, 0.03 * cos(a)], [0.0335 * sin(a), -l * 0.5, 0.0335 * cos(a)], [0.0345 * sin(a), -l, 0.0345 * cos(a)])
  }
  rod(g, finish(0x15110e, 0.9), 0.0014, [0, -0.006, 0], [0.002, 0.014, 0])
  const burn = flame(g, 0, 0.004, 0, 0.034, 0.062, { gain: 5, seed })
  const air = halo(g, 0xff9a45, 0, 0.03, 0, 0.16, 0.16)
  const lamp = light(g, 0xff9445, 0.3, 0, 0.055, 0)
  lamp.distance = 4
  return (t) => {
    const k = 1 + 0.1 * sin(t * 9 + seed * 5) * sin(t * 3.7 + seed) + 0.05 * sin(t * 23 + seed)
    burn(t, k)
    lamp.intensity = 0.5 * k
    air.value = 0.16 * k
  }
}

// ---- the pump house: every brick of it, as high as the frost has left the walls
function pumpHouse(p) {
  const rand = rng(17)
  const bricks = []
  const wall = (ax, az, bx, bz, holes, top) => {
    const l = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax)
    for (let j = 0; j < 56; j++) {
      const y = j * 0.077
      for (let i = 0; i < l / 0.262; i++) {
        const s = (i + 0.5 * (j % 2) + 0.5) * 0.262
        if (s > l || y > top(s) + 0.18 * noise2(s * 4, j * 0.4, 2)) continue
        if (holes.some(([c, w, lo, hi]) => Math.abs(s - c) < w / 2 && y > lo && y < hi)) continue
        if (rand() < 0.012) continue
        bricks.push([ax + cos(a) * s, y + 0.035, az + sin(a) * s, -a, (rand() - 0.5) * 0.012, rand()])
      }
    }
  }
  const ruin = (o, lo, hi) => (s) => mix(lo, hi, 0.5 + 0.5 * noise2(s * 0.42, o, 4)) + 0.3 * noise2(s * 1.7, o, 6)
  const [x0, x1, z0, z1] = [-7.2, 6.6, -8, -15.5]
  wall(x0, z0, x1, z0, [[5.1, 1.5, -1, 2.35], [9.3, 1.7, 1, 2.45], [12, 1.2, 1, 2.45]], ruin(1, 2.5, 4.4))
  wall(x0, z1, x1, z1, [[3, 1.6, 1, 2.5], [7.5, 1.6, 1, 2.5]], ruin(7, 1.6, 3.8))
  wall(x0, z0, x0, z1, [], ruin(9, 1.8, 3.6))
  wall(x1, z0, x1, z1, [[4, 1.5, -1, 2.4]], ruin(12, 1.4, 3.4))
  const clay = skin({
    color: 0xffffff, rough: 0.92, own: true, fine: 0.004,
    high: 'float high(vec3 p,vec2 q){vec3 s=p*vec3(.25,.066,.13)+sI*31.;return .004*fb(s*55.)+.0015*vn(s*300.);}',
    paint: 'vec3 s=p*vec3(.25,.066,.13)+sI*31.;c*=mix(vec3(.17,.05,.032),vec3(.33,.13,.075),sI)*(.55+.9*fb(s*34.));c=mix(c,vec3(.035,.05,.018),smoothstep(.5,.68,fb(s*6.))*.6);',
  })
  instances(p, new T.BoxGeometry(1, 1, 1, 1, 1, 1), clay, bricks.length, (o, i) => {
    const [x, y, z, a, off, s] = bricks[i]
    o.position.set(x + off * sin(a), y, z + off)
    o.rotation.y = a + (s - 0.5) * 0.02
    o.scale.set(0.25, 0.066, 0.125)
  })
  const mortar = skin({ color: 0x4a4640, rough: 0.98, high: 'float high(vec3 p,vec2 q){return .004*fb(p*40.);}', paint: 'c*=.5+.8*fb(p*9.);' })
  // (the mortar: a core as high as the wall, stepping with it)
  const core = (ax, az, bx, bz, holes, top) => {
    const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 0.262)
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) * l) / n, k = s / l, h = Math.max(0.2, top(s) - 0.2)
      const hole = holes.find(([c, w]) => Math.abs(s - c) < w / 2 + 0.02)
      for (const [lo, hi] of hole ? [[0, hole[2]], [hole[3], h]] : [[0, h]])
        if (hi > lo) slab(p, mortar, mix(ax, bx, k), (lo + hi) / 2, mix(az, bz, k), ax === bx ? 0.105 : l / n, hi - lo, ax === bx ? l / n : 0.105)
    }
  }
  core(x0, z0, x1, z0, [[5.1, 1.5, -1, 2.35], [9.3, 1.7, 1, 2.45], [12, 1.2, 1, 2.45]], ruin(1, 2.5, 4.4))
  // lintels, the sign, a lamp over the door
  const concrete = skin({ color: 0x6d6a62, rough: 0.95, high: 'float high(vec3 p,vec2 q){return .004*fb(p*22.)+.001*vn(p*180.);}', paint: 'c*=.45+.9*fb(p*7.);c=mix(c,vec3(.05,.06,.025),smoothstep(.5,.75,fb(p*3.+2.))*.7);' })
  for (const [s, w, y] of [[5.1, 1.9, 2.46], [9.3, 2.1, 2.56], [12, 1.6, 2.56]]) slab(p, concrete, x0 + s, y, z0 + 0.01, w, 0.2, 0.17)
  const plate = bitmap(1024, 224, (g, w, h) => {
    g.fillStyle = '#57564a'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#c9bfa0'
    g.lineWidth = 8
    g.strokeRect(16, 16, w - 32, h - 32)
    g.fillStyle = '#d3c9a9'
    g.font = '600 132px Rubik'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('PUMPHUS 3', w / 2, h / 2 + 8)
    const r = rng(4)
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(${60 + r() * 50},${25 + r() * 18},12,${0.2 + r() * 0.5})`
      const x = r() * w, y = r() < 0.5 ? r() ** 2 * 60 : h - r() ** 2 * 60
      g.beginPath()
      g.ellipse(x, y, 3 + r() * 12, 4 + r() * 26, 0, 0, tau)
      g.fill()
    }
  })
  const sign = slab(p, finish(0xffffff, 0.55, 0.2, { map: plate }), x0 + 5.1, 2.86, z0 + 0.12, 1.9, 0.42, 0.03)
  sign.rotation.z = -0.035
  spot(p, 0xffd9a0, 9, [x0 + 5.1, 3.55, z0 + 0.8], [x0 + 5.1, 2.3, z0], 1.1, { blur: 1, reach: 5 })
  // the pump: a volute, its motor with fins, a coupling, and the pipe it still pushes something through
  const iron = rusty(0x31463e, 0.62), bare = rusty(0x3a3a38, 0.9)
  const pump = node(p, x0 + 5.0, 0, z0 - 2.6)
  slab(pump, concrete, 0.2, 0.2, 0, 2.6, 0.5, 1.2, 0.03)
  const machine = node(pump, 0, 0.95, 0)
  form(machine, new T.TorusGeometry(0.36, 0.2, 28, 72), iron, -0.55, 0, 0).rotation.y = 0.25
  drum(machine, iron, -0.55, 0, 0, 0.42, 0.26, 'z')
  drum(machine, bare, -0.55, 0, 0.18, 0.2, 0.18, 'z')
  range(8, (i) => drum(machine, bare, -0.55 + 0.29 * cos((i * tau) / 8), 0.29 * sin((i * tau) / 8), 0.145, 0.026, 0.05, 'z'))
  drum(machine, iron, 0.75, 0, 0, 0.32, 0.95, 'x')
  range(26, (i) => {
    const a = (i * tau) / 26, f = slab(machine, iron, 0.75, 0.345 * cos(a), 0.345 * sin(a), 0.86, 0.07, 0.012)
    f.rotation.x = a
  })
  drum(machine, bare, 0.12, 0, 0, 0.08, 0.5, 'x')
  tube(p, bare, 0.17, [x0 + 4.1, 1.2, z0 - 2.6], [x0 + 4.1, 2.9, z0 - 2.6], [x0 + 3.9, 3.35, z0 - 2.6], [x0 + 2.4, 3.4, z0 - 2.6], [x0 - 1.5, 3.4, z0 - 2.6])
  const inside = light(p, 0xff4a18, 26, x0 + 5.5, 1.9, z0 - 3.9)
  const leak = range(3, (i) => steam(p, x0 + 4.7 + i * 0.5, 0.9, z0 - 2 - i * 0.6, 2.2, 3.4, { gain: 0.32, color: 0xff7a3a, seed: i * 5, pace: 1.6 }))
  return (t) => {
    machine.position.set(0.004 * sin(t * 71), 0.95 + 0.005 * sin(t * 83), 0)
    inside.intensity = 24 + 5 * sin(t * tau * 1.1) ** 8 + 2 * sin(t * 31)
    for (const f of leak) f(t)
  }
}

// ---- the wood and what grows on its floor
function frond() {
  const at = [], n = []
  const tri = (...v) => v.forEach((q) => (at.push(...q), n.push(0, 0.92, 0.38)))
  const spine = (k) => [0, 0.62 * sin(k * 1.9) * 0.62, k * 0.62]
  for (let i = 1; i < 19; i++) {
    const k = i / 19, [, y, z] = spine(k), l = 0.2 * sin(PI * (0.12 + 0.86 * k)) * (1 - 0.25 * k)
    for (const s of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const a = j / 5, b = (j + 0.86) / 5, w = 0.021 * (1 - a * 0.8), dz = 0.05
        tri([s * l * a, y - 0.03 * a * a, z + dz * a - w], [s * l * b, y - 0.03 * b * b, z + dz * b], [s * l * a, y - 0.03 * a * a, z + dz * a + w])
      }
  }
  for (let i = 0; i < 12; i++) {
    const [, y0, z0] = spine(i / 12), [, y1, z1] = spine((i + 1) / 12)
    tri([-0.004, y0, z0], [0.004, y0, z0], [0, y1, z1])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((at.length / 3) * 2), 2))
  return g
}
function wood(p) {
  const rand = rng(23)
  const floor = new T.PlaneGeometry(64, 64, 320, 320).rotateX(-PI / 2)
  const pos = floor.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, lie(pos.getX(i), pos.getZ(i)))
  floor.computeVertexNormals()
  form(p, floor, skin({
    color: 0xffffff, rough: 0.97, fine: 0.006,
    high: 'float high(vec3 p,vec2 q){float m=smoothstep(.4,.6,fb(p.xz*1.1));return m*.02*fb(p.xz*26.)+.012*fb(p.xz*9.)+.004*vn(p.xz*140.);}',
    paint: `float m=smoothstep(.4,.62,fb(p.xz*1.1)),n=fb(p.xz*38.);vec3 earth=mix(vec3(.03,.02,.012),vec3(.085,.055,.03),n),moss=mix(vec3(.022,.042,.008),vec3(.09,.135,.022),n);
 c=mix(earth,moss,m);vec2 k=cells(p.xz*34.);c=mix(c,mix(vec3(.24,.13,.03),vec3(.13,.05,.02),k.y),step(.8,k.y)*step(k.x,.3)*(1.-m*.6));r=mix(.8,1.,m);`,
  }))
  const near = (r0, r1) => {
    const a = rand() * tau, r = r0 + (r1 - r0) * rand() ** 0.8
    return [r * sin(a), r * cos(a)]
  }
  const blade = new T.PlaneGeometry(1, 1, 1, 5).translate(0, 0.5, 0)
  const b = blade.attributes.position
  for (let i = 0; i < b.count; i++) {
    const y = b.getY(i)
    b.setXYZ(i, b.getX(i) * (1 - y ** 2 * 0.96), y * (1 - 0.18 * y), 0.55 * y * y)
  }
  blade.computeVertexNormals()
  instances(p, blade, finish(0xffffff, 0.75, 0, { side: T.DoubleSide }), 46000, (o) => {
    let [x, z] = near(1.75, 9)
    const clump = noise2(x * 1.4, z * 1.4, 6)
    if (clump < -0.1 || z < -7.6) o.scale.setScalar(0)
    else o.scale.set(0.004 + 0.004 * rand(), (0.06 + 0.2 * rand()) * (0.6 + clump), 0.17 * rand())
    o.position.set(x, lie(x, z) - 0.006, z)
    o.rotation.y = rand() * tau
    return new T.Color(0.07 + 0.1 * rand(), 0.1 + 0.08 * rand(), 0.025)
  })
  const plants = range(74, () => {
    const [x, z] = near(2.5, 11)
    return [x, z, 0.7 + 0.8 * rand(), rand()]
  }).filter(([x, z]) => !(z > 1.5 && Math.abs(x - 1.2) < 1.3) && !(z < -7.4))
  instances(p, frond(), finish(0xffffff, 0.7, 0, { side: T.DoubleSide }), plants.length * 8, (o, i) => {
    const [x, z, s, f] = plants[i >> 3]
    o.position.set(x, lie(x, z), z)
    o.rotation.set(-0.35 * rand(), ((i % 8) / 8) * tau + f * 5 + 0.3 * rand(), 0, 'YXZ')
    o.scale.setScalar(s * (0.75 + 0.4 * rand()))
    return new T.Color().setHSL(0.1 + 0.13 * f, 0.6, 0.075 + 0.05 * rand())
  })
  // yellow birch leaves
  const leafShape = new T.CircleGeometry(1, 7).scale(0.7, 1, 1).rotateX(-PI / 2)
  instances(p, leafShape, finish(0xffffff, 0.6, 0, { side: T.DoubleSide }), 1500, (o) => {
    const [x, z] = near(0.2, 7)
    o.position.set(x, lie(x, z) + 0.008 + 0.01 * rand(), z)
    o.rotation.set((rand() - 0.5) * 0.9, rand() * tau, (rand() - 0.5) * 0.9)
    o.scale.setScalar(0.014 + 0.013 * rand())
    return new T.Color().setHSL(0.085 + 0.05 * rand(), 0.75, 0.16 + 0.14 * rand())
  })
  // pine stems near by, spruces behind them
  const bark = skin({
    color: 0xffffff, rough: 0.96, own: true, fine: 0.012,
    high: 'float high(vec3 p,vec2 q){vec2 u=vec2(q.x*9.,p.y*1.7);u.x+=.3*fb(u*2.);vec2 k=cells(u);return .03*smoothstep(.0,.55,k.x)*-1.+.006*fb(vec2(q.x*60.,p.y*18.));}',
    paint: 'vec2 u=vec2(q.x*9.,p.y*1.7);u.x+=.3*fb(u*2.);vec2 k=cells(u);c=mix(vec3(.16,.09,.06),vec3(.035,.024,.02),smoothstep(.2,.6,k.x))*(.6+.8*k.y)*(.6+.8*fb(vec2(q.x*40.,p.y*30.)));',
  })
  const stems = [[-4.6, -4.2, 0.2], [-6.2, -1.2, 0.24], [4.9, -4.9, 0.19], [6.6, -2.2, 0.25], [-8.6, -5.4, 0.2], [8.9, -6.2, 0.22], [-3.3, 3.3, 0.21], [-9.6, 1, 0.24], [9.4, 1.4, 0.2], [-11, -9, 0.23], [11, -10.5, 0.21], [7.6, -9.2, 0.18]]
  for (const [x, z, r] of stems) {
    const stem = form(p, new T.CylinderGeometry(r * 0.55, r, 15, 48, 40, true), bark, x, 7.3, z)
    stem.rotation.z = 0.03 * sin(x)
    const a = stem.geometry.attributes.position
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i), th = Math.atan2(a.getZ(i), a.getX(i)), k = 1 + 0.5 * Math.exp(-(y + 7.5) * 1.6) * (1 + 0.4 * sin(th * 5 + x)) + 0.05 * noise2(th * 2, y * 0.7, 3)
      a.setX(i, a.getX(i) * k + 0.05 * sin(y * 0.5 + x))
      a.setZ(i, a.getZ(i) * k)
    }
    stem.geometry.computeVertexNormals()
  }
  for (const k of [1, 4, 8])
    instances(p, spruceGeometry(k), conifer, 60, (o, i) => {
      const s = i % 2 ? 1 : -1, x = s * (8 + 34 * rand() ** 1.3), z = -5 - rand() * 34 - (Math.abs(x) < 13 ? 11 : 0)
      o.position.set(x, -0.3, z)
      o.scale.setScalar(6 + 8 * rand())
      o.rotation.y = rand() * tau
      return new T.Color().setScalar(0.5 + 0.5 * rand())
    })
}

// ---- the night shift: overalls, a reflecting band, a white helmet, a small light in both hands
export const overall = skin({ color: 0x1b3a78, rough: 0.92, own: true, fine: 0.01, high: 'float high(vec3 p,vec2 q){return .012*fb(vec3(p.x*7.,p.y*4.5,p.z*7.));}', paint: 'c*=.6+.7*fb(p*5.);' })
const band = finish(0xd9d6a0, 0.35, 0.1), face = finish(0xa98068, 0.75), white = finish(0xe9e7de, 0.3), boot = finish(0x121212, 0.6)
function worker(p, x, z, tall) {
  const g = node(p, x, lie(x, z), z)
  g.rotation.y = Math.atan2(1.2 - x, 6 - z)
  g.scale.setScalar(tall)
  const trunk = lathe(g, overall, 0, 0, 0, [[0.14, 0.84], [0.185, 0.9], [0.172, 1.05], [0.19, 1.3], [0.185, 1.42], [0.12, 1.49], [0.065, 1.54]], 40)
  trunk.scale.z = 0.68
  lathe(g, band, 0, 0, 0, [[0.2, 1.1], [0.203, 1.15]], 40).scale.z = 0.7
  for (const s of [-1, 1]) {
    tube(g, overall, 0.083, [s * 0.09, 0.92, 0], [s * 0.1, 0.5, 0.015], [s * 0.105, 0.08, 0])
    slab(g, boot, s * 0.108, 0.05, 0.04, 0.1, 0.1, 0.28, 0.04)
    tube(g, overall, 0.047, [s * 0.185, 1.43, 0], [s * 0.226, 1.2, -0.01], [s * 0.19, 1.06, 0.1], [s * 0.05, 1.12, 0.27])
    oval(g, face, s * 0.035, 1.13, 0.29, 0.036, 0.045, 0.04)
  }
  drum(g, face, 0, 1.55, 0, 0.055, 0.12)
  oval(g, face, 0, 1.68, 0.01, 0.078, 0.11, 0.092)
  oval(g, face, 0, 1.665, 0.1, 0.014, 0.024, 0.018)
  const hat = form(g, crown, white, 0, 1.725, 0.005)
  hat.scale.setScalar(0.93)
  drum(g, finish(0xe8dcbb, 0.5, 0, { emissive: 0xff7a22, emissiveIntensity: 0.4 }), 0, 1.2, 0.29, 0.013, 0.1)
  const burn = flame(g, 0, 1.25, 0.29, 0.034, 0.066, { gain: 6, seed: x })
  const air = halo(g, 0xff9a45, 0, 1.28, 0.29, 0.22, 0.2)
  return { g, burn, air }
}

export function ringen() {
  const set = stage(0x0a0e13, 0.0062)
  const { scene, world: p } = set
  Object.assign(set, { middle: V(0.6, 1.4, 3), ambient: 0.75, exposure: 1.25, bloom: 0.2, corners: 1 })
  dome(scene, { zenith: 0x02040a, horizon: 0x141a24, low: 0x2a1a12, stars: 0.7 })
  put(p, new T.HemisphereLight(0x3a4c70, 0x14100a, 0.9))
  const moonlight = sun(p, 0x8fa8d8, 0.7, [-9, 13, 12], [0, 0, 0], 13, { size: 2048 })
  moonlight.shadow.radius = 5
  wood(p)
  const run = pumpHouse(p)
  const works = node(p, 4, -2, -150)
  const refinery = plant(works, { at: [-41, 26], tall: 29, width: 200, glow: 1.3 })
  // the light each flare throws over the clearing, from where it burns
  const fires = refinery.flares.map((v) => {
    const from = V(v.x + 4, v.y + 4, v.z - 150).setLength(46)
    // (raised: the real ones stand so low behind the trees that the whole ring would lie in one shadow)
    from.y += 15
    return sun(p, 0xff7b32, 0, from.toArray(), [0, 0, -1], 11, { size: 4096, soft: 4 })
  })

  // the ring
  const names = ['BITTE', 'RAUNO', 'KAJ', 'MARIT', 'STIG', 'AILA', 'ROLF']
  const lights = []
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * tau + 0.13, x = 1.35 * cos(a), z = 1.35 * sin(a), y = lie(x, z)
    if (k % 2) helmet(p, x, z, PI / 2 - a + 0.3 * sin(k * 5), k % 4 === 1 ? 0xe4e1d6 : [0x9fb4c4, 0xe0b52a, 0x2f62a8][k % 3], 0.4 + 0.3 * sin(k) ** 2, names[k >> 1], y - 0.008)
    else lights.push(candle(p, x, y - 0.004, z, 0.09 + 0.07 * sin(k * 2.3) ** 2, k + 1))
  }
  const block = skin({
    color: 0x8a867c, rough: 0.93, fine: 0.004,
    high: 'float high(vec3 p,vec2 q){vec2 k=cells((p.xz+p.xy)*31.);return .0035*fb(p*28.)-.004*smoothstep(.2,.0,k.x)*step(.7,k.y);}',
    paint: 'c*=.45+.75*fb(p*13.);c=mix(c,vec3(.05,.075,.02),smoothstep(.52,.66,fb(p*8.+3.))*smoothstep(.3,.05,p.y));',
  })
  slab(p, block, 0, 0.13, 0, 0.5, 0.3, 0.5, 0.012)
  helmet(p, -0.03, 0.02, 0.5, 0xf4f2ea, 0.06, '', 0.28)
  glassOfWater(p, 0.185, 0.281, 0.17)

  // They stand where the second flare finds them; before it, there is nobody.
  const shift = [[-3.5, -5.9, 1], [-2.1, -7.2, 1.03], [-5.6, -3.4, 0.97], [3.3, -6.1, 1.02], [4.3, -4.0, 0.96], [5.8, -4.6, 1.04], [1.5, -7.1, 0.98], [-7.4, -4.4, 1.02], [7.4, -5.6, 1], [-0.4, -7.3, 0.95], [-4.6, -6.6, 1.05]].map(([x, z, s]) => worker(p, x, z, s))
  const low = range(16, (i) => mist(p, 0x39506a, -12 + i * 1.6, 0.35 + 0.2 * sin(i), -4.5 - (i % 4) * 1.4, 7, 1.5, 0.05))

  set.shadows = (s) => s > CHANGE + 0.92
  const eye = rail([0.52, 0.62, 1.0], [0.62, 0.72, 1.35], [0.95, 1.25, 2.9], [1.2, 2.2, 5.4], [1.2, 2.95, 7.3])
  const aim = rail([-0.02, 0.37, 0], [0, 0.4, -0.2], [0, 0.6, -1.6], [0, 1.0, -4], [0, 1.65, -5])
  set.pose = (cam, u, s) => {
    const [a, b] = flares(s, CHANGE)
    refinery.burn(s, [a, b])
    fires[0].intensity = 6.5 * a
    fires[1].intensity = 6.5 * b
    run(s)
    for (const f of lights) f(s)
    shift.forEach(({ g, burn, air }) => {
      g.visible = s > CHANGE + 0.92
      const k = E(s, CHANGE + 0.9, CHANGE + 1.1)
      burn(s, k)
      air.value = 0.2 * k
    })
    low.forEach((m, i) => (m.position.x = -12 + i * 1.6 + 0.25 * s))
    const k = mix(u, E(u, 0.04, 0.96), 0.7)
    const at = aim(k), from = eye(k)
    look(cam, from, at, mix(27, 51, E(u, 0.1, 0.9)), { sharp: mix(V(...from).distanceTo(V(-0.02, 0.38, 0.1)), 9, E(u, 0.35, 0.75)), aperture: mix(0.006, 0.00015, E(u, 0.12, 0.7)) })
    hand(cam, s)
  }
  return set
}
