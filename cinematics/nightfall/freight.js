// The same freight at Lager 5 and on Eagle S. The level supplies the pallet positions and placards.
import * as T from 'three/webgpu'
import { createModel, PAINT as C } from '../../src/world/oil/oilkit.js'
import { lift } from '../../src/world/oil/oilplan.js'
import { TYPES, pallet } from '../../src/assets/oil/drums.js'
import { bufGeometry } from '../../src/assets/oil/geometry.js'
import { canvas, picture, poison } from '../../src/assets/oil/panels.js'

export function freight() {
  const batches = new Map()
  return {
    pallet(x, y, z, type, deck) {
      const key = [deck, type, Math.floor(z / 6), Math.floor(x / 32)].join()
      if (!batches.has(key)) batches.set(key, { deck, type, poses: [] })
      batches.get(key).poses.push(new T.Matrix4().makeTranslation(x, y + (deck ? 0 : lift(x, z)), z))
    },
    install({ scene, eagle, air }) {
      const shapes = Array.from({ length: TYPES }, (_, type) => bufGeometry(createModel(s => pallet(s, type)).main))
      for (const { deck, type, poses } of batches.values()) {
        const parent = deck ? eagle : scene
        const mesh = new T.InstancedMesh(shapes[type], air.solid, poses.length)
        poses.forEach((pose, i) => mesh.setMatrixAt(i, pose))
        parent.add(mesh)
      }
    },
  }
}

function fascia(g) {
  const blue = g.createLinearGradient(0, 0, 0, 512)
  blue.addColorStop(0, '#155aa4')
  blue.addColorStop(1, '#003373')
  g.fillStyle = blue
  g.fillRect(0, 0, 2304, 512)
  g.strokeStyle = '#daeaff'
  g.lineWidth = 6
  g.strokeRect(26, 26, 2252, 460)
  g.fillStyle = '#00ba90'
  g.beginPath()
  g.arc(265, 256, 150, 0, 2 * Math.PI)
  g.fill()
  g.fillStyle = '#00a8ea'
  g.beginPath()
  g.arc(212, 206, 100, 0, 2 * Math.PI)
  g.fill()
  g.fillStyle = '#fbfdff'
  g.fillRect(527, 99, 5, 314)
  g.font = 'bold 348px sans-serif'
  g.shadowColor = '#001734'
  g.shadowOffsetY = 10
  g.shadowBlur = 12
  g.fillText('LAGER 5', 644, 382, 1510)
}

export function signs(site) {
  const panels = [], labels = new Map()
  for (const [text, w, h, draw] of [['LAGER 5', 2304, 512, fascia], ['ARSENIK', 1760, 480, poison]]) {
    const cv = canvas(w, h)
    draw(cv.getContext('2d'))
    const map = picture(cv)
    map.anisotropy = 16
    labels.set(text, new T.MeshBasicMaterial({ map, color: new T.Color().setScalar(text === 'ARSENIK' ? 1.35 : 1.22) }))
  }
  site.chunk('placards')
  site.signs = site.signs.filter(({ text, w, h, x, y, z, a }) => {
    if (!labels.has(text)) return true
    const front = text === 'LAGER 5', out = front ? .32 : .024
    const panel = new T.Mesh(new T.PlaneGeometry(w, h), labels.get(text))
    panel.rotation.y = a
    panel.position.set(x + Math.sin(a) * out, y, z + Math.cos(a) * out)
    panels.push(panel)
    const base = y - h / 2 - lift(x, z)
    if (front) {
      const side = Math.sign(a)
      site.box(x + side * .117, base - .13, z, .39, h + .26, w + .26, C.dark)
      for (const dy of [-.09, h + .02]) site.box(x + side * .29, base + dy, z, .11, .069, w + .2, C.silver)
    }
    return false
  })
  return panels
}
