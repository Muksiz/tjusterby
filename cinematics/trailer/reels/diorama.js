// The whole game as a museum model in 1:50: one flight from the cathedral out to sea. Everything on the plinth is in
// metres inside a scaled node.
import { mood } from '../art/dream.js'
import { ripples } from '../art/weather.js'
import { house } from '../art/village.js'
import { cottage, skiff } from '../art/town.js'
import { auto, lorry, tractor } from '../art/transport.js'
import { skoldvik } from '../art/skoldvik.js'
import { forFilm } from '../art/gameModel.js'
import { tankerModel } from '../../../src/world/tanker.js'
import { bellTowerModel } from '../../../src/assets/buildings/cathedral.js'
import { trTrain } from '../art/trTrain.js'
import { harbour } from '../art/municipality.js'
import { conifer, spruceGeometry } from '../art/trees.js'
import { T, PI, tau, sin, cos, E, mix, rng, range, node, slab, drum, rod, form } from '../art/workshop.js'
import { finish, surface, surfaceMat, instances, bitmap, black, cream, iron, steel, shot } from '../art/workshop.js'

const K = 0.02
const LONG = 760,
  DEEP = 190
const riverAt = (z) => 112 + 9 * sin(z * 0.028 + 0.6)
const shoreAt = (z) => 628 + 9 * sin(z * 0.05) + 5 * sin(z * 0.13) - (z < -20 ? -110 * E(-z, 20, 50) : 0)
function height(x, z) {
  const bank = E(Math.abs(x - riverAt(z)), 12, 18),
    coast = 1 - E(x, shoreAt(z) - 7, shoreAt(z))
  const knoll = 5 * E(-Math.hypot((x - 44) / 1.25, z + 24), -42, -22)
  const ridge = (4 + 2.5 * sin(x * 0.045)) * E(-z, 72, 94)
  return mix(-3, 2.5 + knoll + ridge, Math.min(bank, coast))
}

// Copies of a whole model: each of its meshes becomes one instanced mesh.
function copies(p, build, spots) {
  const pattern = new T.Group()
  build(pattern)
  pattern.updateMatrixWorld(true)
  const o = new T.Object3D(),
    m = new T.Matrix4()
  pattern.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isInstancedMesh) return
    const many = new T.InstancedMesh(mesh.geometry, mesh.material, spots.length)
    spots.forEach(([x, y, z, turn = 0, size = 1], i) => {
      o.position.set(x, y, z)
      o.rotation.y = turn
      o.scale.setScalar(size)
      o.updateMatrix()
      many.setMatrixAt(i, m.multiplyMatrices(o.matrix, mesh.matrixWorld))
    })
    many.castShadow = many.receiveShadow = true
    many.frustumCulled = false
    p.add(many)
  })
}
function gabled(p, m, w, h, d, rise, top, over = 0.4) {
  const s = new T.Shape()
  s.moveTo(-w / 2, 0)
  for (const [x, y] of [
    [-w / 2, h],
    [0, h + rise],
    [w / 2, h],
    [w / 2, 0],
  ])
    s.lineTo(x, y)
  form(p, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m, 0, 0, -d / 2)
  const run = Math.hypot(w / 2, rise)
  for (const k of [-1, 1]) {
    const r = node(p, (k * w) / 4, h + rise / 2, 0)
    r.rotation.z = -k * Math.atan2(rise, w / 2)
    slab(r, top, 0.15 * k, 0.12, 0, run + over, 0.22, d + over * 1.6)
  }
}
const white = finish(0xe3ded1, 0.85),
  slate = finish(0x2c2a2b, 0.7),
  brick = finish(0x8a4632, 0.85),
  pane = finish(0x24323a, 0.15, 0.4)

function cathedral(p) {
  const c = node(p, 44, height(44, -24), -24)
  c.rotation.y = 0.55
  gabled(c, white, 17, 9, 38, 15.5, slate, 0.8)
  // the brick gable with its whitened recesses
  for (const s of [-1, 1]) {
    const g = node(c, 0, 0, s * 19.05)
    const face = new T.Shape()
    face.moveTo(-8.2, 9.6)
    face.lineTo(0, 24)
    face.lineTo(8.2, 9.6)
    form(g, new T.ExtrudeGeometry(face, { depth: 0.2, bevelEnabled: false }), brick, 0, 0, s > 0 ? 0 : -0.2)
    for (let i = -3; i <= 3; i++) slab(g, white, i * 1.9, 11.6 + (3 - Math.abs(i)) * 1.5, s * 0.2, 0.75, 2.4 + (3 - Math.abs(i)) * 1.5, 0.2)
    slab(g, slate, 0, 2.6, s * 0.2, 2.6, 5.2, 0.3)
    drum(g, pane, 0, 7.4, s * 0.15, 1.1, 0.3, 'z')
  }
  for (const s of [-1, 1])
    for (let i = -3; i <= 3; i++) {
      slab(c, pane, s * 8.55, 5, i * 5, 0.2, 5, 1.5)
      slab(c, white, s * 8.9, 4, i * 5 + 2.5, 1, 8, 0.9)
    }
  const porch = node(c, 9.5, 0, 6)
  porch.rotation.y = PI / 2
  gabled(porch, white, 7, 4, 6, 5.5, slate)
  // the bell tower as the game has it (src/assets/buildings/cathedral.js): whitewashed stone, the wooden bell storey,
  // copper roof, clock lantern and a gilded cross, scaled to the model's tower
  const b = node(p, 70, height(70, -14), -14)
  b.scale.setScalar(0.72)
  b.add(forFilm(bellTowerModel(), { shadows: true }))
}
// A town house of old Porvoo, boarded and painted.
function townhouse(wall, w, d) {
  const paint = finish(wall, 0.85)
  return (p) => {
    gabled(p, paint, d, 5.4, w, 3.1, finish(0x5d3a2e, 0.85))
    slab(p, 0x8d8a84, 0, 0.25, 0, d + 0.15, 0.5, w + 0.15)
    const n = Math.floor(w / 2.6)
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const z = (i - (n - 1) / 2) * 2.5
        slab(p, cream, s * (d / 2 + 0.04), 2.9, z, 0.1, 1.9, 1.35)
        slab(p, pane, s * (d / 2 + 0.08), 2.9, z, 0.08, 1.6, 1.05)
        slab(p, cream, s * (d / 2 + 0.1), 3.1, z, 0.09, 0.09, 1.05)
      }
    for (const s of [-1, 1])
      for (const x of [-1.6, 1.6]) {
        slab(p, cream, x, 2.9, s * (w / 2 + 0.04), 1.35, 1.9, 0.1)
        slab(p, pane, x, 2.9, s * (w / 2 + 0.08), 1.05, 1.6, 0.08)
      }
    slab(p, brick, 0.8, 8.6, w * 0.2, 0.8, 1.8, 0.8)
  }
}
function tower(w, floors, skin) {
  return (p) => {
    const h = floors * 3.3
    slab(p, 0x8f9494, 0, 0.5, 0, w + 3, 1, w + 3)
    slab(p, skin, 0, h / 2 + 1, 0, w, h, w)
    for (let i = 0; i <= floors; i++) slab(p, 0xc3c8c8, 0, 1 + i * 3.3, 0, w + 0.5, 0.32, w + 0.5)
    for (const s of [-1, 1])
      for (let i = 0; i <= 8; i++) {
        const x = (i / 8 - 0.5) * w
        slab(p, steel, x, h / 2 + 1, (s * w) / 2 + s * 0.12, 0.13, h, 0.16)
        slab(p, steel, (s * w) / 2 + s * 0.12, h / 2 + 1, x, 0.16, h, 0.13)
      }
    slab(p, iron, w * 0.12, h + 2.4, 0, w * 0.5, 2.4, w * 0.4)
    rod(p, steel, 0.12, [w * 0.3, h + 1, w * 0.3], [w * 0.3, h + 8, w * 0.3])
  }
}
function manor(p) {
  const m = node(p, 318, 2.5, -38)
  const ochre = finish(0xc9a253, 0.85)
  slab(m, 0x8d8a84, 0, 0.4, 0, 33, 0.8, 14.6)
  slab(m, ochre, 0, 4.9, 0, 32, 8.2, 14)
  const roof = node(m, 0, 9, 0)
  roof.rotation.y = PI / 2
  gabled(roof, ochre, 14, 0.1, 32, 4.6, slate, 0.9)
  for (let i = -5; i <= 5; i++)
    for (const y of [2.9, 6.7])
      for (const s of [-1, 1]) {
        if (!i && y < 4 && s > 0) continue
        slab(m, cream, i * 2.8, y, s * 7.03, 1.5, 2.3, 0.1)
        slab(m, pane, i * 2.8, y, s * 7.08, 1.15, 1.95, 0.08)
        slab(m, cream, i * 2.8, y + 0.25, s * 7.12, 1.15, 0.1, 0.06)
      }
  for (const x of [-15.8, 15.8]) for (const s of [-1, 1]) slab(m, cream, x, 4.9, s * 6.9, 0.7, 8.2, 0.5)
  slab(m, cream, 0, 5, 9, 9, 0.5, 4.6)
  for (const x of [-4, -1.5, 1.5, 4]) drum(m, cream, x, 2.7, 10.8, 0.28, 4.4)
  slab(m, slate, 0, 2.2, 7.06, 1.7, 3.2, 0.1)
  for (const x of [-9, 9]) slab(m, brick, x, 14, 0, 1.4, 2.6, 1.4)
  for (const s of [-1, 1]) {
    const wing = node(m, s * 29, 0, 14)
    gabled(wing, ochre, 8, 4, 17, 3, slate)
    for (let i = -2; i <= 2; i++)
      for (const k of [-1, 1]) {
        slab(wing, cream, k * 4.04, 2.2, i * 3, 0.1, 1.6, 1.2)
        slab(wing, pane, k * 4.08, 2.2, i * 3, 0.1, 1.3, 0.9)
      }
    for (const x of [-1.9, 1.9]) {
      slab(wing, cream, x, 2.2, 8.54, 1.2, 1.6, 0.1)
      slab(wing, pane, x, 2.2, 8.58, 0.9, 1.3, 0.1)
    }
  }
}
function airport(p) {
  const a = node(p, 0, 2.5, 0)
  const term = node(a, 560, 0, -48)
  slab(term, 0xc9ccca, 0, 4, 0, 56, 8, 16)
  slab(term, pane, 0, 4, 8.05, 53, 5.4, 0.2)
  for (let i = 0; i <= 26; i++) slab(term, steel, i * 2.04 - 26.5, 4, 8.25, 0.18, 5.6, 0.25)
  slab(term, 0xe2e2dc, 0, 8.6, 1.5, 60, 0.7, 22)
  drum(a, 0xc9ccca, 522, 10, -46, 2.2, 20)
  const cab = drum(a, pane, 522, 21.8, -46, 4.2, 3.4)
  cab.rotation.y = 0.2
  drum(a, 0xe2e2dc, 522, 23.8, -46, 4.8, 0.6)
  drum(a, 0xe2e2dc, 522, 19.8, -46, 3.8, 0.7)
  rod(a, steel, 0.1, [522, 24, -46], [522, 30, -46])
}
// A twin-engined airliner, nose towards +x.
function airliner(p) {
  const body = finish(0xe6e6e0, 0.35),
    blue = finish(0x2a4a7d, 0.35)
  const hull = surface(30, 40, (u, v) => {
    const r = 1.95 * Math.min(1, Math.sqrt(Math.min(1, (1 - v) * 7 + 0.001)), 0.06 + 2.9 * v)
    const a = -u * tau
    return [(v - 0.5) * 37, r * cos(a) + (v < 0.32 ? (0.32 - v) * 3.6 : 0), r * sin(a)]
  })
  form(p, hull, body).material.side = T.DoubleSide
  for (const s of [-1, 1]) {
    const wing = new T.Shape()
    wing.moveTo(3.5, 0)
    wing.lineTo(-4.5, 17)
    wing.lineTo(-6.3, 17)
    wing.lineTo(-3.4, 0)
    const w = form(p, new T.ExtrudeGeometry(wing, { depth: 0.35, bevelEnabled: false }), body, 0.5, -0.9, 0)
    w.rotation.x = s * (PI / 2 - 0.09)
    const tail = new T.Shape()
    tail.moveTo(2, 0)
    tail.lineTo(-2, 6)
    tail.lineTo(-3.4, 6)
    tail.lineTo(-2, 0)
    const h = form(p, new T.ExtrudeGeometry(tail, { depth: 0.2, bevelEnabled: false }), body, -15.5, 1.5, 0)
    h.rotation.x = s * (PI / 2 - 0.1)
    drum(p, steel, 1.6, -2.1, s * 5.6, 1.05, 4, 'x')
    drum(p, black, 3.62, -2.1, s * 5.6, 0.85, 0.06, 'x')
    for (let i = 0; i < 26; i++) slab(p, black, 13 - i * 0.95, 0.5, s * 1.9, 0.4, 0.5, 0.12)
    slab(p, black, 16.2, 0.75, s * 0.75, 1, 0.55, 0.6)
  }
  const fin = new T.Shape()
  fin.moveTo(3.4, 0)
  fin.lineTo(-1.5, 7.4)
  fin.lineTo(-4, 7.4)
  fin.lineTo(-2.6, 0)
  form(p, new T.ExtrudeGeometry(fin, { depth: 0.3, bevelEnabled: false }), blue, -14.5, 1.9, -0.15)
}
function store(p, x, z, w, h, paint, name) {
  const s = node(p, x, 2.5, z)
  slab(s, 0xc3c3ba, 0, h / 2, 0, w, h, 22)
  for (let i = 0; i < w / 0.8; i++) slab(s, 0xadaea7, i * 0.8 - w / 2 + 0.4, h / 2, 11.04, 0.12, h, 0.12)
  slab(s, finish(paint, 0.6), 0, h - 1.6, 11.2, w * 0.86, 2.6, 0.4)
  const face = bitmap(1024, 128, (g, W, H) => {
    g.fillStyle = paint
    g.fillRect(0, 0, W, H)
    g.fillStyle = '#f0ece0'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '600 96px Inter'
    g.fillText(name, W / 2, H / 2 + 5)
  })
  form(s, new T.PlaneGeometry(w * 0.78, w * 0.0975), finish(0xffffff, 0.6, 0, { map: face }), 0, h - 1.6, 11.45)
  slab(s, pane, 0, 1.7, 11.1, w * 0.5, 3.2, 0.25)
  for (let i = 0; i < 4; i++) slab(s, iron, (i - 1.5) * w * 0.2, h + 0.7, -3, 2.6, 1.4, 2.6)
}

function model(env) {
  // The dawn sky is also the environment reflected by the model's water.
  const p = env.set('clear', 'inside')
  mood(env, 'sunny', 0.051)
  const sky = env.sky.uniforms
  sky.uSun.value.set(-0.74, 0.18, -1).normalize()
  sky.uZenith.value.setHex(0x1e4a8c)
  sky.uSunward.value.setHex(0xffc98e)
  sky.uHorizon.value.setHex(0x88bddc)
  sky.uClouds.value = 0.44
  sky.uCrisp.value = 0.86
  sky.uExposure.value = 0.94
  // Keep the horizon beyond the edge of the miniature throughout the flight.
  const trees = rng(110)
  const pine = new T.ConeGeometry(1, 1, 6)
  const green = finish(0x415e51, 0.96)
  for (let i = 0; i < 2; i++) {
    const crest = (x) => 0.13 + i * 0.32 + 0.15 * sin(x * 0.57 + i) + 0.064 * cos(x * 1.74) + 0.035 * sin(7 * x)
    const z = -8 - i * 8
    const ridge = surface(720, 5, (u, v) => {
      const x = u * 72 - 28
      return [x, crest(x) - 3 * v, z + 4 * v + 0.42 * sin(x * 2.4 + v)]
    })
    const hill = form(p, ridge, finish(i ? 0x73949a : 0x537564, 1))
    hill.castShadow = hill.receiveShadow = false
    const edge = instances(p, pine, green, 1800, (o) => {
      const x = 70 * trees() - 28
      const h = 0.064 + 0.166 * trees()
      const r = h * (0.18 + 0.22 * trees())
      o.position.set(x, crest(x) - 0.03 + h * 0.36, z + 0.53 - trees() * 1.14)
      o.scale.set(r, h, r)
      return new T.Color().setScalar(0.65 + 0.55 * trees())
    })
    edge.castShadow = edge.receiveShadow = false
  }
  env.ambient = 0.56
  p.add(new T.HemisphereLight(0xdce8f6, 0x7c6e58, 0.68))
  env.blur = 0.0065
  env.aperture = 0.014
  env.key.intensity = 0
  const sun = new T.DirectionalLight(0xffe9c9, 3.25)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.4, bottom: -2.4, near: 0.1, far: 12 })
  sun.shadow.bias = -0.00035
  sun.shadow.normalBias = 0.0055
  sun.shadow.radius = 2.2
  p.add(sun, sun.target)
  const walnut = surfaceMat(0x3a2415, 'oak', 1, 0.4, 0.0008)
  slab(p, walnut, 7.6, -0.13, 1.95, 15.5, 0.36, 0.09)
  slab(p, walnut, 7.6, -0.13, -1.95, 15.5, 0.36, 0.09)
  for (const x of [-0.13, 15.33]) slab(p, walnut, x, -0.13, 0, 0.09, 0.36, 3.98)
  slab(p, black, 7.6, -0.7, 0, 14.6, 1, 3.2)

  const g = node(p)
  g.scale.setScalar(K)
  const rand = rng(19)
  // The painted dividers and the cars share the same bay centres.
  const rows = [15.5, 28.5, 46.5], bayWidth = 2.7, lotX = 189
  // The painted ground: 5 pixels to the metre.
  const paint = bitmap(3800, 950, (c) => {
    c.scale(5, 5)
    c.translate(0, DEEP / 2)
    c.fillStyle = '#6f7350'
    c.fillRect(0, -95, LONG, DEEP)
    const r = rng(5)
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(48,56,32,.13)' : 'rgba(168,158,110,.12)'
      c.beginPath()
      c.arc(r() * LONG, r() * DEEP - 95, 0.5 + 3 * r(), 0, tau)
      c.fill()
    }
    const patch = (x, z, w, d, a, col, gap) => {
      c.save()
      c.translate(x, z)
      c.rotate(a)
      c.fillStyle = col
      c.fillRect(-w / 2, -d / 2, w, d)
      c.fillStyle = 'rgba(60,44,22,.22)'
      for (let i = -w / 2; i < w / 2; i += gap) c.fillRect(i, -d / 2, gap * 0.4, d)
      c.restore()
    }
    patch(290, 42, 62, 66, 0.1, '#b89f56', 1.6)
    patch(358, 38, 60, 60, -0.06, '#8c8a48', 1.2)
    patch(378, -40, 44, 70, 0.04, '#6b5238', 1)
    const road = (pts, w, col = '#57585a') => {
      c.strokeStyle = col
      c.lineWidth = w
      c.lineCap = 'butt'
      c.lineJoin = 'round'
      c.beginPath()
      pts.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](x, z))
      c.stroke()
    }
    road([[0, 12], [30, 14], [62, 22], [94, 16]], 6, '#8a8276')
    road([[26, 95], [30, 14], [12, -40]], 5, '#8a8276')
    road([[178, 8], [250, 8], [318, -2], [420, -2], [520, -4], [556, -30]], 6)
    road([[318, -2], [318, -26]], 5, '#a79c82')
    c.fillStyle = '#505255'
    c.fillRect(186, 12, 74, 40)
    c.fillRect(400, -80, 100, 74)
    c.fillStyle = '#6a6c6d'
    c.fillRect(524, -40, 84, 34)
    c.fillStyle = '#48494b'
    c.fillRect(500, 18, 112, 22)
    c.fillRect(150, -95, 24, DEEP)
    c.fillStyle = '#d6d3c6'
    for (let i = 0; i < 26; i++) for (const z of rows) c.fillRect(lotX + i * bayWidth - 0.07, z - 2.5, 0.14, 5)
    for (let i = -95; i < 95; i += 6) for (const x of [156, 168]) c.fillRect(x, i, 0.18, 3)
    for (const x of [151, 161.4, 162.8, 173]) c.fillRect(x, -95, 0.2, DEEP)
    for (let i = 0; i < 12; i++) c.fillRect(508 + i * 8.6, 28.7, 4.4, 0.6)
    for (let i = 0; i < 7; i++) c.fillRect(502, 20 + i * 2.8, 5, 1.2)
    c.fillRect(500, 18.8, 112, 0.3)
    c.fillRect(500, 38.8, 112, 0.3)
    c.fillStyle = '#7d7870'
    c.fillRect(0, -62.5, 520, 5)
    c.fillStyle = '#8b8880'
    c.fillRect(640, -95, 120, 50)
  })
  const top = surface(760, 190, (u, v) => {
    const x = u * LONG,
      z = v * DEEP - DEEP / 2
    return [x, height(x, z), z]
  })
  const uv = top.attributes.uv,
    at = top.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / LONG, 0.5 - at.getZ(i) / DEEP)
  form(g, top, finish(0xffffff, 0.95, 0, { map: paint, side: T.DoubleSide }))
  // the river and the sea: the plane lies under the land, which stands above it
  ripples(env, p, new T.PlaneGeometry(670 * K, (DEEP - 0.4) * K), 425 * K, 0.001, -0.2 * K, {
    color: 0x1d4f60,
    sun: 0xfff0da,
    size: 90,
    distortion: 0.5,
  })
  slab(g, 0x8d887d, 380, -7, DEEP / 2 - 0.2, LONG, 9, 0.4)

  // --- the old town
  cathedral(g)
  const kinds = [0xb98a45, 0x8f3b2c, 0xcfc3a3, 0x97a08c, 0xc29a6a].map((c, i) => townhouse(c, 9 + (i % 3) * 2, 7))
  const lots = kinds.map(() => [])
  for (let i = 0; i < 46; i++) {
    const row = i % 4,
      n = Math.floor(i / 4)
    const x = 6 + n * 8.1 + 2 * sin(i * 5),
      z = [2, 23, 34, -56][row] + 1.6 * sin(i * 3)
    if (x > 92 || (row === 0 && x > 78) || Math.abs(x - 28) < 6) continue
    lots[(i * 7) % 5].push([x, height(x, z), z, PI / 2 + 0.12 * sin(i * 9) + (i % 3 ? 0 : PI / 2)])
  }
  for (let i = 0; i < 12; i++) lots[(i * 3) % 5].push([134 + 3 * sin(i * 4), 2.5, -50 + i * 11, 0.1 * sin(i * 2)])
  kinds.forEach((k, i) => copies(g, k, lots[i]))
  copies(
    g,
    (q) => cottage(q, 0, 0, false, true),
    range(11, (i) => {
      const z = -34 + i * 9
      return [riverAt(z) - 17, 1.2, z, PI / 2 + 0.05 * sin(i * 3), 1.05]
    }),
  )
  for (let i = 0; i < 8; i++) {
    const z = -30 + i * 12
    const b = skiff(g, riverAt(z) + 7 * (i % 2 ? 1 : -0.6), z, i % 3 ? 0xd9d3c4 : 0x7c3328)
    b.position.y = 0.1
    b.rotation.y = PI / 2 + 0.2 * sin(i * 3)
  }
  // --- the railway
  const line = node(g, 0, 2.6, -60)
  // a steel truss bridge on two granite piers
  slab(line, 0x77756f, 112, -0.25, 0, 46, 0.5, 5)
  const girder = finish(0x5d6d66, 0.6, 0.3)
  for (const x of [98, 126]) slab(line, 0x8d887d, x, -3.2, 0, 2.6, 5.4, 6)
  for (const s of [-1, 1]) {
    rod(line, girder, 0.24, [92, 0.2, s * 2.7], [132, 0.2, s * 2.7])
    rod(line, girder, 0.24, [96, 6, s * 2.7], [128, 6, s * 2.7])
    for (let i = 0; i < 10; i++) {
      const x = 92 + i * 4
      rod(line, girder, 0.15, [x, i % 2 ? 6 : 0.2, s * 2.7], [x + 4, i % 2 ? 0.2 : 6, s * 2.7])
      if (i) rod(line, girder, 0.1, [x, 0.2, s * 2.7], [x, 6, s * 2.7])
    }
  }
  for (let i = 1; i < 9; i++) rod(line, girder, 0.1, [92 + i * 4, 6, -2.7], [92 + i * 4, 6, 2.7])
  for (const s of [-1, 1]) slab(line, steel, 260, 0.45, s * 0.76, 520, 0.18, 0.1)
  instances(line, new T.BoxGeometry(0.3, 0.16, 2.6), 0x8f8b83, 760, (o, i) => o.position.set(i * 0.68, 0.26, 0))
  const express = node(line, 0, 0.54, 0)
  trTrain(express, { cars: 5 }).train.position.x = 10
  // --- Kungsporten and the E18
  store(g, 208, -18, 34, 9, '#a33a2c', 'KORVKUNGEN')
  store(g, 240, -18, 26, 8.4, '#2a5a92', 'BYGG-BOSSE')
  store(g, 266, -16, 18, 7.4, '#20386f', 'MOTONET')
  const pylon = node(g, 181, 2.5, 30)
  slab(pylon, 0x2f3438, 0, 8, 0, 1, 16, 4.4)
  ;['#a33a2c', '#2a5a92', '#20386f'].forEach((c, i) => slab(pylon, finish(c, 0.6), 0, 14 - i * 3, 0, 1.2, 2.5, 4))
  for (let k = 0; k < 4; k++)
    copies(
      g,
      (q) => auto(q, k, k % 2 ? 'golf' : 'saloon'),
      range(17, (i) => {
        // Step through all 75 bays without assigning any twice.
        const bay = ((i * 4 + k) * 29) % 75
        return [lotX + bayWidth * (0.5 + bay % 25), 2.55, rows[Math.floor(bay / 25)], PI / 2]
      }),
    )
  const flow = node(g),
    back = node(g)
  for (let k = 0; k < 3; k++) {
    copies(flow, (q) => auto(q, k + 1), range(5, (i) => [(i + k) % 2 ? 153.6 : 158.6, 2.55, i * 40 + k * 13 - 110, PI / 2]))
    copies(back, (q) => auto(q, k), range(5, (i) => [(i + k) % 2 ? 165.4 : 170.4, 2.55, i * 40 + k * 13 - 110, -PI / 2]))
  }
  copies(flow, (q) => lorry(q), [
    [153.6, 2.55, 30, PI / 2],
    [153.6, 2.55, -48, PI / 2],
  ])
  // --- the manor and its fields
  manor(g)
  const bale = finish(0xe0dccd, 0.5)
  instances(g, new T.CylinderGeometry(0.75, 0.75, 1.3, 20).rotateX(PI / 2), bale, 34, (o, i) => {
    o.position.set(266 + (i % 7) * 8 + sin(i * 5), 3.2, 16 + Math.floor(i / 7) * 12 + 2 * sin(i * 3))
    o.rotation.y = i
  })
  const plough = tractor(g, 1).machine
  plough.position.set(340, 2.5, 34)
  const farmhand = house(g, 392, 12, 2)
  farmhand.position.y = 2.5
  // --- Kreppelby
  const blue = finish(0x39515e, 0.12, 0.55),
    grey = finish(0x55646a, 0.14, 0.5),
    bronze = finish(0x5a4c3d, 0.16, 0.5)
  for (const [x, z, w, n, skin] of [
    [412, -62, 15, 17, grey],
    [434, -66, 13, 22, blue],
    [456, -60, 16, 14, bronze],
    [478, -66, 14, 19, blue],
    [418, -32, 13, 12, bronze],
    [442, -34, 15, 20, grey],
    [466, -30, 13, 16, blue],
    [488, -36, 14, 10, grey],
  ])
    copies(g, tower(w, n, skin), [[x, 2.5, z]])
  const crane = node(g, 428, 2.5, -14)
  for (const [x, z] of [
    [-0.7, -0.7],
    [0.7, -0.7],
    [-0.7, 0.7],
    [0.7, 0.7],
  ])
    rod(crane, 0xb98a2a, 0.12, [x, 0, z], [x, 52, z])
  for (let i = 0; i < 34; i++) rod(crane, 0xb98a2a, 0.07, [-0.7, i * 1.5, 0.7], [0.7, i * 1.5 + 1.5, 0.7])
  const jib = node(crane, 0, 52, 0)
  for (const [y, z] of [
    [0, -0.6],
    [0, 0.6],
    [1.5, 0],
  ])
    rod(jib, 0xb98a2a, 0.12, [-12, y, z], [38, y, z])
  for (let i = 0; i < 25; i++) rod(jib, 0xb98a2a, 0.06, [i * 2 - 12, 0, 0.6], [i * 2 - 11, 1.5, 0])
  slab(jib, 0x8d8a84, -10, -0.9, 0, 4, 2, 1.6)
  rod(jib, iron, 0.05, [24, 0, 0], [24, -18, 0])
  // --- the airport
  airport(g)
  // (two parked at the terminal, far enough apart that their wings, 27 across at this size, clear each other)
  copies(g, airliner, [
    [536, 6, -26, PI / 2, 0.8],
    [570, 6, -26, PI / 2, 0.8],
  ])
  const jet = node(g)
  airliner(jet)
  const stand = drum(g, steel, 0, 0, 0, 0.16, 1)
  // --- Sköldvik and the Eagle S, as the game has them: its refinery (a third of its size, to fit the plinth) and its ship
  const works = node(g, 684, 2.5, -64)
  works.scale.setScalar(0.34)
  const burn = skoldvik(works)
  const quay = node(g, 688, 2.5, -48)
  harbour(quay)
  const ship = node(g, 690, 0, 18)
  ship.add(forFilm(tankerModel(0), { shadows: true }))
  // (without the free-fall lifeboat on its ramp over the stern: at this size it read as an orange thing stuck on the back)
  ship.traverse((o) => {
    const g = o.geometry
    if (!g?.attributes.color) return
    const flat = g.index ? g.toNonIndexed() : g
    const at = flat.attributes.position, col = flat.attributes.color, keep = []
    for (let i = 0; i < at.count; i += 3) {
      let x = 0, y = 0, z = 0
      for (let k = 0; k < 3; k++) {
        x += at.getX(i + k) / 3
        y += at.getY(i + k) / 3
        z += at.getZ(i + k) / 3
      }
      const r = col.getX(i), b = col.getZ(i)
      const boat = r > 0.8 && b < 0.2 && x < -24 && y > 2.95 + 1
      const ramp = x < -24.2 && y > 2.95 + 1.2 && y < 2.95 + 4 && Math.abs(z) < 1.3
      if (!boat && !ramp) for (let k = 0; k < 3; k++) keep.push(i + k)
    }
    if (keep.length === at.count) return
    for (const name of Object.keys(flat.attributes)) {
      const a = flat.attributes[name], out = new a.array.constructor(keep.length * a.itemSize)
      keep.forEach((j, n) => out.set(a.array.subarray(j * a.itemSize, (j + 1) * a.itemSize), n * a.itemSize))
      flat.setAttribute(name, new T.BufferAttribute(out, a.itemSize, a.normalized))
    }
    o.geometry = flat
  })
  // --- model trees: foam clumps and bottle-brush spruces
  const free = (x, z) => {
    if (height(x, z) < 2.3) return false
    if (x > 145 && x < 179) return false // E18, including the far side of the railway
    if (x > 350 && x < 400 && Math.abs(z + 2) < 8) return false
    if (Math.abs(z + 60) < 6 || (x > 144 && x < 280 && z > -34)) return false
    if (x < 96) return z < -40 || z > 44 || (x < 16 && z < -12)
    if (x > 285 && x < 352 && z > -52 && z < 76) return false
    if (x > 396 && x < 620 && z > -84) return z > 48 && x < 500
    return x < 628 && !(x > 84 && x < 152 && z > -48) && (z < -66 || z > 60 || (x > 352 && x < 398 && z > -8) || x < 146)
  }
  const spots = []
  for (let i = 0; spots.length < 620 && i < 9000; i++) {
    const x = rand() * LONG,
      z = rand() * DEEP - DEEP / 2
    if (free(x, z)) spots.push([x, z])
  }
  const clump = new T.SphereGeometry(1, 22, 16),
    cp = clump.attributes.position
  for (let i = 0; i < cp.count; i++) {
    const [x, y, z] = [cp.getX(i), cp.getY(i), cp.getZ(i)]
    const f = 1 + 0.2 * sin(x * 9 + y * 5) * cos(z * 8) + 0.14 * sin(y * 17 + z * 13 + x * 7)
    cp.setXYZ(i, x * f, y * f, z * f)
  }
  clump.computeVertexNormals()
  // (and the manor's avenue: two even rows of trees along its drive, from the road to the portico)
  const wild = spots.filter((_, i) => i % 5 < 2), avenue = []
  for (let z = -6; z >= -22; z -= 4) for (const x of [313, 323]) avenue.push([x, z])
  const leafy = wild.concat(avenue),
    dark = spots.filter((_, i) => i % 5 > 1)
  const size = (i) => (i >= wild.length ? 1.6 : 2.3 + 1.6 * ((i * 0.618) % 1))
  instances(g, clump, finish(0xffffff, 1), leafy.length * 3, (o, i) => {
    const [x, z] = leafy[Math.floor(i / 3)],
      k = size(Math.floor(i / 3)),
      a = i * 2.1
    o.position.set(x + k * 0.5 * cos(a), height(x, z) + k * (1.5 + 0.35 * (i % 3)), z + k * 0.5 * sin(a))
    o.scale.setScalar(k * 0.8)
    o.rotation.set(i, i * 2, 0)
    return new T.Color(0x66703a).multiplyScalar(0.7 + 0.5 * rand())
  })
  instances(g, new T.CylinderGeometry(0.16, 0.28, 1, 6), 0x5d4a38, leafy.length, (o, i) => {
    const [x, z] = leafy[i]
    o.position.set(x, height(x, z) + size(i) * 0.5, z)
    o.scale.y = size(i) * 1.6
  })
  instances(g, spruceGeometry(5), conifer, dark.length, (o, i) => {
    const [x, z] = dark[i]
    o.position.set(x, height(x, z) - 0.2, z)
    o.scale.setScalar(8 + 6 * ((i * 0.618) % 1))
    o.rotation.y = i
    return new T.Color().setScalar(1.1 + 0.6 * rand())
  })
  // point lights inside the borrowed models are sized for full scale
  const bulbs = []
  g.traverse((o) => o.isLight && bulbs.push(o))
  bulbs.forEach((o) => o.removeFromParent())

  const stops = [
    // eye, then target, in metres
    [-8, 30, 62, 46, 14, -20],
    [58, 22, 54, 78, 9, -12],
    [124, 17, 58, 128, 6, -22],
    [196, 25, 70, 212, 6, -4],
    [294, 24, 44, 318, 7, -28],
    [392, 46, 78, 442, 27, -42],
    [516, 26, 72, 560, 12, 0],
    [628, 23, 86, 655, 7, 4],
    [688, 44, 124, 692, 5, 0],
  ]
  const eyes = new T.CatmullRomCurve3(stops.map(([x, y, z]) => new T.Vector3(x, y, z).multiplyScalar(K))),
    aims = new T.CatmullRomCurve3(stops.map(([, , , x, y, z]) => new T.Vector3(x, y, z).multiplyScalar(K)))
  const eye = new T.Vector3(),
    aim = new T.Vector3()
  return (cam, u, t) => {
    const k = mix(u, E(u), 0.35)
    eyes.getPointAt(k, eye)
    const along = eyes.getUtoTmapping(k)
    aims.getPoint(along, aim)
    aim.y += 0.096 + 0.094 * E(u, 0.85, 1)
    express.position.x = 60 + 190 * u
    flow.position.z = ((5 * t) % 40) - 20
    back.position.z = 20 - ((5 * t) % 40)
    plough.position.z = 44 - 14 * u
    jib.rotation.y = 0.7 + 0.5 * u
    const fly = E(u, 0.5, 1)
    jet.position.set(528 + 130 * (u - 0.6) * 1.6, 12 + 22 * fly, 28)
    jet.rotation.z = 0.16
    stand.position.set(jet.position.x, jet.position.y / 2, 28)
    stand.scale.y = jet.position.y - 2
    ship.position.x = 694 - 10 * u
    burn(t)
    sun.target.position.set(aim.x, 0, aim.z * 0.5)
    sun.position.set(aim.x - 2.6, 4.4, aim.z * 0.5 + 3.2)
    shot(cam, eye.toArray(), aim.toArray(), 36, 0, eye.distanceTo(aim))
  }
}
export const diorama = (env, id) => (id === 'diorama' ? model(env) : undefined)
