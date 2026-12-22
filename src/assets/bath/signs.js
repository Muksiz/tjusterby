// The simhall's printed matter (issue #427), all on one sheet: signs over the doors, the prices, the café's board, the map
// of the place, depths and lane numbers. Each is painted once and hung wherever the list below says.
import * as THREE from 'three/webgpu'

import { WIDE, HIGH, SHEET, HANG } from './signlist.js'

const INK = '#17363f', TEAL = '#0f8a93', CREAM = '#fbf7ec'
export function signSheet() {
  const cv = document.createElement('canvas')
  cv.width = WIDE; cv.height = HIGH
  const g = cv.getContext('2d')
  g.fillStyle = '#fff'; g.fillRect(0, 0, WIDE, HIGH)
  for (const s of Object.values(SHEET)) {
    g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip(); g.translate(s.x, s.y)
    s.paint(g, s.w, s.h, { INK, TEAL, CREAM })
    g.restore()
  }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
// a room's signs as one geometry, with what the simhall's shaders ask of a corner
export function signGeometry(room) {
  const list = HANG.filter(h => h.room === room)
  if (!list.length) return null
  const pos = [], nor = [], uv = [], col = [], fin = []
  for (const h of list) {
    const s = SHEET[h.sign], w = h.w, t = w * s.h / s.w, flat = h.flat, c = Math.cos(h.ry ?? 0), k = Math.sin(h.ry ?? 0)
    const P = (u, v) => flat ? [h.x + u * w * c - v * t * k, h.y, h.z - u * w * k - v * t * c] : [h.x + u * w * c, h.y + v * t, h.z - u * w * k]
    const q = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], e = .75
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [u, v] = q[i]
      pos.push(...P(u, v)); nor.push(...(flat ? [0, 1, 0] : [k, 0, c]))
      uv.push((s.x + e + (u + .5) * (s.w - 2 * e)) / WIDE, 1 - (s.y + e + (.5 - v) * (s.h - 2 * e)) / HIGH); col.push(65535, 65535, 65535, 2184); fin.push(0, h.lit ? 255 * h.lit : 0, 0, 0)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(col), 4, true)); g.setAttribute('finish', new THREE.BufferAttribute(Uint8Array.from(fin), 4, true))
  return g
}

