// The refinery's old control room, at night, with nobody on duty. The pen keeps the shift's log by itself, In and Ut, in time
// with the flares outside the window. Then they go out, both of them, and every needle on the wall passes the red.
import { T, V, PI, tau, sin, cos, rng, range, slab, drum, rod, tube, hoop, instances, bitmap, finish, light, E, mix } from '../../trailer/art/workshop.js'
import { stage, look, rail, hand, spot, glassOfWater, lathe, node, form, put } from '../art/stage.js'
import { skin, rusty } from '../art/skin.js'
import { plant, dome, halo } from '../art/fire.js'

export const FIRST = 3.3, SECOND = 4.35
const Z = -1.35, DESK = 0.76
const mint = (more = {}) =>
  skin({
    color: 0x7f9c86, rough: 0.46, metal: 0.12, fine: 0.002,
    high: 'float high(vec3 p,vec2 q){return .0003*vn(p*420.)+.0004*fb(p*30.);}',
    paint: 'c*=.8+.3*fb(p*2.6);float w=smoothstep(.66,.78,fb(p*11.));c=mix(c,vec3(.17,.16,.13),w*.55);float d=smoothstep(.4,.8,fb(vec3(p.x*9.,p.y*1.4,p.z*9.)));c*=1.-.22*d;r=mix(r,.75,w);',
    ...more,
  })
const black = finish(0x131415, 0.45, 0.2), chrome = finish(0xd6dada, 0.2, 1)

// ---- the hand: letters as strokes, so that the pen's point can follow them. x to the right, y up, one line high
const strokes = {
  I: [0.2, [[0.1, 1], [0.08, 0]]],
  n: [0.42, [[0, 0.52], [0.03, 0.3], [0, 0]], [[0.01, 0.34], [0.14, 0.52], [0.26, 0.48], [0.27, 0.2], [0.33, 0]]],
  U: [0.6, [[0, 1], [-0.01, 0.35], [0.08, 0.04], [0.24, 0], [0.38, 0.22], [0.42, 1]], [[0.42, 1], [0.4, 0.2], [0.5, 0]]],
  t: [0.34, [[0.13, 0.86], [0.1, 0.2], [0.17, 0], [0.28, 0.06]], [[-0.02, 0.56], [0.26, 0.6]]],
  '.': [0.24, [[0.02, 0.03], [0.05, 0]]],
  ' ': [0.4],
  0: [0.5, [[0.22, 1], [0.03, 0.7], [0.03, 0.25], [0.18, 0], [0.36, 0.25], [0.37, 0.7], [0.22, 1]]],
  1: [0.32, [[0, 0.74], [0.16, 1], [0.13, 0]]],
  2: [0.5, [[0.02, 0.78], [0.18, 1], [0.35, 0.8], [0.24, 0.42], [0, 0.02], [0.4, 0.04]]],
  3: [0.48, [[0.03, 0.92], [0.24, 1], [0.32, 0.78], [0.13, 0.54], [0.34, 0.34], [0.22, 0.02], [0, 0.1]]],
  4: [0.5, [[0.14, 1], [0.02, 0.38], [0.4, 0.42]], [[0.31, 0.72], [0.27, 0]]],
  5: [0.48, [[0.36, 0.98], [0.08, 0.96], [0.05, 0.58], [0.28, 0.58], [0.34, 0.25], [0.16, 0], [0, 0.08]]],
}
const old = ['21.05  In.', '21.40  Ut.', '22.15  In.', '22.50  Ut.', '23.25  In.', '00.00  Ut.']
const now = [['00.35  In.', 0.1, 1.45], ['01.10  Ut.', 1.75, 3.2], ['01.45  Ut', 3.7, 4.9]]
const SIZE = 46, LINE = 92, PAGE = [1024, 1400]
function lay(words, x, y, seed) {
  const r = rng(seed), out = []
  for (const ch of words) {
    const [w, ...lines] = strokes[ch]
    const lift = (r() - 0.5) * 5, s = SIZE * (0.94 + 0.14 * r())
    for (const l of lines) {
      const curve = new T.CatmullRomCurve3(l.map(([a, b]) => V(x + (a + b * 0.2) * s, y - b * s + lift, 0)), false, 'centripetal')
      out.push(curve.getPoints(l.length * 5))
    }
    x += w * s * 1.25
  }
  return out
}
function log(p) {
  const canvas = document.createElement('canvas'), [W, H] = PAGE
  canvas.width = W * 2
  canvas.height = H
  const c = canvas.getContext('2d')
  c.fillStyle = '#e6dcc0'
  c.fillRect(0, 0, W * 2, H)
  const r = rng(3)
  for (let i = 0; i < 5000; i++) {
    c.fillStyle = `rgba(${110 + r() * 60},${85 + r() * 40},50,${0.03 + r() * 0.05})`
    c.fillRect(r() * W * 2, r() * H, 1 + r() * 6, 1 + r() * 2)
  }
  c.lineWidth = 2
  for (const x of [0, W]) {
    c.strokeStyle = 'rgba(70,110,150,.45)'
    for (let y = 212; y < H - 40; y += LINE) c.strokeRect(x + 50, y, W - 100, 0.01)
    c.strokeStyle = 'rgba(170,50,40,.5)'
    for (const k of [330, 560]) c.strokeRect(x + k, 120, 0.01, H - 170)
    c.fillStyle = '#33302a'
    c.font = '600 40px Rubik'
    c.fillText(x ? 'SKIFTBOK' : 'PUMPHUS 3', x + 60, 96)
  }
  const pen = (line, x0 = W) => {
    c.beginPath()
    line.forEach((v, i) => (i ? c.lineTo(x0 + v.x, v.y) : c.moveTo(x0 + v.x, v.y)))
    c.stroke()
  }
  c.lineJoin = c.lineCap = 'round'
  c.strokeStyle = '#1d2c5c'
  c.lineWidth = 5
  for (let i = 0; i < 12; i++) for (const l of lay(old[i % 6], 76, 200 + i * LINE, i + 40)) pen(l, 0)
  old.forEach((words, i) => lay(words, 76, 200 + i * LINE, i).forEach((l) => pen(l)))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 16
  // the book lies open: two leaves that rise to the fold
  const g = node(p, 0.02, DESK + 0.004, -0.36), w = 0.2, h = w * (H / W)
  g.rotation.y = 0.14
  const leaf = new T.PlaneGeometry(2 * w, h, 80, 4).rotateX(-PI / 2), at = leaf.attributes.position
  const rise = (x) => 0.006 + 0.016 * Math.exp(-Math.abs(x) * 26) * Math.min(1, Math.abs(x) * 160) + 0.004 * cos(x * 9)
  for (let i = 0; i < at.count; i++) at.setY(i, rise(at.getX(i)))
  leaf.computeVertexNormals()
  form(g, leaf, finish(0xffffff, 0.85, 0, { map, side: T.DoubleSide }))
  for (const s of [-1, 1]) slab(g, finish(0xd8cdb0, 0.9), s * w * 0.5, 0.003, 0, w * 0.985, 0.007, h * 0.985)
  slab(g, finish(0x4a1512, 0.7), 0, -0.001, 0, 2 * w + 0.016, 0.004, h + 0.016, 0.001)
  // the pen: it stands as if somebody held it
  const pencil = node(g), tip = node(pencil)
  tip.rotation.set(0.62, 0, -0.55)
  lathe(tip, black, 0, 0, 0, [[0.0004, 0], [0.0012, 0.004], [0.0032, 0.014], [0.0046, 0.03], [0.005, 0.075]], 32)
  lathe(tip, finish(0x741c18, 0.18), 0, 0, 0, [[0.0052, 0.075], [0.0058, 0.09], [0.0056, 0.125], [0.003, 0.139], [0, 0.14]], 32)
  hoop(tip, chrome, 0, 0.075, 0, 0.0052, 0.0006, 'y')
  slab(tip, chrome, 0, 0.105, 0.0062, 0.0022, 0.045, 0.0012)
  const work = now.map(([words, a, b], i) => {
    const lines = lay(words, 76, 200 + (6 + i) * LINE, 60 + i), points = []
    lines.forEach((l, j) => l.forEach((v, k) => points.push([v.x, v.y, k > 0, j])))
    return { points, a, b }
  })
  const drawn = work.map(() => 0)
  let last = [76, 200 + 6 * LINE]
  return (s) => {
    let fresh = false, lift = 1
    // (a frame drawn on its own must find all that was written before it)
    work.forEach(({ points, a, b }, i) => {
      const n = Math.floor(Math.min(1, Math.max(0, (s - a) / (b - a))) * points.length)
      if (n > drawn[i]) {
        c.strokeStyle = '#1d2c5c'
        c.lineWidth = 5
        for (let j = Math.max(1, drawn[i]); j < n; j++)
          if (points[j][2]) {
            c.beginPath()
            c.moveTo(W + points[j - 1][0], points[j - 1][1])
            c.lineTo(W + points[j][0], points[j][1])
            c.stroke()
          }
        drawn[i] = n
        fresh = true
      }
      if (s >= a) {
        last = points[Math.max(0, Math.min(points.length - 1, n))]
        if (s < b) lift = last[2] ? 0 : 0.6
      }
      // on the way to the next line
      const next = work[i + 1]
      if (s >= b && next && s < next.a) {
        const k = E(s, b, next.a)
        last = [mix(points.at(-1)[0], next.points[0][0], k), mix(points.at(-1)[1], next.points[0][1], k)]
        lift = 0.4 + 2.4 * sin(PI * k)
      }
    })
    if (fresh) map.needsUpdate = true
    const x = (last[0] / W) * w, z = (last[1] / H - 0.5) * h
    pencil.position.set(x, rise(x) + 0.0006 + 0.004 * lift, z)
    pencil.rotation.set(0.03 * sin(s * 13), 0.05 * sin(s * 9), 0.03 * cos(s * 11))
  }
}

// ---- the wall: dials, lamps, switches, a strip of paper that has run out over the floor
function wall(p) {
  const panel = mint(), x0 = 3.1
  const win = [-1.75, 1.75, 1.82, 2.72]
  slab(p, panel, 0, 1.31, Z - 0.04, 2 * x0, 1.02, 0.08)
  slab(p, panel, 0, 2.95, Z - 0.04, 2 * x0, 0.46, 0.08)
  for (const s of [-1, 1]) slab(p, panel, (s * (x0 + win[1])) / 2, 2.27, Z - 0.04, x0 - win[1], 0.9, 0.08)
  const edge = finish(0x2a2d2b, 0.5, 0.4)
  for (const x of [-0.6, 0.6]) slab(p, edge, x, 2.27, Z - 0.02, 0.045, 0.9, 0.09)
  for (const y of [win[2], win[3]]) slab(p, edge, 0, y, Z - 0.01, 3.56, 0.05, 0.12)
  for (const x of [win[0], win[1]]) slab(p, edge, x, 2.27, Z - 0.01, 0.05, 0.94, 0.12)
  const pane = form(p, new T.PlaneGeometry(3.5, 0.9), new T.MeshPhysicalMaterial({ color: 0x8fa3a8, roughness: 0.05, transparent: true, opacity: 0.07, depthWrite: false, envMapIntensity: 0.1 }), 0, 2.27, Z - 0.03)
  pane.castShadow = false
  // joints with their screws
  for (let i = -2; i <= 2; i++) slab(p, edge, i * 1.2, 1.31, Z + 0.001, 0.005, 1.02, 0.003)
  // dials
  const spots = []
  for (let j = 0; j < 3; j++) for (let i = 0; i < 22; i++) spots.push([-2.73 + i * 0.26, 1.03 + j * 0.27, 0.105])
  for (let j = 0; j < 3; j++) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) spots.push([s * (2.08 + i * 0.38), 2.02 + j * 0.36, 0.145])
  const names = ['TRYCK', 'FLÖDE', 'TEMP', 'NIVÅ', 'VAKUUM', 'FAMILJ']
  const faces = names.map((name) => bitmap(512, 512, (c) => {
    c.fillStyle = '#ece6d2'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 270)
    c.lineWidth = 26
    c.strokeStyle = '#b5241a'
    c.beginPath()
    c.arc(0, 0, 186, PI * 1.98, PI * 2.24)
    c.stroke()
    c.strokeStyle = '#26241f'
    for (let i = 0; i <= 40; i++) {
      const a = PI * (0.76 + (1.48 * i) / 40), long = i % 5 ? 20 : 40
      c.lineWidth = i % 5 ? 4 : 8
      c.beginPath()
      c.moveTo(204 * cos(a), 204 * sin(a))
      c.lineTo((204 - long) * cos(a), (204 - long) * sin(a))
      c.stroke()
    }
    c.fillStyle = '#26241f'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 34px Inter'
    for (let i = 0; i <= 8; i += 2) c.fillText(i, 136 * cos(PI * (0.76 + 0.185 * i)), 136 * sin(PI * (0.76 + 0.185 * i)))
    c.font = '600 42px Inter'
    c.fillText(name, 0, 96)
  }))
  names.forEach((_, k) => {
    const mine = spots.filter((_, i) => (i * 7) % 6 === k && !(k === 5 && i % 5))
    const rest = k === 0 ? spots.filter((_, i) => (i * 7) % 6 === 5 && i % 5) : []
    const list = [...mine, ...rest]
    const face = instances(p, new T.CircleGeometry(1, 48), finish(0xffffff, 0.5, 0, { map: faces[k], emissive: 0xffd9a0, emissiveMap: faces[k], emissiveIntensity: 0.13 }), list.length, (o, i) => (o.position.set(list[i][0], list[i][1], Z + 0.012), o.scale.setScalar(list[i][2] * 0.93), undefined))
    face.castShadow = false
  })
  const rim = new T.LatheGeometry([[0.93, 0.06], [0.93, 0.26], [0.98, 0.3], [1.06, 0.27], [1.1, 0.12], [1.12, 0]].map((v) => new T.Vector2(...v)), 56).rotateX(PI / 2)
  instances(p, rim, black, spots.length, (o, i) => (o.position.set(spots[i][0], spots[i][1], Z), o.scale.setScalar(spots[i][2]), undefined))
  const lid = instances(p, new T.CircleGeometry(0.93, 40), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.09, envMapIntensity: 2.5, depthWrite: false }), spots.length, (o, i) => (o.position.set(spots[i][0], spots[i][1], Z + spots[i][2] * 0.24), o.scale.setScalar(spots[i][2]), undefined))
  lid.castShadow = false
  const hand1 = new T.Shape([[-0.03, -0.24], [0.03, -0.24], [0.036, 0], [0.008, 0.74], [-0.008, 0.74], [-0.036, 0]].map((v) => new T.Vector2(...v)))
  const needles = instances(p, new T.ExtrudeGeometry(hand1, { depth: 0.03, bevelEnabled: false }), finish(0x111111, 0.4), spots.length, () => {})
  needles.frustumCulled = false
  instances(p, new T.CylinderGeometry(0.07, 0.07, 0.06, 20).rotateX(PI / 2), black, spots.length, (o, i) => (o.position.set(spots[i][0], spots[i][1] - spots[i][2] * 0.05, Z + 0.02), o.scale.setScalar(spots[i][2]), undefined))
  // the row of alarm windows under the pane
  const texts = ['PUMP 1', 'PUMP 2', 'PUMP 3', 'FACKLA A', 'FACKLA B', 'VENTIL', 'NATTSKIFT', 'IN', 'UT', 'BRUNN', 'PORT 4', 'FAMILJEN']
  const alarms = range(24, (i) => {
    const map = bitmap(256, 96, (c, w, h) => {
      c.fillStyle = '#fff'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#1a1a1a'
      c.font = '600 40px Inter'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(texts[(i * 5 + 3) % 12], w / 2, h / 2 + 3, 236)
    })
    const m = new T.MeshStandardMaterial({ color: 0x5a2a22, roughness: 0.35, map, emissive: 0xff2a12, emissiveMap: map, emissiveIntensity: 0 })
    slab(p, black, -2.76 + i * 0.24, 1.735, Z + 0.005, 0.225, 0.098, 0.03, 0.004)
    form(p, new T.PlaneGeometry(0.205, 0.078), m, -2.76 + i * 0.24, 1.735, Z + 0.0215).castShadow = false
    return m
  })
  const seeds = spots.map((_, i) => [Math.sin(i * 12.9) * 0.5 + 0.5, Math.sin(i * 78.2) * 0.5 + 0.5])
  const o = new T.Object3D(), dark = SECOND + 0.35
  return (s, ks) => {
    const total = ks[0] + ks[1]
    spots.forEach(([x, y, r], i) => {
      const [a, b] = seeds[i], up = E(s, dark + 0.5 * a * a + Math.abs(x) * 0.12, dark + 0.5 * a * a + Math.abs(x) * 0.12 + 0.5)
      const calm = 0.24 + 0.32 * b + 0.05 * (total - 2) + 0.012 * sin(s * (3 + 5 * a) + i), v = mix(calm, 0.95 + 0.05 * b + 0.02 * sin(s * 45 + i * 2), up)
      o.position.set(x, y - r * 0.05, Z + 0.016)
      o.rotation.z = PI * (0.74 - 1.48 * v)
      o.scale.setScalar(r)
      o.updateMatrix()
      needles.setMatrixAt(i, o.matrix)
    })
    needles.instanceMatrix.needsUpdate = true
    alarms.forEach((m, i) => {
      const t0 = dark + 0.15 + 0.05 * Math.abs(i - 11.5)
      m.emissiveIntensity = s > t0 ? 2.6 * (0.72 + 0.28 * sin(s * 11 + (i % 2) * PI)) : 0.02
    })
  }
}
function desk(p) {
  const steel = mint({ color: 0x6f8a78 }), top = skin({ color: 0x39423c, rough: 0.5, fine: 0.0015, high: 'float high(vec3 p,vec2 q){return .0003*fb(p*210.);}', paint: 'c*=.75+.4*fb(p*7.);float w=smoothstep(.6,.8,fb(p*vec3(3.,1.,40.)));c*=1.+.3*w;' })
  slab(p, top, 0, DESK - 0.02, -0.42, 5.6, 0.04, 0.9, 0.012)
  slab(p, steel, 0, 0.36, -0.55, 5.4, 0.72, 0.6)
  // a sloping shelf of switches at the back
  const shelf = node(p, 0, DESK + 0.05, -0.8)
  shelf.rotation.x = 0.42
  slab(shelf, steel, 0, 0, 0, 5.5, 0.05, 0.26, 0.008)
  const key = finish(0xffffff, 0.4)
  for (let i = 0; i < 44; i++) {
    const x = -2.58 + i * 0.12
    if (i % 4 === 3) {
      drum(shelf, black, x, 0.03, 0.04, 0.026, 0.022)
      slab(shelf, finish(0xe8e2d0, 0.5), x, 0.043, 0.03, 0.004, 0.002, 0.026)
    } else {
      drum(shelf, chrome, x, 0.027, 0.05, 0.011, 0.012)
      rod(shelf, chrome, 0.0042, [x, 0.03, 0.05], [x, 0.062, 0.05 + (i % 3 ? 0.016 : -0.016)])
    }
  }
  instances(shelf, new T.CylinderGeometry(0.011, 0.012, 0.014, 24), key, 44, (o, i) => (o.position.set(-2.58 + i * 0.12, 0.032, -0.055), new T.Color([0x7a1812, 0xbfb79e, 0x1e5a38, 0xbfb79e, 0xa8761a][(i * 3) % 5])))
  // telephone
  const t = node(p, -0.72, DESK, -0.4), bake = finish(0x16120f, 0.2)
  t.rotation.y = 0.5
  lathe(t, bake, 0, 0, 0, [[0.1, 0], [0.104, 0.01], [0.088, 0.03], [0.062, 0.07], [0.05, 0.085], [0, 0.088]], 48).scale.z = 0.92
  const plate = node(t, 0, 0.056, 0.056)
  plate.rotation.x = 0.95
  drum(plate, chrome, 0, 0, 0, 0.038, 0.004)
  range(10, (i) => drum(plate, finish(0xe8e2d0, 0.5), 0.028 * cos(i * 0.55), 0.003, 0.028 * sin(i * 0.55), 0.0056, 0.002))
  tube(t, bake, 0.0125, [-0.1, 0.105, 0], [-0.06, 0.122, 0], [0, 0.126, 0], [0.06, 0.122, 0], [0.1, 0.105, 0])
  for (const s of [-1, 1]) lathe(t, bake, s * 0.1, 0.075, 0, [[0.026, 0], [0.028, 0.008], [0.014, 0.034]], 32)
  tube(t, bake, 0.003, [0.1, 0.08, 0], [0.16, 0.01, 0.05], [0.21, 0.006, 0], [0.18, 0.006, -0.1], [0.05, 0.02, -0.08])
  glassOfWater(p, 0.36, DESK, -0.42)
  // work lamp: a green shade on an arm
  const lamp = node(p, -0.34, DESK, -0.66), arm = finish(0x26382e, 0.35, 0.4)
  lathe(lamp, arm, 0, 0, 0, [[0.075, 0], [0.078, 0.012], [0.02, 0.026]], 40)
  tube(lamp, arm, 0.0065, [0, 0.02, 0], [0, 0.24, 0], [0.03, 0.4, 0.03], [0.14, 0.47, 0.12])
  const shade = lathe(lamp, finish(0x1f5a3c, 0.25, 0.2, { side: T.DoubleSide }), 0.16, 0.36, 0.14, [[0.095, 0], [0.088, 0.03], [0.05, 0.085], [0.018, 0.1], [0, 0.102]], 56)
  shade.rotation.set(0.2, 0, -0.15)
  form(lamp, new T.SphereGeometry(0.026, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(9, 6.2, 3.4) }), 0.155, 0.385, 0.14)
  halo(lamp, 0xffc27a, 0.155, 0.38, 0.15, 0.2, 0.16)
  return spot(p, 0xffcf96, 0.6, [-0.18, DESK + 0.39, -0.52], [-0.02, DESK, -0.3], 1.05, { blur: 0.7, shadow: 2048 })
}
export const burning = (s) => [1 - E(s, FIRST - 0.4, FIRST), 1 - E(s, SECOND - 0.4, SECOND)].map((k, i) => k * (1 + 0.12 * sin(s * 2.1 + i) + 0.06 * sin(s * 5.3)))

export function kontrollrummet() {
  const set = stage(0x0c100f, 0)
  const { scene, world: p } = set
  Object.assign(set, { middle: V(0, 1.5, 0.6), ambient: 0.9, exposure: 1.2, bloom: 0.16, corners: 1, live: true })
  dome(scene, { zenith: 0x03050c, horizon: 0x141a26, low: 0x3a2416, stars: 0.5 })
  const works = node(p, 6, 3, -118), refinery = plant(works, { at: [-24, 9], tall: 27, width: 190, glow: 1.4, seed: 12 })
  slab(p, skin({ color: 0x4c4437, rough: 0.35, high: 'float high(vec3 p,vec2 q){return .0004*fb(p*50.);}', paint: 'vec2 k=floor(p.xz/.4);c*=mix(.7,1.15,mod(k.x+k.y,2.))*(.8+.3*fb(p*5.));' }), 0, -0.03, 1, 8, 0.06, 6)
  for (const s of [-1, 1]) slab(p, mint({ color: 0x5f6f62 }), s * 3.12, 1.6, 1, 0.06, 3.2, 6)
  slab(p, finish(0x6a6f66, 0.9), 0, 3.2, 1, 6.4, 0.06, 6)
  slab(p, finish(0x5f6860, 0.9), 0, 1.6, 3.6, 6.4, 3.2, 0.06)
  const gauges = wall(p), write = log(p), lamp = desk(p)
  tube(p, rusty(0x3b423c, 0.4), 0.05, [-3, 3.04, Z + 0.3], [0, 3.05, Z + 0.3], [3, 3.04, Z + 0.3])
  const strips = [-1.5, 1.5].map((x) => {
    const m = new T.MeshBasicMaterial({ color: 0xffffff })
    drum(p, m, x, 3.1, 0.8, 0.018, 1.2, 'x')
    return [m, light(p, 0xcfe6d8, 1.6, x, 2.95, 0.8)]
  })
  const alarm = [-1.7, 0, 1.7].map((x) => light(p, 0xff2410, 0, x, 1.72, Z + 0.35))
  const fires = refinery.flares.map((v) => spot(p, 0xff7b32, 0, [(v.x + 6) * 0.12, 4.4, -9], [0, 0.9, 0.2], 0.42, { blur: 0.6, shadow: 2048 }))
  const eye = rail([0.2, 1.06, -0.02], [0.2, 1.1, 0.08], [0.22, 1.3, 0.7], [0.16, 1.42, 1.75], [0.12, 1.44, 2.35])
  const aim = rail([0.1, 0.78, -0.33], [0.1, 0.8, -0.35], [0.06, 1.15, -0.9], [0, 1.52, Z], [0, 1.6, Z])
  set.pose = (cam, u, s) => {
    const ks = burning(s)
    refinery.burn(s, ks)
    gauges(s, ks)
    write(s)
    fires.forEach((l, i) => (l.intensity = 90 * ks[i]))
    // the current goes with the second flare: strip lights first, the lamp holds on
    const dead = E(s, SECOND + 0.05, SECOND + 0.12), red = E(s, SECOND + 0.45, SECOND + 0.7)
    for (const [m, l] of strips) {
      m.color.setScalar(mix(2.4, 0.02, dead))
      l.intensity = 1.5 * (1 - dead)
    }
    for (const l of alarm) l.intensity = 3.4 * red * (0.78 + 0.22 * sin(s * 11))
    lamp.intensity = mix(0.6, 0.28, dead) * (dead && s < SECOND + 0.5 ? 0.5 + 0.5 * sin(s * 60) ** 2 : 1)
    const k = E(u, 0.12, 0.62), at = aim(k), from = eye(k)
    look(cam, from, at, mix(30, 50, E(u, 0.2, 0.7)), { sharp: mix(0.46, 2.6, E(u, 0.18, 0.45)), aperture: mix(0.006, 0.0006, E(u, 0.14, 0.42)) })
    hand(cam, s, 0.7)
  }
  return set
}
