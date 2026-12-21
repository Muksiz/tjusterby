// The game's blood moon, rebuilt for this renderer: the raggare's cruise under a copper moon.
import { house } from '../art/village.js'
import { birch } from '../art/trees.js'
import { moon } from '../art/dream.js'
import { oldCar } from '../art/oldcars.js'
import {
  PI,
  sin,
  cos,
  slab,
  drum,
  oval,
  light,
  lit,
  finish,
  shot,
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
  sky(env, 0x0e0510, 0x66261d, 0x8a301e, 0x2b1215, 0.006, 0.34)
  env.ambient = 0.26
  env.noDOF = true
  env.key.color.set(0xff8e5e)
  env.key.intensity = 1.15
  slab(p, finish(0x202126, 0.26, 0.2), 0, 0.012, -60, 7.4, 0.02, 220)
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
    // a low warm fill from the verge, so the flank reads in the side view
    if (!i) light(car, 0xd88868, 10, 0, 1.8, -4.5)
    const beam = i < 3 ? light(car, 0xffdfae, 16, 4.8, 0.95, 0) : null
    return { car, beam }
  })
  return (cam, u) => {
    const run = -24 + 46 * u
    cars.forEach(({ car }, i) => {
      car.position.set(1.7, 0.02, run - 10.5 * i)
      car.userData.roll?.(run)
    })
    // Head on from the verge, then alongside the leader with the moon behind.
    if (u < 0.55) shot(cam, [4.6, 1.05 + 0.5 * u, 13], [-1.2, 2.5, -14], 38, 0.015)
    else {
      const k = (u - 0.55) / 0.45
      shot(cam, [11.8 - 1.2 * k, 1.25, run + 5 - 1.5 * k], [-0.5, 2.15, run - 3.6], 40)
    }
  }
}

const rare = { cruise }
export const rareNight = (env, id) => rare[id]?.(env)
