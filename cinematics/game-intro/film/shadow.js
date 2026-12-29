// Soft contact occlusion for the little objects in the intro's stylised sets.
import { T, bitmap, form } from '../../trailer/art/workshop.js'

const map = bitmap(256, 256, g => {
  const fall = g.createRadialGradient(128, 128, 2, 128, 128, 128)
  for (const [k, c] of [[0, '#000'], [.48, '#000e'], [.72, '#0009'], [1, '#0000']]) fall.addColorStop(k, c)
  g.fillStyle = fall
  g.fillRect(0, 0, 256, 256)
})
export function contact(p, x, y, z, w, d, opacity = .87) {
  const a = form(p, new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false }), x, y, z)
  a.rotation.x = -Math.PI / 2
  return a
}
