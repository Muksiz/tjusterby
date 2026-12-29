// A moving 35 mm print carries the actual 745. The same road comes back on
// Kreppelby's blood moon night. In the last run the 745 misses its exit.
import { T, node, lit, slab, finish, drum, mist, shot, motes, instances, range, sin, cos, PI, light, mix, type } from '../../trailer/art/workshop.js'
import { contact } from './shadow.js'
import { oldCar } from '../../trailer/art/oldcars.js'

export function motorway(p, { key, rim, sky, random }) {
  key.color.setHex(0xffaa72)
  rim.color.setHex(0x64efff)
  rim.intensity = 5
  sky.intensity = 1.2
  p.fog = new T.FogExp2(0x192151, .029)
  const car = oldCar(p, 'volvo', 0x962138, true)
  const parade = ['yank', 'golf', 'lada'].map((m, i) => oldCar(p, m, [0xe8a557, 0x2da294, 0x417cd0][i], true))
  for (const c of [car, ...parade]) {
    contact(c, 0, .018, 0, 7.6, 3.42)
    for (const x of [-1.22, 1.45]) for (const z of [-.75, .75]) contact(c, x, .021, z, 1.24, .73)
  }
  const lamp = light(p, 0xff4433, 1.5, -2.95, .44, 0)
  light(car, 0xffdda9, 4, 3.2, .55, 0)
  for (const z of [-.7, .7]) {
    const glow = mist(car, 0xff3119, -2.5, .76, z, 1.2, 1.1, .9)
    glow.material.blending = T.AdditiveBlending
  }
  const road = node(p)
  slab(road, finish(0x11192c, .55), 0, -.11, 0, 260, .2, 11)
  const strip = node(road)
  for (const s of [-1, 1]) {
    slab(road, lit(0xfda14f), 0, .002, s * 4.12, 250, .009, .04)
    slab(road, lit(0x80e8ff), 0, .002, s * 5.36, 250, .01, .048)
    instances(strip, new T.BoxGeometry(.8, .015, .52), lit(0x9fe0e0), 138, (o, i) => o.position.set(i * 1.5 - 100, 0, s * 4.78))
  }
  instances(strip, new T.BoxGeometry(.044, .014, 8.22), lit(0xfda14f), 18, (o, i) => o.position.set(i * 12 - 96, 0, 0))
  const gates = range(28, i => {
    const gate = node(p), col = i % 4 === 0 ? 0xff5746 : 0x47d7dd
    const hot = lit(col)
    for (const s of [-1, 1]) {
      slab(gate, 0x080c18, 0, 3.2, 6 * s, .32, 6.4, .45)
      slab(gate, hot, 0, 3.18, 5.76 * s, .18, 6.38, .05)
      mist(gate, col, 0, 5.85, 5.77 * s, 2.8, 2.8, .5)
    }
    slab(gate, hot, 0, 6.35, 0, .16, .08, 12)
    return gate
  })
  // Office towers, whole floors of windows pointing at the motorway.
  const skyline = node(p)
  const blocks = range(110, i => [random() * 170 - 85, 3 + random() ** 2 * 26, (i % 2 ? 1 : -1) * (18 + random() * 25)])
  instances(skyline, new T.BoxGeometry(), 0x101324, blocks.length, (o, i) => {
    const [x, h, z] = blocks[i]
    o.position.set(x, h / 2 - 4, z)
    o.scale.set(6, h, 5)
  })
  instances(skyline, new T.BoxGeometry(.63, .37, .1), lit(0xffc475), 3800, (o, i) => {
    const [x, h, z] = blocks[i % blocks.length]
    o.position.set(x + Math.floor(random() * 6) - 2.5, Math.floor(random() * h) - 3.6, z - Math.sign(z) * 2.5)
  })
  const tower = node(p, 0, 0, -14)
  slab(tower, 0x0e122a, 0, -3.2, 0, 15, 17.4, 4)
  const marquee = type(tower, 'KREPPELBY', 12.5, 2.15, 0, 4, 2.02, '#fff3ba', '#9c2242')
  marquee.material.emissiveMap = marquee.material.map
  marquee.material.emissive.setHex(0xffcba6)
  for (const y of [2.83, 5.18]) slab(tower, lit(0xff712c), 0, y, 2.04, 14.6, .07, .05)
  instances(tower, new T.BoxGeometry(.61, .38, .06), lit(0xffcd6e), 140, (o, i) => {
    o.position.set((i % 14) - 6.5, 2.13 - Math.floor(i / 14) * .77, 2.04)
  })
  const moon = drum(p, lit(0xff5530), 0, 8, -39, 7, .4, 'z')
  moon.material.fog = false
  const halo = mist(p, 0xff3814, 0, 8, -38, 31, 31, .75)
  halo.material.fog = false
  const dust = motes(p, 0xe9f9ff, .058, 1300, (i, t) => [
    (i * 43.214 + 4000 - t * 19) % 40 - 20, (i * 17.337 + 200 - t) % 8, (i * 13.79) % 12 - 6,
  ])
  return (cam, id, u, t) => {
    const red = t > 40
    moon.visible = halo.visible = red
    p.fog.color.setHex(red ? 0x501d3f : 0x15214a)
    p.background.copy(p.fog.color)
    dust(t)
    const d = t * 17
    strip.position.x = -(d % 12)
    // A continuous pass past the towers in each take. The red gate repeats
    // every fourth arch, so wrap only after four have passed.
    skyline.position.x = 34 * (1 - 2 * u)
    tower.visible = id === 'cruise'
    tower.position.x = -6.2 + 23 * (.5 - u)
    gates.forEach((g, i) => {
      g.position.x = (i - 13) * 8 - d % 32
      g.rotation.x = red ? .18 * sin(g.position.x / 7 + t * 3) : 0
      g.visible = id !== 'home' || Math.abs(g.position.x) > 12
    })
    for (const [i, other] of parade.entries()) {
      other.visible = red
      const oncoming = id === 'escape'
      other.rotation.y = oncoming ? PI : 0
      other.position.set((i - 1) * 9 + ((t > 53 ? t - 55 : t - 49) * (oncoming ? -10 : 2)), 0, -2.25)
    }
    car.userData.roll(d, id === 'negative' ? 8 * u : 0)
    car.position.set(0, .01 + .01 * sin(29 * t), red ? .98 : -.36 * sin(t * 3))
    car.rotation.y = id === 'negative' ? -.52 * sin(PI * u) : .03 * sin(t * 3)
    lamp.position.z = car.position.z
    const z = car.position.z
    switch (id) {
      case 'tailLights': shot(cam, [-3.6 - u * 3, .64 + .68 * u, z + .55 + 1.8 * u], [-2 + u, .74, z], 42, .08 - .08 * u); break
      case 'sprockets': shot(cam, [-3 + u * 6, 1.18 + u * 2.1, 4.98], [0, .57, z], 38, -.12 + .2 * u); break
      case 'negative': shot(cam, [5.1 + u * 2, .48 + .47 * u, 2.53 - u * 3], [.2, .81, z], 36, -.04); break
      case 'chase': shot(cam, [-6.6 + 4 * u, 3.8 - u * 2.7, 5.4], [0, 1.12, 0], 44); break
      case 'cruise': shot(cam, [1 + 3 * u, .83, 5.43], [-.72, 1.15, -.7], 52, -.07); break
      case 'escape': shot(cam, [7 - u, 1 + u, 1.75 + 3 * u], [0, 1.08, .3], 40, .1 - .2 * u); break
      case 'home': {
        const rise = mix(.3, 1.52, u)
        shot(cam, [-6 * cos(rise), 1 + 11 * sin(rise) ** 3, 2.3 - u], [0, .6, z], 42, u * .36)
        break
      }
    }
  }
}
