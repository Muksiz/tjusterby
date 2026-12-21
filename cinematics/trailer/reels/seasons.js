// One view of a village on a bay, a bar for each season. The camera and the Volvo carry on across the cuts.
import { house, logSauna, jetty, granite, sheets, postboxes } from '../art/village.js'
import { birch, spruceGeometry, conifer, ground } from '../art/trees.js'
import { mood } from '../art/dream.js'
import { ripples } from '../art/weather.js'
import { oldCar } from '../art/oldcars.js'
import { skiff } from '../art/town.js'
import { shrub, blooms, reeds, fence, mailbox, flagpole, bicycle, woodpile, bench, ducks, flock, papers } from '../art/kit.js'
import {
  T,
  PI,
  sin,
  cos,
  rng,
  node,
  slab,
  oval,
  drum,
  finish,
  surfaceMat,
  instances,
  mist,
  motes,
  shot,
  rod,
  form,
  oak,
  black,
} from '../art/workshop.js'

const snow = surfaceMat(0xe4edfc, 'powder', 18, 0.97, 0.061)
const spruces = [1, 4, 8].map((i) => spruceGeometry(i))
const blade = new T.ConeGeometry(0.5, 1, 3).translate(0, 0.5, 0)
const order = ['spring', 'summer', 'autumn', 'snowbound']
const years = {
  spring: {
    look: 'clear',
    sky: 'pale',
    land: [0x46662f, 0x6c8c42, 0x8b8a58],
    crown: { count: 150, color: [0.42, 0.62, 0.14] },
    grass: { n: 9000, h: 0.13, color: [0.2, 0.4, 0.07] },
  },
  summer: {
    look: 'clear',
    sky: 'sunny',
    land: [0x45562a, 0x687638, 0x8f8552],
    crown: {},
    grass: { n: 38000, h: 0.62, color: [0.5, 0.42, 0.09] },
  },
  autumn: {
    look: 'amber',
    sky: 'golden',
    land: [0x655628, 0x8c7539, 0xa58c55],
    crown: { count: 500, color: [0.62, 0.27, 0.02], vary: 0.3 },
    grass: { n: 20000, h: 0.16, color: [0.5, 0.32, 0.09] },
  },
  snowbound: { look: 'winter', sky: 'pale', crown: { count: 0 } },
}

function forest(p, winter) {
  const rand = rng(31)
  for (const shape of spruces)
    instances(p, shape, conifer, 380, (o) => {
      const x = rand() * 300 - 150
      o.position.set(x, -0.6 + 1.2 * sin(x * 0.05), -84 - rand() * 45)
      o.scale.setScalar(5 + rand() * 9)
      o.rotation.y = rand() * 6.28
      const k = 0.75 + rand() * 0.5
      return winter ? new T.Color(2.2, 2.4, 2.7) : new T.Color(k, k * 1.05, k)
    })
}

// What a year changes in the gardens: what is out, what is put away.
function gardens(env, p, name) {
  const winter = name === 'snowbound',
    warm = name === 'spring' || name === 'summer'
  mailbox(p, -4.4, -2.6, 0x7a1f1a)
  mailbox(p, 4.6, -2.7)
  flagpole(p, 3.2, -12, 9)
  woodpile(p, -19, -12, 0.1)
  woodpile(p, 17, -12.5, -0.2)
  fence(p, [-24, -2.4], [-9, -2.4], { m: finish(0xd9d5c8, 0.8) })
  fence(p, [9, -2.4], [24, -2.4], { m: finish(0xd9d5c8, 0.8) })
  bench(p, 2.6, -21.6, PI)
  postboxes(p, -1.6, -2.6, 3)
  for (const [x, z] of [
    [-16.6, -8.6],
    [-7.6, -9],
    [5.4, -11],
    [15, -11],
    [-2, -20],
  ])
    shrub(p, x, z, 0.85, winter ? 0x6a5a50 : name === 'autumn' ? 0x8a4a1c : 0x3f5a28)
  if (winter) {
    // a snowman, a kick sled and the ploughed banks
    for (const [y, r] of [
      [0.42, 0.52],
      [1.12, 0.37],
      [1.66, 0.25],
    ])
      oval(p, snow, 2.6, y, -5.4, r)
    form(p, new T.ConeGeometry(0.05, 0.3, 10).rotateX(PI / 2), finish(0xd8651c, 0.7), 2.6, 1.68, -5.02)
    for (const s of [-0.09, 0.09]) oval(p, black, 2.6 + s, 1.75, -5.17, 0.035)
    drum(p, black, 2.6, 1.98, -5.4, 0.17, 0.24)
    drum(p, black, 2.6, 1.87, -5.4, 0.27, 0.03)
    for (let i = 0; i < 90; i++)
      for (const z of [-1.8, 3.6]) oval(p, snow, -45 + i, 0, z + 0.2 * sin(i * 7), 0.75, 0.16 + 0.1 * sin(i * 3), 0.4)
    return
  }
  bicycle(p, -8.2, -8.4, 0.3)
  bicycle(p, 13.6, -10.8, -0.2, 0, 0x7a2a28)
  skiff(p, 4.4, -23.6, 0x30414d).rotation.y = 0.15
  skiff(p, -4, -24.5, 0x7a2a28).rotation.y = -0.2
  env.tick.push(ducks(p, [-3, -0.04, -28], 6))
  env.tick.push(flock(p, [-2, 10, -34], name === 'autumn' ? 18 : 7, { radius: 12, color: name === 'autumn' ? 0x2a2a2c : 0xe4e4e0, size: 0.45 }))
  if (warm) {
    blooms(p, [-22, -4, -5, -2.9], name === 'summer' ? 900 : 260, { h: 0.34 })
    blooms(p, [4, 22, -5, -2.9], name === 'summer' ? 900 : 260, { h: 0.34, seed: 14 })
    reeds(p, [-30, -6, -24.5, -22.8], 500, { h: name === 'summer' ? 1.1 : 0.6 })
    reeds(p, [12, 30, -24.5, -22.8], 420, { h: name === 'summer' ? 1.1 : 0.6, seed: 5 })
  } else {
    reeds(p, [-30, -6, -24.5, -22.8], 500, { h: 0.9, color: 0x9a7a40 })
    papers(p, [-24, 24, -14, -2], 1400, { y: 0.01, w: 0.11, h: 0.08, color: 0xb0641c })
    for (const [x, z] of [
      [-10, -6],
      [11, -7],
    ]) {
      for (let i = 0; i < 40; i++) oval(p, i % 2 ? 0x9a4a14 : 0xb97a20, x + 0.8 * sin(i * 2.4) * (i / 40), 0.1 + 0.3 * (1 - i / 40), z + 0.8 * cos(i * 2.4) * (i / 40), 0.2, 0.08, 0.18)
      rod(p, oak, 0.025, [x + 1.3, 0, z], [x + 0.5, 1.4, z - 0.2])
    }
  }
}

function year(env, name) {
  const season = years[name],
    winter = name === 'snowbound'
  const p = env.set(season.look, 'none', 34)
  mood(env, season.sky, winter ? 0.01 : name === 'spring' ? 0.007 : 0.0045)
  const U = env.sky.uniforms
  if (name === 'spring') {
    U.uZenith.value.setHex(0x5c80a6)
    U.uHorizon.value.setHex(0xc8d2d6)
    env.key.intensity = 2.55
    env.ambient = 0.44
  } else if (name === 'summer') {
    U.uZenith.value.setHex(0x3a6a9e)
    U.uHorizon.value.setHex(0xbcced8)
    env.key.intensity = 2.85
    env.ambient = 0.45
  } else if (name === 'autumn') {
    U.uZenith.value.setHex(0x3f597d)
    U.uHorizon.value.setHex(0xd4aa7e)
    U.uSunward.value.setHex(0xebb578)
    env.key.color.setHex(0xffc88a)
    env.key.intensity = 2.65
    env.ambient = 0.42
  } else if (winter) {
    U.uZenith.value.setHex(0x4b6482)
    U.uHorizon.value.setHex(0xbcc6d2)
    U.uSun.value.set(-0.25, 0.36, -1).normalize()
    U.uGlow.value.setHex(0xd6c8b4).multiplyScalar(0.1)
    env.key.color.setHex(0xdfe8f6)
    env.key.intensity = 2.05
    env.ambient = 0.46
  }
  env.noDOF = true
  // a plain white, as the powder texture shows its seam on a field this wide
  const earth = winter ? finish(0xe2eaf7, 0.97) : ground(...season.land)
  slab(p, earth, 0, -0.5, 8, 320, 1, 64)
  slab(p, earth, 0, -0.45, -105, 320, 1, 62)
  if (winter) slab(p, surfaceMat(0xb9cbd8, 'powder', 30, 0.35, 0.01), 0, -0.56, -49, 320, 1, 52).castShadow = false
  else
    ripples(env, p, new T.PlaneGeometry(320, 52), 0, -0.07, -49, {
      color: name === 'autumn' ? 0x1b2b30 : 0x1a4658,
      sun: name === 'autumn' ? 0xff994a : 0xdfecff,
      size: 6,
      distortion: 1.4,
    })
  forest(p, winter)
  // the road, with its dashes
  slab(p, finish(winter ? 0x55585c : 0x35363a, 0.85), 0, 0.012, 0.6, 200, 0.02, 4.4)
  for (let i = -30; i <= 30; i++) slab(p, 0xd9d5c6, i * 3, 0.026, 0.6, 1.4, 0.006, 0.09)
  const dusk = winter || name === 'autumn'
  const homes = [house(p, -12, -13, 0, dusk), house(p, 10, -16, 2, dusk), logSauna(p, 19, -22)]
  if (winter)
    for (const h of homes) {
      const beds = h.getObjectByName('beds')
      if (beds) beds.visible = false
      h.traverse((o) => {
        if (sheets.includes(o.material)) o.material = snow
      })
    }
  jetty(p, 1, -23.5).rotation.y = PI
  for (const [x, z, w, s] of [
    [-8, -23, 1.6, 2],
    [8, -24, 2.2, 5],
    [-22, -22, 3, 7],
  ])
    granite(p, x, z, w, 0.9, s)
  for (const [x, z, h] of [
    [-6.4, -6, 8.5],
    [-18, -7, 7],
    [-3, -19, 6.5],
    [6, -20.5, 7.5],
    [16, -8, 9],
    [23, -14, 7],
    [-23, -17, 8],
  ])
    birch(p, x, z, h, season.crown)
  const rand = rng(57)
  if (season.grass) {
    const { n, h, color } = season.grass
    instances(p, blade, finish(0xffffff, 0.95), n, (o) => {
      const x = rand() * 60 - 30,
        z = 3.4 + rand() * 13
      o.position.set(x, -0.01, z)
      o.scale.set(0.035, h * (0.6 + 0.6 * rand()), 0.035)
      o.rotation.set((rand() - 0.5) * 0.45, rand() * 6, (rand() - 0.5) * 0.45)
      const k = 0.7 + 0.6 * rand()
      return new T.Color(color[0] * k, color[1] * k, color[2] * k)
    })
  }
  // a few posts so the foreground has a scale in every season
  for (let i = -8; i <= 8; i++) drum(p, finish(0x6d5a44, 0.9), i * 3.4, 0.45, 3.1, 0.05, 0.9)
  if (name === 'spring')
    for (let i = 0; i < 46; i++)
      mist(p, 0xdfe5e6, -60 + 2.7 * i, 0.5 + 0.3 * sin(i * 3), -34 - 14 * cos(i * 1.7), 11, 2.2, 0.2)
  // the last of the snow, in the shade
  if (name === 'spring')
    for (let i = 0; i < 26; i++) {
      // three overlapping drifts make a ragged edge
      const x = -24 + ((i * 0.618) % 1) * 48,
        z = -4 - ((i * 0.414) % 1) * 18,
        r = 0.3 + 0.9 * ((i * 0.27) % 1)
      for (let k = 0; k < 3; k++)
        oval(p, snow, x + r * 0.8 * sin(i + k * 2.4), -0.02, z + r * 0.4 * cos(k * 2.4), r * (1 - 0.2 * k), 0.05, r * 0.45)
    }
  let fall
  if (name === 'autumn')
    fall = motes(p, new T.Color(0.9, 0.42, 0.03), 0.13, 520, (i, t) => [
      ((i * 0.618) % 1) * 46 - 23 + 0.7 * sin(t * 1.3 + i),
      7 - ((t * (0.5 + 0.3 * ((i * 0.37) % 1)) + i * 0.213) % 7),
      -20 + ((i * 0.414) % 1) * 30,
    ])
  if (winter)
    fall = motes(p, new T.Color(1.1, 1.15, 1.25), 0.085, 5000, (i, t) => [
      ((i * 0.618) % 1) * 56 - 28 + 0.3 * sin(t + i),
      12 - ((t * (0.8 + 0.4 * ((i * 0.37) % 1)) + i * 0.0613) % 12),
      -30 + ((i * 0.414) % 1) * 44,
    ])
  gardens(env, p, name)
  const volvo = node(p)
  const car = oldCar(volvo, 'volvo', 0x7a1c22, dusk)
  const quarter = order.indexOf(name)
  return (cam, u, t) => {
    const k = (quarter + u) / 4
    volvo.position.set(-10 + 21 * k, 0.02, 1.5)
    car.userData.roll(21 * k)
    fall?.(t)
    shot(cam, [1.2 - 1.2 * k, 5 - 0.5 * k, 19 - 3 * k], [0, 2.4, -17], 40)
  }
}

export const seasons = (env, id) => (years[id] ? year(env, id) : undefined)
