// The farm dog (issue #416): a young golden dog with floppy ears and a plumed tail. Its body is drawn as limbs with a
// skeleton's proportions (tube) and coated in thousands of single hairs combed the way a dog's coat lies (coat).
import * as THREE from 'three/webgpu'
import { cloth, join, orb, piece, rod } from './pieces.js'
import { createSurfaces, SURF } from './surfaces.js'
import { rng } from '../../world/geo.js'

const TAU = Math.PI * 2, HALF = Math.PI / 2
const GOLD = 0xcf9d62, DEEP = 0xb07a45, CREAM = 0xecd9b4, NOSE = 0x1b1614
const NECK = [.45, .18]
const _c = new THREE.Color(), _d = new THREE.Color()

// A limb along a line in the yz plane: secs [y, z, half its width, half its depth], smooth in between.
// at(u, a) → { p, n, t }: the point at u (0..1) along it and a round it, the way out of it, and the way along
function tube(secs, x0 = 0) {
  const n = secs.length - 1
  const mid = u => {
    const f = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(f), t = f - i, g = k => secs[Math.min(n, Math.max(0, k))]
    return [0, 1, 2, 3].map(k => { const [a, b, c, d] = [g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k]]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t) })
  }
  const at = (u, a) => {
    const [y, z, w, h] = mid(u), p = mid(Math.max(0, u - .01)), q = mid(Math.min(1, u + .01))
    let ty = q[0] - p[0], tz = q[1] - p[1]
    const l = Math.hypot(ty, tz) || 1, c = Math.cos(a), s = Math.sin(a)
    ty /= l; tz /= l
    const W = Math.max(.001, w), H = Math.max(.001, h), m = Math.hypot(c / W, s / H)
    return { p: [x0 + c * W, y + s * H * tz, z - s * H * ty], n: [c / W / m, s / H / m * tz, -s / H / m * ty], t: [0, ty, tz], w: W + H }
  }
  return { at, geo: (nu, nv) => cloth(nu, nv, (u, v) => at(u, (v % 1) * TAU).p) }
}

// Hairs: narrow triangles from the skin outwards, dark at the root
class Coat {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.fin = [] }
  hair([x, y, z], n, dir, len, wide, color, shade) {
    // (flat to the skin: across is square to both the way it points and the way out)
    let ax = dir[1] * n[2] - dir[2] * n[1], ay = dir[2] * n[0] - dir[0] * n[2], az = dir[0] * n[1] - dir[1] * n[0]
    const l = Math.hypot(ax, ay, az) || 1, w = wide / 2
    ax *= w / l; ay *= w / l; az *= w / l
    this.pos.push(x - ax, y - ay, z - az, x + ax, y + ay, z + az, x + dir[0] * len, y + dir[1] * len, z + dir[2] * len)
    _c.set(color).multiplyScalar(shade)
    for (let i = 0; i < 3; i++) { const k = i < 2 ? .72 : 1.12; this.nor.push(...n); this.col.push(_c.r * k, _c.g * k, _c.b * k); this.fin.push(SURF.plain.i, .8, 0, 0) }
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['uv', Array.from({ length: this.pos.length / 3 * 2 }, () => .5), 2], ['finish', this.fin, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
    return g
  }
}

// A limb with its coat on: [skin, hairs]. hue(u, n) → colour; len(u, n) → a hair's length; flow: the way the coat is
// combed along the limb (-1 back towards its start, 1 on to its end); lift: how far it stands off; hang: how much it falls
function coated(r, limb, count, hue, len, { flow = -1, lift = .35, hang = .25, wide = .011, xf = null, bald = null, nu = 20, nv = 20 } = {}) {
  const skin = piece(limb.geo(nu, nv), 0xffffff, {}, 'wool', { relief: .3, scale: .5 }), P = skin.attributes.position, N = skin.attributes.normal, C = skin.attributes.color
  // (the skin takes the coat's colour, darker: it is seen only between the hairs)
  const { at } = limb, u0 = []
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (const k of [0, 0, 1, 0, 1, 1]) u0.push((i + k) / nu)
  for (let i = 0; i < P.count; i++) { _d.set(hue(u0[i], [N.getX(i), N.getY(i), N.getZ(i)])).multiplyScalar(.72); C.setXYZ(i, _d.r, _d.g, _d.b) }
  const fur = new Coat()
  let most = 0
  for (let i = 0; i <= 10; i++) most = Math.max(most, at(i / 10, 0).w)
  for (let i = 0; i < count;) {
    const u = r(), a = r() * TAU, s = at(u, a)
    if (s.w < most * r() || bald?.(s.p)) continue
    i++
    const { p, n, t } = s, d = [0, 1, 2].map(k => t[k] * flow + n[k] * lift + r.range(-.16, .16))
    d[1] -= hang
    // (never into the skin)
    const into = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]
    if (into < .12) for (let k = 0; k < 3; k++) d[k] += n[k] * (.12 - into)
    const l = Math.hypot(...d)
    fur.hair(p, n, d.map(v => v / l), len(u, n) * r.range(.7, 1.2), wide, hue(u, n), r.range(.82, 1.14))
  }
  const out = [skin, fur.geometry()]
  if (xf) for (const g of out) g.applyMatrix4(xf)
  return out
}
const place = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1))
const blend = (a, b, k) => _d.set(a).lerp(_c.set(b), Math.min(1, Math.max(0, k))).getHex()

// { root, head, tail, legs, jacket, pose(state, winter) }: state is homeplan.js createDogState's
export function createHomeDog(S = createSurfaces({ size: 16 }), low = false) {
  const root = new THREE.Group(), r = rng(4164), mat = S.both(true), k = low ? .55 : 1, many = n => Math.round(n * k), wide = w => w / Math.sqrt(k)
  root.name = 'home-dog'
  const bare = (geo, color, xf, rough = .3, metal = 0) => piece(geo, color, xf, 'plain', { rough, metal })
  const mesh = (parts, casts = true) => { const m = new THREE.Mesh(join(parts), mat); m.castShadow = casts; m.receiveShadow = true; return m }

  // The trunk: rump, a tucked-up waist, a deep chest; the neck rises out of the shoulders. Gold, cream underneath
  const BODY = [[.485, -.37, .02, .03], [.485, -.35, .075, .085], [.478, -.27, .117, .122], [.472, -.15, .117, .118], [.462, -.02, .127, .137], [.452, .1, .138, .158], [.455, .2, .13, .158], [.475, .28, .098, .125], [.49, .325, .03, .04]]
  const under = (u, n) => blend(blend(GOLD, DEEP, n[1] * .75 - .2), CREAM, -n[1] * 1.7 - .25)
  const trunk = tube(BODY)
  const nape = tube([[.43, .15, .085, .1], [.49, .215, .105, .12], [.55, .28, .096, .108], [.605, .33, .086, .094], [.64, .35, .05, .05]])
  const torsoMesh = mesh([
    coated(r, trunk, many(6400), under, (u, n) => .034 + .026 * Math.max(0, -n[1]), { wide: wide(.011), nu: 24, nv: 24 }),
  ])
  root.add(torsoMesh)
  // (the neck turns at the withers, and carries the collar; the head follows its end)
  const neck = new THREE.Group(), neckMesh = mesh([
    coated(r, nape, many(3000), (u, n) => blend(under(u, n), CREAM, n[2] * 1.5 - .25), (u, n) => .04 + .024 * Math.max(0, n[2]), { wide: wide(.012), hang: .5, nu: 12, nv: 20 }),
    piece(new THREE.TorusGeometry(.104, .011, 8, 32).scale(1, 1.12, 1.6), 0xc73228, { y: .545, z: .272, rx: -.83 }, 'weave'),
    bare(new THREE.CylinderGeometry(.021, .021, .005, 20), 0xe8c456, { y: .447, z: .352, rx: HALF - .25 }, .25, .9),
  ])
  neck.position.set(0, NECK[0], NECK[1])
  neckMesh.position.set(0, -NECK[0], -NECK[1])
  neck.add(neckMesh)
  root.add(neck)

  // Quilted teal winter jacket, ochre binding and a reflective safety band.
  const coatSecs = BODY.slice(2, 8).map(([y, z, w, h], i) => [y + (i ? .004 : .01), z, w + .034, h + (i > 3 ? .03 : .024)])
  const shell = tube(coatSecs), fabric = [], bands = 9
  for (let i = 0; i < bands; i++) {
    const g = cloth(5, 30, (u, v) => { const f = (i + u) / bands, s = shell.at(f, (v % 1) * TAU), puff = .009 * Math.sin(u * Math.PI); return s.p.map((q, m) => q + s.n[m] * puff) })
    fabric.push(piece(g, i === 5 ? 0xf6d777 : i % 2 ? 0x226975 : 0x287a82, {}, 'weave'))
  }
  for (const u of [0, 1]) fabric.push(piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => new THREE.Vector3(...shell.at(u, i / 24 * TAU).p)), true), 48, .011, 6, true), 0xd89036, {}, 'weave'))
  const jacket = mesh(fabric, false)
  jacket.visible = false
  root.add(jacket)

  // The head: a broad skull, a stop, a square muzzle with a dark nose; brown eyes under heavy lids; ears that hang
  const head = new THREE.Group()
  head.position.set(0, .6, .33)
  const face = tube([[.03, -.085, .03, .035], [.045, -.06, .072, .078], [.056, -.01, .094, .096], [.058, .045, .096, .094], [.044, .088, .078, .078], [.018, .122, .054, .055], [.006, .165, .046, .045], [.002, .2, .042, .041], [.002, .222, .03, .031], [.004, .232, .008, .01]])
  const mask = (u, n) => blend(blend(GOLD, DEEP, n[1] * .6 - .15), CREAM, Math.max((u - .5) * 3.1, -n[1] * 1.3 - .1) * (u > .5 && Math.abs(n[0]) < .25 && n[1] > 0 ? 1.5 : 1))
  const ear = tube([[.006, -.004, .026, .008], [-.012, .014, .044, .012], [-.05, .026, .054, .012], [-.092, .024, .046, .01], [-.124, .014, .026, .008], [-.137, .008, .005, .004]])
  const EYE = [.05, .074, .107]
  const eyes = [-1, 1].flatMap(s => [
    // (dark rims, the brown of the eye, its pupil and a spark of light)
    bare(orb(.0238, 3), NOSE, { x: s * EYE[0], y: EYE[1], z: EYE[2] - .003, sz: .75 }, .45),
    bare(new THREE.SphereGeometry(.0205, 20, 14), 0x4a2712, { x: s * EYE[0], y: EYE[1], z: EYE[2] + .003 }, .06),
    bare(new THREE.SphereGeometry(.0138, 16, 12), 0x0c0807, { x: s * (EYE[0] + .0018), y: EYE[1], z: EYE[2] + .0112 }, .05),
    bare(new THREE.SphereGeometry(.0042, 8, 6), 0xffffff, { x: s * EYE[0] + .005, y: EYE[1] + .009, z: EYE[2] + .0212 }, .2),
  ])
  const lip = [-1, 1].map(s => piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -.014, .2335], [s * .015, -.022, .226], [s * .033, -.021, .203], [s * .045, -.017, .165], [s * .053, -.004, .13]].map(p => new THREE.Vector3(...p))), 20, .0032, 5), 0x2c1d18, {}, 'plain'))
  const headMesh = mesh([
    coated(r, face, many(4600), mask, (u, n) => u > .62 ? .007 : u > .45 ? .012 : .017 + .02 * Math.max(0, -n[1]) + .012 * Math.max(0, Math.abs(n[0]) - .6), { flow: -1, lift: .24, hang: .12, wide: wide(.0066), nu: 26, nv: 24, bald: p => Math.hypot(Math.abs(p[0]) - EYE[0], p[1] - EYE[1], p[2] - EYE[2] - .008) < .03 }),
    ...[-1, 1].map(s => coated(r, ear, many(1300), u => blend(DEEP, GOLD, .25 - u * .5), u => .018 + u * .016, { flow: 1, lift: .22, hang: .3, wide: wide(.0075), nu: 12, nv: 14, xf: place(s * .078, .118, .005, 0, s * 1.3, s * .1) })),
    eyes, lip,
    // the nose with its nostrils, a tongue just showing
    bare(orb(.021, 3), NOSE, { y: .021, z: .226, sx: 1.12, sy: .78, sz: .72 }, .28), ...[-1, 1].map(s => bare(orb(.0052, 1), 0x050404, { x: s * .0098, y: .0185, z: .2395 }, .7)),
    bare(rod([0, .006, .2355], [0, -.014, .2335], .0018, 5), 0x2c1d18, {}, .6),
    bare(orb(.02, 3), 0xd9727c, { y: -.032, z: .207, sx: .95, sy: .34, sz: 1.15, rx: .3 }, .35),
  ])
  head.add(headMesh)
  const lids = mesh([-1, 1].flatMap(s => [
    bare(new THREE.SphereGeometry(.0248, 18, 12), blend(GOLD, DEEP, .3), { x: s * EYE[0], y: EYE[1], z: EYE[2] + .0012 }, .9),
    bare(rod([s * (EYE[0] - .015), EYE[1] - .006, EYE[2] + .0215], [s * (EYE[0] + .016), EYE[1] - .008, EYE[2] + .0195], .0022, 5), NOSE, {}, .6),
  ]), false)
  lids.visible = false
  head.add(lids)
  root.add(head)

  // The tail: a plume, long hair hanging from it
  const tail = new THREE.Group()
  tail.position.set(0, .51, -.345)
  const tailMesh = mesh([coated(r, tube([[-.02, .03, .034, .034], [.03, -.03, .032, .032], [.095, -.085, .027, .027], [.175, -.115, .022, .022], [.25, -.1, .015, .015], [.3, -.065, .005, .005]]), many(2100), (u, n) => blend(GOLD, CREAM, u * .9 - .1 - n[1] * .5), u => .05 + .055 * Math.sin(Math.PI * Math.min(1, u * 1.05)), { flow: 1, lift: .5, hang: .4, wide: wide(.0115), nu: 14, nv: 10 })])
  tail.add(tailMesh)
  root.add(tail)

  // The legs, each turning at the shoulder or the hip: straight in front, bent at the hock behind, toes on every paw
  const paw = z => [
    piece(orb(.036, 3), CREAM, { y: -.313, z: z + .016, sx: .98, sy: .74, sz: 1.25 }, 'wool', { relief: .4, scale: .4 }),
    ...[-1.5, -.5, .5, 1.5].flatMap(i => [
      piece(orb(.0142, 2), CREAM, { x: i * .0155, y: -.32, z: z + .055 - Math.abs(i) * .006, sy: .95, sz: 1.35 }, 'wool', { relief: .4, scale: .4 }),
      bare(orb(.0042, 1), NOSE, { x: i * .0155, y: -.326, z: z + .073 - Math.abs(i) * .006, sz: 1.5 }, .4),
    ]),
  ]
  const socks = u => blend(GOLD, CREAM, u * 2.1 - .85)
  const fore = join([coated(r, tube([[.1, .0, .03, .05], [.05, 0, .046, .07], [-.03, 0, .046, .06], [-.11, -.004, .034, .04], [-.2, -.002, .027, .029], [-.27, .002, .026, .028], [-.31, .008, .03, .032]]), many(1300), socks, (u, n) => .014 + (1 - u) * .014 + .032 * Math.max(0, -n[2] - .3) * (1 - u), { flow: 1, lift: .3, hang: .1, wide: wide(.0085), nu: 14, nv: 14 }), paw(0)])
  const hind = join([coated(r, tube([[.12, .02, .03, .06], [.06, .015, .056, .1], [-.03, .015, .056, .088], [-.1, -.006, .04, .056], [-.165, -.045, .026, .034], [-.21, -.055, .023, .027], [-.27, -.03, .024, .026], [-.31, -.012, .029, .03]]), many(1700), socks, (u, n) => .016 + (1 - u) * .016 + .036 * Math.max(0, -n[2] - .3) * (1 - u), { flow: 1, lift: .3, hang: .1, wide: wide(.0095), nu: 16, nv: 14 }), paw(-.012)])
  const legs = [[-.082, .345, .19], [.082, .345, .19], [-.082, .345, -.25], [.082, .345, -.25]].map(([x, y, z], i) => {
    const m = new THREE.Mesh(i < 2 ? fore : hind, mat)
    m.position.set(x, y, z)
    m.castShadow = true
    root.add(m)
    return m
  })

  return {
    root, head, tail, legs, jacket,
    pose(st, winter = 0) {
      const { rest, lap } = st, run = st.mode === 'run'
      jacket.visible = winter > .5
      lids.visible = rest > .65
      root.position.set(st.x, st.y - rest * .27, st.z)
      // (down on its paws, or to its bowl: how far the neck is lowered)
      const bow = rest * .88 + lap * .8, c = Math.cos(bow) * .15, s = Math.sin(bow) * .15
      neck.rotation.x = bow
      head.position.y = NECK[0] + c - s
      head.position.z = NECK[1] + c + s
      torsoMesh.rotation.x = lap * .18
      jacket.rotation.x = torsoMesh.rotation.x
      tail.rotation.x = -.35 - rest * 1.3
      root.rotation.y = st.yaw
      head.rotation.x = st.headPitch
      head.rotation.y = st.headYaw + rest * .52
      tail.rotation.z = (1 - rest) * Math.sin(st.tailPhase) * (run || st.mode === 'glance' ? .58 : .36)
      const amp = Math.min(1, st.speed / 2.2) * (run ? .72 : .48)
      const a = Math.sin(st.phase) * amp, b = Math.sin(st.phase + (run ? .6 : Math.PI)) * amp, lie = 1.43 * rest
      legs[0].rotation.x = a - lie
      legs[1].rotation.x = (run ? b : -a) - lie
      legs[2].rotation.x = -a - lie
      legs[3].rotation.x = (run ? -b : a) - lie
    },
  }
}
