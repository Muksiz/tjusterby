// A hand-built touring car. Sill, wheel openings and brightwork all use the same body stations.
import {
  T,
  PI,
  cos,
  sin,
  tau,
  mix,
  range,
  surface,
  form,
  node,
  slab,
  oval,
  hoop,
  drum,
  rod,
  tube,
  instances,
  finish,
  steel,
  iron,
  black,
  cream,
  brass,
  lit,
  surfaceMat,
  light,
  mist,
  bitmap,
} from './workshop.js'
import { buildDriver } from '../../intro/gfx/driver.js'
import { wheel } from './transport.js'
import { driverHand, GRIP } from './driverHand.js'
const paint = new T.MeshPhysicalMaterial({
  color: 0xad2016,
  roughness: 0.235,
  metalness: 0.46,
  clearcoat: 1,
  clearcoatRoughness: 0.084,
  side: T.DoubleSide,
})
const rubber = finish(0x16161b, 0.72)
const leather = surfaceMat(0x754028, 'leather', 2, 0.61, 0.001)
const trim = surfaceMat(0x462512, 'oak', 1, 0.29, 0.001)
const post = finish(0x9c9fa3, 0.42, 0.85)
// (soft enough that the sun makes a sheen on it, not a flash)
const glass = new T.MeshPhysicalMaterial({
  color: 0x9bc7df,
  transparent: true,
  opacity: 0.155,
  roughness: 0.3,
  specularIntensity: 0.3,
  depthWrite: false,
  side: T.DoubleSide,
})
const lampLens = finish(0xecd8a1, 0.17, 0.1, { transparent: true, opacity: 0.31 })
const tire = new T.BoxGeometry(0.031, 0.01, 0.067)
const wheelbase = 1.392
const square = (x) => x * x
const round = (x) => Math.exp(-square(x))
function breadth(x) {
  const rear = round((x + wheelbase) / 0.62),
    front = round((x - wheelbase) / 0.49)
  return 0.837 + 0.05 * rear + 0.03 * front - 0.071 * (Math.abs(x) / 2.271) ** 12
}
function waist(x) {
  return (
    0.823 +
    0.087 * round((x + wheelbase) / 0.56) +
    0.052 * round((x - wheelbase) / 0.451) -
    0.096 * round((x - 2.37) / 0.332)
  )
}
function sill(x) {
  const d = Math.min(Math.abs(x - wheelbase), Math.abs(x + wheelbase))
  return 0.213 + 0.481 * Math.sqrt(Math.max(0, 1 - (d / 0.398) ** 4))
}
function panels(p) {
  // The body is open at the cabin and the arches. A lip rolls from the sides onto the deck.
  for (const s of [-1, 1]) {
    const flank = surface(304, 36, (u, v) => {
      const x = 4.532 * (u - 0.5),
        y = mix(waist(x), sill(x), v)
      const w = breadth(x) + 0.016 * sin(PI * v) - 0.054 * v ** 5 - 0.023 * (1 - v) ** 8
      return [x, y, s * w]
    })
    form(p, flank, paint)
    const lip = surface(256, 22, (u, v) => {
      const x = (u - 0.5) * 4.53
      return [x, waist(x) + 0.033 * Math.sin(1.57 * v), s * (breadth(x) - 0.023 - 0.138 * v)]
    })
    form(p, lip, paint)
    for (const x of [-wheelbase, wheelbase]) {
      const shape = range(42, (i) => {
        const a = (PI * i) / 41
        return [x + 0.392 * cos(a), 0.267 + 0.438 * sin(a) ** 0.78, s * (breadth(x) + 0.005)]
      })
      tube(p, iron, 0.014, ...shape)
    }
    const belt = range(30, (i) => {
      const x = mix(-2.252, 2.252, i / 29)
      return [x, waist(x) - 0.045, s * (breadth(x) + 0.008)]
    })
    tube(p, steel, 0.008, ...belt)
    for (const x of [-0.916, 0.831]) {
      tube(
        p,
        iron,
        0.003,
        [x, 0.79, s * (breadth(x) + 0.003)],
        [x, 0.538, s * (breadth(x) + 0.021)],
        [x - 0.017, 0.246, s * 0.804],
      )
    }
    rod(p, steel, 0.014, [-0.975, 0.243, 0.807 * s], [0.966, 0.243, 0.807 * s])
    slab(p, steel, -0.706, 0.692, 0.867 * s, 0.178, 0.026, 0.031, 0.011)
    oval(p, steel, -0.805, 0.643, 0.857 * s, 0.013)
    rod(p, steel, 0.016, [0.562, 0.816, 0.771 * s], [0.533, 0.91, 0.902 * s])
    oval(p, paint, 0.519, 0.927, 0.912 * s, 0.067, 0.058, 0.103)
    oval(p, steel, 0.477, 0.931, 0.915 * s, 0.026, 0.043, 0.088)
    slab(p, leather, -0.221, 0.608, s * 0.746, 2.122, 0.421, 0.038, 0.018)
    slab(p, leather, -0.271, 0.713, s * 0.747, 0.411, 0.04, 0.108, 0.015)
    rod(p, steel, 0.012, [-0.198, 0.782, 0.768 * s], [-0.198, 0.899, 0.768 * s])
  }
  for (const [a, b] of [
    [-2.265, -1.44],
    [0.714, 2.265],
  ]) {
    const deck = surface(96, 64, (u, v) => {
      const x = mix(a, b, u)
      return [x, waist(x) + 0.034 + 0.024 * sin(v * PI), 2 * (v - 0.5) * (breadth(x) - 0.158)]
    })
    form(p, deck, paint)
    for (const s of [-1, 1])
      tube(
        p,
        iron,
        0.003,
        ...range(14, (j) => {
          const x = mix(a, b, j / 13)
          return [x, waist(x) + 0.046, s * 0.552]
        }),
      )
  }
  slab(p, iron, 0, 0.227, 0, 3.988, 0.099, 1.466)
  slab(p, rubber, 0, 0.303, 0, 2.99, 0.049, 1.411)
  slab(p, paint, 2.234, 0.489, 0, 0.079, 0.539, 1.518, 0.034)
  slab(p, paint, -2.221, 0.519, 0, 0.106, 0.639, 1.549, 0.051)
  for (const s of [-1, 1]) {
    slab(p, steel, 2.247 * s, 0.342, 0, 0.123, 0.092, 1.697, 0.036)
    slab(p, iron, 2.305 * s, 0.351, 0, 0.016, 0.026, 1.48)
    for (const z of [-0.418, 0.418]) slab(p, steel, 2.321 * s, 0.349, z, 0.071, 0.197, 0.044, 0.02)
  }
}

function brightwork(p) {
  slab(p, black, 2.277, 0.568, 0, 0.033, 0.272, 1.066, 0.016)
  instances(p, new T.BoxGeometry(0.035, 0.225, 0.012), steel, 39, (o, i) => {
    o.position.set(2.287, 0.572, (i - 19) * 0.0251)
  })
  rod(p, steel, 0.021, [2.301, 0.704, -0.526], [2.301, 0.704, 0.526])
  oval(p, brass, 2.318, 0.592, 0, 0.019, 0.053, 0.054)
  for (const s of [-1, 1]) {
    const z = 0.659 * s
    const headlamp = node(p, 2.248, 0.574, z)
    hoop(headlamp, steel, 0.019, 0, 0, 0.123, 0.016, 'x')
    oval(headlamp, lit(0xffe9c8, 1.4), 0.013, 0, 0, 0.039, 0.123, 0.123)
    for (let i = -6; i <= 6; i++) {
      const h = Math.sqrt(0.0119 - (i * 0.016) ** 2)
      rod(headlamp, lampLens, 0.004, [0.052, -h, i * 0.016], [0.052, h, i * 0.016])
    }
    oval(headlamp, lampLens, 0.045, 0, 0, 0.016, 0.128, 0.128)
    const glow = mist(headlamp, 0xffd995, 0.085, 0, 0, 0.3, 0.28, 0.14)
    glow.material.blending = T.AdditiveBlending
    slab(headlamp, lit(0xff8e22, 1.5), 0.016, -0.161, 0, 0.054, 0.041, 0.119, 0.019)
    for (let j = 0; j < 3; j++) {
      const z0 = (0.406 + 0.122 * j) * s
      drum(p, lit(0xc4220c, 1.35), -2.298, 0.593, z0, 0.054, 0.04, 'x')
      hoop(p, steel, -2.314, 0.593, z0, 0.057, 0.006, 'x')
    }
    drum(p, steel, -2.222, 0.194, 0.604 * s, 0.047, 0.236, 'x')
    drum(p, black, -2.342, 0.194, 0.604 * s, 0.038, 0.015, 'x')
  }
}

function seats(p) {
  const seam = 0xba8856
  for (const [x, z, width] of [
    [-0.31, 0.37, 0.571],
    [-0.31, -0.37, 0.571],
    [-1.331, 0, 1.388],
  ]) {
    const back = node(p, x, 0.497, z)
    back.rotation.z = 0.151
    slab(back, leather, 0, 0.214, 0, 0.123, 0.514, width, 0.051)
    const n = Math.floor(width / 0.074)
    for (let i = 0; i < n; i++) {
      const offset = width * ((i + 0.5) / n - 0.5)
      slab(back, leather, 0.056, 0.207, offset, 0.047, 0.409, width / n - 0.003, 0.019)
      slab(p, leather, x + 0.284, 0.456, z + offset, 0.496, 0.126, width / n - 0.001, 0.029)
    }
    for (const edge of [-1, 1])
      tube(
        back,
        seam,
        0.003,
        [0.046, 0.009, edge * (width / 2 - 0.012)],
        [0.055, 0.377, edge * (width / 2 - 0.012)],
        [0.046, 0.425, edge * (width / 2 - 0.034)],
      )
    if (x > -0.56) {
      for (const s of [-1, 1]) rod(back, steel, 0.009, [0, 0.451, s * 0.096], [0, 0.592, s * 0.096])
      slab(back, leather, 0, 0.618, 0, 0.123, 0.132, 0.359, 0.05)
    }
  }
  for (const s of [-1, 1]) {
    const folded = node(p, -1.594, 0.927, s * 0.407)
    for (let k = 0; k < 4; k++) slab(folded, rubber, k * 0.027, k * 0.018, 0, 0.201, 0.045, 0.663, 0.021)
  }
}

function dash(p) {
  slab(p, leather, 0.674, 0.813, 0, 0.311, 0.221, 1.461, 0.047)
  slab(p, trim, 0.521, 0.836, 0, 0.024, 0.15, 1.388)
  for (let i = -1; i <= 1; i++) {
    const z = -0.366 + i * 0.13
    drum(p, black, 0.501, 0.841, z, 0.055, 0.021, 'x')
    hoop(p, steel, 0.489, 0.841, z, 0.055, 0.004, 'x')
    for (let j = 0; j < 20; j++) {
      const a = -2.24 + j * 0.237
      rod(
        p,
        cream,
        0.0011,
        [0.485, 0.841 + 0.039 * cos(a), z + 0.039 * sin(a)],
        [0.485, 0.841 + 0.047 * cos(a), z + 0.047 * sin(a)],
      )
    }
    rod(p, 0xf36025, 0.002, [0.482, 0.841, z], [0.482, 0.869, z + 0.024])
  }
  // Amber dial with a mechanical frequency needle.
  const map = bitmap(512, 128, (g) => {
    g.fillStyle = '#ffae44'
    g.fillRect(0, 0, 512, 128)
    g.fillStyle = '#301606'
    for (let i = 0; i < 60; i++) g.fillRect(14 + i * 8, 6, 3, i % 4 ? 26 : 57)
    g.fillStyle = '#e53412'
    g.fillRect(269, 0, 8, 128)
  })
  slab(p, new T.MeshBasicMaterial({ map }), 0.491, 0.864, -0.04, 0.021, 0.047, 0.196)
  for (const s of [-1, 1]) drum(p, steel, 0.474, 0.856, -0.04 + 0.132 * s, 0.024, 0.054, 'x')
  for (let i = 0; i < 6; i++) slab(p, black, 0.484, 0.805, -0.139 + 0.04 * i, 0.038, 0.024, 0.033, 0.004)
  slab(p, leather, 0.119, 0.52, 0, 0.721, 0.184, 0.146, 0.039)
  rod(p, steel, 0.013, [0.191, 0.571, 0], [0.122, 0.763, 0])
  oval(p, trim, 0.122, 0.763, 0, 0.037)
  const steering = node(p, 0.337, 0.963, -0.388)
  hoop(steering, trim, 0, 0, 0, 0.169, 0.017, 'x')
  hoop(steering, steel, 0, 0, 0, 0.149, 0.003, 'x')
  drum(steering, iron, 0, 0, 0, 0.043, 0.035, 'x')
  rod(p, rubber, 0.029, [0.334, 0.962, 0.388], [0.571, 0.794, 0.388])
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + PI
    rod(steering, steel, 0.011, [0, 0, 0], [0, 0.164 * cos(a), 0.164 * sin(a)])
  }
  return steering
}

export function cabriolet(p) {
  const body = node(p)
  panels(body)
  brightwork(body)
  seats(body)
  const steering = dash(body)
  const driver = buildDriver({ env: null, plainCollar: true, hands: driverHand, grip: GRIP })
  driver.position.set(0.39, 0.15, -0.008)
  driver.userData.phone.visible = false
  body.add(driver)
  const steerPivot = node(steering)
  steerPivot.rotation.y = -PI / 2
  steerPivot.scale.setScalar(0.169 / 0.19)
  const running = []
  for (const s of [-1, 1]) {
    for (const sign of [-1, 1]) {
      const w = wheel(body, sign * wheelbase, 0.329, s * 0.784)
      running.push(w)
      instances(w, tire, rubber, 116, (o, i) => {
        const a = (tau * Math.floor(i / 2)) / 58
        o.position.set(0.318 * sin(a), 0.318 * cos(a), i % 2 ? 0.037 : -0.037)
        o.rotation.set(0, i % 2 ? 0.17 : -0.17, -a)
      })
      for (let j = 0; j < 5; j++)
        drum(w, steel, 0.047 * cos((j * tau) / 5), 0.047 * sin((j * tau) / 5), 0.116 * s, 0.009, 0.021, 'z')
    }
    // (brushed, so the low sun doesn't flare off the posts)
    rod(body, post, 0.022, [0.743, 0.839, 0.794 * s], [0.434, 1.336, 0.749 * s])
    rod(body, iron, 0.011, [0.716, 0.89, 0.158 * s], [0.71, 0.89, 0.614 * s])
  }
  const screen = surface(61, 14, (u, v) => [
    0.755 - 0.313 * v + 0.063 * sin(u * PI),
    0.834 + 0.499 * v,
    (u - 0.5) * (1.566 - 0.069 * v),
  ])
  form(body, screen, glass)
  tube(body, post, 0.021, [0.435, 1.335, -0.75], [0.506, 1.341, 0], [0.435, 1.335, 0.75])
  rod(body, steel, 0.009, [0.492, 1.329, 0], [0.371, 1.265, 0])
  slab(body, iron, 0.367, 1.247, 0, 0.037, 0.081, 0.217, 0.015)
  slab(body, steel, 0.346, 1.248, 0, 0.006, 0.065, 0.201)
  const reflector = light(body, 0xffb378, 0.094, 0.418, 1.041, 0.051)
  return {
    car: body,
    spin(d) {
      for (const w of running) w.rotation.z = -d / 0.325
      steering.rotation.x = 0.064 * sin(d * 0.22)
      reflector.intensity = 0.088 + 0.029 * sin(0.23 * d)
    },
    drive(t, yaw, pitch = 0) {
      body.updateMatrixWorld(true)
      driver.userData.update(3 + sin(t), { steerPivot, accelKick: 0 })
      driver.userData.head.rotation.y = yaw
      driver.userData.head.rotation.z += pitch
    },
  }
}
