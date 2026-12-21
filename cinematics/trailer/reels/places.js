// Places and events from the game: the council's table, the blockade on the E18, the railway cutting, the bridge at
// Sköldvik, and three interiors with nobody in them.
import { mood, tiles, gloss } from '../art/dream.js'
import { throne } from '../art/table.js'
import { tractor, lorry, highway, auto } from '../art/transport.js'
import { trTrain } from '../art/trTrain.js'
import { skoldvik } from '../art/skoldvik.js'
import { cabriolet } from '../art/cabriolet.js'
import { shrub } from '../art/kit.js'
import { ground, conifer, spruceGeometry } from '../art/trees.js'
import { birch, pine, vapor } from '../art/weather.js'
import { glide, breathe } from '../art/lens.js'
import { rain } from '../art/rain.js'
import {
  T,
  V,
  PI,
  tau,
  sin,
  cos,
  E,
  mix,
  rng,
  range,
  node,
  slab,
  drum,
  rod,
  tube,
  form,
  light,
  lit,
  finish,
  surface,
  surfaceMat,
  instances,
  bitmap,
  mist,
  shot,
  type,
  black,
  cream,
  red,
  iron,
  steel,
} from '../art/workshop.js'

const box = new T.BoxGeometry()
// A brown envelope comes down the council's table and stops at the last of five nameplates.
function letters(env) {
  const p = env.set('room', 'inside')
  mood(env, 'pale', 0.05)
  env.scene.fog.color.set(0x14171a)
  env.sky.mesh.visible = false
  env.scene.background = new T.Color(0x0c0e10)
  env.ambient = 0.1
  const wood = surfaceMat(0x3d2417, 'oak', 1, 0.5, 0.0006)
  wood.map.repeat.set(1, 5)
  wood.bumpMap.repeat.set(1, 5)
  wood.opacity = 0.8
  gloss(p, 0, 0, -3.4, 1.5, 8.6, wood, 0x777777)
  for (const s of [-1, 1])
    rod(p, surfaceMat(0x3d2417, 'oak', 1, 0.3), 0.02, [s * 0.75, -0.016, 0.9], [s * 0.75, -0.016, -7.7])
  slab(p, 0x24282b, 0, 1, -9.4, 9, 4, 0.2)
  slab(p, 0x1d2022, -3, 1, -4, 0.2, 4, 12)
  // one tall window at the far end
  slab(p, lit(0xc9d3d8, 0.85), 0.55, 0.95, -9.27, 1.25, 1.7, 0.02)
  for (const x of [-0.08, 0.55, 1.18]) slab(p, 0x1b1d1f, x, 0.95, -9.24, 0.05, 1.75, 0.05)
  slab(p, 0x1b1d1f, 0.55, 1.2, -9.24, 1.3, 0.05, 0.05)
  const day = new T.SpotLight(0xd5e0e8, 22, 14, 0.7, 0.9)
  day.position.set(1.4, 2.6, -7.6)
  day.target.position.set(0, 0, -1)
  day.castShadow = true
  day.shadow.mapSize.set(2048, 2048)
  day.shadow.bias = -0.0003
  p.add(day, day.target)
  light(p, 0xffdcb0, 1.1, -0.5, 0.6, 0.7)
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) throne(p, s * 1.12, 0.1 - 1.35 * i, (-s * PI) / 2)
  const names = ['ORDFÖRANDE', 'LEDAMOT', 'LEDAMOT', 'LEDAMOT', 'LEDAMOT']
  names.forEach((name, i) => {
    const plate = node(p, 0.31, 0.001, -0.06 - 1.05 * i)
    plate.rotation.y = -0.34
    slab(plate, 0xc9c2b2, 0, 0.033, -0.006, 0.25, 0.066, 0.004).rotation.x = -0.24
    const face = type(plate, name, 0.235, 0.05, 0, 0.034, -0.002, '#23211e', '#cfc8b8')
    face.rotation.x = -0.24
    slab(plate, 0xb3ab99, 0, 0.033, -0.024, 0.25, 0.066, 0.004).rotation.x = 0.24
  })
  const cover = node(p)
  const kraft = finish(0x9a7246, 0.95)
  const puffy = surface(40, 30, (u, v) => {
    const a = 1 - (2 * u - 1) ** 8,
      b = 1 - (2 * v - 1) ** 8
    return [(u - 0.5) * 0.235, 0.0015 + 0.0085 * a * b, (v - 0.5) * 0.165]
  })
  form(cover, puffy, kraft)
  slab(cover, kraft, 0, 0.001, 0, 0.235, 0.0016, 0.165)
  // the flap's edge, gummed shut
  for (const s of [-1, 1]) rod(cover, 0x4f3620, 0.0007, [s * 0.113, 0.0052, -0.078], [0, 0.0108, 0.012])
  return (cam, u, t) => {
    const k = 1 - (1 - Math.min(1, u / 0.74)) ** 3
    cover.position.set(0.02 + 0.09 * k, 0.003, -5.4 + 5.46 * k)
    cover.rotation.y = 0.9 - 0.78 * k
    const focus = mix(1.1, 0.62, E(u, 0.1, 0.7))
    shot(cam, [0.06 - 0.03 * u, 0.15 - 0.012 * u, 0.6 - 0.05 * u], [0.12, 0.03, -0.4], 41, 0, focus)
    breathe(cam, t, 0.1)
  }
}

// Morning on the E18. The farmers have parked.
function blockade(env) {
  const p = env.set('morning', 'field', 30)
  mood(env, 'pale', 0.0185)
  env.sky.uniforms.uZenith.value.setHex(0x637e9c)
  env.sky.uniforms.uHorizon.value.setHex(0xc8cfd2)
  env.sky.uniforms.uSunward.value.setHex(0xe2d4bc)
  env.noDOF = true
  env.ambient = 0.44
  env.key.color.setHex(0xffe5c4)
  env.key.intensity = 1.75
  env.key.shadow.radius = 3.2
  highway(p)
  const second = node(p, 0, 0, -11.5)
  highway(second)
  for (const z of [-4.3, -7.2]) {
    slab(p, steel, 0, 0.68, z, 300, 0.3, 0.05)
    instances(p, box, iron, 75, (o, i) => {
      o.position.set(i * 4 - 150, 0.35, z - 0.05)
      o.scale.set(0.09, 0.7, 0.05)
    })
  }
  const gantry = node(p, -9, 0, 0)
  for (const z of [5.2, -5.7]) drum(gantry, steel, 0, 3.4, z, 0.14, 6.8)
  for (const y of [6.1, 6.8]) rod(gantry, steel, 0.07, [0, y, 5.2], [0, y, -5.7])
  for (let i = 0; i < 14; i++)
    rod(gantry, steel, 0.035, [0, i % 2 ? 6.1 : 6.8, 5.2 - i * 0.78], [0, i % 2 ? 6.8 : 6.1, 4.42 - i * 0.78])
  const board = bitmap(1024, 420, (g, w, h) => {
    g.fillStyle = '#0c5c36'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = g.fillStyle = '#e9ece6'
    g.lineWidth = 9
    g.strokeRect(16, 16, w - 32, h - 32)
    g.font = '600 92px Inter'
    g.textBaseline = 'middle'
    g.fillText('Porvoo', 70, 140)
    g.fillText('Borgå', 70, 285)
    g.strokeRect(760, 92, 190, 96)
    g.font = '600 74px Inter'
    g.fillText('E18', 780, 143)
  })
  const sign = form(gantry, new T.PlaneGeometry(6.2, 2.54), finish(0xffffff, 0.5, 0, { map: board }), 0.16, 6.1, 0.4)
  sign.rotation.y = PI / 2
  slab(gantry, iron, 0.08, 6.1, 0.4, 0.08, 2.6, 6.25)
  const lens = finish(0x8f8a80, 0.2, 0.3)
  const crew = range(8, (i) => {
    const row = i < 4 ? 0 : 1
    const { machine, drive } = tractor(p, [2, 1, 4, 0, 5, 3, 1, 2][i])
    machine.position.set(
      -3.4 - 6.6 * row - 0.8 * sin(i * 3),
      0.06,
      3 - (i % 4) * 2.75 - (i % 4 > 2 ? 3.2 : 0) + 0.25 * sin(i * 7),
    )
    machine.rotation.y = 0.16 * sin(i * 5)
    // (their lamps off: it is daytime; the lenses a dull glass, not the model's own glowing one)
    machine.traverse((o) => {
      if (o.material?.isMeshBasicMaterial && Math.abs(o.position.y - 1.437) < 0.01) o.material = lens
    })
    return drive
  })
  for (let i = -7; i < 8; i++) birch(p, i * 9 + 2 * sin(i * 4), 14 + 3 * cos(i * 3), 9 + sin(i))
  for (const x of [-4.2, -10.4]) vapor(env, [x + 1, 2.8, 1.2], 1.3, 0xb9bdbd, 0.035)
  return (cam, u, t) => {
    crew.forEach((drive) => drive(0, 0.26))
    glide(cam, [[15, 1.05, 1.5], [-5, 2.5, -1], 38, 0], [[11, 1.5, 0.6], [-5, 2.75, -1], 38, 0], u)
    breathe(cam, t, 0.6)
  }
}

// The railway cutting, from a camera bolted to the excavator's stick.
function cutting(env) {
  const p = env.set('clear', 'none', 26)
  mood(env, 'sunny', 0.006)
  env.noDOF = true
  const clay = ground(0x4a3524, 0x6a4e36, 0x7d6a52, 3)
  clay.side = T.DoubleSide
  const rand = rng(77)
  // x runs along the line. Floor, slopes and the fields above, in one piece.
  env.key.shadow.normalBias = 0.07
  const height = (x, z) => {
    const face = E(x, 4.2, 10),
      side = E(Math.abs(z + 0.6 * sin(x * 0.2)), 8.5, 17)
    const top = 6.2 + 0.5 * sin(x * 0.07) + 0.3 * sin(z * 0.11)
    const pit = -1.5 * Math.exp(-((x - 4.2) ** 2 / 3.4 + (z * z) / 7))
    const rough = 0.13 * sin(x * 3.1 + z) * sin(z * 2.7 - x) + 0.06 * sin(x * 9 + z * 7)
    return Math.max(face, side) * top + pit + rough * (0.3 + face + side)
  }
  const land = surface(330, 200, (u, v) => {
    const x = 45 - 235 * u,
      z = 75 * (v - 0.5) * (1 + Math.abs(v - 0.5))
    return [x, height(x, z), z]
  })
  form(p, land, clay)
  const turf = ground(0x4c5a2b, 0x6f7a3f, 0x8f8552)
  for (const s of [-1, 1]) slab(p, turf, -70, 6, s * 84, 260, 1.2, 132)
  slab(p, turf, 74, 6, 0, 120, 1.2, 320)
  const spruce = spruceGeometry(2)
  instances(p, spruce, conifer, 420, (o, i) => {
    const s = i % 2 ? 1 : -1
    o.position.set(40 - rand() * 230, 6.3, s * (21 + rand() * 46))
    o.scale.setScalar(7 + 9 * rand())
    o.rotation.y = rand() * 6
    return new T.Color().setScalar(0.8 + 0.5 * rand())
  })
  instances(p, spruce, conifer, 160, (o) => {
    o.position.set(-185 + rand() * 12, 1, (rand() - 0.5) * 150)
    o.scale.setScalar(9 + 8 * rand())
    return new T.Color().setScalar(0.8 + 0.5 * rand())
  })
  // ballast, sleepers and rails run up to where the digging stops
  const stone = surfaceMat(0x7d7a75, 'gravel', 1, 0.97, 0.03)
  stone.map.repeat.set(60, 2)
  slab(p, stone, -103, 0.14, -2.4, 170, 0.42, 3.6)
  instances(p, box, 0x9a968e, 280, (o, i) => {
    o.position.set(-18.5 - i * 0.6, 0.4, -2.4)
    o.scale.set(0.25, 0.14, 2.6)
  })
  for (const s of [-1, 1]) slab(p, steel, -103, 0.55, -2.4 + s * 0.76, 170, 0.15, 0.07)
  for (let i = 0; i < 9; i++) {
    const x = -30 - i * 16
    drum(p, steel, x, 3.4, 1.1, 0.12, 6.8)
    rod(p, steel, 0.05, [x, 6, 1.1], [x, 6.2, -2.6])
    rod(p, steel, 0.04, [x, 6.8, 1.1], [x, 6.2, -2])
  }
  // the machine
  const yellow = finish(0xb9841f, 0.5, 0.1)
  const dig = node(p, 0, 0, 0)
  for (const s of [-1, 1]) {
    slab(dig, iron, 0, 0.464, s * 0.97, 4.11, 0.94, 0.612, 0.292)
    instances(dig, box, black, 19, (o, i) => {
      o.position.set((i - 9) * 0.195, 0.926, s * 0.97)
      o.scale.set(0.16, 0.069, 0.661)
    })
  }
  const upper = node(dig)
  drum(upper, iron, 0, 1.038, 0, 1.1, 0.462)
  slab(upper, yellow, -0.61, 1.546, 0, 3.18, 0.79, 2.44, 0.162)
  slab(upper, 0x28444e, 0.061, 2.61, 0.71, 1.48, 1.75, 1.03, 0.095)
  const boom = node(upper, 0.59, 1.78, -0.31)
  slab(boom, yellow, 1.87, 0, 0, 4, 0.465, 0.4, 0.1)
  rod(boom, steel, 0.07, [0.071, -0.443, 0], [2.4, -0.3, 0])
  const stick = node(boom, 3.68, 0, 0)
  slab(stick, yellow, 1.6, 0, 0, 3.7, 0.36, 0.32, 0.08)
  rod(stick, steel, 0.05, [0.5, 0.34, 0], [3.1, 0.3, 0])
  for (const s of [-1, 1]) tube(stick, black, 0.022, [0.2, 0.24, s * 0.12], [1.6, 0.3, s * 0.16], [3, 0.2, s * 0.1])
  const bucket = node(stick, 3.41, 0, 0)
  const worn = surfaceMat(0x6b645b, 'stucco', 2, 0.6, 0.01)
  // an open scoop: a curved back, two cheeks and five teeth
  const back = surface(24, 2, (u, v) => {
    const a = -0.35 + u * 3.3
    return [0.62 * sin(a) - 0.05, -0.5 - 0.56 * cos(a), (v - 0.5) * 1.3]
  })
  worn.side = T.DoubleSide
  form(bucket, back, worn)
  const cheek = new T.Shape()
  for (let i = 0; i <= 20; i++) {
    const a = -0.35 + (i / 20) * 3.3
    cheek[i ? 'lineTo' : 'moveTo'](0.62 * sin(a) - 0.05, -0.5 - 0.56 * cos(a))
  }
  for (const s of [-1, 1]) form(bucket, new T.ShapeGeometry(cheek), worn, 0, 0, s * 0.65)
  for (let j = -2; j <= 2; j++) slab(bucket, steel, -0.34, -1.1, j * 0.28, 0.34, 0.07, 0.11).rotation.z = 0.3
  const lump = (parent, r, seed, w = 1) => {
    const g = new T.SphereGeometry(1, 48, 32),
      a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)]
      const f = 1 + 0.16 * sin(x * 4 + seed) * cos(z * 5) + 0.08 * sin(y * 11 + z * 9) + 0.05 * sin(x * 19 + z * 17)
      a.setXYZ(i, x * f, y * f, z * f)
    }
    g.computeVertexNormals()
    const m = form(parent, g, surfaceMat(0x5b4330, 'earth', 2, 0.98, 0.05))
    m.scale.set(r, r * 0.8, r * w)
    return m
  }
  const load = lump(bucket, 0.5, 3, 1.15)
  load.position.set(0.02, -0.55, 0)
  // trucks wait in a row beside the track
  const fleet = range(5, (i) => {
    const { truck, bed } = lorry(p, true)
    truck.position.set(-3.2 - 12.5 * i, 0.02, 5.2 - 0.3 * i)
    truck.rotation.y = PI
    return { truck, bed }
  })
  const heap = lump(fleet[0].bed, 1, 8)
  heap.position.set(2.9, 0.75, 0)
  for (let i = 1; i < 3; i++) {
    const h = lump(fleet[i].bed, 1, i * 4)
    h.scale.set(2.2, 0.7, 0.95)
    h.position.set(2.9, 1.2, 0)
  }
  const crumbs = range(130, (i) => {
    const c = lump(p, 0.04 + 0.08 * ((i * 0.618) % 1), i)
    c.visible = false
    return c
  })
  const tip = V(),
    aim = V()
  return (cam, u) => {
    const lift = E(u, 0.12, 0.46),
      slew = E(u, 0.24, 0.66),
      pour = E(u, 0.68, 0.8)
    boom.rotation.z = mix(0.06, 0.93, lift)
    stick.rotation.z = mix(-1.55, -1.42, lift)
    bucket.rotation.z = mix(1.05, 0.55, E(u, 0, 0.2)) - 1.25 * pour + mix(0, -0.06, lift)
    upper.rotation.y = -slew * (PI - 0.98) * 1.0
    load.scale.setScalar(0.5 * E(u, 0.02, 0.14) * (1 - pour) + 0.001)
    heap.scale.set(1.5 + 0.6 * pour, 0.25 + 0.5 * pour, 0.95)
    p.updateMatrixWorld(true)
    bucket.getWorldPosition(tip)
    const a = upper.rotation.y,
      dx = cos(a),
      dz = -sin(a)
    crumbs.forEach((c, i) => {
      const age = (u - 0.68 - 0.12 * ((i * 0.618) % 1)) * 4.07
      c.visible = age > 0 && age < 0.62
      if (!c.visible) return
      c.position.set(
        tip.x + dx * 0.2 + 0.5 * sin(i * 2.4) * (0.5 + age),
        tip.y - 0.9 - 4.9 * age * age - 0.4 * age,
        tip.z + dz * 0.2 + 0.5 * cos(i * 3.1) * (0.5 + age),
      )
      c.rotation.set(i + age * 4, i, age * 3)
    })
    // Beside the boom, level with the bucket: first down into the pit, then out over the line.
    const back = mix(3.1, 4.3, lift),
      side = mix(1.3, 2, lift)
    const eye = [
      tip.x - dx * back - dz * side,
      Math.max(0.7, tip.y + mix(1.3, 0.75, lift)),
      tip.z - dz * back + dx * side,
    ]
    aim.set(tip.x + dx * mix(0.4, 9, lift), tip.y + mix(-1.1, -0.9, lift) - 0.9 * pour, tip.z + dz * mix(0.4, 9, lift))
    shot(cam, eye, aim.toArray(), 60, 0.04 * sin(u * PI))
  }
}

// The driver in a convertible crosses the bridge. Sköldvik lies on the other side of the water.
function drift(env) {
  const p = env.set('amber', 'sea', 14, 430)
  mood(env, 'golden', 0.0024)
  const U = env.sky.uniforms
  U.uZenith.value.setHex(0x3f5e84)
  U.uHorizon.value.setHex(0xd4b68c)
  U.uSunward.value.setHex(0xeab576)
  U.uGlow.value.setHex(0xd68c48).multiplyScalar(0.22)
  env.ambient = 0.46
  env.key.color.setHex(0xffcfa0)
  env.key.intensity = 2.6
  env.noDOF = true
  const deck = 8
  const concrete = ground(0x77746e, 0x8d8a83, 0x9a968d, 2.4)
  const asphalt = finish(0x34363a, 0.58, 0.08)
  slab(p, concrete, 0, deck - 0.75, 0, 340, 0.5, 10.6)
  slab(p, concrete, 0, deck - 1.7, 0, 340, 1.6, 4.6)
  slab(p, asphalt, 0, deck - 0.46, 0, 340, 0.12, 8.6)
  for (const s of [-1, 1]) {
    slab(p, concrete, 0, deck - 0.36, s * 4.75, 340, 0.3, 0.95)
    slab(p, cream, 0, deck - 0.396, s * 3.7, 340, 0.006, 0.12)
    for (const y of [0.3, 0.62, 0.98]) slab(p, steel, 0, deck + y - 0.2, s * 5.05, 340, 0.06, 0.06)
    instances(p, box, steel, 170, (o, i) => {
      o.position.set(2 * i - 170, deck + 0.28, s * 5.05)
      o.scale.set(0.07, 1.05, 0.07)
    })
  }
  instances(p, box, cream, 34, (o, i) => {
    o.position.set(i * 10 - 170, deck - 0.396, 0)
    o.scale.set(3, 0.006, 0.12)
  })
  for (let i = -5; i <= 5; i++) {
    slab(p, concrete, i * 30, deck / 2 - 1.2, 0, 1.5, deck + 1, 5.2, 0.3)
    slab(p, concrete, i * 30, 0.2, 0, 3.4, 1.2, 7.4, 0.4)
  }
  for (let i = -8; i <= 8; i++) {
    const x = i * 20 + 6
    drum(p, steel, x, deck + 3.9, -5.15, 0.07, 8.2)
    tube(p, steel, 0.05, [x, deck + 7.9, -5.15], [x, deck + 8.3, -4.7], [x, deck + 8.4, -3.2])
    slab(p, iron, x, deck + 8.38, -3, 0.2, 0.08, 0.7)
  }
  // Sköldvik, far off on its own low shore, with the forest behind it
  const bank = node(p, 10, 0.6, -300)
  const rand = rng(387)
  const turf = ground(0x33421b, 0x73853a, 0x9a8b55)
  // Keep the tank farm level. Roll the forest down to an irregular waterline on either side.
  const shore = (x) => 141 + 11 * sin(x * 0.049) + 4 * sin(x * 0.18) + 2 * cos(x * 0.38)
  const height = (x, z) => {
    const hills = Math.max(E(Math.abs(x), 188, 254), E(-z, 105, 163))
    const y = hills * (6 + 4 * sin(x * 0.065 + z * 0.09) + 2 * cos(z * 0.17))
    return mix(y - 0.05, -2, E(z - shore(x), -14 - 29 * hills, 11))
  }
  form(bank, surface(360, 96, (u, v) => {
    const x = 1020 * u - 510, z = 365 * v - 185
    return [x, height(x, z), z]
  }), turf).castShadow = false
  instances(bank, spruceGeometry(3), conifer, 1550, (o, i) => {
    const x = i < 520 ? 510 * rand() - 255 : (i % 2 ? 1 : -1) * (193 + 310 * rand())
    const z = i < 520 ? -110 - 68 * rand() : -145 + (shore(x) + 128) * rand()
    o.position.set(x, height(x, z) - 0.6, z)
    o.scale.setScalar(6 + 11 * rand())
    o.rotation.y = tau * rand()
    return new T.Color().setScalar(0.7 + 0.6 * rand())
  }).castShadow = false
  // Small grass-covered skerries with lower scrub around the water's edge.
  for (const [x, z, w] of [[-62, -38, 9], [58, -46, 7], [-24, -60, 5], [75, -28, 6]]) {
    const island = node(p, x, 0, z)
    const rise = (a, b) => 1.36 - 1.7 * (a * a + b * b) + 0.17 * sin(7 * a + z) * cos(5 * b)
    form(island, surface(28, 22, (u, v) => {
      const a = 2 * u - 1, b = 2 * v - 1
      return [a * w, rise(a, b), b * w * 0.68]
    }), turf)
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.27, b = rand() * 0.7 - 0.35
      const tree = i === 1 ? pine : birch
      tree(island, a * w, b * w * 0.68, 3 + 5 * rand()).position.y = rise(a, b) - 0.16
    }
    for (let i = 0; i < 13; i++) {
      const a = 0.68 * sin(i * 2.4), b = 0.67 * cos(i * 2.4)
      shrub(island, a * w, b * w * 0.68, 0.7 + rand(), 0x52722b, rise(a, b) - 0.18)
    }
  }
  const burn = skoldvik(bank)
  env.far = 720
  const smoke = range(26, () => mist(p, 0x8f8a86, 0, 0, 0, 1, 1, 0.1))
  const { car, spin, drive } = cabriolet(p)
  // The sun's shadow covers only the set's 14 m around its middle, and the car crosses 110 m: the light goes along with
  // it, or the seats' shadow would switch on as the car drove into that square. It moves in whole shadow texels, so
  // the shadows' edges hold still.
  const sun = env.key.position.clone(), texel = (2 * 14) / env.key.shadow.mapSize.x
  return (cam, u, t) => {
    const x = (car.position.x = (u - 0.5) * 110)
    const follow = Math.round(x / texel) * texel
    env.key.position.set(sun.x + follow, sun.y, sun.z)
    env.key.target.position.set(follow, 0, 0)
    car.position.y = deck - 0.4 + 0.004 * cos(t * 19) + 0.008 * sin(t * 4)
    car.position.z = 1.9
    spin(x)
    burn(t)
    smoke.forEach((m, i) => {
      const a = (i / 26 + t * 0.03) % 1
      m.position.set(-136 + 60 * a, 36 + 24 * a ** 0.7, -306)
      m.scale.setScalar(3 + 15 * a)
      m.material.opacity = 0.11 * (1 - a) * Math.min(1, a * 8)
    })
    // He turns his head a little towards Sköldvik across the water, away from the camera.
    drive(t, 0.8 * sin(PI * E(u, 0.12, 0.66)) ** 0.7, 0.03 * E(u, 0.12, 0.4))
    // Linger by the window, then crane out to the whole bay.
    if (u < 0.5) shot(cam, [x + 3.1 - 4 * u, 9.12, 4.35 + u], [x, 8.74, 2.1], 34)
    else {
      // Give the car room above the lower matte while the refinery comes into view.
      const k = E(u, 0.43, 1.08)
      shot(cam, [x + 2 - 16 * k, 10 + 10 * k, 15 + 23 * k], [x - 3, 9.25 + 1.25 * k, -8 - 20 * k], 42)
    }
  }
}

// Platform 1 at Tjusterby C, under the ground. The escalators run, nobody waits, and the 22:16 comes in.
function station(env) {
  const p = env.set('room', 'inside')
  mood(env, 'pale', 0.013)
  env.scene.fog.color.set(0xbac4c6)
  env.ambient = 0.34
  env.noDOF = true
  const pale = 0xd5d2c6
  const stone = finish(0x98958b, 0.28, 0.06)
  stone.opacity = 0.68
  gloss(p, -0.2, 0, -24, 7.6, 76, stone, 0x9ca4a8)
  for (let i = 0; i < 64; i++) slab(p, 0x8d8a80, -0.2, 0.004, 12 - i * 1.2, 7.6, 0.001, 0.008)
  for (let i = -3; i <= 3; i++) slab(p, 0x8d8a80, i * 1.2, 0.004, -24, 0.008, 0.001, 76)
  // the platform edge and the track
  slab(p, 0xc9a13a, 2.95, 0.006, -24, 0.3, 0.004, 76)
  instances(p, new T.SphereGeometry(0.014, 8, 6), 0xb58f30, 1800, (o, i) => {
    o.position.set(2.84 + (i % 4) * 0.072, 0.006, 8 - Math.floor(i / 4) * 0.075)
  })
  slab(p, 0xd9d6cc, 3.45, -0.06, -24, 0.3, 0.14, 76)
  slab(p, 0x55534e, 5.4, -1.1, -24, 4.2, 0.1, 76)
  slab(p, 0x7b7871, 3.6, -0.6, -24, 0.06, 1.1, 76)
  for (const x of [4.65, 6.1]) slab(p, steel, x, -0.92, -24, 0.07, 0.14, 76)
  instances(p, box, 0x8c8880, 110, (o, i) => {
    o.position.set(5.4, -1.02, 12 - i * 0.68)
    o.scale.set(2.5, 0.1, 0.24)
  })
  tiles(p, 0xa9bdb8, 7.5, 1.6, -24, 76, 5.4, 'x', 0.2)
  tiles(p, 0xc9c9bd, -4, 1.9, -24, 76, 3.8, 'x', 0.2)
  for (const z of [4, -14, -32]) {
    type(p, 'TJUSTERBY C', 3.6, 0.62, 7.44, 2.1, z, '#f2f2ec', '#1d4b80').rotation.y = -PI / 2
    type(p, 'TJUSTERBY C', 2.6, 0.45, -3.96, 2.2, z - 6, '#f2f2ec', '#1d4b80').rotation.y = PI / 2
  }
  // a vaulted ceiling with a band of light along it
  const vault = surface(60, 2, (u, v) => {
    const a = PI * u
    return [1.75 - 5.8 * cos(a), 3.5 + 1.5 * sin(a), 14 - 76 * v]
  })
  form(p, vault, finish(0xb9b6ab, 0.95)).material.side = T.DoubleSide
  for (let i = 0; i < 13; i++) {
    const z = 10 - i * 5.8
    slab(p, lit(0xfff6e4, 1), -1.4, 4.28, z - 2.9, 0.34, 0.05, 4.4)
    slab(p, iron, -1.4, 4.33, z - 2.9, 0.42, 0.06, 4.5)
    if (i < 9) light(p, 0xfff0d6, 3.4, -1.1, 3.9, z - 2.9)
  }
  for (let i = 0; i < 11; i++) {
    const z = 7 - i * 5.8
    drum(p, 0xbab7ac, -2.35, 2.2, z, 0.23, 4.4)
    drum(p, steel, -2.35, 0.09, z, 0.25, 0.18)
  }
  for (const z of [1.2, -10.4, -22]) {
    const bench = node(p, -3.35, 0, z)
    for (let i = 0; i < 5; i++) slab(bench, 0x8a6642, -0.16 + i * 0.09, 0.45, 0, 0.07, 0.035, 2.2)
    for (let i = 0; i < 3; i++) slab(bench, 0x8a6642, -0.28, 0.58 + i * 0.12, 0, 0.035, 0.08, 2.2)
    for (const s of [-0.8, 0.8]) slab(bench, iron, -0.03, 0.22, s, 0.4, 0.44, 0.04)
  }
  // a departure board and a station clock
  const info = bitmap(1024, 360, (g) => {
    g.fillStyle = '#10151b'
    g.fillRect(0, 0, 1024, 360)
    g.fillStyle = '#e9c46a'
    g.font = '500 62px Inter'
    g.textBaseline = 'middle'
    ;[
      ['1', 'Helsingfors', '22:16'],
      ['1', 'Kotka', '22:46'],
      ['1', 'Lovisa', '23:16'],
    ].forEach((row, i) => [60, 190, 820].forEach((x, k) => g.fillText(row[k], x, 80 + i * 100)))
  })
  const boards = node(p, 0.6, 3.05, -5.2)
  slab(boards, iron, 0, 0, -0.06, 2.5, 0.92, 0.12)
  form(boards, new T.PlaneGeometry(2.4, 0.84), new T.MeshBasicMaterial({ map: info, color: 0xd9d9d9 }), 0, 0, 0.006)
  for (const s of [-1, 1]) rod(boards, iron, 0.018, [s * 0.9, 0.4, -0.06], [s * 0.9, 1.7, -0.06])
  const clock = node(p, -0.95, 3.1, -5.2)
  drum(clock, iron, 0, 0, -0.05, 0.31, 0.1, 'z')
  drum(clock, 0xefece2, 0, 0, 0.002, 0.28, 0.01, 'z')
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    slab(clock, black, 0.24 * sin(a), 0.24 * cos(a), 0.01, 0.014, 0.05, 0.003).rotation.z = -a
  }
  rod(clock, iron, 0.016, [0, 0.3, -0.05], [0, 1.6, -0.05])
  const hand = (turn, l, w) => {
    const h = node(clock, 0, 0, 0.016)
    slab(h, black, 0, l * 0.42, 0, w, l, 0.003)
    h.rotation.z = -turn * tau
    return h
  }
  hand(10.22 / 12, 0.15, 0.02)
  hand(13 / 60, 0.23, 0.013)
  const second = node(clock, 0, 0, 0.022)
  slab(second, red, 0, 0.09, 0, 0.006, 0.28, 0.002)
  // Where the platform ends the track goes on into the rock, round a bend, lamp after lamp.
  const mouth = -62, mid = 5.45, half = 1.95, spring = 2.5
  const rock = new T.Shape()
  rock.moveTo(-4.2, -1.2)
  rock.lineTo(7.7, -1.2)
  rock.lineTo(7.7, 5.2)
  rock.lineTo(-4.2, 5.2)
  const bore = new T.Path()
  bore.moveTo(mid - half, -1.15)
  bore.lineTo(mid - half, spring)
  bore.absarc(mid, spring, half, PI, 0, true)
  bore.lineTo(mid + half, -1.15)
  rock.holes.push(bore)
  form(p, new T.ShapeGeometry(rock, 32), finish(0x8f928c, 0.9), 0, 0, mouth)
  // (the station's pale haze stops at the mouth)
  const dim = (c, r = 0.9, m = 0) => finish(c, r, m, { fog: false, side: T.DoubleSide })
  const bend = (d) => mid - 0.0032 * d * d
  const lining = [[-1, -1.15], [-1, 0.2], [-1, spring], ...range(13, (i) => [-cos((i + 1) * PI / 14), spring + half * sin((i + 1) * PI / 14)]), [1, spring], [1, 0.2], [1, -1.15]]
  form(p, surface(lining.length - 1, 60, (a, b) => {
    const [x, y] = lining[Math.round(a * (lining.length - 1))]
    return [bend(110 * b) + half * x, y, mouth - 110 * b]
  }), dim(0x4a4c4a))
  form(p, surface(1, 60, (a, b) => [bend(110 * b) + half * (2 * a - 1), -1.06, mouth - 110 * b]), dim(0x2c2b29))
  const run = (x, y) => range(23, (i) => [bend(i * 5) + x, y, mouth + 0.2 - i * 5])
  for (const x of [-0.8, 0.65]) tube(p, dim(0x9aa0a2, 0.3, 0.7), 0.05, ...run(x, -0.9))
  instances(p, box, dim(0x55524c), 150, (o, i) => {
    const d = i * 0.68
    o.position.set(bend(d) - 0.05, -1.01, mouth - d)
    o.scale.set(2.5, 0.1, 0.24)
  })
  range(12, (i) => {
    const d = 4 + i * 8
    const glow = lit(0xffd9a0, 1.1)
    glow.fog = false
    slab(p, glow, bend(d) + half - 0.08, 1.5, mouth - d, 0.06, 0.14, 0.5)
    if (i < 5) light(p, 0xffc98a, 5, bend(d) + half - 0.5, 1.5, mouth - d)
  })
  const { train, cars } = trTrain(p, { wires: false })
  const beam = light(train, 0xfff0d0, 26, 2.5, 0.8, 0)
  for (const z of [-12, -28, -44]) light(p, 0xf2f4ea, 9, 2.6, 3.6, z)
  // the nose at z; each car follows the track round the bend
  const trackAt = (z) => (z > mouth ? mid - 0.075 : bend(mouth - z) - 0.075)
  const pull = (z) => {
    for (const car of cars) {
      car.userData.back ??= car.position.x
      const at = z + car.userData.back,
        half = car.userData.half
      const x0 = trackAt(at + half), x1 = trackAt(at - half)
      car.position.set(at, -0.5, -(x0 + x1) / 2)
      car.rotation.y = Math.atan2(x0 - x1, 2 * half)
    }
    beam.position.set(z + 2.5, 0.8, -trackAt(z))
  }
  train.rotation.y = -PI / 2
  train.position.y = -0.85
  // three escalators up to the daylight
  const rise = node(p, -0.2, 0, -27)
  const treads = range(3, (k) => {
    const x = (k - 1) * 1.5
    for (const s of [-1, 1]) {
      const wall = new T.Shape()
      wall.moveTo(0.9, 0)
      wall.lineTo(0.9, 0.92)
      wall.lineTo(-0.2, 0.95)
      wall.lineTo(-12, 7.75)
      wall.lineTo(-12, 6.6)
      wall.lineTo(0, 0)
      const g = new T.ExtrudeGeometry(wall, { depth: 0.12, bevelEnabled: false }).rotateY(-PI / 2)
      form(rise, g, finish(0xa9aca9, 0.35, 0.7), x + s * 0.56 + 0.06, 0, 0)
      tube(rise, black, 0.045, [x + s * 0.56, 0.96, 0.85], [x + s * 0.56, 1.02, -0.2], [x + s * 0.56, 7.82, -12])
    }
    return instances(rise, box, 0x5b5e5f, 44, (o) => o.position.set(x, 0, 0))
  })
  treads.forEach((m) => (m.frustumCulled = false))
  slab(rise, lit(0xeef1ea, 0.95), 0, 7.2, -13, 8, 8, 0.1)
  for (const s of [-1, 1]) slab(rise, pale, s * 2.9, 4, -7, 1.2, 9, 15)
  light(rise, 0xe9f0f2, 14, 0, 6.6, -9)
  const o = new T.Object3D()
  return (cam, u, t) => {
    second.rotation.z = -(Math.floor(t) / 60) * tau
    // Enter mid-arrival with the nose in the same part of the frame as the painted Pendolino.
    // Keep the original braking curve all the way to the stop beyond the camera.
    const arrival = mix(0.35, 1, u)
    pull(mix(-40, 12, 1 - (1 - arrival) ** 1.7))
    treads.forEach((mesh, k) => {
      const way = k === 1 ? -1 : 1
      for (let i = 0; i < 44; i++) {
        const s = (((i / 44 + (way * t * 0.5) / 13.5) % 1) + 1) % 1
        const run = s * 12.6
        o.position.set((k - 1) * 1.5, Math.max(0, (run - 0.5) * 0.567) - 0.12, 0.6 - run)
        o.scale.set(1, 0.26, 0.3)
        o.updateMatrix()
        mesh.setMatrixAt(i, o.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    })
    glide(cam, [[1.5, 1.5, 7.5], [0.5, 1.85, -12], 46, 0], [[0.9, 1.55, 3.4], [0.2, 1.95, -16], 43, 0], E(arrival, -0.2, 1.2))
    breathe(cam, t, 0.5)
  }
}

// The ice rink after the last session. Fresh ice, all the lights on.
function rink(env) {
  const p = env.set('room', 'inside')
  mood(env, 'pale', 0.009)
  env.scene.fog.color.set(0xb4bfc4)
  env.noDOF = true
  const L = 60,
    W = 28,
    R = 8
  const outline = (grow = 0) => {
    const pts = []
    for (const [cx, cz, a0] of [
      [W / 2 - R, -L / 2 + R, 0],
      [-W / 2 + R, -L / 2 + R, 1],
      [-W / 2 + R, L / 2 - R, 2],
      [W / 2 - R, L / 2 - R, 3],
    ])
      for (let i = 0; i <= 14; i++) {
        const a = (a0 + i / 14) * (PI / 2)
        pts.push([cx + (R + grow) * cos(a), cz - (R + grow) * sin(a)])
      }
    return pts
  }
  const paint = bitmap(1400, 3000, (g, w, h) => {
    const k = 50
    g.fillStyle = '#dfe8ec'
    g.fillRect(0, 0, w, h)
    const bar = (z, c, t) => {
      g.fillStyle = c
      g.fillRect(0, (z + 30) * k - (t * k) / 2, w, t * k)
    }
    bar(-26, '#b5423c', 0.1)
    bar(26, '#b5423c', 0.1)
    bar(-8, '#3d62a0', 0.32)
    bar(8, '#3d62a0', 0.32)
    bar(0, '#b5423c', 0.32)
    const ring = (x, z, r, c) => {
      g.strokeStyle = g.fillStyle = c
      g.lineWidth = 4
      g.beginPath()
      g.arc((x + 14) * k, (z + 30) * k, r * k, 0, tau)
      g.stroke()
      g.beginPath()
      g.arc((x + 14) * k, (z + 30) * k, 0.28 * k, 0, tau)
      g.fill()
    }
    ring(0, 0, 4.5, '#3d62a0')
    for (const x of [-7, 7]) for (const z of [-20, 20]) ring(x, z, 4.5, '#b5423c')
    for (const s of [-1, 1]) {
      g.fillStyle = '#a9c9dc'
      g.beginPath()
      g.arc(14 * k, (s * 26 + 30) * k, 1.8 * k, s > 0 ? PI : 0, s > 0 ? tau : PI)
      g.fill()
    }
    // long, overlapping passes of the resurfacer
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.1)' : 'rgba(90,120,140,0.05)'
      g.fillRect(i * 160, 0, 160, h)
    }
  })
  const ice = finish(0xffffff, 0.16, 0, { map: paint })
  ice.opacity = 0.7
  gloss(p, 0, 0, 0, W, L, ice, 0xb0b8bc)
  slab(p, 0x6b6f70, 0, -0.1, 0, 60, 0.1, 96)
  const edge = outline()
  const strip = (y0, y1, grow, m) => {
    const pts = outline(grow),
      g = surface(pts.length, 1, (u, v) => {
        const [x, z] = pts[Math.round(u * pts.length) % pts.length]
        return [x, mix(y0, y1, v), z]
      })
    const s = form(p, g, m)
    s.material.side = T.DoubleSide
    return s
  }
  strip(0, 1.1, 0.02, finish(0xe3e5e2, 0.4))
  strip(0.01, 0.24, 0, finish(0xc2a03c, 0.45))
  strip(1.08, 1.16, -0.01, finish(0x8f2f2a, 0.45))
  const pane = finish(0xc9dde2, 0.04, 0, { transparent: true, opacity: 0.1, depthWrite: false })
  strip(1.16, 2.9, 0.05, pane).castShadow = false
  edge.forEach(([x, z], i) => i % 5 === 0 && slab(p, steel, x, 2, z, 0.05, 1.75, 0.05))
  const stair = (z) => range(16, (i) => i * 4 - 30).some((a) => Math.abs(a - z) < 0.45)
  for (const s of [-1, 1]) {
    for (let r = 0; r < 9; r++) {
      slab(p, 0x84878a, s * (17.2 + r * 0.95), 0.35 + r * 0.42, 0, 0.95, 0.9 + r * 0.02, 70)
      instances(p, box, r < 3 ? 0x2d4a70 : 0x7a2a28, 130, (o, i) => {
        const z = i * 0.52 - 33.8
        // No seats in the aisles: those go under the floor.
        o.position.set(s * (17.35 + r * 0.95), stair(z) ? -9 : 1.04 + r * 0.42, z)
        o.scale.set(0.4, 0.06, 0.45)
      })
      instances(p, box, r < 3 ? 0x2d4a70 : 0x7a2a28, 130, (o, i) => {
        const z = i * 0.52 - 33.8
        o.position.set(s * (17.6 + r * 0.95), stair(z) ? -9 : 1.3 + r * 0.42, z)
        o.scale.set(0.06, 0.5, 0.45)
      })
    }
    slab(p, 0x8f9596, s * 26.4, 5, 0, 0.3, 12, 96)
  }
  for (const s of [-1, 1]) slab(p, 0x9aa0a1, 0, 5, s * 43, 60, 12, 0.3)
  // glued timber arches and rows of lamps
  const timber = surfaceMat(0xa5824f, 'oak', 3, 0.7)
  for (let i = 0; i < 10; i++) {
    const z = i * 8 - 36
    const arch = form(p, new T.TorusGeometry(27, 0.28, 8, 60, PI), timber, 0, 4.6, z)
    arch.scale.set(1, 0.27, 2)
    for (const x of [-15, -8, 0, 8, 15]) {
      slab(p, lit(0xf6f8f2, 1), x, 9.6 - 0.011 * x * x, z + 4, 1.1, 0.05, 1.6)
      slab(p, iron, x, 9.66 - 0.011 * x * x, z + 4, 1.2, 0.08, 1.7)
    }
    if (i < 8) light(p, 0xf2f6f6, 34, 0, 8.4, i * 8 - 28)
  }
  const roof = surface(40, 1, (u, v) => [-27 * cos(PI * u), 4.9 + 7.4 * sin(PI * u), 48 - 96 * v])
  form(p, roof, finish(0xb9beba, 0.9)).material.side = T.DoubleSide
  const cube = node(p, 0, 7.1, 0)
  slab(cube, iron, 0, 0, 0, 3.6, 1.7, 3.6, 0.06)
  const score = bitmap(1024, 460, (g) => {
    g.fillStyle = '#0d1114'
    g.fillRect(0, 0, 1024, 460)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#c9cfd0'
    g.font = '500 58px Inter'
    g.fillText('TJUSTERBY', 270, 80)
    g.fillText('GÄSTER', 770, 80)
    g.fillStyle = '#e0a94a'
    g.font = '600 190px Inter'
    g.fillText('0', 270, 240)
    g.fillText('0', 770, 240)
    g.font = '600 92px Inter'
    g.fillText('20:00', 512, 390)
  })
  for (let i = 0; i < 4; i++) {
    const side = node(cube)
    side.rotation.y = (i * PI) / 2
    form(side, new T.PlaneGeometry(3.3, 1.48), new T.MeshBasicMaterial({ map: score, color: 0xcccccc }), 0, 0, 1.81)
  }
  for (const s of [-1, 1]) {
    const goal = node(p, 0, 0, s * 26)
    for (const x of [-0.91, 0.91]) drum(goal, red, x, 0.61, 0, 0.03, 1.22)
    rod(goal, red, 0.03, [-0.91, 1.22, 0], [0.91, 1.22, 0])
    tube(
      goal,
      red,
      0.02,
      [-0.91, 0.03, 0],
      [-1, 0.03, s * 0.9],
      [0, 0.03, s * 1.1],
      [1, 0.03, s * 0.9],
      [0.91, 0.03, 0],
    )
    const net = finish(0xe3e6e6, 0.9)
    for (let i = 0; i < 15; i++) {
      const x = -0.91 + i * 0.13
      rod(goal, net, 0.004, [x, 1.22, 0], [x, 0.9, s * 0.5])
      rod(goal, net, 0.004, [x, 0.9, s * 0.5], [x, 0.03, s * 1.02])
    }
    for (let i = 0; i < 9; i++)
      rod(goal, net, 0.004, [-0.95, 0.1 + i * 0.1, s * (1 - i * 0.055)], [0.95, 0.1 + i * 0.1, s * (1 - i * 0.055)])
  }
  const puck = drum(p, 0x17181a, 0.35, 0.016, 6.2, 0.038, 0.026)
  return (cam, u, t) => {
    puck.position.z = 6.2
    glide(cam, [[1.6, 0.34, 9.6], [0, 1.6, -8], 46, 0], [[0.2, 1.15, 5.8], [0, 2.9, -12], 48, 0], E(u, -0.1, 1.1))
    breathe(cam, t, 0.4)
  }
}

// Kungsporten's car park after closing time, in the blue hour.
function carpark(env) {
  const p = env.set('blue', 'field', 30, 120)
  mood(env, 'late', 0.006)
  const U = env.sky.uniforms
  U.uZenith.value.set(0x101c36)
  U.uHorizon.value.set(0x525e7c)
  U.uSunward.value.set(0xb68070)
  env.scene.fog.color.set(0x3c4762)
  env.ambient = 0.34
  env.noDOF = true
  env.key.intensity = 0
  const wet = finish(0x2c2f35, 0.36, 0.08)
  wet.opacity = 0.81
  gloss(p, 0, 0.02, -2, 84, 46, wet, 0x949cb0)
  const line = finish(0xb9bab4, 0.7)
  for (const z of [4.5, -7.5])
    for (let i = -14; i <= 14; i++) {
      slab(p, line, i * 2.7, 0.028, z, 0.1, 0.004, 9.6)
      if (i === -14) slab(p, line, 0, 0.028, z, 75.6, 0.004, 0.1)
    }
  const stores = [
    [-16, 21, 9, 0xe9e6df, '#d63f2e', 'KORVKUNGEN'],
    [5, 19, 8.2, 0xd9d2c4, '#2f6fb3', 'BYGG-BOSSE'],
    [22, 13, 6.8, 0xe4e7ea, '#1f3f8f', 'MOTONET'],
  ]
  for (const [x, w, h, wall, paint, name] of stores) {
    const s = node(p, x, 0, -24)
    // The game's storefronts (src/assets/buildings/kungsporten.js): a plain box, a fascia from end to end, a canopy.
    // Closed: behind the glass a deep dark shop, where you can just make out the nearest shelves.
    const skin = finish(wall, 0.75), open = w * 0.8, sill = 0.3, lintel = 2.9, side = (w - open) / 2
    slab(s, skin, 0, (h + lintel) / 2, -8, w, h - lintel, 16)
    slab(s, skin, 0, sill / 2, -8, w, sill, 16)
    for (const f of [-1, 1]) slab(s, skin, f * (w - side) / 2, h / 2, -8, side, h, 16)
    const gloom = finish(0x23262b, 0.95)
    slab(s, gloom, 0, 1.6, -15.6, open, 2.6, 0.2)
    slab(s, gloom, 0, sill + 0.01, -7.8, open, 0.02, 15.4)
    slab(s, gloom, 0, lintel - 0.01, -7.8, open, 0.02, 15.4)
    const goods = rng(name.length * 7 + 1)
    const rows = Math.floor(open / 2.7)
    for (let i = 0; i < rows; i++) {
      const at = (i - (rows - 1) / 2) * 2.7
      for (const y of [0.45, 0.95, 1.45, 1.95]) slab(s, 0x4a4d50, at, y, -5.6, 0.9, 0.04, 6)
      slab(s, 0x3a3d40, at, 1.2, -5.6, 0.05, 1.7, 6)
      for (let k = 0; k < 16; k++)
        slab(s, [0x6a4038, 0x3f5568, 0x77705c, 0x46584a][k % 4], at + (goods() - 0.5) * 0.4, 0.65 + 0.5 * (k % 4), -2.75 - (k >> 2) * 0.8, 0.3 + 0.25 * goods(), 0.24 + 0.14 * goods(), 0.5)
    }
    slab(s, 0x53575a, open * 0.3, 0.8, -1.7, 1.8, 0.95, 0.6)
    slab(s, lit(0x3f9a68, 0.5), -open * 0.28, 2.6, -15.4, 0.7, 0.24, 0.04)
    light(s, 0xa9bccb, 1.6, 0, 2.5, -3)
    form(s, new T.PlaneGeometry(open, lintel - sill), finish(0x6f8796, 0.12, 0.2, { transparent: true, opacity: 0.2, depthWrite: false }), 0, (sill + lintel) / 2, 0.01)
    const posts = Math.round(open / 2.1)
    for (let i = 0; i <= posts; i++) slab(s, iron, (i / posts - 0.5) * open, (sill + lintel) / 2, 0.02, 0.07, lintel - sill, 0.09)
    for (const y of [sill, 2.35, lintel]) slab(s, iron, 0, y, 0.02, open, 0.07, 0.09)
    slab(s, 0x7c7f80, 0, h + 0.1, -8, w + 0.2, 0.3, 16.2)
    slab(s, new T.MeshBasicMaterial({ color: new T.Color(paint).multiply(new T.Color(0xe0e0e0)) }), 0, h - 0.85, 0.05, w + 0.3, 1.9, 0.3)
    const face = bitmap(2048, 256, (g, W, H) => {
      g.fillStyle = paint
      g.fillRect(0, 0, W, H)
      g.fillStyle = '#f0ece0'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = '600 170px Inter'
      g.letterSpacing = '22px'
      g.fillText(name, W / 2, H / 2 + 8)
    })
    form(
      s,
      new T.PlaneGeometry(w * 0.8, w * 0.1),
      new T.MeshBasicMaterial({ map: face, color: 0xe0e0e0 }),
      0,
      h - 0.85,
      0.21,
    )
    slab(s, finish(paint, 0.6), 0, 3.35, 1.15, w * 0.9, 0.27, 2.3)
  }
  const posts = [-24, -8, 8, 24].map((x) => [x, -1.5]).concat([-30, -17, 9.5, 24].map((x) => [x, 10.4]))
  posts.forEach(([x, z], i) => {
    drum(p, steel, x, 4, z, 0.08, 8)
    drum(p, 0x8b8c88, x, 0.4, z, 0.26, 0.8)
    for (const s of [-1, 1]) {
      rod(p, steel, 0.04, [x, 7.9, z], [x + s * 1.1, 8.1, z])
      slab(p, iron, x + s * 1.4, 8.1, z, 0.8, 0.1, 0.32)
      slab(p, lit(0xffe2b0, 1.5), x + s * 1.4, 8.04, z, 0.66, 0.03, 0.24)
    }
    if (i < 8) light(p, 0xffd59c, 46, x, 7.4, z)
  })
  const { car } = auto(p, 0)
  car.position.set(4.05, 0.03, 4)
  car.rotation.y = PI / 2
  // A light drizzle, most visible in the pools of light under the lamps.
  const lamps = posts.flatMap(([x, z]) => [-1, 1].map((s) => [x + s * 1.4, 7.95, z]))
  const pour = rain(p, {
    lamps,
    lampPower: 0.78,
    sky: 0x353c47,
    speed: 4.8,
    wind: [0.46, 0.17],
    shutter: 1 / 48,
    ground: 0.03,
    boxes: [
      [-19, 3, 6, 23, 14800],
      [-32, 32, -22, 6, 10500],
    ],
    splashes: [
      [-18, 4, 6, 18, 1800],
      [-30, 30, -21, 6, 2300],
    ],
    edges: stores.map(([x, w]) => [[x - w * 0.45, -24 + 2.3], [x + w * 0.45, -24 + 2.3], 3.2, Math.round(w * 3)]),
  })
  return (cam, u, t) => {
    pour(t, cam)
    glide(cam, [[-11, 2.1, 19], [0, 3.1, -14], 43, 0], [[-6.5, 4.2, 17.5], [2, 2.9, -14], 43, 0], E(u, -0.25, 1.25))
    breathe(cam, t, 0.5)
  }
}

const places = { letters, blockade, cutting, drift, station, rink, carpark }
export const place = (env, id) => places[id]?.(env)
