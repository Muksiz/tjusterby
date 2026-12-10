// The bus, with its indicators.
import * as THREE from 'three'
import { part, merge, box } from '../../world/kit.js'
import { GLASS, wheels, lamps, vehicle } from './parts.js'
import { addBeams, BLINK_OFF, BLINK_ON, blinkSprite, sideMarkers } from './lights.js'
import { hubs, mirrors, addDetail, detailGeo } from './detail.js'

// the close-up detail (detail.js): mirrors out ahead of the front, and the wheels' hubs
const busDetail = detailGeo([...mirrors(5.05, 3.1, 1.3), ...hubs([3.4, -3.2], 1.2, .55, .5)])

const busGeo = merge([
  part(box(10.4, 2.6, 2.6), 0x2f6fb3, { y: .55 }),
  part(box(10.42, 1.1, 2.62), GLASS, { y: 1.9 }),
  part(box(10.4, .35, 2.6), 0xf4f4f2, { y: 3.1 }),
  part(box(.12, 1.7, 2.3), GLASS, { x: 5.2, y: 1.4 }),
  part(box(.12, .4, 1.6), 0xffb02e, { x: 5.22, y: 2.85 }),
  part(box(6, .25, 1.8), 0xd9dcde, { x: -1, y: 3.4 }),
  ...wheels([3.4, -3.2], 1.2, .55, .5),
])
// the bus's indicators: a lamp at each corner and a repeater on each side (model +z is the right), and a glow at the
// corners; userData.blink(side, t): -1 left, 1 right, 0 off
const BLINK_AT = [[5.23, 1.45], [-5.23, 1.45]]
const busBlink = [-1, 1].map(sd => merge([...BLINK_AT.map(([x, y]) => part(box(.14, .32, .42), 0xffffff, { x, y, z: sd * 1.08 })), part(box(.5, .18, .06), 0xffffff, { x: 3.2, y: .2, z: sd * 1.32 })]))
export const buss = () => {
  const g = vehicle(busGeo, lamps(5.25, -5.25, .95, .95)); addBeams(g, 5.25, .95, .95)
  addDetail(g, busDetail)
  // the side marker lamps, along the bottom edge of each side: two ahead of the front wheels, three between the wheels
  // and two behind the back ones (they blink with its indicators: vehicles.js)
  sideMarkers(g, [[g, [4.85, 4.3, 1.5, .1, -1.3, -4.25, -4.85].map(x => [x, .58]), 1.31]])
  const _blinkSprite = blinkSprite()
  const sides = [-1, 1].map((sd, k) => {
    const m = new THREE.Mesh(busBlink[k], BLINK_OFF), glow = BLINK_AT.map(([x, y]) => { const q = new THREE.Sprite(_blinkSprite); q.position.set(x * 1.02, y, sd * 1.15); q.scale.setScalar(2.4); q.visible = false; return q })
    g.add(m, ...glow)
    return { m, glow }
  })
  g.userData.blink = (side, t) => {
    const on = side !== 0 && (t * 1.6) % 1 < .5
    sides.forEach(({ m, glow }, k) => { const lit = on && side === (k ? 1 : -1); m.material = lit ? BLINK_ON : BLINK_OFF; glow.forEach(q => { q.visible = lit }) })
  }
  return g
}

