// The last shift, a fixed fifty-year exposure, then the same shelf from outside the window.
import * as T from 'three'
import { group, box, round, bar, cyl, piece, steel, white, dark, red, yellow, blue } from '../arkivet-lib/model.js'
import { sign, process, stack } from '../arkivet-lib/fabrication.js'
import { works } from '../arkivet-lib/oldworks.js'
import { site } from '../arkivet-lib/site.js'
import { actor, cup, ledger } from '../arkivet-lib/actors.js'
import { ease, mix, shoot } from '../arkivet-lib/reel.js'
import { opening } from './opening.js'
import { fittings, windowScene } from './pumphus.js'
import { local, years } from './decay.js'
import * as plan from './plan.js'
import config from './film.js'
export const init = size => shoot(size, config, plan, build, { shadows: true, env: true })
function build(stage) {
  const party = stage(),
    yard = stage(),
    book = stage(),
    write = ledger(book, ['§ 5.  Gamla delen', 'Stängd tills vidare.', 'Parkering: 32 platser.'], 5)
  process(party, 0, -36, 'fcc', 11, true)
  stack(party, -34, -56, 73)
  process(party, 57, -56, 'cdu', 4)
  process(party, -74, -22, 'frame', 3)
  box(party, 0x59644b, 0, -0.8, 0, 1800, 1, 1900)
  box(party, 0x76777a, 0, -0.18, -15, 150, 0.36, 133)
  const lift = opening(party)
  const staff = Array.from({ length: 13 }, (_, i) => actor(party, ((i % 7) - 3) * 0.79, i < 7 ? -1 : -2.2, i, i === 3 ? 'office' : 'plant'))
  box(party, white, 0, 0.788, 0, 5, 0.1, 1.05)
  for (const x of [-2, 2]) box(party, steel, x, 0.4, 0, 0.22, 0.8, 0.88)
  const mugs = []
  for (let i = 0; i < 8; i++) {
    if (i === 4) continue
    const x = (i - 4) * 0.53
    mugs.push(cup(party, x, 0.84, 0.16))
    round(party, 0xc5782f, x, 0.899, -0.16, 0.22, 0.135, 0.23)
  }
  cyl(party, white, 0, 0.94, 0, 0.346, 0.2)
  cyl(party, red, 0, 1.06, 0, 0.217, 0.084)
  sign(party, '1972', 0, 0.95, 0.355, 0.39, 0.117)
  const banner = sign(party, 'PERSONALKOMMITTÉN', 0, 0.59, 0.56, 3.8, 0.4)
  const board = group(party, 5, 0, 0)
  box(board, 0x173b38, 0, 1.7, -0.06, 4, 2.4, 0.1)
  sign(board, 'DESTILLATION', -0.98, 2.45, 0, 1.61, 0.3)
  sign(board, 'KRACKNING', 1.06, 2.45, 0, 1.56, 0.3)
  for (let j = 0; j < 2; j++) {
    cyl(board, steel, j * 2 - 1, 1.54, 0, 0.25, 1.25)
    for (let i = 0; i < 4; i++) bar(board, white, [j * 2 - 1.23, 1.15 + i * 0.255, 0.2], [j * 2 - 0.77, 1.15 + i * 0.255, 0.2], 0.02)
  }
  for (const x of [-1, 1]) {
    for (const y of [1.035, 1.29, 1.8, 2.055]) {
      bar(board, steel, [x, y, .08], [x + .42, y, .08], .028)
      box(board, yellow, x + .42, y, .08, .064, .096, .039)
    }
    bar(board, steel, [x + .42, 1.04, .08], [x + .42, 2.055, .08], .027)
  }
  const feed = group(board, -1, 1.54, .29)
  box(feed, yellow, 1, 0, 0, 2, 0.079, 0.062)
  const guide = actor(board, -0.25, 0.67, 2, 'plant', Math.PI)
  const wrist = group(party, -4.5, 1.2, 0)
  bar(wrist, blue, [-0.6, 0, 0], [-0.06, 0, 0], 0.089)
  bar(wrist, yellow, [-0.06, 0, 0], [0.016, 0, 0], 0.088)
  round(wrist, 0xe3aa74, 0.088, 0, 0, 0.22, 0.15, 0.13)
  bar(wrist, yellow, [0, 0, 0.067], [0, 0, 0.11], 0.069)
  bar(wrist, white, [0, 0, 0.111], [0, 0, 0.115], 0.055)
  for (let i = 0; i < 12; i++) round(wrist, dark, 0.047 * Math.sin((i * Math.PI) / 6), 0.047 * Math.cos((i * Math.PI) / 6), 0.117, 0.005)
  for (const [x, y] of [
    [0.017, 0.02],
    [-0.032, 0.024],
  ])
    bar(wrist, dark, [0, 0, 0.119], [x, y, 0.119], 0.0025)
  const bezel = new T.TorusGeometry(.058, .0036, 8, 64)
  piece(wrist, bezel, 0xefbd5b, 0, 0, .116, 1, 1, 1)
  for (let i = 0; i < 60; i++) {
    const a = i * Math.PI / 30
    box(wrist, dark, .051 * Math.sin(a), .051 * Math.cos(a), .117, .0007, i % 5 ? .002 : .005, .0006).rotation.z = -a
  }
  bar(wrist, red, [0, 0, .122], [.012, -.041, .122], .0009)
  round(wrist, 0xf9bd43, 0, 0, .122, .007)
  sign(wrist, 'NÄSTE', 0, .031, .118, .027, .008, 0, null, '#29425e')
  sign(wrist, '1972', 0, -.024, .118, .016, .006, 0, null, '#354351')
  const house = works(yard, { woodland: false }),
    age = years(yard, house)
  const [ex, ez] = local([site.gallery[0], site.gallery[2]])
  const switchman = actor(yard, -2, 3, 2, 'plant', Math.PI)
  const pumps = [-3.4, -1.7].map((x, i) => {
    const gauge = fittings(yard, x, i + 1)
    box(yard, steel, x, 0.22, 1.8, 1.55, 0.44, 1.64)
    bar(yard, blue, [x, 0.94, 1], [x, 0.94, 2.26], 0.48)
    bar(yard, steel, [x, 1.15, 1], [x, 3.7, 1], 0.21)
    bar(yard, steel, [x, 1, 2.26], [x, 1, 2.33], 0.412)
    const rotor = group(yard, x, 1, 2.36)
    for (let i = 0; i < 3; i++) box(rotor, dark, 0, 0, 0, 0.092, 0.68, 0.054).rotation.z = (i * Math.PI) / 3
    return t => {
      const dt = t - plan.beat(40 + i * 2)
      gauge(dt)
      rotor.rotation.z = 7 * (Math.min(0, dt) + .18 * (1 - Math.exp(-Math.max(0, dt) / .18)))
    }
  })
  box(yard, 0x62402d, 2.5, 1.29, 4.84, 2, 0.089, 0.51)
  const mug = cup(yard, 2.5, 1.335, 4.84),
    windowAge = windowScene(yard, mug)
  const glove = group(yard)
  bar(glove, blue, [.02, .04, -.44], [.06, .04, -.095], .065)
  bar(glove, yellow, [.055, .04, -.16], [.06, .04, -.13], .066)
  round(glove, 0xc08228, .073, .045, -.057, .093, .09, .125)
  for (let i = 0; i < 4; i++) round(glove, 0xd19236, .068, .024 + i * .014, -.001, .052, .017, .049)
  round(glove, 0xe5a44c, .046, .088, -.026, .036, .029, .062)
  const lock = group(yard, -2.62, 1.22, 5.22)
  for (let i = 0; i < 11; i++)
    piece(lock, new T.TorusGeometry(0.051, 0.012, 6, 12), steel, (i - 5) * 0.069, i * i * 0.002 - i * 0.02, 0, 1, 0.75, 1).rotation.x =
      (i % 2) * 0.97
  box(lock, yellow, 0, -0.14, 0.033, 0.174, 0.179, 0.088)
  const old = sign(yard, 'GAMLA DELEN', -0.52, 2.12, 5.23, 3.02, 0.58, 0, '#274039')
  const shackle = new T.TorusGeometry(.049, .012, 8, 24)
  piece(lock, shackle, steel, 0, -.048, .032, 1, 1, 1)
  round(lock, dark, 0, -.129, .08, .026)
  box(lock, dark, 0, -.151, .08, .016, .045, .007)
  const [a, b] = [actor(yard, -1.97, 5.81, 0, 'plant', Math.PI), actor(yard, 0.93, 5.81, 1, 'plant', Math.PI)]
  return ({ name, t, p, view }) => {
    if (name === 'book') {
      return view(book, write(p), [0.131, 0.07, 0], 41, { exposure: t > 84.9 ? 0.001 : 1 })
    }
    lift(t)
    banner.visible = name === 'jobs'
    staff.forEach(({ arms, head }, i) => {
      head.rotation.y = 0.35 * Math.sin(t + i)
      for (const arm of arms) arm.rotation.x = name === 'cheers' ? -2.65 + 0.32 * Math.sin(7 * t + i) : -0.28
    })
    feed.scale.x = 0.01 + ease(p)
    guide.arms[0].rotation.x = -1.52
    guide.g.position.x = -1.25 + 2 * p
    mugs.forEach((m, i) => {
      m.position.z = 0.19 + Math.sin(i + 24 * t) * 0.034 + 0.27 * ease((t - 9) / 2)
    })
    wrist.rotation.x = (p - 0.5) * 1.6
    switch (name) {
      case 'tower':
        return view(party, [44 - 30 * p, 9 + p * 37, 18], [0, 26, -36], 47, { shadowCenter: [0, 23, -36], shadowRange: 58, sunDir: [.45, .74, .57], warmth: .26 })
      case 'feed':
        return view(party, [5.7, 2.1, 3.43], [5, 1.8, 0], 44)
      case 'cake':
        return view(party, [.71, 1.42, 1.31], [0, 1.074, .1], 29, { shadowRange: 3, iris: 3, focus: .77, warmth: .46, roll: 0.016 * Math.sin(t * 35) })
      case 'cheers':
      case 'jobs':
        return view(party, [3 - 6 * p, 1.52, 4.87], [0, 1.31, -0.77], 39)
      case 'watch':
        return view(party, [-4.5, 1.24, 0.47], [-4.5, 1.2, 0.09], 39, { focus: 2.8, iris: 1.6, warmth: .39, shadowRange: 1, shadowCenter: [-4.5, 1.2, 0] })
    }
    const weather = age(t)
    house.lamp.visible = t < plan.beat(49)
    house.door.rotation.y = -1.59 * (1 - ease((t - 30) / 1.49))
    house.label.visible = t < 34.35
    old.visible = !house.label.visible
    old.position.y = 1.27 + 0.85 * ease((t - 34.35) / 0.8)
    lock.visible = name === 'lock' || t > plan.beat(53)
    lock.position.y = 1.22 + .13 * (1 - ease((t - plan.beat(52)) / .61))
    lock.rotation.z = Math.sin((t - plan.beat(53)) * 11) * .16 * (1 - ease((t - plan.beat(53)) / .74))
    for (const man of [a, b]) {
      man.g.visible = name === 'lock'
      for (const arm of man.arms) arm.rotation.x = -1.25 - ease((t - 34) / 1.21)
    }
    switchman.g.visible = name === 'pumps'
    switchman.g.position.x = -2.52 + 1.7 * ease((p - .38) * 4)
    switchman.g.position.z = 3.04
    const press = Math.max(0, 1 - Math.min(Math.abs(t - plan.beat(40)), Math.abs(t - plan.beat(42))) / .35)
    switchman.arms[1].rotation.x = -.38 - .68 * ease(press)
    pumps.forEach(pump => pump(t))
    windowAge(t)
    mug.position.y = 1.335 + 0.32 * (1 - ease((t - 27.48) / 1.48))
    glove.visible = name === 'shelf'
    const withdraw = ease((t - 28.99) / .86)
    glove.position.set(2.5 + withdraw * .42, mug.position.y + withdraw * .08, 4.84 - withdraw * .18)
    switch (name) {
      case 'pumps':
        return view(yard, [-4.41 + 1.64 * p, 1.86, 4.32], [-3.02 + 1.57 * p, 1.32, 2.12], 43, { shadowCenter: [-2, 1, 2], shadowRange: 5, exposure: 1.32 })
      case 'shelf':
        return view(yard, [2.25, 1.62, 4.41], [2.5, mug.position.y + .064, 4.84], 36, { iris: 1.3, focus: 1.92, warmth: .4 })
      case 'lamp':
        return view(yard, [-3.4, 1.57, 9], [-3.75, 3.26, 5], 41, { light: 0.18 })
      case 'lock':
        return view(yard, mix([-2.87, 1.29, 6.43], [-.46, 1.84, 9], ease(p * 1.7)), mix([-2.62, 1.19, 5.24], [-.52, 1.92, 5.16], ease(p * 1.7)), 42)
      case 'gallery':
        return view(yard, [ex, site.gallery[1], ez], [-12, 12, 1], 48, weather)
      case 'cup':
        return view(yard, mix([2.35, 1.91, 7.36], [2.59, 1.57, 5.30], ease(p)), [2.5, 1.46, 4.84], 36, {
          light: .89, sunDir: [.26, .63, .85], shadowCenter: [2.5, 1.42, 4.84], shadowRange: 2,
          warmth: .33, iris: 2.58, focus: 1 / (2.56 - 2.1 * ease(p)), exposure: 1.12,
        })
    }
  }
}
