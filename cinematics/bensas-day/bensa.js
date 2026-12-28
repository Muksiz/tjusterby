// Hero furry articulated cat Bensa for the film Bensas dag. Adapted from src/assets/oil/cat.js (tabby palette, M-mask, collar, paws)
// and cinematics/nightfall/fox.js (spline skinning, procedural fur tufts, 2-bone legs) for WebGL MeshStandardMaterial.
// Goes with main.js and sets.js.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../arkivet-lib/print.js'

const { sin, cos, abs, max, min, hypot, PI } = Math
const TAU = PI * 2

// Exact red tabby palette from src/assets/oil/cat.js
const RED = [214, 134, 62]
const STRIPE = [140, 72, 28]
const CREAM = [240, 214, 176]
const WHITE = [246, 238, 224]

const _c = new THREE.Color()
const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _s = new THREE.Vector3()
const _p = new THREE.Vector3()
const _up = new THREE.Vector3(0, 1, 0)

function mixRgb(a, b, k) {
  k = max(0, min(1, k))
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

function toLinear(rgb) {
  _c.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace)
  return [_c.r, _c.g, _c.b]
}

function makeRng(seed) {
  const r = random(seed)
  r.range = (a, b) => a + (b - a) * r()
  return r
}

// Local colored primitive helper adapted from src/world/kit.js (no src/ imports).
function colorPart(geo, hex, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
  _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz))
  g.applyMatrix4(_m)
  if (!g.attributes.normal) g.computeVertexNormals()
  _c.set(hex)
  const n = g.attributes.position.count
  const col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    col[i * 3] = _c.r
    col[i * 3 + 1] = _c.g
    col[i * 3 + 2] = _c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}

// Lofted tube along X with per-vertex color function hue(u, normal, pos) -> [r,g,b] (0..255).
// Adapted from src/assets/nature/moose.js.
function loftColored(rings, seg, hue) {
  const pos = []
  const col = []
  // Sample the coat between control rings so several stripes can cross one bend.
  const sections = (rings.length - 1) * 7
  const P = Array.from({ length: sections + 1 }, (_, ri) => {
    const f = ri / sections * (rings.length - 1), index = min(rings.length - 2, Math.floor(f))
    const [x, y, h, w] = rings[index].map((v, k) => v + (rings[index + 1][k] - v) * (f - index))
    const u = ri / sections
    return Array.from({ length: seg }, (_, i) => {
      const a = (i / seg) * TAU
      const ny = sin(a),
        nz = cos(a)
      const px = x,
        py = y + ny * h,
        pz = nz * w
      const lin = toLinear(hue(u, [0, ny, nz], [px, py, pz]))
      return { p: [px, py, pz], c: lin }
    })
  })
  const pushV = v => {
    pos.push(v.p[0], v.p[1], v.p[2])
    col.push(v.c[0], v.c[1], v.c[2])
  }
  for (let k = 1; k < P.length; k++) {
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg
      const a = P[k - 1][i],
        b = P[k - 1][j],
        c = P[k][j],
        d = P[k][i]
      pushV(a)
      pushV(c)
      pushV(b)
      pushV(a)
      pushV(d)
      pushV(c)
    }
  }
  for (const [ring, [x, y], out, u] of [
    [P[0], rings[0], -1, 0],
    [P.at(-1), rings.at(-1), 1, 1],
  ]) {
    const center = { p: [x, y, 0], c: toLinear(hue(u, [out, 0, 0], [x, y, 0])) }
    for (let i = 0; i < seg; i++) {
      const a = ring[i],
        b = ring[(i + 1) % seg]
      pushV(center)
      pushV(out > 0 ? b : a)
      pushV(out > 0 ? a : b)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

// Grow tapered fur tufts on mesh triangles as a separate geometry so tufts never cast self-shadow speckles.
// Adapted from cinematics/nightfall/fox.js.
function growHair(geo, length, rnd, { density = 26000, spread = 0.0026, sweepX = -0.35, sweepY = -0.18, bald = null } = {}) {
  const { position, color } = geo.attributes
  const p = [],
    c = [],
    n = []
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    d = new THREE.Vector3(),
    normal = new THREE.Vector3(),
    root = new THREE.Vector3()
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i)
    b.fromBufferAttribute(position, i + 1).sub(a)
    d.fromBufferAttribute(position, i + 2).sub(a)
    normal.crossVectors(b, d)
    const area = normal.length() * 0.5
    const count = Math.floor(area * density + rnd())
    if (!count) continue
    normal.normalize()
    for (let j = 0; j < count; j++) {
      const u = Math.sqrt(rnd()),
        v = rnd() * u
      root.copy(a).addScaledVector(b, u - v).addScaledVector(d, v)
      if (bald && bald(root.x, root.y, root.z)) continue
      const w = length * rnd.range(0.35, 1.0)
      const sweep = sweepX + rnd.range(-.16, .16)
      const tint = rnd.range(0.76, 1.18)
      const cr = color.getX(i),
        cg = color.getY(i),
        cb = color.getZ(i)
      for (const e of [-1, 1, 0]) {
        const h = e ? -0.0008 : w
        const sp = e * spread
        p.push(
          root.x + h * (normal.x + sweep) + sp * 0.5,
          root.y + h * (normal.y + sweepY) + sp * 0.35,
          root.z + h * normal.z - sp,
        )
        n.push(normal.x, normal.y, normal.z)
        const bright = tint * (e ? 0.78 : 1.28)
        c.push(cr * bright, cg * bright, cb * bright)
      }
    }
  }
  if (!p.length) return null
  const hair = new THREE.BufferGeometry()
  hair.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  hair.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
  hair.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  return hair
}

// Spline-skinning along X in [0, 1]. Adapted from cinematics/nightfall/fox.js.
function bend(mesh, segs = 56) {
  const { position, normal } = mesh.geometry.attributes
  const rest = position.array.slice()
  const normals = normal.array.slice()
  const frames = Array.from({ length: segs + 1 }, () => new THREE.Matrix4())
  const xAxis = new THREE.Vector3(),
    yAxis = new THREE.Vector3(),
    zAxis = new THREE.Vector3(),
    v = new THREE.Vector3(),
    w = new THREE.Vector3()
  mesh.frustumCulled = false
  return points => {
    const curve = new THREE.CatmullRomCurve3(points.map(pt => new THREE.Vector3(...pt)))
    for (let i = 0; i <= segs; i++) {
      curve.getTangent(i / segs, xAxis).normalize()
      // Keep frame stable even when the tail points nearly straight up
      if (abs(xAxis.y) > 0.94) {
        zAxis.set(0, 0, 1)
        yAxis.crossVectors(zAxis, xAxis).normalize()
        zAxis.crossVectors(xAxis, yAxis).normalize()
      } else {
        zAxis.set(-xAxis.z, 0, xAxis.x).normalize()
        yAxis.crossVectors(zAxis, xAxis).normalize()
      }
      frames[i].makeBasis(xAxis, yAxis, zAxis).setPosition(curve.getPoint(i / segs))
    }
    for (let k = 0; k < rest.length; k += 3) {
      const f = max(0, min(segs, rest[k] * segs))
      const a = min(segs - 1, Math.floor(f))
      const frac = f - a
      v.set(0, rest[k + 1], rest[k + 2])
      w.copy(v).applyMatrix4(frames[a + 1])
      v.applyMatrix4(frames[a]).lerp(w, frac).toArray(position.array, k)
      v.fromArray(normals, k)
      w.copy(v).transformDirection(frames[a + 1])
      v.transformDirection(frames[a]).lerp(w, frac).normalize().toArray(normal.array, k)
    }
    position.needsUpdate = true
    normal.needsUpdate = true
  }
}

// Coat patterns adapted from src/assets/oil/cat.js (turned so X is forward, Y is up, Z is right/left).
const wave = (v, at) => max(0, min(1, (sin(v) - at) * 3.2))

function tabbyBody(u, n) {
  const base = mixRgb(RED, CREAM, -n[1] * 1.55 - 0.5)
  const side = 1 - max(0, -n[1] - 0.12) * 2.1
  const band = wave(u * 38 + abs(n[2]) * 1.8 + sin(u * 12) * 0.7, 0.08) * side
  const spine = abs(n[2]) < 0.25 && n[1] > 0.15 ? 0.85 : 0
  let col = mixRgb(base, STRIPE, max(band * 0.96, spine) * (u > 0.84 ? 0.45 : 1))
  // White chest bib
  if (u > 0.65 && n[1] < 0.15) {
    const bib = max(0, (u - 0.68) * 3.8) * max(0, 0.35 - n[1]) * (1 - abs(n[2]) * 0.7)
    col = mixRgb(col, WHITE, bib * 1.4)
  }
  return col
}

function tabbyTail(u, n) {
  if (u > 0.86) return STRIPE
  const base = mixRgb(RED, CREAM, -n[1] * 0.45 - 0.15)
  return mixRgb(base, STRIPE, wave(u * 36, 0.0) * 0.96)
}

function tabbyFace(u, n, p) {
  // Head loft runs from back (-0.08) to nose (+0.095) along X; Z is left/right, Y is up
  const [x, y, z] = p
  const Z = abs(z)
  // Classic tabby M on forehead
  const brow =
    y > 0.022 && x > -0.025
      ? max(0, 1 - abs(Z - 0.011 - max(0, 0.045 - x) * 0.12) / 0.0085, 1 - abs(Z - 0.032) / 0.0085) * 1.45
      : 0
  // Cheek stripes sweeping back from eyes
  const cheek =
    x < 0.048 && y < 0.02 && y > -0.042
      ? max(0, 1 - abs(y + 0.004 - (0.045 - x) * 0.1) / 0.006, 1 - abs(y + 0.024 - (0.045 - x) * 0.1) / 0.006)
      : 0
  const crown = x < -0.02 && y > 0 ? wave(Z * 210, 0.15) : 0
  // White muzzle, chin & nose bridge stripe
  const white = max(
    (x - 0.062) * 55 - max(0, y - 0.004) * 85,
    (-y - 0.032) * 65 + (x > -0.005 ? 0.65 : -0.35),
    x > 0.038 ? max(0, min(1, (0.008 - Z) * 190)) * max(0, min(1, (0.042 - y) * 40)) : 0,
  )
  return mixRgb(mixRgb(RED, STRIPE, max(brow, cheek, crown) * 0.98), WHITE, white)
}

function createFurMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  })
  mat.onBeforeCompile = shader => {
    // Each tuft inherits the skin normal, even on the back of a hair triangle.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);')
    // Soft warm velvet lift so fur stays plush and warm even in deep shadow.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.16;',
    )
  }
  return mat
}

function makePaw(mat) {
  const parts = [
    colorPart(new THREE.SphereGeometry(0.024, 12, 10), 0xf6eee0, { sx: 1.32, sy: 0.72, sz: 1.0 }),
    ...[-1.5, -0.5, 0.5, 1.5].map(i =>
      colorPart(new THREE.SphereGeometry(0.009, 8, 8), 0xf6eee0, {
        x: 0.023 - abs(i) * 0.0038,
        y: -0.003,
        z: i * 0.0105,
        sx: 1.25,
        sy: 1.05,
        sz: 0.86,
      }),
    ),
    ...[-1, 0, 1].map(i =>
      colorPart(new THREE.SphereGeometry(0.0028, 6, 6), 0x8c481c, {
        x: 0.03 - abs(i) * 0.0025,
        y: 0.001,
        z: i * 0.0105,
        sx: 1.1,
        sy: 2.0,
        sz: 0.35,
      }),
    ),
  ]
  return new THREE.Mesh(mergeGeometries(parts, false), mat)
}

export function createBensa() {
  const rnd = makeRng(907)
  const furMat = createFurMaterial()
  const glossMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.15 })
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0xa9cf4e,
    emissive: 0x456015,
    emissiveIntensity: 0.65,
    roughness: 0.16,
    metalness: 0.05,
  })
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 0.1, metalness: 0.1 })
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6be46, roughness: 0.25, metalness: 0.78 })
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x1f5fae, roughness: 0.38, metalness: 0.08 })
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xdf7b78, roughness: 0.45, metalness: 0.0 })

  const root = new THREE.Group()
  root.name = 'bensa'
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  // Helper: mount solid skin (casts crisp ground shadow) + fur tufts (no self-shadow speckles in candlelight)
  const addFurry = (parent, skinGeo, length, opts) => {
    const skin = new THREE.Mesh(skinGeo, furMat)
    parent.add(skin)
    const hairGeo = growHair(skinGeo, length, rnd, opts)
    let hair = null
    if (hairGeo) {
      hair = new THREE.Mesh(hairGeo, furMat)
      hair.userData.noShadow = true
      hair.castShadow = false
      hair.receiveShadow = false
      parent.add(hair)
    }
    return { skin, hair }
  }
  const bendPair = ({ skin, hair }, segs) => {
    const bSkin = bend(skin, segs)
    const bHair = hair ? bend(hair, segs) : null
    return pts => {
      bSkin(pts)
      if (bHair) bHair(pts)
    }
  }

  // ----- Spine (plump tabby body, X in [0, 1]) -----
  const spineLoft = loftColored(
    [
      [0.0, 0.0, 0.024, 0.024],
      [0.08, 0.0, 0.072, 0.068],
      [0.2, 0.0, 0.098, 0.095],
      [0.38, -0.008, 0.108, 0.106],
      [0.56, -0.006, 0.104, 0.102],
      [0.74, 0.004, 0.092, 0.09],
      [0.88, 0.012, 0.072, 0.068],
      [1.0, 0.015, 0.044, 0.044],
    ],
    36,
    tabbyBody,
  )
  const bendSpine = bendPair(addFurry(bodyGroup, spineLoft, 0.019, { density: 51000, spread: 0.00155 }), 48)

  // ----- Ringed tail (X in [0, 1]) -----
  const tailLoft = loftColored(
    [
      [0.0, 0.0, 0.024, 0.024],
      [0.18, 0.0, 0.025, 0.025],
      [0.42, 0.0, 0.026, 0.026],
      [0.68, 0.0, 0.024, 0.024],
      [0.88, 0.0, 0.02, 0.02],
      [1.0, 0.0, 0.008, 0.008],
    ],
    22,
    tabbyTail,
  )
  const bendTail = bendPair(addFurry(bodyGroup, tailLoft, 0.022, { density: 46000, spread: 0.00165 }), 36)

  // ----- Blue collar + brass bell (attached to neck anchor) -----
  const collarGroup = new THREE.Group()
  bodyGroup.add(collarGroup)
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.091, 0.011, 16, 64), collarMat)
  collarRing.rotation.y = PI / 2
  collarGroup.add(collarRing)
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 12, 10), brassMat)
  bell.position.set(0.022, -0.106, 0)
  collarGroup.add(bell)
  const bellSlit = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.009, 0.003), pupilMat)
  bellSlit.position.set(0.034, -0.110, 0)
  collarGroup.add(bellSlit)

  // ----- Head (facing +X, origin at center of skull) -----
  const head = new THREE.Group()
  bodyGroup.add(head)
  const EYE = [0.064, 0.012, 0.036]
  const skullLoft = loftColored(
    [
      [-0.078, 0.004, 0.018, 0.018],
      [-0.064, 0.006, 0.052, 0.054],
      [-0.028, 0.01, 0.072, 0.078],
      [0.012, 0.012, 0.074, 0.083],
      [0.044, 0.006, 0.06, 0.068],
      [0.068, -0.008, 0.041, 0.048],
      [0.086, -0.014, 0.026, 0.031],
      [0.097, -0.015, 0.01, 0.012],
    ],
    48,
    tabbyFace,
  )
  addFurry(head, skullLoft, 0.011, {
    density: 78000,
    spread: 0.00128,
    bald: (x, y, z) => hypot(abs(z) - EYE[2], y - EYE[1], (x - EYE[0]) * 0.55) < 0.024 || (x > 0.074 && abs(z) < 0.018),
  })

  // Whisker pads, nose, and whiskers
  const faceDetails = [
    colorPart(new THREE.SphereGeometry(0.01, 10, 8), 0xcf7f76, { x: 0.097, y: -0.011, sx: 0.55, sy: 0.52, sz: 0.92 }),
    colorPart(new THREE.SphereGeometry(0.006, 8, 6), 0xcf7f76, { x: 0.098, y: -0.015, sx: 0.7, sy: 0.8, sz: 0.72 }),
    ...[-1, 1].flatMap(e => [
      colorPart(new THREE.SphereGeometry(0.016, 12, 10), 0xf6eee0, {
        x: 0.082,
        y: -0.025,
        z: e * 0.014,
        sx: 0.95,
        sy: 0.78,
        sz: 1.05,
      }),
      colorPart(new THREE.SphereGeometry(0.0022, 6, 6), 0x1c120d, { x: 0.101, y: -0.0135, z: e * 0.005 }),
      ...[0, 1, 2, 3].map(k => {
        const wy = -0.021 - (k % 2) * 0.007
        const wx = 0.091 - (k > 1 ? 0.007 : 0)
        const wz = e * (0.019 + (k > 1 ? 0.006 : 0))
        const len = 0.088 + (k % 3) * 0.012
        const pitch = [0.12, -0.08, 0.24, -0.22][k]
        return colorPart(new THREE.CylinderGeometry(0.0004, 0.0008, len, 5), 0xfaf4e8, {
          x: wx - 0.008,
          y: wy + pitch * 0.03,
          z: wz + e * (len * 0.48),
          rx: e * (PI / 2 - pitch * 0.4),
          ry: e * -0.18,
        })
      }),
    ]),
  ]
  head.add(new THREE.Mesh(mergeGeometries(faceDetails, false), glossMat))

  // ----- Hinged lower jaw + pink tongue (for Beat 6 huge yawn!) -----
  const jaw = new THREE.Group()
  jaw.position.set(0.056, -0.034, 0)
  head.add(jaw)
  const jawMesh = new THREE.Mesh(
    mergeGeometries(
      [
        colorPart(new THREE.SphereGeometry(0.016, 10, 8), 0xf6eee0, { x: 0.022, y: -0.006, sx: 1.15, sy: 0.58, sz: 0.92 }),
        colorPart(new THREE.SphereGeometry(0.012, 8, 6), 0x7c2d2d, { x: 0.018, y: 0.001, sx: 1.1, sy: 0.35, sz: 0.78 }),
      ],
      false,
    ),
    furMat,
  )
  jaw.add(jawMesh)
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), tongueMat)
  tongue.scale.set(1.85, 0.32, 0.72)
  tongue.position.set(0.028, 0.004, 0)
  tongue.visible = false
  jaw.add(tongue)

  // ----- Independent left & right ears -----
  const ears = [-1, 1].map(e => {
    const pivot = new THREE.Group()
    pivot.position.set(-0.008, 0.058, e * 0.044)
    pivot.rotation.set(e * 0.28, 0, 0)
    const outerSkin = colorPart(new THREE.ConeGeometry(0.032, 0.072, 10), 0xcf7c34, { y: 0.034, sx: 0.56 })
    const tip = colorPart(new THREE.ConeGeometry(0.016, 0.034, 8), 0x8c481c, { y: 0.056, sx: 0.52 })
    const inner = colorPart(new THREE.ConeGeometry(0.021, 0.054, 8), 0xda867c, { x: 0.008, y: 0.028, sx: 0.36 })
    const tuft = colorPart(new THREE.ConeGeometry(0.012, 0.026, 6), 0xf6eee0, {
      x: 0.012,
      y: 0.014,
      z: -e * 0.008,
      rz: -0.35,
      rx: -e * 0.5,
    })
    pivot.add(new THREE.Mesh(mergeGeometries([outerSkin, tip, inner, tuft], false), furMat))
    const earHair = growHair(outerSkin, 0.007, rnd, { density: 26000, spread: 0.0016, bald: x => x > 0.005 })
    if (earHair) {
      const m = new THREE.Mesh(earHair, furMat)
      m.userData.noShadow = true
      m.castShadow = false
      m.receiveShadow = false
      pivot.add(m)
    }
    head.add(pivot)
    return pivot
  })

  // ----- Eyes + independent left/right eyelids -----
  const lids = [-1, 1].map(e => {
    const eyeGroup = new THREE.Group()
    eyeGroup.position.set(EYE[0], EYE[1], e * EYE[2])
    eyeGroup.rotation.y = -e * 0.38
    head.add(eyeGroup)

    const rim = new THREE.Mesh(new THREE.SphereGeometry(0.0195, 14, 12), pupilMat)
    rim.scale.set(0.85, 0.88, 1.06)
    eyeGroup.add(rim)

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0178, 16, 12), irisMat)
    iris.position.x = 0.0015
    iris.scale.set(0.88, 0.86, 1.02)
    eyeGroup.add(iris)

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 12, 10), pupilMat)
    pupil.position.x = 0.0115
    pupil.scale.set(0.65, 1.04, 0.36)
    eyeGroup.add(pupil)

    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 6), sparkMat)
    spark.position.set(0.0175, 0.0052, e * 0.0042)
    eyeGroup.add(spark)

    // Upper eyelid shell pivoted at eye center so rotating around Z closes smoothly over the iris
    const lidPivot = new THREE.Group()
    eyeGroup.add(lidPivot)
    const lidShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.0205, 14, 10, 0, TAU, 0, PI * 0.56),
      new THREE.MeshStandardMaterial({ color: 0xcc7b36, roughness: 0.86 }),
    )
    lidShell.scale.set(0.92, 0.94, 1.08)
    lidPivot.add(lidShell)
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.0192, 0.0015, 6, 16, PI), pupilMat)
    lash.rotation.set(PI / 2, 0, -PI / 2)
    lash.position.y = -0.0025
    lidPivot.add(lash)
    return { lidPivot, pupil }
  })

  // ----- 4 Two-bone articulated legs (thigh/upper-arm + shin/forearm + white sock paws) -----
  const axis = new THREE.Vector3()
  function makeBone(rTop, rBot, hexTop, hexBot) {
    const geo = new THREE.CylinderGeometry(rBot, rTop, 1, 12).translate(0, 0.5, 0).toNonIndexed()
    const pos = geo.attributes.position
    const col = new Float32Array(pos.count * 3)
    const c1 = new THREE.Color(hexTop)
    const c2 = new THREE.Color(hexBot)
    const tmp = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i)
      tmp.copy(c1).lerp(c2, max(0, min(1, (y - 0.35) / 0.45)))
      col[i * 3] = tmp.r
      col[i * 3 + 1] = tmp.g
      col[i * 3 + 2] = tmp.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const m = new THREE.Mesh(geo, furMat)
    bodyGroup.add(m)
    return (start, end) => {
      m.position.set(start[0], start[1], start[2])
      axis.set(end[0] - start[0], end[1] - start[1], end[2] - start[2])
      const len = axis.length()
      m.scale.set(1, max(0.001, len), 1)
      if (len > 1e-4) m.quaternion.setFromUnitVectors(_up, axis.divideScalar(len))
    }
  }

  const legs = [
    { side: -1, front: true },
    { side: 1, front: true },
    { side: -1, front: false },
    { side: 1, front: false },
  ].map(({ side, front }) => {
    const upper = makeBone(front ? 0.036 : 0.046, front ? 0.025 : 0.03, 0xd6863e, 0xb8662a)
    const lower = makeBone(front ? 0.023 : 0.025, 0.017, 0xd6863e, 0xf6eee0)
    const haunch = new THREE.Group()
    addFurry(
      haunch,
      colorPart(new THREE.SphereGeometry(front ? 0.044 : 0.062, 12, 10), 0xd6863e, { sy: 1.25 }),
      0.011,
      { density: 20000, spread: 0.0022 },
    )
    const joint = new THREE.Mesh(colorPart(new THREE.SphereGeometry(0.024, 10, 8), 0xc97834), furMat)
    const paw = makePaw(furMat)
    bodyGroup.add(haunch, joint, paw)
    return {
      side,
      front,
      place(rootPt, kneePt, anklePt, pawPitch = 0) {
        haunch.position.set(
          rootPt[0] + (kneePt[0] - rootPt[0]) * 0.22,
          rootPt[1] + (kneePt[1] - rootPt[1]) * 0.22,
          rootPt[2],
        )
        joint.position.set(kneePt[0], kneePt[1], kneePt[2])
        upper(rootPt, kneePt)
        lower(kneePt, anklePt)
        paw.position.set(anklePt[0] + 0.014, anklePt[1] - 0.004, anklePt[2])
        paw.rotation.set(0, 0, pawPitch)
      },
    }
  })

  // ----- Pure deterministic pose function -----
  function pose({
    mode = 'walk',
    phase = 0,
    rise = 0,
    run = 0,
    amount = 0,
    leftEye = 1,
    rightEye = 1,
    headYaw = 0,
    headPitch = 0,
    headRoll = 0,
    earLeft = 0,
    earRight = 0,
    earTrack = 0,
    tailUp = 0.5,
    tailWag = 0,
    yawn = 0,
    breath = 0,
  } = {}) {
    const br = sin(breath * 1.8) * 0.004
    const a = max(0, min(1, amount))

    // Default standing/walking anchors
    let hip = [-0.17, 0.255, 0]
    let mid = [0.0, 0.255 + br, 0]
    let shoulder = [0.16, 0.26 + br, 0]
    let neck = [0.24, 0.325 + br, 0]
    let headPos = [0.275, 0.355 + br, 0]
    let tailLift = tailUp
    let curl = 0
    let bodyPitch = 0

    // Per-leg targets: [root, knee, ankle, pawPitch]
    const legTargets = legs.map(({ side, front }) => {
      const z = side * (front ? 0.052 : 0.056)
      if (front) {
        return [
          [shoulder[0] - 0.01, shoulder[1] - 0.02, z],
          [shoulder[0] - 0.02, 0.135, z],
          [shoulder[0] + 0.01, 0.022, z],
          0,
        ]
      }
      return [
        [hip[0], hip[1] - 0.02, z],
        [hip[0] + 0.03, 0.14, z],
        [hip[0] - 0.02, 0.022, z],
        0,
      ]
    })

    if (mode === 'sleep' || mode === 'oneEye' || mode === 'loaf' || mode === 'yawn') {
      // Plump curled loaf / basket pose (belly near y = 0.08)
      curl = mode === 'sleep' || mode === 'oneEye' ? 0.72 : 0.22
      hip = [-0.15, 0.105, 0.03 * curl]
      mid = [0.0, 0.115 + br, -0.055 * curl]
      shoulder = [0.145, 0.125 + br, -0.01 * curl]
      neck = [0.205, 0.175 + br, 0.04 * curl]
      const headDrop = mode === 'sleep' ? -0.045 : mode === 'oneEye' ? -0.045 * (1 - a) : 0
      headPos = [0.235 - 0.02 * curl, 0.215 + headDrop + br, 0.075 * curl]
      tailLift = -0.3
      // Folded paws tucked under / in front
      legTargets[0] = [
        [shoulder[0], shoulder[1] - 0.02, -0.052],
        [shoulder[0] + 0.05, 0.055, -0.055],
        [shoulder[0] + 0.105, 0.022, -0.045],
        0,
      ]
      legTargets[1] = [
        [shoulder[0], shoulder[1] - 0.02, 0.052],
        [shoulder[0] + 0.05, 0.055, 0.055],
        [shoulder[0] + 0.105, 0.022, 0.045],
        0,
      ]
      legTargets[2] = [
        [hip[0], hip[1], -0.068],
        [hip[0] + 0.05, 0.06, -0.082],
        [hip[0] + 0.095, 0.022, -0.076],
        0,
      ]
      legTargets[3] = [
        [hip[0], hip[1], 0.068],
        [hip[0] + 0.05, 0.06, 0.082],
        [hip[0] + 0.095, 0.022, 0.076],
        0,
      ]
    } else if (mode === 'stretchFront') {
      // Classic cat front stretch: chest low to ground, forepaws stretched far forward, rump high!
      hip = [-0.18, 0.28 + 0.03 * a, 0]
      mid = [-0.01, 0.22 - 0.06 * a + br, 0]
      shoulder = [0.16, 0.24 - 0.135 * a + br, 0]
      neck = [0.23, 0.29 - 0.13 * a, 0]
      headPos = [0.27 + 0.03 * a, 0.31 - 0.13 * a, 0]
      tailLift = 0.65 + 0.25 * a
      for (let i = 0; i < 2; i++) {
        const z = (i === 0 ? -1 : 1) * 0.05
        legTargets[i] = [
          [shoulder[0], shoulder[1] - 0.01, z],
          [shoulder[0] + 0.09 * a, 0.11 - 0.06 * a, z],
          [shoulder[0] + 0.04 + 0.18 * a, 0.022, z],
          0,
        ]
      }
      for (let i = 2; i < 4; i++) {
        const z = (i === 2 ? -1 : 1) * 0.056
        legTargets[i] = [
          [hip[0], hip[1] - 0.02, z],
          [hip[0] + 0.02, 0.155, z],
          [hip[0] - 0.03, 0.022, z],
          0,
        ]
      }
    } else if (mode === 'stretchBack') {
      // Arched back + one hind leg extended back
      hip = [-0.17, 0.265, 0]
      mid = [0.0, 0.265 + 0.075 * a + br, 0]
      shoulder = [0.16, 0.255, 0]
      neck = [0.23, 0.31, 0]
      headPos = [0.265, 0.335, 0]
      tailLift = 0.85
      legTargets[2] = [
        [hip[0], hip[1] - 0.02, -0.056],
        [hip[0] - 0.09 * a, 0.13 - 0.03 * a, -0.056],
        [hip[0] - 0.03 - 0.19 * a, 0.022 + 0.015 * a, -0.056],
        -0.3 * a,
      ]
    } else if (mode === 'sit' || mode === 'pawPush') {
      // Neat seated cat pose; in pawPush, right forepaw reaches forward and sweeps to tip the cup!
      hip = [-0.14, 0.105, 0]
      mid = [-0.03, 0.19 + br, 0]
      shoulder = [0.085, 0.295 + br, 0]
      neck = [0.135, 0.365 + br, 0]
      headPos = [0.165, 0.405 + br, 0]
      tailLift = -0.15
      legTargets[0] = [
        [shoulder[0] + 0.01, shoulder[1] - 0.02, -0.048],
        [shoulder[0] + 0.035, 0.155, -0.048],
        [shoulder[0] + 0.055, 0.022, -0.044],
        0,
      ]
      if (mode === 'pawPush') {
        const reach = sin(min(1, a * 1.15) * PI * 0.5)
        const swipe = max(0, (a - 0.45) / 0.55)
        legTargets[1] = [
          [shoulder[0] + 0.01, shoulder[1] - 0.02, 0.048],
          [shoulder[0] + 0.08 + 0.07 * reach, 0.21 + 0.05 * reach, 0.055 + 0.025 * swipe],
          [shoulder[0] + 0.07 + 0.21 * reach, 0.04 + 0.17 * reach, 0.048 + 0.085 * swipe],
          -0.25 * reach,
        ]
      } else {
        legTargets[1] = [
          [shoulder[0] + 0.01, shoulder[1] - 0.02, 0.048],
          [shoulder[0] + 0.035, 0.155, 0.048],
          [shoulder[0] + 0.055, 0.022, 0.044],
          0,
        ]
      }
      for (let i = 2; i < 4; i++) {
        const z = (i === 2 ? -1 : 1) * 0.068
        legTargets[i] = [
          [hip[0], hip[1] + 0.01, z],
          [hip[0] + 0.065, 0.085, z * 1.12],
          [hip[0] + 0.095, 0.022, z * 1.05],
          0,
        ]
      }
    } else if (mode === 'squeeze') {
      // Belly-low wiggle under the chain-link fence!
      const wriggle = sin(phase * 7) * 0.025
      hip = [-0.19, 0.115 + 0.02 * (1 - a), -wriggle]
      mid = [0.0, 0.11 + br, wriggle * 0.7]
      shoulder = [0.18, 0.12 + br, -wriggle * 0.6]
      neck = [0.25, 0.145, 0]
      headPos = [0.295, 0.16, 0]
      tailLift = 0.05
      for (let i = 0; i < 4; i++) {
        const { side, front } = legs[i]
        const z = side * 0.078
        const step = sin(phase * 6 + i * 1.6) * 0.055
        const bx = front ? shoulder[0] : hip[0]
        legTargets[i] = [
          [bx, 0.11, z * 0.75],
          [bx + (front ? 0.04 : -0.04) + step * 0.5, 0.06, z * 1.15],
          [bx + (front ? 0.08 : -0.07) + step, 0.02, z * 1.05],
          0,
        ]
      }
    } else if (mode === 'scratch') {
      // Rearing up against the weathered tank wagon, sharpening claws with alternating forepaws
      hip = [-0.12, 0.16, 0]
      mid = [-0.01, 0.28 + br, 0]
      shoulder = [0.1, 0.4 + br, 0]
      neck = [0.15, 0.47 + br, 0]
      headPos = [0.185, 0.51 + br, 0]
      tailLift = 0.45
      for (let i = 0; i < 2; i++) {
        const z = (i === 0 ? -1 : 1) * 0.052
        const stroke = sin(phase * 8.5 + i * PI) * 0.065
        legTargets[i] = [
          [shoulder[0] + 0.01, shoulder[1] - 0.01, z],
          [shoulder[0] + 0.11, shoulder[1] + 0.03 + stroke * 0.5, z],
          [shoulder[0] + 0.21, shoulder[1] + 0.07 + stroke, z],
          -0.55,
        ]
      }
      for (let i = 2; i < 4; i++) {
        const z = (i === 2 ? -1 : 1) * 0.06
        legTargets[i] = [
          [hip[0], hip[1] - 0.01, z],
          [hip[0] + 0.04, 0.095, z],
          [hip[0] - 0.01, 0.022, z],
          0,
        ]
      }
    } else if (mode === 'climb') {
      // Phase is distance along the helix in treads. Each pair bounds one tread,
      // forefeet first, lifting above the next steel edge before reaching forward.
      const bob = .025 * sin(TAU * phase)
      hip = [-.14, .16 + bob, 0]
      mid = [0, .28 + bob, 0]
      shoulder = [.14, .37 + bob, 0]
      neck = [.21, .46 + bob, 0]
      headPos = [.25, .495 + bob, 0]
      for (let i = 0; i < 4; i++) {
        const { side, front } = legs[i]
        const base = front ? shoulder : hip
        const cycle = phase + (front ? 0 : -1) + side * .09
        const from = Math.floor(cycle)
        const swing = max(0, min(1, (cycle - from - .22) / .56))
        const reach = swing * swing * (3 - 2 * swing)
        const lift = sin(PI * swing)
        const offset = from + .5 - phase
        const footX = (offset + reach) * run - .014
        const footY = (offset + reach) * rise + .022 + .118 * lift
        const z = side * .056
        legTargets[i] = [
          [base[0], base[1] - .02, z],
          [(base[0] + footX) / 2 + (front ? -.05 : .055), (base[1] + footY) / 2 + .03 * lift, z],
          [footX, footY, z],
          .18 * lift,
        ]
      }
    } else {
      // Leisurely feline walk or circling on the tank roof
      const stride = mode === 'circle' ? 0.055 : 0.078
      const freq = mode === 'circle' ? 5.2 : 5.6
      const bob = abs(sin(phase * freq)) * 0.01
      const sway = sin(phase * freq) * 0.01
      hip = [-0.17, 0.25 + bob * 0.6, sway]
      mid = [0.0, 0.255 + bob + br, -sway * 0.5]
      shoulder = [0.16, 0.26 + bob * 0.8 + br, sway * 0.7]
      neck = [0.235, 0.32 + bob * 0.5 + br, sway * 0.3]
      headPos = [0.275, 0.35 + bob * 0.4 + br, 0]
      const offsets = [0, PI, PI * 0.5, PI * 1.5]
      for (let i = 0; i < 4; i++) {
        const { side, front } = legs[i]
        const z = side * (front ? 0.05 : 0.055)
        const ph = phase * freq + offsets[i]
        const sx = sin(ph) * stride
        const lift = max(0, cos(ph)) * 0.042
        const bx = front ? shoulder[0] : hip[0]
        const by = front ? shoulder[1] : hip[1]
        legTargets[i] = [
          [bx - (front ? 0.01 : 0), by - 0.02, z],
          [bx + (front ? -0.015 : 0.035) + sx * 0.55, 0.135 + lift * 0.65, z],
          [bx + (front ? 0.01 : -0.02) + sx, 0.022 + lift, z],
          -lift * 4.5,
        ]
      }
    }

    // Apply spine bend (6 control points from rump to neck)
    const rumpBack = [hip[0] - 0.075, hip[1] - 0.01, hip[2] + 0.04 * curl]
    bendSpine([rumpBack, hip, mid, shoulder, neck, headPos])

    // Apply collar at neck (aligned perpendicular to shoulder->neck vector)
    const neckAngle = Math.atan2(neck[1] - shoulder[1], neck[0] - shoulder[0])
    collarGroup.position.set(
      shoulder[0] * 0.15 + neck[0] * 0.85,
      shoulder[1] * 0.15 + neck[1] * 0.85,
      shoulder[2] * 0.15 + neck[2] * 0.85,
    )
    collarGroup.rotation.set(0, headYaw * 0.35, neckAngle - 0.35 + bodyPitch)

    // Apply head position & orientation
    head.position.set(headPos[0], headPos[1], headPos[2])
    const yawnTilt = yawn * 0.32
    head.rotation.set(headRoll, headYaw, headPitch + yawnTilt, 'YXZ')

    // Apply lower jaw & tongue (yawn!)
    jaw.rotation.z = -yawn * 0.82
    tongue.visible = yawn > 0.12
    tongue.position.set(0.028 + yawn * 0.016, 0.004 - yawn * 0.005, 0)
    tongue.rotation.z = -yawn * 0.25

    // Apply eyelids (0 = shut, 1 = wide open; yawn squints eyes happily)
    // +Z rotation tilts the top hemisphere backward (-X) clear of the iris; -Z tilts forward (+X) over the eye.
    const sq = yawn * 0.72
    const lOpen = max(0, min(1, leftEye - sq))
    const rOpen = max(0, min(1, rightEye - sq))
    lids[0].lidPivot.visible = lOpen < 0.96
    lids[1].lidPivot.visible = rOpen < 0.96
    lids[0].lidPivot.rotation.z = -0.82 + lOpen * 1.75
    lids[1].lidPivot.rotation.z = -0.82 + rOpen * 1.75

    // Apply independent ears (earTrack swivels right ear to track tanker in Beat 6!)
    ears[0].rotation.set(-0.28 - yawn * 0.22, earLeft, -yawn * 0.28)
    ears[1].rotation.set(0.28 + yawn * 0.22, earRight + earTrack * 0.75, -yawn * 0.28 + earTrack * 0.18)

    // Apply legs
    for (let i = 0; i < 4; i++) {
      legs[i].place(...legTargets[i])
    }

    // Apply ringed tail (10 points)
    const tPts = [[hip[0] - 0.055, hip[1] + 0.015, hip[2]]]
    const tailLen = 0.33
    const wag = sin(tailWag * 2.4) * 0.055
    for (let i = 1; i <= 9; i++) {
      const f = i / 9
      if (tailLift < 0) {
        // Curled snugly around her side on the ground
        const ang = PI - 0.35 - f * 2.35
        tPts.push([
          hip[0] - 0.04 + cos(ang) * 0.18 * f,
          0.028 + (hip[1] - 0.028) * (1 - min(1, f * 2.2)),
          hip[2] + sin(ang) * 0.2 * f + 0.04,
        ])
      } else {
        // Raised expressive tail (tailLift = 1 -> straight up flagpole with gentle hook at tip!)
        const up = tailLift * 0.88 + 0.12
        const back = 1 - up * 0.86
        const hook = sin(f * PI) * 0.035
        tPts.push([
          hip[0] - 0.055 - f * tailLen * back + hook * up,
          hip[1] + 0.015 + f * tailLen * up,
          hip[2] + wag * f * f,
        ])
      }
    }
    bendTail(tPts)
  }

  // Initialize in neutral standing pose
  pose({ mode: 'walk', phase: 0 })
  return { root, head, ears, jaw, pose }
}
