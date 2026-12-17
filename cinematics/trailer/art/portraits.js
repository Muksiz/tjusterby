// Keep the intro's proportions, lens rims, smile and cap seams across the cast.
import { buildHead } from '../../intro/gfx/driver.js'
import { PI, sin, node, finish, oval } from './workshop.js'

export function portrait(body, id, { glasses = true } = {}) {
  const cap = finish([0xa02c28, 0x243849, 0xdb8b21, 0x395453, 0x386f72][id % 5])
  const {
    head: face,
    hat,
    setFace,
  } = buildHead(
    {
      cap,
      capDark: finish(cap.color.clone().multiplyScalar(0.52)),
      skin: finish(0xd99a7c, 0.72),
      skinSh: finish(0xb87a62, 0.78),
      hair: finish(id % 2 ? 0x764d32 : 0x433732),
      dark: finish(0x191719),
      white: finish(0xf2efe8),
      iris: finish(0x2a4a6a),
      lip: finish(0x8a3a34),
    },
    null,
    { glasses },
  )
  const head = node(body, 0, 0.65, 0)
  head.add(face)
  face.rotation.y = -PI / 2
  if (id === 1) {
    hat.visible = false
    oval(face, 0x764d32, -0.019, 0.069, 0, 0.092, 0.057, 0.091)
    oval(face, 0x764d32, 0.043, 0.081, 0.017, 0.058, 0.032, 0.069).rotation.z = 0.22
  }
  const mouth = oval(face, 0x50201a, 0.087, -0.048, 0, 0.005, 0.01, 0.019)
  function play(t, { yaw = 0, pitch = 0, open = 0, smile = 0 } = {}) {
    head.rotation.set(pitch, yaw, 0.024 * sin(2 * t + id), 'YXZ')
    mouth.visible = open > 0.01
    mouth.scale.y = 0.015 * open
    setFace(smile)
  }
  return { head, play }
}
