// A kitchen for three seconds: a pot, a lid that lifts, and drops under it. The same thing as the tower does.
import * as T from 'three'
import { ball, box, cotton, cream, dark, group, lathe, mesh, orange, paint, steel, swarm, walnut } from './kit.js'
import { random, ramp } from './studio.js'
import { cuts } from './plan.js'

const { sin, cos, PI, max, min } = Math
export function pot(g) {
  const tiles = group(g)
  box(tiles, 0xe9d9b4, 0, -2, -7, 60, 40, 0.4)
  for (let x = -14; x < 14; x += 2.5) for (let y = -1; y < 15; y += 2.5) box(tiles, paint((x * 2 + y * 2) % 3 ? 0xf2e6c9 : 0xe3a64a, { rough: 0.2, coat: 0.8 }), x, y, -6.7, 2.36, 2.36, 0.2, 0.06)
  box(g, paint(walnut, { rough: 0.35, coat: 0.6 }), 0, -1.2, 0, 60, 1, 12)
  box(g, cream, 0, -0.2, 0, 11, 0.5, 8.4, 0.15)
  lathe(g, dark, [[2.5, 0], [2.5, 0.2], [0, 0.2]], 0, 0.3, 0)
  const hot = new T.Mesh(new T.TorusGeometry(2.1, 0.14, 12, 60), new T.MeshBasicMaterial({ color: new T.Color(0xff5a1c).multiplyScalar(2) }))
  hot.position.y = 0.52; hot.rotation.x = PI / 2; g.add(hot)
  const coat = paint(orange, { rough: 0.2, coat: 1 })
  lathe(g, coat, [[0, 0], [2.4, 0], [2.75, 0.3], [2.85, 3.1], [2.98, 3.2], [2.85, 3.3], [2.7, 3.2], [2.6, 0.4], [0, 0.3]], 0, 0.62, 0)
  // (flowers round it, as they were)
  for (let i = 0; i < 9; i++) {
    const a = -1.45 + i * 0.36, f = group(g, sin(a) * 2.82, 2.2, cos(a) * 2.82)
    f.rotation.y = a
    for (let k = 0; k < 6; k++) ball(f, 0xfbf0d8, cos((k * PI) / 3) * 0.23, sin((k * PI) / 3) * 0.23, 0, 0.15).scale.z = 0.2
    ball(f, 0x5a2f22, 0, 0, 0.03, 0.13).scale.z = 0.3
  }
  for (const s of [-1, 1]) { const m = mesh(g, new T.TorusGeometry(0.5, 0.15, 12, 30, PI), coat, s * 2.85, 3.1, 0); m.rotation.set(PI / 2, 0, (-s * PI) / 2) }
  const oil = mesh(g, new T.CircleGeometry(2.66, 48), paint(0x17130f, { rough: 0.08, coat: 1 }), 0, 3.1, 0); oil.rotation.x = -PI / 2
  const rnd = random(7), bubble = swarm(g, new T.SphereGeometry(1, 16, 10), paint(0x17130f, { rough: 0.08, coat: 1 }), 24), at = Array.from({ length: 24 }, () => [rnd() * 6.3, rnd() * 2.2, rnd()])
  const lid = group(g)
  lathe(lid, coat, [[3, 0], [2.96, 0.14], [2.2, 0.62], [0.9, 0.9], [0, 0.94]]); lathe(lid, paint(steel, { rough: 0.25, metal: 0.6, side: T.DoubleSide }), [[2.9, -0.02], [2.1, 0.5], [0, 0.8]])
  ball(lid, dark, 0, 1.2, 0, 0.36)
  const under = swarm(lid, new T.SphereGeometry(1, 16, 12), paint(0xffffff, { rough: 0.08, coat: 1 }), 34), ink = [0xe8b23a, 0x6fb7c9, 0xd9702a]
  const hang = Array.from({ length: 34 }, (_, i) => { under.tint(i, ink[i % 3]); return [rnd() * 6.3, 0.5 + rnd() * 2.1, rnd()] })
  const wool = swarm(g, cotton, paint(0xfffdf6, { rough: 1 }), 130), puff = Array.from({ length: 130 }, () => [rnd() * 6.3, rnd(), rnd(), 0.22 + rnd() * 0.36])
  return time => {
    const t = time - cuts.pot, up = ramp(t, 0.55, 1.5), shake = 0.05 * sin(t * 47) * max(0, 1 - Math.abs(t - 0.3) * 3)
    lid.position.set(-0.5 * up, 3.95 + 2.2 * up + Math.abs(shake), 0)
    lid.rotation.set(-0.62 * up, 0, shake + 0.3 * up, 'ZXY')
    hang.forEach(([a, d, k], i) => { const h = (0.8 - 0.115 * d * d), f = (t * 0.55 + k) % 1; under.set(i, cos(a) * d, h - 0.07 - (f > 0.8 ? ((f - 0.8) * 5) ** 2 * 3 : 0), sin(a) * d, 0.13 * min(1, f * 2)) })
    at.forEach(([a, d, k], i) => { const f = (t * 1.3 + k) % 1; bubble.set(i, cos(a) * d, 3.08, sin(a) * d, 0.3 * sin(f * PI)) })
    puff.forEach(([a, d, k, s], i) => {
      const f = (t * 0.55 + k) % 1, out = ramp(t, 0.5, 1.6)
      wool.set(i, cos(a) * d * (1.7 + f * 1.4), 3.2 + f * (0.4 + 5.6 * out), sin(a) * d * (1.7 + f), s * sin(f * PI) * (0.25 + 0.95 * out) * (1 + ramp(t, 2.2, 3) * 1.7), a)
    })
  }
}
