// Supporting creatures (fox, pike, frogs) and volumetric refinery flare for Film 7.
// Fox adapted from cinematics/nightfall/fox.js; pike adapted from src/assets/oil/animals.js; flare adapted from cinematics/nightfall/flare.js.
// Goes with sets.js and main.js.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../arkivet-lib/print.js'

const { sin, cos, abs, max, min, PI } = Math
const TAU = PI * 2

const _c = new THREE.Color()
const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _s = new THREE.Vector3()
const _p = new THREE.Vector3()
const _up = new THREE.Vector3(0, 1, 0)

function makeRng(seed) {
  const r = random(seed)
  r.range = (a, b) => a + (b - a) * r()
  return r
}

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

// Local loft along X adapted from src/assets/nature/moose.js.
function loft(rings, seg = 14) {
  const v = []
  const P = rings.map(([x, y, h, w]) =>
    Array.from({ length: seg }, (_, i) => {
      const a = (i / seg) * TAU
      return [x, y + sin(a) * h, cos(a) * w]
    }),
  )
  for (let k = 1; k < P.length; k++) {
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg
      const [a, b, c, d] = [P[k - 1][i], P[k - 1][j], P[k][j], P[k][i]]
      v.push(...a, ...b, ...c, ...a, ...c, ...d)
    }
  }
  for (const [ring, [x, y], out] of [
    [P[0], rings[0], -1],
    [P.at(-1), rings.at(-1), 1],
  ]) {
    for (let i = 0; i < seg; i++) {
      const a = ring[i],
        b = ring[(i + 1) % seg]
      v.push(x, y, 0, ...(out > 0 ? a : b), ...(out > 0 ? b : a))
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g
}

function limb(a, b, ra, rb, color, seg = 7) {
  const va = new THREE.Vector3(...a),
    vb = new THREE.Vector3(...b)
  const len = va.distanceTo(vb)
  const mid = va.clone().add(vb).multiplyScalar(0.5)
  const eu = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, vb.sub(va).normalize()))
  return colorPart(new THREE.CylinderGeometry(rb, ra, len, seg), color, {
    x: mid.x,
    y: mid.y,
    z: mid.z,
    rx: eu.x,
    ry: eu.y,
    rz: eu.z,
  })
}

function furMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.DoubleSide,
  })
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.14;',
    )
  }
  return mat
}

function coat(geo, length, rnd, density = 22000) {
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
    const count = Math.floor(normal.length() * 0.5 * density + rnd())
    if (!count) continue
    normal.normalize()
    for (let j = 0; j < count; j++) {
      const u = Math.sqrt(rnd()),
        v = rnd() * u,
        w = length * rnd.range(0.3, 1)
      root.copy(a).addScaledVector(b, u - v).addScaledVector(d, v)
      const tint = rnd.range(0.62, 1.2)
      for (const e of [-1, 1, 0]) {
        const h = e ? -0.001 : w,
          spread = e * 0.0024
        p.push(root.x + h * (normal.x - 0.37) + spread, root.y + h * (normal.y - 0.22), root.z + h * normal.z - spread)
        n.push(normal.x, normal.y, normal.z)
        const bright = tint * (e ? 0.74 : 1.32)
        c.push(color.getX(i) * bright, color.getY(i) * bright, color.getZ(i) * bright)
      }
    }
  }
  if (!p.length) return geo
  const hair = new THREE.BufferGeometry()
  hair.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  hair.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
  hair.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  return mergeGeometries([geo, hair], false)
}

function bend(mesh, n = 54) {
  const { position, normal } = mesh.geometry.attributes
  const rest = position.array.slice(),
    normals = normal.array.slice()
  const frames = Array.from({ length: n + 1 }, () => new THREE.Matrix4())
  const x = new THREE.Vector3(),
    y = new THREE.Vector3(),
    z = new THREE.Vector3(),
    v = new THREE.Vector3(),
    w = new THREE.Vector3()
  mesh.frustumCulled = false
  return points => {
    const curve = new THREE.CatmullRomCurve3(points.map(pt => new THREE.Vector3(...pt)))
    for (let i = 0; i <= n; i++) {
      curve.getTangent(i / n, x).normalize()
      z.set(-x.z, 0, x.x).normalize()
      y.crossVectors(z, x)
      frames[i].makeBasis(x, y, z).setPosition(curve.getPoint(i / n))
    }
    for (let k = 0; k < rest.length; k += 3) {
      const f = max(0, min(n, rest[k] * n))
      const a = min(n - 1, Math.floor(f))
      v.set(0, rest[k + 1], rest[k + 2])
      w.copy(v).applyMatrix4(frames[a + 1])
      v.applyMatrix4(frames[a]).lerp(w, f - a).toArray(position.array, k)
      v.fromArray(normals, k)
      w.copy(v).transformDirection(frames[a + 1])
      v.transformDirection(frames[a]).lerp(w, f - a).toArray(normal.array, k)
    }
    position.needsUpdate = normal.needsUpdate = true
  }
}

// ----- Fox (Beat 4 pond encounter) -----
export function createFox() {
  const COAT = 0xc4622a,
    BACK = 0x9c4a20,
    WHITE = 0xf1e9dc,
    DARK = 0x2a211d
  const fur = furMaterial()
  const r = makeRng(19)
  const ball = (rad, col, o = {}) => colorPart(new THREE.SphereGeometry(rad, 14, 10), col, o)
  const mesh = (geo, hair = 0) => new THREE.Mesh(hair ? coat(geo, hair, r) : geo, fur)
  const g = new THREE.Group()
  g.name = 'fox'
  const head = new THREE.Group()

  const spine = mesh(
    mergeGeometries(
      [
        colorPart(
          loft(
            [
              [0, 0, 0.02, 0.02],
              [0.08, 0, 0.093, 0.09],
              [0.2, 0, 0.117, 0.109],
              [0.37, 0, 0.112, 0.103],
              [0.52, 0, 0.108, 0.092],
              [0.68, 0, 0.129, 0.103],
              [0.81, 0, 0.11, 0.093],
              [1, 0, 0.064, 0.061],
            ],
            18,
          ),
          COAT,
        ),
        colorPart(
          loft(
            [
              [0.6, -0.068, 0.028, 0.043],
              [0.75, -0.061, 0.07, 0.08],
              [0.92, -0.039, 0.05, 0.067],
              [1, -0.02, 0.033, 0.045],
            ],
            12,
          ),
          WHITE,
        ),
      ],
      false,
    ),
    0.021,
  )
  const brush = mesh(
    mergeGeometries(
      [
        colorPart(
          loft(
            [
              [0, 0, 0.038, 0.034],
              [0.17, 0, 0.056, 0.054],
              [0.38, 0, 0.077, 0.069],
              [0.55, 0, 0.079, 0.07],
              [0.77, 0, 0.065, 0.061],
              [0.82, 0, 0.05, 0.046],
            ],
            14,
          ),
          BACK,
        ),
        colorPart(
          loft(
            [
              [0.77, 0, 0.065, 0.061],
              [0.84, 0, 0.061, 0.058],
              [0.94, 0, 0.038, 0.04],
              [1, 0, 0.003, 0.005],
            ],
            14,
          ),
          WHITE,
        ),
      ],
      false,
    ),
    0.032,
  )
  g.add(spine, head, brush)
  const arch = bend(spine),
    sweep = bend(brush)

  head.add(
    mesh(
      mergeGeometries(
        [
          colorPart(
            loft(
              [
                [-0.092, 0.002, 0.038, 0.046],
                [-0.054, 0.009, 0.071, 0.076],
                [0, 0.012, 0.078, 0.079],
                [0.059, 0.003, 0.061, 0.064],
                [0.088, -0.009, 0.038, 0.041],
                [0.157, -0.025, 0.023, 0.023],
                [0.178, -0.023, 0.016, 0.017],
              ],
              18,
            ),
            COAT,
          ),
          colorPart(
            loft(
              [
                [-0.055, -0.038, 0.029, 0.065],
                [0.015, -0.035, 0.044, 0.081],
                [0.072, -0.035, 0.028, 0.052],
                [0.155, -0.037, 0.017, 0.024],
              ],
              16,
            ),
            WHITE,
          ),
          ...[-1, 1].map(e => ball(0.03, WHITE, { x: 0.008, y: -0.027, z: e * 0.054, sx: 1.94, ry: e * 0.28 })),
        ],
        false,
      ),
      0.009,
    ),
  )
  head.add(mesh(ball(0.017, 0x170f0e, { x: 0.173, y: -0.017, sz: 1.21, sy: 0.76 })))
  const ears = []
  for (const e of [-1, 1]) {
    const ear = mesh(
      mergeGeometries(
        [
          colorPart(new THREE.ConeGeometry(0.044, 0.119, 8), DARK, { y: 0.045, sx: 0.51 }),
          colorPart(new THREE.ConeGeometry(0.039, 0.103, 8), COAT, { x: 0.006, y: 0.042, sx: 0.47 }),
          colorPart(new THREE.ConeGeometry(0.027, 0.077, 8), 0x522f2b, { x: 0.014, y: 0.047, sx: 0.43 }),
        ],
        false,
      ),
      0.005,
    )
    ear.position.set(-0.023, 0.059, e * 0.05)
    ear.rotation.set(e * 0.22, 0, 0.1)
    ears.push(ear)
    const eye = mesh(mergeGeometries([ball(0.0115, 0x18120f), ball(0.0028, WHITE, { x: 0.005, y: 0.004, z: 0.008 * e })], false))
    eye.position.set(0.067, 0.016, 0.055 * e)
    head.add(
      ear,
      eye,
      mesh(
        mergeGeometries(
          [
            limb([0.041, 0.017, 0.071 * e], [0.084, 0.01, 0.046 * e], 0.0022, 0.002, DARK),
            limb([0.068, -0.035, 0.053 * e], [0.16, -0.038, 0.022 * e], 0.0023, 0.001, DARK),
          ],
          false,
        ),
      ),
    )
  }

  const axis = new THREE.Vector3()
  function bone(a, b, col) {
    const m = mesh(colorPart(new THREE.CylinderGeometry(b, a, 1, 10).translate(0, 0.5, 0), col))
    g.add(m)
    return (start, end) => {
      m.position.set(...start)
      axis.set(...end).sub(m.position)
      m.scale.y = max(0.001, axis.length())
      m.quaternion.setFromUnitVectors(_up, axis.normalize())
    }
  }
  const legs = [-1, 1].flatMap((e, si) =>
    [false, true].map((front, fi) => {
      const thigh = bone(front ? 0.049 : 0.063, 0.036, COAT)
      const shin = bone(0.034, 0.023, DARK)
      const joint = mesh(ball(0.036, COAT), 0.008)
      const haunch = mesh(ball(front ? 0.054 : 0.078, COAT, { sy: 1.35 }), 0.01)
      const paw = mesh(ball(0.026, DARK, { sx: 1.6, sy: 0.82 }), 0.005)
      g.add(paw, joint, haunch)
      const phaseOff = (si * 2 + fi) * (PI * 0.5)
      return (hip, shoulder, walkPhase, walkAmp) => {
        const base = front ? shoulder : hip
        const root = [base[0], base[1], base[2] + 0.061 * e]
        const step = sin(walkPhase * 4.5 + phaseOff) * 0.085 * walkAmp
        const lift = max(0, cos(walkPhase * 4.5 + phaseOff)) * 0.045 * walkAmp
        const ankle = [(front ? 0.18 : -0.22) + step, 0.033 + lift, 0.062 * e]
        const knee = [(front ? 0.145 : -0.155) + step * 0.55, 0.228 + lift * 0.6, root[2]]
        joint.position.set(...knee)
        haunch.position.set(...root).lerp(joint.position, 0.25)
        thigh(root, knee)
        shin(knee, ankle)
        paw.position.set(ankle[0] + 0.023, ankle[1] - 0.007, ankle[2])
      }
    }),
  )

  function pose({ phase = 0, walkAmp = 0, nod = 0, headYaw = 0 } = {}) {
    const bob = abs(sin(phase * 4.5)) * 0.012 * walkAmp
    const hip = [-0.224, 0.415 + bob * 0.5, 0]
    const shoulder = [0.178, 0.41 + bob, 0]
    head.position.set(0.325, 0.562 + bob - nod * 0.035, 0)
    head.rotation.set(0, headYaw, -0.08 - nod * 0.36, 'YXZ')
    arch([
      [hip[0] - 0.083, hip[1], 0],
      hip,
      [-0.029, (hip[1] + shoulder[1]) * 0.5 + 0.02, 0],
      shoulder,
      [0.245, shoulder[1] + 0.058, 0],
      head.position.toArray(),
    ])
    const tail = [[hip[0] - 0.043, hip[1], 0]]
    for (let i = 1; i <= 12; i++) {
      const f = i / 12
      tail.push([
        hip[0] - 0.043 - f * 0.48,
        hip[1] - 0.16 * sin(f * PI * 0.72) + sin(phase * 1.8 + f * 2) * 0.02,
        sin(phase * 1.4 + f * 2.5) * 0.04 * f,
      ])
    }
    sweep(tail)
    for (const l of legs) l(hip, shoulder, phase, walkAmp)
  }

  pose({})
  return { root: g, pose }
}

// ----- Pike (Beat 3 whole fish + Beat 7 sliced piece) -----
// Adapted from src/assets/oil/animals.js (0x6f7c46 olive body, pale spots, forked tail).
export function createPike() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.18, side: THREE.DoubleSide })
  const parts = [
    colorPart(
      loft(
        [
          [-0.3, 0, 0.004, 0.004],
          [-0.25, 0, 0.028, 0.02],
          [-0.12, 0.004, 0.056, 0.036],
          [0.06, 0.006, 0.058, 0.038],
          [0.2, 0.002, 0.034, 0.022],
          [0.28, 0, 0.016, 0.012],
          [0.32, 0, 0.006, 0.005],
        ],
        14,
      ),
      0x6f7c46,
    ),
    // Pale belly stripe
    colorPart(
      loft(
        [
          [-0.22, -0.024, 0.014, 0.015],
          [-0.04, -0.034, 0.024, 0.028],
          [0.14, -0.024, 0.018, 0.02],
        ],
        10,
      ),
      0xd8d4b0,
    ),
    // Forked tail fin
    ...[-1, 1].map(e =>
      colorPart(new THREE.BoxGeometry(0.11, 0.042, 0.007), 0xb8b88a, {
        x: 0.34,
        y: e * 0.026,
        rz: e * 0.42,
      }),
    ),
    // Dorsal & anal fins
    colorPart(new THREE.BoxGeometry(0.095, 0.04, 0.006), 0x89945a, { x: 0.16, y: 0.045, rz: -0.25 }),
    colorPart(new THREE.BoxGeometry(0.065, 0.028, 0.006), 0xb8b88a, { x: 0.17, y: -0.036, rz: 0.25 }),
    // Pectoral fins & eyes
    ...[-1, 1].flatMap(e => [
      colorPart(new THREE.BoxGeometry(0.065, 0.018, 0.006), 0xc5c096, {
        x: -0.1,
        y: -0.028,
        z: e * 0.036,
        ry: -e * 0.45,
      }),
      colorPart(new THREE.SphereGeometry(0.01, 8, 8), 0xe8d048, { x: -0.21, y: 0.016, z: e * 0.024 }),
      colorPart(new THREE.SphereGeometry(0.0055, 6, 6), 0x0b0b0c, { x: -0.214, y: 0.016, z: e * 0.031 }),
    ]),
    // Pale spots along both flanks
    ...Array.from({ length: 8 }, (_, k) =>
      [-1, 1].map(e =>
        colorPart(new THREE.SphereGeometry(0.011, 6, 6), 0xd8d4b0, {
          x: -0.16 + k * 0.052,
          y: 0.012 + (k % 2 ? 0.01 : -0.008),
          z: e * 0.035,
          sx: 1.5,
          sy: 0.7,
          sz: 0.4,
        }),
      ),
    ).flat(),
  ]
  const g = new THREE.Group()
  g.name = 'pike'
  const m = new THREE.Mesh(mergeGeometries(parts, false), mat)
  m.rotation.x = PI / 2 // lying flat on a plate
  m.position.y = 0.038
  g.add(m)
  return g
}

export function createPikeSlice() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 })
  const parts = [
    // Small porcelain saucer
    colorPart(new THREE.CylinderGeometry(0.095, 0.065, 0.016, 18), 0xf0ead8, { y: 0.008 }),
    // Sliced pike steak (olive skin rim + pearly white flesh)
    colorPart(new THREE.CylinderGeometry(0.044, 0.046, 0.028, 14), 0x6f7c46, { y: 0.028, sx: 1.35, sz: 0.85 }),
    colorPart(new THREE.CylinderGeometry(0.039, 0.04, 0.03, 14), 0xf2e4cc, { y: 0.029, sx: 1.28, sz: 0.78 }),
    colorPart(new THREE.SphereGeometry(0.009, 8, 6), 0xd8b896, { x: 0.005, y: 0.043, sy: 0.35 }),
  ]
  const g = new THREE.Group()
  g.add(new THREE.Mesh(mergeGeometries(parts, false), mat))
  return g
}

// ----- Sculpted Green Pond Frog (Beat 4 settling basin) -----
export function createFrog() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.08 })
  const g = new THREE.Group()
  g.name = 'frog'
  const GREEN = 0x4b7e34,
    DARK_GREEN = 0x2f5321,
    BELLY = 0xd6d4a8,
    GOLD = 0xe8bc38
  const body = mergeGeometries(
    [
      colorPart(new THREE.SphereGeometry(0.042, 12, 10), GREEN, { x: 0, y: 0.034, sx: 1.32, sy: 0.74, sz: 0.96 }),
      colorPart(new THREE.SphereGeometry(0.036, 10, 8), BELLY, { x: 0.008, y: 0.022, sx: 1.15, sy: 0.56, sz: 0.85 }),
      colorPart(new THREE.SphereGeometry(0.028, 10, 8), GREEN, { x: 0.044, y: 0.044, sx: 1.1, sy: 0.65, sz: 1.05 }),
      // Back spots
      ...[-1, 1].map(e => colorPart(new THREE.SphereGeometry(0.011, 6, 6), DARK_GREEN, { x: -0.01, y: 0.06, z: e * 0.016, sy: 0.35 })),
      // Bulging golden eyes + pupils
      ...[-1, 1].flatMap(e => [
        colorPart(new THREE.SphereGeometry(0.013, 10, 8), GREEN, { x: 0.048, y: 0.064, z: e * 0.022 }),
        colorPart(new THREE.SphereGeometry(0.0095, 8, 8), GOLD, { x: 0.055, y: 0.067, z: e * 0.024 }),
        colorPart(new THREE.SphereGeometry(0.0055, 6, 6), 0x0b0b0c, { x: 0.061, y: 0.067, z: e * 0.025 }),
      ]),
      // Folded hind legs & front legs
      ...[-1, 1].flatMap(e => [
        colorPart(new THREE.SphereGeometry(0.022, 8, 8), DARK_GREEN, {
          x: -0.024,
          y: 0.026,
          z: e * 0.042,
          sx: 1.45,
          sy: 0.78,
          sz: 0.65,
          ry: e * 0.35,
        }),
        colorPart(new THREE.BoxGeometry(0.055, 0.01, 0.022), GREEN, { x: -0.028, y: 0.006, z: e * 0.05, ry: -e * 0.35 }),
        colorPart(new THREE.CylinderGeometry(0.007, 0.008, 0.036, 7), GREEN, {
          x: 0.034,
          y: 0.018,
          z: e * 0.032,
          rz: -0.35,
        }),
      ]),
    ],
    false,
  )
  g.add(new THREE.Mesh(body, mat))
  // Pulsing vocal throat sac
  const throat = new THREE.Mesh(
    colorPart(new THREE.SphereGeometry(0.018, 10, 8), 0xe6e0b4, { sx: 1.1, sy: 0.9, sz: 1.15 }),
    mat,
  )
  throat.position.set(0.046, 0.022, 0)
  g.add(throat)

  return {
    root: g,
    pose(t, phase = 0) {
      const pulse = 0.7 + 0.65 * max(0, sin(t * 2.4 + phase)) ** 3
      throat.scale.set(pulse, pulse, pulse)
    },
  }
}

// ----- Volumetric Refinery Flare (Beat 6 nightfall: "the flare is a very big stove") -----
// Adapted from cinematics/nightfall/flare.js to standard WebGL GLSL raymarched FBM.
export function createFlare(parent, x, y, z) {
  const uniforms = {
    uTime: { value: 0 },
    uOrigin: { value: new THREE.Vector3(x, y - 0.35, z) },
    uPower: { value: 1 },
  }
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.NormalBlending,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorld;
      uniform float uTime, uPower;
      uniform vec3 uOrigin;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float vnoise(vec3 x) {
        vec3 i = floor(x), f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z
        );
      }
      vec3 fbm3(vec3 p) {
        float a = vnoise(p) - 0.5;
        float b = vnoise(p * 2.07 + vec3(7.3, 1.9, 4.1)) - 0.5;
        float c = vnoise(p * 4.13 + vec3(2.1, 9.7, 3.3)) - 0.5;
        return vec3(a + b * 0.55 + c * 0.28, b + c * 0.5, c);
      }

      void main() {
        vec3 ro = cameraPosition;
        vec3 rd = normalize(vWorld - cameraPosition);
        // Raymarch through the plume volume around uOrigin
        vec3 boxMin = uOrigin + vec3(-6.0, -0.5, -6.0);
        vec3 boxMax = uOrigin + vec3(16.0, 22.0, 8.0);
        vec3 invD = 1.0 / (rd + vec3(1e-6));
        vec3 t0s = (boxMin - ro) * invD;
        vec3 t1s = (boxMax - ro) * invD;
        vec3 tsm = min(t0s, t1s);
        vec3 tsx = max(t0s, t1s);
        float tNear = max(0.0, max(tsm.x, max(tsm.y, tsm.z)));
        float tFar = min(tsx.x, min(tsx.y, tsx.z));
        if (tFar <= tNear) discard;

        const int STEPS = 44;
        float dt = (tFar - tNear) / float(STEPS);
        vec3 p = ro + rd * (tNear + dt * 0.5) - uOrigin;
        float flow = uTime * 7.5;
        vec3 light = vec3(0.0);
        float through = 1.0;

        for (int i = 0; i < STEPS; i++) {
          float h = max(p.y, 0.0);
          float bend = h * h * 0.022;
          vec3 axis = p - vec3(bend, 0.0, -bend * 0.55);
          vec3 advect = axis - vec3(0.0, flow, 0.0);
          vec3 rough = fbm3(advect * 0.34);
          float spread = smoothstep(0.0, 7.0, h);
          float radius = spread * 2.4 + 0.9;
          float radial = length(axis.xz / radius + rough.xz * (spread + 0.28));
          float density = (1.0 - radial) + rough.y * 0.48 * (spread + 0.3) - h * 0.044;
          float mask = smoothstep(0.0, 0.45, p.y) * smoothstep(20.0, 14.0, h);
          float flame = smoothstep(0.02, 0.24, density) * mask;
          float heat = smoothstep(0.02, 0.78, density + 0.14 - h * 0.015);
          vec3 hot = mix(vec3(2.9, 0.28, 0.02), vec3(5.2, 2.6, 0.55), heat * heat);
          vec3 gas = mix(vec3(0.24, 0.58, 2.3), hot, smoothstep(0.15, 1.8, h));
          float soot = smoothstep(0.12, 0.62, (1.0 - radial) + rough.z) * mask * smoothstep(5.5, 16.0, h) * 0.18;
          float trans = exp((-flame * 0.52 - soot) * dt * 1.4);
          light += (gas * flame * uPower + vec3(0.14, 0.07, 0.04) * soot) * through * dt * 1.25;
          through *= trans;
          p += rd * dt;
        }
        float alpha = clamp(1.0 - through, 0.0, 1.0);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(light, alpha);
      }
    `,
  })
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(22, 22.5, 14), mat)
  mesh.position.set(x + 5, y + 10.75, z + 1)
  mesh.renderOrder = 8
  mesh.userData.noShadow = true
  parent.add(mesh)
  return (t, power = 1) => {
    uniforms.uTime.value = t
    uniforms.uPower.value = power
  }
}
