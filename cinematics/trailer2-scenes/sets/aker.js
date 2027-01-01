// The same field seen by the farmer, the cow and the first train. Each move occupies four or eight beats in slam/cut.py.
import { T, PI, node, form, slab, finish, shot, range, instances, mist, hoop } from '../../trailer/art/workshop.js'
import { conifer, ground, spruceGeometry } from '../../trailer/art/trees.js'
import { house } from '../../trailer/art/village.js'
import { tractor } from '../../trailer/art/transport.js'
import { cow } from '../../trailer/art/cow.js'
import { trTrain } from '../../trailer/art/trTrain.js'
import { setupCinema } from '../../game-intro/film/setkit.js'
import { baleGeo, BALE_R } from '../../../src/assets/nature/bale.js'
import { contact, ease, hash, mix, puffs } from '../art.js'

function field(scene, ctx) {
  const sun = setupCinema(scene, ctx, { sunAlt: 12, sunDir: [-.8, .45, -.6], exposure: 1.17, skyIntensity: 1.45, shadowSpan: 29 })
  form(scene, new T.PlaneGeometry(520, 360), ground(0xab9638, 0x929340, 0x677539)).rotation.x = -PI / 2
  instances(scene, spruceGeometry(7), conifer, 330, (o, i) => {
    o.position.set(hash(i) * 260 - 130, 0, -42 - hash(i, 2) * 39)
    o.scale.setScalar(7 + hash(i, 1) * 14)
  })
  for (const x of [-85, 85]) instances(scene, spruceGeometry(5), conifer, 100, (o, i) => {
    o.position.set(x + hash(i) * 24, 0, hash(i, 2) * 120 - 65)
    o.scale.setScalar(8 + hash(i, 1) * 11)
  })
  house(scene, -13, -26, 1).rotation.y = .3
  house(scene, 18, -35, 3).rotation.y = -.25
  return sun
}

function stack(scene) {
  const geo = baleGeo(), r = BALE_R * .6
  const wrap = finish(0xfffef0, .45), gold = finish(0xffac20, .24, .65, { emissive: 0x8c4000 })
  return [[0, 0], [-2, 0], [2, 0], [-1, 1], [1, 1], [0, 2]].map(([x, layer], i) => {
    const bale = node(scene, x * r, 0, 0)
    form(bale, geo, i === 5 ? gold : wrap).scale.setScalar(.6)
    for (const z of [-.35, .35]) hoop(bale, i === 5 ? 0xffe682 : 0x6a9c45, 0, 0, z, r, .024)
    for (const radius of [.28, .53, .78]) hoop(bale, i === 5 ? 0xf6c868 : 0xe7e6d7, 0, 0, .66, radius, .013)
    const shade = layer ? null : contact(scene, x * r, .01, 0, 2.4, 2.4)
    return { bale, shade, x: x * r, y: r * (1 + layer * Math.sqrt(3)) }
  })
}

export function balar(scene, ctx) {
  const sun = field(scene, ctx), bales = stack(scene)
  const glow = mist(scene, 0xffb632, 0, 4, .8, 4, 4, .4)
  glow.material.blending = T.AdditiveBlending
  return (cam, u, t) => {
    const beat = u * 8
    bales.forEach(({ bale, y, shade }, i) => {
      const dt = beat - i - 1
      bale.position.y = y + (dt < 0 ? 6 * (1 - (1 + Math.max(-1, dt)) ** 2) : .15 * Math.max(0, Math.sin(dt * 9)) * Math.exp(-dt * 3))
      if (shade) shade.material.opacity = .85 * ease(dt, -.24, 0)
      bale.rotation.z = Math.min(0, dt) * .8
    })
    glow.material.opacity = beat < 6 ? 0 : .18 + .6 * Math.exp(-3 * (beat - 6))
    shot(cam, [mix(-4, 3.6, u), 1.1 + u, 9.2], [0, 1.5 + u, 0], 38)
    sun.update(cam, t)
  }
}

export function skorden(scene, ctx) {
  const sun = field(scene, ctx)
  const fleet = [2, 0, 3, 1, 2].map((paint, i) => {
    const cab = tractor(scene, paint)
    cab.machine.position.z = (i - 2) * 4
    contact(cab.machine, 0, .02, 0, 6, 3.6)
    return cab
  })
  return (cam, u, t) => {
    const x = 14 * u - 7
    fleet.forEach(({ machine, drive }, i) => {
      machine.position.x = x - Math.abs(i - 2) * 3
      drive(x, t)
    })
    shot(cam, [x + 5 + u * 9, .55 + 8 * u * u, 2 + u * 2], [x - 3 * u, 1.2, 0], 44)
    sun.update(cam, t)
  }
}

// The train runs towards +X. It crosses behind the cow on beat two.
function railway(scene, ctx) {
  const sun = field(scene, ctx), track = node(scene, 0, .35, -6)
  slab(track, 0x716359, 0, -.29, 0, 320, .2, 4.6)
  instances(track, new T.BoxGeometry(.23, .14, 2.7), 0x99958b, 500, (o, i) => o.position.set((i - 250) * .64, -.14, 0))
  for (const z of [-.76, .76]) slab(track, 0x575250, 0, -.04, z, 320, .08, .08)
  const { train } = trTrain(track, { cars: 5, to: 'LOVISA' })
  for (const x of range(9, i => 36 * i - 142)) {
    slab(track, 0x565960, x, 3.5, -3, .18, 7.8, .18)
    slab(track, 0x565960, x, 6.1, -1.3, .1, .1, 3.4)
  }
  slab(track, 0x39383a, 0, 6, 0, 320, .032, .032)
  return { sun, train }
}

export function kon(scene, ctx) {
  const { sun, train } = railway(scene, ctx), animal = cow(scene, 3)
  contact(scene, 0, .01, 0, 1.9, 3.8)
  return (cam, u, t) => {
    train.position.x = 76 * (u - .5)
    animal.live(t, 0, mix(-.65, .68, ease(u, .3, .86)))
    shot(cam, [0, 1.05, 3.6 - .8 * u], [0, 1.28, 1.5], 36)
    sun.update(cam, t)
  }
}

export function ostbanan(scene, ctx) {
  const { sun, train } = railway(scene, ctx)
  return (cam, u, t) => {
    const x = train.position.x = 104 * u - 53
    ctx.key.target.position.set(x, 0, -6)
    ctx.key.position.copy(ctx.key.target.position).addScaledVector(sun.sun, 120)
    shot(cam, [x + 12 - 16 * u, 1.1 + 6 * u * u, 1 + 13 * u], [x - 3 - u * 6, 2.2, -6], 32, -.035)
    sun.update(cam, t)
  }
}

// The return of the pyramid. The gold bale heads straight for the lens.
export function brytning(scene, ctx) {
  const sun = field(scene, ctx), bales = stack(scene), { machine, drive } = tractor(scene, 0)
  machine.rotation.y = -PI / 2
  contact(machine, 0, .02, 0, 5.8, 3.6)
  const straw = puffs(scene, 710, 0xffd065, (i, dt) => {
    if (dt < 0) return null
    const y = 1.2 + dt * (9 * hash(i) - 4.9 * dt)
    return y > 0 ? [dt * (hash(i, 2) - .5) * 13, y, dt * hash(i, 3) * 10, .04 + hash(i, 4) * .1, .87] : null
  })
  return (cam, u, t) => {
    const dt = (u * 8 - 2) * .31, a = Math.max(0, dt)
    machine.position.z = -2.72 + dt * 6.2
    drive(machine.position.z, t)
    bales.forEach(({ bale, x, y, shade }, i) => {
      const vx = [-4, -5, 5, -3.2, 3.2, .14][i], vz = [6, 3, 3, 5, 5, 8.6][i]
      const h = Math.max(0, y - .8 + a * ([2, 2, 2, 5, 5, 7.83][i] - 4.9 * a))
      bale.position.set(x + vx * a, .8 + h, vz * a)
      bale.rotation.set(a * (i % 3 - 1), a * .74, a * -vx)
      if (shade) {
        shade.position.set(bale.position.x, .01, bale.position.z)
        shade.material.opacity = .85 / (1 + h)
      }
    })
    straw(dt)
    shot(cam, [3.7 * (1 - ease(u, 0, .75)), 1.24, 9.6 + a * 2.5], [0, 1.9 + .36 * Math.sin(a * 2), 3 * a], 41, .05 * Math.sin(dt * 3))
    sun.update(cam, t)
  }
}
