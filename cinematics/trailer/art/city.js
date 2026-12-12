// A drowned city of setback towers, lit from inside. Streets far below, the surface far above.
import { T, PI, sin, cos, node, slab, drum, rod, form, lit, finish, instances, bitmap, range, rng, steel } from './workshop.js'

const box = new T.BoxGeometry()
const stone = finish(0x2c3a3c, 0.8),
  ledge = finish(0x3d4a48, 0.7),
  bronze = finish(0x6f5a34, 0.4, 0.75)

// A stack of shrinking storeys with fins from kerb to crown. Windows are collected and drawn in one go.
function tower(p, x, z, w, h, seed, windows) {
  const g = node(p, x, 0, z),
    rand = rng(seed * 97)
  let y = 0,
    size = w
  const tiers = 3 + (seed % 3)
  for (let i = 0; i < tiers; i++) {
    const tall = (h * [0.46, 0.25, 0.15, 0.09, 0.05][i]) / [0.86, 0.95, 1][tiers - 3]
    slab(g, stone, 0, y + tall / 2, 0, size, tall, size)
    slab(g, ledge, 0, y + tall, 0, size + 0.6, 0.5, size + 0.6)
    const n = Math.max(3, Math.round(size / 1.7))
    for (let f = 0; f < 4; f++) {
      const a = (f * PI) / 2
      for (let k = 0; k <= n; k++) {
        const q = (k / n - 0.5) * size
        const fin = slab(g, ledge, 0, 0, 0, 0.26, tall + (k === n >> 1 ? 1.5 : 0.6), 0.5)
        fin.position.set(q * cos(a) + (size / 2) * sin(a), y + tall / 2, -q * sin(a) + (size / 2) * cos(a))
        fin.rotation.y = a
        if (k === n) continue
        const c = ((k + 0.5) / n - 0.5) * size
        for (let r = 1.4; r < tall - 0.8; r += 1.9)
          if (rand() < 0.4)
            windows.push([
              x + c * cos(a) + (size / 2 + 0.05) * sin(a),
              y + r,
              z - c * sin(a) + (size / 2 + 0.05) * cos(a),
              a,
              (size / n) * 0.48,
              rand(),
            ])
      }
    }
    y += tall
    size *= 0.7
  }
  drum(g, bronze, 0, y + 1.5, 0, 0.5, 3)
  rod(g, bronze, 0.13, [0, y, 0], [0, y + 9, 0])
  return { g, y, beacon: form(g, new T.SphereGeometry(0.28, 12, 8), lit(0xe0563a, 1.2), 0, y + 9, 0) }
}

// Neon: a tube of light drawn twice, soft under sharp.
function neon(p, words, x, y, z, h, turn, color, upright = true) {
  const letters = [...words],
    cell = 160
  const map = bitmap(upright ? 256 : cell * letters.length, upright ? cell * letters.length : 256, (g, w, H) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, w, H)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '600 128px Inter'
    g.lineJoin = 'round'
    letters.forEach((c, i) => {
      const at = upright ? [w / 2, cell * (i + 0.5)] : [cell * (i + 0.5), H / 2]
      for (const [width, style] of [
        [26, color + '22'],
        [14, color + '55'],
        [6, color],
        [2, '#fff4e0'],
      ]) {
        g.lineWidth = width
        g.strokeStyle = style
        g.strokeText(c, ...at)
      }
    })
  })
  const g = node(p, x, y, z)
  g.rotation.y = turn
  const [w, tall] = upright ? [h / letters.length / 0.625, h] : [(h * letters.length) / 1.6, h]
  slab(g, finish(0x14191a, 0.7), 0, 0, -0.2, w * 0.9, tall + 0.8, 0.3)
  const face = new T.MeshBasicMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })
  form(g, new T.PlaneGeometry(w, tall), face, 0, 0, 0.05).castShadow = false
  return face
}

export function city(p) {
  const root = node(p, 0, -24, 0)
  slab(root, 0x1a2526, 0, -0.5, -50, 260, 1, 240)
  const windows = []
  const towers = [
    [-15, -13, 9, 44],
    [16, -19, 10, 52],
    [-18, -36, 11, 66],
    [15, -43, 9, 40],
    [31, -31, 12, 74],
    [-35, -24, 12, 58],
    [-13, -61, 10, 58],
    [23, -66, 13, 84],
    [-34, -58, 13, 80],
    [4, -88, 15, 96],
    [45, -54, 12, 60],
    [-52, -46, 13, 66],
    [-24, -86, 12, 72],
    [38, -90, 14, 78],
    [15, 4, 8, 34],
    [-16, 8, 8, 38],
  ].map(([x, z, w, h], i) => tower(root, x, z, w, h, i + 1, windows))
  const glass = new T.MeshBasicMaterial({ color: 0xffffff })
  const lights = instances(root, box, glass, windows.length, (o, i) => {
    const [x, y, z, a, w, k] = windows[i]
    o.position.set(x, y, z)
    o.rotation.y = a
    o.scale.set(w, 1.15, 0.06)
    return new T.Color(k < 0.75 ? 0xe9a552 : k < 0.9 ? 0xf0d9a4 : 0x5fb7a8).multiplyScalar(0.35 + 0.75 * ((k * 7) % 1))
  })
  lights.castShadow = false
  // glass passages between the towers
  for (const [a, b, y] of [
    [[-15, -13], [-18, -36], 27],
    [[16, -19], [31, -31], 33],
    [[-18, -36], [15, -43], 35],
    [[-35, -24], [-18, -36], 20],
    [[23, -66], [-13, -61], 31],
  ]) {
    const from = new T.Vector3(a[0], y, a[1]),
      to = new T.Vector3(b[0], y, b[1]),
      l = from.distanceTo(to)
    const way = node(root, ...from.clone().lerp(to, 0.5).toArray())
    way.lookAt(to.clone().applyMatrix4(root.matrixWorld))
    way.rotation.y = Math.atan2(to.x - from.x, to.z - from.z)
    way.rotation.x = way.rotation.z = 0
    const shell = finish(0x86a9a4, 0.1, 0.2, { transparent: true, opacity: 0.22, depthWrite: false })
    form(way, new T.CylinderGeometry(1.3, 1.3, l, 24, 1, true).rotateX(PI / 2), shell).castShadow = false
    slab(way, lit(0xd99a50, 0.7), 0, -0.75, 0, 1.3, 0.06, l)
    for (let i = 0; i < l / 2; i++) form(way, new T.TorusGeometry(1.34, 0.09, 8, 28), bronze, 0, 0, i * 2 - l / 2)
  }
  const signs = [
    neon(root, 'KORVKUNGEN', -10.1, 28.5, -8.3, 13, 0.5, '#ff5a36'),
    neon(root, 'GOOGOL', 10.6, 31, -14.6, 11, -0.35, '#4fc3d9'),
    neon(root, 'TJUSTERBY', -0.5, 46, -80.2, 6.4, 0, '#ffb347', false),
    neon(root, 'HOTELL', -11.9, 30, -31, 10, 0.4, '#ffb347'),
    neon(root, 'BIO', 10.2, 25.5, -38.4, 5.5, -0.3, '#e0475a'),
  ]
  for (const s of [-1, 1]) rod(root, steel, 0.12, [s * 2.2, 0, -14], [s * 2.2, 22, -14])
  return (t) => {
    signs.forEach((m, i) => {
      // GOOGOL has a loose connection
      const drop = i === 1 && sin(t * 11) + sin(t * 17.3) > 1.15 ? 0.25 : 1
      m.color.setScalar([0.85, 0.8, 0.4, 0.6, 0.5][i] * drop * (0.95 + 0.05 * sin(t * 31 + i)))
    })
    towers.forEach(({ beacon }, i) => (beacon.visible = sin(t * 1.6 + i * 1.3) > 0.2))
  }
}
export const bolts = (p, r, z, n = 13) =>
  range(n, (i) => {
    const a = (PI * (i + 0.5)) / n
    return form(p, new T.SphereGeometry(0.028, 8, 6), bronze, r * cos(a), 0.4 + r * sin(a), z)
  })
