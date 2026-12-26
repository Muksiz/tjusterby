// The Enskeri story. Cross-cut between a real deck, a paper chart, the offices and the returned cargo.
import { group, box, cyl, bar, lanterns, white, dark, red, steel, yellow } from '../arkivet-lib/model.js'
import { actor, drums, ledger } from '../arkivet-lib/actors.js'
import { sign } from '../arkivet-lib/fabrication.js'
import { port, chart } from '../arkivet-lib/voyage.js'
import { ease, mix, shoot } from '../arkivet-lib/reel.js'
import { interiors } from './offices.js'
import * as plan from './plan.js'
import config from './film.js'
export const init = size => shoot(size, config, plan, build)

function build(stage) {
  const inside = interiors(stage),
    quay = stage(),
    bridge = stage(),
    book = stage(),
    store = stage()
  const { wave, ship, pier, buoy } = port(quay)
  buoy.visible = false
  const write = ledger(book, ['§ 6.  Lasten kom tillbaka.', 'Pressansvarig: BEHÖVS.'], 6)
  const route = chart(bridge)
  drums(ship, 13, 11.56, 6.51, 678, 57, 0.634)
  const crate = group(quay, 25, 12, 17)
  box(crate, 0x765030, 0, 0, 0, 2.77, 0.145, 2.2)
  drums(crate, -0.99, 0.084, -0.65, 12, 4, 0.65)
  for (const x of [-1.34, 1.34]) for (const z of [-1, 1]) bar(crate, yellow, [x, 0, z], [0, 2.98, 0], 0.042)
  cyl(crate, dark, 0, 14, 0, 0.052, 22)
  const workers = [actor(ship, 21, 14.54, 1, 'mask'), actor(ship, 22.53, 14.48, 2, 'mask'), actor(ship, 23.89, 14.87, 0, 'plant', -1.6)]
  workers.forEach(w => (w.g.position.y = 11.56))
  const captain = actor(ship, 53, 14.65, 2, 'office')
  captain.g.position.y = 11.56
  cyl(captain.head, white, 0, 0.305, 0, 0.171, 0.089)
  box(captain.head, dark, 0, 0.27, 0.12, 0.26, 0.034, 0.22)
  const boat = group(quay, 32, 0, -34)
  box(boat, red, 0, 0.46, 0, 9, 1.3, 3.8)
  box(boat, white, 2, 1.6, 0, 3, 1.92, 3.4)
  box(boat, dark, 2, 2.09, 0, 3.02, 0.52, 3.43)
  cyl(boat, steel, 1, 3.6, 0, 0.058, 6)
  const fisher = actor(boat, -1.2, 1, 1)
  fisher.g.position.y = 1.1
  const car = group(pier, 0, 2.95, 41)
  box(car, red, 0, 0.56, 0, 4, 0.62, 1.72)
  box(car, dark, -0.15, 1.11, 0, 2.47, 0.67, 1.61)
  box(car, red, -0.16, 1.49, 0, 2.56, 0.12, 1.68)
  for (const x of [-1.33, 1.29])
    for (const s of [-1, 1]) {
      bar(car, dark, [x, 0.36, s * 0.66], [x, 0.36, s * 0.9], 0.37)
      bar(car, steel, [x, 0.36, s * 0.9], [x, 0.36, s * 0.922], 0.211)
    }
  lanterns(
    car,
    [
      [2, 0.65, 0.69],
      [2, 0.65, -0.69],
    ],
    1.3,
  )
  box(pier, dark, 0, 2.74, 41, 134, 0.06, 8)
  const cargo = drums(store, -9.6, 0, -17.1, 756, 28, 0.72)
  box(store, 0x6b6660, 0, -0.21, 0, 62, 0.4, 62)
  for (let i = 0; i < 34; i++) {
    box(store, steel, i - 17, 4, -21, 0.98, 8, 0.23)
    bar(store, dark, [i - 17, 8, -21], [i - 17, 8, 7], 0.07)
  }
  for (let i = -5; i < 6; i++) {
    cyl(store, steel, i * 2, 1.31, 3, 0.04, 2.66)
    for (let j = 0; j < 20; j++) bar(store, steel, [i * 2 + j * 0.1, 2.47, 3], [i * 2 + j * 0.1 + 0.05, 2.62, 3], 0.014)
  }
  for (let j = 0; j < 9; j++) bar(store, steel, [-12, j * 0.3, 3], [12, j * 0.3, 3], 0.014)
  const clerk = actor(store, 0, 4, 1)
  const sheet = group(store, 0, 1.16, 4.41)
  box(sheet, 0x79502b, 0, 0, 0, 0.39, 0.45, 0.023)
  sign(sheet, '2009', 0, 0.12, 0.018, 0.32, 0.088)
  sign(sheet, '756 fat', 0, -0.026, 0.018, 0.32, 0.148, 0, '#efdbb1', '#15233d')
  const press = Array.from({ length: 5 }, (_, i) => {
    const man = actor(store, (i - 2) * 0.86, 5, i, 'office')
    box(man.g, dark, 0, 1.43, 0.34, 0.284, 0.21, 0.182)
    bar(man.g, steel, [0, 1.43, 0.42], [0, 1.43, 0.54], 0.077)
    lanterns(man.g, [[0.09, 1.53, 0.47]], 0.42)
    return man
  })
  return ctx => {
    const { name, t, p, view } = ctx
    if (name === 'book') {
      return view(book, write(p), [0.131, 0.07, 0], 41, { exposure: 1 + 9 * (1 - ease(p * 7)) })
    }
    if (['store', 'count', 'news'].includes(name)) {
      const news = name === 'news',
        count = name === 'count'
      sheet.visible = clerk.g.visible = count
      clerk.head.rotation.x = 0.39 + 0.33 * Math.sin(t * 5)
      clerk.arms.forEach(a => (a.rotation.x = -1.24))
      sheet.rotation.z = 0.08 * Math.sin(t * 5)
      cargo.count(count ? 756 : 690)
      for (const m of press) {
        m.g.visible = news
        m.arms.forEach(a => (a.rotation.x = -1.72))
      }
      if (news) return view(store, [1 - 2 * p, 1.5, 8], [0, 1.42, 5], 41, { exposure: t % 0.9 < 0.084 ? 3 : 1 })
      if (count) return view(store, [0.15, 1.44, 5.62], [0, 1.34, 4.27], 37)
      return view(store, [6 - 11 * p, 7, 10], [0, 0.8, -5], 44)
    }
    if (name === 'route' || name === 'canaries') {
      const late = name === 'canaries'
      route(late ? 0.68 + 0.07 * ease(p) : 0.54 * ease(p))
      return view(
        bridge,
        late ? [-0.71, -0.25, 2.12] : mix([1, 0.6, 2.07], [-0.38, 0.21, 2.34], p),
        late ? [-0.58, -0.34, 0] : [0.83 - p * 1.08, 0.67 - p * 0.44, 0],
        46,
      )
    }
    if (!['berth', 'hoist', 'masks', 'car', 'sail', 'captain', 'denmark', 'still', 'lisbon', 'transfer'].includes(name)) return inside(ctx)
    wave(t)
    ship.position.x = name === 'sail' ? p * 29 : 0
    pier.visible = t < 49 || t >= 100
    boat.visible = name === 'denmark'
    boat.rotation.x = 0.08 * Math.sin(3 * t)
    fisher.arms[0].rotation.x = -2.13 + 0.54 * Math.sin(t * 6)
    car.position.x = -11 + 22 * p
    crate.visible = ['berth', 'hoist', 'transfer'].includes(name)
    const lift = name === 'transfer' ? 1 - p : name === 'hoist' ? p : 0
    crate.position.set(25, 6 + 10 * ease(lift * 2), 22 - 8 * ease(lift * 2 - 1))
    workers.forEach(({ head, arms }, i) => {
      head.rotation.y = 0.6 * Math.sin(t + i)
      arms[0].rotation.x = i === 2 ? -0.12 : -0.97 - 0.46 * Math.sin(t * 2)
    })
    captain.head.rotation.y = 0.33 * Math.sin(t * 2)
    const rain = { light: 0.12, sleet: true, haze: 0.005 },
      day = { light: 0.68 },
      dusk = { light: 0.77, gold: 0.86 }
    switch (name) {
      case 'berth':
        return view(quay, [86 - 41 * p, 22, -74], [0, 13, 24], 43, rain)
      case 'hoist':
        return view(quay, [33, 17, 31], [25, crate.position.y + 1, crate.position.z], 41, rain)
      case 'masks':
        return view(quay, [24.94 - p * 3.23, 13.21, 16.91], [22.75 - p, 13.03, 14.49], 36, rain)
      case 'car':
        return view(quay, [8, 4.25, 73], [car.position.x, 4.2, 63], 36, rain)
      case 'sail':
        return view(quay, [144, 9, -62], [85 + 28 * p, 11, 0], 44, day)
      case 'captain':
        return view(quay, [53.52 - 0.82 * p, 13.19, 16.47], [53, 13.03, 14.65], 30, day)
      case 'denmark':
        return view(quay, [27, 2, -23], [32, 2, -34], 38, day)
      case 'still':
        return view(quay, [113 - p * 3, 6, 185], [0, 11, 0], 42, dusk)
      case 'lisbon':
        return view(quay, [101, 22, -80], [0, 9, 6], 47, dusk)
      case 'transfer':
        return view(quay, [35, 18, 32], [25, crate.position.y + 1, crate.position.z], 43, day)
    }
  }
}
