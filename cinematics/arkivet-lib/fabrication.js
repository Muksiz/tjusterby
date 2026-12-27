// Translate the film-local oilkit buffers to Three.js. Same cladding, signs and lamp positions as the level.
import * as T from 'three'
import { group, lanterns } from './model.js'
import { createSite } from './oilkit.js'
import { unit, chimney, tank } from './oilunits.js'
import { buildShip } from './oilship.js'

// Copied from src/world/geo.js so each unit gets the level's fittings.
export function rng(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  r.range = (a, b) => a + (b - a) * r()
  r.pick = a => a[Math.floor(r() * a.length)]
  r.int = (a, b) => Math.floor(a + (b - a + 1) * r())
  return r
}
export function panel(parent, x, y, z, w, h, paint, ry = 0, rx = 0) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: Math.min(1536, Math.round((1024 * h) / w)) })
  const c = canvas.getContext('2d', { willReadFrequently: true })
  c.scale(1, canvas.height / 640)
  paint(c)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 1
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, roughness: 0.88 }))
  mesh.position.set(x, y, z)
  mesh.rotation.order = 'YXZ'
  mesh.rotation.set(rx, ry, 0, 'YXZ')
  parent.add(mesh)
  return mesh
}
export function sign(g, label, x, y, z, w, h, a = 0, bg = '#15458f', fg = '#fff8e4') {
  return panel(
    g,
    x,
    y,
    z,
    w,
    h,
    c => {
      if (bg) {
        c.fillStyle = bg
        c.fillRect(0, 0, 1024, 640)
      }
      c.fillStyle = fg
      c.font = '600 430px Rubik'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(label, 512, 336, 910)
    },
    a,
  )
}
const coat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.64, metalness: 0.104, side: T.DoubleSide })
export function fabricate(g, build, { fine = true, night = true } = {}) {
  const s = createSite()
  s.chunk('site')
  build(s)
  for (const chunk of s.chunks.values())
    for (const buf of fine ? [chunk.main, chunk.grate, chunk.fine] : [chunk.main, chunk.grate]) {
      if (!buf.n) continue
      const geo = new T.BufferGeometry(),
        rgb = new Float32Array(3 * buf.n),
        normal = new Int8Array(3 * buf.n)
      const tint = new T.Color()
      for (let i = 0; i < buf.n; i++) {
        const j = 4 * i
        tint.setRGB(buf.col[j] / 255, buf.col[j + 1] / 255, buf.col[j + 2] / 255, T.SRGBColorSpace)
        tint.multiplyScalar(1 + buf.aux[j] / 45).toArray(rgb, 3 * i)
        for (let k = 0; k < 3; k++) normal[3 * i + k] = buf.nrm[j + k]
      }
      geo.setIndex(new T.BufferAttribute(buf.idx.slice(0, buf.m), 1))
      geo.setAttribute('position', new T.BufferAttribute(buf.pos.slice(0, 3 * buf.n), 3))
      geo.setAttribute('normal', new T.BufferAttribute(normal, 3, true))
      geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
      g.add(new T.Mesh(geo, coat))
    }
  for (const p of s.signs) {
    // (a name painted on a bent side lies along it, clear of where it bulges: flat, half of it would be inside the hull)
    const at = u => p.on?.at(u, 0) ?? 0,
      slope = (at(p.w / 2) - at(-p.w / 2)) / p.w,
      out = p.on ? 0.12 + Math.max(...[-0.3, -0.15, 0, 0.15, 0.3].map(u => at(u * p.w) - slope * u * p.w)) : 0
    sign(g, p.text.split('\n')[0], p.x + Math.sin(p.a) * out, p.y, p.z + Math.cos(p.a) * out, p.w, p.h, p.a - Math.atan(slope), p.bg, p.fg)
  }
  if (night && s.lamps.length)
    lanterns(
      g,
      s.lamps.map(l => [l.x, l.y, l.z]),
      1.85,
    )
  return g
}
export function tanker(parent) {
  return fabricate(group(parent), s => buildShip(s))
}
export function process(parent, x, z, kind, seed = 3, near = false) {
  return fabricate(group(parent, x, 0, z), s => unit(s, kind, { L: 57.6, D: 43.2, rnd: rng(seed * 31 + 7), reach: 36, ok: () => true }), {
    fine: near,
  })
}
export function battery(parent, x, z, n = 5, r = 8) {
  return fabricate(
    group(parent, x, 0, z),
    s => {
      for (let i = 0; i < n; i++) s.at(i * (r * 2 + 6), 0, 0, 0, () => tank(s, { r, h: r * 1.56, float: r > 10, name: 'T-' + (105 + i) }))
    },
    { fine: false },
  )
}
export function stack(parent, x, z, h) {
  return fabricate(group(parent, x, 0, z), s => chimney(s, h, 2.1, 3), { fine: false })
}
