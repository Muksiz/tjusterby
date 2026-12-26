// Nightfall’s fox. The same skin follows the spine and brush throughout the descent.
import { ease } from './plan.js'
import * as THREE from 'three/webgpu'
import { rng } from '../../src/world/geo.js'
import { attribute } from 'three/tsl'
import { part, merge, mesh as solid } from '../../src/world/kit.js'
import { limb, loft } from '../../src/assets/nature/moose.js'

const COAT = 0xc4622a, BACK = 0x9c4a20, WHITE = 0xf1e9dc, DARK = 0x2a211d
const ball = (r, c, o = {}) => part(new THREE.SphereGeometry(r, 16, 11), c, o)

// Grow short tapered tufts on the lofts and longer guard hairs on the brush. Root, tip and colour
// stay on the same triangle as the fox tucks in, including on the curved sleeping pose.
function coat(geo, length, r) {
  const { position, color } = geo.attributes
  const p = [], c = [], n = []
  const a = new THREE.Vector3(), b = a.clone(), d = a.clone(), normal = a.clone(), root = a.clone()
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i)
    b.fromBufferAttribute(position, i + 1).sub(a)
    d.fromBufferAttribute(position, i + 2).sub(a)
    normal.crossVectors(b, d)
    const count = Math.floor(normal.length() * 31600 + r())
    normal.normalize()
    for (let j = 0; j < count; j++) {
      const u = Math.sqrt(r()), v = r() * u, w = length * r.range(.25, 1)
      root.copy(a).addScaledVector(b, u - v).addScaledVector(d, v)
      const tint = r.range(.47, 1.24)
      for (const e of [-1, 1, 0]) {
        const h = e ? -.001 : w, spread = e * .0024
        p.push(root.x + h * (normal.x - .37) + spread, root.y + h * (normal.y - .22), root.z + h * normal.z - spread)
        n.push(normal.x, normal.y, normal.z)
        const bright = tint * (e ? .71 : 1.4)
        c.push(color.getX(i) * bright, color.getY(i) * bright, color.getZ(i) * bright)
      }
    }
  }
  const hair = new THREE.BufferGeometry()
  hair.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  hair.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
  hair.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  return merge([geo, hair])
}

// The rest mesh runs along X. Interpolate the frame as well as the centre between adjacent
// sections, so that hairs on opposite sides of a joint bend with the coat.
function bend(mesh) {
  const { position, normal } = mesh.geometry.attributes
  const rest = position.array.slice(), normals = normal.array.slice()
  const n = 72, frames = Array.from({ length: n + 1 }, () => new THREE.Matrix4())
  const y = new THREE.Vector3(), z = y.clone(), v = y.clone(), w = y.clone()
  mesh.frustumCulled = false
  return points => {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)))
    frames.forEach((frame, i) => {
      const x = curve.getTangent(i / n)
      z.set(-x.z, 0, x.x).normalize()
      y.crossVectors(z, x)
      frame.makeBasis(x, y, z).setPosition(curve.getPoint(i / n))
    })
    for (let k = 0; k < rest.length; k += 3) {
      const f = Math.max(0, Math.min(n, rest[k] * n)), a = Math.min(n - 1, Math.floor(f))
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

export function fox() {
  const fur = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide })
  fur.emissiveNode = attribute('color', 'vec3').mul(.14)
  const r = rng(19)
  const mesh = (geo, hair = 0) => solid(hair ? coat(geo, hair, r) : geo, fur)
  const g = new THREE.Group(), head = new THREE.Group()
  const spine = mesh(merge([
    part(loft([[0, 0, .02, .02], [.08, 0, .093, .09], [.2, 0, .117, .109], [.37, 0, .112, .103],
      [.52, 0, .108, .092], [.68, 0, .129, .103], [.81, 0, .11, .093], [1, 0, .064, .061]], 20), COAT, {}),
    part(loft([[.6, -.068, .028, .043], [.75, -.061, .07, .08], [.92, -.039, .05, .067], [1, -.02, .033, .045]], 14), WHITE, {}),
  ]), .021)
  // The saddle darkens towards the ridge of the back without adding a seam to the silhouette.
  const { position, color } = spine.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const k = 1 - .39 * ease((position.getY(i) - .045) / .067)
    color.setXYZ(i, k * color.getX(i), k * color.getY(i), k * color.getZ(i))
  }
  const brush = mesh(merge([
    part(loft([[0, 0, .038, .034], [.17, 0, .056, .054], [.38, 0, .077, .069], [.55, 0, .079, .07], [.77, 0, .065, .061], [.82, 0, .05, .046]], 17), BACK, {}),
    part(loft([[.77, 0, .065, .061], [.84, 0, .061, .058], [.94, 0, .038, .04], [1, 0, .003, .005]], 17), WHITE, {}),
  ]), .035)
  g.add(spine, head, brush)
  const arch = bend(spine), sweep = bend(brush)
  head.add(mesh(merge([
    part(loft([[-.092, .002, .038, .046], [-.054, .009, .071, .076], [0, .012, .078, .079], [.059, .003, .061, .064],
      [.088, -.009, .038, .041], [.157, -.025, .023, .023], [.178, -.023, .016, .017]], 20), COAT, {}),
    part(loft([[-.055, -.038, .029, .065], [.015, -.035, .044, .081], [.072, -.035, .028, .052], [.155, -.037, .017, .024]], 18), WHITE, {}),
    ...[-1, 1].map(e => ball(.03, WHITE, { x: .008, y: -.027, z: e * .054, sx: 1.94, ry: e * .28 })),
  ]), .009))
  head.add(mesh(ball(.017, 0x170f0e, { x: .173, y: -.017, sz: 1.21, sy: .76 })))
  const ears = [], eyes = []
  for (const e of [-1, 1]) {
    const ear = mesh(merge([
      part(new THREE.ConeGeometry(.044, .119, 8), DARK, { y: .045, sx: .51 }),
      part(new THREE.ConeGeometry(.039, .103, 8), COAT, { x: .006, y: .042, sx: .47 }),
      part(new THREE.ConeGeometry(.027, .077, 8), 0x522f2b, { x: .014, y: .047, sx: .43 }),
    ]), .005)
    ear.position.set(-.023, .059, e * .05)
    ears.push(ear)
    const eye = mesh(merge([ball(.011, 0x18120f, {}), ball(.0026, WHITE, { x: .005, y: .004, z: .008 * e })]))
    eye.position.set(.067, .016, .055 * e)
    eyes.push(eye)
    head.add(ear, eye, mesh(merge([
      limb([.041, .017, .071 * e], [.084, .01, .046 * e], .0022, .002, DARK),
      limb([.068, -.035, .053 * e], [.16, -.038, .022 * e], .0023, .001, DARK),
      ...[-1, 0, 1].map(i => limb([.128, -.025, e * .029], [.091 + i * .023, -.018 + i * .014, e * .103], .0009, .0002, WHITE)),
    ])))
  }
  // Each leg folds at the elbow or stifle. The hind feet come forward under the hips first.
  const up = new THREE.Vector3(0, 1, 0), axis = up.clone()
  function bone(a, b, color) {
    const m = mesh(part(new THREE.CylinderGeometry(b, a, 1, 11).translate(0, .5, 0), color, {}))
    g.add(m)
    return (start, end) => {
      m.position.set(...start)
      axis.set(...end).sub(m.position)
      m.scale.y = axis.length()
      m.quaternion.setFromUnitVectors(up, axis.normalize())
    }
  }
  const legs = [-1, 1].flatMap(e => [false, true].map(front => {
    const thigh = bone(front ? .049 : .063, .036, COAT), shin = bone(.034, .023, DARK)
    const joint = mesh(ball(.037, COAT), .009)
    const haunch = mesh(ball(front ? .056 : .081, COAT, { sy: 1.4 }), .011)
    const paw = mesh(ball(.026, DARK, { sx: 1.6, sy: .82 }), .006)
    g.add(paw, joint, haunch)
    return (hip, shoulder, h, f) => {
      const fold = front ? f : h, base = front ? shoulder : hip
      const root = [base[0], base[1], base[2] + .061 * e]
      const ankle = [front ? .181 + .048 * f : -.226 + .106 * h, .033, .062 * e + (front ? -.028 : .014) * fold]
      const knee = [front ? .145 - .109 * f : -.155 + .102 * h, .229 - .163 * fold, root[2]]
      joint.position.set(...knee)
      haunch.position.set(...root).lerp(joint.position, .25)
      haunch.rotation.z = Math.atan2(knee[0] - root[0], root[1] - knee[1])
      thigh(root, knee)
      shin(knee, ankle)
      paw.position.set(ankle[0] + .023, .026, ankle[2])
    }
  }))
  g.userData.pose = u => {
    const hips = ease((u - .065) / .32), bow = ease((u - .19) / .36)
    const curl = ease((u - .28) / .46), tuck = ease((u - .53) / .34)
    const breath = .005 * Math.sin(u * 11)
    const hip = [-.224 + .042 * curl, .416 - .298 * hips, .023 * curl]
    const shoulder = [.178 - .022 * curl, .408 - .28 * bow + breath, -.083 * curl]
    head.position.set(.323 - .098 * curl - .039 * tuck, .565 - .247 * bow - .121 * tuck + breath, .032 + .092 * curl)
    head.rotation.set(.11 * tuck, -.36 - 2.12 * curl, -.112 - .29 * bow + .25 * tuck, 'YXZ')
    arch([[hip[0] - .083, hip[1], hip[2] + .05 * curl], hip, [-.029, (hip[1] + shoulder[1]) * .5 + .023 + breath, -.112 * curl],
      shoulder, [.245 - .023 * curl, shoulder[1] + .058, -.033 * curl], head.position.toArray()])
    const wrap = ease((u - .17) / .49)
    const tail = [[hip[0] - .043, hip[1], hip[2]]]
    let x = hip[0] - .043, z = hip[2]
    for (let i = 1; i <= 16; i++) {
      const f = i / 16, angle = Math.PI - .24 - wrap * (.96 + 2.05 * ease(f * 2.3)) - .44 * f
      const length = (.51 + .16 * hips) / 16
      x += Math.cos(angle) * length
      z += Math.sin(angle) * length
      tail.push([x, .073 + (hip[1] - .073) * (1 - ease(f * 1.26)), z])
    }
    sweep(tail)
    for (const leg of legs) leg(hip, shoulder, hips, bow)
    for (let i = 0; i < 2; i++) {
      ears[i].rotation.set((i ? 1 : -1) * (.24 + .21 * tuck), 0, .13 + .36 * tuck + .3 * Math.exp(-(((u - .12 - .03 * i) * 29) ** 2)))
      eyes[i].scale.y = Math.max(.025, 1 - ease((u - .68) / .16) - .94 * Math.exp(-(((u - .17) * 30) ** 2)))
    }
  }
  return g
}
