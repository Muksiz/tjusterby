import { harbourGull } from '../art/shore.js'
import { waterways } from '../art/country.js'
import {
  T,
  PI,
  sin,
  cos,
  node,
  slab,
  oval,
  drum,
  light,
  lit,
  cream,
  red,
  iron,
  oak,
  shot,
  E,
  finish,
} from '../art/workshop.js'
import { cottage, skiff } from '../art/town.js'
import { wet } from '../art/weather.js'

export function east(env, id) {
  if (id === 'quay') {
    const p = env.set('morning', 'sea', 48, 142)
    const bank = node(p, 0, 0.457, 0)
    waterways(bank)
    slab(bank, oak, 0, -0.41, -9, 131, 0.799, 18)
    for (let j = -6; j <= 6; j++) {
      const block = node(bank, j * 8, 0, -8)
      block.scale.y = 0.94 + 0.186 * cos(j * 19)
      cottage(block, 0, 0, false, true)
      drum(bank, oak, j * 4, 0.516, -0.171, 0.138, 1.327)
    }
    const stones = node(bank, 0, 0, -0.143)
    stones.scale.z = 0.421
    // the quay's edge is at z = 0, in the stones' squashed frame
    wet(stones, 0, 0.3)
    for (let i = -6; i <= 6; i++) {
      drum(bank, iron, i * 5, 1.328, -0.591, 0.033, 2.78)
      oval(bank, lit(0xffc67a, 1.4), i * 5, 2.806, -0.59, 0.138, 0.187, 0.138)
      if (i < 1 && i > -5) light(bank, 0xffb860, 3, i * 5, 2.73, -0.663)
    }
    const boat = skiff(p, 0, 3, red)
    return (cam, u, t) => {
      boat.position.x = -4 + 6 * u
      boat.rotation.x = 0.114 * sin(t * 3)
      if (u < 0.4) shot(cam, [-16 + 14 * u, 1.28, -2.14], [-7, 1.43, -3.68], 37)
      else shot(cam, [-30 + 26 * u, 2.29 + 3.49 * E(u, 0.4, 1), 13.19], [4.88, 2.397, -5], 41)
    }
  }
  if (id === 'skerries') {
    const p = env.set('amber', 'sea', 26, 170)
    const U = env.sky.uniforms
    U.uZenith.value.setHex(0x465b80)
    U.uHorizon.value.setHex(0xd6a68c)
    U.uSunward.value.setHex(0xf2bd86)
    U.uGlow.value.setHex(0xe28d52).multiplyScalar(0.24)
    env.scene.fog.color.setHex(0xc8a196)
    env.ambient = 0.46
    env.key.color.setHex(0xffd29c)
    env.key.intensity = 2.75
    const sail = node(p)
    skiff(sail, 0, 0)
    drum(sail, oak, 0, 3.152, 0, 0.037, 6.434)
    const cloth = finish(cream, 0.9, 0, { side: T.DoubleSide })
    for (const s of [-1, 1]) {
      const g = new T.PlaneGeometry(1, 1, 64, 64)
      const a = g.attributes.position
      for (let i = 0; i < a.count; i++) {
        const u = a.getX(i) + 0.5,
          v = a.getY(i) + 0.5
        a.setXYZ(
          i,
          s * (0.064 + 1.971 * u * (1 - v)),
          0.813 + v * (s < 0 ? 5.39 : 4.118),
          0.427 * sin(PI * u) * (1 - v),
        )
      }
      g.computeVertexNormals()
      sail.add(new T.Mesh(g, cloth))
    }
    // Independent crossing paths. A negative arc dips towards the water before the climb.
    // Start, travel over the shot, vertical arc, turn towards shore.
    const birds = [
      [14, 6.4, -10, -27, 4, 10, -1.9, 2],
      [19, 4.8, -16, -24, 1.6, 14, 1.5, -4],
      [9, 8, -19, -20, 2, 12, 0.7, 3],
      [-18, 4.3, -24, 26, 4, -3, -1, 2],
      [23, 7, -13, -20, 3.2, 9, -1.1, -3],
    ].map(([x, y, z, dx, dy, dz, arc, turn], i) => ({
      ...harbourGull(p, 1.24 + 0.17 * sin(i * 4)), x, y, z, dx, dy, dz, arc, turn,
    }))
    return (cam, u, t) => {
      sail.position.x = 13 * u - 7
      sail.rotation.x = 0.129 * sin(t * 2)
      sail.rotation.z = 0.026 * cos(t * 2)
      const bend = sin(PI * u), slope = PI * cos(PI * u)
      birds.forEach(({ bird: h, fly, x, y, z, dx, dy, dz, arc, turn }, i) => {
        const vz = dz + slope * turn
        h.position.set(x + u * dx, y + u * dy + arc * bend, z + u * dz + turn * bend)
        h.rotation.set(0.09 * turn * bend, Math.atan2(vz, -dx), -Math.atan2(dy + slope * arc, Math.hypot(dx, vz)), 'YZX')
        fly(t * (1 + 0.14 * sin(i * 5)) + i * 2.7, E(sin(7 * u + 2.1 * i), -0.55, 0.5))
      })
      shot(cam, [-7 + 14 * u, 1.142 + 6.318 * u, 16 + 6 * u], [0.3, 2.854 + 3 * u, 0], 39)
    }
  }
}
