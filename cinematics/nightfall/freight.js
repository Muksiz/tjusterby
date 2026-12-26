// The same freight at Lager 5 and on Eagle S. The level supplies the pallet positions and placards.
import * as T from 'three/webgpu'
import { createModel, paint, PAINT as C } from '../../src/world/oil/oilkit.js'
import { lift } from '../../src/world/oil/oilplan.js'
import { bufGeometry } from '../../src/assets/oil/geometry.js'
import { canvas, picture } from '../../src/assets/oil/panels.js'

const enamel = [0x23547a, 0x506447, 0x858782, 0x903e26].map(c => paint(c, .72, { rust: .14 }))
const oak = paint(0x986c42, .16, { tex: 'plank' }), stripe = paint(0xf1ba34, .48, { rust: .11 })
const alloy = paint(0x939b9e, .87), lip = paint(0x44484a, .63, { rust: .25 })

function pallet(s, type) {
  for (const z of [-.51, 0, .51]) s.box(0, 0, z, 1.24, .099, .14, oak)
  for (let i = -3; i <= 3; i++) s.box(0, .099, i * .178, 1.24, .041, .16, i % 2 ? oak : C.worn)
  for (const x of [-.31, .31]) for (const z of [-.31, .31]) {
    const p = enamel[x > 0 && z < 0 && type === 1 ? 3 : type]
    const turn = (points, finish) => s.lathe(x, .14, z, points, finish, { seg: 36 })
    // Rolled edges, two pressed ribs and a recessed lid with a filler and vent.
    turn([[.284, .018], [.284, .855], [.27, .863], [0, .863]], p)
    for (const y of [0, .86]) turn([[.278, y], [.293, y + .003], [.295, y + .021], [.288, y + .029], [.268, y + .029], [.267, y]], alloy)
    for (const y of [.26, .565]) {
      turn([[.283, y], [.296, y + .015], [.296, y + .033], [.283, y + .048]], p)
      turn([[.2965, y + .017], [.2965, y + .026]], alloy)
    }
    turn([[.285, .65], [.285, .795]], stripe)
    for (const y of [.632, .809]) turn([[.285, y], [.285, y + .007]], C.cream)
    turn([[.229, .863], [.221, .869], [.215, .863]], lip)
    for (const e of [-1, 1]) {
      const a = type + z * 9 + x, u = x + e * .171 * Math.cos(a), v = z + e * .171 * Math.sin(a)
      const r = e < 0 ? .045 : .026
      s.cyl(u, 1.003, v, r, .01, lip)
      s.cyl(u, 1.013, v, r * .8, .009, alloy, { seg: 6 })
      s.box(u, 1.022, v, r, .003, .008, C.soot)
    }
    // A stamped inventory tag under the band, facing the aisle.
    const side = Math.sign(z)
    s.box(x, .508, z + side * .283, .144, .128, .006, C.cream)
    for (let j = 0; j < 9; j++) s.box(x - .052 + j * .013, .53, z + side * .287, j % 3 ? .005 : .01, .052, .002, C.soot)
    s.box(x, .595, z + side * .287, .116, .018, .002, C.red)
  }
}

export function freight() {
  const batches = new Map()
  return {
    pallet(x, y, z, type, deck) {
      const key = [deck, type, Math.floor(z / 6), Math.floor(x / 32)].join()
      if (!batches.has(key)) batches.set(key, { deck, type, poses: [] })
      batches.get(key).poses.push(new T.Matrix4().makeTranslation(x, y + (deck ? 0 : lift(x, z)), z))
    },
    install({ scene, eagle, air }) {
      const shapes = enamel.map((_, type) => bufGeometry(createModel(s => pallet(s, type)).main))
      for (const { deck, type, poses } of batches.values()) {
        const parent = deck ? eagle : scene
        const mesh = new T.InstancedMesh(shapes[type], air.solid, poses.length)
        poses.forEach((pose, i) => mesh.setMatrixAt(i, pose))
        parent.add(mesh)
      }
    },
  }
}

function warning(g) {
  g.fillStyle = '#ffbf18'
  g.fillRect(0, 0, 1760, 480)
  g.fillStyle = g.strokeStyle = '#141719'
  g.lineWidth = 12
  g.strokeRect(21, 21, 1718, 438)
  g.font = 'bold 302px sans-serif'
  g.fillText('ARSENIK', 422, 350, 1240)
  g.save()
  g.translate(246, 240)
  g.rotate(Math.PI / 4)
  g.fillStyle = '#fff5db'
  g.fillRect(-127, -127, 254, 254)
  g.strokeRect(-127, -127, 254, 254)
  g.restore()
  g.lineCap = 'round'
  g.lineWidth = 19
  for (const e of [-1, 1]) {
    g.beginPath()
    g.moveTo(246 + e * 71, 258)
    g.lineTo(246 - e * 71, 326)
    g.stroke()
  }
  g.beginPath()
  g.ellipse(246, 192, 69, 57, 0, 0, Math.PI * 2)
  g.fill()
  g.fillRect(212, 221, 68, 36)
  g.fillStyle = '#fff5db'
  for (const x of [219, 273]) {
    g.beginPath()
    g.arc(x, 202, 15, 0, Math.PI * 2)
    g.fill()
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
  for (const [text, w, h, draw] of [['LAGER 5', 2304, 512, fascia], ['ARSENIK', 1760, 480, warning]]) {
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
    } else {
      site.box(x, base - .009, z, w + .018, h + .018, .045, C.dark)
      for (const dx of [-.512, .512]) for (const dy of [.034, h - .034])
        site.lathe(x + dx, base + dy, z, [[0, -.031], [.012, -.031], [.012, .031], [0, .031]], C.steel, { axis: 'z', seg: 6, sharp: true })
    }
    return false
  })
  return panels
}
