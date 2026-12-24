// What the map check (src/devtools/mapcheck.js) draws on the map: the square being gone through, and the marks put on it (a
// numbered pin, or a drawn line with its number at its start). Over everything, and not part of the game's scenery.
import * as THREE from 'three/webgpu'

const flat = color => new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true, opacity: .95, side: THREE.DoubleSide, fog: false, toneMapped: false })
// a flat band w wide along P ([x, z] each), laid over the ground; loop: closed
export function band(P, w, yAt, mat, loop = false) {
  const Q = loop ? [...P, P[0]] : P, pos = [], idx = []
  Q.forEach((p, i) => {
    const a = i ? Q[i - 1] : loop ? Q[Q.length - 2] : p, b = i < Q.length - 1 ? Q[i + 1] : loop ? Q[1] : p, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1
    const y = yAt(p[0], p[1]) + .6, ox = -dz / l * w / 2, oz = dx / l * w / 2
    pos.push(p[0] + ox, y, p[1] + oz, p[0] - ox, y, p[1] - oz)
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k) }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  const m = new THREE.Mesh(g, mat)
  m.renderOrder = 998
  m.frustumCulled = false
  return m
}
const along = (a, b, step) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]) }
function numberSprite(n) {
  const c = document.createElement('canvas'), x = c.getContext('2d')
  c.width = c.height = 64
  x.fillStyle = '#ff2bd6'; x.beginPath(); x.arc(32, 32, 29, 0, 7); x.fill()
  x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke()
  x.fillStyle = '#fff'; x.font = `700 ${n > 99 ? 26 : 34}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 32, 35)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, fog: false, toneMapped: false }))
  s.scale.setScalar(.028)
  s.renderOrder = 1000
  return s
}

export function createMapMarks(scene, yAt) {
  const square = new THREE.Group(), marks = new THREE.Group(), edge = flat(0xffffff), pink = flat(0xff2bd6)
  scene.add(square, marks)
  const clear = g => { while (g.children.length) { const o = g.children[0]; if (o.isSprite) { o.material.map.dispose(); o.material.dispose() } else o.geometry.dispose(); g.remove(o) } }
  return {
    // c: { x0, z0, x1, z1 }, or null for none
    square(c) {
      clear(square)
      if (!c) return
      const K = [[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]]
      square.add(band(K.flatMap((p, i) => along(p, K[(i + 1) % 4], 4)), 1.2, yAt, edge, true))
    },
    // list: [{ n, pts: [[x, z], …] }]
    marks(list) {
      clear(marks)
      for (const { n, pts } of list) {
        if (pts.length > 1) marks.add(band(pts, 2, yAt, pink))
        const s = numberSprite(n), [x, z] = pts[0]
        s.position.set(x, yAt(x, z) + 1, z)
        marks.add(s)
      }
    },
  }
}
