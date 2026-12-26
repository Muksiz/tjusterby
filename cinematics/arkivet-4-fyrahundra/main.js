// Two cargoes cross the same quay. After the last pat, follow a single drum to its place in the grid.
import * as T from 'three'
import { group, box, round, steel, dark, white, piece } from '../arkivet-lib/model.js'
import { port, chart } from '../arkivet-lib/voyage.js'
import { works } from '../arkivet-lib/oldworks.js'
import { actor, drums, ledger, truck } from '../arkivet-lib/actors.js'
import { ease, mix, shoot } from '../arkivet-lib/reel.js'
import * as plan from './plan.js'
import config from './film.js'
export const init = size => shoot(size, config, plan, build)
function build(stage) {
  const yard = stage(),
    ocean = stage(),
    bridge = stage(),
    abyss = stage(),
    book = stage()
  works(yard)
  const cars = ['BENSIN', 'DIESEL'].map(l => truck(yard, 0, 19, l)),
    load = truck(yard, 0, 12)
  drums(load, -3, 1.02, 0, 1, 1)
  const queue = drums(yard, -9, 0, 7, 400, 25),
    write = ledger(book, ['§ 4.  Bortskaffat: 400.', 'Kvar: 1.'], 4),
    route = chart(bridge, false)
  const marks = group(yard),
    rim = new T.TorusGeometry(0.292, 0.018, 4, 18)
  for (let i = 0; i < 400; i++)
    piece(marks, rim, 0x423324, -9 + (i % 25) * 0.68, 0.003, 7 + Math.floor(i / 25) * 0.68, 1, 1, 1).rotation.x = Math.PI / 2
  const { ship, pier, buoy, wave } = port(ocean)
  const cargo = drums(ship, 15, 11.55, 7, 400, 40, 0.665),
    cloth = group(ship, 14.61, 11.58, 6.66)
  for (let j = 0; j < 82; j++)
    box(cloth, j % 2 ? 0x36554a : 0x415e51, j * 0.326 + 0.163, 0.476, 3.38, 0.33, 0.978 + 0.028 * Math.sin(j), 6.8)
  const men = Array.from({ length: 7 }, (_, i) => actor(ship, 16 + i * 3, 14.18, i, 'mask'))
  men.forEach(m => (m.g.position.y = 11.54))
  const sprays = men.map((m, i) => {
    const splash = group(ocean, 16 + 3 * i, 0, 18)
    for (let j = 0; j < 43; j++)
      round(
        splash,
        j % 2 ? white : 0xaccfe3,
        Math.sin(j * 3) * j * 0.032,
        Math.cos(j * 16) * 1.3 + 1.4,
        Math.cos(j * 3) * j * 0.036,
        0.18,
        0.45,
        0.18,
      )
    return { splash, drop: drums(ship, 16 + 3 * i, 0, 0, 1, 1).pile }
  })
  const dolphins = Array.from({ length: 4 }, () => {
    const d = group(ocean)
    round(d, steel, 0, 0, 0, 2.2, 0.58, 0.54)
    round(d, 0xbfd1d6, 0.16, -0.14, 0, 1.65, 0.36, 0.48)
    round(d, steel, 1, -0.04, 0, 0.67, 0.155, 0.16)
    round(d, dark, 0.72, 0.045, 0.18, 0.05)
    round(d, steel, -1, 0, 0, 0.48, 0.12, 0.89)
    piece(d, new T.ConeGeometry(0.18, 0.42, 5), steel, -0.14, 0.36, 0, 1, 1, 0.32).rotation.z = 0.39
    return d
  })
  const final = drums(ship, 34, 11.55, 15, 1, 1).pile
  const floor = drums(abyss, -9.5, 0, -9.5, 399, 20, 1),
    sink = drums(abyss, 9.5, 0, 9.5, 1, 1).pile
  box(abyss, 0x234454, 0, -0.15, 0, 120, 0.3, 120)
  const bubbles = group(abyss)
  for (let i = 0; i < 222; i++)
    round(bubbles, 0x8ecde2, 9 + Math.sin(i * 31) * 2, i * 0.19, 9 + Math.cos(i * 13) * 2, 0.024 + (i % 6) * 0.012)
  return ({ view, name, t, p, u }) => {
    const gone = t >= 59
    if (['yard', 'gate', 'return'].includes(name)) {
      marks.visible = gone
      queue.count(gone || name === 'gate' ? 0 : p < 0.23 ? 1 : p < 0.45 ? 10 : p < 0.7 ? 100 : 400)
      cars.forEach((car, i) => {
        car.visible = name === 'gate'
        car.position.x = 12 * p - 10 * i
      })
      load.visible = gone
      load.position.x = 11 - 10 * p
      if (name === 'gate') return view(yard, [1, 2.4, 32], [1, 1.8, 18], 45)
      return view(yard, [7, 5 + p * 6, 23], [-1, 1, 9], 50)
    }
    if (name === 'chart') {
      route(ease(p) * 0.79)
      return view(bridge, mix([1, 0.6, 2.25], [-0.65, -0.38, 2.24], p), [0.2 - p * 0.76, 0.45 - p * 0.87, 0], 46)
    }
    if (name === 'book') {
      return view(book, write(p), [0.131, 0.07, 0], 41)
    }
    if (name === 'bottom' || name === 'deep') {
      const bottom = name === 'bottom',
        h = bottom ? 0 : 22 * (1 - p)
      sink.position.y = h
      sink.rotation.y = t * 1.35
      bubbles.position.y = t % 1
      floor.pile.visible = true
      return view(
        abyss,
        bottom ? mix([11, 3, 14], [2, 34, 4], ease(p)) : [10, h + 1.94, 12],
        bottom ? mix([9, 0.43, 9], [0, 0, 0], ease(p)) : [9.5, h + 0.47, 9.5],
        46,
        { light: 0.03, haze: bottom ? 0.022 : 0.15, exposure: bottom ? 1 - p * 0.77 : 1.55 - p * 0.75 },
      )
    }
    wave(t)
    pier.visible = name === 'berth'
    buoy.visible = name === 'buoy'
    buoy.position.x = 95 - 30 * p
    cargo.count(t < 26 ? 400 : Math.max(0, 399 - Math.floor((t - 26) * 22.3)))
    cloth.visible = t < 23.38 || name === 'cover'
    cloth.scale.x = name === 'cover' ? Math.max(0.001, 1 - ease(p)) : 1
    dolphins.forEach((d, i) => {
      const a = t * 3 + i * 1.6
      d.position.set(99 + i * 3 + u * (name === 'leave' ? -4 : 1.8), Math.sin(a) * 1.27 - 0.37, 18 + i * 1.76)
      d.rotation.set(0, name === 'leave' ? Math.PI : 0, Math.cos(a) * 0.64, 'YXZ')
    })
    sprays.forEach(({ splash, drop }, i) => {
      const elapsed = t - plan.beat(40 + i),
        age = elapsed % plan.beat(7)
      const active = elapsed >= 0 && t < 44
      splash.visible = active && age > 2.597 && age < 3.36
      splash.scale.y = Math.max(0.001, Math.sin((age - 2.597) * 3.35))
      drop.visible = active && age < 2.6
      drop.position.set(16 + i * 3, 11.54 - 4.9 * Math.max(0, age - 1.05) ** 2, 14.79 + 1.33 * age)
      drop.rotation.x = Math.min(1.7, age * 1.1)
      const m = men[i]
      m.arms.forEach(a => (a.rotation.x = -1.05 - 0.5 * Math.cos(age * 3)))
      m.head.rotation.y = (i % 2 ? 1 : -1) * 0.84 * Math.sin(t * 1.8)
    })
    const man = men[6],
      fall = Math.max(0, t - plan.cuts.last)
    final.visible = t >= 44
    final.position.set(
      34,
      11.55 -
        4.9 * Math.max(0, fall - 0.31) ** 2 +
        (t > 46.6 ? 0.12 * Math.max(0, Math.sin((t - 46.6) * 11)) * Math.exp(-4 * (t - 46.6)) : 0),
      14.97 + 1.88 * fall,
    )
    final.rotation.x = fall * 2.7
    if (t >= 44) {
      man.g.position.z = 14.46
      man.arms[1].rotation.x = -1.24 + Math.max(0, Math.cos((t - 45) * 11.42)) * 0.46 * (t > 44.7 && t < 45.85)
      man.arms[1].rotation.z = -0.23
      man.head.rotation.x = 0.46
    } else {
      man.g.position.z = 14.18
      man.arms[1].rotation.z = 0.11
      man.head.rotation.x = 0
    }
    const dawn = { gold: 0.91, light: 0.87 },
      sun = { gold: 0.35 }
    switch (name) {
      case 'berth':
        return view(ocean, [90 - 20 * p, 31, -115], [0, 14, 20], 46)
      case 'buoy':
        return view(ocean, [116, 6, 69], [82 - 26 * p, 8, 7], 53, sun)
      case 'dawn':
      case 'leave':
        return view(ocean, [111, 2, 36], [106 + (name === 'leave' ? -4 : 2) * u, 1, 21], 42, dawn)
      case 'cover':
        return view(ocean, [44, 21, 21], [29, 11, 10], 50, sun)
      case 'line':
        return view(ocean, [52 - 28 * p, 12, 43], [23, 7, 15], 40, sun)
      case 'masks':
        return view(ocean, [17 + 3 * p, 13, 16.9], [16.4 + 3 * p, 12.95, 14], 31, sun)
      case 'rail':
        return view(ocean, [38, 17, 21], [23, 10, 15], 42, sun)
      case 'pat':
        return view(ocean, [35.12, 12.98, 15.92], [34, 12.58, 14.68], 37)
      case 'last':
        return view(ocean, [37, 11 - 7 * p, 21], [34, Math.max(0, final.position.y), final.position.z], 45)
    }
  }
}
