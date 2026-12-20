// Näste's logo as it is on the side of the game's tanker: the green and blue faces of the trailer's own model, seen
// straight from the side and painted on a canvas with a clear ground.
import * as tank from '../../../src/assets/vehicles/tanker-cab-trailer.js'
import S from '../../../src/assets/vehicles/tanker-cab-trailer.shapes.js'
import { T, bitmap } from './workshop.js'

let faces
function read() {
  const { position: p, color: c } = tank.rest.attributes
  const out = []
  let from = 0
  for (let i = 1; S['body' + i]; i++) {
    const n = S['body' + i].f.length
    if (i === 1 || i === 5)
      for (let k = from; k < from + n; k += 3) {
        const at = [0, 1, 2].map((j) => [p.getX(k + j), p.getY(k + j), p.getZ(k + j)])
        if (at.every((q) => q[2] > 0)) out.push({ at, ink: new T.Color(c.getX(k), c.getY(k), c.getZ(k)).getStyle() })
      }
    from += n
  }
  return out
}
// 'mark' is the drop, 'word' the name. Returns { map, aspect } for a plane.
export function nasteLogo(which) {
  faces ??= read()
  const mine = faces.filter(({ at }) => at[0][0] > -1.8 === (which === 'mark'))
  const xs = mine.flatMap(({ at }) => at.map((q) => q[0])),
    ys = mine.flatMap(({ at }) => at.map((q) => q[1]))
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0
  const k = 1000 / Math.max(w, h), pad = 8
  const map = bitmap(Math.ceil(w * k) + 2 * pad, Math.ceil(h * k) + 2 * pad, (g) => {
    g.lineWidth = 1.5
    g.lineJoin = 'round'
    for (const { at, ink } of mine) {
      g.fillStyle = g.strokeStyle = ink
      g.beginPath()
      for (const [x, y] of at) g.lineTo(pad + (x - x0) * k, pad + (y0 + h - y) * k)
      g.closePath()
      g.fill()
      g.stroke()
    }
  })
  return { map, aspect: map.image.width / map.image.height }
}
