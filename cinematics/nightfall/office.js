// Nightfall's close-ups. Take the two drafting displays and the boardroom slide out of the
// shared atlas before the bake, then hang full-resolution artwork in their original frames.
import * as T from 'three/webgpu'
import { canvas, picture } from '../../src/assets/oil/panels.js'

function page(g, w, h, title) {
  g.fillStyle = '#091d32'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#134062'
  g.fillRect(0, 0, w, 62)
  g.fillStyle = '#deeffc'
  g.font = 'bold 29px sans-serif'
  g.fillText(title, 28, 42)
  g.fillStyle = '#57ddbe'
  g.fillText('● DRIFT', 656, 42)
  g.font = '25px monospace'
  g.textAlign = 'center'
}
function drawing(g, w, h) {
  page(g, w, h, 'NÄSTE    /    DESTILLATION')
  for (const [x, id, temp, top] of [[144, 'V-101', 372, 206], [400, 'V-102', 298, 104], [656, 'V-103', 125, 163]]) {
    const bottom = 360
    g.strokeStyle = '#86bfd7'
    g.lineWidth = 5
    g.fillStyle = '#234058'
    g.beginPath()
    g.roundRect(x - 54, top, 108, bottom - top, 40)
    g.fill()
    g.stroke()
    for (let y = top + 44; y < bottom - 30; y += 31) {
      g.fillStyle = '#5384a4'
      g.fillRect(x - 48, y, 96, 3)
    }
    g.fillStyle = '#ecf6ff'
    g.fillText(id, x, 402)
    g.fillStyle = '#f6c157'
    g.fillText(temp + '°C', x, 442)
  }
  g.lineWidth = 6
  for (const [i, points] of [[[22, 303], [90, 303]], [[144, 206], [144, 143], [346, 143]], [[454, 262], [540, 262], [540, 208], [602, 208]], [[710, 304], [785, 304]]].entries()) {
    g.strokeStyle = i % 2 ? '#f5bc57' : '#52d8b8'
    g.beginPath()
    for (const p of points) g.lineTo(...p)
    g.stroke()
  }
}
function inventory(g, w, h) {
  page(g, w, h, 'NÄSTE    /    TANKNIVÅER')
  for (const [i, level] of [74, 51, 82, 38].entries()) {
    const x = 119 + i * 187
    g.fillStyle = '#203b56'
    g.fillRect(x - 62, 116, 124, 234)
    g.fillStyle = i % 2 ? '#52a2de' : '#4fc6bc'
    g.fillRect(x - 62, 350 - 2.34 * level, 124, 2.34 * level)
    for (let y = 124; y < 348; y += 15) {
      g.fillStyle = '#b7d8e9'
      g.fillRect(x - 62, y, 12, 2)
    }
    g.fillStyle = '#e3f7ff'
    g.fillText(level + ' %', x, 322)
    g.fillText('TK-0' + (i + 1), x, 402)
  }
}
function strategy(g, w, h) {
  g.fillStyle = '#d6e2eb'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#004877'
  g.fillRect(0, h - 28, w, 28)
  g.font = 'bold 62px sans-serif'
  g.fillText('STRATEGI 2035', 90, 129)
  for (const [i, line] of ['Sälj mer', 'Läck mindre'].entries()) {
    g.fillStyle = '#146ea5'
    g.beginPath()
    g.arc(117, 266 + i * 125, 14, 0, 7)
    g.fill()
    g.font = '55px sans-serif'
    g.fillStyle = '#102941'
    g.fillText(line, 165, 285 + i * 125)
  }
}

export function displays(site) {
  const panels = []
  for (let i = site.screens.length - 1; i >= 0; i--) {
    const s = site.screens[i]
    const slide = s.kind === 'slides0' && s.w > 4
    if (!slide && !(s.kind === 'flow' && Math.hypot(s.x + 195.2, s.z - 115.72, s.y - 10.46) < .4)) continue
    site.screens.splice(i, 1)
    const w = slide ? 1200 : 800, cv = canvas(w, Math.round(w * s.h / s.w))
    const draw = slide ? strategy : s.x < -195.2 ? drawing : inventory
    draw(cv.getContext('2d'), w, cv.height)
    const panel = new T.Mesh(new T.PlaneGeometry(s.w, s.h), new T.MeshBasicMaterial({ map: picture(cv) }))
    panel.position.set(s.x, s.y, s.z)
    panel.rotation.y = s.a
    panels.push(panel)
  }
  return panels
}
