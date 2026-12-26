// One uncut view from the flare gallery. Rebase the game's metre coordinates on the pump house.
import { group, box, bar, cyl, round, steel, dark, white, yellow } from '../arkivet-lib/model.js'
import { fabricate, process, stack, battery } from '../arkivet-lib/fabrication.js'
import { column } from '../arkivet-lib/oilunits.js'
import { site } from '../arkivet-lib/site.js'
import { spruce } from '../arkivet-lib/oldworks.js'
import { truck } from '../arkivet-lib/actors.js'
import { random } from '../arkivet-lib/print.js'
import { ease } from '../arkivet-lib/reel.js'

export const local = ([x, z]) => [x - site.pump[0], z - site.pump[1]]
export function years(g, house) {
  const rnd = random(707),
    rust = 0x8c4224
  const [x, z] = local(site.column),
    tower = fabricate(group(g, x, 0, z), s => column(s, { h: 42, r: 2.26, rings: [7, 14, 21, 28, 35, 41] }), { night: false })
  const oxidised = tower.children.filter(a => a.isMesh).map(a => (a.material = a.material.clone()))
  const [bx, bz] = local(site.basin),
    water = group(g, bx, 0, bz)
  cyl(g, steel, bx, 0.29, bz, 12, 0.72)
  cyl(water, 0x36635d, 0, 0.68, 0, 11.44, 0.15)
  bar(g, dark, [bx - 12, 1, bz], [bx + 12, 1, bz], 0.35)
  const portals = site.portals.map(v => {
    const [a, b] = local(v),
      frame = group(g, a, 0, b)
    for (const dz of [-3, 3]) box(frame, steel, 0, 3.5, dz, 0.54, 7, 0.54)
    box(frame, steel, 0, 6.7, 0, 0.56, 0.63, 7.36)
    return frame
  })
  for (let i = 0; i < 5; i++) bar(g, i === 2 ? yellow : white, [-58, 7.23, -25 + i], [13, 7.23, -25 + i], 0.21)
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
  for (let j = 0; j < 800; j++) {
    const a = rnd() * 310 - 87,
      b = j % 2 ? 34 + rnd() * 24 : -94 + rnd() * 39
    spruce(g, a, b, 6 + rnd() * 15)
  }
  box(g, 0x535656, 0, 0.005, 27, 487, 0.02, 8)
  for (let i = -22; i < 22; i++) box(g, white, i * 11, 0.023, 27, 4, 0.02, 0.17)
  process(g, 9, -70, 'frame', 6)
  battery(g, -62, -63, 4, 8)
  battery(g, 42, -72, 5, 9)
  const gallery = group(g, -110, 63, -9)
  for (const h of [-1.97, -2.22]) bar(gallery, yellow, [1.64, h, -4], [1.64, h, 4], 0.028)
  for (const k of [-2, -1, 1, 2]) bar(gallery, yellow, [1.64, -3, k], [1.64, -1.97, k], 0.028)
  process(north, 86, -42, 'frame', 5)
  process(north, 144, -43, 'fcc', 11)
  battery(north, 92, 0, 6, 10)
  stack(north, 74, -32, 83)
  box(g, 0x315e80, 0, -1, 0, 1900, 1, 1900)
  const wood = group(g),
    grass = group(g),
    snow = group(g)
  for (let j = 0; j < 235; j++) {
    const a = rnd() * 148 - 95,
      b = rnd() * 70 - 35
    if (Math.abs(a) < 10 || Math.abs(b - 9) < 4 || Math.hypot(a - bx, b - bz) < 12) continue
    spruce(wood, a, b, rnd() * 10 + 6)
  }
  for (let j = 0; j < 610; j++) {
    const a = rnd() * 138 - 95,
      b = rnd() * 60 - 30
    round(grass, j % 2 ? 0x485833 : 0x617446, a, 0, b, 1 + rnd() * 5, rnd() * 0.35, 1 + rnd() * 5)
    if (j < 140) round(snow, white, a, 0.23, b, 10, 0.5, 7)
  }
  for (let j = 0; j < 86; j++) {
    const a = (j * 6.28) / 86
    cyl(grass, 0x8f8736, bx + 10 * Math.sin(a), 1, bz + 10 * Math.cos(a), 0.12, rnd() * 3 + 1)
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
    house.tree.scale.setScalar(1 + age * 10)
    house.roof.rotation.x = ease((t - 55) / 0.89) * 0.32
    portals.forEach((f, i) => (f.rotation.z = age * Math.sin(i * 24) * 0.39))
    for (const m of oxidised) m.color.set(0xffffff).lerp({ r: 0.53, g: 0.14, b: 0.04 }, age)
    tower.rotation.z = -fall * 1.508
    tower.position.y = fall * 1.55
    north.scale.y = 0.001 + ease((t - 36) / 7)
    wood.scale.y = 0.001 + age
    grass.scale.y = 0.01 + ease((t - 37) / 15)
    snow.visible = t >= 39 && t < 60 && Math.sin((t - 40) * 1.4) > 0.71
    stains.scale.y = 0.01 + age
    water.position.y = 0.35 * age
    for (const car of wagons) car.position.y = -age * 0.4
    van.rotation.z = age * 0.08
    const cycle = Math.sin((t - 36) * 1.43)
    return {
      sleet: storm,
      light: storm ? 0.13 : 0.69 + 0.3 * cycle,
      gold: storm ? 0 : 0.45 - 0.4 * cycle,
      haze: storm ? 0.007 : 0.0023,
      exposure: storm && Math.abs(t - 64.94) < 0.084 ? 3 : 1,
    }
  }
}
