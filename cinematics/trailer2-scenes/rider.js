// The S1000RR as the films show it close up (sets/wheelie.js, sets/racet.js): finebike.js's bike, ridden by the driver of the first
// trailer, who greeted the data centre from his car (trailer/reels/googol.js). His head, cap and glasses are the ones he has there
// (intro/gfx/driver.js), and so are his jeans; he rides in a black T-shirt. The rest of him is drawn as tubes of cloth and skin along the
// bones, round and creased where they bend, with Crocs on his feet.
import * as THREE from 'three/webgpu'
import { T, PI, sin, cos, finish } from '../trailer/art/workshop.js'
import { merge, part } from '../../src/world/kit.js'
import { buildHead } from '../intro/gfx/driver.js'
import { fineBike, split } from './finebike.js'
import { V, limb, smooth } from './shapes.js'
import { clamp, ease, mix } from './art.js'

const SHIRT = 0x111112, SEAM = 0x09090a, JEANS = 0x2c3a5a, HEM = 0x3a4a6e, BELT = 0x2b231b, SKIN = 0xd99a7c, NAIL = 0xe8b79c
const SOCK = 0xf0f1ec, CROC = 0x55a83a, CROC_DARK = 0x3d8228, HOLE = 0x1a3512
const bell = (x, w) => Math.exp(-((x / w) ** 2))

// soft folds all over a piece of cloth, and deep ones where it is pressed together at u = at
const cloth = (amount, at, deep, seed = 0) => (u, a) =>
  amount * (sin(u * 21 + 2.2 * sin(a + seed) + seed) * .6 + sin(u * 37 - 3 * cos(a * 2 + seed)) * .4)
  + deep * bell(u - at, .11) * sin((u - at) * 62 + 1.3 * sin(a)) * (.45 - .55 * sin(a))

// His head, its middle at the origin, looking along +x
function driverHead() {
  const red = finish(0xc41e2a, .75), dark = finish(0x8e141c, .8, 0, { side: T.DoubleSide }), hair = finish(0x8a6a42, .9, 0, { side: T.DoubleSide })
  const { head, hat, setFace } = buildHead({
    cap: red, capDark: dark, skin: finish(SKIN, .62), skinSh: finish(0xb87a62, .7), hair,
    dark: finish(0x14110f, .5), white: finish(0xf2efe8, .3), iris: finish(0x2a4a6a, .2), lip: finish(0x8a3a34, .5),
  }, null)
  setFace(.7)
  // the cap is on backwards here, its peak down over the neck, so its strap and the opening over that show on the forehead
  hat.rotation.set(0, PI, -.1)
  const crown = (a, y, out) => { const r = (y > 0 ? .101 * Math.sqrt(1 - (y / .0909) ** 2) : .101) + out; return [-cos(a) * r, y, sin(a) * r] }
  const sheet = (m, n, k, at) => {
    const g = new T.PlaneGeometry(1, 1, n, k), p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(p.getX(i) * 2, p.getY(i) + .5))
    g.computeVertexNormals()
    hat.add(new T.Mesh(g, m))
  }
  const arch = x => -.014 + .034 * Math.sqrt(Math.max(0, 1 - x * x))
  sheet(hair, 32, 10, (x, v) => crown(.36 * x, mix(-.014, arch(x), v), .0012))
  sheet(dark, 32, 2, (x, v) => crown(.44 * x, mix(-.029, -.0155, v), .0028))
  const rim = new T.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => { const a = PI * i / 32; return new T.Vector3(...crown(.36 * cos(a), -.014 + .034 * sin(a), .0012)) }))
  hat.add(new T.Mesh(new T.TubeGeometry(rim, 64, .0018, 10), dark))
  head.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.transparent })
  return head
}

// A foot in a ribbed sock, lying as the Croc does, its shin leaning forward up into the trouser leg. Shin, heel, instep and ankle
// bones are soft shapes melted together, and the skin is found by going outwards from a line bent through them.
function sock() {
  const bones = [[.045, .15, 0, .04, -.017, .052, 0, .033], [-.046, .017, 0, .033, -.03, .016, 0, .034], [-.03, .014, 0, .032, .08, .008, 0, .032], [-.012, .05, 0, .03, .055, .018, 0, .028],
    [-.019, .05, .027, .01, -.019, .05, .027, .01], [-.02, .045, -.027, .01, -.02, .045, -.027, .01]]
  const from = (x, y, z) => {
    let sum = 0
    for (const [ax, ay, az, ar, bx, by, bz, br] of bones) {
      const [dx, dy, dz] = [bx - ax, by - ay, bz - az], k = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz || 1))
      sum += Math.exp(-(Math.hypot(x - ax - dx * k, y - ay - dy * k, z - az - dz * k) - mix(ar, br, k)) / .0065)
    }
    return -.0065 * Math.log(sum)
  }
  const line = new THREE.CatmullRomCurve3([[.075, .012], [.035, .018], [-.002, .03], [-.008, .056], [.012, .094], [.042, .144]].map(([x, y]) => V(x, y, 0)), false, 'centripetal')
  const LONG = 110, ROUND = 96, rings = []
  for (let i = 0; i <= LONG; i++) {
    const c = line.getPoint(i / LONG), t = line.getTangent(i / LONG), up = V(-t.y, t.x, 0), leg = ease(i / LONG, .55, .7)
    rings.push(Array.from({ length: ROUND }, (_, j) => {
      const a = j / ROUND * 2 * PI, d = up.clone().multiplyScalar(cos(a)).add(V(0, 0, sin(a)))
      let lo = 0, hi = .1
      for (let n = 0; n < 18; n++) { const m = (lo + hi) / 2; if (from(c.x + d.x * m, c.y + d.y * m, d.z * m) < 0) lo = m; else hi = m }
      // (knitted ribs up the leg, and a fold or two where the ankle bends)
      return c.clone().addScaledVector(d, lo + .0005 * leg * cos(a * 24) + .0007 * bell(i / LONG - .5, .1) * sin(i * .55) * Math.max(0, -cos(a)))
    }))
  }
  const pos = []
  for (let i = 0; i < LONG; i++) for (let j = 0; j < ROUND; j++) {
    const k = (j + 1) % ROUND, [a, b, c, d] = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]]
    for (const p of [a, b, c, a, c, d]) pos.push(p.x, p.y, p.z)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return part(g, SOCK)
}

// A Croc lying flat, its toe along +x, round an ankle at x = -.022: a fat toe with holes in it, a low heel and the strap behind.
function croc(s) {
  const p = [], toe = [[.012, .02, 0, .052, .046], [.06, .018, 0, .056, .042], [.11, .009, 0, .055, .034], [.15, 0, 0, .046, .025]]
  p.push(limb(CROC, toe, { around: 72, ends: [.08, .9] }), limb(CROC, [[-.084, -.002, 0, .037, .024], [-.03, -.004, 0, .046, .021], [.03, -.004, 0, .053, .022]], { around: 56 }))
  // the lip round the opening
  p.push(part(new THREE.TorusGeometry(1, .09, 14, 64).rotateY(PI / 2), CROC, { x: .01, y: .02, sx: .055, sy: .046, sz: .052, rz: .12 }))
  // holes, each lying on the curve of the toe
  const at = x => { let i = 1; while (i < 3 && x > toe[i][0]) i++; const [a, b] = [toe[i - 1], toe[i]], k = clamp((x - a[0]) / (b[0] - a[0])); return [1, 3, 4].map(j => mix(a[j], b[j], k)) }
  const hole = (x, a, r) => {
    const [y, w, d] = at(x), n = V(.25 + (x - .05) * 2.2, sin(a) / d, cos(a) / w); n.x *= 14; n.normalize()
    p.push(part(new THREE.CylinderGeometry(r, r, .0024, 24).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n)), HOLE, { x, y: y + sin(a) * d, z: cos(a) * w }))
  }
  for (const [x, n] of [[.04, 6], [.062, 7], [.084, 6], [.106, 5], [.126, 4]]) for (let i = 0; i < n; i++) hole(x, PI / 2 + (i - (n - 1) / 2) * .36, .0062)
  // the strap, flat and turned down behind the heel, on its two rivets
  const band = new THREE.CatmullRomCurve3([[.024, .034, .0555], [-.03, .046, .054], [-.072, .05, .037], [-.088, .051, 0], [-.072, .05, -.037], [-.03, .046, -.054], [.024, .034, -.0555]].map(q => V(...q)))
  p.push(part(new THREE.TubeGeometry(band, 90, .0038, 14), CROC),
    part(new THREE.TubeGeometry(band, 90, .0038, 14), CROC, { y: .0055 }), part(new THREE.TubeGeometry(band, 90, .0038, 14), CROC, { y: -.0055 }))
  for (const z of [-1, 1]) p.push(part(new THREE.CylinderGeometry(.0115, .0115, .008, 32).rotateX(PI / 2), CROC_DARK, { x: .024, y: .034, z: z * .057 }),
    part(new THREE.CylinderGeometry(.006, .006, .0095, 24).rotateX(PI / 2), SOCK, { x: .024, y: .034, z: z * .057 }))
  // the sole: wide at the toe, its tread cut in round the edge
  const print = new THREE.Shape()
  print.moveTo(-.118, 0); print.bezierCurveTo(-.118, .05, -.06, .048, 0, .05)
  print.bezierCurveTo(.06, .066, .19, .074, .19, .006 * s); print.bezierCurveTo(.19, -.074, .06, -.066, 0, -.05); print.bezierCurveTo(-.06, -.048, -.118, -.05, -.118, 0)
  for (const [y, h, c, k] of [[-.036, .012, CROC_DARK, .97], [-.022, .016, CROC, 1]])
    p.push(part(new THREE.ExtrudeGeometry(print, { depth: h, bevelSize: .004, bevelThickness: .004, bevelSegments: 4, curveSegments: 36 }).rotateX(-PI / 2), c, { y, sx: k, sz: k }))
  return p
}

// The same pose as the game's rider (s1000rr.js), in the same coordinates.
function casual() {
  const parts = [], face = SKIN
  const add = (...a) => parts.push(limb(...a))
  const along = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)

  // the shirt: wide over the shoulders, loose at the waist, its hem over the belt
  add(SHIRT, [[-.292, .885, 0, .168, .118], [-.25, .95, 0, .164, .118], [-.175, 1.035, 0, .168, .118], [-.095, 1.115, 0, .188, .12],
    [-.02, 1.18, 0, .178, .1], [.028, 1.228, 0, .1, .074], [.05, 1.25, 0, .068, .062]],
  { crease: (u, a) => cloth(.016, .18, .05)(u, a) * (1 - ease(u, .6, .95)) + .05 * bell(u - .02, .05), around: 96, ends: [.25, .1] })
  parts.push(part(new THREE.TorusGeometry(1, .09, 12, 60).rotateX(PI / 2), SEAM, { x: .053, y: 1.252, rz: -.75, sx: .063, sy: .09, sz: .067 }))
  add(face, [[.02, 1.21, 0, .054, .056], [.07, 1.262, 0, .05, .054], [.1, 1.31, 0, .052, .058]], { crease: (u, a) => .05 * bell(Math.abs(cos(a)) - .55, .2) })
  // belt and the seat of the trousers
  add(BELT, [[-.3, .872, 0, .157, .108], [-.275, .905, 0, .157, .108]], { around: 72, ends: [.1, .1] })
  add(JEANS, [[-.345, .82, 0, .13, .07], [-.305, .855, 0, .165, .108], [-.285, .885, 0, .158, .109]], { around: 72, crease: cloth(.02, .5, .02, 2) })

  for (const s of [-1, 1]) {
    const sh = [0, 1.185, s * .19], el = [.16, 1, s * .28], gr = [.37, .885, s * .305]
    // a short sleeve, open round the arm, then the arm: biceps, elbow, forearm, wrist
    const cuff = along(sh, el, .62)
    add(SHIRT, [[-.035, 1.165, s * .09, .085, .085], [...sh, .088, .084], [...along(sh, el, .32), .077, .077], [...cuff, .073, .071]],
      { crease: cloth(.03, .62, .05, s), around: 64, ends: [1, .02] })
    const turn = V(...el).sub(V(...sh)).normalize(), rim = new THREE.TorusGeometry(.0705, .0035, 10, 56)
    parts.push(part(rim.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), turn)), SEAM, { x: cuff[0], y: cuff[1], z: cuff[2] }))
    const wrist = along(el, gr, .84)
    add(face, [[...along(sh, el, .35), .047, .05], [...along(sh, el, .68), .046, .05], [el[0] - .012, el[1] + .004, el[2], .039, .042],
      [...along(el, gr, .22), .041, .046], [...along(el, gr, .5), .035, .037], [...wrist, .027, .022]], { around: 48 })
    // the hand: a palm behind the grip, four fingers round it, the thumb under
    const [gx, gy, gz] = gr
    add(face, [[...wrist, .029, .023], [gx - .042, gy + .025, gz, .037, .02], [gx - .014, gy + .03, gz, .041, .016]], { around: 32 })
    for (let i = 0; i < 4; i++) {
      const z = gz + s * (i - 1.5) * .0205, r = .0098 - .0007 * Math.abs(i - 1.3)
      const path = [2.1, 1.35, .6, -.15, -.95, -1.7].map((a, j) => [gx + .0285 * cos(a), gy + .0285 * sin(a), z, r * (1 - .035 * j), r * (1 - .03 * j)])
      add(face, path, { around: 20, along: 6, crease: u => .07 * (bell(u - .2, .06) + bell(u - .56, .05)) })
      parts.push(part(new THREE.SphereGeometry(1, 16, 10), NAIL, { x: gx - .008, y: gy - .0375, z, sx: .006, sy: .0025, sz: .0055 }))
    }
    add(face, [[gx - .045, gy + .012, gz - s * .03, .014, .014], [gx - .035, gy - .016, gz - s * .044, .012, .012], [gx - .004, gy - .03, gz - s * .046, .0105, .0095]], { around: 20, along: 8 })

    // jeans: one leg from hip over the knee to a turned-up cuff, tight folds behind the knee
    const ankle = [-.25, .46, s * .195]
    add(JEANS, [[-.3, .872, s * .07, .088, .096], [-.2, .85, s * .135, .092, .097], [-.09, .792, s * .195, .084, .09], [-.018, .738, s * .23, .08, .082],
      [-.028, .668, s * .234, .078, .076], [-.095, .6, s * .222, .077, .079], [-.165, .54, s * .21, .073, .077], [-.212, .5, s * .2, .068, .07]],
    { crease: (u, a) => cloth(.024, .5, .07, 1 + s)(u, a) + .06 * bell(u - .9, .06) * sin(u * 70 + a), around: 72, ends: [1, .02] })
    add(HEM, [[-.203, .508, s * .2, .0745, .0765], [-.224, .487, s * .198, .0735, .0755]], { around: 56, ends: [.08, .08] })

    // the foot in its sock and the Croc, built lying flat, then tipped onto the peg
    const shoe = [sock(), ...croc(s)]
    for (const g of shoe) parts.push(g.rotateZ(-.16).translate(ankle[0] + .005, ankle[1] - .055, ankle[2]))
  }
  return smooth(merge(parts), .9)
}

// The bike with its rider, put under p
export function dressedBike(p) {
  const bike = fineBike(p), u = bike.userData
  const rider = u.exterior.getObjectByName('s1000rrRider')
  rider.geometry = casual()
  rider.material = finish(0xffffff, .78, 0, { vertexColors: true })
  const crocs = split(rider, [CROC, CROC_DARK], finish(0xffffff, .5, 0, { vertexColors: true }))
  crocs.castShadow = true
  const face = driverHead()
  face.scale.setScalar(1.38)
  face.position.set(.115, 1.345, 0)
  rider.add(face)

  // (the game leans the rider back in a wheelie, which would pull these hands off the grips; he bows his head to see the road)
  const tilt = u.tilt, bow = (up = 0) => { face.rotation.z = -.16 - .5 * up }
  bow()
  u.tilt = q => { tilt(q); rider.rotation.set(0, 0, 0); bow(q.up) }
  return bike
}
