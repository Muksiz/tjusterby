// One uncut view from the flare gallery. Rebase the game's metre coordinates on the pump house.
import { group, box, bar, cyl, round, steel, dark, white, yellow, lanterns } from '../arkivet-lib/model.js'
import { fabricate, process, stack, battery } from '../arkivet-lib/fabrication.js'
import { column } from '../arkivet-lib/oilunits.js'
import { site } from '../arkivet-lib/site.js'
import { forest } from './forest.js'
import { bridge } from './pipebridge.js'
import { truck } from '../arkivet-lib/actors.js'
import { random } from '../arkivet-lib/print.js'
import { ease } from '../arkivet-lib/reel.js'

export const local = ([x, z]) => [x - site.pump[0], z - site.pump[1]]
export function years(g, house) {
  const rnd = random(707),
    rust = 0x8c4224
  const [x, z] = local(site.column),
    tower = fabricate(group(g, x, 0, z), s => column(s, { h: 42, r: 2.26, rings: [7, 14, 21, 28, 35, 41] }), { night: false })
  const oxidised = [...tower.children, ...house.tanks.children].filter(a => a.isMesh).map(a => (a.material = a.material.clone()))
  const [bx, bz] = local(site.basin),
    water = group(g, bx, 0, bz)
  const grow = forest(g), lean = bridge(g)
  for (const side of [-1, 1]) {
    box(g, steel, bx + side * 8.5, .45, bz, .5, 1, 13)
    box(g, steel, bx, .45, bz + side * 6.5, 17.5, 1, .5)
  }
  box(water, 0x36635d, 0, .31, 0, 16.65, .25, 12.7)
  bar(g, dark, [bx - 13, .82, bz - 2], [bx - 7, .82, bz - 2], .42)
  bar(g, dark, [bx - 7, .82, bz - 2], [bx - 7, .3, bz - 2], .42)
  const rails = group(g, -86, 0, -2)
  for (let j = 0; j < 90; j++) box(rails, 0x53392b, j - 36, 0.08, 0, 0.27, 0.15, 3.34)
  for (const side of [-1, 1]) box(rails, steel, 8, 0.21, side * 0.86, 90, 0.16, 0.13)
  const wagons = site.wagons.map((v, i) => {
    const [a, b] = local(v),
      car = group(g, a, 0, b)
    box(car, dark, 0, 1.22, 0, 12, 0.43, 3)
    for (const dx of [-5, -3.6, 3.6, 5]) bar(car, dark, [dx, 0.66, -1.34], [dx, 0.66, 1.34], 0.51)
    if (i < 2) {
      bar(car, steel, [-5, 3, 0], [5, 3, 0], 1.53)
      for (const end of [-5, 5]) round(car, steel, end, 3, 0, 1.9, 3.06, 3.06)
      cyl(car, dark, 0, 4.59, 0, 0.5, 0.3)
    }
    return car
  })
  const van = truck(g, ...local(site.lorry))
  const north = group(g)
  const avenue = []
  for (let i = -5; i < 10; i++) {
    const x = i * 19
    bar(g, steel, [x, 0, 31], [x, 8, 31], .1)
    bar(g, steel, [x, 8, 31], [x, 8.4, 29], .08)
    avenue.push([x, 8.36, 29])
  }
  const lights = lanterns(g, avenue, 1.4)
  const deliveries = [truck(g, 0, 25.2, 'NÄSTE'), truck(g, 0, 28.8)]
  deliveries[1].rotation.y = Math.PI
  // The column kicks up a line of dust along the old foundations on impact.
  const debris = Array.from({ length: 42 }, (_, i) => {
    const cloud = group(g, x + 7 + .83 * i, 0, z)
    for (let k = 0; k < 5; k++) round(cloud, k % 2 ? 0x746052 : 0x937759,
      rnd() * 2 - 1, rnd(), rnd() * 2 - 1, 1.3, 1.1, 1.5)
    return { cloud, side: i % 2 ? -1 : 1, speed: .55 + rnd() }
  })
  box(g, 0x535656, 0, 0.005, 27, 487, 0.02, 8)
  for (let i = -22; i < 22; i++) box(g, white, i * 11, 0.023, 27, 4, 0.02, 0.17)
  process(g, 9, -70, 'frame', 6)
  battery(g, -62, -63, 4, 8)
  battery(g, 42, -72, 5, 9)
  const [gx, gz] = local([site.gallery[0], site.gallery[2]])
  const gallery = group(g, gx, site.gallery[1], gz)
  for (const h of [-1.97, -2.22]) bar(gallery, yellow, [1.64, h, -4], [1.64, h, 4], 0.028)
  for (const k of [-2, -1, 1, 2]) bar(gallery, yellow, [1.64, -3, k], [1.64, -1.97, k], 0.028)
  for (const side of [-1, 1]) {
    bar(gallery, steel, [1.73, -2.72, side * .51], [1.73, -.13, side * 2.3], .058)
    bar(gallery, steel, [1.73, -3, side * 1.58], [1.73, 1, side * 1.58], .082)
  }
  process(north, 86, -42, 'frame', 5)
  process(north, 144, -43, 'fcc', 11)
  battery(north, 92, 0, 6, 10)
  stack(north, 74, -32, 83)
  box(g, 0x315e80, 0, -1, 0, 1900, 1, 1900)
  const grass = group(g)
  for (let j = 0; j < 240; j++) {
    const a = j * 2.4, e = .7 + rnd() * .28
    const h = rnd() * 1.6 + .6
    cyl(grass, j % 3 ? 0x657134 : 0x938337, bx + 8 * Math.sin(a) * e, h / 2 + .6, bz + 6 * Math.cos(a) * e, .06, h)
  }
  const stains = group(g)
  for (let j = 0; j < 140; j++) {
    const a = rnd() * 6.28
    cyl(stains, rust, -37 + 14 * (j % 6) + 4 * Math.cos(a), 3.12, -21 + 4 * Math.sin(a), 0.11, rnd() * 6)
  }
  return t => {
    const age = ease((t - 36) / 36),
      storm = t > 62 && t < 66.6,
      fall = ease((t - 63.45) / 1.9) ** 2
    deliveries[0].position.x = (t * 27 % 404) - 170
    deliveries[1].position.x = 234 - (t * 33 % 404)
    for (const { cloud, side, speed } of debris) {
      const dt = (t - 65.26) * speed
      cloud.visible = dt > 0 && dt < 1.45
      if (!cloud.visible) continue
      cloud.position.y = .4 + 3.8 * dt
      cloud.position.z = z + side * (1.7 + 4 * dt)
      cloud.scale.setScalar(1.7 * ease(dt / .27) * (1 - ease((dt - .27) / 1.18)))
    }
    house.tree.scale.setScalar(1 + age * 10)
    const collapse = ease((t - 54.8) / 1.13)
    house.torn.rotation.x = collapse * .91
    house.torn.rotation.z = collapse * .18
    house.torn.position.y = -collapse * .85
    house.roof.rotation.x = collapse * .16
    house.roof.position.z = -5 - collapse * .8
    lean(age)
    for (const m of oxidised) m.color.set(0xffffff).lerp({ r: 0.53, g: 0.14, b: 0.04 }, age)
    tower.rotation.z = -fall * Math.PI / 2
    tower.position.y = fall * 1.75
    north.scale.y = 0.001 + ease((t - 36) / 7)
    const cycle = Math.sin((t - 36) * 1.43)
    const winter = ease((t - 38) / 2) * (1 - ease((t - 58) / 3)) * ease((Math.cos((t - 55) * 1.43) - .3) / .66)
    grow(age, winter)
    lights.visible = storm || cycle < -.35
    grass.scale.y = .01 + ease((t - 37) / 15)
    stains.scale.y = 0.01 + age
    water.position.y = 0.35 * age
    for (const car of wagons) car.position.y = -age * 0.4
    van.rotation.z = age * 0.08
    return {
      shadowCenter: [-26, 14, -4], shadowRange: 77,
      sunDir: [.48 * cycle - .63, storm ? .34 : .66 + cycle * .32, .38 + .47 * cycle],
      warmth: .32 * (1 - winter),
      sleet: storm,
      light: storm ? 0.13 : 0.69 + 0.3 * cycle,
      gold: storm ? 0 : 0.45 - 0.4 * cycle,
      haze: storm ? 0.007 : 0.0023,
      exposure: 1 + 1.65 * Math.exp(-Math.abs(t - 64.94) * 16),
    }
  }
}
