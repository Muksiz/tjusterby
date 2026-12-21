// Great rooms with nobody in them: Borgå's swimming hall at night, a garden pool on a summer evening, and Näste's board.
import { T, V, E, PI, tau, sin, cos, rng, range, node, slab, oval, drum, rod, hoop, form, light, lit, finish, surfaceMat, bitmap, instances, shot, type, mix, glass, steel, iron, brass, walnut } from '../art/workshop.js'
import { woods } from '../art/weather.js'
import { glaze, pane, column, circle, deck, ribbon, pond, caustics, handrail, dim, sunbeam } from '../art/bath.js'
import { gloss, mood, moon } from '../art/dream.js'
import { nasteLogo } from '../art/nasteLogo.js'
import { throne } from '../art/table.js'
import { spruceGeometry, conifer, ground, birch, pine } from '../art/trees.js'
import { house, logSauna } from '../art/village.js'
import { auto } from '../art/transport.js'
import { skoldvik } from '../art/skoldvik.js'
import { fence, flagpole, shrub } from '../art/kit.js'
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
  // Outside, a summer night: dark grass, a road along the hall with sodium lamps and a car going by, houses with a
  // window or two lit, and the woods, spruce and birch, under the moon.
  const night = rng(61)
  slab(p, finish(0x17241a, 1), 0, low - 0.6, end - 60, 400, 1, 119)
  const road = end - 16
  slab(p, finish(0x1d1f23, 0.6), 0, low - 0.08, road, 400, 0.04, 7)
  for (const z of [road - 3.4, road + 3.4]) slab(p, finish(0x6a6a66, 0.9), 0, low - 0.04, z, 400, 0.08, 0.3)
  for (let x = -120; x < 120; x += 6) slab(p, finish(0xd8d2b8, 0.6), x, low - 0.055, road, 3, 0.005, 0.12)
  slab(p, finish(0x26292c, 0.8), 0, low - 0.07, road + 5.2, 400, 0.04, 2)
  for (let x = -60; x <= 60; x += 24) {
    drum(p, iron, x, low + 4, road - 4.6, 0.07, 8)
    rod(p, iron, 0.04, [x, low + 7.9, road - 4.6], [x, low + 8, road - 2.6])
    const head = slab(p, lit(0xffb35a, 2.2), x, low + 7.92, road - 2.5, 0.5, 0.12, 0.25)
    head.castShadow = false
    light(p, 0xff9a40, 24, x, low + 7.6, road - 2.5)
  }
  const passing = auto(p, 2)
  passing.car.rotation.y = 0
  const beam = new T.SpotLight(0xfff0d0, 60, 40, 0.5, 0.6, 1.4)
  beam.position.set(2.1, 0.65, 0)
  passing.car.add(beam, beam.target)
  beam.target.position.set(12, -0.6, 0)
  for (const [x, z, i, on] of [[-34, -84, 0, true], [-12, -90, 2, false], [14, -86, 1, true], [40, -92, 3, true]]) {
    const h = house(p, x, z, i, on)
    h.position.y = low - 0.1
    h.rotation.y = night() * 0.4 - 0.2
  }
  for (const k of [1, 4, 8])
    instances(p, spruceGeometry(k), conifer, 70, (o) => {
      o.position.set((night() - 0.5) * 160, low - 0.3, end - 52 - night() * 50)
      o.scale.setScalar(4 + night() * 4.5)
      o.rotation.y = night() * tau
      return new T.Color().setScalar(0.45 + 0.3 * night())
    }).castShadow = false
  for (let i = 0; i < 16; i++) {
    const b = birch(p, (night() - 0.5) * 120, end - 48 - night() * 40, 7 + night() * 4)
    b.position.y = low - 0.3
  }
  moon(p, 22, 25, -230, 7, 0xdfe8f4, 0.12, 0x53688c)
  light(p, 0x6f9fd8, 70, 0, 4.5, end + 9)

  const eyes = path([0.9, 1.75, 9.6], [0.35, 1.7, 3.2], [0, 1.68, -2.4], [-0.1, 1.74, -5.6], [-0.2, 1.95, -7.5])
  const looks = path([0, 2.9, 0], [0, 1.9, -8], [0, 0.9, -18], [0.4, -1.3, -24], [1, -2.1, -27])
  return (cam, u, t) => {
    // the car goes by, left to right
    // (u runs over the shot's 4.75 s: from 40 m left to 27 m right of the middle, at about 50 km/h)
    const along = -40 + 67 * u
    passing.car.position.set(along, low - 0.06, road + 1.7)
    passing.spin(along)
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

// A pool in someone's back garden in Finland on a summer evening: tiled blue, a deck of boards round it, the lawn, the
// house beyond with its glazed porch, the log sauna by the birches, the pennant on its pole. The camera glides low over
// the water towards the house.
function solbad(env) {
  const p = env.set('amber', 'none', 26)
  // (the woods beyond the gardens, as the other summer scenes have them; without their ground, which would fill the pool)
  woods(p, rng(31), 70, false)
  mood(env, 'golden', 0.006)
  env.bloom = 0.05
  const tile = glaze(0x6fb8cf, 0.2, { joint: 0.7 })
  const coping = glaze(0xe8e2d4, 0.5, { joint: 0.75, rough: 0.6 })
  const boards = surfaceMat(0x9a7350, 'oak', 1, 0.9, 0.006)
  // the lawn, round the deck; the deck, round the pool
  const square = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => V(x, 0, z))
  deck(p, ground(0x4f6b2a, 0x6f8a3a, 0x9a9a5a), 0, square(-220, 40, 220, -150), [square(-6.2, 1.5, 6.2, -14.5)])
  const top = deck(p, boards, 0.14, square(-6.2, 1.5, 6.2, -14.5), [rounded(4.4, 9.6, 0.7, 0, -6.5)])
  top.receiveShadow = true
  // (the gaps between the boards, stopping at the pool's edge)
  const gap = finish(0x6a4a30, 0.95)
  for (let x = -6.1; x <= 6.1; x += 0.145) {
    if (Math.abs(x) > 2.3) slab(p, gap, x, 0.142, -6.5, 0.012, 0.004, 15.9)
    else for (const [z0, z1] of [[1.5, -1.62], [-11.38, -14.5]]) slab(p, gap, x, 0.142, (z0 + z1) / 2, 0.012, 0.004, z0 - z1)
  }
  slab(p, finish(0x6a4a30, 0.9), 0, 0.07, 1.5, 12.4, 0.14, 0.06)
  // the pool: tiled walls and floor, a stone edge, steps in at the near end, a ladder at the far
  const pool = rounded(4.4, 9.6, 0.7, 0, -6.5)
  ribbon(p, tile, pool, -1.4, 0.14)
  pane(p, tile, 0, -1.4, -6.5, 4.4, 9.6, 'y')
  form(p, new T.TubeGeometry(new T.CatmullRomCurve3(pool.slice(0, -1), true), 240, 0.09, 8, true), coping, 0, 0.16, 0).scale.y = 0.45
  for (let i = 0; i < 3; i++) slab(p, coping, 0, -0.28 - i * 0.3, -2.0 - i * 0.34, 4.2, 0.08, 0.34)
  handrail(p, 1.3, 0.15, -11.1, PI)
  pond(env, p, 0, -0.1, -6.5, 4.6, 9.8, { tint: 0x1d7f97, body: 0.38, swell: 0.6 })
  caustics(env, p, 0, -1.38, -6.5, 4.2, 9.4, 'y', 0.32, 0xd8f6ff)
  for (const s of [-1, 1]) caustics(env, p, s * 2.17, -0.7, -6.5, 9, 1.3, 'x', 0.18, 0xd8f6ff)
  // two loungers and a parasol on the deck, a towel left on one
  for (const [x, z] of [[4.1, -4], [4.1, -7.4]]) {
    const l = node(p, x, 0.14, z)
    slab(l, finish(0xe9e4da, 0.6), 0, 0.32, 0.3, 0.7, 0.06, 1.5)
    const back = slab(l, finish(0xe9e4da, 0.6), 0, 0.55, -0.62, 0.7, 0.06, 0.6)
    back.rotation.x = -0.75
    for (const [a, b] of [[-0.3, 0.9], [0.3, 0.9], [-0.3, -0.5], [0.3, -0.5]]) slab(l, steel, a, 0.15, b, 0.04, 0.3, 0.04)
  }
  slab(p, finish(0x2f6a9a, 0.9), 4.1, 0.51, -3.8, 0.66, 0.02, 0.9)
  const parasol = node(p, 4.6, 0.14, -5.7)
  drum(parasol, finish(0xd9d3c4, 0.5), 0, 1.15, 0, 0.025, 2.3)
  const shade = form(parasol, new T.ConeGeometry(1.5, 0.45, 8, 1, true), finish(0xe7dcc2, 0.9, 0, { side: T.DoubleSide }), 0, 2.2, 0)
  shade.castShadow = true
  // the house, its sauna and garden: Finnish wood, birches, the fence and the pennant
  const home = house(p, 0.5, -23, 2, true)
  home.rotation.y = PI / 2
  // (the rooms behind its windows in the evening: warm walls and a lamp somewhere, not the night's black glass)
  const room = finish(0x8a7458, 0.4, 0, { emissive: 0x6a4a2a, emissiveIntensity: 0.9 })
  home.traverse((o) => {
    if (o.name === 'window' && !o.material.isMeshBasicMaterial) o.material = room
  })
  logSauna(p, -10.5, -12)
  // the neighbours' over the fence
  house(p, -26, -30, 4).rotation.y = PI / 2 + 0.2
  house(p, 27, -36, 1).rotation.y = PI / 2 - 0.15
  const pole = flagpole(p, 8.5, -15, 9)
  fence(p, [-14, 6], [-14, -34], { h: 1.1, m: finish(0xc9c2b2, 0.8) })
  fence(p, [14, 6], [14, -34], { h: 1.1, m: finish(0xc9c2b2, 0.8) })
  for (const [x, z, h] of [[-9, -2, 11], [-12, -7, 13], [-8.5, -17.5, 12], [10.5, -8, 12], [11.5, -2, 10], [-12.5, -24, 14], [9, -26, 13]]) birch(p, x, z, h)
  for (let i = 0; i < 14; i++) pine(p, -30 + i * 4.6 + 2 * sin(i * 3.1), -38 - 3 * cos(i * 2.3), 13 + 4 * sin(i * 1.7))
  for (const [x, z] of [[-6.6, -16], [-3, -19], [6.8, -20], [-7.5, 2.5], [7.8, 1]]) shrub(p, x, z, 0.8)
  const eyes = path([0.9, 1.45, 4.2], [0.4, 1.05, 0.6], [-0.3, 0.9, -3], [-0.6, 1.0, -6])
  const looks = path([0, 0.4, -5], [0, 0.6, -10], [0.3, 1.2, -16], [0.5, 2.2, -23])
  return (cam, u, t) => {
    pole.userData.wave?.(t)
    pole.children.forEach((o) => o.userData.wave?.(t))
    const k = mix(u, E(u), 0.35)
    shot(cam, eyes.getPoint(k).toArray(), looks.getPoint(k).toArray(), 54)
    breathe(cam, t, 1.3)
  }
}
// a rectangle w by d with rounded corners (radius r), centred on (x, z), as a closed line
function rounded(w, d, r, x, z, n = 12) {
  const pts = []
  for (const [cx, cz, a0] of [[w / 2 - r, -d / 2 + r, -PI / 2], [w / 2 - r, d / 2 - r, 0], [-w / 2 + r, d / 2 - r, PI / 2], [-w / 2 + r, -d / 2 + r, PI]])
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((PI / 2) * i) / n
      pts.push(V(x + cx + r * cos(a), 0, z + cz + r * sin(a)))
    }
  pts.push(pts[0].clone())
  return pts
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

// Thirteen empty chairs round a ring, and a candle lit before each of them.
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
  // the end wall, with a tall window either side of the sign (x 3.8 to 5.3, y 1.6 to 6.6)
  const [wx0, wx1, wy0, wy1] = [3.8, 5.3, 1.6, 6.6]
  slab(p, panel, 0, wy0 / 2, back - 0.2, W * 2, wy0, 0.4)
  slab(p, panel, 0, (wy1 + H) / 2, back - 0.2, W * 2, H - wy1, 0.4)
  slab(p, panel, 0, (wy0 + wy1) / 2, back - 0.2, wx0 * 2, wy1 - wy0, 0.4)
  for (const s of [-1, 1]) {
    slab(p, panel, s * (wx1 + W) / 2, (wy0 + wy1) / 2, back - 0.2, W - wx1, wy1 - wy0, 0.4)
    const x = s * (wx0 + wx1) / 2, w = wx1 - wx0, h = wy1 - wy0
    // a gilt frame, a mullion and transoms, and old glass that barely shows
    for (const [dx, dy, fw, fh] of [[0, wy0, w + 0.16, 0.08], [0, wy1, w + 0.16, 0.08], [-w / 2, (wy0 + wy1) / 2, 0.08, h], [w / 2, (wy0 + wy1) / 2, 0.08, h], [0, (wy0 + wy1) / 2, 0.05, h]])
      slab(p, gilt, x + dx, dy, back - 0.02, fw, fh, 0.08)
    for (let k = 1; k < 4; k++) slab(p, gilt, x, wy0 + (h * k) / 4, back - 0.02, w, 0.04, 0.06)
    form(p, new T.PlaneGeometry(w, h), finish(0x1a2840, 0.06, 0.4, { transparent: true, opacity: 0.16, depthWrite: false }), x, (wy0 + wy1) / 2, back - 0.15)
  }
  // Outside, night: Sköldvik far off over dark fields (the game's refinery, art/skoldvik.js, some 250 m away), its flares
  // burning and its work lights strung over the columns and racks. None of it fogged: the room's haze is the room's.
  const outside = node(p, 0, -4, 0)
  const nightSky = bitmap(16, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#02040b')
    grad.addColorStop(0.62, '#0b1428')
    grad.addColorStop(0.8, '#1c2338')
    grad.addColorStop(1, '#0a0d16')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
  })
  const backdrop = form(outside, new T.PlaneGeometry(1800, 700), new T.MeshBasicMaterial({ map: nightSky, fog: false }), 0, 230, -700)
  backdrop.castShadow = false
  const field = form(outside, new T.PlaneGeometry(1800, 700).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0x04060b, fog: false }), 0, 0, -360)
  field.castShadow = false
  const works = node(outside, 30, 0.6, -270)
  const burn = skoldvik(works)
  works.traverse((o) => {
    if (!o.material) return
    for (const m of [o.material].flat()) m.fog = false
  })
  // (its lights: points on its own structures, picked from the model's vertices above the ground, sodium and a few white)
  works.updateMatrixWorld(true)
  const spots = [], v = new T.Vector3(), pick = rng(87)
  works.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes.position) return
    const at = o.geometry.attributes.position
    for (let n = 0; n < Math.min(40, at.count / 30); n++) {
      v.fromBufferAttribute(at, Math.floor(pick() * at.count)).applyMatrix4(o.matrixWorld)
      if (v.y > 2) spots.push(v.x, v.y, v.z)
    }
  })
  const glows = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(spots, 3))
  const tones = new Float32Array(spots.length)
  for (let n = 0; n < tones.length; n += 3) tones.set(pick() < 0.8 ? [1, 0.66, 0.3] : [0.85, 0.9, 1], n)
  glows.setAttribute('color', new T.BufferAttribute(tones, 3))
  p.add(new T.Points(glows, new T.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false })))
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
    const c = throne(tall, 4.62 * sin(a), 4.62 * cos(a), a + PI)
    c.traverse((o) => {
      if (o.material?.color?.getHex() === 0x6a2422) o.material.color.setHex(0x173a7c)
    })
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
    burn(t)
    const open = E(u, -0.06, 0.16)
    for (const { leaf, s } of leaves) leaf.rotation.y = s * 1.75 * open
    flames.forEach(({ x, y, z, s, on }, i) => {
      const k = on < 0 ? 1 : E(u, on, on + 0.035)
      o.position.set(x + 0.004 * sin(t * 5 + i), y + 0.01, z)
      o.scale.set(0.013 * s * k, 0.034 * s * k * (1 + 0.16 * sin(t * 11 + i * 7)), 0.013 * s * k)
      o.updateMatrix()
      fire.setMatrixAt(i, o.matrix)
    })
    fire.instanceMatrix.needsUpdate = true
    const swell = 1 + 0.5 * E(u, 0.6, 0.94)
    // (lit to the end: the cut takes it, not a fade)
    aura.intensity = 26 * swell
    for (const l of sconces) l.intensity = 9
    crown.intensity = 42
    halo.material.color.set(0x4f9bff).multiplyScalar(0.85)
    sign.material.color.setScalar(1.1)
    warm.forEach((l, i) => (l.intensity = 2 * E(u, 0.22 + 0.1 * (i % 2), 0.6) * (1 + 0.06 * sin(t * 12 + i * 3))))
    // One slow step to a beat.
    const k = mix(u, E(u), 0.25)
    const eye = eyes.getPoint(k), step = 1 - E(u, 0.8, 1)
    eye.y -= 0.018 * step * cos(PI * beat) ** 2
    eye.x += 0.024 * step * sin(PI * beat)
    shot(cam, eye.toArray(), looks.getPoint(k).toArray(), mix(50, 58, E(u, 0.2, 0.9)), 0.005 * step * sin(PI * beat))
  }
}

const halls = { simhall, solbad, rotunda, styrelse }
export const hall = (env, id) => halls[id]?.(env)
