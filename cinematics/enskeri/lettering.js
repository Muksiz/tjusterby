// What is written on the film: the leader's countdown, the newsreel's title, intertitles and captions. Drawn on a field of
// 1280 x 720 and laid over the picture before the projector (wear.js) gets it, so that the letters weave with the rest.
import * as T from 'three'
import { type } from '../arkivet-lib/print.js'
import { lines, cuts } from './plan.js'

const INK = '#0d0c0b',
  CHALK = '#f3efe4'
function frame(c) {
  c.strokeStyle = CHALK
  c.lineWidth = 5
  c.strokeRect(92, 70, 1096, 580)
  c.lineWidth = 1.5
  c.strokeRect(104, 82, 1072, 556)
  // a drum in each corner
  for (const x of [92, 1188])
    for (const y of [70, 650]) {
      c.fillStyle = INK
      c.fillRect(x - 26, y - 30, 52, 60)
      c.fillStyle = CHALK
      c.fillRect(x - 16, y - 21, 32, 42)
      c.fillStyle = INK
      for (const d of [-9, 7]) c.fillRect(x - 16, y + d, 32, 2.5)
    }
}
const paint = {
  leader(c, t) {
    const n = 3 - Math.floor(t / 0.6),
      u = (t / 0.6) % 1
    c.fillStyle = '#a9a59b'
    c.fillRect(-20, -20, 1320, 760)
    c.fillStyle = '#6f6c65'
    c.beginPath()
    c.moveTo(640, 360)
    c.arc(640, 360, 900, -Math.PI / 2, -Math.PI / 2 + u * 2 * Math.PI)
    c.fill()
    c.strokeStyle = INK
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(0, 360)
    c.lineTo(1280, 360)
    c.moveTo(640, 0)
    c.lineTo(640, 720)
    c.stroke()
    c.strokeStyle = CHALK
    c.lineWidth = 9
    for (const r of [232, 268]) {
      c.beginPath()
      c.arc(640, 360, r, 0, 2 * Math.PI)
      c.stroke()
    }
    type(c, String(Math.max(1, n)), 640, 378, 330, INK, true)
  },
  title(c, text) {
    const [name, year, news] = text.split('|')
    c.fillStyle = INK
    c.fillRect(-20, -20, 1320, 760)
    // rays behind the name, as from a rising sun or a leaking drum
    c.save()
    c.beginPath()
    c.rect(104, 82, 1072, 556)
    c.clip()
    c.fillStyle = '#33302b'
    for (let i = 0; i < 24; i += 2) {
      c.beginPath()
      c.moveTo(640, 640)
      c.arc(640, 640, 1300, Math.PI + (i * Math.PI) / 24, Math.PI + ((i + 1) * Math.PI) / 24)
      c.fill()
    }
    c.restore()
    frame(c)
    type(c, name, 640, 262, 100, CHALK, true, 980)
    type(c, year, 640, 375, 50, CHALK)
    type(c, news, 640, 492, 78, CHALK, true)
  },
  card(c, text) {
    c.fillStyle = INK
    c.fillRect(-20, -20, 1320, 760)
    frame(c)
    text.split('|').forEach((row, i, all) => type(c, row, 640, 366 + (i - (all.length - 1) / 2) * 104, 82, CHALK, true, 980))
  },
  end(c, text) {
    text.split('|').forEach((row, i, all) => type(c, row, 640, 360 + (i - (all.length - 1) / 2) * 76, 56, CHALK))
  },
  caption(c, text) {
    c.font = '600 43px Rubik'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    c.lineWidth = 11
    c.strokeStyle = 'rgba(12,10,8,.86)'
    c.strokeText(text, 640, 622, 1130)
    c.fillStyle = '#fffdf4'
    c.fillText(text, 640, 622, 1130)
  },
}
export function lettering(renderer) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 2560, height: 1440 }),
    c = canvas.getContext('2d')
  c.scale(2, 2)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, toneMapped: false }),
    ),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  camera.position.z = 1
  let last
  return t => {
    const leader = t < cuts.title,
      line = lines.find(([a, b]) => t >= a && t < b)
    if (!leader && !line) return
    const key = leader ? t : line[2]
    if (last !== key) {
      last = key
      c.clearRect(-20, -20, 1320, 760)
      if (leader) paint.leader(c, t)
      else paint[line[3] ?? 'caption'](c, line[2])
      map.needsUpdate = true
    }
    renderer.render(screen, camera)
  }
}
