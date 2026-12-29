// A village in Nyland: houses along a gravel road, birches and spruces, granite, postboxes and a lake with a sauna.
import { lane, palings, wash, birchStack } from './country.js'
import { house, logSauna, jetty, granite, postboxes } from './village.js'
import { birch, pine, vapor, ripples } from './weather.js'
import { skiff } from './town.js'
import { spruceGeometry, conifer } from './trees.js'
import { T, node, finish, instances, sin, cos, tau, rng, range, drum, oak, black, cream, tube, slab } from './workshop.js'

export function lake(env, p, x, z, w, d) {
  const edge = new T.Shape()
  for (let i = 0; i <= 80; i++) {
    // counter-clockwise in the shape's plane, so the face is up once it is laid flat
    const a = (i * tau) / 80,
      r = 1 + 0.09 * sin(1 - a * 3) - 0.05 * sin(a * 7)
    edge[i ? 'lineTo' : 'moveTo'](w * r * cos(a), d * r * sin(a))
  }
  const water = ripples(env, p, new T.ShapeGeometry(edge), x, 0.03, z, { size: 6, distortion: 1.4 })
  instances(p, new T.CylinderGeometry(0.008, 0.016, 1, 4), finish(0x77803f, 0.9), 900, (o, i) => {
    const a = ((i % 3) * 1.1 + 0.9 * sin(i * 12.9)) * 0.9 + 0.4,
      r = 1.0 + 0.05 * sin(i * 7.7)
    o.position.set(x + w * r * cos(a), 0.6, z + d * r * sin(a))
    o.scale.y = 1 + 0.7 * Math.abs(sin(i * 3.3))
    o.rotation.z = 0.14 * sin(i)
  })
  return water
}

// `env.dry` leaves out the lake, with its jetty and boat.
export function hamlet(env, p) {
  lane(
    p,
    [
      [-70, 4],
      [-46, 3],
      [-28, -1],
      [-12, -3],
      [4, -6],
      [20, -4],
      [42, 1],
      [66, -2],
    ],
    3.9,
  )
  lane(
    p,
    [
      [8, 34],
      [5, 18],
      [1, 6],
      [-2, -5],
    ],
    3.2,
  )
  const plots = [
    [-30, -13, 0.25, 0],
    [-14.5, -15, 0.05, 2],
    [3.5, -18, -0.1, 1],
    [19, -16, -0.2, 3],
    [35, -12, -0.35, 5],
    [-22, 13, 3.0, 4],
    [17, 11, 3.4, 0],
  ]
  plots.forEach(([x, z, a, i], k) => {
    const h = house(p, x, z, i, k === 2, k)
    h.rotation.y = a
  })
  if (!env.dry) {
    lake(env, p, 2, -58, 52, 25)
    jetty(p, -5, -39, 18).rotation.y = 0.15
    skiff(p, -8, -38.6, 0x6b7a7c).rotation.y = 1.3
  }
  logSauna(p, -9, -30).rotation.y = 2.8
  granite(p, -22, -31, 6, 1.6, 3)
  granite(p, 9, -31, 4.6, 1.1, 5)
  granite(p, 12.5, -5.5 + 5, 2.6, 0.7, 7)
  granite(p, -7.5, 2.6, 2, 0.6, 2)
  postboxes(p, -5.2, -0.4).rotation.y = 0.25
  palings(p, 9.5, -10.5, 7, -0.1)
  birchStack(node(p, -1.6, 0, -13.4))
  const linen = wash(p, -5.2, -21)
  for (const [x, z, h] of [
    [-38, -8, 11],
    [-23, -9, 10],
    [-7.4, -11, 12],
    [11, -12, 10],
    [27, -19, 12],
    [27, -7, 9],
    [-31, 10, 10],
    [-12, 12, 9],
    [10, 3, 8],
    [41, 8, 11],
    [2, -33, 9],
    [16, -34, 10],
    [-30, -35, 11],
  ])
    birch(p, x, z, h)
  for (const [x, z, h] of [
    [-25, -29, 13],
    [-19, -33, 11],
    [12, -29, 12],
    [24, -30, 14],
  ])
    pine(p, x, z, h)
  const rand = rng(44)
  const spots = range(90, () => {
    const s = rand() < 0.5 ? -1 : 1
    return [s * (30 + rand() * 45), -24 - rand() * 16, 7 + rand() * 9]
  })
  for (const [k, x, z] of [
    [0, -37, -18],
    [1, -36, -20],
    [2, 43, -17],
    [3, 45, -14],
  ])
    spots[k] = [x, z, 10 + k]
  instances(p, spruceGeometry(3), conifer, spots.length, (o, i) => {
    const [x, z, h] = spots[i]
    o.position.set(x, 0, z)
    o.scale.setScalar(h)
    o.rotation.y = i
    return new T.Color().setScalar(0.8 + 0.5 * rand())
  })
  // the power line
  const poles = range(8, (i) => [i * 17 - 58, 7, 1.6 + sin(i)])
  poles.forEach(([x, y, z], i) => {
    drum(p, oak, x, y / 2, z, 0.11, y)
    slab(p, oak, x, y - 0.3, z, 0.1, 0.1, 1.3)
    for (const s of [-1, 1]) {
      drum(p, cream, x, y - 0.17, z + s * 0.55, 0.04, 0.14)
      if (!i) continue
      const [a, , c] = poles[i - 1]
      tube(
        p,
        black,
        0.012,
        ...range(8, (j) => [a + (17 * j) / 7, y - 0.1 - 2.4 * (j / 7) * (1 - j / 7), c + ((z - c) * j) / 7 + s * 0.55]),
      )
    }
  })
  vapor(env, [3.8, 8.9, -18.4], 2.6, 0xd9d6cf, 0.07)
  return (t) => linen(t)
}
