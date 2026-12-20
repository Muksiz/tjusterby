// Great rooms with nobody in them: Borgå's swimming hall at night, the warm baths beyond it, and Näste's board.
import { T, V, E, PI, tau, sin, cos, rng, range, node, slab, oval, drum, rod, hoop, form, light, lit, finish, surfaceMat, bitmap, instances, shot, type, mix, glass, steel, iron, brass, walnut } from '../art/workshop.js'
import { glaze, pane, column, outline, circle, deck, ribbon, arcade, pond, caustics, handrail, dim, sunbeam } from '../art/bath.js'
import { gloss, mood, moon } from '../art/dream.js'
import { nasteLogo } from '../art/nasteLogo.js'
import { throne } from '../art/table.js'
import { spruceGeometry, conifer } from '../art/trees.js'
import { breathe } from '../art/lens.js'

const path = (...points) => new T.CatmullRomCurve3(points.map((v) => V(...v)))

// ---- Borgå simhall after closing time

// In through the doors, across the aula and up to the glass. The pool lies a storey below.
function simhall(env) {
  const p = env.set('blue', 'none', 34)
  env.noDOF = true
  env.ambient = 0.13
  env.scene.fog.density = 0.006
  dim(env, 0.5, 0.25)
  const U = env.sky.uniforms
  U.uZenith.value.set(0x0b1630)
  U.uHorizon.value.set(0x35557f)
  U.uSunward.value.set(0x4a6a94)
  U.uOvercast.value.set(0x1b2c4a)
  U.uGlow.value.set(0x0a1424)
  env.scene.fog.color.set(0x14233c)
  // Barely there, and too dull to catch the lamps.
  const clear = finish(0x7fa6bc, 0.75, 0, { transparent: true, opacity: 0.07, depthWrite: false })
  env.key.intensity = 3.4
  env.key.position.set(16, 34, -118)
  env.key.target.position.set(0, -2, -24)
  const blue = 0x2f8fae
  const white = finish(0xd9dcd8, 0.8)
  const end = -46, low = -4.2, roof = 7.4

  // the street side
  slab(p, surfaceMat(0x3a3c40, 'earth', 12, 0.85), 0, -0.1, 14, 60, 0.2, 28)
  for (const s of [-1, 1]) {
    slab(p, white, s * 9.4, 2.4, 0, 7, 5, 0.3)
    slab(p, clear, s * 3.6, 1.6, 0, 4.4, 3.2, 0.03)
    for (const x of [1.42, 3.6, 5.8]) slab(p, steel, s * x, 1.6, 0, 0.09, 3.2, 0.16)
    drum(p, steel, s * 3.4, 1.65, 3.3, 0.09, 3.3)
  }
  slab(p, white, 0, 4.1, 0, 12, 1.6, 0.3)
  slab(p, blue, 0, 3.3, 1.7, 8, 0.3, 3.7)
  slab(p, blue, 0, 4.95, 0.02, 26, 0.35, 0.4)
  const sign = type(p, 'BORGÅ SIMHALL', 5, 0.8, 0, 3.88, 3.6, '#eafaff', '#1d6f8c')
  sign.material.emissive.set(0xffffff)
  sign.material.emissiveMap = sign.material.map
  sign.material.emissiveIntensity = 0.75
  slab(p, steel, 0, 3.88, 3.55, 5.12, 0.92, 0.06)
  light(p, 0x9fdcf0, 5, 0, 2.9, 5.2)
  const doors = [-1, 1].map((s) => {
    const d = node(p, 0, 0, 0.02)
    slab(d, clear, s * 0.7, 1.5, 0, 1.36, 2.96, 0.025)
    for (const x of [0.04, 1.36]) slab(d, steel, s * x, 1.5, 0, 0.06, 3, 0.07)
    for (const y of [0.05, 2.97]) slab(d, steel, s * 0.7, y, 0, 1.38, 0.08, 0.07)
    return { d, s }
  })

  // the aula
  pane(p, glaze(0x8c9496, 0.4, { rough: 0.22, joint: 0.7 }), 0, 0, -4.6, 25, 9.2, 'y')
  slab(p, 0xa9aca8, 0, 3.5, -4.6, 25, 0.2, 9.2)
  for (const s of [-1, 1]) slab(p, white, s * 12.4, 1.7, -4.6, 0.2, 3.6, 9.2)
  slab(p, finish(0x30647a, 0.4), -6.6, 0.55, -4.4, 1, 1.1, 4.2, 0.04)
  slab(p, walnut, -6.6, 1.13, -4.4, 1.2, 0.06, 4.4, 0.02)
  type(p, 'KASSA', 1.5, 0.375, -12.28, 2.4, -4.4).rotation.y = PI / 2
  for (const z of [-3, -5.2]) {
    slab(p, walnut, 6.4, 0.45, z, 2.4, 0.08, 0.5, 0.02)
    for (const x of [5.5, 7.3]) slab(p, iron, x, 0.21, z, 0.06, 0.42, 0.42)
  }
  // turnstiles on either side of the way through
  for (const s of [-1, 1])
    for (const x of [1.6, 2.9]) {
      slab(p, steel, s * x, 0.5, -5.3, 0.22, 1, 0.9, 0.04)
      for (let i = 0; i < 3; i++) rod(p, steel, 0.018, [s * x, 0.86, -5.3], [s * (x + 0.45 * cos(i * 2.1)), 0.86 + 0.45 * sin(i * 2.1), -5.3])
    }
  for (const s of [-1, 1]) light(p, 0x8ec4dd, 1.6, s * 5, 2.3, -3.4)
  // the glass, with a rail to lean on
  slab(p, clear, 0, 1.7, -9.1, 24.6, 3.4, 0.03)
  for (let x = -12; x <= 12; x += 3) slab(p, iron, x + 1.5, 1.7, -9.1, 0.07, 3.4, 0.12)
  rod(p, steel, 0.028, [-12, 0.98, -8.8], [12, 0.98, -8.8])

  // the hall
  const tile = glaze(0xb9ccd0, 0.3, { rough: 0.2 })
  const pale = glaze(0xcfd8d8, 0.3, { rough: 0.3 })
  const mid = (end - 9.2) / 2, deep = -9.2 - end
  for (const s of [-1, 1]) {
    pane(p, tile, s * 9.7, low, mid, 5.4, deep, 'y')
    pane(p, pale, s * 12.4, (low + roof) / 2, mid, deep, roof - low, 'x')
    pane(p, tile, 0, low, mid + s * (deep / 2 - 2.2), 14, 4.4, 'y')
    pane(p, tile, s * 7, low - 0.9, mid, deep - 8.8, 1.8, 'x')
    pane(p, tile, 0, low - 0.9, mid + s * (deep / 2 - 4.4), 14, 1.8)
  }
  pane(p, pale, 0, low / 2, -9.22, 25, -low)
  slab(p, white, 0, (3.6 + roof) / 2, -9.2, 25, roof - 3.6, 0.2)
  slab(p, 0x6f787c, 0, roof + 0.15, mid, 25, 0.3, deep)
  for (let z = -13; z > end; z -= 5) slab(p, walnut, 0, roof - 0.5, z, 24.8, 0.9, 0.24)
  pane(p, glaze(0x6fa9b4, 0.3), 0, low - 1.8, mid, 14, deep - 8.8, 'y')
  for (let i = -2; i <= 2; i++) slab(p, 0x15323e, i * 2.5, low - 1.79, mid, 0.25, 0.01, deep - 11)
  pond(env, p, 0, low - 0.12, mid, 14, deep - 8.8, { tint: 0x02141d, body: 0.72, swell: 0.55 })
  const z0 = -13.7, z1 = end + 4.5
  for (let i = -2; i <= 1; i++)
    instances(p, new T.CylinderGeometry(0.055, 0.055, 0.15, 10).rotateX(PI / 2), finish(0xffffff, 0.5), 150, (o, j) => {
      o.position.set(i * 2.5 + 1.25, low - 0.1, mix(z0, z1, j / 149))
      return new T.Color(j % 12 < 6 ? 0x2d6d8c : 0xc9cfcc)
    })
  for (let i = -2; i <= 2; i++) {
    slab(p, white, i * 2.5, low + 0.3, -13.1, 0.6, 0.6, 0.7, 0.03)
    slab(p, blue, i * 2.5, low + 0.64, -13.15, 0.64, 0.08, 0.8, 0.02).rotation.x = 0.1
  }
  for (const z of [-17, -38]) handrail(p, 7.1, low, z, -PI / 2)
  // the lifeguard's chair, empty
  const guard = node(p, -9, low, -26)
  for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) rod(guard, steel, 0.03, [x * 1.3, 0, z * 1.3], [x, 2, z])
  slab(guard, white, 0, 2, 0, 0.9, 0.08, 0.9)
  slab(guard, white, -0.42, 2.45, 0, 0.08, 0.9, 0.9)
  for (let y = 0.4; y < 2; y += 0.4) rod(guard, steel, 0.02, [0.5, y, -0.45], [0.5, y, 0.45])
  const way = slab(p, lit(0x3ee08c, 0.9), 12.26, low + 2.9, -30, 0.05, 0.28, 0.8)
  way.castShadow = false
  light(p, 0x3ee08c, 1.6, 11.6, low + 2.7, -30)

  // the great window, and the night behind it
  for (let i = 0; i <= 10; i++) slab(p, iron, -12.4 + i * 2.48, (low + roof) / 2, end, 0.13, roof - low, 0.3)
  for (const y of [low + 0.1, low + 4, low + 8, roof - 0.1]) slab(p, iron, 0, y, end, 24.8, 0.13, 0.26)
  slab(p, finish(0x35506a, 1), 0, low - 0.6, end - 60, 400, 1, 119)
  const rand = rng(61)
  for (const k of [1, 4, 8])
    instances(p, spruceGeometry(k), conifer, 90, (o) => {
      o.position.set((rand() - 0.5) * 150, low - 0.3, end - 24 - rand() * 60)
      o.scale.setScalar(5 + rand() * 6)
      o.rotation.y = rand() * tau
      return new T.Color().setScalar(0.5 + 0.3 * rand())
    }).castShadow = false
  moon(p, 22, 25, -230, 7, 0xdfe8f4, 0.12, 0x53688c)
  light(p, 0x6f9fd8, 70, 0, 4.5, end + 9)

  const eyes = path([0.9, 1.75, 9.6], [0.35, 1.7, 3.2], [0, 1.68, -2.4], [-0.1, 1.74, -5.6], [-0.2, 1.95, -7.5])
  const looks = path([0, 2.9, 0], [0, 1.9, -8], [0, 0.9, -18], [0.4, -1.3, -24], [1, -2.1, -27])
  return (cam, u, t) => {
    const go = E(u, 0.04, 0.24)
    for (const { d, s } of doors) d.position.x = s * 1.36 * go
    const k = mix(u, E(u), 0.6)
    shot(cam, eyes.getPoint(k).toArray(), looks.getPoint(k).toArray(), mix(46, 56, E(u, 0.45, 1)))
    breathe(cam, t, 1.4)
  }
}

// ---- warm baths that nobody built

function daylight(env) {
  const p = env.set('room', 'inside')
  mood(env, 'golden', 0.011)
  env.scene.fog.color.setHex(0xcfc198)
  env.noDOF = true
  env.ambient = 0.5
  env.bloom = 0.05
  dim(env, 2.5, 0.6)
  const fill = env.scene.children.find((o) => o.isHemisphereLight)
  fill.color.set(0xfff0cc)
  fill.groundColor.set(0xd8c69a)
  return p
}

// A pool that winds away between columns, with the evening sun coming in through a row of arches.
function solbad(env) {
  const p = daylight(env)
  const ivory = glaze(0xeee3c4, 0.2, { joint: 0.7 })
  const floor = glaze(0xe9dcba, 0.3, { joint: 0.72, rough: 0.22 })
  const jade = glaze(0x3fa58d, 0.2, { joint: 0.72 })
  const W = 9, H = 4.6
  const hall = [[-W, 9], [W, 9], [W, -30], [-W, -30]].map(([x, z]) => V(x, 0, z))
  const water = outline([[-2.2, 4.6], [1.8, 3.6], [3.4, 0], [1.5, -4], [3.8, -8.5], [6.4, -13], [4.2, -19], [0.2, -24], [-4.4, -21], [-2.6, -15], [-4.8, -9.5], [-3.2, -4], [-5, 1]])
  const isle = outline([[-0.6, -8], [1.1, -10], [1.6, -13.5], [-0.2, -15.4], [-1.3, -12.4]], 90)
  deck(p, floor, 0, hall, [water])
  deck(p, floor, 0, isle)
  for (const line of [water, isle]) {
    ribbon(p, ivory, line, -0.34, 0)
    ribbon(p, jade, line, -1.5, -0.34)
    form(p, new T.TubeGeometry(new T.CatmullRomCurve3(line.slice(0, -1), true), 260, 0.035, 8, true), finish(0xf4ead0, 0.25), 0, -0.012, 0)
  }
  pane(p, jade, 0, -1.5, -10, 18, 40, 'y')
  pond(env, p, 0, -0.2, -10, 17.8, 38, { tint: 0x0f7560, body: 0.4 })
  pane(p, glaze(0xf0e4c2, 0.2, { joint: 0.76, rough: 0.85 }), 0, H, -10.5, 18, 39, 'y')
  pane(p, lit(0xffe9b8, 1.1), -W - 5, 3, -10, 60, 12, 'x').castShadow = false
  pane(p, ivory, W, H / 2, -10.5, 39, H, 'x')
  pane(p, ivory, 0, H / 2, 9, 18, H)
  // the sunny side
  const side = arcade(p, ivory, 39, H, range(8, (i) => [3.2 + i * 4.7, 1.15, 2.3]), 0.5)
  side.rotation.y = PI / 2
  side.position.set(-W - 0.45, 0, 9)
  // a doorway at the far end, into a brighter room
  const back = arcade(p, ivory, 18, H, [[5.2, 1.5, 1.9]], 0)
  back.position.set(-W, 0, -30.4)
  pane(p, finish(0xf3e2b4, 0.9, 0, { emissive: 0xf0d490, emissiveIntensity: 0.65 }), -3.8, 2, -33, 8, 6)
  light(p, 0xffdf9c, 20, -3.8, 2.4, -31.6)
  for (const [x, z, r] of [[-6.4, -2.4, 0.5], [5.7, -3.6, 0.5], [0.2, -11.8, 0.56], [-6.7, -13, 0.5], [7.5, -14.5, 0.5], [5.9, -23.4, 0.5], [-6.4, -24, 0.5]]) {
    column(p, ivory, x, 0, z, r, H)
    column(p, jade, x, 0, z, r + 0.012, 0.2)
  }
  // broad steps down into the near end
  for (let i = 0; i < 4; i++) slab(p, ivory, -3.5 + i * 0.12, -0.36 - i * 0.28, 1.6 + i * 0.1, 2.2 + i * 0.7, 0.28, 2.6 - i * 0.2, 0.03)
  handrail(p, 3.5, 0, 0.2, -PI / 2)
  sunbeam(p, 0xffd79a, 8, [-34, 11, 5], [0, 0, -11], 23)
  for (const z of [0, -17]) light(p, 0xffe6b8, 5, 4, 2.6, z)
  caustics(env, p, W - 0.03, 2.3, -11, 30, 4, 'x', 0.3)
  caustics(env, p, 0, H - 0.02, -9, 14, 30, 'y', 0.16)
  caustics(env, p, 0, -1.48, -9, 14, 32, 'y', 0.26, 0xbdf5cf)
  const eyes = path([2.2, 2.35, 7.6], [0.6, 1.75, 3.4], [-0.9, 1.25, -1.4], [-1.9, 0.95, -5.4])
  const looks = path([0.2, 0.6, -5], [0.6, 0.7, -10], [1, 0.95, -15], [-1.4, 1.1, -22])
  return (cam, u, t) => {
    const k = mix(u, E(u), 0.35)
    shot(cam, eyes.getPoint(k).toArray(), looks.getPoint(k).toArray(), 54)
    breathe(cam, t, 1.3)
  }
}

// A round bath under an open eye in the dome.
function rotunda(env) {
  const p = daylight(env)
  const sand = glaze(0xeeddb6, 0.2, { joint: 0.7 })
  const jade = glaze(0x46a893, 0.2, { joint: 0.72 })
  const R = 8.5, H = 4.2
  deck(p, sand, 0, circle(R), [circle(4.6)])
  // steps all the way round, down into the water
  range(4, (i) => {
    const r = 4.6 - i * 0.42, y = -0.22 * (i + 1)
    ribbon(p, i ? jade : sand, circle(r), y, y + 0.22)
    deck(p, i ? jade : sand, y, circle(r), [circle(r - 0.42)])
  })
  ribbon(p, jade, circle(2.92), -2, -0.88)
  deck(p, jade, -2, circle(2.94))
  pond(env, p, 0, -0.3, 0, 9.2, 9.2, { tint: 0x0f7a66, body: 0.36 })
  ribbon(p, sand, circle(R - 0.02), -0.6, H + 0.1)
  // keeps the sun out of the seam between wall and floor
  ribbon(p, sand, circle(R + 0.3), -1, H + 0.4)
  const dome = form(p, new T.SphereGeometry(R, 72, 24, 0, tau, 0.4, PI / 2 - 0.4), sand, 0, H, 0)
  dome.scale.y = 0.55
  const uv = dome.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 48, uv.getY(i) * 12)
  hoop(p, finish(0xf6e8c4, 0.4), 0, H + 0.55 * R * cos(0.4), 0, R * sin(0.4), 0.12, 'y')
  range(10, (i) => {
    const a = ((i + 0.5) * tau) / 10
    column(p, sand, 6.3 * sin(a), 0, 6.3 * cos(a), 0.36, H + 2.6)
  })
  hoop(p, finish(0xf1e2bd, 0.5), 0, H + 0.1, 0, 6.3, 0.3, 'y')
  handrail(p, -2.9, 0, -3.95, 0.63)
  const sun = sunbeam(p, 0xffd08a, 8, [9, 30, 17], [0, 0, 0], 12)
  sun.shadow.normalBias = 0.03
  for (const s of [-1, 1]) light(p, 0xffe0aa, 9, s * 3, 3, -1)
  light(p, 0xffe0aa, 6, 0, 2.4, 4)
  const net = caustics(env, p, 0, 2.3, 0, 22, 4.6, 'z', 0.3)
  net.geometry = new T.CylinderGeometry(R - 0.06, R - 0.06, 4.6, 64, 1, true, PI - 1.3, 2.6)
  caustics(env, p, 0, -1.97, 0, 5.4, 5.4, 'y', 0.4, 0xbdf5cf)
  return (cam, u, t) => {
    const a = 0.34 - 0.36 * u
    shot(cam, [5.5 * sin(a), 0.95 + 0.6 * u, 5.5 * cos(a)], [-0.5, 1.15 + 0.35 * u, -3], 64)
    breathe(cam, t)
  }
}

// ---- the board of Näste

// The company's mark, from the side of its lorries, lit a little from within.
function emblem(p, x, y, z, w) {
  const { map, aspect } = nasteLogo('mark')
  return form(p, new T.PlaneGeometry(w, w / aspect), new T.MeshBasicMaterial({ map, transparent: true }), x, y, z)
}

// Thirteen chairs round a ring, and a light for each one who has not come.
function styrelse(env) {
  const p = env.set('room', 'inside')
  mood(env, 'late', 0.012)
  env.scene.fog.color.setHex(0x070c18)
  env.noDOF = true
  env.ambient = 0.2
  env.bloom = 0.09
  dim(env, 0.75, 0.5)
  const W = 7.4, H = 9, back = -13, front = 13
  const long = front - back
  const panel = surfaceMat(0x3a5070, 'oak', 1, 0.42, 0.002)
  const dark = surfaceMat(0x263650, 'oak', 1, 0.38, 0.002)
  const marble = surfaceMat(0x2c4674, 'stucco', 2, 0.16, 0.0005)
  const gilt = finish(0xa9a48c, 0.3, 0.85)

  gloss(p, 0, 0, 0, W * 2, long, finish(0x0c1220, 0.2, 0, { opacity: 0.72 }), 0x9a9a9a)
  slab(p, panel, 0, H / 2, back - 0.2, W * 2, H, 0.4)
  for (const s of [-1, 1]) {
    slab(p, panel, s * (W + 0.2), H / 2, 0, 0.4, H, long)
    slab(p, panel, s * 4.45, H / 2, front + 0.2, 6, H, 0.4)
    slab(p, gilt, s * (W - 0.04), 1.1, 0, 0.1, 0.05, long)
    slab(p, gilt, s * (W - 0.1), H - 0.5, 0, 0.24, 0.12, long)
  }
  slab(p, panel, 0, (H + 3.6) / 2, front + 0.2, 3, H - 3.6, 0.4)
  slab(p, 0x0a1122, 0, H + 0.1, 0, W * 2, 0.2, long)
  for (let z = back + 2; z < front; z += 4) slab(p, panel, 0, H - 0.2, z, W * 2, 0.4, 0.4)
  for (const x of [-4.8, 0, 4.8]) slab(p, panel, x, H - 0.16, 0, 0.36, 0.32, long)

  // pillars, with the company's banners between them
  const mark = nasteLogo('mark'), word = nasteLogo('word')
  const cloth = bitmap(512, 1734, (g, w, h) => {
    g.fillStyle = '#e9edf2'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#16356f'
    g.fillRect(0, 0, w, 150)
    g.fillRect(0, h - 420, w, 420)
    g.fillStyle = '#c79a45'
    g.fillRect(0, 150, w, 12)
    g.fillRect(0, h - 432, w, 12)
    g.drawImage(mark.map.image, 66, 330, 380, 380 / mark.aspect)
    g.drawImage(word.map.image, 46, 930, 420, 420 / word.aspect)
  })
  const sconces = []
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const z = back + 1.6 + i * 4.6
      drum(p, marble, s * 6.1, H / 2, z, 0.4, H)
      for (const [y, r] of [[0.15, 0.55], [0.4, 0.46], [H - 0.7, 0.5]]) drum(p, y < 1 ? marble : gilt, s * 6.1, y, z, r, 0.28)
      if (i === 5) continue
      const flag = form(p, new T.PlaneGeometry(1.3, 4.4), finish(0xffffff, 0.9, 0, { map: cloth, side: T.DoubleSide }), s * (W - 0.14), 3.75, z + 2.3)
      flag.rotation.y = (-s * PI) / 2
      if (i < 4) sconces.push(light(p, 0xa8c6ff, 10, s * 5.4, 3.2, z + 2.3))
    }
  const leaves = [-1, 1].map((s) => {
    const leaf = node(p, s * 1.46, 0, front + 0.2)
    slab(leaf, panel, -s * 0.72, 1.78, 0, 1.43, 3.54, 0.12, 0.02)
    for (const side of [-1, 1]) {
      for (const [y, h] of [[0.9, 1.2], [2.55, 1.6]]) slab(leaf, dark, -s * 0.72, y, side * 0.07, 1, h, 0.04, 0.02)
      rod(leaf, brass, 0.03, [-s * 1.26, 1, side * 0.16], [-s * 1.26, 1.7, side * 0.16])
    }
    return { leaf, s }
  })

  // the sign on the end wall, lit from behind, above a dais
  slab(p, marble, 0, 0.12, back + 2.1, 8, 0.24, 4.2, 0.03)
  slab(p, marble, 0, 0.34, back + 1.6, 6, 0.24, 3.2, 0.03)
  const sign = emblem(p, 0, 6.1, back + 0.3, 3.3)
  const halo = hoop(p, lit(0x4f9bff, 0.8), 0, 6.1, back + 0.12, 2.5, 0.035)
  const aura = light(p, 0x6f9fff, 26, 0, 6.1, back + 1.9)

  // the ring
  const gap = 0.34, top = 0.78
  const ring = new T.Shape()
  ring.absarc(0, 0, 4, gap - PI / 2, 1.5 * PI - gap, false)
  ring.absarc(0, 0, 3.05, 1.5 * PI - gap, gap - PI / 2, true)
  form(p, new T.ExtrudeGeometry(ring, { depth: 0.07, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 72 }).rotateX(-PI / 2), surfaceMat(0x0d1830, 'oak', 1, 0.16, 0.0006), 0, top - 0.09, 0)
  for (const r of [3.2, 3.85]) {
    const skirt = form(p, new T.CylinderGeometry(r, r, top - 0.1, 96, 1, true, gap, tau - 2 * gap), panel, 0, top / 2 - 0.05, 0)
    skirt.material.side = T.DoubleSide
  }
  const inlay = finish(0xc79a45, 0.35, 0.75)
  for (const r of [1.25, 1.36, 2.7]) hoop(p, inlay, 0, 0.004, 0, r, 0.012, 'y')
  const seats = range(13, (i) => 0.62 + (i * (tau - 1.24)) / 12)
  const table = node(p, 0, top, 0)
  const tall = node(p, 0, 0.72, 0)
  const flames = []
  const wick = (x, y, z, s, on) => flames.push({ x, y, z, s, on })
  seats.forEach((a, i) => {
    rod(p, inlay, 0.008, [1.36 * sin(a), 0.005, 1.36 * cos(a)], [2.7 * sin(a), 0.005, 2.7 * cos(a)])
    const chief = i === 6
    const c = throne(tall, 4.62 * sin(a), 4.62 * cos(a), a + PI)
    c.traverse((o) => {
      if (o.material?.color?.getHex() === 0x6a2422) o.material.color.setHex(0x173a7c)
    })
    if (chief) {
      c.scale.set(1.35, 1.9, 1.35)
      c.position.y = 0.66
      c.position.z -= 0.2
    }
    // a place each: the agenda, a plate with no name, a small glass of oil, a candle
    const q = node(table, 3.52 * sin(a), 0, 3.52 * cos(a))
    q.rotation.y = a
    slab(q, 0xd8ccb0, 0, 0.003, 0.14, 0.21, 0.003, 0.297)
    for (let j = 0; j < 9; j++) slab(q, 0x4b463c, 0, 0.0052, 0.06 + j * 0.019, 0.14 - 0.03 * (j % 3), 0.0006, 0.003)
    slab(q, gilt, 0, 0.04, -0.14, 0.24, 0.07, 0.012).rotation.x = -0.3
    drum(q, glass, 0.22, 0.055, 0.06, 0.035, 0.11)
    drum(q, finish(0x0a0705, 0.05, 0.2), 0.22, 0.04, 0.06, 0.032, 0.075)
    drum(q, brass, -0.24, 0.012, -0.02, 0.055, 0.024)
    drum(q, 0x1f428c, -0.24, 0.16, -0.02, 0.024, 0.28)
    const at = V(-0.24, 0.3 + top, -0.02).applyAxisAngle(V(0, 1, 0), a)
    // They light two by two, from the door to the head of the table.
    wick(at.x + 3.52 * sin(a), at.y, at.z + 3.52 * cos(a), 1.1, 0.2 + 0.07 * Math.min(i, 12 - i))
  })
  // hundreds of candles along the walls and on the dais, burning when we arrive
  const rand = rng(43)
  const wax = range(150, (i) => {
    const s = i % 2 ? 1 : -1, dais = i > 105
    const x = dais ? (rand() - 0.5) * 5.4 : s * (5.15 - rand() * 0.45), z = dais ? back + 0.6 + rand() * 1.6 : back + 4.6 + rand() * 19
    const h = 0.1 + 0.42 * rand() ** 2, y = dais ? 0.46 : 0
    wick(x, y + h, z, 1, -1)
    return [x, y, z, h]
  })
  instances(p, new T.CylinderGeometry(0.032, 0.036, 1, 14), finish(0xe2d2ac, 0.6), wax.length, (o, i) => {
    const [x, y, z, h] = wax[i]
    o.position.set(x, y + h / 2, z)
    o.scale.y = h
  })
  const fire = instances(p, new T.SphereGeometry(1, 12, 10).translate(0, 0.7, 0), lit(0xffb04e, 1.9), flames.length, () => {})
  fire.castShadow = fire.receiveShadow = fire.frustumCulled = false

  const warm = range(4, (i) => light(p, 0xffa850, 0, 2.6 * sin(PI / 4 + (i * PI) / 2), 1.7, 2.6 * cos(PI / 4 + (i * PI) / 2)))
  // a wheel of brass overhead
  for (const [r, y] of [[2.6, 5.6], [1.5, 6.4]]) hoop(p, gilt, 0, y, 0, r, 0.05, 'y')
  range(8, (i) => {
    const a = (i * tau) / 8
    rod(p, gilt, 0.012, [2.6 * sin(a), 5.6, 2.6 * cos(a)], [1.5 * sin(a), 6.4, 1.5 * cos(a)])
    rod(p, gilt, 0.012, [1.5 * sin(a), 6.4, 1.5 * cos(a)], [0, H, 0])
    oval(p, lit(0xd6e6ff, 1.3), 2.6 * sin(a), 5.72, 2.6 * cos(a), 0.06, 0.09)
  })
  const crown = light(p, 0xc4d8ff, 46, 0, 5.2, 0)
  crown.castShadow = true
  crown.shadow.mapSize.set(1024, 1024)
  crown.shadow.bias = -0.002
  // the corridor we come from
  light(p, 0xa9c6ff, 5, 0, 2.9, 16.6)

  const eyes = path([0, 1.66, 17.2], [0, 1.66, 12.6], [0, 1.66, 8], [0.05, 1.7, 4.4], [0.15, 1.95, 2.6])
  const looks = path([0, 1.7, 4], [0, 1.9, 0], [0, 1.9, -5], [0, 2.6, -9], [0, 3.7, back])
  const o = new T.Object3D()
  return (cam, u, t, beat) => {
    const open = E(u, -0.06, 0.16)
    for (const { leaf, s } of leaves) leaf.rotation.y = s * 1.75 * open
    // Everything but the sign goes out on the last beat, as the bass comes in.
    const out = 1 - E(u, 0.95, 0.985)
    flames.forEach(({ x, y, z, s, on }, i) => {
      const k = (on < 0 ? 1 : E(u, on, on + 0.035)) * out
      o.position.set(x + 0.004 * sin(t * 5 + i), y + 0.01, z)
      o.scale.set(0.013 * s * k, 0.034 * s * k * (1 + 0.16 * sin(t * 11 + i * 7)), 0.013 * s * k)
      o.updateMatrix()
      fire.setMatrixAt(i, o.matrix)
    })
    fire.instanceMatrix.needsUpdate = true
    const swell = 1 + 0.5 * E(u, 0.6, 0.94)
    aura.intensity = mix(4, 26 * swell, out)
    for (const l of sconces) l.intensity = 9 * out
    crown.intensity = 42 * mix(0.04, 1, out)
    halo.material.color.set(0x4f9bff).multiplyScalar(0.8 * out + 0.05)
    sign.material.color.setScalar(0.35 + 0.75 * out)
    warm.forEach((l, i) => (l.intensity = 2 * E(u, 0.22 + 0.1 * (i % 2), 0.6) * out * (1 + 0.06 * sin(t * 12 + i * 3))))
    // One slow step to a beat.
    const k = mix(u, E(u), 0.25)
    const eye = eyes.getPoint(k), step = 1 - E(u, 0.8, 1)
    eye.y -= 0.028 * step * Math.abs(cos(PI * beat))
    eye.x += 0.024 * step * sin(PI * beat)
    shot(cam, eye.toArray(), looks.getPoint(k).toArray(), mix(50, 58, E(u, 0.2, 0.9)), 0.005 * step * sin(PI * beat))
  }
}

const halls = { simhall, solbad, rotunda, styrelse }
export const hall = (env, id) => halls[id]?.(env)
