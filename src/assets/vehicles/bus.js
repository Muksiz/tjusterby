// The bus, with its indicators and side markers: drawn in Tinkercad (bus10.js) in its own livery, always the same.
import * as THREE from 'three/webgpu'
import { MAT } from '../../world/kit.js'
import { glazed } from '../../world/carcoat.js'
import { vehicle } from './parts.js'
import { addBeams, BLINK_OFF, BLINK_ON, blinkSprite, markerSides, noPick } from './lights.js'
import { splitTris } from './shape.js'
import { rest, front, rear, drl, indicators, markers, sign, AXLES } from './bus10.js'

// its orange lamps as the model groups them (bus10.js): the indicators (the turn signals at its corners, and the side
// repeaters behind the front wheels, blinking with them) and the side markers along its sides; each split into left
// (-z) and right (+z)
const sideOf = (x, y, z) => z < 0 ? 'L' : 'R'
const IND = indicators ? splitTris(indicators, sideOf) : {}, MARK = markers ? splitTris(markers, sideOf) : {}
// (its windows, over the wheels and under what stands on the roof)
glazed(rest, 1.35, 3.05)
rest.computeBoundingBox()
const END = rest.boundingBox.max.x * .85
// the indicators' glows: at the middle of each side's turn signal, front and back (the outer 15 % of its length; the
// side repeaters get none)
const GLOW_AT = ['L', 'R'].map(sd => {
  const p = IND[sd]?.attributes.position, at = []
  if (p) for (const end of [1, -1]) {
    const b = new THREE.Box3(), v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) if (p.getX(i) * end > END) b.expandByPoint(v.fromBufferAttribute(p, i))
    if (!b.isEmpty()) at.push(b.getCenter(new THREE.Vector3()))
  }
  return at
})
// the route number displays, front and back (sign, #FBFBFB in Tinkercad): the box itself is not drawn (see-through),
// only its number, dimly lit orange, on its outer face. userData.route(text) sets it ('' or null: dark)
export const BUS_SIGN = sign
const DISPLAYS = sign ? Object.entries(splitTris(sign, x => x > 0 ? 'front' : 'rear')).map(([k, geo]) => {
  geo.computeBoundingBox()
  const b = geo.boundingBox, out = k === 'front' ? 1 : -1
  return { out, w: b.max.z - b.min.z, h: b.max.y - b.min.y, at: new THREE.Vector3(out > 0 ? b.max.x + .005 : b.min.x - .005, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2) }
}) : []
// a route number drawn in orange on a clear canvas the shape of its display (w by h), cached
const ROUTE_TEX = new Map()
export function routeTex(text, w, h) {
  const key = `${text}|${w.toFixed(2)}|${h.toFixed(2)}`
  if (ROUTE_TEX.has(key)) return ROUTE_TEX.get(key)
  const H = 64, W = Math.max(64, Math.round(H * w / h)), cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  let px = H * .8
  g.font = `bold ${px}px monospace`
  const tw = g.measureText(text).width
  if (tw > W * .9) { px *= W * .9 / tw; g.font = `bold ${px}px monospace` }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgb(255,140,30)'
  g.fillText(text, W / 2, H / 2 + px * .05)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  ROUTE_TEX.set(key, t)
  return t
}
front.computeBoundingBox()
const fb = front.boundingBox

// userData.blink(side, t): -1 left, 1 right, 0 off; userData.markers(side, t): the side markers (lit, blinking with them);
// userData.route(text): the number on its displays
export const buss = () => {
  const g = vehicle(rest, { front, rear }, false, MAT.vcCar)
  addBeams(g, fb.max.x - .1, fb.max.z - .3, (fb.min.y + fb.max.y) / 2)
  const shown = DISPLAYS.map(d => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h).rotateY(d.out * Math.PI / 2),
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0xb0b0b0 }))
    m.position.copy(d.at); m.visible = false; m.raycast = noPick; Object.assign(m.userData, { noSnow: true, display: true }); g.add(m)
    return { m, d }
  })
  g.userData.route = text => { for (const { m, d } of shown) { m.visible = !!text; if (text) { m.material.map = routeTex(String(text), d.w, d.h); m.material.needsUpdate = true } } }
  // the marker lamps high on its front corners (#FAFAFA in Tinkercad: drl), lit dimly day and night
  if (drl) g.add(new THREE.Mesh(drl, MAT.drl))
  markerSides(g, ['L', 'R'].map(sd => MARK[sd] ? [g.add(new THREE.Mesh(MARK[sd])) && g.children.at(-1)] : []))
  const _blinkSprite = blinkSprite()
  const sides = ['L', 'R'].map((sd, k) => {
    const m = new THREE.Mesh(IND[sd] ?? new THREE.BufferGeometry(), BLINK_OFF)
    const glow = GLOW_AT[k].map(at => { const q = new THREE.Sprite(_blinkSprite); q.position.copy(at).multiplyScalar(1.01); q.scale.setScalar(1.8); q.visible = false; q.raycast = noPick; return q })
    g.add(m, ...glow)
    return { m, glow }
  })
  g.userData.blink = (side, t) => {
    const on = side !== 0 && (t * 1.6) % 1 < .5
    sides.forEach(({ m, glow }, k) => { const lit = on && side === (k ? 1 : -1); m.material = lit ? BLINK_ON : BLINK_OFF; glow.forEach(q => { q.visible = lit }) })
  }
  // (steered by its axles, vehicles.js articulate: the front one and the rear, 59.6 mm apart in Tinkercad)
  g.userData.axles = AXLES
  return g
}
