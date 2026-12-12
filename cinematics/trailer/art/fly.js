// A housefly, one unit long, standing on y = 0 and facing +x. It gets into the council's paperwork.
import { T, PI, sin, cos, node, oval, tube, form, finish, range } from './workshop.js'

export function fly(p, size) {
  const root = node(p)
  root.scale.setScalar(size)
  const body = node(root, 0, 0.2, 0)
  const shell = finish(0x3a3d44, 0.4, 0.25)
  const back = finish(0x3f5a56, 0.28, 0.55)
  const eye = finish(0x8c2318, 0.3)
  oval(body, back, -0.24, 0.02, 0, 0.27, 0.15, 0.17).rotation.z = 0.12
  oval(body, shell, 0.1, 0.05, 0, 0.18, 0.15, 0.15)
  oval(body, shell, 0.31, 0.03, 0, 0.08, 0.1, 0.11)
  for (const s of [-1, 1]) oval(body, eye, 0.33, 0.06, 0.07 * s, 0.065, 0.08, 0.055)
  const leg = finish(0x24262b, 0.6)
  const legs = range(6, (i) => {
    const s = i % 2 ? 1 : -1
    const k = Math.floor(i / 2) - 1
    const hip = node(body, 0.1 - 0.1 * k, -0.04, 0.09 * s)
    tube(hip, leg, 0.013, [0, 0, 0], [-0.12 * k, 0.1, 0.16 * s], [-0.2 * k, -0.06, 0.26 * s], [-0.3 * k, -0.16, 0.33 * s])
    return hip
  })
  const film = new T.MeshStandardMaterial({
    color: 0xb9c3c4,
    roughness: 0.25,
    transparent: true,
    opacity: 0.42,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const blade = new T.CircleGeometry(1, 28)
  blade.scale(0.34, 0.13, 1)
  blade.translate(-0.3, 0, 0)
  blade.rotateX(-PI / 2)
  const wings = [-1, 1].map((s) => {
    const w = node(body, 0.08, 0.17, 0.05 * s)
    form(w, blade, film).castShadow = false
    return w
  })
  return {
    root,
    // `air` is 0 on its feet and 1 in flight. Walking moves the legs, resting rubs the front pair.
    pose(t, air, walking = 0) {
      const beatOfWing = air * sin(t * 173)
      wings.forEach((w, i) => {
        const s = i ? 1 : -1
        w.rotation.set(s * (0.9 * beatOfWing - 0.25 * air), -s * (0.3 + 1.05 * air), 0.08)
      })
      film.opacity = 0.42 + 0.1 * air
      legs.forEach((l, i) => {
        const front = i < 2
        l.rotation.y = walking * 0.4 * sin(t * 46 + (i % 2) * PI + i) + (front ? (1 - walking) * (1 - air) * (i ? -1 : 1) * 0.5 : 0)
        l.rotation.x = (front ? (1 - walking) * (1 - air) * 0.16 * sin(t * 31 + i * PI) : 0) + air * (i % 2 ? 0.5 : -0.5)
      })
      body.position.y = 0.2 + 0.006 * cos(t * 9) * (1 - air)
    },
  }
}
