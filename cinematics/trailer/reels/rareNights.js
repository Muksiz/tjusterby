// The game's rare nights, rebuilt for this renderer: a blood moon over the raggare's cruise and a meteor
// shower over the bay, where the film ends.
import { house, granite } from '../art/village.js'
import { birch, pine } from '../art/trees.js'
import { moon, mapPlate } from '../art/dream.js'
import { cabriolet } from '../art/cabriolet.js'
import { oldCar } from '../art/oldcars.js'
import {
  T,
  V,
  PI,
  sin,
  cos,
  rng,
  range,
  slab,
  drum,
  oval,
  light,
  lit,
  finish,
  surfaceMat,
  mist,
  shot,
  mix,
  E,
} from '../art/workshop.js'

function sky(env, zenith, horizon, sunward, fog, haze, cloud) {
  const U = env.sky.uniforms
  U.uZenith.value.set(zenith)
  U.uHorizon.value.set(horizon)
  U.uSunward.value.set(sunward)
  U.uOvercast.value.set(horizon)
  U.uGlow.value.set(sunward).multiplyScalar(0.05)
  U.uClouds.value = cloud
  env.scene.fog.color.set(fog)
  env.scene.fog.density = haze
}

function cruise(env) {
  const p = env.set('blue', 'field', 40, 120)
  sky(env, 0x12060c, 0x5a241e, 0x7a2a1c, 0x2e1416, 0.0065, 0.18)
  env.noDOF = true
  env.key.color.set(0xff8a5c)
  env.key.intensity = 0.9
  slab(p, finish(0x26262a, 0.42, 0.15), 0, 0.012, -60, 7.4, 0.02, 220)
  for (let i = 0; i < 60; i++) slab(p, 0xb9b4a4, 0, 0.028, 40 - i * 3.6, 0.12, 0.006, 1.6)
  for (let i = 0; i < 9; i++) {
    const z = 6 - i * 17
    drum(p, finish(0x30343a, 0.5, 0.6), -4.6, 3, z, 0.07, 6)
    slab(p, finish(0x30343a, 0.5, 0.6), -4, 6, z, 1.4, 0.08, 0.12)
    oval(p, lit(0xffc27a, 3), -3.4, 5.92, z, 0.18, 0.08, 0.28)
    if (i < 5) light(p, 0xffb060, 36, -3.4, 5.6, z)
  }
  for (const [x, z, i] of [
    [-16, -22, 1],
    [15, -34, 3],
    [-18, -52, 5],
    [16, -68, 0],
    [-15, -86, 2],
  ])
    house(p, x, z, i, true).rotation.y = x < 0 ? 0 : PI
  for (let i = 0; i < 22; i++) birch(p, (i % 2 ? 1 : -1) * (8 + 3 * sin(i * 5)), 8 - 6.5 * i, 6 + 2 * cos(i))
  moon(p, -74, 34, -170, 12, 0xd2542e, 0.2, 0x5a241e)
  const cars = [
    ['yank', 0x6cc0cc],
    ['volvo', 0xe4e1d8],
    ['lada', 0x8a2a20],
    ['golf', 0x2e5d3a],
  ].map(([name, color], i) => {
    const car = oldCar(p, name, color, true)
    car.rotation.y = -PI / 2
    // a low fill from the verge, so the flank reads in the side view
    if (!i) light(car, 0xc87a60, 7, 0, 1.6, -4)
    const beam = i < 3 ? light(car, 0xffdfae, 22, 4.4, 0.8, 0) : null
    return { car, beam }
  })
  return (cam, u) => {
    const run = -24 + 46 * u
    cars.forEach(({ car }, i) => car.position.set(1.7, 0.02, run - 10.5 * i))
    // Head on from the verge, then alongside the leader with the moon behind.
    if (u < 0.55) shot(cam, [4.6, 1.05 + 0.5 * u, 13], [-1.2, 2.5, -14], 38, 0.015)
    else {
      const k = (u - 0.55) / 0.45
      shot(cam, [11.8 - 1.2 * k, 1.25, run + 5 - 1.5 * k], [-0.5, 2.15, run - 3.6], 40)
    }
  }
}

// Streaks on a great sphere round the bay. Each is a ribbon, bright at its head and nothing at its tail.
function streak(p) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3))
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(9), 3))
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    }),
  )
  m.frustumCulled = false
  p.add(m)
  const head = V(),
    tail = V(),
    across = V()
  return (from, way, run, length, width, color, bright) => {
    m.visible = bright > 0.01
    head.copy(from).addScaledVector(way, run).normalize().multiplyScalar(240)
    tail.copy(from).addScaledVector(way, run - length).normalize().multiplyScalar(240)
    across.subVectors(head, tail).cross(head).normalize().multiplyScalar(width)
    const at = g.attributes.position,
      tint = g.attributes.color
    at.setXYZ(0, tail.x, tail.y, tail.z)
    at.setXYZ(1, head.x + across.x, head.y + across.y, head.z + across.z)
    at.setXYZ(2, head.x - across.x, head.y - across.y, head.z - across.z)
    for (const i of [1, 2]) tint.setXYZ(i, color.r * bright, color.g * bright, color.b * bright)
    at.needsUpdate = tint.needsUpdate = true
  }
}

function shower(env) {
  const p = env.set('blue', 'sea', 16, 165)
  sky(env, 0x050a1c, 0x26304e, 0x2c3458, 0x151b30, 0.004, 0.08)
  env.noDOF = true
  env.scene.traverse((o) => {
    const u = o.material?.uniforms
    if (u?.uVis) u.uVis.value = 0.95
    // moonlight on the water, not the last of a sunset
    if (u?.sunColor) {
      u.sunColor.value.set(0x56689c)
      u.waterColor.value.set(0x0a1830)
    }
  })
  env.key.color.set(0x8aa0e8)
  env.key.intensity = 0.75
  // the shore where the driver has pulled up
  slab(p, surfaceMat(0x6d665c, 'earth', 8, 0.98, 0.03), 0, 0.1, 9, 13, 0.8, 20)
  for (const [x, z, w, s] of [
    [-6.5, -0.5, 2.6, 3],
    [6.8, 1, 3, 6],
    [-7.5, 8, 3.4, 9],
    [7.5, 10, 2.8, 4],
  ])
    granite(p, x, z, w, 1.2, s)
  for (const [x, z, h] of [
    [-10, 3, 9],
    [-12, 10, 11],
    [11, 6, 10],
  ])
    pine(p, x, z, h)
  env.sky.uniforms.uGlow.value.setScalar(0)
  const { car, drive } = cabriolet(p)
  car.position.set(0, 0.5, 1.5)
  car.rotation.y = PI / 2
  light(p, 0xffb46a, 2.2, -1.4, 2.4, 3.4)
  const tail = [-1, 1].map((s) => mist(p, 0xff3018, s * 0.62, 1.2, 3.95, 0.5, 0.3, 0.5))
  tail.forEach((m) => (m.material.blending = T.AdditiveBlending))

  const rand = rng(9043)
  const white = new T.Color(0.85, 0.95, 1.1),
    amber = new T.Color(1.3, 0.7, 0.28)
  const falling = range(46, () => ({
    draw: streak(p),
    from: V((rand() - 0.5) * 1.5, 0.1 + rand() * 0.46, -1),
    way: V((rand() - 0.5) * 0.9, -0.25 - rand() * 0.5, 0).normalize(),
    period: 3 + rand() * 6,
    phase: rand() * 9,
    length: 0.05 + rand() * 0.11,
    width: 0.16 + rand() * 0.34,
    bright: 0.5 + 2.4 * rand() ** 3,
  }))
  const fireball = streak(p)
  const glare = light(p, 0xffc080, 0, -14, 26, -40)
  glare.distance = 0
  glare.decay = 0
  const chart = mapPlate(p)
  p.children.at(-1).material.color.set(0x9fabd8)
  return (cam, u, t) => {
    drive(t, -0.12 * E(u, 0.15, 0.4), 0.42 * E(u, 0.04, 0.24))
    for (const m of falling) {
      const life = ((t + m.phase) % m.period) / 1.3
      const on = life < 1 ? sin(PI * life) : 0
      m.draw(m.from, m.way, 0.24 * life, m.length, m.width, white, m.bright * on * E(u, 0, 0.12))
    }
    const f = (u - 0.26) / 0.2
    const flash = f > 0 && f < 1 ? sin(PI * f) ** 0.7 : 0
    fireball(V(0.55, 0.46, -1), V(-1, -0.28, 0).normalize(), 0.95 * f, 0.34, 1.7, amber, 3.4 * flash)
    glare.intensity = 1.5 * flash
    // Behind the driver's shoulder, then up over the water until the bay becomes the map.
    const k = E(u, 0.42, 0.74)
    shot(
      cam,
      [mix(2.2, 0, k), mix(2.6 + 0.2 * u, 14, k), mix(9.4 - u, 18, k)],
      [mix(-0.3, 0, k), mix(2.1, 8, k), mix(-6, -62, k)],
      mix(44, 50, k),
    )
    chart(cam, E(u, 0.64, 0.78), 0.02 + 0.08 * u)
  }
}

const rare = { cruise, shower }
export const rareNight = (env, id) => rare[id]?.(env)
