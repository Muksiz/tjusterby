// The film's hero, and those it is split into: a drop with two eyes. It is posed anew for every frame from where it is and how
// fast it goes: it stretches when it hurries, trails its tip behind it, and blinks.
import * as T from 'three'
import { group, mesh, paint } from './kit.js'
import { clamp } from './studio.js'

const skin = (() => {
  const p = []
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI, r = Math.sin(a) * (a > Math.PI / 2 ? Math.pow(Math.sin(a), 0.42 * ((a - Math.PI / 2) / (Math.PI / 2))) : 1)
    const y = -Math.cos(a)
    p.push(new T.Vector2(Math.max(0, r * (y > 0 ? 1 - 0.32 * y : 1)), y > 0 ? y * 1.42 : y))
  }
  return new T.LatheGeometry(p, 48)
})()
const eyeball = new T.SphereGeometry(0.235, 24, 16), pupil = new T.SphereGeometry(0.125, 20, 14), lid = new T.SphereGeometry(0.262, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)
const brow = new T.CapsuleGeometry(0.05, 0.3, 4, 10)

export function drop(parent, color, { brows = false, gloss = 0.16 } = {}) {
  const g = group(parent), body = group(g), face = group(body, 0, 0.16, 0)
  const coat = new T.MeshPhysicalMaterial({ color, roughness: gloss, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xff4a0c, emissiveIntensity: 0 })
  mesh(body, skin, coat)
  const eyes = [-1, 1].map(s => {
    const e = group(face, s * 0.31, 0, 0.8)
    mesh(e, eyeball, paint(0xfffaf0, { rough: 0.2, coat: 1 }))
    const p = mesh(e, pupil, paint(0x17130f, { rough: 0.15, coat: 1 }), 0, 0, 0.145)
    const l = mesh(e, lid, coat)
    const b = brows && mesh(e, brow, paint(0x24110c), 0, 0.36, 0.14)
    if (b) b.rotation.z = Math.PI / 2 - s * 0.35
    return { p, l, e }
  })
  const up = new T.Vector3(0, 1, 0), dir = new T.Vector3(), turn = new T.Quaternion(), still = new T.Quaternion()
  let phase = color % 17
  return {
    g, coat,
    // p: its middle; v: its speed; r: its size; look: [x, y] where the pupils point; squash: < 1 flattened; heat: 0 to 1;
    // lie: how far its tip trails behind it (0: stands up); scared: eyes wide
    pose(t, { p, v = [0, 0, 0], r = 0.6, look = [0, 0], squash = 1, heat = 0, lie = 1, scared = 0, yaw = 0, roll = 0 }) {
      g.visible = r > 0.001
      if (!g.visible) return
      const speed = Math.hypot(v[0], v[1]), k = clamp((speed - 1.5) / 7) * lie, long = squash * (1 + 0.3 * k)
      g.position.set(...p)
      dir.set(-v[0], -v[1], 0).normalize()
      turn.setFromUnitVectors(up, dir.lengthSq() ? dir : up)
      body.quaternion.copy(still.identity().slerp(turn, k))
      g.rotation.set(0, yaw, roll)
      body.scale.set(r / Math.sqrt(long), r * long, r / Math.sqrt(long))
      // (the face stays the right way up when the body lies down)
      face.quaternion.copy(body.quaternion).invert()
      const blink = Math.max(0, 1 - Math.abs(((t + phase * 0.37) % 2.7) - 0.12) / 0.09), shut = Math.max(blink, 0.16 - 0.16 * scared)
      for (const { p: q, l, e } of eyes) {
        q.position.set(clamp(look[0], -1, 1) * 0.1, clamp(look[1], -1, 1) * 0.1, 0.135)
        l.rotation.x = -Math.PI / 2 + shut * Math.PI * 0.98
        e.scale.setScalar(1 + 0.24 * scared)
      }
      coat.emissiveIntensity = heat * 0.8
    },
  }
}
// how fast something goes whose place is known at every moment
export function speedOf(where, t) {
  const a = where(t - 0.02), b = where(t + 0.02)
  return a.map((x, i) => (b[i] - x) / 0.04)
}
